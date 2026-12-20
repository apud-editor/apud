# Estado da V2: R8h (o Editor de modelo, o código que sobrou e o fecho da etapa 8)

Modelo: **Sonnet 5.5**. Etapa 8, as correções da revisão final. Rodou ao mesmo tempo que a R8f e a R8g e **entrou por último**: refeita sobre o `main` depois das duas.

Alguns termos: **Editor de modelo** é a tela onde se muda um modelo (as regras de uma norma); **coluna "Regras do elemento"** é a da direita nessa tela; **peça** é um pedaço de tela que se repete (botão, campo, linha…); **gabarito** é o resultado de um teste guardado para comparar (PDF, Word); **StrictMode** é o modo do React no `npm run dev` que roda cada efeito duas vezes para achar defeitos.

## O que mudou (a linha é a da lista final, `documentos/revisao-final/R7c-lista-final.md`)

**O Editor de modelo (68, 69, 70; pendência 39a)**
- A coluna da direita usa **a mesma linha das Configurações**: a peça `Linha` (com `naJanela` ligado só no Editor de modelo) e os mesmos cartões (`cartoesDoPainel`, em `painel-controles.ts`, que a página do bloco das Configurações também usa). Nome à esquerda, controle à direita, alinhamento em quatro ícones, o número escrito direto no campo, "Opções avançadas". A frase fixa do alto ("Muda o modelo…") saiu.
- As escolhas com palavras ("Página nova: Não · Sim · Menos em artigo") descem para uma linha embaixo do nome, porque a coluna tem 440 px. O **"Destaque" é a faixa B I U** (a peça `GrupoDeLigados`, a mesma do ⚙, com `desabilitado` novo); no sumário, o "Como no título" vem em cima. Essas duas disposições foram pedidas por ele (19/12/2026) e aprovadas pelas fotos.
- **Um estado de salvar só:** o rodapé. O "ainda não salvo" do alto saiu.
- **A origem só onde difere:** a linha que o modelo mudou fica em azul, com "na ABNT: 2" (o valor do modelo de cima) e "Voltar ao da ABNT". As outras linhas ficam limpas (antes todas diziam "Da ABNT"). O modelo de cima chega à linha por `l.deCima` (`como-no-texto-do-modelo.ts`). Os campos do Estilo das referências, da Instituição e da imagem de fundo seguem a mesma regra.
- **O caminho:** "ABNT › este modelo" (`caminhoDoModelo`); o "Em branco" só aparece se o modelo vem direto dele.
- **A ordem dos títulos:** o título da coluna é nível 2 e os cartões, nível 3 (`CartaoDeLinhas nivel`). O axe não acusa mais `heading-order`.
- Segue como estava: a tela própria com o texto de exemplo, o índice recolhível, o filtro "Só o que mudou". O painel "Opções do bloco" do trabalho (Alt+F) **não mudou** (conferido por pixel, antes e depois).

**A conta de "nenhuma regra se perdeu"**
Antes de mexer, gerei com o código da R8e a lista ordenada das linhas (`data-propriedade`) que a coluna mostrava em cada item do índice: **421 linhas na ABNT e 420 na APA** (`src/telas/editor-de-modelo-coluna-antes.json`). O teste `editor-de-modelo-coluna.test.tsx` desenha a coluna nova em cada item e confere que a lista é **igual, elemento por elemento e na mesma ordem**. As tabelas de idiomas ficam de fora da conta (têm tela própria, conferida pelo teste dela).

**O código que sobrou (75, 76)**, confirmado com o `knip` e com a busca no código antes de apagar: `LinhaDeCampo.tsx`, `escrever-na-barra.ts`, `forma/lugar-da-norma.ts` (e o teste dele), `useSeguirAAncora` e `aVista` (`seguir.ts`), `abreParaCima` (`menus.ts`), `escritaDoPersonalizar`, `completarComUnidade` e os "campos de valor da barra" (`janelinha.ts`), `secoesDaAba` e `rotuloDaOpcao` (`painel-controles.ts`), com os testes que só os conferiam. Os comentários que citavam `lugar-da-norma.ts` foram corrigidos (os dois "comentários antigos" da lista, em `obras.css` e `biblioteca.ts`, a R8a e a R8b já tinham arrumado).

**Os testes (77, 79)**
- **77, em parte.** O `NodeCompiler` dos testes (typst-ts-node-compiler 0.8.0-rc4) **não tem como ignorar as letras do computador** (nem opção, nem variável de ambiente; conferi). O que fiz: o compilador nasce em `scripts/compilador-de-teste.ts` (25 arquivos de teste e de script o usam; o teste `fontes-dos-testes.test.ts` barra quem criar por fora) e uma guarda confere, para cada letra de `public/fontes`, que o PDF usa a do Apud e não uma de mesmo nome do computador. Num computador com a Gelasio variável instalada, o teste diz qual letra tomou o lugar, em vez de o gabarito sair diferente sem explicação. O resto vai para as pendências (item 22 de "Sem parte ainda").
- **79.** O aviso "O modelo mudou" vem de um efeito que guardava numa `ref` "já avisei"; no StrictMode o efeito roda, desmonta e roda de novo, e a segunda rodada não punha o aviso de volta. Agora é o gancho `useAvisoDoModeloMudou` (`src/telas/aviso-do-modelo-mudou.ts`), com teste em StrictMode que falhava antes. **O mesmo defeito estava no "+ Adicionar" da Abertura** (a busca não recebia o cursor no `npm run dev`): corrigido, com teste. Procurei os outros efeitos com `ref` de guarda: os demais não têm limpeza que desfaça o que fizeram, então aguentam rodar duas vezes.

**Medido no Chrome:** o axe não acusa nada no Editor de modelo (1400 e 1000 px, claro e escuro); todos os botões têm 24 × 24 px ou mais (`scripts/medir-areas-de-clique.mjs`); sem erros no console nos dois temas e nas duas larguras.

**A conferência dos vizinhos** (regra do Francisco de 17/12/2026): fotos antes e depois, nos dois temas e nas duas larguras, do painel de ajustes do bloco no trabalho (Alt+F), das Configurações (Página e numeração) e dos itens do Editor de modelo (Página e texto, Estilo das referências, Instituição, Idiomas, Parágrafo). O trabalho e as Configurações ficaram **idênticos por pixel**; os itens do Editor de modelo mudam só no que foi pedido. Fotos em `/mnt/project-files/R8h-fotos/` (e `vizinhas/`).

**PDF, Word, Markdown e `.apud` não mudam.** Os gabaritos passaram sem diferença.

## O fecho da etapa 8
**Resultado:** das 79 linhas, **77 estão feitas** (a 59 sem a Abertura e a 77 em parte, como diz a tabela) e **2 ficaram fora das partes por decisão do Francisco** (a 46 fica como está; a 48 vai para "Depois da V2"). Cada linha da lista tem a coluna "Situação" preenchida com a parte que a fechou (o registro dela diz como). Conferi que nenhuma ficou sem situação.

| Linha | Peso | O problema | Situação |
| --- | --- | --- | --- |
| 1 | Alto | Clicar numa linha fecha a lista e não insere nada | feito na R7u |
| 2 | Médio | A ordem da lista do "@" | feito na R7u |
| 3 | Médio | O menu Inserir e a lista da "/" são compridos | feito na R8c |
| 4 | Alto | A janelinha da citação com duas obras não cabe na tela | feito na R7u e na R8e |
| 5 | Alto | "Nova obra" na Biblioteca: o Esc fecha e joga fora o que foi escrito | feito na R7u e na R8b |
| 6 | Médio | O Esc guarda a nota e descarta a citação, | feito na R8e |
| 7 | Médio | A janelinha da citação tem 15 controles, | feito na R8e |
| 8 | Médio | O ⚙ do bloco não diz o alcance | feito na R8e |
| 9 | Baixo | A dica do mouse dentro do texto não some quando se escreve | feito na R8a |
| 10 | Médio | Depois de um item dos menus Exibir, Editar ou Arquivo, o foco fica no  | feito na R8a |
| 11 | Médio | O Tab dentro do texto pula para a lista de referências | feito na R8a |
| 12 | Médio | A janela põe o primeiro foco num botão que o Tab não visita | feito na R8a |
| 13 | Médio | Na coluna Referências, "Editar" deixa o foco no corpo da página, e o E | feito na R8a |
| 14 | Médio | Alt+R põe o foco no cadeado "Travar as obras", | feito na R8a |
| 15 | Médio | Áreas que rolam e não recebem o foco | feito na R8a (a moldura da tabela larga não ganhou parada própria do Tab) |
| 16 | Baixo | São 10 paradas do Tab até o texto, | feito na R8a |
| 17 | Médio | Num trabalho novo (ou importado), o cursor fica no começo do primeiro  | feito na R7u |
| 18 | Médio | Na coluna Referências, a 1000 px, "Importar" e "Exportar" viram ícones | feito na R8a |
| 19 | Baixo | Pontos de referência | feito na R8a |
| 20 | Baixo | O nome do cartão do trabalho não diz "obras travadas" | feito na R8a |
| 21 | Baixo | O nome lido não começa pelo que está escrito | feito na R8a |
| 22 | Baixo | Na lista do "@", o traço antes de "Nova obra" fica dentro da lista | feito na R8a |
| 23 | Médio | A alça de arrastar fica com menos de 24 px, coberta pelo vizinho | feito na R8c |
| 24 | Médio | Na Abertura, dois "+" quase no mesmo lugar | feito na R8c |
| 25 | Médio | A Prévia numa janela menor que 1360 px cobre o texto | feito na R8d |
| 26 | Baixo | O cartão do Ctrl+H cobre uns 5 px da ponta das linhas | feito na R8d |
| 27 | Baixo | Textos cortados | feito na R8g |
| 28 | Baixo | O nome da letra corta sem reticências a 1000 px | feito na R8g |
| 29 | Baixo | Na lista de trabalhos, o nome comprido some embaixo da etiqueta da pas | feito na R8f |
| 30 | Baixo | "+ Adicionar" tem uma frase embaixo de "Página em branco" | feito na R8c |
| 31 | Baixo | "Fora da norma" abre com uma frase | feito na R8g |
| 32 | Baixo | Na Estrutura, a frase "obras citadas, na forma da norma" | feito na R8g |
| 33 | Baixo | "Exportar obras" ainda explica cada formato numa frase; | feito na R8g |
| 34 | Baixo | "Lista de referências" quer dizer duas coisas | feito na R8f |
| 35 | Baixo | "Espaço antes: nenhuma" | feito na R8g |
| 36 | Baixo | "Não consegui falar com o Crossref" | feito na R8g |
| 37 | Baixo | A obra sem autor aparece como "(sem autor)" na Biblioteca | feito na R8e |
| 38 | Baixo | O número de obras não muda com o filtro | feito na R8g |
| 39 | Baixo | "Fechar" em azul cheio | feito na R8g |
| 40 | Baixo | "Remover citação" e "Remover nota" em vermelho cheio, | feito na R8e |
| 41 | Baixo | A marca de "Selecionar" vira o quadrado azul cheio com ✓ | feito na R8g |
| 42 | Baixo | O ponto azul nos assuntos das Configurações é igual ao ponto de "Salvo | feito na R8g |
| 43 | Baixo | A ordem de "Novo trabalho" e "Importar…" troca | feito na R8f |
| 44 | Baixo | Na coluna Referências, a etiqueta "faltam dados" fica fora da caixa da | feito na R8g |
| 45 | Baixo | A linha de créditos fica solta, longe do pé, | feito na R8f |
| 46 | Baixo | "Exportar…" em azul cheio o tempo todo | fora das partes: fica como está (Francisco, 19/12/2026) |
| 47 | Baixo | O ícone do Modo foco é o de "tela cheia" | feito na R8g |
| 48 | Baixo | Os ícones dos tipos de obra são de outro conjunto | fora das partes: vai para "Depois da V2", item 10 (Francisco, 19/12/2026) |
| 49 | Médio | Quando o trabalho não salva, só aparece "Não salvo: tentando de novo" | feito na R8b |
| 50 | Baixo | O Ctrl+S não mostra nada | feito na R8b |
| 51 | Baixo | Depois de exportar, o aviso some em 8 segundos | feito na R8g |
| 52 | Baixo | "Travar as obras" pelo ⋯ do trabalho avisa sem "Desfazer"; | feito na R8f |
| 53 | Baixo | Apagar vários blocos não dá o aviso com "Desfazer" | feito na R8c |
| 54 | Baixo | O erro do tamanho fora do limite aparece no canto oposto da tela | feito na R8g |
| 55 | Médio | Exportar não avisa que há obras com dados faltando | feito na R8f |
| 56 | Médio | Enter num item vazio de lista leva o cursor ao bloco de baixo, | feito na R8c |
| 57 | Médio | "/tabela 2x3", Alt+N e Alt+T não existem | feito na R8c |
| 58 | Médio | A "/" e o Inserir não põem as peças da Abertura, | feito na R8c |
| 59 | Médio | O Localizar não acha o que está nas citações, nas notas nem na Abertur | feito na R8d, menos a Abertura (vai para "Depois da V2", item 11) |
| 60 | Médio | "Ampliar" na Prévia mostra outra página | feito na R8d |
| 61 | Baixo | "Página 18 de 33" no alto e o número 2 na folha, | feito na R8d |
| 62 | Baixo | A Prévia abre numa página e, uns 3 s depois, pula para a do cursor | feito na R8d |
| 63 | Baixo | A amostra da página do bloco tira as citações | feito na R8d (o resto da 37g continua pendente) |
| 64 | Médio | Uma obra apagada da Biblioteca volta para ela | feito na R8b |
| 65 | Médio | Um artigo, uma resenha ou um fichamento em ABNT nascem sem título e se | feito na R8f |
| 66 | Baixo | Dentro de uma pasta, a aba "Trabalhos" não sai da pasta | feito na R8f |
| 67 | Baixo | No Markdown, "Imagens" só aparece quando o trabalho tem imagem; | feito na R8f |
| 68 | Médio | A coluna de regras do Editor de modelo é outra tela de configurar | feito na R8h |
| 69 | Baixo | "ainda não salvo" no alto e "Nada por salvar" embaixo, ao mesmo tempo, | feito na R8h |
| 70 | Baixo | O caminho do modelo mostra "Em branco › ABNT › este modelo"; | feito na R8h |
| 71 | Médio | Não há ajuda nem lista de atalhos, | feito na R8f |
| 72 | Baixo | O menu Arquivo não tem "Novo trabalho" nem "Duplicar" | feito na R8f |
| 73 | Baixo | "Nova obra" mostra 21 campos numa janela de 880 × 852 px, | feito na R8g |
| 74 | Baixo | A gaveta Referências tem quatro fileiras de controles antes da primeir | feito na R8g |
| 75 | Baixo | Código sem uso | feito na R8h |
| 76 | Baixo | Funções que só os testes usam | feito na R8h (a máquina do "Personalizar" fica: item 21) |
| 77 | Baixo | Os testes do PDF leem também as letras do computador | feito na R8h, em parte (item 22) |
| 78 | Baixo | Um teste instável | feito na R7c |
| 79 | Baixo | O aviso "O modelo mudou" nunca aparece no `npm run dev` | feito na R8h (com resto: ver o registro da parte) |

**As contas de UX refeitas** (`documentos/consulta/reforma-decisoes-ux.md`, seção 6): conferi no programa, em Chrome de verdade.
- **As paradas do Tab:** 10 do "Voltar para o início" até o texto (a conta do desenho era 8 ou 9; a diferença é o nome do trabalho e a Estrutura e a Abertura abertas) e 2 dentro do texto (eram 29). A linha 16 da lista já tinha fechado com isso.
- **T1a** (artigo em ABNT até a primeira frase): 5 ações no programa (4 se a escolha do tipo contar como uma); o cursor cai sob "Introdução".
- **T2** (título, parágrafos, lista, nota, tabela, modo foco): refeito só pelo teclado; funciona em sequência, sem erro.
- **T4a** (capa, folha de rosto, resumo, sumário): "/capa", "/folha", "/resumo", "/sumário" funcionam. **Achado e corrigido** (pequeno): "/folha" trazia a "Página em branco" antes da "Folha de rosto" (a lista pôs quem tem o nome começado pelo que se escreveu na frente; teste em `pecas-da-abertura.test.ts`). **Fica anotado:** a "/" fecha no espaço, então "folha de rosto" inteiro não se escreve ("/rosto" acha).
- **T7** (exportar): mesmos passos; o aviso de depois de exportar agora fica até clicar (R8g) e o "obras com dados faltando · Ver" só aparece quando há (R8f).

**A passada pelo app** (mouse e teclado; nos dois temas; a 1400 e a 1000 px; com e sem movimento reduzido): Trabalhos, Modelos, Biblioteca, a escrita, as Configurações, "Atalhos do teclado" (F1) e o Editor de modelo, num trabalho de teste. O axe não acusou nada nas 28 cenas, o console ficou sem erros, e nenhum botão tem menos de 24 × 24 px (`scripts/medir-areas-de-clique.mjs`, todas as telas).

**Nas pendências:** a linha 59 (o Localizar na Abertura) foi para "Depois da V2" (item 11); o que a etapa 8 deixou para o Windows virou **um item só** (o 62), com o passo a passo de cada parte nos registros; o item 39 (a coluna do Editor de modelo) fechou e foi para `pendencias-resolvidas.md`. **O CLAUDE.md não mudou:** nenhuma regra dele deixou de valer.

## O que ficou
- **"/folha de rosto" inteiro** não se escreve na "/" (ela fecha no espaço); "/folha" e "/rosto" acham (pequeno; só mudaria trocando o jeito da "/").
- **O Localizar na Abertura** (linha 59): vai para "Depois da V2" (item 11).
- **A máquina do "Personalizar"** só é lida por testes (linha 76): item 21 de "Sem parte ainda".
- **As letras do computador nos testes** (linha 77): item 22 de "Sem parte ainda".

## O que a sessão decidiu sozinha
- As escolhas com palavras e o "Voltar" descem para a linha de baixo na coluna estreita (e ganharam respiro).
- A origem na coluna é o modelo de cima ("na ABNT 2025: 4 cm"), e não a norma de fábrica; "Da ABNT" sai de toda linha.
- O CSS novo vale só em `.pc[data-do-modelo]` (o Editor de modelo); o painel do trabalho fica como era.
- A guarda das letras acusa, não conserta (não há como).

## A conferir no Windows
Ver o item único da etapa 8 em `documentos/pendencias.md`. O que é só da R8h: abrir um modelo seu no Editor de modelo, mudar a entrelinha do parágrafo, salvar e usar o modelo num trabalho; e, no programa instalado, ver o aviso "O modelo mudou" ao abrir um trabalho feito com uma versão antiga de um modelo.
