// O formato do arquivo .apud (a versão de hoje é VERSAO_DO_ARQUIVO; a versão 5 foi a primeira da versão 2 do Apud).
//
// É um arquivo de texto (JSON), legível em qualquer editor de texto: se um dia
// algo der errado, o conteúdo do trabalho ainda pode ser recuperado à mão.
// Exemplo:
//
//   {
//     "formato": "apud",
//     "versao": 11,
//     "nome": "Relato de experiência de estágio",
//     "modelo": { "nome": "ABNT", "versao": "2025", "revisao": 10, "cadeia": [...],
//                 "valores": { ... }, "atalhos": { ... } },
//     "ajustes": { "ABNT": { "referências, prenomes": "abreviados" } },
//     "criadoEm": "2026-11-20T18:40:00.000Z",
//     "modificadoEm": "2026-11-20T19:02:11.000Z",
//     "documento": { "versao": 11, "dados": { ... }, "abertura": { ... },
//                    "blocos": [ ... ], "referencias": [ ... ], "imagens": [ ... ] }
//   }
//
// "modelo" é a cópia inteira do modelo do trabalho (decisão 4 da v2), já
// somada (Em branco + ABNT), com a origem de cada valor: o trabalho abre igual
// mesmo que um dia o modelo mude (modelos/arquivo.ts).
//
// "ajustes" guarda as escolhas do trabalho (Escolhas do autor e valores
// ajustáveis), separadas por modelo. Quem troca de ABNT para APA e volta
// encontra as escolhas da ABNT como deixou. Cada escolha vai pelo caminho do
// elemento ("Texto › fonte") ou, nas citações e referências, só pelo nome da
// regra ("referências, prenomes").
//
// Versão 6 (etapa 2 da v2): parágrafos e títulos podem ter exceções ("só este"):
//   { "tipo": "paragrafo", "trechos": [...], "excecoes": { "alinhamento": "centralizado" } }
// Cada exceção é conferida pelo tipo da propriedade; uma estragada recusa o
// arquivo. A versão subiu para proteger as exceções: um Apud que só conhece a
// versão 5 recusa o arquivo, em vez de abrir e apagar as exceções ao salvar.
// Um arquivo da versão 5 é o mesmo trabalho, sem exceções: abre como está e é
// gravado na versão 6 quando o trabalho muda.
//
// Versão 7 (etapa 3 da v2, parte 3a): a abertura vira uma lista de blocos, como
// o texto:
//   "abertura": { "blocos": [ { "tipo": "capa" }, { "tipo": "dedicatoria", "paragrafos": [...] },
//                             { "tipo": "resumo", "idioma": "pt-BR", "trechos": [...], "palavrasChave": [...] } ],
//                 "guardados": [ ... ], "semIdentificacao": false }
// "guardados" são os textos tirados da abertura (voltam com "Adicionar à
// abertura"). Um arquivo das versões 5 e 6 (caixas de marcar) é convertido ao
// abrir, sem perder nada: o que estava ligado vira bloco, e uma dedicatória,
// epígrafe ou agradecimentos desligados mas com texto ficam guardados. Ele é
// gravado na versão 7 quando o trabalho muda. A versão subiu para que um Apud
// antigo recuse o arquivo, em vez de não achar a abertura e perdê-la.
//
// Versão 8 (etapa 3b): a citação longa pode ter exceções "só este" (tamanho,
// entrelinha, recuo à esquerda, espaço antes e depois, alinhamento). A versão
// subiu para que um Apud que só conhece a 7 recuse o arquivo em vez de apagar
// essas exceções ao salvar. Um arquivo da versão 7 abre como está.
//
// Versão 9 (etapa 3c): a capa e a folha de rosto podem guardar as peças como a
// pessoa arrumou, em três faixas:
//   { "tipo": "capa", "faixas": { "topo": [ { "tipo": "logo", "imagem": "…" },
//       { "tipo": "dado", "campo": "instituicao", "texto": "UNIVERSIDADE…" } ],
//     "meio": [ { "tipo": "dado", "campo": "titulo", "excecoes": { "tamanho": "14 pt" } } ],
//     "pe": [ { "tipo": "texto", "texto": "Volume 1" } ] } }
// "texto" num dado é o "escrito diferente só aqui" (o dado do trabalho não
// muda). Sem "faixas", valem as do modelo. Num arquivo das versões 5 a 8, a
// cópia do modelo ainda tem os "campos" e o "destaque do título" da capa e da
// folha de rosto: ela é convertida ao abrir (modelos/arquivo.ts,
// copiaDaVersao8), com o mesmo PDF de antes, e gravada na versão 9.
//
// Versão 10 (etapa 3d): listas, figuras, tabelas e notas de rodapé também
// podem ter exceções "só este":
//   { "tipo": "lista", "sequencia": false, "itens": [...], "excecoes": { "recuo à esquerda": "2 cm" } }
//   { "nota": { "trechos": [...], "excecoes": { "tamanho": "9 pt" } } }
// A versão subiu para que um Apud que só conhece a 9 recuse o arquivo em vez
// de apagar essas exceções ao salvar. Um arquivo da versão 9 abre como está
// (as chaves do modelo não mudaram: a cópia do modelo dele continua valendo).
//
// Versão 11 (etapa 3f): a tabela pode juntar células, alinhar uma célula e pôr
// um fio embaixo de uma linha, como no Word:
//   { "tipo": "tabela", "linhas": [...], "cabecalho": 2,
//     "juncoes": [ { "linha": 0, "coluna": 0, "linhas": 2, "colunas": 1 } ],
//     "alinhamentos": [ { "linha": 2, "coluna": 1, "alinhamento": "à direita" } ],
//     "fios": [ 5 ] }
// A grade continua retangular: as células cobertas por uma junção ficam vazias.
// A versão subiu para que um Apud que só conhece a 10 recuse o arquivo em vez
// de desfazer as junções ao salvar. Um arquivo da versão 10 (ou anterior) abre
// como está: as chaves do modelo não mudaram.
//
// Versão 12 (etapa 3g): as partes do trabalho.
//   { "tipo": "apendice", "trechos": [{ "texto": "Questionário" }] }   (e "anexo")
//   { "tipo": "glossario", "termos": [ { "termo": [...], "definicao": [...] } ] }
//   { "tipo": "referencias", "excecoes": { "página nova": "não" } }
//   { "tipo": "figura", "id": "il-3k9x2", ... }   (e na tabela)
//   { "referenciaCruzada": { "alvo": "il-3k9x2" } }   (um trecho, como a citação)
// e, na abertura, { "tipo": "listaDeIlustracoes" } e { "tipo": "listaDeTabelas" }.
// A versão subiu para que um Apud que só conhece a 11 recuse o arquivo em vez
// de apagar os apêndices ao salvar. Um arquivo da versão 11 (ou anterior) abre
// como está. A cópia do modelo dele não tem as propriedades novas (página nova
// da lista de referências já tinha; listas, glossário, apêndice, anexo): elas
// são completadas ao abrir com as do modelo da mesma norma que vem no Apud
// (modelos/arquivo.ts, copiaDaVersao11).
//
// Versão 13 (etapa 3h): a página.
//   "dados": { ..., "tituloCurto": "ESCUTA NO CAPS", "notaDoAutor": { "orcid": "…",
//              "vinculo": "…", "declaracoes": "…", "contato": "…" } }
//   { "tipo": "fichaCatalografica", "imagem": "…" }   (na abertura, depois da folha de rosto)
//   { "tipo": "paginaDeTitulo", "faixas": { "topo": [...], "meio": [], "pe": [...] } }
// e as peças "afiliacao", "dataDeEntrega" e "notaDoAutor". A imagem pode ser
// um PDF (só a ficha da biblioteca). A versão subiu para que um Apud que só
// conhece a 12 recuse o arquivo em vez de apagar a ficha ao salvar. Um
// arquivo da versão 12 (ou anterior) abre como está; a cópia do modelo dele
// tem o destaque e as linhas antes e depois do título na Página de título, e
// eles vão para as peças da página de título (modelos/arquivo.ts,
// copiaDaVersao12), com o mesmo PDF de antes.
//
// Versão 14 (etapa 3j): a Abertura completa.
//   "dados": { ..., "dataDeAprovacao": { "ano": 2026, "mes": 12, "dia": 10 },
//              "banca": [ { "orientador": true, "titulacao": "Profa. Dra.", "instituicao": "Univali" },
//                         { "nome": "João Lima", "titulacao": "Prof. Dr.", "funcao": "Membro externo" } ] }
//   { "tipo": "errata", "referencia": [...], "linhas": [ { "folha": "16", "linha": "10",
//       "ondeSeLe": [...], "leiaSe": [...] } ] }
//   { "tipo": "folhaDeAprovacao", "faixas": { ... } }   (como a folha de rosto)
//   { "tipo": "listaDeSiglas", "itens": [ { "termo": [...], "significado": [...] } ] }   (e "listaDeSimbolos")
//   { "tipo": "resumo", "idioma": "outro", "rotulo": "Резюме", "rotuloDasPalavrasChave": "Ключевые слова:", ... }
//   "tituloRepetido": { "excecoes": { "repetir no começo do texto": "não" } }   (no documento)
// e as peças "dataDeAprovacao" e "banca". A versão subiu para que um Apud que
// só conhece a 13 recuse o arquivo em vez de apagar a banca ao salvar. Um
// arquivo da versão 13 (ou anterior) abre como está; a cópia do modelo dele
// não tem as propriedades novas (errata, folha de aprovação, listas de siglas
// e de símbolos, peças da data e da banca): elas são completadas ao abrir com
// as do modelo da mesma norma que vem no Apud (completarCopia), e nenhuma
// chave antiga mudou de nome.
//
// Versão 15 (etapa 3k-1a): a página impressa e a numeração.
//   Os dados do trabalho e o texto são os mesmos da 14. O que muda é o modelo:
//   a cópia dele ganha o papel (A4 ou Carta), o frente e verso, a hifenização,
//   a numeração das páginas em partes (antes do texto e texto, com algarismos
//   romanos ou arábicos e contagem que recomeça), a forma do número dos
//   títulos, os níveis do sumário, o formato da data e a numeração das
//   figuras e tabelas por capítulo. A versão subiu para que um Apud que só
//   conhece a 14 recuse o arquivo em vez de apagar essas escolhas ao salvar.
//   Um arquivo da versão 14 (ou anterior) abre como está; a cópia do modelo
//   dele é completada ao abrir com as propriedades novas, do modelo da mesma
//   norma que vem no Apud (completarCopia), e nenhuma chave antiga mudou.
//
// Versão 16 (etapa 3k-1b): os autores com várias afiliações e as marcas do MLA.
//   "dados": { ..., "afiliacoes": [ { "texto": "Departamento de Psicologia, Universidade A", "autores": [0, 1] },
//                                   { "texto": "Universidade B", "autores": [1] } ] }
//   Cada afiliação leva os autores dela, pela posição na lista "autores". A
//   cópia do modelo ganha a forma das afiliações (a lista embaixo dos autores,
//   com os números, ou a nota de rodapé com asterisco), o sobrenome do autor no
//   cabeçalho (MLA) e a página de título que não ocupa uma página própria. A
//   versão subiu para que um Apud que só conhece a 15 recuse o arquivo em vez
//   de apagar as afiliações ao salvar. Um arquivo da versão 15 (ou anterior)
//   abre como está, sem afiliações (a afiliação é o curso e a instituição, como
//   antes); a cópia do modelo dele é completada ao abrir (completarCopia).
//
// Versão 17 (etapa 3l-1): as tabelas por dentro.
//   { "tipo": "tabela", ..., "larguras": [30, 70], "especie": "quadro" }
//   A largura de cada coluna, em porcentagem da largura do texto (uma por
//   coluna; a soma até 100), e o Quadro feito como tabela. Uma lista de larguras
//   que não fecha com as colunas da tabela estraga o arquivo: o Apud recusa, com
//   o motivo. A cópia do modelo ganha o elemento Ilustrações › Tabela › Quadro
//   (os fios do quadro). A versão subiu para que um Apud que só conhece a 16
//   recuse o arquivo em vez de apagar as larguras e o quadro ao salvar. Um
//   arquivo da versão 16 (ou anterior) abre como está, com as tabelas
//   automáticas; a cópia do modelo dele é completada ao abrir (completarCopia).
//
// Versão 18 (etapa 3m-1): escrever com fluidez. O Espaço entre blocos
//   ({ "tipo": "espaco", "linhas": 2 }), a citação longa e o item de lista de
//   vários parágrafos e a Abertura aberta ou recolhida ("aberturaAberta").
//
// Versão 19 (etapa 5a-3): a lista única de regras de citação. O documento é o
//   mesmo da 18; muda a cópia do modelo: as regras de Citações e referências
//   são as mesmas para todas as normas, e todo modelo tem um valor para cada
//   regra com efeito (o Em branco dá o neutro), inclusive as novas (o ano na
//   chamada, o que vem depois do autor, o lugar das iniciais). A versão subiu
//   para que um Apud que só conhece a 18 recuse o arquivo com um aviso claro
//   ("feito numa versão mais nova"), em vez de "regra que não existe" (escolha
//   do Francisco, 01/12/2026). Um arquivo da versão 18 (ou anterior) abre como
//   está: duas regras da cópia mudam de forma (modelos/arquivo.ts,
//   copiaDaVersao18), e as que faltam vêm do modelo da mesma norma
//   (completarCopia), com o mesmo PDF de antes.
//
// Versão 20 (etapa 4a-1, decisão 18): os espaços também em pontos e meia linha.
//   O Espaço entre blocos passa a aceitar meia linha ({ "tipo": "espaco",
//   "linhas": 0.5 }, de meia em meia até 5) e pontos ({ "tipo": "espaco",
//   "pontos": 6 }, até 72 pt), e os espaços da cópia do modelo (antes, depois,
//   entre as referências, para a assinatura) também: "meia linha", "1,5
//   linha", "6 pt". A versão subiu para que um Apud que só conhece a 19 recuse
//   o arquivo com o aviso "feito numa versão mais nova", em vez de "o tamanho
//   do espaço não é de 1 a 5 linhas". Um arquivo da versão 19 (ou anterior)
//   abre como está: só tinha linhas inteiras.
//
// Versão 21 (etapa 4a-2, decisões 4 e 12): os modelos da pessoa e a peça
//   trocável das citações. O documento é o mesmo da 20; muda a ficha da cópia
//   do modelo: a referência ao modelo de cima ("herdaDe") pode levar o código
//   dele ("id": os modelos da pessoa se acham pelo código, que não muda quando
//   o modelo é renomeado), e a ficha pode dizer de onde vêm as citações
//   ("citacoesDe": { "id", "nome", "versao", "revisao" }). Os valores da cópia
//   já vêm somados, com a peça. A versão subiu para que um Apud que só conhece
//   a 20 recuse o arquivo com o aviso "feito numa versão mais nova", em vez de
//   jogar fora o código e a peça ao salvar. Um arquivo da versão 20 (ou
//   anterior) abre como está.
//
// Versão 22 (etapa 4a-3, decisões 9, 10 e 17): o estilo CSL importado de uma
//   revista ou universidade. O documento é o mesmo da 21; muda a cópia do
//   modelo: ela pode levar os estilos importados ("estilos": o estilo e, se ele
//   for dependente, o pai, como vieram), para o trabalho abrir igual mesmo sem
//   o modelo, e as regras de Citações e referências ganharam as mudanças por
//   cima do estilo ("estilo, et al. na lista", "estilo, prenomes"...), "como no
//   estilo" no Em branco. O recuo das linhas seguintes da lista aceita "como
//   no estilo". A versão subiu para que um Apud que só conhece a 21 recuse o
//   arquivo com o aviso "feito numa versão mais nova", em vez de abrir sem o
//   estilo. Um arquivo da versão 21 (ou anterior) abre como está: as regras
//   novas vêm do modelo da mesma norma (completarCopia), "como no estilo".
//
// Versão 23 (etapa 4a-4, decisão 4): "o modelo mudou". Quando o modelo de onde
//   a cópia veio muda, o Apud mostra a diferença, valor a valor, e aplica só o
//   que a pessoa aceita (modelos/mudou.ts). A cópia do modelo pode levar o que
//   ela recusou ("recusadas": o valor novo que ela não quis, ou a impressão
//   digital do estilo importado novo), para o Apud não perguntar de novo, a
//   não ser que o modelo mude aquele valor outra vez. O documento é o mesmo da
//   22. A versão subiu para que um Apud que só conhece a 22 recuse o arquivo
//   com o aviso "feito numa versão mais nova", em vez de esquecer as recusas ao
//   salvar e perguntar tudo de novo. Um arquivo da versão 22 (ou anterior)
//   abre como está.
//
// Versão 24 (etapa 4a-4, decisões 5 e 6): os dados da instituição no modelo.
//   A cópia do modelo pode levar a logo da instituição, inteira, e o nome, o
//   curso e a cidade ("dadosDaInstituicao"), e a capa pode pedir a "logo" nas
//   faixas do modelo: o trabalho leva a logo para a capa sair igual mesmo sem
//   o modelo. A logo nova recusada fica em "recusadas" ({ "logo": código }).
//   O documento é o mesmo da 23. A versão subiu para que um Apud que só
//   conhece a 23 recuse o arquivo com o aviso "feito numa versão mais nova", em
//   vez de abrir a capa sem a logo e jogá-la fora ao salvar. Um arquivo da
//   versão 23 (ou anterior) abre como está.
//
// Versão 25 (etapa 5c): a forma do autor na citação, as partes da instituição,
//   o nome conhecido e o nome curto da revista; as regras da lista que viraram
//   uma só (copiaAntesDa5c, copiaDaVersao24).
//
// Versão 26 (etapa 5d-1a): o texto livre antes e depois de cada obra da
//   citação ("antes", "depois"), a obra original cadastrada do apud
//   ("referenciaOriginal") e a citação escrita à mão ("aMao": o texto da pessoa
//   e o que o Apud escrevia). A cópia ganha "citação de citação, nas
//   referências" no valor neutro (copiaDaVersao25).
//
// Versão 27 (etapa 5d-1b): a lista. As obras que entram sem citação
//   ("obrasSemCitacao": { código: "nas referências" | "consultada" }), e o bloco
//   da lista com as referências escritas à mão ("aMao": { código: { texto,
//   automatica } }) e as movidas ("movidas": [{ referencia, depoisDe }]). A
//   cópia ganha as regras novas no valor de hoje (copiaDaVersao26): a lista no
//   fim do trabalho e as consultadas numa lista separada, "Obras consultadas".
//   Um arquivo da versão 26 (ou anterior) abre como está.
//
// Versão 28 (etapa 5d-3): a ordem das referências ("ordem", na Lista de
//   referências da cópia do modelo). A cópia ganha a regra no valor do Em
//   branco, "como o estilo manda" (copiaDaVersao27): o PDF sai igual. As
//   movidas de uma referência automática deixam de valer (só a escrita à mão se
//   move), e o arquivo continua guardando-as como estão. Um arquivo da versão 27
//   (ou anterior) abre como está.
//
// Versão 29 (etapa 5e): a biblioteca de referências da pessoa. Cada obra pode
//   levar a ligação com a obra da biblioteca ("biblioteca": { "codigo",
//   "revisao" }: o código da obra na biblioteca e a revisão dela que o trabalho
//   já viu). O trabalho continua com a cópia inteira de cada obra, e a ligação
//   nunca chega ao motor das referências: o PDF sai igual. A versão subiu para
//   que um Apud que só conhece a 28 recuse o arquivo com o aviso "feito numa
//   versão mais nova", em vez de jogar fora as ligações ao salvar. Um arquivo
//   da versão 28 (ou anterior) abre como está, e as obras dele se ligam à
//   biblioteca ao abrir (src/biblioteca/biblioteca.ts).
//
// Versão 30 (etapa 5f-1a): os campos e os papéis novos das obras. Cada obra
//   pode levar as outras pessoas ("papeis": { "tradutor": [...], "ilustrador":
//   [...] }), a obra original ("original": { titulo, data, editora, cidade }),
//   o ISBN, o ISSN, o idioma, o resumo, o volume, o número de volumes, o número
//   de páginas, a chave legível ("chave": "silva2020") e o que veio de fora sem
//   lugar ("semForma"); o livro de um capítulo, os autores ("publicacao":
//   { "autores": [...] }, sem "(org.)"). O trabalho pode tirar da lista uma
//   obra citada ("foraDaLista": [códigos]). A cópia ganha a regra "citação,
//   data da obra original" no valor neutro, "não mostrar" (copiaDaVersao29).
//   Tudo opcional: um arquivo da versão 29 (ou anterior) abre como está, e o
//   PDF sai igual.
//
// Versão 31 (etapa 5f-1b): seis tipos de obra novos (jurisprudência, norma
//   técnica, patente, verbete, documento de arquivo e a referência genérica),
//   os papéis da patente (depositante, titular, procurador) e os campos deles:
//   o caso do tipo ("subtipo"), o número do documento ("numero"), o relator e
//   a data do julgamento, a data do depósito, a descrição, o arquivo e o lugar
//   nele, e o texto da referência genérica ("textoPronto", em pedaços com as
//   marcas, como a referência escrita à mão). Tudo opcional, e a cópia do
//   modelo não muda: um arquivo da versão 30 (ou anterior) abre como está, e o
//   PDF sai igual. A versão subiu para que um Apud que só conhece a 30 recuse
//   o arquivo ("versão mais nova") em vez de recusar a obra de um tipo novo.
//
// Versão 32 (etapa 5f-1b-2): os outros oito tipos de obra (filme e vídeo,
//   documento sonoro, entrevista e correspondência, programa e conjunto de
//   dados, pré-impressão, imagem e obra de arte, mapa, apresentação de
//   slides), os papéis deles (a direção, a produção, os intérpretes, o roteiro,
//   o compositor, quem apresenta, quem entrevista, o destinatário) e três
//   campos ("versao", "escala", "canal"). Tudo opcional: um arquivo da versão
//   31 (ou anterior) abre como está, e a cópia do modelo não muda.
//
// Versão 33 (etapa 5f-3a): o bloco "Referência da obra" (decisão 38, item 1),
//   para a resenha e a ficha de leitura, que põem a referência da obra antes do
//   texto:
//     { "tipo": "referenciaDaObra", "obra": "<código>", "naLista": true,
//       "aMao": { "texto": [...], "automatica": "…" } }
//   Só "obra" é obrigatório: sem "naLista", a obra fica só no bloco, fora da
//   lista de referências; "aMao" é a referência escrita à mão, como na lista.
//   A versão subiu para que um Apud que só conhece a 32 recuse o arquivo em vez
//   de apagar o bloco ao salvar. Um arquivo da versão 32 (ou anterior) abre como
//   está, e a cópia do modelo não muda.
//
// Versão 34 (etapa 5g-2): a citação narrativa ganha a forma do autor "nome do
//   cadastro" ("autor": "nome do cadastro"), sempre com o nome do cadastro por
//   extenso, mesmo quando a pessoa tem o nome pelo qual é conhecida; o "nome
//   completo" de antes continua igual (o nome conhecido ou, sem ele, o do
//   cadastro). A versão subiu para que um Apud que só conhece a 33 recuse o
//   arquivo com o aviso de versão mais nova, em vez de dizer que o texto está
//   estragado. Um arquivo da versão 33 (ou anterior) abre como está, e a cópia
//   do modelo não muda.
//
// Versão 35 (etapa 14a): o sistema numérico. Quatro regras de Citações e
//   referências passam a valer na cópia do modelo: "sistema de chamada"
//   (autor-data ou numérico), "citação, forma do número" (entre parênteses,
//   entre colchetes ou sobrescrito), "referências, forma do número" (1, 1.,
//   (1) ou [1]) e "sistema numérico, com notas explicativas" (pode ou não
//   pode); a "ordem" da lista ganha "pela ordem em que aparecem no texto" e
//   "citação, mesmo autor e ano", "pelo número". A versão subiu para que um Apud
//   que só conhece a 34 recuse o arquivo com o aviso de versão mais nova, em vez
//   de dizer que a cópia do modelo está estragada. A cópia de um arquivo da
//   versão 34 (ou anterior) ganha as regras novas no valor do Em branco
//   (copiaDaVersao34), e o PDF sai igual.
//
// Versão 36 (etapa 14b-1): num estilo de revista que numera a lista na margem
//   (o Vancouver, o IEEE, um importado), a referência escrita à mão na lista
//   ("aMao" do bloco "referencias") passa a ser guardada sem o número, como na
//   ABNT numérica: o Apud mantém o número na frente e o renumera. Até a 35, a
//   janelinha a mostrava com o número, e ele ficava preso no texto da pessoa.
//   Um arquivo da versão 35 (ou anterior) com um estilo assim perde o número do
//   começo do texto à mão e do que o Apud escrevia (aMaoSemONumero); o PDF
//   continua com o número, agora o de hoje. Os outros arquivos abrem como estão.
//
// Versão 37 (etapa 14c): a nota de rodapé aceita citações e referências
//   cruzadas, além do texto com negrito, itálico e sobrescrito:
//   { "nota": { "trechos": [{ "texto": "Ver " }, { "citacao": {...} }] } }.
//   Até a 36, uma citação dentro de uma nota estraga o bloco (a nota só tinha
//   texto). Um arquivo até a 36 abre como está, e a cópia do modelo não muda.
//
// Versão 38 (etapa 14d-1): o sistema de notas. "Sistema de chamada" ganha o
//   valor "notas", e duas regras de Citações e referências passam a valer na
//   cópia do modelo: "notas, forma das seguintes" (forma curta, referência
//   completa ou "ref." e o número da nota) e "notas, autor na forma curta"
//   (maiúsculas ou maiúsculas e minúsculas); "citação de citação, nas
//   referências" ganha "a obra original em nota de rodapé". A versão subiu para
//   que um Apud que só conhece a 37 recuse o arquivo com o aviso de versão mais
//   nova. A cópia de um arquivo da versão 37 (ou anterior) ganha as regras novas
//   no valor do Em branco (copiaDaVersao37), e o PDF sai igual.
//
// Versão 39 (etapa 14d-2): as expressões latinas, a numeração e o lugar das
//   notas. "Expressões latinas" e "expressões latinas, destaque" ganham efeito
//   (não usar ou só em notas de referência; itálico ou sem destaque), e a Nota de
//   rodapé ganha "numeração das notas" com efeito (contínua, a cada capítulo ou
//   a cada página), "lugar das notas" (no pé da página, no fim de cada capítulo,
//   no fim do trabalho) e "título das notas de fim". A cópia de um arquivo da
//   versão 38 (ou anterior) ganha as propriedades novas no valor do Em branco, e
//   as latinas que a ABNT tinha desligadas passam a "não usar" (copiaDaVersao38):
//   o PDF sai igual.
//
// Versão 40 (etapa 3n-4a): a regra "marcador da sub-lista" da Lista ganha o
//   valor "hífen" (além de "igual ao da lista", "travessão" e "meia-risca"), que o
//   manual da UNIVALI pede. A versão subiu para que um Apud que só conhece a 39
//   recuse o arquivo com o aviso de versão mais nova, em vez de dizer que o
//   texto está estragado. Um arquivo da versão 39 (ou anterior) abre como está, e
//   a cópia do modelo não muda.
//
// Versão 41 (etapa 3n-1a): a página por dentro. A Página ganha "numeração das
//   linhas" (com a contagem e o lado), "colunas" (uma ou duas, com o espaço entre
//   elas) e "imagem de fundo" (onde ela aparece e o tamanho); o Cabeçalho ganha
//   "título da seção". A figura e a tabela podem ocupar as duas colunas
//   ("duasColunas": true). A imagem de fundo fica no modelo, como a logo
//   ("imagemDeFundo" nos dados da instituição). A cópia de um arquivo da versão
//   40 (ou anterior) ganha as regras novas no valor do Em branco
//   (copiaDaVersao40), e o PDF sai igual.
//
// Versão 42 (etapa 3n-1b): a Abertura por dentro. A capa e a folha de rosto
//   podem vir de um PDF pronto ("pdf", uma imagem do trabalho); a Abertura ganha
//   a página em branco solta ({ tipo: "paginaEmBranco", pdf? }), e o texto, a
//   página em branco ({ tipo: "paginaEmBranco", contar?, mostrarNumero? }) e a
//   epígrafe ({ tipo: "epigrafe", paragrafos, autoria }). Os dados do trabalho
//   ganham "textoDaFolhaDeAprovacao", "areaDeConcentracao",
//   "identificacaoEDisponibilidade" e "dataDeSubmissao", e as folhas, as peças
//   da área de concentração, das datas de submissão e aprovação, do título em
//   outro idioma e da identificação e disponibilidade. O modelo ganha a posição
//   da dedicatória e da epígrafe, a página em branco da Abertura, "texto em
//   página nova", a folha que separa os apêndices e os anexos, o subtítulo na
//   linha de baixo, a cidade antes da data de aprovação, a função e a
//   instituição da banca e os rótulos das peças novas. A cópia de um arquivo da
//   versão 41 (ou anterior) ganha essas regras no valor do Em branco
//   (copiaDaVersao41), e o PDF sai igual.
//
// Versão 43 (etapa 3n-2a): as ilustrações por dentro. A espécie da figura
//   ("especie") passa a ser texto: o nome que o modelo lista ("Fotografia");
//   "grafico" e "quadro", das versões de antes, continuam valendo e casam com
//   "Gráfico" e "Quadro" sem acento e sem maiúsculas. A lista de ilustrações da
//   Abertura pode ser de uma espécie só ({ tipo: "listaDeIlustracoes", especie }),
//   uma vez para cada espécie. O modelo ganha o lugar da identificação, o
//   alinhamento dela e o da fonte (com "só esta" na figura e na tabela) e
//   "listas" na Lista de ilustrações. A cópia de um arquivo da versão 42 (ou
//   anterior) ganha essas regras no valor do Em branco (copiaDaVersao42), e o PDF
//   sai igual.
//
// Versão 44 (etapa 3n-2b): o sumário, o índice, o apêndice e os separadores.
//   O valor "travessão" das regras de separador (a identificação das
//   ilustrações, o apêndice, o anexo, a função na banca e o termo do glossário)
//   passa a escrever o travessão (—), e a meia-risca (–) ganha o nome dela,
//   "meia-risca" (decisão A do Francisco, 08/12/2026). Na cópia e nos ajustes de
//   um arquivo da versão 43 (ou anterior), "travessão" passa a "meia-risca"
//   (separadoresDaVersao43, ajustesDaVersao43), e o PDF sai igual. O apêndice
//   e o anexo ganham "maiúsculas"; o sumário, o destaque de cada nível, as
//   "entradas" e o recuo; o índice remissivo deixa de ser guardado: o bloco
//   { tipo: "indice", lista, remissivas? } e a marca do termo num pedaço de texto
//   ({ texto, indice: { forma?, sub?, tipo? } }), só nos textos do texto. A
//   cópia de um arquivo da versão 43 (ou anterior) ganha as regras novas no
//   valor do Em branco (copiaDaVersao43).
//
// Versão 45 (etapa 3n-2c): o texto por dentro. O tamanho de cada nível de
// título, o espaço antes e depois do parágrafo (do Texto, que o Parágrafo
// herda) e "sob o texto da alínea" no recuo da sub-lista. O "só este" do título
// aceita o tamanho, e o do parágrafo, o espaço antes e depois. Até a 44, o
// espaço do Texto não valia nos parágrafos e chegava à citação longa e às
// palavras-chave: na cópia, ele fica escrito nelas, e o Parágrafo fica sem
// espaço se o do Texto não era "nenhuma" (copiaDaVersao44). O PDF sai igual.
//
// Versão 46 (etapa 3n-3a): o idioma do trabalho. O texto todo sai no idioma
// dos Dados (`dados.idioma`, que já existia e era sempre "pt-BR"), e as
// palavras do modelo, da citação e da lista seguem as tabelas do elemento
// Idiomas (Inglês, Espanhol, Francês, Italiano e Alemão). O documento não
// muda; a cópia de um arquivo da versão 45 (ou anterior) ganha as tabelas no
// valor do Em branco (copiaDaVersao45). Em português, o PDF sai igual.
//
// Versão 47 (etapa 3n-3b): o trecho em outro idioma. Um pedaço de texto pode
// levar o idioma dele ({ texto, idioma: "fr" }), no texto, nas notas e nos
// textos da Abertura; dentro dele, a hifenização e as aspas seguem esse idioma.
// Só os seis códigos do Apud valem, e num arquivo de antes a marca estraga o
// bloco. A cópia do modelo não muda, e não há conversão.
//
// Versão 48 (etapa 16d): a orientação da seção. Um título pode levar a "dica":
//   { "tipo": "titulo", "nivel": 1, "trechos": [{ "texto": "Introdução" }],
//     "dica": "Apresente o caso e diga por que vale a pena estudá-lo." }
// O editor a mostra em cinza no parágrafo vazio abaixo do título, enquanto a
// seção não tem texto; ela vinha de um esqueleto de texto (até a R3g-4) e não
// sai no PDF, no Word nem no Markdown. Num arquivo de antes, a dica estraga o
// bloco. A cópia do modelo não muda, e não há conversão.
//
// Versão 49 (parte R3g-1): a Abertura em blocos, na mesma lista do texto. A
// Abertura de antes ("abertura": { blocos, guardados, semIdentificacao } e
// "tituloRepetido") vira o começo de "blocos":
//   "blocos": [ { "tipo": "capa", "linhas": [{ "tipo": "dado", "campo": "titulo", "faixa": "meio" }, ...] },
//               { "tipo": "quebra" }, { "tipo": "folhaDeRosto" }, { "tipo": "quebra" },
//               { "tipo": "resumo", ... }, { "tipo": "resumo", ... },
//               { "tipo": "titulo", "nivel": 1, "repetido": true },
//               { "tipo": "titulo", "nivel": 1, "trechos": [...] }, ... ],
//   "guardados": [ ... ], "semIdentificacao": true
// A Abertura vai até o título repetido (documento/lista.ts). A página (capa,
// folha de rosto, página de título, folha de aprovação) guarda as linhas, cada
// uma com a faixa, no lugar das faixas; sem linhas, valem as do modelo. A
// página nova de cada peça sai da peça e vira a quebra antes dela, pelo modelo
// do trabalho e pelo "só este" (a conversão: forma/abertura-na-lista.ts); a
// primeira peça não tem quebra, e as de folha inteira (forma/abertura.ts)
// começam numa página nova com ou sem ela. O PDF, o Word e o Markdown não
// mudam (os exemplos da 48 em src/arquivos/exemplos/). A cópia do modelo não
// muda.
//
// Versão 50 (parte R3g-2): a biblioteca manda, e o trabalho pode travar. A
// ligação de uma obra com a biblioteca ganha três campos, todos opcionais:
//   "biblioteca": { "codigo": "b0k3x…", "revisao": 2, "dados": "149snydah6r",
//                   "travada": true, "soNesteTrabalho": true }
// "dados" é a impressão digital dos dados que o trabalho e a biblioteca tinham
// em comum naquela revisão (para saber, ao abrir, qual lado mudou); "travada",
// a obra que fica com a cópia deste trabalho; "soNesteTrabalho", a obra que não
// tem mais obra na biblioteca (apagada lá) e não volta para ela sozinha. O
// documento ganha a trava do trabalho inteiro, com a data:
//   "obrasTravadasEm": "2026-12-15T10:00:00.000Z"
// Num arquivo de antes, esses campos estragam a obra (ou o documento). O
// arquivo de antes abre como está; a conversão de "manter a deste trabalho"
// (R0c-3, B-D2) em obra travada acontece ao abrir, com a biblioteca à mão
// (ligarAoAbrir, em src/biblioteca/biblioteca.ts), porque é a biblioteca que
// guarda a versão mantida. A cópia do modelo não muda, e o PDF, o Word e o
// Markdown saem iguais (o exemplo da 49 em src/arquivos/exemplos/).
//
// Versão 51 (parte R3g-4): a lista única de tipos. O tipo do trabalho
// ("dados.tipo") ganha seis valores: "semTipo", "estudoDeCaso",
// "relatoDeExperiencia", "projetoDePesquisa", "resenha" e "fichamento" (os 4
// de antes continuam valendo; num arquivo de antes, um tipo novo estraga os
// dados). O que cada tipo muda está em src/documento/tipos-de-trabalho.ts. O
// título deixa de guardar a orientação da 16d ("dica"): a conversão a tira de
// um arquivo das versões 48 a 50 (ela era só da tela; o texto da pessoa não
// muda), e numa 51 ela estraga o bloco. A cópia do modelo não muda, e o PDF, o
// Word e o Markdown saem iguais (o exemplo da 50 em src/arquivos/exemplos/).
//
// Versão 52 (parte R6k-3): o tamanho no "só este" do Parágrafo e das Listas
// ("excecoes.tamanho" de um parágrafo ou de uma lista, de 6 a 72 pt), e "como no
// texto" no tamanho e na entrelinha de todo elemento menos o Texto, nas escolhas
// do trabalho ("ajustes") e na cópia do modelo (nunca no "só este"). Não há
// conversão: um arquivo de antes não tem nada disso e abre como está, com o
// mesmo PDF, o mesmo Word e o mesmo Markdown (os exemplos da 51 em
// src/arquivos/exemplos/). Um Apud de antes recusa o arquivo novo, com o aviso
// de sempre.
//
// Versão 53 (parte R8f): dois valores novos na cópia do modelo, os do artigo
// em ABNT (NBR 6022:2018): "só em artigo" no "existe" da Página de título (o
// título e a autoria no alto do texto do artigo, da resenha e do fichamento) e
// "menos em artigo" na página nova das peças da Abertura (o resumo do artigo
// logo abaixo deles, na mesma página). Não há conversão: um arquivo de antes
// não tem esses valores e abre como está, com o mesmo PDF, o mesmo Word e o
// mesmo Markdown (o exemplo da 52 em src/arquivos/exemplos/: um artigo em ABNT
// feito antes, sem a página de título). Um Apud de antes recusa o arquivo novo,
// com o aviso de sempre ("feito numa versão mais nova"), em vez de "valor que
// não existe".
//
// Versão 54 (parte R11b): a obra ganha os dados que a pessoa mandou ignorar
// ("ignorados": as chaves dos dados que faltam e que ela não tem, como
// "paginas", "autor" ou "papel:tradutor"; o "Ignorar" do formulário e do ⋯ da
// obra). Vazia, a lista não se grava. Não chega ao motor das referências: o
// PDF, o Word e o Markdown saem iguais com e sem ela. Não há conversão: um
// arquivo de antes não tem a lista e abre como está, com o mesmo PDF, o mesmo
// Word e o mesmo Markdown (o exemplo da 53 em src/arquivos/exemplos/). A cópia
// do modelo não muda. Um Apud de antes recusa o arquivo novo, com o aviso de
// sempre, em vez de perder as marcas na próxima gravação.
//
// Versão 55 (parte R14h): o título do trabalho no começo do texto (APA) vira um
// Título 1 como os outros, com a marca de que foi o programa que o pôs:
//   { "tipo": "titulo", "nivel": 1, "doTrabalho": true, "trechos": [{ "texto": "Título: subtítulo" }] }
// Até a 54, o título repetido não ficava no texto: ele saía na hora de fazer o
// PDF, o Word e a tela. O bloco "repetido" continua na lista só como o fim da
// Abertura, e o "só este" dele acabou (numa 55, estraga o bloco). A conversão põe
// o título no texto onde ele saía, com a mesma conta de antes (o modelo do
// trabalho, as escolhas dele e o "só este" da linha), e nada onde não saía:
// quem o tirou, quem já começa o texto por ele e quem tem a página de título no
// alto do texto (comOTituloQueSaia, em forma/titulo-do-comeco.ts). A escolha
// "repetir no começo do texto" de um trabalho antigo sai dos "ajustes": ela já
// disse o que tinha a dizer, e a regra do modelo passa a valer só para trabalhos
// novos. O PDF, o Word, o Markdown e a contagem não mudam (os exemplos da 54 em
// src/arquivos/exemplos/). A cópia do modelo não muda. Um Apud de antes recusa o
// arquivo novo, com o aviso de sempre, em vez de mostrar o título duas vezes.
//
// Versão 56 (parte R15a): o texto pode ser sublinhado. A marca "sublinhado"
// entra em "marcas", ao lado de "negrito", "italico" e "sobrescrito", em todo
// lugar em que elas já valiam:
//   { "texto": "um trecho", "marcas": ["negrito", "sublinhado"] }
// Não há conversão: um arquivo de antes não tem a marca e abre como está, com o
// mesmo PDF, o mesmo Word e o mesmo Markdown (os exemplos da 55 em
// src/arquivos/exemplos/). Num arquivo até a 55, a marca estraga o bloco, como
// qualquer outra que não existia. A cópia do modelo não muda. Um Apud de antes
// recusa o arquivo novo, com o aviso de sempre, em vez de perder o sublinhado.
//
// Versão 57 (parte R23): o subscrito e a referência a uma seção.
// - A marca "subscrito" entra em "marcas", ao lado de "sobrescrito", em todo
//   lugar em que ela já valia. Um trecho tem uma ou a outra, nunca as duas:
//     { "texto": "2", "marcas": ["subscrito"] }
// - O título, o apêndice e o anexo ganham um "id" opcional, como o da figura,
//   só quando uma referência cruzada aponta para eles:
//     { "tipo": "titulo", "nivel": 2, "id": "sec-k3j9x2ab", "trechos": [...] }
//   Dois blocos do texto com o mesmo "id" (dois títulos, ou um título e uma
//   figura) estragam o arquivo, como já era entre figuras.
// - A referência cruzada ganha "soNumero", opcional, que só vale "true": sai
//   "2.1", e não "seção 2.1":
//     { "referenciaCruzada": { "alvo": "sec-k3j9x2ab", "soNumero": true } }
// Não há conversão: um arquivo de antes não tem nada disso e abre como está, com
// o mesmo PDF, o mesmo Word e o mesmo Markdown (os exemplos da 56 em
// src/arquivos/exemplos/). Num arquivo até a 56, qualquer um dos três estraga o
// bloco. A hifenização, que na mesma parte passou a nascer ligada na ABNT, é do
// modelo: a cópia de um arquivo de antes fica como estava ("não"), e o programa
// não pergunta (modelos/mudou.ts). Um Apud de antes recusa o arquivo novo, com o
// aviso de sempre, em vez de perder o subscrito ou a referência.
//
// Versão 58 (parte R26a): a página deitada. Qualquer bloco do texto (não os da
// Abertura) ganha "deitada", opcional, que só vale "true":
//     { "tipo": "tabela", "deitada": true, ... }
// Os blocos vizinhos com a marca formam uma folha só, que sai numa página
// virada (ou em várias, se não couber numa). Não há marca de começo nem de fim:
// nenhuma pode faltar, e o que vem depois está em pé porque não tem a marca.
// Não há conversão: um arquivo de antes não tem a marca e abre como está, com o
// mesmo PDF, o mesmo Word e o mesmo Markdown (os exemplos da 57 em
// src/arquivos/exemplos/). Num arquivo até a 57, a marca estraga o bloco. A
// cópia do modelo não muda. Um Apud de antes recusa o arquivo novo, com o aviso
// de sempre, em vez de pôr em pé a tabela larga.
//
// Versão 59 (parte R26b): a figura com partes. Uma figura pode ter, no lugar
// de "imagem", de 2 a 12 "partes" e "porLinha" (1, 2 ou 3):
//     { "tipo": "figura", "porLinha": 2, "partes": [
//         { "imagem": "im-1", "legenda": [...] },
//         { "id": "il-ab12cd34", "imagem": "im-2" }], "titulo": [...], ... }
// A letra não se guarda: é a ordem. A legenda só vai quando existe, e o "id",
// quando uma referência cruzada aponta para a parte; ele não se repete entre as
// partes, as figuras, as tabelas e as seções. Com uma imagem, a figura se guarda
// como sempre, e uma figura com uma parte só está estragada. Num arquivo até a
// 58, "partes" ou "porLinha" estragam o bloco. Não há conversão. A cópia do
// modelo ganha a letra das partes e o lugar dela no valor do Em branco
// (copiaDaVersao58), sem pergunta: o arquivo não tem partes, e as saídas são as
// mesmas (os exemplos da 58 em src/arquivos/exemplos/).
//
// Versão 60 (parte R27a-1): as equações. A fórmula na frase é um trecho novo,
// em todo texto do trabalho que já aceita citação ou nota, na nota de rodapé e
// no resumo; a equação em linha própria é um bloco novo:
//     { "formula": "E = mc^2" }
//     { "tipo": "equacao", "id": "eq-ab12cd34", "formula": "a &= b \\\\ c &= d",
//       "numeracao": "letras", "linhas": [{ "semNumero": true }, { "id": "eq-…" }] }
// "formula" é o código em LaTeX, como a pessoa o escreveu: o que o Apud não
// entende também se guarda. Sem "numeracao", um número para o conjunto; as
// outras são "linhas", "letras" e "nenhuma". "linhas" segue a ordem das linhas
// do código, sem as do fim que não guardam nada, e só vai quando guarda algo. O
// "id" só existe quando uma referência cruzada aponta para a equação ou a
// linha, e não se repete em nada que se aponta. Num arquivo até a 59, a fórmula
// e a equação estragam o bloco. Não há conversão do documento. A cópia do
// modelo ganha as seis opções das equações no valor do Em branco
// (copiaDaVersao59), sem pergunta: o arquivo não tem equações, e as saídas são
// as mesmas (os exemplos da 59 em src/arquivos/exemplos/).
//
// Versão 61 (parte R27a-2): o editor de equações. O documento não muda. A cópia
// do modelo ganha o recuo do parágrafo depois da equação, no valor do Em branco
// (copiaDaVersao60), sem pergunta: sem recuo quando ele começa com letra
// minúscula ("onde x é…"). Num trabalho sem equação, as saídas são as mesmas;
// num com equação, o parágrafo que continua a frase perde o recuo (os exemplos
// da 60 em src/arquivos/exemplos/).
//
// Versão 62 (parte R27c): os teoremas, as definições e as demonstrações. O
// rótulo é um bloco novo, e os blocos do enunciado, que vêm logo depois dele,
// levam uma marca:
//     { "tipo": "enunciado", "especie": "teorema", "id": "enu-ab12cd34",
//       "trechos": [{ "texto": "Banach, 1922" }] },
//     { "tipo": "paragrafo", "noEnunciado": true, "trechos": [...] },
//     { "tipo": "lista", "noEnunciado": true, "itens": [{ "id": "item-…", ... }] }
// "especie" é "teorema", "lema", "corolario", "proposicao", "definicao",
// "exemplo", "observacao", "demonstracao" ou "outro"; só com "outro" há o campo
// "outro", com o nome que a pessoa escreveu ("Conjectura"). "trechos" é o nome,
// sem os parênteses, e pode estar vazio. "comNumero" só vai quando a pessoa
// escolheu o contrário do que o modelo diz. O "id" do rótulo e o de um item de
// lista só existem quando uma referência cruzada os aponta. Um título, um
// apêndice, um anexo, o glossário, o índice, a lista de referências e outro
// rótulo encerram o enunciado. A marca sem rótulo acima sai ao abrir, e um
// rótulo sem nenhum bloco ganha um parágrafo vazio (comOsEnunciadosCertos): o
// texto nunca se perde por isso. Num arquivo até a 61, o bloco, a marca e o id do
// item estragam o bloco. Não há conversão do documento. A cópia do modelo ganha
// as seis opções no valor do Em branco (copiaDaVersao61), sem pergunta, e as
// saídas são as mesmas (os exemplos da 61 em src/arquivos/exemplos/).
//
// Versão 63 (parte R27d-1): o código de programação. O bloco é uma ilustração:
//     { "tipo": "codigo", "id": "il-…", "codigo": "import math\n\ndef f(x):\n    …",
//       "linguagem": "python", "numerarLinhas": true,
//       "linhasCitadas": [{ "id": "lin-…", "linha": 6 }],
//       "titulo": [...], "fonte": [...], "nota": [...] }
// "codigo" fica como a pessoa o escreveu: os espaços, as tabulações e as linhas
// em branco são dela, e as linhas se separam por "\n". "linguagem" só vai quando
// há uma, em minúsculas. "linhasCitadas" só existe quando uma referência cruzada
// aponta uma linha (contadas a partir de 0); a que não existe no código sai ao
// abrir, e a referência avisa. E a marca "codigo", do trecho no meio da frase,
// em todo lugar em que o itálico vale. Num arquivo até a 62, o bloco e a marca
// estragam o arquivo. Não há conversão do documento. A cópia do modelo ganha o
// elemento Código e as palavras dele em cada idioma no valor do Em branco
// (copiaDaVersao62), sem pergunta, e as saídas são as mesmas (os exemplos da 62
// em src/arquivos/exemplos/).
//
// Versão 64 (parte R27d-2): o algoritmo em pseudocódigo. O bloco é uma
// ilustração, com uma linha por passo:
//     { "tipo": "algoritmo", "id": "il-…",
//       "linhas": [{ "id": "lin-…", "nivel": 0, "trechos": [...] }, ...],
//       "semNumeros": true, "titulo": [...], "fonte": [...], "nota": [...] }
// "nivel" diz quantos blocos contêm a linha: a primeira tem 0, e a de baixo, no
// máximo um a mais que a de cima (o que passar disso se acerta ao abrir). O "id"
// da linha só existe quando uma referência cruzada a aponta. As palavras-chave
// ficam nos trechos, em negrito comum; o itálico do comentário ("// …"), os
// números e o "fim" dos blocos são do programa, e não se guardam. "semNumeros" só
// existe quando a pessoa desligou os números. Num arquivo até a 63, o bloco
// estraga o arquivo. Não há conversão do documento. A cópia do modelo ganha o
// elemento Algoritmo e as palavras dele em cada idioma no valor do Em branco
// (copiaDaVersao63), sem pergunta, e as saídas são as mesmas (os exemplos da 63
// em src/arquivos/exemplos/).
//
// Versão 65 (parte R27e-1): as unidades, a química e os atalhos das fórmulas. O
// documento ganha a lista dos atalhos, que só vai quando há algum:
//     "atalhos": [{ "nome": "R", "valor": "\\mathbb{R}" },
//                 { "nome": "norma", "valor": "\\left\\lVert #1\\right\\rVert", "caixas": 1 }]
// "nome" só tem letras sem acento e não se repete; "valor" é o que ele escreve,
// com "#1" a "#4" no lugar das caixas; "caixas" diz quantas são, de 1 a 4. A
// "formula" de um trecho ou de uma equação guarda o atalho, como a pessoa o
// escreveu, e nunca o que ele vale: isso se refaz ao abrir. Num arquivo até a
// 64, a lista estraga o arquivo. Não há conversão, nem do documento nem da cópia
// do modelo: um arquivo de antes não tem atalhos, e as saídas são as mesmas (os
// exemplos da 64 em src/arquivos/exemplos/). Um Apud de antes recusa o arquivo
// novo, com o aviso de sempre, em vez de mostrar os atalhos como código.
//
// Versão 66 (parte R27e-2): os números pela vírgula e a figura em PDF. O
// alinhamento de uma célula da tabela ganha um quarto valor, "pela vírgula", só
// nas células do corpo:
//     "alinhamentos": [{ "linha": 1, "coluna": 2, "alinhamento": "pela vírgula" }]
// A imagem de uma figura (ou de uma parte dela) pode ser um PDF, guardado
// inteiro, como veio. "pagina" diz qual página aparece, e só existe quando não é
// a primeira:
//     { "id": "…", "formato": "pdf", "pagina": 3, "dados": "…",
//       "largura": 244, "altura": 180 }
// No PDF, "largura" e "altura" são as da página, em pontos (72 por polegada). A
// página entra na conta do código: duas páginas do mesmo arquivo são duas
// imagens. O desenho dela, para a tela e para o Word, nunca se guarda. Num
// arquivo até a 65, o quarto alinhamento e a página estragam o arquivo. Não há
// conversão, nem do documento nem da cópia do modelo, e as saídas são as mesmas,
// fora a "Fonte" que ficava sozinha na página seguinte (os exemplos da 65 em
// src/arquivos/exemplos/).
//
// Versão 67 (R27e-3): o título com aparência. O do trabalho, ele em outro idioma
// (no resumo), o de uma obra e o da obra maior dela podem ter itálico,
// sobrescrito, subscrito e fórmula. O texto legível continua onde estava, e a
// forma fica ao lado, só quando existe:
//   "dados": { "titulo": "Fótons com ℏω = 0,50 eV",
//              "formaDoTitulo": [ { "texto": "Fótons com " },
//                                 { "formula": "\hbar\omega = 0{,}50", "legivel": "ℏω = 0,50" }, { "texto": " eV" } ] }
//   { "id": "…", "titulo": "Captura de CO2",
//     "formaDoTitulo": [ { "texto": "Captura de CO" }, { "texto": "2", "marcas": ["subscrito"] } ] }
// O subtítulo tem "formaDoSubtitulo". A forma só vale enquanto diz o mesmo que o
// texto (documento/titulo-com-forma.ts): a que não combina mais não se lê nem se
// grava. Num arquivo até a 66, ela estraga o arquivo. Não há conversão, nem do
// documento nem da cópia do modelo, e as saídas são as mesmas (os exemplos da 66
// em src/arquivos/exemplos/). A biblioteca, pelo mesmo motivo, passou para a 8.
//
// Versão 68 (R27o-1): a "Lista de figuras". A lista de uma espécie só aceita
// também a espécie "Figura": { "tipo": "listaDeIlustracoes", "especie": "Figura" }.
// A tela já a oferecia, e a leitura a recusava: o trabalho com ela não salvava.
// Um Apud que só conhece a 67 recusa o arquivo inteiro com "é de uma versão mais
// nova", em vez de dizer que ele está estragado. Não há conversão, e um arquivo
// de antes abre como está (os exemplos da 67 em src/arquivos/exemplos/).
//
// Versão 69 (R27o-3): o título curto e as opções para o PDF igual ao do LaTeX.
// Uma figura, uma tabela, um código e um algoritmo podem ter "tituloCurto", o
// que a lista mostra no lugar do título da legenda: texto (com itálico,
// sobrescrito e subscrito) e fórmulas, e só quando a pessoa o escreve:
//   { "tipo": "figura", …, "titulo": [ … ], "tituloCurto": [ { "texto": "Montagem" } ] }
// Num arquivo até a 68, ele estraga o arquivo. O modelo ganhou propriedades
// (`PROPRIEDADES_NOVAS_DA_R27O_3`, em src/modelos/arquivo.ts): as letras dos
// títulos, a forma das referências, o espaço das equações, as seções do apêndice,
// o destaque do cabeçalho, as linhas da legenda e o espaço no sumário. A cópia do
// modelo de um arquivo até a 68 as ganha com o valor de como o trabalho já saía
// (`copiaDaVersao68`): fora a Latin Modern, que passou a usar o desenho de 12 pt,
// as saídas são as mesmas (os exemplos da 68 em src/arquivos/exemplos/).
//
// Versão 70 (R27o-4): duas logos numa linha, o coorientador e as escolhas de montagem.
//   - uma linha "logo" de uma página da Abertura pode ter "aoLado": true: ela fica
//     na mesma linha da logo de cima (ou de baixo). Duas logos seguidas sem ele, como
//     num arquivo até a 69, continuam uma embaixo da outra;
//   - os dados podem ter "coorientadores", uma lista de nomes, e um membro da banca
//     pode ter "coorientador": 1, 2… (de qual deles ele traz o nome);
//   - os dados da instituição do modelo podem ter "segundaLogo", uma imagem;
//   - o modelo ganhou propriedades (`PROPRIEDADES_NOVAS_DA_R27O_4`). A cópia do modelo
//     de um arquivo até a 69 as ganha com o valor de como o trabalho saía
//     (`copiaDaVersao69`);
//   - nas escolhas, cada uma vale por si. Até a 69, uma recusada (a montagem que a
//     norma fixa também era) derrubava as outras: as de um trabalho assim ficam
//     guardadas à parte, no nome do modelo com "(escolhas que não valiam)", e a pessoa
//     decide em "O que mudou" (`ajustesDaVersao69`, em src/modelos/ajustes.ts).
// As saídas de um trabalho de antes são as mesmas (os exemplos da 69).
//
// Versão 71 (R27o-5): a forma das referências, ajustável.
//   - o modelo ganhou as opções da forma da lista (`PROPRIEDADES_NOVAS_DA_R27O_5`): a
//     cópia de um arquivo até a 70 as ganha "como no estilo", e a lista não muda;
//   - "referências, destaque do título" acabou: virou "estilo, título do livro" e
//     "estilo, nome da revista, destaque", nos valores do modelo, nas escolhas e nas
//     mudanças recusadas (`regrasDaVersao70` e `ajustesDaVersao70`);
//   - "referências, sem local" e "referências, sem editora" podem ser "nenhum".
// As saídas de um trabalho de antes são as mesmas (os exemplos da 70).
//
// Versão 72 (R27o-7): mais formas para as tabelas e as figuras.
//   - o modelo ganhou propriedades (`PROPRIEDADES_NOVAS_DA_R27O_7`): a tabela curta
//     inteira numa página, as figuras e as tabelas no fim do trabalho, a forma do
//     número delas e a nota na linha do título. A cópia do modelo de um arquivo até a
//     71 as ganha com o valor de como o trabalho saía (`copiaDaVersao71`);
//   - "rótulo da nota" pode ser "nenhum", e o separador da identificação, "barra".
// As saídas de um trabalho de antes são as mesmas (os exemplos da 71).
//
// Versão 73 (R27o-8): mais formas para a página, o resumo e as listas.
//   - o resumo tem parágrafos (`paragrafos`, no lugar de `trechos`): o de antes é o
//     primeiro e único (`paragrafosDoResumo`);
//   - o modelo ganhou propriedades (`PROPRIEDADES_NOVAS_DA_R27O_8`), com o valor de
//     como o trabalho saía, e a data da obra original passa a se mudar em cada
//     trabalho (`copiaDaVersao72`);
//   - valores novos: a posição do número da página pode ser "nenhum", "listas" pode
//     ser "uma em cada bloco de lista", e a data da obra original, "antes do ano,
//     entre colchetes".
// As saídas de um trabalho de antes são as mesmas (os exemplos da 72).
//
// Os arquivos das versões 1 a 4 são da versão de testes do Apud (a versão 1 do
// programa) e não abrem mais (decisão do Francisco, 23/11/2026): são recusados
// com uma mensagem clara e ficam como estão no disco. Arquivo de uma versão
// mais nova, ou estragado, também é recusado com o motivo, sem ser alterado.

import {
  FORMATOS_DE_IMAGEM,
  ESPECIES_ATE_A_VERSAO_42,
  especieDaFigura,
  especieDaLista,
  TAMANHO_DA_ESPECIE,
  ESPECIES_DA_TABELA,
  type EspecieDaTabela,
  LINHAS_DO_ESPACO,
  tamanhoDoEspacoValido,
  TIPOS_DE_REFERENCIA,
  PAPEIS_DA_OBRA,
  SUBTIPOS,
  type TipoDeReferencia,
  type TipoDeTrabalho,
  FORMAS_DO_AUTOR_NO_TEXTO,
  type FormaDoAutorNoTexto,
  type CitacaoAMao,
  type TrechoAMao,
  type ReferenciaAMao,
  type TrechoDaReferencia,
  type MovidaNaLista,
  type ObraSemCitacao,
  OBRAS_SEM_CITACAO,
  TIPOS_DE_TRABALHO,
  PRIMEIRA_VERSAO_DO_FORMATO,
  VERSAO_DO_FORMATO,
  ORDEM_DAS_MARCAS,
  ESPECIES_DE_ENUNCIADO,
  type EspecieDeEnunciado,
  ORDEM_DA_ABERTURA,
  ehBlocoSolto,
  ordenarAbertura,
  FIM_DA_ABERTURA,
  type BlocoDoTrabalho,
  type BlocoNaAbertura,
  type LinhaDaPagina,
  type PecaDaAbertura,
  CAMPOS_DAS_PECAS,
  FAIXAS,
  PARTES_DA_NOTA_DO_AUTOR,
  TIPOS_GUARDAVEIS,
  IDIOMA_OUTRO,
  type Errata,
  type LinhaDaErrata,
  type ListaDeSiglas,
  type MembroDaBanca,
  type ParDaLista,
  type FolhaEmFaixas,
  type NotaDoAutor,
  ARRUMACOES,
  MAXIMO_DE_PARTES,
  MINIMO_DE_PARTES,
  type Arrumacao,
  type FiguraComPartes,
  type FiguraComum,
  type ParteDaFigura,
  temTextoNaAbertura,
  type CampoDaPeca,
  type FaixasDaFolha,
  type PecaDaFolha,
  type Abertura,
  type Afiliacao,
  type Autor,
  type Bloco,
  type Citacao,
  type DadosDoTrabalho,
  type Data,
  type Documento,
  type BlocoDaAbertura,
  type TextoGuardavel,
  type Excecoes,
  type Identificacao,
  type Imagem,
  type ItemDeLista,
  type Localizador,
  type ObraCitada,
  type Referencia,
  type Resumo,
  type TermoDoGlossario,
  type TermoDoIndice,
  type Remissiva,
  type ListaDoIndice,
  LISTAS_DO_INDICE,
  type Trecho,
  type TrechoDeTexto,
  type TrechoDaNota,
  type NotaDeRodape,
  type TrechoDoResumo,
  type TrechoDoTitulo,
  NUMERACOES_DA_EQUACAO,
  type NumeracaoDaEquacao,
  type LinhaDaEquacao,
  type LinhaDoAlgoritmo,
} from "../documento/modelo";
import { semLinhasVazias } from "../documento/equacao";
import { FORMA_DO_CAMPO, lerTituloCurto, obraSemFormaVelha, semFormaVelha, type ComTitulo } from "../documento/titulo-com-forma";
import { codigoDeFora, linhasCitadasQueValem, nomeDaLinguagem } from "../documento/codigo";
import { comNiveisCertos } from "../algoritmo/trechos";
import { comOsEnunciadosCertos, outroNomeValido, todosOsItens } from "../documento/enunciados";
import { lerGradeDoArquivo } from "../documento/tabela";
import {
  ajustesDaVersao8,
  ajustesDaVersao12,
  completarCopia,
  copiaDaVersao8,
  copiaDaVersao12,
  copiaDaVersao18,
  copiaDaVersao18ComASubordinacao,
  neutroNasDesligadas,
  copiaDaVersao24,
  copiaDaVersao25,
  copiaDaVersao26,
  copiaDaVersao27,
  copiaDaVersao29, copiaDaVersao34, copiaDaVersao37, copiaDaVersao38, copiaDaVersao40, copiaDaVersao41, copiaDaVersao42, copiaDaVersao43, copiaDaVersao44, copiaDaVersao45, copiaDaVersao58, copiaDaVersao59, copiaDaVersao60, copiaDaVersao61, copiaDaVersao62, copiaDaVersao63, copiaDaVersao68, copiaDaVersao69, copiaDaVersao70, copiaDaVersao71, copiaDaVersao72, copiaDaVersao15, comARegraLigadaDa14a,
  ajustesDaVersao24,
  ajustesDaVersao43,
  separadoresDaVersao43,
  regrasDaVersao24, regrasDaVersao70, ajustesDaVersao70, DESTAQUE_ATE_A_70,
  REGRAS_QUE_VIRARAM_UMA,
  modeloDoArquivo,
  modeloParaArquivo,
  referenciaDaCopia,
} from "../modelos/arquivo";
import { comOsAtalhos } from "../documento/atalhos";
import { atalhosDoArquivo, type Atalho } from "../equacoes/atalhos";
import { modeloEmbutidoSeHouver } from "../modelos/embutidos";
import { ehEstiloDoApud, ESTILOS_PRONTOS, estiloParaMontar } from "../citacoes/estilo-importado";
import { aMaoSemONumero } from "../citacoes/lista-a-mao";
import { numeraNaMargem } from "../citacoes/numerico";
import { conferirExcecoes, ELEMENTO_DA_NOTA, ELEMENTO_DO_QUADRO } from "../modelos/excecoes";
import { ELEMENTO_DA_ABERTURA } from "../forma/abertura";
import { listaDaAbertura } from "../forma/abertura-na-lista";
import { comOTituloQueSaia, ELEMENTO_DO_TITULO_NO_COMECO, REPETIR_NO_COMECO } from "../forma/titulo-do-comeco";
import { elementoDaPeca } from "../forma/pecas";
import { ajustesDaVersao69, destinoDaEscolha, modeloComAjustes } from "../modelos/ajustes";
import { semOParNasEscolhas } from "../modelos/letra-e-tamanho";
import { fimDaAbertura } from "../documento/lista";
import type { ModeloResolvido } from "../modelos/tipos";
import { IDIOMAS_DO_APUD } from "../modelos/palavras-dos-idiomas";

export const VERSAO_DO_ARQUIVO = 73;

/** A primeira versão do arquivo na versão 2 do Apud. As anteriores são da versão de testes. */
export const PRIMEIRA_VERSAO_DA_V2 = 5;

/** Escolhas do trabalho por modelo: { "ABNT": { "referências, prenomes": "abreviados", "Texto › fonte": "Arial" } }. */
export type AjustesDoTrabalho = Record<string, Record<string, string>>;

export interface Trabalho {
  nome: string;
  /** A cópia do modelo do trabalho, já somada (sem as escolhas do trabalho, que ficam em ajustes). */
  modelo: ModeloResolvido;
  ajustes: AjustesDoTrabalho;
  criadoEm: string;
  modificadoEm: string;
  documento: Documento;
}

/**
 * `versaoDoArquivo`: a versão em que o arquivo estava escrito. Abaixo da `VERSAO_DO_ARQUIVO`, o trabalho foi
 * convertido ao abrir, e a primeira gravação guarda antes uma cópia do arquivo como estava (R0c-4, B-M4).
 */
export type Leitura = { ok: true; trabalho: Trabalho; versaoDoArquivo: number } | { ok: false; erro: string };

/** Escreve o trabalho como texto do arquivo .apud. */
export function escreverArquivo(t: Trabalho): string {
  return montarArquivo(t, textoDaImagem);
}

/**
 * Monta o texto do .apud (o mesmo de `JSON.stringify(arquivo, null, 2)`, letra por letra), com o texto de cada
 * imagem vindo de `imagemNoTexto`, já no recuo em que ela fica. O resto do trabalho é escrito a cada vez; as
 * imagens, que são quase todo o tamanho do arquivo, vêm prontas (R0c-4, o primeiro passo de B-M3).
 */
function montarArquivo(t: Trabalho, imagemNoTexto: (i: Imagem, recuo: string) => string): string {
  const doc = semFormasVelhas(t.documento);
  const imagens = doc.imagens;
  const arquivo = (documento: unknown) => ({
    formato: "apud",
    versao: VERSAO_DO_ARQUIVO,
    nome: t.nome,
    modelo: modeloParaArquivo(t.modelo),
    ajustes: t.ajustes,
    criadoEm: t.criadoEm,
    modificadoEm: t.modificadoEm,
    documento,
  });
  // O que os atalhos de uma fórmula valem se refaz ao abrir: o arquivo guarda só o que a pessoa escreveu.
  const semVale = doc.atalhos?.length ? function (this: unknown, k: string, v: unknown) { return k === "vale" && typeof (this as { formula?: unknown }).formula === "string" ? undefined : v; } : undefined;
  const inteiro = () => JSON.stringify(arquivo(doc), semVale, 2) + "\n";
  if (!imagens.length) return inteiro();
  // Cada imagem entra como um marcador (que nenhum texto do trabalho tem: um número sorteado a cada vez) e,
  // depois, o marcador é trocado pelo texto pronto da imagem.
  const marca = `apud-imagem-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  const esqueleto = JSON.stringify(arquivo({ ...doc, imagens: imagens.map((_, n) => `${marca}-${n}`) }), semVale, 2) + "\n";
  const partes = esqueleto.split(new RegExp(`"${marca}-(\\d+)"`));
  if (partes.length !== 2 * imagens.length + 1) return inteiro();
  let texto = partes[0];
  for (let n = 0; n < imagens.length; n++) {
    const antes = partes[2 * n];
    const recuo = antes.slice(antes.lastIndexOf("\n") + 1);
    if (partes[2 * n + 1] !== String(n) || !/^ *$/.test(recuo)) return inteiro();
    texto += imagemNoTexto(imagens[n], recuo) + partes[2 * n + 2];
  }
  return texto;
}

/** O documento sem a forma de um título que não combina mais com o texto dele (R27e-3). Se nada muda, é o mesmo objeto. */
function semFormasVelhas(doc: Documento): Documento {
  const limpar = <T,>(lista: T[], como: (x: T) => T): T[] => (lista.some((x) => como(x) !== x) ? lista.map(como) : lista);
  const daAbertura = <B extends { tipo: string }>(b: B): B => (b.tipo === "resumo" ? semFormaVelha(b as B & ComTitulo) : b);
  const [dados, blocos, referencias] = [semFormaVelha(doc.dados), limpar(doc.blocos, daAbertura), limpar(doc.referencias, obraSemFormaVelha)];
  const guardados = doc.guardados && limpar(doc.guardados, daAbertura);
  if (dados === doc.dados && blocos === doc.blocos && referencias === doc.referencias && guardados === doc.guardados) return doc;
  return { ...doc, dados, blocos, referencias, ...(guardados ? { guardados } : {}) };
}

/** O texto pronto de cada imagem, com o recuo e o que a imagem era quando ele foi feito (R0c-4). */
const textosDasImagens = new WeakMap<Imagem, { recuo: string; chaves: string[]; valores: unknown[]; texto: string }>();

/**
 * O texto de uma imagem no .apud, no recuo dado: feito uma vez e guardado, e refeito só quando a imagem muda
 * (outro objeto, ou uma propriedade dela trocada). O base64 não é copiado: o texto pronto é o começo, os
 * dados e o fim, juntos (R0c-4, o primeiro passo de B-M3). Medido num trabalho de 40 fotos (27,6 MB): montar o
 * texto do arquivo passou de uns 70 ms para uns 3 ms a cada gravação.
 */
function textoDaImagem(i: Imagem, recuo: string): string {
  const chaves = Object.keys(i);
  const valores = chaves.map((c) => i[c as keyof Imagem]);
  const pronto = textosDasImagens.get(i);
  if (pronto && pronto.recuo === recuo && pronto.chaves.length === chaves.length && pronto.chaves.every((c, n) => c === chaves[n] && pronto.valores[n] === valores[n])) return pronto.texto;
  const comRecuo = (s: string) => s.replace(/\n/g, `\n${recuo}`);
  let texto: string;
  // O base64 não tem nada que o JSON precise escapar: vai entre aspas como está.
  const marca = `apud-dados-${Math.random().toString(36).slice(2)}`;
  const partes = typeof i.dados === "string" && BASE64.test(i.dados) ? comRecuo(JSON.stringify({ ...i, dados: marca }, null, 2)).split(`"${marca}"`) : [];
  if (partes.length === 2) texto = `${partes[0]}"${i.dados}"${partes[1]}`;
  else texto = comRecuo(JSON.stringify(i, null, 2));
  textosDasImagens.set(i, { recuo, chaves, valores, texto });
  return texto;
}

/** O texto montado não abriria de novo: nada é gravado (R0c-1, A-M3). */
export class TextoQueNaoAbre extends Error {}

/**
 * Escreve o trabalho e lê de volta (R0c-1, A-M3): o texto só sai se o Apud o abre de novo. Se não abrir,
 * `TextoQueNaoAbre`, com o motivo, e nada deve ser gravado.
 *
 * `conferidas`: as imagens já lidas de volta numa gravação anterior. O mesmo objeto de imagem não muda, e o
 * texto dela (o base64) é quase todo o tamanho do arquivo: ele não é relido a cada pausa (num trabalho de
 * 45 MB, ler de volta tudo levava uns 200 ms; sem as imagens já lidas, uns 20 ms). O resto do texto é lido
 * de volta inteiro, sempre.
 */
export function escreverConferido(t: Trabalho, conferidas?: WeakSet<Imagem>): string {
  const texto = escreverArquivo(t);
  const imagens = t.documento.imagens;
  const jaLidas = conferidas ? imagens.filter((i) => conferidas.has(i)) : [];
  const semOsDados = (i: Imagem, recuo: string) => JSON.stringify({ ...i, dados: "" }, null, 2).replace(/\n/g, `\n${recuo}`);
  const relido = jaLidas.length ? montarArquivo(t, (i, recuo) => (conferidas!.has(i) ? semOsDados(i, recuo) : textoDaImagem(i, recuo))) : texto;
  const lido = lerArquivo(relido);
  if (!lido.ok) throw new TextoQueNaoAbre(`o texto não abriria de novo (${lido.erro})`);
  for (const i of imagens) conferidas?.add(i);
  return texto;
}

/**
 * O `lerArquivo` de um arquivo de uma lista (o Painel, a gaveta da biblioteca): um erro que a leitura não previu
 * fica no arquivo dele, como "arquivo inválido", e não derruba a lista inteira (R0c-4, B-D20).
 */
export function lerArquivoSemDerrubar(texto: string, ler: (texto: string) => Leitura = lerArquivo): Leitura {
  try {
    return ler(texto);
  } catch {
    return { ok: false, erro: "o arquivo não é um .apud válido (não deu para lê-lo)" };
  }
}

/**
 * Lê o texto de um arquivo .apud e confere se está inteiro.
 * Nunca "conserta" em silêncio: se algo estiver errado, devolve o motivo, e o
 * arquivo fica como está no disco.
 *
 * `embutido` dá os modelos que vêm no Apud, para completar a cópia do modelo
 * de um arquivo anterior à versão 12 (etapa 3g). Os scripts, fora do Vite,
 * passam os modelos lidos da pasta modelos/.
 */
export function lerArquivo(texto: string, embutido: (nome: string) => ModeloResolvido | undefined = modeloEmbutidoSeHouver): Leitura {
  let dados: unknown;
  try {
    dados = JSON.parse(texto.replace(/^﻿/, ""));
  } catch {
    return { ok: false, erro: "o arquivo não é um .apud válido (o texto está incompleto ou foi alterado)" };
  }
  if (!objeto(dados) || dados.formato !== "apud") return { ok: false, erro: "o arquivo não é um trabalho do Apud Editor" };
  if (typeof dados.versao !== "number" || !Number.isInteger(dados.versao) || dados.versao < 1) {
    return { ok: false, erro: "falta a versão do arquivo" };
  }
  if (dados.versao > VERSAO_DO_ARQUIVO) {
    return { ok: false, erro: "este trabalho foi feito numa versão mais nova do Apud Editor. Atualize o programa para abrir" };
  }
  if (dados.versao < PRIMEIRA_VERSAO_DA_V2) {
    return { ok: false, erro: "este trabalho foi feito na versão de testes do Apud Editor e não abre nesta versão" };
  }
  if (typeof dados.nome !== "string") return { ok: false, erro: "falta o nome do trabalho" };
  // Até a versão 8, a cópia do modelo tinha a capa e a folha de rosto antes das peças (etapa 3c);
  // até a 12, a página de título antes das peças (etapa 3h): é convertida ao abrir.
  const antigo = dados.versao < 9;
  const anteriorA3h = dados.versao < 13;
  // Até a 18, as regras de citação no jeito de antes da lista única (etapa 5a-3).
  const anteriorA5a3 = dados.versao < 19;
  const ate3h = dados.modelo === undefined ? undefined : anteriorA3h ? copiaDaVersao12(antigo ? copiaDaVersao8(dados.modelo) : dados.modelo) : dados.modelo;
  const convertida = anteriorA5a3 ? copiaDaVersao18(ate3h) : ate3h;
  // Até a 24, as regras da lista que viraram uma só na 5c (referências, prenomes → estilo, prenomes).
  const anteriorA5c = dados.versao < 25;
  if (anteriorA5c) copiaAntesDa5c(convertida);
  // Até a 43, "travessão" num separador escrevia a meia-risca: passa a "meia-risca", com o mesmo PDF (3n-2b, decisão A).
  const anteriorA3n2b = dados.versao < 44;
  if (anteriorA3n2b && objeto(convertida)) for (const grupo of [convertida.valores, convertida.atalhos]) separadoresDaVersao43(grupo);
  if (dados.versao < 71) copiaAntesDaR27o5(convertida);
  const lido = convertida === undefined ? "falta o modelo do trabalho" : modeloDoArquivo(convertida);
  if (typeof lido === "string") return { ok: false, erro: lido };
  // Até a versão 18, a cópia do modelo não tem as propriedades da etapa 3g (versões 5 a 11), da 3h (até a 12), da 3j (até a 13),
  // da 3k-1a (até a 14), da 3k-1b (até a 15), da 3l-1 (até a 16), da 3m-1 (até a 17) e as regras de citação da 5a-3 (até a 18);
  // até a 21, as mudanças por cima do estilo da 4a-3: é completada ao abrir.
  const incompleta = dados.versao < 22;
  // Até a 18, a cópia da APA não tinha as regras da subordinação: entram com o valor neutro (o do Em branco; 5g-2).
  // Até a 34, a regra do sistema numérico com notas, que a ABNT tinha desligada, passa a valer com o mesmo valor (14a).
  const ligada = dados.versao < 35 ? comARegraLigadaDa14a(lido) : lido;
  const semDesligadas = anteriorA5a3 ? copiaDaVersao18ComASubordinacao(neutroNasDesligadas(ligada, embutido("Em branco")), embutido("Em branco")) : ligada;
  // Até a 24, sem as regras de citação da 5c: entram com o valor neutro (o do Em branco), antes de completar o resto.
  const comA5c = dados.versao < 25 ? copiaDaVersao24(semDesligadas, embutido("Em branco"), referenciaDaCopia(semDesligadas, embutido)) : semDesligadas;
  // Até a 25, sem as regras que ganharam efeito na 5d: entram com o valor neutro (o do Em branco).
  const comA5d1a = dados.versao < 26 ? copiaDaVersao25(comA5c, embutido("Em branco")) : comA5c;
  // Até a 26, sem as propriedades da lista da 5d-1b: entram com o valor do Em branco (o de hoje).
  const comA5d1b = dados.versao < 27 ? copiaDaVersao26(comA5d1a, embutido("Em branco")) : comA5d1a;
  // Até a 27, sem a ordem das referências da 5d-3: entra com o valor do Em branco (a ordem do estilo, a de antes).
  const comA5d = dados.versao < 28 ? copiaDaVersao27(comA5d1b, embutido("Em branco")) : comA5d1b;
  // Até a 29, sem a regra da data da obra original da 5f-1a: entra com o valor neutro (o do Em branco).
  const comA5f1a = dados.versao < 30 ? copiaDaVersao29(comA5d, embutido("Em branco")) : comA5d;
  // Até a 34, sem as regras do sistema numérico da 14a: entram com o valor neutro (o do Em branco).
  const comA14a = dados.versao < 35 ? copiaDaVersao34(comA5f1a, embutido("Em branco")) : comA5f1a;
  // Até a 37, sem as regras do sistema de notas da 14d-1: entram com o valor neutro (o do Em branco).
  const comA14d1 = dados.versao < 38 ? copiaDaVersao37(comA14a, embutido("Em branco")) : comA14a;
  // Até a 38, sem a numeração e o lugar das notas da 14d-2, e com as latinas desligadas: o valor do Em branco.
  const comA14d2 = dados.versao < 39 ? copiaDaVersao38(comA14d1, embutido("Em branco")) : comA14d1;
  // Até a 40, sem as regras da página da 3n-1a: entram com o valor do Em branco (o de hoje).
  const comA3n1a = dados.versao < 41 ? copiaDaVersao40(comA14d2, embutido("Em branco")) : comA14d2;
  // Até a 41, sem as regras da Abertura da 3n-1b: entram com o valor do Em branco (o de hoje).
  const comA3n1b = dados.versao < 42 ? copiaDaVersao41(comA3n1a, embutido("Em branco")) : comA3n1a;
  // Até a 42, sem as regras das ilustrações da 3n-2a: entram com o valor do Em branco (o de hoje).
  const comA3n2a = dados.versao < 43 ? copiaDaVersao42(comA3n1b, embutido("Em branco")) : comA3n1b;
  // Até a 43, sem as regras do sumário, do apêndice e do índice da 3n-2b: entram com o valor do Em branco.
  const comA3n2b = dados.versao < 44 ? copiaDaVersao43(comA3n2a, embutido("Em branco")) : comA3n2a;
  // Até a 44, o espaço do Texto não valia nos parágrafos e chegava à citação longa: fica como era (3n-2c).
  const comA3n2c = dados.versao < 45 ? copiaDaVersao44(comA3n2b) : comA3n2b;
  // Até a 45, sem as tabelas de Idiomas da 3n-3a: entram com o valor do Em branco.
  const comA3n3a = dados.versao < 46 ? copiaDaVersao45(comA3n2c, embutido("Em branco")) : comA3n2c;
  // Até a 15, a página de título sempre ocupava a página dela: entra com o valor do Em branco, e não com o da ABNT de hoje (R8f).
  // Até a 14, sem a hifenização: também com o do Em branco ("não"), porque a ABNT de hoje a liga (R23).
  const comA3k1b = dados.versao < 16 ? copiaDaVersao15(comA3n3a, embutido("Em branco")) : comA3n3a;
  // Até a 58, sem as opções da figura com partes (R26b): entram com o valor do Em branco, sem pergunta.
  const comAR26b = dados.versao < 59 ? copiaDaVersao58(comA3k1b, embutido("Em branco")) : comA3k1b;
  // Até a 59, sem as opções das equações (R27a-1): também com o valor do Em branco.
  const comAR27a = dados.versao < 60 ? copiaDaVersao59(comAR26b, embutido("Em branco")) : comAR26b;
  // Até a 60, sem o recuo do parágrafo depois da equação (R27a-2): também com o valor do Em branco.
  const comAR27a2 = dados.versao < 61 ? copiaDaVersao60(comAR27a, embutido("Em branco")) : comAR27a;
  // Até a 61, sem as opções dos teoremas e das definições (R27c): também com o valor do Em branco.
  const comAR27c = dados.versao < 62 ? copiaDaVersao61(comAR27a2, embutido("Em branco")) : comAR27a2;
  // Até a 62, sem o Código de programação (R27d-1): também com o valor do Em branco.
  const comAR27d = dados.versao < 63 ? copiaDaVersao62(comAR27c, embutido("Em branco")) : comAR27c;
  // Até a 63, sem o Algoritmo (R27d-2): também com o valor do Em branco.
  const comAR27d2 = dados.versao < 64 ? copiaDaVersao63(comAR27d, embutido("Em branco")) : comAR27d;
  // Até a 68, sem as opções da R27o-3: também com o valor do Em branco, o de como o trabalho saía.
  const comAR27o3 = dados.versao < 69 ? copiaDaVersao68(comAR27d2, embutido("Em branco")) : comAR27d2;
  // Até a 69, sem as opções da R27o-4: também com o valor do Em branco.
  const comAR27o4 = dados.versao < 70 ? copiaDaVersao69(comAR27o3, embutido("Em branco")) : comAR27o3;
  // Até a 70, sem a forma das referências da R27o-5: também com o valor do Em branco, o do estilo.
  const comAR27o5 = dados.versao < 71 ? copiaDaVersao70(comAR27o4, embutido("Em branco")) : comAR27o4;
  // Até a 71, sem as opções da R27o-7: com o valor do Em branco, menos a tabela curta, que continua a se partir.
  const comAR27o7 = dados.versao < 72 ? copiaDaVersao71(comAR27o5, embutido("Em branco")) : comAR27o5;
  // Até a 72, sem as opções da R27o-8: também com o valor do Em branco.
  const comAR27o8 = dados.versao < 73 ? copiaDaVersao72(comAR27o7, embutido("Em branco")) : comAR27o7;
  const modelo = incompleta ? completarCopia(comAR27o8, referenciaDaCopia(comAR27o8, embutido)) : comAR27o8;
  const lidos = conferirAjustes(dados.ajustes);
  if (!lidos) return { ok: false, erro: "as escolhas do trabalho estão estragadas" };
  const estilo = modelo.valores.get("citacoes")?.get("estilo csl")?.texto ?? "";
  const converter = (regras: Record<string, string>) => {
    const ate3h = anteriorA3h ? ajustesDaVersao12(antigo ? ajustesDaVersao8(regras) : regras) : regras;
    const ate5c = anteriorA5c ? ajustesDaVersao24(ate3h, estilo) : ate3h;
    return anteriorA3n2b ? ajustesDaVersao43(ate5c) : ate5c;
  };
  // Até a R22b, a APA guardava a letra e o tamanho numa escolha só (“Georgia 11 pt”): viram duas, em todas as normas guardadas.
  const modeloDaNorma = (norma: string) => (norma === modelo.identificacao.nome ? modelo : embutido(norma));
  const comAsDuas = Object.fromEntries(Object.entries(lidos).map(([norma, regras]) => [norma, semOParNasEscolhas(converter(regras), modeloDaNorma(norma))]));
  // Até a 69, uma escolha recusada derrubava as outras: as que não valiam ficam à parte, e o PDF não muda sozinho (R27o-4).
  // Até a 70, o destaque do título era uma escolha só para o livro e a revista (R27o-5): antes de conferir o que valia.
  const estiloDaNorma = (norma: string) => modeloDaNorma(norma)?.valores.get("citacoes")?.get("estilo csl")?.texto ?? "abnt.csl";
  const comAForma = dados.versao < 71 ? Object.fromEntries(Object.entries(comAsDuas).map(([norma, regras]) => [norma, ajustesDaVersao70(regras, estiloDaNorma(norma))])) : comAsDuas;
  const lidas = dados.versao < 70 ? ajustesDaVersao69(comAForma, modeloDaNorma) : comAForma;
  // R3g-1 (versão 49): a Abertura de antes vira blocos na lista do trabalho, com as quebras pelo modelo do trabalho.
  const daNorma = modeloComAjustes(modelo, lidas);
  const conferido = conferirDocumento(dados.documento, daNorma);
  if (typeof conferido === "string") return { ok: false, erro: conferido };
  // Até a 54, o trabalho podia escolher se o título se repetia no começo do texto: já valeu na conversão do documento (R14h).
  const ajustes = dados.versao < 55 ? semORepetir(lidas) : lidas;
  // Até a 35, num estilo de revista que numera na margem, a referência à mão guardava o número (14b-1).
  const documento = dados.versao < 36 && numeraNaMargemDoModelo(modelo, estilo) ? comAMaoSemONumero(conferido) : conferido;
  return {
    ok: true,
    versaoDoArquivo: dados.versao,
    trabalho: {
      nome: dados.nome,
      modelo,
      ajustes,
      criadoEm: typeof dados.criadoEm === "string" ? dados.criadoEm : "",
      modificadoEm: typeof dados.modificadoEm === "string" ? dados.modificadoEm : "",
      documento,
    },
  };
}

/**
 * O estilo do modelo numera a lista na margem (14b-1): um estilo importado,
 * achado na cópia que o modelo leva; sem a cópia, um estilo pronto (o Vancouver
 * e o IEEE numeram na margem). Os estilos do Apud não: neles, quem numera é o
 * Apud, e a referência à mão já era guardada sem o número (14a-1).
 */
function numeraNaMargemDoModelo(modelo: ModeloResolvido, nome: string): boolean {
  if (!nome || ehEstiloDoApud(nome)) return false;
  const achado = estiloParaMontar(nome, modelo.estilos ?? [], []);
  return typeof achado === "string" ? ESTILOS_PRONTOS.some((e) => e.nome === nome) : numeraNaMargem(achado.conteudo);
}

/** As escolhas do trabalho sem a de repetir o título no começo do texto, que acabou na versão 55 (R14h). */
function semORepetir(ajustes: AjustesDoTrabalho): AjustesDoTrabalho {
  const fica = (chave: string) => {
    const d = destinoDaEscolha(chave);
    return d?.elemento !== ELEMENTO_DO_TITULO_NO_COMECO || d.propriedade !== REPETIR_NO_COMECO;
  };
  return Object.fromEntries(Object.entries(ajustes).map(([norma, regras]) => [norma, Object.fromEntries(Object.entries(regras).filter(([chave]) => fica(chave)))]));
}

/** O documento com as referências à mão das listas sem o número (aMaoSemONumero). */
function comAMaoSemONumero(d: Documento): Documento {
  return { ...d, blocos: d.blocos.map((b) => (b.tipo === "referencias" && b.aMao ? { ...b, aMao: aMaoSemONumero(b.aMao) } : b)) };
}

/** A cópia do modelo (em JSON) de um arquivo até a 70: o destaque do título, também nas mudanças recusadas (R27o-5). */
function copiaAntesDaR27o5(copia: unknown): void {
  if (!objeto(copia) || !objeto(copia.valores)) return;
  const citacoes = copia.valores.citacoes;
  if (objeto(citacoes)) regrasDaVersao70(citacoes, undefined, true);
  if (Array.isArray(copia.recusadas)) copia.recusadas = copia.recusadas.filter((r) => !(objeto(r) && r.elemento === "citacoes" && r.propriedade === DESTAQUE_ATE_A_70));
}

/** A cópia do modelo (em JSON) de um arquivo até a 24: as regras da lista que viraram uma só, também nas mudanças recusadas. */
function copiaAntesDa5c(copia: unknown): void {
  if (!objeto(copia) || !objeto(copia.valores)) return;
  const citacoes = copia.valores.citacoes;
  if (objeto(citacoes)) regrasDaVersao24(citacoes, undefined);
  if (Array.isArray(copia.recusadas)) {
    const antigas = new Set(REGRAS_QUE_VIRARAM_UMA.map((t) => t.antiga));
    copia.recusadas = copia.recusadas.filter((r) => !(objeto(r) && r.elemento === "citacoes" && antigas.has(r.propriedade as string)));
  }
}

// ---------------------------------------------------------------------------
// Conferência

function objeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function conferirAjustes(v: unknown): AjustesDoTrabalho | null {
  if (!objeto(v)) return null;
  const saida: AjustesDoTrabalho = {};
  for (const [norma, regras] of Object.entries(v)) {
    if (!objeto(regras) || !Object.values(regras).every((x) => typeof x === "string")) return null;
    saida[norma] = { ...(regras as Record<string, string>) };
  }
  return saida;
}

/**
 * Devolve o documento conferido, ou o motivo do erro. `modelo` (com as
 * escolhas do trabalho) põe as quebras da Abertura de um arquivo até a 48 e o
 * título no começo do texto de um arquivo até a 54.
 */
function conferirDocumento(v: unknown, modelo: ModeloResolvido): Documento | string {
  if (!objeto(v) || !Array.isArray(v.blocos)) return "falta o texto do trabalho";
  if (typeof v.versao !== "number" || v.versao < PRIMEIRA_VERSAO_DO_FORMATO || v.versao > VERSAO_DO_FORMATO) {
    return "o texto do trabalho está numa versão que o programa não conhece";
  }

  if (!Array.isArray(v.referencias)) return "falta a lista de referências do trabalho";
  const referencias: Referencia[] = [];
  const ids = new Set<string>();
  for (const [i, r] of v.referencias.entries()) {
    const ref = conferirReferencia(r, v.versao);
    if (!ref) return `a referência ${i + 1} da lista está estragada`;
    if (ids.has(ref.id)) return `a referência ${i + 1} usa o mesmo código de outra (${ref.id})`;
    ids.add(ref.id);
    referencias.push(ref);
  }

  // R3g-1 (versão 49): a Abertura e o texto numa lista só. A Abertura vai até a marca do fim dela (documento/lista.ts).
  const naLista = v.versao >= 49 ? separarALista(v.blocos) : { abertura: [], texto: v.blocos };
  const blocos: Bloco[] = [];
  const idsDosAlvos = new Set<string>();
  // O número do bloco no aviso conta só o texto, como a pessoa o vê no editor.
  for (const [i, b] of naLista.texto.entries()) {
    const lido = conferirBloco(b, v.versao);
    const naFolha = lido && typeof lido === "object" ? deitadaDoArquivo(b as Record<string, unknown>, v.versao) : {};
    const noEnunciado = lido && typeof lido === "object" ? noEnunciadoDoArquivo(b as Record<string, unknown>, v.versao) : {};
    const bloco = lido && naFolha && noEnunciado && (typeof lido === "string" ? lido : { ...lido, ...naFolha, ...noEnunciado });
    if (!bloco) return `o bloco ${i + 1} do texto está estragado`;
    if (typeof bloco === "string") return `o bloco ${i + 1} do texto está estragado: ${bloco}`;
    // Dois alvos com o mesmo identificador: a referência cruzada não saberia a qual apontar (desde a 57, também um título).
    // As partes de uma figura (R26b), as linhas de uma equação (R27a-1), os itens de uma lista (R27c) e as linhas de um código (R27d-1) e de um algoritmo (R27d-2) também são alvos.
    const deDentro = (bloco.tipo === "figura" && bloco.partes) || (bloco.tipo === "equacao" && bloco.linhas) || (bloco.tipo === "lista" && todosOsItens(bloco.itens)) || (bloco.tipo === "codigo" && bloco.linhasCitadas) || (bloco.tipo === "algoritmo" && bloco.linhas) || [];
    for (const id of ["id" in bloco ? bloco.id : undefined, ...deDentro.map((p) => p.id)]) {
      if (!id) continue;
      if (idsDosAlvos.has(id)) return `o bloco ${i + 1} do texto usa o mesmo código de outra figura, tabela, equação, seção, teorema, item ou linha (${id})`;
      idsDosAlvos.add(id);
    }
    blocos.push(bloco);
  }

  const dados = conferirDados(v.dados, v.versao);
  if (!dados) return "os dados do trabalho (título, autores, curso...) estão estragados";
  // A Abertura: até a 48, à parte (nas versões 5 e 6, em caixas de marcar), convertida em blocos da lista; desde a 49, na lista.
  let abertura: { blocos: BlocoNaAbertura[]; guardados: TextoGuardavel[]; semIdentificacao: boolean };
  // Até a 54, o "só este" do título repetido no começo do texto: diz, na conversão, se ele saía (R14h).
  let doRepetido: Excecoes | undefined;
  if (v.versao < 49) {
    const antiga = v.versao < 7 ? conferirAberturaDaVersao6(v.abertura) : conferirAbertura(v.abertura, v.versao);
    if (typeof antiga === "string") return antiga;
    // Versão 14 (etapa 3j): o "só este" do título repetido no começo do texto.
    if (v.tituloRepetido !== undefined) {
      if (!objeto(v.tituloRepetido)) return "o título repetido no começo do texto está estragado";
      const ex = excecoesDoBloco(v.tituloRepetido, ELEMENTO_DO_TITULO_NO_COMECO);
      if (typeof ex === "string") return `o título repetido no começo do texto está estragado: ${ex}`;
      doRepetido = ex.excecoes;
    }
    // A ordem de antes era sempre a da norma (o bloco solto preso ao de cima): é a ordem em que o PDF saía.
    abertura = { ...antiga, blocos: listaDaAbertura(ordenarAbertura(antiga.blocos), modelo) };
  } else {
    if (v.abertura !== undefined || v.tituloRepetido !== undefined) return "a Abertura do trabalho está estragada (ela fica na lista dos blocos)";
    const nova = conferirAberturaNaLista(naLista.abertura, v.guardados, v.semIdentificacao, v.versao);
    if (typeof nova === "string") return nova;
    abertura = nova;
    doRepetido = nova.doRepetido;
  }
  if (!Array.isArray(v.imagens)) return "falta a lista de imagens do trabalho";
  const imagens: Imagem[] = [];
  const idsDasImagens = new Set<string>();
  for (const [i, im] of v.imagens.entries()) {
    const imagem = conferirImagem(im, v.versao);
    if (!imagem) return `a imagem ${i + 1} está estragada`;
    if (idsDasImagens.has(imagem.id)) return `a imagem ${i + 1} usa o mesmo código de outra (${imagem.id})`;
    idsDasImagens.add(imagem.id);
    imagens.push(imagem);
  }
  // Versão 18 (etapa 3m-1): a Abertura lembra se estava aberta.
  if (v.aberturaAberta !== undefined && v.aberturaAberta !== true) return "a Abertura aberta ou recolhida está estragada";
  // Versão 27 (5d-1b): as obras que entram na lista sem citação. Uma marca de obra apagada não estraga nada.
  let obrasSemCitacao: Record<string, ObraSemCitacao> | undefined;
  if (v.obrasSemCitacao !== undefined) {
    const marcas = v.obrasSemCitacao;
    if (!objeto(marcas) || !Object.values(marcas).every((m) => (OBRAS_SEM_CITACAO as readonly unknown[]).includes(m))) return "as obras sem citação estão estragadas";
    obrasSemCitacao = { ...(marcas as Record<string, ObraSemCitacao>) };
  }
  // Versão 30 (5f-1a): as obras citadas que ficam fora da lista. Uma obra apagada na lista não estraga nada.
  let foraDaLista: string[] | undefined;
  if (v.foraDaLista !== undefined) {
    if (!Array.isArray(v.foraDaLista) || !v.foraDaLista.every((id) => texto(id) && id)) return "as obras fora da lista estão estragadas";
    foraDaLista = [...new Set(v.foraDaLista as string[])];
  }
  // Versão 50 (R3g-2): as obras do trabalho travadas, com a data.
  if (v.obrasTravadasEm !== undefined && (v.versao < 50 || !texto(v.obrasTravadasEm) || !v.obrasTravadasEm)) return "a trava das obras do trabalho está estragada";
  // Versão 65 (R27e-1): os atalhos das fórmulas.
  let atalhos: Atalho[] | undefined;
  if (v.atalhos !== undefined) {
    const lidos = v.versao < 65 ? null : atalhosDoArquivo(v.atalhos);
    if (!lidos) return "os atalhos das fórmulas estão estragados";
    atalhos = lidos;
  }
  // Figura com imagem que não está no arquivo não estraga o trabalho: o Apud avisa na figura.
  const documento: Documento = {
    versao: VERSAO_DO_FORMATO,
    dados,
    blocos: [...abertura.blocos, ...comOsEnunciadosCertos(blocos)],
    ...(abertura.guardados.length ? { guardados: abertura.guardados } : {}),
    ...(abertura.semIdentificacao ? { semIdentificacao: true as const } : {}),
    referencias,
    imagens,
    ...(v.aberturaAberta ? { aberturaAberta: true as const } : {}),
    ...(obrasSemCitacao && Object.keys(obrasSemCitacao).length ? { obrasSemCitacao } : {}),
    ...(foraDaLista?.length ? { foraDaLista } : {}),
    ...(typeof v.obrasTravadasEm === "string" ? { obrasTravadasEm: v.obrasTravadasEm } : {}),
    ...(atalhos?.length ? { atalhos } : {}),
  };
  return comOsAtalhos(v.versao < 55 ? comOTituloQueSaia(documento, modelo, doRepetido) : documento);
}

const MARCAS_DA_REFERENCIA = ["italico", "negrito", "sublinhado", "versalete", "sobrescrito", "subscrito"] as const;

/** Os pedaços de uma referência escrita pela pessoa (5d-1b; desde a 5f-1b, também a referência genérica). */
function conferirTrechosDaReferencia(v: unknown): TrechoDaReferencia[] | null {
  if (!Array.isArray(v)) return null;
  const pedacos: TrechoDaReferencia[] = [];
  for (const p of v) {
    if (!objeto(p) || !texto(p.texto) || !opcional(p.endereco, texto)) return null;
    if (!MARCAS_DA_REFERENCIA.every((m) => opcional(p[m], simOuNao))) return null;
    const pedaco: TrechoDaReferencia = { texto: p.texto };
    for (const m of MARCAS_DA_REFERENCIA) if (p[m]) pedaco[m] = true;
    if (p.endereco) pedaco.endereco = p.endereco;
    pedacos.push(pedaco);
  }
  return pedacos;
}

/** As referências escritas à mão de uma lista (5d-1b): pelo código da obra, o texto em pedaços e o que o Apud escrevia. */
function conferirReferenciasAMao(v: unknown): Record<string, ReferenciaAMao> | null {
  if (!objeto(v)) return null;
  const saida: Record<string, ReferenciaAMao> = {};
  for (const [id, r] of Object.entries(v)) {
    if (!objeto(r) || !texto(r.automatica)) return null;
    const pedacos = conferirTrechosDaReferencia(r.texto);
    if (!pedacos) return null;
    saida[id] = { texto: pedacos, automatica: r.automatica };
  }
  return saida;
}

/** As referências movidas de uma lista (5d-1b): cada uma logo depois de outra, ou no começo (null). */
function conferirMovidas(v: unknown): MovidaNaLista[] | null {
  if (!Array.isArray(v)) return null;
  const saida: MovidaNaLista[] = [];
  for (const m of v) {
    if (!objeto(m) || !texto(m.referencia) || !m.referencia || !(m.depoisDe === null || texto(m.depoisDe))) return null;
    saida.push({ referencia: m.referencia, depoisDe: m.depoisDe as string | null });
  }
  return saida;
}

/** O que a pessoa escreveu à mão ou moveu numa lista de referências colada (R17b), conferido; null se estiver estragado. */
export function conferirMudancasDaLista(v: { aMao?: unknown; movidas?: unknown }): { aMao?: Record<string, ReferenciaAMao>; movidas?: MovidaNaLista[] } | null {
  const aMao = v.aMao === undefined ? undefined : conferirReferenciasAMao(v.aMao);
  const movidas = v.movidas === undefined ? undefined : conferirMovidas(v.movidas);
  if (aMao === null || movidas === null) return null;
  return { ...(aMao && Object.keys(aMao).length ? { aMao } : {}), ...(movidas?.length ? { movidas } : {}) };
}

/** O bloco conferido; null se estiver estragado; um texto com o motivo, quando há um (exceção estragada). */
function conferirBloco(b: unknown, versao: number): Bloco | string | null {
  if (!objeto(b)) return null;
  const trechos = (x: unknown) => conferirTrechos(x, versao);
  switch (b.tipo) {
    case "paragrafo": {
      const t = trechos(b.trechos);
      if (!t) return null;
      const ex = excecoesDoBloco(b, "paragrafo");
      return typeof ex === "string" ? ex : { tipo: "paragrafo", trechos: t, ...ex };
    }
    case "titulo": {
      const t = trechos(b.trechos);
      const nivel = b.nivel;
      if (!t || ![1, 2, 3, 4, 5].includes(nivel as number)) return null;
      // (Uma versão de teste guardava "numerado"; hoje o número é escrito no texto, e o campo é ignorado.)
      const ex = excecoesDoBloco(b, `titulos.nivel${nivel}`);
      // 16d (versões 48 a 50): a orientação da seção, uma frase (texto não vazio). Fora delas, estraga o bloco.
      // R3g-4 (versão 51): a conversão a tira (era só da tela: não saía no PDF, no Word nem no Markdown).
      if (b.dica !== undefined && (versao < 48 || versao > 50 || !texto(b.dica) || !b.dica.trim())) return null;
      // Versão 55 (R14h): a marca do título do trabalho, que o programa pôs no começo do texto.
      if (b.doTrabalho !== undefined && (versao < 55 || b.doTrabalho !== true)) return null;
      const id = idDaSecao(b, versao);
      if (!id) return null;
      return typeof ex === "string" ? ex : { tipo: "titulo", nivel: nivel as 1 | 2 | 3 | 4 | 5, ...id, ...(b.doTrabalho ? { doTrabalho: true as const } : {}), trechos: t, ...ex };
    }
    case "lista": {
      const itens = conferirItens(b.itens, versao);
      if (!itens || typeof b.sequencia !== "boolean") return null;
      // Versão 10 (etapa 3d): a lista também pode ter "só esta".
      const ex = excecoesDoBloco(b, "listas");
      return typeof ex === "string" ? ex : { tipo: "lista", sequencia: b.sequencia, itens, ...ex };
    }
    case "quebra":
      return { tipo: "quebra" };
    // 3n-1b (versão 42): a página em branco e a epígrafe no texto.
    case "paginaEmBranco": {
      if (versao < 42) return null;
      if (b.contar !== undefined && b.contar !== false) return null;
      if (b.mostrarNumero !== undefined && b.mostrarNumero !== true) return null;
      return { tipo: "paginaEmBranco", ...(b.contar === false ? { contar: false as const } : {}), ...(b.mostrarNumero === true ? { mostrarNumero: true as const } : {}) };
    }
    case "epigrafe": {
      if (versao < 42) return null;
      const paragrafos = conferirParagrafos(b.paragrafos, versao);
      if (!paragrafos || !texto(b.autoria)) return null;
      const ex = excecoesDoBloco(b, "abertura.epigrafe");
      return typeof ex === "string" ? ex : { tipo: "epigrafe", paragrafos, autoria: b.autoria, ...ex };
    }
    // Etapa 3m-1 (versão 18): o Espaço entre blocos, em linhas inteiras de 1 a 5.
    // Etapa 4a-1 (versão 20): também meia linha (de meia em meia até 5) e pontos (até 72 pt).
    case "espaco": {
      if (versao < 18) return null;
      if (versao < 20) {
        if (b.pontos !== undefined || !(LINHAS_DO_ESPACO as readonly unknown[]).includes(b.linhas)) return `o tamanho do espaço (${String(b.linhas)}) não é de 1 a 5 linhas`;
        return { tipo: "espaco", linhas: b.linhas as number };
      }
      const tamanho = tamanhoDoEspacoValido({ ...(b.linhas !== undefined ? { linhas: b.linhas } : {}), ...(b.pontos !== undefined ? { pontos: b.pontos } : {}) });
      if (!tamanho) return `o tamanho do espaço não é de meia a 5 linhas nem de 1 a 72 pt`;
      return { tipo: "espaco", ...tamanho };
    }
    case "referencias": {
      // Versão 12 (etapa 3g): "só este" na página nova da lista.
      const ex = excecoesDoBloco(b, "referencias");
      if (typeof ex === "string") return ex;
      // Versão 27 (5d-1b): as referências escritas à mão e as movidas nesta lista.
      const aMao = b.aMao === undefined ? undefined : conferirReferenciasAMao(b.aMao);
      if (aMao === null) return "as referências escritas à mão na lista estão estragadas";
      const movidas = b.movidas === undefined ? undefined : conferirMovidas(b.movidas);
      if (movidas === null) return "as referências movidas na lista estão estragadas";
      return { tipo: "referencias", ...ex, ...(aMao && Object.keys(aMao).length ? { aMao } : {}), ...(movidas?.length ? { movidas } : {}) };
    }
    // Versão 33 (5f-3): o bloco "Referência da obra", ligado a uma obra pelo código.
    case "referenciaDaObra": {
      if (versao < 33) return null;
      if (!texto(b.obra) || !b.obra) return "o bloco “Referência da obra” não diz qual é a obra";
      if (b.naLista !== undefined && b.naLista !== true) return null;
      const aMao = b.aMao === undefined ? undefined : conferirReferenciasAMao({ [b.obra]: b.aMao })?.[b.obra];
      if (aMao === undefined && b.aMao !== undefined) return "a referência escrita à mão no bloco “Referência da obra” está estragada";
      return { tipo: "referenciaDaObra", obra: b.obra, ...(b.naLista ? { naLista: true } : {}), ...(aMao ? { aMao } : {}) };
    }
    // Etapa 3g (versão 12): o começo de um apêndice ou anexo, e o glossário.
    case "apendice":
    case "anexo": {
      const t = trechos(b.trechos);
      if (!t) return null;
      const id = idDaSecao(b, versao);
      if (!id) return null;
      const ex = excecoesDoBloco(b, b.tipo === "apendice" ? "depois.apendice" : "depois.anexo");
      return typeof ex === "string" ? ex : { tipo: b.tipo, ...id, trechos: t, ...ex };
    }
    // 3n-2b (versão 44): o índice remissivo e as remissivas dele.
    case "indice": {
      if (versao < 44 || !LISTAS_DO_INDICE.includes(b.lista as ListaDoIndice)) return null;
      const remissivas = b.remissivas === undefined ? [] : conferirRemissivas(b.remissivas);
      if (!remissivas) return null;
      const ex = excecoesDoBloco(b, "depois.indice");
      return typeof ex === "string" ? ex : { tipo: "indice", lista: b.lista as ListaDoIndice, ...(remissivas.length ? { remissivas } : {}), ...ex };
    }
    case "glossario": {
      if (!Array.isArray(b.termos)) return null;
      const termos: TermoDoGlossario[] = [];
      for (const t of b.termos) {
        if (!objeto(t)) return null;
        const termo = conferirSoTexto(t.termo, versao);
        const definicao = conferirTrechos(t.definicao, versao);
        if (!termo || !definicao) return null;
        termos.push({ termo, definicao });
      }
      const ex = excecoesDoBloco(b, "depois.glossario");
      return typeof ex === "string" ? ex : { tipo: "glossario", termos, ...ex };
    }
    // Fase 3 (versão 4)
    case "citacaoLonga": {
      // Até a versão 17, um parágrafo só (`trechos`); a partir da 18 (etapa 3m-1), a lista dos parágrafos.
      let paragrafos: Trecho[][];
      if (versao < 18) {
        const t = trechos(b.trechos);
        if (!t) return null;
        paragrafos = [t];
      } else {
        const p = conferirParagrafosDoBloco(b.paragrafos, versao);
        if (typeof p === "string") return `a citação longa ${p}`;
        paragrafos = p;
      }
      // Versão 8 (etapa 3b): a citação longa também pode ter "só este".
      const ex = excecoesDoBloco(b, "citacaoLonga");
      return typeof ex === "string" ? ex : { tipo: "citacaoLonga", paragrafos, ...ex };
    }
    case "figura": {
      const imagens = imagensDaFiguraDoArquivo(b, versao);
      if (!imagens) return null;
      // Versão 43 (3n-2a): a espécie é o nome que o modelo lista; até a 42, só "grafico" ou "quadro".
      if (b.especie !== undefined) {
        const antiga = (ESPECIES_ATE_A_VERSAO_42 as readonly unknown[]).includes(b.especie);
        if (versao < 43 ? !antiga : !antiga && (typeof b.especie !== "string" || !especieDaFigura(b.especie) || b.especie !== b.especie.trim() || b.especie.length > TAMANHO_DA_ESPECIE)) return null;
      }
      if (b.largura !== undefined && !(typeof b.largura === "number" && b.largura >= 10 && b.largura <= 100)) return null;
      const colunas = duasColunasDoArquivo(b, versao);
      if (!colunas) return null;
      const id = conferirIdentificacao(b, versao);
      if (!id) return null;
      const ex = excecoesDoBloco(b, "ilustracoes.figura");
      if (typeof ex === "string") return ex;
      if (!opcional(b.id, idDaIlustracao)) return null;
      return {
        tipo: "figura",
        ...(b.id ? { id: b.id as string } : {}),
        ...imagens,
        ...(typeof b.especie === "string" && b.especie ? { especie: b.especie } : {}),
        ...(b.largura !== undefined ? { largura: b.largura } : {}),
        ...colunas,
        ...id,
        ...ex,
      };
    }
    case "tabela": {
      if (!Array.isArray(b.linhas) || b.linhas.length === 0) return null;
      const linhas: Trecho[][][] = [];
      for (const linha of b.linhas) {
        if (!Array.isArray(linha) || linha.length === 0) return null;
        const celulas: Trecho[][] = [];
        for (const c of linha) {
          const t = trechos(c);
          if (!t) return null;
          celulas.push(t);
        }
        linhas.push(celulas);
      }
      // A grade é retangular: toda linha com o mesmo número de células.
      if (linhas.some((l) => l.length !== linhas[0].length)) return null;
      const cab = b.cabecalho;
      if (typeof cab !== "number" || !Number.isInteger(cab) || cab < 0 || cab > linhas.length) return null;
      const colunas = duasColunasDoArquivo(b, versao);
      if (!colunas) return null;
      const id = conferirIdentificacao(b, versao);
      if (!id) return null;
      // Células juntadas, alinhamentos e fios das linhas (versão 11, etapa 3f); as larguras das colunas (versão 17, etapa 3l-1).
      const grade = lerGradeDoArquivo(b, linhas, cab);
      if (typeof grade === "string") return grade;
      // "Pela vírgula" (versão 66, R27e-2).
      if (versao < 66 && grade.alinhamentos?.some((a) => a.alinhamento === "pela vírgula")) return null;
      // O Quadro feito como tabela (versão 17, etapa 3l-1).
      if (b.especie !== undefined && !(ESPECIES_DA_TABELA as readonly unknown[]).includes(b.especie)) return `“${String(b.especie)}” não é uma espécie de tabela (só “quadro”)`;
      const especie = b.especie as EspecieDaTabela | undefined;
      const ex = excecoesDoBloco(b, especie === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela");
      if (!opcional(b.id, idDaIlustracao)) return null;
      return typeof ex === "string" ? ex : { tipo: "tabela", ...(b.id ? { id: b.id as string } : {}), linhas, cabecalho: cab, ...grade, ...(especie ? { especie } : {}), ...colunas, ...id, ...ex };
    }
    // Versão 63 (R27d-1): o código de programação.
    case "codigo": {
      if (versao < 63 || !texto(b.codigo) || !opcional(b.id, idDaIlustracao) || !(b.numerarLinhas === undefined || b.numerarLinhas === true)) return null;
      const linguagem = nomeDaLinguagem(b.linguagem);
      if (b.linguagem !== undefined && !linguagem) return null;
      if (b.linhasCitadas !== undefined && !(Array.isArray(b.linhasCitadas) && b.linhasCitadas.every((l) => objeto(l) && idDaIlustracao(l.id) && Number.isInteger(l.linha)))) return null;
      const colunas = duasColunasDoArquivo(b, versao);
      const id = conferirIdentificacao(b, versao);
      if (!colunas || !id) return null;
      const ex = excecoesDoBloco(b, "ilustracoes.codigo");
      if (typeof ex === "string") return ex;
      const codigo = codigoDeFora(b.codigo);
      const citadas = linhasCitadasQueValem(b.linhasCitadas, codigo);
      return {
        tipo: "codigo",
        ...(b.id ? { id: b.id as string } : {}),
        codigo,
        ...(linguagem ? { linguagem } : {}),
        ...(b.numerarLinhas ? { numerarLinhas: true as const } : {}),
        ...(citadas.length ? { linhasCitadas: citadas } : {}),
        ...colunas,
        ...id,
        ...ex,
      };
    }
    // Versão 64 (R27d-2): o algoritmo.
    case "algoritmo": {
      if (versao < 64 || !opcional(b.id, idDaIlustracao) || !(b.semNumeros === undefined || b.semNumeros === true) || !Array.isArray(b.linhas) || !b.linhas.length) return null;
      const linhas: LinhaDoAlgoritmo[] = [];
      for (const l of b.linhas) {
        if (!objeto(l) || !opcional(l.id, idDaIlustracao) || !Number.isInteger(l.nivel) || (l.nivel as number) < 0) return null;
        const trechos = conferirTrechos(l.trechos, versao);
        if (!trechos) return null;
        linhas.push({ ...(l.id ? { id: l.id as string } : {}), nivel: l.nivel as number, trechos });
      }
      const colunas = duasColunasDoArquivo(b, versao);
      const id = conferirIdentificacao(b, versao);
      if (!colunas || !id) return null;
      const ex = excecoesDoBloco(b, "ilustracoes.algoritmo");
      if (typeof ex === "string") return ex;
      return { tipo: "algoritmo", ...(b.id ? { id: b.id as string } : {}), linhas: comNiveisCertos(linhas), ...(b.semNumeros ? { semNumeros: true as const } : {}), ...colunas, ...id, ...ex };
    }
    // Versão 60 (R27a-1): a equação em linha própria.
    case "equacao": {
      if (versao < 60 || !texto(b.formula) || !opcional(b.id, idDaIlustracao)) return null;
      if (b.numeracao !== undefined && !(NUMERACOES_DA_EQUACAO as readonly unknown[]).includes(b.numeracao)) return null;
      const linhas = b.linhas === undefined ? [] : linhasDaEquacaoDoArquivo(b.linhas);
      if (!linhas) return null;
      return {
        tipo: "equacao",
        ...(b.id ? { id: b.id as string } : {}),
        formula: b.formula,
        ...(b.numeracao ? { numeracao: b.numeracao as NumeracaoDaEquacao } : {}),
        ...(linhas.length ? { linhas } : {}),
      };
    }
    // Versão 62 (R27c): o rótulo de um teorema, de uma definição, de uma demonstração.
    case "enunciado": {
      const nome = trechos(b.trechos);
      if (versao < 62 || !nome || !opcional(b.id, idDaIlustracao) || !opcional(b.comNumero, simOuNao)) return null;
      if (!(ESPECIES_DE_ENUNCIADO as readonly unknown[]).includes(b.especie)) return null;
      const outro = texto(b.outro) ? outroNomeValido(b.outro) : "";
      if (b.especie === "outro" ? !outro : b.outro !== undefined) return null;
      return {
        tipo: "enunciado",
        especie: b.especie as EspecieDeEnunciado,
        ...(outro ? { outro } : {}),
        ...(b.comNumero !== undefined ? { comNumero: b.comNumero as boolean } : {}),
        ...(b.id ? { id: b.id as string } : {}),
        trechos: nome,
      };
    }
    default:
      return null;
  }
}

/** O que o arquivo guarda de cada linha de uma equação (versão 60, R27a-1). `null`: estragado. */
function linhasDaEquacaoDoArquivo(v: unknown): LinhaDaEquacao[] | null {
  if (!Array.isArray(v)) return null;
  const linhas: LinhaDaEquacao[] = [];
  for (const l of v) {
    if (!objeto(l) || !opcional(l.id, idDaIlustracao) || (l.semNumero !== undefined && l.semNumero !== true)) return null;
    linhas.push({ ...(l.id ? { id: l.id as string } : {}), ...(l.semNumero ? { semNumero: true as const } : {}) });
  }
  return semLinhasVazias(linhas);
}

/**
 * A figura ou a tabela nas duas colunas (versão 41, etapa 3n-1a): só `true`, e só
 * a partir da 41. `null` quando o dado está estragado.
 */
function duasColunasDoArquivo(b: Record<string, unknown>, versao: number): { duasColunas?: true } | null {
  if (b.duasColunas === undefined) return {};
  return versao >= 41 && b.duasColunas === true ? { duasColunas: true } : null;
}

/** A imagem da figura comum ou, desde a versão 59 (R26b), as partes e a arrumação delas: uma coisa ou a outra. `null`: estragado. */
function imagensDaFiguraDoArquivo(b: Record<string, unknown>, versao: number): Pick<FiguraComum, "imagem"> | Pick<FiguraComPartes, "partes" | "porLinha"> | null {
  if (b.partes === undefined) return texto(b.imagem) && b.imagem && b.porLinha === undefined ? { imagem: b.imagem } : null;
  if (versao < 59 || b.imagem !== undefined || !ARRUMACOES.includes(b.porLinha as Arrumacao)) return null;
  if (!Array.isArray(b.partes) || b.partes.length < MINIMO_DE_PARTES || b.partes.length > MAXIMO_DE_PARTES) return null;
  const partes: ParteDaFigura[] = [];
  for (const p of b.partes) {
    if (!objeto(p) || !texto(p.imagem) || !p.imagem || !opcional(p.id, idDaIlustracao)) return null;
    const legenda = p.legenda === undefined ? undefined : conferirTrechos(p.legenda, versao);
    if (legenda === null) return null;
    partes.push({ ...(p.id ? { id: p.id as string } : {}), imagem: p.imagem, ...(legenda?.length ? { legenda } : {}) });
  }
  return { partes, porLinha: b.porLinha as Arrumacao };
}

/** A marca da página deitada (R26a): só `true`, e só a partir da versão 58; antes, estraga o bloco (null). */
function deitadaDoArquivo(b: Record<string, unknown>, versao: number): { deitada?: true } | null {
  if (b.deitada === undefined) return {};
  return versao >= 58 && b.deitada === true ? { deitada: true } : null;
}

/** A marca de que o bloco é de um enunciado (R27c): só `true`, e só a partir da versão 62; antes, estraga o bloco (null). */
function noEnunciadoDoArquivo(b: Record<string, unknown>, versao: number): { noEnunciado?: true } | null {
  if (b.noEnunciado === undefined) return {};
  return versao >= 62 && b.noEnunciado === true ? { noEnunciado: true } : null;
}

/** O identificador de uma figura ou tabela (etapa 3g): letras, números, - e _. */
const idDaIlustracao = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);

/** O código de um título, de um apêndice ou de um anexo (R23): existe desde a versão 57; antes, estraga o bloco (null). */
function idDaSecao(b: Record<string, unknown>, versao: number): { id?: string } | null {
  if (b.id === undefined) return {};
  return versao >= 57 && idDaIlustracao(b.id) ? { id: b.id } : null;
}

/** As exceções de um bloco ({} quando não há), ou o motivo do erro. */
function excecoesDoBloco(b: Record<string, unknown>, elemento: string): { excecoes?: Excecoes } | string {
  if (b.excecoes === undefined) return {};
  const c = conferirExcecoes(elemento, b.excecoes);
  if (!c.ok) return c.erro;
  return c.excecoes ? { excecoes: c.excecoes } : {};
}

/** Título, fonte e nota de uma figura ou tabela. */
function conferirIdentificacao(b: Record<string, unknown>, versao: number): Identificacao | null {
  const titulo = conferirTrechos(b.titulo, versao);
  const fonte = conferirTrechos(b.fonte, versao);
  if (!titulo || !fonte || !opcional(b.fontePropria, simOuNao)) return null;
  let nota: Trecho[] | null | undefined;
  if (b.nota !== undefined) {
    nota = conferirTrechos(b.nota, versao);
    if (!nota) return null;
  }
  // R27o-3 (versão 69): o título curto, para a lista.
  const tituloCurto = b.tituloCurto === undefined ? undefined : lerTituloCurto(b.tituloCurto);
  if (b.tituloCurto !== undefined && (versao < 69 || !tituloCurto)) return null;
  return { titulo, fonte, ...(b.fontePropria ? { fontePropria: true as const } : {}), ...(nota?.length ? { nota } : {}), ...(tituloCurto ? { tituloCurto } : {}) };
}

/**
 * Os parágrafos de uma citação longa ou de um item (etapa 3m-1): uma lista de
 * parágrafos, cada um com os trechos dele. Devolve o motivo quando está estragada.
 */
function conferirParagrafosDoBloco(v: unknown, versao: number): Trecho[][] | string {
  if (!Array.isArray(v)) return "não tem a lista dos parágrafos";
  if (v.length === 0) return "não tem nenhum parágrafo";
  const paragrafos: Trecho[][] = [];
  for (const [i, p] of v.entries()) {
    const t = conferirTrechos(p, versao);
    if (!t) return `tem o parágrafo ${i + 1} estragado`;
    paragrafos.push(t);
  }
  return paragrafos;
}

function conferirItens(v: unknown, versao: number): ItemDeLista[] | null {
  if (!Array.isArray(v) || v.length === 0) return null;
  const itens: ItemDeLista[] = [];
  for (const it of v) {
    if (!objeto(it)) return null;
    const trechos = conferirTrechos(it.trechos, versao);
    if (!trechos) return null;
    // R27c (versão 62): o código do item, quando uma referência cruzada o aponta.
    if (it.id !== undefined && (versao < 62 || !idDaIlustracao(it.id))) return null;
    const item: ItemDeLista = { ...(it.id ? { id: it.id as string } : {}), trechos };
    // Etapa 3m-1 (versão 18): os parágrafos seguintes do item. Uma lista vazia é estragada (o item sem eles não tem o campo).
    if (it.maisParagrafos !== undefined) {
      if (versao < 18) return null;
      const mais = conferirParagrafosDoBloco(it.maisParagrafos, versao);
      if (typeof mais === "string") return null;
      item.maisParagrafos = mais;
    }
    if (it.subitens !== undefined) {
      const sub = conferirItens(it.subitens, versao);
      if (!sub) return null;
      item.subitens = sub;
    }
    itens.push(item);
  }
  return itens;
}

/** O que um pedaço de texto pode levar, conforme o lugar e a versão do arquivo. */
type OQueOTrechoAceita = { indice: boolean; idioma: boolean; sublinhado: boolean; subscrito: boolean; codigo: boolean };

/**
 * Um pedaço de texto com as marcas. A marca do termo do índice (3n-2b,
 * versão 44) só vale nos textos do texto: nos da Abertura, no termo do
 * glossário e num arquivo de antes, ela estraga o bloco. A do trecho em outro
 * idioma (3n-3b, versão 47) vale também nos da Abertura; só os seis códigos do
 * Apud valem. O sublinhado (R15a) existe desde a versão 56 e o subscrito (R23),
 * desde a 57, em todo lugar; o código (R27d-1), desde a 63. O subscrito e o sobrescrito nunca vêm juntos.
 */
function conferirTrechoDeTexto(t: Record<string, unknown>, aceita: OQueOTrechoAceita): TrechoDeTexto | null {
  if (typeof t.texto !== "string") return null;
  const indice = t.indice === undefined ? undefined : aceita.indice ? conferirTermoDoIndice(t.indice) : null;
  if (indice === null) return null;
  if (t.idioma !== undefined && !(aceita.idioma && IDIOMAS_DO_APUD.some((i) => i.codigo === t.idioma))) return null;
  const comIndice = { ...(indice ? { indice } : {}), ...(t.idioma !== undefined ? { idioma: t.idioma as string } : {}) };
  if (t.marcas === undefined) return { texto: t.texto, ...comIndice };
  const lidas: unknown[] | null = Array.isArray(t.marcas) ? t.marcas : null;
  const aceitas = ORDEM_DAS_MARCAS.filter((m) => (m !== "sublinhado" || aceita.sublinhado) && (m !== "subscrito" || aceita.subscrito) && (m !== "codigo" || aceita.codigo));
  if (!lidas?.every((m) => (aceitas as readonly unknown[]).includes(m))) return null;
  if (lidas.includes("sobrescrito") && lidas.includes("subscrito")) return null;
  const marcas = aceitas.filter((m) => lidas.includes(m));
  return marcas.length ? { texto: t.texto, marcas, ...comIndice } : { texto: t.texto, ...comIndice };
}

/** A marca do termo do índice (3n-2b): a forma, o subcabeçalho e o tipo, todos opcionais. */
function conferirTermoDoIndice(v: unknown): TermoDoIndice | null {
  if (!objeto(v) || !opcional(v.forma, texto) || !opcional(v.sub, texto) || (v.tipo !== undefined && v.tipo !== "nome")) return null;
  return { ...(v.forma ? { forma: v.forma } : {}), ...(v.sub ? { sub: v.sub } : {}), ...(v.tipo ? { tipo: "nome" as const } : {}) };
}

/**
 * Texto, citações e (desde a versão 4) notas de rodapé. Dentro de uma nota
 * (`naNota`), outra nota estraga o bloco; e até a versão 36 a nota só tinha
 * texto: uma citação ou referência cruzada nela também estraga o bloco (14c).
 */
function conferirTrechos(v: unknown, versao: number, naNota = false): Trecho[] | null {
  if (!Array.isArray(v)) return null;
  const trechos: Trecho[] = [];
  for (const t of v) {
    if (!objeto(t)) return null;
    if (t.citacao !== undefined) {
      const citacao = conferirCitacao(t.citacao);
      if (!citacao) return null;
      trechos.push({ citacao });
      continue;
    }
    // Versão 12 (etapa 3g): a referência cruzada. Um alvo que não existe mais é aceito (o Apud avisa).
    if (t.referenciaCruzada !== undefined) {
      const r = t.referenciaCruzada;
      if (!objeto(r) || !idDaIlustracao(r.alvo)) return null;
      // Versão 57 (R23): só o número do alvo.
      if (r.soNumero !== undefined && (versao < 57 || r.soNumero !== true)) return null;
      trechos.push({ referenciaCruzada: { alvo: r.alvo as string, ...(r.soNumero ? { soNumero: true as const } : {}) } });
      continue;
    }
    // Versão 60 (R27a-1): a fórmula na frase.
    if (t.formula !== undefined) {
      if (versao < 60 || !texto(t.formula)) return null;
      trechos.push({ formula: t.formula });
      continue;
    }
    if (t.nota !== undefined) {
      if (naNota || !objeto(t.nota)) return null;
      // Versão 37 (etapa 14c): a nota aceita citações e referências cruzadas.
      const dentro = (versao < 37 ? conferirSoTexto(t.nota.trechos) : conferirTrechos(t.nota.trechos, versao, true)) as TrechoDaNota[] | null;
      if (!dentro) return null;
      // Versão 10 (etapa 3d): "só esta nota". Uma exceção estragada estraga o bloco.
      const ex = excecoesDoBloco(t.nota, ELEMENTO_DA_NOTA);
      if (typeof ex === "string") return null;
      trechos.push({ nota: { trechos: dentro, ...ex } });
      continue;
    }
    const tt = conferirTrechoDeTexto(t, { indice: versao >= 44, idioma: versao >= 47, sublinhado: versao >= 56, subscrito: versao >= 57, codigo: versao >= 63 });
    if (!tt) return null;
    trechos.push(tt);
  }
  return trechos;
}

/**
 * Confere uma nota de rodapé como o arquivo a confere ao abrir (R0c-1, A-D1): o colar a usa para não pôr no
 * texto uma nota que o arquivo depois recusaria. Nula se não passa.
 */
export function conferirNotaDeRodape(v: unknown): NotaDeRodape | null {
  const lida = conferirTrechos([{ nota: v }], VERSAO_DO_ARQUIVO)?.[0];
  return lida && "nota" in lida ? lida.nota : null;
}

/** As remissivas do índice (3n-2b): "ver" e "ver também", de uma forma a outra. */
function conferirRemissivas(v: unknown): Remissiva[] | null {
  if (!Array.isArray(v)) return null;
  const saida: Remissiva[] = [];
  for (const r of v) {
    if (!objeto(r) || !texto(r.de) || !texto(r.para) || !opcional(r.tambem, simOuNao)) return null;
    saida.push({ de: r.de, para: r.para, ...(r.tambem ? { tambem: true as const } : {}) });
  }
  return saida;
}

/**
 * Só texto com marcas: as notas de rodapé de antes da 37 e os textos da
 * abertura (resumo, dedicatória...). Com a versão, a 47 ou depois, o trecho em
 * outro idioma vale (3n-3b); a marca do termo do índice nunca vale aqui.
 */
function conferirSoTexto(v: unknown, versao?: number): TrechoDeTexto[] | null {
  if (!Array.isArray(v)) return null;
  const aceita = { indice: false, idioma: versao !== undefined && versao >= 47, sublinhado: versao !== undefined && versao >= 56, subscrito: versao !== undefined && versao >= 57, codigo: versao !== undefined && versao >= 63 };
  const trechos: TrechoDeTexto[] = [];
  for (const t of v) {
    const tt = objeto(t) ? conferirTrechoDeTexto(t, aceita) : null;
    if (!tt) return null;
    trechos.push(tt);
  }
  return trechos;
}

/** O texto de um resumo: só texto com marcas e, desde a versão 60 (R27a-1), fórmulas na frase. */
function conferirTrechosDoResumo(v: unknown, versao?: number): TrechoDoResumo[] | null {
  if (!Array.isArray(v)) return null;
  const trechos: TrechoDoResumo[] = [];
  for (const t of v) {
    if (versao !== undefined && versao >= 60 && objeto(t) && t.formula !== undefined) {
      if (!texto(t.formula)) return null;
      trechos.push({ formula: t.formula });
      continue;
    }
    const lido = conferirSoTexto([t], versao);
    if (!lido) return null;
    trechos.push(...lido);
  }
  return trechos;
}

/**
 * A forma do título e do subtítulo de um dono (R27e-3, versão 67): texto com itálico, sobrescrito e subscrito, e fórmulas, cada uma
 * com o que ela diz no texto. Num arquivo de antes, estraga. A que não diz o mesmo que o texto fica de fora: vale o texto.
 * Devolve o dono com as formas conferidas, ou null.
 */
function comAFormaConferida<T extends ComTitulo>(v: T, versao: number, campos: readonly (keyof typeof FORMA_DO_CAMPO)[] = ["titulo", "subtitulo"]): T | null {
  const novo: T = { ...v };
  for (const campo of campos) {
    const chave = FORMA_DO_CAMPO[campo];
    const forma: unknown = v[chave];
    if (forma === undefined) continue;
    if (versao < 67 || !Array.isArray(forma) || !forma.length) return null;
    const trechos: TrechoDoTitulo[] = [];
    for (const t of forma as unknown[]) {
      if (!objeto(t)) return null;
      if (t.formula !== undefined) {
        if (!texto(t.formula) || !texto(t.legivel) || t.texto !== undefined) return null;
        trechos.push({ formula: t.formula, legivel: t.legivel });
        continue;
      }
      const lido = conferirTrechoDeTexto(t, { indice: false, idioma: false, sublinhado: false, subscrito: true, codigo: false });
      if (!lido || lido.marcas?.includes("negrito")) return null;
      trechos.push(lido);
    }
    novo[chave] = trechos;
  }
  return semFormaVelha(novo);
}

// ---------------------------------------------------------------------------
// Dados do trabalho, abertura e imagens (versão 4)

const CAMPOS_DOS_DADOS = [
  "subtitulo",
  "curso",
  "instituicao",
  "orientador",
  "cidade",
  "disciplina",
  "natureza",
  "tituloCurto",
  // 3n-1b (versão 42): a folha de aprovação da faculdade e o artigo em ABNT.
  "textoDaFolhaDeAprovacao",
  "areaDeConcentracao",
  "identificacaoEDisponibilidade",
] as const;

/** As peças que só existem desde a versão 42 (3n-1b). */
const PECAS_DA_VERSAO_42 = ["areaDeConcentracao", "datasDeSubmissaoEAprovacao", "tituloEmOutroIdioma", "identificacaoEDisponibilidade"] as const;

/** A nota do autor (versão 13): só as quatro partes, cada uma um texto. */
function conferirNotaDoAutor(v: unknown): v is NotaDoAutor {
  return objeto(v) && Object.keys(v).every((k) => (PARTES_DA_NOTA_DO_AUTOR as readonly string[]).includes(k)) && PARTES_DA_NOTA_DO_AUTOR.every((p) => opcional(v[p], texto));
}

/** Os tipos de trabalho até a versão 50 (antes da lista única da R3g-4). */
const TIPOS_ATE_A_VERSAO_50: readonly TipoDeTrabalho[] = ["disciplina", "estagio", "artigo", "tcc"];

/** Os dados do trabalho. Campos que este Apud não conhece são mantidos. */
function conferirDados(v: unknown, versao: number): DadosDoTrabalho | null {
  if (!objeto(v)) return null;
  // R3g-4 (versão 51): os seis tipos novos. Num arquivo de antes, só os 4 de então.
  if (!((versao >= 51 ? TIPOS_DE_TRABALHO : TIPOS_ATE_A_VERSAO_50) as readonly unknown[]).includes(v.tipo)) return null;
  if (!texto(v.idioma) || !v.idioma || !texto(v.titulo)) return null;
  if (!Array.isArray(v.autores) || !v.autores.every(texto)) return null;
  if (!CAMPOS_DOS_DADOS.every((c) => opcional(v[c], texto))) return null;
  if (v.ano !== undefined && !(typeof v.ano === "number" && Number.isInteger(v.ano))) return null;
  if (!opcional(v.dataDeEntrega, conferirData)) return null;
  if (!opcional(v.notaDoAutor, conferirNotaDoAutor)) return null;
  // Versão 70 (R27o-4): quem coorienta.
  if (v.coorientadores !== undefined && !(versao >= 70 && Array.isArray(v.coorientadores) && v.coorientadores.every(texto))) return null;
  const coorientadores = (v.coorientadores as string[] | undefined) ?? [];
  // Versão 14 (etapa 3j): a data da aprovação e a banca.
  if (!opcional(v.dataDeAprovacao, conferirData)) return null;
  // Versão 42 (3n-1b): a data de submissão do artigo (NBR 6022).
  if (!opcional(v.dataDeSubmissao, conferirData)) return null;
  if (v.banca !== undefined && !(Array.isArray(v.banca) && v.banca.every((m) => conferirMembroDaBanca(m, coorientadores.length)))) return null;
  // Versão 16 (etapa 3k-1b): as afiliações, cada uma com os autores dela.
  const quantos = v.autores.length;
  if (v.afiliacoes !== undefined && !(Array.isArray(v.afiliacoes) && v.afiliacoes.every((a) => conferirAfiliacao(a, quantos)))) return null;
  return comAFormaConferida(structuredClone(v) as unknown as DadosDoTrabalho, versao);
}

/**
 * Uma afiliação (versão 16): o texto e os autores, pela posição na lista dos
 * autores (sem repetir e em ordem). Um autor que não existe estraga os dados:
 * o Apud não adivinha de quem era a afiliação.
 */
function conferirAfiliacao(v: unknown, quantosAutores: number): v is Afiliacao {
  if (!objeto(v) || !texto(v.texto) || !Array.isArray(v.autores)) return false;
  return v.autores.every((i, k, todos) => Number.isInteger(i) && i >= 0 && i < quantosAutores && (k === 0 || i > todos[k - 1]));
}

const CAMPOS_DO_MEMBRO = ["nome", "titulacao", "instituicao", "funcao"] as const;

/** Um membro da banca (versão 14): os campos são textos; o orientador e (versão 70) o coorientador não têm nome: ele vem dos dados. */
function conferirMembroDaBanca(v: unknown, coorientadores: number): v is MembroDaBanca {
  if (!objeto(v) || !CAMPOS_DO_MEMBRO.every((c) => opcional(v[c], texto))) return false;
  if (v.orientador !== undefined && v.orientador !== true) return false;
  const qual = v.coorientador;
  if (qual !== undefined && !(Number.isInteger(qual) && (qual as number) >= 1 && (qual as number) <= coorientadores && !v.orientador)) return false;
  return !((v.orientador || qual) && v.nome !== undefined);
}

/** Parágrafos só de texto (dedicatória, epígrafe, agradecimentos). */
function conferirParagrafos(v: unknown, versao?: number): TrechoDeTexto[][] | null {
  if (!Array.isArray(v)) return null;
  const paragrafos: TrechoDeTexto[][] = [];
  for (const p of v) {
    const t = conferirSoTexto(p, versao);
    if (!t) return null;
    paragrafos.push(t);
  }
  return paragrafos;
}

/** Os parágrafos de um resumo. Até a versão 72, ele era um só, em `trechos`: vira o primeiro, e o que estava vazio fica sem nenhum. */
function paragrafosDoResumo(v: Record<string, unknown>, versao?: number): TrechoDoResumo[][] | null {
  if (versao === undefined || versao < 73) {
    const trechos = conferirTrechosDoResumo(v.trechos, versao);
    return trechos && (trechos.length ? [trechos] : []);
  }
  if (!Array.isArray(v.paragrafos)) return null;
  const paragrafos = v.paragrafos.map((p) => conferirTrechosDoResumo(p, versao));
  return paragrafos.every((p) => p !== null) ? paragrafos : null;
}

/** Os campos de um resumo (com ou sem o "tipo", que a versão 6 não tinha). Desde a versão 14, os rótulos da pessoa. */
function conferirResumo(v: unknown, versao?: number): Resumo | null {
  if (!objeto(v) || !texto(v.idioma) || !v.idioma || !opcional(v.titulo, texto)) return null;
  if (!opcional(v.rotulo, texto) || !opcional(v.rotuloDasPalavrasChave, texto)) return null;
  const paragrafos = paragrafosDoResumo(v, versao);
  if (!paragrafos || !Array.isArray(v.palavrasChave) || !v.palavrasChave.every(texto)) return null;
  const titulo = comAFormaConferida({ titulo: v.titulo, formaDoTitulo: v.formaDoTitulo } as ComTitulo, versao ?? 0, ["titulo"]);
  if (!titulo) return null;
  return {
    tipo: "resumo",
    idioma: v.idioma,
    ...(v.rotulo !== undefined ? { rotulo: v.rotulo as string } : {}),
    ...(v.rotuloDasPalavrasChave !== undefined ? { rotuloDasPalavrasChave: v.rotuloDasPalavrasChave as string } : {}),
    ...(v.titulo !== undefined ? { titulo: v.titulo } : {}),
    ...(titulo.formaDoTitulo ? { formaDoTitulo: titulo.formaDoTitulo } : {}),
    paragrafos,
    palavrasChave: [...v.palavrasChave],
  };
}

/** A errata (versão 14): a referência do trabalho e as linhas. */
function conferirErrata(v: Record<string, unknown>, versao: number): Errata | null {
  const referencia = conferirSoTexto(v.referencia, versao);
  if (!referencia || !Array.isArray(v.linhas)) return null;
  const linhas: LinhaDaErrata[] = [];
  for (const l of v.linhas) {
    if (!objeto(l) || !texto(l.folha) || !texto(l.linha)) return null;
    const ondeSeLe = conferirSoTexto(l.ondeSeLe, versao);
    const leiaSe = conferirSoTexto(l.leiaSe, versao);
    if (!ondeSeLe || !leiaSe) return null;
    linhas.push({ folha: l.folha, linha: l.linha, ondeSeLe, leiaSe });
  }
  return { tipo: "errata", referencia, linhas };
}

/** A lista de siglas ou de símbolos (versão 14): os pares de termo e significado. */
function conferirListaDeSiglas(tipo: ListaDeSiglas["tipo"], v: Record<string, unknown>, versao: number): ListaDeSiglas | null {
  if (!Array.isArray(v.itens)) return null;
  const itens: ParDaLista[] = [];
  for (const p of v.itens) {
    const termo = objeto(p) ? conferirSoTexto(p.termo, versao) : null;
    const significado = objeto(p) ? conferirSoTexto(p.significado, versao) : null;
    if (!termo || !significado) return null;
    itens.push({ termo, significado });
  }
  return { tipo, itens };
}

/** Um bloco da abertura (versão 7), sem as exceções; null se estiver estragado. */
function conferirConteudoDaAbertura(v: Record<string, unknown>, versao: number): BlocoDaAbertura | null {
  // 3n-1b (versão 42): a capa e a folha de rosto em PDF, e a página em branco solta. Um PDF que não está no
  // arquivo não estraga o trabalho (como a ficha e a logo); o nome vazio, sim.
  const pdf = v.pdf === undefined ? {} : versao >= 42 && texto(v.pdf) && v.pdf !== "" ? { pdf: v.pdf } : null;
  if (!pdf) return null;
  if ("pdf" in pdf && v.tipo !== "capa" && v.tipo !== "folhaDeRosto" && v.tipo !== "paginaEmBranco") return null;
  switch (v.tipo) {
    case "capa":
    case "folhaDeRosto":
    case "paginaDeTitulo":
    case "folhaDeAprovacao": {
      if (v.faixas === undefined) return { tipo: v.tipo, ...pdf };
      const faixas = conferirFaixas(v.faixas, v.tipo, versao);
      return typeof faixas === "string" ? null : { tipo: v.tipo, faixas, ...pdf };
    }
    case "paginaEmBranco":
      return versao >= 42 ? { tipo: "paginaEmBranco", ...pdf } : null;
    case "errata":
      return conferirErrata(v, versao);
    case "listaDeSiglas":
    case "listaDeSimbolos":
      return conferirListaDeSiglas(v.tipo, v, versao);
    case "fichaCatalografica":
      // A ficha com imagem que não está no arquivo não estraga o trabalho (como a logo).
      if (!opcional(v.imagem, texto) || v.imagem === "") return null;
      return { tipo: "fichaCatalografica", ...(v.imagem !== undefined ? { imagem: v.imagem as string } : {}) };
    case "listaDeIlustracoes": {
      // 3n-2a (versão 43): a lista de uma espécie só.
      if (v.especie === undefined) return { tipo: v.tipo };
      // R27o-1 (versão 68): "Figura" também, que a tela oferecia e a leitura recusava.
      const especie = versao >= 68 ? especieDaLista(v.especie) : versao >= 43 ? especieDaFigura(v.especie) : undefined;
      return especie && especie === v.especie ? { tipo: v.tipo, especie } : null;
    }
    case "listaDeTabelas":
    case "sumario":
      return { tipo: v.tipo };
    case "dedicatoria":
    case "agradecimentos": {
      const paragrafos = conferirParagrafos(v.paragrafos, versao);
      return paragrafos ? { tipo: v.tipo, paragrafos } : null;
    }
    case "epigrafe": {
      const paragrafos = conferirParagrafos(v.paragrafos, versao);
      return paragrafos && texto(v.autoria) ? { tipo: "epigrafe", paragrafos, autoria: v.autoria } : null;
    }
    case "resumo":
      return conferirResumo(v, versao);
    default:
      return null;
  }
}

/** Uma peça da capa ou da folha de rosto (versão 9), sem as exceções; null se estiver estragada. */
function conferirConteudoDaPeca(v: Record<string, unknown>, versao: number): PecaDaFolha | null {
  switch (v.tipo) {
    case "dado":
      if (!(CAMPOS_DAS_PECAS as readonly unknown[]).includes(v.campo) || !opcional(v.texto, texto)) return null;
      // 3n-1b (versão 42): as peças da folha de aprovação da faculdade e do artigo em ABNT.
      if (versao < 42 && (PECAS_DA_VERSAO_42 as readonly unknown[]).includes(v.campo)) return null;
      return { tipo: "dado", campo: v.campo as CampoDaPeca, ...(v.texto !== undefined ? { texto: v.texto as string } : {}) };
    case "texto":
      return texto(v.texto) ? { tipo: "texto", texto: v.texto } : null;
    case "logo":
      // Logo com imagem que não está no arquivo não estraga o trabalho (como a figura).
      // R27o-4 (versão 70): a logo ao lado da outra.
      if (v.aoLado !== undefined && !(versao >= 70 && v.aoLado === true)) return null;
      return texto(v.imagem) && v.imagem ? { tipo: "logo", imagem: v.imagem, ...(v.aoLado ? { aoLado: true as const } : {}) } : null;
    default:
      return null;
  }
}

/**
 * As faixas Topo, Meio e Pé de uma capa ou folha de rosto (versão 9) ou da
 * página de título (versão 13). Um texto com o motivo, se estiverem estragadas.
 */
function conferirFaixas(v: unknown, folha: FolhaEmFaixas, versao: number): FaixasDaFolha | string {
  if (!objeto(v) || !FAIXAS.every((f) => Array.isArray(v[f]))) return "as faixas estão estragadas";
  const saida: FaixasDaFolha = { topo: [], meio: [], pe: [] };
  for (const f of FAIXAS) {
    for (const p of v[f] as unknown[]) {
      if (!objeto(p)) return "uma peça está estragada";
      const peca = conferirConteudoDaPeca(p, versao);
      if (!peca) return "uma peça está estragada";
      if (p.excecoes !== undefined) {
        const c = conferirExcecoes(elementoDaPeca(peca, folha), p.excecoes);
        if (!c.ok) return c.erro;
        if (c.excecoes) peca.excecoes = c.excecoes;
      }
      saida[f].push(peca);
    }
  }
  return saida;
}

/**
 * Um bloco da abertura (versão 7), com as exceções "só este" conferidas como
 * as do texto. Null se estiver estragado; um texto com o motivo, quando há um.
 */
function conferirBlocoDaAbertura(v: unknown, versao: number): BlocoDaAbertura | string | null {
  if (!objeto(v)) return null;
  if ((v.tipo === "capa" || v.tipo === "folhaDeRosto" || v.tipo === "paginaDeTitulo" || v.tipo === "folhaDeAprovacao") && v.faixas !== undefined) {
    const faixas = conferirFaixas(v.faixas, v.tipo, versao);
    if (typeof faixas === "string") return faixas;
  }
  const bloco = conferirConteudoDaAbertura(v, versao);
  if (!bloco || v.excecoes === undefined) return bloco;
  const c = conferirExcecoes(ELEMENTO_DA_ABERTURA[bloco.tipo], v.excecoes);
  if (!c.ok) return c.erro;
  return c.excecoes ? { ...bloco, excecoes: c.excecoes } : bloco;
}

/** Dois blocos que não podem estar juntos: duas capas, ou dois resumos guardados no mesmo idioma. */
function repetido(blocos: BlocoDaAbertura[], umPorIdioma: boolean): BlocoDaAbertura | undefined {
  const vistos = new Set<string>();
  for (const b of blocos) {
    if (b.tipo === "resumo" && !umPorIdioma) continue;
    // A página em branco solta (3n-1b) pode vir várias vezes.
    if (ehBlocoSolto(b)) continue;
    const chave =
      b.tipo === "resumo"
        ? `resumo ${b.idioma}${b.idioma === IDIOMA_OUTRO ? ` ${(b.rotulo ?? "").trim()}` : ""}`
        : b.tipo === "listaDeIlustracoes" && b.especie
          ? `listaDeIlustracoes ${b.especie.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()}`
          : b.tipo;
    if (vistos.has(chave)) return b;
    vistos.add(chave);
  }
  return undefined;
}

const NOME_NA_ABERTURA: Record<BlocoDaAbertura["tipo"], string> = {
  capa: "capa",
  folhaDeRosto: "folha de rosto",
  fichaCatalografica: "ficha catalográfica",
  paginaDeTitulo: "página de título",
  errata: "errata",
  folhaDeAprovacao: "folha de aprovação",
  listaDeIlustracoes: "lista de ilustrações",
  listaDeTabelas: "lista de tabelas",
  listaDeSiglas: "lista de abreviaturas e siglas",
  listaDeSimbolos: "lista de símbolos",
  dedicatoria: "dedicatória",
  agradecimentos: "agradecimentos",
  epigrafe: "epígrafe",
  resumo: "resumo",
  sumario: "sumário",
  paginaEmBranco: "página em branco",
};

/** A abertura da versão 7: os blocos na ordem da norma, os guardados e a versão sem identificação. */
function conferirAbertura(v: unknown, versao: number): Abertura | string {
  const erro = "os elementos antes do texto (capa, resumos...) estão estragados";
  if (!objeto(v) || !Array.isArray(v.blocos) || !Array.isArray(v.guardados) || typeof v.semIdentificacao !== "boolean") return erro;
  const blocos: BlocoDaAbertura[] = [];
  for (const [i, b] of v.blocos.entries()) {
    const bloco = conferirBlocoDaAbertura(b, versao);
    if (!bloco) return `o bloco ${i + 1} da abertura está estragado`;
    if (typeof bloco === "string") return `o bloco ${i + 1} da abertura está estragado: ${bloco}`;
    // O bloco solto (3n-1b) fica onde está, preso ao de antes: a ordem se confere entre os outros.
    const anterior = blocos.filter((x) => !ehBlocoSolto(x)).at(-1);
    const naOrdem = (tipo: string) => (ORDEM_DA_ABERTURA as readonly string[]).indexOf(tipo);
    if (anterior && !ehBlocoSolto(bloco) && naOrdem(anterior.tipo) > naOrdem(bloco.tipo)) {
      return `o bloco ${i + 1} da abertura (${NOME_NA_ABERTURA[bloco.tipo]}) está fora da ordem`;
    }
    blocos.push(bloco);
  }
  const dobrado = repetido(blocos, false);
  if (dobrado) return `a abertura tem ${NOME_NA_ABERTURA[dobrado.tipo]} duas vezes`;
  const guardados: TextoGuardavel[] = [];
  for (const [i, g] of v.guardados.entries()) {
    const bloco = conferirBlocoDaAbertura(g, versao);
    if (!bloco || typeof bloco === "string" || !(TIPOS_GUARDAVEIS as readonly string[]).includes(bloco.tipo)) {
      return `o texto guardado ${i + 1} da abertura está estragado`;
    }
    guardados.push(bloco as TextoGuardavel);
  }
  const guardadoDobrado = repetido(guardados, true);
  if (guardadoDobrado) return `a abertura tem ${NOME_NA_ABERTURA[guardadoDobrado.tipo]} guardado duas vezes`;
  return { blocos, guardados, semIdentificacao: v.semIdentificacao };
}

/**
 * A lista do trabalho da versão 49 (R3g-1) em duas partes, ainda sem conferir:
 * a Abertura (até o título repetido) e o texto. Sem o título repetido, a regra
 * de documento/lista.ts (os blocos do começo que só a Abertura tem).
 */
function separarALista(lista: unknown[]): { abertura: unknown[]; texto: unknown[] } {
  const comTipo = lista.map((b) => (objeto(b) ? b : {})) as unknown as BlocoDoTrabalho[];
  const fim = fimDaAbertura(comTipo);
  return { abertura: lista.slice(0, fim), texto: lista.slice(fim) };
}

/** Uma linha de uma página da Abertura (versão 49): uma peça e a faixa dela. */
function conferirLinha(v: unknown, folha: FolhaEmFaixas, versao: number): LinhaDaPagina | string {
  if (!objeto(v)) return "uma linha está estragada";
  const peca = conferirConteudoDaPeca(v, versao);
  if (!peca) return "uma linha está estragada";
  if (v.faixa !== undefined && !(FAIXAS as readonly unknown[]).includes(v.faixa)) return "uma linha está numa faixa que não existe";
  if (v.excecoes !== undefined) {
    const c = conferirExcecoes(elementoDaPeca(peca, folha), v.excecoes);
    if (!c.ok) return c.erro;
    if (c.excecoes) peca.excecoes = c.excecoes;
  }
  return v.faixa !== undefined ? { ...peca, faixa: v.faixa as LinhaDaPagina["faixa"] } : peca;
}

/**
 * Uma peça da Abertura na lista (versão 49): a página com as linhas (no lugar
 * das faixas de antes) e as outras peças como antes. A página nova saiu das
 * peças: é a quebra na lista.
 */
function conferirPecaNaLista(v: Record<string, unknown>, versao: number): PecaDaAbertura | string | null {
  if (v.faixas !== undefined) return null;
  if (objeto(v.excecoes) && "página nova" in v.excecoes) return "a página nova de uma peça da Abertura é a quebra de página na lista";
  if (v.tipo === "capa" || v.tipo === "folhaDeRosto" || v.tipo === "paginaDeTitulo" || v.tipo === "folhaDeAprovacao") {
    const folha = v.tipo;
    const { linhas: _, ...semLinhas } = v;
    const base = conferirBlocoDaAbertura(semLinhas, versao);
    if (!base || typeof base === "string") return base;
    if (v.linhas === undefined) return base as PecaDaAbertura;
    if (!Array.isArray(v.linhas)) return "as linhas estão estragadas";
    const linhas: LinhaDaPagina[] = [];
    for (const l of v.linhas) {
      const linha = conferirLinha(l, folha, versao);
      if (typeof linha === "string") return linha;
      linhas.push(linha);
    }
    return { ...(base as PecaDaAbertura), linhas } as PecaDaAbertura;
  }
  // As outras peças não têm linhas de página (as "linhas" da errata são as da tabela dela).
  return conferirBlocoDaAbertura(v, versao) as PecaDaAbertura | string | null;
}

/**
 * A Abertura da versão 49 (R3g-1): as peças, as quebras e a marca do fim dela no
 * começo da lista, os guardados e a versão sem identificação. A ordem das peças
 * é livre (uma peça fora da ordem da norma sai onde está). Quebras no começo, no
 * fim ou repetidas não querem dizer nada: o Apud as tira. Sem a marca
 * do fim, ela entra depois das peças; sem nenhuma peça, a lista fica sem ela (é
 * só o texto). `doRepetido`: até a 54, o "só este" que a marca guardava, de
 * quando ela era o título repetido no começo do texto (R14h).
 */
function conferirAberturaNaLista(lista: unknown[], guardadosNoArquivo: unknown, semIdentificacao: unknown, versao: number): { blocos: BlocoNaAbertura[]; guardados: TextoGuardavel[]; semIdentificacao: boolean; doRepetido?: Excecoes } | string {
  const blocos: BlocoNaAbertura[] = [];
  let temFim = false;
  let doRepetido: Excecoes | undefined;
  for (const [i, b] of lista.entries()) {
    if (!objeto(b)) return `o bloco ${i + 1} da Abertura está estragado`;
    if (b.tipo === "quebra") {
      if (blocos.length && blocos[blocos.length - 1].tipo !== "quebra") blocos.push({ tipo: "quebra" });
      continue;
    }
    if (b.tipo === "titulo") {
      if (b.repetido !== true || b.nivel !== 1 || i !== lista.length - 1) return `o bloco ${i + 1} da Abertura está estragado`;
      if (versao >= 55 && b.excecoes !== undefined) return `o bloco ${i + 1} da Abertura está estragado`;
      const ex = excecoesDoBloco(b, ELEMENTO_DO_TITULO_NO_COMECO);
      if (typeof ex === "string") return `o título repetido no começo do texto está estragado: ${ex}`;
      temFim = true;
      doRepetido = ex.excecoes;
      continue;
    }
    const peca = conferirPecaNaLista(b, versao);
    if (!peca) return `o bloco ${i + 1} da Abertura está estragado`;
    if (typeof peca === "string") return `o bloco ${i + 1} da Abertura está estragado: ${peca}`;
    blocos.push(peca);
  }
  if (blocos[blocos.length - 1]?.tipo === "quebra") blocos.pop();
  const pecas = blocos.filter((b): b is PecaDaAbertura => b.tipo !== "quebra");
  const dobrado = repetido(pecas as BlocoDaAbertura[], false);
  if (dobrado) return `a abertura tem ${NOME_NA_ABERTURA[dobrado.tipo]} duas vezes`;
  if (guardadosNoArquivo !== undefined && !Array.isArray(guardadosNoArquivo)) return "os textos guardados da Abertura estão estragados";
  const guardados: TextoGuardavel[] = [];
  for (const [i, g] of ((guardadosNoArquivo as unknown[] | undefined) ?? []).entries()) {
    const bloco = conferirBlocoDaAbertura(g, versao);
    if (!bloco || typeof bloco === "string" || !(TIPOS_GUARDAVEIS as readonly string[]).includes(bloco.tipo)) return `o texto guardado ${i + 1} da abertura está estragado`;
    if (objeto(g) && objeto(g.excecoes) && "página nova" in g.excecoes) return `o texto guardado ${i + 1} da abertura está estragado`;
    guardados.push(bloco as TextoGuardavel);
  }
  const guardadoDobrado = repetido(guardados, true);
  if (guardadoDobrado) return `a abertura tem ${NOME_NA_ABERTURA[guardadoDobrado.tipo]} guardado duas vezes`;
  if (semIdentificacao !== undefined && semIdentificacao !== true) return "a versão sem identificação está estragada";
  // Sem a marca do fim, ela entra depois das peças. Sem Abertura, a lista é só o texto.
  const lidos: BlocoNaAbertura[] = temFim || blocos.length ? [...blocos, { ...FIM_DA_ABERTURA }] : blocos;
  return { blocos: lidos, guardados, semIdentificacao: semIdentificacao === true, ...(doRepetido ? { doRepetido } : {}) };
}

/**
 * A abertura das versões 5 e 6 (caixas de marcar), convertida em blocos. Nada
 * se perde: o que estava ligado vira bloco, na ordem da norma; dedicatória,
 * agradecimentos e epígrafe desligados mas com texto ficam guardados (como na
 * versão 6, em que desligar guardava o texto). Todos os resumos viram blocos.
 */
export function conferirAberturaDaVersao6(v: unknown): Abertura | string {
  const erro = "os elementos antes do texto (capa, resumos...) estão estragados";
  if (!objeto(v)) return erro;
  const chaves = ["capa", "folhaDeRosto", "paginaDeTitulo", "sumario", "semIdentificacao"] as const;
  if (!chaves.every((c) => typeof v[c] === "boolean")) return erro;
  const elemento = (x: unknown) => (objeto(x) && typeof x.incluir === "boolean" ? { incluir: x.incluir, paragrafos: conferirParagrafos(x.paragrafos) } : null);
  const dedicatoria = elemento(v.dedicatoria);
  const agradecimentos = elemento(v.agradecimentos);
  const epigrafe = elemento(v.epigrafe);
  if (!dedicatoria?.paragrafos || !agradecimentos?.paragrafos || !epigrafe?.paragrafos || !objeto(v.epigrafe) || !texto(v.epigrafe.autoria)) return erro;
  if (!Array.isArray(v.resumos)) return erro;
  const resumos: Resumo[] = [];
  for (const [i, r] of v.resumos.entries()) {
    const resumo = conferirResumo(r);
    if (!resumo) return `o resumo ${i + 1} está estragado`;
    resumos.push(resumo);
  }
  const textos: TextoGuardavel[] = [
    { tipo: "dedicatoria", paragrafos: dedicatoria.paragrafos },
    { tipo: "agradecimentos", paragrafos: agradecimentos.paragrafos },
    { tipo: "epigrafe", paragrafos: epigrafe.paragrafos, autoria: v.epigrafe.autoria },
  ];
  const incluir = { dedicatoria: dedicatoria.incluir, agradecimentos: agradecimentos.incluir, epigrafe: epigrafe.incluir };
  const blocos: BlocoDaAbertura[] = [];
  const guardados: TextoGuardavel[] = [];
  for (const tipo of ["capa", "folhaDeRosto", "paginaDeTitulo"] as const) if (v[tipo]) blocos.push({ tipo });
  for (const t of textos) {
    const tipo = t.tipo as "dedicatoria" | "agradecimentos" | "epigrafe";
    if (incluir[tipo]) blocos.push(t);
    else if (temTextoNaAbertura(t)) guardados.push(t);
  }
  blocos.push(...resumos);
  if (v.sumario) blocos.push({ tipo: "sumario" });
  return { blocos, guardados, semIdentificacao: v.semIdentificacao as boolean };
}

const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
const inteiroPositivo = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0;

/** Uma imagem: o código, o formato e o arquivo em base64. Campos desconhecidos são mantidos. */
function conferirImagem(v: unknown, versao: number): Imagem | null {
  if (!objeto(v) || !texto(v.id) || !v.id) return null;
  if (!(FORMATOS_DE_IMAGEM as readonly unknown[]).includes(v.formato)) return null;
  if (!texto(v.dados) || v.dados.length % 4 !== 0 || !BASE64.test(v.dados)) return null;
  if (!opcional(v.largura, inteiroPositivo) || !opcional(v.altura, inteiroPositivo) || !opcional(v.nome, texto)) return null;
  // A página do PDF (versão 66, R27e-2): só quando não é a primeira.
  if (v.pagina !== undefined && !(versao >= 66 && v.formato === "pdf" && inteiroPositivo(v.pagina) && v.pagina > 1)) return null;
  return structuredClone(v) as unknown as Imagem;
}

// ---------------------------------------------------------------------------
// Citações

const texto = (v: unknown): v is string => typeof v === "string";
const opcional = <T>(v: unknown, conferir: (x: unknown) => x is T) => v === undefined || conferir(v);
const simOuNao = (v: unknown): v is boolean => typeof v === "boolean";

export function conferirLocalizador(v: unknown): Localizador | null {
  if (!objeto(v) || !texto(v.valor)) return null;
  if (v.tipo === "pagina") return { tipo: "pagina", valor: v.valor };
  if (v.tipo === "outro" && texto(v.rotulo)) return { tipo: "outro", rotulo: v.rotulo, valor: v.valor };
  return null;
}

function conferirObra(v: unknown): ObraCitada | null {
  if (!objeto(v) || !texto(v.referencia) || !v.referencia) return null;
  if (!opcional(v.grifo, simOuNao) || !opcional(v.traducao, simOuNao)) return null;
  const obra: ObraCitada = { referencia: v.referencia };
  if (v.localizador !== undefined) {
    const l = conferirLocalizador(v.localizador);
    if (!l) return null;
    obra.localizador = l;
  }
  if (v.grifo) obra.grifo = true;
  if (v.traducao) obra.traducao = true;
  // O texto livre antes e depois da obra (5d, versão 26).
  if (!opcional(v.antes, texto) || !opcional(v.depois, texto)) return null;
  if (v.antes) obra.antes = v.antes;
  if (v.depois) obra.depois = v.depois;
  return obra;
}

/** O texto escrito à mão (5d, versão 26): os pedaços (só o itálico) e o que o Apud escrevia. */
function conferirAMao(v: unknown): CitacaoAMao | null {
  if (!objeto(v) || !texto(v.automatica) || !Array.isArray(v.texto)) return null;
  const pedacos: TrechoAMao[] = [];
  for (const p of v.texto) {
    if (!objeto(p) || !texto(p.texto) || !opcional(p.italico, simOuNao)) return null;
    pedacos.push(p.italico ? { texto: p.texto, italico: true } : { texto: p.texto });
  }
  return { texto: pedacos, automatica: v.automatica };
}

/**
 * Confere uma citação. Uma citação que aponta para uma referência que não
 * existe mais não estraga o arquivo: o Apud avisa no texto (motor de citações).
 */
export function conferirCitacao(v: unknown): Citacao | null {
  if (!objeto(v) || !opcional(v.direta, simOuNao)) return null;
  const direta = v.direta ? { direta: true } : {};
  // O texto escrito à mão (5d, versão 26), em qualquer citação com obra.
  let aMao: { aMao?: CitacaoAMao } = {};
  if (v.aMao !== undefined && v.tipo !== "sem-referencia") {
    const lido = conferirAMao(v.aMao);
    if (!lido) return null;
    aMao = { aMao: lido };
  }
  switch (v.tipo) {
    case "parenteses": {
      if (!Array.isArray(v.obras) || v.obras.length === 0) return null;
      const obras = v.obras.map(conferirObra);
      if (obras.some((o) => !o)) return null;
      return { tipo: "parenteses", ...direta, obras: obras as ObraCitada[], ...aMao };
    }
    case "narrativa": {
      const obra = conferirObra(v.obra);
      // A forma do autor (5c, versão 25; o "nome do cadastro", 5g-2, versão 34): sem ela, só o sobrenome.
      if (v.autor !== undefined && !(FORMAS_DO_AUTOR_NO_TEXTO as readonly unknown[]).includes(v.autor)) return null;
      const autor = v.autor ? { autor: v.autor as FormaDoAutorNoTexto } : {};
      return obra && { tipo: "narrativa", ...direta, obra, ...autor, ...aMao };
    }
    case "apud": {
      const obra = conferirObra(v.obra);
      if (!obra || !texto(v.original)) return null;
      // A obra original cadastrada (5d, versão 26).
      if (!opcional(v.referenciaOriginal, texto)) return null;
      const original = v.referenciaOriginal ? { referenciaOriginal: v.referenciaOriginal } : {};
      return { tipo: "apud", ...direta, original: v.original, ...original, obra, ...aMao };
    }
    case "sem-referencia":
      return texto(v.texto) ? { tipo: "sem-referencia", texto: v.texto } : null;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Referências

function conferirData(v: unknown): v is Data {
  if (!objeto(v) || typeof v.ano !== "number" || !Number.isInteger(v.ano)) return false;
  if (v.mes !== undefined && !(Number.isInteger(v.mes) && (v.mes as number) >= 1 && (v.mes as number) <= 12)) return false;
  if (v.dia !== undefined && !(Number.isInteger(v.dia) && (v.dia as number) >= 1 && (v.dia as number) <= 31)) return false;
  return true;
}

function conferirAutor(v: unknown): v is Autor {
  if (!objeto(v)) return false;
  // As partes da instituição e o nome pelo qual a pessoa é conhecida: desde a 5c (versão 25).
  if (v.instituicao !== undefined) return texto(v.instituicao) && v.sobrenome === undefined && opcional(v.jurisdicao, texto) && opcional(v.sigla, texto);
  return texto(v.sobrenome) && opcional(v.prenomes, texto) && opcional(v.nomeConhecido, texto);
}

const autores = (v: unknown): v is Autor[] => Array.isArray(v) && v.every(conferirAutor);

/** Os campos de texto simples de uma referência (todos opcionais). */
const CAMPOS_DE_TEXTO = [
  "subtitulo",
  "dataIncerta",
  "edicao",
  "cidade",
  "editora",
  "paginas",
  "numeroEletronico",
  "folhas",
  "tipoDoTrabalho",
  "grau",
  "repositorio",
  "serie",
  "numeroNaSerie",
  "ementa",
  "perfil",
  "tipoDaPostagem",
  "doi",
  "url",
  "notas",
  // Versão 30 (5f-1a): os campos de descrição.
  "isbn",
  "issn",
  "idioma",
  "resumo",
  "volume",
  "numeroDeVolumes",
  "numeroDePaginas",
  "chave",
  // Versão 31 (5f-1b): os campos dos tipos novos.
  "numero",
  "relator",
  "descricao",
  "arquivo",
  "localNoArquivo",
  // Versão 32 (5f-1b-2).
  "versao",
  "escala",
  "canal",
] as const;

/**
 * Confere uma referência. Campos que este Apud não conhece são mantidos como
 * estão, para nunca se perder dado de um arquivo.
 */
export function conferirReferencia(v: unknown, versao: number = VERSAO_DO_ARQUIVO): Referencia | null {
  if (!objeto(v) || !texto(v.id) || !v.id) return null;
  if (!(TIPOS_DE_REFERENCIA as readonly unknown[]).includes(v.tipo)) return null;
  if (!autores(v.autores) || !texto(v.titulo)) return null;
  if (!CAMPOS_DE_TEXTO.every((c) => opcional(v[c], texto))) return null;
  if (!opcional(v.autoresOrganizadores, simOuNao)) return null;
  if (!opcional(v.data, conferirData) || !opcional(v.acesso, conferirData)) return null;
  if (v.evento !== undefined) {
    const e = v.evento;
    if (!objeto(e) || !texto(e.nome) || !["numero", "ano", "cidade"].every((c) => opcional(e[c], texto))) return null;
  }
  if (v.publicacao !== undefined) {
    const p = v.publicacao;
    if (!objeto(p) || !texto(p.titulo)) return null;
    if (!["subtitulo", "cidade", "volume", "numero", "tituloAbreviado"].every((c) => opcional(p[c], texto))) return null;
    if (!opcional(p.organizadores, autores)) return null;
    // Versão 30 (5f-1a): os autores do livro de um capítulo (sem "org.").
    if (!opcional(p.autores, autores)) return null;
  }
  // Versão 30 (5f-1a): as outras pessoas da obra, a obra original e o que veio de fora sem lugar.
  if (v.papeis !== undefined) {
    const papeis = v.papeis;
    if (!objeto(papeis) || !Object.entries(papeis).every(([papel, nomes]) => (PAPEIS_DA_OBRA as readonly string[]).includes(papel) && autores(nomes))) return null;
  }
  if (v.original !== undefined) {
    const o = v.original;
    if (!objeto(o) || !["titulo", "editora", "cidade"].every((c) => opcional(o[c], texto)) || !opcional(o.data, conferirData)) return null;
  }
  if (!opcional(v.semForma, objeto)) return null;
  // Versão 31 (5f-1b): o caso do tipo (da lista do tipo), as datas do julgamento e do depósito e o texto da genérica.
  if (v.subtipo !== undefined && !(SUBTIPOS[v.tipo as TipoDeReferencia] ?? []).includes(v.subtipo as string)) return null;
  if (!opcional(v.dataDoJulgamento, conferirData) || !opcional(v.dataDoDeposito, conferirData)) return null;
  if (v.textoPronto !== undefined && !conferirTrechosDaReferencia(v.textoPronto)) return null;
  // Versão 29 (5e): a ligação com a obra da biblioteca.
  if (v.biblioteca !== undefined) {
    const b = v.biblioteca;
    if (!objeto(b) || !texto(b.codigo) || !b.codigo || typeof b.revisao !== "number" || !Number.isInteger(b.revisao) || b.revisao < 1) return null;
    // Versão 50 (R3g-2): a impressão dos dados em comum, a trava e a obra só neste trabalho.
    const daR3g2 = b.dados !== undefined || b.travada !== undefined || b.soNesteTrabalho !== undefined;
    if (daR3g2 && versao < 50) return null;
    if (b.dados !== undefined && (!texto(b.dados) || !b.dados)) return null;
    if (b.travada !== undefined && b.travada !== true) return null;
    if (b.soNesteTrabalho !== undefined && b.soNesteTrabalho !== true) return null;
  }
  // Versão 54 (R11b): os dados ignorados, uma lista de chaves sem repetir e não vazia.
  if (v.ignorados !== undefined) {
    const lista = v.ignorados;
    if (versao < 54 || !Array.isArray(lista) || lista.length === 0) return null;
    if (!lista.every((k) => texto(k) && k.trim() === k && !!k) || new Set(lista).size !== lista.length) return null;
  }
  // Versão 67 (R27e-3): a forma do título, a do subtítulo e a do título da obra maior.
  const obra = comAFormaConferida(structuredClone(v) as unknown as Referencia, versao);
  if (!obra?.publicacao) return obra;
  const publicacao = comAFormaConferida(obra.publicacao, versao, ["titulo"]);
  return publicacao && { ...obra, publicacao };
}
