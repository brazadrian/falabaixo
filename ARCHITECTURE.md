# Arquitetura do FalaBaixo 🏗️

O FalaBaixo é uma aplicação desktop desenvolvida com **Tauri 2.0 (Rust) + React 18 (TypeScript) + Tailwind CSS + Framer Motion**, projetada com foco em **processamento local em tempo real (Local-First)**, baixo consumo de CPU e total privacidade auditável.

---

## 🏛️ Visão Geral dos Componentes

```
┌─────────────────────────────────────────────────────────────────┐
│                      Aplicação FalaBaixo                        │
├───────────────────────────────┬─────────────────────────────────┤
│    Janela Principal (GUI)     │   Overlay Transparente (HUD)    │
│  - Cockpit interativo         │  - 8 Modelos Visuais de Alerta  │
│  - LevelMeter em tempo real   │  - Toast HUD flutuante          │
│  - Ajustes de Detecção / dB   │  - Click-through (sem foco)     │
│  - Biblioteca de Sons / Perfis│  - Renderizado sobre jogos      │
└───────────────┬───────────────┴─────────────────┬───────────────┘
                │ IPC (Events & Tauri Commands)   │
┌───────────────┴─────────────────────────────────┴───────────────┐
│                     Backend Rust (Tauri 2.0)                    │
│  - CPAL Audio Stream (Blocos de 10ms em RAM)                    │
│  - DSP: Curva de Ponderação A (A-weighting) & RMS               │
│  - Detector Engine: Histerese, Gate de Voz (dB), Cooldown       │
│  - Player de Áudio: Síntese procedural & Symphonia MP3/WAV/OGG  │
│  - Window Management: NSMainMenuWindowLevel / Always-on-top     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔊 Pipeline de Processamento de Áudio

1. **Captura em Tempo Real (CPAL)**:
   - O microfone é lido em buffers contínuos de ~10ms (`BLOCK_MS = 10`).
   - O áudio nunca toca o disco; é processado exclusivamente na memória RAM e descartado imediatamente.

2. **DSP e Medição**:
   - **Ponderação A (A-weighting)**: Filtra frequências inaudíveis ou ruídos graves de fundo para aproximar a medição da percepção auditiva humana.
   - **Cálculo de RMS e dBFS**: O valor é convertido de -60 dBFS (piso) a -6 dBFS (teto) para a escala intuitiva 0..100.

3. **Máquina de Estados de Detecção (`detector::engine`)**:
   - **Gate de Voz em dB**: Rejeita sons abaixo de `piso_de_ruido + voiceGateOffsetDb` (ex: teclado mecânico, ventilador).
   - **Tempo de Reação (Sustain Window)**: Exige que a voz permaneça acima do limiar pela janela configurada (0s até 10s) com tolerância de ocupação mínima (`occupancyRatio`).
   - **Histerese e Cooldown**: Evita que o alerta fique piscando e respeita o tempo de descanso configurado entre avisos.

---

## 🖥️ Arquitetura do Overlay

- A janela de overlay roda em uma Webview dedicada (`overlay.html`).
- Possui flags especiais de sistema para permanecer sempre no topo (`always_on_top`, `accepts_first_mouse: false`, `fullscreen: true`, `transparent: true`).
- No macOS, utiliza `NSMainMenuWindowLevel` e `NSWindowCollectionBehaviorCanJoinAllSpaces` para flutuar perfeitamente sobre múltiplos Espaços (Spaces) e jogos Metal.
