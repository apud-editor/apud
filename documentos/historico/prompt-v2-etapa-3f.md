Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3f da etapa 3: as tabelas** (juntar células e a "régua do Word"). Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa deve estar no Opus.** A parte mexe no conversor para o Typst (tabela com células juntadas, bordas por linha), provavelmente no modelo do documento e no formato do .apud, e nas regras da árvore de elementos. Se você perceber que a parte (ou um pedaço dela) é só de tela, você pode propor dividir em PRs e dizer qual deles aguenta o Sonnet. **Não comece as partes seguintes** (3g partes do trabalho, 3h página, 3i citar mais leve) **nem a etapa 4** (salvar como modelo, galeria, aviso "o modelo mudou"), a etapa 5 (referências montadas pelo Apud) ou a etapa 6 (Word).

## Onde estamos
A etapa 3 tem feitas a 3a (Abertura em blocos), 3b (⚙ da citação longa, fonte e tamanho), 3c (capa e folha de rosto em faixas, com logo), 3d (o motor do painel por dentro) e **3e (as telas do painel e a Prévia "Atualizar", PRs #46, #47 e #48, merge em 29/11/2026)**. O .apud está na **versão 10**. O gabarito do código Typst tem **14 casos**. Há ~1021 testes.

**O que a 3e deixou pronto, e que a 3f vai usar (confirme lendo o código, não confie só nesta lista):**
- **Painel completo** (`src/editor/PainelCompleto.tsx`, `PainelDoCursor.tsx`, `painel-controles.ts`): lê `painelDoElemento(base, modelo, elemento, excecoes?)` (`src/modelos/painel.ts`) e escreve com `mudarSoEste`, `mudarTodos` e `tirarExcecao`. Cada linha tem um `controle` (botões, lista, chave, espaçamento, medida, quantidade, destaque, texto) decidido por `controleDoValor`. **Propriedade nova da tabela no modelo aparece sozinha no painel**; um tipo de valor novo precisa de um controle novo.
- **Janelinha da tabela** (⚙ na margem, Alt+F, quadro na barra; `src/editor/janelinha.ts` e `Ajustes.tsx`): posição, espaço antes e depois, fios e tamanho. Cada botão diz o que escreve.
- **"Só este" em tabela** (3d-1): campo `excecoes` em `Tabela` (posição, espaço antes e depois, fios, alinhamento das células, largura, entrelinha, tamanho), conferido ao abrir o arquivo, aplicado pelo conversor em `ilustracaoDoBloco` e `tamanhoDaTabela`. O selo âmbar de exceção e o selo "fora da norma" já funcionam na tabela.
- **Fora da norma** (`src/modelos/fora-da-norma.ts`, `src/editor/fora-da-norma.ts`, lista em Configurações › Trabalho): vale para qualquer propriedade nova com valor fixo na norma.
- **Tabela longa (IBGE)** (PR #22): número, título e cabeçalho repetidos, "(continua)", "(continuação)", "(conclusão)", fio de baixo, fonte e notas só na última página. **Qualquer mudança na tabela precisa preservar isso** (o gabarito `testes/prova` e o trabalho de teste têm uma tabela de 40 linhas).

## O que a 3f entrega (do plano aprovado em 24/11/2026; ver `claude/plano-v2-etapa-3.md` e `claude/v2-decisoes.md`, decisão 3)
A **"régua mínima: o que o Word permite fazer à mão"** para a tabela:
- **Juntar células** (ao lado e embaixo), e desfazer a junção.
- **Bordas linha a linha** (e, se fizer sentido, coluna a coluna), além do desenho "todos os fios / só o essencial" que já existe.
- **Negrito** (e itálico) numa célula, linha ou coluna; **alinhamento** por célula, linha ou coluna.
- **Rótulo** da tabela ("Tabela 1 - ") como no Word: o que já existe é a propriedade `rótulo` e as espécies (Quadro, Gráfico); confira o que falta.
- Eventualmente largura de colunas. **Pergunte-me o que entra**, em múltipla escolha, antes de começar (ver abaixo).

**Coisas que já sabemos e você precisa decidir com cuidado (proponha, e me peça só o que for escolha minha):**
1. **Como a tabela é guardada hoje:** `Tabela { linhas: Trecho[][][]; cabecalho: number; excecoes? }` (`src/documento/modelo.ts`): cada célula é um texto formatado (trechos). Juntar células e formatar por célula exigem **guardar mais por célula** (por exemplo, junção horizontal e vertical, alinhamento e destaque da célula) — isso **muda o formato: .apud versão 11**, com a 10 abrindo sem mudança e sendo gravada na 11 na primeira mudança; um Apud antigo recusa a 11. Confira com **.apud antigos de verdade** (`src/arquivos/exemplos/`, versões 8, 9 e 10, se houver) e a regra: se mudar chaves do modelo, **converter a cópia do modelo ao abrir** (como `copiaDaVersao8`).
2. **Onde vive cada coisa (decisão 3):** o que é regra geral (fios padrão, alinhamento padrão) fica no **modelo** (propriedades do elemento `ilustracoes.tabela`); o que é desta tabela fica **na tabela** ("só este", `excecoes`) ou **na célula/linha** (dado da própria tabela). Decida o que é exceção, o que é formatação de célula, e como o painel e a janelinha mostram cada um (sem "Todos os iguais" para uma célula).
3. **Editor:** o TipTap tem tabelas (`@tiptap/extension-table`?). Veja o que o editor usa hoje, como a tabela é desenhada, e como o editor mostra células juntadas, seleção de várias células e arrastar. **Sem jsdom**: ponha a lógica (juntar, desfazer, ajustar índices das linhas e colunas ao inserir e apagar) em funções puras e teste com `EditorState` do ProseMirror e `renderToStaticMarkup`.
4. **Conversor (`src/conversor/typst.ts`, `tabelaParaTypst`, `continuidadeDaTabela`):** `table.cell(colspan:, rowspan:, align:, stroke:)` do Typst. **A tabela longa (IBGE) usa uma linha de cabeçalho que se repete, duas marcas (primeira e última linha do corpo) e uma linha vazia de altura zero que fecha o fio** — células juntadas e bordas por linha precisam conviver com isso. Teste com tabela longa **com** junção no cabeçalho e no corpo.
5. **Gabarito do código (`npm run codigo`):** os 14 casos antigos devem ficar **iguais**; ponha casos novos (tabela com junção, bordas por linha, tabela longa com junção) e confira o PDF página por página. Se um caso antigo mudar, explique no PR e regrave com `npm run codigo -- --gravar`.
6. **Os trabalhos de teste:** o `trabalho-de-teste` tem uma tabela curta com nota e uma de 40 linhas; a forma curta do script (`[[tabela longa]]`) provavelmente precisa de sintaxe nova para células juntadas. Rode `npm run trabalho-de-teste`, confira que abre e **mande o arquivo novo para mim**.
7. **Regras de norma:** a ABNT (IBGE) e a APA têm regras de tabela; onde a norma fixa algo (ex.: sem fios laterais), um valor fora disso vira **aviso/"fora da norma"** (já pelo mecanismo existente), nunca erro. Confira o `claude/v2-prototipo-guia.md` e o protótipo aprovado (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) para o desenho da tabela.

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (decisões 2, 3, 5, 11, 12; a ordem de construção e **toda a seção "Em aberto"**), `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3", em especial 3d e 3e), `claude/plano-v2-etapa-3.md` (partes e "Desenho"), `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`. Veja também o checklist de regras (linha "Tabela em mais de uma página") em https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa.
2. **Abra o protótipo aprovado** e siga o desenho da tabela e da barra de tabela, se houver. É guia, não molde: pequenos ajustes você decide e conta no PR; mudança de disposição, de elemento importante, de cor, tipografia, ícone ou do jeito de uma funcionalidade, **pergunte antes**.
3. Clone `apud-editor/apud` (a `main` já tem os PRs #46, #47 e #48) e leia **antes** de propor a divisão: `src/documento/modelo.ts` (`Tabela`, `Trecho`, `Excecoes`), `src/modelos/elementos.ts` (`ilustracoes.tabela`), `excecoes.ts`, `painel.ts`, `fora-da-norma.ts`, `src/conversor/typst.ts` (`tabelaParaTypst`, `continuidadeDaTabela`, `ilustracaoDoBloco`, `tamanhoDaTabela`), `src/editor/extensoes.ts` e como o editor desenha a tabela, `janelinha.ts`, `Ajustes.tsx`, `src/arquivos/formato.ts` e `src/modelos/arquivo.ts`.
4. Rode o trabalho de teste e abra a tabela curta e a longa na Prévia, para ver o ponto de partida.

## Perguntas que talvez você precise me fazer (em múltipla escolha, em linguagem simples)
- O que entra na régua: só juntar células + bordas por linha, ou também negrito/itálico/alinhamento por célula, largura de colunas, cor de fundo.
- Como se seleciona e se junta (selecionar células com o mouse e botão "Juntar" numa barra da tabela, ou menu de contexto) e onde ficam os controles (barra de contexto da tabela, janelinha, painel).
- Se a formatação por célula/linha/coluna vale só para a tabela ou também pode virar regra do modelo.
- Divisão em PRs (por exemplo: 3f-1 por dentro, com o formato, o PDF e o gabarito; 3f-2 a tela).

Só pergunte o que não estiver nesta lista de decisões. Para o resto, escolha a opção recomendada e me diga qual foi.

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código. Todo código que o Apud escreve nasce de uma peça visível.
- Onde se corrige é no meio do texto (decisão 2); exceção só num elemento inteiro (decisão 5). **O editor não imita o PDF** (decisão 12).
- "Todos" num valor fixo pela norma vale, com aviso, só neste trabalho (até a etapa 4). O "só este" é uma exceção (`excecoes`). O selo "Fora da norma" do bloco conta só o "só este" (Francisco, 29/11/2026).
- Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código. Todo valor tem origem e situação.
- Cores só por variáveis do tema (um teste confere); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.
- A exceção é sutil na tela (bolinha âmbar; "exceção" em cinza só ao passar o mouse ou selecionar) — não volte a pôr destaque forte.
- **Lição da 3c-1:** cada .apud leva uma cópia do modelo; ao mudar chaves do modelo ou o formato, teste abrindo .apud antigos de verdade, não só arquivos recém-gerados.
- **Regra de PRs empilhados:** depois do merge (squash) do PR de baixo, refaça o commit do de cima em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), reconfira e só então faça o merge.

**Antes de programar**, me apresente: (1) o que a régua da tabela inclui e como o Word faz (para eu escolher); (2) como a tabela passa a ser guardada (o que muda no .apud, versão 11, e como os arquivos antigos abrem); (3) como fica a tela (seleção de células, juntar, bordas, a barra ou o painel, com um desenho); (4) como o PDF se comporta, inclusive na tabela longa; (5) a divisão em partes, com o modelo (Sonnet ou Opus) de cada uma. Depois de eu aprovar, comece.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinho**. Me peça só o que depender do Windows.

## Verificação antes de cada PR
- `npm test` (inclui `tsc -p tsconfig.node.json`), `npx tsc`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. O código Typst dos **14 casos antigos** não deve mudar; se mudar, explique no PR.
- Compare o PDF antes e depois, **página por página**, no trabalho de teste, nos dois artigos e em .apud reais antigos (`src/arquivos/exemplos/`): iguais, a não ser onde a tabela mudou de propósito.
- Rode `npm run trabalho-de-teste`, confira que o trabalho de teste abre e **mande o arquivo novo para mim**, se ele mudar.
- Se o formato ou as chaves do modelo mudarem (vão mudar nesta parte), **abra .apud antigos de verdade** (versões 8, 9 e 10) e confira que são lidos e regravados sem perder nada; ponha um .apud real da versão 11 nos testes, como na 3c-2.
- Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`, **nos dois temas** e em 1400 e 1000 px. Na prévia do navegador, os trabalhos ficam no localStorage (chave `apud:previa:<arquivo>`), e dá para pôr um .apud ali para abrir.

**Ao fim da parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3") e marque o que foi feito em `claude/v2-decisoes.md` (e no plano, se precisar). **Ao terminar a 3f, escreva o prompt da 3g** (partes do trabalho: apêndices, anexos, glossário, listas de figuras e de tabelas, página nova da Lista de referências, referência cruzada; Opus) para eu abrir em outra conversa.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs (abrir: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`; merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`; CI: `gh api repos/apud-editor/apud/commits/<branch>/check-runs`). Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão. Não dá para apagar branches remotas. Faça o push com `git -c push.negotiate=true push`.
- Se o push for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (ferramenta de adicionar repositório, com acesso de escrita) e tente de novo.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup` ou com `EditorState` do ProseMirror.
- Os documentos do projeto só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores; o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
