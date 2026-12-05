Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3f-2 da etapa 3: os botões da tabela** (juntar e separar células, alinhar, fio embaixo). Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa pode estar no Sonnet:** a 3f-2 é só tela. O arquivo, o PDF e a tabela longa já foram feitos na 3f-1, no Opus. Se aparecer algo que mexa no formato do .apud, no conversor ou no modelo, pare e me avise (aí é Opus). **Não comece a 3g** nem nada depois dela.

## Onde estamos
- **3f-1 (PR #49, Opus):** a tabela guarda células juntadas, alinhamento por célula e fio embaixo de linha. O .apud está na **versão 11**, o gabarito do código Typst tem **17 casos** e há 1047 testes. **Confira no `main` se o #49 já teve merge**; se não, a 3f-2 sai empilhada nele (ver a regra de PRs empilhados abaixo).
- **Escolhas do Francisco para a 3f (29/11/2026), todas as recomendadas:**
  - entram juntar e separar, o fio embaixo da linha e o alinhamento por célula;
  - **sem fios verticais avulsos** (quem quer todos os fios usa o "Todas", que já existe);
  - **os controles ficam na barra da tabela** (a que já aparece com o cursor na tabela: + Linha, − Linha, + Coluna, − Coluna, "Primeira linha é o cabeçalho"), **sem** menu de clique direito;
  - o Quadro feito como tabela e a largura das colunas ficam para depois.
- **Desenho aprovado** (proposta da 3f, 29/11/2026), na barra da tabela, depois de "− Coluna":
  - | **Juntar células** | **Separar** |
  - | ⟸ ≡ ⟹ (esquerda, centro, direita) | **Do modelo** |
  - | **Fio embaixo** |
  - Ícones no estilo Tabler (traço 1,75) em `src/editor/icones.tsx`: table-plus/table-minus (ou parecidos) para juntar e separar, align-left/center/right e border-bottom.

## O que a 3f-1 deixou pronto (confirme lendo o código)
- **`src/documento/modelo.ts`:**
  - `Tabela.juncoes?: { linha, coluna, linhas, colunas }[]`;
  - `alinhamentos?: { linha, coluna, alinhamento }[]`, com o alinhamento sendo "à esquerda", "centralizado" ou "à direita";
  - `fios?: number[]`.
  - A grade guardada é retangular: as células cobertas ficam vazias.
- **`src/documento/tabela.ts` (puro):**
  - `conferirGrade`. Recusa junção que atravessa a divisa entre o cabeçalho e o corpo, sobreposta, de uma célula só, célula coberta com texto e linha toda coberta;
  - `mapaDaGrade`, `gradeDoEditor`, `gradeParaOEditor`, `semLinhasCobertas`, `colunaDaCelula` e `colarNaGradeGuardada`.
- **Editor (`src/editor/nos.ts`):**
  - as células têm o atributo `alinhamento` (`data-alinhamento`, que o editor não mostra: decisão 12);
  - a linha tem o atributo `fio` (`data-fio`; CSS em App.css: borda mais escura embaixo);
  - colspan e rowspan são os do próprio TipTap/prosemirror-tables, que já desenha as células juntadas e a seleção de várias células (`.selectedCell`). Arrastar o mouse e Shift+clique já selecionam.
- **`src/documento/tiptap.ts`:** `gradeDe`, `linhasDoJson` e `gradeParaJson` fazem a ida e volta. Uma junção do cabeçalho que desce para o corpo leva as linhas para o cabeçalho.
- **Barra da tabela:** `ContextoDaIlustracao` em `src/editor/Editor.tsx` (procure "Opções da tabela").

## O que a 3f-2 entrega
1. **Juntar células:**
   - ativo quando há uma seleção de células (CellSelection) com duas ou mais células;
   - usa o `mergeCells` do prosemirror-tables;
   - **antes de juntar**, recusa (botão apagado com a explicação ao passar o mouse) a seleção que pega cabeçalho e corpo: "Junte células do cabeçalho com o cabeçalho e do corpo com o corpo";
   - o texto das células juntadas fica junto, como no Word (confira o que o `mergeCells` faz com vários parágrafos: a célula do Apud é um parágrafo só);
   - Ctrl+Z desfaz.
2. **Separar:** ativo com o cursor numa célula juntada; usa o `splitCell`.
3. **Alinhar:**
   - esquerda, centro e direita escrevem o atributo `alinhamento` em todas as células da seleção (ou na do cursor);
   - selecionar uma coluna inteira e alinhar é o "alinhar a coluna";
   - "Do modelo" tira o atributo;
   - o botão do alinhamento atual fica marcado (`aria-pressed`).
4. **Fio embaixo:** liga e desliga o atributo `fio` nas linhas da seleção.
5. **"+ Linha" copia o alinhamento da linha de cima**, como no Word. O fio não vai junto.
6. **Ctrl+B e Ctrl+I com várias células selecionadas** valem para todas (confira; o ProseMirror deve fazer sozinho).
7. **Lógica em funções puras** (por exemplo, `src/editor/tabela.ts`: `podeJuntar`, `podeSeparar`, `alinhamentoDaSelecao`, `alinharCelulas`, `ligarFio`), testadas com `EditorState` do ProseMirror (veja `src/editor/ilustracoes.test.ts`). Confira com `blocosDoEditor` que o resultado passa em `conferirGrade`.
8. **Botões apagados explicam o motivo** ao passar o mouse ("Selecione duas ou mais células: arraste o mouse ou use Shift+clique").

**Não muda:** o arquivo, o conversor, o gabarito (17 casos iguais), o painel e a janelinha (continuam só com o que vale para a tabela inteira). Junção, alinhamento e fio são dados da tabela: sem "Todos os iguais" e fora do "fora da norma".

## Decisões já tomadas (não reabrir)
- O editor não imita o PDF (decisão 12): o alinhamento só aparece na Prévia; a junção e o fio aparecem porque são estrutura.
- Cores só por variáveis do tema (um teste confere); ícones no estilo Tabler, traço 1,75.
- A exceção é sutil na tela (bolinha âmbar).
- **Regra de PRs empilhados:** depois do merge (squash) do PR de baixo, refaça o commit do de cima em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), reconfira e só então faça o merge.

## Verificação antes do PR
- Rode `npm test`, `npx tsc`, `npm run conferir-modelos`, `npm run codigo` (17 iguais), `npm run prova`, `npm run artigos` e `npx vite build`.
- Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, Playwright em Python, só no ambiente), com `npx vite --port 5199`, **nos dois temas** e em 1400 e 1000 px:
  - selecionar, juntar, separar, alinhar, fio, Ctrl+Z;
  - "+ Linha" depois de juntar;
  - gravar, reabrir e conferir na Prévia.
  - Na prévia do navegador, o trabalho fica no localStorage na chave `apud:previa:<arquivo>`, **dentro de um envelope** `{"conteudo": "<o texto do .apud>", "modificado": <número>}`.
  - O trabalho de teste (`npm run trabalho-de-teste`) já tem as duas tabelas com junções.
- No PR, peça ao Francisco só o que depende do Windows: arrastar o mouse para selecionar no app instalado, os botões, a Prévia e o PDF exportado.

## Ao fim da 3f (depois do merge da 3f-2)
- Atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3": a 3f, com a 3f-1 e a 3f-2; use a descrição do PR #49 para a 3f-1) e marque a 3f como feita em `claude/v2-decisoes.md`:
  - ordem de construção;
  - decisão 3 (régua da tabela feita);
  - decisão 4 (.apud versão 11 desde a 3f-1);
  - "Em aberto" (limites que sobrarem; Quadro como tabela e largura das colunas para depois).
- **Escreva o prompt da 3g** (partes do trabalho: apêndices, anexos, glossário, listas de figuras e de tabelas, página nova da Lista de referências, referência cruzada; Opus) em `claude/prompt-v2-etapa-3g.md`, para o Francisco abrir em outra conversa.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
    - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
    - Merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`.
    - CI: `gh api repos/apud-editor/apud/commits/<branch>/check-runs`.
  - Abra o PR já pronto para revisão. Não dá para apagar branches remotas.
  - Faça o push com `git -c push.negotiate=true push`. Se ele for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (com acesso de escrita) e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. Sem jsdom: lógica em funções puras, tela com `renderToStaticMarkup` ou `EditorState`.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
