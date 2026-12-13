# O mapa do diagnóstico (R2c)

Feito em 13/12/2026, na parte R2c, a terceira e última da etapa 2 da reforma de UX e UI (`documentos/consulta/reforma-ux-ui.md`). Junta num retrato só:
- o relatório da R2a (`R2a-comecar-escrever-citar-abertura.md`): começar, escrever, citar e montar a Abertura;
- o relatório da R2b (`R2b-configurar-obras-exportar-organizar.md`): configurar, trazer e levar obras, exportar e organizar;
- as 18 notas do Francisco de 13/12/2026 (N1 a N18) e as 21 percepções de 10/12/2026 (P1 a P21);
- a passada no Windows de 13/12/2026 (W-1 a W-10), feita pelo Claude do Projeto no Apud instalado.

**O que este mapa é:** a lista do que atrapalha, onde, quanto pesa e para onde vai. **Ele não desenha soluções**, e nenhuma linha de código mudou. **O peso é proposta:** o Francisco decide.

**Como ler um item.** Cada item tem um código novo (`M-1`, `M-2`…) e diz:
- **Veio de:** os códigos de origem. `R2a-7` e `R2b-3` são problemas dos dois relatórios (os de acessibilidade têm um "A": `R2a-A11`); `W-2` é um achado da passada no Windows; `N7` é uma nota do Francisco; `P12`, uma percepção de 10/12; `17a-4`, um item da revisão de usabilidade (`documentos/consulta/v2-revisao-de-usabilidade.md`); `A-M12` e `B-M8`, códigos da revisão do motor (`documentos/revisao/`).
- **O que acontece:** em uma ou duas frases, com a foto. As fotos são as da R2a e da R2b (`fotos/R2a/` e `fotos/R2b/`); a passada no Windows não deixou fotos no repositório.
- **Fere:** as conferências, de 1 a 9 (a lista está logo abaixo).
- **Quem viu:** o Claude no navegador (a prévia, `npm run dev`), o Claude no Windows (a passada), o Francisco (nas notas ou nas percepções), ou uma revisão anterior.
- **Causa comum:** a letra da causa (A a K, na seção 2), quando há.
- **Peso proposto:** alto, médio ou baixo, com os critérios das duas partes:
  - *alto:* tira a pessoa do texto, acontece toda hora, faz perder trabalho ou trava uma tarefa comum;
  - *médio:* atrapalha uma tarefa comum, mas há caminho;
  - *baixo:* acabamento.
- **Vai para:** a etapa 3 (a estrutura da UX), a etapa 4 (o visual), uma **correção pequena** antes da etapa 3 (só um defeito claro, que não depende da estrutura nova) ou "Depois da V2" (um recurso novo).

**As nove conferências:**
1. Tudo o que se cria se edita, se apaga e mostra que está selecionado.
2. O trabalho acadêmico é plural: o app aceita "vários".
3. Cada obra existe uma vez só, e a citação leva a obra junto aonde for.
4. Tudo é bloco do editor, com um só jeito de inserir, mover e apagar.
5. Janela, janelinha e menu têm um só comportamento.
6. A moldura do app nunca se mexe: só a área de conteúdo rola, e só na vertical.
7. As configurações se dividem em básicas e avançadas, com um caminho claro entre elas.
8. A tela se explica sozinha.
9. O caminho acompanha quem escreve.

As sete primeiras são as regras da costura do documento da reforma. A 8 e a 9 vieram das notas do Francisco de 13/12/2026 e ainda são proposta (seção 9).

**Algumas palavras:**
- **Foco:** o lugar da tela que recebe o que se digita. Com o foco no texto, a letra entra no texto; com o foco no fundo da página, nada acontece.
- **Tab:** a tecla que leva o foco ao próximo botão ou campo.
- **Leitor de tela:** o programa que lê a tela em voz alta para quem não enxerga (o Narrador e o NVDA, no Windows).
- **axe-core:** um programa livre que confere a página contra as regras de acessibilidade (as WCAG; "AA" é o nível que se costuma exigir).
- **Janela, janelinha, menu, barra, gaveta, cartão, faixa:** as peças que abrem por cima ou ao lado do texto. O inventário delas está em `pecas.md`.
- **⚙:** a engrenagem que abre os ajustes de um bloco (Alt+F).

## Sumário
1. Em poucas linhas
2. As causas comuns
3. Os oito caminhos, item por item
4. O que funciona bem e deve ficar
5. A acessibilidade
6. As tarefas medidas, a linha de base
7. As perguntas para a etapa 3
8. O que ficou de fora
9. As conferências 8 e 9, como proposta de regras
10. As notas do Francisco e as percepções, uma por uma

---

## 1. Em poucas linhas

O mapa tem **77 itens**: 14 de peso alto, 40 de peso médio e 23 de peso baixo (o item com dois pesos conta pelo primeiro). Quase todos saem de **onze causas** (seção 2), e quatro delas explicam mais da metade.

**Os catorze itens de peso alto,** pela ordem dos caminhos:
1. **Tipo do trabalho e esqueleto parecem a mesma coisa** (M-1; N11): é a primeira decisão de todo trabalho.
2. **Depois de criar ou abrir um trabalho, o cursor não está no texto** (M-3): digitar não escreve nada.
3. **Uma barra de contexto fica presa no alto e tapa o "Adicionar à abertura"** (M-14): o clique cai na barra.
4. **A citação colada de um trabalho do Apud em outro vira texto comum, sem aviso** (M-17).
5. **Autores com o mesmo sobrenome não se distinguem na lista do "@"** (M-21; N3).
6. **Citar várias obras: o caminho curto existe (o ";"), mas a tela não o mostra** (M-22; N2).
7. **O "@" não procura na biblioteca** e diz "Você ainda não cadastrou nenhuma obra" com a obra lá (M-23; N1).
8. **A obra nova sem DOI tira a pessoa da frase** (M-24; N1).
9. **A Abertura é um mundo à parte** (M-29): outro jeito de inserir, mover, apagar e desfazer.
10. **"Tirar da abertura" não volta com o Ctrl+Z** (M-30).
11. **O menu "Adicionar à abertura" passa da tela e não rola** (M-31): o último item não se alcança.
12. **"Seus trabalhos" esconde os trabalhos das pastas e não tem os recentes** (M-59; N7): quem usa pastas abre o Apud e não vê o trabalho de ontem.
13. **Os atalhos abrem o ⚙, o painel e a gaveta, mas o foco fica no texto, e o Esc não fecha** (M-39): quem usa o teclado precisa do mouse para configurar um bloco. Confirmado no Windows.
14. **As listas do "@" e da "/" não dizem ao leitor de tela qual linha está marcada** (M-69): para quem não enxerga, citar é escolher às cegas.

**As quatro causas que mais pesam:**
- **A. Cada peça que abre é feita do seu jeito** (20 itens). Das 100 peças do inventário (`pecas.md`), 30 usam uma das duas peças comuns. Abrir, fechar, rolar e pôr o foco mudam de uma para outra.
- **F. A tela explica por escrito** (12 itens): uma frase por pergunta, por item de menu e por peça, e avisos que soam como erro. É a raiz das notas N12 a N15.
- **C. A Abertura é um editor à parte** (9 itens, 3 deles altos). É a regra 4, a mais funda da reforma.
- **D. A fronteira entre o trabalho e a biblioteca** (7 itens, 3 deles altos): o "@" e o colar só enxergam as obras do trabalho, e cada trabalho guarda a sua cópia da obra. A decisão B-M8 (quem manda, a biblioteca ou a cópia) vem antes de tudo aqui.

**O que dá para corrigir antes da etapa 3,** sem esperar a estrutura nova (são defeitos claros; a lista está na pergunta 1 da seção 7): o cursor no texto ao abrir (M-3), a barra de contexto presa (M-14), o menu que não rola (M-31), o texto desenhado por cima de texto (M-32), o Esc do ⚙ (M-39), a rolagem ao arrastar (M-12), as janelas do Windows no canto (M-8) e mais oito de peso baixo ou médio.

**O que a passada no Windows mudou:** confirmou dois "Ver no uso" (o Esc do ⚙ e o texto que pula com a Prévia), trouxe dez achados que a prévia do navegador não mostra (as janelas do sistema, a pasta dos trabalhos, a etiqueta "Modelo novo") e mostrou que o que mais preocupava funciona: as fontes, o .docx no Word, a Lixeira.

**As conferências 8 e 9:** a 8 (a tela se explica sozinha) aparece em 46 dos 77 itens, e a 9 (o caminho acompanha quem escreve), em 30. Uma das duas, pelo menos, está em 64 itens; 35 deles não ferem nenhuma das sete regras da costura (seção 9).

---

## 2. As causas comuns

Cada causa é uma raiz que aparece em vários caminhos. Resolver a causa resolve os itens dela; por isso esta seção é a que mais orienta a etapa 3. As seis primeiras letras da R2a (C1 a C6) estão aqui com outra letra, dita em cada linha.

### Causa A. Cada peça que abre é feita do seu jeito
- **O que é:** só 23 janelas e 7 menus usam uma peça comum (`src/telas/Janela.tsx` e `src/telas/MenuSuspenso.tsx`). As janelinhas, as barras de contexto, as colunas da direita, os avisos e as confirmações são feitos cada um à mão, com a sua conta de lugar, de altura, de Esc, de clique fora e de foco. Não há peça comum de janelinha, de aviso nem de confirmação. O inventário (`pecas.md`) conta 100 peças: 23 sobre a `Janela`, 7 sobre o `MenuSuspenso`, 7 do Windows e 63 à mão; e 12 jeitos de fechar e 7 de rolar.
- **Era:** a C1 da R2a, mais o que a R2b viu nas janelas e nos avisos.
- **Fere:** 5 (e a 6, quando a peça entra na moldura).
- **Itens que explica (20):** M-8, M-13, M-14, M-18, M-25, M-26, M-31, M-39, M-42, M-43, M-44, M-51, M-52, M-55, M-67, M-68, M-69, M-73, M-74, M-77.

### Causa B. O foco e o teclado não acompanham a ação
- **O que é:** depois de uma ação (criar, abrir, tirar uma peça, fechar um menu, abrir uma peça por atalho), o foco não vai para o lugar seguinte. Ou fica no fundo da página, ou fica no texto enquanto a peça aberta está longe na ordem do Tab.
- **Era:** a C2 da R2a, mais o R2b-A3.
- **Fere:** 9 (e a 5).
- **Itens que explica (10):** M-3, M-4, M-11, M-18, M-30, M-39, M-43, M-52, M-70, M-73.

### Causa C. A Abertura é um editor à parte
- **O que é:** a Abertura fica fora do editor do texto. Cada campo dela é um editor separado, com o seu desfazer; a Abertura tem outro histórico, que só ouve o Ctrl+Z com o foco nela; o título repetido tem um terceiro; e o ⚙, o menu de inserir e as barras são outros (`src/telas/AberturaEmBlocos.tsx`, `src/telas/FolhaEmFaixas.tsx`, `src/telas/LinhaDoTituloRepetido.tsx`, `src/telas/historico-da-abertura.ts`).
- **Era:** a C3 da R2a. Na revisão do motor, é o A-M12.
- **Fere:** 4 (e a 1).
- **Itens que explica (9):** M-10, M-14, M-29, M-30, M-32, M-33, M-34, M-35, M-70.

### Causa D. A fronteira entre o trabalho e a biblioteca
- **O que é:** cada trabalho guarda uma cópia de cada obra, ligada à biblioteca por um número de revisão. O "@" e o colar só enxergam as obras já ligadas ao trabalho; a mudança numa obra viaja de um trabalho para a biblioteca e dela para os outros, com pergunta ao abrir; e as obras parecidas de trabalhos diferentes ficam duas na biblioteca.
- **Era:** a C4 da R2a, mais o B-M8 da R2b.
- **Fere:** 3 (e a 9).
- **Itens que explica (7):** M-17, M-23, M-24, M-45, M-46, M-47, M-49.

### Causa E. A linha de uma obra não mostra o que a distingue
- **O que é:** nas listas, a obra aparece pelo resumo do cadastro (sobrenome, ano, título cortado, tipo), e não pela forma que a norma lhe dá no trabalho ("J. Pavan, 2025a") nem pelo que a separa de outra parecida (a inicial, o volume, as aspas). O resumo vem de `resumoDaReferencia` (`src/referencias/lista.ts`).
- **Fere:** 1 e 8.
- **Itens que explica (3):** M-21, M-46, M-50.

### Causa F. A tela explica por escrito
- **O que é:** em vez de a função se entender de olhar, a tela traz uma frase: embaixo de cada pergunta do assistente, de cada item do "Adicionar à abertura", de cada formato do Exportar, de cada campo do formulário da obra, no alto de cada janela do Painel. E os avisos que aparecem depois de uma ação dizem mais do que precisam ("o trabalho sai da norma neste ponto"). Nenhuma frase impede a tarefa; juntas, fazem a tela falar o tempo todo.
- **Era:** a C5 da R2a. É a raiz das notas N12, N13, N14 e N15.
- **Fere:** 8 (e a 7).
- **Itens que explica (12):** M-2, M-19, M-33, M-38, M-41, M-49, M-51, M-53, M-57, M-65, M-66, M-67.

### Causa G. As colunas e as faixas mexem com o texto
- **O que é:** a Estrutura, a Prévia, a gaveta, o painel "Opções do bloco" e o modo foco mudam a largura e o lugar da coluna do texto; as faixas de aviso entram entre o cabeçalho e o texto e empurram tudo para baixo. Quem está lendo uma linha a perde.
- **Era:** a C6 da R2a, mais as faixas da R2b.
- **Fere:** 6 (e a 9).
- **Itens que explica (7):** M-15, M-16, M-17, M-32, M-42, M-55, M-67.

### Causa H. A mesma escolha mora em vários lugares, com listas diferentes
- **O que é:** a mesma coisa se faz em dois ou três lugares, e cada lugar foi montado à parte: o tipo e o esqueleto; os três jeitos de inserir; a entrelinha no ⚙, no painel e na janela; o modelo no selo, no menu e nas Configurações; as três listas de obras; a janelinha e a janela da citação; o tema no Painel e no menu.
- **Fere:** 4, 5 e 7.
- **Itens que explica (9):** M-1, M-18, M-20, M-25, M-36, M-37, M-40, M-44, M-47.

### Causa I. Uma coisa por vez
- **O que é:** o que se faz com várias coisas é feito uma por uma: mover um bloco, pôr uma peça na Abertura, levar uma obra para outro trabalho, mover um trabalho para a pasta. Onde o "vários" existe (o ";" das citações), ele está escondido.
- **Fere:** 2.
- **Itens que explica (5):** M-11, M-22, M-29, M-48, M-64.

### Causa J. Apagar e desfazer mudam de um lugar para outro
- **O que é:** apagar tem um verbo, uma confirmação e uma volta diferentes em cada lugar. O trabalho vai para a Lixeira do Windows, sem aviso depois; a obra não tem volta, e a que está em uso nem se apaga; a pasta se "desfaz"; a peça da Abertura sai sem pergunta e sem Ctrl+Z; o ⚙ de um bloco não tem "Apagar".
- **Fere:** 1.
- **Itens que explica (7):** M-11, M-30, M-45, M-52, M-60, M-63, M-68.

### Causa K. O app não guarda o lugar da pessoa
- **O que é:** depois de uma ação, a pessoa volta para um lugar que não é o dela: ao sair de um trabalho, o Painel volta para "Seus trabalhos", e não para a pasta; salvar uma obra volta ao começo da lista; o passo 2 do assistente abre rolado; a Estrutura leva ao fim da lista de referências; fechado o aviso, nada lembra onde o arquivo exportado ficou.
- **Fere:** 9.
- **Itens que explica (6):** M-9, M-27, M-53, M-54, M-59, M-61.

**Itens sem causa comum (12):** M-5, M-6, M-7, M-12, M-28, M-56, M-58, M-62, M-71, M-72, M-75 e M-76. São defeitos ou escolhas de um lugar só.

---

## 3. Os oito caminhos, item por item

### 3.1 Começar

#### M-1. O tipo do trabalho e o esqueleto parecem a mesma coisa
- **Veio de:** R2a-1, N11, P17, 17a-13; o Francisco em 12/12/2026 (não gostou da ideia dos esqueletos).
- **O que acontece:** a mesma tela pergunta "Que trabalho é este?" (Artigo, TCC…) e "Quer começar com um esqueleto?" (Artigo, TCC (monografia)…), e escolher o tipo "Artigo" não escolhe o esqueleto "Artigo". O esqueleto aparece ainda em Inserir › "Esqueleto…" e em Inserir › "Salvar como esqueleto…" ([foto](fotos/R2a/comecar-tipo-e-esqueleto-1400-claro.png), [no Inserir](fotos/R2a/comecar-esqueleto-pelo-inserir-1400-claro.png)).
- **Fere:** 4, 8.
- **Quem viu:** o Francisco (N11, P17); o Claude no navegador.
- **Causa comum:** H (dois catálogos separados: o tipo em `src/telas/Assistente.tsx`, o esqueleto em `src/esqueletos/`).
- **Peso proposto:** alto. É a primeira decisão de todo trabalho, e o Francisco a apontou três vezes.
- **Vai para:** etapa 3 (pergunta 2).

#### M-2. O primeiro passo do assistente pede muito e explica muito
- **Veio de:** R2a-2, N12, N13, N15, 17a-12, 17a-13.
- **O que acontece:** quatro decisões numa tela que rola (o tipo, o modelo, o esqueleto e o idioma); a 900 px de altura, o "Continuar" fica fora da vista. Cada pergunta tem uma linha de explicação, e cada cartão, uma descrição; os passos 2 e 3 trazem mais ([foto](fotos/R2a/assistente-passo1-1400-claro.png), [o fim da tela](fotos/R2a/assistente-passo1-fim-1400-claro.png), [a 1000 px](fotos/R2a/comecar-assistente-passo1-1000-escuro.png)).
- **Fere:** 7, 8.
- **Quem viu:** o Francisco (N12, N13, N15); o Claude no navegador.
- **Causa comum:** F.
- **Peso proposto:** médio. Há três notas do Francisco aqui, mas elas falam do app inteiro; no assistente, a pessoa passa uma vez por trabalho.
- **Vai para:** etapa 3 (perguntas 2 e 9).

#### M-3. Depois de criar ou abrir um trabalho, o cursor não está no texto
- **Veio de:** R2a-3, R2a-A7.
- **O que acontece:** o foco fica no fundo da página. Digitar logo depois de criar não escreve nada: é preciso clicar no texto antes da primeira letra. O mesmo ao abrir um trabalho pelo Painel e ao trazer um .docx; dentro do assistente, o passo 2 abre com o foco no "Continuar", e não no campo do título ([foto](fotos/R2a/comecar-trabalho-novo-1400-claro.png)).
- **Fere:** 9.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** B.
- **Peso proposto:** alto. É o primeiro gesto de todo trabalho, e a pessoa não vê por que não escreveu.
- **Vai para:** correção pequena antes da etapa 3 (o cursor no texto ao criar e ao abrir); o foco dentro do assistente segue com ele para a etapa 3.

#### M-4. O assistente não anda pelo teclado
- **Veio de:** R2a-4, R2a-A10.
- **O que acontece:** o Enter não avança no passo 1 nem no 2; até o "Continuar" são 6 paradas do Tab. Nos cartões, o que está em foco e o que está marcado se parecem ([foto](fotos/R2a/comecar-teclado-foco-igual-a-selecionado-1400-claro.png)).
- **Fere:** 9.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** B.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (o assistente é redesenhado com a pergunta 2); a diferença entre o foco e o marcado, etapa 4.

#### M-5. "A partir de um arquivo…": o nome e o caminho comprido
- **Veio de:** R2a-5, N12.
- **O que acontece:** a nota 12 fala de "A partir de outro trabalho"; esse botão não existe, e é de "A partir de um arquivo…" que ela fala. O botão traz um .docx (ou .odt, .md, .html, .txt), não outro trabalho do Apud, e o nome não diz isso. Depois do resumo do que veio, vêm os mesmos 3 passos do trabalho vazio: 9 passos até escrever ([foto](fotos/R2a/comecar-docx-depois-de-escolher-1400-claro.png)).
- **Fere:** 8, 9.
- **Quem viu:** o Francisco (N12, que sugere "Abrir" ou "Importar"); o Claude no navegador.
- **Causa comum:** —.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 13, os nomes).

#### M-6. "A partir de um arquivo…": o filtro, o título e a linha repetida
- **Veio de:** R2a-5, W-2.
- **O que acontece:** três detalhes do mesmo caminho:
  - no Windows, a janela se chama só "Abrir", e o filtro, "Arquivos personalizados": nada diz quais formatos o Apud abre. A "Trazer obras ou PDFs" faz certo ("Obras (CSL-JSON, BibTeX, RIS) e…");
  - o título do trabalho vem do nome do arquivo ("zotero"), e não do título do documento; o autor não vem, e o passo 2 para em "Escreva o nome de pelo menos um autor" ([foto](fotos/R2a/comecar-docx-passo2-1400-claro.png));
  - no resumo, a mesma citação estragada aparece em duas linhas.
- **Fere:** 8, 9.
- **Quem viu:** o Claude no navegador; o Claude no Windows (o filtro).
- **Causa comum:** —. O filtro, causa provável: o Painel escolhe o arquivo por um campo de arquivo da página (`escolherArquivos`, `src/editor/imagens.ts`), e não pela janela do sistema que as obras usam (`escolher_obras`, `src-tauri/src/lib.rs`); lido no código, não testado.
- **Peso proposto:** baixo.
- **Vai para:** correção pequena antes da etapa 3.

#### M-7. Trazer o texto de um arquivo, só pelo Painel
- **Veio de:** R2a-6, P19.
- **O que acontece:** dentro de um trabalho aberto não há como trazer o texto de um .docx: só "A partir de um arquivo…", no Painel, lê um arquivo, e sempre cria um trabalho novo.
- **Fere:** 3, 9.
- **Quem viu:** o Francisco (P19); o Claude no navegador.
- **Causa comum:** —.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (já está na lista dela: "entrada e saída").

#### M-8. As janelas do Windows abrem pequenas, no canto da tela
- **Veio de:** W-1.
- **O que acontece:** "Salvar o documento do Word" e "Trazer obras ou PDFs" aparecem pequenas, no canto de cima à esquerda da tela, e não no meio da janela do Apud. Na primeira vez, a "Abrir" do "A partir de um arquivo…" ficou minimizada no pé da tela (pode ter sido efeito do clique do Claude em segundo plano; na segunda, abriu normal). Sem foto.
- **Fere:** 5, 8.
- **Quem viu:** o Claude no Windows.
- **Causa comum:** A. Causa provável, a conferir: as janelas do sistema são abertas sem a janela do Apud como dona (em `src-tauri/src/lib.rs`, as seis chamadas de `app.dialog().file()` não dizem de que janela são).
- **Onde mais:** exportar, levar e trazer obras, mandar e importar um modelo.
- **Peso proposto:** baixo.
- **Vai para:** correção pequena antes da etapa 3.

#### M-9. No assistente, o passo 2 abre rolado
- **Veio de:** W-10.
- **O que acontece:** o passo 1 é comprido, e a pessoa rola até o "Continuar". O passo 2 abre na mesma rolagem, com o indicador dos passos e o começo do título fora da vista. Sem foto.
- **Fere:** 9.
- **Quem viu:** o Claude no Windows.
- **Causa comum:** K.
- **Peso proposto:** baixo.
- **Vai para:** correção pequena antes da etapa 3 (se o assistente ficar como está até a etapa 6); senão, some com o redesenho.

### 3.2 Escrever

#### M-10. A barra de cima não acompanha o cursor na Abertura
- **Veio de:** R2a-7.
- **O que acontece:** com o cursor no resumo, na errata ou no título repetido, a barra continua mostrando o último bloco do texto ("Título 1", "No PDF: Título 1 · negrito…"). A contagem de palavras também não muda ([foto](fotos/R2a/abertura-resumo-1400-claro.png)).
- **Fere:** 4, 8.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** C.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (com a Abertura, pergunta 3).

#### M-11. Mover e apagar um bloco: sem atalho, um por vez
- **Veio de:** R2a-8, P13, 17a-4.
- **O que acontece:** não há atalho para mover um bloco: pelo teclado são 7 teclas para subir um parágrafo uma posição. O ⚙ não tem "Apagar". Só se move um bloco por vez. Nas referências feitas à mão, o Alt+↑ e o Alt+↓ já movem ([foto](fotos/R2a/escrever-mover-pelo-engrenagem-1400-claro.png)).
- **Fere:** 1, 2, 9.
- **Quem viu:** o Francisco (P13); o Claude no navegador.
- **Causa comum:** I, J, B.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (já está na lista dela: "vários blocos selecionados e movidos juntos").

#### M-12. Ao arrastar um bloco, a rolagem automática corre rápido demais
- **Veio de:** W-5.
- **O que acontece:** com o mouse de verdade, segurando a alça (⠿) e descendo até perto da borda de baixo, o texto rolou vários parágrafos em menos de um segundo, até a seção seguinte. O resto do arrastar funciona bem (seção 4). Sem foto.
- **Fere:** 9.
- **Quem viu:** o Claude no Windows.
- **Causa comum:** —.
- **Peso proposto:** médio.
- **Vai para:** correção pequena antes da etapa 3.

#### M-13. A tabela: o tamanho, a barra e o "− Coluna" calado
- **Veio de:** R2a-9, R2a-A2, 17a-3.
- **O que acontece:** a tabela entra sempre com 3 × 3, sem perguntar; a barra dela flutua em cima da Estrutura e da linha da Abertura; com o cursor no título da tabela, "− Coluna" não faz nada e não diz por quê; e o botão que mostra "− Coluna" se chama "Apagar coluna" para o leitor de tela ([foto](fotos/R2a/escrever-tabela-inserida-1400-claro.png), [a barra](fotos/R2a/escrever-barra-da-tabela-1400-claro.png)).
- **Fere:** 5, 8.
- **Quem viu:** o Claude no navegador; a 17a (o empurrão, já resolvido).
- **Causa comum:** A.
- **Peso proposto:** médio.
- **Vai para:** etapa 3.

#### M-14. Uma barra de contexto fica presa no alto e tapa o "Adicionar à abertura"
- **Veio de:** R2a-10.
- **O que acontece:** depois de inserir uma página em branco no texto e clicar na capa, a barra "Página em branco · Mostrar o número…" fica no alto, da largura da tela. Ela cobre a linha da Abertura, e o clique no "Adicionar à abertura" cai na barra. Só some quando o cursor volta ao texto ([foto](fotos/R2a/abertura-barra-da-pagina-em-branco-fica-1400-claro.png)).
- **Fere:** 5, 6.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** A, C.
- **Onde mais:** as barras da tabela, da figura e do índice.
- **Peso proposto:** alto. Impede um clique.
- **Vai para:** correção pequena antes da etapa 3.

#### M-15. O modo foco
- **Veio de:** R2a-11, R2a-A6, P21, N17.
- **O que acontece:** o modo foco esconde as colunas e esmaece os outros parágrafos, mas deixa as barras, o selo "No PDF", o Exportar e o ⚙. O texto pula uns 84 px ao entrar. Não há botão para entrar nem para sair. O texto esmaecido tem contraste de 2,08:1 no Claro (as WCAG pedem 4,5:1) ([foto](fotos/R2a/escrever-modo-foco-1400-claro.png), [a 1000 px](fotos/R2a/escrever-modo-foco-1000-escuro.png)).
- **Fere:** 6, 8.
- **Quem viu:** o Francisco (P21, N17); o Claude no navegador.
- **Causa comum:** G.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 10); o esmaecido, etapa 4.

#### M-16. O texto pula quando uma coluna abre
- **Veio de:** R2a-12, R2b-7, N17, 17a; confirmado na passada no Windows.
- **O que acontece:** com a Prévia (Alt+P), a coluna do texto sai do meio e vai para a esquerda, e as linhas se rearrumam; com a gaveta (Alt+R), o texto pula 168 px. A 1000 px, com a Estrutura e a gaveta abertas, a coluna do texto fica com cerca de 180 px, umas três palavras por linha ([a Prévia](fotos/R2a/escrever-previa-aberta-1400-claro.png), [a gaveta a 1000 px](fotos/R2b/gaveta-1000-escuro.png)).
- **Fere:** 6, 9.
- **Quem viu:** o Claude no navegador; o Claude no Windows; o Francisco (N17).
- **Causa comum:** G.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 11).

#### M-17. Colar: a citação de outro trabalho vira texto, sem aviso
- **Veio de:** R2a-13, P4, A-M11 = B-M6.
- **O que acontece:** uma citação copiada de um trabalho do Apud e colada noutro entra como texto comum, sem faixa e sem sugestão, mesmo com a obra na biblioteca. Já a citação escrita à mão num texto de fora ganha uma sugestão, mas aceitá-la são 3 passos fora do texto, numa faixa que empurra a tela 53 px ([foto](fotos/R2a/citar-colar-de-outro-trabalho-1400-claro.png), [as sugestões](fotos/R2a/escrever-colar-sugestoes-1400-claro.png)).
- **Fere:** 3, 6, 9.
- **Quem viu:** o Claude no navegador; a revisão do motor; o Francisco (P4, o "[citação]", já corrigido).
- **Causa comum:** D, G.
- **Peso proposto:** alto. A citação perde a obra sem a pessoa perceber.
- **Vai para:** etapa 3 (pergunta 8).

#### M-18. Os menus da barra
- **Veio de:** R2a-14, R2a-A7, 17a-9.
- **O que acontece:** o Editar não tem Copiar, Recortar, Selecionar tudo nem Localizar (não há busca no texto); o Inserir tem 21 itens, e "Nota de rodapé" e "Tabela" não têm atalho; Referências › "Abrir a lista" repete Exibir › "Referências"; e depois do Esc o foco fica no nome do menu, não volta ao texto ([Inserir](fotos/R2a/escrever-menu-inserir-1400-claro.png), [Exibir](fotos/R2a/escrever-menu-exibir-1400-claro.png)).
- **Fere:** 5, 8, 9.
- **Quem viu:** o Claude no navegador; a 17a.
- **Causa comum:** A, B, H.
- **Peso proposto:** médio (a falta da busca no texto pode ser alto: pergunta 14).
- **Vai para:** etapa 3; a busca que acha tudo (Ctrl+K) já está em "Depois da V2".

#### M-19. A janela da nota cobre o texto
- **Veio de:** R2a-15.
- **O que acontece:** a nota se escreve numa janela que escurece o texto todo e traz uma linha de explicação ([foto](fotos/R2a/escrever-janela-da-nota-1400-claro.png)).
- **Fere:** 8, 9.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** F.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3; escrever a nota no pé da página já está em "Depois da V2" (`documentos/pendencias.md`, item 9).

#### M-20. Três jeitos de inserir, com listas diferentes
- **Veio de:** R2a-16.
- **O que acontece:** a barra "/", o menu Inserir e os botões da barra de cima oferecem seleções diferentes (a "/" não tem os grupos nem o Esqueleto; o Inserir não tem os títulos). Na Abertura, um quarto jeito: o "Adicionar à abertura" ([a "/"](fotos/R2a/escrever-barra-menu-1400-claro.png)).
- **Fere:** 4.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** H.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (com a Abertura, pergunta 3).

### 3.3 Citar

#### M-21. Autores com o mesmo sobrenome não se distinguem
- **Veio de:** R2a-17, N3.
- **O que acontece:** na revista de teste, J. Pavan e L. Pavan têm 8 obras de 2025. A lista do "@" mostra cada uma como "Pavan (2025)", sem a inicial e sem a letra; só a linha marcada mostra "(J. Pavan, 2025a)". "@pavan l" não filtra pela inicial. O cartão e a gaveta também não distinguem ([foto](fotos/R2a/citar-arroba-mesmo-sobrenome-1400-claro.png), [a gaveta](fotos/R2a/citar-gaveta-mesmo-sobrenome-1400-claro.png)).
- **Fere:** 1, 8.
- **Quem viu:** o Francisco (N3); o Claude no navegador.
- **Causa comum:** E.
- **Peso proposto:** alto. É uma nota do Francisco, e a escolha é às cegas.
- **Vai para:** etapa 3 (pergunta 5).

#### M-22. Citar várias obras: o caminho existe, mas não se vê
- **Veio de:** R2a-18, N2, P12.
- **O que acontece:** o ";" logo depois de uma citação junta outra obra sem abrir nada, mas nada na tela ensina isso. Pelo que a tela mostra, o caminho é clicar na citação, "+ Outra obra", escolher e OK (4 passos, com o mouse). A ordem das obras no ";" é outra que a do "@" ([foto](fotos/R2a/citar-ponto-e-virgula-duas-obras-1400-claro.png)).
- **Fere:** 2, 8.
- **Quem viu:** o Francisco (N2, P12); o Claude no navegador.
- **Causa comum:** I.
- **Peso proposto:** alto. É uma nota do Francisco e uma tarefa de todo dia.
- **Vai para:** etapa 3 (pergunta 4).

#### M-23. O "@" não procura na biblioteca
- **Veio de:** R2a-19, N1.
- **O que acontece:** num trabalho sem obras ligadas, "@silva" responde "Você ainda não cadastrou nenhuma obra.", com 55 obras na biblioteca, a Silva (2020) entre elas. "Cadastrar uma obra…" leva a cadastrar de novo uma obra que já existe ([foto](fotos/R2a/citar-arroba-obra-nao-cadastrada-1400-claro.png)).
- **Fere:** 3, 8, 9.
- **Quem viu:** o Claude no navegador; é parte da N1 do Francisco.
- **Causa comum:** D.
- **Peso proposto:** alto. A frase diz uma coisa que não é verdade e leva a duplicar a obra.
- **Vai para:** etapa 3 (pergunta 6).

#### M-24. Inserir uma citação ainda interrompe, fora do DOI
- **Veio de:** R2a-20, N1, 17a-1.
- **O que acontece:** com o DOI, citar uma obra nova são dois Enter. Sem DOI, "Cadastrar uma obra…" leva à gaveta, com um formulário longo, e a frase fica parada com "@silva" escrito. Com o Crossref fora do ar, a única saída é "Deixar como texto". A confirmação do DOI passa por cima da coluna de ícones ([foto](fotos/R2a/citar-cadastrar-uma-obra-pelo-arroba-1400-claro.png), [sem rede](fotos/R2a/citar-doi-depois-do-enter-1400-claro.png)).
- **Fere:** 9.
- **Quem viu:** o Francisco (N1); o Claude no navegador; a 17a.
- **Causa comum:** D.
- **Peso proposto:** alto. É a nota 1 do Francisco: tira a pessoa da frase.
- **Vai para:** etapa 3 (pergunta 7).

#### M-25. A janelinha da citação cobre o texto que se cita, e fala outra língua que a janela
- **Veio de:** R2a-21, N15, N16, 17a-5.
- **O que acontece:** a 1400 px, a janelinha cobre umas 5 linhas embaixo da citação; a 1000 px, abre por cima e cobre umas 14. Os nomes mudam da janelinha para a janela "Editar citação" ("tirar da lista de referências" × "Tirar", que é outra ação). Na janelinha, clicar fora **grava** a mudança; no ⚙ de um bloco, só fecha ([a 1400](fotos/R2a/citar-janelinha-da-citacao-1400-claro.png), [a 1000](fotos/R2a/citar-janelinha-da-citacao-1000-claro.png)).
- **Fere:** 5, 7, 8.
- **Quem viu:** o Francisco (N15, N16); o Claude no navegador; a 17a.
- **Causa comum:** A, H.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 12).

#### M-26. A janela "Editar citação" é mais alta que a tela
- **Veio de:** R2a-22.
- **O que acontece:** a janela tem uns 1.250 px de altura numa tela de 900. Quem rola é o fundo escuro, levando a janela junto; "Salvar citação" e "Cancelar" ficam fora da vista até rolar ([foto](fotos/R2a/citar-janela-de-citar-1400-claro.png), [rolada](fotos/R2a/citar-janela-de-citar-rolada-1400-claro.png)).
- **Fere:** 5, 6.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** A.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 12: a janela pode se juntar à janelinha).

#### M-27. A gaveta vista do texto
- **Veio de:** R2a-23.
- **O que acontece:** as obras da gaveta não têm "Citar": para citar uma obra vista ali, é preciso voltar ao texto e usar o "@". Na Estrutura, "Referências" leva ao **fim** da lista (o começo fica 3.404 px acima) ([foto](fotos/R2a/citar-gaveta-de-referencias-1400-claro.png), [a lista](fotos/R2a/citar-lista-de-referencias-no-texto-1400-claro.png)).
- **Fere:** 8, 9.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** K (a Estrutura).
- **Peso proposto:** médio (o "Citar"); baixo (a Estrutura).
- **Vai para:** etapa 3 (o "Citar"); correção pequena antes da etapa 3 (a Estrutura levar ao começo da lista).

#### M-28. Um espaço antes da pontuação, na tela
- **Veio de:** R2a-24, N16.
- **O que acontece:** na tela, "(Coelho, 2025d, p. 12) ." parece ter um espaço antes do ponto. É o espaço interno do destaque azul da citação; o PDF sai certo ([foto](fotos/R2a/citar-depois-do-enter-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Francisco (N16); o Claude no navegador.
- **Causa comum:** —.
- **Peso proposto:** baixo.
- **Vai para:** etapa 4 (com "a citação mais quieta no texto").

### 3.4 Montar a Abertura

#### M-29. A Abertura é um mundo à parte
- **Veio de:** R2a-25, P14, P15, P16, N17, N18, 17a-10, 17a-11, A-M12.
- **O que acontece:** cada peça pede o "Adicionar à abertura" de novo (2 passos por peça); a Estrutura não mostra a Abertura; o ⚙ das peças tem outro desenho que o ⚙ do texto, sem mover; a capa e a folha de rosto são faixas com "+ Peça", "+ Texto" e "+ Logo", e não texto; pelo Tab, com a Abertura aberta, são 107 paradas até o texto ([a capa](fotos/R2a/abertura-capa-1400-claro.png), [o menu](fotos/R2a/abertura-adicionar-a-abertura-1400-claro.png)).
- **Fere:** 4, 5, 9.
- **Quem viu:** o Francisco (P14 a P16, N17, N18); o Claude no navegador; a revisão do motor.
- **Causa comum:** C, I.
- **Onde mais:** o sumário, a lista de referências no texto, a página em branco, os apêndices e os anexos têm cada um a sua barra ou a sua tela.
- **Peso proposto:** alto. É a regra 4, a mais funda da reforma.
- **Vai para:** etapa 3 (pergunta 3). Guardar a Abertura como blocos mexe no formato do .apud: vira parte própria, com a conversão dos trabalhos antigos.

#### M-30. "Tirar da abertura" não tem volta
- **Veio de:** R2a-26, R2a-A7.
- **O que acontece:** "Tirar da abertura" tira a peça na hora, sem pergunta. O Ctrl+Z não a traz de volta, e o foco se perde. O texto do resumo, da dedicatória, da epígrafe e da errata volta com a peça, pelo "Adicionar à abertura"; o arranjo da capa e da folha de rosto, a ficha e um PDF posto na peça não voltam ([foto](fotos/R2a/abertura-engrenagem-do-sumario-1400-claro.png)).
- **Fere:** 1, 4.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** C, J, B (há pelo menos quatro históricos de desfazer separados: o do texto, o da Abertura, o do título repetido e o de cada campo).
- **Peso proposto:** alto. Faz perder trabalho (o arranjo da capa).
- **Vai para:** etapa 3 (pergunta 15, o desfazer).

#### M-31. O menu "Adicionar à abertura" passa da tela e não rola
- **Veio de:** R2a-27, P6.
- **O que acontece:** num trabalho novo em ABNT, o menu vai até 958 px numa tela de 900: "Página em branco", o último item, fica fora da tela, e o menu não rola ([foto](fotos/R2a/abertura-adicionar-a-abertura-1400-claro.png)).
- **Fere:** 5.
- **Quem viu:** o Claude no navegador; o Francisco (P6, a mesma queixa no Inserir, já resolvida lá).
- **Causa comum:** A.
- **Peso proposto:** alto. Um item que não se alcança.
- **Vai para:** correção pequena antes da etapa 3.

#### M-32. Texto desenhado por cima de texto
- **Veio de:** R2a-28, N16; "Ver no uso" (a errata a 1000 px).
- **O que acontece:** no título do apêndice, o rótulo "APÊNDICE A" e o texto-guia se desenham um por cima do outro; na errata, o texto-guia da referência invade a linha de baixo. A 1000 px, com a Estrutura e a Prévia abertas, a tabela de correções não cabe nos 228 px da coluna: as células cortam as palavras, e a errata fica ilegível ([o apêndice de perto](fotos/R2a/abertura-apendice-texto-sobreposto-zoom.png), [a errata](fotos/R2a/abertura-errata-tabela-1000-com-estrutura-e-previa-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Claude no navegador; o Francisco (N16).
- **Causa comum:** C, G.
- **Peso proposto:** médio (alto a 1000 px com as colunas abertas).
- **Vai para:** correção pequena antes da etapa 3 (o texto-guia por cima do texto); a errata numa coluna estreita, etapa 3 (com a causa G).

#### M-33. Explicações por toda a Abertura
- **Veio de:** R2a-29, N12, N13, N15, 17a-7.
- **O que acontece:** o menu traz uma frase embaixo de vários itens ("costuma ser pedida em teses e dissertações", "a ABNT não pede"); o ⚙ do sumário, três linhas; a errata, duas; a capa, "clique para preencher" em cada campo vazio ([o menu](fotos/R2a/abertura-adicionar-a-abertura-1400-claro.png), [o ⚙](fotos/R2a/abertura-engrenagem-do-sumario-1400-claro.png)).
- **Fere:** 7, 8.
- **Quem viu:** o Francisco (N12, N13, N15); o Claude no navegador; a 17a.
- **Causa comum:** F, C.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 9).

#### M-34. O sumário na tela não mostra o sumário
- **Veio de:** R2a-30.
- **O que acontece:** a peça Sumário mostra só "Montado pelo Apud…". As entradas aparecem só na Prévia e no PDF ([foto](fotos/R2a/abertura-sumario-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** C.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (com a Abertura).

#### M-35. O título repetido é um botão, e não um título
- **Veio de:** R2a-31, R2a-A2, R2a-A3, P9, P14, A-M12.
- **O que acontece:** na revista em APA, a linha "Título repetido" é um botão: clicar nela e digitar não muda nada, e a seta para baixo não entra no texto. O Delete e o Ctrl+Z funcionam, mas só ali. O nome para o leitor de tela é uma frase longa que não contém o texto visível, e a linha tem 21 px de altura ([foto](fotos/R2a/abertura-titulo-repetido-1400-claro.png)).
- **Fere:** 1, 4.
- **Quem viu:** o Francisco (P9, P14); o Claude no navegador; a revisão do motor.
- **Causa comum:** C.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (com a Abertura).

### 3.5 Configurar

#### M-36. O mesmo valor se escolhe com controles, opções e nomes diferentes
- **Veio de:** R2b-1, N9, N10, 17a-5.
- **O que acontece:** a entrelinha da citação longa aparece de três jeitos: botões "1", "1,5", "2" no ⚙; uma lista "simples · padrão", "1,15", "1,5", "duplo" no painel e na janela. O "2" do ⚙ vira "duplo" no painel; o "1,15" não existe no ⚙. O mesmo com o tamanho, o recuo, o espaço e o alinhamento ([o ⚙](fotos/R2b/janelinha-citacao-longa-1400-claro.png), [o painel](fotos/R2b/painel-opcoes-citacao-longa-1400-claro.png)).
- **Fere:** 5, 8.
- **Quem viu:** o Francisco (N9, N10); o Claude no navegador; a 17a.
- **Causa comum:** H (duas fontes para a mesma escolha: `src/editor/Ajustes.tsx` e `src/modelos/painel.ts`).
- **Peso proposto:** médio. As notas N9 e N10 falam das configurações inteiras; este item é a parte delas que tem causa clara.
- **Vai para:** etapa 3 (pergunta 16).

#### M-37. "Todos os iguais" vem marcado, e a janelinha mistura três alcances
- **Veio de:** R2b-2, N9, N10.
- **O que acontece:** quem abre o ⚙ de um parágrafo para mudar "este" parágrafo muda, sem perceber, todos: "Todos os iguais" é o padrão. Com "Só este" marcado, a mesma janelinha ainda mostra "O trabalho todo: Fonte, Tamanho". E o nome do "Só este" muda de um lugar para outro ([foto](fotos/R2b/janelinha-paragrafo-so-este-1400-claro.png)).
- **Fere:** 7, 8.
- **Quem viu:** o Francisco (N9, N10); o Claude no navegador.
- **Causa comum:** H.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 17).

#### M-38. O aviso de "fora da norma" assusta e aparece fora da vista
- **Veio de:** R2b-3, N14, N13.
- **O que acontece:** no ⚙, o aviso entra no fim da janelinha, abaixo da área que aparece: quem mudou a entrelinha no alto não o vê sem rolar. Quando o vê, é uma frase longa que cita a norma e diz que "o trabalho sai da norma neste ponto", para uma escolha que o modelo permite e que muitos manuais pedem ([foto](fotos/R2b/aviso-fora-da-norma-na-janelinha-1400-claro.png)).
- **Fere:** 8, 9.
- **Quem viu:** o Francisco (N14, N13); o Claude no navegador.
- **Causa comum:** F.
- **Onde mais:** o painel, a janela, o Editor de modelo e o ponto laranja de "Abertura" na lista de assuntos, que só se explica para o leitor de tela.
- **Peso proposto:** médio. Mais baixo do que a N14 pode sugerir ("deixa a pessoa insegura"): o aviso não impede nada nem tira do texto. Se a insegurança for o que mais incomoda o Francisco no configurar, sobe para alto.
- **Vai para:** etapa 3 (pergunta 18).

#### M-39. Os atalhos abrem a peça, mas o foco fica no texto, e o Esc não fecha
- **Veio de:** R2b-A3, R2b-4, W-4; "Ver no uso" (R0d-4).
- **O que acontece:** o Alt+F (o ⚙), o Alt+O (o painel) e o Alt+R (a gaveta) abrem a peça e deixam o foco no texto. O Tab não vai para ela, e o Esc não fecha o ⚙ enquanto o cursor está no texto: quem abriu pelo teclado precisa do mouse para mudar qualquer coisa e para fechar. **O Esc foi confirmado no Windows.** Sem foto.
- **Fere:** 5, 9.
- **Quem viu:** o Claude no navegador; o Claude no Windows.
- **Causa comum:** B, A (as três peças deixam o foco no editor de propósito, para não tirar a pessoa do texto).
- **Peso proposto:** alto. Para quem usa o teclado, trava a tarefa comum de configurar um bloco.
- **Vai para:** correção pequena antes da etapa 3 (o Esc fechar o ⚙); para onde vai o foco, etapa 3 (pergunta 19).

#### M-40. O "Modelo" do trabalho mostra só ABNT e APA, em três lugares
- **Veio de:** R2b-5, P10, A-A5 = B-6.1.
- **O que acontece:** quem quer Vancouver procura em "Modelo" (o selo do cabeçalho, o menu Modelo e Configurações › Trabalho) e só acha ABNT e APA. O Vancouver mora em Configurações › Citações › "Como citar?". Nada nos três lugares diz que ele é um jeito de citar dentro da ABNT ([o menu](fotos/R2b/menu-modelo-1400-claro.png), [as Configurações](fotos/R2b/configuracoes-aba-trabalho-1400-claro.png)).
- **Fere:** 7, 8.
- **Quem viu:** o Francisco (P10); o Claude no navegador; a revisão do motor. Não é defeito: é a decisão 16.
- **Causa comum:** H.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 13, os nomes).

#### M-41. Explicações e rótulos que poluem as configurações
- **Veio de:** R2b-6, R2b-A1, N13, N15, 17a-7.
- **O que acontece:** "padrão" ao lado de cada linha (oito numa tela de "Mais usadas"), em cinza claro de contraste baixo (3,75:1; o AA pede 4,5:1); frases de explicação embaixo dos controles; uma descrição embaixo de cada tipo de trabalho ([foto](fotos/R2b/configuracoes-mais-usadas-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Francisco (N13, N15); o Claude no navegador; o axe-core (o contraste).
- **Causa comum:** F.
- **Peso proposto:** baixo (o contraste do "padrão": médio).
- **Vai para:** etapa 3 (pergunta 9); a cor do "padrão", etapa 4.

#### M-42. Abrir uma peça de configuração aperta ou tapa o texto
- **Veio de:** R2b-7, W-4, P20, N17, 17a-4.
- **O que acontece:** a janelinha do ⚙ abre por cima do parágrafo vizinho e às vezes do próprio bloco (no Windows, embaixo e à esquerda, tapando o texto); a 900 px de altura, só mostra dois ou três grupos de cada vez. O painel e a gaveta (440 px) empurram o texto para o lado. A janela de configurações tapa tudo ([foto](fotos/R2b/janelinha-paragrafo-so-este-1400-claro.png), [a 1000 px](fotos/R2b/janelinha-paragrafo-1000-escuro.png)).
- **Fere:** 9.
- **Quem viu:** o Francisco (P20, N17); o Claude no navegador; o Claude no Windows.
- **Causa comum:** G, A.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (perguntas 11 e 17).

#### M-43. Painel, gaveta, Prévia e janelas fecham cada um de um jeito
- **Veio de:** R2b-8, R2a-A13.
- **O que acontece:** o Esc fecha o ⚙ (menos com o cursor no texto) e as janelas; não fecha o painel, a gaveta nem a Prévia, que só fecham pelo botão, e depois o foco vai para o fundo da página. O clique fora fecha as janelas comuns, mas não a de configurações. Quem aprende o Esc num lugar erra no outro.
- **Fere:** 5.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** A, B.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (a regra de comportamento; as peças comuns nascem na etapa 5).

#### M-44. As preferências do programa não têm lugar
- **Veio de:** R2b-30, 17a.
- **O que acontece:** o tema está no cabeçalho do Painel (três botões) e, dentro do trabalho, no menu Arquivo; o corretor, só no menu; "Sobre o Apud" é um link no rodapé do Painel, em nenhum menu, e fecha com o clique fora de um jeito diferente das outras janelas ([foto](fotos/R2b/painel-1400-claro.png)).
- **Fere:** 5, 7.
- **Quem viu:** o Claude no navegador; a 17a.
- **Causa comum:** H, A.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (pergunta 20).

### 3.6 Trazer e levar obras

As notas N4 e N5 do Francisco ("a gestão das obras na biblioteca precisa melhorar") cobrem os itens M-45 a M-48. Cada um, sozinho, tem peso médio, porque há caminho; **juntos, e com os três altos do citar que têm a mesma causa D (M-17, M-23, M-24), a biblioteca é o bloco que mais pede decisão antes da etapa 3** (o B-M8, pergunta 5).

#### M-45. Não dá para apagar uma obra em uso, e o app não diz por quê nem como
- **Veio de:** R2b-9, R2b-A5, N5.
- **O que acontece:** na Biblioteca, o ⋯ da obra tem um só item, "Apagar…", desativado. O motivo só aparece passando o mouse; o teclado e o leitor de tela recebem "Apagar…, desativado". Para apagar de verdade, é preciso abrir cada trabalho que usa a obra e apagá-la lá. Na gaveta, a mesma obra se apaga com aviso: o mesmo verbo faz coisas diferentes ([foto](fotos/R2b/biblioteca-apagar-obra-em-uso-1400-claro.png)).
- **Fere:** 1, 8.
- **Quem viu:** o Francisco (N5); o Claude no navegador.
- **Causa comum:** J, D.
- **Peso proposto:** médio. Mais baixo do que uma nota do Francisco costuma pedir: há caminho, e a tarefa é rara.
- **Vai para:** etapa 3 (pergunta 6).

#### M-46. A mesma obra aparece duas ou mais vezes na biblioteca
- **Veio de:** R2b-10, N4; `documentos/pendencias.md`, "Sem parte ainda", item 8.
- **O que acontece:** das 106 obras dos três trabalhos de teste, 24 títulos aparecem duas vezes (por exemplo, com aspas retas num trabalho e curvas no outro). A lista não mostra o que as diferencia, e não há "juntar" ([foto](fotos/R2b/biblioteca-1400-claro.png), [dois "Adorno (2016)"](fotos/R2b/biblioteca-1000-escuro.png)).
- **Fere:** 3.
- **Quem viu:** o Francisco (N4); o Claude no navegador.
- **Causa comum:** D, E.
- **Peso proposto:** médio. Cresce a cada trabalho novo; se o Francisco já esbarra nisso na biblioteca dele, sobe para alto.
- **Vai para:** etapa 3 (pergunta 6); a ferramenta de juntar, se for escolhida, é um recurso novo.

#### M-47. Três listas de obras, cada uma com o seu jeito
- **Veio de:** R2b-11, N4.
- **O que acontece:** a Biblioteca do Painel, a gaveta "Neste trabalho" e a gaveta "Biblioteca" mostram a mesma obra com ações diferentes: "Editar" e um ⋯ só com "Apagar…"; "Editar" e um ⋯ com mais itens; só "Usar neste trabalho", sem busca e sem ordem ([o Painel](fotos/R2b/biblioteca-1400-claro.png), [neste trabalho](fotos/R2b/gaveta-neste-trabalho-1400-claro.png), [a aba Biblioteca](fotos/R2b/gaveta-aba-biblioteca-1400-claro.png)).
- **Fere:** 3, 5.
- **Quem viu:** o Francisco (N4); o Claude no navegador.
- **Causa comum:** H, D.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 6).

#### M-48. Levar as obras de um trabalho para outro, só uma por vez ou por um arquivo
- **Veio de:** R2b-12, N4.
- **O que acontece:** não se marcam várias obras, e não há "as obras do trabalho A". Pela lista são 43 cliques para o artigo de teste; pelo arquivo, cerca de 15 passos, com duas janelas do Windows. Também não se apagam várias de uma vez.
- **Fere:** 2, 9.
- **Quem viu:** o Francisco (N4); o Claude no navegador.
- **Causa comum:** I.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 21).

#### M-49. Editar uma obra muda outros trabalhos, sem dizer na hora
- **Veio de:** R2b-13, N13, N14, B-M8.
- **O que acontece:** ao editar uma obra, nada diz que a mudança vai para a biblioteca e para os outros trabalhos. Depois, ao abrir outro trabalho, uma faixa fica no alto até a pessoa decidir, e uma janela pede uma de três escolhas: quem abriu para escrever é interrompido por uma decisão sobre uma obra que mudou noutro lugar ([a faixa](fotos/R2b/faixa-obras-mudaram-1400-claro.png), [a janela](fotos/R2b/as-obras-mudaram-1400-claro.png)).
- **Fere:** 8, 9.
- **Quem viu:** o Francisco (N13, N14); o Claude no navegador.
- **Causa comum:** D, F.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 5, o B-M8).

#### M-50. Na lista "Trazer obras", os volumes de uma obra aparecem iguais
- **Veio de:** R2b-14; a revisão do motor (visto na R0c-3).
- **O que acontece:** o volume 1 e o volume 2 de "Obras completas" aparecem como "Freud (2010) Obras completas · Livro", duas vezes. As duas entram, mas a pessoa não sabe qual é qual ([foto](fotos/R2b/trazer-ris-volumes-iguais-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Claude no navegador; a revisão do motor.
- **Causa comum:** E.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (pergunta 5 do citar: o que a linha de uma obra mostra).

#### M-51. O menu "Levar…" não fecha como os outros
- **Veio de:** R2b-15.
- **O que acontece:** clicar fora não fecha o menu, o Esc só fecha com o foco no botão, e as setas não andam pelos itens. Cada item tem uma frase de explicação ([foto](fotos/R2b/levar-menu-nao-fecha-1400-claro.png)).
- **Fere:** 5, 8.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** A, F.
- **Peso proposto:** baixo.
- **Vai para:** correção pequena antes da etapa 3 (fechar como os outros menus).

#### M-52. A confirmação de apagar uma obra é diferente de todas as outras
- **Veio de:** R2b-16, R2b-A6.
- **O que acontece:** para a obra, uma caixa vermelha dentro da própria linha, que não fecha com Esc e manda o foco para o fundo da página; para o trabalho, a pasta e o modelo, uma janela com o foco em "Cancelar" ([foto](fotos/R2b/biblioteca-confirmar-apagar-obra-1400-claro.png)).
- **Fere:** 5.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** A, B, J.
- **Peso proposto:** baixo (para quem usa o teclado, médio: perde o lugar).
- **Vai para:** etapa 3 (pergunta 15).

#### M-53. O formulário da obra é longo e ensina demais
- **Veio de:** R2b-17, R2b-A7, N13, N15.
- **O que acontece:** cerca de 30 controles visíveis num artigo de revista, com frases de ajuda sempre abertas e o "E-mail para o Crossref (opcional)" em toda gaveta. "Salvar obra" volta à lista do começo: a posição se perde. Para o leitor de tela, as duas datas têm campos com o mesmo nome ("Ano", "Mês", "Dia"), e o campo do DOI se chama "DOI Tirar DOI".
- **Fere:** 8, 9.
- **Quem viu:** o Francisco (N13, N15); o Claude no navegador.
- **Causa comum:** F, K.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (com a pergunta 7, a obra nova sem DOI).

### 3.7 Exportar

#### M-54. Achar o arquivo depois: só o último, e só até fechar o aviso
- **Veio de:** R2b-18, W-8.
- **O que acontece:** a faixa diz onde ficou o último arquivo: exportar o Word apaga o aviso do PDF. No Windows, "Abrir o documento" funciona (o Word abriu o .docx em cerca de 8 segundos), mas abre o arquivo, e não a pasta. Fechado o aviso, nada no Apud lembra onde o arquivo foi salvo. Sem foto da faixa.
- **Fere:** 9.
- **Quem viu:** o Claude no navegador; o Claude no Windows.
- **Causa comum:** K (um só "último exportado").
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 22).

#### M-55. As faixas empurram o texto para baixo e ficam até alguém fechar
- **Veio de:** R2b-19, W-8, N15.
- **O que acontece:** as faixas (a de exportar, a de "as obras mudaram", a de "o modelo mudou", a do colar) entram entre o cabeçalho e o texto e empurram tudo. Não somem sozinhas. No Windows, num trabalho antigo, a do modelo e a do Word ficaram as duas, uma em cima da outra. O app tem três jeitos de avisar, cada um com o seu jeito de sumir: a faixa (sem tempo), o aviso do pé da tela (6 segundos) e o aviso que segue o bloco ([foto](fotos/R2b/faixa-obras-mudaram-1400-claro.png)).
- **Fere:** 5, 6, 9.
- **Quem viu:** o Claude no navegador; o Claude no Windows; o Francisco (N15).
- **Causa comum:** A, G.
- **Peso proposto:** médio. Mais alto do que a R2b e a passada propuseram (baixo), porque as duas viram a mesma coisa em lugares diferentes: são quatro faixas, elas se empilham, e a moldura muda de altura (regra 6).
- **Vai para:** etapa 3 (pergunta 23).

#### M-56. O Markdown esconde a escolha "Texto pronto" × "Para o Pandoc" quando não há citação
- **Veio de:** R2b-20; a revisão do motor (visto na R0c-10).
- **O que acontece:** num trabalho só com a lista de referências cheia, a escolha some da janela, e a última continua valendo sem aparecer. No jeito "Para o Pandoc", a lista sai no estilo do Pandoc, e não no da norma ([foto](fotos/R2b/exportar-markdown-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** a revisão do motor; o Claude no navegador e no código.
- **Causa comum:** —.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (com a janela Exportar).

#### M-57. Uma frase de explicação em cada formato
- **Veio de:** R2b-21, N12, N13.
- **O que acontece:** cada formato do Exportar traz uma frase; três delas repetem o que o nome já diz. A do PDF/A ajuda quem nunca ouviu falar dele ([foto](fotos/R2b/exportar-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Francisco (N12, N13); o Claude no navegador.
- **Causa comum:** F.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (pergunta 9).

#### M-58. A pasta dos trabalhos mistura tudo
- **Veio de:** W-3.
- **O que acontece:** o "Salvar como" do Word abre em `Documentos\Apud`, a pasta dos trabalhos. O "Abrir a pasta" do Painel mostra no Explorador, junto dos .apud: a biblioteca (`Biblioteca.apudbiblioteca`), as pastas "Modelos" e ".cópias de segurança" (o ponto no começo do nome não esconde a pasta no Windows) e as exportações (.docx, .pdf). O Painel esconde tudo isso; quem abre a pasta vê os arquivos internos no meio dos trabalhos. Sem foto.
- **Fere:** 8, 9.
- **Quem viu:** o Claude no Windows.
- **Causa comum:** —.
- **Onde mais:** organizar (é a mesma pasta).
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 22). Mudar onde os arquivos ficam mexe na gravação: vira parte própria.

### 3.8 Organizar

#### M-59. "Seus trabalhos" esconde os trabalhos das pastas e não tem os recentes
- **Veio de:** R2b-22, W-6, N7, P18; `documentos/pendencias.md`, Polimento, item 3.
- **O que acontece:** a lista geral mostra só os trabalhos fora das pastas, e não há recentes nem etiqueta de pasta: quem guarda tudo em pastas abre o Apud numa lista vazia. No Windows, visto duas vezes: ao sair de um trabalho que está numa pasta, o Painel volta para "Seus trabalhos", e não para a pasta; o trabalho que se acabou de usar some da vista ([foto](fotos/R2b/painel-recente-escondido-na-pasta-1400-claro.png)).
- **Fere:** 9.
- **Quem viu:** o Francisco (N7, P18); o Claude no navegador; o Claude no Windows.
- **Causa comum:** K.
- **Peso proposto:** alto. Acontece a cada abertura do Apud, para quem usa pastas.
- **Vai para:** etapa 3 (pergunta 24; já está na lista dela: "os recentes em 'Trabalhos' com a etiqueta da pasta").

#### M-60. Apagar uma pasta se chama "Desfazer a pasta…"
- **Veio de:** R2b-23, N6.
- **O que acontece:** a opção existe, mas quem procura "Apagar" ou "Excluir" lê "Desfazer" como "voltar atrás" e não reconhece. Só a pasta tem outro verbo: o trabalho e o modelo se apagam com "Apagar…". **A N6 não se confirma ao pé da letra:** dá para excluir a pasta; o que falha é o nome ([foto](fotos/R2b/menu-da-pasta-1400-claro.png), [a janela](fotos/R2b/desfazer-pasta-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Francisco (N6); o Claude no navegador.
- **Causa comum:** J.
- **Peso proposto:** médio. O Francisco não achou a opção.
- **Vai para:** correção pequena antes da etapa 3, depois que o Francisco escolher o nome (pergunta 13).

#### M-61. A lista se ordena por uma data e mostra outra
- **Veio de:** R2b-24.
- **O que acontece:** a lista vem na ordem da última gravação do arquivo (abrir um trabalho já o grava, e ele sobe), e a coluna "Última edição" mostra a data da última mudança no texto. A ordem não bate com a coluna ([foto](fotos/R2b/painel-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** K.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (pergunta 24).

#### M-62. A tela "Trabalhos" não se organiza à vista
- **Veio de:** R2b-25, N8, N15, N16.
- **O que acontece:** as três abas do Painel mostram as coisas de três jeitos (tabela, cartões, lista com links); as pastas são cartões tracejados soltos acima da tabela, e "Nova pasta" tem a mesma forma de uma pasta; o selo do modelo quebra em duas linhas; a linha do trabalho não diz o tipo nem a pasta ([foto](fotos/R2b/painel-1400-claro.png), [a 1000 px](fotos/R2b/painel-1000-escuro.png)).
- **Fere:** 8.
- **Quem viu:** o Francisco (N8, N15, N16); o Claude no navegador.
- **Causa comum:** —.
- **Peso proposto:** médio.
- **Vai para:** etapas 3 e 4 ("Seus trabalhos" é uma das quatro telas da direção visual).

#### M-63. O trabalho não se renomeia, não se duplica e não se abre pelo ⋯
- **Veio de:** R2b-26.
- **O que acontece:** o ⋯ do trabalho tem só "Mover para…" e "Apagar…". Renomear só se faz dentro do trabalho; duplicar (a versão em APA do artigo em ABNT) não existe. O modelo tem "Renomear" e "Duplicar" na galeria; o trabalho, não ([foto](fotos/R2b/menu-do-trabalho-1400-claro.png)).
- **Fere:** 1.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** J.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3.

#### M-64. Pôr vários trabalhos numa pasta é um por um, e só há um nível
- **Veio de:** R2b-27; `documentos/pendencias.md`, Polimento, item 3.
- **O que acontece:** cada trabalho leva três passos (⋯, "Mover para…", a pasta), ou um arrastar; não se marcam vários; uma pasta não tem pastas dentro.
- **Fere:** 2.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** I.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (pergunta 21).

#### M-65. As explicações das janelas do Painel
- **Veio de:** R2b-28, N13, N15.
- **O que acontece:** cada janela abre com uma frase que explica a ideia ("Uma pasta guarda trabalhos juntos."; "O modelo novo começa igual ao modelo de onde vem…"), e a pasta vazia ensina como usar ([foto](fotos/R2b/novo-modelo-1400-claro.png), [a pasta vazia](fotos/R2b/pasta-vazia-1400-claro.png)).
- **Fere:** 8.
- **Quem viu:** o Francisco (N13, N15); o Claude no navegador.
- **Causa comum:** F.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (pergunta 9).

#### M-66. O "Em branco" aparece para quem faz um modelo
- **Veio de:** R2b-29, 17a-6.
- **O que acontece:** quem fez o modelo a partir da ABNT lê, no Editor de modelo, que ele vem de "Em branco › ABNT › este modelo".
- **Fere:** 8.
- **Quem viu:** o Claude no navegador; a 17a.
- **Causa comum:** F.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3.

#### M-67. A etiqueta "Modelo novo" e a faixa "O modelo mudou"
- **Veio de:** W-7.
- **O que acontece:** no Windows, os trabalhos de teste mais antigos mostram no Painel a etiqueta "Modelo novo" ao lado do modelo. Ao abrir, aparece no alto a faixa "O modelo APA mudou desde que este trabalho foi feito: 6 mudanças para você decidir", com "Ver o que mudou", e ela fica ali. A etiqueta não diz o que é nem o que fazer, e é a primeira coisa que se vê num trabalho antigo. Na prévia do navegador, os trabalhos criados na sessão não mostram nada disso. Sem foto.
- **Fere:** 8, 9.
- **Quem viu:** o Claude no Windows.
- **Causa comum:** F, G, A.
- **Onde mais:** escrever (a faixa fica em cima do texto); a faixa de "as obras mudaram" tem a mesma forma (M-49).
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (pergunta 23).

#### M-68. Depois de apagar um trabalho, nada avisa nem desfaz
- **Veio de:** W-9.
- **O que acontece:** a confirmação é clara ("O trabalho vai para a Lixeira do Windows. De lá, dá para recuperá-lo."), e o trabalho sai da lista na hora, mas não aparece aviso nem "Desfazer" depois. A Lixeira funciona: o Francisco conferiu. Sem foto.
- **Fere:** 1, 9.
- **Quem viu:** o Claude no Windows; o Francisco (a Lixeira).
- **Causa comum:** J, A.
- **Peso proposto:** baixo.
- **Vai para:** etapa 3 (pergunta 15).

---

## 4. O que funciona bem e deve ficar

A lista das duas partes e da passada no Windows, junta. É o que a etapa 3 não deve perder.

**Começar**
- **O .docx entra bem:** o título, os parágrafos, a nota, as citações ligadas às obras e a lista de referências refeita pelo Apud; o resumo diz o que não veio e o que ficou como texto.
- **Os dados obrigatórios são poucos** (o título e um autor), e o erro aparece no lugar.
- **"Pular o resumo e criar"** deixa começar sem escrever o resumo.
- **O modelo vem marcado,** e o esqueleto vem em "Em branco": dá para criar escolhendo só o tipo.
- **Abrir um trabalho é rápido:** um de 7.816 palavras leva cerca de 2 segundos no Windows.

**Escrever**
- **Escrever sem tirar a mão do teclado:** a barra "/", o "- " das listas, os atalhos dos títulos e o Ctrl+Enter, com os atalhos escritos ao lado dos nomes.
- **A barra da tabela não empurra mais o texto;** o Tab na última célula cria uma linha.
- **O Esc na janela da nota guarda a nota.**
- **Colar limpa a fonte e a cor,** guarda o que é estrutura e reconhece uma citação escrita à mão.
- **A Estrutura leva ao lugar certo** de cada título.
- **O "Salvo às 20:20"** diz sem barulho que o trabalho está guardado.
- **Arrastar um bloco, no Windows:** o bloco arrastado fica esmaecido, a linha azul mostra onde ele vai cair, o bloco solto fica selecionado, e o Ctrl+Z desfaz certo.
- **As fontes no Windows:** a Prévia com a Times New Roman, os acentos e as aspas curvas certos.

**Citar**
- **Citar com página sem sair da frase:** "@coelho 12" e Enter. É o melhor caminho do Apud hoje.
- **O autor na frase com Shift+Enter,** e o ";" que junta outra obra sem abrir nada.
- **O DOI no "@":** cadastra e cita com dois Enter, e o cursor volta ao texto.
- **"Cadastrar uma obra…" pelo "@"** abre o formulário já com o que se digitou.
- **A janelinha mostra "NA NORMA":** a citação como vai sair, antes de confirmar.
- **O Esc fecha e devolve o cursor ao texto** na janelinha, na janela "Editar citação" e no "@".

**Montar a Abertura**
- **Cada peça entra sozinha no lugar da norma,** e a Prévia mostra o resultado.
- **O menu só oferece o que ainda não está.**
- **O foco vai para o primeiro campo** de cada peça nova.
- **O resumo tirado guarda o texto.**
- **O título repetido tem Delete e Ctrl+Z,** com "Repetir aqui" no lugar.
- **A Abertura recolhida é uma linha só,** que diz o que tem.

**Configurar**
- **A janela de configurações:** a busca com o foco nela ao abrir, "Mais usadas" numa rolagem só, o Ctrl+, e a lista de assuntos que vira uma escolha a 1000 px.
- **A moldura parada (R0a):** a página do app não se mexe, e a janelinha perto do pé abre para cima. As percepções P7 e P8 estão resolvidas.
- **O pé da janelinha com "Mais opções…" sempre à vista.**
- **"Todos os iguais" × "Só este"** é o jeito certo de dizer a mesma coisa nos dois lugares.
- **A troca de modelo pelo selo não assusta:** vale na hora, sem aviso.
- **O Ctrl+Z desfaz a mudança de configuração** como desfaz uma letra.

**Trazer e levar obras**
- **"Trazer obras" com a lista marcável,** o "Conferir" e o "já está na biblioteca" desmarcado: a obra repetida não entra de novo (a P5 está resolvida).
- **A gaveta mais limpa:** em cada obra, só "Editar" e o ⋯; "citada 1 vez" e "usada em…" dizem onde a obra está.
- **O "Apagar" de uma obra sem uso** pede confirmação e diz que nenhum trabalho a usa.
- **A janela "as obras mudaram"** mostra o campo, o antes e o depois.
- **A busca por DOI, ISBN, endereço ou título** num campo só.
- **A janela do Windows "Trazer obras ou PDFs"** diz no filtro o que aceita.

**Exportar**
- **A janela é curta e clara;** o PDF já vem escolhido; o Alt+X a abre de qualquer lugar; ela lembra o último formato.
- **"Sai simplificado"** diz, só quando há, o que não sai igual.
- **Exportar é rápido,** e o "Montando o documento do Word…" aparece enquanto a janela de salvar está aberta.
- **A faixa diz onde o arquivo ficou,** e o "Abrir o documento" abre o Word.
- **O .docx no Word:** o verificador de acessibilidade do Word aponta só "Texto de hiperlink confuso" (os endereços da lista, que a APA pede assim), e o idioma vem como Português (Brasil).
- **Os nomes da janela de salvar** ("Salvar o documento do Word", tipo "Documento do Word").

**Organizar**
- **Apagar um trabalho existe** (a P11 está resolvida), a confirmação diz para onde ele vai, e ele vai mesmo para a Lixeira do Windows.
- **"Desfazer a pasta" nunca apaga trabalhos** e diz isso na hora.
- **As janelas de nome** abrem com o foco no campo e o nome selecionado, e o Enter confirma.
- **Arrastar um trabalho até a pasta.**
- **A galeria de Modelos** mostra a norma com as datas, e o "Novo modelo…" explica bem o par "Vem de" e "Como citar".
- **O foco sempre visível** no Painel, na Biblioteca e nos Modelos, com o Tab na ordem da leitura.

---

## 5. A acessibilidade

**O que está bem:** o axe-core não achou nada no Painel, na Biblioteca, nos Modelos, no assistente, no Exportar, no ⚙, na lista do "@", na janela "Editar citação" nem na Abertura, nos dois temas. O contraste do texto passa em quase todo lugar que o axe confere (a exceção é o "padrão" das configurações, no tema claro: M-41), e em todos no tema escuro. Os botões só com ícone têm nome; as janelas, os menus e os grupos de escolha têm papel e nome; as janelas prendem o Tab; o foco é sempre visível no Painel.

**Os problemas, juntos e sem repetição.** Nove já estão num item dos caminhos; os outros ganham um item aqui (M-69 a M-77).

| Código de origem | O que é | Item do mapa | Peso proposto |
| --- | --- | --- | --- |
| R2a-A7 | O foco se perde depois de criar, abrir, tirar uma peça ou fechar um menu | M-3, M-18, M-30 | alto |
| R2b-A3 | Os atalhos abrem a peça, mas o foco fica no texto | M-39 | alto |
| R2a-A11 | As listas do "@" e da "/" não dizem qual linha está marcada | M-69 | alto |
| R2a-A8 | Não há atalho para pular até o texto | M-70 | médio |
| R2a-A1 | A lista de referências no texto, para o leitor de tela | M-71 | médio |
| R2a-A2, R2a-A9, R2b-A7 | Nomes que não batem com a tela ou que confundem | M-72 (e M-13, M-35, M-53) | médio |
| R2b-A4 | As listas do Painel e da Biblioteca não andam pelas setas | M-73 | médio |
| R2a-A12 | O cartão da citação só existe para o mouse | M-74 | médio |
| R2b-A5 | Por que não dá para apagar: só para o mouse | M-45 | médio |
| R2b-A6 | A confirmação de apagar uma obra perde o foco | M-52 | médio |
| R2a-A5, R2b-A1 | Bordas e textos de contraste baixo | M-75 (e M-41) | médio |
| R2a-A3 | Alvos pequenos | M-76 (e M-35) | baixo |
| R2a-A4 = R2b-A2 | A aba da gaveta aponta para um painel que não existe | M-77 | baixo |
| R2a-A6 | O texto esmaecido do modo foco | M-15 | baixo |
| R2a-A10 | O foco e o "selecionado" se parecem nos cartões do assistente | M-4 | baixo |
| R2a-A13 | A Prévia e a gaveta não fecham com Esc | M-43 | baixo |

#### M-69. As listas do "@" e da "/" não dizem qual linha está marcada
- **Veio de:** R2a-A11.
- **O que acontece:** o foco fica no texto enquanto as setas mudam a linha marcada, e as duas listas não ligam o texto à linha marcada. O leitor de tela não anuncia a obra escolhida: para quem não enxerga, citar pelo "@" é escolher às cegas.
- **Fere:** 1, 8.
- **Quem viu:** o Claude no navegador (a árvore de acessibilidade do Chrome).
- **Causa comum:** A.
- **Peso proposto:** alto. O melhor caminho do Apud não existe para quem usa leitor de tela.
- **Vai para:** correção pequena antes da etapa 3 (as duas listas ficam na estrutura nova).

#### M-70. Não há atalho para pular até o texto
- **Veio de:** R2a-A8, N17.
- **O que acontece:** pelo Tab, do primeiro botão do trabalho até o texto, são 23 paradas com a Abertura recolhida e 107 com ela aberta.
- **Fere:** 9.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** B, C.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (a ordem do Tab muda com a Abertura).

#### M-71. A lista de referências no texto, para o leitor de tela
- **Veio de:** R2a-A1.
- **O que acontece:** cada referência da lista é um botão chamado "Referência. Enter abre as opções.": o leitor de tela não lê a referência. O axe-core aponta ainda a lista com botões como filhos, o que uma lista não admite.
- **Fere:** 4, 8.
- **Quem viu:** o axe-core; o Claude no navegador.
- **Causa comum:** —.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (a lista de referências vira bloco); o nome que lê a referência cabe numa correção pequena antes.

#### M-72. Nomes que não batem com a tela, ou que confundem
- **Veio de:** R2a-A2, R2a-A9, R2b-A7.
- **O que acontece:** o seletor de obra da janelinha da citação e o "− Coluna" da tabela têm um nome diferente do texto visível (quem usa comando de voz diz o que vê e não acha o botão); cada bloco leva no nome o rótulo da margem ("1Introdução Título 1"); o número da nota é lido com dois pontos seguidos; no formulário da obra, as duas datas têm campos com o mesmo nome; a aba "Abertura" das configurações só explica o ponto laranja para o leitor de tela.
- **Fere:** 8.
- **Quem viu:** o axe-core; o Claude no navegador.
- **Causa comum:** —.
- **Peso proposto:** médio (os nomes que não batem); baixo (os outros).
- **Vai para:** etapa 5 e 6 (os nomes entram nas regras dos componentes); nenhum trava uma tarefa.

#### M-73. As listas do Painel e da Biblioteca não andam pelas setas
- **Veio de:** R2b-A4.
- **O que acontece:** as setas não fazem nada nas duas listas: 106 obras são 212 Tabs. Para o leitor de tela, a tabela dos trabalhos não é uma tabela (cada linha é um botão cujo nome junta tudo), e a lista da Biblioteca não tem nome.
- **Fere:** 8, 9.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** A, B.
- **Peso proposto:** médio.
- **Vai para:** etapa 3 (com a tela "Trabalhos" e as listas de obras).

#### M-74. O cartão da citação só existe para o mouse
- **Veio de:** R2a-A12; `documentos/pendencias.md`, "Sem parte ainda", item 7.
- **O que acontece:** o cartão aparece depois de 450 ms com o mouse parado sobre a citação. Pelo teclado não aparece, e ele não está ligado à citação para o leitor de tela ([foto](fotos/R2a/citar-cartao-ao-passar-o-mouse-1400-claro.png)).
- **Fere:** 5, 8.
- **Quem viu:** o Claude no navegador.
- **Causa comum:** A.
- **Peso proposto:** médio.
- **Vai para:** etapa 3.

#### M-75. As bordas dos campos e dos cartões quase não se veem
- **Veio de:** R2a-A5.
- **O que acontece:** a borda forte sobre o branco dá 1,53:1 no Claro e 1,61:1 no Escuro; a comum, 1,24:1. As WCAG pedem 3:1 quando é só a borda que mostra onde fica um campo. Os campos têm rótulo ao lado, o que pode bastar.
- **Fere:** 8.
- **Quem viu:** o Claude no navegador (medido a partir de `src/tema/tema.css`).
- **Causa comum:** —.
- **Peso proposto:** médio.
- **Vai para:** etapa 4 (cor é decisão do Francisco).

#### M-76. Alvos pequenos
- **Veio de:** R2a-A3.
- **O que acontece:** a alça de arrastar (⠿) tem 20 × 28 px, e o título repetido, 21 px de altura; as WCAG 2.2 pedem 24 × 24 px.
- **Fere:** 8.
- **Quem viu:** o axe-core.
- **Causa comum:** —.
- **Peso proposto:** baixo.
- **Vai para:** etapa 4.

#### M-77. A aba da gaveta aponta para um painel que não existe
- **Veio de:** R2a-A4, R2b-A2.
- **O que acontece:** a aba "Neste trabalho" da gaveta diz controlar `painel-da-gaveta`, um nome que não está na página. O leitor de tela pode anunciar um painel que não acha. Nos dois temas.
- **Fere:** 8.
- **Quem viu:** o axe-core, nas duas partes.
- **Causa comum:** A.
- **Peso proposto:** baixo. A R2a propôs médio, e a R2b, baixo; fica o baixo porque nenhuma das duas viu efeito no uso.
- **Vai para:** correção pequena antes da etapa 3.

**Os oito caminhos só pelo teclado:**
- **Começar:** possível, com o Tab até o "Continuar" em cada passo (o Enter não avança) e, no fim, um clique no texto ou mais 23 Tabs.
- **Escrever:** possível; mover um bloco pede 7 teclas.
- **Citar:** o melhor dos oito: o "@", o ";", o Shift+Enter e o DOI não tiram a mão do teclado.
- **Abertura:** possível, mas longo (107 paradas até o texto com ela aberta), e "Tirar da abertura" perde o foco.
- **Configurar:** o bloco, não: o atalho abre o ⚙, mas não se chega a ele (M-39). A janela de configurações, sim.
- **Trazer e levar obras:** possível; a lista da Biblioteca são dois Tabs por obra, e a confirmação de apagar perde o foco.
- **Exportar:** possível: o Alt+X abre a janela, e ela prende o Tab.
- **Organizar:** possível; as listas não andam pelas setas.

**Não visto por ninguém:** um leitor de tela de verdade (o Narrador ou o NVDA) e o movimento reduzido (seção 8).

---

## 6. As tarefas medidas, a linha de base

É esta tabela que a etapa 6 mede de novo. **Como foi contado:** pelo caminho mais curto que a tela mostra. **Passos** são as ações fora da digitação do conteúdo (clique, atalho, escolha; digitar um texto seguido conta um). **Trocas de mão** são as passagens entre teclado e mouse. **Interrupções** são os momentos em que a pessoa sai do texto, uma janela o tapa ou algo esperado não acontece. **Avisos** são as faixas e as janelas que aparecem sem ser pedidas; as frases de explicação fixas vêm à parte.

**O que a passada no Windows corrigiu.** A R2b marcou com "(Windows)" os passos que não via e os contou pelo mínimo provável. A passada viu as janelas do sistema abrirem e funcionarem (salvar o Word, trazer obras, abrir um arquivo, abrir o documento exportado, apagar para a Lixeira): **o número mínimo de passos se mantém.** O que ela acrescenta está na coluna "No Windows". A passada não contou os passos um a um com cronômetro; isso fica para o roteiro do Francisco.

| Tarefa | O caminho mais curto | Passos | Trocas de mão | Interrupções | Avisos e explicações | No Windows (passada de 13/12) | O Francisco (etapa 6) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **T1a.** Um artigo em ABNT até a primeira frase | "Novo trabalho" › "Artigo" › "Continuar" › título › autor › "Continuar" › "Pular o resumo e criar" › clicar no texto | 8 | 3 | 1 (o cursor fora do texto) | 0 avisos; 7 linhas de explicação | O passo 2 abre rolado (M-9) | |
| **T1b.** Um trabalho a partir de um .docx | "A partir de um arquivo…" › o arquivo › "Continuar" › "Artigo" › "Continuar" › autor › "Continuar" › "Pular o resumo e criar" › clicar no texto | 9 | 3 | 1 | 1 (o resumo do que veio) | A janela "Abrir" tem o filtro "Arquivos personalizados" (M-6) e abre no canto (M-8) | |
| **T2.** Um título, dois parágrafos, uma lista, uma nota, uma tabela 2 × 3, mover um parágrafo, entrar e sair do modo foco | "/tít" Enter; "- "; Inserir › "Nota de rodapé"; Inserir › "Tabela" e "− Coluna"; Alt+F, 5 Tabs e Enter; Alt+M duas vezes | 15 | 4 | 1 (a janela da nota) | 1 linha de explicação | Arrastando pela alça, a rolagem corre demais (M-12); o Esc não fecha o ⚙ (M-39) | |
| **T3a.** Citar com página | "@coelho 12" Enter | 1 | 0 | 0 | 0 | — | |
| **T3b.** Citar duas obras juntas | escondido: ";pav" Enter (1); à vista: clicar na citação › "+ Outra obra" › escolher › OK (4) | 1 ou 4 | 0 ou 2 | 0 ou 1 | 0 | — | |
| **T3c.** "Segundo Pavan (2025)" | "segundo @pav" Shift+Enter | 1 | 0 | 0 | 0 | — | |
| **T3d.** Uma obra nova pelo DOI | "@10.1590/…" Enter › Enter | 2 | 0 | 1 (a confirmação) | 1 | Não conferido com o Crossref de verdade na passada | |
| **T3e.** O segundo autor de mesmo sobrenome | "@leonel" e ↓ entre linhas "Pavan (2025)" iguais | 1 + a leitura de até 8 linhas | 0 | 0 | 0 (a escolha é às cegas) | — | |
| **T4a.** Capa, folha de rosto, resumo e sumário | "Editar" › 4 × ("Adicionar à abertura" › a peça) › o idioma do resumo › preencher | 10 | 4 | 0 | 4 explicações no menu, 1 linha na Abertura vazia | — | |
| **T4b.** Depois, uma epígrafe | "Adicionar à abertura" › "Epígrafe" | 2 | 1 | 0 | 0 | — | |
| **T4c.** Tirar uma peça | ⚙ › "Tirar da abertura" | 2 | 0 | 1 (o foco se perde) | 3 linhas no ⚙; sem desfazer | — | |
| **T5.** Configurar (a entrelinha da citação longa, o tamanho dos títulos 2, um parágrafo com outro alinhamento, desfazer uma, achar a margem) | Alt+F e o valor, três vezes; Ctrl+Z; Ctrl+, e "margem" | 17 | 6 | 4 | 2 ("sai da norma", um deles fora da vista) | O Esc não fecha o ⚙ com o cursor no texto: cada "Esc" da conta é, de fato, um clique (M-39); a janelinha tapa o próprio parágrafo (M-42) | |
| **T6.** Trazer e levar obras (trazer de um .bib, editar na Biblioteca, levar de um trabalho a outro, apagar uma sem uso, tentar apagar uma em uso) | ver a R2b, seção 3 | 34 | 9 | 5 | 7 | Os 6 passos "(Windows)" se mantêm: escolher o arquivo e salvar são 2 passos cada. A janela abre no canto (M-8), com o nome e o filtro certos | |
| **T7.** Exportar em PDF e em Word e achar os dois | Alt+X › "Salvar…" › "Salvar"; Alt+X › "Word" › "Salvar…" › "Salvar"; "Abrir o documento" na faixa | 8 | 2 | 4 | 3 | Os 3 passos "(Windows)" se mantêm. A janela de salvar abre em `Documentos\Apud` (M-58), no canto (M-8); "Abrir o documento" leva cerca de 8 s; num trabalho antigo, a faixa soma com a de "o modelo mudou" (M-55): 4 avisos | |
| **T8.** Organizar (criar uma pasta, pôr dois trabalhos, renomear, apagar a pasta, achar o trabalho aberto por último, fazer um modelo) | ver a R2b, seção 3 | 23 | 3 | 0 no texto (6 janelas no Painel) | 3 | Ao sair do trabalho, o Painel volta para "Seus trabalhos": achar o último pede abrir a pasta de novo (M-59) | |

**Medido também, fora das tarefas:** pelo Tab, do primeiro botão do trabalho até o texto, 23 paradas com a Abertura recolhida e 107 com ela aberta; levar as 43 obras do artigo de teste pela lista são 43 cliques; a Biblioteca de 106 obras são 212 Tabs.

**O que as contas mostram:**
- **Citar é o caminho mais curto do Apud** (1 passo, sem troca de mão), menos nos três casos de peso alto: várias obras, o mesmo sobrenome e a obra que não está no trabalho.
- **Começar custa 8 passos e termina num clique que não devia existir** (o cursor fora do texto).
- **Configurar um bloco custa pouco em passos e muito em trocas de mão,** porque o foco não vai para o ⚙.
- **Levar obras é a tarefa mais longa** (15 passos pelo arquivo).
- **Achar o trabalho de ontem** depende de a pessoa lembrar a pasta.

---

## 7. As perguntas para a etapa 3

São as 13 da R2a e as 14 da R2b, juntas e sem repetição, mais as que a passada no Windows mostrou. As opções são as que os relatórios viram; **nenhuma é recomendação.** As seis primeiras são as que mais destravam: decidem causas inteiras.

**1. As correções pequenas antes da etapa 3.** O mapa propõe quinze defeitos claros, que não dependem da estrutura nova. O Francisco diz quais entram, e se entram numa parte só:
- de peso alto: o cursor no texto ao criar e ao abrir (M-3); a barra de contexto presa (M-14); o menu "Adicionar à abertura" que não rola (M-31); o Esc do ⚙ (M-39); as listas do "@" e da "/" para o leitor de tela (M-69);
- de peso médio: a rolagem ao arrastar (M-12); o texto-guia por cima do texto (M-32); o nome "Desfazer a pasta…" (M-60); o nome que lê cada referência da lista, para o leitor de tela (M-71);
- de peso baixo: os detalhes do "A partir de um arquivo…" (M-6); as janelas do Windows no canto (M-8); o passo 2 rolado (M-9); a Estrutura levar ao começo das referências (M-27); o menu "Levar…" (M-51); a aba da gaveta (M-77).

**2. Tipo e esqueleto; os esqueletos ficam, mudam ou saem** (M-1, M-2; N11, P17; o Francisco em 12/12):
- (a) uma pergunta só, "o que você vai escrever", em que o tipo traz as seções;
- (b) o tipo no assistente, e o esqueleto só dentro do trabalho;
- (c) sem esqueletos: só "Página em branco" e os modelos;
- (d) como hoje, com a ligação entre os dois à vista.

**3. A Abertura** (M-29, M-10, M-20, M-34, M-35; P14 a P16; A-M12):
- (a) as peças como blocos do mesmo texto, com o mesmo jeito de inserir, mover e apagar;
- (b) uma seção à parte que use a "/" e o ⚙ do texto;
- (c) como hoje, com a Abertura na Estrutura e sem o menu repetido.

**4. Várias obras numa citação** (M-22; N2, P12):
- (a) o ";" ensinado no rodapé do "@";
- (b) uma linha "+ outra obra" na própria lista do "@";
- (c) marcar várias obras na lista antes do Enter;
- (d) mais de um desses.

**5. B-M8: quem manda, a biblioteca ou a cópia do trabalho** (M-49, e por trás de M-17, M-23, M-45, M-46). Como é hoje, com os dados e as telas, está na R2b, seção 6. As opções:

| Opção | Como funciona | O que muda para a pessoa | Mexe no formato? |
| --- | --- | --- | --- |
| **A. Como hoje: a cópia do trabalho manda, e a biblioteca propõe** | A mudança vai para a biblioteca, e cada trabalho pergunta ao abrir | A faixa e a janela continuam. O trabalho entregue nunca muda sem ela decidir | Não |
| **B. A biblioteca manda, sem perguntar** | Ao abrir, a cópia do trabalho passa a ser a da biblioteca, sempre | Nenhuma faixa nem janela; a correção chega a todos os trabalhos. Um trabalho já entregue pode mudar sem a pessoa perceber; para evitar, precisaria de um jeito de "congelar" um trabalho | Para só trocar a regra, não. Para "congelar", sim: um campo novo no `.apud` |
| **C. O trabalho manda, e a biblioteca é só um catálogo** | Mudar a obra num trabalho não muda a biblioteca nem os outros. Levar uma correção para a biblioteca é uma ação da pessoa | Nenhuma faixa nem janela. A correção não se espalha sozinha | O `.apud` não precisa mudar |
| **D. A biblioteca manda, e o trabalho pode fixar uma obra** | Como a B, mas a pessoa pode fixar a versão de uma obra num trabalho, ou o trabalho inteiro | O aviso vira uma marca discreta na obra, e não uma janela ao abrir | Depende de onde se guarda o "fixado": no `.apud` ou na biblioteca |

Junto da escolha, o Francisco decide: (i) se a mudança feita **dentro de um trabalho** vai para a biblioteca (hoje vai sempre, sem aviso); (ii) o que acontece com as **obras repetidas** (pergunta 6).

**6. A biblioteca à vista** (M-23, M-45, M-46, M-47; N4, N5):
- **o "@" e a biblioteca:** (a) procurar só no trabalho, com uma linha "procurar na biblioteca"; (b) procurar nos dois, com uma marca nas obras que vêm da biblioteca; (c) ligar a obra da biblioteca ao trabalho sozinho, ao citar;
- **apagar uma obra em uso:** (a) continuar proibido, com o motivo à vista e o caminho até os trabalhos; (b) permitir, tirando a obra dos trabalhos; (c) permitir só na biblioteca, e os trabalhos ficam com a cópia; (d) uma lixeira de obras;
- **as obras repetidas:** (a) uma ferramenta "Juntar", que a pessoa usa quando quer; (b) o Apud junta sozinho as quase iguais, perguntando antes; (c) só mostrar que há repetidas;
- **uma lista de obras ou três:** (a) a mesma lista e as mesmas ações na Biblioteca e na gaveta, com "neste trabalho" como filtro; (b) duas listas com as mesmas ações; (c) como hoje.

**7. A obra nova sem DOI** (M-24, M-53; N1):
- (a) o formulário na gaveta, como hoje, com a citação entrando ao salvar;
- (b) um formulário curto (autor, ano, título) junto do "@", e o resto depois;
- (c) citar primeiro e cadastrar depois (a citação fica marcada até ter obra).

**8. Colar de um trabalho em outro** (M-17; A-M11):
- (a) a obra vem junto e entra na biblioteca e no trabalho sem pergunta;
- (b) a sugestão aparece como a do texto de fora;
- (c) um aviso discreto no lugar da citação.

**9. As explicações** (M-2, M-33, M-41, M-57, M-65; N12, N13, N15):
- (a) nenhuma na tela, e um "?" pequeno onde for preciso;
- (b) só na primeira vez;
- (c) num lugar só (a ajuda);
- (d) só as que avisam de uma perda.

**10. O modo foco** (M-15; P21):
- (a) esconde só as colunas, como hoje, com um botão à vista;
- (b) esconde também as barras, e o texto não se mexe;
- (c) o esmaecido dos outros parágrafos ligado ou desligado, à escolha.

**11. As colunas e o texto** (M-16, M-42; nova, da junção: é a causa G, e nenhuma das duas partes a perguntou):
- (a) a coluna do texto nunca muda de lugar nem de largura, e as colunas abrem por cima ou no espaço que sobra;
- (b) o texto se mexe só quando não há espaço (como a 1000 px);
- (c) como hoje.

**12. A janelinha da citação** (M-25, M-26):
- (a) abre embaixo da linha, sem cobrir a frase;
- (b) ao lado, na coluna da direita;
- (c) uma peça só, juntando a janelinha e a janela "Editar citação".

**13. Os nomes** (M-5, M-40, M-60; N6, N12):
- o botão do Painel: "Abrir…", "Importar…", "Trazer um .docx…" ou como hoje; e se ele existe também dentro do trabalho (M-7; P19);
- "Desfazer a pasta" × "Apagar a pasta";
- "Modelo" × "Como citar", para o Vancouver;
- "Levar…" e "Trazer…" × "Exportar…" e "Importar…", o jeito comum dos programas.

**14. A busca no texto** (M-18):
- (a) Ctrl+F só no texto;
- (b) uma busca que ache texto, obras, blocos e configurações;
- (c) fora da reforma.

**15. Desfazer e lixeira** (M-30, M-52, M-63, M-68):
- **o desfazer da Abertura:** (a) um histórico só para o texto e a Abertura; (b) históricos separados, mas com "Tirar da abertura" desfazível; (c) "Tirar" com pergunta;
- **o que se apaga no app** (hoje o trabalho vai para a Lixeira do Windows, sem aviso depois; a obra e o modelo não têm volta; a pasta não apaga nada): (a) uma lixeira própria do Apud, para tudo; (b) a Lixeira do Windows onde houver arquivo, com um aviso e um "Desfazer" depois; (c) continuar com a confirmação.

**16. Um controle por escolha** (M-36):
- (a) o ⚙ passa a usar as listas do painel (as mesmas opções e nomes);
- (b) o painel e a janela passam a usar os botões do ⚙ onde couberem;
- (c) o ⚙ fica com botões e as mesmas opções do painel, e só o controle muda.

**17. O que o ⚙ de um bloco mostra** (M-37, M-42): só o que é deste tipo de bloco, ou também o que é do trabalho todo; e se "Todos os iguais" continua o padrão.

**18. O aviso de "fora da norma"** (M-38; N14):
- (a) a frase de hoje, posta junto do controle mudado;
- (b) uma marca discreta no valor, com a frase ao passar o mouse ou no "O que a norma diz";
- (c) só na lista "Fora da norma".
- E quem vê esse aviso: todo mundo, ou só quem pede.

**19. Os painéis e as janelinhas com o teclado** (M-39, M-43): o atalho leva o foco para a peça aberta, e o Esc o devolve ao texto; ou o foco fica no texto, e há outra tecla para entrar na peça. É a troca entre "não tirar a pessoa do texto" e "chegar a tudo pelo teclado".

**20. As preferências do programa** (M-44):
- (a) uma janela de preferências;
- (b) como hoje, no menu Arquivo e no Painel;
- (c) o tema só num lugar.

**21. Vários de uma vez** (M-11, M-48, M-64): marcar vários blocos, várias obras e vários trabalhos para mover, levar e apagar. Onde isso vale primeiro.

**22. Os arquivos fora do Apud** (M-54, M-58; a segunda parte veio da passada no Windows):
- **achar o arquivo exportado:** (a) o Apud lembra a pasta e os últimos arquivos de cada trabalho; (b) a faixa ganha "Mostrar na pasta"; (c) como hoje;
- **a pasta dos trabalhos:** (a) como hoje, tudo em `Documentos\Apud`; (b) os arquivos internos (a biblioteca, os modelos, as cópias de segurança) noutro lugar, e na pasta só os trabalhos; (c) as exportações numa pasta própria, ou na última pasta usada.

**23. Um só jeito de avisar** (M-55, M-67, M-49; veio da passada no Windows e da tabela das peças):
- **as faixas:** (a) continuam, mas sem empurrar o texto e com tempo para sumir; (b) viram uma marca discreta num lugar fixo (a barra de status, o selo do modelo); (c) como hoje;
- **"o modelo mudou" e "as obras mudaram", ao abrir um trabalho antigo:** (a) perguntam ao abrir, como hoje; (b) esperam a pessoa pedir (a etiqueta no Painel e uma marca no trabalho, com um nome que diga o que é); (c) só na hora de exportar.

**24. A tela "Trabalhos"** (M-59, M-61, M-62; N7, N8, P18):
- (a) os recentes no alto, de todas as pastas, com a etiqueta da pasta, e as pastas embaixo;
- (b) uma lista só, de todos os trabalhos, com a pasta como coluna ou filtro;
- (c) como hoje, com uma linha de recentes.
- E mais duas: qual data a lista mostra e usa para ordenar (a última abertura ou a última edição); e para onde o Painel volta ao sair de um trabalho que está numa pasta.

**25. As conferências 8 e 9 entram no documento da reforma como regras 8 e 9?** Ver a seção 9.

---

## 8. O que ficou de fora

**O que não se confirmou:**
- **A N6 ao pé da letra** ("não dá para excluir uma pasta"): dá, pela opção "Desfazer a pasta…". O que falha é o nome, e isso está no mapa (M-60).
- **O botão "A partir de outro trabalho" da N12:** não existe no Apud. A nota foi lida como sendo sobre "A partir de um arquivo…" (M-5).
- **A janela "Abrir" minimizada, na primeira vez** (parte do W-1): na segunda, abriu normal. Pode ter sido efeito do clique do Claude em segundo plano. Fica no M-8 como dúvida, não como defeito.
- **"O app volta sozinho ao Painel depois de exportar"** (visto na R2b): era um tropeço do método (gravar as fotos dentro da pasta do projeto fazia a prévia recarregar), e não um defeito do Apud.
- **As citações "(referência apagada)" do artigo de teste da Univali:** são do próprio arquivo de teste, que cita quatro obras que não estão nele.

**O que já estava resolvido e os relatórios confirmaram:** as percepções P1 (a tela que rolava), P2 e P3 (o DOI preso e os campos que só aumentavam), P4 (o "[citação]"), P5 (o JSON que duplicava), P6 (o Inserir que não rolava), P7 e P8 (a janelinha que empurrava e a presa), P9 (o título repetido selecionado) e P11 (apagar um trabalho); da 17a, o Esc que apagava a nota (17a-2) e a barra da tabela que empurrava o texto (17a-3).

**O que ninguém viu, nem na passada no Windows:**
- **o movimento reduzido:** é uma configuração do Windows, que só o Francisco muda;
- **um leitor de tela de verdade** (o Narrador ou o NVDA): a acessibilidade foi vista pelo axe-core e pela árvore de acessibilidade do Chrome;
- **a janela do Apud a 1000 px, no Windows:** a passada foi com a janela maximizada (1920 × 1128);
- **o tema escuro no Windows:** a passada foi no tema claro;
- **o instalador;**
- **a figura** (Inserir › "Figura…" pede um arquivo de imagem), **o anexo** (usa a mesma peça do apêndice) e **a página em branco dentro da Abertura;**
- **o aviso "falta o dia e o mês" pelo primeiro autor** (da revisão do motor): a R2b o deixou para a R2a, e a R2a não passou por ele. Continua em `documentos/pendencias.md`, "Depois da V2", item 8;
- **o DOI com o Crossref de verdade:** a rede das sessões não o alcança (a resposta foi simulada com o exemplo do repositório), e a passada não cadastrou obras.

**O roteiro do Francisco** (a planilha das tarefas T1 a T8) não entrou: é feito na etapa 6, junto com os colegas. A coluna dele está em branco na seção 6.

**O que não é de UX:**
- **a entrada de título vazia no painel de navegação do Word** (vista na passada no Windows, no .docx da revista em APA): foi para `documentos/pendencias.md`, "Sem parte ainda";
- **o que a revisão do motor deixou para a reforma** (`documentos/pendencias.md`, "Depois da V2", item 8), item por item:

| Item da revisão do motor | Para onde vai |
| --- | --- |
| Colar levando a obra (A-M11 = B-M6) | M-17, alto; etapa 3 (pergunta 8) |
| Tudo como bloco no formato (A-M12) | M-29 e M-35; etapa 3 (pergunta 3), com parte própria para o formato |
| Quem manda, a biblioteca ou a cópia (B-M8) | Pergunta 5; decidir antes da etapa 3 |
| Os volumes iguais na lista "Trazer obras" | M-50, baixo; etapa 3 |
| O Vancouver e o IEEE em "Modelo" (A-A5 = B-6.1, A-M9; P10) | M-40, médio; etapa 3 (pergunta 13) |
| O estilo da lista no jeito "Para o Pandoc" e a escolha que some | M-56, baixo; etapa 3 |
| O aviso "falta o dia e o mês" pelo primeiro autor | Não visto no diagnóstico; fica nas pendências, para quando a janela de configurações for refeita |
| Um .docx enorme trava a tela (A-S7) | Não é de UX no uso comum (um trabalho de verdade não chega perto). Não foi medido de novo: vale a medida da R0c-9. Fica nas pendências |
| As imagens fora do texto do .apud (B-M3) | Não é de UX: é do formato. Fica nas pendências |
| A cópia da biblioteca antes de uma conversão | Não é de UX: é da segurança dos arquivos. Fica nas pendências |
| O termo marcado numa nota de rodapé de um título | Não é de UX: é do conversor. Fica nas pendências |
| A CSP da janela (A-A3 = B-6.3) | Não é de UX: é de segurança. Fica nas pendências |

---

## 9. As conferências 8 e 9, como proposta de regras

A R2a e a R2b conferiram cada tela contra as sete regras da costura e mais duas, tiradas das notas do Francisco de 13/12/2026:

- **8. A tela se explica sozinha.** O nome de um botão diz o que ele faz, curto e no jeito comum dos programas; a função se entende de olhar, sem aviso nem linha de explicação; e um aviso, quando precisa existir, informa sem assustar.
- **9. O caminho acompanha quem escreve.** Nada tira a pessoa do texto sem ela pedir; as tarefas comuns se fazem em poucos passos, pelo teclado, sem parar a frase; a tela mostra só o que serve àquele momento.

**Quantos itens cada conferência explica** (um item pode ferir mais de uma):

| Conferência | Itens que a ferem (de 77) | Dos 14 altos |
| --- | --- | --- |
| 1. O que se cria se edita, se apaga e se mostra selecionado | 8 | 3 |
| 2. O trabalho é plural | 4 | 1 |
| 3. Cada obra existe uma vez só | 5 | 2 |
| 4. Tudo é bloco | 7 | 3 |
| 5. Janela, janelinha e menu têm um só comportamento | 17 | 4 |
| 6. A moldura nunca se mexe | 6 | 2 |
| 7. Básicas e avançadas | 6 | 0 |
| **8. A tela se explica sozinha** | **46** | **5** |
| **9. O caminho acompanha quem escreve** | **30** | **7** |

**O que os números dizem:**
- A 8 e a 9 são as duas conferências mais feridas: uma delas, pelo menos, está em 64 dos 77 itens.
- **35 itens não ferem nenhuma das sete regras da costura,** só a 8 ou a 9. Três são de peso alto: o cursor fora do texto ao criar e ao abrir (M-3), a obra nova sem DOI que tira a pessoa da frase (M-24, a nota 1 do Francisco) e os recentes que não aparecem em "Seus trabalhos" (M-59, a nota 7). Sem a 8 e a 9, o diagnóstico não teria regra onde pendurar esses itens, nem as notas N12 a N15 (as explicações e os avisos).
- A 8 é a conferência da causa F (a tela explica por escrito) e da causa E (a linha da obra); a 9, a das causas B (o foco) e K (o lugar da pessoa). São quatro das onze causas, e nenhuma das sete regras as cobre.
- A 8 se encosta na regra 7 (as avançadas com um lugar claro "sem bloco de texto explicando"), mas vale para o app todo, e não só para as configurações.

**A proposta:** as duas entram no documento da reforma como regras 8 e 9, com o texto acima. **O documento da reforma não mudou nesta parte:** se o Francisco aprovar (pergunta 25), isso entra numa parte seguinte.

---

## 10. As notas do Francisco e as percepções, uma por uma

**As 18 notas de 13/12/2026:**

| Nota | O que diz | Confirmada? | Itens do mapa |
| --- | --- | --- | --- |
| N1 | Inserir uma citação interrompe | Em parte: com o "@" e o DOI, não; sem DOI, sem rede ou com a obra só na biblioteca, sim | M-23, M-24 |
| N2 | Várias obras exigem o menu de citações | Em parte: o ";" junta sem menu, mas a tela não o mostra | M-22 |
| N3 | Autores com o mesmo sobrenome são difíceis de escolher | Sim | M-21 |
| N4 | A gestão das obras na biblioteca precisa melhorar | Sim | M-46, M-47, M-48 |
| N5 | Não dá para apagar uma obra em uso | Sim | M-45 |
| N6 | Não dá para excluir uma pasta | Não ao pé da letra: dá, mas a opção se chama "Desfazer a pasta…" | M-60 |
| N7 | A lista só mostra os trabalhos fora das pastas | Sim, e no Windows o Painel ainda volta para "Seus trabalhos" | M-59 |
| N8 | O Painel precisa de uma organização visual melhor | Sim | M-62 |
| N9 | As configurações parecem complicadas mesmo sendo simples | Sim | M-36, M-37 |
| N10 | Não fica claro para que servem | Sim | M-36, M-37 |
| N11 | Tipo de trabalho e esqueleto parecem a mesma coisa | Sim | M-1 |
| N12 | Botões que explicam demais; "A partir de outro trabalho" seria melhor "Abrir" ou "Importar" | Sim; o botão é "A partir de um arquivo…" | M-2, M-5, M-33, M-57 |
| N13 | Avisos demais | Sim, mais como explicações escritas do que como avisos | M-2, M-33, M-38, M-41, M-49, M-53, M-57, M-65 |
| N14 | Os avisos ao mudar uma configuração deixam a pessoa insegura | Sim | M-38, M-49 |
| N15 | Tela poluída | Sim | M-2, M-25, M-33, M-41, M-53, M-55, M-62, M-65 |
| N16 | Cara de protótipo | Sim | M-25, M-28, M-32, M-62 |
| N17 | A navegação deve ser mais fluida | Sim | M-15, M-16, M-29, M-42, M-70 |
| N18 | Os atritos | Sim | M-29 e, pelos relatórios, M-3, M-11, M-14, M-30, M-31, M-39, M-43 |

**As 21 percepções de 10/12/2026:**

| Percepção | Hoje | Itens do mapa |
| --- | --- | --- |
| P1 a P9 e P11 (os defeitos da etapa 0) | Resolvidas (P6 voltou noutro menu) | M-17 (P4), M-31 (P6), M-35 (P9) |
| P10. Em "Modelo", só ABNT e APA | Continua (é a decisão 16) | M-40 |
| P12. Citar várias obras dá trabalho | Em parte | M-22 |
| P13. Mover vários blocos juntos | Continua | M-11 |
| P14. O título repetido como título comum | Continua | M-29, M-35 |
| P15. A Abertura funciona diferente | Continua | M-29 |
| P16. Voltar sempre ao "Adicionar à abertura" cansa | Continua | M-29 |
| P17. Os esqueletos confundem | Continua | M-1 |
| P18. Os recentes em "Trabalhos", com a etiqueta da pasta | Continua | M-59 |
| P19. Trazer texto de um arquivo de dentro do trabalho | Continua | M-7 |
| P20. As janelinhas de configurações são longas | Continua | M-42 |
| P21. Falta um botão para o modo foco | Continua | M-15 |

**Os achados da passada no Windows:** W-1 → M-8; W-2 → M-6; W-3 → M-58; W-4 → M-39 e M-42; W-5 → M-12; W-6 → M-59; W-7 → M-67; W-8 → M-54 e M-55; W-9 → M-68; W-10 → M-9; o texto que pula com a Prévia → M-16.
