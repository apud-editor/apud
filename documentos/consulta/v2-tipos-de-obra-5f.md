# Os tipos de obra: a lista para escolher na 5f (ideia 8)

Feito na 5e-5 (02/12/2026), só como documento. Nenhum tipo novo entrou no código. **Escolha do Francisco (05/12/2026): o grupo A inteiro, os 14 itens da seção 5** (a pergunta da seção 7 está respondida). A divisão da 5f e o detalhe estão em claude/prompt-v2-etapa-5f.md ("Escolhas do Francisco (05/12/2026)") e no item 13 de claude/v2-modelos-configuraveis.md.

## 1. O que o Apud tem hoje (10 tipos)

Livro, capítulo, artigo, site, lei, tese ou dissertação, relatório ou nota técnica, trabalho em evento, notícia e postagem em rede social (`TIPOS_DE_REFERENCIA`, src/documento/referencias.ts).

Dois deles cobrem mais do que o nome diz:
- **Tese ou dissertação** tem o campo "tipo do trabalho" (`tipoDoTrabalho`), então serve também para TCC, monografia de graduação e de especialização.
- **Lei** cobre a Constituição (o "[Constituição (1988)]." vai no começo do título, 5b).

## 2. O que a NBR 6023:2025 descreve (capítulo 7, "Modelos de referências")

Confirmado no sumário da própria norma (cópia da UFSM). Os números são as seções da norma.

| Seção | Tipo na norma | No Apud hoje |
|---|---|---|
| 7.1 e 7.2 | Monografia no todo (impressa e eletrônica) | livro, tese |
| 7.3 e 7.4 | Parte de monografia | capítulo |
| 7.5 e 7.6 | Correspondência | **não tem** |
| 7.7 | Publicação periódica: coleção, parte de coleção, fascículo e suplemento, artigo | artigo (o resto **não tem**) |
| 7.7.7 e 7.7.8 | Artigo e matéria de jornal | notícia |
| 7.8 | Evento no todo (anais) e parte de evento | evento (o evento no todo **não tem**) |
| 7.9 e 7.10 | Patente | **não tem** |
| 7.11.1 e 7.11.2 | Legislação | lei |
| 7.11.3 e 7.11.4 | Jurisprudência | **não tem** |
| 7.11.5 e 7.11.6 | Atos administrativos normativos | **não tem** (hoje cabe em "lei") |
| 7.12 | Documentos civis e de cartórios | **não tem** |
| 7.13.1 e 7.13.2 | Filmes, vídeos e outros | **não tem** |
| 7.13.3 a 7.13.5 | Documento sonoro (no todo e em parte) | **não tem** |
| 7.14 | Partitura (impressa e eletrônica) | **não tem** |
| 7.15 e 7.16 | Documento iconográfico (foto, imagem) | **não tem** |
| 7.17 e 7.18 | Documento cartográfico (mapa) | **não tem** |
| 7.19 | Documento tridimensional | **não tem** |
| 7.20 | Documento de acesso exclusivo em meio eletrônico | site |

**Anotação:** a norma não tem seção própria para norma técnica nem para software e base de dados. Eles vêm do FastFormat e do Zotero (a ideia 8 os chamava "da NBR 6023" por engano; a conferir no texto completo da norma antes da 5f).

## 3. O que os outros programas têm

- **FastFormat (30 tipos, seguem as seções da NBR 6023):** artigo de periódico, online, livro, capítulo, trabalho em evento, evento no todo, dissertação, tese, monografia de graduação, relatório técnico, documento governamental, documento jurídico (legislação, jurisprudência, doutrina), artigo de jornal, manual, parte de coleção, trabalho não publicado, documento só eletrônico, parte de revista ou boletim, folheto, imagem em movimento, documento sonoro (todo e parte), documento iconográfico, cartográfico, partitura, documentação tridimensional, patente, publicação periódica como um todo e "outros".
- **Mettzer (18 tipos, em botões com ícone):** livros e e-books, revistas e boletins, jornais, artigos de internet e sites, trabalhos acadêmicos, publicações em eventos, filmes e vídeos, documento cartográfico, Constituição, legislação, jurisprudência, redes sociais, documentos civis e de cartório, podcasts, correspondência, apresentação de slides, atos administrativos normativos e **referência genérica**.
- **Zotero (37 tipos; 27 que o Apud não tem):** lista completa na seção 1 de claude/v2-zotero-por-dentro.md. Direito (caso, legislação, audiência), imagem e som (obra de arte, áudio, filme, vídeo, podcast, rádio, TV), escritos curtos e pessoais (blog, verbetes, revista, carta, e-mail, mensagem, entrevista), ciência e técnica (base de dados, programa, pré-impressão, padrão, patente) e outros (mapa, manuscrito, apresentação, documento genérico). Mais 5 pelo campo "Extra": figura, partitura, folheto, resenha, tratado.

**Quem aparece em quase todas as listas:** jurisprudência, filme e vídeo, documento sonoro e podcast, entrevista, carta e correspondência, mapa, patente, norma técnica, software, base de dados, verbete, obra de arte ou imagem e manuscrito (documento de arquivo). Cada tipo que o Apud ganha é um tipo a menos que se perde ao importar do Zotero (5f).

## 4. A APA 7 (para o Francisco, que é de Psicologia)

A APA 7 traz exemplos próprios de **pré-impressão** (seção 10.8, PsyArXiv) e de **conjunto de dados** (seção 10.9, com "[Data set]"), além de comunicado de imprensa (10.4) e sessão de conferência (10.5). Para quem estuda Psicologia, pré-impressão e dados importam mais do que partitura. Os testes e escalas psicológicas também são comuns na área; o formato exato na APA fica **a conferir** na seção do manual antes de entrar (a pesquisa de hoje não chegou até ele).

## 5. Sugestão do Claude (a decisão é do Francisco)

**Grupo A: entra na 5f. Escolhido pelo Francisco em 05/12/2026, inteiro** (aparece em quase todas as listas, ou pesa para a Psicologia, ou o Zotero manda e perderia na importação):
1. Jurisprudência
2. Filme e vídeo (inclui vídeo de plataforma)
3. Documento sonoro (música, podcast, entrevista gravada)
4. Entrevista e correspondência (carta, e-mail)
5. Norma técnica
6. Software e base de dados (conjunto de dados)
7. Pré-impressão
8. Verbete de dicionário ou enciclopédia
9. Imagem e obra de arte
10. Mapa
11. Patente
12. Documento de arquivo ou manuscrito (trabalho não publicado)
13. Apresentação de slides
14. **Referência genérica** ("outros"), a saída para o que não cabe em nenhum tipo (ideia do Mettzer)

**Grupo B: fica para depois da V2** (raro para a maioria): partitura, documento tridimensional, documentos civis e de cartório, atos administrativos normativos (por enquanto "lei" resolve), parte de revista ou boletim, folheto, manual, evento no todo (anais), publicação periódica como um todo, projeto de lei e audiência.

**Como entrar na tela** (ideia do Mettzer): os tipos em botões com ícone, e perguntas curtas que abrem só os campos do caso ("o livro inteiro ou uma parte?", "é tradução?", "é online?"). O formulário continua curto.

## 6. Como entra por dentro (para o prompt da 5f)

- Cada tipo novo é um valor a mais em `TIPOS_DE_REFERENCIA`, com os campos que ele usa (o comentário de `Referencia`), o tipo equivalente no CSL-JSON, o modelo na ABNT e na APA (abnt.csl e apa) e o caso nas provas.
- Mexe no formato do .apud e da biblioteca (versão sobe) e no motor das referências: **Opus** por dentro, **Sonnet** nos formulários.
- A correspondência com o Zotero vai pelo código do tipo e dos campos (CSL-JSON e `itemType`), nunca pelo nome em português (anotação 5 do Zotero por dentro).

## 7. Pergunta para o Francisco

~~O grupo A (14 itens) é o que você quer na 5f? Tira, põe ou muda algum?~~ **Respondida em 05/12/2026: o grupo A inteiro, os 14.** O grupo B continua para depois da V2.

Fontes: claude/v2-ideias-do-fastformat.md (ideia 8), claude/v2-zotero-por-dentro.md (seção 1), claude/v2-mettzer-por-dentro.md (seção 3 e 5), claude/v2-concorrentes.md (lição 19), o sumário da NBR 6023:2025 (ufsm.br) e os exemplos da APA 7 (apastyle.apa.org).
