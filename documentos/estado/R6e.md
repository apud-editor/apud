# Estado da V2: R6e (a Prévia)

Modelo: o prompt pediu **Sonnet**, e a parte foi feita no Sonnet 5.5. Trilha A, depois da R6d (a última da trilha). Roda junto com a R6i em outra sessão: quem entrar por segundo no `main` refaz o PR sobre ele e confere a ordem das camadas de novo. **Depois da R6e e da R6i no `main`:** a R6h-2 roda sozinha; depois, a R6j e a R6k juntas.

## O que mudou
### A Prévia (M-43; itens 19 e 20 de `pendencias.md`)
- **Na gaveta de 560 px** (`src/telas/Previa.tsx`, estilo novo em `src/estilo/previa.css`, que entrou na lista de telas refeitas de `src/pecas/estilo-das-pecas.test.ts`): o cabeçalho de gaveta (título "Prévia" e "Página X de N", ou "atualizando" com a abelhinha), **"Atualizar ▾"**, "Ampliar"/"Reduzir" e o ✕; o miolo com a moldura `moldura-previa` e as páginas em `folha` com `sombra-folha`, nos dois temas. As páginas ganharam fundo próprio (um quadro branco atrás do desenho, em porcentagem), porque a sombra da folha é uma sombra de caixa.
- **"Atualizar ▾"** (escolha do Francisco nas fotos, 17/12/2026, como o "Recompilar" do Overleaf): o botão com o ícone de setas em círculo (`refresh` da Iconoir) refaz a Prévia agora; a setinha colada a ele abre a janelinha "Atualizar a Prévia", com o interruptor "Automaticamente" e o "?". A linha "Atualizar sozinha" embaixo do cabeçalho saiu, e a página ganhou esse espaço. Com a Prévia desatualizada (a automática desligada e o texto mudado), o botão e a setinha ficam em destaque. Nas Preferências, a linha virou "Prévia atualiza automaticamente".
- **"Reduzir" com o ícone que faz par com o "Ampliar"** (pedido do Francisco): o `collapse` da Iconoir (as quatro setas para dentro). A tabela de ícones (`reforma-decisoes-visual.md`, seção 4) ganhou "Ampliar e reduzir" e "Atualizar".
- **Os dois carregandos** (R4b-6): o **grande** no miolo, enquanto a primeira página não chega ("Montando as páginas…"), e o **pequeno** ao lado do título ("atualizando"), quando a Prévia refaz sem tirar a página que está à vista (só aparece se demora mais de 0,3 s, como todo carregando pequeno). Os dois entraram nas listas do teste de esperas (`src/marca/abelha.test.ts`).
- **"Ampliar"** (`useAmpliacaoDaPrevia.ts`, `lugar-do-texto.ts`): a partir de 1360 px, a página no tamanho real (a gaveta cresce para 834 px, por cima do texto), e "Reduzir" volta aos 560 px. Abaixo de 1360 px, a Prévia abre como **camada por cima do texto** (a Estrutura fica) e "Ampliar" põe a página no lugar do texto. **A Prévia sempre abre em 560 px (ou como camada), mesmo que tenha sido ampliada antes:** o Apud não lembra a ampliação (item 7).
- **O teclado:** abrir a Prévia não leva o foco para ela (`TelaDoTrabalho.tsx`); o **Esc** (`esc-da-previa.ts`) reduz a Prévia ampliada, e, se ela é uma camada, fecha-a; o foco volta ao texto. Ctrl+F e Ctrl+H, com a Prévia ampliada ou como camada, a reduzem/fecham para o Localizar aparecer. O miolo da Prévia é uma região com foco ("Páginas da Prévia"), para rolar com o teclado.

### As camadas (pendência 30)
`--camada-*` no `src/tema/tema.css` é o **único lugar** onde se escreve quem fica por cima de quem: gaveta, tira de ícones, Localizar, Prévia por cima, barra, cabeçalho, avisos, véu e janelas, menus e janelinhas e dicas. O CSS de cada peça usa a camada pelo nome (nenhum `z-index` solto acima de 3). **O véu das janelas agora cobre o cabeçalho e a barra** do editor. O teste `src/estilo/camadas-da-tela-de-escrita.test.ts` confere a ordem e o uso (e no lugar do `aviso-sobre-a-moldura.test.ts`, que saiu).

### A cor `achado-atual` no escuro (pendência 32)
De #8A6A12 para **#846512** (no `tema.css` e na ficha, seção 2). O teste de contraste da palavra atual do Localizar agora exige **4,5:1** (antes aceitava 4).

## O que a sessão decidiu por não estar nos documentos
1. **Os avisos ficam abaixo do véu** (como a R5e-2 decidiu), embora o prompt os listasse por último; trocar é uma linha no `tema.css` (`--camada-aviso`).
2. **A barra de ferramentas (9) fica acima da Prévia por cima (8)**, para a sombra da barra não ser cortada; a barrinha do Localizar (7) fica sob a Prévia por cima.
3. **A Estrutura fica aberta** quando a Prévia é camada (abaixo de 1360 px); só a Prévia a tira quando a janela é larga o bastante para as duas colunas (>= 1360).
4. **A página ampliada tem 793 px de largura de desenho** (834 px da gaveta, 20 px de cada lado e a linha da borda): é o tamanho real de uma A4. No lugar do texto (janela estreita), a página tem **649 px** (o 1,25 da página de 519 px), e não os 655 da conta antiga.
5. **O selo da norma saiu da Prévia** (o mesmo nome já está no cabeçalho do trabalho); **"Página X de N"** entrou no cabeçalho (R4b-6).
6. **O "Atualizar" e o "Reduzir"** foram mostrados ao Francisco em fotos (três jeitos do "Atualizar"); ele escolheu o "Atualizar ▾" e pediu o nome "Automaticamente" com o interruptor. O título da janelinha ("Atualizar a Prévia") foi escolha da sessão, para o interruptor caber numa palavra só.
7. **O miolo da Prévia tem foco** (`tabIndex 0`), para rolar com o teclado.
8. Regras mortas do estilo antigo (`--glyph_fill` e `--glyph_stroke`, variáveis que nunca existiram) saíram; o CSS antigo da Prévia saiu de `exportacao-e-previa.css`, `opcoes-do-bloco.css` e `topo-e-painel-do-trabalho.css`.
9. A gaveta da direita, quando é camada, cresce para a esquerda **por cima do texto**, e entra deslizando; com "reduzir movimento" só troca.

## Erros corrigidos, cada um com o teste
- **O véu das janelas deixava o cabeçalho e a barra claros** (pendência 30): `camadas-da-tela-de-escrita.test.ts`.
- **A letra do Localizar no escuro ficava em 4,3:1** (pendência 32): `contraste.test.ts`.
- Pelo caminho, o par `perigo` / `hover-perigo` (o aviso de erro da Prévia) entrou na lista de contraste.

## Testes
Novos: `src/estilo/camadas-da-tela-de-escrita.test.ts`, `src/telas/moldura/previa-por-cima.test.tsx` (as camadas, o "Ampliar" que não é lembrado, o Esc em cada caso), `src/telas/previa-na-tela.test.tsx` (o cabeçalho, o carregando grande, "Página X de N", as páginas em porcentagem). Mexidos: `lugar-do-texto.test.ts` (a Prévia como camada e ampliada, nas duas larguras), `paginas-do-svg.test.ts` (qual página está à vista), `contraste.test.ts`, `estilo-das-pecas.test.ts`, `tema.test.ts` (`camada` é medida com nome).

**No Chrome** (Chromium, pelo Playwright): nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, sem erros no console: a Prévia aberta, o carregando grande, o pequeno, "Atualizar ▾" (abrir, ligar e desligar, Esc, clicar duas vezes na setinha), "Ampliar" e "Reduzir", o Esc, o foco que não vai para a Prévia ao abrir, a Prévia que reabre em 560 px, o Ctrl+F e o véu da janela Exportar sobre o cabeçalho e a barra. **Comparação com o `main`** (40 imagens: Trabalhos, Modelos, Biblioteca, Preferências, Novo trabalho, o editor, o Localizar, a Estrutura e o modo foco, em dois temas e duas larguras): nenhuma diferença; a única é a da janela Exportar, que agora escurece o cabeçalho (é o que se queria).

**O PDF, o Word e o Markdown não mudam:** a parte não mexe no conversor; os gabaritos do `npm run conferir-tudo` passaram.

## A conferir no Windows
1. **A Prévia num trabalho grande:** abra a Prévia num trabalho seu grande (o TCC). Veja o **carregando grande** (a abelha e "Montando as páginas…") até a primeira página chegar, e **anote o tempo** que leva. Escreva uma frase: o **carregando pequeno** ("atualizando", ao lado do título) deve aparecer sem a página sumir.
2. **Ampliar:** com a janela larga, aperte "Ampliar": a página fica no tamanho real por cima do texto; "Reduzir" (com as setas para dentro) volta. Feche a Prévia e abra de novo: ela volta pequena.
3. **Atualizar ▾:** clique na setinha ao lado de "Atualizar" e desligue "Automaticamente". Escreva uma frase: "Atualizar" fica azul e aparece a faixa amarela. Aperte "Atualizar": a Prévia se refaz. Ligue de novo e confira nas Preferências que "Prévia atualiza automaticamente" acompanhou.
4. **Janela estreita:** com a janela a uns 1000 px, a Prévia abre por cima do texto (a Estrutura continua); "Ampliar" põe a página no lugar do texto. O Esc fecha.
5. **O teclado:** com o cursor no texto, abra a Prévia pelo ícone da tira: o cursor continua no texto. Esc fecha a camada e o cursor volta.
6. **O véu:** abra "Exportar…": o cabeçalho e a barra de ferramentas escurecem junto com o texto.
7. **O PDF não mudou:** exporte o PDF de um trabalho seu de antes: deve sair igual.
