# Diagnóstico R2a: começar, escrever, citar e montar a Abertura

Feito em 13/12/2026, na parte R2a (a primeira da etapa 2 da reforma de UX e UI). A R2b, que rodou junto, cobre configurar, trazer e levar obras, exportar e organizar. A R2c junta as duas.

Este relatório só descreve. **Nenhuma linha de código mudou**, e nada aqui é desenho de solução: onde há caminhos possíveis, eles estão em "Perguntas para a etapa 3", sem recomendação.

**Algumas palavras usadas aqui:**
- **Foco:** o lugar da tela que recebe o que se digita. Quando o foco está no texto, o que se digita entra no texto; quando está no "body" (o fundo da página), nada acontece.
- **Tab:** a tecla que leva o foco ao próximo botão ou campo. Uma "parada do Tab" é cada lugar em que ele para.
- **Nome acessível:** o nome que um leitor de tela (programa que lê a tela em voz alta, como o NVDA no Windows) diz para um botão ou bloco.
- **Árvore de acessibilidade:** a lista de tudo o que o leitor de tela enxerga na página, com o papel (botão, título, parágrafo) e o nome de cada coisa. O Chrome a monta sozinho a partir da tela.
- **axe-core:** um programa livre que confere a página contra as regras de acessibilidade (WCAG) e lista o que falha.
- **WCAG 2.2 e "AA":** as regras internacionais de acessibilidade da web; "AA" é o nível que se costuma exigir. Exemplo: texto pequeno precisa de contraste de 4,5:1 com o fundo, e a borda que mostra onde fica um campo, de 3:1.
- **Contraste (4,5:1):** quantas vezes a cor mais clara é mais luminosa que a mais escura. 1:1 é cor igual; 21:1 é preto no branco.
- **Janela, janelinha, menu, barra, gaveta, cartão, aviso:** as "peças" que aparecem por cima ou ao lado do texto. Janela escurece o fundo e prende o foco (Esc fecha); janelinha abre perto do que se clicou; gaveta é a coluna da direita (Referências, Opções do bloco); cartão aparece ao passar o mouse; aviso é uma faixa ou um texto que aparece sozinho.

## Sumário
1. Como foi feito
2. Começar
3. Escrever
4. Citar
5. Montar a Abertura
6. As causas que se repetem
7. As tarefas medidas (T1 a T4)
8. A acessibilidade
9. A tabela das peças
10. Perguntas para a etapa 3
11. As notas e as percepções, uma por uma

## 1. Como foi feito

- **Onde:** a prévia do navegador (`npm run dev`, o mesmo app, com os trabalhos guardados na memória do navegador), num Chromium de verdade controlado pelo Playwright, como na 17a. O Playwright e o axe-core 4.14.1 ficaram numa pasta temporária, fora do projeto.
- **Larguras e temas:** 1400 × 900 e 1000 × 800, no tema Claro e no Escuro. Cada foto diz no nome a largura e o tema.
- **Trabalhos usados (só de teste):**
  - os três de `testes/artigos/`: a revista em APA ("Aqui na rua, não (Revista Psicologia Política, APA)"), o artigo da Univali em ABNT e o TCC em Vancouver;
  - "A escuta nas ruas", criado na sessão pelo assistente (artigo, ABNT, autora inventada "Ana Teste da Silva");
  - "zotero", criado na sessão por "A partir de um arquivo…" com `testes/docx/zotero.docx`.
- **O Crossref simulado:** a rede da sessão não alcança o Crossref; a resposta foi simulada com o exemplo do próprio repositório (`src/referencias/crossref-exemplos/artigo.json`). A busca pelo DOI na tela é a de verdade; só a resposta é a do exemplo.
- **Acessibilidade:** o axe-core rodou em cada tela aberta, nos dois temas, com as regras do nível A e AA das WCAG 2.0 a 2.2. O contraste dos estados que o axe não confere (bordas, texto esmaecido, selecionado) foi calculado a partir das cores de `src/tema/tema.css`. O Tab foi contado tecla por tecla.
- **Não visto daqui:** as janelas do sistema (no navegador, "A partir de um arquivo…" abre o seletor do Chrome, não o do Windows), as fontes do Windows, o instalador, um leitor de tela de verdade (NVDA), o arrastar com um mouse de verdade e o movimento reduzido (não conferido nesta parte).
- **O código foi lido** para achar as causas. Cada causa traz o arquivo.

## 2. Começar

### O caminho de hoje
1. No Painel, "Novo trabalho" abre o assistente numa página só ([foto](fotos/R2a/assistente-passo1-1400-claro.png)).
2. **Passo 1 (Tipo e modelo):** quatro perguntas na mesma tela, que rola: o tipo (4 cartões com descrição), o modelo (ABNT e APA, cada um com descrição, as normas e a data da conferência), o esqueleto (8 opções em lista, com "combina com…") e o idioma ([foto](fotos/R2a/comecar-tipo-e-esqueleto-1400-claro.png), [fim da tela](fotos/R2a/assistente-passo1-fim-1400-claro.png), [a 1000 px no Escuro](fotos/R2a/comecar-assistente-passo1-1000-escuro.png)).
3. **Passo 2 (Dados):** título, subtítulo, autores, ano, cidade, curso e instituição. Só o título e um autor são obrigatórios ([foto](fotos/R2a/comecar-passo2-dados-1400-claro.png)).
4. **Passo 3 (Resumo):** "Pular o resumo e criar" ou "Criar o trabalho" ([foto](fotos/R2a/comecar-passo3-resumo-1400-claro.png)).
5. O trabalho abre com a Abertura recolhida ("Abertura: nada antes do texto · Editar") e o texto vazio ([foto](fotos/R2a/comecar-trabalho-novo-1400-claro.png)).

**A partir de um arquivo:** "A partir de um arquivo…" abre o seletor de arquivo; depois, um resumo do que veio ("Reconhecido em…", "Não veio", "Ficou como texto simples") e o mesmo assistente de 3 passos, sem a pergunta do esqueleto ([resumo](fotos/R2a/comecar-docx-depois-de-escolher-1400-claro.png), [o trabalho aberto](fotos/R2a/comecar-docx-trabalho-aberto-1400-claro.png)).

**O esqueleto depois:** Inserir › "Esqueleto…" abre uma janela com os mesmos esqueletos; Inserir › "Salvar como esqueleto…" guarda um novo ([foto](fotos/R2a/comecar-esqueleto-pelo-inserir-1400-claro.png)).

### O que funciona bem e deve ficar
- **O .docx entra bem.** O `zotero.docx` veio com o título, os 4 parágrafos, a nota, as 4 citações ligadas às obras e a lista de referências refeita pelo Apud. O resumo diz o que não veio e o que ficou como texto, com o trecho.
- **Os dados obrigatórios são poucos** (título e um autor), e o erro do autor aparece no lugar, em vermelho.
- **"Pular o resumo e criar"** deixa começar sem escrever o resumo.
- **O modelo vem marcado** (ABNT), e o esqueleto vem em "Em branco": dá para criar sem escolher nada além do tipo.

### Problemas

#### R2a-1. O tipo do trabalho e o esqueleto parecem a mesma coisa
- **Onde:** assistente, passo 1 ([foto](fotos/R2a/comecar-tipo-e-esqueleto-1400-claro.png)); Inserir › "Esqueleto…" ([foto](fotos/R2a/comecar-esqueleto-pelo-inserir-1400-claro.png)).
- **O que acontece:** a mesma tela pergunta "Que trabalho é este?" (Artigo, TCC…) e "Quer começar com um esqueleto?" (Artigo, TCC (monografia)…). Escolher o tipo "Artigo" não escolhe o esqueleto "Artigo"; o esqueleto fica em "Em branco". A lista dos esqueletos diz "combina com relatório de estágio" e "Resenha" aparece como uma das opções ao lado de "Artigo", que é um tipo. O esqueleto ainda aparece em mais dois lugares: Inserir › "Esqueleto…" e Inserir › "Salvar como esqueleto…". Na janela do Inserir, o nome "Esqueleto de texto" aparece duas vezes seguidas (o título e o rótulo do grupo).
- **Conferências feridas:** 4 (um só jeito), 8 (a tela não se explica: a diferença entre tipo e esqueleto não aparece).
- **Quem viu:** N11; P17; o Francisco em 12/12/2026 (não gostou da ideia dos esqueletos); 17a-13 (o primeiro passo é comprido); eu.
- **Causa comum:** dois catálogos separados. O tipo é uma lista do assistente (`src/telas/Assistente.tsx`) que decide o que fica ligado na Abertura; o esqueleto é outra lista (`src/esqueletos/`, lida por `src/telas/esqueletos-disponiveis.ts`) com as seções do texto. Nada liga um ao outro, a não ser a frase "combina com…".
- **Onde mais aparece:** no menu Inserir (dois itens) e em "A partir de um arquivo…", que pergunta o tipo e não o esqueleto.
- **Peso proposto:** alto (é a primeira decisão de todo trabalho, e o Francisco a apontou duas vezes).
- **Uma referência:** no Ulysses e no Bear não há tipo: há modelos de folha (um só catálogo), e o que vem nele é o começo do texto.

#### R2a-2. O primeiro passo pede muito e explica muito
- **Onde:** assistente, passo 1 ([foto](fotos/R2a/assistente-passo1-1400-claro.png)).
- **O que acontece:** quatro decisões numa tela que rola (a 900 px de altura, o idioma e o "Continuar" ficam fora da vista). Cada pergunta tem uma linha de explicação, cada cartão tem uma descrição, e o cartão da ABNT traz as três normas e "conferido em 02/12/2026". A linha "Você muda tudo depois, nas Configurações" continua lá, embora parte do que o tipo liga more na Abertura (17a-12).
- **Conferências feridas:** 7 (o básico à vista, o resto com lugar claro), 8.
- **Quem viu:** N12, N13, N15; 17a-12 e 17a-13 (ainda abertos); eu.
- **Causa comum:** as explicações escritas na própria tela, em cada pergunta (a mesma causa de R2a-29 e R2a-15; ver C5).
- **Onde mais aparece:** passo 2 ("São os que aparecem na capa ou na página de título…", "Sai depois do título, separado por dois-pontos.", "Escreva o nome completo, na ordem em que deve sair."); passo 3 ("O Apud começa sem capa…").
- **Peso proposto:** médio.

#### R2a-3. Depois de criar ou abrir um trabalho, o cursor não está no texto
- **Onde:** o trabalho recém-criado ([foto](fotos/R2a/comecar-trabalho-novo-1400-claro.png)); qualquer trabalho aberto pelo Painel; o trabalho vindo do .docx.
- **O que acontece:** o foco fica no "body". Digitar "Teste" logo depois de criar não escreveu nada. É preciso clicar no texto antes da primeira letra. No assistente, o mesmo: o passo 1 abre com o foco no body, o passo 2 com o foco no "Continuar" (e não no campo do título), e o passo 3 perde o foco.
- **Conferências feridas:** 9 (o caminho acompanha quem escreve).
- **Quem viu:** eu.
- **Causa comum:** C2. Nenhum `.focus()` no texto acontece depois de criar ou abrir: o editor não tem foco automático (`useEditor`, em `src/editor/Editor.tsx`, linhas 239 a 260), o assistente não tem nenhum código de foco (`src/telas/Assistente.tsx`), e o único foco de "trabalho novo" (`src/telas/TelaDoTrabalho.tsx`, linhas 544 a 546, que escolheria o campo do nome) nunca roda, porque o Painel abre sempre com `novo` falso (`src/telas/Painel.tsx`, linhas 276 e 302). No resumo do .docx, a janela pede o foco no primeiro botão quando abre, mas nesse momento ela ainda está lendo o arquivo e o botão não existe (`src/telas/Janela.tsx`, linhas 26 a 43, e `src/telas/ConferenciaDoArquivo.tsx`).
- **Onde mais aparece:** depois de "Tirar da abertura" (R2a-26) e depois do Esc nos menus da barra (R2a-14).
- **Peso proposto:** alto (é o primeiro gesto de todo trabalho, e a pessoa não vê por que não escreveu).
- **Uma referência:** no iA Writer e no Bear, um documento novo abre com o cursor piscando na primeira linha.

#### R2a-4. O assistente não anda pelo teclado
- **Onde:** os três passos do assistente.
- **O que acontece:** Enter não avança no passo 1 nem no passo 2 (nem com o cursor no campo do autor). Para chegar ao "Continuar" pelo Tab, no passo 1, são 6 paradas (os três grupos de opções, o idioma, "Cancelar", "Continuar"); como o foco começa no body, a pessoa ainda precisa achar o primeiro. Dentro de cada grupo, as setas trocam a escolha (isso funciona).
- **Conferências feridas:** 9.
- **Quem viu:** eu.
- **Causa comum:** o assistente é uma página com botões, não um formulário que se envia com Enter (`src/telas/Assistente.tsx`).
- **Onde mais aparece:** no resumo de "A partir de um arquivo…" o Enter vai para o botão em foco.
- **Peso proposto:** médio.

#### R2a-5. "A partir de um arquivo…": o nome, o título e o resumo repetido
- **Onde:** o Painel e o resumo do que veio ([foto](fotos/R2a/comecar-docx-depois-de-escolher-1400-claro.png)); o passo 2 ([foto](fotos/R2a/comecar-docx-passo2-1400-claro.png)).
- **O que acontece:**
  - **o nome:** a nota 12 fala de "A partir de outro trabalho"; esse botão não existe no Apud (procurado no código). O botão que existe é "A partir de um arquivo…", e é dele que a nota fala: ele traz um .docx, não outro trabalho do Apud;
  - **o título:** o título do trabalho vem do nome do arquivo ("zotero"), e não do título do documento; o autor do .docx não vem, e o passo 2 para com "Escreva o nome de pelo menos um autor";
  - **o resumo repetido:** a mesma citação estragada, "(Pereira, 2017)", aparece duas vezes, em duas linhas diferentes ("Citação do Zotero sem os dados da obra" e "Citação escrita sem a obra cadastrada");
  - **o caminho:** depois do resumo vêm os mesmos 3 passos do trabalho vazio (9 passos até escrever; ver T1).
- **Conferências feridas:** 8; 9.
- **Quem viu:** N12 (sugere "Abrir" ou "Importar"); eu.
- **Causa comum:** a conferência do arquivo (`src/telas/ConferenciaDoArquivo.tsx`, que lê `src/trazer/texto/conferencia.ts`) lista cada regra que achou o trecho, e um trecho pode cair em duas; o título sai do nome do arquivo em `src/telas/Assistente.tsx`.
- **Onde mais aparece:** —.
- **Peso proposto:** médio (o nome); baixo (o título e o resumo).

#### R2a-6. Trazer texto de um arquivo só pelo Painel
- **Onde:** o menu Arquivo de um trabalho aberto.
- **O que acontece:** dentro do trabalho não há como trazer o texto de um .docx: o menu Arquivo tem "Voltar para a lista", "Exportar…", "Configurações…", "Tema" e "Corretor". Só "A partir de um arquivo…", no Painel, lê um .docx, e ele sempre cria um trabalho novo. Colar funciona (R2a-13), mas a conferência do que veio é outra (uma barra e uma janela).
- **Conferências feridas:** 3; 9.
- **Quem viu:** P19 (confirmada); eu.
- **Causa comum:** a leitura do .docx (`src/trazer/texto/`) só é chamada pelo Painel (`src/telas/Painel.tsx`).
- **Peso proposto:** médio.

## 3. Escrever

### O caminho de hoje
- **A barra de cima:** desfazer e refazer; o tipo do bloco ("Parágrafo", "Título 1"…); o selo "No PDF: …" com o ⚙; negrito, itálico, sobrescrito; as duas listas; citar; tabela; figura; nota; quebra de página; e "Ver elementos" na ponta.
- **A barra "/":** no começo de uma linha, "/" abre uma lista que filtra ("/tít"), com os atalhos ao lado; Enter insere ([foto](fotos/R2a/escrever-barra-menu-1400-claro.png)).
- **Listas:** "- " começa uma lista; Enter duas vezes sai ([foto](fotos/R2a/escrever-lista-1400-claro.png)).
- **Os menus:** Arquivo, Editar, Exibir, Inserir, Modelo e Referências ([Inserir](fotos/R2a/escrever-menu-inserir-1400-claro.png), [Exibir](fotos/R2a/escrever-menu-exibir-1400-claro.png)).
- **A nota:** Inserir › "Nota de rodapé" abre uma janela; Enter insere e devolve o cursor ao texto ([janela](fotos/R2a/escrever-janela-da-nota-1400-claro.png), [no texto](fotos/R2a/escrever-nota-no-texto-1400-claro.png)).
- **A tabela:** Inserir › "Tabela" (ou o botão da barra) põe uma tabela 3 × 3; a barra da tabela flutua no alto ([foto](fotos/R2a/escrever-tabela-inserida-1400-claro.png), [2 × 3](fotos/R2a/escrever-tabela-2x3-1400-claro.png)).
- **Mover:** pela alça (⠿) ou pelo ⚙ ("Mover para cima", "Mover para baixo") ([foto](fotos/R2a/escrever-mover-pelo-engrenagem-1400-claro.png)).
- **O modo foco:** Alt+M ou Exibir › "Modo foco"; Esc ou Alt+M sai ([1400 Claro](fotos/R2a/escrever-modo-foco-1400-claro.png), [1000 Escuro](fotos/R2a/escrever-modo-foco-1000-escuro.png)).
- **A Prévia:** Alt+P abre a coluna com as páginas ([foto](fotos/R2a/escrever-previa-aberta-1400-claro.png)).
- **A barra de status:** o número de palavras à esquerda ("2 de 7.908 palavras" com uma seleção) e "Salvo"/"Salvando…" à direita.
- **Colar:** o texto colado perde a fonte e a cor, guarda o negrito e os títulos; quando acha algo a conferir, abre uma barra "Colado. 1 sugestão para conferir." ([foto](fotos/R2a/escrever-colar-de-outro-lugar-1400-claro.png), [as sugestões](fotos/R2a/escrever-colar-sugestoes-1400-claro.png)).

### O que funciona bem e deve ficar
- **Escrever sem tirar a mão do teclado:** a barra "/", o "- " das listas, os atalhos dos títulos (Ctrl+Shift+1 a 5) e o Ctrl+Enter da quebra. Os atalhos aparecem ao lado dos nomes, na "/" e nos menus.
- **A barra da tabela não empurra mais o texto** (era o 17a-3): ela flutua.
- **O Esc na janela da nota guarda a nota** (era o 17a-2): a nota escrita e fechada com Esc ficou no texto.
- **O Tab na última célula cria uma linha nova**, como no Word.
- **Colar limpa a fonte e a cor** e guarda o que é estrutura (negrito, título), e reconhece uma citação escrita à mão como "(SILVA, 2020, p. 3)" e propõe ligá-la à obra da biblioteca.
- **A Estrutura leva ao lugar certo** de cada título (Metodologia ficou a 181 px do topo).
- **O "Salvo às 20:20"** diz sem barulho que o trabalho está guardado.

### Problemas

#### R2a-7. A barra de cima não acompanha onde está o cursor
- **Onde:** com o cursor no resumo, na errata ou no título repetido ([resumo](fotos/R2a/abertura-resumo-1400-claro.png), [título repetido](fotos/R2a/abertura-titulo-repetido-1400-claro.png), [errata a 1000 px](fotos/R2a/abertura-errata-1000-com-estrutura-e-previa-claro.png)).
- **O que acontece:** a barra continua mostrando o último bloco do texto ("Título 1", "No PDF: Título 1 · negrito, maiúsculas · numerado"). O negrito e o itálico da barra continuam ligados, mas o tipo do bloco e o selo falam de outra coisa. A contagem de palavras também não muda quando se escreve no resumo.
- **Conferências feridas:** 4 (a Abertura não é bloco), 8.
- **Quem viu:** eu.
- **Causa comum:** cada campo da Abertura é um editor separado (C3); a barra lê só o editor do texto (`src/telas/TelaDoTrabalho.tsx`).
- **Onde mais aparece:** na capa, na folha de rosto, na epígrafe e na dedicatória.
- **Peso proposto:** médio.

#### R2a-8. Mover e apagar um bloco pelo teclado
- **Onde:** o ⚙ de um parágrafo ([foto](fotos/R2a/escrever-engrenagem-do-paragrafo-1400-claro.png), [mover](fotos/R2a/escrever-mover-pelo-engrenagem-1400-claro.png)).
- **O que acontece:** não há atalho para mover um bloco. Alt+F abre o ⚙, mas o foco fica no texto; são 5 Tabs (alça, ⚙, ×, "Transformar em…", "Mover para cima") e Enter: 7 teclas para subir um parágrafo uma posição. O ⚙ não tem "Apagar" (apagar é selecionar o texto e apertar Backspace). Só um bloco por vez.
- **Conferências feridas:** 1 (o que se cria se apaga e mostra que está selecionado), 2 (vários blocos), 9.
- **Quem viu:** P13; 17a-4; eu.
- **Causa comum:** o mover vive só na alça e no ⚙ (`src/editor/mover.ts`), sem comando de teclado; o ⚙ abre e deixa o foco onde estava.
- **Onde mais aparece:** nas peças da Abertura (a alça e o ⚙ das peças da capa têm o mesmo jeito) e nas referências feitas à mão, que movem com Alt+↑ e Alt+↓ (`ListaDeReferenciasNoTexto.tsx`, `JanelinhaDaReferencia.tsx`): o atalho existe ali, e não nos blocos.
- **Peso proposto:** médio.
- **Uma referência:** no Notion e no Obsidian, Ctrl+Shift+↑/↓ move o bloco (ou a linha) onde está o cursor.

#### R2a-9. A tabela: o tamanho, a barra e o "− Coluna" calado
- **Onde:** a tabela recém-inserida ([foto](fotos/R2a/escrever-tabela-inserida-1400-claro.png)) e a barra ([foto](fotos/R2a/escrever-barra-da-tabela-1400-claro.png)).
- **O que acontece:**
  - a tabela entra sempre com 3 × 3, sem perguntar o tamanho;
  - a barra flutua em cima da Estrutura e da linha da Abertura, tapando o que está embaixo;
  - com o cursor no título da tabela, "− Coluna" não faz nada e não diz por quê;
  - o botão mostra "− Coluna" e se chama, para o leitor de tela, "Apagar coluna" (ver R2a-A2).
- **Conferências feridas:** 5 (um só comportamento), 8.
- **Quem viu:** 17a-3 (o empurrão foi resolvido; agora a barra tapa); eu.
- **Causa comum:** C1. As barras de contexto (a da tabela, a da figura, a da página em branco e a do índice) ficam numa faixa só (`.contexto-flutuante`, em `src/editor/BarrasDoBloco.tsx`), posta por cima do alto da Estrutura e do texto (`src/App.css`, linhas 2692 a 2706); quando ela cobre o cursor, o texto desce sozinho (`quantoDescerOTexto`, `src/editor/barras-do-bloco.ts`).
- **Onde mais aparece:** a barra da página em branco (R2a-10) e a da figura.
- **Peso proposto:** médio.

#### R2a-10. A barra de contexto fica na tela e tapa o "Adicionar à abertura"
- **Onde:** depois de inserir uma página em branco no texto e clicar na capa ([foto](fotos/R2a/abertura-barra-da-pagina-em-branco-fica-1400-claro.png); a barra recém-aberta: [foto](fotos/R2a/abertura-pagina-em-branco-no-texto-1400-claro.png)).
- **O que acontece:** a barra "Página em branco · Mostrar o número · Não contar na numeração" fica presa no alto, com 44 px de altura e a largura da tela, mesmo com o cursor na capa. Ela cobre a linha da Abertura e o botão "Adicionar à abertura": o clique no botão cai na barra. Só some quando o cursor volta ao texto.
- **Conferências feridas:** 5, 6 (a moldura não se mexe; aqui uma peça entra na moldura e tapa o conteúdo).
- **Quem viu:** eu.
- **Causa comum:** C1 e C3. Cada barra decide se aparece só pela seleção do editor do texto (`src/editor/BarraDaPaginaEmBranco.tsx`, linhas 11 a 18; o mesmo na da figura e na do índice), sem olhar se o texto ainda tem o foco. A Abertura fica fora do editor do texto (`src/editor/Editor.tsx`, linha 721): clicar na capa tira o foco do texto mas não muda a seleção dele, e a barra fica.
- **Onde mais aparece:** a barra da tabela (R2a-9).
- **Peso proposto:** alto (impede um clique).

#### R2a-11. O modo foco
- **Onde:** Alt+M ([1400 Claro](fotos/R2a/escrever-modo-foco-1400-claro.png), [1000 Escuro](fotos/R2a/escrever-modo-foco-1000-escuro.png)).
- **O que acontece:** o modo foco esconde a Estrutura e a coluna da direita e esmaece os outros parágrafos, mas deixa a barra de menus, a barra de ferramentas, o selo "No PDF", o Exportar, o ⚙ e o rótulo do bloco. O texto pula uns 84 px para a esquerda ao entrar. Não há botão para entrar nem para sair (só Alt+M, Esc e Exibir › "Modo foco"). O texto esmaecido tem contraste de 2,08:1 no Claro e 2,93:1 no Escuro (ver R2a-A6).
- **Conferências feridas:** 6, 8.
- **Quem viu:** P21; N17; eu.
- **Causa comum:** C6 (as colunas mudam a largura do texto).
- **Peso proposto:** médio.
- **Uma referência:** no iA Writer, o modo foco esconde tudo menos o texto, e a coluna do texto não se mexe.

#### R2a-12. O texto pula quando uma coluna abre
- **Onde:** a Prévia ([foto](fotos/R2a/escrever-previa-aberta-1400-claro.png)) e a gaveta de Referências ([foto](fotos/R2a/citar-gaveta-de-referencias-1400-claro.png)).
- **O que acontece:** com a Prévia (Alt+P), o texto passa de x = 388 para x = 220 e fica com 568 px de largura; as linhas se rearrumam. Com a gaveta (Alt+R), o texto pula 168 px. Quem está lendo uma linha a perde.
- **Conferências feridas:** 6.
- **Quem viu:** 17a (o texto que pula entra na regra 6); eu.
- **Causa comum:** C6.
- **Onde mais aparece:** o modo foco (R2a-11) e o painel "Opções do bloco" (R2b).
- **Peso proposto:** médio.

#### R2a-13. Colar: a citação de outro trabalho vira texto sem aviso
- **Onde:** uma citação copiada da revista APA e colada em "A escuta nas ruas" ([foto](fotos/R2a/citar-colar-de-outro-trabalho-1400-claro.png)); um texto de fora colado ([foto](fotos/R2a/escrever-colar-de-outro-lugar-1400-claro.png), [as sugestões](fotos/R2a/escrever-colar-sugestoes-1400-claro.png)).
- **O que acontece:**
  - a citação "(Medeiros, 2020; Silva, 2009)", copiada de um trabalho do Apud e colada noutro, entrou como texto comum, sem barra e sem sugestão. A obra está na biblioteca;
  - já uma citação escrita à mão num texto de fora, "(SILVA, 2020, p. 3)", ganhou uma sugestão. Para aceitá-la: a barra "Colado. 1 sugestão para conferir." (que empurra a tela inteira 53 px para baixo), "Ver as sugestões", marcar e "Aplicar as marcadas": 3 passos fora do texto.
- **Conferências feridas:** 3 (a citação leva a obra aonde for), 6 (a barra empurra a tela), 9.
- **Quem viu:** A-M11 = B-M6 (a revisão do motor); P4 (o "[citação]", já corrigido na etapa 0: agora vira o texto que mostrava); eu.
- **Causa comum:** a citação copiada leva só o código da obra (`data-citacao` com `referencia`), e o colar (`src/editor/colar.ts`) só reconhece o código se a obra já estiver no trabalho; a conferência do texto colado (`src/telas/ConferenciaDoTexto.tsx`) procura citações escritas à mão, não as do Apud que perderam a obra.
- **Onde mais aparece:** o "@" também não procura na biblioteca (R2a-19): é a mesma fronteira entre o trabalho e a biblioteca.
- **Peso proposto:** alto.

#### R2a-14. Os menus da barra
- **Onde:** Arquivo, Editar, Exibir, Inserir, Modelo e Referências ([Inserir](fotos/R2a/escrever-menu-inserir-1400-claro.png), [Exibir](fotos/R2a/escrever-menu-exibir-1400-claro.png)).
- **O que acontece:**
  - **Editar** tem Desfazer, Refazer, Colar e "Colar só o texto": não tem Copiar, Recortar, Selecionar tudo, nem Localizar e Substituir (não há busca no texto);
  - **Inserir** tem 21 itens em grupos (agora rola); "Nota de rodapé" e "Tabela" não têm atalho;
  - **Referências › "Abrir a lista"** repete Exibir › "Referências";
  - depois do Esc, o foco fica no nome do menu, e não volta ao texto.
- **Conferências feridas:** 5, 8, 9.
- **Quem viu:** 17a-9 (o Inserir comprido, resolvido em parte: rola); eu.
- **Causa comum:** os menus moram em `src/telas/menus.ts`, cada um com a sua lista; o fechar dos menus devolve o foco ao botão que os abriu (o comportamento comum de menu), e não ao texto.
- **Onde mais aparece:** o menu "Adicionar à abertura" (R2a-27).
- **Peso proposto:** médio (a falta da busca no texto pode ser alto: ver as perguntas).
- **Uma referência:** o princípio 6 do guia de UX ("achar rápido") e o Obsidian (Ctrl+F no texto, Ctrl+P nos comandos).

#### R2a-15. A janela da nota cobre o texto
- **Onde:** Inserir › "Nota de rodapé" ([foto](fotos/R2a/escrever-janela-da-nota-1400-claro.png)).
- **O que acontece:** a nota se escreve numa janela que escurece o texto todo e traz uma linha de explicação. O número da nota, no texto, tem um nome acessível com dois pontos seguidos ("…mudados.. Enter para editar").
- **Conferências feridas:** 8, 9.
- **Quem viu:** 17a-2 (o Esc, já resolvido); eu.
- **Causa comum:** C5 (a explicação escrita na janela).
- **Peso proposto:** baixo.

#### R2a-16. Três jeitos de inserir, com listas diferentes
- **Onde:** a barra "/" ([foto](fotos/R2a/escrever-barra-menu-1400-claro.png)), o menu Inserir ([foto](fotos/R2a/escrever-menu-inserir-1400-claro.png)) e os botões da barra de cima.
- **O que acontece:** a "/" não tem os grupos do Inserir nem o Esqueleto; o Inserir não tem os títulos; a barra de cima tem uma terceira seleção. Na Abertura, um quarto jeito: o "Adicionar à abertura" (R2a-25).
- **Conferências feridas:** 4 (um só jeito de inserir).
- **Quem viu:** eu.
- **Causa comum:** cada lista é montada no seu lugar (a "/" em `src/editor/extensoes.ts` e `MenuDeBlocos`, em `src/editor/Editor.tsx`; o Inserir em `src/telas/menus.ts`; a Abertura em `src/telas/AberturaEmBlocos.tsx` e `src/telas/abertura.ts`).
- **Peso proposto:** baixo.

## 4. Citar

### O caminho de hoje (na revista APA)
1. **O "@":** escrever "@" e parte do nome abre a lista das obras do trabalho, com o rodapé "↑ ↓ escolher · Enter inserir · Shift+Enter autor no texto · -@ só o ano · Esc fechar" ([foto](fotos/R2a/citar-arroba-mesmo-sobrenome-1400-claro.png); [a 1000 px no Escuro](fotos/R2a/citar-arroba-1000-escuro.png)).
2. **Com página:** "@coelho 12" e Enter dá "(Coelho, 2025d, p. 12)" sem sair da frase ([foto](fotos/R2a/citar-arroba-com-pagina-1400-claro.png), [depois](fotos/R2a/citar-depois-do-enter-1400-claro.png)).
3. **Duas obras:** logo depois da citação, ";pav" e Enter junta a segunda obra: "(Coelho, 2025d, p. 12; J. Pavan, 2025e)" ([foto](fotos/R2a/citar-ponto-e-virgula-duas-obras-1400-claro.png)).
4. **O autor na frase:** "segundo @pav" e Shift+Enter dá "J. Pavan (2025a)" ([foto](fotos/R2a/citar-autor-na-frase-1400-claro.png)).
5. **Obra nova pelo DOI:** "@10.1590/…" mostra "Cadastrar e citar o DOI…"; Enter busca no Crossref e abre a confirmação ("Estes dados vieram do Crossref"); Enter cita "(A. Lima, Costa, & Reis, 2018)" e o cursor volta ao texto ([no "@"](fotos/R2a/citar-doi-no-arroba-1400-claro.png), [a confirmação](fotos/R2a/citar-doi-cadastrado-1400-claro.png), [com o Crossref fora do ar](fotos/R2a/citar-doi-depois-do-enter-1400-claro.png)).
6. **A janelinha da citação:** clicar numa citação abre a obra, a página, "tirar da lista de referências", "+ texto antes e depois", as formas de entrar no texto, "NA NORMA", "+ Outra obra", "Mais opções…", "⋯" e OK ([1400 Claro](fotos/R2a/citar-janelinha-da-citacao-1400-claro.png), [1000 Claro](fotos/R2a/citar-janelinha-da-citacao-1000-claro.png)).
7. **A janela "Editar citação":** "Mais opções…" abre a janela completa ([foto](fotos/R2a/citar-janela-de-citar-1400-claro.png), [rolada](fotos/R2a/citar-janela-de-citar-rolada-1400-claro.png)).
8. **O cartão:** passar o mouse numa citação mostra "Coelho · 2025" e o título ([foto](fotos/R2a/citar-cartao-ao-passar-o-mouse-1400-claro.png)).
9. **A gaveta:** Alt+R abre as Referências do trabalho ([foto](fotos/R2a/citar-gaveta-de-referencias-1400-claro.png)).
10. **A lista de referências no texto:** a Estrutura leva a ela ([foto](fotos/R2a/citar-lista-de-referencias-no-texto-1400-claro.png)).

### O que funciona bem e deve ficar
- **Citar com página, sem sair da frase:** "@coelho 12" e Enter. É o melhor caminho do Apud hoje.
- **O autor na frase com Shift+Enter**, escrito no rodapé da lista.
- **O DOI no "@"**: cadastra e cita com dois Enter, sem abrir a gaveta, e o cursor volta ao texto (era o 17a-1, resolvido para o DOI).
- **"Cadastrar uma obra…" pelo "@"** abre a gaveta já no formulário, com o que se digitou no sobrenome ([foto](fotos/R2a/citar-cadastrar-uma-obra-pelo-arroba-1400-claro.png)).
- **A janelinha mostra "NA NORMA"**: a citação como vai sair, antes de confirmar.
- **O Esc fecha e devolve o cursor ao texto** na janelinha, na janela "Editar citação" e no "@".
- **O ";" junta outra obra** sem abrir nada.

### Problemas

#### R2a-17. Autores com o mesmo sobrenome não se distinguem
- **Onde:** a lista do "@" ([foto](fotos/R2a/citar-arroba-mesmo-sobrenome-1400-claro.png), [Spink](fotos/R2a/citar-arroba-spink-1400-claro.png)), o cartão ([foto](fotos/R2a/citar-cartao-ao-passar-o-mouse-1400-claro.png)) e a gaveta ([foto](fotos/R2a/citar-gaveta-mesmo-sobrenome-1400-claro.png)).
- **O que acontece:** na revista, J. Pavan e L. Pavan têm 8 obras de 2025. A lista do "@" mostra cada uma como "Pavan (2025)", sem a inicial e sem a letra (2025a, 2025b…); só a linha marcada mostra "(J. Pavan, 2025a)". A diferença fica no título, cortado em uma linha. "@leonel" acha L. Pavan pelo prenome, mas a linha continua "Pavan (2025)"; "@pavan l" não filtra pela inicial. O cartão diz "Coelho · 2025", sem a letra. A gaveta mostra a letra, mas tem dois "Pavan (2025b)" iguais (um de J., outro de L.). O mesmo acontece com Coelho e Spink.
- **Conferências feridas:** 1 (o selecionado se mostra), 8.
- **Quem viu:** N3; eu.
- **Causa comum:** C4. A linha da lista usa o resumo do cadastro (`resumoDaReferencia` e `autoresDoResumo`, em `src/referencias/lista.ts`, linhas 26 a 41: só os sobrenomes e o ano, sem letra nem inicial), e a forma da norma ("J. Pavan, 2025a") só se calcula para a linha marcada (`src/editor/Editor.tsx`, linha 1320). A gaveta já lê os anos com letra (`anosComLetra`, `src/citacoes/dados-da-lista.ts`, linha 86), mas o "@", o cartão (`src/editor/cartao-da-citacao.ts`) e o seletor da janelinha (`nomeDaObra`, `src/editor/JanelinhaDaCitacao.tsx`) não usam.
- **Onde mais aparece:** a gaveta (a letra sem a inicial) e o seletor de obra da janelinha da citação.
- **Peso proposto:** alto.
- **Uma referência:** no Zotero, a lista de citar mostra autor, ano e título lado a lado, e a busca aceita o prenome junto do sobrenome.

#### R2a-18. Citar várias obras: o caminho existe, mas não se vê
- **Onde:** o rodapé do "@" e a janelinha da citação ([duas obras](fotos/R2a/citar-ponto-e-virgula-duas-obras-1400-claro.png), [janelinha](fotos/R2a/citar-janelinha-da-citacao-1400-claro.png)).
- **O que acontece:** o ";" logo depois de uma citação junta outra obra, mas nada na tela ensina isso: o rodapé do "@" mostra Enter, Shift+Enter, -@ e Esc, sem o ";". Pelo que a tela mostra, o caminho é clicar na citação, "+ Outra obra", escolher e OK (4 passos, com o mouse). A ordem das obras no ";" é outra que a do "@": o primeiro Pavan oferecido no ";" foi o 2025e; no "@", o 2025a.
- **Conferências feridas:** 2 (o trabalho é plural), 8.
- **Quem viu:** N2 (confirmada em parte: não exige mais o menu das citações, mas o caminho curto é escondido); P12; eu.
- **Causa comum:** o ";" é um segundo modo do "@" (`obrasDoPontoEVirgula`, em `src/editor/arroba.ts`), com a sua própria ordem e sem rodapé próprio.
- **Peso proposto:** alto (é uma nota do Francisco e uma tarefa de todo dia).

#### R2a-19. O "@" não procura na biblioteca
- **Onde:** "A escuta nas ruas", um trabalho sem obras ligadas, com 55 obras na biblioteca ([foto](fotos/R2a/citar-arroba-obra-nao-cadastrada-1400-claro.png)).
- **O que acontece:** "@silva" respondeu "Você ainda não cadastrou nenhuma obra.", embora a biblioteca tenha a Silva (2020) (o colar a achou ali, R2a-13). "Cadastrar uma obra…" abre o formulário de obra nova: o caminho na tela leva a cadastrar de novo uma obra que já existe. Depois de "Cancelar", o "@silva" fica no texto como palavra comum.
- **Conferências feridas:** 3 (cada obra existe uma vez só), 8 (a frase diz uma coisa que não é verdade), 9.
- **Quem viu:** eu (é parte de N1).
- **Causa comum:** a lista do "@" lê só as referências do trabalho (`lerReferencias`, `totalDeObras`, em `src/editor/arroba.ts`, linha 244), e a frase de "nenhuma obra" vem de `src/editor/Editor.tsx`, linha 1312; a mesma frase está na janelinha da citação (`src/editor/JanelinhaDaCitacao.tsx`, linha 407).
- **Onde mais aparece:** a janela "Editar citação" ("Você ainda não cadastrou nenhuma referência.", `src/editor/JanelaDeCitacao.tsx`, linha 257).
- **Peso proposto:** alto.

#### R2a-20. Inserir uma citação ainda interrompe, fora do DOI
- **Onde:** a obra nova sem DOI ([foto](fotos/R2a/citar-cadastrar-uma-obra-pelo-arroba-1400-claro.png)); o Crossref fora do ar ([foto](fotos/R2a/citar-doi-depois-do-enter-1400-claro.png)); a confirmação do DOI ([foto](fotos/R2a/citar-doi-cadastrado-1400-claro.png)).
- **O que acontece:**
  - **sem DOI:** "Cadastrar uma obra…" leva à gaveta, com um formulário longo (tipo, autores, "+ Tradutor", "+ Obra original", título…) e "Salvar obra" no pé. A frase fica parada com "@silva" escrito;
  - **o Crossref fora do ar:** a única saída é "Deixar como texto"; não há "Cadastrar à mão" ali;
  - **a confirmação do DOI** sai da coluna do texto e passa por cima da coluna de ícones da direita (vai até x = 1390 numa tela de 1400).
- **Conferências feridas:** 9.
- **Quem viu:** N1 (confirmada para a obra nova sem DOI e para a falha de rede; o DOI com rede já não interrompe); 17a-1; eu.
- **Causa comum:** o cadastro de obra mora na gaveta de Referências (`src/telas/Gaveta.tsx`), e o "@" só sabe cadastrar sozinho pelo identificador (`src/telas/JanelinhaDoColado.tsx`, que também não acompanha a citação quando a tela rola).
- **Peso proposto:** alto.

#### R2a-21. A janelinha da citação cobre o texto que se cita, e tem outro vocabulário que a janela
- **Onde:** a janelinha ([1400](fotos/R2a/citar-janelinha-da-citacao-1400-claro.png), [1000](fotos/R2a/citar-janelinha-da-citacao-1000-claro.png)) e a janela "Editar citação" ([foto](fotos/R2a/citar-janela-de-citar-1400-claro.png)).
- **O que acontece:** a 1400 px, a janelinha cobre umas 5 linhas embaixo da citação; a 1000 px, abre **por cima** e cobre umas 14 linhas do parágrafo. Na janelinha, "tirar da lista de referências" e "+ Outra obra"; na janela, "Tirar" (que tira a obra da citação, outra ação) e "+ outra obra". Na janelinha, o rodapé "Enter confirma · Esc fecha sem mudar"; na janela, nenhum.
- **Conferências feridas:** 5, 7, 8.
- **Quem viu:** N15, N16; 17a-5 (o mesmo nome para a mesma coisa); eu.
- **Causa comum:** C1 e duas peças para a mesma coisa: a janelinha (`src/editor/JanelinhaDaCitacao.tsx`, com a sua conta de lugar nas linhas 125 a 147) e a janela (`src/editor/JanelaDeCitacao.tsx`), as duas chamadas "Editar citação" para o leitor de tela. Na janelinha, **clicar fora grava a mudança** e Esc a descarta (linhas 157 a 166); no ⚙ de um bloco, clicar fora só fecha.
- **Peso proposto:** médio.

#### R2a-22. A janela "Editar citação" é mais alta que a tela
- **Onde:** "Mais opções…" ([foto](fotos/R2a/citar-janela-de-citar-1400-claro.png), [rolada](fotos/R2a/citar-janela-de-citar-rolada-1400-claro.png)).
- **O que acontece:** a janela tem uns 1.250 px de altura numa tela de 900. Quem rola é o fundo escuro, levando a janela junto; "Salvar citação" e "Cancelar" ficam fora da vista até rolar.
- **Conferências feridas:** 5, 6.
- **Quem viu:** eu.
- **Causa comum:** C1. A janela é feita à mão (`src/editor/JanelaDeCitacao.tsx`), com o fundo que rola e a caixa sem altura máxima, como as janelas sobre `Janela.tsx` (o fundo `.janela-fundo` rola, `src/App.css`, linhas 2277 a 2287); o resumo do .docx é a exceção, com a caixa em 90% da altura e a rolagem por dentro.
- **Peso proposto:** médio.

#### R2a-23. A gaveta vista do texto
- **Onde:** Alt+R ([foto](fotos/R2a/citar-gaveta-de-referencias-1400-claro.png)) e Estrutura › "Referências" ([foto](fotos/R2a/citar-lista-de-referencias-no-texto-1400-claro.png)).
- **O que acontece:** as obras da gaveta não têm "Citar" (para citar uma obra vista na gaveta, é preciso voltar ao texto e usar o "@"). O foco continua no texto, e a gaveta não diz como chegar a ela pelo teclado. Na Estrutura, "Referências" leva ao **fim** da lista (o começo fica 3.404 px acima).
- **Conferências feridas:** 8, 9.
- **Quem viu:** eu (a gaveta por dentro é da R2b).
- **Peso proposto:** médio (o "Citar"); baixo (a Estrutura).

#### R2a-24. Um espaço antes da pontuação, na tela
- **Onde:** toda citação seguida de ponto ou vírgula ([foto](fotos/R2a/citar-depois-do-enter-1400-claro.png)).
- **O que acontece:** na tela, "(Coelho, 2025d, p. 12) ." parece ter um espaço antes do ponto. É o espaço interno do destaque azul da citação; o PDF sai certo.
- **Conferências feridas:** 8.
- **Quem viu:** N16; eu.
- **Peso proposto:** baixo.

## 5. Montar a Abertura

### O caminho de hoje (em "A escuta nas ruas", ABNT)
1. "Abertura: nada antes do texto · Editar" abre a seção, com uma linha de explicação ([foto](fotos/R2a/abertura-vazia-aberta-1400-claro.png)).
2. "Adicionar à abertura" abre um menu com as peças da norma; algumas trazem uma explicação embaixo ([foto](fotos/R2a/abertura-adicionar-a-abertura-1400-claro.png), [no Escuro](fotos/R2a/abertura-adicionar-a-abertura-1400-escuro.png)). O Resumo abre um submenu por idioma ([foto](fotos/R2a/abertura-resumo-submenu-1400-claro.png)).
3. **A capa:** faixas TOPO, MEIO e PÉ, com "+ Peça", "+ Texto" e "+ Logo" em cada uma, e "clique para preencher" nos campos vazios ([foto](fotos/R2a/abertura-capa-1400-claro.png)).
4. **O resumo:** o texto e as palavras-chave; Tab passa de um ao outro ([foto](fotos/R2a/abertura-resumo-1400-claro.png)).
5. **O sumário:** uma frase, "Montado pelo Apud…" ([foto](fotos/R2a/abertura-sumario-1400-claro.png)).
6. **A epígrafe:** entra sozinha depois da folha de rosto ([foto](fotos/R2a/abertura-epigrafe-1400-claro.png)).
7. **O ⚙ de uma peça:** "Tirar da abertura" e "Mais opções…" ([foto](fotos/R2a/abertura-engrenagem-do-sumario-1400-claro.png)).
8. **O título repetido** (na revista APA): uma linha "Título repetido" no começo do texto; Delete o tira e mostra "Título não repetido · Repetir aqui"; Ctrl+Z o traz de volta ([foto](fotos/R2a/abertura-titulo-repetido-1400-claro.png), [tirado](fotos/R2a/abertura-titulo-repetido-apagado-1400-claro.png)).
9. **Os apêndices e anexos:** pelo Inserir, no fim do texto, com "Página nova" antes ([foto](fotos/R2a/abertura-apendice-inserido-1400-claro.png)).
10. **A errata:** a referência do trabalho e uma tabela de correções ([a 1000 px](fotos/R2a/abertura-errata-1000-com-estrutura-e-previa-claro.png), [com uma correção](fotos/R2a/abertura-errata-tabela-1000-com-estrutura-e-previa-claro.png)).

### O que funciona bem e deve ficar
- **Cada peça entra no lugar da norma sozinha** (a epígrafe depois da folha de rosto, a errata antes da dedicatória), e a Prévia mostra o resultado.
- **O menu só oferece o que ainda não está** (depois de pôr a dedicatória e a errata, elas saem da lista).
- **O foco vai para o primeiro campo** de cada peça nova (Instituição na capa, o texto na epígrafe, a referência na errata).
- **O resumo tirado guarda o texto:** ao voltar, o texto está lá.
- **O título repetido tem Delete e Ctrl+Z**, com "Repetir aqui" no lugar.
- **A Abertura recolhida é uma linha só** ("Abertura: página de título, resumo (Português)… · Editar"), que diz o que tem.

### Problemas

#### R2a-25. A Abertura é um mundo à parte
- **Onde:** a seção inteira ([capa](fotos/R2a/abertura-capa-1400-claro.png), [⚙ do sumário](fotos/R2a/abertura-engrenagem-do-sumario-1400-claro.png), [menu](fotos/R2a/abertura-adicionar-a-abertura-1400-claro.png)).
- **O que acontece:**
  - cada peça pede o "Adicionar à abertura" de novo: 2 passos por peça (8 para capa, folha de rosto, resumo e sumário, mais o idioma do resumo);
  - a Estrutura não mostra a Abertura (17a-10, ainda aberto);
  - o ⚙ das peças tem outro desenho que o ⚙ do texto (× pequeno, três linhas de explicação, sem mover);
  - a capa e a folha de rosto são faixas com peças, e não texto: "+ Peça", "+ Texto" e "+ Logo" três vezes em cada folha;
  - pelo Tab, com a Abertura aberta, são 107 paradas do primeiro botão até o texto; com ela recolhida, 23.
- **Conferências feridas:** 4 (tudo é bloco), 5, 9.
- **Quem viu:** A-M12 (a Abertura e o título repetido não são blocos); P14, P15, P16; 17a-10 e 17a-11; N17, N18; eu.
- **Causa comum:** C3.
- **Onde mais aparece:** o sumário, a lista de referências no texto, a página em branco, os apêndices e os anexos têm cada um a sua barra ou a sua tela.
- **Peso proposto:** alto (é a regra 4, a mais funda da reforma).

#### R2a-26. "Tirar da abertura" não tem volta
- **Onde:** o ⚙ do sumário ([foto](fotos/R2a/abertura-engrenagem-do-sumario-1400-claro.png)).
- **O que acontece:** "Tirar da abertura" tira a peça na hora, sem pergunta. Ctrl+Z não a trouxe de volta, e o Desfazer da barra fica desligado. O foco se perde. A peça só volta por "Adicionar à abertura" (a explicação do ⚙ diz isso: "Volta quando quiser, por 'Adicionar à abertura'."). O texto do resumo, da dedicatória, da epígrafe e da errata volta com a peça; o arranjo da capa e da folha de rosto, a ficha e um PDF posto na peça não voltam. Já o título repetido tem o seu Ctrl+Z, que funciona.
- **Conferências feridas:** 1, 4.
- **Quem viu:** eu.
- **Causa comum:** C3. A Abertura tem um histórico (`src/telas/historico-da-abertura.ts`), e "Tirar" entra nele; mas o Ctrl+Z dele só vale com o foco na Abertura e fora de um campo (`src/telas/AberturaEmBlocos.tsx`, linhas 181 a 189). Depois de "Tirar", a janelinha some e o foco vai para o body, onde o Ctrl+Z não chega; o Desfazer da barra e o do menu Editar só desfazem o texto (`src/telas/TelaDoTrabalho.tsx`, linhas 1089 e 1090). Há ainda outros históricos à parte: o do título repetido (`src/telas/titulo-repetido.ts`), o de cada campo da Abertura (cada um é um editor, `src/editor/CampoDeParagrafos.tsx`) e o da janela da nota (`src/editor/JanelaDaNota.tsx`). O que se muda na Abertura pelas Configurações ou pela troca de norma não entra em nenhum. O que volta com a peça é o texto guardado em `tirarDaAbertura` (`src/documento/modelo.ts`, linhas 1481 a 1489), só para as peças com texto.
- **Peso proposto:** alto.

#### R2a-27. O menu "Adicionar à abertura" passa da tela e não rola
- **Onde:** o menu com todas as peças ([foto](fotos/R2a/abertura-adicionar-a-abertura-1400-claro.png)).
- **O que acontece:** num trabalho novo em ABNT, o menu vai até 958 px numa tela de 900: "Página em branco", o último item, fica fora da tela, e o menu não rola. Com algumas peças já postas, ele cabe ([no Escuro, com menos itens](fotos/R2a/abertura-adicionar-a-abertura-1400-escuro.png)).
- **Conferências feridas:** 5.
- **Quem viu:** P6 (a mesma queixa, do Inserir, já resolvida lá); eu.
- **Causa comum:** C1. A lista (`.ab-opcoes`, `src/App.css`, linhas 3278 a 3291) não tem altura máxima nem rolagem, e não abre para cima como o `MenuSuspenso` (`abreParaCima`); os submenus do Resumo e das listas abrem dentro dela e a deixam mais alta. O "+ Peça" da capa, no mesmo arquivo, tem altura máxima e rola (`.ab-opcoes-peca`).
- **Peso proposto:** alto (um item que não se alcança).

#### R2a-28. Texto desenhado por cima de texto
- **Onde:** o título do apêndice ([foto](fotos/R2a/abertura-apendice-inserido-1400-claro.png), [de perto](fotos/R2a/abertura-apendice-texto-sobreposto-zoom.png)); a errata a 1000 px com a Estrutura e a Prévia abertas ([vazia](fotos/R2a/abertura-errata-1000-com-estrutura-e-previa-claro.png), [com uma correção](fotos/R2a/abertura-errata-tabela-1000-com-estrutura-e-previa-claro.png)).
- **O que acontece:**
  - no apêndice, o rótulo "APÊNDICE A" e o texto-guia "Título (a letra, como "A", o Apud põe sozinho)" se desenham um por cima do outro;
  - na errata, o texto-guia da referência ("SOBRENOME, Nome. Título: subtítulo. Cidade: Instituição, ano.") ocupa duas linhas e se desenha por cima de "Nenhuma correção ainda…" e, depois, do cabeçalho da tabela;
  - **a errata a 1000 px (o "Ver no uso"):** com a Estrutura e a Prévia abertas, a coluna do texto tem 228 px; a tabela de correções tem 235 px e não cabe. As células cortam as palavras pela esquerda ("scuta das ruas", "cuta nas ruas"), e o cabeçalho "Onde se lê" sobe por cima do texto-guia. **Confirmado: o "Ver no uso" da errata é um defeito.**
- **Conferências feridas:** 8.
- **Quem viu:** "Ver no uso" (a errata); N16; eu.
- **Causa comum:** o texto-guia é desenhado com uma receita que não ocupa lugar (`float: left; height: 0`), em duas regras iguais e separadas: a do texto (`src/App.css`, linhas 742 a 748, que vale para o título do apêndice, onde o rótulo "APÊNDICE A" é posto no mesmo ponto por `src/editor/titulos.ts`) e a dos campos da Abertura (linhas 3431 a 3437). Quando o texto-guia tem mais de uma linha, invade o que vem embaixo. A orientação das seções dos esqueletos já usa outra receita, que empurra o que vem embaixo (linhas 750 a 754). A tabela da errata (`src/telas/TabelaDaAbertura.tsx`) não cabe em 228 px e não rola.
- **Onde mais aparece:** qualquer campo vazio com texto-guia longo numa coluna estreita.
- **Peso proposto:** médio (alto a 1000 px com as colunas abertas: a errata fica ilegível).

#### R2a-29. Explicações por toda a Abertura
- **Onde:** o menu ([foto](fotos/R2a/abertura-adicionar-a-abertura-1400-claro.png)), o ⚙ do sumário ([foto](fotos/R2a/abertura-engrenagem-do-sumario-1400-claro.png)), a errata ([foto](fotos/R2a/abertura-errata-1000-com-estrutura-e-previa-claro.png)), a capa ([foto](fotos/R2a/abertura-capa-1400-claro.png)).
- **O que acontece:**
  - o menu: "costuma ser pedida em teses e dissertações", "a ABNT não pede", "pedida em TCC, dissertação e tese; a data e a banca ficam em Configurações › Dados", "entra logo depois da capa; arraste pela alça para outro lugar; pode levar um PDF pronto";
  - o ⚙ do sumário: três linhas ("Montado com…", "Vale para o sumário…", "Volta quando quiser…");
  - a errata: "Linha em branco não sai no PDF. Sem referência, sai só a tabela. Enter passa para a célula seguinte; na última, abre uma linha nova." e "Vazio: só sai no PDF depois de ter uma correção ou a referência do trabalho.";
  - a capa: "clique para preencher" em cada campo vazio, e "+ Peça + Texto + Logo" em cada faixa.
- **Conferências feridas:** 7, 8.
- **Quem viu:** N12, N13, N15; 17a-7; eu.
- **Causa comum:** C5.
- **Peso proposto:** médio.

#### R2a-30. O sumário na tela não mostra o sumário
- **Onde:** a peça Sumário ([foto](fotos/R2a/abertura-sumario-1400-claro.png)).
- **O que acontece:** a peça mostra só "Montado pelo Apud…". As entradas aparecem só na Prévia e no PDF.
- **Conferências feridas:** 8.
- **Quem viu:** eu.
- **Peso proposto:** baixo.

#### R2a-31. O título repetido é um botão, e não um título
- **Onde:** a revista APA ([foto](fotos/R2a/abertura-titulo-repetido-1400-claro.png), [tirado](fotos/R2a/abertura-titulo-repetido-apagado-1400-claro.png)).
- **O que acontece:** a linha "Título repetido" é um botão. Clicar nela e digitar não muda nada; a seta para baixo não entra no texto; o nome acessível é uma frase longa ("Título repetido no começo do texto: … Aperte Delete para não repetir neste trabalho"). O Delete e o Ctrl+Z funcionam, mas só ali (outro histórico; ver R2a-26).
- **Conferências feridas:** 1, 4.
- **Quem viu:** A-M12; P9 e P14; eu.
- **Causa comum:** C3 (`src/telas/LinhaDoTituloRepetido.tsx`).
- **Peso proposto:** médio.

## 6. As causas que se repetem

| Causa | O que é | Arquivos | Problemas que explica |
| --- | --- | --- | --- |
| C1 | **Cada peça flutuante se posiciona e rola do seu jeito.** As janelas grandes usam `Janela.tsx`; as janelinhas, as barras de contexto e os menus de dentro do texto são feitos cada um à mão, com a sua conta de lugar e de altura (ver a tabela das peças). | `src/telas/Janela.tsx`, `src/telas/MenuSuspenso.tsx` e as peças da seção 9 | R2a-9, R2a-10, R2a-21, R2a-22, R2a-27 |
| C2 | **O foco não é levado ao lugar seguinte** depois de uma ação: criar, abrir, tirar uma peça, fechar um menu. | `src/telas/Assistente.tsx`, `src/telas/TelaDoTrabalho.tsx`, `src/telas/AberturaEmBlocos.tsx`, `src/telas/menus.ts` | R2a-3, R2a-4, R2a-14, R2a-26 |
| C3 | **A Abertura é um editor à parte:** fica fora do editor do texto; cada campo é um editor separado, com o seu desfazer; a Abertura tem outro histórico, que só ouve o Ctrl+Z com o foco nela; o título repetido tem um terceiro; e o ⚙, o menu e as barras são outros. | `src/telas/AberturaEmBlocos.tsx` (1.421 linhas), `src/telas/FolhaEmFaixas.tsx` (1.185), `src/telas/LinhaDoTituloRepetido.tsx`, `src/telas/historico-da-abertura.ts`, `src/editor/CampoDeParagrafos.tsx` | R2a-7, R2a-10, R2a-25, R2a-26, R2a-28, R2a-31 |
| C4 | **A fronteira entre o trabalho e a biblioteca:** o "@" e o colar só enxergam as obras já ligadas ao trabalho, e as linhas mostram o cadastro (sobrenome e ano), não a forma que a norma dá à obra no trabalho. | `src/editor/arroba.ts`, `src/editor/colar.ts`, `src/editor/Editor.tsx`, `src/editor/cartao-da-citacao.ts` | R2a-13, R2a-17, R2a-19, R2a-20 |
| C5 | **As explicações escritas na tela,** uma por pergunta, por item e por peça. | espalhadas: `Assistente.tsx`, `AberturaEmBlocos.tsx`, `JanelaDaNota.tsx`, `FolhaEmFaixas.tsx` | R2a-2, R2a-15, R2a-29 |
| C6 | **As colunas encolhem o texto:** a Estrutura, a Prévia, a gaveta e o modo foco mudam a largura e o lugar da coluna do texto. | `src/telas/TelaDoTrabalho.tsx` e o estilo da tela (`src/App.css`, 8.215 linhas) | R2a-11, R2a-12, R2a-28 (a 1000 px) |

## 7. As tarefas medidas (T1 a T4)

Pelo caminho mais curto que a tela mostra. **Passos** são as ações fora da digitação do conteúdo (clique, atalho, escolha); **trocas de mão** são as passagens entre teclado e mouse; **interrupções** são os momentos em que a pessoa sai do texto ou espera algo que não aconteceu; **avisos** são as faixas e janelas que aparecem sem ser pedidas.

| Tarefa | Caminho mais curto | Passos | Trocas de mão | Interrupções | Avisos e explicações |
| --- | --- | --- | --- | --- | --- |
| T1a. Um artigo ABNT até a primeira frase | "Novo trabalho" › "Artigo" › "Continuar" › título › autor › "Continuar" › "Pular o resumo e criar" › clicar no texto | 8 | 3 | 1 (o cursor fora do texto) | 0 avisos; 7 linhas de explicação, fora as descrições dos cartões |
| T1b. Um trabalho a partir de `zotero.docx` | "A partir de um arquivo…" › escolher o arquivo › "Continuar" (resumo) › "Artigo" › "Continuar" › autor › "Continuar" › "Pular o resumo e criar" › clicar no texto | 9 | 3 | 1 (o cursor fora do texto) | 1 resumo do que veio (útil, com uma linha repetida) |
| T2. Um título, dois parágrafos, uma lista de 3 itens, uma nota, uma tabela de 2 colunas × 3 linhas, mover um parágrafo, entrar e sair do modo foco | "/tít" Enter; Enter entre parágrafos; "- " e Enter duas vezes; Inserir › "Nota de rodapé" e Enter; Inserir › "Tabela", cursor numa célula, "− Coluna"; Alt+F, 5 Tabs e Enter; Alt+M e Alt+M | 15 (título 1, lista 1, nota 3, tabela 3, mover 7 teclas contadas como 1 ação de 7 toques, modo foco 2) | 4 (o menu Inserir duas vezes, a barra da tabela, a volta ao texto) | 1 (a janela da nota cobre o texto) | 1 linha de explicação na janela da nota |
| T3a. Citar com página | "@coelho 12" Enter | 1 | 0 | 0 | 0 |
| T3b. Citar duas obras juntas | escondido: ";pav" Enter depois da citação (1); visível: clicar na citação › "+ Outra obra" › escolher › OK (4) | 1 ou 4 | 0 ou 2 | 0 ou 1 (a janelinha cobre o texto) | 0 |
| T3c. "Segundo Pavan (2025)" | "segundo @pav" Shift+Enter | 1 | 0 | 0 | 0 |
| T3d. Obra nova pelo DOI sem sair da frase | "@10.1590/…" Enter › Enter na confirmação | 2 | 0 | 1 (a confirmação) | 1 ("Estes dados vieram do Crossref") |
| T3e. Citar o segundo autor de mesmo sobrenome | "@leonel" (pelo prenome) e ↓ até achar o título certo entre linhas "Pavan (2025)" iguais | 1 + leitura de até 8 linhas | 0 | 0 | 0 (mas a escolha é às cegas: R2a-17) |
| T4a. Capa, folha de rosto, resumo com palavras-chave e sumário | "Editar" › 4 × ("Adicionar à abertura" › a peça) › o idioma do resumo › preencher | 10 | 4 (cada peça termina no teclado e volta ao mouse) | 0 | 4 explicações no menu, 1 linha na Abertura vazia, "clique para preencher" em cada campo |
| T4b. Depois, uma epígrafe | "Adicionar à abertura" › "Epígrafe" | 2 | 1 | 0 | 0 |
| T4c. Tirar uma peça | ⚙ › "Tirar da abertura" | 2 | 0 | 1 (o foco se perde) | 3 linhas no ⚙; sem desfazer |

Medido também (fora das tarefas): pelo Tab, do primeiro botão do trabalho até o texto, 23 paradas com a Abertura recolhida e 107 com ela aberta; no passo 1 do assistente, 6 paradas até o "Continuar".

**O "colar levando a obra"** (A-M11 = B-M6) está em R2a-13. **O .docx enorme** (A-S7) não foi medido de novo: a medida da R0c-9 (3.000 parágrafos em 0,17 s; 30.000 em 1,3 s; 150.000 em 6,6 s, com a janela parada) continua valendo, porque o caminho de leitura não mudou.

## 8. A acessibilidade

**O axe-core não achou nada** no Painel, nos passos 1 e 2 do assistente, na lista do "@" aberta, na janela "Editar citação", no menu "Adicionar à abertura" e na Abertura aberta de "A escuta nas ruas", nos dois temas. **O contraste do texto passa em todo lugar que o axe confere**, nos dois temas (o texto discreto fica em 4,55:1 sobre o fundo no Claro e 5,41:1 no Escuro). O que falha está abaixo.

#### R2a-A1. A lista de referências no texto
- **O que o axe acha:** a lista (`ol`) tem filhos que são botões (`li` com papel de botão), o que a lista não admite ("list", grave); o papel de botão num `li` não é permitido ("aria-allowed-role"); e o nome do botão não contém o texto que se vê ("label-content-name-mismatch", grave; WCAG 2.5.3).
- **Onde:** `src/telas/ListaDeReferenciasNoTexto.tsx` (linha 209); nos dois temas, em todo trabalho com a lista no texto. O nome de cada referência é "Referência. Enter abre as opções.": o leitor de tela não lê a referência.
- **Peso proposto:** médio.

#### R2a-A2. Nomes que não batem com o texto da tela
- **O que se vê:** o título repetido (o nome acessível não contém "Título repetido", o texto visível), o seletor de obra da janelinha da citação (`.jc-nome`), e o botão "− Coluna" da tabela, que se chama "Apagar coluna". Quem usa comando de voz diz o que vê ("clicar menos coluna") e não acha o botão (WCAG 2.5.3).
- **Onde:** `src/telas/LinhaDoTituloRepetido.tsx`, `src/editor/JanelinhaDaCitacao.tsx`, a barra da tabela.
- **Peso proposto:** médio.

#### R2a-A3. Alvos pequenos
- **O que o axe acha:** a alça de arrastar (⠿) tem 20 × 28 px, e o título repetido tem 21 px de altura; a WCAG 2.2 (2.5.8) pede 24 × 24 px.
- **Peso proposto:** baixo.

#### R2a-A4. A gaveta aponta para um painel que não existe
- **O que o axe acha:** a aba "Trabalho" da gaveta diz controlar `painel-da-gaveta`, um id que não está na página ("aria-valid-attr-value", crítico).
- **Onde:** a gaveta de Referências, nos dois temas.
- **Peso proposto:** médio (o leitor de tela anuncia um painel que não acha; a gaveta por dentro é da R2b).

#### R2a-A5. As bordas dos campos e dos cartões quase não se veem
- **O que se mede:** a borda forte (`--borda-forte`) sobre o branco dá 1,53:1 no Claro e 1,61:1 no Escuro; a borda comum, 1,24:1 e 1,23:1. A WCAG 1.4.11 pede 3:1 para o que mostra onde fica um controle, quando é só a borda que o mostra. Os campos do assistente e da Abertura são brancos sobre um fundo quase branco (#f6f8fc): o limite do campo é a borda.
- **A conferir:** os campos têm rótulo visível ao lado, o que pode bastar; a decisão é da etapa 4 (a direção visual).
- **Peso proposto:** médio.

#### R2a-A6. O texto esmaecido do modo foco
- **O que se mede:** os parágrafos fora do atual ficam com 35% de opacidade: 2,08:1 no Claro e 2,93:1 no Escuro (a WCAG pede 4,5:1). É de propósito (o iA Writer faz igual), mas é texto que a pessoa lê.
- **Peso proposto:** baixo (a decidir com o modo foco, R2a-11).

#### R2a-A7. O foco se perde
- **O que se vê:** depois de criar ou abrir um trabalho (body), no passo 3 do assistente (body), depois de "Tirar da abertura" (body) e depois do Esc nos menus (no botão do menu, não no texto). WCAG 2.4.3 (ordem do foco).
- **Peso proposto:** alto (é o mesmo R2a-3, visto pelo teclado).

#### R2a-A8. Não há atalho para pular até o texto
- **O que se vê:** o trabalho não tem um "pular para o texto" no começo; pelo Tab, são 23 paradas com a Abertura recolhida e 107 com ela aberta (WCAG 2.4.1). Na volta (Shift+Tab a partir do texto), o foco vai à alça do primeiro bloco.
- **Peso proposto:** médio.

#### R2a-A9. O nome de cada bloco leva o rótulo da margem
- **O que se vê na árvore de acessibilidade:** cada bloco tem no nome o rótulo que aparece na margem: o título "Introdução" é lido "1Introdução Título 1", e um parágrafo termina em "Parágrafo". O número da nota é lido "…mudados.. Enter para editar" (dois pontos seguidos). A Abertura recolhida é um botão "Abertura: … · Editar".
- **Causa:** os rótulos da margem são texto gerado pelo estilo (`.texto > *::after`, `src/App.css`, linhas 469 a 510), invisível até passar o mouse; o navegador põe esse texto no nome mesmo quando ele está transparente.
- **Peso proposto:** baixo.

#### R2a-A10. O foco e o "selecionado" se parecem nos cartões do assistente
- **O que se vê:** o cartão marcado tem borda azul e fundo azul-claro; o cartão em foco ganha só um anel no círculo da opção ([foto](fotos/R2a/comecar-teclado-foco-igual-a-selecionado-1400-claro.png)). Pelo teclado, é difícil saber onde se está.
- **Peso proposto:** baixo.

#### R2a-A11. As listas do "@" e da "/" não dizem qual linha está marcada
- **O que se vê:** o foco fica no texto enquanto as setas mudam a linha marcada; as duas listas não ligam o texto à linha marcada (`aria-activedescendant`), e o leitor de tela não anuncia a obra escolhida. Para quem não enxerga, citar pelo "@" é escolher às cegas.
- **Onde:** `MenuDoArroba` e `MenuDeBlocos`, em `src/editor/Editor.tsx`.
- **Peso proposto:** alto.

#### R2a-A12. O cartão da citação só existe para o mouse
- **O que se vê:** o cartão aparece depois de 450 ms com o mouse parado sobre a citação; pelo teclado não aparece, e ele não está ligado à citação para o leitor de tela (`src/editor/cartao-da-citacao.ts`).
- **Peso proposto:** médio.

#### R2a-A13. A Prévia e a gaveta não fecham com Esc
- **O que se vê:** as duas só fecham pelo botão "Fechar"; depois, o foco vai para o body.
- **Onde:** `src/telas/Previa.tsx`, `src/telas/Gaveta.tsx`.
- **Peso proposto:** baixo.

**Os quatro caminhos só pelo teclado:**
- **Começar:** possível, com 6 Tabs no passo 1, o Tab até o "Continuar" nos outros passos (o Enter não avança) e, no fim, um clique no texto ou mais 23 Tabs (R2a-3, R2a-4).
- **Escrever:** possível. A "/", os atalhos dos títulos e das listas, Alt+M e Alt+P funcionam; a nota e a tabela pedem o menu Inserir pelo teclado (Alt não abre a barra de menus no navegador; pelo Tab, o menu "Arquivo" é uma parada só, e as setas andam entre os menus); mover pede 7 teclas.
- **Citar:** o melhor dos quatro: o "@", o ";", o Shift+Enter e o DOI não tiram a mão do teclado; Esc volta ao texto.
- **Abertura:** possível, mas longo: 107 paradas até o texto com a Abertura aberta; cada peça tem alça e ⚙ como paradas próprias; "Tirar da abertura" perde o foco.

## 9. A tabela das peças

Lida no código e conferida na tela. "Janela" quer dizer feita sobre `src/telas/Janela.tsx`: escurece o fundo, prende o Tab, fecha com Esc e com o clique no fundo, e o fundo rola (a caixa não tem altura máxima); ela põe o foco no primeiro botão ao abrir e não devolve o foco ao fechar. "Menu" quer dizer feito sobre `src/telas/MenuSuspenso.tsx`: rola por dentro, abre para cima quando não cabe, e o Esc devolve o foco ao botão. "À mão" quer dizer feito do seu jeito, com a sua própria conta de lugar e de altura. "Para onde vai o foco" é o lugar do foco depois de fechar.

**Começar**

| Peça | Onde aparece | Como abre | Como fecha (para onde vai o foco) | Rola? | Tapa o texto? | Arquivo | Feita sobre |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Assistente "Novo trabalho" | no lugar do Painel | "Novo trabalho" | "Cancelar" ou "Criar" (body) | a página rola | é uma tela | `src/telas/Assistente.tsx` | à mão (uma tela) |
| "Apagar o esqueleto?" | no assistente | a lixeira de um esqueleto | Esc, fundo, botões | o fundo | janela | `src/telas/Assistente.tsx` | Janela |
| Resumo "Novo trabalho a partir de um arquivo" | depois do seletor de arquivo | "A partir de um arquivo…" | Esc, fundo, "Cancelar" ou "Continuar" (body) | por dentro (caixa em 90% da altura) | janela | `src/telas/ConferenciaDoArquivo.tsx` | Janela (o foco inicial falha: ver R2a-3) |
| ⋯ de um trabalho ou de uma pasta | no Painel | clique, Enter ou ↓ | Esc (o botão), clique fora | por dentro | flutua | `src/telas/Painel.tsx` | Menu |
| Faixa de erro do Painel | no alto da lista | um erro | botão | não | empurra | `src/telas/Painel.tsx` | à mão |

**Escrever**

| Peça | Onde aparece | Como abre | Como fecha (para onde vai o foco) | Rola? | Tapa o texto? | Arquivo | Feita sobre |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Menus da barra (Arquivo, Editar, Exibir, Inserir, Modelo, Referências) | no cabeçalho | clique, setas | Esc (o nome do menu), clique fora, Tab | por dentro | flutua | `src/telas/BarraDeMenus.tsx`, `src/telas/menus.ts` | à mão, parecida com o Menu, sem abrir para cima |
| Seletor do modelo (ABNT ▾) | no cabeçalho | clique | como o Menu | por dentro | flutua | `src/telas/TelaDoTrabalho.tsx` | Menu |
| Tipo do bloco ("Parágrafo ▾") | na barra de cima | clique, Enter, ↓ | Esc (o texto), escolher (o texto), clique fora | **não** (sem altura máxima) | flutua | `src/editor/MenuDoTipo.tsx` | à mão |
| Barra "/" | no cursor | "/" no começo da linha | Esc, Enter ou Tab escolhe (o foco não sai do texto) | por dentro (até 340 px) | flutua | `src/editor/extensoes.ts`, `MenuDeBlocos` em `src/editor/Editor.tsx` | à mão, sem conta para não passar da tela |
| Janela da nota | sobre tudo | Inserir, barra de cima, "/" | Esc guarda se houver texto; "Cancelar" ou "OK" (o texto) | o fundo | janela | `src/editor/JanelaDaNota.tsx` | à mão (prende o Tab, tem o seu Esc e o seu próprio editor) |
| Janela do cronograma, janela das remissivas | sobre tudo | Inserir, "/", a barra do índice | Esc, fundo (o texto) | o fundo | janela | `src/editor/JanelaDoCronograma.tsx`, `src/editor/JanelaDasRemissivas.tsx` | Janela |
| ⚙ de um bloco ("Ajustes: …") | ao lado do bloco | ⚙ na margem, Alt+F, o selo da barra | Esc e × (o texto); clique fora (o foco não muda) | por dentro | flutua e rola com o texto; cobre o bloco de baixo | `src/editor/Ajustes.tsx`, lugar em `src/editor/lugar-da-janelinha.ts` | à mão (não prende o Tab nem põe o foco nela) |
| "Transformar em…" | dentro do ⚙ | botão | Esc (o botão), escolher (o texto) | não | dentro do ⚙ | `src/editor/MenuDoTipo.tsx` | à mão |
| Aviso de exceções com "Desfazer (Ctrl+Z)" | junto do bloco | trocar o tipo de um bloco com exceções | × ou continuar escrevendo | não | flutua | `src/editor/AvisoDasExcecoes.tsx` | à mão |
| Barras de contexto (tabela, quadro, figura, página em branco, índice) | faixa no alto da área do texto | o cursor ou a seleção na peça | a seleção sai da peça (não o foco: ver R2a-10) | não | **tapa o alto da Estrutura e do texto** | `src/editor/BarrasDoBloco.tsx`, `BarraDaIlustracao.tsx`, `BarraDaPaginaEmBranco.tsx`, `BarraDoIndice.tsx` | à mão |
| ⋯ da barra da figura e da tabela | na barra | clique | como o Menu | por dentro | flutua | `src/editor/BarraDaIlustracao.tsx` | Menu |
| "Fonte da obra", "Largura das colunas" | junto da barra | botão da barra | Esc (o texto), clique fora | só a lista de dentro | flutua | `src/editor/FonteDaObra.tsx`, `src/editor/LarguraDaTabela.tsx` | à mão |
| Marcar no índice, Idioma do trecho | junto da seleção | Alt+I, Alt+L, Inserir | Esc, clique fora (o texto) | por dentro (80% da altura) | flutua | `src/editor/JanelinhaDoTermo.tsx`, `src/editor/JanelinhaDoIdioma.tsx` | à mão, com a conta de lugar comum de `src/editor/seguir.ts` |
| Avisos de rodapé ("aviso-do-tipo") | no pé da tela | um Alt+I que não deu, uma marca de idioma | × ou 6 segundos | não | flutua | `src/editor/Editor.tsx`, `src/editor/MarcaDoIdioma.tsx` | à mão |
| Faixas de aviso (imagem, colar, listas que faltam, modelo mudado, erro) | em cima do texto | um acontecimento | "Fechar" | não | **empurra o texto** | `src/editor/Editor.tsx`, `src/telas/TelaDoTrabalho.tsx` | à mão |
| "O que foi colado" | sobre tudo | "Ver as sugestões" na faixa do colar | Esc, fundo, botões (o texto) | o fundo | janela | `src/telas/ConferenciaDoTexto.tsx` | Janela |
| Estrutura | coluna da esquerda | Alt+E, Exibir | o botão de esconder | por dentro | empurra | `src/editor/Editor.tsx` | à mão |
| Prévia | coluna da direita | Alt+P, Exibir, a coluna de ícones | só "Fechar", sem Esc (body) | por dentro | **empurra e muda a largura do texto** | `src/telas/Previa.tsx` | à mão |
| Opções do bloco (o painel) | coluna da direita | "Mais opções…", Alt+O | "Fechar o painel" | por dentro | empurra | `src/editor/PainelCompleto.tsx` | à mão (da R2b) |
| Coluna de ícones, barra de status | as bordas | sempre | — | — | — | `src/telas/ColunaDeIcones.tsx`, `src/telas/BarraDeStatus.tsx` | à mão |
| Janela da contagem | sobre tudo | as palavras da barra de status | Esc, fundo | por dentro (90%) | janela | `src/telas/JanelaDaContagem.tsx` | Janela |
| Modo foco | a tela toda | Alt+M, Exibir | Esc, Alt+M | — | esconde as colunas | `src/telas/exibicao.ts`, `src/App.css` | à mão |

**Citar**

| Peça | Onde aparece | Como abre | Como fecha (para onde vai o foco) | Rola? | Tapa o texto? | Arquivo | Feita sobre |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lista do "@" ("Citar uma obra") e do ";" ("Acrescentar outra obra") | embaixo do cursor, ou em cima se não couber | "@" ou ";" | Esc, Enter, Tab (o foco não sai do texto) | por dentro (até 380 px) | **cobre o texto à direita e embaixo** | `MenuDoArroba` em `src/editor/Editor.tsx`, `src/editor/arroba.ts` | à mão |
| Lista do "#" (referência cruzada) | no cursor | "#", Inserir | como a do "@" | por dentro | cobre | `src/editor/Editor.tsx` | à mão |
| Dica "Tab transforma em citação" | no cursor | escrever "(Silva, 2019)" | Esc, Tab | não | flutua | `src/editor/Editor.tsx` | à mão |
| Cartão da citação | junto da citação | o mouse parado 450 ms | sair com o mouse, rolar, clicar, digitar | não | flutua | `src/editor/cartao-da-citacao.ts` | à mão, só para o mouse |
| Janelinha da citação ("Editar citação") | embaixo ou em cima da citação | clique ou Enter na citação | Esc descarta (o texto); clique fora **grava** (o texto); OK | por dentro (80% da altura) | **cobre 5 linhas a 1400 px e 14 a 1000 px** | `src/editor/JanelinhaDaCitacao.tsx` | à mão (não prende o Tab) |
| Janela "Editar citação" (e "Citar") | sobre tudo | "Mais opções…", "Citar @" na barra, Inserir › Citação | Esc (o texto); sem clique fora | **o fundo rola; "Salvar citação" fica fora da tela** | janela | `src/editor/JanelaDeCitacao.tsx` | à mão (prende o Tab) |
| "Cadastrar e citar o DOI" | junto do "@" | a linha do DOI no "@" | Esc, clique fora (o texto); "Conferir…" leva à gaveta | por dentro | flutua; passa por cima da coluna de ícones | `src/telas/JanelinhaDoColado.tsx` | à mão, não acompanha a rolagem |
| Gaveta de Referências | coluna da direita | Alt+R, Exibir, o ícone, "Cadastrar uma obra…" | só "Fechar", sem Esc (body); o formulário aberto pelo "@" volta ao texto | por dentro | **empurra e muda a largura do texto** | `src/telas/Gaveta.tsx` | à mão |
| ⋯ de cada obra da gaveta | na gaveta | clique | como o Menu | por dentro | flutua | `src/telas/Gaveta.tsx` | Menu |
| Lista de referências no texto | no fim do texto | — | — | no texto | no texto | `src/telas/ListaDeReferenciasNoTexto.tsx` | à mão |
| Janelinha da referência da lista | junto da referência | clique, Enter ou F2 | Esc (o texto); clique fora grava (o foco não muda) | por dentro (80%) | flutua | `src/editor/JanelinhaDaReferencia.tsx` | à mão |
| Janelinha "Referência da obra" | junto do cursor | Inserir › "Referência da obra…" | Esc (o texto), clique fora | por dentro (80%) | flutua | `src/editor/JanelinhaDaObraNoBloco.tsx` | à mão |

**Abertura**

| Peça | Onde aparece | Como abre | Como fecha (para onde vai o foco) | Rola? | Tapa o texto? | Arquivo | Feita sobre |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Menu "Adicionar à abertura" | embaixo do botão | o botão, Modelo › "Adicionar à abertura…" | Esc (o botão), clique fora; escolher (o primeiro campo da peça); o Tab não fecha | **não** (passa da tela) | flutua | `MenuDeAdicionar`, `src/telas/AberturaEmBlocos.tsx` | à mão, sem abrir para cima |
| ⚙ de uma peça ("Ajustes: Sumário"…) | junto da peça | ⚙ | Esc, ×, clique fora (o foco não muda; body se estava dentro) | **não** (sem altura máxima) | flutua | `AjustesDoBlocoDaAbertura`, `src/telas/AberturaEmBlocos.tsx` | à mão, outro desenho que o ⚙ do texto |
| "+ Peça" da capa ("Pôr uma peça…") | embaixo do botão | botão | Esc (o botão), clique fora | por dentro (até 320 px) | flutua | `src/telas/FolhaEmFaixas.tsx` | à mão |
| ⚙ de uma peça da capa | junto da peça | ⚙ | Esc (o ⚙), clique fora | por dentro | flutua | `src/telas/FolhaEmFaixas.tsx` (usa a janelinha do ⚙ do texto) | à mão |
| Campos da capa e da folha de rosto | na folha | clique na peça | Esc, Enter | no texto | no texto | `src/telas/FolhaEmFaixas.tsx` | à mão |
| Linha do título repetido | no começo do texto | — | Delete, "Repetir aqui" | — | no texto | `src/telas/LinhaDoTituloRepetido.tsx` | à mão |
| Errata (referência e tabela) | na Abertura | "Adicionar à abertura" › Errata | — | **não** (corta a 1000 px) | no texto | `src/telas/AberturaEmBlocos.tsx`, `src/telas/TabelaDaAbertura.tsx` | à mão |

**Contando:** das 46 linhas acima, 5 usam `Janela.tsx` e 4 usam `MenuSuspenso.tsx`; as outras 37 são feitas à mão. Das janelinhas que flutuam junto do texto, cinco (a da citação, a da referência, a da obra, a do termo e a do idioma) calculam o lugar com a mesma ajuda (`src/editor/seguir.ts` e `src/editor/posicao.ts`), mas cada uma repete a sua conta de "cabe embaixo, em cima ou encolhe"; o ⚙ do bloco usa outra (`src/editor/lugar-da-janelinha.ts`); a barra "/" não tem conta nenhuma. A regra 5 do documento da reforma já contava cerca de 40 janelinhas feitas cada uma do seu jeito; aqui estão as dos quatro caminhos.

## 10. Perguntas para a etapa 3

As opções são as que vejo; nenhuma é recomendação.

1. **Tipo e esqueleto (R2a-1, N11, P17):** (a) uma pergunta só, "o que você vai escrever", em que o tipo traz as seções; (b) o tipo no assistente e o esqueleto só dentro do trabalho; (c) sem esqueletos, só "Página em branco" e os modelos; (d) como hoje, com a ligação entre os dois à vista.
2. **A Abertura (R2a-25, A-M12, P14 a P16):** (a) as peças como blocos do mesmo texto, com o mesmo jeito de inserir, mover e apagar; (b) uma seção à parte que use a "/" e o ⚙ do texto; (c) como hoje, com a Abertura na Estrutura e sem o menu repetido.
3. **Várias obras numa citação (R2a-18, N2, P12):** (a) o ";" ensinado no rodapé do "@"; (b) uma linha "+ outra obra" na própria lista do "@"; (c) marcar várias obras na lista antes do Enter; (d) mais de um desses.
4. **O mesmo sobrenome (R2a-17, N3):** (a) a linha com a forma da citação no trabalho ("J. Pavan, 2025a"); (b) o prenome por extenso; (c) o título em destaque e o autor menor; (d) a busca pela inicial ("@pavan l").
5. **O "@" e a biblioteca (R2a-19, C4):** (a) procurar só no trabalho, com uma linha "procurar na biblioteca"; (b) procurar nos dois, com uma marca nas obras que vêm da biblioteca; (c) ligar a obra da biblioteca ao trabalho sozinho ao citar.
6. **A obra nova sem DOI (R2a-20, N1):** (a) o formulário na gaveta, como hoje, com a citação entrando ao salvar; (b) um formulário curto (autor, ano, título) junto do "@", e o resto depois; (c) citar primeiro e cadastrar depois (a citação fica marcada até ter obra).
7. **A janelinha da citação (R2a-21, R2a-22):** (a) abre embaixo da linha, sem cobrir a frase; (b) ao lado, na coluna da direita; (c) uma peça só, juntando a janelinha e a janela "Editar citação".
8. **As explicações (R2a-2, R2a-29, N13):** (a) nenhuma na tela, e um "?" pequeno onde for preciso; (b) só na primeira vez; (c) num lugar só (a ajuda); (d) só as que avisam de uma perda.
9. **O modo foco (R2a-11, P21):** (a) esconde só as colunas, como hoje, com um botão à vista; (b) esconde também as barras, e o texto não se mexe; (c) o esmaecido dos outros parágrafos ligado ou desligado à escolha.
10. **Colar de um trabalho em outro (R2a-13, A-M11):** (a) a obra vem junto e entra na biblioteca e no trabalho sem pergunta; (b) a sugestão aparece como a do texto de fora; (c) um aviso discreto no lugar da citação.
11. **O desfazer (R2a-26, C3):** (a) um histórico só para o texto e a Abertura; (b) históricos separados, mas com "Tirar da abertura" desfazível; (c) "Tirar" com pergunta.
12. **Os nomes (R2a-5, N12):** o botão do Painel como "Abrir…", "Importar…", "Trazer um .docx…" ou como hoje; e se ele existe também dentro do trabalho (P19).
13. **A busca no texto (R2a-14):** (a) Ctrl+F só no texto; (b) uma busca que ache texto, obras, blocos e configurações (o princípio 6); (c) fora da reforma.

## 11. As notas e as percepções, uma por uma

| Nota | O que diz | Confirmada? | Onde (problema) |
| --- | --- | --- | --- |
| N1 | Inserir citação interrompe | Em parte: com o "@" e o DOI, não; sem DOI, sem rede ou com a obra só na biblioteca, sim | R2a-19, R2a-20 |
| N2 | Várias obras exigem o menu de citações | Em parte: o ";" junta sem menu, mas a tela não o mostra | R2a-18 |
| N3 | Autores com o mesmo sobrenome são difíceis de escolher | Sim | R2a-17 |
| N11 | Tipo de trabalho e esqueleto parecem a mesma coisa | Sim | R2a-1 |
| N12 | Botões que explicam demais; "A partir de outro trabalho" seria melhor "Abrir" ou "Importar" | Sim; o botão é "A partir de um arquivo…" (não existe "A partir de outro trabalho") | R2a-2, R2a-5, R2a-29 |
| N13 | Avisos demais | Sim, como explicações escritas (avisos sem pedido, poucos: a barra do colar) | R2a-2, R2a-15, R2a-29 |
| N15 | Tela poluída | Sim, na Abertura, no ⚙ e na janelinha da citação | R2a-21, R2a-25, R2a-29 |
| N16 | Cara de protótipo | Sim, nos pontos abaixo | R2a-24, R2a-28 e a lista abaixo |
| N17 | A navegação deve ser mais fluida | Sim | R2a-3, R2a-12, R2a-25, R2a-A8 |
| N18 | Os atritos | Sim | R2a-3, R2a-8, R2a-10, R2a-26, R2a-27 |
| P12 | Citar várias obras dá trabalho | Em parte (como N2) | R2a-18 |
| P13 | Mover vários blocos juntos | Sim: um bloco por vez | R2a-8 |
| P14 | O título repetido como título comum | Sim: é um botão | R2a-31 |
| P15 | A Abertura funciona diferente | Sim | R2a-25 |
| P16 | Voltar sempre ao "Adicionar à abertura" cansa | Sim: 2 passos por peça | R2a-25 |
| P17 | Os esqueletos confundem | Sim | R2a-1 |
| P19 | Trazer texto de um arquivo de dentro do trabalho | Sim: só pelo Painel | R2a-6 |
| P21 | Falta um botão para o modo foco | Sim | R2a-11 |

**Os itens da 17a nos meus caminhos:** 17a-1 (o "@" leva à gaveta): resolvido para o DOI, aberto sem DOI (R2a-20). 17a-2 (o Esc apaga a nota): resolvido. 17a-3 (a barra da tabela empurra o texto): resolvido o empurrão; agora tapa (R2a-9). 17a-4 (o ⚙ passa da tela e cobre o bloco): o ⚙ do parágrafo ainda abre sobre o texto de baixo (R2a-8). 17a-5 (o mesmo nome para a mesma coisa): continua entre a janelinha e a janela da citação (R2a-21). 17a-7 (as explicações): continua (R2a-29). 17a-9 (o Inserir comprido): rola; a Prévia saiu do menu Referências, mas "Abrir a lista" repete o Exibir (R2a-14). 17a-10 (a Estrutura sem a Abertura): aberto (R2a-25). 17a-12 (o assistente promete "nas Configurações"): aberto (R2a-2). 17a-13 (o primeiro passo comprido): aberto (R2a-2).

**Os esqueletos (12/12):** o Francisco não gostou da ideia; o diagnóstico confirma que o esqueleto aparece em três lugares (o assistente, Inserir › "Esqueleto…" e Inserir › "Salvar como esqueleto…") e que não conversa com o tipo (R2a-1).

**Onde as telas parecem de famílias diferentes (N16):**
- o ⚙ do texto e o ⚙ das peças da Abertura (desenho, × e explicações diferentes);
- a janelinha da citação e a janela "Editar citação" (nomes e rodapé diferentes);
- o menu Inserir (itens de uma linha, com atalho) e o menu "Adicionar à abertura" (itens com explicação embaixo e selos como "a ABNT não pede");
- o assistente (uma página com passos) e o resumo de "A partir de um arquivo…" (uma janela) no mesmo caminho;
- a capa em faixas (TOPO, MEIO, PÉ, com "+ Peça", "+ Texto", "+ Logo") e o resto do texto;
- as barras de contexto da tabela e da página em branco (presas no alto, da largura da tela) e a janelinha do ⚙ (ao lado do bloco);
- o texto desenhado por cima de texto (R2a-28) e o espaço antes da pontuação (R2a-24).

**Visto de passagem (da R2b):** o Painel só oferece "Mover para…" e "Apagar…" no ⋯ de um trabalho (sem duplicar nem renomear); o formulário de obra nova da gaveta é longo; a gaveta tem a aba com o `aria-controls` errado (R2a-A4).
