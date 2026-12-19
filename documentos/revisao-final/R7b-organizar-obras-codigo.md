# R7b: a revisão final de começar e organizar, das obras e do código comum

Feita em 19/12/2026 (Opus 5.5), sobre o `main` do PR #236 (o fecho da etapa 6). **Nenhuma linha de código mudou.** Rodou junto com a R7a (a escrita), em outra sessão; a R7c junta as duas listas.

**Como foi olhado.** A prévia do navegador (`npm run dev`) num Chromium de verdade, guiado pelo Playwright, que clica, digita, aperta teclas e tira fotos; o axe-core (um programa que confere a acessibilidade da página) e a árvore de acessibilidade (o que o leitor de tela ouve) em cada tela e janela aberta. Nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido. O Playwright e o axe-core ficaram numa pasta temporária, fora do projeto. Os trabalhos usados são só os de teste: o "Trabalho de teste do Apud" (`npm run trabalho-de-teste`), os três de `testes/artigos/`, dois de `testes/exemplos/`, os `.docx` de `testes/docx/` e um `.ris` de três obras inventadas. As fotos citadas estão em `documentos/revisao-final/fotos/R7b/`.

**Medido por programa, sem achado:** a moldura não rola e nenhuma área rola de lado nas telas Trabalhos, Modelos e Biblioteca (1000 px, com e sem movimento reduzido); a área de clique de 24 × 24 px (`scripts/medir-areas-de-clique.mjs`: "Tudo com 24 × 24 px ou mais", nenhum "coberto" nas telas desta parte); nenhum erro no console em nenhuma das cenas; nenhuma cor solta (`#…`, `rgb(…)`) nos CSS fora do `tema.css` nem nos `.tsx`.

## Quanto pesa cada problema
- **Alto:** impede a tarefa ou perde dados.
- **Médio:** atrapalha uma tarefa comum.
- **Baixo:** acabamento.

**A conta:** 0 altos, 7 médios e 15 baixos. Nenhum caminho desta metade perde nem corrompe um arquivo.

## Os problemas, por caminho

### 1. A tela Trabalhos

**1.1 Na lista, o nome comprido some embaixo da etiqueta da pasta, sem "…"** (baixo)
- **Onde:** Trabalhos › "Ver em lista"; `src/estilo/trabalhos.css`, `.tt-linha__marcas` (as marcas ficam na mesma célula do nome, por cima dele).
- **Por quê:** o nome tem o "…", mas ele fica atrás da etiqueta; a letra encosta na etiqueta ("…na aten|Revista"). Acabamento (ficha, seção 5: o texto que não cabe acaba em "…").
- **Onde mais:** só com etiqueta de pasta ou marca (cadeado, "Modelo mudou"), nos dois temas e nas duas larguras.
- **Foto:** `trabalhos-lista-nome-cortado-sob-a-pasta-escuro-1000.png`.
- **Caminho provável:** o nome perde a largura das marcas (as marcas numa coluna própria).

**1.2 "Travar as obras" pelo ⋯ do trabalho avisa sem "Desfazer"** (baixo)
- **Onde:** Trabalhos › ⋯ › "Travar as obras"; `src/telas/trabalhos/TelaTrabalhos.tsx:280`.
- **Por quê:** a decisão da R3c (seção 3.3 de `reforma-decisoes-ux.md`) diz "Travar não tem perda: não pergunta, e tem 'Desfazer'". O mesmo travar, pelo cadeado da coluna Referências, traz o "Desfazer".
- **Foto:** `trabalhos-travar-sem-desfazer-claro-1400.png`.

**1.3 O nome do cartão para o leitor de tela não diz "obras travadas"** (baixo)
- **Onde:** `TelaTrabalhos.tsx:715`. O cartão mostra o cadeado, mas o nome lido é "Trabalho de teste do Apud, editado 24/11/2026". "O modelo mudou" e "não abre" entram no nome; o cadeado não.

**1.4 A ordem de "Novo trabalho" e "Importar…" troca entre o alto e o vazio** (baixo)
- **Onde:** no alto da tela, "Importar…" à esquerda e "Novo trabalho" (o principal) à direita; no vazio ("Nenhum trabalho ainda"), "Novo trabalho" à esquerda e "Importar…" à direita.
- **Por quê:** a mesma dupla de ações em duas ordens (regra 5, um só comportamento; ficha, "Botão").
- **Foto:** `trabalhos-vazio-novo-trabalho-a-esquerda-claro-1400.png`.

**1.5 Dentro de uma pasta, a aba "Trabalhos" do alto não sai da pasta** (baixo, a conferir com o Francisco)
- **Onde:** Trabalhos › uma pasta › a aba "Trabalhos" da barra do alto (ou ir à Biblioteca e voltar): a tela continua na pasta. Saem dela a colmeia e o caminho "Trabalhos ›".
- **Por quê:** quem espera da aba "a tela Trabalhos inteira" não sai. Pode ser de propósito (a aba lembra onde estava); fica a pergunta.

**1.6 O nome dos cartões para o leitor de tela não começa pelo que está escrito** (baixo)
- **Onde:** os cartões das pastas e dos trabalhos (o axe acusa `label-content-name-mismatch`, WCAG 2.5.3, em 9 cartões). O cartão mostra "Rascunhos · Nenhum trabalho", e o nome é "Pasta Rascunhos, nenhum trabalho".
- **Por quê:** quem usa comando de voz ("clicar em Rascunhos") ainda acerta, porque o nome contém a palavra; o axe pede o texto visível inteiro dentro do nome.

**A conta da T8** (organizar: criar uma pasta, pôr dois trabalhos, renomear, apagar a pasta, achar o último aberto, fazer um modelo): 16 passos, como no esboço (Nova pasta 3; Selecionar, dois cliques e arrastar 4; ⋯ › Renomear… › nome › Enter 4; ⋯ › Apagar a pasta… › Apagar 3; o último é o primeiro cartão 0; Modelos › Novo modelo 2). "Abrir o trabalho de ontem que está numa pasta": 1 passo. "Apagar e desfazer": 2 + 1.

### 2. Começar

**2.1 Ao criar um trabalho com seções, o cursor fica no começo do primeiro título: o que se digita entra no título** (médio)
- **Onde:** Novo trabalho › Artigo (ou TCC, ou qualquer tipo com seções) › título › Enter. O cursor fica antes de "Introdução"; digitar "Primeira frase." dá o título "Primeira frase.Introdução". O mesmo depois de Importar um `.docx`.
- **Por quê:** a regra 9 ("o caminho acompanha quem escreve") e a decisão da R3e: "O trabalho abre com as seções como títulos e o cursor na primeira linha". O trabalho já tem um parágrafo vazio depois de cada título, mas o cursor vai para o começo do documento: `src/editor/Editor.tsx:366`, `editor.commands.focus("start")`.
- **Onde mais:** ao abrir qualquer trabalho (o Apud não guarda onde a pessoa parou; o comentário do código diz isso); a R7a cobre o abrir.
- **Foto:** `comecar-o-texto-digitado-entra-no-titulo-claro-1400.png`.
- **Caminho provável:** num trabalho novo, o cursor vai para o primeiro parágrafo de texto, e não para o começo do documento.

**2.2 Um Artigo, uma Resenha ou um Fichamento na ABNT nascem sem título e sem autor no texto e no PDF** (médio)
- **Onde:** Novo trabalho › Artigo › título "Prova Artigo" › autor "Maria da Silva" › Enter. A Abertura diz "nada antes do texto", e a Prévia (e o PDF) começa direto em "1 INTRODUÇÃO". O título e o autor ficam só nos Dados. A folha da própria janela "Novo trabalho" mostra o título no alto da página, e o PDF não o tem.
- **Por quê:** a NBR 6022 pede o título e a autoria no começo do artigo. Em `src/documento/tipos-de-trabalho.ts`, o artigo liga sozinho só a página de título (`DE_ARTIGO = ["paginaDeTitulo"]`), que é peça da APA; na ABNT, nada entra. A pessoa precisa achar "+ Adicionar" › Título e Autoria; quem não sabe entrega o PDF sem título.
- **Onde mais:** os três tipos "como o artigo" (Artigo, Resenha, Fichamento). Na APA, a página de título entra (não conferido no PDF aqui). "Página em branco" fica sem nada, por decisão (R3g-4).
- **Foto:** `comecar-artigo-abnt-sem-titulo-nem-autor-na-previa-claro-1400.png`.
- **Caminho provável:** o tipo de artigo liga também as peças de título e de autoria do modelo; ou a folha da janela deixa de prometer o título.

**A conta da T1a** (um artigo em ABNT até a primeira frase): 6 passos contra 4 no esboço. Ctrl+N › o Tipo (abrir a lista e escolher: 2, porque o tipo virou uma lista que abre, R4c) › o título › Enter › ↓ (sair do título, por causa do 2.1). Pelo teclado, sem trocar de mão. **T1b** (um trabalho de um `.docx`): Importar… › o arquivo › Abrir › Enter, 4 passos, como no esboço (a janela "Salvar como" do Windows não foi vista daqui).

**Funciona:** o foco começa no título; "+ Autor" leva o cursor ao campo novo; o Tab fica preso na janela e dá a volta; Esc fecha; Enter em qualquer campo cria; só o título é obrigatório.

### 3. Importar e Exportar

**3.1 "Exportar obras" ainda explica cada formato numa frase** (baixo)
- **Onde:** Biblioteca (e a coluna Referências) › Exportar…; cada formato tem uma frase embaixo ("Não perde nada: serve para o Zotero e outros programas de referências.").
- **Por quê:** a regra 8 e a R3e ("Saem as frases de cada formato… É a mesma peça da janela 'Exportar obras'"). A janela Exportar do trabalho tirou as frases (só o PDF/A tem o "?"); a das obras não.
- **Foto:** `obras-exportar-obras-com-frases-claro-1400.png`.

**3.2 No Markdown, a escolha "Imagens" só aparece quando o trabalho tem imagem** (baixo, a conferir)
- **Onde:** Exportar › Markdown, num trabalho sem figura: só "Citações" e "Sai simplificado (1)". A R3e dizia "'Citações' e 'Imagens' aparecem sempre". O código (`JanelaDeExportar.tsx:34`) mostra a escolha só quando algo vai junto: pode ser uma decisão da R6g não registrada.

**A conta da T7** (PDF e Word, e achar os dois): Alt+X › Enter › Salvar (Windows) 3; Alt+X › Word (↓ ↓) › Enter › Salvar 5; Alt+X › "Mostrar na pasta" 2: perto de 10 passos contra 6 do esboço. A diferença é a janela "Salvar como" em toda exportação, **escolha do Francisco** (pendência 26, 17/12/2026); não é problema.

**Funciona:** a janela abre com o foco no formato; o último arquivo de cada formato aparece embaixo dele ("zotero.pdf · hoje, 14:33"); o PDF, o Word e o Markdown saíram (o PDF tem 2 páginas, sem página em branco no começo); o aviso "PDF salvo" não fica atrás do véu; "Exportar…" pelo ⋯ do trabalho exporta sem abrir o trabalho.

**O erro do arquivo aberto no Word:** não visto daqui (só no Windows). Lido no código: o erro 32 do Windows (o arquivo preso por outro programa) e a recusa de permissão viram "Não consegui salvar o Word: ele está aberto no Word. Feche-o lá e tente de novo." (`src/exportar/erro.ts`, `src-tauri/arquivos/src/lib.rs:1037`); a troca do arquivo tenta 6 vezes antes de desistir, e o arquivo temporário é apagado quando falha. No Markdown com imagens, as imagens são gravadas antes do `.md`: se o `.md` estiver aberto, as imagens já foram trocadas (sem perda: são cópias das do trabalho).

### 4. As Preferências e a tela Modelos

**4.1 A janela põe o foco num botão que o Tab não visita: nas Preferências, o foco começa em "Sistema", e o Tab seguinte pula para o fim** (médio)
- **Onde:** Preferências (o ícone do canto), com o tema Claro ou Escuro escolhido. O foco começa em "Sistema" (não escolhido, fora da ordem do Tab); o Tab seguinte vai para o ✕ "Fechar" do alto, e só depois para o tema escolhido. A peça `Janela` (`src/pecas/Janela.tsx:48`) procura o primeiro botão do miolo com `SELETOR_DE_FOCO` (`src/pecas/foco.ts:3`), que aceita um botão com `tabindex="-1"`.
- **Por quê:** a regra 9 (pelo teclado) e a ficha (seção 5, "Regras de todas as peças"); num grupo de escolha, o foco entra pelo escolhido.
- **Onde mais:** toda janela cuja primeira coisa é uma escolha com o escolhido fora do primeiro lugar. "Exportar" escapa porque usa `focoInicial`.
- **Caminho provável:** o primeiro foco da janela segue a mesma lista do Tab (`paradas`).

**4.2 "Fechar" é o botão azul (principal) nas Preferências, e no "Sobre o Apud" deixou de ser** (baixo)
- **Onde:** Preferências, no pé. No polimento da R6m-2 (item 4.3), o Francisco aprovou: numa janela só de leitura, "Fechar" não é o botão principal.
- **Foto:** `preferencias-fechar-azul-escuro-1000.png`.

**Trocar a pasta dos trabalhos:** não visto daqui. Na prévia do navegador a linha "Pasta dos trabalhos" diz "A memória do navegador (prévia)" e não tem "Trocar…" nem "Mostrar na pasta" (só existem no programa). Lido: a troca copia, confere e só depois apaga (R6h, com testes em Rust); a janela da espera não fecha no meio (`semFechar`). Fica para o roteiro do Francisco, numa pasta de teste.

**A tela Modelos:** sem achado. A lista com "Seus modelos" e "Do Apud", as colunas, "4 trabalhos" que abre a lista dos nomes, o ⋯ de um modelo do Apud ("Novo trabalho com este modelo", "Novo modelo a partir deste…") e o vazio de "Seus modelos". **Visto de passagem (é da R7a):** o Editor de modelo aberto por "Novo modelo a partir deste…" mostra "Em branco › ABNT › este modelo", e a R3e dizia que o "Em branco" de quem partiu da ABNT sai; e o índice "Regras do modelo" tem um botão sem nome logo depois de "Página e margens" (a árvore de acessibilidade mostra só "button").

### 5. As obras por dentro

**5.1 Uma obra apagada da Biblioteca volta para ela quando se abre um trabalho antigo que a usa** (médio)
- **Onde:** Biblioteca › ⋯ de "Avaliação psicológica" (usada em 3 trabalhos) › Apagar da biblioteca… A janela diz "…usam esta obra e ficam com uma cópia, só em cada um". Depois, abrir o "Trabalho de teste do Apud" e voltar à Biblioteca: a obra está lá de novo, como obra nova.
- **Por quê:** a regra 1 (o que se apaga, se apaga) e a decisão da R3c ("Apagar uma obra em uso… Os trabalhos ficam com a cópia, marcada 'só neste trabalho'"). O trabalho que ainda não foi aberto (nem salvo) desde que a Biblioteca leu as obras dele não tem a ligação gravada: ao abrir, ele se liga "pela origem" (`ligarAoAbrir`, `src/biblioteca/biblioteca.ts`), e a origem saiu junto com a obra; `apagarDaBiblioteca` (linha 720) só lembra o código, e a obra "entra na biblioteca como obra nova". O comentário dessa função diz "ela não volta para a biblioteca ao abrir"; ele também diz "hoje, só a obra que nenhum trabalho da pasta usa", que deixou de valer na R6j.
- **Onde mais:** os trabalhos de antes da R3g-2 (15/12/2026) que a pessoa ainda não abriu, e o trabalho de teste. **Juntar não tem o problema** (conferido: juntar as duas "Lei nº 10.216" e abrir os três trabalhos que as usavam deixa uma só).
- **Não perde dados:** o contrário; a obra que a pessoa tirou volta, e o "Pôr na biblioteca" nunca aparece.
- **Caminho provável:** apagar lembra também as origens da obra, como lembra o código.

**5.2 Na coluna Referências, a 1000 px, "Importar…" e "Exportar…" ficam sem nome para o leitor de tela** (médio)
- **Onde:** dentro de um trabalho, Alt+R, a 1000 px (abaixo de 1100 px de janela). Os dois viram só o ícone, e a árvore de acessibilidade mostra "button" sem nome; o axe acusa `button-name`, "crítico".
- **Por quê:** a ficha (seção 5): "Todo botão de ícone tem nome para o mouse e para o leitor de tela". A regra que esconde o nome (`src/estilo/obras.css:1311`) esconde também do leitor de tela; o comentário dela conta com o `title` de cada botão, e a R6n-2 trocou o `title` pelo `data-dica`, que não é nome.
- **Onde mais:** só aqui (o "Selecionar" da mesma coluna esconde o nome do mesmo jeito, mas tem `aria-label`).
- **Foto:** `obras-gaveta-importar-exportar-sem-nome-escuro-1000.png`.

**5.3 Na coluna Referências, "Editar" deixa o foco no corpo da página, e o Esc não fecha o formulário** (médio)
- **Onde:** Alt+R › uma obra › Editar (pelo teclado ou pelo mouse). O botão some, e o foco vai para o corpo da página; o Tab seguinte vai ao tipo da obra. Com o foco dentro do formulário, o Esc não fecha (duas vezes; o formulário continua aberto). Na Biblioteca, "Editar" abre a janela com o foco no tipo, e o Esc fecha e devolve o foco a "Editar": lá funciona.
- **Por quê:** a pendência 4 do grupo R2d ("o foco cai no corpo da página"), dada como resolvida no desenho (R3a e R3c: "ao fechar uma peça, o foco volta para onde estava"); a regra 9 e a ficha ("Esc fecha a peça da frente").
- **Onde mais:** "Nova obra" na coluna (não conferido).

**5.4 Alt+R põe o foco no cadeado "Travar as obras deste trabalho"** (médio)
- **Onde:** dentro de um trabalho, Alt+R. O foco vai para o primeiro botão da coluna, que é o cadeado; Enter ou Espaço travam o trabalho inteiro, e escrever não busca nada.
- **Por quê:** a regra 9 (a tarefa comum é abrir a coluna para buscar uma obra); a ficha diz "Abrir leva o foco para ela", e o lugar esperado é a busca ("Buscar obra, ou colar DOI, ISBN ou endereço"). Travar tem "Desfazer", então não perde nada.

**5.5 O número de obras não muda com o filtro** (baixo)
- **Onde:** Biblioteca › "Trabalho: todos" › Repetidas: a lista mostra 48 obras, e o título continua "133 obras".
- **Foto:** `obras-repetidas-ainda-diz-133-claro-1400.png`.

**5.6 Na coluna Referências, a etiqueta "faltam dados" fica fora da caixa da obra** (baixo)
- **Onde:** Alt+R › Selecionar. O fundo da obra escolhida não cobre a etiqueta, que parece solta entre duas obras.
- **Foto:** `obras-gaveta-importar-exportar-sem-nome-escuro-1000.png` (a mesma do 5.2).

**5.7 Os ícones dos tipos de obra são de outro desenho** (baixo; é a pendência 14)
- O ícone do tipo no formulário ("Livro") é do conjunto Tabler, e o resto do app é Iconoir. Incomoda pouco: pode esperar o aval dos ícones novos.

**A conta da T6** (trazer e levar obras): perto de 20 passos, como no esboço. Importar 4 (Importar… › o arquivo › Abrir › "Importar 3 obras"); editar na Biblioteca 4 (a obra › Editar › o campo › Salvar; o esboço contava 3); levar as obras de um trabalho a outro 6 (o filtro do trabalho 2, Selecionar, Selecionar todas, "Adicionar a um trabalho ▾" e o trabalho 2); apagar uma sem uso 3; apagar uma em uso 3.

**Funciona (não desfazer nas correções):** Juntar (a janela mostra só o que difere, "Como fica", o foco em Cancelar, "Juntar" em vermelho e "Os 4 trabalhos passam a usar esta obra. Não dá para desfazer."); apagar uma obra em uso pergunta, diz quais trabalhos a usam e começa em Cancelar; Importar obras com a caixa que marca todas, o volume ("· v. 3") e "Conferir ›"; colar de um trabalho em outro leva a citação ligada (as citações chegam azuis, e nada duplica); travar pelo cadeado da coluna põe a marca "Obras travadas" no cabeçalho, o cadeado em cada obra e o aviso com "Desfazer"; a Biblioteca abre a obra no lugar, com a referência e "Editar".

### 6. O código comum

**6.1 Código sem uso que a reforma deixou** (baixo)
- `src/telas/LinhaDeCampo.tsx` (R6m-1): ninguém a usa.
- `src/editor/escrever-na-barra.ts` (R6k): só um teste (`desfazer-unico.test.tsx`) a usa; a barra passou a escrever pelo alcance (R6k-4).
- `src/forma/lugar-da-norma.ts`: só o teste dela a usa. **Para a R7a:** o comentário diz que ela decide o lugar em que uma peça nova da Abertura entra ("+ Adicionar") e a marca de "diferente" no "Ver elementos"; se o "+ Adicionar" põe a peça no lugar da norma, é por outro caminho.
- Comentários que ficaram velhos: `obras.css:1309` (o "title"), `biblioteca.ts:715` ("só a obra que nenhum trabalho da pasta usa").

**6.2 O menu aberto fica fora dos pontos de referência** (baixo; a pendência 6 do grupo R2d)
- O axe acusa `region` no menu aberto (`.ap-menu`, que vai num portal fora do `main`). As telas desta metade têm os pontos de referência certos: `banner` (a barra do alto), `navigation` ("Partes do Apud"), `main`, as `region` com título (Pastas, Todos os trabalhos), as janelas como `dialog` e a coluna Referências como `complementary`. Fora o menu e o 1.6, o axe não achou nada nas telas Trabalhos, Modelos, Biblioteca, nem nas janelas Novo trabalho, Importar, Exportar, Preferências, Nova obra, Importar obras, Exportar obras e Juntar.

**6.3 O que o código faz e a ficha diz:** batem, fora dos pontos 4.1 e 5.2. Nenhuma cor solta nos CSS e nos `.tsx` (fora do `tema.css` e da galeria); os `style={{…}}` que sobram são posições e larguras calculadas, não medidas soltas. Os `<button>` feitos à mão nas telas desta metade são os próprios cartões e linhas das listas (não há peça para eles), a etiqueta da pasta no cartão e a ligação "Usada em": nenhum lugar onde já houvesse uma peça. Nenhum teste pulado, e nenhum arquivo de teste com menos `expect` que testes (uma conta simples, que não lê cada teste).

**6.4 A suspeita da letra Gelasio: no Windows, não acontece** (sem peso no app; baixo nos testes)
- **No programa:** o motor do PDF (`src/conversor/motor.worker.ts:82`) desliga as letras de fábrica e carrega só as que o Apud entrega: as reservas de `public/fontes` e 16 arquivos do Windows, pelo nome exato (`FONTES_DO_WINDOWS`, `times.ttf`, `georgiab.ttf`…; o Rust só lê esses nomes, em `C:\Windows\Fonts` e na pasta de letras do usuário, `src-tauri/src/lib.rs:513`). Uma Gelasio (ou Carlito, ou Liberation) instalada no computador tem outro nome de arquivo e nunca entra. No Windows, a Georgia de verdade existe e é a que vale; a Gelasio só entra se faltar a Georgia.
- **Nos testes e nos gabaritos:** o `NodeCompiler` dos testes (`conversor.test.ts:22` e mais uns 10 arquivos) recebe `public/fontes` **e também as letras do computador**. Num computador com uma Gelasio variável instalada, ela ganha da do Apud, e o negrito some; com uma Liberation ou uma Carlito de outra versão, os gabaritos podem sair diferentes. Não afeta quem usa o Apud; afeta quem roda os testes fora do GitHub.
- **Caminho provável:** os testes também ignoram as letras do computador.

## As duas perguntas da R6m-2, em foto
1. **O círculo do "Selecionar" e da lista de Importar obras** (o círculo azul cheio com ✓, a peça Escolha; a análise da R6m-2 achou que cinco círculos cheios pesam mais que o botão principal): `pergunta-circulo-importar-obras-claro-1400.png`, `pergunta-circulo-importar-obras-escuro-1400.png` e, na Biblioteca com duas escolhidas, `pergunta-circulo-biblioteca-selecionar-escuro-1000.png`.
   - **Respondida pelo Francisco em 19/12/2026: a opção B, o quadrado.** Quatro opções foram montadas na tela de verdade (`decisao-circulo-quatro-opcoes-claro.png`, na janela Importar obras, e `decisao-circulo-quatro-opcoes-escuro.png`, na Biblioteca): A, o círculo azul cheio de hoje; B, um quadrado azul cheio com o ✓ (a caixa de marcar do Windows, do Word e do Zotero, que diz "pode marcar vários"); C, o círculo vazado (contorno e ✓ azuis); D, o tom claro (fundo azul-claro e ✓ azul; no escuro o marcado quase some). A troca é na peça `Selecionar` (`src/estilo/pecas-selecionar.css`): vale para Trabalhos, Biblioteca, a coluna Referências, Importar obras e as outras telas que usam a peça (`TrocaDeNorma.tsx`, `ConferenciaDoTexto.tsx`, `TrazerObras.tsx`, `ObrasDaGaveta.tsx`, `BibliotecaNaGaveta.tsx`). Fica para a parte que fizer as correções; quando entrar, a ficha (`sistema-de-design.md`, "Selecionar") e `reforma-decisoes-visual.md` passam a dizer quadrado.
2. **O ✕ que fecha o Apud, com o mouse em cima, fica rosa no tema escuro** (a cor de "perigo" do escuro), e vermelho no claro: `pergunta-fechar-da-janela-rosa-escuro.png` e `pergunta-fechar-da-janela-vermelho-claro.png`. O controle só aparece no programa; a foto foi montada com as mesmas classes e o mesmo CSS, na prévia.
   - **Respondida pelo Francisco em 19/12/2026: fica como está** (rosa no escuro, vermelho no claro).

## As pendências do grupo "Etapa 7" nestes caminhos
- **2 (R2d, o título de um `.docx` sem título):** pode fechar. A janela Importar mostra o título lido ("zotero", o nome do arquivo, no `zotero.docx`) num campo que se edita antes de criar.
- **3 (R2d, o foco no assistente):** pode fechar. "Novo trabalho" abre com o foco no título.
- **4 (R2d, o foco depois de salvar uma obra na coluna):** continua, e é o 5.3 (médio).
- **6 (R2d, os pontos de referência):** nas telas desta metade, pode fechar; fica o menu (6.2, baixo). As telas da escrita são da R7a.
- **14 (os ícones dos tipos de obra):** incomoda pouco (5.7, baixo). Pode esperar o aval dos ícones.
- **20 (o que a R4b-6 deixou):** nestes caminhos, pode fechar: o ícone das Preferências está na Biblioteca (a mesma barra das três abas), o círculo de "Selecionar" é um só (Trabalhos, Biblioteca, coluna e Importar obras) e as etiquetas têm o canto de 6 px. O Editor de modelo é da R7a.
- **25 (as prévias de trabalhos apagados ficam em "Prévias"):** pode fechar. São pequenas, ninguém as vê e não atrapalham.
- **36 (o "Reduzir o movimento" ligado no meio de uma animação):** pode fechar. Dura menos de 2 s; com o interruptor ligado antes, nada se mexe (conferido com o movimento reduzido nas telas desta metade).
- **41c (a obra "parecida"):** pode fechar como está. No uso, a repetida vem desmarcada na Biblioteca e marcada para "usar a que já está" dentro de um trabalho; não houve caso em que a falta da "parecida" atrapalhasse.

## O que funciona bem (para não ser desfeito)
- **A tela Trabalhos:** as pastas com cor no alto, os cartões com a prévia da primeira página (`bem-pasta-com-cor-claro-1400.png`), a lista, a ordem lembrada; Selecionar com o cartão flutuante no pé (`bem-trabalhos-selecionar-escuro-1000.png`); arrastar um trabalho até a pasta, com o aviso e "Desfazer"; apagar sem perguntar, com "Desfazer", e o foco que passa ao vizinho; o teclado na grade (setas, Home, End, F2, Delete, Ctrl+N) e o foco que volta ao ⋯ depois do menu.
- **Novo trabalho:** a janela única com a folha ao lado, vários autores, o foco no título, o Enter que cria (`bem-novo-trabalho-dois-autores-escuro-1000.png`).
- **Importar um `.docx`:** a janela única, com o título e os autores lidos, "O que veio", as sugestões e o que não veio, recolhidos.
- **Exportar:** curta, com o último arquivo de cada formato e o foco no formato.
- **As obras:** Juntar (`bem-juntar-obras-claro-1400.png`), apagar com a pergunta certa, Importar obras, colar levando a obra, travar e destravar pelo cadeado.
- **O código comum:** as peças são usadas em todas as telas desta metade; nenhuma cor solta; a área de clique de 24 px em tudo; a moldura parada; o contraste e as camadas com teste.

## O que não foi visto daqui
- A janela "Salvar como" do Windows (a pasta da última exportação) e "Mostrar na pasta" / "Abrir" depois de exportar.
- O erro do arquivo aberto no Word ou no leitor de PDF (lido no código, acima).
- Trocar a pasta dos trabalhos nas Preferências (só no programa).
- Apagar um trabalho e ele ir para a Lixeira do Windows depois do aviso; as prévias dos cartões gravadas em "Arquivos do Apud/Prévias".
- As letras do Windows no PDF (a Georgia, a Calibri) e o `.docx` aberto no Word.
- O leitor de tela de verdade (NVDA ou Narrador): aqui, só o axe e a árvore de acessibilidade do Chromium.
- O ✕ da janela do programa (a foto é montada) e arrastar arquivos do Explorador para as telas.
