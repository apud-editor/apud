# R7c: a lista final da revisão

Feita em 19/12/2026 (Fable 5.2), sobre o `main` do PR #238. É a terceira e última parte da etapa 7. **O programa não mudou.** Só um arquivo de teste mudou, por escolha do Francisco (a linha 78). Esta lista junta três origens numa só:

- **R7a**, a revisão da escrita (`R7a-escrita.md`): 38 problemas.
- **R7b**, a revisão de começar, organizar, das obras e do código comum (`R7b-organizar-obras-codigo.md`): 22 problemas.
- **P**, a análise da interface feita no Projeto em 19/12/2026 (`analise-do-projeto.md`): 34 problemas.

Falta a quarta origem, **o uso do Francisco no Windows**: o roteiro ainda não foi feito. O que vier dele entra depois, no Projeto.

## Resumo

**A conta.** As três origens somam 94 achados. Com a marca de "Selecionar" (já decidida) e dois achados soltos (um visto de passagem pela R7b e um teste instável visto no PR #237), são 97. Juntando os repetidos, ficam **79 linhas**:

| Peso | Linhas | O que quer dizer |
| --- | --- | --- |
| Alto | 3 | Impede uma tarefa ou perde o que foi escrito |
| Médio | 27 | Atrapalha uma tarefa comum, ou impede quem usa o leitor de tela ou só o teclado |
| Baixo | 49 | Acabamento |
| **Total** | **79** | |

**Para onde vai cada linha:** 5 foram feitas na R7u, que já está no `main` (entre elas, as 3 altas; de duas sobrou um resto, que está nas partes D e F); 1 foi feita nesta parte (o teste instável da linha 78); 55 são correções que não dependem de resposta, em 8 partes propostas; 18 dependem de uma das 15 perguntas abaixo.

**Os mais graves que faltam.** Um resto alto: a coluna Referências do trabalho ainda joga fora a obra que estava sendo escrita quando a coluna fecha (o resto da linha 5; a R7u corrigiu a janela da Biblioteca). Depois, todos médios, nesta ordem: o trabalho que não salva e só avisa com uma letra pequena (linha 49); a obra apagada da Biblioteca que volta sozinha (64); o Tab no texto que pula para a lista de referências (11); os menus que deixam o foco fora do texto (10); o Localizar que não acha o que está nas citações (59); e o artigo em ABNT que sai sem título e sem autor (65, que depende da pergunta 7).

**As causas comuns.** Quase tudo vem de 13 lugares:
1. As listas que abrem no texto ("@", ";", "/" e "#"): a peça fecha antes de escolher, e a lista ficou comprida.
2. As janelinhas não seguem uma regra só: o Esc, o "OK", a altura e o alcance mudam de uma para a outra.
3. O foco: ao abrir, fechar ou escolher, ele não vai para o lugar certo ou não volta ao texto.
4. O nome que o leitor de tela ouve: botões sem nome e áreas sem ponto de referência.
5. A janela estreita e a margem curta: o que não cabe fica por cima do vizinho ou é cortado.
6. Frases de explicação e nomes que não se explicam (a regra 8 da reforma).
7. O peso dos botões e os sinais: azul cheio, vermelho cheio e pontos iguais para coisas diferentes.
8. Os avisos: o Apud não avisa, avisa longe ou avisa por pouco tempo.
9. O editor e a Prévia não acompanham quem escreve (a regra 9).
10. Regras de dados e de norma, que moram no motor e não na tela.
11. O Editor de modelo ficou com a tela de antes da reforma.
12. O que a análise propõe a mais: menus e telas grandes.
13. Código que sobrou e testes.

**As perguntas.** São 15. Treze vêm do prompt: as oito que ele nomeia e as cinco propostas da análise que mudam algo que o Francisco já aprovou. Duas apareceram ao juntar as listas, porque mexem na disposição de uma tela: o menu Ajuda com o menu Arquivo (pergunta 13) e as fileiras da gaveta Referências (pergunta 12). Nenhuma proposta que reabre uma decisão entrou como correção.

**Conferido no app.** Tudo o que só a análise viu e tudo o que as origens contavam de jeitos diferentes foi refeito no app (o `main` do PR #238, no Chrome, com o trabalho de teste), com o mouse de verdade. **Só um achado não se repetiu e saiu** (o botão sem nome no índice do Editor de modelo; ver "O que saiu da lista"). A conferência achou três coisas novas, que estão nas linhas 1, 4 e 8. Depois que a R7u entrou no `main`, as cinco correções dela foram refeitas do mesmo jeito: as cinco conferem, e o que sobrou está nas linhas 4 e 5.

## Como ler a lista

- **Nº:** o número próprio desta lista. As partes de correção e as pendências apontam para ele.
- **Origens:** de onde veio. "R7a M3" é o problema M3 da R7a; "R7b 5.1" é o 5.1 da R7b; "P7" é a linha 7 da análise do Projeto. A Prévia da R7a também usa "P1" a "P4": aqui eles aparecem sempre como "R7a P1", para não confundir.
- **Peso:** alto, médio ou baixo, como na tabela do resumo. A análise do Projeto usa quatro pesos (crítica, alta, média, baixa); aqui cada um foi posto na régua de três. Onde as origens discordavam, a escolha e o motivo estão em "Onde os pesos mudaram".
- **Situação:** "feito nesta parte" (só a linha 78); "feito na R7u" (corrigido na R7u, que já está no `main`; o registro é `documentos/estado/R7u.md`); "feito na R8a" (o registro é `documentos/estado/R8a.md`), "feito na R8b" e as outras partes da etapa 8 (o registro é `documentos/estado/<parte>.md`); "parte A" a "parte H" (a parte proposta); "pergunta 4" (espera a resposta); "decidido" (o Francisco já escolheu).

## As perguntas para o Francisco

Cada pergunta diz como está hoje, as opções com o que se ganha e o que se perde, e o que eu recomendo. Em toda mudança de desenho, as opções são mostradas em foto antes do código.

### Escrever

**1. O Enter num item vazio de lista deve criar um parágrafo novo?** (linha 56)
- Hoje: o item some e o cursor vai para o começo do bloco de baixo. A frase seguinte gruda no parágrafo ou no título que vem depois ("1 depoisIntrodução"). Foi feito assim de propósito (R0c-6), para não sobrar um parágrafo vazio.
- **A. Criar o parágrafo novo, como no Word e no Google Docs.** Ganha: a frase entra no lugar certo. Perde: se a pessoa não escrever nada ali, fica um parágrafo vazio na tela (ele não sai no PDF).
- B. Criar o parágrafo só quando o bloco de baixo é um título. Ganha: resolve o caso que estraga o título. Perde: a mesma tecla passa a fazer duas coisas.
- C. Deixar como está. Perde: o título estragado continua acontecendo.
- **Recomendo A.**

**2. "/tabela 2x3", Alt+N (nota) e Alt+T (tabela) entram?** (linha 57)
- Hoje: nenhum dos três existe, e a etapa 3 contava com eles ("8 passos, todos pelo teclado"; hoje são uns 10).
- A. Os três. Ganha: a conta prometida. Perde: "/tabela 2x3" pede que a lista da "/" continue aberta depois do espaço, o que muda o jeito dela.
- **B. Só Alt+N e Alt+T.** Ganha: a nota e a tabela sem o mouse, com pouco código. Perde: a tabela nasce sempre 3 × 3, e o tamanho se ajusta depois.
- C. Nenhum, e a conta da tarefa passa a dizer "uns 10 passos". Perde: a nota continua pedindo "/nota" e Enter.
- **Recomendo B.**

**3. As peças da Abertura (capa, resumo, sumário) entram na "/" e no menu Inserir?** (linhas 58 e 3)
- Hoje: "/resumo" diz "Nada encontrado". As peças só entram pelo "+ Adicionar" da linha "Abertura", pelo "+" entre as peças e por Modelo › "Adicionar à abertura…". São três caminhos, e a regra 4 pede um só.
- **A. A "/" e o Inserir ganham o grupo "Abertura", e "Adicionar à abertura…" sai do menu Modelo.** Ganha: "/resumo" funciona, e montar a Abertura cai de 8 para 4 passos. Perde: a lista cresce, e ela já está comprida (28 linhas na "/"). Por isso vai junto a linha 3: grupos menores e altura limitada, e as peças da Abertura na "/" só aparecem para quem escreve o nome.
- B. Só levar "Adicionar à abertura…" do menu Modelo para o Inserir. Ganha: é pequeno. Perde: a "/" continua sem conhecer a Abertura.
- C. Deixar como está.
- **Recomendo A.** Em qualquer resposta, a lista do Inserir e da "/" fica mais curta (linha 3), e a ordem dos grupos é mostrada em foto antes.

### As janelinhas

**4. O que o Esc faz numa janelinha, e ela tem "OK"?** (linha 6)
- Hoje: na nota, o Esc, o ✕ e o clique fora **guardam**; só "Cancelar" descarta, e há "Cancelar" e "Salvar". Na citação, o Esc **descarta**, o ✕ e o clique fora guardam, e há "OK". A etapa 3 tinha decidido "janelinha não tem OK; toda mudança vale na hora", mas as duas foram aprovadas em foto com os botões (R6b e R6i).
- **A. Uma regra só: o que se muda vale na hora; o Esc, o ✕ e o clique fora fecham e guardam; o Ctrl+Z desfaz. Saem "OK", "Cancelar" e "Salvar".** Ganha: o mesmo jeito em toda janelinha, menos botões e uma janelinha mais baixa (ajuda a que não cabe na tela, linha 4). Perde: não há mais "Cancelar"; quem se arrepende usa o Ctrl+Z.
- B. Os botões ficam, e o Esc, o ✕ e o clique fora passam a descartar nas duas. Ganha: nada muda sem a pessoa confirmar. Perde: um clique fora joga fora a nota que estava sendo escrita.
- C. Deixar como está. Perde: a mesma tecla continua guardando numa e descartando na outra.
- **Recomendo A.**

**5. A janelinha da citação fica mais enxuta, com o resto num "⋯"?** (linha 7)
- Hoje: são 15 controles. "tirar da lista de referências" e "Texto antes e depois" parecem texto comum, e o primeiro não diz de que lista tira.
- **A. À vista ficam a obra, a página, "Outra obra", a forma no texto e o resultado ("Na norma"). O resto vai para um "⋯".** Ganha: metade dos controles e uma janelinha que cabe. Perde: um clique a mais nas ações raras, e muda um desenho aprovado na R6i depois de três prévias.
- B. Tudo continua à vista; as ações ganham cara de botão e um nome mais claro. Ganha: é pequeno. Perde: continuam 15 controles numa janelinha alta.
- **Recomendo A,** junto com a resposta da pergunta 4, numa parte só, com prévia em foto.

### A Prévia

**6. O que a Prévia faz numa janela menor que 1360 px?** (linha 25)
- Hoje: ela abre por cima do texto, e a Estrutura fica aberta. Medido: cobre 45% do texto a 1280 px, 68% a 1093 px (um notebook de 1366 px com a tela do Windows em 125%) e 80% a 1000 px, onde sobram 137 px de texto e o cursor fica escondido.
- **A. De 1200 a 1359 px, a Estrutura fecha sozinha enquanto a Prévia está aberta, e o texto e a Prévia ficam lado a lado. Abaixo de 1200 px, a Prévia ocupa o lugar do texto, com a troca "Texto / Prévia" no alto.** Ganha: o texto nunca fica escondido embaixo da Prévia. Perde: abaixo de 1200 px não se vê o texto e a Prévia ao mesmo tempo, e muda a decisão da R6e.
- B. Só fechar a Estrutura quando a Prévia abre por cima. Ganha: é pequeno; pela conta, a 1280 px sobram perto de 670 px de texto, e a 1200 px, perto de 590 px. Perde: a 1093 px sobram perto de 490 px, e a 1000 px, perto de 390 px (abaixo dos 500 px que a etapa 3 pedia).
- C. Deixar como está.
- **Recomendo A,** com prévia em foto nas três larguras.

### Começar e exportar

**7. O artigo, a resenha e o fichamento em ABNT nascem com o título e o autor no texto?** (linha 65)
- Hoje: a Abertura diz "nada antes do texto", e o PDF começa em "1 INTRODUÇÃO", sem título e sem autor. A NBR 6022 pede os dois no começo do artigo. A folha da janela "Novo trabalho" mostra o título, e o PDF não.
- **A. Esses três tipos passam a nascer com as peças de título e de autoria.** Ganha: o PDF sai certo para quem não sabe que precisa pôr. Perde: muda o que um trabalho novo desses tipos traz (os que já existem não mudam).
- B. Só tirar o título da folha da janela "Novo trabalho". Ganha: a janela para de prometer. Perde: o PDF continua sem título.
- C. Deixar como está.
- **Recomendo A.**

**8. Dentro de uma pasta, a aba "Trabalhos" do alto sai da pasta?** (linha 66)
- Hoje: não sai. Sai-se pela colmeia ou pelo caminho "Trabalhos ›".
- **A. Clicar na aba quando já se está em Trabalhos volta para a tela inteira; voltar de Modelos ou da Biblioteca continua lembrando a pasta.** Ganha: a aba faz o que o nome diz sem perder o lugar. Perde: nada que eu veja.
- B. A aba sempre volta para a tela inteira. Perde: quem foi à Biblioteca e voltou perde a pasta em que estava.
- C. Deixar como está.
- **Recomendo A.**

**9. No Markdown, a escolha "Imagens" aparece sempre?** (linha 67)
- Hoje: só aparece quando o trabalho tem imagem. A etapa 3 dizia "aparecem sempre".
- **A. Fica como está, e o documento das decisões passa a dizer isso.** Ganha: a janela mostra só o que vale para aquele trabalho. Perde: nada.
- B. Aparece sempre, apagada quando não há imagem. Perde: um controle que não faz nada.
- **Recomendo A.**

**10. A janela Exportar avisa que há obras com dados faltando?** (linha 55)
- Hoje: não avisa. No trabalho de teste, 8 obras têm a etiqueta "faltam dados", e a janela Exportar não diz nada.
- **A. Uma linha discreta na janela: "5 obras com dados faltando · Ver", com o número real. Não impede exportar.** Ganha: pega o erro mais comum antes da entrega. Perde: uma linha a mais numa janela que ficou curta de propósito (a regra de poucos avisos).
- B. Sem a linha.
- **Recomendo A.**

### As obras

**11. "Nova obra" vira dois passos (primeiro a busca, depois o formulário)?** (linha 73)
- Hoje: a janela abre com a busca no alto e o formulário inteiro embaixo (21 campos no artigo de revista), com "Mais dados ›" para o resto.
- A. Primeiro só a busca e "Preencher à mão"; achou, mostra a referência pronta, com "Salvar" e "Conferir campos". Ganha: quem tem o DOI ou o ISBN termina em dois passos. Perde: quem preenche à mão ganha um clique, e muda o desenho aprovado na R6j.
- **B. Fica como está.** Os campos já seguem o tipo da obra, e "Mais dados ›" já guarda o resto. Só a coluna "Como fica na lista" ganha uma linha de apoio no lugar do vazio.
- **Recomendo B.**

**12. A gaveta Referências fica com menos fileiras de botões?** (linha 74)
- Hoje: são quatro fileiras antes da primeira obra: as abas, a busca, "Nova obra / Importar / Exportar" e a ordem com "Selecionar".
- A. Busca e "Nova obra" numa fileira; a ordem, "Selecionar", "Importar" e "Exportar" num "⋯". Ganha: duas fileiras. Perde: "Selecionar" e a ordem, que são de uso comum, ficam a um clique.
- **B. Só "Importar" e "Exportar" vão para o "⋯".** Ganha: três fileiras, e os dois botões que ficam sem nome a 1000 px deixam de existir como ícone. Perde: um clique a mais em duas ações raras.
- C. Deixar as fileiras. Os dois botões ganham nome de qualquer jeito (linha 18).
- **Recomendo B.**

### Os menus e o visual

**13. O Apud ganha o menu Ajuda, e o menu Arquivo ganha "Novo trabalho" e "Duplicar"?** (linhas 71 e 72)
- Hoje: não há ajuda nem lista de atalhos, o F1 não faz nada, e "Novo trabalho" e "Duplicar" só existem na tela Trabalhos.
- **A. Os dois: o menu "Ajuda" com "Atalhos do teclado" (F1, com busca) e "Sobre o Apud"; e o Arquivo com "Novo trabalho… (Ctrl+N)", "Duplicar" e "Mostrar na pasta".** Ganha: um lugar para descobrir os atalhos, que são muitos, e as ações onde as pessoas procuram. Perde: um sétimo menu e uma janela nova para manter em dia.
- B. Só o menu Arquivo.
- C. Nenhum.
- **Recomendo A.**

**14. O botão "Exportar…" da tela de escrever continua azul cheio?** (linha 46)
- Hoje: é o único botão azul cheio da tela, o tempo todo.
- **A. Continua azul.** Exportar é o fim de todo trabalho, e a tela tem um só botão principal, como a ficha pede.
- B. Vira botão de contorno. Ganha: a tela fica mais calma. Perde: o caminho da entrega fica menos à vista, e muda o desenho da moldura.
- **Recomendo A.**

**15. Os ícones: troca o do Modo foco e os 24 dos tipos de obra?** (linhas 47 e 48)
- Hoje: o ícone do Modo foco são quatro cantos, que em todo programa querem dizer "tela cheia". Os ícones dos tipos de obra são de outro conjunto (a pendência 14), e a R7b achou que incomodam pouco.
- A. Os dois: mostro as opções em imagem, e você escolhe.
- **B. Só o do Modo foco, com três opções em imagem. Os tipos de obra ficam para depois da V2.** Ganha: resolve o que engana. Perde: os tipos de obra continuam com outro traço.
- C. Nenhum.
- **Recomendo B.**

## A lista, por causa

### Causa 1. As listas que abrem no texto ("@", ";", "/" e "#")
As quatro são a mesma peça (`Menu`, em `src/pecas/Menu.tsx`), com o foco no texto. Ao clicar, a peça fecha a lista antes de escolher, e o fechar apaga o comando que o escolher ia usar.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 1 | Alto | **Clicar numa linha fecha a lista e não insere nada.** Com Enter funciona. Conferido com o mouse: vale para as quatro listas, e não só para o "@" e a "/". No ";" e no "#", o que foi digitado ainda fica escrito no texto (";cos", "#") | `src/pecas/Menu.tsx` (`escolher`), `src/editor/arroba.ts`, `Editor.tsx` (`MenuDeBlocos`, `MenuDaReferenciaCruzada`), `ListaDoArroba.tsx` | P1 | **feito na R7u** (refeito com o mouse nas quatro listas: o clique insere, e o cursor fica no texto) |
| 2 | Médio | **A ordem da lista do "@":** "@si" marca Brasil (2001) antes de Silva, e o Enter cita a obra errada | `src/editor/arroba.ts` | P3 | **feito na R7u** (refeito: "@si" marca Silva) |
| 3 | Médio | **O menu Inserir e a lista da "/" são compridos:** 22 itens no Inserir (14 num grupo só) e 28 na "/", com 818 e 853 px de altura numa janela de 900. Os dois rolam por dentro e não passam da tela. Caminho: grupos menores e altura limitada | `src/editor/lista-de-inserir.ts`, `src/pecas/Menu.tsx` | P11 (a R7a viu que rola e não passa da tela) | feito na R8c |

### Causa 2. As janelinhas não seguem uma regra só
A decisão da etapa 3 era uma peça com um comportamento (regra 5). No código, cada janelinha resolve por conta própria a altura, o Esc, os botões do pé e o alcance.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 4 | Alto | **A janelinha da citação com duas obras não cabe na tela:** a 1000 × 760 px, o pé ("Remover citação", "Mais opções…", "OK") fica cortado e não se alcança. Visto agora: mesmo com uma obra só, a 1400 × 900 px, ela abre por cima do cabeçalho. A pendência 34a (a página, o tempo e o "cap." só em "Mais opções…") anda junto | `src/editor/JanelinhaDaCitacao.tsx`, `src/pecas/Janelinha.tsx`, `useFlutuar.ts` | R7a C1 | **feito na R7u** (refeito a 1400 × 900 e a 1000 × 760 px: os botões do pé aparecem todos e ela não passa da barra de estado). **Sobra, de peso baixo, para a parte D:** ela ainda abre por cima do cabeçalho (o alto dela fica a 8, 16 ou 36 px do alto da tela, e o cabeçalho vai até 72), e, se o conteúdo cresce depois de aberta para cima, pode cobrir a citação clicada (pendência 43c). **O resto foi feito na R8e:** ela não abre mais por cima do cabeçalho e, se o conteúdo cresce depois de aberta, se recoloca sem cobrir a citação |
| 5 | Alto | **"Nova obra" na Biblioteca: o Esc fecha e joga fora o que foi escrito** | `src/telas/obras/JanelaDaObra.tsx`, `src/telas/Gaveta.tsx` | P2 | **feito na R7u** na janela da Biblioteca; **o resto, feito na R8b:** na coluna Referências do trabalho, fechar a coluna (Alt+R, ✕, outro painel no lugar dela, sair do trabalho) com uma obra pela metade guarda o rascunho e avisa "Obra não salva", com "Continuar" (43a), e o rascunho volta com a faixa "de onde vieram os dados" (43b) |
| 6 | Médio | **O Esc guarda a nota e descarta a citação,** e as duas têm "OK" ou "Salvar", que a regra da janelinha tinha tirado | `src/editor/JanelaDaNota.tsx`, `JanelinhaDaCitacao.tsx` | R7a E5, R7a C2, P6 | feito na R8e (a decisão B do Francisco, com "Continuar": ver `documentos/estado/R8e.md`) |
| 7 | Médio | **A janelinha da citação tem 15 controles,** e duas ações ("tirar da lista de referências", "Texto antes e depois") parecem texto comum. A primeira não diz de que lista tira | `src/editor/JanelinhaDaCitacao.tsx` | P13, R7a C2 | feito na R8e |
| 8 | Médio | **O ⚙ do bloco não diz o alcance.** Conferido: vale para todo ⚙ (parágrafo, citação longa), e não só para a citação longa. Ele muda só aquele bloco, calado, enquanto o menu da barra abre em "Iguais" e diz quantos mudam. Caminho: a mesma linha "Só este / Iguais" da barra no alto do ⚙ | `src/editor/JanelinhaDeAjustes.tsx` | P10 | feito na R8e |
| 9 | Baixo | **A dica do mouse dentro do texto não some quando se escreve** e fica por cima da linha de baixo. Caminho: fecha com qualquer tecla que escreve | `src/pecas/DicaDoMouse.tsx` | R7a E4 | feito na R8a |

### Causa 3. O foco não vai, não fica ou não volta para o lugar certo
A regra da etapa 3: abrir leva o foco para a peça; fechar devolve para onde estava, quase sempre o texto. Cada linha é um lugar em que isso não acontece.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 10 | Médio | **Depois de um item dos menus Exibir, Editar ou Arquivo, o foco fica no nome do menu,** e a próxima letra não entra no texto. Refeito com o mouse: confere. No Inserir o foco volta | `src/telas/menus.ts`, `src/pecas/Menu.tsx` | R7a M1 | feito na R8a |
| 11 | Médio | **O Tab dentro do texto pula para a lista de referências** do fim do trabalho, e o que se digita depois se perde. Cada referência é uma parada do Tab | `src/telas/ListaDeReferenciasNoTexto.tsx` | R7a M3 | feito na R8a |
| 12 | Médio | **A janela põe o primeiro foco num botão que o Tab não visita** (nas Preferências, em "Sistema"), e o Tab seguinte pula para o fim. Refeito: confere | `src/pecas/Janela.tsx`, `src/pecas/foco.ts` | R7b 4.1 | feito na R8a |
| 13 | Médio | **Na coluna Referências, "Editar" deixa o foco no corpo da página, e o Esc não fecha o formulário.** É a pendência 4 do grupo R2d | `src/telas/Gaveta.tsx` | R7b 5.3 | feito na R8a |
| 14 | Médio | **Alt+R põe o foco no cadeado "Travar as obras",** e não na busca: um Enter trava tudo. Refeito a 1400 e a 1000 px: confere | `src/telas/Gaveta.tsx` | R7a C3, R7b 5.4 | feito na R8a |
| 15 | Médio | **Áreas que rolam e não recebem o foco:** o miolo da janela Contagem de palavras, quando a janela tem menos de uns 860 px de altura (a 760 px, rola e só "Fechar" recebe o foco), e a tabela mais larga que a coluna (a 1000 px, com as Referências abertas) | `src/pecas/Janela.tsx` (o miolo), `.tabela` no editor | R7a A4, P23 | feito na R8a (a moldura da tabela larga: sem parada própria, ver `documentos/estado/R8a.md`) |
| 16 | Baixo | **São 10 paradas do Tab até o texto,** e a conta da etapa 3 era 8 ou 9. Caminho: a linha da Abertura conta como uma parada só | a moldura, `src/telas/AberturaEmBlocos.tsx` | R7a M2 | feito na R8a |
| 17 | Médio | **Num trabalho novo (ou importado), o cursor fica no começo do primeiro título,** e o que se digita entra no título | `src/editor/Editor.tsx`, `src/editor/onde-escrever.ts` | R7b 2.1 | **feito na R7u** (com teste; não refeito aqui) |

### Causa 4. O nome que o leitor de tela ouve
Um mesmo descuido em vários lugares: o nome some junto com o texto escondido, ou não segue o que está escrito na tela.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 18 | Médio | **Na coluna Referências, a 1000 px, "Importar" e "Exportar" viram ícones sem nome.** A regra que esconde o texto esconde também do leitor de tela; a R6n-2 trocou o `title` pelo `data-dica`, que não é nome. Refeito: confere | `src/estilo/obras.css` (`.ob-g-acoes`), `src/telas/Gaveta.tsx` | R7a C4, R7b 5.2, P8 | feito na R8a |
| 19 | Baixo | **Pontos de referência** (as áreas que o leitor de tela usa para pular): a barra de ferramentas e a tira de ícones estão fora de qualquer um; o menu aberto e o cartão "Localizar e substituir" (Ctrl+H) também; nas Configurações, duas áreas têm o mesmo nome ("Escolhas do autor"). No Editor de modelo, a página aberta (por exemplo, "Parágrafo") não tem título próprio, e os títulos dela ("Aparência", "Opções", de nível 4) vêm logo depois de "Idiomas", o último grupo do índice (nível 3), como se fossem dele. Refeito: confere, com duas ressalvas: a barrinha do Ctrl+F já é uma área de busca com nome, e nos títulos não há salto de nível. É a pendência 6 do grupo R2d | `src/telas/TelaDoTrabalho.tsx`, `EditorDeModelo.tsx`, `Configuracoes.tsx`, `src/pecas/Menu.tsx`, `src/editor/TelaDoLocalizar.tsx` | R7a M4, R7a G7, R7b 6.2, P34 | feito na R8a |
| 20 | Baixo | **O nome do cartão do trabalho não diz "obras travadas"** (o cadeado só se vê) | `src/telas/trabalhos/TelaTrabalhos.tsx` | R7b 1.3 | feito na R8a |
| 21 | Baixo | **O nome lido não começa pelo que está escrito:** os cartões de pastas e trabalhos ("Rascunhos · Nenhum trabalho" é lido "Pasta Rascunhos, nenhum trabalho") e o botão "12 ABNT" do menu do Tamanho ("12, ABNT") | `TelaTrabalhos.tsx`, o menu do Tamanho | R7b 1.6, R7a G7 | feito na R8a |
| 22 | Baixo | **Na lista do "@", o traço antes de "Nova obra" fica dentro da lista** e atrapalha a contagem dos itens pelo leitor de tela. Refeito: o traço e o título "Neste trabalho" são filhos da lista | `src/editor/ListaDoArroba.tsx`, `src/pecas/Menu.tsx` | P24 | feito na R8a |

### Causa 5. A janela estreita e a margem curta
Quando a margem ou a janela encolhe, as peças não se arrumam: uma fica por cima da outra, ou o texto é cortado sem as reticências.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 23 | Médio | **A alça de arrastar fica com menos de 24 px, coberta pelo vizinho.** No texto, o ⚙ cobre a alça: medido, sobram 12 px de largura (com a Estrutura aberta e a margem curta, a 1400 e a 1000 px) e 4 px (a 1000 px, com as Referências abertas); com a margem larga, os 24 px inteiros. Na Abertura, a zona do "+" cobre a alça de cada linha (21 × 29 ou 29 × 19 px) | `src/telas/moldura/useTextoNoLugar.ts`, `src/telas/FolhaEmFaixas.tsx` | R7a G6, R7a A2, P9 | feito na R8c |
| 24 | Médio | **Na Abertura, dois "+" quase no mesmo lugar:** entre duas faixas, o mouse sempre acerta o de baixo, e o outro só se alcança pelo Tab | `src/telas/FolhaEmFaixas.tsx` (`.ab-vao`, `.ab-mais`) | R7a A1 | feito na R8c |
| 25 | Médio | **A Prévia numa janela menor que 1360 px cobre o texto** (45% a 1280 px, 68% a 1093 px, 80% a 1000 px, onde o cursor fica escondido), e a Estrutura fica aberta. Refeito em seis larguras: os números da análise conferem | `src/telas/moldura/lugar-do-texto.ts`, `src/estilo/previa.css` | R7a P2, P5 | feito na R8d (a Prévia ao lado de 1200 a 1359 px e, abaixo de 1200, no lugar do texto com a troca "Texto \| Prévia", escolha do Francisco de 19/12/2026) |
| 26 | Baixo | **O cartão do Ctrl+H cobre uns 5 px da ponta das linhas** a 1400 px | `src/editor/TelaDoLocalizar.tsx` | R7a F2 | feito na R8d |
| 27 | Baixo | **Textos cortados:** o rótulo da margem ("Título 1 · só este: num…", que inteiro diz "numerar sozinho (+1)"); a dica da busca de obras ("Buscar obra, ou colar DOI, ISBN ou ende", a 1000 px); o resumo da linha "Abertura" ("capa, folha de rosto, ficha catalográfica, errata…") | os rótulos do "Ver elementos", `src/telas/BuscaDeObra.tsx`, a linha da Abertura | R7a E7, P27 | feito na R8g |
| 28 | Baixo | **O nome da letra corta sem reticências a 1000 px** ("Times New Roma") | a barra, `src/telas/moldura/CamposDaBarra.tsx` | R7a M5 | feito na R8g |
| 29 | Baixo | **Na lista de trabalhos, o nome comprido some embaixo da etiqueta da pasta,** sem "…" | `src/estilo/trabalhos.css` (`.tt-linha__marcas`) | R7b 1.1 | feito na R8f (ver `documentos/estado/R8f.md`) |

### Causa 6. Frases de explicação e nomes que não se explicam
A regra 8 diz que a tela se entende de olhar, sem frase fixa. Sobraram frases em quatro lugares e nomes que confundem em cinco.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 30 | Baixo | **"+ Adicionar" tem uma frase embaixo de "Página em branco"** e não filtra ao escrever, como a "/" filtra | `src/telas/MenuDeAdicionar.tsx` | R7a A3 | feito na R8c |
| 31 | Baixo | **"Fora da norma" abre com uma frase** ("Onde este trabalho difere da ABNT. O Apud aceita e só avisa.") | Configurações › Fora da norma | R7a G8 | feito na R8g |
| 32 | Baixo | **Na Estrutura, a frase "obras citadas, na forma da norma"** embaixo de REFERÊNCIAS. Refeito: confere | `src/telas/moldura/Estrutura.tsx` | P33 | feito na R8g |
| 33 | Baixo | **"Exportar obras" ainda explica cada formato numa frase;** a janela Exportar do trabalho já tirou as dela | a janela Exportar obras | R7b 3.1 | feito na R8g |
| 34 | Baixo | **"Lista de referências" quer dizer duas coisas:** no menu Referências abre a gaveta das obras; no Inserir é a lista do fim do texto | `src/telas/menus.ts` | R7a M6 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 35 | Baixo | **"Espaço antes: nenhuma"** (o campo é "Espaço") | `src/editor/painel-controles.ts`, `src/editor/janelinha.ts` | R7a G2 | feito na R8g |
| 36 | Baixo | **"Não consegui falar com o Crossref":** o nome do serviço não diz nada a quem usa. Caminho: "Não consegui buscar a obra. Confira a internet ou preencha à mão." | `src/referencias/buscaDoi.ts`, `buscaIsbn.ts` | P29 | feito na R8g |
| 37 | Baixo | **A obra sem autor aparece como "(sem autor)" na Biblioteca** (e na lista de obras da janelinha da citação) e pelo título na gaveta. Refeito: confere. Caminho: o título, como na gaveta e na norma | `src/telas/obras/TelaBiblioteca.tsx`, `JanelinhaDaCitacao.tsx` | P26 | feito na R8e |
| 38 | Baixo | **O número de obras não muda com o filtro:** a lista mostra 48 e o título diz "133 obras" | `src/telas/obras/TelaBiblioteca.tsx` | R7b 5.5 | feito na R8g |

### Causa 7. O peso dos botões e os sinais
A ficha do sistema de design diz: azul cheio só para a ação que conclui algo; vermelho cheio só nas confirmações. O código usa os dois em mais lugares, e há sinais iguais para coisas diferentes.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 39 | Baixo | **"Fechar" em azul cheio** nas Preferências e na Contagem de palavras. No "Sobre o Apud", o Francisco já aprovou que não é o principal. Refeito: confere | as duas janelas | R7b 4.2, P30 | feito na R8g |
| 40 | Baixo | **"Remover citação" e "Remover nota" em vermelho cheio,** ao lado do botão principal, numa ação que o Ctrl+Z desfaz. Caminho: letra vermelha sem fundo | `JanelinhaDaCitacao.tsx`, `JanelaDaNota.tsx` | P12, R7a C2 | feito na R8e |
| 41 | Baixo | **A marca de "Selecionar" vira o quadrado azul cheio com ✓** (a caixa de marcar comum). A ficha e `reforma-decisoes-visual.md` passam a dizer quadrado | `src/estilo/pecas-selecionar.css` | decisão do Francisco, 19/12/2026 (R7b) | feito na R8g |
| 42 | Baixo | **O ponto azul nos assuntos das Configurações é igual ao ponto de "Salvo".** Caminho: o número de mudanças em cinza, como em "Fora da norma 5" | `src/telas/Configuracoes.tsx` (`.cfg-ponto`) | P31 | feito na R8g |
| 43 | Baixo | **A ordem de "Novo trabalho" e "Importar…" troca** entre o alto da tela e o vazio | `src/telas/trabalhos/TelaTrabalhos.tsx` | R7b 1.4 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 44 | Baixo | **Na coluna Referências, a etiqueta "faltam dados" fica fora da caixa da obra escolhida** | `src/estilo/obras.css` | R7b 5.6 | feito na R8g |
| 45 | Baixo | **A linha de créditos fica solta, longe do pé,** em Trabalhos e Modelos (termina o conteúdo a 544 px, e o crédito está a 783 px de 900). Caminho: presa ao pé. Não tirar: conferir antes o que a licença do motor de referências pede | as três abas | P32 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 46 | Baixo | **"Exportar…" em azul cheio o tempo todo** na tela de escrever | a moldura | P20 | fora das partes: fica como está, o "Exportar…" continua azul (Francisco, 19/12/2026) |
| 47 | Baixo | **O ícone do Modo foco é o de "tela cheia"** (quatro cantos) | `src/pecas/Icone.tsx` (`modo-foco`) | P28 | feito na R8g |
| 48 | Baixo | **Os ícones dos tipos de obra são de outro conjunto** (a pendência 14) | `src/telas/IconeDoTipo.tsx` | R7b 5.7 | fora das partes: vai para "Depois da V2" (Francisco, 19/12/2026) |

### Causa 8. Os avisos: o Apud não avisa, avisa longe ou por pouco tempo
| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 49 | Médio | **Quando o trabalho não salva, só aparece "Não salvo: tentando de novo"** em letra de 12,5 px no canto de baixo, sem botão. Provocado no app: 20 segundos falhando, e nada além disso. Só ao tentar sair o Apud avisa ("Não consegui salvar… O texto continua aqui na tela", com "Tentar de novo"), e não deixa sair, o que é bom. Caminho: depois de algumas tentativas, um aviso que não some, com "Tentar agora" e "Salvar uma cópia em…" | `src/arquivos/salvamento.ts`, `src/telas/TelaDoTrabalho.tsx` | P7 | feito na R8b |
| 50 | Baixo | **O Ctrl+S não mostra nada.** Conferido: o código não tem o atalho; o trabalho salva sozinho. Caminho: o Ctrl+S salva na hora e o ponto pulsa | `src/telas/TelaDoTrabalho.tsx` | P19 | feito na R8b |
| 51 | Baixo | **Depois de exportar, o aviso some em 8 segundos** (o tempo de todo aviso). Caminho: fica até a pessoa agir ou voltar a escrever | `src/pecas/Aviso.tsx` | P16 | feito na R8g |
| 52 | Baixo | **"Travar as obras" pelo ⋯ do trabalho avisa sem "Desfazer";** pelo cadeado, tem | `src/telas/trabalhos/TelaTrabalhos.tsx` | R7b 1.2 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 53 | Baixo | **Apagar vários blocos não dá o aviso com "Desfazer"** que a etapa 3 prometeu (o Ctrl+Z traz de volta) | `src/editor/mover.ts` e o Delete | R7a E6 | feito na R8c |
| 54 | Baixo | **O erro do tamanho fora do limite aparece no canto oposto da tela.** Refeito: escrever 80 no campo dá "O tamanho vai de 6 a 72 pt." embaixo à direita, longe do campo. Caminho: a frase na linha de apoio do menu, como o "Outro…" já faz | `src/telas/moldura/CamposDaBarra.tsx`, `src/editor/menu-do-campo.ts` | P25 | feito na R8g |
| 55 | Médio | **Exportar não avisa que há obras com dados faltando** | `src/telas/exportar/JanelaDeExportar.tsx` | P15 | feito na R8f (ver `documentos/estado/R8f.md`) |

### Causa 9. O editor e a Prévia não acompanham quem escreve
| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 56 | Médio | **Enter num item vazio de lista leva o cursor ao bloco de baixo,** e a frase seguinte entra no título que vem depois | `src/editor/extensoes.ts` (`sairDaListaParaOTextoDeBaixo`) | R7a E1 | feito na R8c |
| 57 | Médio | **"/tabela 2x3", Alt+N e Alt+T não existem** | `src/editor/Editor.tsx`, `blocos.ts` | R7a E2 | feito na R8c |
| 58 | Médio | **A "/" e o Inserir não põem as peças da Abertura,** e "Adicionar à abertura…" mora no menu Modelo | `src/editor/lista-de-inserir.ts`, `src/telas/menus.ts` | R7a E3, R7a M7 | feito na R8c |
| 59 | Médio | **O Localizar não acha o que está nas citações, nas notas nem na Abertura.** Refeito: "Silva" dá "1 de 1" num trabalho com 4 citações de Silva; uma frase de nota e "Itajaí" (da capa) dão "0 de 0". É a pendência 32. Caminho: a busca lê as citações, as referências cruzadas e as notas; no Substituir, elas são puladas, com a conta ao lado | `src/editor/localizar.ts`, `TelaDoLocalizar.tsx` | R7a F1, P4 | feito na R8d, menos a Abertura (a capa, o resumo, a dedicatória), que ficou como pendência (ver `documentos/estado/R8d.md`) |
| 60 | Médio | **"Ampliar" na Prévia mostra outra página** (da 18 para a 25). Caminho: guardar a página, e não a altura da rolagem | `src/telas/moldura/useAmpliacaoDaPrevia.ts` | R7a P1 | feito na R8d |
| 61 | Baixo | **"Página 18 de 33" no alto e o número 2 na folha,** lado a lado, confundem | o cabeçalho da Prévia | R7a P3 | feito na R8d |
| 62 | Baixo | **A Prévia abre numa página e, uns 3 s depois, pula para a do cursor** | a Prévia | R7a P4 | feito na R8d |
| 63 | Baixo | **A amostra da página do bloco tira as citações** ("Segundo , ele começa") e não desenha os espaços (a pendência 37g) | Configurações › página do bloco | R7a G1 | feito na R8d (as citações e o espaço antes e depois; o resto da 37g continua pendente) |

### Causa 10. Regras de dados e de norma
| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 64 | Médio | **Uma obra apagada da Biblioteca volta para ela** quando se abre um trabalho antigo que a usa. Não perde dados; a obra que a pessoa tirou reaparece. Caminho: apagar lembra também as origens da obra, como já lembra o código | `src/biblioteca/biblioteca.ts` (`apagarDaBiblioteca`, `ligarAoAbrir`) | R7b 5.1 | feito na R8b |
| 65 | Médio | **Um artigo, uma resenha ou um fichamento em ABNT nascem sem título e sem autor** no texto e no PDF | `src/documento/tipos-de-trabalho.ts` (`DE_ARTIGO`) | R7b 2.2 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 66 | Baixo | **Dentro de uma pasta, a aba "Trabalhos" não sai da pasta** | `src/telas/trabalhos/TelaTrabalhos.tsx` | R7b 1.5 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 67 | Baixo | **No Markdown, "Imagens" só aparece quando o trabalho tem imagem;** a etapa 3 dizia "sempre" | `src/telas/exportar/JanelaDeExportar.tsx` | R7b 3.2 | feito na R8f (ver `documentos/estado/R8f.md`) |

### Causa 11. O Editor de modelo ficou com a tela de antes
| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 68 | Médio | **A coluna de regras do Editor de modelo é outra tela de configurar:** o nome em cima do campo, o alinhamento numa lista e uma frase fixa, enquanto as Configurações do trabalho usam uma linha com ícones. É a pendência 39a | `src/editor/PainelCompleto.tsx`, `PainelDoCursor.tsx` | R7a G4 | feito na R8h (a coluna usa a mesma linha das Configurações; nenhuma regra se perdeu, ver `documentos/estado/R8h.md`) |
| 69 | Baixo | **"ainda não salvo" no alto e "Nada por salvar" embaixo, ao mesmo tempo,** e "Da ABNT" repetido em toda linha (13 vezes numa página). Refeito: confere. Caminho: um estado só, e marcar apenas a linha que difere | `src/telas/EditorDeModelo.tsx` | R7a G5, P21 | feito na R8h (um só estado de salvar, o do rodapé) |
| 70 | Baixo | **O caminho do modelo mostra "Em branco › ABNT › este modelo";** a etapa 3 dizia que o "Em branco" de quem partiu da ABNT sai. Refeito: confere | `src/telas/EditorDeModelo.tsx` | R7b (visto de passagem) | feito na R8h (o caminho é "ABNT › este modelo", e a origem só aparece na linha que difere, como "na ABNT: 2") |

### Causa 12. O que a análise propõe a mais
Não são defeitos: são faltas que a análise apontou comparando com o que as pessoas esperam de um programa de escrever. Todas pedem uma escolha.

| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 71 | Médio | **Não há ajuda nem lista de atalhos,** e o F1 não faz nada. Refeito: confere | os menus, `src/telas/menus.ts` | P17 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 72 | Baixo | **O menu Arquivo não tem "Novo trabalho" nem "Duplicar".** Refeito: o menu tem seis itens, e nenhum dos dois | `src/telas/menus.ts` | P18 | feito na R8f (ver `documentos/estado/R8f.md`) |
| 73 | Baixo | **"Nova obra" mostra 21 campos numa janela de 880 × 852 px,** e a coluna "Como fica na lista" fica vazia até haver título | `src/telas/obras/JanelaDaObra.tsx` | P14 | feito na R8g |
| 74 | Baixo | **A gaveta Referências tem quatro fileiras de controles antes da primeira obra.** Refeito: confere | `src/telas/Gaveta.tsx` | P22 | feito na R8g |

### Causa 13. Código que sobrou e testes
| Nº | Peso | O problema | Onde | Origens | Situação |
| --- | --- | --- | --- | --- | --- |
| 75 | Baixo | **Código sem uso:** `src/telas/LinhaDeCampo.tsx` inteiro, `useSeguirAAncora` (`src/editor/seguir.ts`), `abreParaCima` (`src/telas/menus.ts`), `rotuloDaOpcao` (`src/editor/painel-controles.ts`), `src/editor/escrever-na-barra.ts` e `src/forma/lugar-da-norma.ts` (só os testes os usam), e dois comentários velhos (`obras.css`, `biblioteca.ts`) | os arquivos citados | R7a K1, R7b 6.1 | feito na R8h |
| 76 | Baixo | **Funções que só os testes usam** (`valoresDaBarra`, `escritaDoPersonalizar`, `secoesDaAba`): os testes conferem código que a tela não roda mais | `src/editor/janelinha.ts`, `painel-controles.ts` | R7a K2 | feito na R8h (o que ficou de pé é a máquina do "Personalizar", que só os testes leem: ver `documentos/estado/R8h.md`) |
| 77 | Baixo | **Os testes do PDF leem também as letras do computador:** com outra Gelasio instalada, o negrito some nos gabaritos. No Apud instalado não acontece | `conversor.test.ts` e mais uns 10 arquivos de teste | R7b 6.4 | feito na R8h, em parte: os testes criam o compilador num lugar só e uma guarda acusa a letra do computador que tome o lugar de uma do Apud; o compilador dos testes não tem opção para ignorar as letras do computador (ver `documentos/estado/R8h.md`) |
| 78 | Baixo | **Um teste instável:** `tela-biblioteca.test.tsx` ("arrastar um arquivo de obras…") falhou uma vez no check do PR #237 e passou na repetição; no PR desta parte e no `main` depois da R7u, falhou de novo. Usava uma espera fixa de 80 ms pela obra lida do arquivo, e a máquina do GitHub, ocupada, passa disso | `src/telas/obras/tela-biblioteca.test.tsx` | o check do PR #237 | **feito nesta parte,** por escolha do Francisco (19/12/2026): o teste agora espera a obra aparecer na janela. Com o computador ocupado de propósito, falhava 3 vezes em 3 antes e passou 4 em 4 depois |
| 79 | Baixo | **O aviso "O modelo mudou" nunca aparece no `npm run dev`:** o efeito não aguenta rodar duas vezes (o que o React faz na prévia do navegador). No programa instalado deve aparecer; vai para o roteiro do Windows | `src/telas/TelaDoTrabalho.tsx` | R7a G3 | feito na R8h (o efeito do aviso e o do menu "+ Adicionar" aguentam rodar duas vezes; falta ver no programa instalado, item do Windows) |

## Onde os pesos mudaram

**A régua.** A "crítica" da análise virou alto. A "alta" dela ("leva a erro ou esconde algo importante") virou médio quando nada se perde e o erro se vê e se desfaz na hora. A "média" virou baixo quando é acabamento. O que impede quem usa o leitor de tela ou só o teclado é médio, como o prompt manda.

| Nº | As origens diziam | Ficou | Por quê |
| --- | --- | --- | --- |
| 2 | P3: alta | Médio | A citação errada aparece na hora e o Ctrl+Z desfaz. Mas é a tarefa mais comum do Apud: é o primeiro dos médios, e foi feito na R7u |
| 6 | R7a E5: médio; R7a C2: baixo; P6: alta | Médio | Dois sentidos para a mesma tecla atrapalham uma tarefa comum; na nota e na citação nada se perde sem volta |
| 7 | R7a C2: baixo; P13: média | Médio | É a janelinha mais usada, e "tirar da lista de referências" mexe na lista final do trabalho sem dizer |
| 8 | P10: alta | Médio | O ⚙ muda só um bloco sem dizer; o resultado se vê e o Ctrl+Z desfaz |
| 14 | R7a C3: baixo; R7b 5.4: médio | Médio | Pelo teclado, o primeiro Enter trava as obras do trabalho inteiro em vez de buscar |
| 15 | R7a A4: baixo; P23: média | Médio | Na Contagem a 760 px de altura, quem usa só o teclado não chega às últimas linhas. A tabela larga, sozinha, seria baixo (o cursor chega às células) |
| 18 | R7a C4 e R7b 5.2: médio; P8: alta | Médio | Impede o leitor de tela, que é médio pela régua do prompt |
| 23 | R7a G6 e A2: baixo; P9: alta | Médio | Arrastar um bloco com o mouse é comum, e a 1000 px sobram 4 px de alça. Há o Alt+↑ e o Alt+↓ |
| 25 | R7a P2: médio; P5: alta | Médio | Atrapalha, mas basta fechar a Prévia para voltar a ver o texto |
| 49 | P7: alta | Médio | Nada se perde enquanto o Apud está aberto, e ele não deixa sair sem salvar. É o mais grave dos médios: quem não vê o aviso pode escrever horas sem gravar |
| 59 | R7a F1: médio; P4: alta | Médio | Atrapalha achar onde um autor foi citado; não leva a erro |
| 69 | R7a G5: baixo; P21: média | Baixo | Os dois textos se contradizem, mas nada deixa de funcionar |
| 22, 40, 50, 51, 54, 72, 73, 74 | P24, P12, P19, P16, P25, P18, P14, P22: média | Baixo | Acabamento: nenhuma tarefa fica mais difícil. No 22, o traço não impede a leitura da lista. No 73, os campos já seguem o tipo da obra |

## A proposta de partes

Os nomes são provisórios: quem dá o nome e a ordem é o planejamento no Projeto. "Sonnet" e "Opus" seguem a regra do `CLAUDE.md`.

### As correções que não dependem de resposta (55 linhas)

| Parte | O que leva | Linhas | Modelo | Arquivos principais |
| --- | --- | --- | --- | --- |
| **A. O teclado e o leitor de tela** | O foco que volta ao texto, o Tab, o primeiro foco da janela e da gaveta, as áreas que rolam, a dica do mouse; os nomes e os pontos de referência | 9 a 16 e 18 a 22 (13) | Sonnet | `src/pecas/Menu.tsx`, `Janela.tsx`, `foco.ts`, `DicaDoMouse.tsx`; `src/telas/menus.ts`, `Gaveta.tsx`, `ListaDeReferenciasNoTexto.tsx`, `TelaDoTrabalho.tsx`; `src/estilo/obras.css` |
| **B. Frases, nomes e textos que não cabem** | As frases de explicação, os nomes que confundem, os textos cortados | 26 a 38 (13) | Sonnet | `src/telas/MenuDeAdicionar.tsx`, `menus.ts`, `moldura/Estrutura.tsx`, `BuscaDeObra.tsx`, `obras/TelaBiblioteca.tsx`; `src/referencias/buscaDoi.ts`; `src/estilo/trabalhos.css` |
| **C. Botões, sinais e avisos pequenos** | "Fechar" e "Remover" com o peso certo, o quadrado do "Selecionar" (com a ficha), o ponto das Configurações, os créditos no pé, o Ctrl+S, os avisos com "Desfazer" e o erro perto do campo | 39 a 45 e 50 a 54 (12) | Sonnet | `src/estilo/pecas-selecionar.css`, `obras.css`; `src/pecas/Aviso.tsx`; `src/telas/Configuracoes.tsx`, `trabalhos/TelaTrabalhos.tsx`, `moldura/CamposDaBarra.tsx`; `documentos/consulta/sistema-de-design.md` |
| **D. A margem, a Abertura e o lugar da janelinha** | A alça e o ⚙ lado a lado com 24 px cada; um "+" só entre duas faixas; a janelinha que não sobe no cabeçalho nem cobre a citação. Com prévia em foto | 23 e 24 (2), mais o resto da linha 4 | Sonnet | `src/telas/moldura/useTextoNoLugar.ts`, `src/telas/FolhaEmFaixas.tsx` e o estilo deles; `src/pecas/useFlutuar.ts` |
| **E. O Localizar, a Prévia e o alcance do ⚙** | A busca que lê citações e notas, "Ampliar" na mesma página, os números da Prévia, a amostra do bloco, o ⚙ que diz o alcance | 8 e 59 a 63 (6) | Opus | `src/editor/localizar.ts`, `TelaDoLocalizar.tsx`, `JanelinhaDeAjustes.tsx`; `src/telas/moldura/useAmpliacaoDaPrevia.ts`; `src/estilo/previa.css` |
| **F. Salvar e apagar sem surpresa** | O aviso de quando o trabalho não salva; a obra apagada que não volta; a obra pela metade que a coluna Referências não pode jogar fora (o guardador de rascunho da R7u já existe: falta ligá-lo à coluna). Mexe em gravação e na biblioteca: se o formato da biblioteca mudar, vale a regra do `CLAUDE.md` (exemplo gravado antes, conversão testada) | 49 e 64 (2), mais o resto da linha 5 | Opus | `src/arquivos/salvamento.ts`, `src/telas/TelaDoTrabalho.tsx`, `src/biblioteca/biblioteca.ts`, `src/telas/Gaveta.tsx`, `src/telas/obras/rascunho-da-obra.ts` |
| **G. O Editor de modelo com as linhas das Configurações** | A coluna de regras igual à das Configurações, um estado só, o caminho do modelo | 68 a 70 (3) | Sonnet (Opus se travar) | `src/editor/PainelCompleto.tsx`, `PainelDoCursor.tsx`, `src/telas/EditorDeModelo.tsx` |
| **H. O código que sobrou e os testes** | Apagar o que ninguém usa, os testes sem as letras do computador, o efeito do "Modelo mudou" | 75, 76, 77 e 79 (4) | Sonnet | os arquivos da linha 75, `conversor.test.ts` e vizinhos |

**O que pode rodar junto.**
- **A R7u já está no `main`:** nenhuma parte espera por ela.
- **A, E e F rodam juntas** quase sem se tocar: A fica nas peças e nas telas, E no editor e na Prévia, F na gravação e na biblioteca. A e F encostam em `TelaDoTrabalho.tsx` e em `Gaveta.tsx`, e A e E em `TelaDoLocalizar.tsx` (em A, só a área do cartão), em pontos diferentes.
- **B, D, G e H rodam juntas:** textos nas telas, a margem, o Editor de modelo e o código sem uso.
- **C roda depois de A e de B,** porque encosta de leve em quase toda tela (`TelaTrabalhos.tsx`, `Configuracoes.tsx`, `obras.css`). A linha 40 mexe nas janelinhas da citação e da nota: se as perguntas 4 e 5 já tiverem resposta, ela vai junto com a parte delas.
- Como sempre, quem entrar por último refaz sobre o `main`.

### As que dependem de resposta (18 linhas)

| Parte | Linhas | Pergunta | Modelo | Arquivos principais |
| --- | --- | --- | --- | --- |
| **I. Escrever: a lista, os atalhos e a Abertura na "/"** | 3, 56, 57, 58 | 1, 2 e 3 | Sonnet | `src/editor/extensoes.ts`, `lista-de-inserir.ts`, `blocos.ts`, `src/telas/menus.ts` |
| **J. As janelinhas da citação e da nota** | 6, 7 | 4 e 5 | Sonnet, com prévia em foto | `src/editor/JanelinhaDaCitacao.tsx`, `JanelaDaNota.tsx` |
| **K. A Prévia na janela estreita** | 25 | 6 | Sonnet, com prévia em foto | `src/telas/moldura/lugar-do-texto.ts`, `src/estilo/previa.css` |
| **L. O artigo em ABNT com título e autor** | 65 | 7 | Opus (muda o que sai no PDF de um trabalho novo; os gabaritos mostram) | `src/documento/tipos-de-trabalho.ts`, `modelos/` |
| **M. As obras: "Nova obra" e a gaveta** | 73, 74 | 11 e 12 | Sonnet | `src/telas/obras/JanelaDaObra.tsx`, `src/telas/Gaveta.tsx` |
| **N. Exportar e os menus** | 55, 66, 67, 71, 72 | 8, 9, 10 e 13 | Sonnet | `src/telas/exportar/JanelaDeExportar.tsx`, `src/telas/menus.ts`, `trabalhos/TelaTrabalhos.tsx` |
| **O. O botão Exportar e os ícones** | 46, 47, 48 | 14 e 15 | Sonnet, com as opções em imagem | a moldura, `src/pecas/Icone.tsx`, `src/telas/IconeDoTipo.tsx` |

I e A mexem em `menus.ts`; J e D mexem no lugar da janelinha da citação (D primeiro); M, A e F mexem em `Gaveta.tsx`. O resto não se toca.

### Feitas na R7u (5 linhas, fora da proposta)
As linhas 1, 2, 4, 5 e 17, no PR #239 (o registro é `documentos/estado/R7u.md`). A R7u corrigiu o clique nas quatro listas, e não só no "@" e na "/". Sobraram dois restos, que entram nas partes acima: a janelinha da citação por cima do cabeçalho (linha 4, parte D) e a obra pela metade na coluna Referências (linha 5, parte F). O que ela deixou está na pendência 43 de `documentos/pendencias.md`, e o que o Francisco confere no Windows, no item 61.

## O que saiu da lista

- **O botão sem nome no índice "Regras do modelo" do Editor de modelo** (visto de passagem pela R7b, "logo depois de 'Página e margens'"): não se repetiu. Aberto o Editor de modelo por "Novo modelo a partir deste…", a árvore de acessibilidade (o que o leitor de tela ouve) mostra todos os botões do índice com nome, e depois de "Página e margens" vem "Fundo da página". Se aparecer de novo, entra na parte A.

Nada mais saiu: todos os outros achados que só a análise viu se repetiram no app.

## Pendências que continuam sem virar correção

A R7a e a R7b olharam as pendências do grupo "Etapa 7". Estas continuam, e nenhuma pede parte agora:

| Código | A pendência | O que as revisões acharam |
| --- | --- | --- |
| U1 | 1, as barras azuis e o interruptor do menu da barra | Só se vê com pessoas. Fica |
| U2 | 32, as iniciais de nome ("J. Silva") que terminam a frase no modo foco | Não refeito. Ver no uso (o resto da 32 é a linha 59) |
| U3 | 37b, as linhas sem decisão em "O modelo mudou" | Não refeito; a janelinha cabe e tem uma linha por mudança. Ver no uso |
| U4 | 40c, o nome comprido de um modelo da pessoa | Não visto (o trabalho de teste não tem modelo da pessoa). Ver no uso |
| U5 | 42c, os espaços de uma peça da Abertura só nas Configurações | Confere, e não atrapalhou. Ver no uso |
| U6 | 42h, juntar os dois cartões de Referências | Não atrapalhou. Ver no uso |
| U7 | 42g, a data de entrega em Dados | Só no Windows: está em "A conferir no Windows" |

## O que funciona bem (para não ser desfeito nas correções)

**Na escrita (R7a)**
- **O F6 e o Esc da moldura:** o F6 anda por cabeçalho, barra, Estrutura, texto, tira e aviso, só pelo que está à vista, e o Shift+F6 volta. O Esc em qualquer ponto da moldura devolve o cursor ao texto.
- **"Reduzir o movimento"** vale em tudo: nenhuma transição sobra.
- **Vários blocos:** Shift+↓ marca, o campo do tipo diz "3 blocos", Alt+↓ leva os três juntos e um Ctrl+Z desfaz.
- **A tabela:** a "/" cria a tabela com o cursor no título, e o Tab anda entre as células. "Propriedades da tabela" segue a seleção.
- **Citar pelo teclado:** "@silva 45" e Enter fazem a citação com a página; o ";" junta a segunda obra; "Na norma" mostra o resultado antes de inserir.
- **O modo foco:** a moldura some ao escrever, a linha do cursor fica perto dos 42% da altura, e "Sair do foco" só volta quando o mouse mexe.
- **O Localizar:** o Ctrl+F já põe o foco no campo, a contagem ("2 de 14") aparece, e o Esc devolve o cursor ao texto.
- **Configurar:** o menu do Tamanho diz quanto muda ("Muda 23 parágrafos"); o Alt+F põe o foco dentro do ⚙; o Alt+O abre a página do bloco; o Ctrl+, põe o foco na busca.
- **A janelinha "O modelo ABNT mudou":** cabe na tela, com uma linha por mudança e "Manter" e "Atualizar".
- **O axe na tela de escrita:** fora os pontos de referência (linha 19), nada nos dois temas.

**Em começar, organizar e nas obras (R7b)**
- **A tela Trabalhos:** as pastas com cor, os cartões com a prévia da primeira página, a lista, a ordem lembrada; "Selecionar" com o cartão no pé; arrastar um trabalho até a pasta, com "Desfazer"; apagar sem perguntar, com "Desfazer"; o teclado na grade (setas, Home, End, F2, Delete, Ctrl+N).
- **Novo trabalho:** a janela única com a folha ao lado, vários autores, o foco no título, o Enter que cria.
- **Importar um `.docx`:** a janela única, com o título e os autores lidos e o que não veio, recolhido.
- **Exportar:** curta, com o último arquivo de cada formato e o foco no formato; "Exportar…" pelo ⋯ do trabalho exporta sem abrir.
- **As obras:** "Juntar" mostra só o que difere e avisa que não dá para desfazer; apagar uma obra em uso diz quais trabalhos a usam e começa em "Cancelar"; Importar obras com a caixa que marca todas; colar de um trabalho em outro leva a citação ligada; travar pelo cadeado, com "Desfazer".
- **O código comum:** as peças são usadas em todas as telas; nenhuma cor solta; a área de clique de 24 px (fora as linhas 23 e 24); a moldura parada; o contraste e as camadas com teste.

**O que a análise do Projeto diz que já está bom**
- **O tempo de resposta:** a tecla responde em 39 ms (no pior caso, 51); o trabalho de 33 páginas abre em 0,65 s; a primeira Prévia leva 2,2 s e avisa que está montando.
- **O contraste:** nenhuma falha nas telas medidas, nos dois temas. O modo foco é mais claro de propósito.
- **Os casos de borda:** a lista vazia, a busca sem resultado, o título em branco e o DOI sem internet têm mensagem no lugar certo.
- **Voltar atrás:** apagar um trabalho manda para a Lixeira, com "Desfazer".
- **Nada contra a pessoa:** "Cancelar" está sempre à vista, nada vem marcado contra quem usa, e a análise não achou no código envio de dados de uso.
- **Nas linhas dela:** nas listas do "@" e da "/", o Enter funciona, e o menu Inserir aceita o clique; a nota de rodapé e o menu da barra dizem o alcance ("Só este / Iguais"); o "Outro…" do menu do Tamanho mostra o erro dentro do próprio menu.

**Visto na conferência desta parte**
- **As listas de dentro da janelinha da citação aceitam o clique:** "Outra obra" e trocar a obra funcionam com o mouse. O clique perdido é só das quatro listas que abrem no texto.
- **O menu Inserir, a lista do tipo do bloco e o ⋯ da tela Modelos** funcionam com o mouse, e o foco volta ao texto no Inserir e no tipo.
- **Quando salvar falha, o Apud não deixa sair:** avisa, diz que o texto continua na tela e oferece "Tentar de novo". A correção da linha 49 é só mostrar isso antes.
- **O Ctrl+Z desfaz** o que o ⚙ muda, num passo só.
- **O ✕ e o clique fora guardam** na janelinha da citação: nada se perde por fechar. **Nota (R8e):** a decisão do Francisco de 19/12/2026 (pergunta 4, opção B) mudou isso: nas janelinhas de escrever, o ✕ e o clique fora fecham sem gravar. O que impede a perda agora é o aviso "Citação não salva" (ou "Nota não salva"…) com "Continuar", que reabre a janelinha como estava.

## O que não foi visto daqui (para o roteiro do Francisco no Windows)

Juntando a R7a e a R7b. O que já estava em "A conferir no Windows" não se repete lá.
- As letras do Windows: a IBM Plex Sans na moldura, a Times New Roman no texto e na Prévia, a Georgia e a Calibri no PDF.
- O Ctrl+F e o Ctrl+H no programa: se abrem o Localizar do Apud, e não a busca do navegador embutido.
- O aviso "O modelo mudou" ao abrir um trabalho antigo, com "Ver o que mudou" (linha 79).
- Arrastar um bloco ou uma peça da Abertura pela alça ⠿ com o mouse (linhas 23 e 24).
- Os acentos com as teclas mortas (´ e ~) no texto, no "@" e na "/".
- A Prévia num trabalho longo (um TCC): quanto tempo leva.
- O leitor de tela de verdade (o NVDA ou o Narrador).
- A data de entrega em Configurações › Dados (pendência 42g).
- A dica do mouse: se é o cartão do Apud, e nunca a dica amarela do Windows.
- A janela "Salvar como", "Mostrar na pasta" e "Abrir" depois de exportar; o erro quando o arquivo está aberto no Word ou no leitor de PDF.
- Trocar a pasta dos trabalhos nas Preferências (numa pasta de teste).
- O ✕ da janela do programa e arrastar arquivos do Explorador para as telas.
