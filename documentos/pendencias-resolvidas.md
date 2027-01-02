# Pendências resolvidas do Apud (registro)

**Só registro: não orienta o trabalho.** O que está aberto fica em `documentos/pendencias.md`. Cada PR que resolve uma pendência a tira de lá e a acrescenta aqui, no fim, com a parte e o PR.

A lista inteira como estava antes da arrumação de 05/12/2026 (abertas e resolvidas juntas) está em `apud-documentos/historico/pendencias-ate-05-12-2026.md`. Os nomes `claude/<nome>.md` citados abaixo eram documentos do Projeto do Claude; desde 05/12/2026 estão em `documentos/consulta/` ou `apud-documentos/historico/` (ver `documentos/LEIA-ME.md`).

## Resolvidas até a 5f-2a (copiadas como estavam em documentos/pendencias.md)

**Resolvidas na 3j-1 (PR #57, 30/11/2026; detalhes em claude/estado-v2-etapa-3-parte-5.md):**
- O tamanho da citação longa na APA em "Todos os iguais" (era também o da tabela, da fonte e nota, dos títulos e do número da página).
- Os comentários "o verificador da versão 2 vai avisar" do modelos/abnt.txt.

**Resolvidas na 3k-2 (PR #61, 30/11/2026; detalhes em claude/estado-v2-etapa-3-parte-6.md):**
- O 404 no console ao abrir a prévia do navegador (era o favicon). **Desde a 0d-1 (PR #76), a prévia tem favicon de verdade** (public/favicon.ico, o do kit).
- "Figura 0.1" antes do primeiro capítulo, com a numeração por capítulo: fica assim (o Word e o LaTeX fazem igual; nenhuma norma trata do caso).
- A ficha catalográfica que não conta repetia o número da página de antes quando o número aparece desde a primeira página contada: agora fica sem número.
- As telas da 3k-1a (papel, impressão, hifenização, numeração em partes, forma do número do título, níveis do sumário, formato da data, numeração das ilustrações) e da 3k-1b (a lista das afiliações com a ligação de cada autor, as linhas do painel, o aviso da afiliação de ninguém).
- Versão sem identificação: as afiliações agora somem junto com os autores (escolha do Francisco).

**Resolvidas na 3l-2 (PR #63, 30/11/2026; detalhes em claude/estado-v2-etapa-3-parte-7.md):**
- O quadro da barra ("No PDF: Tabela · …") e a janelinha diziam "Tabela" num quadro: agora dizem "Quadro", no masculino, também no painel.
- Colunas estreitas quebravam a palavra no editor ("Sema-na"): com larguras escolhidas, a coluna cresce na tela o que a palavra pedir (o PDF segue a porcentagem).
- "Distribuir as colunas" e "Largura automática" estão no botão "Largura" da barra da tabela.
- A nota discreta do quadro na APA (`notaDoQuadro`) aparece no bloco.
- **Defeito achado na 3l-2 e corrigido no mesmo PR:** na ABNT, o quadro sem larguras saía com o título repetido no PDF.

**Resolvida na 3m-1 (PR #64, 30/11/2026; detalhes em claude/estado-v2-etapa-3-parte-8.md):**
- A Abertura recolhida ou aberta, lembrada por trabalho (deixada pela 3j-2): `Documento.aberturaAberta` no .apud versão 18.

**Resolvidas na 3m-2 (PR #65, 30/11/2026; detalhes em claude/estado-v2-etapa-3-parte-8.md):**
- O Ctrl+Alt+0 a 5 de fábrica (AltGr do teclado brasileiro) desligado; o Ctrl+Shift+7 e o 8 de fábrica, que estavam ao contrário da decisão 25, trocados.
- O aviso das exceções "só este" que saem ao mudar o tipo do bloco.
- As quatro perguntas ao Francisco da 3m-2 (menu de estilo do Apud, "Parágrafo" no menu, dica da linha vazia, linha do recuo na janelinha).
- **Defeito achado na 3m-2 e corrigido no mesmo PR:** ao trocar de Lista para Lista em sequência (ou o contrário), o cursor pulava para o fim da lista.

**Resolvidas na 3m-3 (PR #66, 30/11/2026; detalhes em claude/estado-v2-etapa-3-parte-8b-3m-3.md), achadas pelo Francisco no Windows:**
- O Ctrl+Shift+0 (Parágrafo) não funcionava: o Windows engolia o "tecla apertada" e deixava chegar só o "tecla solta". Os atalhos Ctrl+Shift+número agora também agem no "soltar" quando o "apertar" não chega. Confirmado no Windows. O Ctrl+Shift+P também vale como Parágrafo (é o que os menus mostram).
- Não havia como descobrir nem fazer a saída da lista pelo teclado: dica no item vazio, Enter no item vazio vai ao parágrafo que já existe embaixo (sem linha vazia) e Alt+Enter vai ao bloco de baixo.

**Resolvidas na 5a-1 e na 5a-2 (PRs #67 e #68, 01/12/2026; detalhes em claude/estado-v2-etapa-5-parte-1.md):**
- As escolhas que as provas deixaram para a 5a (o antigo item 2 de "Deixado pelas provas"): as aspas tipográficas nos títulos (aceitas), a versão do citeproc-js (o código do GitHub, preso ao commit `56e7ef3`) e o crédito da CPAL na tela de início, com a licença em "Sobre o Apud".
- **Defeito antigo achado na 5a-1 e corrigido na 5a-2 (escolha do Francisco):** na APA, as linhas seguintes da lista de referências saíam com 0,63 cm de recuo, e não com o 1,27 cm do modelo.

**Resolvida na 5a-3 (PR #69, 01/12/2026; detalhes em claude/estado-v2-etapa-5-parte-1.md):**
- A lista única de regras de citação (o antigo item 1 de "Deixado pela 5a-1 e pela 5a-2"): uma lista só, lida pelo valor, com as ligações do CSL no estilo, o MLA e o Chicago pelos valores, as marcas para a 5c e o .apud na versão 19.

**Resolvida na 4a-1 (PR #70, 01/12/2026; detalhes em claude/estado-v2-etapa-4-parte-1.md):**
- Os espaços em pontos e meia linha (o antigo item 4 de "Deixado pela 3m-1", decisão 18): os espaços do modelo e o Espaço entre blocos aceitam "meia linha", "1,5 linha" e "6 pt"; o .apud na versão 20.

**Resolvida na 4a-3 (PRs #72 e #73, 01/12/2026; detalhes em claude/estado-v2-etapa-4-parte-1.md):**
- O estilo importado (o antigo item 3 de "Deixado pela 5a-1 e pela 5a-2"), conferido com estilos reais do Zotero:
  - os dados vão como o Zotero os daria;
  - o recuo da lista segue o estilo ("como no estilo": 1,27 cm se ele pede, nenhum se não pede), e a pessoa pode trocar;
  - a citação no texto vem do processador, e o editor espera o worker para mostrá-la (`Motor.origem` ligado);
  - o estilo e o pai ficam guardados no modelo e no trabalho, com o .apud na versão 22.

**Resolvidas na 4a-4 (PRs #74 e #75, 01/12/2026; detalhes em claude/estado-v2-etapa-4-parte-1.md):**
- O antigo item 3 de "Deixado pela 4a-2": a diferença valor a valor ("o modelo mudou", com as recusadas lembradas no .apud versão 23) e o arquivo para mandar com os modelos de cima que não vêm no Apud (`.apudmodelo` versão 3), mais a logo e os dados da instituição no modelo (.apud versão 24) e importar com conferência.
- Em parte, o item 2 de "Deixado pela 4a-2" (as escolhas guardadas pelo nome do modelo): quando o trabalho percebe que o modelo da pessoa foi renomeado ("o modelo mudou"), as escolhas vão para o nome novo (`trabalhoComModeloNovo`). A 4b-1 já chama isso ao abrir o trabalho quando nada pergunta; a 4b-3 chama ao decidir na janela "o modelo mudou".

**Resolvidas na 0d (PRs #76 e #77, 01/12/2026; detalhes em claude/estado-v2-etapa-0d.md):**
- A marca nova no app (decisão 36): o favo de parágrafo no cabeçalho, o logotipo favo + "apud", os ícones do programa e o favicon do kit v2, e a animação "o favo vira página" (0d-1).
- A abelha na interface (0d-2): o favo se escrevendo nas esperas da Prévia e do PDF, o ponto ao lado do "Salvo" e o favo apagado nas telas vazias, com "reduzir movimento".

**Resolvidas na 4b-1, na 4b-2 e na 4b-3 (PRs #82, #83 e #84, 01/12/2026; detalhes em claude/estado-v2-etapa-4-parte-2.md):**
- 4b-1: a galeria de modelos (duplicar, renomear, apagar), "Salvar como modelo" e o seletor de modelo no cabeçalho; o comando para apagar um `.apudmodelo` (antigo item 2 de "Deixado pela 4a-2").
- 4b-2: as pastas para os trabalhos (decisão 14): pastas reais de um nível em Documentos\Apud, cartões acima da lista, mover pelo ⋯ ou arrastando, renomear e "Desfazer a pasta". O .apud continua na versão 24; o PDF e o Word não mudaram.
- 4b-3: mandar e importar o `.apudmodelo` (janelas "Salvar como" e "Abrir" do Windows e arrastar o arquivo) e a tela "o modelo mudou" (faixa no trabalho, janela com uma linha por mudança e o selo "Modelo novo" no Painel). Nada muda para o PDF nem para o Word.

**Resolvidas na 5c-1 (PR #92, 02/12/2026; detalhes em claude/estado-v2-etapa-5-parte-2.md), por dentro (as telas, na 5c-2):**
- As marcas da 5a-3 (o antigo item 2 de "Deixado pela 5a-3"): "nome completo" e "só o ano" guardados na citação (.apud versão 25), com o nome pelo qual a pessoa é conhecida; o lugar das iniciais na narrativa da ABNT, conferido na NBR 10520:2023 (6.1.5): "O. Barbosa (1958)" (escolha do Francisco); a ordem "pela data" também na lista do abnt.csl; as regras `referências, …` repetidas viraram as `estilo, …` (escolha do Francisco); o aviso "obra sem data" com o nome do modelo; as Escolhas do autor na ordem da lista única.
- As maiúsculas nos títulos (o antigo item 2 de "Deixado pelas provas"): testadas; o citeproc-js só muda a caixa de obras em inglês, e o Apud não diz o idioma. Nenhuma regra nova.
- A lei como "bill" (o antigo item 4 de "Deixado pela 5a-1 e pela 5a-2"): a lei vai sempre como "legislation"; nos estilos do Apud, as duas saem iguais.
- As palavras por cima e o nome curto da revista (o antigo item 3 de "Deixado pela 4a-3"): as palavras acertadas ao jeito do estilo (os dois-pontos, o "acesso" + "em" da UFRGS), medido nos 2.866 estilos do catálogo; `estilo, nome da revista` com o campo novo do cadastro.
- As regras `referências, …` e `estilo, …` (o antigo item 10 de "Deixado pela 4b"): viraram uma só onde eram iguais; a nota nas que só o abnt.csl tem foi feita na 5c-2.
- Também: "sempre com a inicial" (escolha na ABNT), as iniciais iguais (`citação, mesmo sobrenome e iniciais`), a forma da própria lista (fonte, tamanho, alinhamento), a instituição em partes (jurisdição e sigla, decisão 23), a lei dentro de outra obra, o repositório da tese e a janela "o modelo mudou" com só a nota da revisão nova.

**Resolvidas na 5c-2 (PR #93, 02/12/2026; detalhes em claude/estado-v2-etapa-5-parte-2.md), as telas da 5c:**
- A forma do autor na tela: a linha "Como entra no texto" na janelinha da citação e na janela de citar, e `-@silva` no "@" (só o ano); o item 1 de "Para a 5c-2".
- O formulário da referência com o "+" junto do campo: o nome conhecido, a sigla e a jurisdição (a dica da decisão 23 saiu), o nome abreviado da revista, o repositório da tese e a lei publicada dentro de outra obra.
- As regras novas e as notas nas Escolhas do autor e no Editor de modelo ("neste estilo não muda nada", o aviso da ordem "pela data" sem o dia e o mês, a sigla), a forma da lista (fonte, tamanho, alinhamento) no painel, e a `citação, autor na chamada` como escolha na ABNT 23 (ideia 3 da decisão 37).
- **Defeito do motor achado e corrigido (escolha do Francisco):** a regra "autor na chamada: maiúsculas" escrevia o sobrenome em maiúsculas também na frase ("SILVA (2019)"); a NBR 10520:2002 (5) pede só entre parênteses. Nenhum PDF mudou.
- **Defeito antigo achado e corrigido:** editar na janela de citar uma citação com o autor no texto ("nome completo" ou "só o ano") perdia a forma ao salvar.
- **Defeito achado e corrigido:** o atalho "fonte e tamanho" do painel, aberto na Lista de referências da APA, mudava o Texto em vez da lista.

**Resolvidas na 5d (PRs #94, #95, #96 e #97, 02/12/2026; detalhes em claude/estado-v2-etapa-5-parte-3.md):**
- **5d-1a (as citações, por dentro):** o texto livre antes e depois da obra (ideia 31), a obra original do apud como obra cadastrada e a escolha de pô-la na lista (ideia 24) e a citação escrita à mão (decisão 6); o .apud na versão 26.
- **5d-1b (a lista, por dentro):** as obras que entram na lista sem citação ("nas referências" e "consultada", numa lista separada; ideia 32), a lista ao fim de cada capítulo (ideia 24), a referência escrita à mão e movida (decisões 6 e 15); o .apud na versão 27 e o `.apudmodelo` na versão 6.
- **5d-2 (as telas):** o "+ texto antes e depois" e o "Escrever à mão" na citação, a obra original cadastrada na janela de citar, a lista como texto no bloco (clicar abre a janelinha da referência: escrever à mão, mover, voltar ao automático), as marcas na gaveta e no formulário, as linhas `listas` e `título das obras consultadas` no painel, "Inserir as listas que faltam" e os avisos por capítulo.
- **Defeito achado e corrigido na 5d-2:** o trabalho não guardava `Documento.obrasSemCitacao` ao salvar (a 5d-1b só cuidou do arquivo).
- **5d-3 (a ordem das referências; pedido do Francisco depois da 5d-2):** mover uma referência não mudava as letras 2025a e 2025b, e a lista podia sair com "2025b" antes de "2025a". Agora a ordem é a regra Lista de referências › `ordem` (como o estilo manda, alfabética, pelo ano), o mesmo autor e ano segue sempre as letras, só a referência escrita à mão se move (e entra no lugar pelo próprio texto), e há o aviso "letra do ano". O .apud na versão 28 e o `.apudmodelo` na versão 7. Também fecha, em qualquer estilo, o antigo item 9 da 5c (a ABNT "pela data" e a ordem da lista).

**Resolvidas na 5e (PRs #98, #99, #101, #102 e #103, 02/12/2026; detalhes em claude/estado-v2-etapa-5e-5.md, que tem o índice dos registros de cada parte):**
- **5e-1 e 5e-2 (a biblioteca da pessoa):** um arquivo só (`Documentos\Apud\Biblioteca.apudbiblioteca`), as obras ligadas pelo código (.apud na versão 29), a gaveta com as abas "Neste trabalho" e "Biblioteca" e a pergunta "as obras mudaram" (ideia 5; o antigo item 10 de "Deixado pela 5d").
- **5e-3 (o formulário de fonte e o cartão da citação):** a referência pronta no pé do formulário, o sinal dos campos vazios (faixa âmbar), a dica "Este modelo não mostra este dado" e o cartão pequeno ao passar o mouse na citação (ideias 6, 7 e 33).
- **5e-4 (a gaveta e o formulário):** "+ Capítulo" no livro, a ordem da gaveta, o "2020a" na gaveta, "Hoje" na data de acesso (decisão 21), "Passar para minúsculas", o nome abreviado da revista pelo DOI e as obras mais citadas primeiro no "@".
- **5e-5 (a biblioteca na tela inicial e a fonte da ilustração):** a aba Biblioteca no Painel e "Fonte da obra…" na figura e na tabela (ideia 27).

**Resolvidos nos PRs #104 e #105 (03/12/2026):**
- **PR #104 (apagar um modelo que serve de base; claude/estado-v2-apagar-modelo-base.md):** apagar um modelo de que outros dependem (o de baixo passa a valer sozinho, com o mesmo PDF), o modelo feito a partir do Em branco que não abria no Editor de modelo e o "Criar e editar" da janela "Novo modelo" (as notas de 03/12 de claude/v2-notas-do-francisco-02-12.md).
- **PR #105 (o colar dentro de tabela; feito noutra conversa, conferido no `main` em 05/12/2026: merge em 03/12/2026, commit 38ec8ef, "Corrige o colar dentro de tabela: texto com Tab não vira planilha"):** texto comum com tabulações e quebras de linha (o recuo de um parágrafo do Word, "1.<Tab>item") era tratado como planilha: o texto ia para a coluna do lado e a célula do cursor era sobrescrita. Agora só vale como planilha o que traz uma `<table>` no HTML copiado (Excel, Calc, Word, Google Docs); sem isso, o texto entra inteiro na célula do cursor, e vários parágrafos viram uma linha só, porque a célula tem um parágrafo só. Mexeu em src/editor/extensoes.ts e ilustracoes.ts, com um teste novo. Nada muda no .apud, no PDF nem no Word.

**Resolvidas na 5f-1b-2 (05/12/2026; detalhes em documentos/estado/5f-1b-2.md):**
- **Os outros oito tipos novos** (o item 2 de "Deixado pela 5f-1b-1"), com os casos e os papéis. O .apud na versão 32, a biblioteca na 4. Os 14 tipos do grupo A estão feitos por dentro.

**Resolvidas na 5f-1b-1 (05/12/2026; detalhes em documentos/estado/5f-1b-1.md):**
- **Seis dos 14 tipos novos** (o antigo item 2 de "Deixado pela 5f-1a"): a jurisprudência, a norma técnica, a patente, o verbete, o documento de arquivo e a referência genérica (também a referência à mão sem obra), com os papéis da patente. O .apud na versão 31, a biblioteca na 3.
- **A chamada da ABNT da obra sem autor de título de uma palavra** saía com a supressão "[...]" sem nada suprimido ("(Política [...], 1998)"); agora, "(Política, 1998)". Nenhum PDF de antes mudou.

**Resolvidas na 5f-1a (PR #106, 05/12/2026; detalhes em documentos/estado/5f-1a.md):**
- **As duas pendências da 5e-4** (o antigo item 2 de "Deixado pela 5e"), por dentro: a marca "fora da lista" (`Documento.foraDaLista`; fora das letras 2020a e 2020b, escolha do Francisco) e o autor do livro no capítulo sem "(org.)" (`publicacao.autores`, o `container-author`; o abnt.csl aprendeu). As telas são da 5f-4.
- **Os campos e os papéis novos** (ideias 29, 30 e 34): o tradutor e o ilustrador, a obra original, ISBN, ISSN, idioma, resumo, volume, número de volumes e de páginas, a coleção do livro, a chave legível e o `semForma`; a regra "citação, data da obra original" ("(Freud, 1930/2011)" na APA). O .apud na versão 30, a biblioteca na 2.
- **Dois acertos no apa.csl, achados na 5f-1a:** o volume do livro saía "(V. 2)", e agora sai "(Vol. 2)" (APA 7, 9.20); a obra original saía "(Trabalho original publicado 1930)", sem o "em", e agora sai "(Trabalho original publicado em 1930)". Nenhum PDF de antes mudou (nenhuma obra tinha esses dados).

**Resolvidas na 5f-2a (05/12/2026; detalhes em documentos/estado/5f-2a.md):**
- **O teste instável** src/modelos/soltar.test.ts ("o PDF do modelo de baixo sai igual, byte a byte"), que falhava de vez em quando também no GitHub: o Typst põe a hora da compilação no PDF, e dois PDFs feitos um depois do outro saíam diferentes quando o relógio virava o segundo entre eles (conferido: o mesmo PDF, com um segundo de intervalo, sai diferente; com a hora fixa, igual). O teste passa a hora fixa.

## Arrumação dos documentos (copiada como estava)
**Feita em 30/11/2026, depois das provas:**
- claude/v2-decisoes.md:
  - o topo aponta para o plano (hoje documentos/plano-v2.md);
  - entraram as cópias curtas das decisões 24, 25, 32 e 33;
  - a Decisão 7 foi anotada;
  - a "Ordem de construção" virou o registro das partes feitas, e o que vinha depois, o "Marco da v2" e a "v2.1" passam a apontar para o plano;
  - a 3i entrou em "Em aberto" e em "A testar no Windows";
- claude/estado-v2-etapa-3.md, claude/estado-v2-etapa-3-parte-3.md e claude/plano-v2-etapa-3.md;
- claude/v2-identidade-visual.md e claude/v2-prototipo-guia.md;
- o mapa em claude/instrucoes-de-trabalho.md.

**Feitas de 30/11 a 01/12/2026, depois de cada parte (3j-2 a 4b):** o mapa das instruções, o estado da parte, o item da ordem e as escolhas do Francisco no plano, esta lista e o prompt da parte seguinte.

**Feita em 02/12/2026, depois da 5c-1:** claude/estado-v2-etapa-5-parte-2.md (novo, com as escolhas do Francisco para a 5c), o mapa das instruções (próximo passo: 5c-2), o item 10 da ordem e as escolhas do Francisco no plano, esta lista e o prompt claude/prompt-v2-etapa-5c-2.md.

**Feita em 02/12/2026, depois da 5c-2:** claude/estado-v2-etapa-5-parte-2.md (a seção da 5c-2), o mapa das instruções (próximo passo: 5d), o item 10 da ordem no plano, esta lista, a ideia 3 marcada como feita em claude/v2-ideias-do-fastformat.md e o prompt claude/prompt-v2-etapa-5d.md.

**Feita em 02/12/2026, depois da 5d-2 (a 5d inteira):** claude/estado-v2-etapa-5-parte-3.md (a seção da 5d-2), o mapa das instruções (a 5d feita; próximo passo: 5e), o item 11 da ordem e as escolhas do Francisco da 5d no plano, esta lista ("Resolvidas na 5d" e "Deixado pela 5d"), as ideias 24, 31 e 32 marcadas como feitas em claude/v2-ideias-do-fastformat.md e o prompt claude/prompt-v2-etapa-5e.md.

**Feita em 02/12/2026, depois da 5d-3 (a ordem das referências):** claude/estado-v2-etapa-5-parte-3.md (as escolhas e a seção da 5d-3, os merges dos PRs #96 e #97), a decisão 15, o item 11 da ordem e as escolhas do Francisco no plano, esta lista, o mapa das instruções e os números do prompt da 5e.

**Feita em 05/12/2026, o serviço de documentos da 5f (claude/prompt-v2-servico-de-documentos-5f.md; só documentos, nenhum código mudou):**
- **a 5e feita** no plano (o item 12 e as duas pendências da 5e-4 no item 13), nesta lista ("Resolvidas na 5e" e "Deixado pela 5e") e nas ideias 5, 6, 7, 27, 33 (o sinal) e a lista da 8 de claude/v2-ideias-do-fastformat.md;
- **o PR #104** no plano, nesta lista ("Deixado pelo PR #104", com o "A conferir no Windows") e em claude/v2-notas-do-francisco-02-12.md; **o PR #105** conferido no `main` (commit 38ec8ef) e registrado aqui;
- **a decisão 38** (o manual da Univali) no plano, e cada item na parte dele (5f, 3n-1, 3n-2 e 3n-4);
- **as escolhas do Francisco para a 5f (05/12/2026)** no plano (item 13) e no começo de claude/prompt-v2-etapa-5f.md, e a pergunta da seção 7 de claude/v2-tipos-de-obra-5f.md respondida;
- as instruções de trabalho: o aviso de documentos atrasados tirado, os documentos novos no mapa e o próximo passo, a 5f-1 (Opus).

**O jeito novo (05/12/2026, escolha do Francisco depois do teste na 5f-1a):** o plano e esta lista moram no repositório, e cada PR atualiza, no mesmo PR do código, o estado da parte (`documentos/estado/`), a linha do plano e esta lista. No Projeto do Claude fica a porta de entrada (claude/instrucoes-de-trabalho.md) e os documentos de consulta e históricos; o serviço de documentos separado deixa de existir.

**Fica, se o Francisco quiser:** pôr no começo de cada documento histórico (a lista está em claude/instrucoes-de-trabalho.md) a linha "Histórico: registra o que foi feito e não orienta mais o trabalho". Até lá, o mapa das instruções basta.

## Tirados dos "Deixado por…" na arrumação de 05/12/2026 (conferidos no código, main em 8456e8f)
Itens que estavam entre as abertas, mas já tinham sido feitos, ou que só diziam "nada novo".

- **Da 5f-1a, item 3 (para a 5f-2), da 5f-1b-1, item 3, e da 5f-1b-2, item 2:** levar e trazer com `paraCslJson`, `chavesLegiveis`, o nome conhecido, o relator, os papéis da patente, o canal do vídeo e o texto da referência genérica. **Feito na 5f-2a:** o que o CSL-JSON não tem vai inteiro no campo `apud` e volta da cópia (src/trazer/csl-json.ts, `soDoApud`).
- **Da 5f-1a, item 4 (para a 5f-3):** a obra do bloco "Referência da obra" fora das letras 2020a e 2020b. **Feito na 5f-3a.**
- **Dos itens marcados como feitos** (riscados) da 5f-2a (1 e 2), da 5f-1b-2 (4 e 5), da 5f-1b-1 (2 e 5), da 5f-1a (2), da 5e (2 e 6: os 14 tipos entraram na 5f-1b), da 5d (10), da 5c-2 (3 e 4: o sinal dos vazios na 5e-3; o "+" serve aos campos da 5f), da 5c-1 (2), da 4b (9, a parte das peças; 10), da provas (2 e 3: a licença da citation-js, MIT, e o que ela cobre, medido na 5f-2b), da 5a-1 e 5a-2 (1, 3 e 4), da 5a-3 (2), da 4a-1 (2, feito na 4b-5), da 4a-2 (2, o apagar e o seletor; 3), da 4a-3 (2, o catálogo e as notas da chamada), da 4a-4 (2), da 0d (2), da 3m-1 (1) e da 3m-2 (1).
- **Da 4a-3, item 2, "o 'como no estilo' do recuo da lista no painel: nenhum botão acende":** feito na 4b-5. A linha virou uma lista com "como no estilo" (`valoresComuns`, src/editor/painel-controles.ts).
- **Da 4a-1, item 2, e da 4b, item 8 (o espaço entre as referências e o "Personalizar…" no Editor de modelo):** o Editor de modelo usa o mesmo painel do trabalho (`TelaDoTrabalho` dentro de src/telas/EditorDeModelo.tsx), com a mesma lista (`ListaComPersonalizar`).
- **Da 0d, item 1, os ícones:** conferidos no Windows pelo Francisco em 01/12/2026 (o ícone velho na barra era o cache do Windows).
- **Da 5f-2c, item 2:** a busca pelo DOI passou a usar `pedirJson`; nada mudou para a pessoa.
- **"Fica, se o Francisco quiser: pôr no começo de cada documento histórico a linha 'Histórico…'":** feito de outro jeito na arrumação de 05/12/2026. Os históricos estão em `apud-documentos/historico/`, com um LEIA-ME.
- **"Para a 6 (Word): nada novo"**, que estava em vários "Deixado por…" (5f-1a, 5f-1b-1, 5f-1b-2, PR #104, 5e, 5c-2, 5a-3, 4b, 4a-2, 0d, 3l-2, 3m-2 e 3m-3): não era pendência e saiu da lista aberta.

## Resolvida em 05/12/2026, na arrumação dos documentos (repositório público)
- **A licença do próprio Apud** (deixada pelas provas, 30/11/2026): MIT, escolha do Francisco em 05/12/2026. O arquivo `LICENSE` e o campo `license` no package.json e nos dois Cargo.toml. Todas as dependências são compatíveis com ela; o citeproc-js continua pela CPAL, como escolhido em 30/11/2026, e o crédito na tela de início cumpre o que ela pede.

## Resolvidas na 5f-4a, o formulário (05/12/2026)
- **Os 24 tipos na escolha do tipo** (5f-1b-1 e 5f-1b-2): os seis mais usados em botões e o "Mais tipos…" com os 24 por grupos. Os campos sem tela: as datas do julgamento e do depósito, os papéis (patente, filme, música e podcast, entrevista, carta e e-mail), o caso do tipo (verbete, filme e vídeo, música ou podcast, entrevista, carta ou e-mail, programa ou conjunto de dados) e o texto da referência genérica com itálico e negrito.
- **Os campos novos no formulário** (5f-1a): o tradutor e o ilustrador, a obra original, o ISBN, o ISSN, o idioma, o resumo, o volume, o número de volumes, o número de páginas, a coleção e o número, pelo "+".
- **O "autor do livro" no capítulo** (e no verbete), e o "+ Capítulo" de um livro de autores levando os nomes (5f-1a).
- **A troca da chave legível** (5f-1a): o campo "Chave para outros programas", com o erro e a sugestão quando outra obra já usa a chave.
- **Os dados de descrição no pé "Como fica na lista" e na dica "quem usa cada campo"** (5e-3): os campos novos entram nas contas.
- **O formulário guarda o que não mostra** (item do "Ver no uso" da 5f-1a): reescrito; só o DOI, o `semForma` e o que o tipo não usa continuam sem tela.

## Resolvidas na 5f-4b, trazer, levar e a marca "fora da lista" (06/12/2026)
- **A tela de trazer** (5f-2a): o botão "Trazer…" na gaveta e na Biblioteca do Painel (também dá para arrastar o arquivo), a lista para conferir com uma caixinha em cada obra, "já está na biblioteca" nas repetidas (desmarcadas; marcar é "trazer assim mesmo"), "O que não coube" em cada obra com perdas, "Conferir" abrindo o formulário. **A de levar:** o "Levar…" com CSL-JSON ("não perde nada"), BibTeX e RIS, e a janela "Salvar como".
- **A citation-js só quando a pessoa traz ou leva** (5f-2b): import dinâmico (`src/trazer/arquivo.ts`); `citation-js` e `moo` entraram na janela "Sobre o Apud".
- **A marca "fora da lista" na gaveta** (5f-1a): na linha da obra citada e no formulário dela (a janelinha da citação ficou para a 5f-4c).
- **"Em 1 bloco" na gaveta** (5f-3b): a obra que só está num bloco "Referência da obra" diz "em 1 bloco" (e "citada 2 vezes · em 1 bloco" quando há os dois).
- **O "origemDoi" do formulário** (5f-4a): o formulário aberto por um arquivo diz "Esta obra veio do arquivo …" (`origemDoArquivo`); o texto do Crossref ficou como estava.

## Resolvidas na 5f-4c, buscar e colar (06/12/2026)
- **A marca "fora da lista" na janelinha da citação** (5f-4b): `JanelinhaDaCitacao` mostra "tirar da lista de referências" / "fora da lista" + "pôr na lista" em cada obra citada (props `foraDaLista` e `aoForaDaLista`, levadas pelo `Editor.tsx`).
- **As telas de buscar pelo ISBN e pelo título** (5f-2c): um campo só, "Buscar por DOI, ISBN ou título" (`oQueFoiColado` decide), na gaveta e na Biblioteca do Painel; a lista do título com "já está no trabalho" e "já está na biblioteca"; o formulário diz a origem certa (Crossref, BrasilAPI, Open Library).
- **O "colar no @"** (5f-2c): o DOI ou o ISBN colado no "@" abre a janelinha com a referência pronta ("Conferir no formulário" ou "Citar").
- **A dica "Este modelo não mostra este dado" para o que não é texto** (5f-4a): os papéis, a obra original, as datas do julgamento e do depósito e o caso do tipo são sondados pelo estilo (`camposQueOModeloMostra`).
- **A conferência no Windows da BrasilAPI e da Open Library** continua aberta (grupo da 5f-5 em `pendencias.md`).

## Resolvidas na 5f-5a, arrastar o PDF (06/12/2026)
- **Arrastar o PDF** (5f-5, pedido do Francisco): um PDF solto na gaveta ou no Painel, ou escolhido em "Trazer…", abre o formulário preenchido pelo DOI (ou ISBN) achado nele, ou a busca por título já preenchida; vários PDFs abrem a lista de "Trazer…" com os achados marcados e os não achados à parte.
- **A janela "Abrir" também mostra .pdf** e aceita vários arquivos (`escolher_obras` agora devolve os arquivos em bytes, `src/trazer/arquivos-soltos.ts`).
- **A espera que nunca aparecia no modo de desenvolvimento** (descoberta na 5f-5a): `criarEspera.parar` não zerava `ativa`, e o React, que monta duas vezes em desenvolvimento, deixava o carregando sem aparecer. No programa instalado não acontecia.

## Resolvidas na 5f-5b, cadastrar pelo endereço (06/12/2026)
- **Cadastrar pelo endereço (URL)** (5f-5, pedido do uso): o endereço colado no campo único da gaveta e da Biblioteca do Painel, e no "@", lê o título, o autor, a data e o site da página (`citation_*`, Dublin Core, JSON-LD, Open Graph e `<title>`, nessa ordem) e abre o formulário para conferir; o DOI da página vai ao Crossref e o ISBN, à busca do ISBN. A leitura da página é a caixa de Rust `apud-leitor` (src-tauri/leitor).
- **A BrasilAPI e a Open Library pelo lado do Rust** (5f-4c): `pedirJson` passa pelo Rust no programa instalado (e por `fetch` no navegador). Falta só o Francisco conferir no Windows (grupo "A conferir no Windows").
- **A parte do programa (Rust) que ninguém compilava** (5f-5a, `escolher_obras`): o programa inteiro foi compilado aqui (`cargo check`) depois de instalar as bibliotecas gráficas do Linux.
- **O "Cancelar" do formulário de um PDF reabria o formulário** (achado pelo Francisco no Windows, 5f-5a): a busca pronta que o PDF deixa agora vale uma vez só (`useBuscaInicial`).
- **O "Cancelar" durante uma busca a recomeçava** (5f-4c, achado na 5f-5b): o botão Cancelar e o Buscar eram o mesmo elemento da tela; agora são dois.
- **A conferência da leitura do PDF no Windows** (5f-5a): o Francisco conferiu; o único defeito foi o do Cancelar. Restam o PDF escaneado, o com senha e a janela "Abrir" com vários arquivos (grupo "A conferir no Windows").

## Resolvidas na 5g-2, o nome completo na citação (06/12/2026)
- **Na APA, o órgão de governo com subordinação entrava com todos os níveis** (5g-1): agora o autor é o órgão mais específico, "(Secretaria de Atenção à Saúde, 2014)", e os de cima vão como editora na lista (APA 7, 9.11), pelos valores novos "só a entidade mais específica" e "a mais específica como autor, as de cima como editora" nas regras de entidade subordinada. A editora do cadastro, quando preenchida, continua valendo. O caso `instituicao-subordinada` da conferência mostra a forma nova.
- **As notas do Francisco de 02/12 sobre o nome completo** (5g): o reconhecedor acha "Juliana Pavan (2025)"; o "@" chega ao nome completo digitando (Shift+Enter); com o nome conhecido cadastrado, a linha "Como entra no texto" tem as duas formas.

## Resolvidas na 5g-3, achar a lei pelo número (06/12/2026)
- **A nota do Francisco de 02/12 sobre citar a lei pelo nome** (5g), na forma da decisão de 06/12/2026, à noite (plano-v2, item da 5g): o nome da lei continua texto da pessoa; o "@" acha a lei, a decisão e a norma pelo número, com ou sem o ponto; e "Lei nº 13.840 [...] (Brasil, 2019)" escrito à mão sublinha a chamada da lei certa, mesmo com outra lei de Brasil 2019 cadastrada. A forma "pelo nome" foi feita e descartada antes do merge.

## Resolvidas na 14a-1, a ABNT numérica (07/12/2026)
- **A obra "fora da lista" num estilo numérico** (5f-1a, pendência 1 dos Sistemas): na ABNT numérica, ela sai no autor e data do Apud, depois dos números e dentro dos mesmos sinais, "(1; Brasil, 1988)"; sozinha, como antes. Num estilo de revista numérico, o resto vai na 14a-2.
- **A citação sobrescrita** (4a-3, pendência 2 dos Sistemas): na ABNT numérica, a forma de verdade, entre parênteses, entre colchetes ou sobrescrita, com a lista na ordem dos números. No sobrescrito, sobem o número e o localizador; o que é do Apud fica na linha. Num estilo de revista, o resto vai na 14a-2; os estilos de notas, na 14d.
- **A regra `ordem` "pela ordem em que aparecem no texto" e o número como jeito de separar o mesmo autor e ano** (5d-3, pendência 3 dos Sistemas): os dois valores entraram ("pela ordem em que aparecem no texto" e "pelo número"). No numérico, o motor já põe a lista na ordem dos números e tira as letras 2020a.
- **A conferência ABNT ↔ APA ganha os casos do numérico** (5g-1, parte da pendência 5): a ABNT numérica nas três formas, um caso novo e o arrastar. As notas ficam para a 14d.

## Resolvidas na 14a-2, o Vancouver e o IEEE como estilos prontos (07/12/2026)
- **O processador num estilo de revista numérico** (14a-1, o resto das pendências 1 e 2 dos Sistemas):
  - a obra "fora da lista" numa chamada mista sumia: agora sai no autor e data do Apud, dentro dos sinais do estilo, "(1; Garcia, 2015)", ou depois deles quando cada obra tem os seus, "[1], [2] (Garcia, 2015)";
  - a lista por capítulo recomeçava os números: agora segue a numeração do trabalho, e a obra repetida repete o número;
  - a ordem "alfabética" embaralhava os números: num estilo numérico, a lista vai na ordem dos números;
  - o que é do Apud no sobrescrito: o texto livre depois e a obra fora da lista ficam na linha, entre parênteses, "¹ (grifo nosso; Garcia, 2015)", como na ABNT numérica.
- **Os estilos prontos** (decisão 16 e item 14 do plano): o Vancouver (`vancouver-nlm.csl`, com o pai) e o IEEE em `modelos/estilos/`, guardados no modelo e no .apud como um estilo importado. A escolha pela tela fica na 14b.
- **A velocidade num estilo importado** (item 14 do plano, "só as que mudaram"): o processador refaz só a citação que mudou.
- **A conferência ABNT ↔ APA ganha os estilos prontos** (5g-1): a ABNT com o Vancouver e com o IEEE, a volta e o arrastar.
- **A obra com a data provável ganhava o aviso de "obra sem data" num estilo importado** (achado na conferência da 14a-2).

## Resolvidas na 14b-1, a referência escrita à mão num estilo numérico de revista (07/12/2026)
- **A referência escrita à mão num estilo importado numérico perdia o número** (14a-2, pendência 2 dos Sistemas): no Vancouver, no IEEE e num estilo importado que numera a lista na margem, o número fica na frente do texto da pessoa e acompanha a renumeração, como na ABNT numérica. A janelinha mostra e guarda o texto sem o número. Os trabalhos salvos com o número preso no texto o perdem ao abrir (.apud na versão 36).

## Resolvidas na 14b-2, o numérico nas telas (07/12/2026)
- **Escolher o Vancouver e o IEEE pela tela** (14a-2): a lista "Como citar" nas Escolhas do autor, no Editor de modelo e na janela "Novo modelo".
- **"Número da citação" aparecia mesmo no autor e data** (14a-1): só aparece no numérico do Apud (nas Escolhas do autor e no Editor de modelo, também o número na lista).
- **A chamada sobrescrita mostrava um espaço antes do número no editor** (14a-1): cola na palavra, como no PDF.
- **O aviso "a-mao-mudou" escrevia o sobrescrito como texto simples** (14a-1): mostra algarismos sobrescritos ("¹, p. ⁴").
- **A janelinha da referência à mão no numérico** (14a-1 e 14b-1): conferida a tela inteira, na ABNT numérica e num estilo de revista.
- **O cartão da citação no numérico** (5e-3): confere a obra e mostra o número, quando a citação é de uma obra só.

## Resolvidas na correção da ordem das citações dentro da tabela, antes da 14c (07/12/2026)
- **Dentro de uma tabela, a primeira vez saía num lugar no editor e noutro no PDF** (achado na preparação da 14c): o PDF montava as citações na ordem título, fonte, nota, células, e passou a seguir a do editor (título, células, fonte, nota). A sigla na primeira citação e todos os autores na primeira vez saem no mesmo lugar nos dois (documentos/estado/14c-ordem-na-tabela.md).
- **A medida da primeira coluna juntada usava a forma curta da citação** (achado junto): a coluna era medida com uma segunda montagem da citação; agora usa o mesmo texto da célula desenhada.

## Resolvidas na 14c, a citação dentro da nota de rodapé (07/12/2026)
- **A nota de rodapé só aceitava texto** (5g-1, pendência 1 dos Sistemas): a nota aceita a citação e a referência cruzada, contadas no ponto do número da nota; a janela da nota cita como o texto ("@", o reconhecimento com o Tab, o "#" e o "Citar @").
- **A conferência ABNT ↔ APA ganhou o caso da citação na nota** (5g-1): na ABNT, na APA, nas três numéricas, no Vancouver e no IEEE.

## Resolvidas na 14d-1, o sistema de notas da ABNT (07/12/2026)
- **A obra original do apud numa nota de rodapé** (5d, pendência 1 dos Sistemas): a regra "Obra original da citação de citação" ganhou "a obra original em nota de rodapé", no autor e data e nas notas (no numérico, a nota não sai). O padrão continua "só a obra consultada".
- **O aviso das notas no numérico** (14a-1): revisto junto com o sistema de notas, fica, porque ali a norma diz "não deve" (decisão registrada no item 14 do plano).
- **A conferência ABNT ↔ APA ganha os casos das notas** (5g-1): a ABNT em notas em todos os casos, as outras formas das notas seguintes e a obra original em nota, com oito casos novos e a ida e volta.
- **As notas entram na lista "Como citar"** (14b-2): "Notas (ABNT)" já aparece nas Escolhas do autor, no Editor de modelo e no "Novo modelo" (escolha do Francisco, 07/12/2026); o acabamento das telas ficou para a 14e.

## Resolvidas na 14d-2, as expressões latinas, a numeração e o lugar das notas (07/12/2026)
- **A numeração das notas de rodapé contínua, a cada capítulo ou a cada página** (decisão 37, ideia 23, no plano dos Sistemas): "Numeração das notas" ganhou efeito, e "Lugar das notas" põe as notas no pé da página, no fim de cada capítulo ou no fim do trabalho.
- **As expressões latinas que o estilo não tiver** (item 14 do plano, "Notas"): Ibid., Id., op. cit. e loc. cit., só na mesma página da nota a que se referem, por cima da forma das notas seguintes. passim, Cf. e et seq. continuam com a pessoa (a 14e, na janela da citação).

## Resolvidas na 14d-3, os estilos de notas importados (07/12/2026)
- **Os estilos de notas, que o Apud recusava ao importar** (4a-3, pendência 1 dos Sistemas): o estilo CSL de notas entra pela importação, pelo catálogo do Zotero e pela janela "Novo modelo". Com ele, cada citação vira uma nota, numa numeração só com as da pessoa, e o processador escreve o conteúdo (documentos/estado/14d-3.md).

## Resolvidas na 14e, as notas nas telas (07/12/2026)
- **O acabamento de "Notas (ABNT)" na lista "Como citar"** (14d-1): conferido nas Escolhas do autor, no Editor de modelo e na janela "Novo modelo", com testes da lista e da gravação nas três.
- **As linhas das notas nas Escolhas do autor** (14d-1 e 14d-2): o grupo "Notas", com a forma das seguintes, o autor da nota curta, as expressões latinas, o destaque, a numeração, o lugar e o título das notas de fim. O mesmo grupo no Editor de modelo.
- **passim, Cf. e et seq. na janela da citação** (14d-2): três botões ao lado da página de cada obra, só nas notas.
- **A prévia da janela mostrava a forma curta numa obra já citada** (14d-1): a prévia monta a citação no lugar dela no texto, e mostra a nota da vez.
- **A citação escrita à mão no sistema de notas dava o aviso "a-mao-mudou" logo** (14d-1): o aviso só aparece quando a nota que o Apud montaria muda depois.
- **Sem o bloco da lista, o editor mostrava a nota curta** (14d-1): o editor mostra a nota completa.

## Resolvidas na 3n-1a, a página por dentro (07/12/2026)
- **A ficha catalográfica em frente e verso** (decisão 38, "A conferir"; 3k-2): fora da contagem, ela punha número par em toda página da frente dali em diante. Em frente e verso, a ficha passou a contar (NBR 14724:2024); o "contada: não" vale só na impressão só de frente (documentos/estado/3n-1a.md).
- **A ficha de página inteira usava sempre 21 × 29,7 cm e a margem da frente** (achado junto): segue o papel do modelo e, em frente e verso, a margem do verso.
- **A numeração das linhas, o título da seção no cabeçalho, a imagem de fundo e o texto em duas colunas** (decisão 37, ideias 4, 21, 25 e 36), por dentro; as telas de verdade ficam na 3n-4b.

## Resolvidas na 3n-1b, a Abertura por dentro (07/12/2026)
- **O texto logo depois do resumo no artigo em ABNT** (achado na 3n-1a; pendência 5 do grupo 3n): a regra nova "texto em página nova" da Abertura, "menos em artigo" na ABNT (NBR 6022:2018, ajustável). No artigo, o texto começa na página do resumo; no trabalho acadêmico, continua numa página nova (documentos/estado/3n-1b.md).
- **A capa e a folha de rosto em PDF, a posição da dedicatória e da epígrafe, a epígrafe no texto, a página em branco e a folha que separa os apêndices e os anexos** (decisão 37, ideias 2, 17 e 22; decisão 38, item 8), por dentro; as telas de verdade ficam na 3n-4b.
- **A folha de aprovação da faculdade, o subtítulo na linha de baixo, a banca em outras disposições e o artigo em ABNT** (decisão 38, itens 2, 3, 6 e 9).

## Resolvidas na 3n-4b, as telas da 3n-1 (08/12/2026)
- **Os botões da 3n-1a** (pendência 5 do grupo 3n): "Ocupar as duas colunas" na figura e na tabela (só quando o modelo tem duas colunas) e o lugar de verdade da imagem de fundo, a seção "Fundo da página" no Editor de modelo (documentos/estado/3n-4b.md).
- **As telas da 3n-1b** (pendência 6 do grupo 3n): a página em branco no texto (Inserir e "/", com "mostrar o número" e "não contar"); a página em branco da Abertura em qualquer lugar e mais de uma; a epígrafe no texto, escrita no próprio lugar; o lugar do PDF pronto (a mesma forma da ficha); e os dados do artigo numa seção própria nas Configurações. A miniatura do PDF ficou para depois.
- **O caminho curto até as regras da 3n-1:** a "folha que separa" no ⚙ do apêndice e do anexo, e o subtítulo, a cidade antes da data, a função e a instituição da banca no ⚙ das peças da Univali.

## Resolvidas na 3n-2a, as ilustrações e as listas por dentro (08/12/2026)
- **A identificação em cima ou embaixo e o alinhamento dela e o da fonte** (decisão 37, ideia 18), por dentro: três regras em Ilustrações, separadas na figura e na tabela, com "só esta"; as telas de verdade ficam na 3n-4c.
- **Os nomes das ilustrações vindos do modelo e as listas por espécie** (decisão 38, item 5, e ideia 19): a espécie da figura virou texto, cada espécie tem a sua contagem, a ABNT lista as doze espécies da NBR 14724:2024, 5.8, e a Abertura aceita uma lista para cada espécie. Trocar o nome da primeira espécie no modelo não renomeia mais as figuras que guardam a espécie.

## Resolvidas na 3n-2b, o sumário, o índice, o apêndice e os separadores (08/12/2026)
- **O nome "travessão" escrevia a meia-risca** (achado na conferência do item 4 da decisão 38): "travessão" passou a escrever — em todos os separadores, e entrou a "meia-risca" (–). A ABNT usa o travessão no apêndice e no anexo (NBR 14724:2024, 4.2.3.3) e a meia-risca nas ilustrações, na banca e no glossário; os outros modelos e as cópias dos .apud antigos saem com o mesmo PDF (decisão A do Francisco).
- **A maiúscula no título do apêndice e do anexo** (decisão 38, item 4): conferida na NBR 14724:2024 (o título todo em maiúsculas) e com a regra nova "maiúsculas: no título todo | só no rótulo".
- **O sumário com estilo e recuo próprios** (decisão 37, ideia 20): o destaque de cada nível e as entradas recuadas por nível, por dentro; os botões do destaque ficam na 3n-4c.
- **O índice remissivo** (decisão 37, ideia 35; NBR 6034:2004): a marca do termo no texto e o bloco do índice depois do texto, com os assuntos e os nomes, os subcabeçalhos, o "ver", o "ver também" e as páginas que mudam sozinhas, por dentro; as telas ficam na 3n-4c.

## Resolvidas na correção do "como no texto" no recuo dos parágrafos seguintes, entre a 3n-2b e a 3n-2c (08/12/2026)
- **O "como no texto" no recuo dos parágrafos seguintes da citação longa quebrava o PDF e o Word** (achado na 3n-2c, ao mostrar a linha no Painel): a herança procurava no Texto a mesma regra, que ele não tem; agora segue o recuo da primeira linha do Texto, no modelo, nas escolhas do trabalho e no "só esta".

## Resolvidas na 3n-2c, o texto por dentro (08/12/2026)
- **O tamanho dos títulos por nível** (decisão 37, ideia 16; pendência 2 do grupo 3n): o conversor escreve o tamanho de cada nível só quando ele é diferente, com "só este" no título; o título dos níveis 4 e 5 da APA, que corre no parágrafo, também. A linha "Tamanho" de cada nível entrou no Painel.
- **O espaço antes e depois do parágrafo** (decisão 37, ideia 15; pendência 1 do grupo 3n): o conversor lê o espaço do Texto nos parágrafos (somados entre dois parágrafos, como no Word), com "só este" no parágrafo; o Em branco escreve o espaço da citação longa e das palavras-chave, e a cópia dos .apud antigos fica como era. As duas linhas entraram no Painel do parágrafo.
- **O recuo "sob o texto da alínea" na sub-lista** (decisão 38, item 7; pendência 3 do grupo 3n): a sub-lista vai dentro da alínea de cima, e o marcador fica sob a primeira letra do texto dela. O Painel oferece a palavra na lista do recuo; o "ou" do destaque do sumário continua na 3n-4c.
- **A linha do Painel ficava sem controle com uma palavra num tipo "uma medida … ou palavra"** (achado na 3n-2c): com "sob o texto da alínea" (ou "como no texto"), a linha só mostrava "Voltar ao …"; agora continua com a lista da medida.

## Resolvidas na 3n-4c-1, as telas da 3n-2 que já tinham onde entrar (08/12/2026)
- **A identificação e os alinhamentos da figura e da tabela** (pendência 3 do grupo 3n): o ⚙ ganhou o grupo "Legenda" (Identificação em cima ou embaixo, Alinhar a identificação e Alinhar a fonte), com "só esta" e o aviso da norma.
- **A ordem das listas por espécie na Abertura** (pendência 3 do grupo 3n): a lista nova entra no lugar que o modelo manda (a regra "listas": uma só primeiro; uma para cada espécie por último), e não depois das que já estão.
- **O "Chamar de" da figura** (pendência 3 do grupo 3n): decidido, fica o seletor (doze espécies na ABNT).
- **O espaço antes e depois, o tamanho do título e o "sob o texto da alínea"** (pendência 5 do grupo 3n): entraram no ⚙ do parágrafo, do título e da lista (a sub-lista, só quando a lista tem uma).
- **As maiúsculas do apêndice e do anexo e as regras novas do sumário no ⚙** (pendência 4 do grupo 3n): "Maiúsculas nos apêndices/anexos" no ⚙ da parte e "Entradas" (e "Recuo de cada nível") no ⚙ do Sumário.
- **Os botões do "Destaque, nível 1" a "nível 5" do sumário** (pendência 4 do grupo 3n): o Painel e o Editor de modelo ganharam os chips, com "Como no título" para voltar.

## Resolvidas na 3n-4c-2, o índice remissivo nas telas (08/12/2026)
- **Marcar um termo do índice** (pendência 4 do grupo 3n): o menu Inserir › "Marcar no índice…" e o Alt+I abrem uma janelinha embaixo do trecho (a forma, o subcabeçalho e assunto ou nome, com "Tirar do índice"); a marca aparece no texto com um sublinhado pontilhado e a dica de como o termo entra no índice.
- **O bloco do índice** (pendência 4 do grupo 3n): pelo Inserir e pela "/"; a barra do bloco escolhe a lista (assuntos e nomes, só assuntos, só nomes) e abre a janela das remissivas ("ver" e "ver também"). Pode haver dois índices no trabalho.
- **O ⚙ do índice** (pendência 4 do grupo 3n): "Começar em página nova" e "Mais opções…".
- **Colar dentro do Apud perdia a marca do termo e o bloco do índice** (achado na 3n-4c-2): a colagem só reconhecia a citação; agora reconhece também o termo e o bloco.

## Resolvidas na 3n-4d, as telas da 3n-3 (08/12/2026)
- **A marca do trecho em outro idioma na tela** (pendência 2 do grupo 3n): o Alt+L e o menu Inserir › "Idioma do trecho…" abrem uma janelinha com os seis idiomas (aplica na hora, com "Tirar a marca"); o trecho ganha um traço fino em cima, com a dica do idioma, que convive com o sublinhado pontilhado do índice. Vale no texto, nas notas e nos campos da Abertura, e a seleção pode atravessar parágrafos.
- **A tabela de Idiomas no Editor de modelo** (pendência 2 do grupo 3n): o módulo "H · Idiomas", com os cinco idiomas, cada palavra em português ao lado da tradução, mais os moldes da data e os meses; campo vazio é sem tradução.
- **O aviso da natureza** (pendência 2 do grupo 3n): em outro idioma, a dica do campo diz que o Apud só monta a frase em português.
- **A lista "Idioma do trabalho"** (pendência 2 do grupo 3n): decidido, fica nas Configurações, e o Assistente ganhou a mesma lista no passo "Tipo e modelo", com português escolhido.

## Resolvidas na 6a-1b, a forma resolvida do resto do texto (08/12/2026)
- **A largura padrão da figura no papel Carta saía um pouco menor** (3l-1; item 3 de "Sem parte ainda"): a largura do texto era contada com o papel de 21 cm também no Carta (21,59 cm). A forma resolvida das figuras usa a largura do papel do modelo (`larguraDoTextoNaPagina`, src/forma/tabelas.ts). Muda só o PDF de uma figura sem largura num trabalho em Carta; nenhum modelo de fábrica usa o Carta.

## Resolvidas na 6e, a janela Exportar e o PDF/A (08/12/2026)
- **O PDF/A e o typst.ts** (pendência 21 do grupo "6, Word"): o compilador do navegador deixa escolher o padrão do PDF (`set_pdf_opts`, com `pdf_standard`), um padrão por vez; o Apud usa o PDF/A-2b por ele. Ficou a troca para o typst.ts 0.8 estável (ainda não saiu) e os dois padrões juntos, na pendência 21.
- **O PDF/A como escolha na hora de exportar, ou valor de um modelo** ("Em aberto" do item 15 do plano): é uma escolha na hora de exportar (decisão do Claude, 08/12/2026: é uma exigência de entrega, e não de forma).

## Resolvidas na 6a-2a, o Word: o texto (08/12/2026)
- **O ponto do fim dos títulos 4 e 5 da APA no sumário do Word** (pendência 1 do grupo "6, Word"; prova de 30/11/2026): o título que corre no parágrafo sai com a marca de fim escondida (o separador de estilo do Word), e o ponto vai como primeira letra do parágrafo seguinte, com o destaque do título; o ponto que a pessoa escreveu também. O sumário fica sem ele.
- **As listas de referências no Word** (pendência 2): uma por bloco, com as consultadas logo depois e o título delas; a lista de capítulo com o título fora do sumário e sem página nova; a referência à mão e a movida (`comAsMudancas`); o número da lista numérica na frente; o estilo "Bibliografia" com a fonte, o tamanho, o alinhamento, a entrelinha, o espaço entre as referências e o recuo do modelo (ou do estilo importado); os endereços como link.
- **As citações no Word** (pendência 3): os pedaços prontos (do Apud e dos estilos importados), com itálico, negrito, sobrescrito, subscrito e versalete.
- **O bloco "Referência da obra" no Word** (pendência 4): um parágrafo na forma da lista, com o espaço entre as referências antes e depois.
- **Os espaços no Word** (pendência 5): o Espaço vira o espaço antes do bloco de baixo (somado ao do estilo dele); no fim do texto, o espaço depois do último parágrafo; os parágrafos da citação longa com o recuo da primeira linha de cada um.
- **Os parágrafos seguintes de um item de lista** (pendência 6): parágrafos sem marcador, no recuo do texto do item.
- **O "[ênfase adicionada]" da APA no Word** (pendência 11): no mesmo lugar do PDF (`posicionarEnfase` e `enfaseNosParagrafos`, que saíram do conversor do Typst para `src/citacoes/enfase.ts`).
- **O nome completo e o órgão subordinado** (pendência 13): chegam prontos nos pedaços, como no PDF.
- **A ABNT numérica no Word** (pendência 14): o número sobrescrito cola na palavra de antes (o espaço do fim do pedaço de antes sai); o número da lista vem na frente da referência.
- **Os estilos prontos** (pendência 15): o Vancouver e o IEEE saem com as citações e as listas do processador (o TCC de saúde em Vancouver está no gabarito do Word).
- **O texto da 3n-2c no Word** (pendência 26): o tamanho de cada nível nos estilos "Título 1" a "Título 5" (e no pedaço do título nos níveis que correm no parágrafo), o espaço antes e depois do parágrafo (o "só este" como formatação direta) e a sub-lista "sob o texto da alínea". A diferença do espaço no alto da página ficou para a 6c conferir (pendência 22 do grupo).
- **A epígrafe no texto** (pendência 23 do grupo, a linha dela): parágrafos com o recuo esquerdo de metade da largura do texto e a autoria à direita.
- **O conversor do Word lê a forma resolvida** (pendência 27): `src/word/` lê só `formaResolvida`; o teste `src/forma/sem-leitura.test.ts` vale também para ele e para o percurso (`src/percurso/`).
- **Os blocos que o Word não sabe escrever** (pendência 28): `BLOCOS_DO_WORD` (src/forma/blocos.ts); a figura, a tabela, a página em branco, o apêndice, o anexo, o glossário e o índice não saem até a 6b-1 e a 6b-2, com o aviso na janela Exportar, e a exportação continua.
- **A janela Exportar recebe o Word** (pendência 29, a parte do Word): "Word (.docx)" na lista, a linha do que ainda não sai, o nome sugerido (`nomeDoDocx`) e o comando `exportar_docx` do Rust (com o filtro "Documento do Word"); o "Abrir" depois de salvar vale para o PDF e o Word.
- **As marcas de conflito esquecidas neste arquivo** (achado na 6a-2a): o merge da 6e e da 6a-1b deixou as duas seções entre marcas de conflito; ficaram as duas, na ordem.

## Resolvidas na 6a-2b, o Word: as notas (08/12/2026)
- **A citação e a referência cruzada dentro da nota de rodapé** (pendência 6 do grupo "6, Word"): a citação da nota sai no ponto dela, na forma da norma (o número sobrescrito cola na palavra de antes); a referência cruzada é o campo REF do texto, também na nota.
- **O sistema de notas no Word** (pendência 7): a citação vira uma nota do Word, numa conta só com as notas da pessoa; nos títulos e nas legendas, a nota sai no lugar, como texto; a obra original do apud é uma nota a mais logo depois. Vale também para um estilo de notas importado.
- **As notas de fim** (pendência 8): notas de fim do Word, no fim da seção, com o título das notas (fora do sumário no fim de cada capítulo; no sumário e com a página nova no fim do trabalho) e os algarismos (o Word usaria i, ii, iii).
- **O reinício da numeração das notas** (pendência 9): a cada página, a numeração do Word que recomeça na página; a cada capítulo, uma seção contínua antes de cada título de nível 1, com a numeração que recomeça na seção.
- **As expressões latinas contra as páginas do Word** (pendência 10): o paginador da biblioteca `docx` (`docx/layout`) estima a página de cada nota; a latina vale quando a nota de que ela depende está na mesma página e nenhuma das outras está (a regra do PDF), e o Word é montado de novo até as páginas pararem de mudar (até três vezes). O limite está em "Ver no uso".
- **O filete e a forma da nota** (pendência 18, o resto dela): o filete do comprimento do modelo (5 cm na ABNT) no lugar do separador do Word, também na nota que continua na página seguinte; as linhas seguintes sob a primeira letra (ABNT) ou a nota que corre (APA); o "só esta" como formatação direta; o "ref." da numeração que recomeça, num campo NOTEREF para a chamada da nota.

## Resolvidas na 6d, exportar em Markdown (09/12/2026)
- **A janela Exportar recebe o Markdown** (pendência 11 do grupo "6, Word"): o Markdown (.md) entra na lista `FORMATOS_DE_EXPORTACAO` (src/exportar/formatos.ts), com as escolhas dele embaixo da lista (as citações, como texto pronto ou no jeito do Pandoc, e os arquivos, num .zip ou numa pasta ao lado), as linhas do que sai simplificado em `avisosDoFormato` (a aparência e as páginas sempre; a Abertura em folhas, o índice, as células juntadas, as expressões latinas e um bloco desconhecido, quando o trabalho os usa), o nome sugerido (`nomeDoMarkdown`) e três comandos do Rust (`exportar_markdown`, `exportar_markdown_zip` e `exportar_markdown_pasta`); `exportar` (src/telas/TelaDoTrabalho.tsx) escolhe o caminho pelo formato.

## Resolvidas na 6b-1a, o Word: a página (09/12/2026)
- **A página em frente e verso no Word** (pendência 1 do grupo "6, Word", a linha dela): antes da seção primária em página ímpar, a quebra de seção "página ímpar" do Word, sem folha em branco escrita; o cabeçalho par e o ímpar; as margens espelhadas (`w:mirrorMargins`, posto depois da montagem por `src/word/pos.ts`).
- **A ficha catalográfica que não conta** (pendência 1, a linha dela): sai sem número, numa seção própria, e a folha seguinte recomeça no número da ficha (`seguinteEm`, src/forma/folhas-da-abertura.ts); em frente e verso, ela conta, como no PDF.
- **A página da 3n-1a no Word** (pendência 7, quatro linhas): a numeração das linhas, só nas seções do texto (contínua ou a cada página; o lado direito sai à esquerda, com a linha na janela Exportar); o título da seção no cabeçalho (o campo STYLEREF do "Título 1", depois do título curto e de " – "); a imagem de fundo atrás do texto, no cabeçalho das seções em que ela aparece, do tamanho do papel ou entre as margens, em frente e verso também (o PDF, na 6b-1c); as duas colunas, com a Abertura do artigo numa seção contínua de uma coluna antes.
- **O texto em página nova no artigo** (pendência 8, a linha dela): o texto segue a Abertura numa seção contínua.
- **A página em branco da Abertura** (pendência 8, a estrutura dela): a folha, fora da contagem entre a capa e a folha de rosto e sem número.
- **A linha da Abertura e da página na janela Exportar** (pendência 13): saiu a linha "o número das páginas e o cabeçalho ainda não saem"; ficou só a das folhas vazias da Abertura (até a 6b-1b) e as do que sai simplificado.
- **As seções das notas mantidas** (pendência 17, a parte da 6b-1): os cortes das notas continuam, e todas as seções levam as mesmas propriedades das notas; no fim do trabalho cortado em seções, as notas de fim esperam a seção das notas (`w:noEndnote`).
- **A regra das folhas da Abertura num lugar só:** saiu de dentro do conversor do Typst para `src/forma/folhas-da-abertura.ts`, que o Typst e o Word leem (o gabarito do Typst saiu igual).

## Resolvidas na 6b-1b, o Word: a Abertura (09/12/2026)
- **A ficha de página inteira** (pendência 1 do grupo "6, Word"): uma imagem presa à página, atrás do texto, inteira no papel do modelo (A4 ou Carta) e centralizada, sem deformar, como o `fit: "contain"` do PDF. Presa à página, ela não depende da margem: no verso do frente e verso, fica no mesmo lugar. A ficha menor que a página sai em linha, centralizada, na largura do modelo, e a posição (no alto, no meio, no pé) é o alinhamento vertical da seção.
- **As afiliações** (pendência 2): na lista com números, as marcas em sobrescrito; na nota de rodapé (ABNT), uma nota do Word com a marca própria (\*, †…: `w:customMarkFollows` na chamada e a marca no lugar do número dentro da nota, escritos em `src/word/pos.ts`), que não entra na numeração do Word, e as notas do texto começam em 1; a chamada repetida é um campo NOTEREF sobrescrito para o marcador da primeira; sem identificação, nada sai.
- **A logo do modelo** (pendência 4): a logo da peça (do trabalho ou do modelo, por `imagensDoTrabalho`) sai em linha, na largura da peça e na posição dela.
- **A nota de rodapé dentro da Abertura** (pendência 7, a terceira linha): fica onde está, como nota do Word.
- **A Abertura da 3n-1b** (pendência 8, três linhas e meia): a posição da dedicatória e da epígrafe (em cima, no meio, embaixo pelo alinhamento vertical da seção; "recuada à direita" pelo recuo de metade da largura); a página em branco no texto (contada com o número: um parágrafo vazio entre duas quebras; sem o número: uma seção própria; "não contar", só de frente: a seção seguinte recomeça no número que o paginador estima); as peças da Univali e do artigo, que vêm da regra das faixas em comum com o PDF; e a capa, a folha de rosto e a página em branco prontas quando são uma imagem. O PDF pronto fica para a 6b-1c; a folha que separa, para a 6b-2.
- **A linha das folhas vazias na janela Exportar** (pendência 13): saiu. No lugar, cada uma só quando o trabalho usa o recurso: o sumário ainda vazio, as folhas prontas em PDF em branco, as listas de ilustrações e de tabelas vazias e a logo num formato que o Word não aceita.
- **A Abertura que divide a página com o texto** (pendência 18): a medição vê quantas páginas a última seção da Abertura ligada ao texto ocupa; com duas, ela ganha a primeira página diferente, com o cabeçalho da Abertura (sem o número) na primeira, e o do texto nas outras: a página 1 fica sem número e a página em que o texto começa mostra o número, como no PDF. Com três ou mais, foi para "Ver no uso".
- **A regra das folhas em faixas num lugar só:** saiu de dentro do conversor do Typst para `src/forma/folha-em-faixas.ts`, que o Typst e o Word leem (o gabarito do Typst saiu igual).

## Resolvidas na 6b-1c, o Word: a página que vem de um PDF e o sumário (09/12/2026)
- **A capa, a folha de rosto e a página em branco da Abertura em PDF** (pendência 8 do grupo "6, Word", duas linhas) e **a ficha catalográfica em PDF:** a primeira página do PDF vira uma imagem do tamanho do papel, desenhada pelo pdf.js do Apud a 300 ppp (`src/pdf/desenho.ts`), antes de montar o Word (`comOsPdfsDesenhados`, src/exportar/pdfs-desenhados.ts); a folha segue o caminho da folha pronta que é uma imagem (a página inteira, a mesma contagem).
- **A imagem de fundo em PDF** (pendência 7, a primeira linha): pelo mesmo caminho, no lugar em que a 6b-1a põe as outras.
- **O sumário** (pendência 10, a linha do sumário, e a folha vazia da 6b-1a): o campo Sumário do Word, com as entradas e os números de página do paginador `docx/layout` (o jeito 1 da prova); os estilos "Sumário 1" a "Sumário 5" ("toc 1" a "toc 5") com o destaque e o recuo de cada nível; o número numa coluna como no PDF; sem o ponto do fim dos títulos 4 e 5 da APA; sem os títulos de dentro do apêndice (`src/word/sumario.ts`).
- **O PDF/A com a imagem em PDF no lugar** (pendência 12): o mesmo desenho, num worker próprio (`desenho.worker.ts`), no lugar do branco; o veraPDF aprova no perfil 2B. O aviso da janela saiu. Um PDF que não se desenha continua em branco.
- **As linhas da janela Exportar** (pendência 13, a parte da 6b-1c): saíram a do sumário, a das folhas prontas em PDF, a da imagem de fundo em PDF e a do PDF/A. Fica a das listas (6b-2).
- **A logo, as folhas prontas e a imagem de fundo em WEBP no Word** ("Ver no uso" da 6b-1a e da 6b-1b, a metade do WEBP): viram PNG pelo mesmo caminho do desenho (a tela do navegador, sem biblioteca nova). O SVG continua de fora.


## Resolvidas na 6b-2a, o Word: as tabelas, as figuras e as listas (09/12/2026)
- **As tabelas** (pendência 3 do grupo "6, Word"): a largura de cada coluna pela `larguraDasColunas` (fixa em centímetros, na largura do texto ou o AutoAjuste do Word, com a largura de partida estimada pelo texto das células) e os fios pela `fiosDaTabela` (os do IBGE, ou todos no quadro), com as junções, os alinhamentos das células, o cabeçalho que se repete e nenhuma linha partida entre páginas (`tabelaNoWord`, src/word/ilustracoes.ts). Na continuidade do IBGE, o título vai na linha do cabeçalho que se repete; o "(continua)" não tem recurso no Word e ganhou a linha na janela Exportar. O cronograma sai como quadro, e as citações e as notas das células entram na conta das notas do Word.
- **A figura e a tabela nas duas colunas** (pendência 7, a linha dela): uma seção contínua de uma coluna em volta do bloco, no lugar (`emUmaColuna`, src/word/word.ts); a caixa flutuante ficou de fora porque deixaria a legenda fora das listas e do sumário do Word.
- **As ilustrações da 3n-2a** (pendência 9, as quatro linhas): a legenda do Word em cima ou embaixo, com a fonte logo depois (na tabela longa com a identificação embaixo, a legenda no fim e o cabeçalho repetido); o alinhamento da identificação e o da fonte; cada espécie com o campo SEQ dela (Fotografia 1, Mapa 1); a lista de uma espécie como o "Índice de ilustrações" do rótulo (`\c`) e a de todas pelo estilo da legenda (`\t`), que junta os rótulos (src/word/listas.ts).
- **A linha da janela Exportar que esperava** (pendência 13): saiu a das listas de ilustrações e de tabelas. Entraram a do "(continua)" e a da figura em SVG, só quando o trabalho usa o recurso.
- **O marcador da legenda para a referência cruzada** (pendência 14): o rótulo e o número da legenda dentro do marcador `_apud_ilustracao_<k>`; "Atualizar campos" no Word não mostra mais "Erro! Indicador não definido".
- **O destaque próprio de um título no sumário do Word** (pendência 19): o título com destaque "só este" sai no sumário com o destaque dele, no número e no título; a ligação e a página continuam sem; no nível a que o sumário dá um destaque próprio, vale o do sumário, como no PDF (`comODestaque`, src/word/sumario.ts). "Atualizar apenas os números de página" não mexe nisso.

## Resolvidas na 6b-2b, o Word: as partes depois do texto e o índice remissivo (09/12/2026)
- **A folha que separa os apêndices e os anexos** (pendência 8 do grupo "6, Word", a última linha da Abertura da 3n-1b): uma seção própria, em página nova (ímpar, no frente e verso), com a palavra no meio da página pelo alinhamento vertical da seção e centralizada, no estilo dos títulos fora do sumário; ela conta, e o número aparece ou não pela regra do modelo (`folhaQueSepara`, src/word/word.ts).
- **O sumário, o índice, o apêndice e os separadores da 3n-2b** (pendência 10, as três linhas): o separador do modelo escrito como caractere (o travessão ou a meia-risca); as maiúsculas "só no rótulo" no apêndice e no anexo, com o rótulo já em maiúsculas e o "todas em maiúsculas" desligado no parágrafo e na entrada do sumário; o índice remissivo com um campo XE em cada ocorrência ("forma:sub" no subcabeçalho, `\f` para os assuntos e os nomes), as remissivas com `\t`, um campo INDEX por grupo com `\e ", "` e `\f`, e as linhas já escritas com as páginas do paginador, a partir de `entradasDoIndice` (src/word/indice.ts). O campo INDEX não junta as páginas seguidas, ao contrário do que a pendência dizia: o Apud as escreve juntas, e o "Atualizar campo" as separa (foi para "Ver no uso").
- **Os títulos dentro de um apêndice ou anexo** (pendência 15): o apêndice e o anexo saem no Word, e os títulos de dentro ficam nele, sem número e fora do sumário (nível 9).
- **A nota de um apêndice no Word** (pendência 17): só a seção que começa num capítulo recomeça a conta das notas; as outras (a folha que separa, o apêndice, as referências em página ímpar) continuam a de antes, com a numeração "contínua" do Word. A nota do apêndice continua a conta do último capítulo, como no PDF.
- **As linhas da janela Exportar das partes** (pendência 13, a última parte): saíram as do glossário, do apêndice, do anexo e do índice remissivo. O Word escreve todos os blocos do Apud.

## Resolvidas na 6c, a conferência do Word com os trabalhos do marco (09/12/2026)
- **A conferência ABNT ↔ APA também no Word** (pendência 5 do grupo "6, Word"; 5g-1): o gabarito da conferência traz o texto do .docx depois do texto do PDF em cada caso, nas duas normas e nas variantes, com o caso em inglês; as 563 seções conferem com o PDF (`textoDoWord` e `wordConfereComOPdf`, scripts/conferencia-lib.ts). Ela achou e corrigiu o "Fonte: ¹" do Word na ABNT numérica sobrescrita.
- **O espaço antes no alto da página** (pendência 16, a parte do alto da página; 3n-2c): o primeiro parágrafo da seção que começa em página nova tem o espaço antes do estilo zerado, e o título fica no alto da página, como no PDF. O espaço entre dois blocos (o Word soma, o PDF usa o maior) foi para "Ver no uso".
- **O sumário do Word e o do PDF nos títulos 4 e 5 da APA** (pendência 18; 6b-1c): o PDF faz como o Word (decisão do Claude, 09/12/2026). O título 4 ou 5 entra no sumário sem o ponto, corra ele no parágrafo ou não; no texto, o ponto continua.
- **A figura sem largura escolhida** (pendência 20, da 6b-2a): conferida nos três trabalhos do marco, com o mesmo tamanho no Word e no PDF; numa coluna do texto em duas colunas, a figura e a tabela passaram a medir sobre a coluna, no Word e no PDF.
- **O texto do Word um pouco mais longo que o do PDF** (pendência 21, da 6b-2b): a identificação da tabela quebrava no Word (corrigido; no documento de prova, as páginas ficaram iguais às do PDF). O que sobra é do paginador `docx/layout` (uma linha a menos por página na entrelinha 1,5), e o Word de verdade está no passo a passo do Francisco (documentos/estado/6c.md).
- **Do que a conferência achou nos trabalhos do marco:** o título repetido da APA no começo do texto, que não saía no Word; e o número na página 1 do artigo cuja Abertura enche a página, que o Word mostrava e o PDF não.

## Resolvidas na 16b, o .docx (09/12/2026)
- **A imagem colada do Word** (pendência 2 do grupo "16", a primeira metade): no programa instalado, o Apud lê o arquivo temporário que o Word deixa (`file:///…/clip_image002.png`) logo depois do colar, pelo comando `ler_imagem_colada` do Tauri (só dentro da pasta temporária, só imagens, até 50 MB), e a imagem entra como figura. Na prévia do navegador e a da internet continuam em "não veio" (a pendência 2 ficou com elas).

## Resolvidas na 16f-1, o reconhecimento ao abrir um arquivo (09/12/2026)
- **As sugestões vistas nos exemplos da 16a** (pendência 3 do grupo "16"), ao abrir um arquivo: a legenda e a fonte da tabela e da figura em parágrafos próprios ("Tabela 1 – …" antes, "Fonte: …" depois, e a legenda da figura embaixo), o título feito à mão (só negrito, letra maior, maiúsculas, numerado), o título do trabalho repetido no começo do texto e as citações escritas ("(Silva, 2020)"), ligadas às obras do arquivo e da biblioteca. Todas na lista "Sugestões" da conferência, com as caixinhas (src/trazer/texto/reconhecer.ts e src/telas/ConferenciaDoTexto.tsx). No colar, ficou para a 16f-2 (a nova pendência 3).
- **A lista de referências digitada, com o título "REFERÊNCIAS"** (pendência 6 do grupo "16", a parte da lista; 16c): em qualquer formato, o título é reconhecido, as entradas ficam como texto e a conferência diz quantas vieram assim. Com as citações confirmadas, a lista do Apud entra no lugar do título.
- **O sumário digitado não entra** (item 5 do prompt): sai do texto, e a conferência diz quantas linhas eram.
- **O resumo, o abstract e as palavras-chave com o rótulo vão para a Abertura, e os dados com rótulo para o assistente** (item 4 do prompt).
- **O .txt com uma linha em branco perdida** (achado na parte): o leitor juntava as linhas em dois parágrafos enormes; agora só usa a linha em branco como separador quando ela é comum no arquivo ou quando as linhas longas terminam no meio da frase (src/trazer/texto/txt.ts; o teste do `testes/escrito-a-mao/tcc.txt`).

## Resolvidas na 16f-2, o reconhecimento no colar e o que faltou (09/12/2026)
- **As sugestões no colar** (pendência 3 do grupo "16"; 16f-1): o colar passa pelo reconhecimento do jeito do colar (`reconhecerNoColado`, src/editor/colar.ts). O trecho entra como veio, o aviso diz quantas sugestões há ("2 sugestões para conferir"), e a janela do que foi colado mostra a lista com as caixinhas (nenhuma marcada, "Marcar todas") e "Aplicar as marcadas", que refaz o trecho colado numa transação só (um Ctrl+Z desfaz). As citações escritas confirmadas ligam as obras do trabalho e da biblioteca; as da biblioteca entram no trabalho.
- **O colar na janela da nota e nos textos da Abertura** (pendência 4 do grupo "16"; 16a): pela porta de entrada, com o tradutor limitado ao itálico, ao negrito e ao sobrescrito (src/editor/colar-no-campo.ts). O título, a lista, a citação longa e a tabela entram como texto, a figura e a nota dentro do campo ficam em "não veio", e o aviso diz (na nota, embaixo do campo; na Abertura, o aviso do editor). O Ctrl+Shift+V cola só o texto neles também.
- **O que faltava do Markdown** (pendência 6 do grupo "16"; 16c): a dedicatória e a epígrafe sem título no alto do texto viram sugestões da Abertura (a autoria pela linha com travessão); as propriedades do Notion logo abaixo do título viram a sugestão de tirá-las; o `[TOC]` do Typora (e o `[[_TOC_]]` do GitLab) sai, como o sumário escrito, e a conferência diz; a nota escrita na linha (`^[assim]`) vira nota do Apud. A tarefa `[ ]` do Obsidian continua item comum, sem a caixa (como o prompt pedia).
- **O tamanho da letra no .odt** (pendência 13 do grupo "16"; 16f-1): o leitor do .odt lê o `fo:font-size` dos estilos de parágrafo, do estilo padrão e do texto, como pista para o título feito à mão "com a letra maior" (src/trazer/texto/odt.ts; o teste do `testes/escrito-a-mao/tcc.odt`).

## Resolvidas na 17b, os pequenos do Polimento (09/12/2026)
- **A janela "o modelo mudou" só mostrava a nota da revisão mais nova** (pendência 1 do Polimento; 5c-2): cada mudança traz "Ver as anteriores (N)", com as notas das revisões do meio (as que ficam entre a do trabalho e a de agora). Só os modelos que vêm no Apud guardam a história dentro da nota; um modelo da pessoa com uma nota só não ganha o "Ver as anteriores".
- **Os endereços da janela "Sobre o Apud" eram texto para copiar** (pendência 2; 5a): são links; no programa instalado abrem o navegador do sistema (plugin opener do Tauri, só com a permissão de abrir endereços), e na prévia no navegador abrem numa aba nova. O plugin entrou na lista de licenças do "Sobre" (Apache-2.0 ou MIT).
- **Duas abelhas pequenas ao mesmo tempo** (pendência 8, "Da marca"; 0d): a regra "uma em movimento por vez" agora vale no código (`src/marca/espera.ts`): se a Prévia atualiza durante a exportação, só a abelha da exportação se mexe. Há um teste da regra em `src/marca/abelha.test.ts`.
- **A miniatura da primeira página do PDF pronto** (pendência 9; 3n-4b): a capa, a folha de rosto, a página em branco e a ficha catalográfica em PDF mostram a página desenhada (a mesma da 6b-1c, em resolução de miniatura), com a abelha pequena enquanto desenha; PDF que não desenha (estragado, com senha) fica com o ícone.

## Resolvidas na 17d-2, a janela de configurações: os assuntos e a página (10/12/2026)
- **O painel da página tinha cinco seções numa coluna só** (pendência 5 do Polimento; 3k-2): a página saiu do painel. Modelo › "Página e numeração…" abre a janela de configurações em "Página e texto" (as margens, o papel e a impressão nas mais usadas; o número da página, as colunas, a numeração das linhas e o cabeçalho em "Mostrar todas"). O lugar "página" deixou de existir no painel da Abertura (`LugarNaAbertura`).
- **As abas vazias do painel** (item 8 da revisão de usabilidade): a aba vazia não aparece, e com até 10 linhas no elemento não há abas: uma lista só, na ordem de hoje, com o nome da aba como título pequeno quando há mais de uma (o Parágrafo, a Citação longa). Com mais de 10 linhas, só as abas que têm linhas (os títulos: Aparência e Opções). O painel de um elemento sem linha nenhuma diz "Não há o que ajustar".
- **O que faltava da janela de configurações** (pendência 9, na parte que era da 17d-2): o "Mostrar todas (N)" de cada assunto, as folhas da Abertura recuadas na lista e o ponto olhando todas as linhas.

## Resolvidas na 17e-B, o caminho da escrita (10/12/2026)
- **O aviso das exceções "só este" flutuava no pé da tela e sumia em 10 s** (pendência 7a do Polimento; 3m-2): agora fica junto do bloco que mudou de tipo, com "Desfazer (Ctrl+Z)" ao lado, e só some quando a pessoa volta a escrever (ou no "Fechar o aviso"), não por tempo (`src/editor/AvisoDasExcecoes.tsx`). A frase não termina mais com "Ctrl+Z volta.": o botão já diz. O aviso do "Marcar no índice" e o do idioma continuam no pé, como eram.

## Resolvidas na 17e-A, as palavras e os avisos (10/12/2026)
- **O aviso de norma repetido no Editor de modelo** (pendência 4 do Polimento; 4b-6a): a faixa amarela do alto do painel não repete mais o aviso que a própria linha já mostra; a frase aparece uma vez só (`src/editor/aviso-do-painel.test.tsx`).
- **Numa célula de tabela, o menu de estilo mostrava "Parágrafo"** (pendência 7c; 3m-2): mostra "Célula da tabela" (ou "Quadro"), desabilitado como antes (`rotuloDaTabela`, `src/editor/Editor.tsx`).
- **A faixa "No PDF: …" cortada a 1000 px** (pendência 7d; 3m-2): abaixo de 1180 px a faixa mostra só os dois primeiros valores, sem o "No PDF:", e o texto inteiro aparece ao passar o mouse (`faixaCurta`, `src/editor/janelinha.ts`).
- **Ctrl+Shift+Enter no meio de um parágrafo o divide em dois, com o Espaço entre os pedaços** (pendência 7b; 3m-2): **fica como está, por escolha do Francisco.** Razão da revisão (17a): é o que a pessoa pediu ao apertar o atalho; o Espaço é visível e se apaga.
- **O Enter no fim de uma citação ou de um título cria um parágrafo novo, que pode deixar uma linha vazia** (pendência 7e; 3m-3): **fica como está, por escolha do Francisco.** Razão da revisão (17a): é o jeito do Word e do Google Docs; a linha vazia não sai no PDF e o Backspace a tira; o Alt+Enter vai direto ao parágrafo de baixo.

## Resolvidas na 17e-C, as barras, os menus e o assistente (10/12/2026)
- **A barra da tabela tinha muitos controles** (pendência 6 do Polimento; 3l-2): uma linha só, com "Chamar de", linha/coluna, Largura, Juntar/Separar, os alinhamentos e "Do modelo" à vista e, num "⋯" no fim, "Fio embaixo", "Primeira linha é o cabeçalho", "Fonte da obra…", "Elaborado pelo próprio autor" e "Apagar tabela". Ela encolhe pela largura do quadro dela (ícones, depois sem o valor de Largura), e as barras do bloco flutuam sobre o topo do texto, sem empurrá-lo (`src/editor/BarraDaIlustracao.tsx`, `src/editor/BarrasDoBloco.tsx`).

## Resolvidas na R0c-1, a porta do arquivo (10/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-1.md`.
- **A-D1, o colado sem conferência:** a citação, a nota de rodapé e o trecho em outro idioma que chegam num HTML colado passam pela mesma conferência do arquivo (`conferirTrechos`, `src/arquivos/formato.ts`). O que não passaria entra como texto, sem estragar o colar nem o arquivo.
- **A-M3, gravar sem conferir:** antes de gravar, o Apud relê o texto montado com `lerArquivo` (`escreverConferido`). Se ele não abriria, não grava: o arquivo de antes fica, o texto fica na tela, e o aviso de salvar diz ("Não consegui salvar… O arquivo de antes continua como estava."). As imagens já conferidas não são relidas, e a gravação não ficou mais pesada (num trabalho de 45 MB, de cerca de 187 ms para 201 ms depois da primeira). O "Criar" do Painel também confere.
- **A-D4 = B-D7, o "[citação]" no que se copia:** o HTML copiado leva o texto da citação na norma ("(Silva, 2019, p. 5)"), e também a lista de referências e a dica da nota. Colado no mesmo trabalho, volta a citação; em outro trabalho, onde a obra não está, entra o texto que ela mostrava (escolha do Claude), e não "(referência apagada)".
- **B-M5 e a entrada de A-D10, os caracteres de controle:** o colar (também o Ctrl+Shift+V), o .txt e os textos que entram pela porta de entrada (o tradutor) tiram os caracteres de controle. O `\v` vira fim de linha onde o bloco aceita várias e espaço onde só cabe uma; os outros somem (`src/documento/texto-limpo.ts`).
- **B-6.3 e B-S1, o link `javascript:`:** o link no PDF (e na Prévia), no Word e no Markdown só sai para http, https e mailto; o resto sai como texto (`enderecoQueAbre`).
- **A-A2 = B-6.5, os testes lentos:** o limite de cada teste passou de 5 s para 30 s (`vite.config.ts`).
- **B-S5, a tecla perdida ao voltar ao Painel:** confirmada e corrigida. O "Salvar agora" (ao voltar ao Painel, ao fechar) não termina enquanto houver uma mudança feita durante a gravação.
- **Achado no caminho, a nota de rodapé perdida no colar:** colar dentro do Apud um trecho com nota a perdia (a regra do sobrescrito vinha antes da regra da nota). Corrigida com a prioridade da regra da nota.

## Resolvidas na R0c-2, o formulário da obra (11/12/2026)
- **O formulário guarda o que não mostra** (5f-1a; estava em "Ver no uso", "De propósito"): o DOI ficava preso (só escrito no alto, sem como tirar, e saía na referência; A-D3 = B-M9), o `semForma` passava sem a pessoa ver, e a regra valia pela metade: a publicação de um site do Zotero sumia ao salvar (B-D1). **A regra nova (decisão do Claude, 10/12/2026): o que a obra tem e o tipo não mostra fica guardado, mas à vista, com um jeito de tirar. Nada sai sem a pessoa tirar, e nada fica preso.** O DOI virou campo (no "+ Mais dados"); o resto aparece na linha "Guardado com a obra:", no fim do formulário, cada dado com um "×" (`dadosGuardados` e `tirarGuardado`, `src/referencias/formulario.ts`). Trocar o tipo ou o caso continua tirando o que é só do de antes.
- **O campo de "Mais dados" aberto pelo "+" não se fechava** (A-10 = B-10, vistos de passagem na R0b): ganhou um "×" no canto do rótulo, que tira o dado e fecha o campo (vale para todo campo aberto pelo "+").
- **O endereço sem "https://" virava link para o doi.org** (B-D12, a parte do formulário): ao salvar, "www.ibge.gov.br/censo" vira "https://www.ibge.gov.br/censo" (`src/referencias/endereco.ts`). A parte do trazer fica com a R0c-8.

## Resolvidas na R0c-3, a mesma obra e a biblioteca (11/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-3.md`.
- **B-M7 e B-D3, a regra de "mesma obra":** uma regra só, em `src/biblioteca/mesma-obra.ts`, usada ao trazer, ao abrir um .docx ou .odt com citações do Zotero ou do Mendeley e na busca. O DOI igual basta; o ISBN só vale no livro e no relatório, e no mesmo volume; título, autor e ano só com o mesmo tipo e o mesmo volume. Dois trabalhos dos mesmos anais e "Obras completas" v. 1 e v. 2 não se juntam mais. A conferência de "dados iguais" (`identica`) continua, procurando só entre as obras que a regra diz que são a mesma.
- **A-M1, as marcas recalculadas para cada obra:** um índice das marcas, montado uma vez e acompanhando cada obra que entra (com os códigos e as chaves). Trazer 5.000 obras para a biblioteca vazia: de 58,7 s para 0,12 s; 500 numa biblioteca de 5.000: de 12,0 s para 0,03 s.
- **A-D2 = B-D6, trazer não ligava a obra que já existe:** na gaveta, com um trabalho aberto, a obra que já está na biblioteca vem marcada como "usar a que já está" e entra no trabalho ligada a ela, sem duplicar. "Trazer como obra nova" continua, como escolha explícita. Vale para o JSON, o RIS, o BibTeX e os PDFs.
- **A-10 = B-10, a obra repetida desmarcada sem explicação:** a etiqueta diz onde ela já está (na biblioteca, neste trabalho ou mais acima no arquivo) e, na que já está na biblioteca, o botão "Trazer como obra nova" / "Usar a que já está" fica ao lado. Sem frase de explicação (escolha do Francisco, 11/12/2026).
- **B-D2, "manter a versão deste trabalho" voltava atrás:** a escolha fica registrada na biblioteca (nas origens da obra, sem mudar o formato); ao abrir o trabalho, a cópia antiga não é empurrada para a biblioteca nem perguntada de novo, até a biblioteca mudar outra vez.

## Resolvidas na R0c-4, gravar sem perder (11/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-4.md`.
- **B-D4, duas janelas do Apud gravando uma por cima da outra:** o plugin `single-instance` do Tauri (licença MIT ou Apache 2.0): abrir o Apud de novo traz para a frente a janela que já está aberta. Cada gravação tem agora o próprio temporário (`nome_do_temporario`, `src-tauri/arquivos/src/lib.rs`); antes, com gravações ao mesmo tempo, 223 leituras acharam o arquivo pela metade.
- **B-D5, a biblioteca que não gravou e o fechar que não avisava:** ao fechar, a biblioteca tenta gravar de novo (`gravarAoSair`) e, se não der, a tela aberta avisa e a janela não fecha, como o trabalho; um aviso só quando os dois falham; fechar de novo tenta mais uma vez e sai (`src/telas/sair.ts`).
- **B-D20, a cópia do modelo estragada que derrubava a lista do Painel:** não eram só as versões 5 a 8: as 9 a 12 também lançavam erro (`copiaDaVersao8` e `copiaDaVersao12`). As duas conferem o tipo antes de escrever, e o arquivo dá "a cópia do modelo está estragada". O Painel e a gaveta da biblioteca leem cada arquivo à parte (`linhasDaPasta`, `lerArquivoSemDerrubar`).
- **B-M4, a conversão sem volta:** antes da primeira gravação de um trabalho de versão antiga, uma cópia do arquivo como estava vai para `Documentos\Apud\.cópias de segurança` ("Relato (versão 40).apud"), uma vez por versão, sem passar por cima de nada; sem a cópia, o Apud não grava por cima. Nada apaga essas cópias.
- **O primeiro passo de B-M3, montar o arquivo inteiro a cada gravação:** o texto de cada imagem fica pronto e só é refeito quando a imagem muda. Num trabalho de 40 fotos (27,6 MB), montar passou de 62 ms para 2 ms, e montar e conferir, de 82 ms para 15 ms. A passagem ao Rust (uns 100 ms) ficou para a R0c-12; o pacote zip, para a reforma.
- **Achado no caminho, a cópia na prévia do navegador:** guardava o registro da prévia (o texto com a data), e não só o texto. Corrigida, com teste.

## Resolvidas na R0c-5, as citações (11/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-5.md`.
- **A-M5, três definições de "mesmo autor":** uma regra só, `chaveDoAutor` (`src/citacoes/mesmo-autor.ts`), usada pela chamada (os anos do mesmo autor juntos), pelas letras do ano e pelas notas (o Id. e o op. cit.). As pessoas contam pelo sobrenome e pelos prenomes; a instituição, no nível da chamada; a obra sem autor se separa pela entrada, e não vira "um autor só". A conta dos autores como a chamada os mostra saiu do motor para o mesmo arquivo (`paraAChamada`), e as letras a usam também.
- **A-D5 = B-D9, as letras sem autor:** obras sem autor do mesmo ano só ganham letra quando a chamada fica igual: "(Guia [...], 2019)" e "(Manual [...], 2019)", mas "(Manual [...], 2019a)" e "(Manual [...], 2019b)". O mesmo para a lei e a jurisprudência que a APA cita pelo título: "(Lei nº 10.216, 2001)", e não "2001b" (achado no caminho, o mesmo defeito).
- **A-D6, o Id. entre obras sem autor:** não aparece mais entre duas obras diferentes sem autor, nem quando a chamada das duas é igual. O Ibid. da mesma obra continua.
- **A-D7, os anos em ordem de texto:** o nome e depois o ano como número: "(Silva, s.d., 2018, 2020)" na APA (7ª ed., 8.12), "(Silva, 2018, [2019?], 2020)" na ABNT, e 950 antes de 2001.
- **A-D8, várias páginas na APA:** "pp." também com vírgula e "&" ("pp. 3, 7"), e a meia-risca em todos os intervalos ("pp. 10–15, 20"; APA 7, 8.13). Na ABNT, sempre "p.".
- **B-D10, o et al. no lugar de um nome só:** quando sobra um nome depois dos que diferenciam, entram todos: "(Souza, Dias, & Rocha, 2019)" (APA 7, 8.18).
- **A-S2, o localizador só com espaços:** confirmada no motor ("(Silva, 2020, p.)"), mas a janela da citação não deixa passar (ela tira os espaços); só um arquivo escrito à mão chegaria lá. O motor agora não escreve o rótulo sem o valor.

## Resolvidas na R0c-6, o Word (11/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-6.md`.
- **A-D9, a tabela de 14 colunas ou mais que impedia o .docx:** na largura do texto, sem lugar para 3 em em cada coluna, todas ficam iguais; e nenhuma coluna fica abaixo do piso que a largura de partida já tinha (três vezes o respiro da célula), também na largura do conteúdo. As tabelas de hoje saem iguais.
- **A saída de A-D10 e B-D13, os caracteres de controle no .docx:** um filtro só, no fim da montagem (`semCaracteresInvalidos`, `src/word/pos.ts`), em todas as partes de texto do arquivo e com a regra da entrada da R0c-1: a quebra manual do Word vira espaço, como no PDF, e os outros somem. Conferido com o `xmllint`. A cópia de `noXml` em `pos.ts` saiu.
- **A-D12, as aspas diferentes no PDF e no Word:** retas viram curvas em todo lugar. No PDF, a referência escrita à mão (o citeproc já curvava os campos da obra) passa as aspas ao Typst (`#smartquote`), na lista, no bloco "Referência da obra" e nas notas; no Word, a capa, a folha de rosto, a página de título, a epígrafe, o resumo, a errata, o título repetido e o título no cabeçalho passam pela mesma `TrocaDeAspas` do texto (`comAspasCurvas`). As aspas do índice remissivo do Word ficaram para a R0c-11.
- **B-6.4, o comentário velho de `src/word/numeracao.ts`:** aponta para o teste certo, em `src/word/word.test.ts`.
- **O documento da reforma fora do repositório** (ficou da R0c-1 e da R0c-3): está em `documentos/consulta/reforma-ux-ui.md`, e a decisão 39 e o `documentos/LEIA-ME.md` apontam para ele.

## Resolvidas na R0c-7, uma montagem só (11/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-7.md`.
- **A-D21, a montagem do PDF sem teste:** um teste compara o que o worker monta (o PDF, a Prévia, a lista e as citações do editor) com o que o mesmo fio monta (os testes, o Word, o Markdown), com um worker de mentira que roda o próprio `lista.worker.ts` e copia as mensagens como o de verdade (`src/citacoes/montagem.test.ts`): o documento de prova na ABNT, na APA e em dois estilos do Zotero, os três artigos de teste, a lista por capítulo, as consultadas, a referência da obra, as letras das obras sem autor (R0c-5) e um trabalho sem obras. Antes da mudança, as duas já davam o mesmo: não havia diferença escondida.
- **A-M6, duas montagens:** uma só, `src/citacoes/montagem.ts`. Ela pede ao processador e continua com a resposta, sem saber onde ele roda; o worker e o mesmo fio só levam o pedido. O Typst, o Word e o Markdown também usam uma função só para completar as opções (`comOQueFalta`). A função do worker que ninguém usava (`listaDoTrabalhoNoWorker`) saiu.
- **A-M7, os estilos do Apud escritos duas vezes:** eram três lugares (a lista, a forma dos dados e as ligações das regras). A lista é uma só (`ESTILOS_DO_APUD`), os outros dois são tipados por ela (o compilador cobra um estilo novo nos dois), e um teste confere os três e a pasta `modelos/estilos`.
- **A-M8, os tipos de obra como texto solto:** os conjuntos de tipos de `src/citacoes/preparar.ts` e de `src/citacoes/pelo-numero.ts` são `ReadonlySet<TipoDeReferencia>`: um tipo escrito errado não compila.

## Resolvidas na R0c-8, as obras que entram de fora (11/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-8.md`.
- **A-D17 = B-D11, com A-M4, a tabela de tipos do Crossref e os dois mapas:** a ficha do Crossref vira um item do CSL-JSON e passa pelo `deCslJson`, como as obras trazidas de um arquivo; o `crossref.ts` ficou com a tabela de tipos, os campos de cada tipo, a data, o número e o ano do evento e os avisos. A pré-impressão, a norma técnica, o conjunto de dados e o verbete vão para os tipos deles, sem aviso de tipo; o ISBN, o ISSN, o idioma e o resumo ficam guardados. O endereço do Crossref é o link do DOI e não é guardado (o DOI está).
- **B-D8, o nome do site na publicação:** no site (e na postagem de blog), o "container-title" vai para o "Site ou instituição", que a ABNT e a APA leem, e sai uma vez em cada; uma editora com outro nome fica guardada, com aviso.
- **A-D14, o autor e a data em texto sumindo:** "Sobrenome, Nome", o ano sozinho e "2020-03-15" se leem; o resto fica guardado com a obra, com aviso; um nome que não se lê no meio de outros é avisado; a data em texto com mais que o ano fica com o ano, com aviso; o dia (ou o mês) que não existe é recusado, com aviso. Vale para o CSL-JSON, o BibTeX, o RIS, as citações do Word e a busca pelo DOI.
- **A-D15, a última obra do .ris sem o "ER":** entra.
- **A-D16 = B-S3, o caso "vídeo" pela posição:** fica junto do registro dele (confirmado com uma falha de prova, porque nenhum RIS de verdade faz uma obra falhar nesse ponto hoje).
- **A-D18, o .bib inteiro recusado por uma obra:** o Apud lê obra por obra quando o arquivo inteiro não se lê e avisa só a estragada, com a chave dela.
- **B-D12, o endereço sem "https://" (a parte do trazer):** o trazer usa o mesmo `completarEndereco` do formulário.
- **A-S4, o leitor de páginas:** os endereços IPv6 especiais (o IPv4 "compatível", o NAT64 local, o Teredo e os blocos de protocolo, os de exemplo e o SRv6) são recusados. O "confere menos atrás de um proxy" é de propósito (quem resolve é o proxy). O ureq 3 não segue o proxy do Windows, só as variáveis de ambiente: ficou para o Francisco conferir no Windows (item 45).

## Resolvidas na R0c-9, os textos que entram (12/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-9.md`.
- **A-D13, o símbolo do Word que sumia:** o `w:sym` (Inserir › Símbolo: α, °, ≤…) vira a letra do Unicode (a fonte Symbol, os sinais da Wingdings que se usam no texto e as fontes de texto); o que não se converte aparece na conferência, com a fonte e o código, em vez de sumir.
- **A-D19, o .docx e o .odt sem limite de tamanho:** o filtro do pacote do Markdown virou um só (`src/trazer/texto/zip-com-limite.ts`) e vale também para o .docx e o .odt: o que ocupa mais de 400 MB depois de aberto é recusado antes de abrir, e um arquivo de dentro com mais de 100 MB fica de fora, com aviso.
- **A-D20, o cabeçalho YAML que trava a tela:** o aviso da conferência escreve só o começo do valor (a estrutura gigante nem é visitada), e um cabeçalho com mais de 64 KB não é lido. Um cabeçalho de 350 bytes levava 14 s e dava "Invalid string length".
- **A-M10, os formatos de obras em 5 lugares:** a lista é uma só (`DADOS_DO_FORMATO`, em TypeScript); o Rust recebe dela o nome do filtro e as extensões, nas janelas "Abrir" e "Salvar como", e não tem mais lista de formatos.
- **A-S5, a bomba de entidades num .docx:** o `DOMParser` do Chromium (o motor do WebView2) a recusa sozinho em 7 ms ("Entity too big"); mesmo assim, o Apud recusa o XML que define entidades (`<!ENTITY`), no .docx e no .odt.
- **A-S6, o prefixo "w:" no lugar do namespace:** confirmada (o namespace do Word sob "x:" dava "falta o texto"); o XML do .docx é reescrito uma vez com os prefixos de sempre, e o que já os tem passa direto.
- **A-S7, um .docx grande trava a tela:** medido no Chromium: 3.000 parágrafos, 0,17 s; 30.000, 1,3 s; 150.000, 6,6 s. Só um livro enorme trava; a correção (ler fora da linha da tela) é grande e foi para a reforma ("Depois da V2", item 8), com a medida.

## Resolvidas na R0c-10, o Markdown (12/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-10.md`.
- **A-D11 e B-D16, os escapes que faltavam:** o endereço solto (vai entre `<>`, sem a barra do `_`; o `www.` sem a barra do `_`), o `&copy;` (e as outras entidades), o parágrafo que começa com 4 espaços ou um tab (o espaço do começo da linha sai), a linha de `-` ou `=` de qualquer tamanho depois de uma quebra, o título que termina em " #" e o "- " depois de uma quebra de linha num item de lista (com a primeira linha do item também protegida). O mesmo começo de linha também ficou protegido na citação longa, na epígrafe e no termo do glossário.
- **B-D14, a nota no título da figura:** o texto alternativo da imagem sai dos pedaços da legenda, sem as chamadas de nota; a nota sai uma vez, e as seguintes mantêm a ordem.
- **B-D15, a lista duas vezes "Para o Pandoc":** o bloco `refs` fica vazio, o Pandoc põe a lista dele, e as obras que só estão na lista do trabalho vão para o `nocite`; um `refs` só por trabalho (as listas por capítulo e as obras consultadas saem como texto pronto). O comentário do código e a frase do `documentos/estado/6d.md` foram corrigidos.
- **A-S3, o que a pessoa escreve dentro da citação do Pandoc:** confirmada. O "antes", o "depois", o localizador e a obra original da citação de citação levam o escape (e o `;`), senão desfaziam a citação.
- **B-S4, `markdownTemCitacoes` e a Abertura:** a Abertura não pode ter citação (não se confirma), mas o `.bib` ia com obras só da lista, e a janela escondia a escolha entre o `.zip` e a pasta (confirmada): `markdownTemObras` diz se há obras para o `.bib`.

## Resolvidas na R0c-11, o sumário, o índice e o conversor (12/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`). O detalhe está em `documentos/estado/R0c-11.md`.
- **A-M2 = B-M1, cada linha do sumário medindo todos os números:** a largura do número mais longo (no sumário) e do prefixo mais longo (nas listas de ilustrações e de tabelas) é medida uma vez, fora da regra de cada linha. O documento de prova em ABNT 30 vezes (138 páginas): 2,0 s para 0,27 s; o TCC de Vancouver 30 vezes (163 páginas): 1,2 s para 0,22 s. O PDF saiu igual (o texto e o lugar de cada pedaço, comparados antes e depois).
- **B-D17, a coluna do número com a largura dos títulos que o sumário não mostra:** conta só os números que o sumário mostra (os níveis que ele traz; fora os títulos de dentro de um apêndice ou anexo e o título que corre no parágrafo). Com "2 níveis" no documento de prova, os títulos começam a 106 pt da borda, e não a 133 pt.
- **B-D18, o termo no título do apêndice e do anexo fora do índice:** entra, no PDF (a marca depois do título, como nos outros títulos) e no Word (o XE no título; a linha do sumário não o leva).
- **As aspas retas no índice remissivo do Word** (ficou da R0c-6, A-D12): os termos, os subcabeçalhos, as remissivas e os campos XE saem com as aspas curvas do idioma (`TrocaDeAspas`), como o Typst as escreve no PDF.
- **B-S2, o processo do Typst que morre:** confirmada. Os pedidos que esperavam terminam com o erro (a abelha para), e o pedido seguinte começa um motor novo; também depois de um erro do WebAssembly.
- **B-S6, a citação longa que termina em abreviatura:** confirmada. Na ABNT, "… etc. (Silva, 2019)." (o ponto da abreviatura fica, e o ponto final vai depois da chamada); a letra sozinha continua como fim de frase.
- **A-S8, a nota que começa com U+E000:** confirmada (o PDF não saía, mesmo com a numeração contínua). A marca do número de outra nota deixou de ser um caractere no texto.

## Resolvidas na R0c-12, a janela que não para e o Painel (12/12/2026)
Os códigos são os dos relatórios da revisão do motor (`documentos/revisao/`); as percepções, as do Francisco de 10/12/2026. O detalhe está em `documentos/estado/R0c-12.md`.
- **B-D19, os comandos de arquivo no fio da janela:** todos os comandos do Rust são `async`, e os que leem e gravam rodam nos fios de esperar (`spawn_blocking`); a fila (`Fila`, no módulo de arquivos) continua deixando um pedido de arquivo por vez, e gravar e listar ao mesmo tempo não se atrapalham (com testes).
- **A passagem do texto ao Rust (o que sobrou da B-M3 depois da R0c-4):** o texto do trabalho vai em bytes ao gravar e volta em bytes ao ler, sem virar JSON. Num texto de 28 MB: na tela, de 60 ms para 20 ms; no Rust, de 56 ms para 1 a 5 ms. O Rust confere que é UTF-8 antes de gravar.
- **B-M2, a lista de trabalhos que lia tudo:** o Rust lista só o nome, a data e o tamanho; a tela (`ListaDosTrabalhos`) abre só o que é novo ou mudou e guarda só o resumo, sem o texto nem as imagens. Com 30 trabalhos (5 com 40 fotos), atualizar sem mudança passou de 1,16 s e 151 MB pela ponte para 0 ms e 2 KB; voltar de um trabalho, 16 ms (153 ms do de 40 fotos). A gaveta da biblioteca usa a mesma lista.
- **Apagar um trabalho (percepção 11):** "Apagar…" no ⋯ de cada trabalho do Painel, com confirmação; o arquivo vai para a Lixeira do Windows (a biblioteca `trash`, MIT). O Rust só aceita um trabalho da pasta e confere que ele saiu. O Painel não seleciona vários trabalhos: um por vez.
- **O título repetido que não mostrava a seleção (percepção 9):** a linha acende ao ser clicada (`:focus`, e não só `:focus-visible`), como a linha "Página nova".
- **Achado no caminho, o menu ⋯ cortado:** a tabela do Painel (e a da Galeria) recortava o menu das últimas linhas; agora ele abre inteiro, com o mesmo desenho.

## Resolvidas na R0d-2, o colar (13/12/2026)
Os números são os do roteiro de teste da V2 (12/12/2026). O detalhe está em `documentos/estado/R0d-2.md`.
- **(90) Editar › Colar não colava um trecho do Apud com citação, sem aviso:** o menu faz o mesmo que o Ctrl+V (um evento de colar com o HTML e o texto lidos, e não o `pasteHTML`) e confere o resultado; se nada entrou, aparece o aviso "Use Ctrl+V". No Chrome o colar já funcionava; a causa no WebView2 não foi vista daqui, e o Francisco confere no Windows (item 50 de "A conferir no Windows").
- **(16) Colar só o texto de um trecho do Word com nota deixava um espaço antes do ponto:** a marca que o Word deixa no lugar do número da nota sai, só onde o HTML mostra uma nota, sem juntar palavras. O Ctrl+Shift+V do navegador só traz o texto simples: com um espaço antes de uma pontuação, o Apud lê o HTML da área de transferência.

## Resolvidas na R0d-1, o Word do marco (13/12/2026)
Os números são os do roteiro de teste da V2 (12/12/2026). O detalhe está em `documentos/estado/R0d-1.md`.
- **(88 e 105) A revista APA com uma página a mais no Word:** na página com nota de rodapé, o Word deixa entre a última linha e o filete o espaço da entrelinha que fica embaixo de cada linha; o PDF passou a deixá-lo também (`afastamentoDasNotas`). No caminho: o espaço em cima do título de letra maior vai na letra do texto, no PDF; e o Word soma embaixo da figura o espaço que o PDF põe (`faltaEmbaixo`). A revista sai com 40 páginas no PDF e no Word, e os títulos dos três trabalhos do marco e dos exemplos caem nas mesmas páginas (teste em `src/word/paginas-como-no-pdf.test.ts`). Só o PDF da revista mudou de página (de 39 para 40).
- **(84) O "*" do segundo autor normal no Word:** a chamada repetida da afiliação é um campo completo, com a instrução e o resultado em sobrescrito e `\* CHARFORMAT` (`campoQueGuardaAForma`), para o sobrescrito ficar quando o Word atualiza os campos. Os outros campos com forma (o "ref.", o número da figura e da tabela, o sumário e o título da seção no cabeçalho) não precisaram mudar. O Francisco confere no Word (item da R0d-1 em "A conferir no Windows").


## Resolvidas na R0d-3, os arquivos que entram (13/12/2026)
Os números são os do roteiro de teste da V2 (12/12/2026). O detalhe está em `documentos/estado/R0d-3.md`.
- **(8) Um .txt do Word, com um parágrafo por linha e uma nota no fim, virava um parágrafo só:** as linhas em branco em volta da linha de traços da nota faziam a regra "linhas em branco separam os parágrafos" valer para o arquivo curto inteiro. O Apud decide olhando só o corpo, antes da linha de traços, e a linha de traços sai do texto. A conferência e o trabalho saem dos mesmos blocos. O exemplo, escrito à mão no jeito descrito, está em `testes/colar/word-texto-sem-formatacao.txt`; o Francisco confere com o .txt do Word dele (item 52 de "A conferir no Windows").
- **(12) O Markdown de ida e volta criava um parágrafo "Tabela 1" solto:** o leitor reconhece o rótulo sozinho ("Tabela 1", "Quadro 2", "Figura 3") colado numa tabela ou figura sem título e o sugere na conferência como o rótulo dela (desmarcada, como toda sugestão); marcada, o parágrafo sai e a tabela volta como estava. O Markdown exportado não mudou, para o número valer nas referências cruzadas.

## Resolvidas na R0d-4, as telas pequenas (13/12/2026)
Os números são os do roteiro de teste da V2 (12/12/2026). O detalhe está em `documentos/estado/R0d-4.md`.
- **(32) O menu ⋯ de uma obra perto do pé da gaveta, cortado:** o `MenuSuspenso` mede o espaço até a borda da área que rola (ou da janela) e abre para cima quando não cabe embaixo e há mais espaço em cima. Vale para todos os ⋯.
- **(26) Alt+F com a janelinha da citação aberta:** abrir uma janelinha fecha a outra, como no clique fora (`src/editor/uma-janelinha-por-vez.ts`): a da citação, a do termo, a do idioma e os ajustes do bloco.
- **(64) "Fora da norma" em duas linhas e sem o elemento:** o item sai numa linha, com o nome do elemento ("Título 1 · tamanho: 13 pt — a ABNT pede 12 pt (NBR 14724:2024)").
- **(104) A confirmação de apagar um trabalho misturava aspas:** o nome passa pela regra das aspas do PDF e do Word (`nomeEntreAspas`), também nas janelas de mover, de desfazer a pasta e nas de modelos e esqueletos.
- **(56) A errata quebrava as palavras no meio com a Prévia aberta:** Folha, Linha e "Tirar" ficaram estreitos, e as células quebram só entre palavras. (A 1000 px, com a Estrutura e a Prévia abertas, ainda não cabe: "Ver no uso".)
- **(76) O "Salvar como" das exportações voltava sempre para Documentos\Apud:** abre na pasta da última exportação (enquanto o Apud está aberto).
- **Um .apud posto na pasta por fora só aparecia depois de reabrir o Apud:** o Painel relê a pasta ao voltar ao foco e ao entrar numa pasta, com a leitura leve da R0c-12.

## Resolvidas na R0d-5, o Word e o PDF dos trabalhos do Francisco (13/12/2026)
Da comparação, página por página, entre o PDF do Apud e o PDF que o Word faz do .docx, nos três trabalhos de verdade do Francisco (13/12/2026). O detalhe está em `documentos/estado/R0d-5.md`.
- **No Word, a numeração dos títulos recomeçava no meio do trabalho** (o estudo de caso, ABNT da Univali: 1, 2, 3, 1, 2, 3): a lista dos títulos perdeu o "comece em 1" (`w:startOverride`) que a biblioteca `docx` escreve em toda lista (`comOsTitulosSemRecomecar`, `src/word/pos.ts`); com ele e um título numerado em página nova, o Word recomeçava. As alíneas continuam recomeçando em cada lista. A condição que fazia o relatório sair certo ficou sem resposta (três diferenças possíveis, no registro).
- **No Word, faltava o espaço embaixo da citação longa** (o artigo da revista, num modelo sobre a APA com a citação em letra menor, espaço simples e sem espaço): o espaço depois da citação leva também o intervalo entre os parágrafos que o PDF põe e a última linha da citação não deixa (`faltaEmbaixoDaCitacao`, `src/word/medidas.ts`), em qualquer modelo e no "só esta": 13,8 pt no modelo da revista, 6,9 pt na ABNT, nada na APA de fábrica. Em cima, o Word e o PDF já batiam.
- **No PDF, os endereços partiam no meio de uma palavra** (os três trabalhos): o Typst recebe só os pontos que a APA 7 aceita (antes da pontuação, depois de ":" e de "//"), com cada pedaço numa caixa que não se parte (`src/conversor/enderecos.ts`), na lista, no DOI, nas notas e no texto. Nenhuma página mudou nos casos medidos.

## Conferida no Windows pelo Francisco: o Word e o PDF dos trabalhos, da R0d-5 (13/12/2026)
Era o item 54 de "A conferir no Windows pelo Francisco". O Francisco conferiu os quatro trabalhos no Word depois da R0d-5 e o marco (item 18 do plano) ficou feito; o resultado está no item 18 de `documentos/plano-v2.md`. O passo a passo era este (`documentos/estado/R0d-5.md`):
    - exportar o estudo de caso e o relatório de estágio em .docx e abrir no Word: os números de todos os títulos de primeiro nível iguais aos do PDF (no estudo de caso, de 1 a 6); no relatório, clicar no sumário › "Atualizar campo" e ver que os números continuam certos; abrir o .docx do trabalho inventado do teste (mandado na conversa da parte): títulos de 1 a 6;
    - no relatório, o total de páginas e a página de cada título contra o PDF (com o espaço novo embaixo das citações longas, o Word pode ficar algumas linhas mais atrás no fim; dizer se algum título mudou de página);
    - exportar o artigo da revista em .docx e abrir no Word: o respiro embaixo (e em cima) das citações longas das páginas 7 e 13 como no PDF; a primeira linha das páginas 8, 13 e 22 igual à do PDF;
    - exportar o artigo em PDF e olhar os endereços das Referências: nenhum parte no meio de uma palavra.

## Resolvidas na R2d-1, o teclado, o leitor de tela e as decisões (13/12/2026)
Os códigos são os do mapa do diagnóstico (`documentos/diagnostico/mapa.md`). O detalhe está em `documentos/estado/R2d-1.md`.
- **M-3, o cursor no texto ao criar e ao abrir um trabalho:** o editor leva o cursor para o começo do texto quando o trabalho abre (o Apud não guarda onde a pessoa parou); digitar logo depois escreve, sem clique.
- **M-39, os atalhos levam o foco para a peça que abrem:** o Alt+F, o Alt+O e o Alt+R levam o foco para o primeiro controle da janelinha, do painel e da gaveta; o Esc fecha a peça e devolve o cursor ao mesmo ponto do texto. Abrir uma peça por atalho fecha a outra.
- **M-69, as listas do "@" e da "/":** o campo diz ao leitor de tela a linha marcada (`aria-activedescendant`), com `role="listbox"` e `role="option"` nas linhas.
- **M-71, a lista de referências no texto:** o botão de cada referência se lê pelo próprio texto, e a instrução ("Enter abre as opções") vai para a descrição; os botões ficam dentro de itens de lista (o erro do axe-core).
- **M-77, as abas da gaveta:** cada aba aponta para o painel dela, e o painel existe quando a aba está escolhida.
- **M-51, o menu "Levar…":** fecha com o clique fora e com o Esc em qualquer item, e as setas andam pelos itens.
- **M-9, o passo 2 do assistente:** abre no alto, com o indicador dos passos à vista.

## Resolvidas na R2d-2, a Abertura, as janelas do Windows e as pastas (13/12/2026)
Os oito itens do mapa do diagnóstico (`documentos/diagnostico/mapa.md`) que a pergunta 1 da seção 7 propunha consertar antes da etapa 3. Cada um tem um teste que falhava antes. O detalhe está em `documentos/estado/R2d-2.md`.
- **A barra de contexto presa no alto** (M-14): a barra da tabela, da figura, do índice e da página em branco se esconde quando o foco vai para a Abertura e volta com o foco ao texto.
- **O menu "Adicionar à abertura" que passava da tela** (M-31): mede a altura, abre para cima quando cabe melhor e, se não cabe, rola por dentro; o último item se alcança.
- **O texto-guia desenhado por cima do texto** (M-32): o apêndice, a errata e os campos da Abertura ganham o espaço do guia, e o campo cresce.
- **A rolagem ao arrastar um bloco, rápida demais** (M-12): velocidade em curva, com teto de 320 px por segundo, no texto e na Abertura.
- **As janelas do Windows no canto da tela** (M-8): as sete janelas de arquivo passam por uma função só, que põe o Apud como dono.
- **O "A partir de um arquivo…"** (M-6): a janela tem título e filtro com os formatos; o autor das propriedades do .docx e do .odt já vem no passo 2; a citação sem dados não sai mais em duas linhas. O título não se confirmou no código (vem do estilo "Título" ou das propriedades) e ficou como estava.
- **A Estrutura que levava ao fim da lista de referências** (M-27): um bloco mais alto que a folha é mostrado pelo começo.
- **"Desfazer a pasta…"** (M-60): agora "Apagar a pasta…", na janela também; o que a pasta faz não mudou.

## Resolvidas na R3g-3, a subpasta "Arquivos do Apud" (15/12/2026)
As perguntas do grupo da R3g-3 em `pendencias.md`. O detalhe está em `documentos/estado/R3g-3.md`.
- **Uma pasta da pessoa com o mesmo nome** (R3e, "A conferir no código"): a subpasta do Apud tem uma marca escondida (".pasta do Apud"). Uma pasta "Arquivos do Apud" sem a marca é da pessoa: o Apud não mexe nela, ela continua na lista das pastas dela, e o Apud usa "Arquivos do Apud (2)" (ou o próximo nome livre), achando sempre a mesma nas aberturas seguintes. Uma pasta vazia com o nome também é da pessoa. Se a marca se perder, a marca da mudança basta para reconhecer a pasta do Apud; o que a pasta tem dentro não conta. Uma pasta nova não pode ter o nome "Arquivos do Apud".
- **Os esqueletos que a pessoa salvou** (R3e): foram com a pasta "Modelos" inteira para a subpasta, e nenhum arquivo se apagou (o que fazer com eles continua na R3g-4).
- **A proposta da R3f** (a R3g-3 ao lado da R3g-1, e não da R3g-2): confirmada pelo Francisco em 14/12/2026, à noite.
- **A pasta dos trabalhos trocada nas Preferências** (R3e) saiu do grupo da R3g-3 e foi para o da etapa 6, com a decisão (os lugares saem só da pasta dos trabalhos, e o "Trocar…" os herda).

## Resolvidas na R3g-1, a Abertura em blocos (15/12/2026)
As perguntas do grupo da R3g-1 em `pendencias.md`. O detalhe está em `documentos/estado/R3g-1.md`.
- **Tirar a quebra depois da epígrafe ou da dedicatória** (R3b, "A testar no código"): **a quebra é fixa.** As duas ocupam a folha inteira (a norma as põe no pé da página), e a peça de baixo começa numa página nova com ou sem a quebra. Testado no PDF (`src/forma/abertura-na-ordem.test.ts`): a dedicatória, os agradecimentos, a epígrafe e o resumo, com e sem as quebras, dão as mesmas páginas. A regra vale para toda peça de folha inteira (`quebraFixa`, em `src/forma/lugar-da-norma.ts`).
- **Onde ficam `abertura.guardados` e `semIdentificacao`** (R3b): no documento, ao lado da lista (`Documento.guardados` e `Documento.semIdentificacao`).
- **O "lugar da norma" de cada peça** (R3b): `src/forma/lugar-da-norma.ts` diz a ordem da NBR 14724, a página nova pelo modelo e as quebras fixas, o que foge da norma numa lista (a peça fora da ordem e a quebra tirada ou posta) e onde entra uma peça nova. A falta da quebra entre duas peças é o "página nova: não" de antes. O motor monta a Abertura na ordem da lista.

## Resolvidas na R3g-2, a biblioteca manda, e o trabalho pode travar (15/12/2026)
As perguntas do grupo da R3g-2 em `pendencias.md`. O detalhe está em `documentos/estado/R3g-2.md`.
- **Um .apud editado em outro computador, com outra biblioteca** (R3c, "A decidir no código"): a obra **chega travada**, com a versão do trabalho. A ligação guarda a base (a impressão dos dados em que o trabalho e a biblioteca concordaram), e é por ela que o Apud vê que os dois lados mudaram; a correção daqui fica na biblioteca, para os outros trabalhos e para o "Destravar…". Se só um lado mudou, vale esse lado.
- **O Ctrl+Z não desfaz uma correção que chegou sozinha** (R3c, "A decidir no código"): **basta.** A correção chega ao abrir, antes de a pessoa escrever; o trabalho não guarda "esta obra mudou em tal dia". Quem quer a versão de antes trava a obra.

## Resolvidas na R3g-4, a lista única de tipos (15/12/2026)
As perguntas do grupo da R3g-4 em `pendencias.md`. O detalhe está em `documentos/estado/R3g-4.md`.
- **O que o tipo muda no motor, e o que cada tipo novo faz ali** (R3e): tudo o que o tipo muda mora numa linha por tipo (`src/documento/tipos-de-trabalho.ts`). Como o Artigo (sem a página nova "menos em artigo", e sem capa e folha de rosto num trabalho novo em ABNT): o Artigo, a Resenha e o Fichamento (a escolha do Francisco, 15/12/2026). Como o Trabalho de disciplina: o Trabalho de disciplina, o Estudo de caso, o Relato de experiência, o Relatório de estágio, o Projeto de pesquisa e o TCC (o estágio e o TCC também com o sumário). "Sem tipo" não liga nada e segue o modelo como um trabalho que não é artigo. O modo profissional da APA e a data de submissão continuam só do Artigo.
- **Os esqueletos que a pessoa salvou** (R3e): ficam em Documentos\Apud\Arquivos do Apud\Modelos (`.apudesqueleto`), sem se apagar; o Apud deixa de lê-los, e o código que só servia a eles saiu. Um esqueleto que o Francisco queira manter como tipo vira a ideia "tipos da pessoa", para depois da V2.
- **"Inserir › Esqueleto…" sai de vez** (Francisco, 14/12/2026, à noite; a leitura B): saíram "Esqueleto…" e "Salvar como esqueleto…" do menu Inserir, sem o nome "Seções de um tipo de trabalho…", e a escolha do esqueleto saiu do assistente. As seções de um tipo só entram ao criar o trabalho.
- **A versão do formato** (R3e): sobe, porque o arquivo passa a guardar os tipos novos; os 4 tipos de antes continuam valendo. A conversão só tira as dicas das seções (a orientação da 16d, que não saía no PDF, no Word nem no Markdown); o texto da pessoa não muda.

## Resolvidas na etapa 4, a direção visual (R4a a R4b-6, fechadas no repositório na R4c, 15/12/2026)
Eram o grupo "Etapa 4, a direção visual" em `pendencias.md`. O detalhe de cada decisão está em `documentos/consulta/reforma-decisoes-visual.md`.
- **A moldura** (largura da coluna do texto; a animação do deslize e do sumiço das barras no foco; o lugar do aviso; a cor do ⚙ de um bloco diferente): a coluna ficou com **580 px** (R4b-2); as gavetas abrem e fecham em 0,24 s, e o modo foco em 0,36 s, com a curva `cubic-bezier(.2,.8,.2,1)` (R4b-2); o aviso virou **um cartão no canto de baixo, à direita**, e não a barra de status (R4b-2); o ⚙ de um bloco diferente ficou em cobalto, sem fundo e sem ponto (R4b-2).
- **O modo foco e a Abertura** (a cor dos três tons; o "+" e a quebra de página; o contorno da página selecionada; os ícones da barra da tabela): os três tons (a frase do cursor, o resto do parágrafo, os outros parágrafos, estes abaixo de 4,5:1 de propósito) e os cinco comportamentos do foco (R4b-2); o "+" com um círculo de 20 px em cobalto, e a quebra como linha tracejada com o cadeado ou o ✕ (R4b-2); o contorno da página como o do bloco selecionado (R4b-2); a barra da tabela com oito ícones à vista, da Iconoir e da Lucide (R4b-1, R4b-2).
- **As obras** (o "Selecionar" e a barra das selecionadas; a marca da biblioteca, "faltam dados" e o cadeado; a ponta da janelinha; a cor da citação selecionada; "Usada em"; M-28): "Selecionar" e as ações viraram **um cartão no pé da coluna** (R4b-3); o cadeado da Iconoir na linha da obra, e "faltam dados" (depois, amarela, R4b-6); a janelinha da citação sem ponta (R4b-3); a citação selecionada com contorno em cobalto (R4b-3); "Usada em" como ligação em cobalto (R4b-3); M-28, o fundo da citação sem ocupar lugar no texto (R4b-3).
- **Configurar** (a cor e o tamanho do ponto de "diferente da norma"; os ícones dos assuntos; a etiqueta do "Ver elementos" e o número de palavras; listas sem caixa ao lado de campos com caixa): o ponto saiu — ficou só a cor do valor, em cobalto, com o nome da norma ao lado (R4b-3); os ícones da Iconoir nos assuntos, com "Geral" no lugar de "Mais usadas" (R4b-3); a etiqueta do "Ver elementos" na margem, ou em cima do bloco sem espaço, com o número de palavras na moldura do bloco selecionado (R4b-3); as listas sem caixa ficaram bem ao lado dos campos com caixa (R4b-3).
- **A tela Trabalhos** (os cartões e a prévia; a barra de seleção; a marca do trabalho de onde se saiu; o ícone das Preferências; o foco e o marcado na lista de tipos, M-4; cartões por linha acima de 1400 px): os cartões, a prévia e "Selecionar" como cartão no pé (R4b-4); a marca do trabalho de onde se saiu, com o contorno do bloco selecionado (R4b-4); o ícone das Preferências da Iconoir (R4b-1, corrigido na Biblioteca pela R4b-6); M-4 passou a valer para a lista de tipos que abre, dentro do formulário "Novo trabalho" (R4b-4); 5 colunas a 1400 px, 6 a 1680 px, 7 a 1920 px, 3 a 1000 px (R4b-4, R4b-5).
- **Do mapa** (M-75 e M-76): **M-75**, as bordas de campo, de botão e de círculo passam a #7F89A1 (claro) e #7D8393 (escuro), acima de 3:1; as linhas de divisória (cartões, listas, tabelas, gavetas) ficam abaixo de 3:1 de propósito, porque o conteúdo ao redor já mostra o que é cada coisa (R4b-5). **M-76**, a área de clique de todo botão passa a ter no mínimo 24 × 24 px, mesmo que o desenho seja menor; o desenho não muda (R4b-5).

## Resolvidas na etapa 5, o sistema de design (R5a a R5d, 15 e 16/12/2026)
Eram os itens 1 a 4 do grupo "Etapa 5" em `pendencias.md`. O desenho está em `documentos/consulta/sistema-de-design.md`.
- **As variáveis do `tema.css` e a escala** (os itens 1 e 2): a tabela de cores dos dois temas virou as variáveis de `src/tema/tema.css` com os nomes do sistema de design, e a escala juntou as medidas soltas (12 tamanhos de letra, 7 cantos, 9 alturas de botão e 16 sombras) em seis tamanhos de letra da interface, quatro do texto do trabalho, seis cantos, quatro alturas, onze espaços e cinco sombras (R5b no desenho, R5d no código, 16/12/2026). Nenhuma tela de hoje usa ainda as variáveis novas.
- **As peças ainda não desenhadas** (o item 3): os menus "Inserir ▾" e "Tabela ▾" abertos, o "?", a faixa "Modelo mudou", as janelas de juntar obras e de destravar foram desenhadas na R5a (15/12/2026). Construí-las em código é a R5e.
- **O interruptor** (o item 4): desenhado na R4b-6; a R5a acrescentou as cores com o mouse e sem poder mexer (`interruptor-hover`, `apagado`, `apagado-fundo`).

## Resolvidas na R5e-1, as peças comuns de base (17/12/2026)
Era parte do item 1 do grupo "Etapa 5" em `pendencias.md`. O detalhe está em `documentos/estado/R5e-1.md`.
- **As peças comuns de base, em código:** o ícone (pelo nome da função, com os traços da Iconoir, da Lucide e os quatro desenhados), o botão e o botão de ícone, o campo de texto, o campo com lista e o campo que falta, a escolha entre poucas e o círculo de escolha, o interruptor, a etiqueta, a marca de estado, o Selecionar e o vazio, em `src/pecas/`, com a galeria do `npm run dev`. Nenhuma tela de hoje as usa; o que falta (o menu, a janelinha, a janela, o aviso, a dica, o "?" e as seis da R5a) é a R5e-2.

## Resolvidas na R5e-2, as peças que flutuam e o fecho da etapa 5 (17/12/2026)
Era o grupo "Etapa 5" de `pendencias.md`, que saiu inteiro. O detalhe está em `documentos/estado/R5e-2.md`.
- **As peças que flutuam, em código:** o menu (e a lista do campo com lista, no lugar que a R5e-1 deixou), a janelinha, a janela (com a confirmação de perda), o aviso, a dica do mouse e o "?", em `src/pecas/`, com a regra "uma peça leve por vez" num lugar só (`src/pecas/camadas.ts`).
- **As seis peças da R5a na galeria,** com dados de mentira: "Inserir ▾", "Tabela ▾" (a 1400 e a 1000 px), o "?" do PDF/A, "Modelo mudou", Juntar obras e Destravar as obras. Ligá-las ao motor ficou para a etapa 6 (item 24 do grupo "Etapa 6").
- **Os itens 2, 3 e 4 do grupo** (as licenças, a faixa amarela e o "um passo mais claro") foram para o grupo "Etapa 6" (itens 23 e 26).

## Resolvidas na R6a, a moldura da tela de escrita (17/12/2026)
Eram os itens 23, 25, 26, 27 e 28 do grupo "Etapa 6" em `pendencias.md`, a segunda metade do item 7 e a parte da moldura do item 19. O detalhe está em `documentos/estado/R6a.md`.
- **A linha do cursor na mesma altura** (item 7, segunda metade): ao abrir ou fechar uma coluna, o texto desliza e a linha do cursor fica onde estava na tela (`src/telas/moldura/useTextoNoLugar.ts`).
- **A janela de 1000 px, a parte da moldura** (item 19): a barra de ferramentas encolhe (abaixo de 1360 px, os botões de inserir viram "Inserir ▾"; abaixo de 1100 px, três botões de formatação vão para o ⋯) e as colunas da direita ficam com 340 px. O resto do item 19 continua lá, com a parte de cada um.
- **As licenças na janela "Sobre o Apud"** (item 23): IBM Plex Sans (OFL), Iconoir (MIT) e Lucide (ISC), com o texto das licenças dos ícones.
- **O aviso no programa** (item 25): o `LugarDosAvisos` fica uma vez na raiz (`src/App.tsx`), e os avisos e as faixas da moldura e do editor viraram `avisar()`. As faixas das outras telas ficam para as partes delas (a lista está no registro).
- **As duas cores que pediam decisão** (item 26): a faixa amarela do campo que falta fica como está (abaixo de 3:1 no claro de propósito, decisão do Francisco de 16/12/2026); o escolhido da escolha entre poucas virou a cor `escolhida` (#FFFFFF no claro, #3E3E3E no escuro).
- **O contraste da linha marcada do menu no escuro** (item 27): `hover-marcado` passou de #36426B para #323D63, e a letra (4,75:1) e o atalho (4,82:1) passam de 4,5:1; a exceção saiu do teste de contraste.
- **A cor do véu das janelas** (item 28): o Francisco confirmou `veu-janela` como está (16/12/2026).

## Resolvidas na R6b, o texto e os blocos (17/12/2026)
Eram o item 15 (a parte do texto do editor), o item 18 e a parte "Inserir ▾" do item 24 do grupo "Etapa 6" em `pendencias.md`. O detalhe está em `documentos/estado/R6b.md`.
- **A letra do texto** (item 15, a parte do texto): o texto do trabalho, os títulos, a citação longa, a tabela, a legenda e a fonte da figura usam a IBM Plex Sans nos passos `texto-*`. A entrelinha e o tamanho do modelo só valem na Prévia e no PDF; o texto da tela não muda com eles.
- **M-28, o espaço antes da pontuação** (item 18): o fundo da citação no texto não ocupa lugar, e o ponto final encosta no parêntese.
- **O "Inserir ▾"** (item 24, a parte do Inserir): o botão da barra, o menu Inserir do cabeçalho e a "/" mostram a mesma lista (`src/editor/lista-de-inserir.ts`), com busca, três grupos, ícone, atalho e "ir até" para o que já existe e é único.

## Resolvidas na R6f, a tela Trabalhos (17/12/2026)
Eram os itens 4 e 6 do grupo "Etapa 6" em `pendencias.md`, a parte da cor da pasta do item 20 e a parte "quando o trabalho foi aberto" do item 10. O detalhe está em `documentos/estado/R6f.md`.
- **O "Desfazer" de apagar um trabalho** (item 4): o Apud não tira um arquivo da Lixeira do Windows (achar o arquivo certo lá, pelo nome e pela hora, não dá para conferir daqui). O trabalho fica escondido enquanto o aviso com "Desfazer" está na tela e vai para a Lixeira quando o aviso sai; se o Apud fechar antes, vai na hora (`src/telas/trabalhos/apagar-depois.ts`).
- **A prévia da primeira página** (item 6): medida no Chrome, custa de 20 a 350 ms por trabalho (o PDF inteiro é montado) mais uns 20 ms para desenhar; por isso não é feita a cada gravação, e sim na tela Trabalhos, uma por vez, para as que faltam ou ficaram mais velhas que o arquivo. Mora em "Arquivos do Apud/Prévias". Sem prévia, o cartão mostra a folha em branco com o nome.
- **A cor da pasta** (parte do item 20): uma de seis, no ⋯ da pasta, guardada em "Arquivos do Apud/Pastas.json" (versão 1, o exemplo em `src/arquivos/exemplos/pastas-versao-1.json`); renomear no Apud leva a cor; sem cor, azul.
- **Quando o trabalho foi aberto** (parte do item 10): lembrado com as preferências do programa, fora do .apud, para a ordem "Aberto por último".

## Resolvidas na R6g, Novo trabalho, Importar e Exportar (17/12/2026)
Eram os itens 5 e 10 do grupo "Etapa 6" em `pendencias.md`. O detalhe está em `documentos/estado/R6g.md`.
- **Salvar por cima de um arquivo aberto no Word** (item 5): o Windows recusa gravar; o programa agora reconhece o erro ("o arquivo está aberto em outro programa, como o Word") e o aviso diz o que fazer: "Não consegui salvar o documento do Word: ele está aberto no Word. Feche-o lá e tente de novo." Com "Tentar de novo", e só some pelo ✕. (Antes, o erro de exportar reaproveitava o aviso de salvar o trabalho e dizia "O texto continua aqui na tela".)
- **O que o Apud lembra** (item 10): a pasta onde se exportou por último e o último arquivo de cada formato, por trabalho, moram com as preferências do programa (`apud:exportar-lembrancas`, no armazenamento do navegador do programa), e não dentro do .apud; renomear ou mover o trabalho no Apud leva a lembrança junto. A janela "Salvar como" abre na pasta lembrada; a janela Exportar mostra o último arquivo de cada formato, com "Mostrar na pasta".

## Resolvidas na R6c, a Abertura, a tabela e as figuras (17/12/2026)
Eram a parte "a barra da tabela encolhendo" do item 19 e a parte "Tabela ▾" do item 24 do grupo "Etapa 6" em `pendencias.md`, mais os itens M-10, M-13, M-14 e M-29 a M-35 do mapa (`documentos/consulta/reforma-decisoes-ux.md`, seção 5). O detalhe está em `documentos/estado/R6c.md`.
- **A barra da tabela a 1000 px** (item 19): abaixo de 1360 px, Juntar e Separar vão para o "Tabela ▾", e o "Tabela ▾" fica no lugar do campo do tipo. A da figura fica só com "Figura ▾" e "Apagar".
- **O "Tabela ▾"** (item 24): ligado ao motor (troca Tabela por Quadro); o alinhamento das células, a borda inferior, a primeira linha como cabeçalho, a fonte da obra e as larguras das colunas moram na janelinha do "⋯", que segue a seleção.

## Resolvidas na R6d, o modo foco e o Localizar e substituir (17/12/2026)
Eram os itens 8 (onde a frase começa e acaba) e 17 (os cinco comportamentos do modo foco) do grupo "Etapa 6" em `pendencias.md`, o M-15 do mapa (`documentos/consulta/reforma-decisoes-ux.md`, seção 5) e a parte do Localizar do item 20. O detalhe está em `documentos/estado/R6d.md`.
- **A regra da frase** (item 8): termina em ponto, interrogação, exclamação ou reticências seguidos de espaço ou do fim do parágrafo, menos depois das abreviaturas comuns (p., pp., v., n., ed., org., orgs., coord., trad., cf., et al., etc., Dr., Dra., Sr., Sra., Prof., Profa.) e do número de ordem com ponto (1.2, 3.). Um ponto dentro de uma citação não termina a frase. A lista mora num lugar só, `src/editor/frases.ts`, com um teste por caso.
- **Os cinco comportamentos** (item 17): a linha do cursor um pouco acima do meio da tela, o texto sumindo no alto e embaixo, as citações só na cor, nada na tela ao digitar, e "Sair do foco", as palavras e "Salvo" ao mexer o mouse.
- **O Localizar e substituir** (item 20): a barrinha do Ctrl+F e o cartão do Ctrl+H, com "Substituir" e "Substituir todos".

## Resolvidas na R6h, as Preferências e a tela Modelos (17/12/2026)
Eram os itens 2, 11, 26 e 27 do grupo "Etapa 6" em `pendencias.md`, a parte "Preferências", "Exportar…" e "Mostrar na pasta" do item 25 e a parte "janela de importar dos modelos" do item 28, mais os itens M-44, M-65, M-66 e M-67 do mapa (`documentos/consulta/reforma-decisoes-ux.md`, seção 5). O detalhe está em `documentos/estado/R6h.md`.
- **Onde o e-mail para o Crossref é guardado** (item 2): já era uma preferência do programa (`apud:email-do-crossref`, neste computador), e não de uma obra ou de um trabalho; nada a converter. A janela Preferências lê e grava o mesmo lugar, então quem já o preencheu o encontra lá.
- **A pasta dos trabalhos trocada nas Preferências** (item 11): "Trocar…" leva tudo (os trabalhos, as pastas e a subpasta "Arquivos do Apud"): cada arquivo é copiado e conferido, e só depois que tudo chegou o Apud tira da pasta antiga. Se algo falha no meio, nada sai da antiga e ela continua valendo. Antes de copiar, o Apud confere se a pasta nova serve (vazia, ou uma pasta do Apud sem nomes repetidos) e para, dizendo quais nomes se repetem.
- **"Salvar" sem a janela do Windows** (item 26): decisão do Francisco (17/12/2026): fica como está. Toda exportação abre o "Salvar como", na pasta da última exportação do trabalho (registrado na seção 3.5 de `reforma-decisoes-ux.md`).
- **"Exportar…" e "Mostrar na pasta" no ⋯ do trabalho** (item 27 e parte do 25): o ⋯ ficou Mostrar na pasta · Exportar… · Renomear… · Duplicar · Mover para… · Apagar. "Exportar…" abre a janela Exportar sem abrir o trabalho no editor. "Travar as obras" vai para a R6j, junto com "Destravar" (decisão do Francisco).
- **A janela Preferências de verdade** (parte do item 25): no lugar da janelinha provisória da R6f.
- **A janela "Importar" dos modelos** (parte do item 28): refeita com as peças, sem as frases de explicação.

## Resolvidas na R6i, citar (17/12/2026)
Eram os itens M-21 a M-27, M-47 e M-74 do mapa (`documentos/consulta/reforma-decisoes-ux.md`, seção 5), a parte "Selecionar como ícone" do item 19 e a parte "o círculo único de Selecionar" do item 20 do grupo "Etapa 6" em `pendencias.md`, e a parte da `JanelinhaDaCitacao.tsx` do item 22.
- **O "@" procura no trabalho e na biblioteca** (M-23, M-24, M-69): a lista abre sob o cursor na peça `Menu`, com "Neste trabalho" e "Na biblioteca", a linha marcada sempre à vista; uma obra da biblioteca entra no trabalho ao ser citada; "Nova obra" abre um formulário curto (sobrenome, título, ano) sem sair da frase; colar um DOI traz a obra.
- **Várias obras numa citação** (M-22): "Outra obra" na janelinha (e o cartãozinho "outra obra · ou digite ;" logo depois de citar), com a página e o antes/depois de cada obra.
- **A janelinha da citação** (M-25, M-21): abre ao lado ou acima da citação sem cobrir o texto citado, com o mesmo jeito da janela; autores de mesmo sobrenome se distinguem pelo ano, pela letra e pelo título; o lápis leva a editar a obra.
- **A janela "Editar citação" refeita na peça `Janela`** (M-26, e o item (a) da pendência 34 que a própria R6i tinha aberto): cabe na tela (só o miolo rola, os botões ficam no pé); a fonte ("Obra", "Citação de citação", "Entrevista ou conversa") no alto; um cartão por obra com o nome, "Página", "Tempo" ou "Outro" e o número, e o detalhe recolhido (texto antes e depois, "Grifo nosso", "Tradução nossa"); "Na norma" embaixo. Prévia aprovada pelo Francisco em 17/12/2026.
- **A gaveta Referências** (M-27, M-47): lista com busca e ordem; a obra abre no lugar, com a referência e as ações; "Selecionar" (ícone a 1000 px), círculo nas obras e as ações num cartão no pé; cadeado cinza na obra travada; etiquetas "só neste trabalho" (cinza) e "faltam dados" (amarela).
- **O cartão da citação pelo teclado** (M-74): as setas até a citação abrem o cartão, como o mouse.
- **O aviso "Tab transformar em citação"**: virou o cartãozinho junto da frase (a mesma peça do "outra obra").

## Resolvidas na R6e, a Prévia (17/12/2026)
Eram os itens 7, 30 e 32 do grupo "Etapa 6" em `pendencias.md`, a parte da Prévia dos itens 19 e 20 e o M-43 do mapa (`documentos/consulta/reforma-decisoes-ux.md`, seção 5). O detalhe está em `documentos/estado/R6e.md`.
- **A Prévia ampliada e a lembrança da tela** (item 7): a Prévia sempre abre nos 560 px (ou como camada, abaixo de 1360 px), mesmo que tenha sido ampliada antes; o Apud não lembra a ampliação. (A outra metade, a linha do cursor na mesma altura ao deslizar o texto, foi feita na R6a.)
- **O véu não cobria o cabeçalho e a barra da tela de escrita** (item 30): as camadas da tela de escrita estão escritas num lugar só (`--camada-*` no `tema.css`), com um teste da ordem. O véu das janelas cobre o cabeçalho e a barra; os menus, as janelinhas e as dicas ficam na frente do véu.
- **A letra do Localizar no escuro** (item 32): `achado-atual` no escuro passou de #8A6A12 para #846512, e a letra sobre a palavra atual dá pelo menos 4,5:1 (o teste de contraste passou a exigir isso).
- **A Prévia por cima do texto, com "Ampliar"** (item 19) **e a Prévia redesenhada com os dois carregandos** (item 20).

## Resolvidas na R6j, as obras (18/12/2026)
Eram os itens 12 e 13 do grupo "Etapa 6" em `pendencias.md`, a parte "a lista da Biblioteca com o ⋯" e "o formulário da obra com o que falta marcado em amarelo" do item 20, o teste do menu "Levar…" do item 22, "Juntar obras" e "Destravar as obras" do item 24, "Travar as obras" do item 25, o campo do Crossref do item 33 e o (c) do item 34, mais os itens M-17, M-45, M-46, M-48 a M-53 do mapa (`documentos/consulta/reforma-decisoes-ux.md`, seção 5). O detalhe está em `documentos/estado/R6j.md`.
- **As telas da trava** (item 12 e parte do 25): o cadeado no alto da coluna Referências e em cada obra, "Travada" no formulário, a marca "Obras travadas" no cabeçalho, "Travar as obras deste trabalho" e "Destravar as obras…" no menu Arquivo e no ⋯ do trabalho (sem abrir o trabalho), e a janela "Destravar", com o antes e o depois de cada obra que mudou e a escolha "Atualizar" ou "Continuar travada". A obra que continua travada fica com a versão de agora como base, e a próxima abertura não a trava de novo.
- **"Juntar" e "Pôr na biblioteca"** (item 13 e parte do 24): a janela "Juntar obras" escolhe, campo por campo, o que fica; as citações de todos os trabalhos passam para a obra que ficou (num trabalho travado, só depois de destravar), com uma cópia do trabalho guardada antes. "Pôr na biblioteca" devolve a obra com o código de antes.
- **A Biblioteca com o ⋯ e o formulário com o que falta em amarelo** (item 20): a tela Biblioteca refeita e o formulário curto, com a referência pronta no alto.
- **O campo do e-mail do Crossref** (item 33): saiu do formulário; vale o das Preferências, que sempre gravou no mesmo lugar.
- **A dica da gaveta sem abas** (item 34c).
- **Colar levando a obra, o aviso de correção em outros trabalhos, os volumes à vista, "Exportar…" no lugar do menu "Levar…" e a confirmação de apagar** (M-17, M-49, M-50, M-51, M-52).

## Resolvidas na R6k, configurar (18/12/2026)
Eram os itens 1, 3 e 9 do grupo "Etapa 6" em `pendencias.md`, a parte "Modelo mudou" do item 24, o ⚙ do item 31, o "Ver elementos" ligado do item 25 e os M-36, M-37, M-38, M-40, M-41, M-42 (⚙) e M-67 (tela do trabalho) do mapa (`documentos/consulta/reforma-decisoes-ux.md`, seção 5). O detalhe está em `documentos/estado/R6k.md`.
- **O valor escrito à mão** (item 1): o motor aceita qualquer número dentro dos limites (tamanho de 6 a 72 pt, em passos de meio ponto; entrelinha de 1 a 3; recuo da primeira linha de 0 a 5 cm; recuo à esquerda de 0 a 10 cm…). Fora do limite, o campo diz o limite numa frase curta e guarda o valor de antes. A barra nunca escreve onde o PDF não muda ("sem efeito"): um teste percorre todos os blocos e campos em três modelos e compara o PDF.
- **A APA e os outros modelos no "diferente da norma"** (item 3): vale para a ABNT, a APA, o Vancouver e o modelo da pessoa, com teste de cada um ("na APA: 2").
- **O campo aberto com o menu junto** (item 9): o menu do campo da barra abre com "Todos os iguais · Só este" à vista.
- **O "Modelo mudou" na tela do trabalho** (parte do item 24): o aviso, a marca no cabeçalho e a janelinha de 468 px, ligados ao `o-modelo-mudou.ts`; a janela de antes saiu.
- **O ⚙ de um cartão e de uma linha da Abertura** (parte do item 31): na `Janelinha`.
- **O "Ver elementos" ligado** (parte do item 25): a barra já mostrava o `destaque`, mas o hover do botão quieto o apagava; a regra agora tem o mesmo peso (teste em `src/estilo/ver-elementos-ligado.test.ts`).

## Resolvidas na R6k-3, o motor do tamanho e do "como no texto" (18/12/2026)
Era a parte do motor do item 37a (o menu fica para a R6k-4). O detalhe está em `documentos/estado/R6k-3.md`.
- **O tamanho no "só este" de um parágrafo e de uma lista, e o parágrafo da APA que continua um título de nível 4 ou 5**: o motor aceita o tamanho no Parágrafo e nas Listas (no elemento e no "só este", de 6 a 72 pt) e o leva ao PDF e ao Word, cada linha no mesmo lugar nos dois; o "só este" (e o Parágrafo mudado em "Iguais") do parágrafo que continua o título chega ao PDF. O menu fica para a R6k-4.

## Resolvidas na R6k-2, um desfazer só (18/12/2026)
Era a parte do Ctrl+Z do item 37b em `pendencias.md`.
- **O Ctrl+Z não alcançava "O modelo mudou"** (item 37b): as decisões, como toda mudança de configuração, entram no histórico único, na ordem, junto com o texto; desfazer uma decisão traz de volta a pergunta e a marca do cabeçalho (`src/telas/desfazer-unico.test.tsx`).

## Resolvidas na R6l, o Editor de modelo (18/12/2026)
O detalhe está em `documentos/estado/R6l.md`.
- **O Editor de modelo no sistema de design** (parte da etapa 6): o alto, o índice "Regras do modelo" com "Só o que mudou" e a contagem por assunto, as regras em cartões, a Prévia no lugar das regras, o pé "N mudanças por salvar", capa, instituição, logo, imagem de fundo, idiomas, "Como citar" e estilo das referências nas peças comuns, e "Sair sem salvar?" e o nome do modelo nas janelas novas; os três arquivos de estilo antigos saíram. Um teste compara as regras de antes e de agora (ABNT e APA): nenhuma se perdeu.
- **A pergunta da pendência 37(f):** o Editor de modelo não passa para a página do bloco; fica com a coluna da direita.
- **O "como no texto" no Editor de modelo**: conta como valor comum no índice, no "Só o que mudou", no "Alterado" e no número de mudanças (`src/editor/como-no-texto-do-modelo.test.tsx`).

## Resolvidas na R6k-4, o menu do tamanho, da entrelinha e do alinhamento (18/12/2026)
Era o item 37a em `pendencias.md`.
- **O menu do tamanho de um parágrafo ou de uma lista** (item 37a): o menu dos campos da barra tem "Só este · Iguais · Trabalho todo", a frase do que muda, o interruptor "Citação longa acompanha o texto", o "Igualar" e as barras azuis na margem, com as funções do alcance (`src/modelos/alcance.ts`); o tamanho do Parágrafo e das Listas é deles, nas Configurações também (`src/telas/moldura/menu-da-barra.test.tsx`, `src/telas/menu-da-barra-desfazer.test.ts`, `src/modelos/alcance-pdf.test.ts`; o detalhe em `documentos/estado/R6k-4.md`).

## Resolvidas na R6m-1, as janelas que sobraram na escrita (18/12/2026)
Eram os itens 31, 34(b), 37(c)(d)(g, em parte) e 39(b)(c)(d, em parte) de `pendencias.md`; o detalhe está em `documentos/estado/R6m-1.md`.
- **O ⚙ de uma peça da Abertura enxuto** (item 37c): posição, tamanho e destaque, e o resto em "Opções avançadas…" (`linhasDoEngrenagemDaPeca`, `src/telas/pecas.test.ts`).
- **O resto de Configurações › Dados e o "+ Adicionar"** (itens 31 e 37d): `CamposDosDados` e `EscolhasDoAutor` em cartões; o "+ Adicionar" na peça `Menu`, com a segunda lista ao lado (`src/telas/menu-de-adicionar.test.tsx`).
- **As janelinhas do idioma, do termo e da nota** (item 34b) e as janelas do cronograma, das remissivas, da contagem, da troca de norma e da nota de rodapé: nas peças `Janelinha` e `Janela`; um teste barra o estilo antigo nessas telas (`src/telas/escrita-sem-pecas-antigas.test.ts`).
- **`.pc-nota`, `.pc-fora` e `.fora-*`** (item 39d): com as variáveis do sistema de design.
- **O índice do Editor de modelo e a Estrutura** (item 39c): cada um guarda a sua escolha de recolher (`src/telas/exibicao.test.ts`, `src/editor/estrutura-recolhida.test.ts`).
- **O ícone de "Idiomas"** (item 39b): o globo (`language`), escolha do Francisco.
- **A barra azul do menu do tamanho passava por cima do ⚙ e da alça:** enquanto as barras estão na margem, os dois somem (`src/editor/barras-do-alcance.test.ts`).

## Resolvidas na R6m-2, as obras que sobraram, as conferências e o "Sobre" (18/12/2026)
Eram os itens 28 e 38 em `pendencias.md`.
- **As listas da conferência** (item 28): "Sugestões", "Não veio" e "Ficou como texto simples" e a janela "O que foi colado" com as peças comuns; o "Ignorar até" é um botão com um menu (`src/telas/ConferenciaDoTexto.tsx`, `src/telas/conferencia-sugestoes.test.tsx`, `src/telas/obras-janelas.test.tsx`).
- **"Importar obras" numa janela** (item 38a): a janela, irmã de "Exportar obras", com o resumo de uma linha, o aviso depois de importar, "Usar neste trabalho" e "Conferir" na mesma janela; arrastar um arquivo abre a mesma janela (`src/telas/TrazerObras.tsx`, `src/telas/trazer-ligar.test.tsx`, `src/telas/obras/tela-biblioteca.test.tsx`).
- **O último tipo** (item 38b): saiu (`src/telas/obras-sem-pecas-antigas.test.ts`).
- **O crédito do citeproc-js** deixou de flutuar sob a lista vazia: fica no pé das três abas (`src/telas/sobre.test.tsx`, `src/telas/obras-sem-pecas-antigas.test.ts`).

## Resolvidas na R6m-1b, o "Voltar ao modelo" em Fora da norma (18/12/2026)
Era o item 42(f) de `pendencias.md`; o detalhe está em `documentos/estado/R6m-1b.md`.
- **"Voltar ao modelo" em cada linha de Fora da norma:** a linha do trabalho todo escreve o valor da norma (o que apaga a escolha); a de um bloco, de uma nota, de uma peça, da Abertura ou do título repetido tira só a exceção daquela propriedade (`src/editor/voltar-ao-modelo-no-texto.test.ts`, `src/telas/ForaDaNormaDoTrabalho.test.tsx`, `src/telas/configuracoes.test.tsx`).

## Resolvidas na R6n-1, apagar o que é de antes da reforma (19/12/2026)
Eram os itens 15, 21, 22 e 35, e partes dos itens 14, 37(e), 39(d), 40(a e b), 41(a e b) e 42(a, b e e) de `pendencias.md`; o detalhe está em `documentos/estado/R6n-1.md`.
- **A letra da interface é a IBM Plex Sans em toda parte:** a Open Sans saiu (o `@font-face`, a pasta `public/fontes/open-sans`, a linha de "Sobre o Apud"); a página inteira herda a letra nova (`src/tema/tema.test.ts`, `src/sem-pecas-antigas.test.ts`).
- **O tema não tem mais nada de antes da reforma:** o bloco "As cores de antes da reforma" dos dois temas, as variáveis `-antes`, `--veu`, as medidas sem `[escala]` e as variáveis sem uso (`previa-fundo`, `previa-escolhida` e `vazio-*` também saíram da ficha do sistema de design). Os 24 arquivos de estilo de antes da reforma saíram do índice (o que ainda valia foi para o arquivo da tela). Um teste olha o `src/` inteiro (`src/sem-pecas-antigas.test.ts`, com a lista em `src/tema/variaveis-de-antes.ts`).
- **As peças de hoje aposentadas:** `Janela`, `MenuSuspenso`, `SeletorDoIdioma`, `MenuDoTipo`, `src/editor/icones.tsx` e a Ajuda de `src/editor/`; `LinhasDaJanelinha`, `ErroDaJanelinha` e `Personalizar` de `Ajustes.tsx`; o `escopo` do `Menu` e o `escritaDoCampo`. O formulário da obra, o ⚙ e a alça dos blocos e o campo da letra passaram para as peças.

## Resolvidas na R6n-2, a dica do mouse, os botões pequenos e o fecho da etapa 6 (19/12/2026)
Eram os itens 16, 24, 29, 33, 36(c) e 39(b), e a dica do mouse do item 20, de `pendencias.md`; o detalhe está em `documentos/estado/R6n-2.md`.
- **A dica do mouse como cartão em todas as telas** (item 20): `data-dica="a frase"` no lugar do `title`, com um ouvinte só (`DicasDoApp`, em `src/pecas/DicaDoMouse.tsx`) que mostra o cartão do Apud; a dica não abre sobre um menu ou uma janelinha, fecha com o clique e com o Esc, e não repete o nome para o leitor de tela (`src/pecas/dicas-do-app.test.tsx`; `src/pecas/sem-dica-do-navegador.test.ts` barra o `title`).
- **M-76, os alvos pequenos** (item 16): a área de clique de todo botão tem no mínimo 24 × 24 px, sem mudar o desenho (`src/estilo/area-de-clique.css`, `src/estilo/area-de-clique.test.ts`); a medida no Chrome fica no repositório (`scripts/medir-areas-de-clique.mjs`).
- **O "?" do PDF/A** (item 24): já estava na janela Exportar desde a R6g; o item fecha.
- **A galeria das peças** (itens 29, 33 e 36c): `acoes` e `junto` na `EscolhaComDescricao`, `semFolga`, `focoInicial` e `semFechar` na `Janela`, o interruptor "Reduzir o movimento" na largura de uma janela e a dica do mouse.
- **O ícone de "Depois do texto"** no Editor de modelo (item 39b): segue o `apendice` (decidido no Projeto).
- **Os oito ícones que faltavam no menu Inserir** (pedido do Francisco no fecho): Quadro, Cronograma, Epígrafe, Referência cruzada, Referência da obra, Marcar no índice, Idioma do trecho e Espaço (`src/editor/lista-de-inserir.test.ts`).

## Resolvidas na R7c, a lista final da revisão (19/12/2026)
A R7c não mudou código: fechou as pendências que a revisão final (R7a e R7b, `documentos/revisao-final/`) conferiu no app e achou resolvidas.
- **O título de um .docx sem título declarado** (R2d, item 2): a janela Importar mostra o título lido (o nome do arquivo, no `zotero.docx`) num campo que se edita antes de criar (R7b).
- **O foco dentro do assistente** (R2d, item 3): "Novo trabalho" é uma janela só e abre com o foco no título (R7b).
- **O que a R4b-6 deixou pronto para desenhar em código** (item 20): o ícone das Preferências está na barra das três abas, o sinal de "Selecionar" é um só em todas as telas, as etiquetas têm o canto de 6 px, e o Editor de modelo tem o índice que recolhe e "Só o que mudou" (R7a e R7b). O sinal de "Selecionar" vira quadrado por decisão do Francisco de 19/12/2026: é a linha 41 da lista final.
- **As prévias de trabalhos apagados na subpasta "Prévias"** (item 25): são pequenas, ninguém as vê e não atrapalham (R7b).
- **O "Reduzir o movimento" ligado no meio de uma animação** (item 36, a e b): dura menos de 2 s; com o interruptor ligado antes, nenhum elemento tem transição nem animação (medido pela R7a no menu, na gaveta e na tela, e pela R7b nas telas dela).
- **As setas da banca** (item 37, f): já são os ícones `subir` e `descer` (`MembrosDaBanca.tsx`); o texto da pendência estava velho (R7a).
- **A obra "parecida" no Importar** (item 41, c): fecha como está. No uso, a repetida vem desmarcada na Biblioteca e marcada para "usar a que já está" dentro de um trabalho, e a falta da "parecida" não atrapalhou (R7b).
- **A janelinha da referência ao rolar o texto** (item 42, d): ela acompanha a referência ao rolar, e não fica solta (R7a).
- **O foco depois de salvar uma obra no formulário da gaveta** (R2d, item 4): ao fechar o formulário, o foco volta para "Editar" (ou "Nova obra"), e o Esc fecha o formulário, não a coluna (R8a, linha 13 da lista final).
- **As áreas com nome** (R2d, item 6): a barra de ferramentas e a tira de ícones ficaram dentro de áreas com nome; o menu aberto e o cartão do Ctrl+H também (R8a, linha 19).

## Resolvidas na R8b, salvar e apagar sem surpresa (19/12/2026)
Eram as letras a e b do item 43 de `pendencias.md` e as linhas 5 (o resto), 49, 50 e 64 da lista final; o detalhe está em `documentos/estado/R8b.md`.
- **A obra pela metade na coluna Referências** (item 43a): fechar a coluna (Alt+R, ✕, outro painel no lugar dela) ou sair do trabalho com uma obra começada guarda o rascunho e mostra "Obra não salva", com "Continuar", que reabre a coluna no formulário. O rascunho é daquele trabalho (não aparece na Biblioteca nem em outro trabalho).
- **A faixa "de onde vieram os dados" no rascunho** (item 43b): volta com o rascunho, na coluna e na janela da Biblioteca.
- **O trabalho que não salva** (linha 49): depois da 3ª falha seguida, um aviso que não some sozinho, com o motivo quando se sabe, "Tentar agora" e "Salvar uma cópia em…"; ele sai quando o trabalho volta a salvar.
- **O Ctrl+S** (linha 50): salva na hora e o ponto do "Salvo" pisca; se falhar, o aviso aparece na primeira falha. No Editor de modelo, abre a janela de salvar o modelo quando há o que salvar.
- **A obra apagada que voltava** (linha 64): apagar da Biblioteca lembra também as origens da obra; um trabalho antigo fica com a cópia "só neste trabalho", e "Pôr na biblioteca" esquece as origens lembradas.

## Resolvidas na R8d, a Prévia e o Localizar (19/12/2026)
Eram parte dos itens 32 e 37g de `pendencias.md` e as linhas 25, 26 e 59 a 63 da lista final; o detalhe está em `documentos/estado/R8d.md`.
- **A Prévia cobria o texto abaixo de 1360 px** (linha 25; escolha do Francisco de 19/12/2026, que substitui a de 15/12/2026): de 1200 a 1359 px ela fica ao lado do texto (encolhe, e a Estrutura sai enquanto ela está aberta); abaixo de 1200 px ela fica no lugar do texto, com a troca "Texto | Prévia" no alto (Alt+P e o ícone da tira também trocam).
- **O cartão do Ctrl+H cobria a ponta das linhas** a 1400 px (linha 26): passou de 340 para 312 px.
- **O Localizar só lia o texto corrido** (item 32, linha 59): agora acha também nas citações, como aparecem ("(Silva, 2020, p. 5)"), nas referências cruzadas e nas notas de rodapé; o "Substituir" pula as citações e as referências cruzadas e diz quantas ficaram ("3 em citações não mudam"). A Abertura continua no item 32.
- **"Ampliar" mudava de página** (linha 60): a Prévia guarda o ponto da página em pt, e não a altura da rolagem.
- **A Prévia abria numa página e pulava para a do cursor** (linha 62): abre direto na página do cursor; enquanto não fica pronta, o carregando.
- **"Página 18 de 33" ao lado do número 2 da folha** (linha 61): o alto diz "Página 2 · folha 18 de 33", ou um só quando são iguais ("Folha 3 de 33").
- **A amostra da página do bloco tirava as citações e não desenhava os espaços** (item 37g em parte, linha 63).

## R8c (inserir, a Abertura e a margem; 19/12/2026)
Linhas da lista final da R7c (`documentos/revisao-final/R7c-lista-final.md`); o registro é `documentos/estado/R8c.md`.
- **O Enter no item vazio da lista** (linha 56): o cursor vai para um parágrafo novo logo depois da lista (ou para o vazio que já estava ali), e a frase seguinte nunca entra num título nem num parágrafo com texto.
- **O Alt+N e o Alt+T** (linha 57): nota de rodapé e tabela, só no texto, mostrados no menu Inserir. O "/tabela 2x3" ficou de fora (decisão dele, 19/12/2026).
- **O grupo "Abertura"** (linha 58): no Inserir e na "/" (só quando se escreve o nome); "Adicionar à abertura…" saiu do menu Modelo.
- **A lista do Inserir** (linha 3): grupos menores, altura máxima de 420 px, a roda do mouse rola a lista (antes voltava ao topo).
- **O "+ Adicionar"** (linha 30): busca ao escrever, e a frase de "Página em branco" saiu.
- **Apagar vários blocos** (linha 53): sem aviso; o Ctrl+Z traz de volta (decisão dele, 19/12/2026).
- **A alça e o ⚙** (linha 23) e **os dois "+"** (linha 24) na Abertura e no texto.

## Resolvidas na R8e, as janelinhas (19/12/2026)
Eram os itens 34 e 43 de `pendencias.md` e as linhas 6, 7, 8, 37, 40 e o resto da 4 da lista final; o detalhe está em `documentos/estado/R8e.md`.
- **A página, o tempo e o "cap." na janelinha da citação** (item 34a): a página já estava à vista (R7u); "cap.", "Tempo" e "Outro" ficam em "Mais opções…", por decisão do Francisco (19/12/2026).
- **A janelinha que crescia para baixo** (item 43c): se o conteúdo cresce depois de aberta, ela se recoloca; aberta para cima, cresce para cima e não cobre a citação. E não abre mais por cima do cabeçalho (o resto da linha 4).
- **Uma regra só nas janelinhas de escrever** (linha 6): a nota, a citação, o termo do índice e a referência escrita à mão têm "Cancelar" e "Salvar"; o Esc, o ✕ e o clique fora fecham sem gravar e, com algo mudado, mostram o aviso com "Continuar".
- **A citação enxuta** (linha 7): o raro foi para os "⋯"; "tirar da lista de referências" virou "Não mostrar na lista de referências", no "⋯" da obra.
- **O ⚙ diz o alcance** (linha 8): "Só este" ao lado do título.
- **A obra sem autor** (linha 37): aparece pelo título na Biblioteca e na lista de obras da janelinha da citação.
- **"Remover nota" e "Remover citação"** (linha 40): letra vermelha sem fundo.

## Resolvidas na R8h, o Editor de modelo (20/12/2026)
Era o item 39 de `pendencias.md` (a letra a, a coluna "Regras do elemento" do Editor de modelo) e as linhas 68, 69, 70, 75, 76, 77 e 79 da lista final; o detalhe está em `documentos/estado/R8h.md`.
- **A coluna do Editor de modelo, com as linhas das Configurações** (linha 68 e item 39a): o nome à esquerda, o controle à direita, o alinhamento em quatro ícones, o número com a unidade, o mesmo "Opções avançadas"; a mesma peça (`Linha`) e a mesma conta (`cartoesDoPainel`), sem cópia. A frase fixa do alto saiu. Nenhuma regra se perdeu (a conta está no registro). O "Destaque" é a faixa B I U.
- **Um estado de salvar só** (linha 69): o rodapé ("Nada por salvar" ou "N mudanças por salvar"); o "ainda não salvo" do alto saiu.
- **O caminho e a origem** (linha 70): "ABNT › este modelo", sem "Em branco"; "Da ABNT" só na linha que difere, com o sinal "na ABNT: 2" e o "Voltar ao da ABNT"; os títulos dos cartões voltaram à ordem (o título da coluna é o nível 2 e os cartões, o 3).
- **O código que sobrou** (linhas 75 e 76): `LinhaDeCampo.tsx`, `escrever-na-barra.ts`, `lugar-da-norma.ts`, `useSeguirAAncora`, `aVista`, `abreParaCima`, `escritaDoPersonalizar`, `completarComUnidade` e os "campos de valor da barra", com os testes que só os conferiam.
- **O aviso "O modelo mudou" no `npm run dev`** (linha 79): o efeito agora aguenta rodar duas vezes (`useAvisoDoModeloMudou`); o mesmo defeito, o "+ Adicionar" sem o cursor na busca, também foi corrigido.
- **Os testes do PDF e as letras do computador** (linha 77), em parte: o compilador dos testes nasce num lugar só e uma guarda acusa a letra do computador que tome o lugar de uma do Apud. O que sobrou é o item 22 de "Sem parte ainda".

## Resolvidas na R9a, as telas da etapa 9 (20/12/2026)
As linhas W1 a W10 e W12 do roteiro no Windows; o detalhe está em `documentos/estado/R9a.md`.
- **O ícone de Preferências colado no ✕ da janela** (W1): a barra da tela inicial deixa o lugar dos botões da janela.
- **A lista sem o nome na janela estreita** (W2): saem o Modelo e o Tipo, a pasta termina em "…"; na Biblioteca sai o Tipo e a busca desce.
- **A tela do trabalho em meia tela** (W3, menos a barra "Texto | Prévia", que não se reproduziu): o cabeçalho encolhe, a barra cabe e as colunas abrem por cima do texto.
- **O Enter fechava a janelinha do DOI** (W4): o foco vai ao "Citar"; fechar sem citar tira o "@10…".
- **A alça levava só um bloco** (W5): leva todos os selecionados, na ordem.
- **A citação de obra apagada saía sem aviso** (W6): "N citações apontam para uma obra apagada · Ver" no Exportar.
- **A janelinha por cima da janela** (W7): abrir uma janela fecha a peça leve aberta.
- **O menu "⋯" no canto da janela** (W8): a peça cujo botão sumiu não vai para o canto, e o menu passa ao "⋯" novo da linha.
- **Abrir um trabalho antigo mudava a "Última edição"** (W9): a data só muda com uma edição da pessoa.
- **As miniaturas dos trabalhos apagados ficavam** (W10): saem com o trabalho e com a pasta.
- **A tela Trabalhos andava de lado** (W12): o lugar da barra de rolagem fica reservado.

## Resolvidas na R9b, citar e obras (20/12/2026)
As linhas W13 a W24 do roteiro no Windows; o detalhe está em `documentos/estado/R9b.md`.
- **O ";" só procurava nas obras do trabalho** (W13): procura também na Biblioteca, com a marca da estante, e a obra escolhida entra no trabalho.
- **A lista do "@" ia para a borda esquerda** (W14): a lista que abre no cursor tem a largura pedida e fica junto dele (também a "/" e o "#").
- **"(sem autor)" nas listas** (W15): a obra sem autor aparece pelo título no "@" e na aba Biblioteca.
- **A ordem do "@silva"** (W16): o primeiro autor antes do segundo.
- **A busca da aba Biblioteca dizia que a obra do trabalho não existia** (W17): ela aparece com "já neste trabalho".
- **O dado que falta não levava ao campo** (W18): o trecho amarelo leva ao campo, com o foco.
- **A conta do Exportar contava obras que não saem** (W19): só as citadas, as dos blocos e as marcadas.
- **O botão cortado** (W20) e **o campo de busca estreito** (W24): os botões não encolhem; o "Selecionar" fica só com o ícone na aba estreita.
- **O BibTeX perdia o "de" e o "da" do nome** (W21): o BibTeX e o RIS levam e trazem a partícula e o sobrenome composto sem mudar nenhum nome.
- **O que o marcado faz em "Importar obras"** (W22): a etiqueta diz "usa a mesma" ou "entra como nova".
- **O cartão aberto fora da vista** (W23): a coluna rola até ele caber.

## Resolvidas na R9d, o Windows (20/12/2026)
As linhas W25 a W28 do roteiro no Windows; o detalhe está em `documentos/estado/R9d.md`.
- **"Mostrar na pasta" abria Documentos** (W26): a linha do Explorador vai pronta, com só o caminho entre aspas.
- **Dois cliques num .apud não abriam o Apud** (W25): o instalador registra o .apud, com nome e ícone; abre com o Apud fechado ou aberto, e o de fora da pasta abre como cópia.
- **"Sobre o Apud" não mostrava a versão** (W27): a versão e o número do instalador, com "Copiar".
- **"Foi para a Lixeira" não dizia qual** (W28): "foi para a Lixeira do Windows", também na lista de atalhos.

## Resolvidas na R9c, textos, acabamento e o fecho da etapa 9 (20/12/2026)
As linhas W29 a W42 do roteiro no Windows; o detalhe está em `documentos/estado/R9c.md`.
- **O Word dizia "Apud" em "Autores"** (W29): a propriedade diz os autores do trabalho (sem autor, "Apud").
- **"com as mudança que você fez"** (W30): "com a mudança" e "com as N mudanças".
- **A cor da pasta só com o nome** (W31): cada linha do "⋯" mostra a amostra da cor.
- **"sum" trazia o Resumo antes do Sumário** (W32): no Inserir, no "+ Adicionar" e em toda lista com busca, o que começa pelo digitado vem antes do que só o contém.
- **As frases do "+ Adicionar"** (W33): a da folha de aprovação ficou só com quando ela é pedida; a da ficha catalográfica ficou (diz quando ela é pedida, e a ABNT não marca isso).
- **"Tirar da abertura" escondido no "⋯"** (W34): à vista no pé do ⚙ da peça, em vermelho.
- **"Juntar células" escondido** (W35): na janela abaixo de 1360 px, aparece na barra da tabela quando dá para juntar (e "Separar células" quando dá para separar).
- **O "Substituir" deixava a oração com minúscula** (W36): a troca acompanha as maiúsculas da palavra achada, como no Word, sem "Diferenciar maiúsculas".
- **O cartão do Ctrl+H cobria a ponta das linhas** (W37): ele mede o espaço livre e encolhe até 256 px.
- **Faltavam "Recortar" e "Copiar" no menu Editar** (W38).
- **O aviso de exportar obras com o caminho inteiro** (W39): o nome do arquivo, com "Mostrar na pasta".
- **O aviso cobria a linha do cursor** (W40): o texto sobe o que falta, e a escrita não desce para baixo do aviso.
- **Os autores do último trabalho em "Novo trabalho"** (W41): é de propósito (`documentos/consulta/reforma-decisoes-ux.md`, R3e; feito na R6g); ficou.
- **Dedicatória e epígrafe sugeridas para parágrafos do texto** (W42): a citação longa que vem depois de um parágrafo do texto não é mais sugerida para a Abertura.
- **A etapa 8 inteira, a conferir no Windows** (o antigo item 62 de "A conferir no Windows"): coberta pelo roteiro de uso de 19 e 20/12/2026, no Apud instalado no Windows do Francisco (37 passos, 31 bem, 6 com trabalho). O que o roteiro achou virou as linhas W1 a W42 da etapa 9, todas feitas, menos a W11 e a parte "Texto | Prévia" da W3, que não se reproduziram e estão em "Ver no uso" (com o passo do Windows no item "A etapa 9 inteira"). Os itens 63 (R9a), 64 (R9b) e 65 (R9d) de "A conferir no Windows" foram juntados nesse item, com o passo da R9c.
- **A citação mais quieta no texto** (do redesenho; iA Writer e Bear): feita na R10e (21/12/2026). A citação ficou só a letra em mel escuro, sem fundo; o fundo claro aparece ao passar o mouse ou ao selecionar. Junto, o kit "tinta e mel" ficou com bem menos amarelo (`documentos/estado/R10e.md`).

## Resolvida na R14h, o título da APA é um bloco (23/12/2026)
- **O título repetido no começo do texto não era um bloco** (parte da A-M12, "tudo como bloco no formato"): agora é um Título 1 com uma marca no arquivo. O detalhe está em `documentos/estado/R14h.md`.

## Substituída na R16, a colmeia que pinga (23/12/2026)
- **O ícone do programa, com as proporções da R10d e da R10g** (o antigo item 65 de "A conferir no Windows"): o ícone de papel saiu do programa. O ícone novo, um quadrado cor de mel com a colmeia escura, se confere no item 81. Os passos 1 a 4 do item 63, sobre os ícones, o logo e o carregando de antes, foram para o mesmo item.

## Conferidas no Windows do GitHub, com o programa montado (24/12/2026)
Desde esta data, a conferência no Windows é do Claude (decisão do Francisco: "Rode seus próprios testes do windows, se passar pode dar como resolvido"). As provas rodam em cada pull request, no check "Instalador Windows".
- **O pop-up "Anotar lendo" (R15e e R15h)** (o antigo item 87 de "A conferir no Windows"): sem salto ao crescer, trocar e arrastar pelos quatro cantos; o clique ao lado chega ao programa de baixo; por cima de um PDF em tela cheia; o lugar lembrado; salvar com o programa minimizado; fechar junto. Ficou aberto só o segundo monitor (item 87).
- **Os movimentos do pop-up (R15i):** o caminho inteiro de quem anota (abrir, colar, trocar o tipo e a obra, salvar, desfazer, fechar), num canto de baixo e num de cima, devagar e depressa; e os cliques ao lado do cartão no meio de cada movimento.
- **Importar, exportar e criar fichamento (R15f)** (o item 88 de "A conferir no Windows"): pelas janelas "Abrir" e "Salvar como" do Windows, olhando o que ficou no disco. O que a prova faz está em `documentos/estado/R15f.md`. Não há lá um arquivo saído do Notion de verdade nem o Word: ver "Ver no uso".

## Resolvida junto com o `CLAUDE.md` enxuto (24/12/2026)
- **Um quadro torto ao soltar a pastilha do pop-up "Anotar lendo"** (R15h; estava em "Ver no uso"): era do programa, e não da gravação da tela. O detalhe está em `documentos/estado/claude-md-enxuto.md`.

## Resolvida na R17b (24/12/2026)
- **O Ctrl+Z do editor dos trabalhos podia ter o mesmo defeito que o das anotações tinha** (o item 23 da lista; achado na R15c): tinha. O conserto das anotações agora vale para os dois editores (`src/editor/historico-firme.ts`), com um teste ao acaso em `src/telas/titulo-no-comeco-do-texto.test.ts`.

## Conferida no computador do Francisco (24/12/2026)
- **O Word e o corretor (R18a)** (o item 88 de "A conferir no Windows"): conferida a pedido dele, na versão 0.1.693, com um trabalho de teste. Na versão sem identificação, o Word não mostra o nome do autor (em Arquivo › Informações, o campo Autor diz "Apud Editor", o nome do programa). Com o programa reaberto, um clique no texto marca os erros que já estavam escritos. Passaram também a rolagem com F1 e Esc e o campo de autor vazio com sugestões. Os dois defeitos pequenos achados ali estão em `documentos/pendencias.md`, no grupo da etapa 18.

## Resolvida na R18b (24/12/2026)
- **A gaveta que se fecha montava de novo o que mostra** (o item 24 de "Sem parte ainda"; visto na R15d): agora o conteúdo que sai é o mesmo que estava à vista, com a rolagem onde estava. O teste está em `src/telas/moldura/colunas-que-andam.test.tsx`.

## Conferida no computador do Francisco (R18b, 24/12/2026)
Aprovada por ele na versão 0.1.706. Os consertos que os vídeos dele pediram entraram nos PRs 298 a 300.

89. **Os movimentos (R18b)** (`documentos/estado/R18b.md`). Com a versão de teste:
    1. Fechar o programa e abrir: aparece pronto, sem tela branca nem faixa preta?
    2. No relatório, abrir e fechar a Prévia e as Referências: deslizam liso e param no lugar, sem passar dele e voltar? Trocar de uma para a outra: a coluna muda de tamanho sem dar trancos nem parar no começo?
    3. Na Biblioteca, abrir e fechar uma obra.
    4. Em Exportar, passar por todos os formatos e abrir "Sai simplificado": o alto da janela não se mexe, e o pé desliza sem parar no meio?
    5. Abrir e fechar menus e janelas bem depressa: algo fica preso na tela?

## Resolvidas na R18c (24/12/2026)
1. **Colar um texto comprido não leva a tela até o fim do que foi colado:** o texto entra inteiro, mas a página fica onde estava. Visto duas vezes, com vários parágrafos de texto simples, num trabalho vazio e no meio de um trabalho. Causa provável, lida no código: `colarTexto` (`src/editor/colar.ts`) usa o `insertContent`, que não rola a tela; os outros caminhos do colar já pedem `scrollIntoView`. A linha é de antes da R18a.
2. **O corretor sublinha de vermelho o nome digitado no campo de autor** (R18a): falta `spellCheck={false}` em `src/telas/comecar/CampoDoAutor.tsx`, que serve ao Novo trabalho, ao Importar e aos Dados do trabalho. Conferir junto os outros campos de nome de pessoa, como o do orientador.
3. **A Prévia recomeça do zero cada vez que é aberta** (visto no vídeo do Francisco de 24/12): voltando das Referências, ela mostra "Montando as páginas…" por uns segundos, mesmo sem nada ter mudado no texto. Guardar as últimas páginas e mostrá-las já, refazendo por trás se o texto mudou.

## Conferidas no computador do Francisco (etapa 20, 25 e 26/12/2026)
A R20a, a R20b e a R20c ele deu por certas no uso. A pinça do touchpad não fazia nada em 26/12: consertada no PR 315, e ele a experimentou no mesmo dia ("funcionou").

- **A escrita em silêncio** (R20a; `documentos/estado/R20a.md`): escrever alguns parágrafos (ficou mais calmo? a moldura volta na hora certa?); citar com o "@" no meio da frase e clicar numa citação; criar um trabalho novo (a primeira linha convida a escrever?).
- **O texto na tela** (R20c; `documentos/estado/R20c.md`): as quatro letras (alguma borrada ou pequena?); um parágrafo justificado com citações (buracos?); copiar para o Word com Papel e Máquina; "Linha do cursor no meio da tela" por alguns minutos.
88. **O zoom do texto (R20b)** (`documentos/estado/R20b.md`). O Ctrl com a roda, os atalhos, a pinça do touchpad, o que não pode crescer e o tamanho que continua ao abrir de novo passam no Windows do GitHub; a pinça na tela de toque o Francisco já viu funcionar (26/12/2026). Falta sentir com os dedos:
    1. No touchpad, abrir e fechar a pinça sobre o texto: ele acompanha os dedos sem engasgar, e a frase que você olhava continua ali?
    2. A 125%, digitar "@" e clicar numa citação: o menu abre junto da palavra, no tamanho de sempre?

## Resolvido na R22b (26/12/2026)
- **Um modelo da pessoa feito a partir da APA, com a fonte mudada antes da R22,** guardava a lista de opções daquele dia e avisava que a Latin Modern saía do modelo. A letra e o tamanho agora são duas escolhas livres, também nesses modelos, e não há mais lista (`documentos/estado/R22b.md`).

## Resolvido na R24 (27/12/2026)
- **"1985. " no começo de um parágrafo virava lista, e o ano não era gravado.** Achado na verificação dos atalhos, em 27/12/2026; nunca esteve nas pendências (`documentos/estado/R24.md`).

## Resolvido na R25 (27/12/2026)
- **O contraste do programa inteiro e os temas de contraste do Windows** (saiu da R20c): a R20c tinha dado o fundo "Contraste" só à área do texto. Agora há "Mais contraste" em Preferências › Aparência, e o programa responde aos temas de contraste do Windows (`documentos/estado/R25.md`).

## Resolvido na R27a-2 (30/12/2026)
- **As equações sem painel nas Configurações e sem ícone na lista do "#"** (da R27a-1): o painel "Equações" tem as seis opções do modelo e a nova, e a lista do "#" mostra o sigma e a fórmula desenhada (`documentos/estado/R27a-2.md`).
- **O recuo do parágrafo que continua a frase depois da equação** (da R27a-1): a opção "Parágrafo depois da equação" começa sem recuo quando ele começa com letra minúscula.

## Resolvido na R27b (30/12/2026)
- **A equação do Markdown (`$…$`, `$$…$$`) não vinha** (item 4 do 16, trazer de outros programas): agora entra como equação, e também a do Word, a do LibreOffice e a das páginas da internet (`documentos/estado/R27b.md`).
- **No Word, a equação saía como o código LaTeX** (da R27a-1): agora é a equação do próprio Word.

## Resolvido na R27e-2 (31/12/2026)
- **A linha com uma fórmula alta** (da R27a-1): no PDF, os textos das células ficam na mesma altura (`documentos/estado/R27e-2.md`). No Word, continuam no alto.
- **A fórmula curta que quebrava no "×" numa coluna estreita** (da R27c): com o alinhamento "Pela vírgula", não quebra. Nos outros continua como antes, para as tabelas de hoje não mudarem.
- **A "Fonte" de uma tabela sozinha no alto da coluna seguinte** (da R27d-2): a última linha da tabela desce com ela.

## Resolvido na R27f (31/12/2026)
- **O marcador das listas na tela** (da R27c): em toda lista, a tela mostra o que sai no PDF ("a)" e "—" na ABNT), com o aval do Francisco (`documentos/estado/R27f.md`).

## Resolvido na R27h (31/12/2026)
- **Os números no Word** (item 101, da R27g), conferidos no Word do computador do Francisco (16.0.20625, em português): os nove .docx de prova abrem sem erro; o F9 mantém os números e o título da seção no cabeçalho; a equação larga sai inteira, com o número embaixo; o número da linha do algoritmo está na altura do passo; a conta longa se divide entre as páginas, com o número na última linha. O Word quebra sozinho a equação comprida dentro de parênteses comuns, e a letra dela não precisa diminuir.

## Resolvido na R27i (31/12/2026)
- **O título da seção na primeira página do texto** (item 102, da R27h), conferido no Word do computador do Francisco: a página do título do trabalho mostra o capítulo, antes e depois do F9, e as seguintes estão certas.
- **O traço das notas** (item 103), conferido no mesmo Word: o traço da nota e o da continuação na página seguinte começam na margem, com 5 cm; as notas no fim do capítulo saem sem traço.

## Resolvido na R27k (31/12/2026)
- **A marca dos autores no Word** (item 104, da R27j), conferida no Word do computador do Francisco: o * e o † do segundo autor ficam no alto, do tamanho dos primeiros, no PDF e depois do F9.

## Resolvido na R27-uso (31/12/2026)
- **A lista do "@" perto do pé da tela** (visto na R20b): a lista espera as obras para escolher o lado, como a do "#", e abre para cima quando embaixo não cabe.

## Resolvido na R27o-3 (02/01/2027)
- **O cronograma só numera os meses** (item 1 das que a 3n deixou, da 3n-4a): a janela tem "Mês inicial", opcional, e o quadro sai com os anos em cima e os meses embaixo.

## Resolvido na R27o-4 (02/01/2027)
- **O número do título que corre no parágrafo** (da R27o-3; APA, níveis 4 e 5): sai no PDF, no texto e no sumário, o do programa e o escrito à mão, como no Word. Muda o PDF de trabalhos que já existem; o Francisco disse "pode corrigir".
- **O número de um título centralizado do texto** (da R27o-3): no PDF, fica ao lado do título, e os dois no meio, como no Word.

## Resolvido na R27o-5 (02/01/2027)
- **A forma das referências que uma revista pede** (itens 40 a 43 da R27o): as aspas, o destaque, o ano, o volume, as páginas e as datas mudam por opções, em qualquer estilo; "[S. l.]" e "[s. n.]" podem não sair; e a data do Vancouver em português e espanhol sai na ordem do estilo.

## Resolvido na R27o-6 (02/01/2027)
- **O título de um código e o de um algoritmo** (da R27o-1): o Enter e o Tab levam ao programa e, da fonte, ao texto de baixo; o Shift+Tab volta.
- **A contagem da Abertura** (item 8, da 17c): a janela da contagem tem a linha dela.
- **"Lugar na página" da figura** (da R27o-4): fica entre as opções à vista de Ilustrações.
- **A vírgula depois de uma fórmula** (vista na R27o-1) não cai mais sozinha na linha de baixo.
- **A busca das Configurações** (da R27o-3) acha as opções do apêndice, do anexo, do glossário e do índice, e as das peças das folhas (R27s).
