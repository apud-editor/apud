# Exemplos do colar e do "Novo trabalho a partir de um arquivo" (16a)

Os testes de `src/trazer/texto/` e `src/editor/colar.test.ts` leem estes arquivos.

| Arquivo | O que é | De onde veio |
|---|---|---|
| `libreoffice.html` | o HTML do LibreOffice Writer: títulos, itálico, negrito, nota, tabela com células juntas, lista numerada dentro de outra, imagem | **real:** feito pelo LibreOffice 24.2 (`soffice --convert-to "html:HTML (StarWriter):EmbedImages"`) |
| `word.html` | o HTML que o Word põe na área de transferência: as listas `mso-list`, as notas `MsoFootnote`, o comentário, a tabela com junções, a imagem num caminho temporário | **refeito** no formato do Word, à mão |
| `google-docs.html` | o HTML do Google Docs: o `<b>` que embrulha tudo, o itálico e o negrito por `style`, a lista com `aria-level`, a tabela com junções | **refeito** no formato do Google Docs, à mão |
| `pagina-da-web.html` | uma página da web com menu, rodapé, link, vídeo e notas no estilo da Wikipédia | escrito para o teste |
| `word-equacoes.html` | três equações copiadas do Word: na frase, em linha própria e com o número do lado. O Word esconde a equação num comentário e põe do lado a imagem dela | **refeito** no formato do Word, à mão (R27b) |
| `formulas-da-internet.html` | a mesma fórmula como a escrevem a Wikipédia (de hoje, de antes e só com a imagem), o KaTeX e o MathJax 2 e 3 | **real:** a página de hoje da Wikipédia em português e o que o KaTeX e o MathJax 3 desenham, encurtados; **refeitos** à mão, a Wikipédia de antes e o MathJax 2 (R27b) |
| `com-linhas-em-branco.txt`, `sem-linhas-em-branco.txt` | o .txt com e sem linhas em branco entre os parágrafos (o segundo com quebras do Windows) | escrito para o teste |
| `word-texto-sem-formatacao.txt` | o .txt do Word (Texto sem Formatação, Windows-1252): um parágrafo por linha e, no fim, a nota entre linhas em branco e uma linha de traços | **refeito** à mão, no jeito que o Word grava (R0d-3) |
| `pdf-em-coluna.txt`, `pdf-em-pagina.txt` | o que se copia de um PDF, para o colar das anotações (R15c): um fim de linha a cada linha e as palavras cortadas com hífen. No da página, a palavra que já tem hífen o repete na outra linha, como manda o português | **real:** 24 parágrafos do artigo `testes/artigos/univali-abnt/`, postos num PDF pelo Typst em colunas de 5,5 e de 8 cm e tirados dele com o `pdftotext` |
| `pdf-esperado.txt` | os mesmos parágrafos, um por linha, como têm de ficar | do artigo |
| `capturar.html` | **não é um exemplo:** a página para gravar um colar de verdade | — |

**Para trocar os refeitos pelos de verdade:** abra `capturar.html` no Chrome ou no Edge, copie um trecho do Word (ou do Google Docs), clique na caixa, aperte Ctrl+V e baixe o `colado.html`. Ele entra aqui no lugar de `word.html` (ou de `google-docs.html`), e os testes dizem o que mudou.
