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
  };
  status: {
    monitoring: string;
    paused: string;
    pause: string;
    resume: string;
  };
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
  },
  status: {
    monitoring: "Monitorando",
    paused: "Pausado",
    pause: "Pausar",
    resume: "Retomar",
  },
};
