Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **etapa 1.5: citar sem parar de escrever**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

Esta conversa pode ficar no **Sonnet**: é uma mudança de tela e de editor, sem mexer no mecanismo dos modelos. Se aparecer algo de arquitetura (por exemplo, mudar como a citação é guardada no documento), pare e me avise para trocar para o Opus. A etapa 1 (mecanismo novo por dentro, PRs #27 a #31) já está concluída. **A etapa 2 (os títulos) é outra conversa; não comece por ela.**

## O pedido (meu, ao testar a 1c)
Hoje, para citar, eu digito "@", abre a janela da citação e eu paro de escrever. Quero:
1. **citar sem sair do fluxo da escrita;**
2. **transformar em citação um texto que já escrevi**, ou o Apud **reconhecer quando eu escrevo uma citação à mão**, como "(Silva, 2019)" ou "Silva (2019)".

A proposta do Claude, que ainda não decidi (está em `claude/v2-decisoes.md`, "Em aberto"):
- **"@" com uma listinha embaixo do cursor**, sem janela: digito "@sil", aparecem as obras que batem, Enter escolhe, e continuo escrevendo. Página depois, com vírgula ("@silva2019, p. 15"), ou outro jeito que você propuser. A janela completa continua existindo para os casos difíceis (apud, várias obras, grifo, tradução, sem referência).
- **Um sublinhado discreto em "(Silva, 2019)"** quando o texto bate com uma obra cadastrada, com "transformar em citação" (Tab ou clique).

## Antes de qualquer código
1. Leia no projeto: `claude/v2-decisoes.md` (decisões 2, 12 e 16, e "Em aberto"), `claude/estado-do-projeto.md` (fase 2, citações: o "@", a janela, o motor) e `claude/v2-identidade-visual.md` (cores, estados de foco, avisos).
2. Clone `apud-editor/apud` e leia: `src/editor/citar.ts` (onde o "@" abre, inserir e trocar a citação), `src/editor/extensoes.ts` (o atalho do "@" e a barra "/", que já usa `@tiptap/suggestion`), `src/editor/JanelaDeCitacao.tsx` e `src/citacoes/janela.ts` (o formulário), `src/editor/citacoes.ts`, `src/referencias/lista.ts` (`buscarReferencias`, `resumoDaReferencia`) e o motor (`src/citacoes/motor.ts`, que monta como a citação sai na norma).
3. **Me apresente antes de programar:** como fica o jeito rápido do "@" (o que se digita, o que aparece, como põe a página, como abre a janela completa, o que acontece se nenhuma obra bater: cadastrar uma nova?); como funciona o reconhecimento da citação escrita à mão (quais formas, ABNT e APA, o que acontece com várias obras do mesmo autor e ano, e quando **não** sublinhar, para não incomodar); e a divisão em partes, um PR cada. Onde houver mais de um caminho razoável, me explique em duas ou três frases e pergunte em múltipla escolha, em linguagem simples.

## Regras que já valem (não reabrir)
- A citação continua sendo um elemento do documento (`citacao` no modelo do documento), ligada à obra. O texto da chamada sai do motor, pela norma do trabalho. Nenhuma norma fixa no código.
- O "@" só abre no começo do parágrafo ou depois de um espaço ("ana@exemplo.org" continua sendo texto).
- Tela de escrita limpa (decisão 12): nada de caixas grandes no meio do texto; tudo some com Esc.
- Tudo funciona só com o teclado.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinha**.

**Verificação antes de cada PR:** `npm test`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`: digitar uma citação pelo jeito rápido, escrever "(Silva, 2019)" à mão e transformar, desfazer com Ctrl+Z.

**Ao fim de cada parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2", criando "Etapa 1.5") e marque o que foi feito em `claude/v2-decisoes.md` (tirando o pedido de "Em aberto" quando estiver decidido e feito).

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs. Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão.
- Não dá para apagar branches remotas.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup`.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores.
