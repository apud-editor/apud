# Estado da V2: etapa 3, parte 7 (a 3l: as tabelas)

Registro da 3l inteira:
- **3l-1 (por dentro):** PR #62, merge em 30/11/2026 (commit 1044187), feita no Opus;
- **3l-2 (as telas):** PR #63, merge em 30/11/2026 (commit fe216ab), feita no Opus (bastava o Sonnet; a conversa já estava no Opus).

Nos dois PRs, as duas verificações de testes e a do Windows passaram, e o merge veio depois do "sim" do Francisco.

## Números de hoje (no `main`, depois da 3l-2)
- .apud na **versão 17** (documento na 17 também). A 3l-2 não mudou o formato.
- Gabarito do código: **37 casos**, todos iguais na 3l-2.
- **1517 testes** (1487 depois da 3l-1; a 3l-2 acrescentou 30). tsc, build, conferir-modelos, prova e artigos sem diferença.
- Modelos: Em branco revisão 9, ABNT 18, APA 15, exemplo da universidade 10 (iguais desde a 3l-1).

---

# 3l-1: as tabelas por dentro

## Escolhas do Francisco (30/11/2026, todas as recomendadas)
- O Quadro feito como tabela é uma **espécie da tabela** (`Tabela.especie: "quadro"`), e não um bloco novo.
- O **Quadro-imagem continua**, e os dois convivem: na ABNT contam juntos (Quadro 1, Quadro 2…) e entram na lista de ilustrações.
- Na **APA** (sem quadro), ele sai como **Tabela**, contado com as tabelas, com todos os fios e a nota discreta.
- **Sem larguras escolhidas**, o PDF continua como hoje (a "largura do conteúdo" do IBGE medida pelo Typst); no Word, a tabela vai como "AutoAjuste ao conteúdo" (o próprio Word mede).

## Decisões do Claude (contadas no PR #62)
- **A largura das colunas** fica em `Tabela.larguras`: uma por coluna, em **porcentagem da largura do texto** (de 1 a 100 cada; a soma até 100). A tabela fica com a largura da soma, como no Word. Porcentagem do texto, e não cm, para a tabela continuar certa quando as margens ou o papel mudam; e não "proporção da tabela", porque a largura da tabela na "largura do conteúdo" só o Typst sabe.
- **Os fios do quadro são regra do modelo:** o elemento novo **Ilustrações › Tabela › Quadro** (`ilustracoes.tabela.quadro`), que herda tudo da Tabela.
  - Em branco: todos os fios, células à esquerda, largura do texto.
  - ABNT: todos os fios (NBR 14724, o quadro entre as ilustrações; IBGE, a tabela sem fios nas laterais). O resto vem da Tabela da ABNT (entrelinha, continuidade do IBGE).
  - APA: nada próprio (vale o do Em branco).
- **Tirar uma coluna deixa a tabela mais estreita** (como no Word com larguras fixas). Inserir dá à coluna nova a média das outras, e todas encolhem se a soma passar de 100.

## Os nomes que a 3l-2 e a etapa 6 usam
- **src/documento/tabela.ts:**
  - a largura: `LARGURA_MINIMA_DA_COLUNA` (1%), `larguraDaTabela`, `conferirLarguras`;
  - `completarLarguras`: a coluna sem largura ganha a média; encolhe na mesma proporção se passar de 100; uma lista certa volta igual;
  - `largurasIguais`, `inserirColuna`, `tirarColuna`;
  - `gradeDoEditor`, `gradeParaOEditor`, `semLinhasCobertas` e `colarNaGradeGuardada` levam as larguras.
- **src/documento/modelo.ts:** `Tabela.larguras`, `Tabela.especie`, `ESPECIES_DA_TABELA`, `EspecieDaTabela`.
- **src/modelos/excecoes.ts:** `ELEMENTO_DO_QUADRO`; `elementoDoBloco` devolve o elemento do Quadro para a tabela-quadro (o "só este" aceito é o mesmo da Tabela).
- **src/modelos/ilustracoes.ts:**
  - `numerarIlustracoes` conta o quadro como Quadro onde o modelo tem a espécie, senão como Tabela (lista de tabelas);
  - `rotulosDasIlustracoes(...).temEspecie`;
  - `notaDoQuadro(b, modelo, nomeDaNorma)` dá a nota discreta ("A APA não tem quadro: sai como Tabela, contado com as tabelas, com os fios do quadro.").
- **src/conversor/tabelas.ts (para o Word):**
  - `larguraDoTextoNaPagina(modelo)`: o papel menos as margens, inclusive no Carta;
  - `larguraDasColunas(t, modelo)`: `{ forma: "fixa", colunas (cm), total, porcentagens }` ou `{ forma: "automática", ajuste }`;
  - `fiosDaTabela(t, modelo)`: `{ todos, embaixoDasLinhas }`;
  - `elementoDaTabela`.
- **src/modelos/painel.ts:** as linhas do Quadro (`ilustracoes.tabela.quadro`: as da Tabela sem o "rótulo", que vem das espécies, e com as espécies); "Só neste quadro".
- **src/modelos/arquivo.ts:** `ELEMENTOS_QUE_SO_MUDAM_O_QUE_HERDAM`. Com ele, `completarCopia` traz inteiro, para a cópia antiga, um elemento novo que só muda o que herda; sem isso, um quadro num trabalho antigo da ABNT sairia com os fios do IBGE.
- **No editor (src/editor/nos.ts e tabela.ts):**
  - a largura vai no `colwidth` das células (em %), e `VistaDaGrade` desenha as colunas em porcentagem;
  - o plugin `completarAsLarguras` dá a largura à coluna nova pela mesma conta, e `largurasDaGrade(no)` lê as larguras de uma grade;
  - o Juntar guarda as larguras das colunas que cobre;
  - o nó da tabela tem o atributo `especie` (`data-especie`), e o bloco mostra a etiqueta "Quadro".

## Como sai no PDF
- **Com larguras:** `grade((30fr, 70fr,))` dentro de um recuo (`pad`) dos dois lados (no meio) ou só à direita (à esquerda), para a tabela ficar no lugar também nas páginas seguintes. Nada é medido. O título e a fonte ficam na largura da tabela (ABNT) ou do texto (APA). A continuidade do IBGE continua igual.
- **O quadro:** o elemento dele (todos os fios: `stroke: 0.5pt`). As etiquetas da continuidade levam a espécie (`apud-quadro-3.2-inicio`), para um Quadro 3.2 e uma Tabela 3.2 conviverem; nas tabelas, a etiqueta é a de antes.

## O arquivo .apud versão 17
- Até a 16 abre como está (tabelas automáticas); ao gravar, só a versão muda e a cópia do modelo ganha o Quadro (fios, células, largura).
- A 18 é recusada, explicando.
- Lista de larguras que não fecha com as colunas (quantidade, soma acima de 100, coluna abaixo de 1%) ou espécie que não existe: o Apud recusa, com o motivo.
- Exemplo de verdade da versão 16 nos testes: `src/arquivos/exemplos/trabalho-de-teste-versao-16.apud` (gerado do `main` em 6d72b35).

## Trabalho de teste e gabarito
- O trabalho de teste ganhou duas tabelas:
  - um **Quadro feito como tabela** ("Atividades da equipe no acolhimento", colunas de 30% e 70%), que sai como Quadro 3.2, junto com o quadro-imagem 3.1;
  - a **tabela longa com a largura de cada coluna** (85% da largura do texto).

  A forma curta (scripts/prova-lib.ts) aceita "espécie: quadro" e "larguras: 30, 70".
- Casos novos: `tabelas-por-dentro-abnt`, `tabelas-por-dentro-apa`, `tabelas-por-dentro-a-esquerda-apa`. Os antigos usam `documentoDeTesteDa3g` (sem o que é da 3l-1); os novos, `documentoDeTesteDa3l`.

## Conferido
- npm test (1487), tsc (app e scripts), conferir-modelos, codigo (34 iguais e 3 novos), prova, artigos, vite build.
- PDF antes e depois:
  - os 10 .apud reais dos testes (versões 8 a 16) saíram com o mesmo código Typst e o mesmo texto em cada página;
  - os casos novos e o trabalho de teste (ABNT e APA) foram conferidos de olho e medidos (85% da largura do texto).
- Chrome de verdade, nos dois temas:
  - o quadro 30/70 e a tabela longa de 85% no editor;
  - "+ Coluna" (20 / 46,7 / 33,3) e "− Coluna" (20 / 33,3);
  - salvo na versão 17 e reaberto igual;
  - a Prévia com o Quadro 3.2 fechado, sem erros.

---

# 3l-2: as telas das tabelas

## Escolhas do Francisco (30/11/2026, todas as recomendadas)
- **A largura das colunas pelos dois jeitos:** arrastar a divisa entre as colunas (como no Word e no Google Docs) e um campo com a porcentagem exata.
- **O botão "Largura" na barra da tabela:** mostra a largura ("Largura: 85%" ou "Largura: automática") e abre um menuzinho com o campo e as ações.
- **Criar um quadro:** "Quadro" no menu Inserir e no "/", mais o seletor "Chamar de: Tabela | Quadro" na barra (como o da figura), que também volta a tabela.
- **A nota da APA:** uma linha discreta no bloco, como a nota da Abertura.
- **A correção do título repetido** (achado nesta parte, abaixo) entrou no mesmo PR, porque a conversa estava no Opus.

## O que a tela faz
- **Arrastar a divisa** (src/editor/divisa.ts, o plugin `divisaDasColunas`):
  - a divisa só aparece com o mouse perto da borda de uma coluna;
  - o balãozinho mostra "40% | 60%" (a divisa do meio) ou "coluna 20% · tabela 85%" (a borda da direita);
  - a divisa do meio troca espaço entre as duas vizinhas, e a tabela fica igual; a borda da direita muda a última coluna e a tabela (até 100%);
  - a divisa cai sempre num número inteiro, e nenhuma coluna fica abaixo de 5% no arrasto (`LARGURA_MINIMA_NO_ARRASTO`; pelo campo, até 1%);
  - Esc volta como estava; ao soltar, uma transação só, e o editor fica com o foco (o Ctrl+Z desfaz);
  - numa tabela automática, o primeiro arrasto fixa as colunas como estão na tela, na largura do texto (`largurasDeAgora`).
- **O botão "Largura"** (src/editor/LarguraDaTabela.tsx):
  - "Esta coluna": as outras dividem o resto, e a tabela fica da mesma largura; se não cabe, a tabela cresce até 100%;
  - "A tabela" (ou "O quadro"): todas mudam na mesma proporção;
  - "Distribuir as colunas": todas iguais, sem mudar a largura da tabela;
  - "Largura automática": tira a lista;
  - Enter confirma, Esc fecha em qualquer lugar e volta ao texto, e um texto que não é número dá "Escreva um número, como 30.".
- **O Quadro:**
  - Inserir › "Quadro" e o "/" (`inserirQuadro`: 3 linhas × 2 colunas, com o cabeçalho);
  - "Chamar de" muda só a espécie, e o texto, as larguras e as exceções ficam;
  - a barra, o "No PDF", a janelinha e o painel dizem "Quadro", no masculino (`ehQuadro`, `palavraDoBloco` em src/editor/janelinha.ts: "deste quadro", "Só este", "Apagar quadro");
  - no "/", buscar "quadro" acha o Quadro feito como tabela; o Quadro-imagem continua pela Figura.
- **A nota discreta** (src/editor/nota-do-quadro.ts): um enfeite no fim do bloco, com a frase de `notaDoQuadro`. Ela redesenha quando a norma muda, e o editor não a guarda no texto.
- **Dois ajustes de tela:**
  - com larguras escolhidas, a grade do editor usa `table-layout: auto` (classe `com-larguras`), e a palavra não se quebra mais no meio ("Sema / na"). A coluna estreita cresce na tela o que a palavra pedir, e o PDF segue a porcentagem;
  - até 1180 px, os botões com ícone da barra da tabela ficam só com o ícone (a barra cabe em duas linhas a 1000 px). "Do modelo" mantém o nome.

## Os nomes que as próximas partes usam
- **src/editor/tabela.ts (3l-2):**
  - para o texto: `porcentagemEscrita`, `lerPorcentagem`;
  - as contas: `repartir`, `mudarUmaColuna`, `mudarATabela`, `distribuirColunas`, `arrastarDivisa`, `LARGURA_MINIMA_NO_ARRASTO`;
  - no estado do editor: `gradeDoBloco`, `colunaDoCursor` e `porLarguras` (null tira as larguras).
- **src/editor/divisa.ts:** `desenharLarguras` (a `VistaDaGrade` usa), `gradeNaTela`, `largurasDeAgora`, `divisaDasColunas`.
- **src/editor/ilustracoes.ts:** `tabelaNova(linhas, colunas, especie?)`, `inserirQuadro`.
- **src/editor/nota-do-quadro.ts:** `notasDosQuadros`, `notaDoQuadroNoTexto`.

## O defeito achado e corrigido
Na ABNT, **um quadro sem larguras escolhidas saía com o título repetido no PDF**: uma vez no cabeçalho que se repete em cada página (a continuidade do IBGE) e outra em cima da grade. É o quadro que o "Inserir › Quadro" cria. A causa estava no último ramo de `tabelaParaTypst` (src/conversor/typst.ts, "na largura do texto"), que não tirava o título de cima quando havia continuidade. A correção é uma linha.
- O gabarito (37 casos) continua igual.
- Os 13 .apud de verdade dos testes que abrem saem com o mesmo código Typst. O 14º, da versão de testes antiga, é recusado de propósito.
- Dois testes novos em src/conversor/tabelas.test.ts (o quadro curto e o longo, com o "(continua)"). Sem a correção, os dois falham.

## Conferido
- npm test (1517), tsc, conferir-modelos, codigo (37 iguais), prova, artigos e vite build.
- Chrome de verdade, nos dois temas, em 1400 e 1000 px, sem erros no console:
  - arrastar (30/70 → 40/60) e o Ctrl+Z;
  - o menu (60 → 40/60; o quadro em 80%; "Distribuir"; "Largura automática"; Esc; o aviso de número errado);
  - "Inserir › Quadro", arrastar e digitar 35%, "Chamar de" numa tabela com células juntadas, "+ Coluna" e "− Coluna";
  - salvo e reaberto igual, na tela e no arquivo;
  - na APA: a nota, a janelinha "Quadro" e o painel "Opções: Quadro" e "Só este quadro";
  - a Prévia: o quadro novo como Quadro 3.2, com o título uma vez só.

## A conferir no Windows pelo Francisco
- Arrastar a divisa com o mouse de verdade, no instalador: o cursor de redimensionar e o balão.

## O que vem depois
- **3m (Opus por dentro):** escrever com fluidez, o item 6 da ordem. Prompt: claude/prompt-v2-etapa-3m.md.
