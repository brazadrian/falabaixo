# Troubleshooting

## O alerta não aparece no meu jogo

Jogos em **fullscreen exclusivo** (DirectX/Vulkan em modo exclusivo)
bloqueiam qualquer overlay de janela — é uma limitação do sistema
operacional, não um bug do FalaBaixo. Solução: troque o modo de vídeo do
jogo para **Janela sem bordas** (Borderless Windowed). Use o botão
**"Testar sobre o jogo"** na seção Permissões/Visual para confirmar que o
overlay aparece antes de entrar numa partida.

Se mesmo em borderless o alerta não aparecer, configure um fallback em
**Visual → Se o overlay for bloqueado**: notificação do sistema, só som, ou
piscar a barra de tarefas (Windows).

## Está disparando demais

- **Dispara com o som do teclado ou cliques** → aumente `voiceGateOffsetDb`
  (Detecção → Ajustes avançados) ou o limiar de aviso.
- **Dispara com o áudio do próprio jogo** → você provavelmente está em
  alto-falante (não fone), ou o microfone está captando o vazamento do
  fone. Baixe o ganho de entrada ou use um fone fechado.
- **Dispara e para toda hora (oscila)** → aumente a janela de sustentação
  (`sustainWindowMs`) e a histerese.

## Nunca dispara

1. Recalibre (seção Permissões → Calibração).
2. Confira se o microfone certo está selecionado em Detecção.
3. Confirme que o microfone não está mudo no sistema operacional.

## O microfone parou de funcionar com o app aberto

O FalaBaixo tem um watchdog: se o stream de áudio travar por mais de 3
segundos, ele tenta recriar automaticamente (até 3 vezes). Se a permissão
foi revogada enquanto o app rodava, ou o dispositivo foi desconectado, um
banner vermelho aparece explicando o que aconteceu. Se o banner não
desaparecer sozinho, pause e retome o monitoramento manualmente.

## Troquei de fone/microfone e os avisos ficaram estranhos

Recalibre. Se `audio.autoFollowDefaultDevice` estiver ligado (padrão), o
app já migra automaticamente para o novo dispositivo padrão do sistema —
mas os limiares antigos podem não fazer mais sentido no microfone novo.

## O app não aparece mais — sumiu da tela

Fechar a janela principal **minimiza para a bandeja**, não encerra o app
(isso é intencional: o monitoramento continua rodando). Clique no ícone na
bandeja/menu bar e escolha **Abrir FalaBaixo**.

## Onde ficam os logs

Menu **Sobre → Abrir pasta de logs**. Os logs são rotacionados (5 arquivos
de até 2MB cada) e nunca contêm áudio ou transcrição — só eventos técnicos
(nível numérico, mudanças de estado, erros).

## Minha configuração ficou corrompida

O FalaBaixo nunca falha em silêncio: se o `config.json` estiver
corrompido/ilegível, ele é renomeado para
`config.corrupt-<timestamp>.json` na mesma pasta, um novo arquivo com os
padrões é criado, e um banner avisa que isso aconteceu.

## macOS: "FalaBaixo está danificado e não pode ser aberto" ou "Desenvolvedor não verificado"

Como o FalaBaixo é um projeto open source gratuito e independente sem certificado anual pago da Apple ($99/ano), o recurso de segurança Gatekeeper do macOS adiciona uma flag de quarentena a arquivos baixados da internet.

### Como resolver no macOS:
Abra o **Terminal** e execute o comando abaixo:

```bash
# Se você moveu para a pasta Aplicativos:
xattr -cr /Applications/FalaBaixo.app

# Ou se o app está na sua pasta Downloads:
xattr -cr ~/Downloads/FalaBaixo.app
```

Em seguida, abra o app normalmente. Esse comando remove a flag de quarentena imposta pelo navegador.

---

## Windows: Aviso do SmartScreen ("Windows protegeu seu computador")

No Windows, ao abrir instaladores de projetos novos, o SmartScreen pode exibir uma janela azul.
- Clique em **"Mais informações"**
- Em seguida clique em **"Executar assim mesmo"**
