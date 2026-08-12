# Build e distribuição

## macOS

- Alvo: universal binary (`aarch64-apple-darwin` + `x86_64-apple-darwin`),
  empacotado como `.dmg`.
- **Assinatura e notarização são obrigatórias** para distribuir fora do App
  Store — sem isso, o acesso ao microfone falha de forma errática e o
  Gatekeeper bloqueia a abertura. Veja
  [PERMISSIONS.md](PERMISSIONS.md#assinatura-e-notarização-build-de-distribuição).

```bash
npm run tauri build -- --target universal-apple-darwin
```

> **Nota de ambiente:** em sandboxes sem acesso ao Finder/`hdiutil` (como o
> usado para desenvolver este projeto), `tauri build` compila o binário
> release e monta o `FalaBaixo.app` normalmente, mas o passo final de
> empacotar o `.dmg` (`bundle_dmg.sh`) pode falhar por falta de permissão
> para automação do Finder. Isso não é um problema do código — rodando em
> uma máquina macOS normal (ou no runner `macos-latest` do GitHub Actions),
> o `.dmg` é gerado sem essa restrição.

## Windows

- Alvos: `.msi` (WiX) e `.exe` (NSIS), ambos gerados pelo `tauri build`
  automaticamente para `x86_64`.
- Assinatura de código é recomendada; sem ela, o SmartScreen avisa
  "editor desconhecido" na primeira execução — não é um instalador
  corrompido, é a ausência de assinatura.

```bash
npm run tauri build
```

## CI

`.github/workflows/ci.yml` roda em todo push/PR: `cargo fmt --check`,
`cargo clippy -D warnings`, `cargo test`, `tsc --noEmit`, `vitest run`,
`vite build`, em matriz `macos-latest` + `windows-latest`.

Em uma tag (`v*`), um segundo job builda os instaladores via
[`tauri-apps/tauri-action`](https://github.com/tauri-apps/tauri-action) e
cria um release draft no GitHub. As credenciais de assinatura/notarização
são lidas de secrets do repositório (ver o workflow para a lista completa);
sem elas configuradas, o job ainda builda, só que sem assinar.

## Updater (`tauri-plugin-updater`)

O GOAL pede um updater opt-in com endpoint estático no GitHub Releases.
Isso **não está ativado neste repositório** porque requer uma infra de
release real (chave de assinatura + repositório publicado) que não existe
neste ambiente de desenvolvimento — adicionar o plugin sem isso deixaria o
app com uma feature quebrada em silêncio, o que viola o princípio de
"falha visível, não silenciosa" do próprio produto.

Para ativar quando o projeto tiver um repositório de releases real:

1. Gerar o par de chaves: `npx @tauri-apps/cli signer generate -w ~/.tauri/falabaixo.key`
2. Adicionar `tauri-plugin-updater` ao `Cargo.toml` e ao `package.json`
   (`@tauri-apps/plugin-updater`).
3. Em `tauri.conf.json`, adicionar o bloco `plugins.updater` com a chave
   pública gerada e o endpoint
   (`https://github.com/<org>/<repo>/releases/latest/download/latest.json`).
3. No frontend, checar update **só quando o usuário pedir** ou depois de
   consentimento explícito no onboarding — nunca baixar/instalar
   automaticamente sem confirmação (GOAL §18).
