# Exemplos de .docx (16b)

Os arquivos que os testes do leitor do Word (`src/trazer/texto/docx.test.ts`) abrem.

- `estrutura.docx`: os estilos do Word em português (Título, Título 1, um estilo próprio baseado no Título 2, um estilo com nível de estrutura), o itálico, o negrito, o sobrescrito e o subscrito, a nota de rodapé e a de fim, as listas (com lista de dentro), a citação longa (estilo "Quote"), a tabela com células juntas e duas linhas de cabeçalho, a figura com legenda, os links e uma equação.
- `estrutura-pelo-libreoffice.docx`: o mesmo arquivo aberto e salvo de novo pelo LibreOffice 24.2 (um .docx de verdade de outro programa). Ele perde a equação ao salvar.
- `zotero.docx`: citações do plugin do Zotero (com página, capítulo, "cf.", "Suprimir autor", uma dentro da nota e uma estragada) e a lista de referências que o plugin escreve.
- `mendeley.docx`: uma citação do Mendeley Desktop (campo) e uma do Mendeley Cite (controle de conteúdo), com as duas listas de referências.
- `revisoes-e-comentarios.docx`: controle de alterações (inserido, apagado, movido), um comentário, uma caixa de texto, um cabeçalho e um rodapé.
- `equacoes-do-pandoc.docx`: equações na frase, em linha própria, em linhas alinhadas, num título, numa lista, numa tabela e numa nota (R27b). Gravado pelo Pandoc, por `scripts/exemplos-das-equacoes.ts`.

Todos menos o do LibreOffice e o do Pandoc são feitos por `scripts/exemplos-do-word.ts` (`npx tsx scripts/exemplos-do-word.ts`), no formato que o Word e os plugins gravam: os códigos dos campos, os estilos com os nomes do Word em português e o JSON das citações como o Zotero e o Mendeley escrevem. Eles abrem no Word e no LibreOffice.

**Falta:** um .docx de verdade, salvo pelo Word com o plugin do Zotero e outro com o do Mendeley. Quando o Francisco mandar, eles entram aqui e ganham um teste.
