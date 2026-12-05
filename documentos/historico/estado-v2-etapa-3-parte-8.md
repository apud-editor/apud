# Estado da V2: etapa 3, parte 8 (a 3m: escrever com fluidez)

Registro da 3m:
- **3m-1 (por dentro):** PR #64, merge em 30/11/2026 (commit 9f2f204), feita no Opus. As duas verificações de testes e a do Windows passaram, e o merge veio depois do "sim" do Francisco.
- **3m-2 (as telas):** PR #65, merge em 30/11/2026 (commit 0baf418), feita no Sonnet. As verificações "testes" e "windows" passaram, e o merge veio depois do "sim" do Francisco. **A 3m está feita.** O prompt era claude/prompt-v2-etapa-3m-2.md.

## Números de hoje (no `main`, depois da 3m-2)
- .apud na **versão 18** (documento na 18 também). A 3m-2 não mexeu no formato.
- Gabarito do código: **40 casos**, todos iguais (os 37 de antes e os 3 da 3m-1: `fluidez-abnt`, `fluidez-apa`, `fluidez-recuo-ajustado-abnt`).
- **1584 testes** (eram 1562).
- Modelos: Em branco revisão 10, ABNT 19, APA 16, exemplo da universidade 11 (não mudaram).

---

# 3m-2: as telas de escrever com fluidez

## O que entrou (PR #65)
- **Mudar o tipo do bloco no jeito do Notion (decisão 25):**
  - **Ctrl+Shift+0 a 8:** 0 Parágrafo, 1 a 5 Títulos, 6 Citação longa, 7 Lista, 8 Lista em sequência, todos pelo `transformarBloco`. Num bloco que não muda de tipo (figura, tabela, Espaço), a tecla não faz nada e não vaza.
  - **Digitação no começo da linha:** `# ` a `##### `, `- ` (também `+ ` e `* `), `1. ` e aspas com espaço (`"`, `“`, `”`, `«`). A regra apaga o que foi digitado e muda o tipo pela mesma função, na mesma jogada. Backspace logo depois desfaz a regra. Seis `#` não viram nada.
  - **Menu de estilo do Apud** no lugar da lista do sistema: uma "pílula" com o nome e a setinha (`chevronBaixo`), que abre uma lista com os nove tipos, o atalho à direita e o tipo de agora marcado. Mouse e teclado (Enter, Espaço ou Seta para baixo abrem; setas, Home e End andam; Esc fecha e devolve o foco ao texto).
  - **"Transformar em…"** no ⚙ do bloco, com a mesma lista dentro da janelinha.
  - **Os atalhos escritos** também na lista "/" e no menu Inserir (Espaço: Ctrl+Shift+Enter; Quebra de página: Ctrl+Enter).
  - **Desligados:** Ctrl+Alt+0 a 5 (AltGr do teclado brasileiro) e os Ctrl+Shift+7 e 8 de fábrica, que estavam ao contrário da decisão 25. A regra "# " de fábrica dos títulos também saiu, porque a do Apud a substitui.
- **O aviso das exceções que saem:** uma faixa discreta flutuando no pé da tela, que some em 10 s, ao digitar ou ao fechar. Exemplo real: "Saíram os “só este” de numerar sozinho e página nova, que não valem no Parágrafo. Ctrl+Z volta." No singular: "Saiu o “só este” de numerar, que não vale no Parágrafo. Ctrl+Z volta." Funciona por qualquer caminho (atalho, menu, ⚙ e digitação).
- **O Espaço:** clicar no bloco o seleciona e mostra os botões 1 a 5 e "Teclas 1 a 5", como o botão "Largura" da tabela. As teclas 1 a 5 com o Espaço selecionado seguem valendo. A dica ao passar o mouse diz como mudar e apagar.
- **A dica da linha vazia:** num parágrafo vazio com bloco em cima e embaixo, o texto cinza diz "Linha vazia não sai no PDF. Para espaço: Ctrl+Shift+Enter". No começo e no fim do texto vale a dica de sempre.
- **A janelinha da citação longa:** ganhou a linha "Recuo dos parágrafos seguintes" (Nenhum, 1,25 cm, 1,27 cm, 2 cm), **só com 2 ou mais parágrafos**.
- **Defeito antigo corrigido (era da 3m-1):** ao trocar de Lista para Lista em sequência (ou o contrário), o cursor pulava para o fim da lista. Agora fica onde estava.

## Escolhas do Francisco (30/11/2026)
- **O menu de estilo do Apud**, no lugar da lista do sistema (recomendado).
- **"Parágrafo"** no menu, e não "Texto" (o nome do modelo e do painel).
- **A dica da linha vazia: sim, só entre dois blocos.**
- **A linha "Recuo dos parágrafos seguintes" na janelinha: só com 2 ou mais parágrafos.**

## Decisões do Claude (contadas no PR #65)
- **Os atalhos usam o código da tecla** (`Digit0` a `Digit8`), e não a letra: no teclado brasileiro, Shift+6 é tecla morta e Shift+7 é "&". Com Alt junto não vale (AltGr).
- **A digitação passa pela mesma função do menu** (`transformar(state, para, base)`, com a transação que já está andando): assim as exceções saem avisadas e o Ctrl+Z volta tudo junto, por qualquer caminho.
- **O aviso vem de uma marca na transação** (`META_DO_TRANSFORMAR`), e não do `storage.saiu`: serve também à digitação, que passa por fora do comando.
- **O Espaço** ganhou uma vista própria na tela (`addNodeView`, em DOM simples): os botões só aparecem com o bloco selecionado, têm `tabindex=-1` (o teclado usa as teclas 1 a 5) e o clique deixa o Espaço selecionado. O arquivo e o PDF não mudam.
- **A dica da linha vazia** entra pela função do Placeholder do TipTap (e não por um segundo enfeite), para não brigar com a dica que já existe.
- **O Ctrl+Z logo depois de duas mudanças rápidas** (menos de meio segundo) desfaz as duas juntas: é o agrupamento normal do histórico.
- **Passar por Lista e voltar ao Parágrafo** perde um "só este" que não vale na lista (por exemplo, o alinhamento centralizado), **de propósito e com aviso**; o Ctrl+Z recupera.
- **Três pacotes diretos novos no package.json** (`@tiptap/extension-heading`, `-list` e `-paragraph`, na 3.35.0, a mesma do resto): antes vinham só pelo StarterKit, e agora o Apud os usa sem os atalhos de fábrica.

## Os nomes que a etapa 6 e as próximas partes usam
- **src/editor/atalhos-do-tipo.ts (conta pura, sem editor):** `TIPOS_POR_NUMERO`, `ATALHO_DO_TIPO`, `tipoDoAtalho`, `tipoDaDigitacao`, `COMECO_DA_LINHA`, `NOME_COM_ARTIGO`, `fraseDoQueSaiu`.
- **src/editor/tipo-do-bloco.ts:** `TipoDoBlocoRapido` (os atalhos e a digitação) e o Parágrafo, o Título e as duas listas do TipTap sem os atalhos de fábrica (`ParagrafoDoApud`, `TituloDoApud`, `ListaDoApud`, `ListaEmSequenciaDoApud`).
- **src/editor/MenuDoTipo.tsx:** `ListaDeTipos`, `MenuDoTipoNaBarra`, `TransformarEm`.
- **src/editor/transformar.ts:** `META_DO_TRANSFORMAR`, `MarcaDoTransformar`, `ehTransformavel`, `tipoDoBloco` (agora exportada) e o terceiro argumento de `transformar` (`base`).
- **src/editor/blocos.ts:** `TIPOS_DO_MENU` (os nove tipos na ordem do atalho) e, em cada tipo de `TIPOS_DE_BLOCO`, `para` e `atalho`.
- **src/editor/fluidez.ts:** `DICA_DA_LINHA_VAZIA`, `linhaVaziaEntreBlocos`, `DICA_DO_ESPACO`, `rotuloDoTamanhoDoEspaco`.
- **src/editor/janelinha.ts:** `BlocoAjustavel.paragrafos` (quantos parágrafos tem a citação longa).
- **Testes novos:** src/editor/tipo-do-bloco.test.tsx (22 testes).

## Conferido
- **Os testes:** npm test (1584), tsc, conferir-modelos, codigo (40 iguais), prova (igual ao gabarito), artigos e vite build. No GitHub, "testes" e "windows" passaram.
- **O Chrome de verdade** (Playwright), nos dois temas, em 1400 e 1000 px, sem erros no console:
  - Ctrl+Shift+0 a 8 (com Ctrl+Z, com a seleção no mesmo lugar e com as exceções), e Ctrl+Alt+1, 2 e 0 sem efeito;
  - as regras de digitação numa linha vazia (13 jeitos, mais Backspace e Ctrl+Z);
  - o menu por mouse e por teclado, o "Transformar em…" do ⚙ e a linha do recuo na citação de três parágrafos;
  - o aviso (um e vários "só este");
  - o Espaço (clique, teclas, Ctrl+Z), a dica da linha vazia, a "/" e o menu Inserir;
  - **ida e volta por todos os tipos, salvando:** o arquivo ficou idêntico ao de uma edição qualquer (citações, notas e exceções preservadas), e reabrir deu a mesma lista de blocos.

## A conferir no Windows pelo Francisco
- **O Ctrl+Shift+número com o teclado de verdade:** em alguns computadores, o Ctrl+Shift troca o idioma do teclado e pode "roubar" o Ctrl+Shift+0. O Parágrafo fica também no menu de estilo. Se o idioma trocar, avisar.
- O Ctrl+Shift+Enter do Espaço (da 3m-1) e o Shift+Enter dentro da citação longa e do item de lista.

## O que vem depois
- **A 5a (Opus):** o motor de referências fora do Typst, o item 7 da ordem. Prompt: claude/prompt-v2-etapa-5a.md.

---

# 3m-1: escrever com fluidez, por dentro

## A divisão (proposta pelo Claude, aprovada pelo Francisco em 30/11/2026)
- **3m-1 por dentro (Opus):** o Espaço, os parágrafos da citação longa e do item de lista, o formato 18, o PDF, a função de transformar e o que vai para o Word.
- **3m-2 telas (Sonnet):**
  - Ctrl+Shift+número;
  - a digitação no começo da linha;
  - o "Transformar em…";
  - o aviso das exceções que saem;
  - as telas do Espaço.

## Escolhas do Francisco (30/11/2026)
- **O Espaço:**
  - **por onde entra:** pelo menu Inserir › Espaço, pela "/" e pelo atalho Ctrl+Shift+Enter (as três recomendadas);
  - **tamanhos:** 1 a 5 linhas inteiras. Meia linha e pontos chegam na 4a, com o "Personalizar…" (decisão 18);
  - **junto do espaço da norma:** **soma**. Um Espaço de 1 linha antes de um título com 1 linha antes dá 2 linhas.
- **Shift+Enter como no Notion** (a recomendação era o Enter; o Francisco escolheu o Shift+Enter):
  - **na citação longa,** o Shift+Enter cria o parágrafo seguinte, e o Enter sai da citação, como antes;
  - **na lista, também mudou (pedido dele):** o Shift+Enter cria uma linha nova **no mesmo item** (o item passa a aceitar vários parágrafos); para sair da lista, Enter num item vazio. Antes, o Shift+Enter saía da lista;
  - **no título e no parágrafo,** o Shift+Enter continua como era: desce para a linha em branco de baixo, se houver.
- **O recuo dos parágrafos seguintes:**
  - **APA:** 1,27 cm. Fonte: o site da APA ("Paragraph format" e "Quotations") e o Manual, seção 8.27: o primeiro parágrafo sem recuo, a primeira linha do segundo em diante com mais 0,5 polegada;
  - **ABNT:** nenhum, **ajustável**. A NBR 10520:2023 não trata do caso, e o guia da UFRGS diz que não há recuo de parágrafo;
  - **Em branco:** nenhum.

  Nenhum PDF de hoje muda: nenhum trabalho tinha citação de vários parágrafos.
- **Pendências:**
  - **a Abertura lembrada** entrou na 3m-1;
  - **a tabela longa do IBGE no pé da página ficou fora** (continua em claude/pendencias.md; a recomendação do Claude é uma parte curta própria, no Opus).

## Decisões do Claude (contadas no PR #64)
- **O Espaço no Word:** vira **espaço antes do bloco seguinte, em pontos**, somado ao espaço antes que esse bloco já tiver; sem bloco seguinte, vira espaço depois do anterior.
  - **A linha:** é a do Texto, como o Word mede (o tamanho × a entrelinha × 1,15): 20,7 pt na ABNT, 27,6 pt na APA e 13,8 pt no Em branco.
  - **Por que não um parágrafo vazio de tamanho certo:** um parágrafo vazio não some no alto da página e confunde quem edita no Word depois.
- **O Espaço no PDF:** um `#v(N * passo)` do Typst sem `weak`, que **soma** ao espaço dos vizinhos (medido com sondas). Com `weak`, valeria o maior.
  - **Os casos de canto:** no alto de uma página que começa sozinha, ele some; depois de uma quebra de página posta pela pessoa, fica. O Word faz o mesmo com o espaço antes.
- **A citação longa no arquivo:** passa a ser `paragrafos: Trecho[][]` (sempre pelo menos um), no lugar de `trechos`.
  - **Por quê:** com o campo obrigatório, o compilador obriga cada parte do código que lê a citação a olhar todos os parágrafos. Assim, nenhuma citação ou nota de um parágrafo seguinte fica de fora da lista de referências ou da numeração das notas.
  - **No editor,** a citação passa de `inline*` a `paragraph+`, como o blockquote do ProseMirror.
- **O item de lista:** ganha `maisParagrafos?: Trecho[][]` (opcional; ausente no item de um parágrafo só), e o arquivo antigo abre sem conversão.
  - **Um parágrafo escrito depois dos subitens** (raro, só por colagem) sobe para antes deles, sem perder o texto.
  - **Antes da 3m-1,** o editor juntava os parágrafos de um item com um espaço; agora guarda os dois.
- **O Enter na citação** (editor/fluidez.ts, `enterNaCitacao`):
  - **no fim do último parágrafo:** um parágrafo de Texto depois;
  - **num último parágrafo vazio:** ele sai da citação. A citação só com ele vira Texto, como numa lista;
  - **no começo:** um Texto antes, e o cursor fica na citação;
  - **no meio:** a citação se divide em duas, **como antes**, e as duas ficam com o "só este" (antes, a segunda metade perdia).
- **O Espaço inserido no fim de um parágrafo** (ou num vazio) já põe um parágrafo novo depois dele. Achado no Chrome: sem isso, o texto caía no começo do título de baixo. A quebra de página continua como era.
- **Mudar o tipo do bloco** (editor/transformar.ts, `transformar` e o comando `transformarBloco`):
  - **a unidade:** os blocos de cima que a seleção toca (o parágrafo, o título, a citação ou a lista inteira, como o ⚙);
  - **o que vai junto:** o texto, as marcas, as citações e as notas;
  - **cada parágrafo vira um bloco do tipo novo,** menos na citação e na lista, que juntam os parágrafos num bloco só;
  - **entre as duas listas,** só o marcador muda, com os subitens;
  - **figuras, tabelas e quebras no meio** ficam como estão e separam os grupos;
  - **as exceções "só este":** as que valem no tipo novo ficam; as que não valem saem e são **contadas** em `editor.storage.transformarBloco.saiu`, para a 3m-2 avisar. O Ctrl+Z volta tudo de uma vez;
  - **o cursor** fica no mesmo lugar do texto;
  - **o menu de estilo** da barra já usa a função (o Parágrafo, os Títulos e a Citação longa).
- **A dica da citação vazia** ("Escreva ou cole a citação longa, sem aspas. A norma põe o recuo.") continua. Agora ela vem de um enfeite próprio (`dicaDaCitacaoVazia`), porque o Placeholder do TipTap só olha os blocos de cima que são texto.
- **A Abertura lembrada:** `Documento.aberturaAberta?: true` (ausente: recolhida, como ela começa). Abrir ou recolher grava o arquivo, mas não refaz o PDF.
- **A regra nova** é uma `aparencia` da Citação longa e aparece no painel completo ("Recuo dos parágrafos seguintes"). Ela também é aceita como "só este" no arquivo; **desde a 3m-2, está também na janelinha do ⚙** (só com 2 ou mais parágrafos).

## Os nomes que a etapa 6 usa
- **src/documento/modelo.ts:**
  - `Espaco`, `LINHAS_DO_ESPACO`, `LinhasDoEspaco`;
  - `CitacaoLonga.paragrafos`, `ItemDeLista.maisParagrafos`;
  - `Documento.aberturaAberta`.
- **src/documento/tiptap.ts:** `NO_DO_ESPACO` (`"espaco"`).
- **src/editor/fluidez.ts:**
  - **o Espaço:** `EspacoEntreBlocos` (o nó, com o comando `inserirEspaco`, o Ctrl+Shift+Enter e as teclas 1 a 5 com ele selecionado), `rotuloDoEspaco`, `espacoSelecionado`, `mudarEspaco`;
  - **vários parágrafos:** `novoParagrafoNoMesmoBloco` (o Shift+Enter da citação e do item), `enterNaCitacao`;
  - **o resto:** `TecladoDaCitacao` (o Enter, primeiro na lista de extensões para ficar por último entre os atalhos do Apud) e `dicaDaCitacaoVazia`.
- **src/editor/transformar.ts:**
  - `transformar(state, para)` e `TransformarBloco` (o comando `transformarBloco`, com `storage.saiu`);
  - `TipoDoTransformar` (`texto`, `titulo1` a `titulo5`, `citacao`, `lista`, `listaNumerada`) e `TIPOS_DO_TRANSFORMAR`;
  - `ExcecoesQueSairam`;
  - `excecoesAoTrocarDeLista` (mudou para cá; extensoes.ts exporta de novo).
- **src/conversor/fluidez.ts (para o Word):** `alturaDaLinhaEmPontos(modelo)`, `espacoEmPontos(b, modelo)`, `paragrafosDaCitacaoNoWord(b, modelo)` (cada parágrafo com `primeiraLinha` em cm).
- **No modelo:** Citação longa › `recuo dos parágrafos seguintes` (em elementos.ts, painel.ts e excecoes.ts).
- **No menu Inserir:** o item `espaco` ("Espaço", Ctrl+Shift+Enter). Na "/", o tipo `espaco`.
- **Na forma curta dos testes** (scripts/prova-lib.ts):
  - `::: espaço 2` / `:::` para o Espaço;
  - uma linha em branco separa os parágrafos dentro de `::: citação-longa`;
  - `   + texto` embaixo de um item, para o parágrafo seguinte dele.

## Como sai no PDF
- **A citação de vários parágrafos:** no mesmo bloco recuado, com os parágrafos separados pelo espaço de dentro da citação. Com mais de um parágrafo e recuo, `first-line-indent: (amount: …, all: false)`: no Typst, "all: false" deixa o primeiro parágrafo do bloco sem recuo. Com um parágrafo só, o código é exatamente o de antes. Os parágrafos vazios não saem, e o ponto final vai no último, onde fica a chamada.
- **O Espaço:** `#v(N * passo)`.
- **O item de vários parágrafos:** os parágrafos seguintes no mesmo `#alinea`, sem marcador, alinhados com o texto. Um item todo vazio não sai.

## O arquivo .apud versão 18
- Até a 17 abre como está: a citação vira um parágrafo só. Ao gravar, só a versão muda, e a cópia do modelo ganha o "recuo dos parágrafos seguintes".
- A 19 é recusada, explicando.
- O que se recusa ao abrir, com o motivo: um Espaço fora de 1 a 5, uma citação sem parágrafos ou com um parágrafo estragado, um item com a lista de parágrafos seguintes vazia, a Abertura aberta com outro valor, e um Espaço ou parágrafos seguintes num documento até a 17.
- Exemplo de verdade da versão 17 nos testes: `src/arquivos/exemplos/trabalho-de-teste-versao-17.apud` (gerado do `main` em fe216ab).

## Trabalho de teste e gabarito
- **O trabalho de teste ganhou três coisas:**
  - a citação da Lei 10.216, art. 2º, em três parágrafos (o artigo, o parágrafo único e o inciso I), logo depois do primeiro parágrafo da Introdução;
  - um Espaço de 2 linhas entre dois parágrafos do Encaminhamento;
  - o item 2 dos Objetivos com um parágrafo seguinte.
- **Os casos antigos** usam `documentoDeTesteDa3l`, que agora tira o que é da 3m-1. Os novos usam `documentoDeTesteDa3m`.

## Conferido
- **Os testes:** npm test (1562), tsc (app e scripts), conferir-modelos, codigo (37 iguais e 3 novos), prova (igual ao gabarito), artigos e vite build.
- **O PDF antes e depois:**
  - **os .apud de verdade:** os 13 que abrem (versões 8 a 17 e os dois artigos) saíram com o mesmo código Typst no `main` e na 3m-1; o 14º, da versão de testes antiga, é recusado de propósito;
  - **os casos novos,** conferidos de olho;
  - **as sondas no Typst, nos testes:** o recuo de 1,27 cm medido na APA, a soma do Espaço entre dois parágrafos e antes de um título, e o item alinhado.
- **O Chrome de verdade,** nos dois temas, em 1400 e 1000 px, sem erros no console:
  - **o Shift+Enter:** na citação da lei (4 parágrafos) e no item da lista;
  - **o Enter** saindo da citação;
  - **o Espaço:** por Ctrl+Shift+Enter, por Inserir › Espaço e por "/espaço"; a tecla 3 ("Espaço · 3 linhas"); o Delete e o Ctrl+Z;
  - **o menu de estilo:** o parágrafo vira citação e volta; "/citação" num parágrafo vazio, com a dica de sempre;
  - **salvo e reaberto igual;**
  - **a Abertura** aberta lembrada depois de recarregar, e recolhida de novo;
  - **a linha nova no painel;**
  - **a Prévia,** sem erros.
