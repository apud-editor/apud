Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3e da etapa 3: as telas do painel e a Prévia "Atualizar"**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa deve estar no Sonnet** (a parte é de telas: o motor já está pronto e testado na 3d). Se, no meio, for preciso mexer no conversor para o Typst, no formato do .apud ou nas regras da norma, pare e me avise para trocar para o Opus. **Não comece as partes seguintes** (3f tabelas, 3g partes do trabalho, 3h página, 3i citar mais leve) **nem a etapa 4** (salvar como modelo, galeria, aviso "o modelo mudou"), a etapa 5 (referências montadas pelo Apud) ou a etapa 6 (Word).

## Onde estamos
A 3a (Abertura em blocos, PR #39), a 3b (⚙ da citação longa, fonte e tamanho, PR #40), a 3c (capa e folha de rosto em faixas, PRs #41, #42 e #43) e a **3d (o motor do painel, por dentro, PRs #44 e #45)** estão prontas. O .apud está na **versão 10**.

**O que a 3d deixou pronto (confirme lendo o código, não confie só nesta lista):**
- **"Só este" no PDF** para parágrafo, título, citação longa, peças da capa e da folha de rosto e, desde a 3d, **lista, figura, tabela e nota de rodapé** (`PROPRIEDADES_COM_EXCECAO` em `src/modelos/excecoes.ts`; o conversor aplica por bloco em `src/conversor/typst.ts`). O editor já guarda essas exceções, e o selo âmbar "Exceção" já aparece na lista, figura e tabela. **Falta a tela para criá-las.**
- **O sumário segue a exceção de destaque do título** (resolvido na 3d).
- **`src/modelos/painel.ts`:** `painelDoElemento(base, modelo, elemento, excecoes?)` devolve, para cada elemento, as seções (a do elemento e as partes, como a Identificação e a Fonte e nota da figura), as linhas por aba (Aparência, Montagem, Opções) com o valor, `deOndeVem` em palavras, a situação (fixa, ajustável, escolha, livre), as `opcoes`, `aceitaSoEste`, `temExcecao`, `todosEm` (onde o "Todos os iguais" escreve), `atalho` (a fonte e o tamanho em par na APA), `doTrabalho` e `foraDaNorma`, mais "O que a norma diz". `ELEMENTOS_COM_PAINEL` lista os elementos que têm painel. `base` é a cópia do modelo do trabalho (sem as escolhas), e `modelo`, com elas.
- **`src/modelos/fora-da-norma.ts`:** `foraDaNormaNoBloco` (o "só este" do bloco), `foraDaNormaNasEscolhas` (o "Todos os iguais") e `foraDaNormaNoTrabalho` (tudo, com o lugar de cada bloco, nota e peça). **Decisão do Francisco (29/11/2026): o selo "Fora da norma" de cada bloco conta só o "só este"; o que veio de "Todos os iguais" aparece uma vez, numa lista do trabalho todo, e no painel, linha a linha.**
- A janelinha do ⚙ (`src/editor/Ajustes.tsx`, `janelinha.ts`) existe para parágrafo, título e citação longa, e o ⚙ das peças (`src/telas/FolhaEmFaixas.tsx`, `pecas.ts`). "Mais opções…" ainda está apagado.

## O que a 3e entrega (do plano aprovado em 24/11/2026; ver `claude/plano-v2-etapa-3.md`, seção 3, "Painel completo")
- **O painel completo:** à direita, no lugar da Prévia e das Referências, aberto pelo "Mais opções…" da janelinha (e por onde mais fizer sentido). Ele traz:
  - "Todos os iguais | Só este";
  - as abas Aparência, Montagem e Opções;
  - em cada linha, o controle do tipo, de onde vem o valor, o cadeado quando a norma fixa e "voltar ao do modelo";
  - no fim, recolhido, "O que a norma diz".
  
  O painel acompanha o bloco do cursor. É só tela: ele lê `painelDoElemento` e escreve com `mudarSoEste` e `mudarTodos` (e com `tirarExcecao`), como a janelinha.
- **⚙ e quadro na barra nos outros blocos:** lista, figura, tabela e nota de rodapé, com a janelinha do essencial e "Mais opções…".
- **Selo "Fora da norma"** no bloco (pelo "só este") e uma lista do que o trabalho tem fora da norma (por exemplo, nas Configurações › Trabalho ou no próprio painel). Pergunte onde.
- **Prévia:** botão **"Atualizar"** (refaz na hora) e **liga e desliga da atualização automática** (desligada, a Prévia só muda com "Atualizar" e mostra que está desatualizada). A escolha é do programa, não do trabalho (como o tema). A conta de quando montar está em `src/telas/Previa.tsx` e no worker do Typst. Ver "Em aberto" de `claude/v2-decisoes.md`.
- **Barra em janelas de 1000 px:** o botão "Ver elementos" desce para uma segunda linha (anotado na 3a). Resolva.

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (decisões 2, 3, 5, 12 e 16, a ordem de construção e **toda a seção "Em aberto"**), `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3", em especial o que a 3d entregou e os limites que ela deixou), `claude/plano-v2-etapa-3.md` (seção 3, "Desenho"), `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`.
2. **Abra o protótipo aprovado** (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) e siga o desenho do painel completo. É guia, não molde: pequenos ajustes você decide e conta no PR; mudança de disposição, de elemento importante, de cor, tipografia, ícone ou do jeito de uma funcionalidade, pergunte antes.
3. Clone `apud-editor/apud` (a `main` já tem os PRs #44 e #45) e leia o que vai tocar, **antes** de propor a divisão: `src/modelos/painel.ts`, `fora-da-norma.ts`, `excecoes.ts`, `src/editor/Ajustes.tsx`, `janelinha.ts`, `Editor.tsx`, `src/telas/TelaDoTrabalho.tsx`, `Previa.tsx`, `ColunaDeIcones.tsx`, `FolhaEmFaixas.tsx`, e o conversor só para entender o que cada valor faz.
4. O trabalho de teste (`npm run trabalho-de-teste`; desde a 3d, uma lista, a tabela curta e uma nota já têm "só este") e o roteiro dos PRs #44 e #45.

## Perguntas que talvez você precise me fazer (em múltipla escolha, em linguagem simples)
- Onde fica a lista do que o trabalho tem fora da norma (Configurações › Trabalho, o próprio painel, outro lugar).
- O que entra na janelinha do essencial de cada bloco novo (lista, figura, tabela, nota) e o que fica só no painel.
- Se o painel abre também para os blocos da Abertura e as peças (eles têm painel na conta da 3d).
- Como a Prévia mostra que está desatualizada quando a atualização automática está desligada.

Só pergunte o que não estiver nesta lista de decisões. Para o resto, escolha a opção recomendada e me diga qual foi.

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código.
- Onde se corrige é no meio do texto (decisão 2); exceção só num elemento inteiro (decisão 5). **O editor não imita o PDF** (decisão 12): o painel e a janelinha mudam o PDF, não o desenho do editor.
- "Todos" num valor fixo pela norma vale, com aviso, só neste trabalho (até a etapa 4). O "só este" é uma exceção (`excecoes`).
- O selo "Fora da norma" do bloco conta só o "só este" (Francisco, 29/11/2026).
- Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código. Todo valor tem origem e situação.
- Cores só por variáveis do tema (um teste confere); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.

## Limites conhecidos que a 3e precisa cuidar
- **Trocar uma lista de "com marcador" para "numerada"** pelo botão da barra recria a lista, e o "só esta" dela some. A tela precisa levar as exceções junto (ou avisar).
- **Trocar o texto da nota** mantém o "só esta" dela (`trocarNota`, em `src/editor/notas.ts`); para mudar as exceções, a tela passa o campo `excecoes`, mesmo vazio.

**Antes de programar**, me apresente: (1) como fica o painel completo (com uma imagem ou um desenho, seguindo o protótipo); (2) a janelinha de cada bloco novo; (3) o selo e a lista do "fora da norma"; (4) a Prévia "Atualizar"; (5) a divisão em partes, se fizer sentido mais de um PR, com o modelo de cada uma. Depois de eu aprovar, comece.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinha**. Me peça só o que depender do Windows.

## Verificação antes de cada PR
- `npm test` (inclui `tsc -p tsconfig.node.json`), `npx tsc`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. O código Typst do gabarito (14 casos desde a 3d) não deve mudar nesta parte. Se mudar, explique no PR (regrave com `npm run codigo -- --gravar`).
- Rode `npm run trabalho-de-teste`, confira que o trabalho de teste abre e **mande o arquivo novo para mim**, se ele mudar.
- Se o formato ou as chaves do modelo mudarem (não deveriam nesta parte), **abra .apud antigos de verdade** (`src/arquivos/exemplos/`, versões 8 e 9).
- Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`, **nos dois temas** e em 1400 e 1000 px. Na prévia do navegador, os trabalhos ficam no localStorage (chave `apud:previa:<arquivo>`), e dá para pôr um .apud ali para abrir.

**Ao fim da parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3") e marque o que foi feito em `claude/v2-decisoes.md` (e no plano, se precisar). **Ao terminar a 3e, escreva o prompt da 3f** para eu abrir em outra conversa (no Opus: tabelas, juntar células e régua do Word mexem no conversor).

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs (merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`). Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão. Não dá para apagar branches remotas. Faça o push com `git -c push.negotiate=true push`.
- Se o push for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (ferramenta de adicionar repositório, com acesso de escrita) e tente de novo.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup` ou com `EditorState` do ProseMirror.
- Os documentos do projeto só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- Depois de um PR que entrou "amassado" (squash) no `main`, o PR seguinte, se estava empilhado nele, fica com conflito: refaça o commit em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), confira de novo e empurre com `--force-with-lease`.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores; o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
