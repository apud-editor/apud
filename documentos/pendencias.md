# Pendências abertas do Apud

Só o que ainda está aberto, agrupado pela parte em que vai ser feito (na ordem de `documentos/plano-v2.md`). Cada item diz de onde veio, entre parênteses; o detalhe está no registro daquela parte (`documentos/estado/` ou `apud-documentos/historico/`).

**Como usar:**
- Ao começar uma parte, leia o grupo dela.
- Ao resolver um item, tire-o daqui e acrescente-o no fim de `documentos/pendencias-resolvidas.md`, com a parte e o PR.
- O que uma parte deixar entra no grupo da parte em que vai ser feito, e não numa seção "Deixado pela …".
- Conferido no código em 07/12/2026 (depois da 14b-2). A lista como estava antes, com as resolvidas, está em `apud-documentos/historico/pendencias-ate-05-12-2026.md`.

## Sistemas numérico e de notas
1. **Se fizer falta no uso (14b-2 e 14e):**
   - o estilo pronto escolhido no trabalho não leva cópia no .apud (vem do programa; o de um modelo leva). Se o Apud trocar o arquivo, o trabalho segue o novo. A cópia entraria na cópia do modelo do trabalho (`estiloEscolhido`, src/modelos/ajustes.ts);
   - o cartão da citação de várias obras ("(1, 2)") não mostra os números: o motor só diz as obras, e não qual número é de qual (src/editor/cartao-da-citacao.ts).
   - **a nota antes da fonte na APA** (a ordem na tabela, 07/12/2026): com "*Nota.*" e a fonte dentro dela (APA 7, 7.14), o PDF mostra a nota antes da fonte, mas o editor e o motor seguem título, células, fonte, nota (a ordem das peças do editor, igual em todo modelo). A diferença só aparece com a mesma obra citada na nota e na fonte da mesma tabela, numa regra de primeira vez. A saída possível: só na APA, montar na ordem do PDF e devolver na ordem das peças (`montarTodas`, src/citacoes/todas.ts; `identificacao`, src/conversor/typst.ts);
   - **"Fonte:¹" na ABNT numérica sobrescrita** (a ordem na tabela, 07/12/2026): a fonte de uma tabela que é só uma citação sobrescrita cola no rótulo, porque a chamada sobrescrita cola na palavra de antes (`pedacosParaTypst`, 14a-1).
   - **O "Cf." da citação narrativa** (14e): o botão escreve "Cf." com maiúscula, e na narrativa ele fica no texto, antes do nome, no meio da frase. A pessoa troca a caixa em "Antes".
   - **A prévia da primeira vez só mostra a referência completa depois que o processador montou a lista** (14e): uma obra ainda não citada no texto mostra a forma curta. Dentro da janela da nota e no ";" do "@", a prévia continua montada no fim do texto.
   - **O estilo de notas importado não leva o itálico do Apud** em cf., passim e et seq. (14e): o destaque é do estilo.

## 3n, o conversor e as telas que a 3n-4a, a 3n-1a, a 3n-1b, a 3n-4b, a 3n-2a, a 3n-2b, a 3n-2c, a 3n-4c, a 3n-3a, a 3n-3b e a 3n-4d deixaram
1. **O cronograma só numera os meses** (3n-4a): o cabeçalho é 1, 2, 3… (a pessoa troca por "jan", "fev"… como em qualquer quadro). Um mês inicial ("a partir de março de 2027") entraria como melhoria, se fizer falta no uso. A janela vai até 24 meses.

## 6, Word
Não são tarefas: é o que as partes guardaram para o conversor do Word.
1. **No sumário do Word, tirar o ponto do fim dos títulos 4 e 5 da APA**, na 6a (provas; documentos/consulta/prova-v2-word.md).
2. **As listas de referências** (5a, 4a-3, 5d e 5c-1):
   - chegam em `ListasProntas`, uma por bloco que sai mais as consultadas, do mesmo worker (`doProcessadorNoWorker`), já na ordem do modelo;
   - cada referência, em pedaços com as marcas e o endereço, vira um parágrafo do Word, com o recuo de `recuoDaListaEmCm(modelo, lista.recuoDoEstilo)`;
   - a referência à mão e a movida vêm pela mesma `comAsMudancas(referencias, bloco, listas.ordem)`. O texto à mão de uma referência traz só itálico, negrito e endereço. Numa lista numerada (a ABNT numérica e, desde a 14b-1, um estilo de revista que numera na margem), o texto à mão vem sem o número, e o número, da lista pronta, vai na frente;
   - a lista de cada capítulo leva o título sem número, fica fora do sumário e não abre página; as consultadas vêm logo depois, com o título delas (`título das obras consultadas`);
   - a fonte, o tamanho e o alinhamento da lista vêm do elemento `referencias` (`r.texto("referencias", "fonte")`, `r.medida("referencias", "tamanho")`, `r.texto("referencias", "alinhamento")`).
3. **As citações** (4a-3 e 5d): num estilo importado, chegam prontas do processador, na ordem do texto. Os pedaços podem ter negrito, sobrescrito, subscrito e versalete, além do itálico. O texto livre antes e depois, a citação à mão e a obra original chegam prontos (`CitacaoMontada.pedacos`).
4. **O bloco "Referência da obra"** é um parágrafo na forma da lista, já sem o número de um estilo numérico, com o espaço entre as referências antes e depois (5f-3a).
5. **Os espaços** (3m-1 e 4a-1): o Espaço vira espaço antes do bloco seguinte, em pontos (`espacoEmPontos(tamanho, modelo, linha?)`, também para os espaços do modelo). Na lista de referências, a linha é a simples (`alturaDaLinhaSimplesEmPontos`). Os parágrafos da citação levam cada um o recuo da primeira linha (`paragrafosDaCitacaoNoWord`), e a linha do Texto vai em pontos (`alturaDaLinhaEmPontos`). Desde a 6a-1, estão na forma resolvida: as alturas da linha e o `espacoEmPontos` em src/forma/texto.ts, os parágrafos da citação em src/forma/citacoes.ts.
6. **Os parágrafos seguintes de um item de lista** (`ItemDeLista.maisParagrafos`) viram parágrafos do Word sem número, com o recuo do texto do item: na lista do Word, "sem marcador" na mesma lista (3m-1).
7. **A página** (3k-1a):
   - no frente e verso, a folha em branco que o PDF põe antes da seção primária em página ímpar vira, no Word, a quebra "página ímpar" da seção, sem folha em branco escrita. O mapa de cada regra está em src/forma/pagina.ts (`numeracaoDasPaginas`, `paginaImpressa`; desde a 6a-1a, na forma resolvida, `formaResolvida(…).pagina`);
   - a ficha catalográfica que não conta e não mostra o número (marca `<apud-sem-numero>`) vira uma seção com o cabeçalho vazio, como a folha de rosto. Desde a 3n-1a, em frente e verso a ficha conta (`paginaNaoContadaSai`, src/forma/pagina.ts), e o Word faz o mesmo;
   - a ficha de página inteira usa o papel do modelo e, em frente e verso, a margem do verso (`naPaginaInteira`, src/conversor/typst.ts).
8. **As afiliações** (3k-1b):
   - a lista com números vira texto com a marca "sobrescrito";
   - a nota de rodapé da afiliação vira uma nota do Word com a marca própria (\*, †, …);
   - as notas do texto recomeçam em 1;
   - a chamada repetida (o segundo autor da mesma afiliação) vira uma referência cruzada à nota (o campo NOTEREF, sobrescrito);
   - na versão sem identificação, a afiliação não sai;
   - os dados estão em `afiliacoesDoTrabalho` e nos `pedacos` de `textoDaPeca`.
9. **As tabelas** (3l-1): a largura de cada coluna em `larguraDasColunas` (cm, ou "automática": largura do texto, ou "AutoAjuste ao conteúdo" na largura do conteúdo); os fios em `fiosDaTabela` (o quadro com todas as bordas). Os dois estão em src/forma/tabelas.ts.
10. **A logo do modelo** é mais uma imagem da capa: as imagens vêm de `imagensDoTrabalho(doc, modelo)`, e as faixas, de `faixasDaFolha`, como no PDF (4a-4).
11. **O destaque seu na APA** (5g-1): o "[ênfase adicionada]" vai logo depois do trecho em itálico da citação com grifo: antes dela, ou, na narrativa, depois dela (`posicionarEnfase`); na citação longa, olhando todos os parágrafos (`enfaseNosParagrafos`), em src/conversor/typst.ts.
12. **A conferência ABNT ↔ APA também no Word** (5g-1, 6c): o gabarito (testes/conferencia/gabarito.txt) ganha a saída do .docx de cada caso.
13. **O nome completo e o órgão subordinado** (5g-2): a forma "nome do cadastro" chega pronta nos pedaços da citação (`CitacaoMontada.pedacos`), como as outras; na APA, a editora do órgão subordinado já vem no item da lista (o `publisher` de src/citacoes/preparar.ts).
14. **A ABNT numérica** (14a-1):
    - a chamada numérica chega pronta nos pedaços da citação (`CitacaoMontada.pedacos`), com o sobrescrito como pedaço `sobrescrito`. A chamada que começa sobrescrita cola na palavra de antes (no PDF, `#h(0pt, weak: true)`);
    - o número da lista é o primeiro pedaço da referência, com `margem`, e a lista vem já na ordem dos números (`ListasProntas`);
    - a lista por capítulo repete o número da obra; as consultadas não têm número;
    - a referência escrita à mão no numérico guarda o texto sem o número, que vem da lista pronta (`comAsMudancas` com `ordem.numerica`).
15. **Os estilos prontos** (14a-2): o Vancouver e o IEEE são estilos importados, e as citações e as listas chegam prontas do processador (itens 2 e 3). A obra fora da lista já vem nos pedaços da citação, e as listas por capítulo já vêm com os números do trabalho.
16. **A citação e a referência cruzada dentro da nota de rodapé** (14c): na nota do Word, a citação vira texto na forma da norma, das `CitacaoMontada.pedacos` da citação no ponto da nota (as citações da nota vêm logo depois das de antes do número dela, em `montarTodas`; o número sobrescrito cola na palavra de antes, como no PDF). A referência cruzada vira o texto dela ("Tabela 2"), ou um campo de referência do Word, se a 6 fizer as do texto assim.
17. **O sistema de notas** (14d-1; desde a 14d-3, também um estilo de notas importado, com o conteúdo pronto do processador): no sistema "notas", a citação chega com `CitacaoMontada.nota` (o número e o conteúdo, com a marca da referência completa preenchida por `pedacosDaNota` e `referenciasDasNotas`, como no PDF) e vira uma nota do Word, numa numeração só com as notas da pessoa; nos títulos e na identificação das ilustrações, a nota sai no lugar, como texto (`textosSemNota`). A obra original em nota é uma nota a mais, logo depois da chamada.
18. **As notas de fim** (14d-2): no fim de cada capítulo ou no fim do trabalho, como no PDF.
19. **O reinício da numeração das notas** (14d-2, ideia 23): a cada capítulo ou a cada página, pela numeração das notas do Word.
20. **As expressões latinas contra as páginas do Word** (14d-2): o Word decide as páginas sozinho, e o Apud não sabe se duas notas ficam na mesma página. **Decidido pelo Francisco em 08/12/2026 (escolha 2, no item 15 do plano):** o Word decide pela página que o paginador `docx/layout` estima; se a pessoa editar no Word e as páginas mudarem, uma expressão pode cair em outra página. A 6a-2 faz.
21. **O typst.ts e o PDF/UA junto do PDF/A** (3n-0 e 6e): o Apud está numa versão de teste do typst.ts (0.8.0-rc4, no `package.json`), e a 0.8 estável ainda não tinha saído em 08/12/2026. Quando sair: trocar os quatro pacotes, refazer a comparação dos PDFs (o método está em `documentos/estado/3n-0.md`) e ver se a `set_pdf_opts` já aceita dois padrões juntos (o PDF/A e o PDF/UA; hoje ela aceita um só: `pdf_standard` é um texto, e "a-2b,ua-1" é recusado). O Apud chega nela por dentro, em `pdfNoPadrao` (src/conversor/padrao-do-pdf.ts); o teste `padrao-do-pdf.test.ts` avisa se uma versão nova mexer nesse caminho.
22. **A página da 3n-1a** (uma regra por linha; o que o PDF faz está em `src/conversor/typst.ts`):
    - **a numeração das linhas:** os "Números de linha" do Word na seção do texto (contínua ou reiniciar a cada página), sem número na Abertura nem nas notas. O Word numera só à esquerda: o lado direito, a etapa 6 decide (por exemplo, o aviso na exportação);
    - **o título da seção no cabeçalho:** um campo STYLEREF do estilo do título de nível 1 no cabeçalho das seções do texto, depois do título curto e de " – " quando os dois estão ligados;
    - **a imagem de fundo:** uma imagem atrás do texto, ancorada no cabeçalho de cada seção em que ela aparece (todas, só a da capa, só as do texto), do tamanho do papel ou da área entre as margens; em frente e verso, cabeçalhos de página par e ímpar; um PDF entra como imagem da primeira página;
    - **as colunas:** a seção do texto com duas colunas e o espaço entre elas; no artigo, a Abertura numa seção contínua de uma coluna antes;
    - **a figura e a tabela nas duas colunas** (`duasColunas`): uma quebra de seção contínua de uma coluna em volta do bloco, ou uma caixa flutuante no alto da página com a largura do texto;
    - **a nota de rodapé dentro da Abertura em largura cheia:** no Word, a nota fica onde está (a volta do PDF, `notasForaDoFlutuante`, não se aplica).
23. **A Abertura da 3n-1b** (uma regra por linha; o que o PDF faz está em `src/conversor/typst.ts`):
    - **a capa e a folha de rosto em PDF:** a primeira página do PDF como imagem do tamanho do papel, numa seção própria sem cabeçalho e sem margens; a contagem como a da folha montada;
    - **a posição da dedicatória e da epígrafe:** em cima, no meio ou embaixo pelo alinhamento vertical da seção (ou espaço antes), e "recuada à direita" pelo recuo esquerdo de metade da largura;
    - **a epígrafe no texto:** parágrafos com o recuo esquerdo de metade da largura e a autoria alinhada à direita, no meio do texto, sem quebra de seção;
    - **a página em branco no texto:** uma quebra de página e uma página vazia; sem o número, uma seção com o cabeçalho vazio (como a ficha); "não contar", só na impressão só de frente, pela numeração da seção seguinte;
    - **a página em branco da Abertura:** entre a capa e a folha de rosto, fora da contagem, como a capa; depois, contada e sem número; com o PDF, como a capa em PDF;
    - **a folha que separa os apêndices e os anexos:** uma seção com a palavra centrada na vertical e na horizontal, fora do sumário (sem o estilo de título que entra no sumário), com o número conforme a regra;
    - **o texto em página nova:** no artigo em ABNT, o texto segue o resumo na mesma página (sem quebra de seção de página nova);
    - **as peças da Univali e do artigo:** o texto da folha de aprovação no lugar da natureza; a área de concentração; a cidade antes da data; o subtítulo na linha de baixo (uma quebra de linha depois dos dois-pontos); a função e a instituição da banca na linha do nome ou na de baixo; as datas de submissão e aprovação, uma por linha; o título em outro idioma (e o resumo sem repeti-lo); a identificação e disponibilidade.
24. **As ilustrações da 3n-2a** (uma regra por linha; o que o PDF faz está em `identificacao`, `src/conversor/typst.ts`):
    - **a identificação embaixo:** a legenda do Word na posição "abaixo", com a fonte logo depois; na tabela longa, a legenda só no fim, e o "(continua)" e o cabeçalho repetido no alto de cada página;
    - **o alinhamento da identificação e o da fonte:** o alinhamento do parágrafo da legenda e o do parágrafo da fonte;
    - **as espécies:** cada espécie do modelo é um rótulo de legenda próprio, com o campo SEQ dela (Fotografia 1, Mapa 1); a espécie que o modelo não tem usa o rótulo da primeira (`numerarIlustracoes`, src/modelos/ilustracoes.ts);
    - **as listas por espécie:** a lista de uma espécie é um "Índice de ilustrações" daquele rótulo (o campo TOC com `\c`); a de todas juntas precisa juntar vários rótulos, e a etapa 6 decide como (um índice por estilo de legenda, por exemplo).
25. **O sumário, o índice, o apêndice e os separadores da 3n-2b** (uma regra por linha; o que o PDF faz está em `src/conversor/typst.ts`):
    - **os separadores:** o travessão (—) e a meia-risca (–) são caracteres e saem como estão (`SINAIS_DOS_SEPARADORES`, `src/modelos/elementos.ts`);
    - **as maiúsculas só no rótulo:** o título do apêndice e do anexo com o estilo do nível 1 sem "todas em maiúsculas", e o rótulo já escrito em maiúsculas;
    - **o sumário:** o destaque de cada nível nos estilos "Sumário 1" a "Sumário 5" e, com "recuadas por nível", o recuo de cada um;
    - **o índice remissivo:** o campo XE em cada ocorrência ("termo:sub" no subcabeçalho; `\t "ver …"` na remissiva "ver"), o campo INDEX com `\e ", "` (o Word junta as páginas seguidas sozinho) e, no índice geral, os assuntos e os nomes separados por `\f`. As entradas vêm de `entradasDoIndice` (`src/documento/indice.ts`), já na ordem palavra por palavra.
26. **O texto da 3n-2c** (uma regra por linha; o que o PDF faz está em `src/conversor/typst.ts`):
    - **o tamanho de cada nível de título:** o tamanho no estilo "Título 1" a "Título 5"; nos níveis 4 e 5 da APA, que correm no parágrafo, o tamanho no pedaço do título; o "só este", como formatação direta no parágrafo do título;
    - **o espaço antes e depois do parágrafo:** o "Espaçamento antes" e "depois" do estilo do parágrafo (o Word já soma os dois entre parágrafos, como o Apud faz); o "só este", como formatação direta. No Typst, o espaço some no alto da página e, ao lado de um bloco que não é parágrafo, vale o maior dos dois; no Word, o espaço antes fica no alto da página (a opção de compatibilidade "suprimir o espaço antes depois de uma quebra de página" faz como o Typst) e soma com o do bloco vizinho: a etapa 6 confere se a diferença aparece;
    - **a sub-lista sob o texto da alínea:** o recuo do nível 2 da lista igual ao recuo do texto do nível 1 (o "recuo deslocado" do marcador de cima).
27. **A forma resolvida** (6a-1a): o conversor do Word lê a forma do modelo de `formaResolvida(modelo, idioma)` (src/forma/index.ts), como o do Typst: as medidas vêm com a unidade do modelo (`Medida`; `emPontos` e `emCm` em src/forma/medidas.ts), a entrelinha é o número do modelo (1, 1,5, 2), os espaços em linhas ou pontos (`espacoEmPontos`), os destaques como `Destaque`. Desde a 6a-1b, também as citações (`citacoes`, com `daCitacao` para o "só esta"), as notas (`notas.daNota`), as listas (`listas.daLista`), as figuras e tabelas (`ilustracoes.doBloco`, que lê o elemento da Figura, da Tabela ou do Quadro), a lista de referências (`referencias`, com `recuoEmCm`) e o que vem depois do texto (`depois`, com `comecaEmPaginaNova`). Desde a 6a-1c, também a Abertura (`abertura`, em src/forma/folhas.ts): a forma de cada peça das folhas em faixas (`abertura.daPeca(peca, folha)`, com o "só esta"; a logo com a largura, a banca e a nota do autor com o rótulo), a posição do Meio, a ficha, a dedicatória e a epígrafe, o resumo e as palavras-chave, o sumário (os destaques por nível, os recuos, a ligação), as listas, a errata e as de siglas e de símbolos. O que sai na Abertura e o texto de cada peça continuam em src/forma/abertura.ts, pecas.ts e afiliacoes.ts. O conversor do Typst não lê mais o modelo (`src/forma/sem-leitura.test.ts`); o do Word segue a mesma regra.
28. **Os blocos que um conversor não sabe escrever** (6a-1a, decisão 33): o Word declara a lista dele (como `BLOCOS_DO_TYPST`, em src/forma/blocos.ts) e um bloco de fora não sai, sem quebrar a exportação. A janela Exportar mostra os avisos de `blocosQueNaoSaem(doc, conhecidos, formato)` na linha do que sai simplificado (`avisosDoFormato`, src/exportar/formatos.ts): **ligada para o PDF e o PDF/A na 6e**; o PDF também os passa por `OpcoesDoConversor.avisar`. **Falta o Word (6a-2):** declarar a lista dele e acrescentar a chamada no formato dele.
29. **A janela Exportar recebe o Word e o Markdown** (6e): o Word (6a-2) e o Markdown (6d) entram na lista `FORMATOS_DE_EXPORTACAO` (src/exportar/formatos.ts), e as linhas do que sai simplificado entram em `avisosDoFormato` (o "(continua)" da tabela longa e a numeração das linhas do lado direito, na 6a-2 e na 6b-1; a aparência e as páginas, no Markdown). `JanelaDeExportar` (src/telas) e `exportar` (src/telas/TelaDoTrabalho.tsx) já tratam um formato por vez; o nome sugerido de cada arquivo está em `nomeDoPdf` e `nomeDoPdfa` (src/arquivos/armazenamento.ts), e o `exportar_pdf` do Rust só serve ao PDF (o Word e o Markdown pedem um comando de gravar com outro filtro de extensão).
30. **O PDF/A com a imagem em PDF no lugar** (6e): a ficha catalográfica ou uma capa que a pessoa trouxe em PDF sai em branco no PDF/A (o Typst não põe um PDF dentro de um PDF/A; `trabalhoParaPdfa`, src/exportar/pdfa.ts), e a janela avisa. Uma melhoria: transformar a primeira página do PDF numa imagem (o pdf.js do Apud já lê PDFs, 5f-4b) e usá-la no lugar do branco. Entra se a pessoa precisar entregar a ficha dentro do PDF/A.

## Polimento (decisão 26; desde a decisão 39, só o acabamento do que já existe)
1. **A janela "o modelo mudou" mostra só a nota da revisão mais nova** (5c-2). Quando o trabalho pula várias revisões, as das intermediárias não aparecem. Ver se falta um "ver as anteriores".
2. **Os endereços da janela "Sobre o Apud" são texto para copiar** (5a). Para abrir o navegador, o Tauri precisaria do plugin "opener", que o programa não tem.
3. **Só um nível de pastas**, como a decisão 14 pedia (4b). A lista geral mostra só os trabalhos fora das pastas. Ver no uso se faz falta mais de um nível.
4. **No Editor de modelo, o aviso de norma no alto do painel e o da linha repetem a mesma frase** (4b-6a). Ver se fica só um.
5. **O painel da página tem cinco seções numa coluna só** (3k-2). Se ficar comprido, a revisão de usabilidade julga se a página merece um lugar próprio, como a "Configuração da página" do Word.
6. **A barra da tabela tem muitos controles** (3l-2). Abaixo de 1180 px, os botões ficam só com o ícone; a 1000 px, ela cabe em duas linhas. Ver se parte dela vai para um menu "⋯" (por exemplo, "Fio embaixo" e "Primeira linha é o cabeçalho").
7. **Do jeito de escrever** (3m-2 e 3m-3), para a revisão de usabilidade julgar:
   - o aviso das exceções flutua no pé da tela, por cima do texto, e some em 10 s;
   - Ctrl+Shift+Enter no meio de um parágrafo o divide em dois, com o Espaço entre os pedaços;
   - numa célula de tabela, o menu de estilo fica desabilitado mostrando "Parágrafo";
   - a faixa "No PDF: …" da barra fica cortada a 1000 px quando o nome do estilo é longo;
   - o Enter no fim de uma citação ou de um título com texto cria um parágrafo novo, que pode deixar uma linha vazia antes do parágrafo de baixo (o Alt+Enter vai direto a ele).
8. **Da marca** (0d): duas abelhas pequenas ao mesmo tempo, quando a Prévia atualiza durante a exportação do PDF (a regra "uma em movimento por vez" não é imposta pelo código).
9. **A miniatura da primeira página do PDF pronto** da capa, da folha de rosto e da página em branco (3n-4b; hoje, o ícone "PDF" e o nome do arquivo): o Apud só lê texto de PDF (`src/pdf/leitor.ts`); desenhar a página pede uma espera nova (um dos dois carregandos, na lista de `src/marca/abelha.test.ts`) e um canvas.

## Depois da V2
1. **O modelo de MLA** (3k-1b e 5d-3):
   - a ordem das peças da página de título é fixa (`ORDEM_DA_PAGINA_DE_TITULO`, src/forma/pecas.ts), com o título primeiro. O MLA pede nome, professor, disciplina e data, à esquerda, e o título depois. O modelo vai precisar que a ordem venha dele, e o "espaço antes" do título em zero;
   - o título curto na chamada como jeito de separar o mesmo autor e ano.
2. **O BibTeX clássico** (o do abnTeX2), além do BibLaTeX, se fizer falta (5f-2b).
3. **A versão do Mac** (0d): a animação "o favo vira página" usa a propriedade `d` do CSS, que o WebKit não anima. Refazer o mesmo movimento por código (ou por SMIL).
4. **Na abertura ao público** (0d): as peças de fora do app (o site com a colmeia sendo escrita, posts, capa de apresentação e adesivos).
5. **Ler o texto de um PDF escaneado (só imagem)** (OCR; 5f-5a): hoje o Apud diz que não achou texto e abre a busca por título.
6. **Ler o PDF direto do endereço colado** (5f-5b): hoje a mensagem pede para baixar o PDF e arrastar para a gaveta (o leitor de Rust devolve só texto). Guardar o PDF junto da obra também fica para depois.
7. **Páginas que só mostram os dados depois de rodar scripts** (5f-5b): o leitor de Rust não executa JavaScript; a página chega sem dados e a mensagem oferece "Adicionar à mão".
8. **O redesenho e a revisão completa (decisão 39, 07/12/2026)** (plano, "O redesenho e a revisão completa"): depois da V2, uma revisão completa do código e da UI/UX, com o sistema de design como primeiro passo (a escala das letras e dos espaçamentos, os componentes e a documentação), sobre as variáveis de medida da 0e. Entram nele:
   - **o que a 0e deixou escrito à mão, de propósito:** os valores acima de 28 px (medidas de uma peça só: larguras, recuos), os tamanhos em `em` e `rem` (0,72em, 0,85em, 0,9rem e 0,95em de letra; 0,5em e outros de espaço), os `vh`, o 1,5 px do canto do desenho da abelha, as alturas de linha, os pesos da letra e as bordas de 1 px. O redesenho decide sobre eles;
   - **a escala:** os valores quase iguais (11, 11,5 e 12 px; 12, 12,5 e 13 px de letra; os 20 espaçamentos de 1 a 28 px) viram uma escala curta, e os nomes das variáveis (que hoje trazem o valor em px) mudam junto;
   - **a citação mais quieta no texto** (só a cor do acento, com o fundo ao passar o mouse ou ao selecionar; iA Writer e Bear);
   - **a coluna de texto de 62 a 68 caracteres e o tema opcional "papel"** (branco quente; muda cor e tipografia aprovadas em 23/11/2026: só com o aval do Francisco, depois de ver lado a lado);
   - **o voo da abelha da citação à lista de referências** (decisão 36; escolha do Francisco, 02/12/2026). A lista como texto no editor já existe desde a 5d-2; falta o movimento, e o Francisco ainda decide se ele funciona;
   - **o progresso das seções em células do favo** (ideia do kit da marca);
   - **o protótipo ainda tem o logo, o ícone e as animações antigos.** Atualizar só se o Francisco quiser.
9. **Ideias novas que saíram do Polimento (decisão 39, 07/12/2026)** (plano, "Ideias novas que saíram do Polimento"):
   - **"ir até a citação" não existe** (14c): nem a gaveta nem o cartão da obra levam à citação. Quando existir, a citação de uma nota de rodapé leva ao número da nota e abre a janela dela (escolha do Francisco, 07/12/2026);
   - **escrever a nota de rodapé no pé da página, dentro do editor** (pedido na 14c), em vez da janela da nota;
   - **a prévia ao vivo das regras** (ideia 28, do Mettzer);
   - **as escolhas prontas como atalho** (ideia 10);
   - **a miniatura de verdade dos modelos** (ideia 13), feita pelo Typst e guardada por revisão;
   - **clicar na Prévia leva ao trecho no editor** (ideia 39, do Typst app);
   - **a paleta de comandos Ctrl+K.**

## Sem parte ainda: decidir com o Francisco
1. **A tabela longa no pé da página pode não se acertar** (3l-1). Quando só a primeira linha cabe no fim da página, o "(continua)" aumenta o cabeçalho, a tabela pula de página, o "(continua)" some, e ela volta. O Typst desiste depois de 5 tentativas ("layout did not converge"), e a tabela sai repetindo o título sem o "(continua)". A correção muda o PDF das tabelas de hoje. Na 3m, o Francisco preferiu deixar fora; a recomendação do Claude é uma parte curta própria, no Opus.
2. **A parte seguinte da tabela longa sem larguras escolhidas fica encostada à esquerda** nas páginas seguintes (3l-1): o `align` do Typst não alinha os pedaços de um bloco que passa de página. Corrigir muda o PDF das tabelas longas de hoje. Continua igual no Typst 0.15 (3n-0).
3. **Um teste de fumaça que abre a TelaDoTrabalho inteira** (5f-3b), por exemplo no jsdom. Nenhum teste a desenha inteira, e foi assim que o travamento de abrir o trabalho passou no main sem ninguém ver.
4. **As escolhas do trabalho são guardadas pelo nome do modelo** (`Trabalho.ajustes[nome]`; 4a-2). Desde a 4a-4, renomear o modelo leva as escolhas para o nome novo. Mudar a chave para o código do modelo continua sendo uma opção; ela muda o .apud, então é Opus.
5. **O capítulo de um livro sem autor nem organizador entrar pelo título**, sem negrito ("In: TÍTULO do livro"), como o verbete já entra (NBR 6023:2025; 5f-1b-1). Não mudou na 5f-1b-1, para os PDFs de antes saírem iguais.
6. **O idioma da obra e as maiúsculas dos títulos em inglês na APA** (decisão 10; 5f-1a), quando houver tela para o idioma.
7. **As pontas da 5e-3:** a conta dos campos usados quando a norma troca com o formulário aberto; o cartão da citação pelo teclado (5e).
8. **Da biblioteca** (5e): juntar obras repetidas e completar enquanto digita ficaram de fora (as obras parecidas dos trabalhos de antes ficam duas na biblioteca). Também não há lixeira nem desfazer do "Apagar" (a confirmação é a segurança).
9. **A cada versão do Apud, gerar de novo o catálogo de estilos do Zotero** (4b-4): `npm run catalogo -- <clone de citation-style-language/styles>` (o clone raso basta). Hoje ele é uma fotografia do commit aa3089d8 (01/12/2026).
10. **O Plano do projeto** (o artefato) pode ganhar uma linha com o motor escolhido (citeproc-js pela CPAL) e o resultado das provas, se o Francisco quiser.
11. **O título curto trazido de fora chega aos estilos importados** (achado na 5g-3). Um `title-short` que veio do Zotero, do BibTeX ou do RIS fica no `semForma` e vai ao processador dos estilos importados (`paraCslJson`, src/citacoes/csl-json.ts), que pode usá-lo na citação curta. O comentário do `semForma` (src/documento/referencias.ts) diz que ele nunca chega aos estilos. Os estilos do Apud não o usam. Decidir se ele fica de fora do processador (muda o PDF de quem trouxe obras assim num estilo importado) ou se o comentário muda.
12. **Reconhecer a lei escrita à mão na forma da APA** (5g-3): "(Lei nº 13.840, 2019)" e "Lei nº 13.840 (2019)". O reconhecimento não sabe o modelo do trabalho (ele recebe só as obras), e reconhecer essa forma num trabalho em ABNT faria o Tab trocar o texto por outra coisa. Ficou de fora; para fazer, o reconhecimento precisa saber se o modelo cita a lei pelo título (`entraPeloTitulo`, src/citacoes/motor.ts) e ser refeito quando o modelo troca.
13. **O idioma do trabalho e as palavras traduzidas** (3n-3a):
   - o idioma do documento vai no `w:lang` dos estilos (o do texto e o dos resumos, que têm idioma próprio), para a revisão ortográfica do Word seguir o idioma; o código está em `idiomaDoApud(doc.dados.idioma)` (src/modelos/idiomas.ts), com o código do CSL ("en-US") e o do Typst ("en");
   - as palavras do modelo saem traduzidas pelo mesmo `modeloNoIdioma(modelo, idioma)` que o conversor usa na entrada: o Word chama a mesma função e recebe "Contents", "Figure", "Source:";
   - as citações e a lista já chegam traduzidas do processador (o estilo no idioma, `normaDoTrabalho(…, idioma)`);
   - o trecho em outro idioma (3n-3b) ganha o `w:lang` só no pedaço dele: o idioma está no `idioma` do trecho (`TrechoDeTexto`), e o código, em `idiomaDoApud`. Os vizinhos do mesmo idioma podem sair num pedaço só, como no Typst (`comOsIdiomas`, src/conversor/typst.ts).

## Ver no uso (limites conhecidos; só mudam se incomodarem)
- **Da 6e:**
  - **o nível do PDF/A (2b) não foi conferido na página do repositório de ninguém:** os sites da UFPA, da UFU e da UFMG não abrem da sessão. O 2b é o que o Typst recomenda e o veraPDF valida; se o repositório da faculdade pedir outro (o 1b, por exemplo, que o Word e o LibreOffice geram), são duas linhas: `PADRAO_DO_PDFA` (src/conversor/padrao-do-pdf.ts) e o perfil do veraPDF em `scripts/pdfa.ts`. Vale perguntar à biblioteca da faculdade qual nível ela aceita;
  - o PDF/A também leva o título dos Dados e os autores nas propriedades do arquivo; o PDF comum segue com o nome do trabalho só. Se o Francisco preferir os autores no PDF comum, é a mesma função (`propriedadesDoPdf`, src/conversor/typst.ts).
- **Da 3n-4d:**
  - a marca do trecho em outro idioma não tem botão na barra de ferramentas (o menu Inserir e o Alt+L bastam; entra se fizer falta);
  - a janelinha do idioma aplica na hora, sem OK: se o clique cair no idioma errado, troca-se com o Alt+L de novo.
- **Da 3n-3b:**
  - a revisão ortográfica do editor segue o `lang` do trecho só se o Windows tiver o dicionário do idioma;
  - colar um texto de fora não traz o idioma dele (escolha desta parte): a pessoa marca o trecho depois.
- **Da 3n-3a:**
  - num trabalho em inglês na APA, o citeproc-js põe em maiúsculas cada palavra dos títulos em português ("Jornal Do Litoral"), porque acha que a obra também é inglesa. Liga-se ao item 6 de "Sem parte ainda" (o idioma da obra, que o citeproc-js respeita), ainda aberto;
  - a ordem alfabética da lista e do índice continua pela regra do português, em qualquer idioma;
  - o tipo de trabalho e o grau de uma tese, escritos pela pessoa, ficam como ela escreveu;
  - as palavras que um modelo da pessoa inventou ("Lista de quadros e tabelas") ficam em português até ela escrever a tradução na tabela do idioma;
  - os avisos e as mensagens do Apud continuam em português: são da interface, e não do trabalho.
- **Da 3n-2c:**
  - o espaço antes do parágrafo some no alto da página (o Word, por padrão, o mantém); ao lado de um bloco que não é parágrafo (um título, uma citação longa, uma figura), vale o maior dos dois espaços, e não a soma;
  - um `.apudmodelo` antigo que escreve o espaço do Texto e vem de outro modelo da pessoa que não veio junto: a citação longa e as palavras-chave ficam como estão (não dá para saber se elas herdavam o espaço); o parágrafo fica sem espaço, como antes;
  - na ABNT, um título com tamanho diferente do texto mostra "fora da norma": a regra do tamanho é fixa na ABNT (NBR 14724:2024, 12 pt).
- **Da 3n-2b:**
  - o índice não põe o "(continuação)" quando os subcabeçalhos de um termo passam para a página seguinte, nem as letras ou as entradas no alto da página: a NBR 6034:2004 diz que os dois são opcionais ("pode");
  - o índice mostra a página, e não o número da seção no lugar dela (a NBR 6034 aceita os dois);
  - um termo marcado no cabeçalho de uma tabela que se repete conta a página de cada repetição;
  - o Apud não confere o artigo no começo do termo nem o singular e o plural (decisão 11): a forma é a que a pessoa escreve.
- **Da 3n-4c-2 (o índice remissivo nas telas):**
  - a linha do índice no texto diz "Índice: assuntos e nomes · 2 remissivas", e não o título que o modelo dá ao índice (o da Estrutura já é o do modelo); mostrar o título pede uma visão própria do bloco;
  - a marca do termo só vale num trecho de um parágrafo (uma seleção que atravessa dois parágrafos é recusada, com o motivo); e não vale no termo do glossário, na epígrafe e na identificação, na fonte e na nota das ilustrações (o arquivo ou o índice não leem esses textos); na definição do glossário e nas notas de rodapé vale;
  - a marca não tem botão na barra de ferramentas: só o menu Inserir › "Marcar no índice…" e o Alt+I (que só vale com o cursor no texto);
  - as sugestões da janela das remissivas são os termos já marcados (a forma, ou o próprio texto); um termo que não existe no texto também pode ser escrito, e o índice o monta com o que as remissivas dizem;
  - um índice posto logo depois de um apêndice conta, para a Estrutura e para a numeração dos títulos, como parte dele até o próximo divisor, a lista de referências ou o glossário (como um parágrafo ali dentro).
- **Da 3n-4c-1:**
  - o ⚙ da epígrafe no texto: o recuo e o tamanho dela vêm da regra da epígrafe da Abertura (Editor de modelo); falta um ⚙ no bloco do texto, se fizer falta;
  - a "folha que separa" escolhida por apêndice: a chave do ⚙ vale para todos os apêndices (ou todos os anexos), porque a regra não tem "só este"; o mesmo vale para as "maiúsculas" do apêndice e do anexo;
  - o ⚙ do Sumário (Entradas) vale para o sumário do trabalho todo; na ABNT, ele mostra o aviso de que a regra é fixa na norma, como em qualquer outra regra fixa;
  - o "Chamar de" da figura continua sendo um seletor com todas as espécies do modelo (doze na ABNT): com poucas opções, botões; com doze, a lista nativa tem teclado e leitor de tela.
- **Da 3n-4b:**
  - a alça de arrastar a página em branco da Abertura mostra um traço onde ela vai cair, mas não rola a tela sozinha: numa Abertura comprida, arrastar de longe pede soltar e arrastar de novo (as setas e o ⚙ movem um lugar por vez);
  - na epígrafe do texto, a frase se escreve num parágrafo só (Enter vai para a autoria); uma epígrafe de um trabalho antigo com vários parágrafos mostra todos, e eles se editam, mas não dá para abrir outro com Enter;
  - as linhas da Univali no ⚙ das peças (subtítulo, cidade antes da data, função e instituição da banca) mudam o modelo todo; para uma peça só, a pessoa usa o texto "escrito diferente só aqui".
- **Da 3n-1b:**
  - o PDF pronto da capa, da folha de rosto e da página em branco ocupa a página inteira; um PDF de outro tamanho (Carta num trabalho A4) entra inteiro, sem esticar, e sobra uma faixa branca num dos lados;
  - a folha que separa sai só antes do primeiro apêndice e do primeiro anexo; um trabalho que quer uma folha antes de cada um usa a página em branco com um PDF;
  - o título em outro idioma vem dos resumos em outro idioma: sem um resumo em outro idioma, a peça não mostra nada.
- **Da 3n-1a:**
  - a figura e a tabela nas duas colunas são blocos flutuantes: o Typst as põe no alto ou no pé da página onde couberem, que pode ser a seguinte. Uma tabela nas duas colunas precisa caber numa página (um bloco flutuante não se parte);
  - numa coluna estreita, a citação longa (recuo de 4 cm na ABNT) fica com pouco espaço; a pessoa pode ajustar o recuo no modelo;
  - com o título curto e o título da seção ligados, um título de capítulo comprido pode passar da linha do cabeçalho.
- **Da 5g-3:**
  - o número só acha os tipos da tabela de src/citacoes/pelo-numero.ts (lei, lei complementar, decreto, decreto-lei, medida provisória, emenda constitucional, súmula, súmula vinculante, RE, REsp, HC, MS, ADI, ADPF e NBR), e a Constituição pela palavra. Uma portaria ou uma resolução escrita antes da chamada não desempata;
  - a frase termina num ".", "!" ou "?" seguido de maiúscula, menos depois das abreviaturas mais comuns ("art.", "n.", "Rel.", "Min.", "et al.", uma inicial). Uma abreviatura fora da lista, seguida de maiúscula, corta a frase, e a lei escrita antes dela não desempata;
  - com uma obra só para a chamada, o reconhecimento é o de antes: a lei escrita na frase não é conferida;
  - a chamada escrita à mão passou a aceitar a jurisdição e a sigla do autor ("(Brasil, 2006)" na decisão do Supremo, "(ABNT, 2018)"), como o Apud a escreve. Antes, só o nome da instituição.
- **Da 5g-2:**
  - na pergunta "o modelo mudou" de um trabalho em APA, o valor de antes da regra "referências, entidade subordinada" aparece como "o nome inteiro em maiúsculas" (o nome do valor vem da ABNT; a APA nunca pôs em maiúsculas);
  - na janela de citar, o resumo da seção "Citação direta e autor no texto" mostra o nome da forma guardada ("nome completo", "nome do cadastro"), e não o nome do botão.
- **O formulário guarda o que não mostra** quando o tipo não muda (5f-1a): o DOI (já aparece escrito no alto), o `semForma` (o que o CSL-JSON, o BibTeX e o RIS trouxeram sem lugar no Apud) e o que veio do Zotero e o tipo não usa. De propósito: a obra volta igual ao levar. Desde a 5f-4a, todo dado de descrição (ISBN, idioma, coleção…) e todo papel que a obra traz aparecem na tela, de qualquer tipo, para a pessoa poder apagar.
- **Os dados que só o Apud guarda** voltam da cópia mesmo quando a obra foi editada no Zotero. A exceção são os que ficam dentro dos nomes: o nome conhecido e as partes da instituição só voltam com a cópia inteira; na jurisprudência, a jurisdição volta pelo tribunal (5f-2a).
- **Um modelo de baixo que já tem um problema impede apagar o de cima**, com o motivo (PR #104). Se acontecer, dá para soltar pela soma das camadas, sem a conferência pelo resultado.
- **Da 5d:**
  - depois de "Guardar" o texto à mão de uma referência, a janelinha fica aberta e fecha com Esc ou clicando fora;
  - o texto à mão da referência guarda só itálico, negrito e endereço: o versalete e o sobrescrito do texto montado se perdem;
  - os avisos "capítulo sem lista" são um por capítulo, e a faixa fica alta quando são muitos (o "Inserir as listas que faltam" resolve de uma vez). Se incomodar, juntar numa frase só; os testes de `avisosDoTexto` esperam o começo da frase;
  - o "@" só entende o texto livre "depois" (`@silva 15, grifos no original`); o "antes" fica na janelinha da citação;
  - num estilo importado, o "Automático: …" da citação e o da referência vêm do processador. A conferência com o estilo de uma revista de verdade fica para o uso;
  - as consultadas saem numa lista separada na ABNT e na APA. Se uma faculdade pedir juntas, é a escolha "Obras consultadas: junto das referências";
  - a ordem "alfabética" segue o texto como ele sai, e "pelo ano" usa só o ano. A referência escrita à mão entra no lugar pelo próprio texto só numa lista que segue o texto.
- **Da 5c:**
  - num estilo importado, as formas "nome completo" e "só o ano" valem; a conferência com um estilo de revista fica para o uso;
  - num trabalho antigo, as Escolhas do autor só mostram "Autores diferentes com o mesmo sobrenome" depois que a pessoa aceita "o modelo mudou";
  - num estilo importado, a sigla "apresentar na primeira citação" não vale; a lista do estilo leva o nome inteiro, com a jurisdição antes;
  - a lei publicada dentro de outra obra, na APA, sai como antes (pelo título e o ano).
- **Num estilo importado, o que o CSL não sabe dizer sai como o estilo faz** (4a-3; decisão 17): na APA do Zotero, o "&" também na narrativa ("Dias & Lopes (2025)") e o título inteiro da lei. A saída é a edição à mão ou uma mudança por cima nova.
- **Da 4b:**
  - o arrastar de trabalhos para as pastas usa o DnD do HTML5. Se no Windows não pegar mesmo com `dragDropEnabled: false`, o ⋯ › "Mover para…" faz o mesmo;
  - o nome "Modelos" é reservado (a pasta dos modelos), e pastas com ponto no começo não aparecem;
  - "Agora não" na janela "o modelo mudou" não registra recusa: a faixa volta a cada abertura até a pessoa decidir;
  - a entrelinha (1 | 1,5 | 2) só tem os três botões, sem "Personalizar…". O recuo da primeira linha: "Sim" só acende quando o recuo é o do Texto;
  - "Tirar a logo" só aparece quando a logo é do próprio modelo (uma herdada não tem como sair num modelo de baixo);
  - um trabalho arrumado à mão antes da 4b-6c e nunca salvo de novo, cujo modelo troque a logo, mostra "Logo não encontrada no arquivo". Basta abrir e salvar o trabalho antes de trocar a logo;
  - o texto do exemplo do Editor de modelo não é salvo, nem os dados da instituição escritos nele (o lugar deles é "Instituição e logo").
- **Na lista de afiliações, o número da tela é o lugar na lista**, e o do PDF segue a ordem dos autores (3k-2). Se confundir, a lista pode se pôr sozinha na ordem do PDF.
- **Das expressões latinas, da numeração e do lugar das notas (14d-2):**
  - o editor não sabe a página: o cartão, o rótulo e a conferência mostram a latina e a forma de outra página, e só a Prévia e o PDF mostram a que vale;
  - com a numeração a cada página, o editor mostra o número contínuo;
  - as citações dentro de uma nota da pessoa contam para o op. cit. e o loc. cit., mas não ganham latina;
  - com as notas no fim de cada capítulo, as notas de um elemento antes do texto (o Resumo) saem no fim do primeiro capítulo; com as notas no fim do trabalho, as de um apêndice saem num segundo bloco "Notas", no fim.
- **Dos estilos de notas importados (14d-3):**
  - o "Ibid." do estilo não confere a página (quem decide é o estilo, e o processador não sabe as páginas);
  - com a numeração a cada capítulo, o estilo não sabe dos capítulos: a primeira nota de uma obra no capítulo seguinte sai como vez seguinte;
  - o nome na narrativa segue as regras do modelo ("Lima, Costa e Reis" no texto e "Lima et al." na nota do Chicago);
  - a obra fora da lista sai na nota no autor e data do Apud ("Garcia, 2015, p. 7").
- **Do sistema de notas (14d-1):**
  - sem um bloco da lista no texto, o editor mostra a nota na forma curta (o processador só monta a lista quando há bloco); o PDF sai certo;
  - na referência de um capítulo, a página da citação vem depois das páginas do capítulo: "… p. 9-30. p. 12." (a referência inteira, depois o localizador, como a norma pede);
  - a obra original de um apud escrita à mão ("Freud, 1915") fica na nota como a pessoa escreveu; só a original cadastrada sai em maiúsculas.

## A conferir no Windows pelo Francisco
O que só dá para testar no instalador. **Se você já conferiu algum, diga, e ele vai para as resolvidas.**
0. **O gancho do PR** (documentos/estado/gancho-antes-do-pr.md), no Claude Code do computador: `/hooks` mostra o gancho em `PreToolUse`; um PR pedido sem o `npm run conferir-tudo` é barrado com a frase "rode npm run conferir-tudo antes de abrir o PR"; e o `conferir-tudo` inteiro grava a marca no Windows.
1. **Um trabalho de antes abre e sai igual.** Abrir um trabalho seu em ABNT e um em APA, de antes da 5f: abrem (em APA, "o modelo mudou" pode perguntar a "data da obra original"; aceitar ou recusar não muda o PDF), a Prévia e o PDF saem iguais, e, depois de salvar, abrem de novo. Isso confere de uma vez a conversão de todas as versões (5f-3a, 5f-1b, 5f-1a, 5d, 5c, 5a-3, 4a).
2. **A biblioteca** (5f-1a, 5f-1b e 5e-5):
   - cadastrar uma obra na gaveta e no Painel; depois de fechar e abrir o Apud, a biblioteca abre;
   - Painel › Biblioteca: as obras dos seus trabalhos aparecem, a busca acha por autor e "usada em" mostra os trabalhos;
   - editar uma obra e abrir um trabalho que a usa: a faixa "as obras mudaram" aparece;
   - cadastrar uma obra nova (à mão e pelo DOI), vê-la na aba Biblioteca da gaveta de um trabalho e usá-la;
   - apagar: uma obra em uso tem o botão desligado e diz em que trabalho; uma nova, que nenhum trabalho usa, apaga depois da confirmação;
   - "Fonte da obra…" numa figura e numa tabela: escolher a obra, a página e "Adaptado de"; a fonte aparece no editor e na Prévia; Ctrl+Z tira a citação.
3. **O bloco "Referência da obra"** (5f-3b): inserir pelo Inserir e pelo "/", trocar a obra, "também na lista", escrever à mão, e apagar uma obra que está num bloco (a gaveta avisa).
4. **O colar dentro de tabela** (PR #105): colar numa célula um texto com Tab (por exemplo, um item numerado do Word) entra inteiro na célula do cursor; colar um trecho de planilha ou de tabela do Word continua preenchendo várias células.
5. **Apagar um modelo de base** (PR #104):
   - apagar "Revista Psicologia Política": a janela diz que "[APA] Revista Psicologia Política" passa a valer sozinho; o cartão dele diz "vem de APA 7", e o PDF sai igual;
   - abrir no Editor de modelo um modelo seu feito a partir do Em branco: os valores aparecem e mudam;
   - "Novo modelo…" › "Criar e editar" abre o editor; "Só criar" fica na galeria.
6. **Citações e referências à mão** (5d):
   - a lista aparece como texto no bloco "Lista de referências", igual à do PDF; clicar numa referência, escrever à mão, exportar o PDF e "Voltar ao automático";
   - "Listas: ao fim de cada capítulo" e "Inserir as listas que faltam" (uma lista por capítulo no PDF, sem página nova e fora do sumário);
   - na gaveta, "adicionar nas referências" e "marcar como consultada" e as duas no PDF;
   - "+ texto antes e depois", "Escrever à mão…" e "Voltar ao automático" na citação; `@nome 15, grifos no original`; no apud, "Ou escolha uma obra cadastrada";
   - a ordem: uma referência à mão com outro sobrenome vai para o lugar pelo texto, se move com os botões e com Alt+↑ e Alt+↓, e "Voltar ao lugar automático"; no painel, "Ordem: pelo ano" e "alfabética".
7. **As formas do autor e o formulário** (5c):
   - as quatro formas na janelinha da citação, a mesma forma depois de editar na janela de citar, e `-@` com um nome;
   - o formulário com o "+" (nome conhecido, sigla, jurisdição, nome abreviado da revista, repositório da tese, lei dentro de outra obra) e a lista na Prévia;
   - Escolhas do autor na ABNT: "Sobrenome entre parênteses" nas duas formas;
   - Painel › Lista de referências: fonte, tamanho e alinhamento no PDF;
   - um modelo seu (`.apudmodelo`) continua na página Modelos e funciona.
8. **As telas dos modelos** (4b):
   - Editor de modelo: "Instituição e logo" › "Escolher a imagem…" (com uma foto grande), "Pôr a logo no Topo da capa", arrastar uma peça da capa, salvar como modelo novo e criar um trabalho com ele; trocar a logo do modelo e ver que o trabalho fica com a antiga até aceitar "o modelo mudou";
   - criar, duplicar, renomear e apagar um modelo; "Salvar como modelo"; renomear e reabrir o trabalho;
   - criar uma pasta e vê-la em Documentos\Apud; "Mover para…"; **arrastar um trabalho até a pasta com o mouse real**; abrir, salvar e voltar para a mesma pasta; "Desfazer a pasta";
   - "Mandar…" e "Importar…" (as janelas do Windows); **arrastar um `.apudmodelo` do Explorador para a página Modelos** e soltar um arquivo fora dela (o Apud não pode sumir); o selo "Modelo novo", a faixa e a janela "o modelo mudou";
   - D · Ano e página › "Ano: não mostrar"; G › "Trocar o estilo…" com uma revista do catálogo;
   - "Editar o modelo" da APA: mudar o recuo da citação longa, "Salvar como modelo novo…", "Salvar modelo" e "o modelo mudou" num trabalho;
   - o ⚙ de uma citação longa: "Personalizar…" no recuo (3,5) e no espaço ("6 pt" e "1,5 linha"); um Espaço (Ctrl+Shift+Enter) com ½ e "Outro…"; o PDF com os valores;
   - o tamanho do instalador (cerca de 3 MB a mais pelo catálogo); "Novo modelo…" › "O da revista" (a busca responde e escolher funciona); "Importar um arquivo .csl…"; um trabalho com o estilo da revista e o PDF.
9. **O crédito do citeproc-js e a lista** (5a): o crédito ao abrir o Apud, a janela "Sobre o Apud", a lista na Prévia em ABNT e em APA (na APA, a segunda linha de cada referência recuada 1,27 cm) e o PDF exportado.
10. **A pasta dos modelos** (4a-2): depois de abrir o Apud, a pasta Documentos\Apud\Modelos existe.
11. **A marca no WebView2** (0d): "o favo vira página" ao passar o mouse no logotipo e no símbolo; o favo se escrevendo na Prévia e no "Montando o PDF…"; o ponto do "Salvo"; com "reduzir movimento" ligado no Windows, tudo parado e pronto.
12. **O teclado** (3m-1 e 3m-3): o Ctrl+Shift+Enter do Espaço (o Ctrl+Shift pode trocar o idioma), o Shift+Enter dentro da citação longa e do item de lista, o Alt+Enter e o Enter que sai da lista.
13. **As tabelas** (3l-2): arrastar a divisa entre as colunas com o mouse de verdade (o cursor de redimensionar e o balão com os números).
14. **A página e as afiliações** (3k-1a e 3k-2):
    - os números sobrescritos ("¹˒²") e as marcas \*, † e ‡ na prévia "Como sai" e na nota de rodapé, com as fontes do Windows;
    - num trabalho ABNT, "Várias afiliações…" com dois autores de afiliações diferentes, e a nota no PDF;
    - Modelo › Página e numeração…: frente e verso e papel Carta, na Prévia;
    - o "Figura 1.1" na referência cruzada do editor, com "Ilustrações › numeração: por capítulo".
15. **A Abertura** (3j-2): digitar muito rápido logo depois do Enter numa célula de texto da errata ou das listas; o seletor de data no idioma do Windows; arrastar as peças da folha de aprovação com o mouse real.
16. **A leitura do PDF no programa instalado** (5f-5a; o Francisco já conferiu em 06/12/2026 e achou o defeito do Cancelar, corrigido na 5f-5b): resta conferir os casos que ele não citou, um PDF escaneado, um com senha e a janela "Abrir" com vários .pdf.
17. **A busca por endereço e pelo Rust** (5f-5b; o passo a passo está em `documentos/estado/5f-5b.md`): ISBN brasileiro e estrangeiro (BrasilAPI e Open Library), um DOI (Crossref), o endereço de um artigo da SciELO, de um de revista OJS e de uma notícia, no campo da gaveta e no "@"; uma página sem dados; o mesmo endereço duas vezes; o Cancelar; e que o instalador instala e abre sem reclamação do antivírus. **Se a BrasilAPI ou a Open Library ainda recusarem, a correção vira a parte seguinte.**
18. **A troca ABNT ↔ APA com um trabalho seu** (5g-1; o passo a passo está em `documentos/estado/5g-1.md`): trocar para a APA e de volta, o PDF de antes e o de depois iguais, e o "[ênfase adicionada]" na citação narrativa com o destaque seu.
19. **Achar a lei pelo número** (5g-3; o passo a passo está em `documentos/estado/5g-3.md`), num trabalho com duas leis do mesmo ano: "@lei" e o número sem ponto, com Enter; a frase com o nome de uma das leis e "(Brasil, ano)" no fim, só a chamada sublinhada, o Tab e a letra do ano certa no PDF; a mesma frase com uma lei não cadastrada, sem sublinhado.
20. **O numérico** (14a-1 e 14a-2; o passo a passo está em `documentos/estado/14a-1.md` e `documentos/estado/14a-2.md`): um trabalho seu em ABNT no numérico, pelas Escolhas do autor, nas três formas, arrastar um parágrafo e o aviso das notas; o TCC de referência em Vancouver (`testes/artigos/tcc-saude-vancouver/`), com o PDF e o arrastar; e o editor sem travar ao escrever num trabalho grande em Vancouver.
21. **A citação dentro da nota de rodapé** (14c; o passo a passo está em `documentos/estado/14c.md`): o "@", o "(Sobrenome, ano)" com o Tab e o "#" numa nota; "Numérico (ABNT)" e a volta; uma obra citada só na nota aparece na lista.
22. **O sistema de notas** (14d-1; o passo a passo está em `documentos/estado/14d-1.md`): "Notas (ABNT)" em "Como citar"; a primeira nota com a referência completa e a segunda na forma curta; uma nota sua no meio, numa numeração só; a lista no fim; e a volta a "Autor e data (ABNT)" com o PDF igual.
23. **As expressões latinas, a numeração e o lugar das notas** (14d-2; o passo a passo está em `documentos/estado/14d-2.md`): o Ibid. na mesma página e a forma curta depois da quebra, o op. cit. e o loc. cit., o cartão com as duas formas; a numeração por capítulo no editor e no PDF; as notas no fim de cada capítulo e no fim do trabalho, com o sumário.
24. **Um estilo de notas de uma revista** (14d-3; o passo a passo está em `documentos/estado/14d-3.md`): o Chicago de notas pelo "Novo modelo…", as notas numeradas numa numeração só com as suas, a primeira completa e a segunda curta, o cartão, o PDF e a volta à ABNT.
25. **O Typst 0.15** (3n-0; o passo a passo está em `documentos/estado/3n-0.md`): dois trabalhos seus (o artigo em APA e um em ABNT) com a Prévia acompanhando a escrita; o PDF de um deles comparado com um exportado antes da atualização, igual ou só com as duas diferenças explicadas (o sumário e as listas com as linhas mais juntas; a quebra de linha depois de uma aspa antes da chamada).
26. **A página da 3n-1a** (o passo a passo está em `documentos/estado/3n-1a.md`): a numeração das linhas pelo Painel, nas duas contagens e nos dois lados; o título da seção no cabeçalho; o papel timbrado pelo Editor de modelo (Instituição e logo › Imagem de fundo) nos três lugares e "dentro das margens"; o artigo em duas colunas de `testes/exemplos/`; e a ficha catalográfica em frente e verso, com número ímpar nas páginas da frente.
27. **A Abertura da 3n-1b** (o passo a passo está em `documentos/estado/3n-1b.md`): o trabalho de exemplo de `testes/exemplos/abertura-por-dentro.apud` (a capa em PDF, a página em branco entre a capa e a folha de rosto, a epígrafe e a página em branco no texto); o PDF pronto na folha de rosto, posto e tirado; a posição da dedicatória; a folha "APÊNDICES" e a "ANEXOS" sem número; a folha de aprovação como a da Univali; e o artigo em ABNT com o texto logo depois do resumo.
28. **As telas da 3n-4b** (o passo a passo está em `documentos/estado/3n-4b.md`): o Fundo da página no Editor de modelo (a imagem escolhida liga "todas as páginas" sozinha); "Ocupar as duas colunas" na figura do artigo em duas colunas; a epígrafe escrita no texto (Enter da frase à autoria) e a página em branco com "mostrar o número"; duas páginas em branco na Abertura, movidas pela alça, pelas setas e pelo ⚙; a "Folha que separa" no ⚙ do apêndice e do anexo; as linhas da Univali no ⚙ das peças; e a seção "Artigo" nas Configurações › Dados.
29. **As ilustrações da 3n-2a** (o passo a passo está em `documentos/estado/3n-2a.md`): o trabalho de exemplo de `testes/exemplos/ilustracoes-por-dentro.apud` (as três listas, o mapa com a identificação embaixo e a fonte da tabela à direita); o "Chamar de" com as doze espécies da ABNT; uma "Lista de gráficos" posta pelo "+ Adicionar à abertura"; o "só esta figura" e o alinhamento de todas pelo Painel; e um trabalho antigo em ABNT, com o aviso "o modelo mudou" e o PDF igual.
30. **O sumário, o índice, o apêndice e os separadores da 3n-2b** (o passo a passo está em `documentos/estado/3n-2b.md`): o trabalho de exemplo de `testes/exemplos/indice-por-dentro.apud` (o índice geral na Prévia, os links das páginas, a Estrutura e as páginas que mudam sozinhas); o apêndice de um trabalho seu em ABNT com o travessão longo depois de aceitar "o modelo mudou"; as maiúsculas só no rótulo e o sumário recuado num modelo seu, pelo Editor de modelo; um trabalho seu em APA, igual.
31. **O texto da 3n-2c** (o passo a passo está em `documentos/estado/3n-2c.md`): o trabalho de exemplo de `testes/exemplos/texto-por-dentro.apud` (os títulos de nível 1 e 2 maiores, um título só de 16 pt, o espaço entre os parágrafos, as 2 linhas antes de um parágrafo só e a sub-lista sob o texto da alínea, na Prévia); as linhas novas no Painel do trabalho (o espaço do parágrafo com "só este", o tamanho do título, "sob o texto da alínea"); e um trabalho seu em ABNT e um em APA, com o aviso "o modelo mudou" e o PDF igual.
32. **As telas da 3n-4c-1** (o passo a passo está em `documentos/estado/3n-4c-1.md`): o ⚙ do parágrafo com "Espaço antes e depois"; o ⚙ do título com o tamanho; o ⚙ da lista com "Recuo da sub-lista" ("Sob o texto"); o ⚙ da figura e da tabela com o grupo "Legenda"; o ⚙ do apêndice e do anexo com as maiúsculas; o ⚙ do Sumário na Abertura; os botões do "Destaque, nível 1 a 5" do sumário no Painel; e a ordem das listas por espécie na Abertura.
33. **O índice remissivo da 3n-4c-2** (o passo a passo está em `documentos/estado/3n-4c-2.md`): marcar uma palavra com o Alt+I e pelo menu Inserir, a janelinha (forma "Freud, Sigmund", subcabeçalho, assunto ou nome), a marca pontilhada no texto, tirar a marca; o bloco pelo Inserir e pela "/"; a lista e as remissivas na barra do bloco; o ⚙ do índice com "Começar em página nova"; e o índice na Prévia e no PDF (`testes/exemplos/indice-por-dentro.apud`).
34. **A janela Exportar e o PDF/A** (6e; o passo a passo está em `documentos/estado/6e.md`): exportar um trabalho seu como PDF e como PDF/A pela janela nova, abrir os dois no leitor de PDF e ver que são iguais na aparência; o "Salvar como" do Windows abre com o nome certo ("… (PDF-A).pdf" no PDF/A).