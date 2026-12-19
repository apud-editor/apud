# Estado da V2: R8c (inserir, a Abertura e a margem)

Modelo: **Sonnet 5.5**. Terceira parte da etapa 8 (as correções da revisão final). Roda ao mesmo tempo que a R8d (a Prévia e o Localizar) e a R8e (as janelinhas): as três mexem no `Editor.tsx`, em pontos diferentes; quem entrar depois refaz sobre o `main` e roda tudo de novo. PDF, Word, Markdown e o formato do `.apud` não mudaram (o que se escreve e se insere é igual; só mudou como se chega lá). A lista dos problemas é `documentos/revisao-final/R7c-lista-final.md`; onde o prompt e a lista diferiram, valeu o prompt.

## As linhas fechadas (números da lista final da R7c)
- **56, o Enter no item vazio da lista:** o cursor vai para um **parágrafo novo logo depois da lista**, como no Word e no Google Docs (isto troca a decisão da R0c, em que o Enter levava o cursor ao bloco de baixo). Se já há um parágrafo vazio logo abaixo, o cursor vai para ele. A frase seguinte nunca entra num título nem num parágrafo que tem texto. O Ctrl+Z desfaz num passo só. O parágrafo vazio continua sem sair no PDF e no Word. Código: `sairDaListaParaOTexto` em `extensoes.ts`.
- **57, Alt+N e Alt+T:** nota de rodapé e tabela, só com o cursor no texto (não numa janela, num campo ou na Abertura; não repetem se a tecla ficar apertada). Aparecem como atalho nas linhas do menu Inserir (`atalhos.ts`, `lista-de-inserir.ts`). **O "/tabela 2x3" não entra** (decisão dele): a promessa saiu de `reforma-decisoes-ux.md`, com a data.
- **58, a Abertura no Inserir e na "/":** o menu Inserir do cabeçalho, o "Inserir ▾" da barra e a "/" têm o grupo **Abertura** (capa, folha de rosto, resumo, sumário e as outras peças do "+ Adicionar"). A fonte é uma só, `opcoesDeAdicionar` (`src/telas/pecas-da-abertura.ts`), a mesma do "+ Adicionar", com as listas do Resumo (idiomas) e da Lista de ilustrações. O que já existe e é único mostra "ir até" e leva até a peça. A peça entra **no lugar que a norma manda, com o foco nela**. Na "/" a Abertura só aparece quando se escreve o nome, com pelo menos duas letras ("/resumo", "/capa"). "Adicionar à abertura…" **saiu do menu Modelo**. O "+ Adicionar" e o "+" entre as peças ficam como estavam. O comentário errado sobre o Sumário em `lista-de-inserir.ts` foi corrigido.
- **3, a lista do Inserir mais curta:** o Francisco escolheu a **proposta A** (19/12/2026): os grupos ficaram Texto, Tabelas e figuras, Notas e remissões, Página, Partes do trabalho e Abertura (o "No texto" tinha 14 linhas), e as três listas (menu, "Inserir ▾" e "/") têm no máximo **420 px de altura** e rolam por dentro (`alturaMaxima` na peça `Menu`). Junto, um defeito que já existia: a roda do mouse **não rolava** um menu comprido, porque o menu se recolocava a cada rolagem e a lista voltava ao topo (`useFlutuar.ts`).
- **30, o "+ Adicionar":** a primeira lista ganhou a busca ("Buscar o que adicionar", com o foco ao abrir), que filtra ao escrever como a "/"; a frase embaixo de "Página em branco" saiu.
- **53, apagar vários blocos:** **sem aviso**, por decisão dele; o Ctrl+Z traz tudo de volta. Só o documento mudou: a decisão R3b em `reforma-decisoes-ux.md` foi atualizada, com a data.
- **23, a alça e o ⚙:** no texto, cada um tem **24 × 24 px**, lado a lado, sem um cobrir o outro, mesmo na margem mínima de 50 px (antes, nela, o ⚙ cobria 12 px da alça). Na Abertura, o grupo de cada cartão e o de cada peça seguem a mesma conta. O círculo do "+" escondido deixou de pegar o mouse (cobria 10 px da linha de cima e da de baixo e as alças). Medido no Chrome, a 1400 e a 1000 px, com a Estrutura e com as Referências abertas, no claro e no escuro: nada "coberto" (o script de áreas de clique ganhou cenas com o mouse numa peça, no texto, e com a coluna aberta).
- **24, um "+" só entre duas faixas:** entre duas faixas com linhas havia dois "+" no mesmo lugar (o do fim da de cima e o do começo da de baixo). O que o mouse alcança é o **do fim da de cima** ("Pôr uma linha depois de …"); o do começo da de baixo continua no Tab. O "+" tem área de clique de 24 × 24 px (era 20).

## O que a sessão decidiu sozinha
- **"Resumo…" e "Lista de ilustrações…" no menu, uma linha por idioma na "/":** no menu a linha abre a segunda lista do "+ Adicionar" (como lá); na "/" a pessoa escreve "/resumo" e já vê Português, Inglês… (com "ir até" no que existe) e "Resumo em outro idioma…".
- **A Abertura na "/" só com duas letras ou mais**, e só no começo de uma palavra do nome ("/t" não despeja a Abertura inteira).
- **Epígrafe** existe como bloco do texto e como peça da Abertura: ficam em grupos diferentes (Texto e Abertura), sem juntar.
- **No Editor de modelo o grupo Abertura não aparece** (não há trabalho em volta).
- **A altura de 420 px** é uma só para as três listas (`ALTURA_DA_LISTA_DE_INSERIR`).

## O que ficou
- O "+" do **começo** de uma faixa que vem depois de outra com linhas só se alcança pelo Tab (decisão acima); se faltar, o do fim da de cima faz o mesmo serviço.
- Nada mais da lista ficou para trás nestas linhas.

## Os testes
Escritos junto ou antes da correção: `enter-no-item-vazio.test.ts`, `atalhos-de-inserir.test.tsx`, `pecas-da-abertura.test.ts`, `margem-do-texto.test.ts` (a alça e o ⚙ cabem sem se cobrir, a partir de 50 px), `abertura-em-cartoes.test.tsx` (um "+" só entre faixas; o círculo escondido não pega o mouse; os pedidos de peça), `menu-de-adicionar.test.tsx` (a busca), `abertura.test.ts` e `pagina-de-titulo.test.ts` (sem frase na página em branco), `menus.test.ts` e `lista-de-inserir.test.ts` (os grupos e a Abertura; "Adicionar à abertura…" fora do Modelo), `editor.test.ts` (a "/" com a Abertura), `Menu.test.tsx` (altura máxima; rolar a lista não recoloca o menu).

## O que foi testado no Chrome (Playwright, claro e escuro, sem erro no console)
- A margem (texto, Abertura com o mouse numa peça, "+" entre peças), a 1400 e a 1000 px, com a Estrutura e com as Referências, antes e depois: `/mnt/project-files/R8c-fotos/`.
- `node scripts/medir-areas-de-clique.mjs`: **nenhum botão menor que 24 × 24 px nem coberto** nas cenas novas.
- As telas vizinhas, antes e depois (Abertura inteira, Editor de modelo com o "Inserir ▾", galeria das peças): a galeria é igual pixel a pixel; a Abertura e o Editor de modelo mudam só no que esta parte mexeu (a alça ao lado do ⚙, os grupos novos).

## A conferir no Windows
1. Escrever uma lista logo antes de um título, apertar Enter duas vezes (no item vazio) e escrever uma frase: ela entra num parágrafo novo entre a lista e o título; Ctrl+Z desfaz.
2. Alt+N (nota de rodapé) e Alt+T (tabela) no texto.
3. Escrever "/resumo" e Enter: o resumo entra na Abertura, no lugar da norma, com o cursor nele.
4. Arrastar um bloco do texto e uma peça da Abertura pela alça (⠿) com o mouse, com a Estrutura e depois as Referências abertas.
