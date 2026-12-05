Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3g da etapa 3: as partes do trabalho** (apêndices, anexos, glossário, listas de figuras e de tabelas, página nova da Lista de referências e referência cruzada). Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa deve estar no Opus.** A parte cria blocos novos no modelo do documento, muda o formato do .apud (versão 12), mexe no conversor para o Typst (listas montadas pelo Apud, apêndices e anexos no sumário, referência cruzada que depende da numeração) e nas regras da árvore de elementos. Se você perceber que um pedaço é só de tela, pode propor dividir em PRs e dizer qual deles aguenta o Sonnet (como foi na 3f). **Não comece as partes seguintes** (3h página, 3i citar mais leve) **nem a etapa 4** (salvar como modelo, galeria, aviso "o modelo mudou"), a etapa 5 (referências montadas pelo Apud) ou a etapa 6 (Word).

## Onde estamos
A etapa 3 tem feitas a 3a (Abertura em blocos), 3b (⚙ da citação longa, fonte e tamanho), 3c (capa e folha de rosto em faixas, com logo), 3d (o motor do painel por dentro), 3e (as telas do painel e a Prévia "Atualizar") e **3f (tabelas: 3f-1 por dentro, PR #49, e 3f-2 os botões, PR #50, merge em 29/11/2026)**. O .apud está na **versão 11**. O gabarito do código Typst tem **17 casos**. Há **1076 testes**.

**O que a 3f deixou pronto, e que a 3g pode usar (confirme lendo o código, não confie só nesta lista):**
- **Tabela com mais coisas** (`src/documento/modelo.ts`): `Tabela.juncoes`, `alinhamentos` e `fios`, com a grade sempre retangular; contas puras em `src/documento/tabela.ts` (`conferirGrade`, `mapaDaGrade`, `gradeDoEditor`, `gradeParaOEditor`...). Junção, alinhamento da célula e fio da linha são **dados da tabela** (não são "só este", não contam no "fora da norma").
- **Botões da tabela** na barra de contexto (`src/editor/Editor.tsx`, "Opções da tabela"; lógica pura em `src/editor/tabela.ts`): juntar, separar, alinhar, "Do modelo", "Fio embaixo". A barra de contexto de uma figura ou tabela é o lugar natural para um botão novo desses blocos.
- **Tabela longa (IBGE)** com número, título e cabeçalho repetidos, "(continua)", "(continuação)", "(conclusão)": qualquer mudança na tabela precisa preservar isso. **Uma lista de tabelas precisa do número e do título de cada tabela, na ordem do texto.**
- **Painel, janelinhas, "fora da norma"** (3d e 3e): propriedade nova de um elemento aparece sozinha no painel; um tipo de valor novo precisa de um controle novo (`controleDoValor`).

## O que a 3g entrega (do plano aprovado em 24/11/2026; ver `claude/plano-v2-etapa-3.md` e `claude/v2-decisoes.md`)
- **Apêndices e anexos:** partes do trabalho depois das referências, com divisor no editor (como "Abertura" e "Texto") e título no jeito da norma ("APÊNDICE A – TÍTULO", "ANEXO A – TÍTULO"; na APA, "Apêndice"). Letras na ordem, no sumário.
- **Glossário** (opcional): forma a conferir comigo.
- **Listas de figuras e de tabelas** (e, se a norma pedir, de ilustrações): montadas pelo Apud "na ordem do texto, com a página". Hoje a lista de figuras, a de tabelas e a de ilustrações são elementos **guardados** na árvore (`modelos/elementos.ts`), sem efeito.
- **Página nova da Lista de referências:** a propriedade "página nova" do elemento está **reservada** no modelo (sem efeito); a parte liga o efeito (na ABNT, a conferir comigo).
- **Referência cruzada automática** ("ver Tabela 2", "ver Figura 3"): um trecho novo no texto, ligado a uma figura ou tabela por um **identificador estável**, que muda de número sozinho quando a figura ou tabela muda de lugar (como a numeração dos títulos e das citações).

**Coisas que já sabemos e você precisa decidir com cuidado (proponha, e me peça só o que for escolha minha):**
1. **Como cada coisa é guardada:** blocos novos (`apendice`, `anexo`, `glossario`), um trecho novo (`referenciaCruzada`) e um identificador estável de figura e tabela mudam o **formato: .apud versão 12**, com a 11 abrindo sem mudança e sendo gravada na 12 na primeira mudança; um Apud antigo recusa a 12. Se mudar chaves do modelo, **converter a cópia do modelo ao abrir** (como `copiaDaVersao8`) e testar com **.apud antigos de verdade** (`src/arquivos/exemplos/`, versões 8, 9, 10 e 11).
2. **Onde vive cada coisa (decisão 3):** o que é regra geral (formato do título do apêndice, se a lista leva a página) fica no **modelo**; o que é deste bloco fica nele ou em "só este".
3. **Referência cruzada e numeração:** a numeração das figuras e tabelas é contada pelo conversor (e pelo editor, para mostrar o número); o trecho precisa mostrar no editor o mesmo número do PDF, e avisar quando o alvo foi apagado (como a citação de uma referência apagada). Pense no que acontece ao colar, mover o bloco (decisão 16: mover refaz tudo) e trocar de norma (APA numera tudo como Figura).
4. **Conversor (`src/conversor/typst.ts`):** listas com página usam as etiquetas do Typst; a prévia e o PDF devem ter as mesmas páginas (já há `marcarBlocos` só na prévia). Apêndices e anexos entram no sumário (a conferir comigo como).
5. **Gabarito do código (`npm run codigo`):** os **17 casos antigos devem ficar iguais**; ponha casos novos e confira o PDF página por página. Se um caso antigo mudar, explique no PR e regrave com `npm run codigo -- --gravar`.
6. **Trabalhos de teste:** o `trabalho-de-teste` precisa de apêndice, anexo, glossário, as listas e uma referência cruzada; a forma curta do script provavelmente precisa de sintaxe nova. Rode `npm run trabalho-de-teste`, confira que abre e **mande o arquivo novo para mim**.
7. **Regras de norma:** o que a ABNT e a APA dizem sobre cada parte já está no modelo com fonte (ver "Regras de norma para as partes 3g e 3h" em `claude/plano-v2-etapa-3.md`). **A conferir comigo quando chegar:** desenho das linhas das listas de ilustrações e de tabelas, forma do glossário, apêndice e anexo no sumário, Referências em página nova na ABNT.

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (decisões 2, 3, 5, 11, 12, 16; a ordem de construção e **toda a seção "Em aberto"**), `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3", em especial 3e e 3f), `claude/plano-v2-etapa-3.md` (partes, "Desenho" e "Regras de norma para as partes 3g e 3h"), `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`. Veja também o checklist de regras em https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa.
2. **Abra o protótipo aprovado** (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) e siga o desenho dos divisores e dos blocos, se houver. É guia, não molde: pequenos ajustes você decide e conta no PR; mudança de disposição, de elemento importante, de cor, tipografia, ícone ou do jeito de uma funcionalidade, **pergunte antes**.
3. Clone `apud-editor/apud` (a `main` já tem os PRs #49 e #50) e leia **antes** de propor a divisão: `src/documento/modelo.ts`, `src/modelos/elementos.ts` (listas, apêndice, anexo, glossário, referências), `src/documento/estrutura.ts`, `src/conversor/typst.ts` (sumário, numeração de figuras e tabelas, lista de referências), `src/editor/extensoes.ts` (como blocos e trechos entram no editor), `src/telas/AberturaEmBlocos.tsx` (o divisor "Abertura" e a linha "Página nova"), `src/arquivos/formato.ts` e `src/modelos/arquivo.ts`.
4. Rode o trabalho de teste e abra o sumário, as figuras e as tabelas na Prévia, para ver o ponto de partida.

## Perguntas que talvez você precise me fazer (em múltipla escolha, em linguagem simples)
- Como o apêndice e o anexo entram no editor (divisores novos depois do Texto, ou blocos soltos) e como se escolhe a letra (automática, na ordem).
- A forma do glossário (lista de termo e definição, em ordem alfabética?).
- Como a referência cruzada é inserida (comando "/", botão, ou escolhendo a figura ou tabela numa lista) e como aparece no editor.
- As linhas das listas de figuras e de tabelas (número, título, pontilhado, página) e se a lista de ilustrações, quando a norma a pede, é uma só.
- Divisão em PRs (por exemplo: 3g-1 por dentro, com o formato, o PDF e o gabarito; 3g-2 a tela).

Só pergunte o que não estiver nesta lista de decisões. Para o resto, escolha a opção recomendada e me diga qual foi.

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código. Todo código que o Apud escreve nasce de uma peça visível.
- Onde se corrige é no meio do texto (decisão 2); exceção só num elemento inteiro (decisão 5). **O editor não imita o PDF** (decisão 12): a formatação só aparece na Prévia; o que é estrutura (junção, fio, número) aparece.
- **Sem conferências de limites** (decisão 11): o Apud não verifica páginas nem palavras. O selo "Fora da norma" só diz quando um valor de formatação saiu do que a norma pede, e conta só o "só este".
- "Todos" num valor fixo pela norma vale, com aviso, só neste trabalho (até a etapa 4). Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código. Todo valor tem origem e situação.
- Cada elemento do texto é um bloco e anda sozinho ao arrastar (decisão 16); numeração, Estrutura, citações e Prévia se refazem sozinhas.
- Cores só por variáveis do tema (um teste confere); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.
- A exceção é sutil na tela (bolinha âmbar; "exceção" em cinza só ao passar o mouse ou selecionar): não volte a pôr destaque forte.
- **Lição da 3c-1:** cada .apud leva uma cópia do modelo; ao mudar chaves do modelo ou o formato, teste abrindo .apud antigos de verdade, não só arquivos recém-gerados.
- **Regra de PRs empilhados:** depois do merge (squash) do PR de baixo, refaça o commit do de cima em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), reconfira e só então faça o merge.
- **Anotado na 3f-2 (não é erro):** o Ctrl+Z logo ao abrir um trabalho desfaz a retirada dos números escritos à mão nos títulos (é de propósito, decisão da 2b: "uma mudança só; Ctrl+Z desfaz"), e o título passa a mostrar "1 1 Introdução".

**Antes de programar**, me apresente: (1) o que cada parte do trabalho é, como a norma a trata e como fica no editor (com um desenho); (2) como é guardado (o que muda no .apud, versão 12, e como os arquivos antigos abrem); (3) como a referência cruzada acompanha a numeração; (4) como o PDF se comporta (listas com página, sumário, Referências em página nova); (5) a divisão em partes, com o modelo (Sonnet ou Opus) de cada uma. Depois de eu aprovar, comece.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinho**. Me peça só o que depender do Windows.

## Verificação antes de cada PR
- `npm test` (inclui `tsc -p tsconfig.node.json`), `npx tsc`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. O código Typst dos **17 casos antigos** não deve mudar; se mudar, explique no PR.
- Compare o PDF antes e depois, **página por página**, no trabalho de teste, nos dois artigos e em .apud reais antigos (`src/arquivos/exemplos/`): iguais, a não ser onde a parte mudou de propósito.
- Rode `npm run trabalho-de-teste`, confira que o trabalho de teste abre e **mande o arquivo novo para mim**, se ele mudar.
- Se o formato ou as chaves do modelo mudarem (vão mudar nesta parte), **abra .apud antigos de verdade** (versões 8 a 11) e confira que são lidos e regravados sem perder nada; ponha um .apud real da versão 12 nos testes, como na 3c-2.
- Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`, **nos dois temas** e em 1400 e 1000 px. Na prévia do navegador, os trabalhos ficam no localStorage (chave `apud:previa:<arquivo>`, **dentro de um envelope** `{"conteudo": "<o texto do .apud>", "modificado": <número>}`), e dá para pôr um .apud ali para abrir. Em Playwright, um botão com `aria-disabled` não aceita clique normal: use `force=True` para testar o clique no botão apagado.

**Ao fim da parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3") e marque o que foi feito em `claude/v2-decisoes.md` (e no plano, se precisar). **Ao terminar a 3g, escreva o prompt da 3h** (página: frente e verso, ficha catalográfica, cabeçalho com título curto e nota do autor da APA profissional, e a página de título da APA em faixas; Opus) para eu abrir em outra conversa.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs (abrir: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`; merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`; CI: `gh api repos/apud-editor/apud/commits/<branch>/check-runs`). Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão. Não dá para apagar branches remotas. Faça o push com `git -c push.negotiate=true push`.
- Se o push for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (ferramenta de adicionar repositório, com acesso de escrita) e tente de novo. O clone é raso (`git clone --depth 1`) e precisa de `npm ci` antes dos testes.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup` ou com `EditorState` do ProseMirror.
- Os documentos do projeto só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores; o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
