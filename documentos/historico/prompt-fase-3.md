Vamos começar a **fase 3 do Apud: Trabalho completo**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

Esta conversa está no **Opus**, que é o modelo do planejamento desta fase. Na hora de programar, cada parte diz se pede o Opus ou se o Sonnet basta.
- **Opus:** o modelo do documento e o formato do .apud, o conversor Typst (como cada bloco sai na página) e as regras de norma (NBR 14724, 6024, 6027, 6028, 10520 e APA 7).
- **Sonnet:** telas, formulários e ajustes pequenos.

## Antes de qualquer código
1. Leia `claude/estado-do-projeto.md` no projeto inteiro. Atenção às seções da fase 1 (conversor, títulos, quebras manuais) e da fase 2 (citações, lista de referências como bloco, decisões da parte 5).
2. Leia `claude/instrucoes-de-trabalho.md`.
3. Leia o plano (https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK), principalmente Funcionalidades (versão 1), Telas e fluxo, Modelo do documento e perfis de norma, e Fases e marcos.
4. Veja o protótipo aprovado (https://claude.ai/artifact/42CoyDbR2cHgdTyisQdLwq): o **Assistente** de novo trabalho (3 passos), as **Configurações do trabalho** (elementos opcionais) e o Editor (barra "/" e barra de estrutura).
5. Leia o checklist de regras (https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa) e os perfis `perfis/abnt.txt` e `perfis/apa.txt`. Muitas regras desta fase já estão nos perfis como referência, mas o Apud ainda não aplica: capa, folha de rosto, resumo, sumário, citação longa, notas, figuras e tabelas. Todas as regras vêm dos perfis, nunca fixas no código.
6. Clone `apud-editor/apud` com a ferramenta de repositório. Leia o que vai tocar:
   - `src/documento` (modelo e versão do formato);
   - `src/arquivos/formato.ts` (o .apud está na versão 3);
   - `src/editor` (blocos, barra "/", "@");
   - `src/conversor/typst.ts`;
   - `src/perfis`;
   - `src/telas` (Painel, TelaDoTrabalho, Gaveta);
   - `scripts/prova-lib.ts` e `scripts/artigos.ts` (documento de prova e os dois artigos de teste).

## O que a fase 3 entrega
**Critério de pronto: um trabalho real escrito do início ao fim no Apud, que sai certo em PDF.**

**Blocos novos no editor** (todos pela barra "/", com correspondência no PDF):
- **Citação longa (em bloco):** mais de 3 linhas na ABNT (recuo de 4 cm, fonte menor, espaço simples, sem aspas); 40 palavras ou mais na APA. A citação com "@" da fase 2 vai dentro ou logo depois dela.
- **Nota de rodapé**, numerada sozinha.
- **Figura** com título, imagem e fonte, numerada sozinha.
- **Tabela** com título e fonte, numerada sozinha. Na ABNT, figuras e tabelas seguem as regras do IBGE e da NBR 14724.
- **Sobrescrito** no texto (o negrito e o itálico já existem).

**Elementos do trabalho** (opcionais, ligados e desligados nas Configurações do trabalho):
- capa e folha de rosto (ABNT);
- **página de título** na APA, com o título repetido no começo do texto;
- resumo e palavras-chave em quantos idiomas forem pedidos;
- versão sem identificação, para avaliação cega;
- **sumário** montado a partir dos títulos que a pessoa numerou (NBR 6027), sem numerar nada sozinho;
- dedicatória e epígrafe, se couberem sem inchar a fase.

**Assistente de novo trabalho**, em 3 passos, como no protótipo:
1. Tipo e norma.
2. Dados: título, um ou mais autores, ano; curso, instituição, orientador e cidade são opcionais.
3. Resumo e palavras-chave (dá para pular).

**Configurações do trabalho:** norma, dados do trabalho, idioma, elementos opcionais e os ajustes que variam por faculdade (fonte, recuo, estilo dos títulos), como escolhas sobre o perfil. É a mesma ideia das "Escolhas do autor" da fase 2.

## Decisões já tomadas (não reabrir)
- **Tudo o que aparece no PDF tem uma correspondência no editor.** Quebras de página, títulos numerados e a lista de referências são postos pela pessoa. O Apud não numera títulos, não põe maiúsculas nem quebra página sozinho.
- **Capa e folha de rosto são opcionais.** Sem capa, o título vai para o topo da primeira página.
- **O bloco de abertura da faculdade** (logo e campos próprios no lugar da capa) ficou para depois.
- **Regras de revista ou de faculdade** entram sempre como escolha opcional; o padrão segue a norma.
- **Onde o texto da pessoa e a norma divergem, vale a norma** (decisão do Francisco, 21/11/2026).
- **O modelo do documento** (`src/documento`) é do Apud e independente do TipTap. Bloco novo entra lá primeiro, com testes de ida e volta.
- **Formato do .apud:** se mudar (as figuras quase certamente pedem a versão 4), os arquivos antigos são convertidos ao abrir. Arquivo estragado ou de versão mais nova continua recusado sem ser alterado. Nada pode perder ou corromper os trabalhos.
- **O Apud monta as citações**; o CSL monta só a lista de referências. Typst no Worker, fontes e entrelinha como estão (1,15 em; 20,7 pt em Times 12 com 1,5).
- **Ficam para a versão 2:** listas de figuras e tabelas, apêndices, anexos e glossário, exportação em Word, verificador de norma.

## Como quero que você trabalhe
**Antes de programar**, me proponha a divisão em partes (um PR cada) e diga o modelo de cada uma. Uma sugestão de partida, que você pode mudar:
1. modelo e formato (.apud versão 4) dos blocos novos;
2. como os blocos saem no PDF nas duas normas;
3. elementos pré-textuais e sumário;
4. assistente e Configurações do trabalho;
5. conferência com um trabalho real.

**Faça as perguntas** que dependem de mim em múltipla escolha e em linguagem simples. Candidatos:
- onde ficam as imagens das figuras: dentro do .apud (um arquivo só, mais pesado) ou numa pasta ao lado do arquivo;
- quais elementos entram já nesta fase (dedicatória, epígrafe, agradecimentos?);
- nota de rodapé na APA, que a norma desaconselha: permitir com aviso ou não;
- o que a capa mostra quando a instituição não está preenchida;
- se a tabela é editada como grade no editor ou de outro jeito.

**Cada PR vem com:**
- o que mudou;
- por quê;
- as decisões tomadas;
- **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts).

Mande também um `.apud` de teste quando ajudar.

**Testes automáticos obrigatórios:**
- ida e volta de cada bloco novo no modelo;
- leitura do .apud antigo (versões 1 a 3) e do novo;
- conversão de cada bloco em ABNT e APA;
- o documento de prova atualizado com os blocos novos;
- os dois artigos de teste (`npm run artigos`) continuando iguais ao gabarito, a não ser pelo que a fase mudar de propósito.

**Verificação antes de cada PR:** `npm test`, `npm run conferir-perfis`, `npm run prova`, `npm run artigos` e `npx vite build`. Se ajudar, confira também o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`.

**Trabalho de teste para o critério de pronto:**
- O artigo da UNIVALI (ABNT) já está em `perfis/artigos/univali-abnt`. Falta a citação longa e o resumo dele.
- Se precisar de um trabalho com capa, sumário, figura e tabela, me peça. Eu mando um relatório ou trabalho de disciplina.

**Ao fim da fase:** atualize `claude/estado-do-projeto.md`, o plano e o checklist. No checklist faltam a linha "Lei" e a regra "mesmo autor pelo título", da fase 2.

## Pendências pequenas que já conhecemos (não são desta fase, só não esqueça)
- **E-mail de contato do Crossref:** eu vou criar e mandar. Ele entra em `EMAIL_DE_CONTATO`, em `src/referencias/buscaDoi.ts`, hoje vazio.
- **Livro organizado vindo do Crossref ("edited-book"):** pode usar a caixa "São os organizadores do livro" em vez de pôr os organizadores como autores.
- **A prévia acompanhar o cursor**, o aviso de fonte faltando também para a Arial e o aviso de números de título fora de ordem.
- **Limitações do Typst:** "?." no fim de título e hífen repetido em URL na quebra de linha.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs. Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão.
- Não dá para apagar branches remotas.
- O `cargo check` do Tauri não roda localmente; o GitHub compila no Windows.
- O ambiente não tem internet livre, só os repositórios de pacotes e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup`.
