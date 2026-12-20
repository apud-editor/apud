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
FECHO_A_PREENCHER

## O que ficou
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
