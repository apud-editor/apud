# O inventário das peças (R2c)

Feito em 13/12/2026, na parte R2c. Junta, numa tabela só e sem repetição, as tabelas de peças da R2a (`R2a-comecar-escrever-citar-abertura.md`, seção 9) e da R2b (`R2b-configurar-obras-exportar-organizar.md`, seção 5), mais as janelas do Windows vistas na passada de 13/12/2026 e as peças que só a leitura do código mostrou. É a base do sistema de design (etapa 5). **Nenhuma linha de código mudou.**

**"Peça"** é tudo o que abre por cima, ao lado ou no lugar do texto: janela, janelinha, menu, barra, coluna (a gaveta e os painéis), cartão e aviso. Entram também as telas inteiras e os pedaços que trocam o conteúdo de uma coluna (o formulário da obra, por exemplo), porque as duas partes os listaram.

## Como ler

- **Tipo:**
  - *janela:* abre no meio da tela e escurece o resto;
  - *janela do Windows:* a do sistema (abrir, salvar);
  - *janelinha:* abre junto do que se clicou, sem escurecer;
  - *menu:* uma lista de escolhas que abre sob um botão ou no cursor;
  - *barra:* uma faixa de botões presa a um lugar;
  - *coluna:* abre ao lado do texto (a gaveta, o painel, a Prévia, a Estrutura);
  - *cartão:* um quadro pequeno de informação;
  - *aviso:* aparece sozinho, depois de um acontecimento;
  - *no lugar:* troca o conteúdo de uma coluna ou fica dentro do texto;
  - *tela:* ocupa o app inteiro.
- **Como fecha:** entre parênteses, para onde vai o foco (o lugar que recebe o que se digita) depois de fechar, quando as partes viram.
- **Base:** sobre o que a peça é feita:
  - **Janela:** a peça comum de janela (`src/telas/Janela.tsx`). Escurece o fundo, prende o Tab, fecha com Esc e com o clique no fundo, e não tem X; põe o foco no primeiro botão ao abrir. Quem rola é o fundo, a não ser quando a peça diz outra coisa;
  - **Menu:** a peça comum de menu (`src/telas/MenuSuspenso.tsx`). Fecha com Esc e com o clique fora, devolve o foco ao botão, anda pelas setas, abre para cima quando não cabe embaixo e rola por dentro;
  - **Windows:** a janela é do sistema;
  - **À mão:** feita do seu jeito, com a sua própria conta de lugar, de altura, de Esc e de clique fora.
- **Visto:** *tela* (visto na prévia do navegador, pela R2a ou pela R2b), *Windows* (visto na passada no Windows) ou *código* (só lido no código nesta parte: o comportamento é o da base, e a tela não foi aberta).

## A tabela

| # | Peça | Tipo | Onde aparece | Como abre | Como fecha (para onde vai o foco) | Rola? | Tapa o texto? | Arquivo | Base | Visto |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Exportar | janela | meio da tela, 520 px | Alt+X; Arquivo; o botão do cabeçalho | Esc; clique fora; "Cancelar"; sozinha ao terminar. Enquanto exporta, nada fecha | o fundo | sim | `src/telas/JanelaDeExportar.tsx` | Janela | tela, Windows |
| 2 | "As obras mudaram na biblioteca" | janela | meio da tela | "Ver o que mudou", na faixa | Esc; clique fora; "Agora não" | a lista (caixa em 90% da altura) | sim | `src/telas/JanelaAsObrasMudaram.tsx` | Janela | tela |
| 3 | "O modelo … mudou" | janela | meio da tela | "Ver o que mudou", na faixa | como a Janela | o fundo | sim | `src/telas/JanelaOModeloMudou.tsx` | Janela | código |
| 4 | Contagem de palavras | janela | meio da tela | as palavras da barra de status | Esc; clique fora | por dentro (90%) | sim | `src/telas/JanelaDaContagem.tsx` | Janela | tela |
| 5 | "O que foi colado" | janela | meio da tela | "Ver as sugestões", na faixa do colar | Esc; clique fora; os botões (o texto) | o fundo | sim | `src/telas/ConferenciaDoTexto.tsx` | Janela | tela |
| 6 | "Novo trabalho a partir de um arquivo" (o resumo do que veio) | janela | meio da tela | depois de escolher o arquivo | Esc; clique fora; "Cancelar"; "Continuar" (o fundo da página). O foco inicial falha: a janela ainda está lendo o arquivo | por dentro (90%) | sim | `src/telas/ConferenciaDoArquivo.tsx` | Janela | tela |
| 7 | Cronograma | janela | meio da tela | Inserir; "/" | Esc; clique fora (o texto) | o fundo | sim | `src/editor/JanelaDoCronograma.tsx` | Janela | tela |
| 8 | Remissivas do índice | janela | meio da tela | a barra do índice | Esc; clique fora (o texto) | o fundo | sim | `src/editor/JanelaDasRemissivas.tsx` | Janela | tela |
| 9 | "Esqueleto de texto" | janela | meio da tela | Inserir › "Esqueleto…" | como a Janela | o fundo | sim | `src/telas/JanelasDosEsqueletos.tsx` | Janela | tela |
| 10 | "Substituir o conteúdo?" | janela | meio da tela | escolher um esqueleto num trabalho com texto | como a Janela | o fundo | sim | `src/telas/JanelasDosEsqueletos.tsx` | Janela | código |
| 11 | "Apagar o esqueleto?" | janela | meio da tela | a lixeira de um esqueleto, no assistente | Esc; clique fora; os botões | o fundo | — | `src/telas/JanelasDosEsqueletos.tsx` | Janela | tela |
| 12 | "Salvar como esqueleto" | janela | meio da tela | Inserir › "Salvar como esqueleto…" | como a Janela | o fundo | sim | `src/telas/TelaDoTrabalho.tsx`, `src/telas/JanelasDosEsqueletos.tsx` | Janela | código |
| 13 | "Nova pasta" e "Renomear a pasta" | janela | meio da tela | "Nova pasta"; ⋯ da pasta | Esc; clique fora; "Cancelar". Abre com o foco no campo e o nome selecionado; Enter confirma | o fundo | — | `src/telas/Painel.tsx` (a janela de nome de `src/telas/JanelasDosModelos.tsx`) | Janela | tela |
| 14 | "Novo modelo" | janela | meio da tela, 620 px | "Novo modelo…"; ⋯ do modelo | Esc; clique fora; "Cancelar" | a janela (até 92% da altura) | — | `src/telas/JanelaDoNovoModelo.tsx` | Janela | tela |
| 15 | O nome do modelo (Renomear, Duplicar) | janela | meio da tela | ⋯ do modelo, na galeria | como a 13 | o fundo | — | `src/telas/Galeria.tsx` (a janela de nome) | Janela | código |
| 16 | "Salvar como modelo" | janela | meio da tela | o selo do modelo; Modelo › "Salvar como modelo…"; o Editor de modelo | como a 13 | o fundo | sim | `src/telas/TelaDoTrabalho.tsx`, `src/telas/EditorDeModelo.tsx` (a janela de nome) | Janela | código |
| 17 | "Apagar o modelo?" | janela | meio da tela | ⋯ › "Apagar…" | Esc; clique fora; "Cancelar" | o fundo | — | `src/telas/JanelasDosModelos.tsx` | Janela | tela |
| 18 | "Sair sem salvar?" | janela | meio da tela | "Voltar", no Editor de modelo | como a Janela | o fundo | — | `src/telas/EditorDeModelo.tsx` | Janela | tela |
| 19 | "Trocar o estilo das referências" | janela | meio da tela | no Editor de modelo | como a Janela | o fundo | — | `src/telas/EditorDeModelo.tsx` | Janela | código |
| 20 | "Mover para…" | janela | meio da tela | ⋯ do trabalho | Esc; clique fora; "Cancelar" | o fundo | — | `src/telas/JanelasDasPastas.tsx` | Janela | tela |
| 21 | "Desfazer a pasta?" | janela | meio da tela | ⋯ da pasta | Esc; clique fora; "Cancelar" | o fundo | — | `src/telas/JanelasDasPastas.tsx` | Janela | tela |
| 22 | "Apagar o trabalho?" | janela | meio da tela | ⋯ do trabalho | Esc; clique fora; "Cancelar". Depois, nenhum aviso | o fundo | — | `src/telas/JanelasDasPastas.tsx` | Janela | tela, Windows |
| 23 | "Importar o modelo" | janela | meio da tela | "Importar…"; soltar o arquivo | Esc; clique fora | o fundo | — | `src/telas/JanelaDeImportar.tsx` | Janela | tela |
| 24 | "Configurações do trabalho" | janela | meio da tela, 960 px | Ctrl+,; Arquivo; Modelo › "Página e numeração…" e "O que está fora da norma…"; Referências › "Escolhas do autor…"; o botão da gaveta | Esc (com texto na busca, limpa a busca primeiro); "Fechar". **Clique fora não fecha** | a lista de assuntos e o conteúdo, cada um | sim | `src/telas/Configuracoes.tsx` | À mão (copia a Janela) | tela |
| 25 | Troca de norma ("o que entra e sai da Abertura") | janela | meio da tela | depois de trocar o modelo, quando a Abertura muda | Esc (vale "Manter"); "Aplicar". **Clique fora não fecha** | o fundo | sim | `src/telas/TrocaDeNorma.tsx` | À mão | tela |
| 26 | "Sobre o Apud" | janela | meio da tela, 620 px | o link no rodapé do Painel | Esc; clique fora (pelo clique solto, e não pelo apertar); "Fechar" | por dentro | — | `src/telas/Sobre.tsx` | À mão | tela |
| 27 | "Editar citação" e "Citar" (a janela) | janela | meio da tela | "Mais opções…" na janelinha; "Citar @" na barra; Inserir › Citação | Esc (o texto). **Sem clique fora** | **o fundo; "Salvar citação" fica fora da tela a 900 px** | sim | `src/editor/JanelaDeCitacao.tsx` | À mão (prende o Tab) | tela |
| 28 | Nota de rodapé | janela | meio da tela | Inserir; a barra de cima; "/" | Esc guarda a nota, se houver texto; "Cancelar"; "OK" (o texto) | o fundo | sim | `src/editor/JanelaDaNota.tsx` | À mão (prende o Tab; tem o seu Esc e o seu editor) | tela |
| 29 | Salvar a exportação ("Salvar o documento do Word" e as do PDF e do PDF/A) | janela do Windows | no canto de cima à esquerda da tela, pequena; abre em `Documentos\Apud` | "Salvar…", no Exportar | do sistema | — | sim | `src-tauri/src/lib.rs` | Windows | Windows |
| 30 | "Salvar o Markdown e os arquivos dele" | janela do Windows | — | "Salvar…", no Exportar, com o Markdown | do sistema | — | sim | `src-tauri/src/lib.rs` | Windows | código |
| 31 | "Trazer obras ou PDFs" | janela do Windows | no canto de cima à esquerda da tela; o filtro diz o que aceita | "Trazer…" | do sistema | — | sim | `src-tauri/src/lib.rs` | Windows | Windows |
| 32 | "Levar as obras" | janela do Windows | — | "Levar…" › um formato | do sistema | — | sim | `src-tauri/src/lib.rs` | Windows | código |
| 33 | "Importar um modelo" | janela do Windows | — | "Importar…", na galeria | do sistema | — | — | `src-tauri/src/lib.rs` | Windows | código |
| 34 | "Mandar o modelo" | janela do Windows | — | ⋯ do modelo › "Mandar" | do sistema | — | — | `src-tauri/src/lib.rs` | Windows | código |
| 35 | "Abrir" (de "A partir de um arquivo…") | janela do Windows | chama-se só "Abrir", com o filtro "Arquivos personalizados" | "A partir de um arquivo…" | do sistema | — | — | `src/telas/Painel.tsx`, `src/editor/imagens.ts` (um campo de arquivo da página, e não a janela do sistema que as obras usam) | Windows | Windows |
| 36 | ⚙ de um bloco ("Ajustes: …") | janelinha | junto do bloco, embaixo ou em cima | o ⚙ na margem; Alt+F; o selo "No PDF" | Esc e X (o texto); **com o cursor no texto, o Esc não fecha**; clique fora (o foco não muda); abrir outra janelinha | só o meio; o pé "Mais opções…" fica fixo | tapa o bloco vizinho e, às vezes, o próprio | `src/editor/Ajustes.tsx`, `src/editor/lugar-da-janelinha.ts` | À mão (não prende o Tab nem recebe o foco) | tela, Windows |
| 37 | ⚙ de uma peça da Abertura ("Ajustes: Sumário"…) | janelinha | junto da peça | o ⚙ | Esc; X; clique fora (o foco não muda, ou vai para o fundo da página) | **não** (sem altura máxima) | flutua sobre a folha | `src/telas/AberturaEmBlocos.tsx` | À mão (outro desenho que o ⚙ do texto) | tela |
| 38 | ⚙ de uma peça da capa | janelinha | junto da peça | o ⚙ | Esc (o ⚙); clique fora | por dentro | flutua | `src/telas/FolhaEmFaixas.tsx` (usa a janelinha do ⚙ do texto) | À mão | tela |
| 39 | Janelinha da citação ("Editar citação") | janelinha | embaixo ou em cima da citação | clique ou Enter na citação | Esc descarta (o texto); **clique fora grava** (o texto); OK | por dentro (80% da altura) | **cobre 5 linhas a 1400 px e 14 a 1000 px** | `src/editor/JanelinhaDaCitacao.tsx` | À mão (não prende o Tab) | tela |
| 40 | Janelinha da referência da lista | janelinha | junto da referência | clique, Enter ou F2 | Esc (o texto); clique fora grava (o foco não muda) | por dentro (80%) | flutua | `src/editor/JanelinhaDaReferencia.tsx` | À mão | tela |
| 41 | "Referência da obra" | janelinha | junto do cursor | Inserir › "Referência da obra…" | Esc (o texto); clique fora | por dentro (80%) | flutua | `src/editor/JanelinhaDaObraNoBloco.tsx` | À mão | tela |
| 42 | Marcar no índice | janelinha | junto da seleção | Alt+I; Inserir | Esc; clique fora (o texto) | por dentro (80%) | flutua | `src/editor/JanelinhaDoTermo.tsx` | À mão | tela |
| 43 | Idioma do trecho | janelinha | junto da seleção | Alt+L; Inserir | Esc; clique fora (o texto) | por dentro (80%) | flutua | `src/editor/JanelinhaDoIdioma.tsx` | À mão | tela |
| 44 | "Fonte da obra" | janelinha | junto da barra da figura ou da tabela | o botão da barra | Esc (o texto); clique fora | só a lista de dentro | flutua | `src/editor/FonteDaObra.tsx` | À mão | tela |
| 45 | "Largura das colunas" | janelinha | junto da barra da tabela | o botão da barra | Esc (o texto); clique fora | só a lista de dentro | flutua | `src/editor/LarguraDaTabela.tsx` | À mão | tela |
| 46 | "Cadastrar e citar o DOI" (e o identificador colado) | janelinha | junto do "@" | a linha do DOI no "@" | Esc; clique fora (o texto); "Conferir…" leva à gaveta | por dentro | flutua; passa por cima da coluna de ícones; não acompanha a rolagem | `src/telas/JanelinhaDoColado.tsx` | À mão | tela |
| 47 | Confirmação de apagar uma obra | janelinha | dentro da linha da obra (gaveta e Biblioteca) | ⋯ › "Apagar…" | "Cancelar"; "Apagar a obra". **Esc não fecha;** o foco vai para o fundo da página | — | não | `src/telas/Gaveta.tsx`, `src/telas/BibliotecaDaPessoa.tsx` | À mão | tela |
| 48 | Confirmação de refazer a biblioteca | janelinha | na tela da biblioteca que não abriu | o botão de refazer | os botões | — | não | `src/telas/BibliotecaIndisponivel.tsx` | À mão | código |
| 49 | Seletor do modelo (o selo "ABNT ▾") | menu | cabeçalho do trabalho | clique | Esc; clique fora | por dentro | flutua | `src/telas/TelaDoTrabalho.tsx` | Menu | tela |
| 50 | ⋯ do trabalho (Mover para…, Apagar…) | menu | linha da tabela do Painel | ⋯; Enter; ↓ | Esc (o botão); clique fora | por dentro | — | `src/telas/Painel.tsx` | Menu | tela |
| 51 | ⋯ da pasta (Renomear, Desfazer a pasta…) | menu | o cartão da pasta e o título da pasta aberta | ⋯ | Esc; clique fora | por dentro | — | `src/telas/Painel.tsx` | Menu | tela |
| 52 | ⋯ do modelo (Usar, Editar, Novo a partir deste, Duplicar, Renomear, Mandar, Apagar…) | menu | os cartões da galeria | ⋯ | Esc; clique fora | por dentro | — | `src/telas/Galeria.tsx` | Menu | tela |
| 53 | ⋯ da obra, na gaveta | menu | linha da obra | ⋯ | Esc; clique fora | por dentro | flutua | `src/telas/Gaveta.tsx` | Menu | tela |
| 54 | ⋯ da obra, na Biblioteca (só "Apagar…") | menu | linha da obra | ⋯ (aparece ao passar o mouse) | Esc; clique fora | por dentro | — | `src/telas/BibliotecaDaPessoa.tsx` | Menu | tela |
| 55 | ⋯ da barra da figura e da tabela | menu | na barra de contexto | clique | Esc; clique fora | por dentro | flutua | `src/editor/BarraDaIlustracao.tsx` | Menu | tela |
| 56 | Menus da barra (Arquivo, Editar, Exibir, Inserir, Modelo, Referências) | menu | cabeçalho do trabalho | clique; Tab; setas | Esc (o nome do menu, não o texto); clique fora; Tab | por dentro | flutua | `src/telas/BarraDeMenus.tsx`, `src/telas/menus.ts` | À mão (repete o código do Menu, sem abrir para cima) | tela |
| 57 | Tipo do bloco ("Parágrafo ▾") | menu | barra de cima | clique; Enter; ↓ | Esc (o texto); escolher (o texto); clique fora | **não** (sem altura máxima) | flutua | `src/editor/MenuDoTipo.tsx` | À mão | tela |
| 58 | "Transformar em…" | menu | dentro do ⚙ | o botão | Esc (o botão); escolher (o texto) | não | dentro do ⚙ | `src/editor/MenuDoTipo.tsx` | À mão | tela |
| 59 | Barra "/" (inserir um bloco) | menu | no cursor | "/" no começo da linha | Esc; Enter ou Tab escolhe (o foco não sai do texto) | por dentro (até 340 px) | flutua; sem conta para não passar da tela | `src/editor/extensoes.ts`, `src/editor/Editor.tsx` | À mão | tela |
| 60 | Lista do "@" ("Citar uma obra") e do ";" ("Acrescentar outra obra") | menu | embaixo do cursor, ou em cima se não couber | "@"; ";" depois de uma citação | Esc; Enter; Tab (o foco não sai do texto) | por dentro (até 380 px) | **cobre o texto à direita e embaixo** | `src/editor/Editor.tsx`, `src/editor/arroba.ts` | À mão | tela |
| 61 | Lista do "#" (referência cruzada) | menu | no cursor | "#"; Inserir | como a do "@" | por dentro | cobre | `src/editor/Editor.tsx` | À mão | tela |
| 62 | "Adicionar à abertura" | menu | embaixo do botão | o botão; Modelo › "Adicionar à abertura…" | Esc (o botão); clique fora; escolher (o primeiro campo da peça). O Tab não fecha | **não** (passa da tela a 900 px) | flutua sobre a folha | `src/telas/AberturaEmBlocos.tsx` | À mão (sem abrir para cima) | tela |
| 63 | "+ Peça" da capa ("Pôr uma peça…") | menu | embaixo do botão | o botão | Esc (o botão); clique fora | por dentro (até 320 px) | flutua | `src/telas/FolhaEmFaixas.tsx` | À mão | tela |
| 64 | "Levar…" (os formatos) | menu | sob o botão | "Levar…" | o botão de novo; Esc só com o foco no botão. **Clique fora não fecha; sem setas** | não | — | `src/telas/LevarObras.tsx` | À mão | tela |
| 65 | ⋯ da janelinha da citação | menu | dentro da janelinha | "⋯" | com a janelinha | não | dentro da janelinha | `src/editor/JanelinhaDaCitacao.tsx` | À mão | código |
| 66 | Barra de cima (desfazer, tipo do bloco, o selo "No PDF: …", negrito, listas, citar, tabela, figura, nota, quebra) | barra | embaixo do cabeçalho | sempre à vista | — | — | não | `src/telas/TelaDoTrabalho.tsx`, `src/editor/Ajustes.tsx` | À mão | tela |
| 67 | Barra da tabela e do quadro | barra | faixa no alto da área do texto | o cursor na tabela | a seleção sai da tabela (não o foco) | não | **tapa o alto da Estrutura e do texto** | `src/editor/BarrasDoBloco.tsx` | À mão | tela |
| 68 | Barra da figura | barra | a mesma faixa | a figura selecionada | a seleção sai | não | tapa o alto | `src/editor/BarraDaIlustracao.tsx` | À mão | código |
| 69 | Barra da página em branco | barra | a mesma faixa | a página em branco selecionada | a seleção sai. **Com o cursor na Abertura, fica** | não | **tapa o "Adicionar à abertura"** | `src/editor/BarraDaPaginaEmBranco.tsx` | À mão | tela |
| 70 | Barra do índice | barra | a mesma faixa | o cursor no índice | a seleção sai | não | tapa o alto | `src/editor/BarraDoIndice.tsx` | À mão | código |
| 71 | Coluna de ícones | barra | borda da direita | sempre à vista | — | — | não | `src/telas/ColunaDeIcones.tsx` | À mão | tela |
| 72 | Barra de status (as palavras e o "Salvo") | barra | pé da tela | sempre à vista | — | — | não | `src/telas/BarraDeStatus.tsx` | À mão | tela |
| 73 | Estrutura | coluna | esquerda | Alt+E; Exibir | o botão de esconder | por dentro | empurra o texto | `src/editor/Editor.tsx` | À mão | tela |
| 74 | Prévia | coluna | direita | Alt+P; Exibir; a coluna de ícones | só "Fechar". **Esc não fecha** (o fundo da página) | por dentro | **empurra e muda a largura do texto** | `src/telas/Previa.tsx` | À mão | tela, Windows |
| 75 | Gaveta "Referências" (abas "Neste trabalho" e "Biblioteca") | coluna | direita, 440 px | Alt+R; Exibir; Referências › "Abrir a lista"; o ícone; "Cadastrar uma obra…" (o foco fica no texto) | "Fechar"; Alt+R. **Esc não fecha** (o fundo da página) | a gaveta inteira | **empurra e muda a largura do texto** | `src/telas/Gaveta.tsx`, `src/telas/BibliotecaNaGaveta.tsx` | À mão | tela |
| 76 | Painel "Opções do bloco" | coluna | direita, 440 px | Alt+O; Exibir; "Mais opções…" no ⚙; o ícone (o foco fica no texto) | X; Alt+O. **Esc não fecha** | o painel inteiro | empurra o texto | `src/editor/PainelCompleto.tsx` | À mão | tela |
| 77 | Cartão da citação | cartão | junto da citação | o mouse parado 450 ms. **Só para o mouse** | sair com o mouse; rolar; clicar; digitar | não | flutua | `src/editor/cartao-da-citacao.ts` | À mão | tela |
| 78 | Cartões das pastas e "Nova pasta" | cartão | acima da tabela do Painel | — | — | — | — | `src/telas/Painel.tsx` | À mão | tela |
| 79 | Cartões dos modelos | cartão | a galeria (aba Modelos) | — | — | — | — | `src/telas/Galeria.tsx` | À mão | tela |
| 80 | Faixa "O modelo … mudou" | aviso | embaixo do cabeçalho | sozinha, ao abrir um trabalho antigo | só com a decisão; fica | — | **empurra o texto** | `src/telas/TelaDoTrabalho.tsx` | À mão | Windows |
| 81 | Faixa "N obras deste trabalho mudaram na biblioteca" | aviso | embaixo do cabeçalho | sozinha, ao abrir o trabalho | só com a decisão | — | empurra o texto | `src/telas/TelaDoTrabalho.tsx` | À mão | tela |
| 82 | Faixa "… salvo em …", com "Abrir o documento" (no programa) e "Fechar aviso" | aviso | embaixo do cabeçalho | depois de exportar | "Fechar aviso"; a próxima exportação a troca | — | empurra o texto; soma com a 80 | `src/telas/TelaDoTrabalho.tsx` | À mão | tela, Windows |
| 83 | Faixas do editor (o colar, a imagem, as listas que faltam) | aviso | em cima do texto | um acontecimento | "Fechar" | — | empurra o texto (a do colar, 53 px) | `src/editor/Editor.tsx` | À mão | tela |
| 84 | Faixa de erro (no trabalho e no Painel) | aviso | embaixo do cabeçalho; no alto da lista | um erro | o botão | — | empurra | `src/telas/TelaDoTrabalho.tsx`, `src/telas/Painel.tsx` | À mão | tela |
| 85 | Aviso do pé da tela (um Alt+I que não deu, uma marca de idioma) | aviso | pé da tela | um acontecimento | X ou 6 segundos | — | flutua | `src/editor/Editor.tsx`, `src/editor/MarcaDoIdioma.tsx` | À mão | tela |
| 86 | Aviso das exceções, com "Desfazer (Ctrl+Z)" | aviso | junto do bloco | trocar o tipo de um bloco com exceções | X; continuar escrevendo; o bloco sair da vista | — | pode tapar | `src/editor/AvisoDasExcecoes.tsx` | À mão | tela |
| 87 | Aviso de "fora da norma", dentro da peça | aviso | no fim do ⚙; embaixo da linha, no painel e na janela | ao escolher um valor fora do modelo | ao voltar ao do modelo | com a peça (**no ⚙, fica fora da vista**) | — | `src/editor/Ajustes.tsx`, `src/editor/PainelCompleto.tsx` | À mão | tela |
| 88 | Dica "Tab transforma em citação" | aviso | no cursor | escrever "(Silva, 2019)" | Esc; Tab | não | flutua | `src/editor/Editor.tsx` | À mão | tela |
| 89 | Busca de obra (DOI, ISBN, endereço, título) e "E-mail para o Crossref" | no lugar | no alto da gaveta e da Biblioteca | sempre à vista | "Voltar", nos resultados | com a coluna | não | `src/telas/BuscaDeObra.tsx` | À mão | tela |
| 90 | Formulário da obra | no lugar | no lugar do conteúdo da gaveta ou da Biblioteca | "Adicionar à mão"; "Editar"; "Cadastrar uma obra…" no "@" | "Cancelar"; "Salvar obra" (volta ao começo da lista). Esc não fecha | com a coluna ou a página | não | `src/telas/FormularioDeReferencia.tsx` | À mão | tela |
| 91 | "Trazer obras" e "Trazer PDFs" | no lugar | no lugar do conteúdo | "Trazer…"; soltar arquivos | "Cancelar"; "Trazer N obras"; "Pronto" | com a página | não | `src/telas/TrazerObras.tsx`, `src/telas/TrazerPdfs.tsx` | À mão | tela |
| 92 | Lista de referências no texto | no lugar | no fim do texto | — | — | com o texto | — | `src/telas/ListaDeReferenciasNoTexto.tsx` | À mão | tela |
| 93 | Linha do título repetido | no lugar | no começo do texto | — | Delete; "Repetir aqui" | — | — | `src/telas/LinhaDoTituloRepetido.tsx` | À mão | tela |
| 94 | Campos da capa e da folha de rosto (as faixas TOPO, MEIO e PÉ) | no lugar | na folha | clique na peça | Esc; Enter | com o texto | — | `src/telas/FolhaEmFaixas.tsx` | À mão | tela |
| 95 | Errata (a referência e a tabela de correções) | no lugar | na Abertura | "Adicionar à abertura" › Errata | — | **não** (corta a 1000 px) | — | `src/telas/AberturaEmBlocos.tsx`, `src/telas/TabelaDaAbertura.tsx` | À mão | tela |
| 96 | Painel inicial (abas Trabalhos, Modelos e Biblioteca) | tela | ao abrir o Apud; "Voltar para o início" | — | — | a página | — | `src/telas/Painel.tsx` | À mão | tela |
| 97 | Biblioteca da pessoa | tela | aba do Painel | a aba | — | a página | — | `src/telas/BibliotecaDaPessoa.tsx` | À mão | tela |
| 98 | Assistente "Novo trabalho" (3 passos) | tela | no lugar do Painel | "Novo trabalho"; depois do resumo de um arquivo | "Cancelar"; "Criar" (o fundo da página) | a página (o passo 2 abre na rolagem do passo 1) | — | `src/telas/Assistente.tsx` | À mão | tela, Windows |
| 99 | Editor de modelo | tela | tela inteira | galeria › "Editar o modelo"; "Criar e editar"; "Salvar como modelo…" | "Voltar" (pergunta "Sair sem salvar?") | a página | — | `src/telas/EditorDeModelo.tsx` | À mão | tela |
| 100 | Modo foco | tela | a tela do trabalho, sem as colunas | Alt+M; Exibir. **Sem botão** | Esc; Alt+M | — | o texto pula 84 px ao entrar | `src/telas/exibicao.ts`, `src/App.css` | À mão | tela |

**O que não é peça, mas mora nas mesmas tabelas das partes:** as preferências do programa não têm janela (são itens do menu Arquivo e o seletor de tema do Painel, `src/telas/menus.ts` e `src/telas/Painel.tsx`).

## A conta

**Quantas peças de cada tipo** (100 linhas):

| Tipo | Peças | Sobre a Janela | Sobre o Menu | Do Windows | À mão |
| --- | --- | --- | --- | --- | --- |
| Janela | 28 | 23 | — | — | 5 |
| Janela do Windows | 7 | — | — | 7 | — |
| Janelinha | 13 | — | — | — | 13 |
| Menu | 17 | — | 7 | — | 10 |
| Barra | 7 | — | — | — | 7 |
| Coluna | 4 | — | — | — | 4 |
| Cartão | 3 | — | — | — | 3 |
| Aviso | 9 | — | — | — | 9 |
| No lugar | 7 | — | — | — | 7 |
| Tela | 5 | — | — | — | 5 |
| **Total** | **100** | **23** | **7** | **7** | **63** |

- **30 das 100 peças usam uma peça comum** (23 a `Janela`, 7 o `MenuSuspenso`); 7 são do Windows; **63 são feitas à mão.**
- **Tirando as telas, as janelas do Windows e o que fica no lugar,** sobram 81 peças que abrem e fecham: 30 sobre uma peça comum e 51 à mão.
- **As peças comuns só existem para dois tipos:** a janela e o menu. Não há peça comum de janelinha, de barra de contexto, de coluna, de cartão, de aviso nem de confirmação.
- **Das 13 janelinhas, nenhuma usa uma peça comum.** Cinco (a da citação, a da referência, a da obra, a do termo e a do idioma) calculam o lugar com a mesma ajuda (`src/editor/seguir.ts` e `src/editor/posicao.ts`), mas cada uma repete a conta de "cabe embaixo, em cima ou encolhe"; o ⚙ do bloco usa outra (`src/editor/lugar-da-janelinha.ts`); a barra "/" não tem conta nenhuma.
- **Das 28 janelas, 5 não usam a `Janela`,** e são das mais usadas: as Configurações, a citação, a nota, a troca de norma e o Sobre.
- **Dos 17 menus, 10 não usam o `MenuSuspenso`;** a barra de menus repete o código dele.

**Os jeitos de abrir** (7):
1. um botão ou um item de menu;
2. um atalho de teclado (Alt+F, Alt+O, Alt+R, Alt+P, Alt+E, Alt+X, Alt+M, Alt+I, Alt+L, Ctrl+,);
3. um caractere digitado no texto ("/", "@", ";", "#");
4. o cursor ou a seleção num bloco (as barras de contexto);
5. o mouse parado (o cartão da citação);
6. sozinha, depois de um acontecimento (as faixas, os avisos, a troca de norma);
7. clique, Enter ou F2 na própria coisa (a citação, a referência, o campo da capa).

Nos jeitos 2 e 3, o foco fica no texto; no 1, vai para a peça só quando ela é uma janela ou um menu.

**Os jeitos de fechar** (12):
1. Esc, clique fora e um botão (a `Janela`: 23 peças);
2. Esc e um botão, **sem** clique fora (as Configurações, a troca de norma, a janela da citação);
3. Esc que **guarda** o que se escreveu (a janela da nota);
4. Esc descarta e clique fora **grava** (a janelinha da citação e a da referência);
5. Esc e clique fora só fecham (o ⚙ e as outras janelinhas), com a exceção do Esc que não funciona com o cursor no texto (o ⚙ aberto por Alt+F);
6. Esc, clique fora e as setas, com o foco de volta ao botão (o `MenuSuspenso`: 7 peças);
7. o botão de novo, e Esc só com o foco no botão (o menu "Levar…");
8. só um botão ou o mesmo atalho, **sem** Esc (a gaveta, o painel, a Prévia, a Estrutura, o formulário da obra, a confirmação de apagar uma obra);
9. só com uma decisão (as faixas "o modelo mudou" e "as obras mudaram");
10. sozinha, com o tempo (o aviso do pé da tela, em 6 segundos) ou quando se continua a escrever (o aviso das exceções, o cartão);
11. quando a seleção sai do bloco (as barras de contexto; o foco não conta);
12. pelo clique solto fora da janela (o Sobre).

**Para onde vai o foco depois de fechar** (4): o texto; o botão que abriu; o fundo da página (o foco se perde); ou fica onde estava.

**Os jeitos de rolar** (7):
1. o fundo escuro rola e leva a janela junto, sem altura máxima (a `Janela` e a janela da citação);
2. a caixa tem altura máxima e rola por dentro, cada uma com o seu limite (90% e 92% da altura nas janelas; 80% nas janelinhas; 320, 340 e 380 px nas listas);
3. só o meio rola, com o pé fixo (o ⚙ do bloco);
4. duas áreas rolam, cada uma por si (as Configurações);
5. a coluna inteira rola (a gaveta, o painel, a Prévia, a Estrutura);
6. não rola e passa da tela quando é longa (o "Adicionar à abertura", o ⚙ das peças da Abertura, o tipo do bloco);
7. a página da tela rola (o Painel, o assistente, o Editor de modelo).

**O que tapa ou mexe no texto:** as 28 janelas tapam tudo; as janelinhas e as listas do cursor cobrem as linhas vizinhas (a da citação, até 14 linhas a 1000 px); as quatro barras de contexto tapam o alto da Estrutura e do texto; as quatro colunas empurram o texto e mudam a largura dele; e as cinco faixas empurram o texto para baixo.

**O botão X:** a `Janela` não tem (fecha por "Cancelar" ou "Fechar"); o ⚙, o painel e os avisos têm.

## De onde veio cada linha

- **Da R2a (seção 9):** as peças de começar, escrever, citar e montar a Abertura. A R2a contou 46 linhas; aqui, as barras de contexto viraram quatro linhas, e as linhas que juntavam duas peças foram separadas.
- **Da R2b (seção 5):** as peças de configurar, trazer e levar obras, exportar e organizar. As que as duas partes listaram (o ⚙, o painel, a gaveta, o seletor do modelo, o aviso das exceções, as peças da Abertura, a barra de menus, os ⋯ do Painel) estão uma vez só.
- **Da passada no Windows:** as linhas 29, 31 e 35, e o que as linhas com "Windows" dizem a mais.
- **Só do código, nesta parte** (marcadas com "código"): as janelas que as duas partes não abriram mas que o código mostra, achadas procurando onde a `Janela`, o `MenuSuspenso` e as janelas do sistema são usados (`src/telas/`, `src/editor/` e `src-tauri/src/lib.rs`). Para essas, o comportamento escrito é o da base; a etapa 5 confere na tela.
