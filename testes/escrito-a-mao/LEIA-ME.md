# Um trabalho escrito à mão, sem estilos (16f)

Os arquivos que os testes do reconhecimento (`src/trazer/texto/escrito-a-mao.test.ts`) abrem. São um TCC pequeno, escrito do jeito de quem não usa os estilos do Word:
- a capa e a folha de rosto em parágrafos centralizados;
- os dados com rótulo ("Autora: …", "Orientador: …");
- os agradecimentos, o resumo e o abstract, com as palavras-chave;
- o sumário digitado, com os pontinhos e as páginas;
- os títulos em negrito, numerados ("1 INTRODUÇÃO", "2.1 A escuta clínica") e um só em negrito ("Os cuidados éticos");
- a tabela e a figura com o título e a fonte em parágrafos comuns ("Tabela 1 – …", "Fonte: …");
- as citações escritas ("(Silva, 2019)", "Souza e Lima (2020, p. 15)", uma sem a obra cadastrada: "(Freud, 1915)");
- a lista de referências digitada, com o título "REFERÊNCIAS".

Os arquivos:
- `fonte.html`: o original, com o negrito e o tamanho da letra escritos no próprio parágrafo (sem estilos). Também é testado como .html.
- `tcc.docx`: o `fonte.html` convertido pelo LibreOffice 24.2. É um .docx de verdade de outro programa, sem os estilos de título: o negrito e o tamanho ficam em cada trecho.
- `tcc.odt`: o `tcc.docx` convertido pelo LibreOffice 24.2 (16f-2): o tamanho da letra fica nos estilos automáticos do texto (`fo:font-size`), e o do corpo, no estilo padrão.
- `tcc.txt`: o `tcc.docx` salvo como texto pelo LibreOffice (um parágrafo por linha).

Para refazer os dois a partir do `fonte.html`:

```bash
soffice --headless --convert-to docx:"MS Word 2007 XML" fonte.html
```

```bash
soffice --headless --convert-to txt:Text tcc.docx
```

```bash
soffice --headless --convert-to odt tcc.docx
```

**Falta:** um trabalho antigo de verdade do Francisco, sem estilos. Quando ele mandar, entra aqui e ganha um teste.
