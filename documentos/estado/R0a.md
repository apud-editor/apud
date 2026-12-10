# Estado da V2: R0a (a moldura parada)

Modelo: **Sonnet** (CSS, testes e documentação). É a etapa 0a da reforma de UX e UI (decisão 39, atualizada em 10/12/2026): o defeito mais urgente, que aparece em todas as telas. **Nada mudou no formato dos arquivos nem no PDF** (não há conversão a escrever).

## O defeito
No vídeo do Francisco (10/12/2026, Windows), a moldura do Apud se mexia: no Painel, a janela inteira rolava como uma página da web (o cabeçalho subia e sumia, com uma barra de rolagem na borda da janela, e puxava um pouco para baixo no começo, como um elástico); no editor, o título e o Exportar saíam do alto, e sobravam os menus, quando a roda continuava além do fim do texto; no painel de Referências, o conteúdo deslizava para o lado e cortava o começo das palavras ("eferências", "uscar por DOI"). Os dois últimos quadros do vídeo mostram também a moldura inteira deslocada para a esquerda com a gaveta aberta.

## A causa
A moldura era só *escondida* (`overflow: hidden`), e não travada. O que está escondido continua rolável de três jeitos:
1. **A roda encadeada:** a roda chega ao fim do texto e o resto da rolagem passa para a página (o `body` não travava nada).
2. **O foco e o `scrollIntoView`:** o navegador revela o item que recebe o foco e, para isso, rola até o que está `overflow: hidden`. Reproduzido no Chrome daqui: o menu **Inserir** (a lista tem uns 870 px) passava 150 px do pé da janela e, com as setas, a `.tela` rolava 150 px (o cabeçalho ia a −150 px). Com um menu mais curto, ou uma janela mais alta, não aparece.
3. **As peças soltas fora da janela:** uma peça `position: absolute` sem pai posicionado tem como pai a página, e alarga a rolagem dela (o `overflow: hidden` da `.tela` não a corta). Com uma peça de teste, o cabeçalho foi a −910 px.

**O que não deu para reproduzir daqui:** o Painel inteiro rolando e a gaveta deslizando para o lado só aparecem no Windows (WebView2); no Chrome daqui, esses casos já ficavam parados. A causa exata ali (o elástico do topo, o tamanho da janela sem barra de título com o zoom do Windows) não foi isolada, mas a correção abaixo tira a rolagem da página e da `.tela` em qualquer caso, e o Francisco confere no Windows (pendência 41, já resolvida).

## O que mudou (`src/App.css`)
- **`html`:** altura 100%, `overflow: hidden` e `overscroll-behavior: none` (sem o elástico).
- **`body`:** `position: fixed; inset: 0; overflow: clip; overscroll-behavior: none`. Preso na janela, com `clip`, que não rola nem por código. As janelas (position: fixed) não são cortadas por ele. `#root` com altura 100%.
- **`.tela`:** `height: 100%` (a altura da janela, e não `100vh`), `position: relative` (as peças soltas passam a ser dela, e ela as corta) e `overflow: clip`.
- **`.mn-lista`** (o menu da barra): `max-height: calc(100vh - 120px)` e `overflow-y: auto`. O Inserir cabe na janela e rola por dentro (com a roda e com as setas).
- **`.tabela`** (a do Painel): `overflow: clip`, no lugar de `hidden`. **`.painel` e `.gaveta`:** `overflow-x: clip` junto com o `overflow: auto`: rolam na vertical e não deslizam para o lado, nem por código (conferido: o Chromium do WebView2 aceita `clip` num eixo e `auto` no outro).
- **`CLAUDE.md`:** a regra, numa linha: "A moldura nunca rola: só as áreas de conteúdo rolam, e só na vertical (R0a)."

## Decisões do Claude (para o Francisco ver)
1. **A folha do texto e a Estrutura não ganharam `overflow-x: clip`:** um quadro largo ou um título comprido ficaria cortado sem como ver o resto (entrou como "ver no uso" em `pendencias.md`).
2. **O menu longo rola por dentro**, em vez de encolher o texto ou abrir para cima: é o que o Word faz. O último item aparece cortado no pé, o que mostra que há mais.
3. **As janelinhas (o ⚙ e o "@"):** com a correção, a janelinha do ⚙ acompanha o texto (andou exatamente os 150 px que a folha rolou) e não empurra a página; a do "@" no último bloco, perto do pé, também não mexe a moldura. **Não sobrou nada para a etapa 0c.**

## Como foi testado (daqui)
- **Teste automático novo** (`src/tema/tema.test.ts`, "CSS: a moldura parada (R0a)", 4 testes): lê o CSS e falha sem a correção (conferido: os 4 falharam antes, os 21 do arquivo passam agora). O vitest não desenha a tela, então ele vigia as regras que seguram a moldura.
- **Num Chrome de verdade** (Playwright, fora do repositório, com o `npm run trabalho-de-teste`, 27 obras): depois de cada ação, a página, a `.tela`, a gaveta e o cabeçalho com rolagem 0. Os cinco casos de "O que vigiar": **(1)** a roda sobre o cabeçalho, os menus, a barra de ferramentas e a de status, e **além do fim do texto**; **(2)** a janelinha do "@" e a do ⚙ no último bloco; **(3)** Tab×40 e o foco no campo de busca do painel de Referências; **(4)** 1000 × 700 com o zoom em 125% e em 150%; **(5)** o texto, a gaveta, a Prévia (17739 px de conteúdo em 488) e a rolagem por código do arrastar continuam rolando. Mais os menus Inserir, Modelo e Referências com ↓×40, o Painel e as janelas Exportar e Configurações (Ctrl+,). Quatro configurações: 1400 × 800 no claro, 1000 × 700 no escuro, e o zoom em 125% e em 150% (este com movimento reduzido). **Antes da correção** só o Inserir a 1400 × 800 falhava (−150 px); **depois, nada falha, sem erros no console.**
- A conferência visual (os dois temas, o menu Inserir, a gaveta, o Painel, as janelas e a Prévia) não mostrou nenhuma mudança de disposição.

## O que o Francisco conferiu (Windows)
**Conferido pelo Francisco em 10/12/2026, com tudo certo** (a pendência 41 passou para as resolvidas). O que foi conferido:
1. **Rolar sobre o cabeçalho do Painel** com o touchpad e com a roda: o cabeçalho não sobe, nenhuma barra de rolagem aparece na borda da janela e não há elástico. Rolar a lista até o fim e continuar rolando.
2. **No editor,** rolar o texto até o fim e continuar: o título e o Exportar ficam no lugar. Rolar sobre o cabeçalho e sobre os menus: nada se mexe. Abrir o menu Inserir e descer com as setas até o fim.
3. **No painel de Referências,** abrir (o ícone do livro), apertar Tab até o campo de busca e rolar: "Referências" e "Buscar por DOI" aparecem inteiros, sem deslizar para o lado.
4. **Com o zoom do Windows em 125% e em 150%,** repetir 1 a 3.

## Para a frente
- Se algo da moldura ainda se mexer no Windows, a causa não é nenhuma das três acima: o próximo passo é medir ali `document.scrollingElement.scrollTop` e o `scrollTop` e o `scrollLeft` da `.tela` e da `.gaveta` (o roteiro está descrito acima).
- O documento "Apud: reforma da UX e da UI, com o sistema de design" ainda não está no repositório; quando o Francisco o exportar em Markdown, entra em `documentos/consulta/reforma-ux-ui.md`, e a decisão 39 do plano passa a apontar para ele.
