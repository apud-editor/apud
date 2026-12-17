# Estado da V2: R6a (a moldura da tela de escrita)

Modelo: o prompt pede **Sonnet**; a sessão rodou no Opus 5.5 (o Francisco foi avisado no começo). É a primeira parte de código da etapa 6 e rodou sozinha: as outras se penduram nela. **A próxima:** as trilhas A e B começam juntas, a R6b e a R6f, em duas sessões.

## O que mudou
**A moldura** é tudo o que fica em volta do texto: o cabeçalho, a barra de ferramentas, as gavetas, a tira de ícones e a barra de estado. Ela foi refeita com as peças de `src/pecas/` e o estilo novo em `src/estilo/moldura.css` (o primeiro arquivo da lista `TELAS_REFEITAS` do teste do estilo). O código novo mora em `src/telas/moldura/`.

1. **O cabeçalho (72 px) e a barra (46 px), uma peça só,** em `superficie`, com a `sombra-topo` embaixo. No cabeçalho: o símbolo, o nome do trabalho, o selo do modelo (abre o menu Modelo), o lugar das marcas de estado (vazio até a R6j e a R6k), "Exportar…" (o botão principal) e o modo foco. Embaixo do nome, os menus.
2. **Os menus do cabeçalho** usam a peça `Menu` (M-18), com os mesmos itens de antes, mais **"Importar…" no menu Arquivo**: ele grava o trabalho, abre a escolha do arquivo e leva para a tela Trabalhos com a mesma janela de conferência de lá. As setas andam entre os menus e, com um aberto, ← e → abrem o vizinho; o Esc devolve o foco ao nome do menu.
3. **A barra de ferramentas:** o botão da Estrutura na ponta esquerda; desfazer e refazer; o tipo do bloco, a letra, o tamanho e a entrelinha como campos com lista (só o desenho novo: clicar neles abre o que abria antes; o comportamento é da R6k); o alinhamento; negrito, itálico, sobrescrito, lista e lista em sequência; citar, tabela, figura, nota e quebra; "Ver elementos" na ponta direita. Os ícones são da peça `Icone`; os cinco que faltavam na tabela foram aprovados pelo Francisco (nota em `reforma-decisoes-visual.md`). O "Inserir ▾" continua com a lista de hoje.
4. **As gavetas** (`GavetaDaMoldura.tsx`): Estrutura 256 px; Referências e Opções do bloco 400 px (340 px abaixo de 1360 px); Prévia 560 px. Cabeçalho de 40 px com o ✕, só o miolo rola, abrem e fecham em 0,24 s (com "reduzir movimento", só trocam). O que vai dentro de cada uma é das outras partes; **a lista da Estrutura é desta** (`Estrutura.tsx`): os títulos com o número em `texto-2`, os níveis recuados, o da seção do cursor marcado em cobalto, e as Referências no fim.
5. **A tira de ícones** (48 px): Referências, Prévia e Opções do bloco, nessa ordem.
6. **O texto no lugar** (`lugar-do-texto.ts` e `useTextoNoLugar.ts`): a coluna de 580 px numa área de 708 px, no centro da janela; ao abrir uma coluna, o texto desliza (a "opção C"). Abaixo de 1360 px, abrir uma coluna tira a Estrutura, e pedi-la nessa hora a abre **por cima do texto**, como camada (escolher um título ou clicar no texto a fecha). O texto nunca fica com menos de 500 px. **Ao deslizar, a linha do cursor fica na mesma altura da tela** (pendência 7; M-16 e M-42).
7. **A barra de estado** (30 px): as palavras à esquerda, "Salvo" com o ponto à direita.
8. **A janela de 1000 px:** os campos encolhem; abaixo de 1360 px, os cinco botões de inserir viram "Inserir ▾" (um botão com menu); abaixo de 1100 px, sobrescrito, lista e lista em sequência vão para o ⋯, e "Ver elementos" fica só com o ícone.
9. **O teclado** (`paradas.ts` e `teclado.ts`): os menus, a barra, a Estrutura e a tira são uma parada do Tab cada (8 paradas até o texto, como a R3a pediu), e dentro delas andam as setas, Home e End; o Tab volta ao último controle usado. **F6** pula de área em área (cabeçalho, barra, Estrutura, texto, coluna da direita, tira, aviso), **Shift+F6** volta, e o **Esc** em qualquer lugar da moldura volta ao texto (M-39, M-70). A aba da gaveta só aponta para o painel quando ele existe (M-77).
10. **Os avisos** (pendência 25, M-55): o `LugarDosAvisos` fica uma vez na raiz (`src/App.tsx`), e as faixas da moldura e do editor viraram `avisar()`: o erro ao salvar (com "Tentar de novo"), o aviso do modelo, "Exportado" (com "Abrir" no programa), "Modelo mudou" (com "Ver o que mudou", que também fica no menu Modelo), o colar (com "Ver o que não veio"), a imagem (preparando e o erro), a marca do idioma e os avisos do texto. Um aviso some em 8 s; o erro, só pelo ✕.
11. **A letra:** a moldura usa `var(--fonte-interface)` (IBM Plex Sans). O texto do trabalho continua na letra de hoje até a R6b.
12. **As licenças no "Sobre o Apud"** (pendência 23): IBM Plex Sans (OFL), Iconoir (MIT) e Lucide (ISC), com o texto das licenças dos ícones.
13. **As quatro cores do Francisco (16/12/2026):** a faixa amarela do campo que falta fica; a cor nova `escolhida` (#FFFFFF claro, #3E3E3E escuro) na escolha entre poucas; `hover-marcado` no escuro em #323D63 (a exceção do contraste saiu); o véu das janelas fica.

## O que a sessão decidiu por não estar nos documentos
Para o Francisco conferir nas fotos.
1. **Onde o texto fica com a Estrutura aberta e nada à direita:** no centro da janela (e não no centro da área que sobra), como a opção C pede; ele só sai do centro quando a folha não deixa.
2. **A janela de 1360 px é a linha** entre "a Estrutura fica ao lado" e "a Estrutura sai" (de 1366 px, o notebook comum, para cima, a regra larga vale).
3. **A Prévia aberta sempre tira a Estrutura,** em qualquer largura (560 + 256 + 708 não cabem em 1400). Até a R6e, a Prévia abre ao lado, e não por cima do texto.
4. **A barra encolhe em dois degraus:** abaixo de 1360 px, o "Inserir ▾"; abaixo de 1100 px, o ⋯ com três botões de formatação. Os campos ficam: tipo 150 (112 abaixo de 1100), letra 176 (150), tamanho 76, entrelinha 88 (80).
5. **O tipo do bloco** mostra, ao passar o mouse, o resumo do que vale no PDF para o bloco (o antigo quadro de valores da barra, que saiu): ele não tinha lugar na barra nova.
6. **O selo do modelo** abre o mesmo menu Modelo do cabeçalho.
7. **As etiquetas do "Ver elementos" sem espaço à esquerda** (a Estrutura aberta a 1000 px, ou a Estrutura e uma coluna a 1400 px): elas sobem para cima do bloco, à esquerda, e os blocos ganham 20 px entre si, como a seção 7 de `reforma-decisoes-visual.md` pede. A etiqueta do bloco do cursor e a do mouse (sem "Ver elementos") saem nesse caso, como saíam com a Prévia. O desenho final é da R6b.
8. **Nas gavetas de hoje** (Referências, Opções do bloco e Prévia), só troquei o ✕ pelo `BotaoDeIcone` de 28 px e prendi o cabeçalho de 40 px no alto; o resto é das partes delas.
9. **A Estrutura no Tab** começa no primeiro título, e não no ✕ (que fica nas setas, para cima).
10. **Os avisos do texto** (as palavras que fazem a norma reclamar, como as exceções) viram um aviso de 8 s, e não uma faixa parada.

## As peças que mudaram (sem mudar o que fazem na galeria)
- `Menu`: a linha aceita `dica` (o texto ao passar o mouse) e `chave` (vira `menuitemcheckbox`), e mostra o atalho para o leitor de tela (`aria-keyshortcuts`). `BotaoDeMenu` mostra o ícone também quando tem texto.
- `Aviso`: `aoSumir`, chamado quando o aviso sai da tela (o ✕, os 8 s, uma ação ou um aviso novo no lugar), mas não quando quem o mostrou o tira. **Um erro não é trocado por um aviso comum:** o aviso comum espera atrás dele e aparece quando o erro sai (antes, o "Não consegui salvar… Tentar de novo" sumia quando outro aviso chegava). Na galeria, nada muda.
- `CampoComLista` e `Campo`: o fundo da entrada ficou transparente de verdade. A regra geral dos campos de antes da reforma (`base.css`) pintava a entrada com `--cab` e cortava os cantos redondos da esquerda (o Francisco viu nas fotos). Vale também na galeria, onde o defeito existia sem ninguém ter notado.
- `Botao`: o texto e o ícone ficam na mesma linha (`.ap-botao__texto` em `inline-flex`). **Erro corrigido:** o "Inserir ▾" quebrava em duas linhas; o teste está em `src/pecas/Botao.test.tsx`.

## Erros corrigidos, cada um com o teste
Achados na revisão pedida pelo Francisco depois das primeiras fotos (o Chrome, estado por estado, e uma leitura do código):
- **Os campos da letra, do tamanho e da entrelinha não abriam os ajustes:** o mesmo clique abria e fechava a janelinha, porque o "clique fora" dela ouvia o clique que a abriu. O botão do alinhamento não fechava a janelinha (`src/editor/foco-no-ajustes.test.tsx`).
- **O erro ao salvar sumia quando chegava outro aviso**, levando o "Tentar de novo" (`src/pecas/Aviso.test.tsx`).
- **O F6 travava no modo foco:** ele ia para a coluna e a tira, que estão escondidas (`src/telas/moldura/moldura.test.tsx`).
- **O "Ver o que não veio" do colar sumia com o aviso,** em 8 s: agora fica também no menu Editar, como "Ver o que não veio do colar…", enquanto houver o que ver (`src/telas/menu-exibir.test.tsx`).
- **O "Ver elementos" não mostrava nada com a Estrutura aberta a 1000 px** (e com a Estrutura e uma coluna a 1400 px); ver a decisão 7, acima (`src/telas/moldura/moldura-css.test.ts`).

Achados antes:
- **M-77:** a aba sem painel apontava para um painel que não existe (`src/telas/abas-da-gaveta.test.tsx`).
- **O botão com texto e ícone quebrava a linha** (`src/pecas/Botao.test.tsx`).
- **Os cantos da esquerda dos campos da barra apareciam cortados** (`src/pecas/campo-cantos.test.ts`).
- **A Estrutura por cima ficava com largura 0 e não aparecia** (`src/telas/moldura/moldura.test.tsx`).

## O estilo que saiu
As regras da moldura de antes saíram: `.cab-norma`, `.mn-barra` e `.mn-botao*` (`cabecalho-do-editor.css`); `.fb-sep`, `.fb-bloco*`, `.menu-do-tipo`, `.aviso-do-tipo`, `.colicones` (`editor-barra-superior.css`); `.fb-resto`, `.fb-texto`, `.fb-rotulo` e `.quadro-valores` (`opcoes-do-bloco.css`); `.estrutura*`, `.rotulo-secao`, `.nav` (`estrutura-barra-esquerda.css`); as `.faixa-aviso` (`escolhas-do-autor.css` e `citacao-longa-nota-figura-tabela.css`); `.faixa-do-colar` (`importar-colar.css`); `.faixa-do-modelo` (`modelos-importar-exportar.css`); e o bloco `.colunas:has(…)` (`partes-do-trabalho.css`). Ficaram as regras que outras telas ainda usam: `.mn-menu`, `.mn-lista` e as outras `.mn-*` (o `MenuSuspenso` e a lista de tipos), `.cab*` (o Editor de modelo), `.ferramentas` e `.fb` (as barras de contexto, os ajustes e o aviso das exceções).

## As variáveis de antes da reforma (para a R6n)
Nenhuma ficou sem uso com esta parte: os usos de `--aviso-borda`, `--aviso-fundo`, `--aviso-texto`, `--borda-antes`, `--borda-forte`, `--cab`, `--chip`, `--chip-borda`, `--destaque-claro`, `--destaque-escuro`, `--hov`, `--sombra`, `--tinta` e `--tinta-suave` diminuíram, mas outras telas ainda as usam. `--previa-fundo-antes` já estava sem uso antes desta parte. O bloco "As cores de antes da reforma" continua inteiro no `tema.css`.

## As faixas das outras telas, com a parte que as troca
- `src/telas/Painel.tsx` (a tela Trabalhos): `.faixa-erro`: **R6f**.
- `src/telas/Galeria.tsx` (a tela Modelos): `.faixa-erro` e `.faixa-ok`: **R6h**.
- `src/telas/EditorDeModelo.tsx`: `.faixa-erro` e `.faixa-ok`: **R6l**.
- `src/editor/AvisoDasExcecoes.tsx` (o aviso das exceções da norma, junto do bloco): **R6b**.
- O aviso no cartão da citação (`.aviso-citacao`, em `Editor.tsx`): **R6i**.

## O que ficou para outras partes
- Os campos da barra são uma parada só com a barra (as setas andam neles); o comportamento deles (o menu junto, "Todos os iguais · Só este", o valor escrito à mão) é da **R6k**.
- A Prévia por cima do texto na janela estreita: **R6e** (pendência 19).
- O Editor de modelo usa o mesmo editor, então já ganhou o texto no lugar novo; a tela dele é da **R6l**.
- A conferência com leitor de tela e os pontos de referência (pendência 6 do grupo R2d): ficam para a R6n, com o roteiro.

## Testes
Novos: `src/telas/moldura/lugar-do-texto.test.ts` (onde o texto fica em cada largura) e `moldura.test.tsx` (F6 e Esc, as paradas do Tab, a gaveta, a Estrutura, o texto no centro); mais casos em `menu-exibir.test.tsx` (as setas nos menus, → abre o vizinho, Esc devolve o foco, "Importar…"), `exibicao.test.ts` (a Estrutura por cima), `janelinha.test.ts` (os valores da barra), `sobre.test.tsx` (as licenças), `abas-da-gaveta.test.tsx` (M-77) e `Botao.test.tsx`. O teste do estilo confere `moldura.css` com as regras das peças, e o de contraste ganhou os pares da Prévia na moldura.

**No Chrome** (Chromium, pelo Playwright): nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, com a Estrutura e com uma coluna aberta, a Prévia e a Estrutura por cima; F6, Esc e o Tab (8 paradas até o texto); nenhum erro no console. As fotos estão em `R6a-fotos/` (antes e depois).

## A conferir no Windows
1. **A letra da moldura:** abra um trabalho. O nome do trabalho, os menus, a barra e a barra de estado devem estar na IBM Plex Sans (uma letra sem serifa, mais estreita que a de antes). O texto do trabalho continua na letra de antes.
2. **"Sobre o Apud"** (na tela Trabalhos, no pé): a lista deve trazer IBM Plex Sans (OFL-1.1), Ícones Iconoir (MIT) e Ícones Lucide (ISC), e "Ler as licenças dos ícones Iconoir (MIT) e Lucide (ISC)" deve abrir o texto das duas licenças.
3. **A janela estreita:** com a janela do Apud em uns 1000 px de largura, abra as Referências: a Estrutura sai, e a coluna fica mais estreita. Aperte Alt+E: a Estrutura abre por cima do texto; clique num título e ela fecha.
4. **O teclado:** com o cursor no texto, aperte F6 algumas vezes (o foco passa pela tira, pelo cabeçalho, pela barra e pela Estrutura) e depois Esc (o cursor volta ao texto, no mesmo lugar).
5. **Importar…:** no menu Arquivo, "Importar…" abre a escolha do arquivo e, escolhido, leva para a tela Trabalhos com a conferência.
