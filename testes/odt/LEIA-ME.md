# Exemplos de .odt (16e)

Os arquivos que os testes do leitor do LibreOffice (`src/trazer/texto/odt.test.ts` e `odt-ida-e-volta.test.ts`) abrem. São **.odt de verdade, gravados por outros programas** (o LibreOffice 24.2 e o Pandoc), e não escritos à mão.

- `estrutura.odt`: o `estrutura.docx` da 16b (`testes/docx/`) aberto e salvo como .odt pelo LibreOffice: os estilos (Título, Heading 1 a 6, um estilo da pessoa baseado no Heading 2, um estilo com nível de estrutura), o itálico, o negrito, o sobrescrito e o subscrito, a nota de rodapé e a de fim, as listas (com lista de dentro), a citação longa, a tabela com células juntas e duas linhas de cabeçalho, a figura com legenda e os links.
- `revisoes-e-comentarios.odt`: o mesmo para o `revisoes-e-comentarios.docx`: o controle de alterações (inserido e apagado), um comentário, uma caixa de texto (que no LibreOffice é uma forma com texto), um cabeçalho e um rodapé.
- `marco-univali-abnt.odt`, `marco-revista-apa.odt` e `marco-tcc-saude-vancouver.odt`: os três trabalhos do marco (`testes/artigos/`), exportados em .docx pelo próprio Apud e convertidos em .odt pelo LibreOffice. São a prova da ida e volta: o Apud escreve, o LibreOffice converte, o Apud lê, e a estrutura volta igual.
- `pandoc.odt`: um texto em Markdown convertido pelo Pandoc, que grava o .odt de outro jeito (os estilos de legenda e de lista dele).
- `equacoes.odt`: equações escritas no jeito do LibreOffice (o StarMath), uma por parágrafo, abertas e salvas por ele (R27b).
- `equacoes-do-pandoc.odt`: o mesmo texto do `equacoes-do-pandoc.docx` (`testes/docx/`), gravado pelo Pandoc (R27b). Os dois são de `scripts/exemplos-das-equacoes.ts`.

Para gravar de novo (precisa do `soffice` e do `pandoc`): `npx tsx scripts/exemplos-do-odt.ts`.

Os casos que o LibreOffice não grava daqui (as citações do Zotero, o arquivo com senha, a legenda pela numeração, o quadro com a legenda dentro, o .odt estragado) são escritos à mão dentro do próprio teste, no formato do OpenDocument.

**Falta:** um .odt de verdade, salvo pelo LibreOffice com o plugin do Zotero (as citações e a lista de referências) e outro salvo pelo Word (Arquivo › Salvar como › Texto OpenDocument). Quando o Francisco mandar, eles entram aqui e ganham um teste.
