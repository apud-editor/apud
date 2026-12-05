Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **etapa 2: a primeira fatia visível, os títulos**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

Esta conversa deve estar no **Opus**: a etapa mexe no modelo do documento (a exceção "só este"), no conversor (numeração, maiúsculas e página nova automáticas) e na herança. Partes só de tela podem ir para o Sonnet; diga quais na divisão. Se a conversa estiver no Sonnet, me avise para trocar. As etapas 0 (identidade visual), 1 (mecanismo novo por dentro, PRs #27 a #31) e 1.5 (citar sem parar de escrever) vêm antes. **A etapa 3 (todos os elementos) é outra conversa; não comece por ela.**

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (decisões 2, 3, 5, 10, 12 e 16, e a ordem de construção), `claude/estado-do-projeto.md` (seção "Versão 2", principalmente o que a etapa 1 entregou: a árvore, as heranças, os modelos em texto, o conversor e o .apud versão 5), `claude/plano-v2-etapa-1.md`, `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`. O protótipo aprovado (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) mostra o ⚙, a janelinha "todos / só este", o quadro de valores na barra, as etiquetas na margem, "Ver elementos" e o arrastar. É desenho de referência; nada dele vira código por cópia.
2. Clone `apud-editor/apud` e leia o que vai tocar, **antes** de propor a divisão:
   - `src/modelos`: `elementos.ts` (a árvore; em Títulos já estão reservadas, desligadas, as opções **numerar sozinho**, **maiúsculas sozinho** e **página nova**), `herdar.ts` (`valorEfetivo`, `somar`), `ajustes.ts` (as escolhas do trabalho, pelo caminho "Elemento › propriedade"), `arquivo.ts` (a cópia do modelo no .apud), `norma.ts`, `embutidos.ts`, e os modelos em `modelos/*.txt`;
   - `src/conversor/typst.ts` (o `Leitor`, que lê o modelo), `src/documento` (modelo do documento, versão 5, ida e volta com o TipTap) e `src/arquivos/formato.ts`;
   - `src/editor` (blocos, barra "/", extensões, a Estrutura) e `src/telas/TelaDoTrabalho.tsx`;
   - o gabarito do código em `testes/prova/codigo` e `scripts/codigo-lib.ts`.

## O que a etapa 2 entrega (da ordem de construção)
- **Ícone ⚙ na margem do elemento** ao passar o mouse; clique ou **Alt+F** abre a **janelinha** com o essencial e a escolha **"todos / só este"**. "Mais opções…" fica para o painel completo (etapa 3).
- **Quadro de valores na barra**, só de leitura, que mostra os valores do elemento onde está o cursor e abre a janelinha.
- **"Todos / só este" para Texto e Títulos.** "Só este" cria uma exceção no bloco. A herança da etapa 1 já prevê a ordem: **vale a exceção do bloco, senão o elemento, senão o de cima.** O campo da exceção entra no documento do .apud nesta etapa (a versão 5 aceita campo novo, mas confira se precisa subir para 6 e explique).
- **Numeração, maiúsculas e página nova automáticas dos títulos** (decisão 10), ligadas pelo modelo e visíveis no editor: número em cinza, marca de página nova, e "só este" para desligar num título.
- **Blocos com etiqueta na margem**, botão **"Ver elementos"** e **arrastar para mudar de lugar** (decisão 16): cada elemento anda sozinho, inclusive os títulos; numeração, Estrutura e Prévia se refazem depois de mover; "Mover para cima / para baixo" no ⚙ como alternativa sem mouse.

**Fica para depois, não faça agora:** o painel completo e os outros elementos (etapa 3), salvar como modelo, galeria e aviso "o modelo mudou" (etapa 4), referências montadas pelo Apud (etapa 5), Word (etapa 6).

## Perguntas que você vai precisar me fazer (em múltipla escolha, em linguagem simples)
- **Para onde vai o "todos" nesta etapa**, antes de existir "salvar como modelo" (etapa 4)? Hoje as escolhas do trabalho só aceitam valores **ajustáveis** e **escolhas**; um valor confirmado pela norma é fixo. Mudar um valor confirmado vale? Com aviso? Fica só neste trabalho até a etapa 4?
- **Números escritos à mão nos títulos:** na v1, eu escrevia "1.1 Contexto" no próprio título. Com a numeração automática ligada, o que fazer com um número já escrito (tirar sozinho, perguntar, avisar)?
- **Ligar por padrão:** a ABNT numera os títulos e a APA não; o Em branco vem com tudo desligado (decisões 10 e 13). Confirme comigo antes de mudar os modelos ABNT e APA, porque isso muda o PDF dos trabalhos de teste e o gabarito do código (explique cada mudança do gabarito no PR).

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código.
- Onde se corrige é no meio do texto, onde o problema aparece (decisão 2). Não há formatação livre de um trecho: exceção só num elemento inteiro (decisão 5).
- **O editor não imita o PDF** (decisão 12): a formatação do modelo só aparece na Prévia e no PDF. A barra não tem fonte, tamanho nem alinhamento.
- Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código.
- Todo valor tem origem e situação, e o "só este" mostra de onde vem cada valor (deOndeVem, em herdar.ts).

**Antes de programar**, me apresente: (1) como a exceção "só este" fica guardada no documento e entra na herança; (2) como o conversor aplica numeração, maiúsculas e página nova (e o que muda no gabarito do código); (3) o desenho da janelinha e do quadro de valores (o que aparece para Texto e para Títulos); (4) a divisão em partes, um PR cada, com o modelo de cada uma (Opus ou Sonnet). Depois de eu aprovar, comece pela primeira parte.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinha**. Me peça só o que depender do Windows.

**Verificação antes de cada PR:** `npm test`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. O código Typst do gabarito só pode mudar onde a mudança for de propósito, explicada no PR (regrave com `npm run codigo -- --gravar`). Confira também o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`. O `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` roda localmente; o `cargo check` do Tauri não, o GitHub compila no Windows.

**Ao fim de cada parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 2") e marque o que foi feito em `claude/v2-decisoes.md`. **Ao fim da etapa 2**, escreva o prompt da etapa 3 para eu abrir em outra conversa.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs. Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão.
- Não dá para apagar branches remotas.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup`.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores.
