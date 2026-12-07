# Estado da V2: a ordem das citações dentro da tabela (achado da 14c)

Modelo: **Opus** (o conversor para o Typst e o motor de citações; muda o PDF de alguns trabalhos).

Uma correção pequena, achada ao preparar a 14c (citar dentro da nota de rodapé), feita antes dela num PR próprio.

## As escolhas do Francisco (07/12/2026)
- **Corrigir o PDF.** Ele passa a seguir o editor: título, células, fonte. A correção muda o PDF só dos trabalhos descritos em "Quais trabalhos mudam", abaixo.
- **O caso da nota antes da fonte, na APA,** fica como pendência (ver "O que fica").

## O problema
Dentro de uma tabela, o editor e o PDF liam as citações em ordens diferentes:
- **o editor** (`montarTodas`, src/citacoes/todas.ts) segue `textosDosBlocos` (src/documento/modelo.ts): **título, células, fonte, nota**. É também a ordem das peças da tabela no editor (título, grade, fonte, nota), e o editor casa cada citação montada com a sua peça pela posição;
- **o PDF** (`tabelaParaTypst`, src/conversor/typst.ts) escrevia primeiro a identificação (`identificacao`: o título, a fonte e a nota) e só depois as células. O motor era chamado na ordem **título, fonte, nota, células**.

O texto de cada citação saía certo. O que mudava era uma regra que depende de a obra já ter sido citada antes, a "primeira vez" do motor do Apud (`jaCitadas`, src/citacoes/motor.ts):
- **a sigla na primeira citação** (`citação, sigla da instituição: apresentar na primeira citação`, APA 7, 8.21): "(Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)" na primeira vez e "(IBGE, 2020)" depois;
- **todos os autores na primeira vez** (`citação, primeira vez com três a cinco autores: todos os autores`): "(Lima, Costa, & Reis, 2018)" e depois "(Lima et al., 2018)".

Exemplo, na APA com a sigla ligada: uma tabela cita o IBGE numa célula e na fonte. O editor mostrava a forma longa na célula, e o PDF a mostrava na fonte.

**O que já estava certo:**
- **a numeração do numérico** (a ABNT numérica, 14a-1): o número de cada obra é contado antes, pela ordem de `textosDosBlocos`, e não pela ordem em que o conversor chama o motor;
- **o estilo importado** (o Vancouver, o IEEE, um de revista): o processador recebe as citações na ordem de `citacoesDoTexto`, e o conversor acha cada uma pelo objeto da citação (`comAsCitacoesProntas`).

**Um achado de passagem, com a mesma causa:** na tabela da APA cuja primeira coluna tem uma célula juntada para o lado (`juntaAPrimeira`), as células da primeira coluna eram escritas duas vezes: uma para desenhar e outra só para medir a largura da coluna. A segunda vez já via a obra como citada e media a forma curta, enquanto a célula desenhada podia ter a longa.

## A decisão pela norma
**A ordem certa é a da leitura: título, células, fonte.** Quem lê uma tabela lê o título, o conteúdo e depois a fonte, que fica embaixo (IBGE, Normas de apresentação tabular; APA 7, 7.14). É a ordem do editor. Por isso mudou o PDF, e o editor ficou como estava.

## O que mudou (src/conversor/typst.ts)
- **`identificacao(b, m, e, meio?)`:** escreve o título, chama `meio` e só depois escreve a fonte e a nota. É o mesmo desenho de `daIdentificacao(b, meio)` em `textosDosBlocos`, e o comentário de cada uma cita a outra.
- **`tabelaParaTypst`:** o `meio` escreve o texto de **todas** as células, linha por linha, num mapa (`daCelula`). Entram também as células cobertas por uma junção, como o editor as conta. A grade, as marcas da continuação e a medida da primeira coluna leem desse mapa. Assim, cada citação é montada uma vez só, na ordem do editor.
- **A figura não muda:** ela não tem células, e a ordem já era título, fonte, nota.

**O código Typst é o mesmo:** só a ordem das chamadas ao motor mudou. Os gabaritos `npm run codigo` e `npm run conferencia` ficaram iguais nos casos que já existiam.

## Quais trabalhos mudam
Só os que citam a mesma obra numa célula e na fonte (ou na nota) da mesma tabela, ou numa célula e depois no texto, num modelo com uma regra de primeira vez ligada. Nos modelos prontos, as duas regras vêm desligadas (a ABNT e a APA trazem a sigla em "não usar", e a APA traz "primeiro autor e et al."), então isso só acontece com uma escolha do autor ou num modelo da pessoa. Nesses trabalhos, o PDF passa a sair igual ao editor.

## Os testes (src/conversor/ordem-na-tabela.test.ts)
Uma tabela cita a obra numa célula e na fonte, e um parágrafo depois cita a mesma obra. Em cada caso, o que o editor mostra (`montarTodas`) é comparado com o texto do PDF (`textoDoPdf`, scripts/conferencia-lib.ts):
1. **APA com a sigla na primeira citação:** a forma longa fica na célula, e a curta na fonte e no parágrafo.
2. **APA com todos os autores na primeira vez:** "(Lima, Costa, & Reis, 2018)" na célula e "(Lima et al., 2018)" na fonte.
3. **ABNT numérica:** o mesmo número nos três lugares. Este teste prende o que já estava certo.
4. **APA com a primeira coluna juntada para o lado:** a medida da coluna usa a mesma forma longa da célula desenhada.

Os testes 1, 2 e 4 falham sem a correção. A bateria inteira passa (189 arquivos).

## A conferência ABNT ↔ APA
- **O caso novo `citacao-na-tabela`:** a tabela "População recenseada", com o IBGE numa célula e na fonte, e depois no texto. O gabarito só ganhou o bloco desse caso; nenhuma linha das outras seções mudou. Nos modelos prontos, a sigla vem desligada, então ali o caso confere que a tabela com citação sai certa nas sete formas (ABNT, APA, ABNT numérica nas três formas, Vancouver e IEEE). A primeira vez é conferida nos testes acima.
- **`textoDoPdf` aprendeu a ler a tabela** (`tabelaLegivel`): a identificação, cada linha da grade com as células entre "|" e o rodapé (a fonte e a nota). As medidas, os fios e a continuação ficam de fora. Com células juntadas, o conversor escreve a grade toda numa linha, e as células saem numa linha "|" só. Isso basta para a conferência, que não tem tabela com junção.

## Conferido
- **O PDF de verdade** do caso, na APA com a sigla ligada (compilado com o Typst): a célula mostra "2020 (Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)", e a "*Nota.*" e o parágrafo mostram "(IBGE, 2020)".
- **Nenhuma tela mudou:** o editor já estava certo, e a Prévia usa o mesmo conversor dos testes. Por isso não houve conferência de tela no Chrome nesta parte.

## O que fica (em documentos/pendencias.md, nos Sistemas)
- **A nota antes da fonte na APA:** com "*Nota.*" e a fonte dentro dela (APA 7, 7.14), o PDF mostra a nota **antes** da fonte. O editor e o motor seguem título, células, fonte, nota, porque a ordem do editor é a das peças, igual em todo modelo. A diferença só aparece com a mesma obra citada na nota e na fonte da mesma tabela, numa regra de primeira vez. A saída possível: só na APA, montar na ordem do PDF e devolver na ordem das peças.
- **"Fonte:¹" na ABNT numérica sobrescrita:** a fonte que é só uma citação sobrescrita cola no rótulo, porque a chamada sobrescrita cola na palavra de antes (14a-1). Isso vem de antes desta correção; fica para ver no uso.

## Como o Francisco confere
1. Num trabalho na APA, nas Escolhas do autor, ligar "Sigla da instituição: apresentar na primeira citação".
2. Criar uma tabela e citar o IBGE (cadastrado com a sigla) numa célula e na fonte. Depois, citar o IBGE de novo num parágrafo abaixo da tabela.
3. **No editor:** a célula mostra "(Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)", e a fonte e o parágrafo mostram "(IBGE, 2020)".
4. **Na Prévia e no PDF:** a mesma coisa. Antes da correção, a fonte saía por extenso e a célula saía curta.
5. **Um trabalho antigo sem citação em tabela:** o PDF sai igual ao de antes.
