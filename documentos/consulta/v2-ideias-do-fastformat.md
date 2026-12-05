# O que o Apud vai adotar do FastFormat, do Mettzer, do Zotero, do abnTeX2 e do Typst app (escolhas do Francisco, 02/12/2026)

Depois da comparação (claude/v2-concorrentes.md, claude/v2-fastformat-o-que-se-altera.md, claude/v2-mettzer-por-dentro.md, claude/v2-zotero-por-dentro.md, claude/v2-overleaf-abntex2-por-dentro.md e claude/v2-typst-app-por-dentro.md), o Francisco escolheu **40 ideias para adotar na V2**: 13 da lista de lições, 11 da conferência "o que o FastFormat deixava mudar e o Apud não", 4 do Mettzer, 6 do Zotero, 3 do Overleaf com o abnTeX2 e 3 do Typst app. **As equações também foram escolhidas, mas para depois da V2**, como uma parte própria (seção "Depois da V2" no fim). Este documento diz, para cada ideia, **o que o Apud já tem** (conferido no código, `main` no commit d452265, depois da 5c-1), **o que falta**, **onde entra no plano** pelos seis princípios da ordem e **qual modelo** (Sonnet ou Opus) cada uma pede.

**Situação: aprovado pelo Francisco em 02/12/2026** (as ideias 1 a 24; na mesma noite, as 25 a 28, do Mettzer, as 29 a 34, do Zotero, e as 35 a 37, do abnTeX2; na manhã seguinte, as 38 a 40, do Typst app). É a **decisão 37** de claude/v2-modelos-configuraveis.md, que manda no plano: os lugares abaixo já estão na ordem de lá (com a parte nova 3n). **A ideia 3 foi feita na 5c-2 (PR #93, 02/12/2026); as ideias 24, 31 e 32 foram feitas na 5d (PRs #94, #95 e #96, 02/12/2026); as ideias 5, 6, 7, 27 e 33 (só o sinal dos campos vazios) e a lista da 8, na 5e (PRs #98, #99, #101, #102 e #103, 02/12/2026).** Toda parte que recebe uma ideia lê a seção dela aqui. As perguntas de detalhe ficam para o começo da parte em que cada ideia entra, uma por vez, como de costume. **Ao terminar uma ideia, a parte que a fez marca "feita" na seção dela, com o PR.**

## A regra que decide o lugar (resumo dos seis princípios)
- **O que muda o PDF ou o Word vem antes da etapa 6 (o Word)** (princípio 2, "nada refeito").
- **O que só mexe na tela pode vir depois** e, quando é sobre o lugar das configurações, vai para o **Polimento** (decisão 26).
- **Código vizinho junto** (princípio 4): cada ideia vai para a parte que já mexe nas mesmas peças.
- **Risco cedo** (princípio 3): o que pode mudar tudo (como trocar a versão do motor) vem antes das partes que dependem dele.
- **Toda regra nova entra em todos os modelos** (paridade, decisão 24), com o valor de hoje: nenhum trabalho muda sozinho (decisão 8).
- **O que fica para depois deixa marcas no desenho de agora** (princípio 6): é o caso das equações.

## Decisões antigas que mudam
- **Decisão 22** de claude/v2-decisoes.md (a folha que separa os apêndices e os anexos "não entra"): passa a entrar, como escolha (ideia 22).
- **Decisão 29** de claude/v2-modelos-configuraveis.md ("reiniciar a numeração das notas a cada página" estava fora de propósito): passa a entrar, junto da numeração a cada capítulo (ideia 23).
- **Decisão 34** ("importar o template de capa fica de fora"): continua de fora, mas a capa pode ser um PDF pronto (ideia 2), que é a versão simples.
- **"Sem equações" (versão 1):** as equações entram **depois da V2**, como parte própria (escolha do Francisco, 02/12/2026).

## Parte 1: as 13 lições escolhidas

### 1. O valor da norma marcado dentro da própria lista
- **Hoje:** as listas do ⚙, do painel e do Editor de modelo (`valoresComuns`, `ListaComPersonalizar`, desde a 4b-5) não dizem qual valor é o da norma.
- **Falta:** marcar o valor do modelo do trabalho ("1,25 cm · ABNT"); se ele não está entre os comuns, entra na lista, marcado.
- **Onde:** Polimento, junto da ideia 9 (o mesmo controle). **Modelo:** Sonnet.

### 2. A capa em PDF (a saída de emergência)
- **Hoje:** só a ficha catalográfica aceita PDF (3h).
- **Falta:** "Usar um PDF pronto no lugar…" na capa e na folha de rosto, com a mesma janela da ficha.
- **Muda o PDF e o Word** (no Word, a página vai como imagem, como a ficha em PDF).
- **O Typst ajuda:** desde a 0.14, um PDF entra como imagem direto no PDF final (claude/v2-typst-app-por-dentro.md).
- **Onde:** 3n-1 (nova, antes do Word). **Modelo:** Opus por dentro, Sonnet na tela.

### 3. Autores em maiúsculas na citação (como a ABNT pedia até 2022)
- **Feita na 5c-2 (PR #93, 02/12/2026).** A regra `citação, autor na chamada` (a regra já existia; o motor a usava, mas só se trocava no Editor de modelo) virou **escolha** no modelo ABNT (revisão 23) e aparece nas **Escolhas do autor** (`naTela`), com o nome "Sobrenome entre parênteses" e o texto "(Silva, 2019), como a NBR 10520:2023 pede, ou (SILVA, 2019), como a ABNT pedia até 2022. Na frase, continua Silva (2019)." (o Francisco aprovou o texto). O valor de hoje continua "maiúsculas e minúsculas" (NBR 10520:2023, 4.1.1): nenhum PDF mudou.
- **Achado que mudou o motor (escolha do Francisco):** a regra "maiúsculas" escrevia o sobrenome em maiúsculas também na frase ("SILVA (2019)"). A NBR 10520:2002 (5) pede maiúsculas **só entre parênteses**; na frase, o nome sai como escrito. O motor agora só põe maiúsculas nas formas entre parênteses (`emMaiusculas`), e na obra sem autor a primeira palavra do título vai em maiúsculas só nelas (`tituloNaChamada`).
- **Onde ficou:** 5c-2, item 6 do prompt dela. **Modelo:** Sonnet (o motor, com o Opus).

### 4. Numeração das linhas
- **Hoje:** não tem.
- **Falta:** regra nova na Página: não | sim, a contagem (a cada página ou contínua) e o lado. O Typst tem o recurso.
- **Onde:** 3n-1. **Modelo:** Opus por dentro.

### 5. A biblioteca de referências da pessoa, fora do trabalho
- **Feita na 5e** (5e-1, por dentro, PR #98; 5e-2, a gaveta com as abas "Neste trabalho" e "Biblioteca" e a faixa "as obras mudaram", PR #99; 5e-5, a aba Biblioteca no Painel, PR #103; 02/12/2026), **menos "a importação entrega na biblioteca", que é da 5f.** Um arquivo só (`Documento\Apud\Biblioteca.apudbiblioteca`, versão 1); as obras continuam dentro de cada trabalho, ligadas à da biblioteca pelo código (.apud na versão 29); quando a mesma obra muda, os outros trabalhos perguntam ao abrir. Detalhe em claude/estado-v2-etapa-5-parte-4.md.
- **Era o que faltava:** uma biblioteca no computador; cada trabalho continua com a cópia das obras que usa (abre igual em outro computador), ligada à biblioteca pelo código da obra, com um aviso parecido com "o modelo mudou"; a gaveta e o "@" buscam também na biblioteca. As marcas da 5d (`obrasSemCitacao`) são do trabalho, e não da obra.
- **O Mettzer confirma:** a biblioteca dele fica fora do trabalho, filtra por tipo e mostra as referências na norma escolhida. **O Zotero também:** é o jeito dele.
- **Onde:** **5e** (por dentro, no começo; feita) e **5f** (a importação entrega na biblioteca). **Modelo:** Opus por dentro, Sonnet nas telas.

### 6. A referência pronta no pé do formulário
- **Feita na 5e-3 (PR #101, 02/12/2026):** a referência no estilo do trabalho, mudando enquanto a pessoa preenche (o processador monta no worker). Registro em claude/estado-v2-etapa-5e-3.md.
- **O Mettzer confirma:** a caixa com a referência pronta fica no alto do formulário dele.
- **Onde:** 5e. **Modelo:** Sonnet.

### 7. A dica de cada campo dizendo quem usa o campo
- **Feita na 5e-3 (PR #101, 02/12/2026):** "Este modelo não mostra este dado", descoberto montando a referência com e sem o campo. Falta só (pontas da 5e-3, claude/pendencias.md) a conta dos campos usados quando a norma troca com o formulário aberto.
- **Onde:** 5e, junto da 6 e da 33. **Modelo:** Sonnet (Opus se a comparação complicar).

### 8. Os tipos de obra (10 no Apud, 30 no FastFormat, 18 no Mettzer, 37 no Zotero)
- **Hoje:** artigo, livro, capítulo, tese ou dissertação, site, trabalho em evento, relatório ou nota técnica, lei, notícia e postagem em rede social.
- **A lista para a escolha: feita na 5e-5** (claude/v2-tipos-de-obra-5f.md, com a sugestão do Claude em dois grupos). **Escolha do Francisco (05/12/2026): o grupo A inteiro, os 14:** jurisprudência; filme e vídeo; documento sonoro; entrevista e correspondência; norma técnica; software e conjunto de dados; pré-impressão; verbete; imagem e obra de arte; mapa; patente; documento de arquivo; apresentação de slides; e a referência genérica. O grupo B fica para depois da V2.
- **Candidatos (a lista completa):** jurisprudência e doutrina; filme e vídeo; documento sonoro (podcast, música, entrevista gravada); foto e outras imagens; mapa; partitura; objeto (documentação tridimensional); anais como um todo; revista como um todo; parte de revista ou boletim; manual; folheto; parte de coleção; patente; documento governamental; trabalho não publicado; documento só eletrônico; norma técnica e software e base de dados (que vêm do FastFormat e do Zotero, e não da NBR 6023, como a ideia chamava por engano); do Mettzer, **Constituição**, **documentos civis e de cartório**, **correspondência**, **apresentação de slides**, **atos administrativos normativos** e uma **"referência genérica"** para o que não cabe em nenhum tipo; e, do Zotero, **entrevista**, **carta**, **verbete de dicionário ou enciclopédia**, **pré-impressão (preprint)**, **projeto de lei**, **artigo de revista não científica**, **post de blog** e **documento de arquivo (manuscrito)**. A lista completa dos 27 tipos do Zotero que o Apud não tem está na seção 1 de claude/v2-zotero-por-dentro.md.
- **Ideia de tela do Mettzer:** perguntas que abrem só os campos do caso ("o livro inteiro ou uma parte?", "é tradução?", "é online?") e os tipos em botões com ícone.
- **Falta:** os 14 tipos, por dentro e nas telas (5f-1 e 5f-4).
- **Onde:** **5f** (a correspondência com os tipos do Zotero é dela). **Modelo:** Opus por dentro, Sonnet nos formulários.

### 9. Uma janela de configurações com todas as escolhas, em níveis
- **Hoje:** as escolhas estão no ⚙, no painel (Alt+O), nas Configurações (Trabalho, Dados, Escolhas do autor), em Modelo › "Página e numeração…" e no Editor de modelo.
- **Falta:** uma janela só, **Básicas** e **Avançadas**, lendo as mesmas linhas do painel (src/modelos/painel.ts) e gravando do mesmo jeito; o ⚙ e o "só este" continuam. Com a prévia ao vivo da ideia 28.
- **Onde:** **Polimento**, primeiro item (é o ponto da decisão 26). **Modelo:** Opus no desenho, Sonnet nas telas.

### 10. Escolhas prontas como atalho, sem perder o resto
- **Falta:** atalhos que preenchem várias regras de uma vez ("padrão dos títulos" da NBR 6024, "tudo em espaçamento simples"…), ajustáveis depois.
- **Onde:** Polimento, na janela da ideia 9 e no Editor de modelo. **Modelo:** Sonnet.

### 11. Modelos de conteúdo (esqueletos de texto)
- **Hoje:** o trabalho novo começa vazio (`trabalhoNovo`).
- **Falta:** esqueletos que vêm no Apud (estudo de caso, relato de experiência, artigo, projeto de pesquisa, resenha), "Inserir aqui" ou "Substituir o conteúdo", e "Salvar como esqueleto"; separados do modelo de formatação.
- **O Mettzer confirma:** o modelo de TCC dele já vem com as dicas no próprio texto, e cada parte tem um "i" com o que escrever.
- **Onde:** item 16 da ordem (trazer de outros programas), que mexe em "Novo trabalho a partir de…". **Modelo:** Sonnet (Opus se virar arquivo novo). O Claude rascunha os textos; o Francisco revisa.

### 12. Contar palavras por parte, sem verificar nada
- **Falta:** palavras e caracteres do título, de cada resumo, do texto e do total, só como informação (decisão 11 continua).
- **Onde:** Polimento (a barra de status da decisão 32). **Modelo:** Sonnet.

### 13. Trocar o modelo com a página à vista
- **Hoje:** a galeria desenha uma página genérica (`Miniatura`).
- **Falta:** a miniatura de verdade, feita pelo Typst do documento de exemplo, guardada por revisão do modelo.
- **Onde:** Polimento, junto da ideia 37 (o mesmo cartão). **Modelo:** Sonnet.

## Parte 2: o que o FastFormat deixa mudar e o Apud não (escolhidas)

### 14. O idioma do texto
- **Hoje:** o texto inteiro sai como português do Brasil (`lang: "pt", region: "BR"` fixo em src/conversor/typst.ts); só os resumos têm idioma próprio. O "idioma" dos Dados só escolhe o primeiro resumo.
- **O que isso atrapalha:** um artigo inteiro em inglês ou espanhol sai com a hifenização (a divisão das palavras no fim da linha) e as aspas do português; no Word, a revisão ortográfica fica em português.
- **Falta:**
  - o idioma do trabalho valendo para o texto (e trechos em outro idioma, se a escolha for essa);
  - decidir o que acompanha o idioma: as palavras do modelo ("Sumário", "Referências", "Figura"), as palavras da lista de referências (o idioma do estilo no citeproc-js) e as da citação ("p.", "et al.", "apud").
- **Muda o PDF e o Word.**
- **Onde:** **3n-3**. **Modelo:** Opus (mexe nos modelos, no conversor, no motor de citações e no processador).

### 15. O espaço entre parágrafos
- **Hoje:** a regra existe no modelo ("espaço antes" e "espaço depois" do Texto), mas o ⚙ e o painel do parágrafo não mostram essas linhas.
- **Falta:** as linhas na tela, com a lista e o "Personalizar…" (meia linha, pontos).
- **Onde:** **3n-4** (as telas da 3n). **Modelo:** Sonnet.

### 16. O tamanho dos títulos nível por nível
- **Hoje:** na tela, a linha "tamanho" vale para todos os níveis juntos (`em: "titulos"`); o destaque já é por nível.
- **Falta:** o tamanho em cada nível (conferir se o conversor já lê o tamanho por nível; se não, é por dentro).
- **Onde:** 3n-4 (e 3n-2, se o conversor precisar). **Modelo:** Sonnet (Opus se mexer no conversor).

### 17. A posição da dedicatória e da epígrafe
- **Hoje:** fixa, no pé da página, à direita (a regra é só anotação da norma).
- **Falta:** a regra com efeito: em cima, no meio, embaixo, ou embaixo recuada à direita; a ABNT continua no pé, à direita.
- **Onde:** 3n-1. **Modelo:** Opus por dentro.

### 18. A legenda embaixo e o alinhamento próprio da legenda
- **Hoje:** a identificação ("Figura 1 – Título") sai sempre em cima, e a fonte, embaixo, alinhadas com a ilustração.
- **Falta:** a posição da identificação (em cima ou embaixo), separada para figura e tabela, e o alinhamento da identificação e da fonte (à esquerda, centralizado, à direita).
- **O Mettzer confirma:** os dois (em cima ou embaixo, separados para tabela e imagem; o alinhamento da ilustração, do título e da fonte).
- **Onde:** **3n-2**. **Modelo:** Opus por dentro.

### 19. Listas separadas por tipo de ilustração
- **Hoje:** uma lista de ilustrações (figuras, quadros e gráficos juntos) e uma de tabelas.
- **Falta:** a escolha "uma lista para cada espécie" (Lista de figuras, Lista de gráficos, Lista de quadros…), que a NBR 14724 também aceita; cada lista como um bloco da Abertura.
- **O Mettzer confirma** ("Criar uma lista separada de figuras") e tem 17 espécies de ilustração (fotografia, mapa, fluxograma, organograma, planta, retrato…); o Apud conta três (figura, gráfico, quadro) e a tabela. A 3n-2 pode conferir se vale acrescentar espécies junto. **Desde a decisão 38 (o manual da Univali), os nomes das espécies passam a vir do modelo, junto das listas por espécie (3n-2).**
- **Onde:** 3n-2. **Modelo:** Opus por dentro.

### 20. O sumário com estilo próprio e o recuo das entradas
- **Hoje:** o sumário segue o destaque dos títulos (como a NBR 6027 pede) e não tem escolha de recuo.
- **Falta:**
  - o destaque de cada nível do sumário, "como no título" por padrão (a ABNT continua assim);
  - o recuo das entradas: alinhadas (todas na margem) ou recuadas por nível.
- **O abnTeX2 confirma:** a opção `sumario=tradicional` ou `abnt-6027-2012`.
- **Onde:** 3n-2. **Modelo:** Opus por dentro.

### 21. O título da seção no cabeçalho das páginas
- **Hoje:** o cabeçalho leva só o título curto (APA) ou o sobrenome do autor (MLA).
- **Falta:** a peça "título da seção" no cabeçalho (o do capítulo em que a página está; no Word, um campo que lê o último título).
- **Onde:** 3n-1. **Modelo:** Opus por dentro.

### 22. Página em branco, a folha entre a capa e a folha de rosto e a folha que separa os apêndices e os anexos
- **O pedido do Francisco:** poder pôr uma página em branco em qualquer lugar.
- **Falta:**
  - um bloco **"Página em branco"**, como a quebra de página, que entra pelo menu Inserir e pela "/", em qualquer lugar do texto e da Abertura (com a escolha de contar ou não na numeração);
  - na Abertura, a **folha entre a capa e a folha de rosto** (em branco ou com um PDF, como a ideia 2);
  - nos apêndices e anexos, a **folha que separa** ("APÊNDICES", "ANEXOS"), com as escolhas de aparecer e de ser numerada. **Reabre a decisão 22.** O abnTeX2 tem as duas (`\partapendices` e `\partanexos`).
- **Onde:** 3n-1. **Modelo:** Opus por dentro.

### 23. As notas de rodapé recomeçando a cada capítulo e a cada página
- **Hoje:** a numeração das notas segue o trabalho inteiro.
- **Falta:** a regra "numeração das notas: contínua | a cada capítulo | a cada página". **Reabre a decisão 29.** Pelo que se sabe, o Typst e o Word têm os dois recursos; a parte confere.
- **Onde:** **Sistemas**, que já mexe nas notas (o sistema de notas). **Modelo:** Opus por dentro.

### 24. A lista de referências por capítulo e a obra consultada por meio de outra (*apud*)
- **Feita na 5d** (por dentro na 5d-1a, PR #94, e na 5d-1b, PR #95; as telas na 5d-2, PR #96; 02/12/2026).
- **Lista por capítulo:** uma regra do trabalho inteiro (escolha do Francisco), Lista de referências › `listas` ("no fim do trabalho" | "ao fim de cada capítulo"), com o valor de hoje. Com "ao fim de cada capítulo", a pessoa põe um bloco "Lista de referências" no fim de cada capítulo, e cada bloco lista as obras citadas desde o bloco de antes; sem página nova e fora do sumário (escolha do Francisco). O Apud avisa o capítulo que cita e não tem lista, e **"Inserir as listas que faltam"** (5d-2) põe os blocos de uma vez. O processador monta cada lista (`ListasProntas`, `planoDasListas`), e o editor mostra a lista como texto no próprio bloco.
- **A obra do *apud* na lista:** a obra original passou a poder ser uma obra cadastrada (`Citacao.referenciaOriginal`; na janela de citar, "Ou escolha uma obra cadastrada"), e a escolha **"Obra original da citação de citação"** ("só a obra consultada" | "também a obra original") está nas Escolhas do autor da ABNT e da APA. Conferido nas normas: a ABNT (NBR 10520:2023) e a APA 7 (8.6) põem na lista só a consultada; o valor de hoje não muda nenhum PDF.
- **Junto, no mesmo item:** escrever à mão uma referência e movê-la na lista (decisões 6 e 15), no próprio bloco.
- **Onde ficou:** 5d. **Modelo:** Opus por dentro, Sonnet nas telas.

## Parte 3: do Mettzer (escolhidas; claude/v2-mettzer-por-dentro.md)

### 25. Imagem de fundo ou moldura nas páginas
- **Para quê:** o papel timbrado da instituição e a capa com moldura que algumas faculdades pedem.
- **Hoje:** não tem.
- **Falta:**
  - **a imagem guardada no modelo**, como a logo desde a 4a-4 (o `.apudmodelo` leva a imagem, e o papel timbrado da faculdade vai junto quando o modelo é mandado a outra pessoa);
  - **onde aparece**, escolha do trabalho: em todas as páginas, só na capa, ou só nas páginas do texto;
  - a imagem atrás do texto, ocupando a página inteira (ou com as margens, a decidir na parte).
- **Muda o PDF e o Word** (no Word, pela imagem atrás do texto no cabeçalho de cada seção; a etapa 6 confere).
- **Onde:** **3n-1** (a página). **Modelo:** Opus por dentro (o formato do .apud e do `.apudmodelo`, o conversor), Sonnet na tela.

### 26. O cronograma como elemento pronto
- **Para quê:** o quadro de etapas e meses, comum em projeto de pesquisa (NBR 15287) e em relatórios de iniciação científica.
- **Como (recomendação aprovada):** um **quadro pronto**, e não um tipo novo de bloco. "Inserir › Cronograma" (e a "/") pergunta as etapas e os meses e monta um **Quadro** (a tabela da espécie quadro, da 3l) com os meses no cabeçalho e um "X" em cada mês da etapa. Depois, ele se edita como qualquer quadro.
- **O formato do .apud não muda,** e o Word já leva quadros.
- **Onde:** **3n-4** (as telas da 3n), antes do Word, para ser conferido na exportação. **Modelo:** Sonnet.

### 27. A fonte da ilustração ligada a uma referência
- **Feita na 5e-5 (PR #103, 02/12/2026):** o botão **"Fonte da obra…"** na barra da figura e da tabela (escolha do Francisco), com a página e o "Adaptado de"; a citação entra no fim da linha da fonte, e a obra entra na lista como qualquer obra citada. Registro em claude/estado-v2-etapa-5e-5.md.
- **Era:** a fonte da figura e da tabela já aceitava citações (`Identificacao.fonte`, src/documento/modelo.ts), mas a pessoa precisava inserir a citação à mão no campo. Sai pronto: "Fonte: Coelho (2021, p. 23)" ou "Fonte: Adaptado de Coelho (2021)". Usa a mesma busca de obras da gaveta e do "@".
- **Onde:** **5e** (cadastro e gaveta). **Modelo:** Sonnet.

### 28. A prévia ao vivo das regras
- **Visto no Mettzer:** em Configurações › Títulos, cada nível mostra uma prévia pequena ("texto anterior / 1.1 TÍTULO / texto posterior") que muda na hora, quando a pessoa troca o tamanho, o negrito, a caixa alta ou as linhas antes e depois.
- **Falta:** a prévia pequena ao lado das regras de cada nível de título na janela de configurações (ideia 9) e, onde servir, em outras regras (a citação longa, a legenda, a lista de referências).
- **Onde:** **Polimento**, junto da janela de configurações (ideia 9). **Modelo:** Sonnet.

## Parte 4: do Zotero (escolhidas; claude/v2-zotero-por-dentro.md)
Das oito propostas da análise (Z1 a Z8), o Francisco escolheu seis. **Ficaram de fora:** juntar obras repetidas na biblioteca (Z6) e completar enquanto digita no formulário (Z8).

### 29. O tradutor e a obra original (data, editora e lugar originais)
- **Para quê:** obras traduzidas e clássicos, muito comuns em Psicologia e nas humanas. Na APA, a citação "Freud (1915/2010)" e, na lista, "(Obra original publicada em 1915)"; na ABNT, "Tradução de Fulano" e a data original como elemento complementar.
- **Hoje:** o tradutor e a data original só podem ser escritos à mão nas notas da obra (`Referencia.notas`), que saem como texto na lista; a citação não mostra "1915/2010".
- **Falta:**
  - **o papel "tradutor"** entre as pessoas da obra (ao lado dos autores e dos organizadores);
  - **a data original, a editora original e o lugar original** como campos;
  - **as regras do modelo** para a citação (a data original junto: não | "1915/2010") e para a lista (como a tradução e a obra original aparecem), com a fonte na norma de cada modelo;
  - **a correspondência com o CSL-JSON**, que já tem esses dados (`translator`, `original-date`, `original-publisher`, `original-publisher-place`), e com o Zotero.
- **Muda o formato do .apud** (campos novos) e **o PDF e o Word só de quem preencher**; as notas escritas à mão continuam valendo.
- **Onde:** **5f** (5f-1), junto dos tipos de obra novos (ideia 8): o mesmo código dos campos e da correspondência com o CSL-JSON. **Modelo:** Opus por dentro (o formato, o motor e as regras de norma), Sonnet no formulário.

### 30. Os campos que hoje se perdem
- **Quais:** ISBN, ISSN, idioma da obra, coleção (série) e número na coleção, volume e número de volumes do livro, número de páginas do livro e resumo.
- **Para quê:**
  - não perder dados ao trazer do Zotero, do Mendeley e do Crossref, e ao levar de volta;
  - a coleção e o número de páginas são elementos da ABNT ("(Coleção Primeiros Passos, 12)", "320 p.");
  - **o idioma da obra** é o que o citeproc-js usa para as maiúsculas dos títulos em inglês, que a 5c-1 testou e deixou sem regra porque o Apud não sabia o idioma da obra (decisões 10 e 13);
  - o ISBN e o ISSN identificam a obra.
- **Hoje:** só o relatório tem a série; só a tese tem as folhas.
- **Muda o formato do .apud** e o PDF e o Word só de quem preencher (e só nos estilos que mostram o dado).
- **Onde:** **5f** (5f-1) (a 5f já decide o que entra no .apud e o que se guarda à parte), com os campos no formulário na mesma parte. **Modelo:** Opus por dentro, Sonnet nas telas.

### 31. Texto livre antes e depois da citação (prefixo e sufixo)
- **Feita na 5d** (por dentro na 5d-1a, PR #94; a tela na 5d-2, PR #96; 02/12/2026).
- **O que entrou:** `ObraCitada.antes` e `ObraCitada.depois`, escritos pelo motor do Apud e pelo processador (num estilo importado, como "prefix" e "suffix") dentro dos parênteses: "(cf. Silva, 2019, p. 15, grifos no original)"; com o autor no texto, o antes na frente do nome ("cf. Silva (2019)").
- **A tela (escolha do Francisco):** na janelinha da citação, o link discreto **"+ texto antes e depois"** abre as duas caixas em cada obra; na janela de citar, as duas caixas ficam sempre à vista. **No "@", só o "depois":** `@silva 15, grifos no original` (o "antes" fica na janelinha).
- **Junto, no mesmo item:** "Escrever à mão" a citação (decisão 6), com "Voltar ao automático", o "Automático: …" e o aviso quando o montado muda.
- **Onde ficou:** 5d. **Modelo:** Opus por dentro (o motor), Sonnet na janelinha.

### 32. Obras consultadas na lista (lidas e não citadas)
- **Feita na 5d** (por dentro na 5d-1b, PR #95; as telas na 5d-2, PR #96; 02/12/2026).
- **O que entrou:** a marca da obra no trabalho (`Documento.obrasSemCitacao`): **"consultada"** (lida e não citada) ou **"nas referências"** (o botão que o Francisco pediu, para a obra citada à mão ou dentro de uma imagem, que entra na própria lista sem citação). A regra do modelo `referências, obras consultadas` ("numa lista separada" | "junto das referências"), **escolha na ABNT e na APA com o valor "numa lista separada"** (a NBR 14724 e a NBR 6023 não tratam das consultadas; a APA 7, 9.1, só traz as citadas), com o título "Obras consultadas" ajustável (`título das obras consultadas`). O processador recebe as obras não citadas (as "uncited items").
- **A tela (escolha do Francisco):** só nas obras ainda não citadas, na gaveta (um botão "adicionar nas referências" e "marcar como consultada") e no formulário da obra ("Sem citação no texto").
- **Onde ficou:** 5d. **Modelo:** Opus por dentro, Sonnet nas telas.

### 33. O cadastro que mostra o que veio vazio e a busca por título com lista
- **Para quê:** os dados automáticos de obras brasileiras vêm incompletos (no teste do ZoteroBib, a *Pedagogia do oprimido* veio sem o Paulo Freire e sem a cidade).
- **O sinal dos campos vazios: feito na 5e-3 (PR #101, 02/12/2026):** no formulário de conferência, os campos vazios que o modelo do trabalho usa ficam marcados por uma faixa âmbar (escolha do Francisco: um sinal, e não uma frase), junto da dica de quem usa cada campo (ideia 7): vazio e o modelo usa, sinal; vazio e o modelo não mostra, nenhum sinal.
- **Falta (5f):**
  - **a busca por título com uma lista para escolher** (o Crossref devolve vários resultados): título, autor, ano e tipo de cada um, e a pessoa clica no certo, nunca o primeiro sozinho;
  - **o título todo em maiúsculas** que vem da busca ganha a oferta de passar para as minúsculas (o "sentence case" da decisão 13). (A 5e-4 fez o "Passar para minúsculas" no formulário; a oferta na busca por título é da 5f.)
- **Não muda o formato do .apud nem o PDF.**
- **Onde:** o sinal no formulário, na **5e** (feito); a busca por título, na **5f** (junto do ISBN e do endereço). **Modelo:** Sonnet.

### 34. Uma chave legível para cada obra
- **Para quê:** exportar em Markdown no jeito do Pandoc (`[@silva2020, p. 15]`, decisão 35, 6d) e trazer de volta um Markdown com as citações ligadas (item 16); também o BibTeX, que usa a mesma chave.
- **Hoje:** o código interno de cada obra é sorteado (`r1a2b3c`, `novoIdDeReferencia`), e a pessoa nunca o vê.
- **Falta:** a chave nasce do sobrenome do primeiro autor e do ano (`silva2020`, e `silva2020a`, `silva2020b` quando repete), sem acentos, e a pessoa pode trocar; o código interno continua o mesmo, por dentro (nada muda nos trabalhos que já existem). Ela vai e volta no BibTeX e no CSL-JSON.
- **Muda o formato do .apud** (um campo na obra), não o PDF nem o Word.
- **Onde:** **5f** (5f-1; vai e volta na 5f-2), usada na **6d** e no **item 16**. **Modelo:** Sonnet (o formato conferido junto do Opus da 5f).

## Parte 5: do Overleaf com o abnTeX2 (escolhidas; claude/v2-overleaf-abntex2-por-dentro.md)
Das cinco propostas (O1 a O5), o Francisco escolheu quatro: três para a V2 (abaixo) e **as equações para depois da V2** (seção "Depois da V2"). **Ficaram de fora:** os modelos ABNT de projeto de pesquisa (NBR 15287) e de relatório técnico (NBR 10719) (O2).

### 35. Índice remissivo (NBR 6034)
- **Para quê:** teses longas, livros e trabalhos de Direito e de humanas que pedem um índice de assuntos ou de nomes no fim: os termos em ordem alfabética, com as páginas em que aparecem ("Transferência, 23, 47"). Não é o sumário, que segue a ordem do texto.
- **Hoje:** a regra está no modelo ABNT (Depois do texto › Índice), `desligada`. O Apud não tem como marcar termos.
- **Falta:**
  - **marcar um termo no texto** como "entra no índice" (com a forma que sai no índice, se for outra: "Freud, Sigmund" para "Freud");
  - **o bloco do índice**, depois do texto, montado pelo Apud em ordem alfabética (sem diferença de maiúsculas e acentos, como o glossário), com as páginas, que mudam sozinhas como no sumário (o Typst não tem índice próprio: o Apud monta, como monta o sumário);
  - **as regras do modelo**, com efeito: o título, a ordem e a forma das linhas, conferidas na NBR 6034.
- **Muda o formato do .apud** (a marca do termo e o bloco) e o PDF e o Word (o Word tem as marcas de índice e o campo que monta o índice; a etapa 6 confere).
- **Onde:** **3n-2**, que já mexe no sumário e nas listas, as outras coisas que o Apud monta sabendo a página de cada item (princípio 4). **Modelo:** Opus por dentro, Sonnet na marca e no bloco.

### 36. Texto em duas colunas
- **Para quê:** artigos para eventos e algumas revistas (muitos congressos, as engenharias, a computação).
- **Hoje:** o texto sai sempre em uma coluna.
- **Falta:**
  - **uma regra da Página:** "colunas: uma | duas", com o espaço entre as colunas; em todos os modelos, com "uma" (decisão 8: nenhum PDF muda);
  - **o que não cabe numa coluna:** a Abertura de um artigo (o título, os autores e o resumo) em largura cheia no alto da primeira página, e a figura ou a tabela que pode ocupar as duas colunas (uma escolha na janelinha dela);
  - o Typst e o Word fazem colunas (no Word, por seção); a etapa 6 confere.
- **Muda o PDF e o Word.**
- **Onde:** **3n-1** (a página). **Modelo:** Opus por dentro, Sonnet na tela.

### 37. A norma com o ano e a data de conferência à vista
- **Para quê:** a lição do abnTeX2 (parado nas normas de 2002 e 2011) e dos modelos da comunidade no Overleaf e no Typst Universe ("use por sua conta"): quem escolhe um modelo quer saber se ele está em dia, e pode mostrar isso ao orientador e à biblioteca.
- **Hoje:** o cartão do modelo ABNT na galeria diz "NBR 14724, 6023, 10520 e as demais" (`descricaoDoModeloDoApud`, src/modelos/galeria.ts), sem os anos.
- **Falta:** no cartão da galeria e no seletor de modelo, as normas com o ano e a data em que o modelo foi conferido ("NBR 14724:2024 · 6023:2025 · 10520:2023 · conferido em 02/12/2026"), vindos do próprio arquivo do modelo (o abnt.txt já lista as normas no cabeçalho); num modelo da pessoa, de onde ele vem ("sobre a ABNT, revisão 22").
- **Não muda o PDF nem o Word** (pode pedir uma linha nova no cabeçalho dos modelos, a conferir).
- **Onde:** **Polimento**, junto da miniatura de verdade (ideia 13), que mexe no mesmo cartão. **Modelo:** Sonnet.

## Parte 6: do Typst app (escolhidas; claude/v2-typst-app-por-dentro.md)
Das quatro propostas (T1 a T4), o Francisco escolheu três. **Ficou de fora:** o texto alternativo nas figuras (T2).

### 38. Exportar em PDF/A (para o repositório da universidade)
- **Para quê:** alguns repositórios institucionais exigem a tese ou a dissertação em PDF/A, o PDF feito para guardar por muitos anos (a UFPA pede a entrega no formato PDF/A; a UFU e a UFMG têm tutoriais só para converter o arquivo do Word para PDF/A). Hoje a pessoa sai do Apud com o PDF comum e precisa converter em outro programa, o que às vezes estraga fontes e links.
- **Hoje:** o PDF sai de `motor.pdf()` (src/conversor/motor.ts) sem escolher padrão.
- **Falta:**
  - **na janela de exportar,** "PDF para o repositório (PDF/A)", com uma linha explicando para que serve;
  - **por baixo,** o padrão PDF/A do Typst (desde a 0.12); com o Typst 0.15 (ideia 40), também o PDF/UA (acessibilidade) junto, no mesmo arquivo;
  - **conferir antes** o que o PDF/A pede (a data do documento, as fontes embutidas) e se o typst.ts deixa passar a escolha do padrão.
- **Muda:** só o PDF de quem escolher; não muda o .apud nem o Word.
- **Onde:** **etapa 6**, que é a parte da exportação (ao lado do Word e do Markdown). **Modelo:** Sonnet, com o Opus se o typst.ts não deixar passar a escolha.

### 39. Clicar na Prévia leva ao trecho no editor
- **Para quê:** a pessoa vê um problema na página e quer ir direto ao parágrafo; hoje ela procura no texto. O Typst app (desde o lançamento) e o Overleaf fazem isso.
- **Hoje:** a Prévia já acompanha o cursor (o editor leva à página certa): o conversor põe uma marca antes de cada bloco, e o motor diz em que página e altura ela ficou (src/telas/acompanhar.ts). Falta o caminho de volta.
- **Falta:** clicar (ou dar duplo clique) num ponto da Prévia leva o cursor ao bloco daquele ponto, pelas mesmas marcas (a marca mais próxima acima do ponto clicado); com um realce breve no bloco, para o olho achar.
- **Muda:** só a tela.
- **Onde:** **Polimento** (é navegação). **Modelo:** Sonnet.

### 40. Atualizar o Typst do Apud (da 0.14 para a 0.15) antes da 3n
- **Para quê:** a 3n usa recursos do Typst (colunas, linhas numeradas, PDF como imagem, o PDF/A da etapa 6); fazer a 3n já na versão nova evita refazer depois (princípio 2) e testa cedo o que pode mudar (princípio 3). Ganha também o PDF/A com o PDF/UA juntos, diagnósticos melhores quando a página não se acerta e correções.
- **Hoje:** o Apud usa o typst.ts 0.7, que corresponde, pelo que se sabe, ao Typst 0.14 (outubro de 2025); o Typst 0.15 saiu em junho de 2026 (e a 0.15.1 em julho).
- **Falta:** um pedaço técnico no começo da 3n:
  - conferir se já há typst.ts com o Typst 0.15 (o compilador, o renderizador e o compilador do Node dos testes);
  - atualizar e seguir o guia de migração da 0.15;
  - rodar o gabarito inteiro e os trabalhos de verdade: o PDF tem de sair igual, ou cada diferença explicada ao Francisco antes do merge;
  - se o typst.ts ainda não tiver a 0.15, fica na 0.14, e a 3n segue (anotar para conferir de novo antes da etapa 6).
- **Muda:** nada que a pessoa veja, se o gabarito sair igual.
- **Onde:** **3n-0**, o primeiro pedaço da 3n. **Modelo:** Opus (é o motor).

## Depois da V2: as equações (escolha do Francisco, 02/12/2026)
- **A escolha:** as equações (fórmulas numeradas e na frase) entram **depois da V2**, numa **parte própria**, para serem feitas com calma e do melhor jeito possível (palavras do Francisco: "nos permite focar especificamente nelas").
- **O que se sabe:** o Typst é muito bom em fórmulas, e a linguagem dele é mais simples que a do LaTeX; o MathLive (MIT) é um editor visual pronto; o Word escreve fórmula no formato próprio dele (OMML); a regra da numeração ("entre parênteses, à direita") já está no modelo ABNT, `desligada`; a referência cruzada ("equação 3") pode seguir o jeito das figuras; o Typst 0.15 exporta fórmulas em MathML no HTML.
- **As marcas para o desenho de agora (princípio 6):** a etapa 6 escreve o conversor do Word de um jeito que aceite um tipo novo de bloco sem refazer o resto (um bloco que o Word ainda não conhece sai com aviso, e não quebra a exportação); nenhuma parte da V2 conta com as equações.

## A parte nova: 3n, o que veio do FastFormat, do Mettzer, do abnTeX2 e do Typst app (antes do Word)
Muitas das ideias mudam o PDF e o Word e mexem na página, na Abertura, nas ilustrações e no sumário (o código da 3g, da 3h, da 3j e da 3k), que nenhuma parte entre a 5c-2 e a 6 toca. Por isso, uma parte nova, **depois dos Sistemas e antes do Word**, em cinco pedaços:
- **3n-0, o Typst 0.15 (Opus):** a atualização do motor (40), antes de tudo.
- **3n-1, a página e a Abertura (Opus):** capa e folha de rosto em PDF (2), numeração das linhas (4), posição da dedicatória e da epígrafe (17), título da seção no cabeçalho (21), página em branco, folha entre a capa e a folha de rosto e folha dos apêndices e anexos (22), a imagem de fundo ou moldura (25) e o texto em duas colunas (36). **Da decisão 38 (o manual da Univali):** a folha de aprovação da faculdade, o subtítulo na linha de baixo, a banca em outras disposições e o artigo em ABNT (datas e título em outro idioma).
- **3n-2, ilustrações, sumário e índice (Opus):** a legenda embaixo e o alinhamento (18), as listas por espécie (19), o sumário com estilo e recuo (20), o índice remissivo (35) e, se o conversor precisar, o tamanho dos títulos por nível (16). **Da decisão 38:** a maiúscula no título do apêndice e do anexo e os nomes das ilustrações vindos do modelo.
- **3n-3, o idioma do texto (Opus):** (14).
- **3n-4, as telas (Sonnet):** as telas de tudo isso, mais o espaço entre parágrafos (15), o tamanho dos títulos por nível (16) no ⚙ e no painel, e o cronograma como quadro pronto (26). **Da decisão 38:** o hífen na subalínea e a epígrafe no começo de um capítulo (o bloco novo por dentro, no Opus).

Cada pedaço é um PR (a 3n-1 e a 3n-2 cresceram e podem virar dois PRs cada), com as regras novas `desligadas` ou com o valor de hoje (gabarito igual), em todos os modelos.

As ideias do Zotero (29 a 34) não precisam de parte nova: todas cabem nas partes das referências (5d, 5e e 5f), que já mexem nas mesmas peças (princípio 4), e todas vêm antes do Word (princípio 2). **As ideias 31 e 32 já foram feitas na 5d.**

## Resumo: onde cada uma entra

| Parte do plano | Ideias | Modelo |
|---|---|---|
| **5c-2** (feita, PR #93) | 3 (autores em maiúsculas nas Escolhas do autor): **feita** | Sonnet |
| **5d** (feita: 5d-1a, PR #94; 5d-1b, PR #95; 5d-2, PR #96) | 24 (lista por capítulo; a obra do *apud* na lista), 31 (texto livre antes e depois da citação), 32 (obras consultadas): **feitas** | Opus por dentro, Sonnet nas telas |
| **5e** (cadastro e gaveta; feita: PRs #98, #99, #101, #102 e #103) | 5 (a biblioteca, por dentro e nas telas), 6 (a referência pronta no formulário), 7 (a dica de quem usa o campo), 27 (a fonte da ilustração ligada a uma referência), 33 (o sinal dos campos vazios), a lista da 8: **feitas** | Opus na 5; Sonnet no resto |
| **5f** (trazer e levar referências; escolhas de 05/12/2026: o grupo A inteiro, o bloco "Referência da obra" fora da lista por padrão, arrastar o PDF como parte pequena no fim) | 5 (a importação entrega na biblioteca), 8 (os 14 tipos de obra), 29 (tradutor e obra original), 30 (os campos que se perdem), 33 (a busca por título com lista), 34 (a chave legível); mais o item 1 da decisão 38 (o bloco "Referência da obra") | Opus por dentro, Sonnet nas telas |
| **Sistemas** (numérico e notas) | 23 (notas a cada capítulo e a cada página) | Opus por dentro |
| **3n (nova), antes do Word** | 3n-0: 40 · 3n-1: 2, 4, 17, 21, 22, 25, 36 (e da decisão 38: 2, 3, 6 e 9 do manual da Univali) · 3n-2: 18, 19, 20, 35, 16 (e da decisão 38: 4 e 5) · 3n-3: 14 · 3n-4: as telas, 15, 16 e 26 (e da decisão 38: 7 e 8) | Opus por dentro, Sonnet nas telas |
| **6** (Word, Markdown e PDF/A) | tudo o que a 3n, a 5d, a 5f e os Sistemas acrescentarem; a capa e a ficha em PDF como imagem da página; a imagem de fundo atrás do texto; as colunas por seção; o índice pelo campo do Word; o conversor aberto a blocos novos (as equações, depois); o PDF/A na janela de exportar (38); na 6d, a chave legível (34) nas citações do jeito do Pandoc | Opus; 6d e PDF/A Sonnet |
| **16** (trazer de outros programas) | 11 (esqueletos de texto); a chave legível (34) liga as citações de um Markdown às obras | Sonnet |
| **Polimento** | 9 (a janela em níveis, primeiro), 28 (a prévia ao vivo), 1 (o valor da norma na lista), 10 (escolhas prontas), 12 (contar palavras), 13 (miniatura de verdade), 37 (a norma com o ano no cartão), 39 (clicar na Prévia leva ao editor); o voo da abelha da citação à lista (decisão 36) | Opus no desenho da 9; Sonnet no resto |
| **Depois da V2** | as equações, numa parte própria | Opus por dentro |

**A ordem completa fica assim:** ~~5c-2~~ (feita) → ~~5d~~ (feita) → ~~5e~~ (feita) → 5f → 5g → Sistemas → **3n** (começando pela 3n-0, o Typst 0.15) → 6 (Word, Markdown e PDF/A) → 16 (trazer de outros programas) → Polimento → o marco. Depois da V2, entre outras coisas, as equações.

**O que isso custa:** a 3n acrescenta cinco PRs antes do Word (talvez sete, com o índice e as colunas), e os Sistemas crescem um pouco. Com as ideias do Zotero, **a 5f cresce mais** (cinco partes, 5f-1 a 5f-5). A etapa 6 também cresce, porque tudo o que é novo precisa sair no Word, e ganha a escolha do PDF/A. Pelo que se sabe, o Word tem recurso para cada um (idioma, numeração das linhas, notas a cada página ou seção, campo do título no cabeçalho, listas por legenda, estilos do sumário, imagem atrás do texto, colunas por seção, campo de índice); a etapa 6 confere.

## Perguntas para o começo de cada parte (não precisam de resposta agora)
- ~~**5c-2 (ideia 3):** o texto da escolha, "maiúsculas, como até 2022", serve?~~ **Respondida em 02/12/2026:** o texto "Sobrenome entre parênteses" serve (o Francisco: "Serve").
- ~~**5d (ideia 24):** a lista por capítulo vale para o trabalho inteiro ou capítulo a capítulo?~~ **Respondida em 02/12/2026:** uma regra do trabalho inteiro.
- ~~**5d (ideia 32):** junto ou separada, qual fica como valor da ABNT e da APA, e qual título a lista separada leva?~~ **Respondida em 02/12/2026:** numa lista separada, com o título "Obras consultadas".
- ~~**5e (ideia 5):** a biblioteca numa pasta ou num arquivo só? Quando a obra muda na biblioteca, o trabalho pergunta ou atualiza sozinho?~~ **Respondida na 5e-1 (02/12/2026):** um arquivo só, e os outros trabalhos perguntam ao abrir ("as obras mudaram").
- ~~**5e (ideia 33):** o jeito do sinal (a cor e a forma), visto em duas ou três opções.~~ **Respondida na 5e-3 (02/12/2026):** a faixa âmbar nos campos vazios.
- ~~**5f (ideia 8):** quais tipos de obra entram na V2?~~ **Respondida em 05/12/2026:** o grupo A inteiro, os 14.
- **5f (ideia 29):** além do tradutor, entram outros papéis (revisor, ilustrador, entrevistador)? (A divisão proposta da 5f já os põe na 5f-1: "tradutor e outros papéis".)
- **3n-0 (ideia 40):** se a atualização mudar algum PDF, cada diferença vai para o Francisco antes do merge.
- **3n-1 (ideia 22):** a página em branco conta na numeração?
- **3n-1 (ideia 25):** a imagem de fundo ocupa a página inteira ou fica dentro das margens?
- **3n-1 (ideia 36):** com duas colunas, a Abertura do artigo (título, autores, resumo) fica em largura cheia no alto?
- **3n-2 (ideia 35):** um índice só (assuntos e nomes juntos) ou dois (de assuntos e de nomes)?
- **3n-3 (ideia 14):** o idioma muda também as palavras do modelo e da lista ("Referências" vira "References")?
- **6 (ideia 38):** o PDF/A só como escolha na hora de exportar, ou também como valor de um modelo (o modelo de uma faculdade que exige PDF/A já exporta assim)?
- **16 (ideia 11):** quais esqueletos vêm no Apud?
- **Polimento (ideia 9):** quais escolhas são Básicas?
- **Polimento (ideia 39):** um clique ou duplo clique na Prévia? (Um clique pode atrapalhar quem só quer rolar ou selecionar.)
