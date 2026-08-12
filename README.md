# FalaBaixo

> Seu fone não te avisa. Ele sim.

Monitor de volume de voz para desktop. Escuta o microfone localmente,
calcula o quão alto você está falando e dispara um alerta visual + sonoro
quando você passa do ponto — pensado para quem joga de madrugada de fone
fechado e não percebe que está incomodando quem dorme por perto.

**Privacidade em uma frase:** o áudio existe só em memória, por
milissegundos; nada é gravado, nada sai da máquina, zero telemetria por
padrão.

## Stack

Tauri v2 + React 18 + TypeScript + Vite. Backend de áudio/detecção/alertas
em Rust (`src-tauri/`); frontend de configuração em React (`src/`).

Plataformas: macOS (arm64 + x64) e Windows 10/11 (x64).

## Rodando localmente

Pré-requisitos: [Rust](https://rustup.rs), Node 20+, e as dependências de
sistema do Tauri para a sua plataforma (veja o [guia oficial](https://v2.tauri.app/start/prerequisites/)).

```bash
npm install
npm run tauri dev
```

## Scripts

| Comando | O que faz |
|---|---|
| `npm run tauri dev` | Roda o app completo (Rust + frontend) em modo dev |
| `npm run dev` | Só o frontend, no navegador (sem os comandos Tauri) |
| `npm run build` | Type-check + build de produção do frontend |
| `npm run test` | Testes do frontend (Vitest) |
| `cargo test` (em `src-tauri/`) | Testes do backend Rust |
| `cargo clippy -- -D warnings` (em `src-tauri/`) | Lint estrito do backend |

## Estrutura

```
src/                 # React — página única de configuração + overlay de alerta
src-tauri/src/
  audio/             # captura (cpal) + análise de nível (RMS/dBFS)
  detector/          # máquina de estados do alerta + calibração
  alerts/            # overlay visual + síntese/playback de som
  platform/          # integrações específicas de macOS/Windows
  config/            # schema + persistência (tauri-plugin-store)
  tray.rs            # ícone de bandeja
  stats.rs           # estatísticas locais agregadas
docs/                # PERMISSIONS.md, TROUBLESHOOTING.md
```

## Documentação

- [docs/PERMISSIONS.md](docs/PERMISSIONS.md) — o que o app pede, por quê, e como conceder
- [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) — guia de problemas comuns

## Contribuindo

Commits seguem [Conventional Commits](https://www.conventionalcommits.org/)
(`feat:`, `fix:`, `chore:`, ...). CI (`.github/workflows/ci.yml`) roda
`cargo fmt --check`, `cargo clippy -D warnings`, `cargo test`, `tsc
--noEmit`, `vitest run` e `vite build` em macOS e Windows a cada push/PR.
