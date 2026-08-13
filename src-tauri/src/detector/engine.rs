//! Máquina de estados do detector (GOAL §5): janela deslizante com ocupação,
//! histerese, cooldown, escalonamento e anti-fadiga.

use std::collections::VecDeque;

use serde::Serialize;

const BLOCK_MS: u64 = 10;
const NOISE_FLOOR_WINDOW_MS: u64 = 30_000;
const TRANSIENT_MIN_MS: u64 = 120;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum DetectorState {
    Idle,
    Warning,
    Critical,
    Cooldown,
    Paused,
    Error,
}

#[derive(Clone, Debug)]
pub struct DetectionConfig {
    pub warn_threshold: u8,
    pub critical_threshold: u8,
    pub hysteresis: u8,
    pub sustain_window_ms: u64,
    pub occupancy_ratio: f32,
    pub release_ms: u64,
    pub cooldown_ms: u64,
    pub critical_hold_ms: u64,
    pub voice_gate_offset_db: f32,
    pub anti_fatigue: bool,
    pub anti_fatigue_count: u32,
    pub escalation_step_ms: u64,
}

impl Default for DetectionConfig {
    fn default() -> Self {
        Self {
            warn_threshold: 62,
            critical_threshold: 80,
            hysteresis: 8,
            sustain_window_ms: 2000,
            occupancy_ratio: 0.35,
            release_ms: 1200,
            cooldown_ms: 4000,
            critical_hold_ms: 3000,
            voice_gate_offset_db: 12.0,
            anti_fatigue: true,
            anti_fatigue_count: 5,
            escalation_step_ms: 2500,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "kind")]
pub enum EngineEvent {
    StateChanged {
        state: DetectorState,
        escalation: u32,
        since: u64,
    },
    AlertStart {
        id: u64,
        level: u8,
        intensity: u32,
    },
    AlertEnd {
        id: u64,
        duration_ms: u64,
        peak_level: u8,
    },
    FatigueWarning,
}

pub struct DetectorEngine {
    config: DetectionConfig,
    state: DetectorState,
    total_ms: u64,
    state_since_ms: u64,

    /// Janela pós-rejeição de transiente: true = bloco conta como "acima do limiar".
    occupancy_window: VecDeque<bool>,
    occupancy_above_count: usize,

    /// Contagem de blocos brutos consecutivos acima do limiar (para rejeitar transientes curtos).
    raw_above_run_ms: u64,

    noise_floor_history: VecDeque<f32>,
    noise_floor_db: f32,

    below_release_ms: u64,
    critical_since_ms: Option<u64>,
    cooldown_until_ms: Option<u64>,
    ms_since_escalation_step: u64,
    escalation: u32,

    current_alert_id: Option<u64>,
    alert_started_ms: u64,
    alert_peak_level: u8,
    next_alert_id: u64,

    recent_alert_ends_ms: VecDeque<u64>,
    fatigue_active_until_ms: Option<u64>,
}

impl DetectorEngine {
    pub fn new(config: DetectionConfig) -> Self {
        Self {
            config,
            state: DetectorState::Idle,
            total_ms: 0,
            state_since_ms: 0,
            occupancy_window: VecDeque::new(),
            occupancy_above_count: 0,
            raw_above_run_ms: 0,
            noise_floor_history: VecDeque::new(),
            noise_floor_db: -60.0,
            below_release_ms: 0,
            critical_since_ms: None,
            cooldown_until_ms: None,
            ms_since_escalation_step: 0,
            escalation: 0,
            current_alert_id: None,
            alert_started_ms: 0,
            alert_peak_level: 0,
            next_alert_id: 1,
            recent_alert_ends_ms: VecDeque::new(),
            fatigue_active_until_ms: None,
        }
    }

    pub fn state(&self) -> DetectorState {
        self.state
    }

    pub fn noise_floor_db(&self) -> f32 {
        self.noise_floor_db
    }

    pub fn config(&self) -> &DetectionConfig {
        &self.config
    }

    /// Troca os parâmetros sem perder o estado corrente (piso de ruído, janela de
    /// ocupação, alerta em curso). Necessário para que ajustar os limiares na UI
    /// tenha efeito imediato, sem religar o monitoramento.
    pub fn set_config(&mut self, config: DetectionConfig) {
        self.config = config;
        // A janela de sustentação pode ter encolhido: descarta o excedente mais
        // antigo mantendo a contagem coerente.
        let window_blocks = (self.config.sustain_window_ms / BLOCK_MS).max(1) as usize;
        while self.occupancy_window.len() > window_blocks {
            if let Some(removed) = self.occupancy_window.pop_front() {
                if removed {
                    self.occupancy_above_count -= 1;
                }
            }
        }
    }

    pub fn pause(&mut self) {
        self.transition_to(DetectorState::Paused);
    }

    pub fn resume(&mut self) {
        if self.state == DetectorState::Paused {
            self.transition_to(DetectorState::Idle);
        }
    }

    pub fn set_error(&mut self) {
        self.transition_to(DetectorState::Error);
    }

    /// Processa um bloco (~10ms) e retorna os eventos gerados nesse passo.
    pub fn process_block(&mut self, level: u8, db_smooth: f32) -> Vec<EngineEvent> {
        self.total_ms += BLOCK_MS;
        let mut events = Vec::new();

        if matches!(self.state, DetectorState::Paused | DetectorState::Error) {
            return events;
        }

        let prev_state = self.state;
        self.update_noise_floor(db_smooth);

        let is_voice = db_smooth > self.noise_floor_db + self.config.voice_gate_offset_db;
        let raw_above = is_voice && level as u32 >= self.config.warn_threshold as u32;

        if raw_above {
            self.raw_above_run_ms += BLOCK_MS;
        } else {
            self.raw_above_run_ms = 0;
        }

        let transient_min = if self.config.sustain_window_ms == 0 {
            0
        } else {
            TRANSIENT_MIN_MS.min(self.config.sustain_window_ms / 2)
        };
        let counts_as_above = raw_above && self.raw_above_run_ms >= transient_min;

        self.push_occupancy(counts_as_above);

        let window_blocks = (self.config.sustain_window_ms / BLOCK_MS).max(1) as usize;
        let occupancy = if self.occupancy_window.len() >= window_blocks {
            self.occupancy_above_count as f32 / self.occupancy_window.len() as f32
        } else {
            0.0
        };

        match self.state {
            DetectorState::Idle => {
                let should_trigger = if self.config.sustain_window_ms == 0 {
                    raw_above
                } else {
                    self.raw_above_run_ms >= self.config.sustain_window_ms
                        || occupancy >= self.config.occupancy_ratio
                };

                if should_trigger {
                    self.escalation = 0;
                    self.ms_since_escalation_step = 0;
                    self.transition_to(DetectorState::Warning);
                    events.push(self.start_alert(level));
                }
            }
            DetectorState::Warning | DetectorState::Critical => {
                self.alert_peak_level = self.alert_peak_level.max(level);

                let release_level = self
                    .config
                    .warn_threshold
                    .saturating_sub(self.config.hysteresis);
                // Encerrar também quando não há mais voz: com limiares baixos
                // `release_level` satura em 0 e `level < 0` nunca é verdade para
                // u8, o que prendia o detector em alerta permanente e impedia
                // qualquer alerta futuro (que só nasce a partir de Idle).
                if level < release_level || !is_voice {
                    self.below_release_ms += BLOCK_MS;
                } else {
                    self.below_release_ms = 0;
                }

                if self.below_release_ms >= self.config.release_ms {
                    let fatigue_before = self.fatigue_active_until_ms;
                    let ended = self.end_alert();
                    events.push(ended);
                    if self.fatigue_active_until_ms.is_some() && fatigue_before.is_none() {
                        events.push(EngineEvent::FatigueWarning);
                    }
                    self.transition_to(DetectorState::Cooldown);
                } else if self.state == DetectorState::Warning {
                    match self.critical_since_ms {
                        None => {
                            if level >= self.config.critical_threshold {
                                self.critical_since_ms = Some(self.total_ms);
                            }
                        }
                        Some(since) => {
                            if level < self.config.critical_threshold {
                                self.critical_since_ms = None;
                            } else if self.total_ms - since >= self.config.critical_hold_ms {
                                self.escalation = self.max_escalation_step();
                                self.transition_to(DetectorState::Critical);
                            }
                        }
                    }
                    self.step_escalation();
                } else {
                    self.step_escalation();
                }
            }
            DetectorState::Cooldown => {
                if let Some(until) = self.cooldown_until_ms {
                    if self.total_ms >= until {
                        self.cooldown_until_ms = None;
                        self.transition_to(DetectorState::Idle);
                    }
                }
            }
            DetectorState::Paused | DetectorState::Error => {}
        }

        if self.state != prev_state {
            events.push(EngineEvent::StateChanged {
                state: self.state,
                escalation: self.escalation,
                since: self.state_since_ms,
            });
        }

        events
    }

    fn max_escalation_step(&self) -> u32 {
        5
    }

    fn step_escalation(&mut self) {
        self.ms_since_escalation_step += BLOCK_MS;
        if self.ms_since_escalation_step >= self.config.escalation_step_ms {
            self.ms_since_escalation_step = 0;
            self.escalation = (self.escalation + 1).min(self.max_escalation_step());
        }
    }

    fn push_occupancy(&mut self, above: bool) {
        let window_blocks = (self.config.sustain_window_ms / BLOCK_MS).max(1) as usize;
        self.occupancy_window.push_back(above);
        if above {
            self.occupancy_above_count += 1;
        }
        if self.occupancy_window.len() > window_blocks {
            if let Some(removed) = self.occupancy_window.pop_front() {
                if removed {
                    self.occupancy_above_count -= 1;
                }
            }
        }
    }

    /// Piso de ruído adaptativo: percentil 10 dos últimos 30s, só atualizado em Idle.
    fn update_noise_floor(&mut self, db: f32) {
        if self.state != DetectorState::Idle {
            return;
        }
        let max_samples = (NOISE_FLOOR_WINDOW_MS / BLOCK_MS) as usize;
        self.noise_floor_history.push_back(db);
        if self.noise_floor_history.len() > max_samples {
            self.noise_floor_history.pop_front();
        }
        if self.noise_floor_history.len() >= 20 {
            let mut sorted: Vec<f32> = self.noise_floor_history.iter().copied().collect();
            sorted.sort_by(|a, b| a.partial_cmp(b).unwrap());
            let idx = (sorted.len() as f32 * 0.10) as usize;
            self.noise_floor_db = sorted[idx.min(sorted.len() - 1)];
        }
    }

    fn start_alert(&mut self, level: u8) -> EngineEvent {
        let id = self.next_alert_id;
        self.next_alert_id += 1;
        self.current_alert_id = Some(id);
        self.alert_started_ms = self.total_ms;
        self.alert_peak_level = level;
        self.below_release_ms = 0;
        self.critical_since_ms = None;
        EngineEvent::AlertStart {
            id,
            level,
            intensity: self.escalation,
        }
    }

    fn end_alert(&mut self) -> EngineEvent {
        let id = self.current_alert_id.take().unwrap_or(0);
        let duration_ms = self.total_ms - self.alert_started_ms;
        let peak = self.alert_peak_level;
        self.current_alert_id = None;

        self.recent_alert_ends_ms.push_back(self.total_ms);
        while let Some(&front) = self.recent_alert_ends_ms.front() {
            if self.total_ms - front > 60_000 {
                self.recent_alert_ends_ms.pop_front();
            } else {
                break;
            }
        }
        if self.config.anti_fatigue
            && self.recent_alert_ends_ms.len() as u32 >= self.config.anti_fatigue_count
            && self.fatigue_active_until_ms.is_none()
        {
            self.fatigue_active_until_ms = Some(self.total_ms + 120_000);
        }

        EngineEvent::AlertEnd {
            id,
            duration_ms,
            peak_level: peak,
        }
    }

    fn effective_cooldown_ms(&self) -> u64 {
        if let Some(until) = self.fatigue_active_until_ms {
            if self.total_ms < until {
                return self.config.cooldown_ms * 2;
            }
        }
        self.config.cooldown_ms
    }

    fn transition_to(&mut self, state: DetectorState) {
        if self.state == state {
            return;
        }
        self.state = state;
        self.state_since_ms = self.total_ms;
        if state == DetectorState::Cooldown {
            self.cooldown_until_ms = Some(self.total_ms + self.effective_cooldown_ms());
        }
        if state == DetectorState::Idle {
            self.occupancy_window.clear();
            self.occupancy_above_count = 0;
            self.raw_above_run_ms = 0;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_config() -> DetectionConfig {
        DetectionConfig {
            warn_threshold: 62,
            critical_threshold: 80,
            hysteresis: 8,
            sustain_window_ms: 2000,
            occupancy_ratio: 0.35,
            release_ms: 1200,
            cooldown_ms: 4000,
            critical_hold_ms: 3000,
            voice_gate_offset_db: 12.0,
            anti_fatigue: true,
            anti_fatigue_count: 5,
            escalation_step_ms: 2500,
        }
    }

    /// Alimenta blocos de 10ms com `level` (voz garantida via db bem acima do piso)
    /// por `duration_ms`, depois volta ao silêncio.
    fn feed_level(engine: &mut DetectorEngine, level: u8, duration_ms: u64) -> Vec<EngineEvent> {
        let mut all = Vec::new();
        let blocks = duration_ms / BLOCK_MS;
        for _ in 0..blocks {
            all.extend(engine.process_block(level, -10.0));
        }
        all
    }

    fn feed_silence(engine: &mut DetectorEngine, duration_ms: u64) -> Vec<EngineEvent> {
        let mut all = Vec::new();
        let blocks = duration_ms / BLOCK_MS;
        for _ in 0..blocks {
            all.extend(engine.process_block(5, -55.0));
        }
        all
    }

    fn has_alert_start(events: &[EngineEvent]) -> bool {
        events
            .iter()
            .any(|e| matches!(e, EngineEvent::AlertStart { .. }))
    }

    #[test]
    fn short_shout_does_not_trigger() {
        let mut engine = DetectorEngine::new(test_config());
        feed_silence(&mut engine, 500);
        // grito de 150ms: menor que o mínimo de occupancy sobre a janela de 2s
        let events = feed_level(&mut engine, 90, 150);
        assert!(!has_alert_start(&events));
        assert_eq!(engine.state(), DetectorState::Idle);
    }

    #[test]
    fn sustained_loud_speech_triggers_within_sustain_window() {
        let mut engine = DetectorEngine::new(test_config());
        feed_silence(&mut engine, 500);
        // fala alta contínua muito acima do limiar por mais que a janela inteira
        let events = feed_level(&mut engine, 90, 2200);
        assert!(
            has_alert_start(&events),
            "esperava AlertStart dentro de {}ms",
            2200
        );
        assert_eq!(engine.state(), DetectorState::Warning);
    }

    #[test]
    fn hysteresis_prevents_oscillation_at_threshold() {
        let mut engine = DetectorEngine::new(test_config());
        feed_silence(&mut engine, 500);
        feed_level(&mut engine, 90, 2200);
        assert_eq!(engine.state(), DetectorState::Warning);

        // Nível cai para logo abaixo do warnThreshold mas ainda acima de threshold-hysteresis (54).
        // Não deve sair de Warning porque a histerese exige cair abaixo de 54.
        for _ in 0..50 {
            engine.process_block(60, -20.0);
        }
        assert_eq!(
            engine.state(),
            DetectorState::Warning,
            "não deveria oscilar de volta para Idle"
        );
    }

    /// Com o limiar baixo, `warn - hysteresis` satura em 0 e `level < 0` é
    /// impossível para u8 — o alerta nunca liberava e o detector ficava preso em
    /// Warning/Critical para sempre, matando todos os alertas seguintes.
    #[test]
    fn alert_releases_even_when_threshold_below_hysteresis() {
        let config = DetectionConfig {
            warn_threshold: 1,
            hysteresis: 8,
            ..test_config()
        };
        let mut engine = DetectorEngine::new(config);
        feed_silence(&mut engine, 500);
        feed_level(&mut engine, 90, 2200);
        assert!(
            matches!(engine.state(), DetectorState::Warning | DetectorState::Critical),
            "deveria ter aberto alerta"
        );

        let events = feed_silence(&mut engine, 3000);
        assert!(
            events.iter().any(|e| matches!(e, EngineEvent::AlertEnd { .. })),
            "o alerta precisa encerrar quando a pessoa para de falar"
        );
        assert_ne!(engine.state(), DetectorState::Critical, "não pode ficar preso");
    }

    /// Falar alto, ficar quieto e falar alto de novo tem que gerar um segundo
    /// alerta — o sintoma relatado era "o bip só toca uma vez".
    #[test]
    fn second_alert_fires_after_cooldown_expires() {
        let mut engine = DetectorEngine::new(test_config());
        feed_silence(&mut engine, 500);

        assert!(has_alert_start(&feed_level(&mut engine, 90, 2200)), "1o alerta");
        // Silêncio suficiente para encerrar (release 1200ms) e vencer o cooldown (4000ms).
        feed_silence(&mut engine, 6000);
        assert_eq!(engine.state(), DetectorState::Idle, "deveria voltar para Idle");

        assert!(
            has_alert_start(&feed_level(&mut engine, 90, 2200)),
            "2o alerta deveria disparar depois do cooldown"
        );
    }

    #[test]
    fn cooldown_blocks_immediate_second_alert() {
        let mut engine = DetectorEngine::new(test_config());
        feed_silence(&mut engine, 500);
        feed_level(&mut engine, 90, 2200);
        assert_eq!(engine.state(), DetectorState::Warning);

        // Cai abaixo do release por tempo suficiente para encerrar o alerta.
        let events = feed_level(&mut engine, 10, 1300);
        let ended = events
            .iter()
            .any(|e| matches!(e, EngineEvent::AlertEnd { .. }));
        assert!(ended, "esperava AlertEnd após queda sustentada");
        assert_eq!(engine.state(), DetectorState::Cooldown);

        // Novo grito alto imediatamente após: não deve reabrir alerta durante o cooldown.
        let events2 = feed_level(&mut engine, 95, 500);
        assert!(
            !has_alert_start(&events2),
            "cooldown deveria bloquear novo alerta imediato"
        );
        assert_eq!(engine.state(), DetectorState::Cooldown);
    }

    #[test]
    fn immediate_mode_triggers_instantly_on_first_block() {
        let config = DetectionConfig {
            sustain_window_ms: 0,
            ..test_config()
        };
        let mut engine = DetectorEngine::new(config);
        feed_silence(&mut engine, 500);

        // Um único bloco de 10ms com voz alta deve acionar o alerta imediatamente em modo 0ms
        let events = engine.process_block(90, -10.0);
        assert!(
            has_alert_start(&events),
            "esperava disparo instantâneo no primeiro bloco em modo 0ms"
        );
        assert_eq!(engine.state(), DetectorState::Warning);
    }

    #[test]
    fn short_sustain_window_triggers_within_configured_time() {
        let config = DetectionConfig {
            sustain_window_ms: 500,
            ..test_config()
        };
        let mut engine = DetectorEngine::new(config);
        feed_silence(&mut engine, 500);

        // Falar por 300ms não deve disparar se configurado para 500ms com occupancy_ratio
        let events_short = feed_level(&mut engine, 90, 200);
        assert!(!has_alert_start(&events_short));

        // Mais 350ms totalizando 550ms deve disparar
        let events_more = feed_level(&mut engine, 90, 350);
        assert!(
            has_alert_start(&events_more),
            "deveria disparar após atingir a janela de 500ms"
        );
    }
}

