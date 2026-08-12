# Testes

## Automatizados

- **Rust** (`cd src-tauri && cargo test`): RMS de senoide conhecida →
  dBFS esperado; máquina de estados do detector (grito curto não dispara,
  fala sustentada dispara, histerese evita oscilação, cooldown bloqueia
  alerta imediato); migração/merge de config; validações da calibração.
- **Frontend** (`npm run test`): resolução de agenda/perfil ativo,
  incluindo faixas que cruzam a meia-noite.

Rode `cargo clippy -- -D warnings` e `tsc --noEmit` antes de qualquer PR —
é exatamente o que o CI cobra.

## Matriz manual (checklist obrigatório antes de um release)

| Cenário | macOS | Windows |
|---|---|---|
| Permissão negada → tutorial → concedida | ☐ | ☐ |
| Overlay sobre jogo em borderless | ☐ | ☐ |
| Overlay sobre jogo em fullscreen exclusivo (esperado: não aparece → fallback age) | ☐ | ☐ |
| Cliques passam pelo overlay | ☐ | ☐ |
| Multi-monitor: overlay no monitor correto | ☐ | ☐ |
| Trocar de fone com o app rodando | ☐ | ☐ |
| Dormir/hibernar e acordar → volta a monitorar | ☐ | ☐ |
| Abrir no login funciona | ☐ | ☐ |
| Atalho global funciona com jogo em foco | ☐ | ☐ |
| 8 h rodando sem vazar memória | ☐ | ☐ |
