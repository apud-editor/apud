Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **etapa 3: todos os elementos**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

Esta conversa deve estar no **Opus**: a etapa mexe na árvore de elementos, no modelo do documento (a Abertura vira blocos), no .apud (provavelmente versão 7) e no conversor. Partes só de tela podem ir para o Sonnet; diga quais na divisão. Se a conversa estiver no Sonnet, me avise para trocar. As etapas 0 a 2 vêm antes (a etapa 2 terminou com os PRs #34 a #38). **A etapa 4 (modelos: salvar como modelo, galeria, aviso "o modelo mudou") é outra conversa; não comece por ela.**

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (decisões 3, 5, 8, 12 e 16, a ordem de construção e **toda a seção "Em aberto"**, principalmente a proposta da "Abertura do trabalho em elementos" e a nota sobre a janela de editar a citação), `claude/estado-do-projeto.md` (seção "Versão 2", principalmente o que as etapas 1 e 2 entregaram e os "Limites da etapa 2"), `claude/plano-v2-etapa-2.md`, `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`. O protótipo aprovado (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) mostra o painel completo, a capa em faixas de peças e as telas dos outros elementos. É desenho de referência; nada dele vira código por cópia.
2. Clone `apud-editor/apud` e leia o que vai tocar, **antes** de propor a divisão:
   - `src/modelos` (a árvore em `elementos.ts`, a herança em `herdar.ts`, as exceções em `excecoes.ts`, as escolhas do trabalho em `ajustes.ts`, os títulos automáticos em `titulos.ts`) e os modelos em `modelos/*.txt`;
   - `src/editor`: `Ajustes.tsx` e `janelinha.ts` (o ⚙, a janelinha "todos / só este" e o quadro da barra, hoje **só para parágrafo e título**), `destaque.ts`, `mover.ts` e `arrastar.ts` (etiquetas, contorno e arrastar: a alça já vale para qualquer bloco, menos a lista de Referências), `nos.ts` (citação longa, figura, tabela, nota) e `extensoes.ts`;
   - `src/documento` (modelo do documento, .apud versão 6, ida e volta com o TipTap), `src/conversor/typst.ts` e `src/conversor/abertura.ts`, e `src/telas` (`AberturaDoTrabalho`, `Configuracoes`, `Assistente`, `TelaDoTrabalho`);
   - o gabarito do código em `testes/prova/codigo`, o trabalho de teste (`testes/trabalho-de-teste`, `npm run trabalho-de-teste`) e o roteiro dos PRs #37 e #38.

## O que a etapa 3 entrega (da ordem de construção)
O painel completo e os outros elementos, cada um com seu ⚙, "todos / só este" e quadro na barra:
- **Painel completo** ("Mais opções…", hoje apagado na janelinha): as três abas do elemento (Aparência, Montagem, Opções), com a origem de cada valor.
- **⚙ e quadro de valores para os outros blocos:** lista, citação longa, figura, tabela, nota, e os da Abertura. O "Mover para cima / para baixo" já existe na janelinha; as listas e os outros têm hoje só a alça.
- **Abertura desmembrada em elementos** (proposta de 24/11/2026 em "Em aberto" de v2-decisoes.md; provavelmente a primeira parte): Capa, Folha de rosto, Dedicatória, Epígrafe, Agradecimentos, cada Resumo e Sumário viram blocos do editor, com etiqueta e ⚙; a capa e a folha de rosto mostram as peças (instituição, curso, autoria, título, cidade, ano, logo) e cada peça se edita ali; "Adicionar à abertura" e "Tirar da abertura" no lugar das caixas de marcar.
- Citação longa, **tabelas (régua do Word, juntar células)**, figuras, notas, resumos, **capa em coluna com logo**, partes do trabalho (apêndices, anexos, glossário), listas de figuras e de tabelas, referência cruzada automática ("ver Tabela 2"), frente e verso, cabeçalho com título curto e nota do autor (APA profissional), ficha catalográfica.
- **"Página nova" da Lista de referências** (já reservada no modelo).

**Pendências da etapa 2 que cabem aqui (confirme comigo a ordem):**
- o **sumário** ainda segue o destaque do nível, não a exceção de destaque ou de maiúsculas do título (hoje "Justificativa" aparece em maiúsculas no sumário do trabalho de teste);
- o **aviso de "sai da norma"** só aparece na hora da mudança e some ao fechar a janelinha; falta um sinal que continue à mostra no bloco;
- a **janela de editar a citação** é pesada (Francisco, 24/11/2026): mostrar primeiro só o essencial e esconder o resto; o ⚙ e a janelinha da etapa 2 podem servir de modelo;
- **Prévia: botão "Atualizar" e liga/desliga da atualização automática** (ideia do Francisco, 24/11/2026, em "Em aberto" de v2-decisoes.md): **decidido em 24/11/2026: entra junto da etapa 3** (pequena, só de tela, Sonnet). Proponha em qual parte encaixar na divisão.

**Fica para depois, não faça agora:** salvar como modelo, galeria e aviso "o modelo mudou" (etapa 4), referências montadas pelo Apud (etapa 5), Word (etapa 6).

## Perguntas que você vai precisar me fazer (em múltipla escolha, em linguagem simples)
- **Por onde começar** (a Abertura em blocos, o painel completo ou os elementos novos do PDF), e **como dividir** a etapa em partes de um PR cada.
- **Abertura em blocos:** confirmar a proposta de "Em aberto" (dados do trabalho ligados às peças; o que mudar "só aqui"; ordem fixa da norma). Mudar o autor na capa muda também na folha de rosto?
- **.apud versão 7:** a Abertura nos blocos do texto muda o formato; explique o que acontece com um trabalho da versão 6 (abre e é convertido, como a 5 virou 6?) e confirme comigo antes.
- **Elementos novos** (apêndice, anexo, glossário, listas de figuras e de tabelas): que regras de norma já estão conferidas e quais eu preciso trazer.

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código.
- Onde se corrige é no meio do texto (decisão 2); exceção só num elemento inteiro (decisão 5). **O editor não imita o PDF** (decisão 12).
- **Blocos (decisão 16, feita na 2d):** o editor é limpo por padrão; etiqueta, contorno, alça ⋮⋮ e ⚙ só ao passar o mouse ou selecionar; "Ver elementos" mostra só as etiquetas, em todos os blocos; cada bloco anda sozinho, inclusive os títulos; só a lista de Referências não se move.
- "Todos" num valor fixo pela norma vale, com aviso, só neste trabalho (até a etapa 4). O "só este" é uma exceção no bloco (`excecoes`).
- Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código. Todo valor tem origem e situação.
- Cores só por variáveis do tema (um teste barra cor solta no CSS); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.

**Antes de programar**, me apresente: (1) como cada elemento novo entra na árvore e no modelo do documento; (2) o que muda no .apud e no conversor (e no gabarito do código, com a explicação de cada mudança); (3) o desenho da Abertura em blocos e do painel completo; (4) a divisão em partes, um PR cada, com o modelo de cada uma (Opus ou Sonnet). Depois de eu aprovar, comece pela primeira parte.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinha**. Me peça só o que depender do Windows. As partes 2c e 2d já foram testadas por mim no Windows: tudo funcionando.

**Verificação antes de cada PR:** `npm test`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. O código Typst do gabarito só pode mudar onde a mudança for de propósito, explicada no PR (regrave com `npm run codigo -- --gravar`). Rode `npm run trabalho-de-teste` e confira que o trabalho de teste abre (um teste avisa se o formato mudou; mande o arquivo novo para mim). Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`, nos dois temas. O `cargo test` roda só dentro de `src-tauri/arquivos`; o GitHub compila o Tauri no Windows.

**Ao fim de cada parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3") e marque o que foi feito em `claude/v2-decisoes.md`. **Ao fim da etapa 3**, escreva o prompt da etapa 4 para eu abrir em outra conversa.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs (merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`). Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão. Não dá para apagar branches remotas.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup` ou com `EditorState` do ProseMirror.
- Os documentos do projeto só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores.
