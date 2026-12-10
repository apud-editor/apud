# Revisão do motor do Apud: relatório da sessão A (R0b)

Feita em 10/12/2026, só lendo e rodando. Nenhuma linha de código mudou. Os testes e roteiros temporários usados para confirmar cada item ficaram fora do repositório.

**Algumas palavras usadas aqui:**
- **Motor:** a parte do Apud que não é tela. Ele lê e grava os arquivos, monta citações e referências, aplica o modelo e gera o PDF, o .docx e o Markdown.
- **Typst:** a linguagem que monta o PDF.
- **citeproc-js:** a biblioteca que escreve as citações a partir dos estilos **CSL** (arquivos que descrevem uma norma de citação).
- **Roteiro:** um programinha temporário que roda uma parte do Apud para ver o que acontece.
- **HTML:** o formato de texto com marcas que o navegador e a área de transferência usam.

## 1. Resumo

**O motor está em bom estado.** Salvar e abrir o .apud é cuidadoso:
- grava sem nunca deixar o arquivo pela metade;
- converte todas as versões antigas, da 5 à 48, com mais de cem testes;
- a prova, os PDFs de exemplo, o Word e o Markdown batem com os gabaritos.

**O defeito mais grave:** colar um HTML com uma citação "de outro jeito" faz o trabalho salvo **parar de abrir** (D1). Vem de duas coisas:
- o editor aceita, ao colar, dados que o arquivo depois recusa;
- o salvamento não confere se o que gravou abre de novo.

**Os outros defeitos que mais pesam:**
- trazer obras que já estão na biblioteca as duplica ou as deixa fora do trabalho (D2);
- o DOI não se tira (D3);
- copiar para o Word troca as citações por "[citação]" (D4);
- citações erradas em obras sem autor (D5, D6);
- o .docx falha com tabelas de 14 colunas ou com certos caracteres colados (D9, D10).

**As melhorias que mais valem:**
- **a biblioteca:** trazer 5.000 obras do Zotero hoje trava a janela por 44 s; com um índice, a conta fica proporcional ao tamanho da biblioteca (M1);
- **o sumário do PDF:** fica 4 vezes mais rápido num trabalho grande (M2).

**Fora da lista:** os testes falham às vezes só por lentidão (o limite é de 5 s). E o prompt desta parte diz "versão 37", mas o código está na 48.

## 2. O que foi revisado

| Área | O que li | O que rodei ou medi | O que ficou sem olhar |
|---|---|---|---|
| Arquivos (`src/arquivos`, `src-tauri/arquivos`) | `formato.ts` (ler, conferir, as conversões), `salvamento.ts`, a gravação atômica e a cópia da biblioteca estragada no Rust | `npm test` (4.694 testes passam; ver a seção 6), `cargo test` (27 passam), a ida e volta do trabalho de teste pelo editor, 12 casos extremos, o colar de dados estranhos num Chrome de verdade, o tempo de gravar e abrir um trabalho de 46 MB | A gravação no disco do Windows (antivírus, OneDrive): é só do Windows |
| A ponte com o editor (`src/documento/tiptap.ts`) | Ida e volta de todos os blocos; os nós de citação e de nota (`src/editor/extensoes.ts`, `nos.ts`), o colar (`colar.ts`, `colar-no-campo.ts`) | Copiar e colar no Chrome: no mesmo texto, pelo menu Colar, e o HTML que outro programa lê | O colar no WebView2 do Windows (Suspeita S1) |
| Biblioteca (`src/biblioteca`, `src/trazer/biblioteca.ts`) | A loja, a regra de "mesma obra", trazer e ligar | O trazer repetido, o tempo com 500, 2.000 e 5.000 obras | — |
| Referências (`src/referencias`) | O formulário, o Crossref, as buscas | O DOI passando pelo formulário; os tipos do Crossref | `como-citar.ts`, `lista.ts` e `previa-do-formulario.ts`, só por cima |
| Citações (`src/citacoes`) | O motor, a preparação, a lista, as notas, os estilos importados | 1.307 testes da área; roteiros com obras sem autor, anos misturados e páginas | — |
| Modelos e forma (`src/modelos`, `modelos/`, `src/perfis`, `src/esqueletos`, `src/forma`) | A leitura e a conferência dos modelos, a herança, os embutidos | `npm run conferir-modelos`; modelos estragados e enormes | — |
| Saídas (`src/conversor`, `src/pdf`, `src/word`, `src/markdown`, `src/exportar`) | O conversor Typst, o Word, o Markdown | `npm run prova`, `exemplo-pdf`, `artigos`, `conferencia`, `word` e `markdown` (todos iguais ao gabarito); um texto "hostil" em todos os campos; o tempo de cada etapa com o trabalho de teste ×1, ×10 e ×30 | `src/exportar/formatos.ts` e `preferencia.ts`; o desenho de PDFs (`src/pdf/desenho*`) não foi exercitado |
| Entradas (`src/trazer`) | .docx, .odt, HTML, Markdown, CSL-JSON, BibTeX, RIS, o reconhecimento das citações escritas à mão | Arquivos estragados, enormes e com campos de tipo errado | `secoes.ts`, `forma.ts`, `fonte.ts`, `corpo-comum.ts` |
| Rust (`src-tauri/src`, `src-tauri/leitor`) | Os comandos, o leitor de páginas da web, a leitura da imagem colada | `cargo test` do leitor (22 passam) | Os diálogos e as fontes do Windows |

**Como foi feito:** três agentes leram em paralelo as citações e os modelos, as saídas e as entradas. Eu li os arquivos, a ponte com o editor, a biblioteca e os cinco defeitos do Francisco. Todo item das tabelas foi conferido por mim, no código ou rodando. O que não consegui confirmar está em "Suspeitas".

## 3. O que funciona bem (não mexer)

- **Gravar o .apud.**
  - O arquivo vai primeiro para um temporário, que é gravado até o fim no disco e só então toma o lugar do antigo (`gravar_atomico`, `src-tauri/arquivos/src/lib.rs:606`).
  - Um arquivo novo nunca passa por cima de outro.
  - Coberto por `cargo test` (27 testes).
- **O salvamento automático** (`src/arquivos/salvamento.ts`):
  - faz uma gravação por vez, sempre do texto mais recente;
  - se falhar, avisa e tenta de novo, sem descartar nada.
- **Abrir arquivos antigos.**
  - Cada versão, da 5 à 48, tem a sua conversão.
  - `src/arquivos/exemplos/` guarda arquivos de verdade das versões 7 a 18 e 33 a 47 (as 19 a 32 só têm testes montados à mão).
  - `src/arquivos/arquivos.test.ts` (cerca de 100 casos) confere que cada um abre, volta igual e gera o mesmo PDF.
  - Um arquivo estragado é recusado com o motivo, e o disco não muda.
- **A biblioteca.**
  - Um arquivo estragado ou de um Apud mais novo deixa a biblioteca "indisponível", e o Apud nunca grava por cima dele.
  - Refazer guarda antes uma cópia (`src/biblioteca/guardada.ts`).
- **A ponte com o editor.**
  - O trabalho de teste vai ao editor e volta sem mudar nada (conferido).
  - Uma figura colada que repete o código de outra ganha código novo (`src/editor/partes.ts:405`), e um "só este" estragado não chega ao arquivo.
- **O Typst não se deixa enganar por texto da pessoa.**
  - Um texto com `# $ * _ [ ] \ @ < > //`, caracteres de controle e separadores de linha foi posto em todos os campos, nas duas normas.
  - Tudo compilou, e o PDF mostra o texto como foi escrito. Coberto por `src/conversor/conversor.test.ts:222`.
- **Casos extremos nas três saídas.**
  - Testados: documento vazio, tabela de 1×1, junção de uma linha inteira, imagem que sumiu, palavra de 5.000 letras, lista de 12 níveis, apêndice e glossário vazios, referência cruzada para algo apagado.
  - Nenhum quebra o PDF, o Word nem o Markdown, fora a tabela larga (D9).
- **As citações, nos casos comuns.**
  - Obra sem autor entrando pelo título; quatro ou mais autores; 21 ou mais na APA; o mesmo autor e ano (2020a e 2020b); sobrenomes iguais de pessoas diferentes; instituições.
  - Páginas: "p. 5-9" na ABNT e "pp. 5–9" na APA. Sem data, "s.d.".
  - Nas notas: Ibid., Id., op. cit. e loc. cit.
  - O Vancouver e o IEEE.
  - Coberto por `motor.test.ts`, `notas.test.ts`, `numerico.test.ts`, `lista.test.ts` e `estilos-prontos.test.ts`, mais a prova e a conferência, iguais ao gabarito.
- **Os modelos.**
  - Uma chave desconhecida, um valor fora da lista ou um estilo que falta dão uma mensagem clara.
  - Um modelo de 200.000 linhas abre.
- **O leitor de páginas da web (Rust)** só aceita http e https. Ele recusa:
  - os endereços da própria máquina e da rede local, mesmo disfarçados ("127.1", em decimal, em hexadecimal);
  - o mesmo endereço de novo na hora de conectar.
  - Também confere cada redirecionamento e para em 15 s e 4 MB. Coberto por `src-tauri/leitor/src/testes.rs` (22 testes).
- **A imagem colada do Word** só é lida dentro da pasta temporária do sistema.
- **O HTML trazido nunca vira HTML no Apud:** os links viram texto, com aviso, e os scripts são ignorados.
- **Os .docx e .odt estragados, vazios ou de outro tipo** dão uma mensagem em português.
- **O CSL-JSON, o BibTeX e o RIS** levam e trazem de volta, sem perda, as obras de todos os tipos (`csl-json.test.ts`, `bibtex-ris.test.ts`).
- **O endereço de uma obra na Prévia:** um endereço "javascript:" vindo de um .bib aparece como texto e não vira link (testado no Chrome). Não há caminho por aí para rodar código dentro do Apud.

## 4. Defeitos

Gravidade: **1** perde ou estraga dados; **2** saída errada; **3** trava ou dá erro; **4** sem teste onde devia ter.

| nº | Área | Arquivo:linha | O que acontece | Grav. | Como sei | O que fazer | Tamanho | Modelo |
|---|---|---|---|---|---|---|---|---|
| D1 | Arquivo / editor | `src/editor/extensoes.ts:603-611`, `src/editor/nos.ts:86-95`, `src/documento/tiptap.ts:468-470`, `src/telas/TelaDoTrabalho.tsx:490-498` | Colar um HTML com uma citação ou nota cujos dados vêm de outro jeito (de outra versão do Apud, ou de uma página com o atributo `data-citacao`) põe esses dados no texto sem conferir. O salvamento grava, e o trabalho **não abre mais**: "o bloco 1 do texto está estragado". O arquivo continua no disco, mas a pessoa não consegue abri-lo sem mexer no texto do .apud. | 1 | Confirmado: no Chrome, colei, esperei salvar e o trabalho não abriu | (a) Ao colar, conferir os dados da citação e da nota com a mesma conferência do arquivo (`conferirTrechos`, `src/arquivos/formato.ts`) e recusar o que não passa. (b) A melhoria M3. | Média | Opus |
| D2 | Biblioteca | `src/trazer/biblioteca.ts:137-151`, `:112-122`, `src/telas/TrazerObras.tsx:174-180` | Ao trazer um .json, .bib ou .ris com o trabalho aberto, a obra que já está na biblioteca vem desmarcada. Sem marcar, ela **não entra no trabalho**. Marcando, ela **entra de novo na biblioteca, duplicada**. Não há como só ligar a obra que já existe ao trabalho. O caminho do trabalho novo vindo de um arquivo (`ligarAsObrasDoTrabalhoNovo`, `:159`) faz o certo. | 1 | Confirmado: roteiro (biblioteca com 1 obra → 2 obras; trabalho com 0 → 1) | Na gaveta, a repetida marcada liga a obra da biblioteca ao trabalho, pela mesma conta de `ligarAsObrasDoTrabalhoNovo`. "Trazer como obra nova" fica como escolha explícita. | Pequena | Opus |
| D3 | Referências | `src/referencias/formulario.ts:105-155` (o DOI fora de `CAMPOS_DE_TEXTO`), `:960-961` e `:1081`, `src/telas/FormularioDeReferencia.tsx:336-340` | O DOI que veio da busca (pelo DOI, pelo título ou pelo PDF) não é campo do formulário: a tela só o mostra ("DOI guardado com a obra"), e o formulário o devolve como estava. **Não há como tirar o DOI**, e ele sai na referência. | 2 | Confirmado: roteiro (o ISSN esvaziado sai; o DOI fica) | Pôr o DOI como campo do formulário: esvaziado, sai da obra. | Pequena | Sonnet |
| D4 | Editor (copiar) | `src/editor/extensoes.ts:570` e `:616-618`; `src/editor/nos.ts:101-103` | Ao copiar um trecho, o HTML que vai para a área de transferência leva "[citação]" no lugar de cada citação. No Word, no Google Docs ou no e-mail, que leem o HTML, o texto colado sai com "[citação]". (Dentro do Apud, no Chrome, o colar devolve a citação certa, pelo Ctrl+V e pelo menu.) A lista de referências copiada sai vazia, e a dica da nota leva "[citação]". | 2 | Confirmado: no Chrome, o HTML copiado lido como outro programa lê | O HTML da citação leva o texto na norma, como o texto simples já leva (`renderText`, `:620-625`). O mesmo para a dica da nota. | Pequena | Sonnet |
| D5 | Citações | `src/citacoes/preparar.ts:543-550` e `:567-581` | Obras **sem autor** do mesmo ano ganham letras mesmo com títulos diferentes: "GUIA de estilo... 2019a" e "MANUAL de redação... 2019b", e "(Guia de estilo, 2019a)" na APA. A NBR 10520:2023 e a APA 7 (8.19) só pedem a letra quando a chamada é igual. | 2 | Confirmado: roteiro, pelo caminho do processador | Sem autor, a chave é a forma que a chamada mostra (o título). Mais um teste. | Pequena | Opus |
| D6 | Citações (notas) | `src/citacoes/motor.ts:1031-1033` | No sistema de notas, "Id." aparece entre **duas obras diferentes sem autor**: "Id., 2019a, p. 3." logo depois do Manual. Id. quer dizer "o mesmo autor", e as duas não têm autor nenhum. | 2 | Confirmado: roteiro | Sem autores, a chave é a da própria obra. Mais um teste. | Pequena | Opus |
| D7 | Citações | `src/citacoes/motor.ts:841-847` e `:856` | Com vários anos do mesmo autor numa citação, os anos se ordenam como texto. APA: "(Silva, 2018, 2020, s.d.)"; a APA 7 (8.12) põe o s.d. primeiro, e a lista da APA já põe. ABNT: "(Silva, [2019?], 2018, 2020)" em vez de "(Silva, 2018, [2019?], 2020)". | 2 | Confirmado: roteiro | Comparar o nome e depois o ano como número. O s.d. primeiro na APA. | Pequena | Opus |
| D8 | Citações (APA) | `src/citacoes/motor.ts:744-750` | Só um intervalo simples ("5-9") conta como várias páginas. "3, 7" sai "p. 3, 7", e "10-15, 20" sai "p. 10-15, 20", sem a meia-risca. A APA 7 (8.13) pede "pp." para mais de uma página. A ABNT não é afetada (sempre "p."). | 2 | Lido (certeza alta) e confirmado pelo roteiro do agente | Contar como várias páginas também com vírgula ou "&", e trocar todos os traços. | Pequena | Opus |
| D9 | Word | `src/word/ilustracoes.ts:431-432` | Uma tabela de **14 colunas ou mais** (na APA, e no Quadro da ABNT feito como tabela) faz a largura da primeira coluna ficar negativa, e **o .docx inteiro não sai** (erro "Must be a positive integer"). O PDF da mesma tabela sai. 12 meses, mais o rótulo e o total, já são 14. | 3 | Confirmado: roteiro | Nunca deixar a largura ficar abaixo de um mínimo. | Pequena | Sonnet |
| D10 | Word | Texto sem filtro em `src/word/corrido.ts:191`, `src/word/faixas.ts:98`, `src/word/abertura.ts:98`; a cópia de `noXml` em `src/word/pos.ts:97`; a entrada sem filtro em `src/editor/colar.ts:225-231` | Os caracteres de controle (o `\v`, por exemplo, que o Word usa na quebra manual de linha, e U+FFFE) **tornam o .docx inválido**: o Word recusa ou pede para reparar. Eles entram colando texto simples (Ctrl+Shift+V) e ficam no .apud. O PDF os troca por espaço. | 2 | Confirmado: colei no Chrome e o arquivo guardou `\u000b`; o xmllint recusa o `document.xml` gerado | Um filtro só, no fim da montagem do Word (`depoisDeMontar`, `src/word/word.ts:1561`). Melhor ainda: limpar ao colar. | Pequena | Sonnet |
| D11 | Markdown | `src/markdown/inline.ts:37-46`, `src/markdown/markdown.ts:285` | Escapes que faltam: (a) um endereço solto no texto sai com barras ("a\\_b") dentro do link; (b) `&copy;` vira ©; (c) um parágrafo que começa com 4 espaços vira bloco de código; (d) uma linha seguida de "--" vira título; (e) um título que termina em " #" perde o "#". | 2 | Confirmado: (a) por mim, (b) a (e) pelo roteiro do agente | Completar `escapar` e `linhaSegura`, com testes. | Pequena | Sonnet |
| D12 | PDF × Word | `src/conversor/typst.ts:1838-1840`, `src/word/corrido.ts:176`, `src/word/faixas.ts:98`, `src/word/abertura.ts:132`, `:291`, `:308`, `:357` | As aspas retas digitadas saem diferentes no PDF e no Word. Na lista de referências, o PDF as deixa retas e o Word as curva. Na capa, na folha de rosto, no título e nas palavras-chave do resumo e na errata, é o contrário. | 2 | Lido (certeza alta); confirmado pelo agente | Decidir uma regra (curvar, como no texto) e usá-la nos dois. | Pequena a média | Sonnet |
| D13 | Trazer .docx | `src/trazer/texto/docx.ts:619-676` | O símbolo inserido pelo Word (Inserir › Símbolo, `w:sym`: α, °) **some sem aviso**: "o coeficiente α foi" vira "o coeficiente  foi". | 2 | Confirmado: roteiro | Converter o símbolo para a letra Unicode, ou ao menos avisar. | Pequena | Sonnet |
| D14 | Trazer obras | `src/trazer/csl-json.ts:163` e `:166-174` | No CSL-JSON, um autor escrito como texto (`"author": "Silva, João"`) ou uma data como texto (`"issued": "2020"`) **some sem aviso**: a obra entra sem autor e sem data, e a lista de perdas fica vazia. Vale também para o BibTeX, o RIS e as citações do Word, que passam pelo mesmo caminho. Aceita 31 de fevereiro. | 2 | Confirmado: roteiro | Guardar o valor que não serviu nas perdas (aviso) ou em `semForma`. | Pequena | Sonnet |
| D15 | Trazer RIS | `src/trazer/bibtex-ris.ts:54-74` | A última obra de um .ris sem o "ER" do fim **some sem aviso**. | 2 | Confirmado: roteiro | Guardar a obra aberta no fim do arquivo. | Mínima | Sonnet |
| D16 | Trazer RIS | `src/trazer/bibtex-ris.ts:144-148` | Se uma obra do meio do .ris falha, as posições se desalinham, e o caso "vídeo" pode ir para a obra errada. | 2 | Lido (certeza alta) | Guardar o caso junto da obra, e não pela posição. | Pequena | Sonnet |
| D17 | Busca (Crossref) | `src/referencias/crossref.ts:94`, `:100`, `:102`, `:106` | A busca pelo DOI põe a pré-publicação como artigo, a norma técnica como relatório, o conjunto de dados como site e o verbete como capítulo, com o aviso "um tipo que o Apud ainda não tem". Os quatro tipos existem desde a 5f-1b. A mesma página sem DOI vira `pre-impressao`; com DOI, vira artigo. | 2 | Confirmado: roteiro | Atualizar o mapa (e os testes `src/referencias/crossref.test.ts:192` e `:201`), ou, melhor, a melhoria M4. | Pequena | Sonnet |
| D18 | Trazer BibTeX | `src/trazer/bibtex-ris.ts:101-105` | Uma obra com chave aberta sem fechar faz **o .bib inteiro** ser recusado ("estragado"), sem dizer qual obra. | 3 | Confirmado: roteiro | Ler cada obra separada e avisar só a estragada. | Média | Sonnet |
| D19 | Trazer .docx e .odt | `src/trazer/texto/docx.ts:42`, `src/trazer/texto/odt.ts:43` | O .docx e o .odt são abertos por inteiro na memória, sem limite. Um .docx de 900 KB com conteúdo repetido ocupou 626 MB; um pouco mais derruba a janela. O pacote do Markdown já tem o limite certo (`src/trazer/texto/pacote.ts:33-43`). | 3 | Confirmado pelo agente; código lido | Usar o mesmo filtro do pacote. | Pequena | Sonnet |
| D20 | Trazer Markdown | `src/trazer/texto/cabecalho.ts:126` | Um cabeçalho YAML de 419 bytes com apelidos aninhados trava a tela 2,6 s e depois dá erro ("Invalid string length"). O erro é tratado; a trava, não. | 3 | Confirmado: roteiro | Mostrar só valores simples, ou limitar o tamanho. | Mínima | Sonnet |
| D21 | Citações (o PDF) | `src/citacoes/lista-no-worker.ts:145-157` × `src/conversor/com-lista.ts:35` | A montagem das citações e da lista existe duas vezes. A que o PDF, a Prévia e a lista do editor usam (`lista-no-worker.ts`) **não tem teste**. Os testes, o Word e o Markdown usam a outra. Uma mudança numa delas pode fazer o PDF sair diferente do Word sem nenhum teste avisar. | 4 | Lido (certeza alta): nenhum `*.test.ts` importa `lista-no-worker` | A melhoria M6, ou ao menos um teste que compare as duas. | Média | Opus |

**Sobre os cinco defeitos vistos pelo Francisco:**
1. **O DOI preso** é o D3. A causa está no motor (o formulário). Ela aparece também em `semForma`: os dados trazidos de fora que o formulário não mostra também passam sem que a pessoa os veja; é a pendência 11 (o título curto).
2. **Os "Mais dados" que só se acrescentam** é da tela. O motor tira o campo esvaziado (conferido com o ISSN). O que falta é a tela deixar fechar ou apagar o campo aberto (`src/telas/FormularioDeReferencia.tsx:122` e `:149`). Não investiguei mais.
3. **As obras duplicadas ao trazer** é o D2. Vale igual para o JSON, o RIS e o BibTeX, porque os três passam por `trazerParaALoja`.
4. **O "[citação]" ao copiar e colar** é o D4 quando se cola fora do Apud. Dentro do Apud, no Chrome, não acontece; no Windows, ver a Suspeita S1. A mesma causa deixa a lista de referências vazia e a dica da nota com "[citação]" no HTML copiado.
5. **Só ABNT e APA em "Modelo"** não é defeito: é a decisão 16 (`documentos/plano-v2.md:144`). O Vancouver e o IEEE são estilos ("Como citar"), não modelos. Só são modelos os arquivos `modelos/*.txt` que herdam direto do Em branco (`src/modelos/embutidos.ts:36-38`), e hoje são a ABNT e a APA. Ver a pergunta A5 e a melhoria M9.

## 5. Melhorias

| nº | Área | Arquivo:linha | Como é hoje | O que propõe | O que ganha | Custo | Risco | Quando | Modelo |
|---|---|---|---|---|---|---|---|---|---|
| M1 | Biblioteca | `src/trazer/biblioteca.ts:27-60` (`marcas`, `jaNaBiblioteca`), `:88-104`; `src/telas/TrazerObras.tsx:67` | Para cada obra trazida, o Apud recalcula as marcas (DOI, ISBN, título) de **todas** as obras da biblioteca. O cadastro também percorre a biblioteca inteira. O tempo cresce com o quadrado do número de obras. | Um índice das marcas, montado uma vez por conta e atualizado a cada obra que entra | **Medido hoje:** trazer 2.000 obras para a biblioteca vazia, 7,0 s; 5.000 obras, **44 s** (janela travada); 500 numa biblioteca de 5.000, 9,9 s; só comparar 2.000 repetidas, 2,0 s. Com o índice, a conta fica proporcional ao número de obras (estimativa: menos de 1 s para 5.000; não medi a solução). | Pequeno | Baixo: a regra é a mesma | Antes da reforma ("cada obra uma vez só" depende dela) | Sonnet |
| M2 | PDF (sumário) | `src/conversor/typst.ts:1626-1634` e `:1670` | Cada linha do sumário recalcula e mede o número de **todos** os títulos, de novo. | Calcular os números e a maior largura uma vez, fora da regra de cada linha | **Medido pelo agente:** ABNT ×30 (341 páginas), 6,5 s → 1,5 s; ×10, 0,8 s → 0,4 s; APA ×30, 2,4 s → 1,0 s; uma edição na Prévia ×30, 0,74 s → 0,43 s. O texto do PDF e o número de páginas saíram iguais nos 6 casos. | Pequeno | Médio: muda o código Typst (os testes que comparam o código precisam ser refeitos) | Antes da reforma (a Prévia viva) | Opus |
| M3 | Arquivo | `src/telas/TelaDoTrabalho.tsx:486-498`, `src/arquivos/salvamento.ts:100-114` | O salvamento grava sem conferir que o texto abre de novo. | Antes de gravar, ler de volta o texto montado (`lerArquivo`). Se não abrir, não grava por cima e avisa. | Fica impossível gravar um .apud que o próprio Apud recusa, seja qual for o defeito que o produza (D1 e os que vierem). **Medido:** abrir e conferir um trabalho de 46 MB e 1.100 blocos leva 211 ms. | Pequeno | Baixo | Agora (junto com D1) | Opus |
| M4 | Busca (Crossref) | `src/referencias/crossref.ts:227` × `src/trazer/csl-json.ts` (`deCslJson`) | Há dois mapas de "obra de fora → obra do Apud". O do Crossref perdeu o passo: não guarda o ISBN, o ISSN, o endereço, o idioma nem o resumo, e confere as datas de outro jeito. | Converter a resposta do Crossref (que já é quase CSL-JSON) pelo `deCslJson`, com uma tabela de tipos | Um lugar só para manter; acaba com o D17 e com as perdas | Médio | Médio | Depois das correções | Sonnet |
| M5 | Citações | `src/citacoes/preparar.ts:543`, `src/citacoes/motor.ts:527`, `:1031` | Há três definições diferentes de "mesmo autor". Duas tratam "sem autor" como um autor só (a causa de D5 e D6). | Uma função só, exportada e testada | Uma classe de erro a menos (a chamada e a nota não podem discordar) | Pequeno a médio | Baixo | Junto com D5 e D6 | Opus |
| M6 | Citações | `src/citacoes/lista-no-worker.ts:145`, `src/conversor/com-lista.ts:35`, `src/citacoes/lista.ts:505` | A montagem das citações e da lista existe em duas versões (a do PDF e a do Word). | Uma implementação só, que recebe a forma de montar como parâmetro | O PDF e o Word não podem divergir; fecha o D21 | Médio | Médio | Antes da reforma | Opus |
| M7 | Citações | `src/citacoes/estilo-importado.ts:31`, `src/citacoes/preparar.ts:38` | A lista dos estilos do próprio Apud está escrita duas vezes, sem teste que as compare. | Tirar uma da outra | Um lugar a menos para esquecer ao criar uma norma | Pequeno | Baixo | Qualquer hora | Sonnet |
| M8 | Citações | `src/citacoes/preparar.ts:96`, `:99`, `:135`, `:138` | Conjuntos de tipos de obra escritos como texto solto. | Tipá-los (`Set<TipoDeReferencia>`) | O compilador pega um tipo escrito errado ou esquecido | Mínimo | Nenhum | Qualquer hora | Sonnet |
| M9 | Modelos | `src/modelos/embutidos.ts:27` e `:37` | Um modelo que vem no Apud só aparece se herdar **direto** do Em branco. | Mostrar todos os do Apud, menos o Em branco | Um modelo de revista que herde da ABNT pode vir no Apud. Hoje ele sumiria sem erro. | Pequeno | Baixo | Antes de pôr modelos de revista no Apud | Sonnet |
| M10 | Trazer obras | `src/trazer/arquivo.ts:12-46`, `src/trazer/arquivos-soltos.ts:19-55`, `src-tauri/src/lib.rs` (os filtros perto da linha 426 e em `:457`) | Os formatos de obras estão listados em 5 lugares, em 3 arquivos (um deles no Rust). | Uma lista só no TypeScript, que o Rust recebe | Acrescentar um formato mexe em um lugar | Pequeno | Baixo | Depois | Sonnet |
| M11 | Preparar a reforma: colar levando a obra | `src/editor/extensoes.ts:603-611` | A citação copiada leva só o código da obra. Colada em outro trabalho, a obra não vem junto (vira "obra apagada"). | Pôr os dados da obra no HTML copiado e, ao colar, ligar a obra pela biblioteca (pela regra de "mesma obra") | Viabiliza "colar levando a obra junto" | Médio | Médio | Junto com a reforma | Opus |
| M12 | Preparar a reforma: tudo como bloco | `src/documento/modelo.ts:1190-1216` | A Abertura (com o sumário) e o título repetido não são blocos do texto: ficam em `abertura` e `tituloRepetido`, com conferência própria. | Planejar como uma parte própria a mudança do formato (versão nova do .apud e a conversão dos antigos) antes de mexer na tela | A tela da reforma não esbarra no formato no meio do caminho | Grande | Alto (formato do arquivo) | Antes da tela que depende disso | Opus |

**Melhorias que olhei e não valem a pena:**
- O salvamento monta o arquivo inteiro a cada pausa: 170 ms num trabalho de 46 MB, bom o bastante.
- O Word gasta 2,5 de 3,5 s estimando as páginas, mas isso é recurso (os números das páginas) e já roda fora da tela.
- O processador de citações, com cache, leva 2 ms.

## 6. O que você não pediu, mas deveria saber

**A1. O prompt desta parte está com o número velho.**
- O prompt diz que o formato do .apud "está na versão 37". O código está na 48 (`src/arquivos/formato.ts:564`, `src/documento/modelo.ts:184`).
- Os documentos do repositório seguem a regra do `CLAUDE.md` (não guardam o número). Quem tem o número velho é o prompt, no repositório privado.
- Sugestão: nos prompts, escrever "a versão atual (ver `VERSAO_DO_ARQUIVO`)", como o `CLAUDE.md` pede.

**A2. Os testes falham às vezes só por lentidão.**
- Na rodada completa (4 min 50 s, com outros programas rodando junto), um teste do Word estourou o limite de 5 s ("as margens espelhadas…", `src/word/pagina.test.ts`, com 5,2 s), e um processo de teste foi derrubado.
- Rodados de novo, sozinhos, passaram (o mesmo teste levou 1,3 s; outro do arquivo, 3,1 s).
- O limite é o padrão do vitest: nenhum `testTimeout` em `vite.config.ts`.
- No GitHub, que tem menos processador, isso pode dar falhas falsas no check "Testes".
- Sugestão: um limite maior para os testes do Word e do PDF. Pequeno, Sonnet.

**A3. A janela do Apud não tem regra de segurança de conteúdo** (`"csp": null` em `src-tauri/tauri.conf.json`).
- Isso quer dizer que, se algum dia um texto de fora conseguisse virar código na janela, ele poderia chamar os comandos do Apud (gravar arquivos, por exemplo).
- Não achei caminho para isso: o HTML trazido nunca vira HTML, e o endereço "javascript:" na Prévia sai como texto (testado).
- Sugestão: só ficar sabendo, e pôr uma regra como segunda tranca depois da V2.

**A4. O que foi testado no editor não roda no Windows.**
- O colar foi testado no Chrome daqui. O WebView2 do Windows lê a área de transferência por um caminho um pouco diferente (o "unsanitized" do menu Colar).
- Vale o Francisco repetir no Windows o roteiro de S1.

**A5. Uma pergunta que vale fazer: o Vancouver e o IEEE deviam aparecer em "Modelo"?**
- Hoje eles são só estilo de citação (decisão 16). Quem escolhe "Modelo" esperando o Vancouver não o acha ali.
- Se a resposta for sim, o caminho é pôr um `modelos/vancouver.txt` (o que pede a M9, se ele herdar da ABNT).

## 7. Suspeitas (não confirmadas)

- **S1. O "[citação]" dentro do Apud no Windows.** No Chrome, colar dentro do Apud devolve a citação (Ctrl+V e menu). Se no WebView2 a área de transferência perder o atributo `data-citacao`, o HTML vai pelo caminho do "colar de fora" e fica o texto "[citação]" (D4). Falta testar no Windows: copiar um parágrafo com citação e colar pelo Ctrl+V e pelo menu Editar › Colar.
- **S2.** Um localizador só com espaços dá "(2020, p.)". O arquivo aceita qualquer texto (`src/arquivos/formato.ts:1598`). Falta ver se a janela da citação deixa isso passar.
- **S3.** No Markdown no modo do Pandoc, o texto de antes e de depois da citação vai sem escape (`src/markdown/markdown.ts:216`, `:229`, `:233`): um "]" ou um "@" digitado ali quebraria a citação. Falta rodar.
- **S4.** O leitor de páginas, atrás de um proxy, confere menos (`src-tauri/leitor/src/lib.rs:216-219`, `:241-243`), e aceita alguns endereços IPv6 especiais. Falta saber se a biblioteca usada (ureq 3) segue o proxy do sistema.
- **S5.** O leitor de XML do Chrome com entidades aninhadas (uma "bomba de entidades" num .docx). O jsdom dos testes não as expande; no WebView2, não testado.
- **S6.** O leitor de .docx reconhece as marcas pelo prefixo `w:` e não pelo namespace (o .odt faz certo). Um .docx gravado por outro programa com outro prefixo daria "falta o texto". Não vi um arquivo assim.
- **S7.** Trazer um .docx grande roda na mesma linha da tela e pode travá-la. Não medido.
- **S8.** Uma nota cujo texto comece com o caractere U+E000 viraria `<apud-nota-NaN>` e pararia o PDF (`src/conversor/typst.ts:2672`). Não testado.

## 8. As causas comuns

| Raiz | O que vem dela |
|---|---|
| **R1. A porta do arquivo:** o que entra no editor não passa pela mesma conferência do arquivo, e o arquivo é gravado sem conferir que abre | D1, D10 (a entrada), M3 |
| **R2. O copiar:** o HTML copiado é o da tela, não o do texto na norma, e leva só o código da obra | D4, M11, S1 |
| **R3. A biblioteca:** trazer e ligar são caminhos diferentes, e a comparação de "mesma obra" é refeita a cada obra | D2, M1 |
| **R4. O formulário** não cuida de todos os dados que saem na referência | D3 (e a pendência 11) |
| **R5. "Sem autor" e as regras soltas da citação:** três definições de "mesmo autor" e comparações como texto | D5, D6, D7, D8, M5 |
| **R6. A montagem do Word:** o texto vai sem filtro, a largura não tem mínimo e as aspas seguem uma regra própria | D9, D10 (a saída), D12 |
| **R7. As entradas calam perdas** e há dois mapas de obra | D13, D14, D15, D16, D17, D18, D19, D20, M4, M10 |
| **R8. O escape do Markdown** | D11, S3 |
| **R9. O sumário do PDF** mede tudo a cada linha | M2 |
| **R10. Duas montagens do processador**, uma sem teste | D21, M6, M7, M8 |
| **R11. O formato do documento** para a reforma | M12, M9 |

## 9. Proposta de partes, na ordem

1. **A porta do arquivo (R1).** Correção, Opus. Conferir ao colar, conferir antes de gravar e limpar os caracteres de controle na entrada. Vem primeiro porque é a única que impede de abrir um trabalho.
2. **A biblioteca (R3).** Correção e melhoria, Opus. Ligar a repetida em vez de duplicar, e o índice das marcas. Antes da reforma ("cada obra uma vez só").
3. **O copiar (R2, a parte da correção).** Correção, Sonnet. O texto na norma no HTML copiado.
4. **O DOI no formulário (R4).** Correção, Sonnet. Pode ir junto com a 3.
5. **As citações sem autor e as páginas (R5).** Correção, Opus. D5 a D8, com a função única de "mesmo autor".
6. **O Word (R6).** Correção, Sonnet. A tabela larga, os caracteres e as aspas (a regra das aspas pede uma decisão do Francisco).
7. **As entradas (R7).** Correção, Sonnet. Os avisos de perda, o RIS, o BibTeX obra por obra, os limites de tamanho. Depois, a melhoria M4 (um mapa só) e a M10.
8. **O Markdown (R8).** Correção, Sonnet.
9. **O sumário rápido (R9).** Melhoria, Opus. Antes da Prévia viva da reforma.
10. **Uma montagem só do processador (R10).** Melhoria, Opus, com M7 e M8.
11. **Junto com a reforma:** o colar levando a obra (M11) e o formato com tudo como bloco (M12), cada um como parte própria no Opus. A M9 entra quando houver modelo de revista no Apud.
12. **Fora do motor:** o limite de tempo dos testes (A2). Mínima, Sonnet.

## 10. Problemas de tela vistos de passagem (sem investigar)

- Os campos de "Mais dados" abertos não se fecham (`src/telas/FormularioDeReferencia.tsx:122`).
- Na gaveta, a obra repetida vem desmarcada sem dizer que, sem marcar, ela não entra no trabalho (`src/telas/TrazerObras.tsx:166`).
- O DOI aparece só como texto, sem um "x" para tirar (`src/telas/FormularioDeReferencia.tsx:336`).

## 11. O que cortei na releitura final: 12 itens

1. **"O endereço 'javascript:' de um .bib vira link clicável no PDF, no Word e na Prévia"** (do agente das entradas): testado no Chrome, ele sai como texto, sem link.
2. **"A Prévia pode rodar código, porque a janela não tem regra de segurança"** (minha suspeita): o mesmo teste a derrubou; ficou só o aviso A3.
3. **"Os 'Mais dados' não se tiram" como defeito do motor:** o motor tira o campo esvaziado; é da tela.
4. **"Só ABNT e APA em Modelo" como defeito:** é a decisão 16.
5. **"Uma figura sem imagem ou uma lista vazia gravam um arquivo que não abre":** é verdade pela ponte, mas o editor não produz esses nós (o esquema dele não deixa).
6. **"`listaDoTrabalho` ignora o plano da lista"** (do agente das citações): só os testes a usam, e nada que a pessoa vê muda.
7. **"Os esquemas antigos da ABNT e da APA ainda existem"**: é gosto, sem defeito.
8. **"O Word gasta 2,5 s estimando as páginas"**: é um recurso, e não há alternativa medida.
9. **"Funções parecidas repetidas no conversor Typst"** (o `alinea` duas vezes, os mapas de alinhamento): sem ganho concreto. Só a cópia do `noXml` ficou, dentro do D10.
10. **"O reconhecimento do sumário cresce com o quadrado do tamanho"**: o pior caso medido foi 145 ms.
11. **"O salvamento é lento com imagens"**: medido, 170 ms em 46 MB.
12. **"O teste do Word falha"**: passou sozinho; virou o aviso A2 sobre o limite de tempo.
