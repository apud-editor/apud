# Zotero por dentro: os tipos de obra, os campos, o cadastro, a citação e o que falta no Apud (02/12/2026)

Complementa claude/v2-concorrentes.md, claude/v2-fastformat-o-que-se-altera.md e claude/v2-mettzer-por-dentro.md. Este documento diz o que o Zotero confirma, o que ele tem de novo e as ideias que saíram dele (seção 9). **O Francisco escolheu 6 das 8 ideias em 02/12/2026:** viraram as ideias 29 a 34 de claude/v2-ideias-do-fastformat.md (decisão 37 de claude/v2-modelos-configuraveis.md), que é onde está o detalhe de cada uma e o lugar no plano.

**Por que o Zotero agora:** as próximas partes do plano são as das referências (5c-2, 5d, 5e e 5f), e o Zotero é o programa de referências mais usado no meio acadêmico. O Apud já usa o mesmo motor dele (o citeproc-js, decisão 9) e o mesmo catálogo de estilos (4b-4), e a 5f vai trazer e levar referências do e para o Zotero.

**Como foi visto (02/12/2026):**
- **A lista oficial de tipos e campos do Zotero** (o "schema", versão 45, público no GitHub: github.com/zotero/zotero-schema), com os nomes em português do Brasil e a correspondência com o CSL. O repositório não declara licença: serve de consulta, sem copiar o arquivo para dentro do Apud.
- **A documentação e os anúncios do Zotero** (Zotero 8, de janeiro de 2026; 9, de abril; 10, de agosto, a versão atual).
- **O ZoteroBib** (zbib.org), o gerador de referências grátis da equipe do Zotero, que não pede conta: no navegador do Claude, foram testados um DOI, uma busca por título, dois ISBNs de livros brasileiros, o formulário de uma obra, a janela de copiar a citação e o menu de exportar. As obras de teste ficaram guardadas só no navegador do Claude (o ZoteroBib guarda no próprio navegador), sem conta e sem nada enviado.
- **Não foi visto:** a biblioteca na conta do Francisco (o site pediu a verificação de humano, que só ele pode fazer) e o programa do Zotero no computador, que não fez falta (mostraria sobretudo a organização e a leitura de PDFs, que o Apud não pretende ter).

## Em cinco linhas
1. **O Zotero tem 37 tipos de obra** (mais 5 pelo campo "Extra"); o Apud tem 10. Os 27 que faltam estão na seção 1, prontos para a escolha da ideia 8.
2. **Os campos que mais fazem falta no Apud** são o **tradutor** e **a data e a editora da obra original** (obras traduzidas e clássicos: "Freud (1915/2010)" na APA), o **ISBN**, o **ISSN**, o **idioma da obra**, a **coleção**, o **volume** e o **resumo**. Hoje, ao importar do Zotero, eles se perderiam.
3. **O cadastro automático erra com livros brasileiros:** um ISBN não foi achado, e o outro veio sem o autor (Paulo Freire) e sem a cidade. A busca por título pegou o primeiro resultado sem perguntar, com o título todo em maiúsculas. **A conferência antes de salvar, que o Apud já faz com o DOI, é o caminho certo.**
4. **Na hora de citar, o Zotero confirma escolhas do Apud** (a página digitada junto da busca, as obras já citadas primeiro e o "só o ano") e tem duas coisas que o Apud não tem: **um prefixo e um sufixo livres** ("cf.", "ver também") e **obras consultadas, não citadas, na lista**.
5. **Os nomes em português do Zotero enganam:** "Editor" é a editora (publisher), e "Edição" é o número do fascículo (issue). A correspondência da 5f precisa ir pelo código de cada campo, nunca pelo nome em português.

## 1. Os tipos de obra

**Os 10 do Apud e os seus pares no Zotero:** livro (Livro), capítulo (Seção de livro), artigo (Artigo de periódico), site (Página web), lei (Estatuto), tese ou dissertação (Tese), relatório ou nota técnica (Relatório), trabalho em evento (Conferência), notícia (Artigo de jornal) e postagem em rede social (Envio de fórum: o Zotero põe aí as redes sociais).

**Os 27 do Zotero que o Apud não tem**, com o nome do Zotero em português e o que cobrem:
- **Direito:** Caso (jurisprudência: o tribunal, a data da decisão, o número, o relator), Legislação (projeto de lei: o número, a casa, a sessão) e Audiência (audiência de comissão).
- **Imagem e som:** Obra de arte (pintura, foto, também figura científica), Gravação de áudio (música, entrevista gravada), Filme, Gravação de vídeo (YouTube), Podcast, Transmissão de rádio e Transmissão de TV (episódio).
- **Escritos curtos e pessoais:** Envio de blog, Verbete de dicionário, Verbete de enciclopédia, Artigo de revista (não científica), Carta, Correio eletrônico, Mensagem instantânea e Entrevista (com o entrevistado e o entrevistador).
- **Ciência e técnica:** Base de dados (dataset, com versão e repositório), Programa (software, com versão e sistema), Pré-impressão (preprint), Padrão (norma técnica: a organização, o número, a versão; a NBR é um "Padrão") e Patente.
- **Outros:** Mapa (com a escala), Manuscrito (inédito, documento de arquivo), Apresentação (palestra não publicada) e Documento (genérico: o próprio Zotero aconselha evitar).

**Mais 5 que o Zotero aceita pelo campo "Extra"** (escrevendo `Type: …`): figura, partitura, folheto, resenha de livro e tratado.

**Para a escolha da ideia 8 (5f):** a lista do Zotero, a do FastFormat (30), a do Mettzer (18) e a da NBR 6023:2025 se cruzam bem. Os que aparecem em quase todas: **jurisprudência, filme e vídeo, documento sonoro e podcast, entrevista, carta e correspondência, mapa, patente, norma técnica, software, base de dados, verbete, obra de arte ou imagem e documento de arquivo (manuscrito).** Cada tipo que o Apud ganha é um tipo a menos que se perde ao importar do Zotero.

## 2. Os campos

O Zotero guarda bem mais dados de cada obra que o Apud. O livro tem 29 campos e o artigo, 31. Os que o Apud **não tem**, por ordem de importância para quem escreve:

| Campo do Zotero | Para que serve | O que o Apud faz hoje |
|---|---|---|
| **Tradutor** (papel de pessoa) | "Tradução de Fulano" na ABNT; "(F. Silva, Trad.)" na APA | escrito à mão nas notas da obra |
| **Data original, editora original, lugar original** | obra traduzida ou reeditada: "Freud (1915/2010)" e "(Obra original publicada em 1915)" na APA | escrito à mão nas notas; a citação não mostra "1915/2010" |
| **ISBN e ISSN** | identificar a obra, achar duplicatas, importar | não guarda |
| **Idioma** | o Zotero e o citeproc-js usam para as maiúsculas dos títulos em inglês (decisão 13 do plano) | não guarda |
| **Série (coleção) e número na série** | "(Coleção Primeiros Passos, 12)" na ABNT | só no relatório |
| **Volume e número de volumes** do livro | "v. 2" | não guarda |
| **Número de páginas** do livro | "320 p." (elemento complementar da ABNT) | só as folhas da tese |
| **Resumo** | ler e buscar na biblioteca | não guarda |
| **Chave de citação** (citation key) | um nome legível para a obra, como `silva2020`, usado pelo Pandoc e pelo Markdown | o código interno é sorteado (`r1a2b3c`) |
| **Arquivo e localização no arquivo** | documentos históricos ("Arquivo Nacional, caixa 12") | não guarda |
| **Título curto** | a citação de lei e de obra de título longo | só no motor, para a lei |
| **Extra** | uma saída para tudo o que não tem campo | as notas da obra (que saem na lista) |

**Os papéis das pessoas:** o Zotero dá um papel a cada nome (autor, organizador, tradutor, autor do livro, organizador da série, autor resenhado, entrevistado e entrevistador, diretor, roteirista…). O Apud tem os autores, o "estes autores são organizadores" e os organizadores do livro de um capítulo. Falta, principalmente, o tradutor.

**O nome da pessoa e o da instituição:** como no Apud, cada nome é de pessoa (sobrenome e prenomes) ou de instituição (um campo só), com um botão para trocar.

**A data de acesso:** no ZoteroBib, uma obra cadastrada pelo DOI recebeu, como data de acesso, o momento do cadastro. É o que a decisão 21 do Apud já prevê.

**Atenção aos nomes em português:** a tradução do Zotero chama a editora de "Editor", o organizador de "Organizador" (certo), o número do fascículo de "Edição" e o número da edição do livro de "Número da edição". Na 5f, a correspondência vai pelos códigos (`publisher`, `issue`, `edition`), e o Apud mantém os nomes dele, que já estão certos.

## 3. O cadastro

**As portas de entrada** (no programa, na extensão do navegador e no ZoteroBib):
- **o identificador:** DOI, ISBN, PMID (saúde), arXiv e, no ZoteroBib e no site, o endereço (URL) e o título;
- **a extensão do navegador** (Zotero Connector), que lê a página aberta e salva a obra (desde o Zotero 8, com uma nota e as etiquetas na hora);
- **os metadados de um PDF** arrastado para o programa;
- **importar um arquivo** (BibTeX, RIS, CSL-JSON e outros);
- **o formulário à mão.**

**O que o teste no ZoteroBib mostrou:**
- **DOI de uma revista internacional:** veio completo e certo (autores, revista, volume, número, páginas, data, ISSN, idioma, resumo vazio), com o formulário para conferir.
- **Busca pelo título "vigiar e punir foucault":** o ZoteroBib **pegou o primeiro resultado da busca sem perguntar**, e não era o livro: era um artigo de revista sobre o livro, com o título **todo em maiúsculas**.
- **ISBN de um livro brasileiro (Vigiar e punir, Vozes):** não achou.
- **ISBN de outro (Pedagogia do oprimido, Paz e Terra):** achou, mas **sem o autor** e **sem a cidade**: "Pedagogia do oprimido. Editora Paz e Terra, 2021."

**Lição:** para obras brasileiras, os dados automáticos vêm incompletos com frequência. O Apud acerta ao abrir sempre o formulário para conferir antes de salvar (como já faz com o DOI) e pode ir além: **mostrar o que veio vazio** e, na busca por título, **mostrar a lista para escolher**, sem pegar o primeiro (ideia 33).

**O formulário do ZoteroBib:** o tipo no alto, o título, as pessoas (cada uma com o papel numa lista, o botão pessoa ou instituição, o "−" e o "+") e, embaixo, todos os campos do tipo, sem separar os comuns dos raros. É longo: o do livro tem 29 campos. O Mettzer e o FastFormat mostram menos campos e perguntam pelo caso (decisão 37, ideias 7 e 8).

**A licença:** o Zotero, a extensão e os "tradutores" de sites (as peças que leem cada site) são AGPL. Como o Pandoc com a GPL (decisão 34), isso complica pôr o código deles dentro do Apud. Para cadastrar pelo endereço (5f), o caminho do Apud continua sendo ler os dados que as próprias páginas declaram (as marcas `citation_…` das revistas, o Dublin Core e o JSON-LD), que é o que o tradutor genérico do Zotero faz, e o Crossref.

## 4. A citação (no Word, com o complemento do Zotero)

Desde o Zotero 8, uma janela só, com dois jeitos:
- **Lista:** busca em todas as bibliotecas pelo título, autor, ano, DOI ou ISBN; **as obras já citadas no documento vêm primeiro**, num grupo "Citadas", e também as selecionadas no programa;
- **Biblioteca:** navega pelas pastas (coleções).

**Dentro da janela:**
- **o localizador digitado junto da busca:** "p.34", "34", ":45-48", "line 10", "l. 10" (qualquer tipo de localizador, pelo nome ou pela abreviatura);
- **"ibid"** digitado escolhe a última obra citada;
- **clicar numa obra da citação** abre as opções: o localizador, **o prefixo e o sufixo** (texto livre antes e depois, com itálico e negrito), e **"Omitir autor"** (o "só o ano");
- **várias obras** entram uma depois da outra; nos estilos que mandam a ordem, o Zotero ordena, e a pessoa pode desligar ("Manter as fontes ordenadas") e arrastar;
- **uma prévia da citação** (desde o Zotero 10).

**Editar a citação à mão no Word** é desaconselhado: o Zotero pergunta antes e depois para de atualizar aquela citação. Ele recomenda o prefixo e o sufixo.

**No ZoteroBib**, "Copiar citação" abre uma janela pequena com o tipo do localizador, o número, "Omitir autor" e a prévia.

**O que isso diz ao Apud:**
- **confirma:** o `@silva 15` com a página junto (3i), as obras mais citadas primeiro no "@" (5e), "só o ano" (5c-1) e a edição à mão só como último recurso (5d);
- **falta:** o prefixo e o sufixo livres ("cf.", "ver também", "e.g.", "conforme"). O Apud tem o apud, o grifo e a tradução, mas não um texto livre (ideia 31).

## 5. A lista de referências

- **Montada sozinha**, só com as obras citadas, e atualizada a cada mudança.
- **O editor da lista** deixa **acrescentar obras não citadas** (lidas e não citadas: "obras consultadas") e **tirar obras citadas** (a comunicação pessoal, por exemplo).
- **Editar o texto da lista** é possível, mas desaconselhado: some ao atualizar. O Zotero recomenda corrigir o dado na biblioteca ou o estilo.
- **"Desvincular as citações"** transforma tudo em texto, para a cópia final.

**O que isso diz ao Apud:** a lista do Apud só tem as obras citadas, e não há como pôr uma obra consultada. Algumas instituições pedem "Obras consultadas" ou "Bibliografia consultada" (separada ou junto das Referências). A 5d, que já trata da lista no editor, é o lugar (ideia 32).

## 6. A biblioteca

- **Coleções** (pastas, uma obra pode estar em várias), **etiquetas**, **buscas salvas** e, desde o Zotero 10, **a busca avançada dentro da janela** e várias coleções juntas.
- **Achar duplicatas e juntar** (a mesma obra cadastrada duas vezes).
- **Desfazer** (Ctrl+Z, desde o Zotero 10) e **editar várias obras de uma vez**.
- **Trocar as maiúsculas do título** (todo em maiúsculas → só a primeira), pelo menu do campo.
- **Completar enquanto digita:** nomes de pessoas, revistas e editoras que já estão na biblioteca.
- **Aviso de artigo retratado** (artigo retirado pela revista).
- **Os PDFs, as anotações e as notas** junto da obra (a parte de leitura, que o Apud não pretende ter).

**Para a biblioteca do Apud (decisão 37, ideia 5, na 5e):** a troca das maiúsculas já está no plano (decisão 13 e ideia 33). Juntar duplicatas e completar enquanto digita foram propostas e ficaram de fora (seção 9). As coleções e etiquetas ficam para depois: a biblioteca do Apud serve para escrever, e não para organizar a leitura.

## 7. Trazer e levar (5f)
- **O Zotero exporta e importa** CSL-JSON (o mesmo do citeproc-js do Apud, decisão 9), BibTeX e RIS. O ZoteroBib exporta RTF, HTML, RIS e BibTeX, e "Salvar no Zotero".
- **O que se perde ao trazer do Zotero para o Apud, hoje:** os 27 tipos sem par, o tradutor e os outros papéis, a data original, o ISBN, o ISSN, o idioma, a coleção, o volume, o número de páginas, o resumo, a chave e o arquivo. A seção 2 é a lista para a 5f decidir o que entra no .apud e o que se guarda à parte, sem forma (como a decisão já prevista na 5f). Com as ideias 29, 30 e 34, a maior parte passa a entrar.
- **A chave de citação** importa também para o Markdown no jeito do Pandoc (decisão 35, 6d): `[@silva2020, p. 15]` precisa de uma chave legível, e não do código sorteado (ideia 34).

## 8. O que o Zotero confirma no Apud
- **O cadastro pelo DOI com conferência** (fase 2) e **a data de acesso pela data do cadastro** (decisão 21).
- **O localizador digitado junto da busca** (`@silva 15`, decisão 24).
- **As obras já citadas primeiro** no "@" (decisão 32, 5e).
- **"Só o ano"** (5c-1; o "Omitir autor" do Zotero).
- **A edição à mão como último recurso** (decisão 6, 5d).
- **A biblioteca fora do trabalho** (decisão 37, ideia 5): é o jeito do Zotero.
- **O catálogo de estilos com 4 em destaque e o resto numa busca** (o ZoteroBib mostra APA, Chicago, MLA e Turabian, e "mais de 10 mil estilos" depois).

## 9. As ideias e o que o Francisco escolheu (02/12/2026)

| Proposta | Escolha | No plano |
|---|---|---|
| **Z1.** O tradutor e a obra original (data, editora e lugar originais) | **adotada** | ideia 29, 5f |
| **Z2.** Os campos que se perdem: ISBN, ISSN, idioma da obra, coleção, volume, número de páginas e resumo | **adotada** | ideia 30, 5f |
| **Z3.** Texto livre antes e depois da citação ("cf.", "ver também") | **adotada** | ideia 31, 5d |
| **Z4.** Obras consultadas na lista | **adotada**, com a escolha do modelo: junto das referências ou numa lista separada | ideia 32, 5d |
| **Z5.** O cadastro que mostra o que veio vazio e a busca por título com lista | **adotada**, com **um sinal visual** no lugar de uma frase | ideia 33, 5e (o sinal) e 5f (a busca) |
| **Z6.** Juntar obras repetidas na biblioteca | fora | — |
| **Z7.** A chave legível de cada obra (`silva2020`) | **adotada** | ideia 34, 5f (usada na 6d e no item 16) |
| **Z8.** Completar enquanto digita no formulário | fora | — |

O detalhe de cada ideia adotada (o que falta, o que muda no .apud, no PDF e no Word, e o modelo, Sonnet ou Opus) está na Parte 4 de claude/v2-ideias-do-fastformat.md.
