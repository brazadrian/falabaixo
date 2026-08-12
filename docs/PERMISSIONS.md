# Permissões

O FalaBaixo pede exatamente uma permissão: **acesso ao microfone**. Nada de
tela, arquivos, automação ou acessibilidade.

## macOS

1. Na primeira execução (ou na seção **Permissões** da tela principal),
   clique em **Permitir microfone**. O macOS mostra o prompt nativo do TCC
   (Transparency, Consent and Control) — isso só acontece uma vez.
2. Se você já tinha negado antes, o prompt não reaparece sozinho. Vá em
   **Ajustes → Privacidade e Segurança → Microfone** e ative a chave ao lado
   de **FalaBaixo**. Volte ao app — a permissão é detectada automaticamente
   (o app faz polling a cada 5s enquanto a tela de permissões está visível).
3. Em algumas versões do macOS é necessário reiniciar o app depois de
   conceder a permissão pelos Ajustes.

### Assinatura e notarização (build de distribuição)

Um binário não assinado tem a permissão de microfone negada de forma
errática pelo TCC, ou é bloqueado direto pelo Gatekeeper. Para builds de
distribuição:

1. Tenha um certificado **Developer ID Application** válido no keychain (ou
   exportado como `.p12` para uso em CI).
2. Configure `bundle.macOS.signingIdentity` no `tauri.conf.json` ou passe via
   variável de ambiente `APPLE_SIGNING_IDENTITY` no CI.
3. Depois do build, notarize com `xcrun notarytool submit` e faça o staple
   no `.dmg` com `xcrun stapler staple`. O workflow
   `.github/workflows/ci.yml` já está preparado para receber essas
   credenciais via secrets (`APPLE_CERTIFICATE`,
   `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_PASSWORD`,
   `APPLE_TEAM_ID`) — sem elas configuradas, o job de build de instaladores
   simplesmente gera um `.dmg` não assinado (útil para testar localmente,
   não para distribuir).

## Windows

Não existe uma API de "pedir permissão" como no macOS. O FalaBaixo tenta
abrir o stream de áudio; se falhar, classifica o erro:

- **Acesso negado** → provável bloqueio de privacidade do Windows.
- **Dispositivo não encontrado** → nenhum microfone conectado.
- **Dispositivo em uso exclusivo** → outro app monopolizou o microfone.

Para conceder acesso: **Configurações → Privacidade e segurança →
Microfone**, ative **Acesso ao microfone** e **Permitir que os aplicativos
acessem seu microfone**, e role até **Permitir que aplicativos da área de
trabalho acessem seu microfone**.

Assinatura de código no Windows é recomendada mas não obrigatória — sem
ela, o SmartScreen do Windows mostra um aviso de "editor desconhecido" na
primeira execução. Isso é esperado e não indica que o instalador está
corrompido.

## O que o FalaBaixo *não* pede

- Acessibilidade
- Gravação de tela
- Automação / controle de outros apps
- Rede (nenhuma permissão de firewall é necessária — o app não se conecta a
  lugar nenhum)
