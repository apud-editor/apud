# Apud: as decisões da UX (a etapa 3 da reforma)

Feito em 14/12/2026 nas cinco partes de esboço (R3a a R3e), no Projeto do Apud, e passado para este repositório na R3f (15/12/2026). Todas as partes foram aprovadas pelo Francisco em 14/12/2026. **Nenhuma linha de código mudou:** a etapa 3 desenhou a estrutura nova; quem constrói são as partes de código (as que mexem no motor ou no formato, antes da etapa 4, e as de tela, na etapa 6).

**Para que serve este documento.** É a fonte das decisões de UX para o Francisco e para as sessões de código das próximas partes. O prompt de cada parte aponta para a seção que vale para ela. O que cada decisão quer dizer, e por quê, está aqui; o desenho (as telas navegáveis) está nos cinco quadros do Design, que abrem só no claude.ai e a sessão não lê.

**Como ler:**
- Cada decisão diz de quem é: **Francisco** (ele escolheu, ou pediu, com data) ou **Claude** (o Claude propôs no quadro, e o Francisco aprovou o quadro). Uma decisão do Claude aprovada junto com o quadro vale, mas é a mais fácil de trocar se o uso mostrar que erra.
- Onde uma parte ajustou outra, fica só a decisão final, com a nota "Troca:" dizendo o que ela mudou. Vale sempre a parte mais nova (a R3e ajusta a R3c, a R3d ajusta a R3a, e assim por diante).
- "Etapa 4" é a direção visual; "etapa 5", o sistema de design; "etapa 6", aplicar tela por tela (`documentos/consulta/reforma-ux-ui.md`).
- Alguns termos: **moldura** é o que fica parado em volta do texto (o cabeçalho, as barras e as colunas); **peça** é qualquer coisa que abre por cima ou ao lado do texto (janela, janelinha, menu, coluna, aviso); **janelinha** é a peça pequena que abre embaixo da coisa clicada; **Abertura** é tudo o que vem antes do primeiro título (capa, folha de rosto, resumo, sumário…); **⚙** é a engrenagem ao lado de cada bloco, que muda só aquele bloco; **Prévia** é a coluna que mostra o PDF; **Estrutura** é a coluna dos títulos, à esquerda.

## 1. Os cinco quadros

Cada quadro é um artefato do Design com telas navegáveis (aperte ▶). Todos usam a mesma tela por baixo (a tela de escrita, "Main"), cada quadro aberto num estado. Limite de todos eles: no ▶ do Design, a tecla Esc fecha o próprio ▶; no Apud, o Esc faz o que o ✕ de cada peça faz.

| Parte | Quadro | O que mostra |
| --- | --- | --- |
| R3a | [a moldura e as peças](https://claude.ai/artifact/1Qfe4xp6hxNe9xksBTzHs3) (22 quadros) | A moldura a 1400 px (nada aberto, Estrutura, Estrutura com Referências, Prévia) e a 1000 px; as oito peças (janela, janelinha, menu, barra de contexto, coluna, aviso, confirmação, marca de estado) com um quadro para tocar cada uma; "o modelo mudou", os avisos, o "?" e o modo foco; a Prévia ampliada. |
| R3b | [escrever (e a Abertura)](https://claude.ai/artifact/7wfNjD3ZJmaevG8BCpXQrh) (24 quadros) | A Abertura dentro do texto (recolhida, aberta, a "/" na capa, o título repetido da APA, dois resumos na mesma página); um jeito só de inserir; vários blocos de uma vez; a barra que muda conforme o bloco (tabela, figura, índice, página em branco); o modo foco; o Localizar e substituir; importar para dentro do trabalho e a nota de rodapé. |
| R3c | [citar e obras](https://claude.ai/artifact/5NSj2BtKeZDubhyq9T8E24) (35 quadros) | Citar sem sair da frase (o "@", "+ outra obra", a obra nova, o DOI); a janelinha única da citação; a lista de referências no texto e o colar; uma lista de obras só (a coluna Referências e a Biblioteca); "a biblioteca manda, e o trabalho pode travar"; importar e exportar obras. |
| R3d | [configurar](https://claude.ai/artifact/FuBgEEVNiVUkZ5thYnhRPL) (28 quadros) | Formatar pela barra (o campo da entrelinha, o ponto de "diferente da norma"); o ⚙, a coluna "Opções do bloco" e o "Ver elementos"; as regras em duas tabelas (os quatro lugares de configurar; um controle por tipo de valor); a janela "Configurações do trabalho" e o Editor de modelo; modelo e estilo de citação; as Preferências e o tema escuro. |
| R3e | [começar e organizar](https://claude.ai/artifact/Q8iarYTsC4K1ZRTjUgWmJx) (33 quadros) | A tela Trabalhos (pastas no alto, cartões com a prévia, lista, ordenar, arrastar, selecionar vários, apagar e desfazer); "Novo trabalho" numa janela só; "Importar…"; Exportar e achar o arquivo depois; os modelos e as Preferências; a pasta Documentos\Apud no Explorador, hoje e no esboço; a tabela da conferência. |

**O que os quadros não provam.** Os quadros foram vistos em imagem a 1400 e a 1000 px, e os caminhos pelo teclado foram tocados; mas os cliques foram simulados, e nada foi medido com cronômetro nem com leitor de tela. Na R3e, alguns quadros não foram vistos em imagem (ordenar, a volta de um trabalho, dois dos cinco de 1000 px e as duas tabelas), e o arrastar não foi testado com o mouse. O que cada esboço mostra com limite está dito na seção própria dele.

**Os esboços estão na letra e nas cores de hoje do Apud, e não "sem cor"** (escolha do Francisco, 14/12/2026). A etapa 4 continua livre para mudar o visual. Os quadros tomam o lugar do protótipo antigo como guia da **estrutura** (disposição, o que abre onde, o jeito de cada função); o protótipo continua sendo o guia do visual até a etapa 4 escolher a direção.

## 2. O que mudou de uma parte para outra

Onde duas partes discordam, vale a mais nova. As trocas, para ninguém ler a decisão velha:

| A decisão velha | A decisão que a trocou |
| --- | --- |
| Escolhas 10 e 11 de 13/12 (R3a): "o texto não se mexe" | O texto muda de lugar para o lado, mas não de largura nem de altura (R3a, a "opção C") |
| R3a: no modo foco "as barras somem, mas o espaço delas fica" | R3b: no modo foco o editor ocupa a tela inteira; o cabeçalho e as barras somem de verdade |
| Escolha 10 de 13/12: "esmaecer os outros parágrafos é opção" | R3b: o modo foco é fechado, sem opção; esmaece sempre, em três tons |
| R3a: o recuo da primeira linha era "Sim · Não" | R3d: o mesmo campo dos outros lugares (0 tira o recuo) |
| R3a: o Alt+F ficou sem função (pergunta aberta) | R3d: o Alt+F continua abrindo o ⚙, já com o foco dentro dele |
| Decisão de 23/11 sobre a barra ("os valores do modelo, que abrem a janelinha") | R3a: botões separados, cada um abrindo o menu embaixo de si |
| R3a: "Importar…" no menu Arquivo, sem dizer o que faz com um trabalho aberto | R3b: com um trabalho aberto, pergunta para onde (neste trabalho, no lugar do cursor, ou num trabalho novo) |
| R3c: o botão de voltar ao trabalho aparecia sempre que havia um trabalho aberto | R3e: só na Biblioteca, e só quando ela foi aberta de dentro de um trabalho |
| Escolha 24 de 13/12: os recentes no alto e as pastas embaixo; ao sair de um trabalho numa pasta, o Painel volta para a pasta | R3e: as pastas no alto e todos os trabalhos embaixo, em cartões; ao sair, volta para a tela Trabalhos, com o trabalho marcado |
| A etiqueta "Modelo novo" da lista dos trabalhos, de hoje | R3e: a marca se chama "Modelo mudou", a mesma de dentro do trabalho (R3a) |
| Escolha 18 de 13/12: "fora da norma", uma marca discreta no valor | R3d: "Diferente da norma", um ponto pequeno na cor de destaque, sem tom de erro |
| Escolha 13 de 13/12: "Como citar?" | R3d: "Estilo de citação", ao lado de "Modelo" |

## 3. As decisões, por assunto

### 3.1 A moldura e as peças (R3a)

**Onde o texto fica**
- **O texto se adapta ao que abre à direita** (Francisco, 14/12/2026; a "opção C", escolhida entre três desenhadas). Com nada aberto à direita, e no modo foco, o texto fica no centro da janela. Ao abrir uma coluna, ele desliza para a esquerda. A largura (640 px no esboço) e a altura das linhas não mudam: **as linhas nunca se rearrumam.** **Nota (R4c, 15/12/2026):** a largura final é **580 px** (R4b-2), e não 640 px; ver `documentos/consulta/reforma-decisoes-visual.md`. Por quê: a tela fica simétrica quando se escreve com tudo fechado, e a coluna da direita continua larga. Troca: as escolhas 10 e 11 de 13/12. Era "parado e encostado na Estrutura" (A) ou "parado no centro, com a coluna estreita" (B).
- **A Prévia tira a Estrutura e fica com 560 px** (a "Prévia 2", o tamanho de hoje; Francisco, 14/12/2026). Por quê: a 400 px a letra da página ficava com uns 7 px.
- **A Prévia tem o botão "Ampliar"** (Francisco): mostra a página no tamanho real (834 px) por cima do texto; "Reduzir", o mesmo botão, volta aos 560 px. A Prévia sempre abre nos 560 px, mesmo que tenha sido ampliada antes, para nunca abrir tapando o texto (Claude). **Nota (R4c, 15/12/2026):** abaixo de 1360 px, a Prévia abre **por cima do texto, como uma camada** (não mais ao lado, no lugar da Estrutura), e "Ampliar" põe a página no lugar do texto em vez de mostrá-la no tamanho real por cima (R4b-5); ver `documentos/consulta/reforma-decisoes-visual.md`.
- **As Referências e as Opções do bloco abrem com 400 px a 1400 px, e a Estrutura fica** (Claude). Uma coluna por vez à direita, como hoje. A regra vale de 1360 px para cima (inclui o notebook de 1366). De 1640 px para cima cabem o texto no centro e a coluna ao lado, e nada desliza.
- **Abaixo de 1360 px,** abrir uma coluna à direita (340 px) tira a Estrutura e ajusta o texto uma vez, de 640 para 512 px. Pedir a Estrutura nessa hora a abre por cima do texto, como uma camada. O texto nunca fica com menos de 500 px (hoje chega a 180) (Claude).
- **Ao deslizar ou ajustar o texto, a linha do cursor fica na mesma altura da tela.** O deslize dura 0,2 s no esboço só para dar para ver; a animação é da etapa 4.

**O cabeçalho e as barras**
- **Sai o selo "No PDF: Times New Roman · 12 · esp. 1,5 · Justificado"** (Francisco): era texto demais. No lugar, a barra fica como a do Word e a do Google Docs: o tipo do bloco, a letra, o tamanho, o alinhamento e a entrelinha em botões separados, cada um abrindo o menu embaixo de si mesmo. Por quê, nas palavras dele: "eu clico em um lugar e abre a janela em outro, botão que faz a mesma função que outro botão". Troca: a decisão de 23/11 ("os valores do modelo, que abrem a janelinha").
- **O tamanho e a entrelinha são campos** (Francisco): escreve-se o valor e Enter, como no Word.
- **A barra muda todos os blocos iguais ou só um** (Francisco, escolhida entre três jeitos: a escolha dentro do menu, uma chave na barra, o jeito do Word). Cada menu traz no topo "Todos os iguais · Só este". O menu abre marcado em "Todos os iguais"; se o bloco já estiver diferente do modelo, abre em "Só este" (Claude). O nome é fixo para qualquer bloco, porque o nome por extenso ("Todas as notas de rodapé") não caberia; o aviso embaixo diz por extenso o que foi feito, com "Desfazer" (Claude).
- **O ⚙ ao lado do bloco fica** (Francisco), como o jeito rápido de formatar só aquele bloco, com o botão "Opções avançadas…" que abre a coluna "Opções do bloco". O ⚙ fica azul quando o bloco está diferente do modelo, e a janelinha dele tem "Voltar ao modelo" (Claude).
- **O texto do editor não muda de aparência com a entrelinha ou o tamanho:** o resultado aparece na Prévia, como hoje (Claude). No valor do modelo, o menu mostra o nome dele ("ABNT").
- **"Importar…" entra no menu Arquivo** (Francisco). Hoje só existe na tela dos trabalhos.
- **Mais respiro no cabeçalho** (Francisco): 88 px no esboço; hoje são 76.
- **O botão da Estrutura vai para a ponta esquerda da barra de ferramentas,** sempre no mesmo lugar (Claude). **O "Modo foco" ganha botão no cabeçalho,** ao lado de "Exportar…", e vira "Sair do foco" no mesmo lugar (Claude). **A barra de status fica um pouco mais alta** (36 px), porque é o lugar dos avisos (Claude).

**As peças** (a tabela completa está no quadro da R3a; tudo isto é do Claude, aprovado com o quadro)
- **Esc fecha a peça da frente, e o ✕ faz o mesmo em todas.** Ao fechar, o foco volta para onde estava, quase sempre o mesmo ponto do texto (a escolha 19, estendida a todas as peças). Só o miolo da peça rola; o título e os botões ficam parados. Uma peça leve por vez: abrir outra fecha a anterior.
- **Janela:** clicar fora não fecha mais (hoje fecha em 23 das 28). É o jeito dos programas do Windows e evita perder o que se digitou.
- **Janelinha:** abre embaixo do que foi clicado (o ⚙, a citação, a marca). Não há "OK": toda mudança vale na hora, e o Ctrl+Z desfaz. Fecha com Esc, ✕ ou clique fora.
- **Menu:** abre embaixo do botão ou do cursor; as setas andam; a lista rola por dentro.
- **Barra de contexto** (tabela, figura, índice, página em branco): mora dentro da barra de ferramentas, no lugar dos botões de inserir. O que não cabe vai para o ⋯; na janela estreita vira um botão só ("Tabela ▾").
- **Coluna:** abrir leva o foco para ela; a Prévia é a exceção, porque é só para olhar.
- **Aviso:** o lugar é a barra de status. Some em 8 segundos, espera com o mouse ou o foco nele; um erro só some pelo ✕. No máximo duas ações ("Mostrar na pasta", "Abrir", "Desfazer", "Ver o que mudou"). As cinco faixas de hoje viram duas coisas: **aviso** (o que acabou de acontecer) e **marca de estado** (o que continua valendo). **Nota (R4c, 15/12/2026):** o aviso deixa de morar na barra de status e vira **um cartão no canto de baixo, à direita** (R4b-2); a marca de estado continua no cabeçalho. Ver `documentos/consulta/reforma-decisoes-visual.md`.
- **Confirmação de perda:** só para o que não tem volta. O foco começa em "Cancelar"; só o botão vermelho apaga.
- **Marca de estado:** no cabeçalho, ao lado do modelo ("ABNT ▾"), enquanto o estado durar; o clique abre a janelinha dela.
- **"O modelo mudou":** ao abrir um trabalho antigo, um aviso pergunta ("Ver o que mudou") e some sozinho; a marca "Modelo mudou" fica no cabeçalho até a pessoa decidir. Nada empurra o texto. **Nota (R5d, 16/12/2026):** a R5a detalhou a janelinha da marca "Modelo mudou" (468 px): uma linha por mudança, com o antes → o depois e os botões "Manter" e "Atualizar" por mudança; no pé, "Manter tudo" e "Atualizar tudo" (o botão principal). Vale na hora, sem "OK", e o Ctrl+Z desfaz.
- **O "?"** fica colado ao nome da coisa que pede explicação. Abre uma frase curta, sem botões; o foco fica no "?". **Nota (R5d, 16/12/2026):** a R5a desenhou o "?": aceso, em destaque com fundo redondo de item marcado; abre embaixo dele um cartão como a dica do mouse (292 px, uma frase, sem botões). A frase do PDF/A: "Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir." (`sistema-de-design.md`, seção 6.)

**O teclado**
- Os menus, a barra, a Estrutura e os ícones são uma parada do Tab cada, e dentro deles andam as setas. Os campos do tamanho e da entrelinha são uma parada cada. Do começo até o texto são **8 paradas do Tab** (9 com a marca de estado), no lugar de 23.
- **F6 pula de área em área** (texto, coluna, aviso, barra). Esc, em qualquer lugar da moldura, volta ao texto.

### 3.2 Escrever e a Abertura (R3b)

**A Abertura**
- **A Abertura funciona na mesma lógica do resto da escrita** (Francisco, 14/12/2026). A primeira versão (a capa como uma "folha" com barra própria) foi recusada: "parece ter uma curva de aprendizagem diferente do resto do app". Por quê: um jeito só de escrever, mover e apagar (regra 4). O trabalho é uma lista só de blocos; a Abertura é tudo o que vem antes do primeiro título, e continua se recolhendo numa linha que diz o que tem (Claude).
- **Dá para entender o que é cada coisa** (Francisco). Cada página (capa, folha de rosto) é um cartão com o nome no alto; cada linha traz o nome do campo à esquerda (Instituição, Autor, Título…); as outras peças são um cartão cada. Com "Ver elementos" ligado, o nome não se repete onde o cartão ou a linha já dizem o que são.
- **"Usar um PDF…" fica à vista,** no alto do cartão da capa e da folha de rosto (Francisco).
- **As linhas da capa e da folha de rosto são blocos comuns,** ligados aos dados do trabalho (a escolha 20 fica: mudar o título na capa muda na folha de rosto). A pessoa escreve as linhas na ordem; o modelo põe cada uma no lugar da norma na página. A Prévia acompanha o cursor e mostra a página daquele cartão (Claude).
- **Selecionar "Capa" ou "Folha de rosto" marca a página como um bloco só,** com um contorno único; a barra e o rodapé dizem "Capa", e ela se move e se apaga inteira (Francisco).
- **Um "+" entre os elementos** (Francisco): aparece ao passar o mouse entre duas linhas, entre dois cartões e no fim de uma página, e põe a coisa nova naquele lugar. Discreto. Com ele, saíram os botões "Adicionar a esta página" e "Adicionar à Abertura", que ficaram redundantes.
- **"+ Adicionar" na linha "Abertura"** (Francisco; a "opção A", entre quatro desenhadas em palavras): um lugar só, sempre à vista, para se saber que a Abertura aceita outras peças. Abre a mesma lista; a peça entra no lugar da norma.
- **As quebras de página aparecem no editor,** como uma linha fina, e podem ser tiradas ou postas (Francisco). Por quê: sem isso se perdia a possibilidade de dois resumos em idiomas diferentes dividirem a página. A quebra encostada na capa ou na folha de rosto não se tira, porque essas páginas são inteiras: no lugar do ✕ ela mostra o cadeado que o Apud já usa. **A R3g-1 conferiu no código:** as peças que ocupam a folha inteira são mais que a capa e a folha de rosto (também a ficha, a página de título, a folha de aprovação, a dedicatória, a epígrafe e a página em branco), e a errata e a folha de aprovação nunca dividem a página com a de cima; a quebra depois de qualquer uma delas, e antes da errata e da folha de aprovação, também é fixa (com o cadeado). A pergunta da dedicatória e da epígrafe foi testada no PDF: sem a quebra, a página nova sai assim mesmo. A página nova que o modelo põe antes de um Título 1 aparece como a mesma linha, com o cadeado; quem manda nela é "Página nova antes", no ⚙ do título (R3d) (Claude).
- **Uma peça pode sair da ordem da norma** (Claude; o Francisco não se opôs e a R3d confirmou na resposta à R3b): ganha a marca de "diferente" no "Ver elementos" e a barra oferece "Lugar da norma".
- **O sumário mostra o sumário,** e clicar num título leva o cursor até ele. **O título repetido da APA é um título** (Claude).
- **Nenhuma frase de explicação na Abertura** (regra 8).

**Inserir**
- **A "/" e o menu Inserir abrem a mesma lista,** com os mesmos grupos e a mesma busca. O que já existe e é único aparece marcado, com "ir até" (Claude). "/tabela 2x3" cria a tabela já no tamanho.
- **"Esqueleto…" passa a se chamar "Seções de um tipo de trabalho…"** e mora nessa lista; "Salvar como esqueleto…" sai do menu (Claude). Os esqueletos já salvos continuam aparecendo na lista. **A decisão do Francisco de 14/12/2026, à noite, tirou o item:** "Inserir › Esqueleto…" sai de vez, sem o nome novo, e as seções de um tipo só entram ao criar o trabalho (a leitura B da seção 3.5; quem tira é a R3g-4).
- **A nota de rodapé abre embaixo da linha, sem janela** (Alt+N). A tabela ganha Alt+T. Atalhos novos: Alt+B (marcar o bloco), Alt+↑/↓ (mover), Ctrl+F e Ctrl+H (Claude).

**Vários blocos e desfazer**
- **Selecionar vários blocos é como selecionar texto:** arrastar o mouse por cima deles ou Shift+clique (Francisco). O "modo de seleção" da primeira versão foi recusado por ser pouco intuitivo. Também: Shift+↑/↓ a partir do texto, ou a alça (Alt+B) (Claude).
- **Mover:** Alt+↑/↓ ou as setas da barra. **Apagar:** Delete, com aviso e "Desfazer" (Claude).
- **Um desfazer só para tudo:** texto, mover, apagar, inserir, peças da Abertura, substituir (Claude).

**As barras conforme o bloco**
- **A barra da tabela e da figura mostra o que importa** (Francisco): nada de importante no ⋯ (larguras, juntar, separar, apagar), e some dali o que não serve para aquele bloco. **Ícone no lugar de texto, onde dá** (Francisco): os seis botões da tabela viraram ícones; nas outras barras, texto mais curto ou ícone com texto.
- **Tabela:** "Tabela ▾" (troca para Quadro), seis ícones em pares (linha, coluna, células), "Larguras…", "Apagar". Saíram dali o sobrescrito e a entrelinha (a R3d confirmou: já estão nos campos da barra geral). **Figura:** "Figura ▾", "Trocar…", "Largura 80%", "Fonte…", "Apagar". **Índice:** "Assuntos e nomes ▾", "Remissivas…". **Página em branco:** "Com número", "Não contar" (Claude).
- Só viraram ícone as ações para as quais o Apud já tem ícone: "Apagar" e "Larguras…" continuam escritos. Na janela de 1000 px, os ícones da tabela ficam na barra e o resto vai para o menu "Tabela ▾" (Claude).
- **R6c, revisão das fotos (Francisco, 17/12/2026):** "Larguras…" virou o "⋯", que abre a janelinha "Propriedades da tabela", como no Word e no Google Docs, e as partes dela seguem a seleção ("dinâmica com base no que está selecionado"): sempre "Tabela toda" e "Fonte"; com o cursor, "Esta coluna" e "Esta linha"; com colunas, linhas ou células selecionadas, só a parte delas. Com o mouse numa parte, as células que ela muda ficam marcadas. "Fio embaixo" virou "Borda inferior". Numa tabela, o "Tabela ▾" fica no lugar do campo do tipo e só troca Tabela por Quadro (a 1000 px, leva Juntar e Separar), as listas saem da barra e o alinhamento alinha as células. O título repetido ficou igual a um Título 1 do texto, com o jeito de um bloco.
- Cada botão de ícone tem nome para o mouse e para o leitor de tela (M-72, nas barras).

**O modo foco, o Localizar e o importar**
- **O modo foco é fechado: não tem opção nenhuma** (Francisco), e segue o iA Writer em três tons: a frase do cursor na cor normal; o resto do parágrafo um pouco apagado; os outros parágrafos bem apagados. Troca: a escolha 10 de 13/12. **No modo foco o editor ocupa a tela inteira** (Francisco): o cabeçalho e as barras somem de verdade, e o texto vai do alto ao pé da janela. Troca: a R3a.
- Entrar no foco fecha a coluna aberta; sair a abre de novo (Claude). Um aviso com ação ("Desfazer") ou um erro aparece no pé mesmo no foco.
- **"Substituir" fica junto do "Localizar"** (Francisco). O Localizar e substituir é uma barra no alto do texto (Ctrl+F; Ctrl+H já abre com a linha de substituir); "Todos" mostra aviso com "Desfazer". Há lugar marcado para o Ctrl+K (depois da V2) (Claude). **Nota (R4c, 15/12/2026):** no jeito do Google Docs (R4b-6, troca esta decisão): o **Ctrl+F abre uma barrinha** no alto do texto, à direita, só com "Localizar" e as setas; o **Ctrl+H abre um cartão** à parte, com "Localizar" e "Substituir por". Ver `documentos/consulta/reforma-decisoes-visual.md`.
- **"Importar…" com um trabalho aberto pergunta para onde:** "Neste trabalho, no lugar do cursor" (já marcado) ou "Num trabalho novo" (Claude).

### 3.3 Citar e as obras (R3c)

**O "@"** (do Claude, aprovado com o quadro)
- Procura no trabalho e na biblioteca. Primeiro as obras do trabalho, as mais citadas em cima; depois as da biblioteca, com uma marca (no esboço, uma estante). Escolher uma da biblioteca já a liga ao trabalho, sem pergunta.
- Cada linha mostra o que distingue a obra: a inicial quando há dois autores de mesmo sobrenome, a letra (2025a), a revista, o volume, o dia; embaixo, o título. "@pavan l" filtra pela inicial: uma ou duas letras soltas só procuram no nome do autor. A inicial e a letra seguem a norma do trabalho e só aparecem quando o trabalho tem duas obras que se confundem (na ABNT, "(Pavan, J., 2025a)"; na APA, "(J. Pavan, 2025a)").
- A linha "NA NORMA", no pé da lista, mostra a citação como vai sair, já com a página, e traz o nome do estilo em uso ("ABNT", "VANCOUVER"; R3d). Shift+Enter põe o autor na frase.
- A linha "+ outra obra ;" aparece embaixo da citação logo depois de citar e some na tecla seguinte. Ela ensina o ";", que continua valendo. A lista que ela abre é a mesma do "@", na mesma ordem.
- "Nova obra" é sempre a última linha. Abre três campos no mesmo lugar (autor, ano e título); a obra entra com a marca "faltam dados", e "Mais dados…" leva ao formulário completo. O DOI fica como hoje, com dois Enter; a confirmação aparece na própria lista. **Nota (R4c, 15/12/2026):** a etiqueta "faltam dados" fica **amarela**, e o formulário marca em amarelo cada campo que falta, com colchetes na referência e uma faixa na borda do campo (R4b-6). Ver `documentos/consulta/reforma-decisoes-visual.md`.

**A janelinha única da citação**
- **Quatro escolhas que o Claude marcou como fáceis de trocar, e o Francisco aprovou:** a linha "+ outra obra" que aparece sozinha; a janelinha embaixo da linha da citação; o cartão do mouse que sai; "travar" só para as obras.
- **Uma peça só** no lugar da janelinha e da janela "Editar citação" (Claude). Segue a regra da R3a: abre embaixo da linha da citação (cobre umas seis linhas abaixo dela, nunca a frase; perto do pé da tela, o texto rola para cima), não tem "OK", toda mudança vale na hora, e o Ctrl+Z desfaz.
- À vista: a página de cada obra, "Editar", o ✕ que tira a obra, "+ outra obra" e a forma (entre parênteses ou com o autor na frase). O resto fica em "Mais opções", no mesmo lugar: antes e depois, citação direta, grifo nosso, tradução nossa, apud, escrever à mão. "p." troca para cap., art., seção ou min no próprio campo.
- **Na janelinha, cada obra tem um botão "Editar"** que leva direto ao formulário dela (Francisco). **O cartão que aparecia ao passar o mouse na citação sai** (Claude, aprovado pelo Francisco): a janelinha mostra o mesmo e abre também pelo teclado.

**A lista de referências no texto e o colar**
- Cada referência da lista é um item que se lê inteiro. O clique abre uma janelinha pequena: quantas vezes foi citada, as setas até cada citação e "Editar a obra…" (Claude). As setas "ir até a citação" ficam marcadas no quadro, mas a construção é de depois da V2.
- **Colar de um trabalho em outro:** a citação chega ligada à obra; a obra que faltava entra no trabalho (e na biblioteca, se não estava), sem pergunta. Um aviso conta o que entrou, com "Desfazer". Ctrl+Shift+V continua colando só o texto (Claude).

**Uma lista de obras só**
- **A coluna Referências não tem caixinha de marcar, e nada aparece só ao passar o mouse** (Francisco). A primeira versão (as ações que apareciam com o mouse e uma caixa em cada linha) foi recusada.
- **Clicar numa obra a abre ali mesmo** (Francisco; o "jeito B", entre três desenhados lado a lado): aparecem a referência como sai na norma e, embaixo, "Citar", "Editar", o cadeado e o ⋯. Clicar de novo fecha; só uma fica aberta. Os outros dois jeitos eram uma barra de ações no pé da coluna (A) e quatro ícones sempre à vista em cada linha (C).
- **Um botão "Selecionar" à vista** (Francisco), para escolher várias obras só com cliques; Ctrl+clique e Shift+clique também funcionam (como com arquivos no Windows). Ele achou o desenho da função feio: a ideia fica, e o visual vai para a etapa 4. "Citar" com várias faz uma citação só. **Nota (R4c, 15/12/2026):** a etapa 4 desenhou as ações das obras escolhidas como **um cartão no pé da coluna** (R4b-3; o mesmo jeito foi usado na tela Trabalhos, R4b-4). Ver `documentos/consulta/reforma-decisoes-visual.md`.
- **Travar é um cadeado** (Francisco): aparece aberto e fecha com um clique. Vale para a obra e para o trabalho inteiro (o cadeado do alto da coluna).
- **Na Biblioteca, "Editar" e "Nova obra" abrem uma janela,** e não uma coluna ao lado (Francisco: "acho que assim fica mais intuitivo"). Dentro de um trabalho, o formulário abre no lugar da lista, na coluna, para o texto ficar à vista. É o mesmo formulário nos dois lugares: no alto, a referência como vai sair; à vista, os campos do tipo da obra; o resto em "Mais dados". Nenhuma frase de ajuda.
- **Na Biblioteca, "Usada em" tem destaque e é clicável** (Francisco). Com um trabalho, mostra o nome dele, e o clique abre o trabalho. Com mais de um, mostra "2 trabalhos"; o clique abre a lista dos nomes, e cada nome abre o trabalho (no texto, onde a pessoa parou).
- **A coluna Referências tem um caminho à vista para a Biblioteca** ("Abrir a Biblioteca", no pé da coluna; Francisco). Quem chega à Biblioteca pela coluna encontra, no alto, "Voltar a “<o trabalho>”" (Claude); troca da R3e: esse botão existe só nesse caso, e não sempre que há um trabalho aberto.
- A coluna e a Biblioteca mostram a mesma linha (autor e ano, o que distingue a obra, o título, onde é usada). "Neste trabalho" é um filtro, e não uma aba; na Biblioteca, o filtro é por trabalho, "Sem trabalho" ou "Repetidas". A busca é uma só: nome, título, ano, DOI, ISBN ou endereço. A lista anda pelas setas (Claude).
- **"Juntar"** (como no Zotero), quando a pessoa quiser: o filtro "Repetidas" mostra os pares; a janela mostra só os campos diferentes; os trabalhos que usavam qualquer uma passam a usar a que ficou. Não tem volta (Claude). **Nota (R5d, 16/12/2026):** a R5a desenhou a janela de Juntar obras (680 px): uma coluna por obra, só com os campos diferentes, e em cada campo se escolhe qual valor fica; embaixo, "Como fica", a referência pronta. No pé: "Os 3 trabalhos passam a usar esta obra. Não dá para desfazer.", "Cancelar" e **"Juntar" em vermelho** (Francisco, "ok"): não tem volta.
- **Levar as obras de um trabalho a outro não é exportar:** é "Adicionar a um trabalho", na Biblioteca (filtrar pelo trabalho, "Selecionar", "Todas") (Claude).
- **Apagar uma obra em uso:** pode, com pergunta antes (foco em "Cancelar", botão vermelho). Os trabalhos ficam com a cópia, marcada "só neste trabalho"; "Pôr na biblioteca" a devolve. "Tirar deste trabalho" e "Apagar da biblioteca" são dois nomes para duas coisas (Claude).
- **"Salvar" fica no formulário:** a mudança vai para todos os trabalhos, e o aviso diz para quais.

**A biblioteca manda, e o trabalho pode travar** (escolha 5 de 13/12; a opção D)
- Corrigir uma obra corrige em todos os trabalhos que a usam: a biblioteca muda na hora de salvar, e cada trabalho recebe a correção quando abre (R3g-2: nada é gravado num .apud fechado). O aviso diz quais. A faixa e a janela "as obras mudaram" deixam de existir (Claude).
- **"Travar" vale só para as obras** (Claude). O texto continua editável, e o modelo continua com a marca dele ("Modelo mudou"). Um "trabalho entregue" que trave tudo não entra. O trabalho travado tem a marca de estado "Obras travadas" no cabeçalho, ao lado do modelo. A obra travada tem um cadeado na linha e "Travada" no formulário. O que se mudar numa obra travada fica só naquele trabalho.
- Travar não tem perda: não pergunta, e tem "Desfazer". **Destravar** é sempre pedido pela pessoa, e só aí ela vê o que mudou na biblioteca, obra por obra, com o antes e o depois; cada uma pode ser atualizada ou continuar travada. **Nota (R5d, 16/12/2026):** a R5a desenhou a janela "Destravar" (680 px): só as obras que mudaram, cada uma com "Antes" e "Agora" e a escolha "Atualizar · Continuar travada" por obra; no pé, "As outras 12 obras não mudaram na Biblioteca.", "Cancelar" e "Destravar" (o botão principal; não é ação perigosa). Travar o trabalho inteiro: o cadeado do alto da coluna Referências e o menu Arquivo ("Travar as obras deste trabalho").

**Importar e exportar obras**
- **Os nomes são "Importar…" e "Exportar…"** (escolha 13). O menu "Levar…" vira a janela "Exportar obras" (quais obras e o formato), no jeito das outras janelas (Claude). Em "Importar obras", a linha de cada obra mostra o volume; "já está na biblioteca" vem desmarcada; a "parecida" vem marcada e se junta à que já existe. O resumo do que veio é uma linha no alto da janela e, depois, um aviso: não há segunda janela. De dentro de um trabalho, a janela de importar tem a caixa "Usar neste trabalho", já marcada. O e-mail para o Crossref sai do formulário da obra e vai para as Preferências (R3d).

### 3.4 Configurar (R3d)

**Os quatro lugares** (Claude)
- A barra, o ⚙, a coluna "Opções do bloco" e a janela "Configurações do trabalho" vão do mais rápido ao mais completo. Cada um tem um botão com nome que leva ao seguinte: "Opções avançadas…" no ⚙, "Configurações do trabalho…" no pé da coluna. Nenhuma frase explica onde as avançadas estão. "Opções avançadas" é o nome do caminho em todo lugar, no ⚙ e em cada assunto da janela (no lugar de "Mais opções…").
- **O ⚙ de um bloco** mostra só o que é daquele tipo de bloco, em três linhas, e não rola (perto do pé da tela, o texto sobe para ela caber). Saem dali "Transformar em…", as setas de mover e "O trabalho todo". Parágrafo: entrelinha, alinhamento, recuo da primeira linha. Título: tamanho, destaque, página nova antes. Citação longa: tamanho, entrelinha, recuo à esquerda. A lista de cada tipo está na tabela da seção 3 do quadro da R3d. O Alt+F continua abrindo o ⚙, agora com o foco dentro dele. O ⚙ de uma linha da capa: tamanho, destaque e alinhamento; o de uma página da Abertura: "Voltar ao modelo".
- **Mantido da R3a (Francisco):** o ⚙ muda só aquele bloco; a barra e a coluna mudam "Todos os iguais" (já marcado) ou "Só este".

**Um controle por tipo de valor** (Claude; escolha 16)
- Entrelinha, tamanho, recuos, margens e espaços: **campo com lista** (escreve-se o valor e Enter, ou escolhe-se). Alinhamento: quatro botões com ícone (na barra, por falta de espaço, as mesmas quatro opções num menu). Duas a quatro opções de nome curto: botões lado a lado. Cinco ou mais: lista. Liga e desliga: interruptor. Texto: campo de texto.
- A entrelinha é sempre um número (1 · 1,15 · 1,5 · 2); saem "simples", "padrão" e "duplo". Sai o "padrão" ao lado de cada linha: na lista, o valor do modelo traz o nome do modelo ("ABNT").
- **A letra vale para o trabalho todo:** o menu dela diz "O TRABALHO TODO" no lugar de "Todos os iguais · Só este", e mostra as quatro letras que o Apud leva junto. O **tamanho** do texto diz "TODOS OS PARÁGRAFOS" (R6k, escolha dele: "o trabalho todo" fazia pensar que mexia em títulos e tabelas).

**Diferente da norma** (Francisco; escolha 18)
- **A marca é sutil e não comunica erro.** Nas palavras dele: "o importante é que não comunique que tem alguma coisa errada, só alguma coisa diferente, já que alterações na norma podem ser feitas propositalmente". A primeira versão (um ponto laranja e o nome "Fora da norma") foi trocada. É **um ponto pequeno no valor, na cor de destaque do Apud** (a mesma do ⚙ de um bloco diferente), na barra, no ⚙, na coluna, na janela e no Editor de modelo. O nome é "Diferente da norma". **Nota (R4c, 15/12/2026):** o ponto saiu (R4b-3, depois de seis marcas desenhadas serem recusadas): agora é **só o valor em cobalto, com o nome da norma escrito ao lado onde cabe** ("Na APA: 2"). Ver `documentos/consulta/reforma-decisoes-visual.md`.
- Passar o mouse mostra a frase. O clique abre uma janelinha que diz como é na norma, sem "pede" nem "sai" ("Na ABNT, entrelinha 1 na citação longa."), com a norma citada e "Voltar ao modelo". O aviso de depois da mudança diz só o que foi feito ("Entrelinha 2 em todas as citações longas"), com "Desfazer"; não fala em norma (Claude). **Nota (R4c, 15/12/2026):** como o ponto saiu, esta janelinha deixou de ser necessária (a frase já fica à vista); "Voltar ao modelo" passa a ser a linha da norma na lista aberta do campo. A lista "Diferente da norma" da janela de configurações continua, com "Voltar ao modelo" em cada linha (R4b-3).
- Nem todo valor diferente do modelo é diferente da norma: o alinhamento e o recuo do parágrafo a ABNT não fixa, então não ganham ponto (Claude). A marca não aparece no cabeçalho, nem na lista dos trabalhos: só nos valores, na lista "Diferente da norma" e no "Ver elementos" (Claude).
- A lista "Diferente da norma" mostra o número de itens ao lado do nome, tem "Voltar ao modelo" em cada linha, "Ir ao bloco" nas de um bloco só, e "Voltar tudo ao modelo". "O que a norma diz" fica recolhido no fim da coluna "Opções do bloco" (Claude).

**"Ver elementos"**
- **"Ver elementos" evidencia os blocos diferentes** (Francisco). A etiqueta do bloco diz, além do tipo, o que nele está diferente ("alinhamento à esquerda", "entrelinha 2"), tanto do que os iguais têm quanto da norma. Com ele desligado, nada disso aparece no texto: só o ⚙ azul do bloco onde está o cursor (Claude).
- **Um contador de palavras por bloco, sem distrair** (ideia nova do Francisco, nesta parte): com "Ver elementos" ligado, o número de palavras aparece só no bloco selecionado, na moldura dele, em cima à direita. O total continua no pé da tela.
- Com espaço à esquerda, a etiqueta fica ao lado do bloco. Sem espaço (a Estrutura ou uma coluna aberta, a janela de 1000 px), ela sobe para a borda do bloco, em cima à esquerda. A etiqueta do "Ver elementos" não fica escondida embaixo da Estrutura (Francisco, R3b).

**A janela "Configurações do trabalho" e o Editor de modelo**
- **A janela segue a janela de configurações do Claude** (Francisco, 14/12/2026; ele mandou a imagem): a faixa com o título e o ✕ no alto, a busca e a lista de assuntos à esquerda, as linhas com o nome à esquerda e o valor à direita. Ficaram de fora, de propósito, os ícones ao lado dos assuntos (ícone novo é da etapa 4) e a frase cinza embaixo do nome de cada linha (regra 8).
- Os assuntos continuam os de hoje (Claude). Cada um mostra primeiro as opções mais mudadas; o resto fica em "Opções avançadas", no mesmo lugar. Saem as frases fixas (a descrição de cada tipo de trabalho, "Trocar de modelo não apaga nada", a explicação da versão sem identificação). Durante a busca, a lista de assuntos continua à vista, e cada resultado traz o caminho dele. Toda mudança vale na hora; o ✕ fecha; clicar fora não fecha.
- **O Editor de modelo é a mesma janela,** com os mesmos assuntos, controles e busca. No lugar de "Trabalho" e "Dados", tem "Sobre o modelo" (o nome, de onde vem, o estilo de citação). No pé, "Cancelar" e "Salvar o modelo": ali a mudança só vale ao salvar, porque mexe em vários trabalhos, que ganham a marca "Modelo mudou". Chega-se a ele por "Salvar como modelo…" e pela tela Modelos (R3e). **Nota (R4c, 15/12/2026):** o Editor de modelo deixa de ser a janela de configurações e vira **um lugar próprio** (R4b-6), com um índice de regras que recolhe, o filtro "Só o que mudou" e, à direita, uma coluna com as regras do bloco escolhido. Ver `documentos/consulta/reforma-decisoes-visual.md`.

**Modelo e estilo de citação** (Claude; escolha 13)
- A escolha continua sendo duas, como decidido em 06/12: o modelo e o estilo de citação. As duas passam a morar juntas: no menu do selo, no menu Modelo (a mesma lista) e em Configurações › Trabalho. O nome é "Estilo de citação", no lugar de "Como citar?". O selo mostra o estilo quando ele não é o do modelo ("ABNT · Vancouver"). A troca vale na hora, sem pergunta, com "Desfazer".

**As Preferências do programa** (Claude; escolha 20)
- Uma janela própria, "Preferências" (Arquivo › "Preferências…", Ctrl+Shift+,), no mesmo jeito da de configurações, sem a lista à esquerda. O tema mora só ali (sai do cabeçalho do Painel e do menu Arquivo). O corretor ortográfico vem do menu para ali. O e-mail para o Crossref vem do formulário da obra para ali, com um "?" no lugar da frase fixa. "Sobre o Apud…" sai do rodapé do Painel e ganha lugar ali. A R3e acrescentou a linha "Pasta dos trabalhos" (seção 3.5). **Nota (R6h-2, 18/12/2026; pedido do Francisco no Projeto em 17/12, tomando o Claude como referência):** (1) o tema é um seletor **só com ícones**, nesta ordem: Sistema (monitor), Claro (sol), Escuro (lua), com o nome na dica e no leitor de tela; (2) o ícone do assunto Aparência é a **paleta de cores** (depois de uma prévia, em 18/12/2026, com os cinco pontos cheios, porque os da Iconoir quase sumiam e a paleta parecia outra lua); (3) em Aparência, embaixo do tema, o interruptor **"Reduzir o movimento"**: começa como o Windows e, depois que a pessoa mexe, vale a escolha dela (decisão do Claude, para o interruptor nunca ficar travado nem mentir). **Nota (R4c, 15/12/2026):** a janela ficou **numa coluna só** (Aparência, Arquivos, Obras e "Sobre o Apud"), e a frase sobre o Crossref saiu de vez — fica só o "?" se fizer falta (R4b-4).

### 3.5 Começar e organizar (R3e)

**A tela Trabalhos**
- **As pastas ficam no alto e os trabalhos embaixo, em cartões com a prévia da primeira página,** como o Google Docs mostra os documentos recentes (Francisco, 14/12/2026; ele mandou a imagem). Troca: a escolha 24 de 13/12, que punha os recentes no alto e as pastas embaixo. A tela mostra todos os trabalhos, de todas as pastas, e um botão troca as prévias por uma lista em linhas.
- **Um botão de ordenar** (Francisco): última edição (o padrão), aberto por último e nome (A a Z). A data mostrada acompanha a ordem escolhida; abrir um trabalho sem mexer nele não muda a última edição (Claude). O Apud lembra a escolha entre prévias e lista, e a ordem.
- **"Selecionar" funciona nas prévias e na lista** (Francisco). Vale também Ctrl+clique e Shift+clique. A barra azul toma o lugar da barra de busca, com "Selecionar todos", "Mover para", "Apagar" e "Cancelar". Com vários selecionados, arrastar um leva todos (Claude; escolha 21). **Nota (R4c, 15/12/2026):** a barra azul no lugar da busca saiu; as ações viraram **um cartão flutuante no pé da tela**, como na coluna Referências (R4b-3 e R4b-4). Ver `documentos/consulta/reforma-decisoes-visual.md`.
- **Arrastar o trabalho até a pasta continua valendo** (Francisco), nas prévias e na lista.
- As pastas são cartões pequenos (o nome e quantos trabalhos); "Nova pasta" é um botão (Claude). Cada cartão de trabalho mostra a prévia, o nome, a etiqueta da pasta (clicar nela abre a pasta), as marcas e a data. As marcas são as mesmas de dentro do trabalho: o cadeado ("Obras travadas") e "Modelo mudou"; "Diferente da norma" não aparece na lista (Claude). **Nota (R4c, 15/12/2026):** as pastas ganham **cor** (seis, escolhidas no ⋯ da pasta), com o nome em um rótulo no cartão do trabalho (R4b-6; troca a recusa de "uma cor por pasta" da R4a).
- A lista em linhas mostra o nome, a etiqueta da pasta, as marcas, o tipo, o modelo e a data, com o ⋯ no fim: o jeito da Biblioteca e dos Modelos (Claude). A busca filtra pelo nome, em todas as pastas.
- **Dentro de uma pasta** a tela é a mesma, com "Trabalhos › nome da pasta" no alto. Arrastar um trabalho até "Trabalhos" o tira da pasta. Um trabalho criado ali nasce na pasta. Uma pasta dentro de outra continua fora (Claude).
- **A colmeia, dentro de um trabalho, volta para a tela Trabalhos,** e não para a pasta do trabalho (Francisco). Ao voltar, o cartão (ou a linha) dele fica marcado e com o foco: um clique ou Enter volta a ele (Claude). Troca: o fim da escolha 24.
- **Não há botão de "voltar ao trabalho" em Trabalhos nem em Modelos** (Francisco): ele existe só na Biblioteca, e só quando ela foi aberta de dentro de um trabalho.
- **As Preferências ficam no canto do cabeçalho do Painel,** como um ícone discreto, sem texto (Francisco; escolhido depois de ver três lugares desenhados: o canto, o pé do Painel, um menu no nome "apud"). Ganham a linha "Pasta dos trabalhos", com "Mostrar na pasta" e "Trocar…". Dentro de um trabalho, Arquivo › "Preferências…". O ícone não pode se confundir com o ⚙ ao lado dos blocos (etapa 4).
- **No primeiro uso** a tela mostra só "Nenhum trabalho", "Importar…" e "Novo trabalho" (Claude).

**O ⋯ de um trabalho e apagar** (Claude; escolha 15)
- O ⋯ tem: Abrir, Renomear…, Duplicar, Mover para…, Travar as obras (ou Destravar as obras…), Exportar…, Mostrar na pasta, Apagar. **Apagar um trabalho não pergunta:** ele vai para a Lixeira do Windows, e o aviso embaixo traz "Desfazer". Vale para um e para vários. A pasta e o modelo perguntam antes: a janela de "Apagar a pasta…" diz quantos trabalhos ficam sem pasta; a do modelo diz quantos trabalhos o usam e que eles continuam com a cópia. O foco começa em "Cancelar". Mover, duplicar, renomear e travar também avisam embaixo, com "Desfazer". **R6h (17/12/2026; pendência 27):** o ⋯ ficou Mostrar na pasta · Exportar… · Renomear… · Duplicar · Mover para… · Apagar (em vermelho). "Abrir" saiu do ⋯ (o clique no cartão abre). "Exportar…" exporta sem abrir o trabalho no editor. **"Travar as obras" entra junto com "Destravar as obras…", na R6j** (Francisco, 17/12/2026).

**Começar** (escolha 2)
- **Uma janela só, "Novo trabalho",** no lugar dos três passos do assistente: o tipo à esquerda, as seções que ele traz ao lado, e embaixo o título, os autores, o modelo e o idioma (Claude). **"Novo trabalho" aceita vários autores** (Francisco): um campo por autor, com "+ Autor" e um ✕ em cada um. A afiliação e os outros dados continuam em Configurações › Dados do trabalho.
- **A lista de tipos é uma só,** com os 4 tipos e os 7 esqueletos de hoje: Sem tipo, Artigo, Trabalho de disciplina, Estudo de caso, Relato de experiência, Relatório de estágio, Projeto de pesquisa, Resenha, Fichamento e TCC (monografia). "Sem tipo" é a página em branco. A janela abre no último tipo usado (na primeira vez, em "Sem tipo") e lembra os autores, o modelo e o idioma do último trabalho (Claude). **Nota (R4c, 15/12/2026):** a lista deixa de ficar à vista com as seções ao lado; vira **uma lista que abre**, dentro do formulário, com a folha à direita mostrando as seções (R4b-4). Com isso, **M-4** (o foco e o marcado na lista de tipos, seção 5) passa a valer para esta lista que abre: o marcado com o fundo azul claro, o foco com o contorno.
- **As seções que o tipo traz são só uma sugestão de estrutura** (Francisco): chegam como títulos, sem as dicas em cinza de hoje ("Apresente o tema…"). "Trabalho de disciplina" traz Introdução, Desenvolvimento, Considerações finais e Referências; "Relatório de estágio" traz Introdução, O local do estágio, Atividades desenvolvidas, Discussão, Considerações finais e Referências (Francisco: são os dois tipos que não tinham esqueleto).
- Só o título é obrigatório, e o erro aparece embaixo do campo. O resumo deixa de ser um passo: é um bloco do texto. O trabalho abre com as seções como títulos e o cursor na primeira linha (Claude).
- **"Inserir › Esqueleto…" e "Salvar como esqueleto…" saem.** Trocar o tipo de um trabalho já começado fica em Configurações › Trabalho e não mexe no texto (Claude).
- **"Inserir › Esqueleto…" sai de vez** (Francisco, 14/12/2026, à noite). A R3b tinha renomeado o item para "Seções de um tipo de trabalho…" dentro da lista de inserir, e a R3e dizia que ele saía; das duas leituras, o Francisco escolheu a **(B)**: o item sai de vez, sem o nome novo, e **as seções de um tipo só entram ao criar o trabalho**. A outra leitura, (A), deixava o item com o nome novo, para pôr as seções num trabalho já começado. Quem tira o item da lista de inserir é a R3g-4.
- **"Importar…"** no lugar de "A partir de um arquivo…", no Painel e no menu Arquivo. Depois de escolher o arquivo, uma janela mostra o título e os autores lidos do documento, o modelo e o que veio; Enter cria. Não pergunta o tipo: as seções são as do arquivo (Claude).

**Exportar** (Claude; escolha 22)
- A janela continua curta, com o PDF marcado, o Alt+X e o último formato lembrado. Cada formato mostra o último arquivo salvo e quando, com "Mostrar na pasta". O Apud lembra, por trabalho, a pasta: depois da primeira vez, o botão é "Salvar" e grava no mesmo lugar, sem abrir a janela do Windows; "Trocar…" muda o lugar. Na primeira vez, o botão é "Salvar…", e a primeira pasta sugerida é "Documentos", e não Documentos\Apud.
- **Decisão do Francisco (17/12/2026; pendência 26):** fica como está. Toda exportação abre a janela "Salvar como" do Windows, começando na pasta da última exportação daquele trabalho. O "Salvar" direto, sem a janela, com "Trocar…" ao lado, e o começo em "Documentos" na primeira vez **não entram**. O resto deste item (o último arquivo de cada formato, "Mostrar na pasta") foi feito na R6g.
- O aviso de depois de salvar traz "Mostrar na pasta" e "Abrir". Saem as frases de cada formato; só o PDF/A tem um "?". No Markdown, "Citações" e "Imagens" aparecem sempre; "Sai simplificado" fica recolhido, com o número de itens. É a mesma peça da janela "Exportar obras" (R3c).

**Os modelos** (Claude)
- A mesma lista dos Trabalhos e da Biblioteca. "Seus modelos" vêm primeiro; "Do Apud", embaixo. As colunas são "Vem de", "Estilo de citação" e "Usado em". "Importar…" e "Exportar…" no lugar de "Mandar…".
- O ⋯ de um modelo seu: Novo trabalho com este modelo, Editar…, Duplicar, Renomear…, Exportar…, Apagar…. O de um modelo do Apud: Novo trabalho com este modelo, Novo modelo a partir deste….
- **"Novo modelo" abre o Editor de modelo** (a janela da R3d), e não uma janelinha de nome (Francisco). "Editar…" e o clique num modelo abrem o Editor, em "Sobre o modelo", com o foco no nome; num modelo do Apud, o clique abre um modelo novo que vem dele. Saem a frase do alto da tela, as das janelas e o "Em branco" de quem partiu da ABNT.

**O teclado**
- As pastas, os cartões e a lista são uma parada do Tab cada; dentro, as setas andam, Enter abre, a tecla de menu abre o ⋯, Delete apaga, F2 renomeia. **Ctrl+N** abre "Novo trabalho"; na janela, ↑ e ↓ trocam o tipo, e Enter em qualquer campo cria. Na janela Exportar, o foco começa em "Salvar"; ↑ e ↓ trocam o formato.

**Onde os arquivos moram** (Francisco: a subpasta se chama "Arquivos do Apud"; o resto, Claude)
- Em Documentos\Apud ficam à vista só os trabalhos e as pastas da pessoa. A biblioteca (Biblioteca.apudbiblioteca), a pasta "Modelos" e as cópias de segurança vão para Documentos\Apud\Arquivos do Apud. A mudança dos arquivos de quem já usa acontece na primeira abertura depois da atualização: copiar para o lugar novo, conferir a cópia e só então tirar do lugar antigo; se algo falhar, nada sai do lugar. As exportações antigas (.pdf, .docx, .md) que estão em Documentos\Apud não são do Apud: ficam onde estão.
- **O que o Apud passa a lembrar** (não muda o formato dos trabalhos): por trabalho, a pasta e o último arquivo exportado de cada formato, e quando o trabalho foi aberto pela última vez. São dados deste computador (um caminho de pasta não vale em outro): moram com as preferências do programa, e não dentro do .apud. Do programa: o último tipo, os autores, o modelo e o idioma usados em "Novo trabalho", a escolha entre prévias e lista, e a ordem.
- **A prévia da primeira página:** uma imagem pequena da primeira página do PDF, feita quando o trabalho é salvo e guardada em "Arquivos do Apud". O Apud já faz miniaturas de PDF na troca de modelo (`src/telas/MiniaturaDoPdf.tsx`).

## 4. O que veio de cada referência do Francisco

| Referência | O que se tomou |
| --- | --- |
| **iA Writer** | O modo foco fechado, em três tons, com a frase em destaque (R3b); a coluna do texto com largura fixa e o texto sozinho no modo foco (R3a); nada tira a pessoa da frase (R3c); abrir e escrever, e o aviso que não interrompe (R3e). |
| **Bear** | A coluna de texto de largura fixa e o modo foco (R3a); a Abertura dentro do mesmo texto, sem tela à parte (R3b); nada tira a pessoa da frase (R3c); a lista pela última edição, com a etiqueta, e exportar separado de escrever, com o destino lembrado (R3e). |
| **Ulysses** | Os painéis que se recolhem em volta do texto (R3a); a Abertura dentro do mesmo texto (R3b); o marcador discreto no lugar da faixa ("Obras travadas", R3c; o ponto de "diferente da norma", R3d); a coluna que se recolhe (R3c); a lista pela última edição e exportar separado de escrever (R3e). |
| **Notion** | A "/" como o jeito de inserir, a alça ao lado do bloco e o "+" ao passar o mouse (R3b); tudo com atalho, escrito ao lado do nome (R3a); a janelinha sob a coisa clicada e a linha que abre no lugar, com o resto sob demanda (R3c); o resto sob demanda: a frase da norma só no clique, as avançadas só ao pedir (R3d); o tipo como ponto de partida que se desmancha (R3e). |
| **Obsidian** | Tudo com atalho, escrito ao lado do nome (R3a, R3b); a janelinha sob a coisa clicada e tudo pelo teclado, no lugar do cursor (R3c); o resto sob demanda (R3d). |
| **Zotero** | As Referências ao lado, sem sair do texto (R3a); procurar na biblioteca inteira ao citar; colar um DOI e a obra aparece; várias obras numa citação, com página, antes e depois por obra; a biblioteca como uma lista com busca e filtro; "juntar" as repetidas; uma biblioteca que vale para todos os trabalhos (R3c); o estilo de citação como uma lista de estilos prontos, trocado a qualquer hora (R3d); uma lista com as mesmas ações em todo lugar, e os modelos como uma lista que se importa e exporta (R3e). |
| **Word e Google Docs** (entraram na etapa 3, a pedido do Francisco na R3a) | A barra com os ajustes separados, o valor escrito no campo e o menu embaixo do botão (R3a, R3d); a barra que muda conforme o bloco, os ícones da tabela, o Localizar e substituir e as quebras de página à vista (R3b). |
| **Google Docs** (pedido do Francisco na R3e, com a imagem) | Os trabalhos com a prévia da primeira página, a troca entre prévias e lista, e a ordem escolhida num botão (R3e). |
| **A janela de configurações do Claude** (entrou na etapa 3, pedido do Francisco na R3d, com a imagem) | A disposição da janela "Configurações do trabalho": a faixa com o título e o ✕, a busca e a lista de assuntos à esquerda, as linhas com o nome à esquerda e o valor à direita (R3d). |
| **O Windows** (fora da lista dele) | Selecionar com Ctrl e Shift, como arquivos (R3c). |

## 5. Os itens do mapa, de M-1 a M-77

O mapa (`documentos/diagnostico/mapa.md`) tem 77 itens. Cada um tem destino. Quatro destinos possíveis:
- **Resolvido no desenho:** o quadro da parte indicada mostra como fica. Falta o código.
- **Já no código:** uma correção pequena da R2d já o resolveu.
- **Etapa 4:** é decisão visual (cor, tamanho, desenho).
- **Depois da V2:** é recurso novo.

A última coluna diz onde cada item vira código: uma das quatro partes de código que mexem no motor ou no formato (seção 8), ou a etapa 6 (as telas).

**Itens que não aparecem nos cinco textos da etapa 3.** O Claude pôs o destino a partir do mapa e do código; o Francisco confere:
- **M-9 e M-12:** já estão no código (R2d-1 e R2d-2). A R3e só cita os da lista "já no código" que ela própria tocou (M-3, M-6, M-8, M-60).
- **M-32:** o texto-guia por cima do texto já está no código (R2d-2). A errata numa coluna estreita, que o mapa mandava para a etapa 3 "com a causa G", é resolvida pelo desenho da R3a (o texto nunca fica com menos de 500 px), mas nenhum dos cinco textos o diz; **é leitura do Claude.**
- **M-19** (a janela da nota cobre o texto): a R3b desenha a nota embaixo da linha, sem janela (Alt+N), o que o resolve, mas o número do item não aparece.
- **M-75 e M-76** (as bordas dos campos e os alvos pequenos): nenhum dos textos os cita. O destino é o do mapa: etapa 4 (cor é decisão do Francisco; a alça de 20 × 28 px e o título repetido de 21 px de altura pedem 24 × 24 px).

Fora esses, **nenhum item ficou sem destino.**

| Item | O que é | Destino | Vira código em |
| --- | --- | --- | --- |
| M-1 | O tipo do trabalho e o esqueleto parecem a mesma coisa | Resolvido no desenho: R3e | Parte 4 (lista de tipos); telas na etapa 6: **feito na R6g** (a lista única de tipos, com "Página em branco" primeiro; as seções do tipo aparecem na folha) |
| M-2 | O primeiro passo do assistente pede muito e explica muito | Resolvido no desenho: R3e | Etapa 6: **feito na R6g** (a janela pede só o título; tipo, autores, modelo e idioma já vêm preenchidos) |
| M-3 | Depois de criar ou abrir um trabalho, o cursor não está no texto | Já no código: R2d-1 | — |
| M-4 | O assistente não anda pelo teclado | Resolvido no desenho: R3e. A diferença entre o foco e o marcado na lista de tipos: etapa 4 | Etapa 6: **feito na R6g** (a janela inteira anda pelo teclado; Enter cria) |
| M-5 | "A partir de um arquivo…": o nome e o caminho comprido | Resolvido no desenho: R3e | Etapa 6: **feito na R6g** (o quadro do arquivo mostra só o nome e o tamanho) |
| M-6 | "A partir de um arquivo…": o filtro, o título e a linha repetida | Já no código: R2d-2 | — |
| M-7 | Trazer o texto de um arquivo, só pelo Painel | Resolvido no desenho: R3a (o item no menu Arquivo), R3b (importar para dentro do trabalho) e R3e (a janela do que veio) | Etapa 6: **feito na R6g** (a mesma janela "Importar" pela tela Trabalhos e pelo menu Arquivo) |
| M-8 | As janelas do Windows abrem pequenas, no canto da tela | Já no código: R2d-2 | — |
| M-9 | No assistente, o passo 2 abre rolado | Já no código: R2d-1 (o passo 2 abre no alto); o assistente sai de vez com a janela única da R3e. **Não aparece nos cinco textos** | — |
| M-10 | A barra de cima não acompanha o cursor na Abertura | Resolvido no desenho: R3b | Etapa 6: **feito na R6c** (com o cursor na Abertura, o campo do tipo diz o elemento, o Desfazer é o da Abertura e o negrito, o itálico e o sobrescrito valem no campo) |
| M-11 | Mover e apagar um bloco: sem atalho, um por vez | Resolvido no desenho: R3b | Etapa 6: **feito na R6b** (Alt+↑ e Alt+↓ levam os blocos selecionados juntos; apagar vários já era o Delete da seleção) |
| M-12 | Ao arrastar um bloco, a rolagem automática corre rápido demais | Já no código: R2d-2. **Não aparece nos cinco textos** (a R3b diz que arrastar pela alça não foi desenhado) | — |
| M-13 | A tabela: o tamanho, a barra e o "− Coluna" calado | Resolvido no desenho: R3b (a R3a passou para ela) | Etapa 6: **feito na R6c** (os oito ícones com nome para o mouse e o leitor de tela; o apagado diz por quê; "Tabela ▾" a 1000 px; as larguras numa janelinha) |
| M-14 | Uma barra de contexto fica presa no alto e tapa o "Adicionar à abertura" | Resolvido no desenho: R3a e R3b (a barra mora na barra de ferramentas); R2d-2 já tirou o caso da Abertura aberta | Etapa 6: **feito na R6c** (a barra da tabela, da figura, da página em branco e do índice moram na barra de ferramentas, no lugar dos botões de inserir; as barras que flutuavam saíram) |
| M-15 | O modo foco | Resolvido no desenho: R3a (o botão e o texto que não pula) e R3b (o modo foco inteiro). O esmaecido: etapa 4 (a cor dos três tons) | Etapa 6: **feito na R6d** (os cinco comportamentos, a regra da frase e o Localizar e substituir) |
| M-16 | O texto pula quando uma coluna abre | Resolvido no desenho: R3a | Etapa 6: **feito na R6a** |
| M-17 | Colar: a citação de outro trabalho vira texto, sem aviso | Resolvido no desenho: R3c | Etapa 6 (copiar e colar levando os dados da obra) |
| M-18 | Os menus da barra | Resolvido no desenho: R3a (o Esc do menu devolve o foco) e R3b (os itens dos menus Editar e Inserir). A busca geral (Ctrl+K): depois da V2 | Etapa 6: **feito na R6a** (os menus do cabeçalho na peça Menu) |
| M-19 | A janela da nota cobre o texto | Resolvido no desenho: R3b (a nota abre embaixo da linha, sem janela, Alt+N). **Não aparece com este número nos cinco textos.** Escrever no pé da página: depois da V2 | Etapa 6: **feito na R6b** (a nota abre numa janelinha embaixo da marca; o Alt+N não existe no código e não foi criado) |
| M-20 | Três jeitos de inserir, com listas diferentes | Resolvido no desenho: R3b | Etapa 6: **feito na R6b** (a lista única do Inserir ▾, do menu Inserir e da "/") |
| M-21 | Autores com o mesmo sobrenome não se distinguem | Resolvido no desenho: R3c | Etapa 6: **feito na R6i** |
| M-22 | Citar várias obras: o caminho existe, mas não se vê | Resolvido no desenho: R3c | Etapa 6: **feito na R6i** |
| M-23 | O "@" não procura na biblioteca | Resolvido no desenho: R3c | Etapa 6: **feito na R6i** |
| M-24 | Inserir uma citação ainda interrompe, fora do DOI | Resolvido no desenho: R3c | Etapa 6: **feito na R6i** |
| M-25 | A janelinha da citação cobre o texto que se cita, e fala outra língua que a janela | Resolvido no desenho: R3c (a R3a deu a regra; a R3b e a R3d mandaram para ela) | Etapa 6: **feito na R6i** |
| M-26 | A janela "Editar citação" é mais alta que a tela | Resolvido no desenho: R3c | Etapa 6: **feito na R6i** |
| M-27 | A gaveta vista do texto | Resolvido no desenho: R3c (o "Citar" a partir da lista). A Estrutura que leva ao começo da lista: já no código, R2d-2 | Etapa 6: **feito na R6i** |
| M-28 | Um espaço antes da pontuação, na tela | Etapa 4 (com "a citação mais quieta no texto") | Etapa 6: **feito na R6b** |
| M-29 | A Abertura é um mundo à parte | Resolvido no desenho: R3b | Parte 1 (Abertura em blocos); etapa 6: **feito na R6c** (cada página num cartão, na coluna do texto, com o "+" entre os elementos e a seleção como a do bloco) |
| M-30 | "Tirar da abertura" não tem volta | Resolvido no desenho: R3b | Parte 1 (Abertura em blocos) (o desfazer único); etapa 6: **feito na R6c** (Delete no cartão selecionado tira, com o aviso e o "Desfazer") |
| M-31 | O menu "Adicionar à abertura" passa da tela e não rola | Resolvido no desenho: R3b (o menu que passava da tela deixa de existir); R2d-2 já o fez rolar por dentro | Etapa 6: **feito na R6c** (o "+" de cada lugar só oferece o que a norma põe ali; o "+ Adicionar" continua, rolando por dentro) |
| M-32 | Texto desenhado por cima de texto | Já no código: R2d-2 (o texto-guia). A errata numa coluna estreita: o desenho da R3a nunca deixa o texto com menos de 500 px, e a R3b põe a Abertura no texto. **Não aparece nos cinco textos; a leitura é do Claude** | Etapa 6: **feito na R6c** (a coluna da sigla e a do símbolo ganharam lugar para o cabeçalho: "Símbolo" não cobre mais "Significado") |
| M-33 | Explicações por toda a Abertura | Resolvido no desenho: R3b | Etapa 6: **feito na R6c** (as frases viraram etiquetas no alto do cartão ou a dica do mouse) |
| M-34 | O sumário na tela não mostra o sumário | Resolvido no desenho: R3b | Parte 1 (Abertura em blocos); etapa 6: **feito na R6c** (os títulos do texto, com o número e um degrau por nível; o clique leva ao título) |
| M-35 | O título repetido é um botão, e não um título | Resolvido no desenho: R3b | Parte 1 (Abertura em blocos); etapa 6: **feito na R6c** (no tamanho de um título do texto, centrado; selecionado, Delete tira) |
| M-36 | O mesmo valor se escolhe com controles, opções e nomes diferentes | Resolvido no desenho: R3d | Etapa 6: **feito na R6k** (uma fonte só, `linhasDaJanelinha` e `LinhaNaTela`: a barra, o ⚙, as Opções do bloco e a janela de configurações leem a mesma conta; o mesmo valor tem o mesmo nome em todos) |
| M-37 | "Todos os iguais" vem marcado, e a janelinha mistura três alcances | Resolvido no desenho: R3d | Etapa 6: **feito na R6k** (a escolha "Todos os iguais · Só este" fica à vista no alto do menu de cada campo da barra e nas Opções do bloco; vale o que o campo diz, sem vir marcado em dois lugares) |
| M-38 | O aviso de "fora da norma" assusta e aparece fora da vista | Resolvido no desenho: R3d (a cor e o tamanho do ponto: etapa 4) | Etapa 6: **feito na R6k** (o valor em `destaque` e em 600, com "na ABNT: 12 pt" em palavras, sem ponto nem tom de erro; vale para a ABNT, a APA, o Vancouver e o modelo da pessoa) |
| M-39 | Os atalhos abrem a peça, mas o foco fica no texto, e o Esc não fecha | Resolvido no desenho: R3a (a regra) e R3d (o conteúdo); R2d-1 e R2d-2 já fizeram o foco e o Esc | Etapa 6: **feito na R6a** (o F6 e o Esc da moldura) |
| M-40 | O "Modelo" do trabalho mostra só ABNT e APA, em três lugares | Resolvido no desenho: R3d (a R3c passou para ela) | Etapa 6: **feito na R6k** (Configurações › Trabalho mostra todos os modelos numa lista só, os do Apud e os da pessoa) |
| M-41 | Explicações e rótulos que poluem as configurações | Resolvido no desenho: R3d (a cor do "padrão" deixa de existir, porque o "padrão" sai) | Etapa 6: **feito na R6k** (a explicação solta saiu das linhas e foi para a dica do nome; o "padrão" não existe mais) |
| M-42 | Abrir uma peça de configuração aperta ou tapa o texto | Resolvido em parte no desenho: R3a e R3d (a janelinha do ⚙ ficou pequena e abre embaixo do ⚙, mas ainda cobre o começo das linhas do bloco) | Etapa 6: **feito na R6a** (as colunas não apertam nem tapam o texto); a janelinha do ⚙ foi refeita na R6k (na peça `Janelinha`, até três linhas, abre embaixo do ⚙ sem cobrir o texto do bloco) |
| M-43 | Painel, gaveta, Prévia e janelas fecham cada um de um jeito | Resolvido no desenho: R3a (um jeito de fechar e um de rolar por tipo de peça) | Etapa 6: **feito na R6a** (as gavetas da moldura: o mesmo cabeçalho, o mesmo ✕ e só o miolo rola) e **na R6e** (a Prévia usa o mesmo cabeçalho e o mesmo ✕; o Esc fecha a camada e o Ampliar) |
| M-44 | As preferências do programa não têm lugar | Resolvido no desenho: R3d (a janela) e R3e (o ícone no Painel e a pasta dos trabalhos) | Etapa 6: **feito na R6h** (a janela Preferências, pelo ícone do canto e por Arquivo › "Preferências…", com a troca da pasta dos trabalhos) |
| M-45 | Não dá para apagar uma obra em uso, e o app não diz por quê nem como | Resolvido no desenho: R3c | Parte 2 (a biblioteca manda) (a cópia fica "só neste trabalho"); etapa 6 |
| M-46 | A mesma obra aparece duas ou mais vezes na biblioteca | Resolvido no desenho: R3c | Parte 2 (a biblioteca manda) (a biblioteca lembra as obras juntadas); etapa 6 |
| M-47 | Três listas de obras, cada uma com o seu jeito | Resolvido no desenho: R3c | Etapa 6: **feito na R6i** |
| M-48 | Levar as obras de um trabalho para outro, só uma por vez ou por um arquivo | Resolvido no desenho: R3c | Etapa 6 |
| M-49 | Editar uma obra muda outros trabalhos, sem dizer na hora | Resolvido no desenho: R3c | Parte 2 (a biblioteca manda); etapa 6 |
| M-50 | Na lista "Trazer obras", os volumes de uma obra aparecem iguais | Resolvido no desenho: R3c | Etapa 6 |
| M-51 | O menu "Levar…" não fecha como os outros | Resolvido no desenho: R3c (o menu "Levar…" deixa de existir); R2d-1 já o fez fechar como os outros | Etapa 6 |
| M-52 | A confirmação de apagar uma obra é diferente de todas as outras | Resolvido no desenho: R3a (um jeito só) e R3c (o das obras) | Etapa 6 |
| M-53 | O formulário da obra é longo e ensina demais | Resolvido no desenho: R3c | Etapa 6 |
| M-54 | Achar o arquivo depois: só o último, e só até fechar o aviso | Resolvido no desenho: R3a (o lugar dos avisos) e R3e (o Apud lembra o arquivo exportado) | Etapa 6: **feito na R6g** (a pasta e o último arquivo de cada formato moram com as preferências do programa; o que ele lembra mora com as preferências do programa) |
| M-55 | As faixas empurram o texto para baixo e ficam até alguém fechar | Resolvido no desenho: R3a e R3c | Etapa 6: **feito na R6a** (os avisos da moldura e do editor); as faixas das outras telas, cada uma com a parte dela |
| M-56 | O Markdown esconde a escolha "Texto pronto" × "Para o Pandoc" quando não há citação | Resolvido no desenho: R3e | Etapa 6: **feito na R6g** ("Texto pronto" × "Para o Pandoc" fica sempre à vista no Markdown) |
| M-57 | Uma frase de explicação em cada formato | Resolvido no desenho: R3e | Etapa 6: **feito na R6g** (nenhuma frase por formato; só o "?" do PDF/A) |
| M-58 | A pasta dos trabalhos mistura tudo | Resolvido no desenho: R3e | Parte 3 (subpasta) |
| M-59 | "Seus trabalhos" esconde os trabalhos das pastas e não tem os recentes | Resolvido no desenho: R3e | Etapa 6: **feito na R6f** |
| M-60 | Apagar uma pasta se chama "Desfazer a pasta…" | Já no código: R2d-2 | — |
| M-61 | A lista se ordena por uma data e mostra outra | Resolvido no desenho: R3e | Etapa 6: **feito na R6f** |
| M-62 | A tela "Trabalhos" não se organiza à vista | Resolvido no desenho: R3e (as três abas do Painel no mesmo jeito). O desenho dos cartões: etapa 4 | Etapa 6: **feito na R6f** (a tela Trabalhos; Modelos e Biblioteca ganharam a barra do alto nova) |
| M-63 | O trabalho não se renomeia, não se duplica e não se abre pelo ⋯ | Resolvido no desenho: R3e | Etapa 6: **feito na R6f** |
| M-64 | Pôr vários trabalhos numa pasta é um por um, e só há um nível | Resolvido no desenho: R3e (vários de uma vez; uma pasta dentro de outra continua fora) | Etapa 6: **feito na R6f** |
| M-65 | As explicações das janelas do Painel | Resolvido no desenho: R3e | Etapa 6: **feito na R6h** (a tela Modelos e a janela de importar modelo sem as frases de explicação) |
| M-66 | O "Em branco" aparece para quem faz um modelo | Resolvido no desenho: R3e (o "Em branco" de quem partiu da ABNT sai) | Etapa 6: **feito na R6h** ("Novo modelo" abre o Editor de modelo direto, a partir da ABNT, sem o "Em branco") |
| M-67 | A etiqueta "Modelo novo" e a faixa "O modelo mudou" | Resolvido no desenho: R3a (na tela do trabalho: aviso e marca "Modelo mudou") e R3e (na lista dos trabalhos) | Etapa 6: **feito na R6h** na lista dos trabalhos (a etiqueta cinza "Modelo mudou", desde a R6f; o selo azul "Modelo novo" de antes saiu); na tela do trabalho, **feito na R6k** (o aviso "O modelo ABNT mudou" com "Ver o que mudou", a marca "Modelo mudou" no cabeçalho e a janelinha de 468 px com Manter e Atualizar por mudança) |
| M-68 | Depois de apagar um trabalho, nada avisa nem desfaz | Resolvido no desenho: R3a (o aviso com "Desfazer") e R3e (apagar um trabalho vai para a Lixeira, com "Desfazer") | Etapa 6: **feito na R6f** (o Apud não tira da Lixeira: o trabalho espera o aviso sair antes de ir para lá) |
| M-69 | As listas do "@" e da "/" não dizem qual linha está marcada | Resolvido no desenho: R3c; R2d-1 já fez as listas dizerem a linha marcada | Etapa 6: **feito na R6b** (a "/" na peça Menu, com a linha marcada sempre à vista) e **na R6i** (o "@") |
| M-70 | Não há atalho para pular até o texto | Resolvido no desenho: R3a (do começo até o texto, 8 paradas do Tab em vez de 23) | Etapa 6: **feito na R6a** (8 paradas do Tab até o texto, e o F6) |
| M-71 | A lista de referências no texto, para o leitor de tela | Resolvido em parte no desenho: R3b (a lista de referências é um bloco que se lê) e R3c (o clique numa referência abre uma janelinha); R2d-1 já fez cada referência se ler | Etapa 6: **feito na R6b** (cada referência é um botão lido pelo próprio texto; conferência com leitor de tela: R6n) |
| M-72 | Nomes que não batem com a tela, ou que confundem | Resolvido em parte no desenho: R3b (o botão de ícone tem nome). O resto, como o mapa pedia: etapas 5 e 6 | Etapa 6: **feito na R6b** nas peças desta parte (o rótulo do bloco, o Inserir e a nota usam os mesmos nomes da barra); o resto fica para as outras partes |
| M-73 | As listas do Painel e da Biblioteca não andam pelas setas | Resolvido no desenho: R3c (a lista de obras) e R3e (as listas do Painel) | Etapa 6: **feito na R6f** na tela Trabalhos (a lista de obras é da R6i) |
| M-74 | O cartão da citação só existe para o mouse | Resolvido no desenho: R3c (a janelinha também abre pelo teclado) | Etapa 6: **feito na R6i** |
| M-75 | As bordas dos campos e dos cartões quase não se veem | Etapa 4 (cor é decisão do Francisco). **Não aparece nos cinco textos; o destino é o do mapa** | — |
| M-76 | Alvos pequenos | Etapa 4. **Não aparece nos cinco textos; o destino é o do mapa** | — |
| M-77 | A aba da gaveta aponta para um painel que não existe | Resolvido no desenho: R3c; R2d-1 já fez a aba apontar para um painel que existe | Etapa 6: **feito na R6a** |

## 6. A conta das tarefas T1 a T8

A linha de base é a do mapa (seção 6), contada pelo caminho mais curto que a tela mostra. A coluna "No esboço" é a mesma contagem sobre o desenho. **Nada foi medido com cronômetro nem com leitor de tela:** são estimativas. A medida de verdade, com o roteiro do Francisco e os colegas, é da etapa 6. Onde duas partes contaram a mesma tarefa, vale a mais nova.

| Tarefa | Hoje | No esboço | Contado em |
| --- | --- | --- | --- |
| **T1a.** Um artigo em ABNT até a primeira frase | 8 passos, 3 trocas de mão, 1 interrupção, 7 linhas de explicação | 4 passos, 1 troca (nenhuma pelo teclado), 0 interrupções, 0 explicações. "Novo trabalho" › "Artigo" › o título › Enter | R3e |
| **T1b.** Um trabalho a partir de um .docx | 9 passos, 3 trocas, 1 interrupção, 1 aviso | 4 passos, 1 troca, 0 interrupções, 0 avisos. "Importar…" › o arquivo › "Abrir" › Enter | R3e |
| **T2.** Título, dois parágrafos, lista, nota, tabela 2 × 3, mover um parágrafo, modo foco | 15 passos, 4 trocas, 1 interrupção | 8 passos, 0 trocas, 0 interrupções. Tudo pelo teclado: "/tít", "- ", Alt+N, "/tabela 2x3", Alt+↑, Alt+M. Só o modo foco: o texto não pula mais 84 px | R3b (e R3a, no foco) |
| **T3a.** Citar com página | 1 passo | 1 passo ("@silva 45" e Enter) | R3c |
| **T3b.** Citar duas obras juntas | 1 escondido, ou 4 à vista com o mouse | 1 (";pav" Enter); o ";" passa a aparecer na tela | R3c |
| **T3c.** "Segundo Pavan (2025)" | 1 | 1 (Shift+Enter) | R3c |
| **T3d.** Uma obra nova pelo DOI | 2 passos, 1 interrupção, 1 aviso | 2 passos, 0 interrupções, 1 aviso (a confirmação fica na lista) | R3c |
| **T3e.** O segundo autor de mesmo sobrenome | 1 passo e a leitura de até 8 linhas iguais | 1 passo ("@pavan l") | R3c |
| Uma obra nova sem DOI | Sair para a gaveta e um formulário de uns 30 campos | 2 passos e 3 campos, na frase | R3c |
| **T4a.** Capa, folha de rosto, resumo e sumário | 10 passos, 4 trocas | 4 passos pela "/" (0 trocas), ou 8 pelo "+ Adicionar" | R3b |
| **T4b.** Depois, uma epígrafe | 2 passos, 1 troca | 1 pela "/", ou 2 pelo "+ Adicionar" | R3b |
| **T4c.** Tirar uma peça | 2 passos, sem desfazer, o foco se perde | 2 passos (marcar, Delete), com Ctrl+Z; o foco vai para o bloco seguinte | R3b |
| Mover três parágrafos juntos | Um por vez: 3 × (Alt+F, 5 Tabs, Enter) | Shift+↓ duas vezes e Alt+↑: 4 teclas | R3b |
| **T5.** Configurar (a entrelinha da citação longa, o tamanho dos títulos 2, um parágrafo com outro alinhamento, desfazer uma, achar a margem) | 17 passos, 6 trocas, 4 interrupções, 2 avisos | 12 passos (3 + 3 + 3 + 1 + 2), 3 trocas, 2 interrupções, 3 avisos (um por mudança, na barra de baixo, nenhum de norma). A estimativa da R3a (perto de 13 passos e 2 trocas) foi trocada por esta | R3d |
| Mudar a entrelinha de todas as citações longas | Alt+F, achar o grupo, o valor; o Esc não fecha | Clicar na citação, a seta do campo, o valor: 3 passos | R3d |
| Trocar o estilo de citação para Vancouver | Configurações › Citações › "Como citar?" (quem procura em "Modelo" não acha) | O selo e "Vancouver": 2 passos | R3d |
| Mudar o tema | No cabeçalho do Painel ou no menu Arquivo | Arquivo › "Preferências…" › "Escuro": 3 passos | R3d |
| **T6.** Trazer e levar obras | 34 passos, 9 trocas, 5 interrupções, 7 avisos | Perto de 20 passos, 2 trocas, 5 avisos. Importar (4), editar na Biblioteca (3), levar as obras de um trabalho a outro (6; hoje, 43 cliques ou 15 passos pelo arquivo), apagar uma sem uso (3), apagar uma em uso (3; hoje não dá). Estimativa antes do botão "Selecionar" (um clique a mais) | R3c |
| **T7.** Exportar em PDF e em Word e achar os dois | 8 passos, 2 trocas, 4 interrupções, 3 avisos (4 num trabalho antigo) | Na primeira vez: 8 passos, 2 avisos. Depois: 6 passos, 0 trocas, 2 interrupções, 2 avisos. Alt+X › Enter; Alt+X › "Word" › Enter; Alt+X › "Mostrar na pasta". Os avisos não empurram o texto nem se somam ao de "o modelo mudou" | R3e (a R3a contou antes: 8 passos, 2 avisos) |
| Achar um arquivo exportado na semana passada | Não há como pelo Apud | 2 passos (Alt+X › "Mostrar na pasta") | R3e |
| **T8.** Organizar (criar uma pasta, pôr dois trabalhos, renomear, apagar a pasta, achar o trabalho aberto por último, fazer um modelo) | 23 passos, 3 trocas, 6 janelas, 3 explicações | 16 passos, 3 trocas, 4 janelas, 0 explicações. Nova pasta (3); selecionar dois e arrastar (4); renomear (4); apagar a pasta (3); o último é o primeiro cartão (0); novo modelo (2) | R3e |
| Abrir o trabalho de ontem que está numa pasta | 2 passos e lembrar a pasta | 1 passo (clicar no cartão dele) | R3e |
| Apagar um trabalho e desfazer | 3 passos; para voltar, só pela Lixeira do Windows | 2 passos para apagar, 1 para desfazer | R3e |
| Do primeiro botão até o texto, pelo Tab | 23 paradas (107 com a Abertura aberta) | 8 paradas (9 com a marca de estado) | R3a |

## 7. O que funcionava bem e ficou

- **O cabeçalho e a moldura:** o cabeçalho com o título e o modelo, os menus, os três ícones da direita, o "Salvo às 20:22" sem barulho, a moldura parada, o foco sempre visível no Painel (R3a, R3d, R3e).
- **Escrever:** cada peça entra no lugar da norma; o foco vai para o primeiro campo da peça nova; a Abertura recolhida é uma linha que diz o que tem; a lista só oferece como nova a peça que ainda falta; a "/" e os atalhos de tipo (Ctrl+Shift+1 a 8); o "@" para citar; os atalhos das colunas (Alt+E, Alt+P, Alt+R, Alt+O), o Alt+X e o Alt+M; a Prévia ao lado (R3a, R3b).
- **Citar:** "@coelho 12" e Enter; o autor na frase com Shift+Enter; o ";" que junta outra obra; o DOI com dois Enter; a citação mostrada "NA NORMA" antes de confirmar; o Esc que devolve o cursor ao texto; "Editar" e ⋯ em cada obra; "citada 1 vez" e "usada em…"; a busca por DOI, ISBN, endereço ou título num campo só; a confirmação de apagar uma obra sem uso; a lista marcável de importar, com a obra repetida que não entra de novo; o campo, o antes e o depois de uma obra que mudou (agora em "Destravar…") (R3c).
- **Configurar:** a janela de configurações com o foco na busca ao abrir, "Mais usadas" numa rolagem só, o Ctrl+, e a lista de assuntos que vira uma escolha a 1000 px; o caminho para o resto sempre à vista no pé do ⚙; "Todos os iguais" × "Só este"; a troca de modelo pelo selo, que vale na hora sem assustar; o Ctrl+Z que desfaz a mudança de configuração como desfaz uma letra; o ⚙ ao lado do bloco (R3a, R3d). **Nota (R4c, 15/12/2026):** "Mais usadas" passa a se chamar **"Geral"** (pedido do Francisco, R4b-3); a lista de assuntos vira uma escolha só abaixo de **uns 990 px**, e não 1000 px (R4b-5).
- **Começar e organizar:** o .docx que entra bem, com o resumo do que veio; os poucos dados obrigatórios, com o erro no lugar; o modelo que já vem marcado; a janela Exportar curta, com o PDF marcado, o Alt+X e o último formato lembrado; "Sai simplificado" só quando há; apagar um trabalho indo para a Lixeira do Windows; a pasta que nunca apaga trabalhos e diz isso; as janelas de nome com o foco no campo e o Enter; arrastar um trabalho até a pasta (R3e).

## 8. As partes de código que mexem no motor, no formato ou em onde os arquivos moram

A escolha do Francisco (14/12/2026): **as partes que mexem no motor, no formato ou em onde os arquivos moram rodam antes da etapa 4** (a direção visual). Tudo o que é só código de tela fica para a etapa 6, com o sistema de design. A ordem veio da R3e, e a R3f a conferiu contra o código (o que cada parte toca). Os nomes seguem os do plano: **R3g-1 a R3g-4**.

| Parte | O que muda | Formato | Conversão | Modelo | Roda ao mesmo tempo com |
| --- | --- | --- | --- | --- | --- |
| **R3g-1, a Abertura em blocos** (R3b) | A Abertura passa a ser guardada como blocos, na mesma lista do texto (hoje é `Documento.abertura.blocos`, à parte, sempre na ordem de `ORDEM_DA_ABERTURA`). Blocos novos: a página da Abertura (capa, folha de rosto, página de título), a linha de uma página (ligada a um dado do trabalho, ou livre) e as peças (epígrafe, dedicatória, agradecimentos, resumo, sumário, listas, ficha, errata, folha de aprovação). A quebra de página vira um bloco. O título repetido vira um bloco de título. O motor monta a Abertura na ordem dos blocos e sabe o "lugar da norma" de cada peça | Sobe `VERSAO_DO_FORMATO` (`src/documento/modelo.ts`) | Sim: a Abertura de um trabalho antigo vira blocos na ordem da norma, com as quebras no lugar. **O PDF tem de sair igual ao de antes:** é o teste da conversão. A cópia do modelo dentro de cada .apud também é convertida, se a forma dela mudar | Opus | R3g-3 |
| **R3g-2, a biblioteca manda, e o trabalho pode travar** (R3c) | A trava do trabalho inteiro (com a data) e a de cada obra, na ligação com a biblioteca (`LigacaoComABiblioteca`, `src/documento/referencias.ts`). A ligação deixa de perguntar: a cópia sem trava se atualiza sozinha. Uma obra "só neste trabalho". A biblioteca lembra as obras juntadas e as apagadas | Sobe `VERSAO_DO_FORMATO` e `VERSAO_DA_BIBLIOTECA` (`src/biblioteca/arquivo.ts`) | Sim: onde a pessoa já tinha respondido "manter a deste trabalho", a obra vira travada. O resto abre igual, e o PDF sai igual. O `.apudmodelo` não muda | Opus | Nenhuma (a R3e deixava a R3g-3 correr ao lado; ver a proposta abaixo). Depois da R3g-1: as duas sobem a versão do formato, uma depois da outra |
| **R3g-3, a subpasta "Arquivos do Apud"** (R3e) | A biblioteca, a pasta "Modelos" e as cópias de segurança vão para Documentos\Apud\Arquivos do Apud; a mudança dos arquivos de quem já usa, na primeira abertura depois da atualização (copiar, conferir, só então tirar do lugar antigo) | Nenhum | Não precisa converter trabalho nenhum. Mexe só em onde os arquivos moram | Opus | R3g-1 (a proposta da R3f; ver abaixo) |
| **R3g-4, a lista única de tipos** (R3e) | Os 4 tipos de hoje (`TIPOS`, `src/telas/trabalho.ts`) e os 7 esqueletos (`modelos/esqueletos/`, `src/esqueletos/`) viram uma lista só, de 9 tipos e "Sem tipo"; as seções saem dos arquivos de esqueleto de hoje, sem as dicas; "Trabalho de disciplina" e "Relatório de estágio" ganham as seções aprovadas | Pode subir `VERSAO_DO_FORMATO`, se o arquivo passar a guardar tipos novos | Nenhuma: os 4 tipos de hoje continuam valendo | Opus | Nenhuma. Depois da R3g-1 e da R3g-2 |

**Rodadas** (propostas pela R3f e confirmadas pelo Francisco em 14/12/2026, à noite, com os nomes R3g-1 a R3g-4): 1: R3g-1 e R3g-3 ao mesmo tempo; 2: R3g-2; 3: R3g-4. Se a R3g-3 entrar antes da R3g-1, a R3g-1 é refeita sobre o `main`.

**O que a conferência contra o código achou** (a R3f não mudou a ordem; propõe):
1. **A ordem fica a da R3e.** A R3g-1 vem antes da R3g-4 porque a R3g-4 reescreve o que a Abertura de cada tipo traz (`aberturaPadrao`, em `src/telas/trabalho.ts`), e a R3g-1 reescreve a Abertura. A R3g-1 e a R3g-2 sobem a versão do formato (os números atuais estão no código, em `VERSAO_DO_FORMATO` e `VERSAO_DO_ARQUIVO`): a segunda sobe sobre a primeira, e as duas cuidam da cópia do modelo que cada .apud leva.
2. **Proposta (confirmada pelo Francisco em 14/12/2026, à noite): a R3g-3 roda ao lado da R3g-1, e não da R3g-2.** A R3e deixava a R3g-3 correr ao lado de qualquer uma das duas. Mas a R3g-2 converte a biblioteca ao abrir, e a R3g-3 muda o lugar onde ela é lida e gravada (`ARQUIVO_DA_BIBLIOTECA` e `usar_biblioteca`, em `src-tauri/src/lib.rs`): as duas mexem na primeira abertura do mesmo arquivo. Com a R3g-1, que não toca a biblioteca, não há esse encontro.
3. **A R3g-3 leva a pasta "Modelos" inteira.** Os esqueletos que a pessoa salvou moram dentro dela hoje (`Pasta::abrir_esqueletos` abre a mesma pasta dos `.apudmodelo`), e as cópias de segurança já têm uma constante própria (`PASTA_DAS_COPIAS`, no pacote `arquivos`). Nada se perde: a R3g-4 é que decide o que fazer com os esqueletos salvos.
4. **O que o tipo muda no motor hoje** (resposta parcial à pergunta da R3e, para a R3g-4): o tipo entra em três lugares. Na regra "menos em artigo" da página nova antes do Título 1 (`comecaEmPaginaNova`, `src/modelos/titulos.ts` e `src/forma/depois.ts`), que **muda o PDF e o Word**; nos elementos que ligam sozinhos num trabalho novo (`aberturaPadrao`); e na pergunta da troca de norma (`src/telas/troca-de-norma.ts`). Os cinco tipos novos (estudo de caso, relato de experiência, projeto de pesquisa, resenha, fichamento) hoje cairiam em "não é artigo". A R3g-4 decide, com o Francisco, se algum deles se comporta como o artigo; isso não é conversão, mas muda o que o PDF faz num trabalho novo.

**O que fica para as telas (etapa 6),** com o sistema de design: a moldura e as peças comuns, as barras, a Abertura e o "+" na tela, a seleção de vários blocos e o desfazer único, a lista única de inserir, o modo foco, o Localizar e substituir, a janelinha da citação, o "@", a lista de obras e a Biblioteca, a janela de configurações e o Editor de modelo, a janela Preferências, a tela Trabalhos, "Novo trabalho", Importar e Exportar, e o que o Apud lembra (a pasta e o último arquivo exportado, que moram com as preferências do programa).

## 9. O que ficou para a etapa 4, para a etapa 6 e para depois da V2

**Para a etapa 4 (a direção visual): feita em 14 e 15/12/2026** (R4a; R4b-1 a R4b-6), fechada no repositório na R4c (15/12/2026). O documento das decisões é `documentos/consulta/reforma-decisoes-visual.md`; cada ponto abaixo está respondido lá.
- ~~**A moldura (R3a):** a largura final da coluna do texto (640 px no esboço, perto dos 62 a 68 caracteres); a animação do deslize do texto e do sumiço das barras no modo foco; se o aviso na barra de status é visível o bastante (a alternativa é um cartão no canto de baixo, à direita); a cor do ⚙ de um bloco diferente do modelo.~~ **Feito:** 580 px; a animação (0,24 s, gavetas) e o cartão no canto (R4b-2); o ⚙ em cobalto (R4b-2).
- ~~**Escrever (R3b):** a cor dos três tons do modo foco (os outros parágrafos ficaram de propósito abaixo de 4,5:1, uns 2,3:1); um ícone de lixeira para "Apagar" e um de largura de colunas para "Larguras…"; o desenho final do "+" entre os elementos e da linha de quebra de página; o contorno da página selecionada como um bloco.~~ **Feito:** a tabela de cores (seção 5 do documento do visual), os ícones da Iconoir e da Lucide (seção 4) e o desenho do "+" e da quebra (R4b-2).
- ~~**Citar (R3c):** o desenho do "Selecionar" e da barra das obras selecionadas (o Francisco achou feio); a marca da biblioteca (a estante), a marca "faltam dados" e o cadeado aberto e fechado; se a janelinha da citação ganha uma ponta apontando para a citação; a cor da citação selecionada; o destaque de "Usada em"; **M-28**, o espaço antes da pontuação, com "a citação mais quieta no texto".~~ **Feito:** o cartão no pé (R4b-3); as marcas (R4b-3 e R4b-6); sem ponta (R4b-3); o contorno na citação selecionada (R4b-3); "Usada em" como ligação em cobalto (R4b-3); M-28 (R4b-3).
- ~~**Configurar (R3d):** a cor e o tamanho do ponto de "diferente da norma" (6 px no esboço; o alvo do clique é maior que o ponto) e se ele se confunde com o ponto de "Salvo às 20:22"; os ícones dos assuntos na janela de configurações; o desenho da etiqueta do "Ver elementos" e do número de palavras na moldura; se as listas sem caixa e os campos com caixa, lado a lado, ficam bem.~~ **Feito:** o ponto saiu — é só a cor do valor (R4b-3); os ícones dos assuntos (R4b-3); a etiqueta do "Ver elementos" (R4b-3); as listas sem caixa ficaram bem ao lado dos campos com caixa (R4b-3).
- ~~**Começar e organizar (R3e):** o desenho dos cartões e da prévia, do "Selecionar" e da barra de seleção (é a mesma peça da R3c); o ícone das Preferências, que não pode se confundir com o ⚙ ao lado dos blocos; a marca do trabalho de onde se saiu; a diferença entre o foco e o marcado na lista de tipos (M-4); quantos cartões por linha em janelas maiores que 1400 px.~~ **Feito:** os cartões, a prévia e o cartão de "Selecionar" (R4b-4); o ícone das Preferências (R4b-1, corrigido na Biblioteca pela R4b-6); a marca do trabalho de onde se saiu (R4b-4); M-4, na lista que abre (R4b-4); 5 a 7 colunas conforme a largura (R4b-4).
- ~~**Do mapa:** M-75 (as bordas dos campos e dos cartões) e M-76 (os alvos pequenos).~~ **Feito:** seção 10 do documento do visual.

**Para a etapa 6 (aplicar, e conferir com leitor de tela):**
- Conferir com leitor de tela (o Narrador ou o NVDA): a ordem do Tab, o F6 e a leitura dos avisos (R3a); a seleção de vários blocos, a lista de inserir e os botões de ícone (R3b); a lista do "@", a obra que abre no lugar, a seleção e o cadeado (R3c); o campo com lista, o ponto, os quatro botões do alinhamento e a janela de configurações (R3d); a tela Trabalhos (os cartões e o arrastar pelo teclado), a janela "Novo trabalho" e a janela Exportar (R3e).
- Medir de novo as tarefas T1 a T8 com o roteiro do Francisco e os colegas (R3e).
- O código de tela de tudo o que a seção 3 desenhou e a seção 8 deixou para esta etapa.

**Para depois da V2 (com lugar marcado nos quadros):**
- A busca geral **Ctrl+K**: no texto, e no campo "Buscar trabalho" do Painel, onde depois acha também trabalhos, obras (com a mesma linha e "Citar" e "Editar"), modelos, ações e configurações pelo nome (R3b, R3c, R3d, R3e).
- A **nota no pé da página**, dentro do editor, e o "@" dentro dela (R3b, R3c).
- **"Ir até a citação"** (as setas da janelinha da referência; no esboço elas já andam, só para mostrar o lugar) (R3b, R3c).
- **Clicar na Prévia** leva ao trecho no editor; num parágrafo da Prévia, a barra já mostra os valores dele (R3b, R3c, R3d).

## 10. As perguntas "a conferir" e "a decidir" no código

Cada pergunta que a etapa 3 deixou para o código, com a parte que a responde. **As pendências (`documentos/pendencias.md`) guardam esta lista** nos grupos das partes.

| Pergunta | De onde veio | A parte que responde |
| --- | --- | --- |
| Tirar a quebra depois da epígrafe ou da dedicatória, que a norma põe no pé da página: como o motor se comporta? Se estragar a página, essa quebra também vira fixa | R3b, "A testar no código" | R3g-1: **a quebra é fixa** (a dedicatória e a epígrafe ocupam a folha inteira; sem a quebra, a página nova sai assim mesmo, testado no PDF) |
| Onde ficam `abertura.guardados` e `semIdentificacao` depois de a Abertura virar blocos: um lugar novo, ou onde estão, só para a conversão | R3b | R3g-1: **no documento, ao lado da lista** (`Documento.guardados` e `Documento.semIdentificacao`) |
| Como o motor diz o "lugar da norma" de cada peça (para a marca de "diferente" e para inserir), e como monta a Abertura na ordem dos blocos | R3b | R3g-1: na ordem da lista; o lugar da norma em `src/forma/lugar-da-norma.ts` (a ordem da NBR 14724, a página nova pelo modelo e as quebras fixas) |
| Um .apud editado em outro computador, com outra biblioteca: a cópia mudou lá e a biblioteca daqui também. A regra "a biblioteca manda" faria a mudança de lá se perder sem aviso. A parte propõe o que acontece (por exemplo, a obra chegar travada) | R3c, "A decidir no código" | R3g-2 |
| Depois de uma correção chegar sozinha a outro trabalho, o Ctrl+Z desse trabalho não a desfaz. Basta, ou o trabalho precisa de um lugar que diga "esta obra mudou em 14/12"? | R3c, "A decidir no código" | R3g-2 |
| A pasta da pessoa com o mesmo nome que "Arquivos do Apud" | R3e, "A conferir no código" | R3g-3 |
| A pasta dos trabalhos trocada nas Preferências: a subpasta vai junto? | R3e | Etapa 6 (as Preferências). A R3g-3 fez os lugares da subpasta saírem só da pasta dos trabalhos, para o "Trocar…" herdá-los |
| Os esqueletos que a pessoa salvou, que hoje moram na pasta "Modelos": o que fazer com eles quando "Salvar como esqueleto…" sair (os arquivos dela não se apagam) | R3e | R3g-3 (onde moram) e R3g-4 (o que fazer) |
| O que o tipo muda no motor hoje, e o que cada tipo novo faz ali (a seção 8 já diz o que se achou) | R3e | R3g-4 |
| O valor escrito à mão (1,15; 13 pt): o modelo e o motor aceitam qualquer número nessas propriedades, ou só os valores da lista? Se só os da lista, isso mexe no motor (sem conversão). **A leitura de hoje:** o ⚙ e o painel já têm "Personalizar…" nas linhas de medida e de espaço (decisão 18); falta ver, propriedade por propriedade, a entrelinha e o tamanho. Se faltar, vira uma parte do motor antes da etapa 4, e o PR da R3f avisa o Francisco | R3d | O primeiro prompt de tela da etapa 6 (a fonte única das linhas de configuração), com a conferência feita antes; se mexer no motor, uma parte própria, antes da etapa 4 |
| Onde o e-mail para o Crossref é guardado hoje. Se for junto de uma obra ou de um trabalho, quem já o preencheu não pode perder | R3d | Etapa 6 (a janela Preferências) |
| A APA e os outros modelos: o esboço só mostra o "diferente da norma" na ABNT; a conta tem de valer para o modelo de cada trabalho, como hoje | R3d | Etapa 6 (o ponto e a janelinha) |
| O "Desfazer" de apagar um trabalho: o Apud consegue tirar um arquivo da Lixeira do Windows? Se não, o trabalho espera os 8 segundos do aviso antes de ir para a Lixeira | R3e | Etapa 6 (apagar e desfazer) |
| Salvar por cima de um arquivo aberto no Word dá erro; o aviso de erro só some pelo ✕ | R3e | Etapa 6 (Exportar) |
| A prévia da primeira página: o custo de fazê-la a cada gravação, e o que aparece num trabalho que ainda não tem prévia | R3e | Etapa 6 (a tela Trabalhos) |
| Se o Apud guardar por trabalho o que estava aberto, a Prévia ampliada não entra (ela sempre abre nos 560 px) | R3a | Etapa 6 (a moldura): **feito na R6e** |
| A regra de onde a frase começa e acaba no modo foco (ponto, interrogação, abreviaturas como "p." e "et al.") | R3b | Etapa 6 (o modo foco) |
| A linha do cursor fica na mesma altura ao deslizar ou ajustar o texto | R3a | Etapa 6 (a moldura) |
| O campo aberto com o menu junto: ao clicar no campo do tamanho ou da entrelinha, o menu abre para a escolha "Todos os iguais · Só este" ficar à vista (no Word a lista só abre pela seta) | R3d | Etapa 6 (a barra) |
