# Pendências do Apud (para fazer junto com as próximas partes)

**Onde mora este documento (desde 05/12/2026):** aqui, no repositório (`documentos/pendencias.md`), e não mais no Projeto do Claude, onde se chamava claude/pendencias.md (escolha do Francisco, 05/12/2026). Cada PR atualiza esta lista no mesmo PR do código. O plano está em `documentos/plano-v2.md`, e o registro de cada parte, desde a 5f-1a, em `documentos/estado/`.

Lista curta de correções prontas ou combinadas que ainda não viraram PR. Ao começar uma parte nova, conferir esta lista. Ao fazer o PR de uma pendência, mover o item para "Resolvidas" e apagar o item de "Deixado por". (Atualizada em 05/12/2026, depois da 5f-3b: a próxima parte é a 5f-4.)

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

## Deixado pela 5f-3b (05/12/2026; documentos/estado/5f-3b.md)
1. **A conferir no Windows pelo Francisco**, no instalador do PR: inserir o bloco pelo Inserir e pelo "/", trocar a obra, "também na lista", escrever à mão, e apagar uma obra que está num bloco (a gaveta avisa).
2. **Nenhum teste renderiza a TelaDoTrabalho inteira**, e foi assim que o travamento de abrir o trabalho passou na main sem ninguém ver. Vale um teste de fumaça (abrir um trabalho no jsdom) numa parte futura.
3. **Para a 5f-4:** a gaveta mostra a obra que só está num bloco como "ainda não citada"; pode valer dizer "em 1 bloco".

## Deixado pela 5f-3a (05/12/2026; documentos/estado/5f-3a.md)
1. **A conferir no Windows pelo Francisco**, no instalador do PR: um trabalho de antes abre e salva (agora na versão 33), e o PDF sai igual.
2. **Para o Word (6):** o bloco é um parágrafo na forma da lista, já sem o número de um estilo numérico, com o espaço entre as referências antes e depois.

## Deixado pela 5f-2c (05/12/2026; documentos/estado/5f-2c.md)
1. **Para a 5f-4:** as telas de buscar pelo ISBN e pelo título (a lista para escolher, com "já está no trabalho") e o "colar no @" (`oQueFoiColado`). **Conferir no Windows** se a BrasilAPI e a Open Library respondem ao programa (o Crossref já responde); se uma recusar o pedido vindo do programa, passá-lo pelo lado do Rust (o plugin de rede do Tauri).
2. **A busca pelo DOI** passou a usar o pedido comum (`pedirJson`); nada mudou para a pessoa.

## Deixado pela 5f-2b (05/12/2026; documentos/estado/5f-2b.md)
1. **Para a 5f-4:** carregar a citation-js só quando a pessoa for trazer ou levar um arquivo (import dinâmico; ela pesa cerca de 69 KB comprimidos) e pôr a linha dela, com a da `moo` (BSD-3), na janela "Sobre o Apud" (`PECAS_DE_OUTROS`, src/telas/Sobre.tsx) quando ela passar a ir no programa.
2. **O que o BibTeX e o RIS perdem** está no registro (documentos/estado/5f-2b.md); a tela de levar pode dizer que o CSL-JSON é o formato sem perda.
3. **Para depois, se fizer falta:** o BibTeX clássico (o do abnTeX2), além do BibLaTeX.

## Deixado pela 5f-2a (05/12/2026; documentos/estado/5f-2a.md)
1. ~~**Para a 5f-2b**~~ **feito na 5f-2b:** BibTeX e RIS pela citation-js 0.9.0 (MIT; a moo é BSD e a whatwg-mimetype, MIT), passando pelo CSL-JSON da 5f-2a. Medido em 05/12/2026: o BibTeX traz bem o tradutor, a data original, o nome curto da revista e a coleção; o RIS traz o filme ("MPCT") como programa de TV e perde o diretor; levar para o BibTeX põe a tese em `@misc` e o capítulo em `@inbook`, com "[Online; accessed …]" no note. A `sync-fetch-undici` da citation-js serve para buscar endereços no Node e precisa ficar fora do pacote do navegador.
2. ~~**Para a 5f-2c**~~ **feito na 5f-2c:** o ISBN pela BrasilAPI (que junta a CBL, o Mercado Editorial, a Open Library e o Google Books), com a Open Library de reserva, e a busca por título no Crossref com a lista para escolher.
3. **Para a 5f-4:** a tela de trazer (o arquivo, a lista para conferir com as repetidas, "já está na biblioteca", "trazer assim mesmo" e as perdas) e a de levar (da biblioteca e do trabalho, em CSL-JSON, BibTeX e RIS).
4. **Os dados que só o Apud guarda** voltam da cópia mesmo quando a obra foi editada no Zotero, menos os que ficam dentro dos nomes (o nome conhecido e as partes da instituição, que voltam só com a cópia inteira; na jurisprudência, a jurisdição volta pelo tribunal).

## Deixado pela 5f-1b-2 (05/12/2026; documentos/estado/5f-1b-2.md)
1. **A conferir no Windows pelo Francisco**, no instalador do PR: um trabalho em ABNT e um em APA de antes abrem sem "o modelo mudou", e o PDF sai igual; cadastrar uma obra funciona como antes, e a biblioteca abre depois de fechar e abrir o Apud.
2. **Para a 5f-2:** o canal do vídeo não tem lugar no CSL-JSON (como os papéis da patente).
3. **Para a 5f-4:** os oito tipos na escolha do tipo, com os casos (filme ou vídeo, música ou podcast, entrevista, carta ou e-mail, programa ou conjunto de dados) e os papéis (direção, produção, intérpretes, roteiro, compositor, quem apresenta, quem entrevista, o destinatário).
4. ~~**A conferir com o Francisco**~~ **resolvido pela norma mais recente** (escolha do Francisco, 05/12/2026): "Destinatário:" no singular, como o exemplo da NBR 6023:2025; "Entrevistadores:" como a NBR 6023:2025; "[Álbum]" e "[Canção]" como a APA 7.
5. ~~**Um teste instável, de antes**~~ **resolvido na 5f-2a:** o PDF leva a hora da compilação, e os dois PDFs do teste saíam diferentes quando o relógio virava o segundo entre eles. O teste passa a hora fixa ao Typst (`creationTimestamp`).
6. **Para a 6 (Word):** nada novo.

## Deixado pela 5f-1b-1 (05/12/2026; documentos/estado/5f-1b-1.md)
1. **A conferir no Windows pelo Francisco**, no instalador do PR:
   - abrir um trabalho em ABNT e um em APA de antes: abrem sem a pergunta "o modelo mudou", e o PDF sai igual;
   - cadastrar uma obra na gaveta e no Painel (funciona como antes) e, depois de fechar e abrir o Apud, a biblioteca abre.
2. ~~**Para a 5f-1b-2:** os outros 8 tipos do grupo A~~ feitos na 5f-1b-2 (ver "Deixado pela 5f-1b-2").
3. **Para a 5f-2:** o relator, os papéis da patente e o texto da referência genérica não têm lugar no CSL-JSON (no Zotero, a Patente tem o "assignee"; o Caso não tem o relator).
4. **Para a 5f-4:** os seis tipos na escolha do tipo (botões e perguntas curtas) e os campos sem tela: as datas do julgamento e do depósito, os papéis da patente, o caso do verbete (dicionário ou enciclopédia) e o texto da referência genérica, com o itálico e o negrito.
5. ~~**A conferir com o Francisco**~~ **resolvido pela norma mais recente** (05/12/2026): o negrito da jurisprudência como os exemplos da NBR 6023:2025 (na publicação, quando há; no tipo e no número, quando sozinha) e a jurisprudência na APA como as decisões judiciais da APA 7 (11.4).
6. **Para depois:** o capítulo de um livro sem autor nem organizador entrar pelo título, sem negrito ("In: TÍTULO do livro"), como o verbete já entra (NBR 6023:2025). Não mudou na 5f-1b-1, para os PDFs de antes saírem iguais.
7. **Para a 6 (Word):** nada novo. As referências chegam prontas do processador (a genérica, já com o texto da pessoa).

## Deixado pela 5f-1a (05/12/2026; PR #106; documentos/estado/5f-1a.md)
1. **A conferir no Windows pelo Francisco**, no instalador do PR:
   - abrir um trabalho em APA de antes: "o modelo mudou" pergunta a "data da obra original"; aceitar ou recusar não muda o PDF;
   - abrir um trabalho em ABNT de antes: abre, e o PDF sai igual;
   - cadastrar uma obra na gaveta e no Painel (funciona como antes) e, depois de fechar e abrir o Apud, a biblioteca abre.
2. ~~**Para a 5f-1b:** os 14 tipos novos~~ seis feitos na 5f-1b-1 (ver "Deixado pela 5f-1b-1"); os outros 8, na 5f-1b-2.
3. **Para a 5f-2:** levar e trazer com `paraCslJson` (já com os campos novos e o `semForma`), `chavesLegiveis` para as obras sem chave e o nome conhecido (que o CSL-JSON não tem).
4. **Para a 5f-3:** a obra do bloco "Referência da obra" que fica só no começo não deve entrar nas letras 2020a e 2020b, como a "fora da lista".
5. **Para a 5f-4:** os campos novos no formulário (com o "+" dos campos raros), o "autor do livro" no capítulo (e o "+ Capítulo" de um livro de autores levando os nomes) e a marca "fora da lista" na gaveta e na janelinha da referência; a troca da chave legível.
6. **Para depois, com tela:** o idioma da obra e as maiúsculas dos títulos em inglês na APA (decisão 10).
7. **Para os Sistemas:** a obra "fora da lista" num estilo numérico sai, no texto, na forma autor e data do Apud (como a obra original de um apud); os Sistemas decidem a forma dela.
8. **O formulário guarda o que não mostra** quando o tipo não muda (desde a 5f-1a): ver no uso se algum campo escondido incomoda (por exemplo, um dado que veio de fora e a pessoa não vê para apagar). A tela da 5f-4 mostra os campos novos.
9. **Para a 6 (Word):** nada novo. Os campos novos chegam no texto da referência e na chamada da APA, já montados.

## Deixado pelo PR #104 (03/12/2026; claude/estado-v2-apagar-modelo-base.md)
1. **A conferir no Windows pelo Francisco**, no instalador do PR:
   - Apagar "Revista Psicologia Política": a janela diz que "[APA] Revista Psicologia Política" passa a valer sozinho; depois, o cartão dele diz "vem de APA 7", e o PDF de um trabalho feito com ele sai igual.
   - Abrir no Editor de modelo um modelo seu feito a partir do Em branco: os valores aparecem ("do Em branco") e mudam.
   - "Novo modelo…" › "Criar e editar": o editor abre com o modelo novo; "Só criar" fica na galeria.
2. Um modelo de baixo que já tem um problema impede apagar o de cima (com o motivo). Se acontecer no uso, dá para soltar pela soma das camadas, sem a conferência pelo resultado.
3. "Abrir a personalização do modelo pelo menu Modelo" e "Editor de modelo por níveis de complexidade" (notas de 02/12) continuam onde estavam no plano (claude/v2-notas-do-francisco-02-12.md).
4. **Para a 6 (Word):** nada novo. O PR #104 só mexeu nos modelos e nas telas deles; o PDF e o .apud (versão 29) não mudaram.

## Deixado pelo PR #105 (03/12/2026)
1. **A conferir no Windows pelo Francisco** (tirado da mensagem do commit; o registro do PR não diz o que ele já conferiu): colar, dentro de uma célula de tabela, um texto com Tab (por exemplo, um item numerado copiado do Word); o texto entra inteiro na célula do cursor, sem sobrescrever a do lado; e colar um trecho de uma planilha ou de uma tabela do Word continua preenchendo várias células.

## Deixado pela 5e (02/12/2026; PRs #98, #99, #101, #102 e #103; copiado de claude/estado-v2-etapa-5e-5.md em 05/12/2026)
1. **A conferir no Windows pelo Francisco (5e-5)**, no instalador do PR (as listas das partes de antes, 5e-1 a 5e-4, estão em claude/estado-v2-etapa-5-parte-4.md e em claude/estado-v2-etapa-5e-2.md, -5e-3.md e -5e-4.md):
   - **Painel › Biblioteca:** as obras dos seus trabalhos aparecem; a busca acha por autor; "usada em" mostra os trabalhos.
   - **Editar** uma obra e abrir um trabalho que a usa: a faixa "as obras mudaram" aparece.
   - **Cadastrar** uma obra nova (à mão e pelo DOI) e vê-la na gaveta de um trabalho (aba Biblioteca) e usá-la.
   - **Apagar:** uma obra em uso tem o botão desligado e diz em que trabalho; uma obra nova, que nenhum trabalho usa, apaga depois da confirmação.
   - **Fonte da obra…:** numa figura e numa tabela do texto, escolher a obra, a página e "Adaptado de": a fonte aparece no editor e na Prévia; desfazer (Ctrl+Z) tira a citação. Numa figura que já tem fonte escrita, a citação entra no fim.
2. ~~**As duas pendências da 5e-4, postas na 5f**~~ **feitas por dentro na 5f-1a** (ver "Resolvidas na 5f-1a"; as telas, na 5f-4).
3. **As pontas da 5e-3:** a conta dos campos usados quando a norma troca com o formulário aberto; o cartão da citação pelo teclado.
4. **Da 5e-1 (Z6 e Z8):** juntar obras repetidas e completar enquanto digita ficaram de fora (as obras parecidas dos trabalhos de antes ficam duas na biblioteca).
5. **A biblioteca ainda não tem:** lixeira nem desfazer do "Apagar" (a confirmação é a segurança); apagar uma obra que algum trabalho usa (fica desligado de propósito).
6. **A lista dos tipos de obra** (ideia 8) está em claude/v2-tipos-de-obra-5f.md. **O Francisco escolheu o grupo A inteiro, os 14, em 05/12/2026** (claude/prompt-v2-etapa-5f.md, "Escolhas do Francisco (05/12/2026)"); entram na 5f-1b.
7. **Para a 6 (Word):** a 5e só mexeu na biblioteca, nas telas e na fonte da ilustração (a fonte da figura já aceitava citações desde a 3l); nada novo para o Word.

## Deixado pela 5d (02/12/2026; PRs #94, #95, #96 e #97; mais detalhe em claude/estado-v2-etapa-5-parte-3.md)
1. **A conferir no Windows pelo Francisco**, no instalador do PR (um instalador por PR):
   - **5d-1a e 5d-1b (por dentro):** abrir um trabalho seu de antes: a Prévia e o PDF exportado iguais; depois de salvar (desde a 5d-3, o trabalho passa para a versão 28), abrir de novo; um trabalho novo em ABNT mostra as linhas "Obra original da citação de citação" e "Obras consultadas" nas Escolhas do autor.
   - **5d-2, a lista no editor:** a lista aparece como texto no bloco "Lista de referências", igual à do PDF; clicar numa referência, escrever à mão e exportar o PDF (o texto à mão sai); "Voltar ao automático".
   - **5d-2, a lista por capítulo:** no painel (Opções do bloco da lista), "Listas: ao fim de cada capítulo"; usar "Inserir as listas que faltam" e exportar o PDF (uma lista por capítulo, sem página nova e fora do sumário).
   - **5d-2, as marcas:** na gaveta, "adicionar nas referências" e "marcar como consultada" numa obra ainda não citada; ver as duas no PDF (a consultada, na lista "Obras consultadas"); tirar a marca.
   - **5d-2, a citação:** "+ texto antes e depois", "Escrever à mão…" e "Voltar ao automático" (o "Automático: …" aparece); `@nome 15, grifos no original` no "@"; no apud, "Ou escolha uma obra cadastrada".
   - **5d-3, a ordem:** clicar numa referência automática (só "Escrever à mão…"; Alt+↑ não a move); escrever uma referência à mão com outro sobrenome (ela vai para o lugar pelo texto), movê-la com os botões e com Alt+↑ e Alt+↓ (o Windows pode pegar essas teclas; os botões fazem o mesmo), "Voltar ao lugar automático" e exportar o PDF; no painel da lista (Opções), "Ordem: pelo ano" e "alfabética", na lista do editor e no PDF.
2. **Depois de "Guardar" o texto à mão de uma referência, a janelinha fica aberta** (mostrando o resultado) e fecha com Esc ou clicando fora. Ver no uso se incomoda.
3. **O texto à mão da referência guarda só itálico, negrito e endereço:** o sobrenome em versalete e o sobrescrito do texto montado se perdem ao escrever à mão. Ver no uso se faz falta.
4. **Os avisos "capítulo sem lista" são um por capítulo**, e a faixa fica alta quando são muitos; o botão "Inserir as listas que faltam" resolve de uma vez. Se incomodar, juntar numa frase só (os testes de `avisosDoTexto` esperam o começo da frase).
5. **"Inserir as listas que faltam" está na faixa de avisos do texto, e não no painel da lista:** o painel é do bloco que está com o cursor, e a faixa aparece onde o problema aparece.
6. **O "@" só entende o "depois"** (depois do localizador e da vírgula, `@silva 15, grifos no original`); o "antes" fica na janelinha da citação.
7. **Num estilo importado**, o "Automático: …" da citação e o da referência vêm do processador (a janelinha espera o worker); a conferência com o estilo de uma revista de verdade fica para o uso.
8. **A obra do apud na lista, na APA e na ABNT:** o valor de hoje é "só a obra consultada" (a NBR 10520:2023 e a APA 7, 8.6); alguns guias da ABNT pedem a original numa nota de rodapé, que o Apud não faz. Se pedirem, fica para os Sistemas (as notas).
9. **As consultadas, na ABNT e na APA, saem numa lista separada** (a NBR 14724 e a NBR 6023 não tratam delas). Se uma faculdade pedir junto, é a escolha "Obras consultadas: junto das referências".
10. **Para a 5e:** a lista das obras para escolher a original do apud (até 8) e a da gaveta são as que a biblioteca da pessoa vai ampliar; `obrasSemCitacao` é do trabalho (pronta para a biblioteca). **Feito na 5e.**
11. **Para o Polimento (decisão 36):** o voo da abelha da citação à lista de referências (escolha do Francisco, 02/12/2026): a lista como texto no editor já existe, então só falta o movimento.
12. **Para a 6 (Word):**
    - as listas chegam em `ListasProntas` (uma por bloco que sai e as consultadas, do mesmo worker, `doProcessadorNoWorker`), **já na ordem do modelo (5d-3)**; a referência à mão e a movida, pela mesma `comAsMudancas(referencias, bloco, listas.ordem)`;
    - a lista de cada capítulo: o título sem número, fora do sumário, sem quebra de página; as consultadas logo depois, com o título delas (`título das obras consultadas`);
    - o texto livre antes e depois, a citação à mão e a obra original chegam prontos nos pedaços da citação (`CitacaoMontada.pedacos`) e na `ListaPronta`;
    - o texto à mão de uma referência traz só itálico, negrito e endereço.
13. **Da 5d-3:**
    - **a "alfabética" ordena pelo texto como ele sai** (o sobrenome do primeiro autor e o que o estilo escreve depois); numa ABNT e numa APA do Apud, dá o mesmo que a do estilo. Serve mais para um estilo importado;
    - **"pelo ano" usa só o ano** (no mesmo ano, a ordem do estilo; sem ano, no fim);
    - **a escrita à mão entra no lugar pelo texto só numa lista que segue o texto**; com "pelo ano" ou num estilo numérico importado, fica no lugar da obra;
    - **para os Sistemas:** o valor "pela ordem em que aparecem no texto" da regra `ordem` e o número [1], [2] como jeito de separar o mesmo autor e ano (Vancouver); **para o modelo do MLA (depois da V2):** o título curto na chamada como esse jeito. As regras ficaram com espaço para os valores.

## Deixado pela 5c-2 (02/12/2026; PR #93)
1. **A conferir no Windows pelo Francisco**, no instalador do PR:
   - abrir um trabalho seu de antes: a Prévia e o PDF exportado iguais (a ABNT 23 não muda nada); depois de salvar, abrir de novo;
   - numa citação, escolher cada uma das quatro formas na janelinha e conferir a Prévia; editar a mesma citação na janela de citar e ver que a forma continua; digitar `-@` e um nome (só o ano);
   - o formulário da referência com o "+" (nome conhecido, sigla, jurisdição, nome abreviado da revista, repositório da tese e a lei publicada dentro de outra obra) e a lista na Prévia com esses dados;
   - Escolhas do autor na ABNT: "Sobrenome entre parênteses" nas duas formas, na Prévia e no PDF;
   - Painel › Lista de referências: fonte, tamanho e alinhamento, e o PDF exportado.
2. **A janela "o modelo mudou" mostra só a nota da revisão mais nova.** Quando o trabalho pula várias revisões do modelo, as notas das intermediárias não aparecem (a 5c-1 trocou o histórico inteiro por só a última, porque o texto passava da altura da janela). Ver no uso se faz falta um jeito de ver as outras (por exemplo, "ver as anteriores"); decidir com o Francisco no Polimento.
3. ~~**Para a 5d:** o lugar do texto livre antes e depois da citação (ideia 31)~~ **feito na 5d-2** (o link "+ texto antes e depois" na janelinha, embaixo da página, e as duas caixas sempre à vista na janela de citar).
4. **Para a 5e e a 5f:** o "+" do formulário (`pedacosDosCampos`, os botões `mais-campo` e `mover-mais`, `CampoDeTexto.raro/dica/grupo`) é o mecanismo dos campos novos; o sinal dos campos vazios (ideia 33) não foi feito e é da 5e. **O sinal dos vazios foi feito na 5e-3; o "+" serve aos campos novos da 5f.**
5. **Num estilo importado, as formas "nome completo" e "só o ano" valem** (a 5c-1), e a linha da janelinha grava a mesma forma; a conferência com um estilo de revista no uso fica para o Francisco (ver no uso).
6. **Para a 6 (Word):** nada novo. A 5c-2 só escreve nos mesmos dados da 5c-1 (a forma do autor, a sigla, a jurisdição, o repositório, a lei publicada e a forma da lista).

## Deixado pela 5c-1 (02/12/2026; PR #92)
1. **A conferir no Windows pelo Francisco**, no instalador do PR:
   - abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar (o trabalho passa para a versão 25), abrir de novo;
   - a faixa e a janela "o modelo mudou" com as 2 mudanças das iniciais (1 na APA): aceitar ou recusar;
   - um modelo seu (`.apudmodelo`) continua na página Modelos e funciona (ele é lido pela conversão da versão 4).
2. ~~Para a 5c-2 (as telas)~~ **feito na 5c-2** (PR #93): a lista está em claude/estado-v2-etapa-5-parte-2.md ("O que ficava para a 5c-2").
3. **Num trabalho antigo, as Escolhas do autor só mostram "Autores diferentes com o mesmo sobrenome"** depois que a pessoa aceita "o modelo mudou" (a cópia antiga não tem essa regra como escolha; a mudança da situação entra junto com as outras). Ver no uso se confunde.
4. **Num estilo importado, a sigla "apresentar na primeira citação" não vale** (a citação vem do processador); a lista do estilo leva o nome inteiro, com a jurisdição antes. Se pedirem, uma mudança por cima nova.
5. **A lei publicada dentro de outra obra, na APA:** sai como antes (pelo título e o ano), porque a APA não trata da lei brasileira. Se uma revista pedir outra forma, ver no uso.
6. **Para a 6 (Word):** a Lista de referências pode ter fonte, tamanho e alinhamento próprios: o estilo "Referências" do Word lê os mesmos valores do elemento `referencias` (`r.texto("referencias", "fonte")`, `r.medida("referencias", "tamanho")`, `r.texto("referencias", "alinhamento")`).

## Deixado pela 4b (01/12/2026; PRs #82, #83, #84, #85, #88, #89, #90 e #91)
1. **A conferir no Windows pelo Francisco**, no instalador do PR:
   - **4b-6c:** no Editor de modelo, "Instituição e logo" › "Escolher a imagem…" (a janela de arquivos do Windows e uma foto grande); "Pôr a logo no Topo da capa"; arrastar uma peça da capa do exemplo para outra faixa; salvar como modelo novo, criar um trabalho com ele (a capa com a logo e os dados preenchidos), arrumar a capa do trabalho à mão, trocar a logo do modelo e conferir que o trabalho continua com a logo antiga até aceitar "o modelo mudou".
   - **4b-1:** criar, duplicar, renomear e apagar um modelo; "Salvar como modelo" (o erro que ele viu antes foi corrigido); renomear o modelo e reabrir o trabalho.
   - **4b-2:** criar uma pasta e vê-la em Documentos\Apud; ⋯ › "Mover para…"; **arrastar um trabalho até a pasta com o mouse real** (depende de `dragDropEnabled: false` no tauri.conf.json, não testável fora do Windows); abrir um trabalho dentro da pasta, escrever, salvar e voltar para a mesma pasta; "Desfazer a pasta".
   - **4b-3:** "Mandar…" (a janela "Salvar como" abre e o arquivo é criado onde ele escolher); "Importar…" (a janela "Abrir"); **arrastar um `.apudmodelo` do Explorador para a página Modelos** (como o arrastar de arquivos do sistema está desligado na janela, conferir também que soltar um arquivo fora da página não faz o Apud sumir); num trabalho real, o selo "Modelo novo", a faixa e a janela "o modelo mudou", aplicando e recusando.
   - **4b-6b:** no Editor de modelo, D · Ano e página › "Ano: não mostrar" (o exemplo e a Prévia); G › "Trocar o estilo…" com uma revista do catálogo (a Prévia e a nota nas partes da chamada); salvar como modelo novo e reabrir.
   - **4b-6a:** Modelos › ⋯ da APA › "Editar o modelo": mudar o recuo da citação longa e ver na Prévia, "Salvar como modelo novo…"; no modelo novo, mudar outra coisa e "Salvar modelo" (o arquivo em Documentos\Apud\Modelos); um trabalho com o modelo mostra "o modelo mudou" depois.
   - **4b-5:** o ⚙ de uma citação longa: "Personalizar…" no recuo (3,5) e no espaço ("6 pt" e "1,5 linha"), e o efeito na Prévia; inserir um Espaço (Ctrl+Shift+Enter) e usar ½ e "Outro…"; no painel (Opções do bloco), trocar um espaço pela lista e por "Personalizar…"; exportar o PDF e conferir os valores.
   - **4b-4:** o tamanho do instalador (~3 MB a mais, por causa do catálogo de estilos); "Novo modelo…" › "O da revista": a busca responde na hora e escolher um estilo funciona (o decodificador .wasm no programa instalado); "Importar um arquivo .csl…" (o seletor do Windows); criar um modelo com o estilo de uma revista, usar num trabalho e exportar o PDF.
2. **O arrastar usa o DnD do HTML5.** Se no Windows não pegar mesmo com `dragDropEnabled: false`, o ⋯ › "Mover para…" continua funcionando; decidir com o Francisco.
3. **Nome "Modelos" é reservado** (a pasta dos modelos): não pode ser pasta de trabalhos. Pastas escondidas (com ponto) não aparecem.
4. **Para o polimento (decisão 26):** só um nível de pastas (a decisão 14 pedia assim); ver no uso se faz falta mais de um. A lista geral mostra só os trabalhos fora das pastas ("Todos os seus trabalhos estão dentro das pastas acima.").
5. **Para a 6 (Word):** nada novo. A 4b-2 só mexeu em onde o arquivo fica, e a 4b-3 em como o modelo chega e muda.
6. **Da 4b-3:** "Agora não" na janela "o modelo mudou" não registra recusa (a faixa volta a cada abertura até a pessoa decidir); um arquivo solto fora da página Modelos é ignorado (`main.tsx`).
7. **Da 4b-4:** o catálogo de estilos do Zotero é uma fotografia (commit aa3089d8, 01/12/2026): gerar de novo a cada versão do Apud (`npm run catalogo -- <clone de citation-style-language/styles>`; o clone raso basta). Estilo de notas aparece desabilitado na busca até a parte Sistemas. O estilo da revista usa só o que o estilo faz; as regras da chamada do motor do Apud (separador, et al. da chamada) não valem nele (ver "Deixado pela 4a-3"): o Editor de modelo (4b-6) deve esconder ou avisar.
8. **Da 4b-5:** a **entrelinha** (1 | 1,5 | 2) continua só com os três botões, sem "Personalizar…" (nenhum valor fora deles era pedido; ver no uso). O "Personalizar…" do **Editor de modelo (4b-6)** deve usar a mesma lista (`valoresComuns`, `ListaComPersonalizar`) em todas as regras de medida e de espaço, inclusive o espaço entre as referências e o recuo da lista de referências. O recuo da primeira linha: "Sim" só acende quando o recuo é o do Texto; qualquer outra medida acende o Personalizar.
9. **Da 4b-6a:** ~~mover e apagar as peças no Editor de modelo~~ **feito na 4b-6c** (na capa, na folha de rosto e na de aprovação, arrumar o exemplo escreve as peças do modelo; na página de título da APA, só a forma). O "escrever diferente só aqui" e o "+ Texto" continuam escondidos (são do trabalho). Os menus do cabeçalho não aparecem no editor; o texto de exemplo pode ser mexido, mas não é salvo. O aviso de norma no alto do painel e o da linha repetem a mesma frase (como no trabalho): ver no polimento se fica só um.
10. **Da 4b-6b:** ~~juntar as regras `referências, …` e `estilo, …`~~ **feito por dentro na 5c-1** (onde eram iguais). ~~Com outro estilo que não o da ABNT do Apud, as `referências, …` que só o abnt.csl tem têm valor e não mudam nada: a nota na tela~~ **feita na 5c-2** (`notaDoEstilo`).
11. **Da 4b-6c:**
   - **"Tirar a logo"** só aparece quando a logo é do próprio modelo: uma logo herdada do modelo de cima não tem como ser tirada num modelo de baixo (o formato não tem "sem logo"). Ver no uso se faz falta.
   - **A logo copiada para o trabalho** entra ao salvar, enquanto o modelo ainda tem aquela logo. Um trabalho arrumado à mão antes da 4b-6c e nunca salvo de novo, cujo modelo troque a logo, ainda mostra "Logo não encontrada no arquivo"; basta abrir e salvar o trabalho antes de trocar a logo do modelo. Caso raro; ver no uso.
   - **O texto do exemplo** continua sem ser salvo (só o modelo é salvo); os dados da instituição escritos no exemplo (na peça da capa) também não vão para o modelo: o lugar deles é "Instituição e logo".

## Deixado pelas provas (30/11/2026)
1. **Conferência dos dois .docx no Word de verdade: feita em 30/11/2026, pelos prints do Francisco.** Os 8 itens saíram certos, e o Word não perguntou nada ao abrir (claude/prova-v2-word.md, "O que o Word mostrou"). A decisão 33 fica como está. Fica só um detalhe **para a 6a:** tirar o ponto do fim dos títulos 4 e 5 da APA na entrada do sumário do Word.
2. ~~Para a 5c: testar as maiúsculas nos títulos~~ **feito na 5c-1** (ver "Resolvidas na 5c-1").
3. **Para a 5f:** ~~conferir a licença e o que a biblioteca citation-js cobre (BibTeX e RIS)~~ **a licença foi conferida em 05/12/2026: MIT** (os pacotes `@citation-js/core`, `plugin-bibtex` e `plugin-ris`, versão 0.9.0), livre sem condições, sem decisão do Francisco. **O que a biblioteca cobre (os campos e as perdas) continua a conferir na 5f-2.**
4. **Licença do próprio Apud** (decisão do Francisco, sem pressa): o repositório ainda não declara licença. A CPAL do citeproc-js deixa a escolha livre. Lembrada de novo na 5a (01/12/2026); continua aberta.
5. **Plano do projeto (Claude Doc, https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK):** pode ganhar uma linha com o motor escolhido (citeproc-js pela CPAL) e o resultado das provas, se o Francisco quiser.

## Deixado pela 3j-1 e pela 3j-2 (30/11/2026)
1. **A conferir no Windows pelo Francisco (3j-2):** digitar muito rápido logo depois do Enter numa célula de texto da errata ou das listas; o seletor de data no idioma do Windows; arrastar as peças da folha de aprovação com o mouse real.

## Deixado pela 3k-1a (30/11/2026; PR #59)
1. **O "Figura 1.1" na referência cruzada do editor** (pelo Chrome ou pelo Windows): conferido só pelos testes. O Francisco confere no Windows ao ligar "Ilustrações › numeração: por capítulo".
2. **Frente e verso, para a 6 (Word):** a folha em branco que o PDF põe antes da seção primária em página ímpar vira, no Word, a quebra "página ímpar" da seção (sem folha em branco escrita). O mapa de cada regra para o Word está em src/conversor/numeracao.ts (`numeracaoDasPaginas`, `paginaImpressa`).
3. **Para a 6 (Word):** a ficha catalográfica que não conta e não mostra o número (3k-2, marca `<apud-sem-numero>`) vira, no Word, uma seção com o cabeçalho vazio, como a folha de rosto.

## Deixado pela 3k-1b (30/11/2026; PR #60)
1. **Para o modelo de MLA (depois da V2):** a ordem das peças da página de título é fixa (`ORDEM_DA_PAGINA_DE_TITULO`, em src/conversor/pecas.ts), com o título primeiro. O MLA pede nome, professor, disciplina e data, à esquerda, e o título depois. Hoje isso só sai arrumando a folha (o caso `marcas-do-mla-apa` faz assim). O modelo de MLA vai precisar que a ordem dos campos venha do modelo, e o "espaço antes" do título em zero.
2. **Para a 6 (Word):**
   - a lista com números vira texto com a marca "sobrescrito";
   - a nota de rodapé da afiliação vira uma nota do Word com a marca própria (\*, †, …; o formato "chicago" ou a marca escolhida em cada nota);
   - as notas do texto recomeçam em 1;
   - a chamada repetida (o segundo autor da mesma afiliação) não existe pronta no Word: lá ela vira uma referência cruzada à nota (o campo NOTEREF, sobrescrito);
   - na versão sem identificação, a afiliação não sai (3k-2);
   - os dados estão em `afiliacoesDoTrabalho` e nos `pedacos` de `textoDaPeca`.

## Deixado pela 3k-2 (30/11/2026; PR #61)
1. **A conferir no Windows pelo Francisco:**
   - os números sobrescritos ("¹˒²") e as marcas \*, † e ‡ na prévia "Como sai" e na nota de rodapé, com as fontes do Windows;
   - num trabalho ABNT, "Várias afiliações…" com dois autores de afiliações diferentes, e a nota no PDF;
   - Modelo › Página e numeração…: frente e verso e papel Carta, na Prévia.
2. **Para o polimento (decisão 26):** o painel da página tem cinco seções numa coluna só. Se ficar comprido, a revisão de usabilidade julga se a página merece um lugar próprio (como a "Configuração da página" do Word).
3. **Na lista de afiliações, o número da tela é o lugar na lista**, e o do PDF segue a ordem dos autores. A prévia "Como sai" mostra o do PDF. Se confundir no uso, uma saída é a lista se pôr sozinha na ordem do PDF (decidir com o Francisco).

## Deixado pela 3l-1 (30/11/2026; PR #62)
1. **A tabela longa do IBGE no pé da página pode não se acertar** (já existia; vale para qualquer tabela da ABNT e para o quadro, que herda a continuidade). Quando só a primeira linha cabe no fim da página, o "(continua)" aumenta o cabeçalho, a tabela pula para a página seguinte, o "(continua)" some, e ela volta: o Typst para depois de 5 tentativas ("layout did not converge") e a tabela sai repetindo o título sem o "(continua)". A correção mudaria o PDF das tabelas de hoje (por exemplo, guardar sempre o lugar do "(continua)"): **decidir com o Francisco** em que parte entra. Na 3m (30/11/2026), o Francisco preferiu deixar fora; a recomendação do Claude é uma parte curta própria, no Opus.
2. **A parte seguinte da tabela longa na "largura do conteúdo"** (sem larguras escolhidas) fica encostada à esquerda nas páginas seguintes (já existia: o `align` do Typst não alinha os pedaços de um bloco que passa de página). A tabela com larguras já sai no lugar (usa um recuo). Corrigir mudaria o PDF das tabelas longas de hoje: decidir com o Francisco.
3. **Para a 6 (Word):** a largura de cada coluna em `larguraDasColunas` (cm, ou "automática": largura do texto, ou "AutoAjuste ao conteúdo" na largura do conteúdo); os fios em `fiosDaTabela` (o quadro com todas as bordas). Os dois estão em src/conversor/tabelas.ts.
4. **O `il.larguraDoTexto` das figuras** (src/conversor/typst.ts) faz 21 cm menos as margens, sem olhar o papel Carta (a largura padrão da figura no Carta sai um pouco menor). A conta certa já existe em `larguraDoTextoNaPagina`. Corrigir muda o PDF de figuras sem largura no papel Carta: decidir com o Francisco (pequeno; pode entrar na 6a).

## Deixado pela 3l-2 (30/11/2026; PR #63)
1. **A conferir no Windows pelo Francisco:** arrastar a divisa entre as colunas com o mouse de verdade, no instalador (o cursor de redimensionar e o balão com os números).
2. **Para o polimento (decisão 26):**
   - a barra da tabela tem muitos controles; abaixo de 1180 px os botões com ícone ficam só com o ícone, e ela cabe em duas linhas a 1000 px;
   - a revisão de usabilidade pode julgar se parte dela vai para um menu "⋯" (por exemplo, "Fio embaixo" e "Primeira linha é o cabeçalho").
3. **Para a 6 (Word):** nada novo. A 3l-2 só escreve nas mesmas larguras e na mesma espécie da 3l-1.

## Deixado pela 3m-1 (30/11/2026; PR #64)
1. **Para a 3m-2:** feito (PR #65): o Ctrl+Alt+número desligado, o Ctrl+Shift+7 e 8 trocados, o aviso das exceções, o menu de estilo do Apud, a dica da linha vazia e a linha "Recuo dos parágrafos seguintes" na janelinha.
2. **A conferir no Windows pelo Francisco:** o Ctrl+Shift+Enter do Espaço com o teclado de verdade (o Ctrl+Shift pode trocar o idioma, e o Windows pode engolir o "apertar" de combinações com Ctrl+Shift: ver a 3m-3) e o Shift+Enter dentro da citação longa e do item de lista.
3. **Para a 6 (Word):**
   - o Espaço vira espaço antes do bloco seguinte, em pontos (`espacoEmPontos`; desde a 4a-1, também meia linha e pontos);
   - os parágrafos da citação, cada um com o recuo da primeira linha (`paragrafosDaCitacaoNoWord`);
   - a linha do Texto em pontos (`alturaDaLinhaEmPontos`);
   - todos em src/conversor/fluidez.ts.
   - **Os parágrafos seguintes de um item de lista** (`ItemDeLista.maisParagrafos`) viram parágrafos do Word sem número, com o recuo do texto do item (na lista do Word, "sem marcador" na mesma lista).

## Deixado pela 3m-2 (30/11/2026; PR #65)
1. **Ctrl+Shift+número no Windows: resolvido na 3m-3** (o 0 funcionava só no "soltar"; os outros números já funcionavam).
2. **Para o polimento (decisão 26), para a revisão de usabilidade julgar:**
   - o aviso das exceções flutua no pé da tela, por cima do texto, e some em 10 s: ver se atrapalha;
   - Ctrl+Shift+Enter no meio de um parágrafo o divide em dois, com o Espaço entre os pedaços (como o Enter faz; comportamento da 3m-1);
   - numa célula de tabela, o menu de estilo fica desabilitado mostrando "Parágrafo" (a célula é um parágrafo): talvez mostrar "Tabela" ou esconder;
   - a faixa "No PDF: …" da barra fica cortada a 1000 px quando o nome do estilo é longo (já era assim).
3. **Para a 6 (Word):** nada novo. A 3m-2 só escreve nas mesmas peças da 3m-1.

## Deixado pela 3m-3 (30/11/2026; PR #66)
1. **A conferir no Windows pelo Francisco:** o Alt+Enter e o Enter que sai da lista, com o teclado de verdade (só o Ctrl+Shift+0 foi confirmado).
2. **Para o polimento (decisão 26):** o Enter no fim de uma citação ou de um título **com texto** ainda cria um parágrafo novo, que pode deixar uma linha vazia antes do parágrafo que já existia embaixo (o Alt+Enter vai direto ao de baixo). Ver no uso se incomoda.
3. **Para a 6 (Word):** nada novo.

## Deixado pela 5a-1 e pela 5a-2 (01/12/2026; PRs #67 e #68)
1. **A 5a-3: feita** (PR #69; ver "Resolvida na 5a-3", acima).
2. **A conferir no Windows pelo Francisco**, no instalador do PR: o crédito ao abrir o Apud, a janela "Sobre o Apud", a lista na Prévia em ABNT e em APA (na APA, com a segunda linha de cada referência recuada 1,27 cm) e o PDF exportado.
3. **O estilo importado (para a 4a): feito na 4a-3** (PRs #72 e #73; ver "Resolvida na 4a-3", acima).
4. ~~Para a 5c: a lei como "bill"~~ **feito na 5c-1** (ver "Resolvidas na 5c-1").
5. **Para o polimento (decisão 26):** os endereços da janela "Sobre o Apud" são texto para copiar. Para abrir o navegador, o Tauri precisaria do plugin "opener" (um componente novo).
6. **Para a 6 (Word):** a lista pronta (`ListaPronta`, src/citacoes/lista.ts), com cada referência em pedaços com as marcas e o endereço, vira um parágrafo do Word por referência, com o recuo do modelo. O conversor do Word pede a lista pelo mesmo worker (`listaDoTrabalhoNoWorker`; desde a 4a-3b, `doProcessadorNoWorker`, que dá também as citações de um estilo importado; desde a 5d-1b, as listas, `ListasProntas`; desde a 5d-3, já na ordem do modelo).

## Deixado pela 5a-3 (01/12/2026; PR #69)
1. **A conferir no Windows pelo Francisco**, no instalador do PR: abrir um trabalho seu de antes (versão 18 ou anterior), conferir as citações e a Prévia em ABNT e em APA, exportar o PDF e, depois de salvar (o trabalho passa para a versão 19), abrir de novo.
2. ~~Para a 5c: as marcas que a 5a-3 deixou~~ **feitas por dentro na 5c-1** (ver "Resolvidas na 5c-1") **e na tela na 5c-2**.
3. **Para a 6 (Word):** nada novo. As citações e a lista saem iguais.

## Deixado pela 4a-1 (01/12/2026; PR #70)
1. **A conferir no Windows pelo Francisco**, no instalador do PR: abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar (o trabalho passa para a versão 20), abrir de novo.
2. **Para a 4b (as telas, decisão 18; 4b-5): feito na 4b-5 (PR #88)**, menos o espaço entre as referências, que vai para o Editor de modelo (4b-6). Era:
   - o "Personalizar…" dos espaços (antes, depois, entre as referências), com meia linha e pontos;
   - o Espaço entre blocos: hoje os botões e as teclas são 1 a 5 linhas. Um Espaço de meia linha ou em pontos aparece com o tamanho escrito ("Espaço · 6 pt"), sem botão aceso; falta um jeito de escolher esses tamanhos na tela (por exemplo, "½" e "Personalizar…");
   - a janelinha do bloco ("Espaço antes e depois: Nenhum | 1 linha") e o ⚙ das peças só acendem os botões das linhas inteiras.
3. **Para a 6 (Word):** `espacoEmPontos(tamanho, modelo, linha?)` vale para o Espaço e para os espaços do modelo (`tamanhoDoValor`); na lista de referências, a linha é a simples (`alturaDaLinhaSimplesEmPontos`), como no PDF.

## Deixado pela 4a-2 (01/12/2026; PR #71)
1. **A conferir no Windows pelo Francisco:** a Prévia e o PDF de um trabalho seu (iguais); depois de abrir o Apud, a pasta Documentos\Apud\Modelos existe (vazia).
2. **Para a 4b (as telas dos modelos):**
   - **apagar um modelo** (a galeria): **feito na 4b-1** (PR #82);
   - **as escolhas do trabalho são guardadas pelo nome do modelo** (`Trabalho.ajustes[nome]`). Desde a 4a-4, `trabalhoComModeloNovo` leva as escolhas para o nome novo quando o trabalho percebe que o modelo da pessoa foi renomeado: a 4b-3 chama o "o modelo mudou" ao abrir o trabalho (ver "Deixado pela 4a-4"). Mudar a chave para o código continua sendo uma opção (muda o .apud: Opus);
   - **o seletor de modelo e a criação do trabalho** com um modelo da pessoa: **feitos na 4b-1**.
3. **Para a 4a-4: feito** (PRs #74 e #75; ver "Resolvidas na 4a-4", acima).
4. **Para a 6 (Word):** nada novo.

## Deixado pela 4a-3 (01/12/2026; PRs #72 e #73)
1. **A conferir no Windows pelo Francisco**, no instalador do PR: abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar (o trabalho passa para a versão 22), abrir de novo. Nas citações dos trabalhos em ABNT e APA, nada muda.
2. **Para a 4b (as telas; 4b-4 e 4b-6):**
   - **importar o estilo de uma revista:** feito na 4b-4 (PR #85), com o catálogo do Zotero dentro do Apud;
   - **as mudanças por cima** no Editor de modelo: **feito na 4b-6b** (G · Estilo das referências). Elas ficam no modelo (o trabalho não as troca), menos `estilo, prenomes`, que desde a 5c-1 é escolha na ABNT e na APA;
   - **o "como no estilo" do recuo da lista no painel:** hoje a linha mostra os botões em cm, e nenhum acende;
   - **num estilo importado, as regras da chamada do motor do Apud**: **feito na 4b-6b** (PR #90; uma nota no lugar delas no Editor de modelo).
3. **Para a 5c:**
   - ~~as palavras por cima, o nome curto da revista e as maiúsculas nos títulos~~ **feito na 5c-1**;
   - **num estilo importado, o que o CSL não sabe dizer sai como o estilo faz** (decisão 17): na APA do Zotero, o "&" também na narrativa ("Dias & Lopes (2025)") e o título inteiro da lei. Se incomodar no uso, a saída é a edição à mão (5d, feita) ou uma mudança por cima nova.
4. **Para a parte Sistemas:** numa citação sobrescrita ("texto¹"), o que é do Apud fica fora do número ("Freud, 1915 *apud* ²", "² (grifo nosso)"); a forma numérica de verdade (parênteses, colchetes, a ordem da lista) e os estilos de notas, hoje recusados.
5. **Para a 6 (Word):**
   - o recuo da lista em cm vem de `recuoDaListaEmCm(modelo, lista.recuoDoEstilo)`, que resolve o "como no estilo";
   - o conversor do Word recebe as citações prontas como o do PDF (`doProcessadorNoWorker`: a lista e, num estilo importado, as citações, na ordem do texto);
   - os pedaços da citação podem ter negrito, sobrescrito, subscrito e versalete, além do itálico.

## Deixado pela 4a-4 (01/12/2026; PRs #74 e #75)
1. **A conferir no Windows pelo Francisco**, no instalador do PR: abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar (o trabalho passa para a versão 24), abrir de novo.
2. **Para a 4b (as telas; 4b-3 e 4b-6): feito na 4b-3 e na 4b-6c** (PRs #84 e #91): o aviso "o modelo mudou" ao abrir o trabalho, mandar e importar na galeria, os dados da instituição no Editor de modelo e a capa arrumada com a logo do modelo.
3. **Para a 6 (Word):** a logo do modelo é mais uma imagem da capa: as imagens vêm de `imagensDoTrabalho(doc, modelo)`, e as faixas, de `faixasDaFolha`, como no PDF.

## Deixado pela 0d (01/12/2026; PRs #76 e #77)
1. **A conferir no Windows pelo Francisco**, no instalador do PR:
   - **os ícones: conferidos no Windows pelo Francisco (01/12/2026).** O ícone novo aparece; a barra de tarefas mostrava o velho só por causa do cache do Windows (o instalador `teste-187` foi aberto e o ícone embutido no `Apud.exe` é idêntico ao do kit). Se acontecer de novo depois de um instalador novo: desafixar e fixar de novo na barra, ou limpar o cache de ícones do Windows (`iconcache*` em `%localappdata%\Microsoft\Windows\Explorer`);
   - **as animações no WebView2** (deve sair igual à do Chrome): "o favo vira página" ao passar o mouse no logotipo e no símbolo; o favo se escrevendo na Prévia e no botão "Montando o PDF…"; o ponto do "Salvo" (apagado ao salvar, firme com um pulso ao salvar);
   - **"reduzir movimento" ligado no Windows:** tudo parado e pronto.
2. **Para a 4b (as telas):** feito (a galeria e as pastas vazias com o `FavoApagado`; as esperas com o `Escrevendo` e a `AbelhaDaEspera`).
3. **Para a versão do Mac (conversa própria, depois da V2):** a animação "o favo vira página" usa a propriedade `d` do CSS, que o WebKit não anima: lá o favo trocaria de forma sem transição. Refazer o mesmo movimento por código (ou por SMIL). O favo se escrevendo, o ponto do Salvo e o favo apagado usam `clip-path`, `translate`, `scale` e `opacity`, que o WebKit entende.
4. **Para o polimento (decisão 26):**
   - **duas abelhas pequenas ao mesmo tempo:** se a Prévia atualizar enquanto o PDF é exportado, há duas na tela (a espera é curta; deixado assim de propósito, a regra "uma em movimento por vez" não é imposta pelo código);
   - **o progresso das seções em células** (ideia do kit): cada seção é uma célula do favo, as prontas cheias e a abelha onde a pessoa está;
   - **o protótipo** ainda tem o logo, o ícone e as animações antigos (os documentos dizem que valem os da 0d); atualizar só se o Francisco quiser.
5. **Em aberto (Francisco, 01/12/2026), agora no Polimento (escolha de 02/12/2026):** o voo da abelha da citação à lista de referências (decisão 36). A lista como texto no editor existe desde a 5d-2; falta só o movimento, e o Francisco ainda decide se funciona.
6. **Depois da V2, na abertura ao público:** as peças de fora do app (o site com a colmeia sendo escrita, posts, capa de apresentação e adesivos).
7. **Para a 6 (Word):** nada novo. A 0d só mexeu na tela.

## Arrumação dos documentos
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
