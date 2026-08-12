export interface TutorialCard {
  title: string;
  body: string;
}

export interface Dictionary {
  appName: string;
  tagline: string;
  meter: {
    title: string;
    stateIdle: string;
    stateWarning: string;
    stateCritical: string;
    stateCooldown: string;
    statePaused: string;
    stateError: string;
    noiseFloor: string;
    bandSilent: string;
    bandWhisper: string;
    bandNormal: string;
    bandLoud: string;
    bandShouting: string;
  };
  status: {
    monitoring: string;
    paused: string;
    pause: string;
    resume: string;
  };
  nav: {
    now: string;
    detection: string;
    visual: string;
    sound: string;
    profiles: string;
    schedule: string;
    permissions: string;
    shortcuts: string;
    tutorials: string;
    about: string;
  };
  sections: {
    detectionTitle: string;
    detectionDesc: string;
    visualTitle: string;
    visualDesc: string;
    soundTitle: string;
    soundDesc: string;
    profilesTitle: string;
    profilesDesc: string;
    scheduleTitle: string;
    scheduleDesc: string;
    permissionsTitle: string;
    permissionsDesc: string;
    shortcutsTitle: string;
    shortcutsDesc: string;
    tutorialsTitle: string;
    tutorialsDesc: string;
    aboutTitle: string;
    aboutDesc: string;
  };
  profiles: {
    active: string;
    activate: string;
  };
  schedule: {
    enabled: string;
    outsideSchedulePause: string;
    outsideScheduleKeep: string;
    addRule: string;
    days: string[];
  };
  shortcuts: {
    togglePause: string;
    snooze10min: string;
    panicStop: string;
  };
  about: {
    version: string;
    openLogs: string;
    resetConfig: string;
    exportConfig: string;
    privacyNote: string;
  };
  tutorials: TutorialCard[];
  visualModels: Record<string, string>;
  soundModels: Record<string, string>;
}

export const ptBR: Dictionary = {
  appName: "FalaBaixo",
  tagline: "Seu fone não te avisa. Ele sim.",
  meter: {
    title: "Nível de voz",
    stateIdle: "Tranquilo",
    stateWarning: "Alto",
    stateCritical: "Gritando",
    stateCooldown: "Esfriando",
    statePaused: "Pausado",
    stateError: "Erro",
    noiseFloor: "Piso de ruído",
    bandSilent: "Silencioso",
    bandWhisper: "Sussurro",
    bandNormal: "Conversa normal",
    bandLoud: "Alto",
    bandShouting: "Gritando",
  },
  status: {
    monitoring: "Monitorando",
    paused: "Pausado",
    pause: "Pausar",
    resume: "Retomar",
  },
  nav: {
    now: "Agora",
    detection: "Detecção",
    visual: "Visual",
    sound: "Som",
    profiles: "Perfis",
    schedule: "Agenda",
    permissions: "Permissões",
    shortcuts: "Atalhos",
    tutorials: "Tutoriais",
    about: "Sobre",
  },
  sections: {
    detectionTitle: "Detecção",
    detectionDesc: "Ajuste os limiares de aviso e crítico, e a intensidade da resposta.",
    visualTitle: "Aviso visual",
    visualDesc: "Escolha o modelo de overlay que aparece na tela quando você fala alto.",
    soundTitle: "Aviso sonoro",
    soundDesc: "Escolha o som e o volume do alerta.",
    profilesTitle: "Perfis",
    profilesDesc: "Conjuntos de configuração que podem ser trocados manualmente ou por agenda.",
    scheduleTitle: "Agenda",
    scheduleDesc: "Troque de perfil automaticamente em certos horários, como o modo madrugada.",
    permissionsTitle: "Permissões",
    permissionsDesc: "O que o FalaBaixo precisa (e não precisa) para funcionar.",
    shortcutsTitle: "Atalhos de teclado",
    shortcutsDesc: "Atalhos globais que funcionam mesmo com o jogo em foco.",
    tutorialsTitle: "Tutoriais",
    tutorialsDesc: "Guias rápidos para os problemas mais comuns.",
    aboutTitle: "Sobre",
    aboutDesc: "Versão, privacidade e manutenção.",
  },
  profiles: {
    active: "Ativo",
    activate: "Ativar",
  },
  schedule: {
    enabled: "Agenda ligada",
    outsideSchedulePause: "Pausar fora da agenda",
    outsideScheduleKeep: "Manter perfil atual fora da agenda",
    addRule: "Adicionar faixa",
    days: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
  },
  shortcuts: {
    togglePause: "Pausar/retomar monitoramento",
    snooze10min: "Soneca de 10 minutos",
    panicStop: "Parar tudo imediatamente",
  },
  about: {
    version: "Versão",
    openLogs: "Abrir pasta de logs",
    resetConfig: "Restaurar configuração padrão",
    exportConfig: "Exportar configuração",
    privacyNote:
      "O FalaBaixo nunca grava, nunca envia áudio para a rede e não tem telemetria por padrão.",
  },
  visualModels: {
    border_pulse: "Borda pulsante",
    screen_flash: "Flash de tela",
    corner_banner: "Faixa de canto",
    vignette: "Vinheta",
    screen_dim: "Escurecer tela",
    shake_frame: "Tremer",
    giant_text: "Texto gigante",
    angry_pet: "Mascote irritado",
  },
  soundModels: {
    soft_chime: "Sino suave",
    beep: "Bip",
    double_beep: "Bip duplo",
    siren: "Sirene",
    static_burst: "Estouro de ruído",
    voice_ptbr: "Voz (fala baixo)",
    heartbeat: "Batida cardíaca",
    custom: "Arquivo customizado",
  },
  tutorials: [
    {
      title: "Como funciona o FalaBaixo",
      body: "O microfone é escutado localmente; o volume vira um número de 0 a 100; se você ficar tempo suficiente acima do limiar, um alerta visual e sonoro dispara. Nada é gravado em nenhum momento.",
    },
    {
      title: "Permissão de microfone (macOS)",
      body: "Vá em Ajustes → Privacidade e Segurança → Microfone e ative o FalaBaixo. Se você tinha negado antes, é preciso conceder por lá — o app não pode reabrir o prompt sozinho.",
    },
    {
      title: "Permissão de microfone (Windows)",
      body: "Em Configurações → Privacidade e segurança → Microfone, ative o acesso ao microfone e a chave 'Permitir que aplicativos da área de trabalho acessem seu microfone'.",
    },
    {
      title: "O alerta não aparece no meu jogo",
      body: "Jogos em fullscreen exclusivo bloqueiam qualquer overlay — é uma limitação do sistema operacional, não um bug. Troque para Janela sem bordas (Borderless Windowed) nas opções gráficas do jogo. Use o botão 'Testar sobre o jogo' para confirmar.",
    },
    {
      title: "Como calibrar bem",
      body: "Calibre num ambiente com o ruído de fundo que você normalmente tem. Fique a uma distância normal do microfone. Recalibre sempre que trocar de fone ou microfone.",
    },
    {
      title: "Está disparando demais ou de menos",
      body: "Disparando com o teclado: suba o limiar ou o ganho de rejeição de ruído. Disparando com o áudio do jogo: você está em alto-falante ou o mic capta o vazamento do fone — reduza o ganho. Nunca dispara: recalibre e confira se o microfone certo está selecionado. Dispara e para toda hora: aumente a janela de sustentação e a histerese.",
    },
    {
      title: "Configurando o modo madrugada",
      body: "Na seção Agenda, configure uma faixa de horário (por padrão 00:00–07:00) e associe ao perfil que você quer usar nesse período.",
    },
    {
      title: "Privacidade: o que o app faz com o áudio",
      body: "O áudio existe apenas em memória, por milissegundos, o tempo de calcular o volume. Nada é salvo em disco, nada é enviado pela rede. As estatísticas guardam só números agregados (picos e médias de volume), nunca o conteúdo da fala.",
    },
    {
      title: "Atalhos de teclado",
      body: "Pausar/retomar, soneca de 10 minutos e parar tudo funcionam globalmente, mesmo com o jogo em foco — configuráveis na seção Atalhos.",
    },
    {
      title: "Desinstalando e removendo dados",
      body: "Desinstale o app normalmente pelo sistema operacional. A configuração e as estatísticas ficam na pasta de dados do app; apague-a manualmente se quiser remover tudo.",
    },
  ],
};
