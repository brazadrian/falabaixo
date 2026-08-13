# Contribuindo com o FalaBaixo 🎙️✨

Obrigado pelo seu interesse em contribuir com o **FalaBaixo**! Toda ajuda é muito bem-vinda, seja criando novos modelos de alertas visuais, melhorando o algoritmo de áudio, traduzindo o app ou reportando bugs.

---

## 🛠️ Como Começar

### Pré-requisitos
- **Node.js** (v18+) e `npm`
- **Rust** (versão estável mais recente via [rustup](https://rustup.rs))
- No Linux: `libwebkit2gtk-4.1-dev`, `build-essential`, `libasound2-dev`, `libpipewire-0.3-dev`

### Passos de Instalação Local

1. Clone o repositório:
   ```bash
   git clone https://github.com/jhonatacbarros/falabaixo.git
   cd falabaixo
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. Inicie o ambiente de desenvolvimento (com Hot Reload):
   ```bash
   npm run tauri dev
   ```

---

## 🧪 Rodando os Testes

Antes de enviar um Pull Request, certifique-se de que todos os testes passam:

```bash
# Testes do Frontend (TypeScript / Vitest)
npm test

# Testes do Backend (Rust)
cd src-tauri && cargo test

# Verificação de Tipagem e Build
npm run build
```

---

## 🌿 Padrão de Branches e Commits

- Utilize **Conventional Commits**:
  - `feat(overlay): adiciona novo modelo de alerta de texto dinâmico`
  - `fix(audio): corrige cálculo de ganho em microfones USB`
  - `docs(readme): atualiza instruções de build para Windows`
  - `refactor(cockpit): melhora performance do seletor de perfis`

- Crie branches descritivas:
  - `feature/nome-da-feature`
  - `fix/nome-do-bug`

---

## 🧩 Criando Novos Recursos

- Quer adicionar um novo **Modelo de Alerta Visual**? Consulte a skill [add-visual-model](file:///.agents/skills/add-visual-model/SKILL.md).
- Quer adicionar um novo **Modelo Sonoro**? Consulte a skill [add-sound-model](file:///.agents/skills/add-sound-model/SKILL.md).
- Para entender a arquitetura completa, leia o [ARCHITECTURE.md](file:///ARCHITECTURE.md).

---

## 🤝 Processo de Pull Request

1. Abra uma Issue para discutir ideias maiores antes de começar a codificar.
2. Faça fork do repositório e crie sua branch.
3. Garanta que testes e builds passem sem avisos.
4. Abra o PR utilizando o nosso template padrão.
