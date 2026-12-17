# Estado da V2: R6c (a Abertura, a tabela e as figuras)

Modelo: o prompt pediu **Sonnet**; a parte rodou no **Opus 5.5** (a conversa já estava nele, e o Francisco não pediu a troca). Trilha A, depois da R6b. **A próxima da trilha:** R6d (o modo foco e o Localizar e substituir).

## O que mudou
O estilo novo está em dois arquivos, os dois na lista de telas refeitas do `src/pecas/estilo-das-pecas.test.ts`: `src/estilo/tabela-e-figura.css` (a barra de contexto, a tabela e a figura) e `src/estilo/abertura.css` (a Abertura). Saíram inteiros `abertura-em-blocos.css` e `capa-e-folha-de-rosto.css`; as regras da Abertura saíram de `abertura-recolhida.css`, `dados-do-trabalho.css` e `partes-do-trabalho.css` (e as da tabela e da figura, de `citacao-longa-nota-figura-tabela.css`, `abertura-recolhida.css` e `biblioteca.css`). O que mora dentro do ⚙ (a janelinha, que é da R6k) ficou em `dados-do-trabalho.css`, como estava.

### A barra de contexto (M-14)
1. **As barras que flutuavam sobre o bloco saíram** (`BarrasDoBloco.tsx`). A barra da tabela, da figura, da página em branco e do índice mora agora **dentro da barra de ferramentas, no lugar dos botões de inserir** (`src/editor/barra-de-contexto.ts` diz quando ela aparece). Com ela à vista, "Ver elementos" fica só com o ícone, para caber.

### A tabela e a figura (M-13; pendências 19 e 24)
2. **A tabela, a 1400 px:** "Tabela ▾" (ou "Quadro ▾"), que só troca Tabela por Quadro, e oito à vista com nome para o mouse e para o leitor de tela: Linha abaixo, Tirar a linha, Coluna à direita, Tirar a coluna, Juntar células, Separar células, "Propriedades…" e Apagar. O ícone que não pode ser usado fica apagado e diz por quê no nome ("Tirar a coluna: a tabela precisa de pelo menos uma coluna").
3. **A 1000 px** (abaixo de 1360 px): ficam "Tabela ▾", "Linha abaixo", "Coluna à direita" e "Apagar"; o resto vai para dentro do "Tabela ▾", com "Propriedades da tabela…" no fim.
4. **"Propriedades da tabela"** (revisão das fotos): o Francisco achou o "Tabela ▾" com todas as opções "mal acabado" e pediu algo mais parecido com o Word e o Google Docs. Os dois juntam essas opções numa janela de propriedades, em seções. Agora é uma janelinha (`src/editor/PropriedadesDaTabela.tsx`), só com peças comuns: **Colunas** (as larguras), **Células** (alinhar o texto: Modelo, Esquerda, Centro, Direita), **Linhas** (a primeira linha como cabeçalho e o fio embaixo da linha do cursor, como interruptores), **Fonte** ("Elaborado pelo próprio autor" e "Fonte da obra…") e, num trabalho em duas colunas, **Página** ("Ocupar as duas colunas"). Tudo vale na hora, e o Ctrl+Z desfaz.
5. **A tabela no texto:** letra `texto-tabela`, cabeçalho em `tabela-cabecalho`, linhas em `tabela-linha`; a célula do cursor ganha um contorno em `destaque`. "Fonte da obra" é uma janelinha com as peças comuns.
6. **A figura** (`BarraDaIlustracao.tsx`): "Figura ▾", "Trocar…", "Largura ▾", "Fonte…" e Apagar; a 1000 px, só "Figura ▾" e Apagar. A legenda e a fonte com as variáveis novas.

### A Abertura (M-10, M-29 a M-35)
7. **A linha "Abertura"** (38 px, canto de 10 px): a seta, o nome, o que ela tem ("capa, folha de rosto…") e, à direita, **"+ Adicionar"**. É a mesma aberta ou recolhida; o "· Editar" e o divisor "Texto" saíram (o texto começa logo abaixo).
8. **Cada página num cartão** (`superficie`, linha `linha`, canto de 10 px), com a faixa de 42 px no alto: o nome em maiúsculas pequenas e, à direita, as etiquetas e "Usar um PDF…" (na capa e na folha de rosto). O cartão selecionado (clique, foco dentro ou ⚙ aberto) leva o contorno do bloco selecionado, e o nome vira `destaque`. O ⚙ (e a alça da página em branco) ficam na margem, fora do cartão.
9. **As linhas da capa, da folha de rosto e da página de título:** o nome do campo à esquerda (132 px, `letra-apoio`, `texto-2`) e o valor em `texto-citacao-longa` (17 px); o título em negrito; altura mínima de 36 px. As três faixas (alto, meio, pé) se separam por um fio; o nome delas fica só para o leitor de tela.
10. **O "+" entre os elementos (M-29, M-31):** entre dois cartões e entre duas linhas da folha, uma linha de 1 px em `linha-mais` com o círculo de 20 px em `destaque`, que aparece com o mouse em cima ou com o foco do teclado. Entre dois cartões, o "+" oferece **só o que a norma põe naquele lugar** (`src/telas/mais-da-abertura.ts`), mais "Página em branco" e, onde se tirou, "Quebra de página". Entre as linhas da folha, oferece os dados do trabalho que faltam, "Texto só nesta folha" e a logo (só se a folha não tem uma).
11. **A quebra de página entre dois cartões:** linha tracejada em `quebra` com "quebra de página" no meio; a fixa (depois de um elemento que ocupa a folha inteira) leva o cadeado; a que se tira leva o ✕ (e o Delete, com o foco nela).
12. **Delete no cartão selecionado (M-30)** tira o elemento, com o aviso "… saiu da abertura." e o "Desfazer". Com o cursor num campo, o Delete apaga a letra, como sempre.
13. **A barra de ferramentas segue o cursor (M-10):** com o cursor num cartão, o campo do tipo diz o elemento ("Capa", "Resumo (Português)"), o Desfazer e o Refazer são os da Abertura, e o negrito, o itálico e o sobrescrito valem no campo do cursor (`src/editor/foco-na-abertura.ts`). As listas ficam apagadas, e os botões de inserir saem.
14. **O sumário mostra o sumário (M-34):** os títulos do texto, com o número que o modelo põe e um degrau por nível; o clique leva o cursor ao título.
15. **O título repetido (M-35)** é um título: igual a um Título 1 do texto (o mesmo tamanho e a mesma letra, à esquerda) e com o jeito de um bloco: selecionado, o contorno do bloco e o nome "Título repetido" na margem (também com o mouse em cima e com "Ver elementos"); Delete tira; "só este" o deixa riscado, com "Repetir aqui". (Na primeira versão ele ficava centrado e mudava de cor ao ser clicado; o Francisco achou "fora do padrão do editor".)
16. **Sem explicação solta (M-33):** as frases que ficavam dentro dos cartões viraram etiquetas no alto ("vazio", "no alto da primeira página", "a APA não pede") ou a dica do mouse.

## O que a sessão decidiu por não estar nos documentos
Para o Francisco conferir nas fotos.
1. **"Ver elementos" só com o ícone** quando a barra de contexto está à vista (sem isso, a barra não cabia a 1400 px com a tabela).
2. **As opções da tabela que não são ícone** (as larguras, o alinhamento das células, o cabeçalho, o fio, a fonte, as duas colunas) ficam na janelinha "Propriedades da tabela", aberta por "Propriedades…" (um botão com texto: não há ícone para ele no desenho). O nome é o do Word e do Google Docs.
3. **O "+" entre cartões só oferece o que cabe ali.** As listas de cada espécie (de gráficos, de quadros…) e "Outro idioma" do resumo ficam só no "+ Adicionar", para o "+" não virar uma lista comprida.
4. **Os nomes das faixas** ("Topo", "Meio", "Pé") não aparecem na tela (o quadro não os mostra); ficam para o leitor de tela, e um fio separa uma faixa da outra.
5. **"Usar um PDF…"** fica no alto do cartão da capa e da folha de rosto; a página em branco continua com o dela no ⚙ (o cartão dela é só o nome).
6. **O título repetido que o texto já tem** (o texto começa pelo título): a linha cinza "O texto já começa pelo título" saiu (M-33); não aparece nada.
7. **A banca por dentro** (a folha de aprovação) também mora em Configurações › Dados: ela fica com o estilo de lá até essa tela ser refeita, para a R6c não mexer numa tela de outra parte.

## Erros corrigidos, cada um com o teste
- **"Símbolo" passava por cima de "Significado" e "RAPS" quebrava** na lista de siglas e na de símbolos (M-32): a coluna era a estreita, a mesma de "Folha" e "Linha" (`src/telas/telas-3j2.test.ts`, `src/telas/tabela-da-abertura-css.test.ts`).
- **Com o cursor num campo da Abertura, o negrito ficava apagado até a primeira tecla** (achado no Chrome): a barra lia as marcas do campo só quando ele mudava (`src/telas/moldura/barra-de-contexto.test.tsx`).
- **O campo do tipo dizia "Parágrafo" com o cursor numa figura** (`src/editor/barra-da-ilustracao.test.tsx`).
- **O "Tabela ▾" cortava "Primeira linha é o cabeçalho" com reticências** (achado nas fotos): o menu passou de 264 para 304 px; depois, as opções saíram do menu para "Propriedades da tabela", e o 304 ficou no "Figura ▾" (`src/editor/barra-da-ilustracao.test.tsx`).
- **O título repetido fora do padrão do editor** (o Francisco, nas fotos): centrado, com fundo ao passar o mouse e a cor de destaque ao ser clicado (`src/telas/titulo-repetido-selecionado.test.ts`, `src/telas/telas-3j2.test.ts`).
- **O "Tabela ▾" mal acabado** (o Francisco, nas fotos): uma lista comprida, com várias linhas acesas ao mesmo tempo; agora o menu só troca Tabela por Quadro, e o resto está em "Propriedades da tabela" (`src/editor/barra-da-ilustracao.test.tsx`).

## As variáveis de antes da reforma (para a R6n)
Nenhuma saiu do `tema.css` nesta parte, e nenhuma perdeu todo o uso: as que as regras removidas usavam (`--tinta`, `--tinta-suave`, `--borda-forte`, `--borda-antes`, `--folha-antes`, `--cab`, `--hov`, `--chip`, `--chip-borda`, `--destaque-claro`, `--aviso-texto`, `--aviso-realce`, `--papel` e as medidas sem `[escala]`) seguem usadas por outras telas.

## O que ficou para outras partes
- O que abre no ⚙ de um cartão e de uma linha da Abertura: **R6k**. A lista do "+ Adicionar" continua a de antes por dentro (o Resumo com os idiomas e "Outro idioma" não cabem na peça `Menu`), com a cara do menu (pendência 31 da etapa 6).
- A banca por dentro: com a tela de Configurações.
- O modo foco: **R6d**.

## Testes
Novos: `src/telas/abertura-em-cartoes.test.tsx` (o "+" entre cartões e entre linhas, a quebra que se tira e a fixa, o Delete com "Desfazer", o Delete num campo, a barra que segue o cursor, o sumário), `src/telas/mais-da-abertura.test.ts` (o que cada vão oferece), `src/telas/moldura/barra-de-contexto.test.tsx`, `src/editor/celula-do-cursor.test.ts`; refeitos para a barra nova: `barra-da-ilustracao.test.tsx`, `quadro-na-tela.test.ts`, `fonte-da-obra.test.ts`, `barra-da-pagina-em-branco.test.tsx`; ajustados para a Abertura nova: `nome-da-folha-na-abertura.test.tsx`, `telas-novas.test.ts`, `telas-3j2.test.ts`, `titulo-repetido-selecionado.test.ts`, `tabela-da-abertura-css.test.ts`, `barra-de-status.test.tsx`; pares novos no `contraste.test.ts` (texto e destaque sobre `tabela-cabecalho`; `falta-letra` sobre `superficie`).

**No Chrome** (Chromium, pelo Playwright), com o trabalho de teste em ABNT e o artigo de teste em APA: nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido; a Abertura aberta e recolhida, o cartão selecionado, o "+" com o mouse e o menu dele (entre cartões e entre linhas), o "+ Adicionar" aberto, a quebra selecionada, o cursor num campo, o ⚙ de um cartão; a tabela selecionada, com o "Tabela ▾" aberto, e a figura selecionada; sem erros no console. **Comparado com o `main`** (por diferença de pixels): a tela Trabalhos sai igual; Configurações › Dados sai igual (muda só o fundo); o texto desce uns 40 px (a linha "Abertura" ficou mais alta).

**O PDF, o Word e o Markdown não mudam:** a parte não mexe no conversor; os gabaritos do `npm run conferir-tudo` passaram.

## A conferir no Windows
1. **Montar uma Abertura do zero:** num trabalho novo em ABNT, use "+ Adicionar" para pôr a capa e a folha de rosto. Passe o mouse entre os dois cartões: aparece o "+". Clique nele e ponha uma Dedicatória: ela entra no lugar da norma. Passe o mouse entre duas linhas da capa e ponha o "Orientador".
2. **A quebra de página:** ponha um Resumo em inglês depois do Resumo em português. Clique no ✕ da quebra entre os dois: ela some. Clique no "+" entre eles e escolha "Quebra de página": ela volta. Entre a capa e a folha de rosto, a quebra tem o cadeado e não sai.
3. **Delete num cartão:** clique no nome de um cartão (ele fica com o contorno azul) e aperte Delete: ele sai, e o aviso tem "Desfazer". Clique em "Desfazer": ele volta com o texto.
4. **A barra segue o cursor:** clique dentro da Dedicatória: o campo do tipo diz "Dedicatória"; selecione uma palavra e clique no negrito.
5. **O sumário:** clique num título do sumário: o cursor vai até ele, no texto.
6. **A tabela a 1000 px:** deixe a janela estreita, clique numa tabela: a barra mostra "Tabela ▾", Linha abaixo, Coluna à direita e Apagar; o resto está no "Tabela ▾".
7. **O PDF não mudou:** exporte o PDF de um trabalho seu de antes (em ABNT e em APA) e compare com o de antes: deve sair igual.
