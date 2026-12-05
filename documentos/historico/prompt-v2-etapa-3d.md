Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3d da etapa 3: o motor do painel, por dentro**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa deve estar no Opus** (a parte mexe no conversor para Typst, nas exceções "só este" e no modelo do documento). Se estiver no Sonnet, me avise para trocar. **Não comece as partes seguintes** (3e telas do painel e Prévia "Atualizar", 3f tabelas, 3g partes do trabalho, 3h página, 3i citar mais leve) **nem a etapa 4** (salvar como modelo, galeria, aviso "o modelo mudou"), a etapa 5 (referências montadas pelo Apud) ou a etapa 6 (Word).

## Onde estamos
A 3a (Abertura em blocos, PR #39), a 3b (⚙ da citação longa, fonte e tamanho, PR #40), a 3c-1 (capa e folha de rosto em faixas, por dentro, PR #41) e a **3c-2 (as peças da capa e da folha de rosto na tela, PRs #42 e #43)** estão prontas. A 3c-2 trouxe a alça e o ⚙ de cada peça, "+ Peça", "+ Texto", "+ Logo", "escrever diferente só aqui" e o Ctrl+Z da arrumação das folhas; o .apud continuou na **versão 9**. **A 3d é a parte "por dentro" do painel completo; a tela dele é a 3e.**

**O que já existe (confirme lendo o código, não confie só nesta lista):**
- "Só este" no PDF para **parágrafo, título, citação longa, peças da capa e da folha de rosto** e a página nova de agradecimentos, resumos e sumário (`PROPRIEDADES_COM_EXCECAO` em `src/modelos/excecoes.ts`; `LeitorDoBloco` em `src/conversor/typst.ts`). "Todos os iguais" vai para as escolhas do trabalho (`mudarTodos`), com aviso quando a norma fixa o valor.
- A janelinha do ⚙ (`src/editor/Ajustes.tsx`, `janelinha.ts`) para parágrafo, título e citação longa; o ⚙ das peças (`src/telas/FolhaEmFaixas.tsx`, `pecas.ts`). **Listas, figuras, tabelas e notas só têm a alça**, sem ⚙ nem "só este".
- **Limite conhecido da 2a e da 2b:** um título com exceção de destaque ou de maiúsculas sai assim no texto, mas **no sumário segue o destaque do nível** (no trabalho de teste, "Justificativa" aparece em maiúsculas no sumário). Entra nesta parte.
- O aviso "sai da norma" só aparece na hora da mudança (na janelinha); não há uma conta que diga, a qualquer momento, quais valores do trabalho estão fora da norma.

## O que a 3d entrega (do plano aprovado em 24/11/2026; ver `claude/plano-v2-etapa-3.md`)
- **"Só este" no PDF para lista, figura, tabela e nota de rodapé** (e o que mais o painel completo for mostrar dos blocos da abertura): quais propriedades aceitam exceção em cada um, o conversor aplicando por bloco, e o .apud guardando as exceções (provavelmente **versão 10**; ver abaixo).
- **Sumário com a exceção do título** (o limite acima).
- **A conta do "fora da norma":** uma função pura que diz, para um bloco ou para o trabalho inteiro, quais valores saem da norma e por quê (para o selo "Fora da norma" e o painel da 3e).
- **O que o painel completo vai ler:** para cada elemento, as propriedades por aba (Aparência, Montagem, Opções), com o valor, de onde vem, a situação (fixa pela norma, ajustável, escolha) e se aceita "só este". Só a conta, sem tela (a tela é da 3e).

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (decisões 2, 3, 5, 12 e 16, a ordem de construção e **toda a seção "Em aberto"**), `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3", em especial o que a 3c-1 e a 3c-2 entregaram e o "Erro achado pelo Francisco depois do primeiro teste" da 3c-1), `claude/plano-v2-etapa-3.md` (seção 3, "Desenho", com o painel completo), `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`. O protótipo aprovado (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) mostra o painel completo; é desenho de referência, nada dele vira código por cópia.
2. Clone `apud-editor/apud` (a `main` já tem os PRs #42 e #43) e leia o que vai tocar, **antes** de propor a divisão: `src/modelos` (elementos, excecoes, ajustes, herdar, tipos), `src/conversor/typst.ts` (o `LeitorDoBloco`, as listas, figuras, tabelas, notas e o sumário), `src/documento/modelo.ts` e `tiptap.ts` (onde as exceções moram nos blocos e no editor), `src/arquivos/formato.ts` e `src/modelos/arquivo.ts` (versões e conversões), `src/editor/janelinha.ts`.
3. O trabalho de teste (`npm run trabalho-de-teste`), o gabarito do código (`testes/prova/codigo`, 13 casos desde a 3c-2) e o roteiro dos PRs #42 e #43.

## Perguntas que talvez você precise me fazer (em múltipla escolha, em linguagem simples)
- Quais propriedades de lista, figura, tabela e nota aceitam "só este" (as que a régua do Word permite fazer à mão; decisão 3).
- Se o .apud precisar subir para a **versão 10** (para guardar as exceções novas), explique o que acontece com um trabalho da versão 9 e confirme comigo antes.
- Se o selo "Fora da norma" deve contar também o que foi mudado em "todos os iguais" (as escolhas do trabalho) ou só os "só este".

Só pergunte o que não estiver nesta lista de decisões. Para o resto, escolha a opção recomendada e me diga qual foi.

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código.
- Onde se corrige é no meio do texto (decisão 2); exceção só num elemento inteiro (decisão 5). **O editor não imita o PDF** (decisão 12).
- "Todos" num valor fixo pela norma vale, com aviso, só neste trabalho (até a etapa 4). O "só este" é uma exceção (`excecoes`).
- Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código. Todo valor tem origem e situação.
- "Só este" só onde o PDF aplica por bloco (plano da etapa 3, seção 3).
- Cores só por variáveis do tema; ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.

**Antes de programar**, me apresente: (1) as propriedades com "só este" em cada bloco novo e como o conversor as aplica; (2) como o sumário passa a seguir a exceção do título; (3) a conta do "fora da norma" e o que o painel vai ler; (4) o que muda no .apud, no conversor e no gabarito do código (se o gabarito mudar, com a explicação de cada mudança); (5) a divisão em partes, se fizer sentido mais de um PR, com o modelo de cada uma (Opus ou Sonnet). Depois de eu aprovar, comece.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinha**. Me peça só o que depender do Windows.

## Verificação antes de cada PR
- `npm test` (inclui `tsc -p tsconfig.node.json`), `npx tsc`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. O código Typst do gabarito só pode mudar onde a mudança for de propósito, explicada no PR (regrave com `npm run codigo -- --gravar`).
- Rode `npm run trabalho-de-teste`, confira que o trabalho de teste abre (um teste avisa se o formato mudou) e **mande o arquivo novo para mim**.
- **Abra .apud antigos de verdade** (não só arquivos recém-gerados) sempre que as chaves do modelo ou o formato mudarem: na 3c-1, os trabalhos antigos deixaram de abrir porque cada .apud leva uma cópia do modelo com as chaves velhas. Há arquivos reais em `src/arquivos/exemplos/` (versão 8 e versão 9 com a capa arrumada); se o formato subir, grave antes um da versão atual com esta `main`.
- Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`, **nos dois temas**. Se o PDF mudar, compare pixel por pixel com a `main` (git worktree) nos trabalhos antigos.
- O `cargo test` roda só dentro de `src-tauri/arquivos`; o GitHub compila o Tauri no Windows.

**Ao fim da parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3") e marque o que foi feito em `claude/v2-decisoes.md` (e o plano, se precisar). **Ao terminar a 3d, escreva o prompt da 3e** para eu abrir em outra conversa (no Sonnet). **Ao fim da etapa 3**, escreva o prompt da etapa 4.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs (merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`). Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão. Não dá para apagar branches remotas. Faça o push com `git -c push.negotiate=true push`.
- Se o push for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (ferramenta de adicionar repositório, com acesso de escrita) e tente de novo.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup` ou com `EditorState` do ProseMirror.
- Os documentos do projeto só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- Depois de um PR que entrou "amassado" (squash) no `main`, o PR seguinte, se estava empilhado nele, fica com conflito: refaça o commit em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), confira de novo e empurre com `--force-with-lease`.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores; o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
