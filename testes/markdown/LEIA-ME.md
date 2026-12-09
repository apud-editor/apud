# Exemplos de Markdown de fora (16c)

Arquivos no jeito de cada programa, para os testes de `src/trazer/texto/exemplos-de-markdown.test.ts`. São feitos à mão, no formato que cada programa escreve (conferido na documentação de cada um), não exportados por ele:

- `obsidian-nota.md`: um YAML de propriedades (`tags`, `aliases`), um callout, `[[links]]`, `![[embeds]]`, `%%comentário%%`, `==destaque==`, `^id`, tarefas, equação e nota.
- `typora.md`: o Markdown simples do Typora, com a imagem em `assets/` (o teste leva a `pixel.png` junto), `[TOC]` e uma nota.
- `google-docs.md`: o "Baixar como Markdown" do Google Docs, com a imagem em `data:` no fim do arquivo e os caracteres escapados (`\.`, `\[`).
- `notion/`: a pasta que o Notion exporta (um `.md` com o código de 32 letras e números no nome, e uma pasta com o mesmo nome e as imagens; os espaços e acentos nos endereços vêm como `%20` e `%C3%A9`). O teste a monta num .zip.
- `pixel.png`: a imagem de 8 × 8 px que os exemplos usam.
