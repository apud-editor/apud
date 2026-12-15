# Apud v2: o protótipo como guia visual (aprovado em 23/11/2026)

**Protótipo navegável:** https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN
**Versão aprovada (referência):** 1795482345-b355, publicada em 23/11/2026 às 22:05 (horário de Brasília). O Francisco disse que não tinha mais apontamentos e pediu que este protótipo seja guardado e usado como guia. Os ajustes seguintes vêm ao longo do desenvolvimento da v2.

**Referências de UX/UI (Francisco, 30/11/2026):** além do protótipo, toda decisão nova de UX/UI lembra o iA Writer, o Bear, o Ulysses, o Notion, o Obsidian e o Zotero. O guia está em claude/v2-ux-referencias.md (decisão 32); ele complementa o protótipo e não o substitui.

> **Nota (R3f, 15/12/2026):** a etapa 3 da reforma de UX (feita em 14/12/2026) desenhou a estrutura nova em cinco quadros no Design, e **eles tomam o lugar deste protótipo como guia da estrutura** (a disposição das telas, o que abre onde, o jeito de cada função): os endereços e as decisões estão em `documentos/consulta/reforma-decisoes-ux.md`. Antes de fazer ou mexer numa tela, abra também o quadro da parte (R3a a R3e) que a cobre.
>
> **Nota (R4c, 15/12/2026):** a etapa 4 da reforma (feita em 14 e 15/12/2026) escolheu a direção visual, em três quadros no Design. **Eles e `documentos/consulta/reforma-decisoes-visual.md` tomam o lugar deste protótipo como guia do visual** (cores, letra, ícones, medidas, animações). Este protótipo fica só como registro, do visual da v2 anterior à reforma. As regras de trabalho abaixo não valem mais para o visual, salvo onde o documento novo disser o contrário.

## É um guia, não um molde (decisão do Francisco, 23/11/2026)
O protótipo é **apenas um guia**. A implementação segue a **proposta visual** dele (a disposição, as cores, o estilo do cabeçalho, o jeito dos blocos, as marcas e animações, o tom da interface), mas **pequenas alterações são bem-vindas**: o Francisco está aberto a elas durante o desenvolvimento.

- **Pode o Claude decidir sozinho (e só avisa no PR):** pequenos ajustes de espaçamento, tamanho, alinhamento, cor dentro da paleta, textos curtos da interface, adaptações que o código real exija (por exemplo, um detalhe que não funciona igual no Tauri ou no Windows) e correções de coisas que o protótipo deixou de lado (estados vazios, mensagens de erro, foco do teclado, janelas estreitas).
- **Precisa perguntar ao Francisco antes:** mudar a disposição de uma tela, tirar ou acrescentar um elemento importante, mexer em cores, tipografia, ícone, logo ou animações aprovadas, mudar o jeito de uma funcionalidade (por exemplo, como o arrastar ou o "todos / só este" funcionam) ou qualquer coisa que faça a tela deixar de seguir a proposta.
- Na dúvida entre as duas, o Claude explica a alternativa em uma ou duas frases e pergunta.
- Quando uma alteração for **aprovada e fizer sentido para as próximas telas**, o Claude atualiza o protótipo (nova versão do mesmo artefato) e o documento certo, para o guia continuar valendo. Alteração pequena e pontual não precisa voltar ao protótipo.

## Como usar
- **Antes de fazer ou mexer em qualquer tela da v2, o Claude abre o protótipo** e parte dele. As decisões por escrito estão em claude/v2-identidade-visual.md (visual) e claude/v2-decisoes.md (funcionamento); o protótipo mostra como elas ficam.
- Se o protótipo e os documentos discordarem, o Claude avisa o Francisco antes de escolher.
- É **desenho de referência, não código para copiar**: os dados são de exemplo, tudo é feito em HTML solto e nada disso entra no repositório. A implementação refaz as telas no código do Apud (React/Tauri).

## O que o protótipo mostra
Telas: **Painel** (Em branco, A partir de um modelo, pastas, trabalhos recentes), **Modelos** (abas Normas, Meus modelos com o menu ⋯, Importar), **Novo trabalho** (assistente), **Editor**, **Editor de modelo** (herança da APA, diferenças, capa em faixas de peças) e **Configurações**, com tema Claro, Escuro e Sistema. Janelas: exportar (PDF e Word, versão cega), "o modelo mudou", conflito ao salvar no modelo, edição à mão de citação e de referência.

No **Editor**: cabeçalho de dois andares no estilo do Docs (símbolo à esquerda, título em 20 px semibold, menus alinhados com o título); barra com quadro de valores "No PDF: …", ⚙ com "todos / só este", "Ver elementos" e Estrutura; texto direto sobre o fundo, sem folha, com a coluna centralizada; etiqueta, alça ⋮⋮ e ⚙ na margem esquerda de cada elemento; contorno tracejado ao passar o mouse e contínuo cobalto ao selecionar; arrastar elementos (cada elemento anda sozinho, inclusive os títulos), com renumeração automática; painéis Prévia, Referências e painel completo.

## Marcas e animações (aprovadas)
- Símbolo do cabeçalho: A, linha, cursor e ponto (kit novo), grafite e cobalto no tema claro, branco e azul claro no escuro.
- Animação "Digitando" ao passar o mouse, no símbolo do cabeçalho e na logo "Apud." do Painel, de Modelos e de Configurações.

## O que o protótipo NÃO prova (pendências conhecidas)
- O Claude não abriu nem testou o protótipo num navegador durante a construção; o Francisco foi o conferente visual. Em particular, o **arrastar** (HTML5) pode se comportar diferente no app real.
- **Contraste** do texto, da citação e das etiquetas da margem sobre o fundo da tela (sem a folha): falta medir nos dois temas.
- **Ícone a 16 e 24 px** (Windows): conferir antes de gerar os ícones; se não ficar bom, versão simplificada para esses tamanhos.
- **Janelas estreitas:** abaixo de cerca de 1180 px o botão "Ver elementos" fica só com o ícone; abaixo de cerca de 1320 px a reserva à direita do texto diminui. Vale conferir no app real.

**Resolvidos:**
- **Ícones de interface:** estilo Tabler (MIT, traço 1,75), aprovados com o merge da 0c (PR #26, 23/11/2026).
- **Conteúdo dos menus:** cresce com as partes. Por exemplo, Inserir ganhou Apêndice, Anexo, Glossário e Referência cruzada… na 3g e Lista de referências na 3i.

## Substitui
O protótipo da fase 0 (https://claude.ai/artifact/42CoyDbR2cHgdTyisQdLwq) fica só como histórico.
