Vamos começar a **fase 2 do Apud: Citações**. Siga o documento instrucoes-de-trabalho.md do projeto (explicar cada etapa em linguagem simples, dizer no início de cada etapa se basta o Sonnet ou se precisa do Opus, e só fazer merge depois do meu "sim" com os testes verdes). Esta conversa está no Opus, que é o modelo que esta fase pede.

## Antes de qualquer código
1. Leia `claude/estado-do-projeto.md` e `claude/instrucoes-de-trabalho.md` no projeto.
2. Leia o plano (https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK), principalmente as seções Funcionalidades, Arquitetura (linha "Citações" da tabela) e Fases e marcos.
3. Leia o checklist de regras (https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa) e os perfis `perfis/abnt.txt` e `perfis/apa.txt` no repositório apud-editor/apud (clone com a ferramenta de repositório). Todas as regras de citação e de referência devem vir dos perfis, nunca fixas no código.
4. Olhe o código da fase 1 que você vai tocar: `src/documento` (modelo e conversão com o TipTap), `src/editor` (extensões; o menu "/" já usa o Suggestion do TipTap, que serve de base para o "@"), `src/conversor/typst.ts`, `src/perfis`, `src/arquivos/formato.ts` (versão do arquivo .apud) e os testes.

## O que a fase 2 entrega (critério de pronto: citações e lista certas em ABNT e APA)
- **Cadastro de referências** por tipo: livro, capítulo, artigo, site (e os demais tipos que o perfil já descreve, se couberem sem inchar a fase). Os dados ficam guardados no próprio arquivo .apud.
- **Preenchimento pelo DOI** com a API pública do Crossref (gratuita; devolve autores, título, revista e ano). Se estiver sem internet, o cadastro manual continua funcionando.
- **Citação com "@"** no texto, direta ou indireta, com página quando for o caso.
- **Lista de referências automática** no fim do trabalho, na ordem e no formato da norma.
- **A APA entra nesta fase.** O conversor já lê qualquer perfil, então o trabalho é mostrar a APA no Apud (escolher a norma do trabalho e trocar depois) e implementar as regras de citação e de referência dos dois perfis.

## Decisões já tomadas (não reabrir)
- O Apud monta as **citações no texto** com regras do próprio perfil. O Typst erra alguns casos ao usar CSL nas citações (narrativa, várias obras na mesma citação, desempate por iniciais, ordem alfabética com acentos). O **CSL** (padrão aberto do Zotero e do Mendeley) segue só na **lista de referências**.
- APA: citar todos os autores na primeira citação, prenomes por extenso e cidade da editora são **opções de revista**, opcionais; o padrão segue a norma.
- Números de título e quebras de página são manuais; o Apud não maiúscula títulos. Isso não muda.
- O modelo do documento (`src/documento`) é do Apud e independente do TipTap; qualquer novo bloco ou marca de citação entra lá primeiro, com testes de ida e volta.
- O .apud é JSON legível com versão do arquivo. Se as referências exigirem versão nova do formato, os arquivos antigos são convertidos ao abrir, e arquivo estragado ou de versão mais nova continua sendo recusado sem ser alterado. Nada pode perder ou corromper os trabalhos.
- Typst via `@myriaddreamin/typst.ts` no Worker; fontes e entrelinha como já estão (1,15 em; 20,7 pt em Times 12 com 1,5).

## Como quero que você trabalhe
- **Antes de programar**, me proponha a divisão em partes (um PR cada, como na fase 1) e me pergunte, em perguntas de múltipla escolha e em linguagem simples, o que depender de mim. Sugestões do que provavelmente precisa de decisão: quais tipos de referência entram agora, como a pessoa vê e edita a lista de referências no editor, o que aparece na citação em tela antes do PDF, e o que fazer quando falta um dado (ano, autor, página).
- Cada parte vem com: o que mudou, por quê, decisões tomadas e **como eu testo** (passo a passo, no instalador que o GitHub gera em cada PR, aba Actions → artefato `instalador-apud-pr-N`).
- Testes automáticos obrigatórios: conversão de citações e referências em ABNT e APA (inclusive os casos difíceis acima), ida e volta do modelo, leitura do .apud antigo e novo, e uma resposta do Crossref simulada (o ambiente de testes não deve depender da internet). Atualize o documento de prova do GitHub para incluir citações e referências.
- Para conferir o resultado, use o artigo de teste da UNIVALI (ABNT) e a versão para a Revista Psicologia Política (APA).
- Faça o merge só depois de perguntar e de eu responder "sim", com os testes verdes. Ao fim da fase, atualize `claude/estado-do-projeto.md` no projeto e o plano.
- Limites do ambiente que já conhecemos: `gh` GraphQL está bloqueado (use `gh api` REST para PRs); não dá para apagar branches remotas; o `cargo check` do Tauri não roda localmente (o GitHub compila no Windows).
