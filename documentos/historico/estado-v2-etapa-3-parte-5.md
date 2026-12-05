# Estado do projeto Apud: Versão 2, etapa 3, parte 3j (atualizado em 30/11/2026, depois da 3j-2)

Continuação de claude/estado-v2-etapa-3-parte-4.md (3i). Visão geral e combinados: claude/estado-do-projeto.md. A ordem do que vem depois está em claude/v2-modelos-configuraveis.md.

**3j-1, Abertura completa por dentro (Opus), feita:** PR #57, merge em 30/11/2026 depois do "sim" do Francisco, commit 8f09372. Testes do GitHub e instalador do Windows verdes. Prompt em claude/prompt-v2-etapa-3j.md.
- **Números depois da 3j-1:** .apud na **versão 14**; **1331 testes**; gabarito do código com **27 casos** (os 21 antigos iguais e 6 novos); modelos Em branco revisão 6, ABNT 15, APA 12, exemplo 7.
- **A descrição completa está no corpo do PR #57.**

**3j-2, as telas da Abertura completa (Sonnet), feita:** PR #58, merge em 30/11/2026 depois do "sim" do Francisco, commit 27b301a. Prompt em claude/prompt-v2-etapa-3j-2.md. A descrição completa está no corpo do PR #58.
- **Números depois da 3j-2:** .apud continua na **versão 14** (nada mudou no formato, no conversor nem nos modelos); **1373 testes** (+42); gabarito do código com os mesmos **27 casos iguais**; modelos Em branco 6, ABNT 15, APA 12, exemplo 7.
- **Próxima parte:** 3k, página e numeração (claude/prompt-v2-etapa-3k.md).

## Escolhas do Francisco (30/11/2026)
- **Folha de aprovação:** não entra sozinha num trabalho novo; entra pelo "+ Adicionar à abertura", com a dica "pedida em TCC, dissertação e tese; a data e a banca ficam em Configurações › Dados".
- **Banca:** cada membro tem nome, titulação, instituição e uma **função livre** ("Orientador", "Coorientadora", "Membro externo"…).
- **Onde se escreve:** em Configurações › Dados e na própria folha de aprovação (o mesmo dado, como o autor na capa).
- **Orientador:** o nome vem do campo Orientador (um dado só).
- **Banca na peça da folha (3j-2):** **um membro embaixo do outro, como no PDF.** Parada, uma linha por membro; editando, um cartão por membro, com "+ Membro".

## O que a 3j-1 entregou
- **Documento (`src/documento/modelo.ts`):**
  - `ORDEM_DA_ABERTURA`: capa, folha de rosto, ficha, página de título, **errata**, **folha de aprovação**, dedicatória, agradecimentos, epígrafe, resumos, listas de ilustrações e de tabelas, **lista de siglas**, **lista de símbolos**, sumário (NBR 14724:2024, 4.2.1, conferido no texto da norma). O arquivo recusa um bloco fora dessa ordem.
  - `DadosDoTrabalho.dataDeAprovacao` (uma `Data`: `{ ano, mes, dia }`) e `DadosDoTrabalho.banca` (`MembroDaBanca`: `nome`, `orientador: true`, `titulacao`, `instituicao`, `funcao`). O membro orientador não guarda nome.
  - Blocos novos:
    - `Errata` (`referencia`, `linhas` de `LinhaDaErrata`: `folha`, `linha`, `ondeSeLe`, `leiaSe`);
    - `folhaDeAprovacao`, uma `FolhaMontada` em faixas (`FOLHAS_EM_FAIXAS` tem agora quatro folhas);
    - `ListaDeSiglas` (`tipo: "listaDeSiglas" | "listaDeSimbolos"`, `itens` de `ParDaLista`: `termo`, `significado`).
  - **Os três tipos de texto ficam guardáveis** (`TIPOS_GUARDAVEIS`).
  - **Peças novas:** `dataDeAprovacao` e `banca` (15 em `CAMPOS_DAS_PECAS`).
  - **Resumo:** `IDIOMA_OUTRO = "outro"`, com `rotulo` e `rotuloDasPalavrasChave` escritos pela pessoa.
    - `adicionarAAbertura(abertura, tipo, idioma?, rotulos?)` e `blocoVazioDaAbertura(…, rotulos?)` recebem os rótulos (`RotulosDoResumo`).
    - Dois resumos em outros idiomas ficam guardados cada um no seu lugar (a chave inclui o rótulo).
  - **Título repetido:** `Documento.tituloRepetido` (`{ excecoes: { "repetir no começo do texto": "não" } }`).
  - **Função pura nova:** `paresEmOrdem(lista, alfabetica)`.
- **Contas puras:**
  - **`src/conversor/abertura.ts`:**
    - `temErrata` e `linhasDaErrata` (as linhas em branco não saem);
    - `rotulosDoResumo(modelo, resumo)`;
    - `idiomaParaTypst` devolve `undefined` para um código que não é de idioma (o "outro" fica com o idioma do trabalho);
    - `tituloRepetido(modelo, doc)` devolve `{ texto, sai, motivo? }` ou `null`, com o motivo "só este" ou "o texto já começa pelo título";
    - `ELEMENTO_DO_TITULO_REPETIDO` e `REPETIR_NO_COMECO`.
  - **`src/conversor/pecas.ts`:**
    - `membrosDaBanca(dados, modelo, folha)` devolve `{ nome, instituicao }` de cada membro: a função do modelo para o orientador sem função; a titulação não sai duas vezes quando o campo Orientador já começa por ela;
    - o texto da `dataDeAprovacao` (rótulo, e "sem data" quando falta);
    - a banca some na versão sem identificação.
- **PDF (`src/conversor/typst.ts`):**
  - `bancaParaTypst`: o rótulo e, para cada membro, o espaço para assinar, a linha (`largura da linha`) e o texto embaixo;
  - `errataParaTypst`: uma tabela de 4 colunas com cabeçalho repetido, com todos os fios ou só os de fora;
  - `listaDeSiglasParaTypst`: duas colunas, com o termo na largura do mais longo;
  - o resumo com os rótulos da pessoa;
  - o título repetido pela conta `tituloRepetido`.
- **Árvore (`src/modelos/elementos.ts`):** elementos novos, com as linhas do painel completo já em `src/modelos/painel.ts`:
  - `abertura.errata` (título, colunas, fios);
  - `abertura.folhaDeAprovacao` (faixas);
  - `abertura.listas.siglas` e `abertura.listas.simbolos` (título, ordem, destaque do termo);
  - as peças `…pecas.dataDeAprovacao` (rótulo, sem data) e `…pecas.banca` (rótulo, destaque do rótulo, largura da linha, espaço para a assinatura, separador da função, função do orientador), nas peças da capa e nas da página de título.
- **"Só este" (`src/modelos/excecoes.ts`):**
  - página nova nas listas de siglas e de símbolos;
  - `titulos.repetido` › "repetir no começo do texto";
  - a banca aceita posição, afastar, espaço antes e tamanho.
- **Fora da norma:**
  - `LugarDoBloco` tem `{ parte: "tituloRepetido", bloco: 0 }`;
  - na lista, aparece como "Título repetido no começo do texto";
  - "Ir ao bloco" vai ao começo do texto.
- **Correção da citação longa da APA (`src/modelos/ajustes.ts`):** o par "fonte e tamanho" trava só o próprio Texto (`travadoPeloAtalho`).
  - A Citação longa, a Tabela, a Fonte e nota, os Títulos e o Número da página mudam com aviso.
  - O Texto continua só pelo par.
- **Modelos:**
  - **Em branco 6:** a forma de tudo o que é novo; a errata, a folha de aprovação e as listas ficam desligadas (`existe: não`).
  - **ABNT 15:**
    - as regras da errata, da folha de aprovação e da ordem das siglas ganharam efeito;
    - **ajustáveis:** o rótulo e o destaque da banca, o separador da função, a função do orientador, o rótulo da data e o destaque do termo das listas;
    - os comentários do "verificador" foram corrigidos (decisão 11).
  - **APA 12:** só passa a herdar do Em branco 6.
  - **Exemplo 7.**
- **Arquivo (`src/arquivos/formato.ts`):**
  - versão 14, com a conferência de tudo o que é novo;
  - a cópia do modelo de um arquivo até a 13 é completada (`completarCopia`), e nenhuma chave mudou de nome;
  - exemplo de verdade `src/arquivos/exemplos/trabalho-de-teste-versao-13.apud`.
- **Trabalho de teste:** ganhou a errata, a folha de aprovação com a data e três membros (a orientadora, uma coorientadora e um membro externo) e as duas listas. Mandado ao Francisco em 30/11/2026.
  - **Os casos da 3g no gabarito** (`partes-do-trabalho-abnt` e `-apa`) usam o trabalho de teste sem esses blocos (`documentoDeTesteDa3g`), para continuarem iguais.

**Conferido na 3j-1:** npm test (1331), tsc, conferir-modelos, codigo (27 iguais), prova, artigos, vite build, trabalho-de-teste (PDF olhado página a página); no Chrome de verdade, os 16 blocos da Abertura do trabalho de teste, o arquivo da versão 13 abrindo e sendo gravado na 14, a Prévia e o "não repetir" de um artigo APA.

## O que a 3j-2 entregou (as telas)
**Arquivos novos em `src/telas/` (a lógica pura separada da tela, como nas partes anteriores):**
- **`banca.ts`:** `membrosNaTela`, `haOrientadorNaBanca`, `comMembroNovo`, `comOrientadorNaBanca` ("+ Orientador": põe um membro `{ orientador: true }` no alto), `semMembro`, `moverMembro`, `comParteDoMembro` (no orientador, a parte "nome" escreve em `dados.orientador`; em branco, apaga o campo), `membroEmBranco`. Quando o último membro sai, a chave `banca` some dos dados.
- **`tabelas-da-abertura.ts`:** as contas da errata (`comLinhaNaErrata`, `semLinhaNaErrata`, `comCelulaDaErrata`, `comReferenciaDaErrata`) e das listas de pares (`comParNaLista`, `semParNaLista`, `comCelulaDoPar`), `listaEmOrdemAlfabetica` e `dicaDaOrdemDaLista` (diz em que ordem o PDF escreve), `TEXTOS_DA_LISTA`. Linha em branco fica na tela até a pessoa tirar (só não sai no PDF).
- **`titulo-repetido.ts`:** `naoRepetirAqui`, `repetirAqui` (pelo `mudarSoEste`; sem exceção, o `tituloRepetido` do arquivo volta a ser `undefined`) e `HistoricoDoTituloRepetido` (o desfazer e o refazer da linha, locais a ela).
- **Telas:** `MembrosDaBanca.tsx` (a lista de membros, a mesma na peça e em Configurações › Dados), `TabelaDaAbertura.tsx` (a tabelinha da errata e das listas; célula rica só vira campo quando tocada), `LinhaDoTituloRepetido.tsx`.

**Mudanças em arquivos que já existiam:**
- **`src/telas/abertura.ts`:** `FolhaComPecas` inclui a folha de aprovação; peças `dataDeAprovacao` e `banca` (a banca tem `valorEmLinhas` e `membros`); `funcaoPadraoDoOrientador(modelo)`; `resumoDaAbertura(blocos)` (o texto da linha recolhida: os quatro primeiros nomes e "…"); `resumoDoBlocoNovo` **saiu**. `opcoesDeAdicionar` traz **um item só "Resumo"** com `idiomas` (`OpcaoDeIdioma`: os seis idiomas, os resumos em outros idiomas que o trabalho tem ou guarda e "Outro idioma…" com `pedeRotulos`), mais `problemaDoOutroIdioma(abertura, rotulos)` e `comIdiomaDoResumo`.
- **`AberturaEmBlocos.tsx`:** desenha a folha de aprovação em faixas, a errata e as duas listas; o menu "+ Adicionar" tem o submenu do Resumo e o formulário "Outro idioma…"; o bloco de um resumo em "outro" tem os dois rótulos editáveis; recebe `abertaDeInicio` (padrão `false`) e `pedidoDeIr`.
- **`FolhaEmFaixas.tsx` (`PecaNaTela`):** a data da aprovação usa campo de data; a banca mostra uma linha por membro e, ao editar, abre `MembrosDaBanca` (cada letra já vale; "Pronto" ou Esc fecham).
- **`CampoDeParagrafos.tsx`:** ganhou `autoFocar` e `aoEnter` (Enter num campo de parágrafo único avisa quem chamou).
- **`CamposDosDados.tsx` e `Configuracoes.tsx`:** o grupo "Folha de aprovação" (data e banca, com a dica de que a data e as assinaturas vêm depois da aprovação).
- **`TelaDoTrabalho.tsx`:** guarda o `pedidoDeIr` ("Ir ao bloco" abre a Abertura e leva ao bloco), põe a `LinhaDoTituloRepetido` logo depois da Abertura e grava o `tituloRepetido`.

**Decisões da 3j-2 (explicadas no PR #58):**
- **Recolhida ou aberta só vale na sessão** (não é gravada no arquivo, porque mudaria o formato .apud). A Abertura abre sozinha em Modelo › Adicionar à abertura…, ao pôr um bloco, ao escolher um resumo que já existe e em "Ir ao bloco".
- **Enter nas tabelinhas** vai para a célula seguinte; na última célula da última linha (com algo escrito), abre a linha nova.
- **Tirar o orientador da banca** apaga a titulação, a instituição e a função dele; o nome fica no campo Orientador.
- **Banca editada ao vivo**, com "Pronto".
- **Referências de UX usadas:** iA Writer e Bear (a linha do título repetido, fina e cinza), Ulysses e Notion (Abertura recolhida; "Resumo ▸" com submenu), Obsidian e Notion (teclado primeiro: Enter, Tab, Delete, Ctrl+Z); Zotero não entrou.

**Conferido na 3j-2:** npm test (**1373**), tsc, conferir-modelos, codigo (27 iguais), prova, artigos, vite build. No Chrome de verdade, nos dois temas: recolhida e aberta; título repetido (Delete, Ctrl+Z, "Repetir aqui", volta ao reabrir); errata (Enter, "+ Correção", "Tirar", itálico); siglas; menu do Resumo (idiomas, "Outro idioma…" com erro e sucesso, ir ao resumo já presente); folha de aprovação (data, banca, subir e descer, orientador); Configurações › Dados (muda o campo Orientador); o arquivo gravado conferido e reaberto. Um defeito achado e corrigido nesse teste: o Enter numa célula de texto da tabelinha criava linha nova em vez de ir à célula do lado.

**Só o Francisco vê (a testar no Windows):**
- digitar muito rápido logo depois do Enter numa célula de texto da tabelinha (a primeira letra pode demorar um instante, porque o campo abre quando recebe o cursor);
- o seletor de data no idioma do Windows;
- arrastar as peças da folha de aprovação com o mouse real;
- os pontos da 3j-1 que continuam (o PDF do trabalho de teste novo; um trabalho antigo dele; o tamanho da citação longa da APA em "Todos os iguais").

**Limites (nada disso é erro):**
- O 404 no console ao abrir um trabalho na prévia já existia no `main` e continua (claude/pendencias.md).
- O `claude/v2-modelos-configuraveis.md` ainda diz só "3j" no item 3 da ordem; o mapa das instruções diz onde se está.
