Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3h da etapa 3: a página**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa deve estar no Opus:** a 3h mexe na página (modelo, conversor e formato do .apud). Se, ao planejar, parte do trabalho for só tela, ela pode virar uma segunda parte (3h-2) para o Sonnet, como na 3f e na 3g. **Não comece a 3i** (citar mais leve) **nem as etapas 4, 5 e 6.**

## O que a 3h entrega
1. **Frente e verso:** margens invertidas e número da página à esquerda no verso, e a seção primária começando em página ímpar (regras já anotadas no plano, em `claude/plano-v2-etapa-3.md`, "Regras de norma para as partes 3g e 3h"). Escolha como isso vira opção do modelo e como aparece na Prévia e no PDF.
2. **Ficha catalográfica:** posição, página não contada e página reservada (hoje é um "guardado" da Abertura sem efeito).
3. **Cabeçalho com título curto** (APA profissional) e **nota do autor**. O conteúdo da nota do autor ainda não foi conferido com o Francisco: **pergunte antes** de decidir o que entra.
4. **Página de título da APA em faixas editáveis:** hoje é uma faixa só, sem alça. Decidido em 29/11/2026 que ela passa a ter faixas como a capa e a folha de rosto (3c): peças, alça, ⚙, "+ Peça", "+ Texto", "+ Logo" se fizer sentido.

## Onde estamos
- **3g (PRs #51 e #52) feita em 29/11/2026.** .apud na **versão 12**, gabarito do código Typst com **19 casos**, modelos nas revisões Em branco 4, ABNT 13, APA 10 e exemplo 5. Confira no `main` o que mudou desde então e os números de testes.
- Leia `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3": 3c para as faixas da capa e da folha de rosto, 3g para as partes do trabalho), `claude/v2-decisoes.md` e `claude/plano-v2-etapa-3.md`.
- **Para a página de título em faixas**, o que a 3c já tem: `FaixasDaFolha`, as peças `dado`, `texto` e `logo`, `src/telas/pecas.ts`, `src/telas/FolhaEmFaixas.tsx`, `folhaEmFaixasParaTypst` no conversor, e o histórico próprio da arrumação das folhas.
- **Para as regras de página**, o que a 3g já tem: `#pagebreak(weak: true)` nas Referências, partes e listas, as etiquetas invisíveis do PDF só quando há lista ou referência cruzada, `src/documento/partes.ts` e `src/modelos/ilustracoes.ts`.

## Decisões já tomadas (não reabrir)
- **O editor não imita o PDF** (decisão 12): mostra a estrutura, não a formatação. Frente e verso, por exemplo, aparecem na Prévia e no PDF, não no editor.
- O modelo Em branco desliga o que é de norma; ABNT e APA ligam. Tudo "ajustável" quando a norma não fixa.
- Cores só por variáveis do tema; ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.
- **Protótipo** (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN): guia, não molde. Pequenos ajustes você decide e conta no PR. Mudança de disposição, de cor, de ícone ou do jeito de uma funcionalidade: pergunte antes.
- **Lição da 3c-1:** se mudar as chaves do modelo ou o formato, teste com `.apud` antigos de verdade (há exemplos reais das versões 8 a 12 em `src/arquivos/exemplos`), não só com arquivos recém-gerados. Um trabalho antigo não é regravado só por ser aberto.
- **Regra de PRs empilhados:** depois do merge (squash) do PR de baixo, refaça o commit do de cima em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), reconfira e só então faça o merge.

## Planejamento
Antes de programar, **mostre o plano** (partes, o que muda no .apud e no PDF, o que é Opus e o que é Sonnet, e as perguntas ao Francisco, principalmente sobre a nota do autor e a ficha catalográfica). Só comece depois da aprovação.

## Verificação antes do PR
- Rode `npm test`, `npx tsc`, `npm run conferir-modelos`, `npm run codigo` (os casos antigos devem ficar iguais; o que mudar de propósito, explique no PR), `npm run prova`, `npm run artigos` e `npx vite build`.
- Compare o PDF antes e depois, página por página, nos dois artigos, no trabalho de teste e em `.apud` reais antigos.
- Editor num Chrome de verdade (`/usr/bin/google-chrome`, Playwright em Python fora do repositório, `npx vite --port 5199`), nos dois temas e em 1400 e 1000 px. Na prévia do navegador, o trabalho fica no localStorage em `apud:previa:<arquivo>`, dentro de um envelope `{"conteudo": "<texto do .apud>", "modificado": <número>}`; ponha também `apud:tema`. O trabalho do Painel abre clicando em `button.linha`. `npm run trabalho-de-teste` regrava o trabalho de teste: atualize-o com o que a 3h trouxer.
- No PR, peça ao Francisco só o que depende do Windows.

## Ao fim da 3h
Atualize `claude/estado-do-projeto.md`, `claude/v2-decisoes.md` e `claude/plano-v2-etapa-3.md`, e escreva o prompt da 3i em `claude/prompt-v2-etapa-3i.md` (citar mais leve: Sonnet; ver "Em aberto" em `claude/v2-decisoes.md`).

## Limites do ambiente que já conhecemos
- **GitHub:** o `gh` GraphQL está bloqueado, use `gh api` REST.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`.
  - CI: `gh api repos/apud-editor/apud/commits/<branch>/check-runs`.
  - Abra o PR já pronto para revisão. Não dá para apagar branches remotas. Faça o push com `git -c push.negotiate=true push`; se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (com acesso de escrita) e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: lógica em funções puras, tela com `renderToStaticMarkup` ou `EditorState`.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
