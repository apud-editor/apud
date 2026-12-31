# Apud: as decisões do visual (a etapa 4 da reforma)

> **Nota de 20/12/2026 (etapa 10, R10a): as cores mudaram para o kit "tinta e mel".** O cobalto (#1248D2) saiu. Cada cor ganhou um papel só: a **tinta** (`texto`, `principal`) é tudo o que se lê e se aperta; o **mel** é só a marca, a citação e o "onde você está"; as **flores** (lavanda, papoula, borragem) são os avisos. **Nas cores, vale agora a ficha `sistema-de-design.md`, seção 2** (a tabela, as regras de uso, a lista "Para onde foi cada uso do `destaque`" e "Os sinais"). O que este documento diz sobre o cobalto, o "fundo levemente azulado", as pastas âmbar e petróleo e o azul das telas fica só como registro. O registro da parte é `documentos/estado/R10a.md`.
>
> **O que o Francisco recusou nesta etapa** (não volta sem ele pedir):
> - trocar o azul pelo mel nos mesmos lugares;
> - o botão preto com a letra amarela;
> - o "Exportar…" em mel, ou só com contorno;
> - o marca-texto e o "só negrito" no valor mudado;
> - o traço na margem no lugar da moldura do bloco selecionado (a citação longa já usa um traço);
> - o fundo de mel nas citações do modo foco;
> - a pasta neutra como padrão;
> - o ícone do programa com fundo de mel ou de tinta, com borda cinza, com a folha creme ou com o fio claro.

> **Nota de 22/12/2026 (R14f): "Descartar" saiu do Editor de modelo.** No lugar dele fica "Fechar" sem mudanças e "Cancelar" com mudanças, que pergunta "Sair sem salvar?". Onde este documento diz "Descartar"/"Salvar modelo", leia assim.

> **Nota de 21/12/2026 (R10c): o cabeçalho respira e o fundo clareia.** O cabeçalho da tela de escrita foi de 72 para 84 px (duas linhas de 42 px): em cima, só o nome, o selo do modelo e as marcas de estado, com o lugar dos botões da janela do Windows; embaixo, os menus, e na ponta direita o modo foco e "Exportar…". A barra do alto de Trabalhos, Modelos e Biblioteca foi de 60 para 76 px, com o logo, as abas e as Preferências embaixo. No Editor de modelo, "Descartar" e "Salvar modelo" desceram para a linha de "Vem de…". O `fundo` do tema claro passou de #fbfbf8 para #fdfdfc (menos de metade do amarelo). **Recusado:** o cabeçalho de uma linha só, com os menus subindo para a altura dos botões da janela (não cabia tudo na janela estreita); e um terceiro tema, "claro simples", com menos cores.
>
> **Nota de 21/12/2026 (R10e): menos amarelo.** Usando o Apud, o Francisco achou o amarelo destacado demais. Ele escolheu ficar no preto, branco e amarelo, com muito menos amarelo, sem deixar o editor todo cinza. O critério dele: cor ruim é a que puxa a atenção para si mesma e cansa durante a escrita. Os cinzas ficaram puros (sem tom); o mel ficou só na marca, em "onde você está", na letra da citação e do valor mudado e na pasta Mel (`sistema-de-design.md`, seção 2). **Recusados, vistos pelo Francisco em telas reais em 21/12/2026:** o azul-violeta ("Flor"), a cera pálida, o verde ("Folha"), a volta do cobalto, o vinho ("Capa dura"), o petróleo com coral, a moldura verde-escura ("Lousa"), o editor todo em cinza com o mel só na marca, o traço de mel embaixo da citação e o marca-texto claro.
>
> **Nota de 21/12/2026 (R10f): a citação em âmbar e o preto mais suave.** No claro, a letra da citação (e do valor mudado) passou do mel escuro, que parecia marrom, para o âmbar (#aa5b02), e a tinta do preto quase puro para #262626. O escuro não mudou. **Recusados, vistos pelo Francisco em 21/12/2026:** o mel escuro (#845502), o mel dourado (#986a01), a mostarda (#8c6f05), o mel vivo (#b37c03) e, de novo, a letra preta com traço de mel.
>
> **Nota de 16/12/2026 (R5d):** os nomes das cores, a escala (letra, cantos, alturas, espaços, sombras), o movimento e as seis peças novas da etapa 5 estão em `sistema-de-design.md`, a ficha única do visual. Onde as duas discordarem nas cores, nos ícones e nas medidas da moldura, vale este documento; a escala junta medidas que este documento desenhou soltas, e ali vale a escala.

Feita em 14 e 15/12/2026, em sete partes de desenho (R4a; R4b-1 a R4b-6), no Projeto do Apud, todas aprovadas pelo Francisco. **Nenhuma linha de código mudou:** a etapa 4 escolheu a direção visual; quem constrói é a etapa 6 (código de tela), com o sistema de design que a etapa 5 tira daqui.

**Para que serve este documento.** É a fonte das decisões do visual para o Francisco e para as sessões de código das etapas 5 e 6. O que cada decisão quer dizer, de quem é e por quê está aqui; o desenho (as telas) está nos três quadros do Design, que abrem só no claude.ai e a sessão não lê. **Onde duas partes discordam, vale a mais nova** (a ordem é R4a, R4b-1, R4b-2, R4b-3, R4b-4, R4b-5, R4b-6); cada decisão que troca outra diz o que ela trocou.

**Como ler:** cada decisão diz de quem é — **Francisco** (ele escolheu, ou pediu, com data) ou **Claude** (o Claude propôs no quadro, e o Francisco aprovou o quadro, ou não se opôs). Os termos da estrutura (moldura, peça, janelinha, Abertura, ⚙, Prévia, Estrutura) estão em `documentos/consulta/reforma-decisoes-ux.md`, seção "Como ler".

## 1. Os três quadros

| Parte | Quadro | As páginas que valem |
| --- | --- | --- |
| R4a | [as três direções](https://claude.ai/artifact/3UMYxqiTLBS3cFkagZXjos) | Rodada 14 (a tela de escrita, tema claro: tudo fechado, Estrutura aberta, Estrutura e Referências, Prévia); rodada 23 (a tela Trabalhos, tema claro); rodada 24 (o tema escuro: Trabalhos, Estrutura e Referências, Prévia, janela de configurações). A janela de configurações no tema claro está na rodada 15, "no caminho" (sem um "sim" só para ela). As outras páginas são o caminho e não valem. |
| R4b (R4b-1 a R4b-5) | [o refino](https://claude.ai/artifact/QhMZQvkvmYi7iGcj5jbCLF) | Da R4b-1: rodada 4, com "Iconoir: os ícones", "Iconoir: na tela de escrita" e "Preferências: seis opções" (a B). Da R4b-2: a página "R4b-2 · Escrever · o que vale" (seis quadros: a Abertura; a barra da tabela; o modo foco escrevendo e ao mexer o mouse; o ⚙ em cobalto e o aviso no cartão; as animações). Da R4b-3: a página "R4b-3 · Obras e configurar · o que vale" (oito quadros: Ver elementos com e sem espaço; diferente da norma; as marcas das obras; Selecionar; a janelinha da citação; a Biblioteca; a janela de configurações). Da R4b-4: a página "R4b-4 · Começar e organizar · o que vale" (17 quadros: a tela Trabalhos; os trabalhos em lista; Selecionar; a janela "Novo trabalho"; o vazio, em três quadros; o ⋯ de um trabalho; o aviso de apagar; dentro de uma pasta; a pasta vazia; Importar; Exportar; Preferências; apagar a pasta; apagar o modelo; os modelos). As outras páginas de cada parte (as rodadas do caminho) não valem. |
| R4b-5 e R4b-6 | [o tema escuro, o contraste e os 1000 px](https://claude.ai/artifact/QXAMLLuF4rNp5Fk9jFNLNW) (o nome do quadro ficou "Apud, etapa 4 (R4b-5): …", mas a R4b-6 também está nele) | Da R4b-5: "R4b-5 · as cores · o que vale" (o vermelho no tema escuro, a opção A; o contraste, antes e depois; a tabela de cores dos dois temas); "R4b-5 · o tema escuro · o que vale" (as 28 telas aprovadas na R4b-2, R4b-3 e R4b-4, no tema escuro); "R4b-5 · a janela de 1000 px · o que vale" (15 telas a 1000 px, no tema claro). Da R4b-6 (que juntou e corrigiu tudo isso): "Conjunto · escrever"; "Conjunto · obras e configurar"; "Conjunto · começar e organizar"; "Conjunto · a Prévia, os ícones, o vazio, as animações e as cores"; "R4b-5 · a janela de 1000 px · o que vale" (com as correções da R4b-6); "R4b-5 · as cores · o que vale" (idem); "R4b-6 · as peças que faltavam e as pastas com cor". **Onde a R4b-6 corrigiu uma tela das páginas acima, vale a versão da R4b-6.** |

**Limites dos três quadros.** São desenhos parados, sem clique (a prévia de cada trabalho, a página do PDF e os carregandos são desenhos; os carregandos ficam parados num momento do movimento). Só a largura de 1400 px foi desenhada, salvo a R4b-5 e a R4b-6, que desenharam também 1000 px (no tema claro). O tema escuro foi desenhado a partir da R4a (rodada 24: Trabalhos, Estrutura e Referências, Prévia, janela de configurações) e, inteiro, na R4b-5 (as 28 telas da R4b-2 a R4b-4) e na R4b-6 (o conjunto, com as correções); os ícones (R4b-1), as animações (R4b-2) e a folha dos ícones não foram refeitos no escuro à parte — valem as cores do tema. A conferência de contraste (M-75, M-76) foi feita por conta, tela por tela, nas 28 telas escuras e nas claras de onde vieram, mais os cinco acertos do claro (R4b-5) e as cores novas da R4b-6; nenhum teto ou leitor de tela foi usado. A letra IBM Plex Sans não carregava na conferência do Claude até a R4b-2: até lá, o Claude conferiu só a disposição, e a letra foi vista pelo Francisco no navegador; da R4b-2 em diante, as conferências usaram uma cópia fora do quadro com a letra instalada.

## 2. A direção, em poucas linhas

- **O texto é a base da janela,** sempre ali; os painéis laterais (Estrutura, Referências, Opções do bloco) são **gavetas brancas e retas** (sem cantos arredondados) que abrem e fecham, da altura toda, separadas por uma linha fina.
- **Cabeçalho e barra de ferramentas são brancos**, formando uma peça só, com uma **sombra leve** embaixo.
- **O fundo do editor é #F9FAFD** (um branco levemente azulado), só na área do texto; a tela Trabalhos usa o mesmo fundo.
- **O cobalto (#1248D2) é o destaque**, no lugar do grafite cogitado no começo.
- **IBM Plex Sans** no texto e na interface, no lugar da Open Sans (interface) e da Source Serif 4 (texto longo) do kit v2; o logo não muda.
- **A abelha fica só no logo e no vazio** (o favo apagado com o voo pontilhado); nenhum ícone, divisória, carregando ou aba leva abelha ou favo.

## 3. A letra

**IBM Plex Sans** (licença OFL) no texto do editor e em toda a interface do Apud (R4a). Troca a Open Sans (interface) e a Source Serif 4 (texto longo) do kit v2 (`v2-marca-revisao.md`). O logo (o favo de parágrafo e o nome "apud" em Outfit Medium, como desenho) não muda (mudou na R16: `v2-marca-revisao.md`). O itálico da IBM Plex Sans existe, mas não foi posto nos quadros.

## 4. Os ícones

**Biblioteca: Iconoir** (https://iconoir.com; pacote `iconoir`, versão 7.12.2 na conferência; licença **MIT**, sem condições; estilo normal, traço 1,5 numa grade de 24, pontas e cantos redondos, sem preenchimento). Nas telas, o ícone tem 20 px. Item marcado: fundo azul claro (#E6ECFB) e ícone em cobalto (a versão "cheia" da Iconoir cobre só 288 ícones e não é usada). Troca os ícones comuns e provisórios que a R4a tinha deixado (traço fino, pontas redondas, "ícones de hoje").

**Função → ícone (Iconoir, salvo onde dito "Lucide" ou "desenhado")**

| Função no Apud | Ícone |
| --- | --- |
| Estrutura | `layout-left` |
| Referências | `book` |
| Prévia | desenhado (abaixo) |
| Opções do bloco | `layout-right` |
| Configurar (o ⚙ do bloco) | `settings` |
| Modo foco | desenhado (abaixo) |
| Ver elementos | `eye` |
| Buscar | `search` |
| Lista | `list` |
| Citação longa | `quote` |
| Tabela | `table-2-columns` |
| Figura | `media-image` |
| Nota de rodapé | desenhado (abaixo) |
| Alinhamento (justificado; à esquerda, ao centro, à direita) | `align-justify`, `align-left`, `align-center`, `align-right` |
| Entrelinha | `line-space` |
| Desfazer e refazer | `undo`, `redo` |
| Biblioteca | `book-stack` |
| Travado | `lock` |
| Destravado | desenhado (abaixo) |
| Pasta | `folder` |
| Novo | `plus` |
| Importar | `download` |
| Apagar (comum) | `trash` |
| Preferências | desenhado (abaixo) |
| Grade | `view-grid` |
| Mais (⋯) | desenhado (abaixo) |
| Mover (a alça) | desenhado (abaixo) |
| Ampliar e reduzir (a Prévia) | `expand`, `collapse` |
| Atualizar (a Prévia) | `refresh` |
| Abrir (a seta do campo) | `nav-arrow-down` |
| Setas para os lados | `nav-arrow-left`, `nav-arrow-right` |
| Subir e descer (as setas de uma lista) | `nav-arrow-up`, `nav-arrow-down` |
| Recolher e abrir a gaveta | `fast-arrow-left`, `fast-arrow-right` |
| Fechar | `xmark` |
| Abrir (um trabalho) | `open-in-window` |
| Renomear | `edit-pencil` |
| Duplicar | `copy` |
| Exportar (um trabalho) | `upload` |
| Mostrar na pasta | `open-new-window` |
| Obra travada (o cadeado da linha) | `lock` fechado, 15 px |
| Selecionar, na coluna de 340 px (a 1000 px) | `check-circle` |
| Trabalho | `page` |
| Geral | `home-simple` |
| Página e texto | `align-justify` |
| Títulos | `text-size` |
| Abertura | `journal-page` |
| Citações | `quote` |
| Ilustrações | `media-image` |
| Notas | `notes` |
| Referências (assunto) | `book` |
| Diferente da norma | `edit-pencil` |
| Dados do trabalho | `info-circle` |
| Idiomas (o índice do Editor de modelo; R6m-1) | `language` |
| Aviso (a biblioteca que não abre) | `warning-triangle` |
| Filtrar | `filter-list` |
| Comentário (de uma citação anotada) | `message-text` |
| Riscado | `strikethrough` |
| Tarefa | `task-list` |
| Divisória | `minus` |
| Mover para cima | `arrow-up` |
| Mover para baixo | `arrow-down` |
| Anotações | `page-edit` |
| Usar no texto | `long-arrow-left-down` |
| Anotar lendo | `open-new-window` |
| Recolher o pop-up | `minus` |
| Alinhar pela vírgula (as células da tabela) | desenhado (abaixo) |

**Os quatro da Lucide** (https://lucide.dev; pacote `lucide-static`, versão 1.92.0 na conferência; licença **ISC**, sem condições; mesmo traço de 1,5), só na barra da tabela (a Iconoir não tem os de linha e de coluna):

| Ação | Ícone da Lucide |
| --- | --- |
| Linha abaixo | `rows-2-plus-bottom` |
| Tirar a linha | o mesmo, sem a haste do "+" |
| Coluna à direita | `columns-2-plus-right` |
| Tirar a coluna | o mesmo, sem a haste do "+" |

**Os quatro desenhados** (grade de 24, traço de 1,5, pontas e cantos redondos, sem preenchimento; R4b-1 e R4b-2):

- **Destravado** (o `lock` da Iconoir com a haste aberta à direita):
  `M16 12H17.4C17.7314 12 18 12.2686 18 12.6V19.4C18 19.7314 17.7314 20 17.4 20H6.6C6.26863 20 6 19.7314 6 19.4V12.6C6 12.2686 6.26863 12 6.6 12H8M8 12V8C8 6.66667 8.8 4 12 4C14.3 4 15.35 5.4 15.78 6.7M16 12H8`
- **Preferências** (três linhas, cada uma com um botão redondo):
  linhas: `M4 6H6M11 6H20M4 12H13M18 12H20M4 18H8M13 18H20`; botões: círculos de raio 2 em (8,5, 6), (15,5, 12) e (10,5, 18).
- **Juntar células**: retângulo em x 2,5, y 4,5, largura 19, altura 15, canto 1,5; `M12 4.5v3M12 16.5v3M4.5 12H10M7.5 9.5 10 12l-2.5 2.5M19.5 12H14M16.5 9.5 14 12l2.5 2.5`.
- **Prévia (o PDF)** (R14e, 22/12/2026, desenho aprovado pelo Francisco): uma folha com uma faixa cheia e "PDF" escrito nela, com 24 px na coluna de ícones. As letras têm a cor do que está atrás do botão. `M4.75 10.2V3.1a.85.85 0 0 1 .85-.85h9.05a.85.85 0 0 1 .6.25l3.75 3.75a.85.85 0 0 1 .25.6v3.35`, o canto dobrado, a faixa (retângulo 21 × 9,6 em 1,5; 12,2, canto 2,2) e as letras com traço de 1,35.
- **Alça** (R6n-1, a pedido do Francisco: ele gostava do ⠿; a Iconoir não tem seis pontos): seis círculos cheios de raio 1,25 em x 9 e 15, y 6, 12 e 18.
- **Modo foco** (R8g, 19/12/2026, escolha do Francisco entre várias, depois de recusar o `maximize` — "tela cheia" — e três opções da Iconoir; ele pediu a barra de destaque e "mais visível"): três linhas de texto, a do meio em barra cheia. `M5 6H19` e `M5 18H19` com 55% de opacidade, e a barra `M3 10H21V14H3Z` com preenchimento em `currentColor`. O desenho diz o que o modo faz: destacar a linha onde se escreve.
- **Mais (⋯)** (R8g, 19/12/2026, a pedido do Francisco: o `more-horiz` da Iconoir tem pontos de uns 2 px, em cinza, e quase some; o "⋯" do Claude foi o exemplo): três pontos cheios de 3 px, círculos de raio 1,8 em x 4,8, 12 e 19,2, y 12, **sem traço em volta**. Na peça do botão a cor é `texto`, e não `icone`; ligado, em azul, perigoso e desligado valem as cores de sempre. Vale para todo "⋯".
- **Nota de rodapé** (R14g, 22/12/2026, escolha do Francisco entre três: o `notes` e o `page-flip` da Iconoir eram duas folhas parecidas): o pé da página, com o "1". `M4 3.5H20M4 8H20M4 12.5H11`, `M4.2 17.3L6.5 15.7V21.7` e `M10.5 18.7H20`.
- **Quebra de página** (R14g, a mesma escolha): a folha partida. `M6 2.5V7A1.5 1.5 0 0 0 7.5 8.5H16.5A1.5 1.5 0 0 0 18 7V2.5`, `M2.5 12H5M8.3 12H10.8M13.2 12H15.7M19 12H21.5` e `M6 21.5V17A1.5 1.5 0 0 1 7.5 15.5H16.5A1.5 1.5 0 0 1 18 17V21.5`.
- **Página deitada** (R26a, a maquete do Francisco): a `empty-page` da Iconoir virada, com o canto dobrado no alto, à direita. `M21.4 20H2.6C2.26863 20 2 19.7314 2 19.4V4.6C2 4.26863 2.26863 4 2.6 4H18.2515C18.4106 4 18.5632 4.06321 18.6757 4.17574L21.8243 7.32426C21.9368 7.43679 22 7.5894 22 7.74853V19.4C22 19.7314 21.7314 20 21.4 20Z` e `M18 4V7.4C18 7.73137 18.2686 8 18.6 8H22`.
- **Alinhar pela vírgula** (R27e-2, do Claude, com o traço da Iconoir): três números, cada um com a vírgula embaixo da de cima. `M7 6H11M3 12H11M9 18H11`, `M17 6H21M17 12H19M17 18H21` e três pontos em x 14, y 6, 12 e 18, com traço de 2,2.
- **Separar células**: o mesmo retângulo; `M12 4.5v15M10 12H5M7.5 9.5 5 12l2.5 2.5M14 12h5M16.5 9.5 19 12l-2.5 2.5`.

Recusados: três famílias desenhadas do zero pelo Claude (ícones com o ponto da abelha, com o ângulo do favo e o hexágono, e em dois tons); as bibliotecas Phosphor ("muito quadrado e pesado"), Solar ("cara de app de banco"; licença CC BY 4.0, que pede crédito) e Feather (só 287 ícones; faltam citação longa, nota de rodapé, entrelinha e biblioteca); os ícones desenhados pela Lucide e pela Iconoir para juntar e separar células (o Francisco achou feios ou pequenos); uma figura nova para "Opções do bloco" (seis alternativas vistas; ficou a `layout-right`).

**Nota de 16/12/2026 (R5d): os sete ícones do menu Inserir (etapa 5, Francisco "ok"),** todos da Iconoir:

| Função no Apud | Ícone |
| --- | --- |
| Quebra de página | desenhado (R14g, seção 4) |
| Página deitada | desenhado (R26a, seção 4) |
| Página em branco | `empty-page` |
| Sumário | `numbered-list-left` |
| Glossário | `open-book` |
| Apêndice | `page-plus` |
| Anexo | `attachment` |
| Índice remissivo | `page-search` |

A Lista de referências usa o `book`, como as Referências. Os ícones só entram no código na R5e-1.

**Nota de 27/12/2026 (R26b): os dois ícones da figura com partes,** da Iconoir, como na maquete do Francisco: Adicionar imagem, `media-image-plus`; Arrumação das imagens, `view-columns-2`.

**Nota de 19/12/2026 (R6n-2): os oito ícones que faltavam no menu Inserir** (o Francisco perguntou por que Quadro e Cronograma estavam sem ícone; escolheu o conjunto A), todos da Iconoir:

| Função no Apud | Ícone |
| --- | --- |
| Quadro | `table-rows` |
| Cronograma | `calendar` |
| Epígrafe | `quote-message` |
| Referência cruzada | `link` |
| Referência da obra | `bookmark-book` |
| Marcar no índice | `bookmark` |
| Idioma do trecho | `language` |
| Espaço | `align-vertical-spacing` |

Escolhidos entre três conjuntos (as fotos ficaram com a R6n-2). Recusados: B (`view-columns-3`, `calendar-check`, `align-right-box`, `arrow-up-right`, `journal`, `label`, `translate`, `arrow-separate-vertical`) e C (`table`, `report-columns`, `text-square`, `long-arrow-up-right`, `page-edit`, `hashtag`, `chat-bubble-translate`, `text-arrows-up-down`). Desde então todo item do menu Inserir tem ícone (teste em `src/editor/lista-de-inserir.test.ts`).

**Nota de 16/12/2026 (R6a): os cinco da barra de ferramentas** (a tabela não os tinha; o Francisco aprovou a proposta, pedindo o B "em negrito"):

| Função no Apud | Ícone |
| --- | --- |
| Negrito | `bold`, desenhado com o traço de 2,5 (para parecer negrito) |
| Itálico | `italic` |
| Sublinhado (R15a) | `underline` |
| Sobrescrito | desenhado (um x com o 2 em cima, no mesmo traço; a Iconoir não tem) |
| Lista em sequência | `numbered-list-left` (o mesmo do Sumário) |
| Citar | `at-sign` (o @, que já é o jeito de citar no texto) |

## 5. A tabela de cores dos dois temas (completa)

Cores da R4a, mais as novas e as trocadas da R4b-1 à R4b-6. Onde uma cor mudou de uma parte para outra, aqui está só o valor final.

| Papel | Claro | Escuro |
| --- | --- | --- |
| Fundo do editor e da tela Trabalhos | #F9FAFD | #1B1C1F |
| Superfície (barras, gavetas, cartões, menus, janelas, dica do mouse) | #FFFFFF | #262626 |
| Campo | #FFFFFF | #1E1F22 |
| Linha (divisórias; abaixo de 3:1 de propósito) | #E3E7F0 | #383A40 |
| Linha leve | #EDF0F6 | #303237 |
| Borda de campo, de botão e de círculo (M-75) | #7F89A1 | #7D8393 |
| Texto | #262626 | #ECEDEF |
| Texto secundário | #5A6072 | #A9AFBD |
| Ícone | #69708A | #9AA0B0 |
| Destaque (cobalto) | #1248D2 | #8EABFF |
| Texto sobre o destaque | #FFFFFF | #0B1A4A |
| Item marcado, pasta (fundo) | #E6ECFB | #2B3555 |
| Fundo da citação | #E9EEFC | #273052 |
| Passar o mouse (geral) | #EEF1F8 | #34363B |
| Passar o mouse sobre o item marcado | #D6E0F8 | #36426B |
| Passar o mouse numa linha de lista; o quadro do arquivo em Importar | #FAFBFE | #2B2C2F |
| Fundo das prévias, tela Trabalhos | #DFE7FA | #2A3046 |
| Prévia do cartão escolhido (Selecionar) | #D3DEF8 | #34406A |
| Moldura da Prévia | #E9EDF5 | #17181A |
| Halo do bloco selecionado | cobalto a 9% | azul claro a 16% |
| Atrás da folha, em "Novo trabalho" | #EEF2FA | #1F2023 |
| A folha de "Novo trabalho" e a página do PDF (sempre brancas) | #FFFFFF | #FFFFFF |
| Cabeçalho da tabela (no editor) | #F4F6FB | #26272B |
| Linhas da tabela (no editor) | #D5DBE8 | #44474F |
| Quebra de página (linha tracejada) | #B3BCCD | #5D6270 |
| Linha do "+" entre elementos; borda do cartão escolhido (Selecionar, Trabalhos) | #B9C8F2 | #4D5F99 |
| Etiqueta cinza ("só neste trabalho") | #EAEEF6 | #34363B |
| Modo foco: a frase do cursor | #262626 | #ECEDEF |
| Modo foco: o resto do parágrafo | #5A6072 | #A9AFBD |
| Modo foco: os outros parágrafos (abaixo de 4,5:1, de propósito) | #A6ADBD | #555962 |
| Modo foco: a citação, frase do cursor | #1248D2 | #8EABFF |
| Modo foco: a citação, fora da frase do cursor (abaixo de 4,5:1, de propósito) | #93A5DC | #4C5C90 |
| Vermelho: letra, ícone e botão (ações perigosas) | #C83C3C | #F28B82 |
| Letra sobre o botão vermelho | #FFFFFF | #3B0A0A |
| Passar o mouse numa ação perigosa | #FEF3F2 | #3D2A2B |
| Amarelo: o que falta numa obra — fundo de "[revista]" e da etiqueta | #FFF4D1 | #4D3D10 |
| Amarelo: a letra sobre esse fundo | #6B5200 | #F5D77A |
| Amarelo: a faixa do campo que falta (desde a R6j, o ponto depois do nome) | #E3AD1A | #E8C35A |
| Amarelo: Localizar, as palavras achadas | #FDEEB5 | #4F3F12 (letra branca) |
| Amarelo: Localizar, a palavra atual | #FFD34D, contorno #C79A12 | #8A6A12, contorno #E8C35A |
| A dica do mouse (fundo / letra) | #FFFFFF / #5A6072 | os pares da linha "Superfície" / "Texto secundário" |
| A caixa da referência, no formulário da obra | #F4F6FB | #1B1C1F |
| O vazio: o favo apagado | #CDD8F5 | #363D54 |
| O vazio: o voo, do começo ao fim (degradê) | #C6D2F4 a #86A0EA | #3A4260 a #6076B4 |
| O vazio: a abelha | cobalto (#1248D2) | #8EABFF |

**As seis cores das pastas** (R4b-6; cada pasta escolhe uma; a nova vem em azul):

| Cor | Forte (claro) | Fundo (claro) | Forte (escuro) | Fundo (escuro) |
| --- | --- | --- | --- | --- |
| Azul | #1248D2 | #E6ECFB | #8EABFF | #24304D |
| Verde | #276F44 | #E2F2E8 | #7FD1A0 | #1F3A2A |
| Âmbar | #985800 | #FBEED8 | #F2B866 | #3D2F17 |
| Rosa | #B5306A | #FAE3ED | #F59AC0 | #43202F |
| Violeta | #6A47C2 | #ECE6FA | #B9A3F5 | #2F2647 |
| Azul-petróleo | #0C7480 | #DDF0F2 | #77CDD6 | #183A3E |

**O contraste calculado**

- **Texto:** todos os pares usados ficam em 4,5:1 ou mais, salvo os três marcados "de propósito" acima (o modo foco segue o iA Writer: a hierarquia visual importa mais que o contraste máximo fora da frase do cursor). Os menores pares que passam: texto secundário sobre o item marcado, 5,3:1 (claro) e 5,5:1 (escuro); destaque sobre item marcado, 6,2:1 (claro) e 5,4:1 (escuro). A letra do rótulo de pasta (forte sobre fundo) fica acima de 4,5:1 nas doze combinações (o verde e o âmbar foram escurecidos para isso). O amarelo do que falta: 6,6:1 (claro) e 7,5:1 (escuro).
- **Bordas de campo, de botão e de círculo (M-75):** 3,5:1 sobre o fundo do editor no claro, 4,0:1 sobre a superfície no escuro — acima de 3:1. Cinco acertos no claro, da R4b-5 (de um valor mais claro para #7F89A1 em todos): o círculo vazio do "Selecionar" na tela Trabalhos (de 2,5:1 para 3,5:1) e na coluna Referências (de 1,9:1 para 3,5:1); a bolinha dos formatos em Exportar (de 2,5:1 para 3,5:1); o número da seção na folha de "Novo trabalho" (de 3,1:1, em #8B93A7, para 4,9:1, em #69708A); "página", no campo da janelinha da citação (de 3,2:1, em #8A91A3, para 6,3:1, em #5A6072). As linhas de divisória (cartões, listas, tabelas, gavetas, a barra de rolagem) ficam abaixo de 3:1 de propósito: são separadoras, e o conteúdo (o título, o nome do campo, a prévia) já mostra o que é cada coisa; a regra do WCAG de 3:1 vale só quando a borda sozinha mostra onde fica um controle.
- **Vermelho:** a letra branca sobre #C83C3C (claro) tem 5,0:1; o fundo de passar o mouse #FEF3F2 mantém o vermelho acima de 4,5:1 (4,6:1). No escuro, a letra #3B0A0A sobre o botão #F28B82 tem 7,1:1.
- **Alvos pequenos (M-76):** a regra é a área de clique, não o desenho — todo botão tem no mínimo 24 × 24 px de área clicável, mesmo que o ícone ou o texto sejam menores (ver seção 10).

**Nota de 16/12/2026 (R5d): as quatro cores do interruptor (R5a),** além das da R4b-6 (desligado: fundo de campo, borda e bolinha em `borda`; ligado: `destaque` cheio, bolinha na superfície):

| Estado do interruptor | Claro | Escuro |
| --- | --- | --- |
| Ligado, com o mouse em cima (`interruptor-hover`) | #0F3DB4 | #A8BEFF |
| Desligado, com o mouse em cima | borda e bolinha em texto secundário (#5A6072) | borda e bolinha em texto secundário (#A9AFBD) |
| Sem poder mexer: borda e bolinha (`apagado`) | #C3C9D6 | #4A4D55 |
| Sem poder mexer: fundo (`apagado-fundo`) | #F1F3F8 | #2B2C2F |

O nome da linha sem poder mexer fica no texto secundário. Os nomes de todas as cores estão em `sistema-de-design.md`, seção 2.

## 6. As medidas

Da tabela da R4a, ajustada pelas partes seguintes (a coluna "Depois" é o valor final, usado na seção 5 acima):

| Peça | Medida (R4a) | Ajuste |
| --- | --- | --- |
| Cabeçalho da tela de escrita | 72 px | — |
| Barra de ferramentas | 46 px | A 1000 px, encolhe (ver seção 7) |
| Barra do alto da tela Trabalhos | 60 px | — |
| Barra de estado | 30 px, branca, linha em cima | — |
| Estrutura | 256 px | — |
| Referências e Opções do bloco | 400 px, a 1400 px | 340 px, a 1000 px |
| Prévia | 560 px (a página com 524 px) | De 1200 a 1359 px, ao lado do texto (encolhe); abaixo de 1200 px, no lugar do texto, com "Texto \| Prévia" (R8d; seção 9) |
| Tira de ícones da direita | 48 px | — |
| Cabeçalho de gaveta | 40 px | — |
| Coluna do texto | 640 px (esboço da etapa 3) | **580 px** (R4b-2, numa área de 708 px) |
| Texto | 18 px, entrelinha 1,7 (uns 70 caracteres por linha) | — |
| Interface | 13,5 px | — |
| Ícone, na tela | 18 px (R4a) | **20 px** (R4b-1, com a Iconoir) |
| Botões | 32 px de altura (36 px na tela Trabalhos) | A área de clique nunca é menor que 24 × 24 px (M-76) |
| Cantos | 7 a 8 px (botões, campos); 10 px (cartões); 12 px (janelas) | As etiquetas ("faltam dados", a pasta no cartão) ganharam canto de 6 px (R4b-6); o selo do modelo continua redondo |
| Cartão de pasta | 68 px de altura; o quadrado do ícone com 40 px | — |
| Grade de trabalhos | 5 colunas a 1400 px, espaço de 18 px | A 1000 px: 3 colunas (cartões de no mínimo 236 px) |
| Interruptor (peça nova, R4b-6) | — | 34 × 20 px |

## 7. As decisões por assunto

### A moldura

- A base é "tudo branco": cabeçalho e barra de ferramentas formam uma peça só, branca, com sombra leve embaixo; o texto corre sobre o fundo #F9FAFD, e os painéis laterais são gavetas brancas e retas (Francisco, R4a).
- A coluna do texto tem **580 px** (R4b-2; era 640 px no esboço da etapa 3), numa área de 708 px — com a letra de 18 px, uns 70 caracteres por linha.
- O bloco selecionado: contorno fino em cobalto com um halo leve (9% no claro, 16% no escuro) — vale também para a página da Abertura selecionada como bloco (R4b-2) e para o trabalho de onde se saiu, na tela Trabalhos (R4b-4).
- A citação, no texto comum: fundo azul claro (#E9EEFC/#273052) com o texto em cobalto. M-28, o espaço antes da pontuação: o fundo da citação deixa de ocupar lugar no texto (a margem lateral interna compensa) e o ponto final encosta no parêntese (Claude, R4b-3).
- O ⚙ de um bloco diferente do modelo: a engrenagem em cobalto, sem fundo e sem ponto (Francisco, entre três opções, R4b-2).
- **O aviso vira um cartão no canto de baixo, à direita** (Francisco, R4b-2; troca a R3a, em que o aviso morava na barra de estado): branco, linha #E3E7F0, canto de 10 px, sombra leve, 44 px de altura, 16 px acima da barra de estado; o texto do aviso, a ação em cobalto e negrito ("Desfazer") e o ✕. As outras regras do aviso da etapa 3 continuam (some em 8 s, espera com o mouse ou o foco nele, o erro só some pelo ✕, no máximo duas ações). A barra de estado volta a ter 30 px, porque o aviso saiu dela.
- A dica do mouse (o que aparece ao passar o mouse): um cartão como os menus — fundo branco, letra #5A6072, linha #E3E7F0, canto de 8 px, a mesma sombra leve, 6 × 10 px de folga (R4b-6; antes era diferente do resto da interface "por motivo nenhum", nas palavras do Francisco).
- O "Ver elementos": a etiqueta fica na margem, só em texto, à direita do bloco a 66 px dele (o espaço da alça e do ⚙); o que está diferente do modelo vem numa segunda linha (Francisco, entre três opções, R4b-3). Sem espaço à esquerda (Estrutura ou uma coluna aberta; a janela de 1000 px), a etiqueta sobe para cima do bloco, à esquerda, na mesma linha do número de palavras; os blocos ganham 20 px entre si nesse caso. O número de palavras aparece só no bloco selecionado, na moldura dele, em cima à direita. O botão "Ver elementos" ligado: fundo #E6ECFB e letra em cobalto.

### Escrever

- **A Abertura:** cada página (capa, folha de rosto) é um cartão branco (linha #E3E7F0, canto de 10 px), com uma faixa de 42 px no alto (o nome em maiúsculas pequenas, 12 px, peso 600, #5A6072) e "Usar um PDF…" à direita (28 px de altura). A linha: o nome do campo à esquerda (132 px, 12 px, #5A6072) e o valor em 17 px (o título, em negrito); altura mínima 36 px. A página selecionada como bloco leva o mesmo contorno do bloco selecionado, e o nome da página vira cobalto. O "+" entre elementos: uma linha de 1 px (#B9C8F2) com um círculo de 20 px em cobalto e o "+" branco, visível ao passar o mouse. A quebra de página: linha tracejada (#B3BCCD) com "quebra de página" no meio; a fixa leva o cadeado, a que se tira leva o ✕. A linha "Abertura": 38 px, branca, canto de 10 px, com "+ Adicionar" em cobalto à direita. (R4b-2, aprovada sem comentário.)
- **A barra da tabela:** oito ícones à vista (Francisco, entre três jeitos — os outros eram "palavras com menu" e "ícones com menu"): "Tabela ▾", linha abaixo, tirar a linha, coluna à direita, tirar a coluna, juntar células, separar células, larguras, apagar. A tabela no editor: linhas de 1 px (#D5DBE8), cabeçalho em negrito sobre #F4F6FB, a célula do cursor com contorno interno de 2 px em cobalto. (R4b-2.) A 1000 px, a barra encolhe para "Tabela ▾" e três ícones à vista (linha abaixo, coluna à direita, apagar); o resto vai para o menu "Tabela ▾" (Claude, R4b-5).
- **O modo foco:** três tons, opção A do Francisco — a frase do cursor em #262626/#ECEDEF; o resto do parágrafo em #5A6072/#A9AFBD; os outros parágrafos em #A6ADBD/#555962 (uns 2,3:1, abaixo de 4,5:1 de propósito, como no iA Writer). Cinco comportamentos (Claude, aceitos sem opção, porque o modo foco continua fechado): a linha do cursor fica parada, um pouco acima do meio da tela, e o texto sobe enquanto se escreve; o texto some aos poucos no alto e embaixo (degradê para o fundo), em vez de ser cortado; as citações perdem o fundo azul (só a cor: cobalto/#8EABFF na frase do cursor, #93A5DC/#4C5C90 no resto, sem fundo — opção A do Francisco, entre três); nada aparece na tela enquanto se digita (somem a alça, o ⚙, o contorno do bloco e o mouse); ao mexer o mouse aparecem, e somem ao digitar, "Sair do foco" (Esc) no alto à direita, o número de palavras embaixo à esquerda e "Salvo" embaixo à direita. (R4b-2.)
- **O aviso no cartão e o ⚙ em cobalto:** ver "A moldura", acima (R4b-2).
- **As animações:** abrir e fechar as gavetas, **0,24 s** (Francisco, opção B); entrar e sair do modo foco, **0,36 s** (opção C — "passa uma ideia de tranquilidade", nas palavras do Francisco); a curva das duas, `cubic-bezier(.2,.8,.2,1)` (sai rápido, chega macio, como o kit da marca pede); com "reduzir movimento", nada se mexe, a tela só troca. (R4b-2.)

### Obras

- **As marcas:** obra travada, o cadeado fechado da Iconoir, 15 px, no canto de cima à direita da linha (Claude, R4b-3). "Faltam dados" e "só neste trabalho": etiquetas cinza (20 px de altura, canto de 10 px — depois 6 px, R4b-6 — fundo #EAEEF6, letra #5A6072 em 11,5 px, peso 500), numa linha própria sob o título, ou ao lado do autor e do ano na Biblioteca (R4b-3). **"Faltam dados" fica amarela** (Francisco, R4b-6; troca a etiqueta cinza da R4b-3 para esse caso só; "só neste trabalho" continua cinza).
- **Selecionar:** o cartão no pé da coluna ou da tela (Francisco, opção B, entre duas; a outra era a barra no alto, como na etapa 3) — troca a decisão da etapa 3 (R3c e R3e), em que a barra das selecionadas tomava o lugar do filtro ou da busca. O filtro continua, com "Selecionar" aceso; a obra ou o trabalho escolhido ganha fundo #E6ECFB (ou a borda #B9C8F2/#4D5F99, na tela Trabalhos) e um círculo; as ações ficam num cartão flutuante, igual ao do aviso. **O círculo é um só em todo lugar** (R4b-6, corrigindo uma diferença entre a tela Trabalhos e a coluna Referências que a revisão achou): 20 px; vazio, com a borda #7F89A1 (1,5 px) e o fundo branco; escolhido, cobalto cheio com o "certo" branco. **Feito na R8g (19/12/2026): o quadrado, em todas as telas, pela peça `Selecionar`.** Decisão de 19/12/2026 (R7b, opção B do Francisco, entre quatro): o círculo passa a ser um quadrado, a caixa de marcar comum (vazio com borda, escolhido cobalto cheio com o "certo"), para dizer "pode marcar vários". Isso ficou para a parte das correções, e a R8g o fez.
- **A citação selecionada:** contorno (Francisco, opção A; a outra era fundo cobalto com letra branca) — o fundo azul claro continua, com um contorno de 1,5 px em cobalto (R4b-3).
- **A janelinha da citação:** sem ponta, abre logo embaixo da citação como as outras janelinhas (Claude, R4b-3); 452 px de largura. Em cada obra: o nome e o ano, o campo da página ("p." com a setinha), "Editar" e o ✕; embaixo, "+ outra obra" em cobalto; no pé, "Entre parênteses · Autor na frase" e "Mais opções".
- **A Biblioteca:** a barra do alto da tela Trabalhos, com a aba "Biblioteca", a busca, "Importar…" e "Nova obra"; embaixo, o filtro, "Trabalho: todos", "Selecionar" e a ordem; a lista é uma caixa branca de três colunas (a obra, o tipo, "Usada em" — como ligação em cobalto, opção A do Francisco). A obra clicada abre no lugar (fundo #EEF2FB), com a referência, "Editar", "Adicionar a um trabalho" e o ⋯ (R4b-3). **O ícone das Preferências na Biblioteca era o antigo; passa a ser o desenhado na R4b-1**, como na tela Trabalhos (correção da R4b-6). **A lista fica igual à de Trabalhos e de Modelos:** os nomes das colunas entram na caixa, e cada obra ganha o ⋯ (correção da R4b-6; antes os nomes ficavam fora da caixa e faltava o ⋯).

### Configurar

- **"Ver elementos":** ver "A moldura", acima.
- **"Diferente da norma" sem símbolo** (Claude, proposta aceita pelo Francisco depois de seis marcas desenhadas serem recusadas — o ponto em várias cores, o sublinhado pontilhado, "≠", a seta de voltar, o lápis e quatro desenhos com a abelha, "muito complexas para o usuário entender rapidamente"): **palavras onde cabem; só a cor onde não cabem.** Na barra, o valor em cobalto, peso 600 (ao passar o mouse, "Na APA: 2"); na lista aberta do campo, o valor da norma traz o nome dela à direita ("2 · APA") e voltar à norma é escolher essa linha; na janela de configurações e em "Opções do bloco", o valor em cobalto com "Na APA: 2" em #5A6072 antes dele; na etiqueta do "Ver elementos", "entrelinha 1,5" em cobalto e "na APA: 2" em cinza. O ponto continua existindo, mas só para o "Salvo" (regra do kit: a abelha é o ponto, uma só por peça). (R4b-3.)
- **A janela de configurações:** os assuntos ganham ícone (Francisco), 18 px, #69708A, em cobalto no assunto atual — todos da Iconoir (tabela da seção 4). **"Mais usadas" vira "Geral"** (pedido do Francisco: o nome não pode parecer "as mais usadas por você"), com o ícone `home-simple` (nome e ícone do Claude, aprovados com o quadro). As listas ficam sem caixa (Francisco): só o valor e a setinha; a caixa fica só onde se escreve (tamanho, entrelinha, recuo, margens). O assunto atual: fundo #E6ECFB, letra em cobalto. A janela: 940 × 620 px, canto de 12 px, faixa do título de 52 px com o ✕, lista de assuntos com 244 px, linhas de 48 px. (R4b-3.)
- **O menu de um campo da barra** (entrelinha, por exemplo; peça desenhada na R4b-6): no topo, "Todos os iguais · Só este" (abre em "Só este" quando o bloco já está diferente); a lista dos valores, com o do modelo trazendo o nome da norma em cinza ("1,5 ABNT"); o valor atual marcado em azul-claro com o ✓. No campo, o valor diferente em cobalto e negrito.
- **A coluna "Opções do bloco"** (desenhada na R4b-6): "Opções: Parágrafo" e o recolher no alto; "Todos os iguais · Só este"; "Este parágrafo está diferente do modelo" com "Voltar ao modelo"; os grupos "Aparência" e "Opções", uma linha por opção, com "Na ABNT: …" em cinza onde há diferença; "O que a norma diz" recolhido; no pé, "Configurações do trabalho…".
- **O Editor de modelo** (opção A, redesenhada na R4b-6; ver "O que R4b-6 acrescentou", abaixo).

### Começar e organizar

- **Nota (R21, 26/12/2026):** a disposição abaixo mudou. Pastas numa coluna à esquerda, cabeçalho de uma linha, cartões de no mínimo 204 px (8 inteiros a 1279 × 752) e miniatura na lista. Ver a ficha.
- **A tela Trabalhos:** a disposição e as cores da R4a (pastas no alto, cartões com a prévia embaixo) continuam, agora com os ícones da Iconoir e as Preferências como três controles deslizantes (R4b-1). O trabalho de onde se saiu ganha o contorno do bloco selecionado (Claude). A lista em linhas: caixa branca, cabeçalho de 34 px (12 px, #5A6072), linhas de 46 px — nome com etiqueta da pasta e cadeado, tipo (190 px), modelo (150 px), última edição (110 px), o ⋯ (Claude, R4b-4). Cartões por linha acima de 1400 px: cartões de no mínimo 236 px com 18 px entre eles, e as colunas são as que couberem (5 a 1400 px, 6 a 1680 px, 7 a 1920 px; Claude, R4b-4); a 1000 px, 3 colunas (R4b-5).
- **A lista:** ver acima.
- **"Novo trabalho"** (Francisco, opção A, entre cinco tentativas recusadas — a lista de tipos à esquerda com as seções ao lado; o título grande sem caixa e a folha pequena, "cara de protótipo"; a galeria de miniaturas e a capa com a primeira página; a folha pequena com a estrutura "como no editor"; só o formulário): 880 px de largura; o título "Novo trabalho" numa faixa de 52 px, com o ✕. À esquerda, o formulário (392 px): Título (com o foco), Tipo (uma lista que abre, com os 10 tipos), Autores (etiqueta cinza com ✕ cada, "+ Autor"), Modelo e Idioma lado a lado — todos os campos com caixa (diferente da janela de configurações, porque num formulário curto a lista sem caixa parecia inacabada; Claude). À direita, a folha (fundo #EEF2FA/#1F2023): uma folha branca de 396 px, com sombra leve, que começa 26 px abaixo do topo e some por baixo da janela num degradê; dentro, o título digitado e as seções que o tipo traz, com texto de mentira. No pé, "Cancelar" e "Criar". **No tema escuro, a folha fica branca** (pedido do Francisco: "pode ser branca ou uma cor mais clara"), como a página do PDF — troca a folha escura da rodada 1 da R4b-5. (R4b-4; a folha branca no escuro, R4b-5.)
- **O vazio:** ver a seção 8 (os dois SVGs estão em `documentos/consulta/reforma-visual/`).
- **O menu ⋯** de um trabalho: menu branco de 236 px (linha #E3E7F0, canto de 10 px, sombra), linhas de 32 px com ícone e atalho à direita; três grupos separados por linha fina (Abrir, Renomear…, Duplicar, Mover para… / Travar as obras, Exportar…, Mostrar na pasta / **Apagar**, em vermelho). O ⋯ do cartão fica aceso enquanto o menu está aberto. (Claude, R4b-4.)
- **As janelas:** Importar (600 px; o arquivo escolhido num quadro claro, Título/Autores/Modelo, "O que veio" — uma linha por item com ícone e número); Exportar (520 px; os quatro formatos como uma escolha só, com o último arquivo de cada um e "Mostrar na pasta"; o PDF/A com o "?"; "Salvar em" com a pasta lembrada); Preferências (600 px, numa coluna só, sem a lista de assuntos — Aparência, Arquivos, Obras, "Sobre o Apud"; a frase do Crossref saiu); confirmação de apagar a pasta ou o modelo (440 px; o botão de confirmar em vermelho). (R4b-4.)
- **Os modelos:** a lista de "Seus modelos" e "Do Apud" (colunas Vem de, Estilo de citação, Usado em — como ligação, igual à Biblioteca). (R4b-4.)

### As ações perigosas, em vermelho

Pedido do Francisco: toda ação que apaga ou não tem volta fica vermelha. O vermelho é #C83C3C no claro (#C62828 na primeira versão, R4b-4, suavizado na R4b-5 a pedido do Francisco: "pode ser um pouco menos forte") e #F28B82 no escuro (opção A do Francisco, entre duas — a outra era o botão vermelho forte com letra branca, como no claro; no escuro o botão claro com letra escura é a regra do tema, como o botão azul). Botão de confirmar: vermelho cheio, letra branca (claro) ou #3B0A0A (escuro), peso 600. No menu e no botão de ícone: o texto e o ícone em vermelho; ao passar o mouse, o fundo #FEF3F2/#3D2A2B. Vale para "Apagar" no ⋯ de um trabalho, de uma pasta e de um modelo, para apagar uma obra e para a lixeira do cartão de "Selecionar". Desfazer, cancelar, fechar e destravar não contam. Isto muda o kit da marca v2, que deixava o vermelho de fora: ele entra só nas ações perigosas, nunca como cor da marca nem em avisos comuns. (R4b-4; o tom final, R4b-5.)

### O tema escuro

Cada cor dos quadros aprovados no claro foi trocada pelo par dela na tabela da seção 5 (onde a R4b criou uma cor sem par, o Claude criou o par escuro). A página do PDF, as prévias da tela Trabalhos e a folha de "Novo trabalho" continuam brancas nos dois temas. O modo foco no escuro: os três tons são o texto (#ECEDEF), o texto secundário (#A9AFBD) e #555962; a citação, #8EABFF na frase do cursor e #4C5C90 no resto. As sombras do escuro são pretas (rgba(0,0,0,…), mais fortes que as azuladas do claro); o halo do bloco selecionado é o azul claro a 16%. (R4a deu as primeiras cores do escuro; a R4b-5 fez o tema escuro inteiro das 28 telas da R4b-2 a R4b-4; a R4b-6 corrigiu o conjunto.)

### A janela de 1000 px

A regra da etapa 3 continua: abaixo de 1360 px, abrir uma coluna à direita tira a Estrutura e ajusta o texto uma vez (de 640 para 512 px no esboço; 580 para 512 px, com a largura nova da R4b-2); o texto nunca fica com menos de 500 px. O que o desenho novo acrescenta (Claude, R4b-5, salvo onde dito):

- **A Prévia, abaixo de 1360 px, abre por cima do texto, como uma camada** (com os mesmos 560 px, sombra do lado de dentro), e o texto não se mexe; **"Ampliar" põe a Prévia no lugar do texto**, com a página maior (1,25×); o mesmo botão, agora "Reduzir", volta à camada (Francisco, juntando as duas opções desenhadas — troca a regra da etapa 3, em que a Prévia tirava a Estrutura e ficava ao lado do texto, só na janela estreita). **Nota (R8d, 19/12/2026, escolha do Francisco que substitui a de 15/12/2026):** a Prévia nunca cobre o texto. De 1360 px para cima, como antes; de 1200 a 1359 px, ao lado do texto (encolhe se preciso, e a Estrutura sai enquanto ela está aberta); abaixo de 1200 px, no lugar do texto, com a troca "Texto | Prévia" no alto (Alt+P e o ícone da tira também trocam; "Ampliar" não aparece).
- A barra de ferramentas encolhe: os cinco botões de inserir viram "+ Inserir ▾"; "Ver elementos" vira só o ícone; o tipo do bloco com 112 px, a letra com 150 px.
- A barra da tabela encolhe (ver "Escrever", acima).
- As Referências e as Opções do bloco abrem com **340 px** (era 400 px a 1400 px); a Estrutura sai, e o texto fica com 512 px; pedir a Estrutura nessa hora a abre por cima do texto, com sombra.
- Na coluna de 340 px, **"Selecionar" vira um ícone** (`check-circle`), porque o texto não cabe ao lado das abas.
- O "Ver elementos" sem espaço: a etiqueta sobe para cima do bloco (regra geral, seção "A moldura").
- A janela de configurações cabe inteira a 1000 px (940 px, com 30 px de folga); a lista de assuntos só vira uma escolha abaixo de **uns 990 px** (a etapa 3 previa 1000 px).
- A tela Trabalhos e as pastas: três cartões por linha (cartões de no mínimo 236 px, 18 px entre eles).
- Cabem como estão: "Novo trabalho" (880 px), a lista de trabalhos, a Biblioteca, os modelos, Importar, Exportar e o cartão de "Selecionar".

### O que a R4b-6 acrescentou

A revisão do conjunto (15/12/2026, pedida pelo Francisco depois da R4b-5: "uma etapa para ver todas as decisões em conjunto") juntou, lado a lado, nos dois temas, todas as telas da etapa 4; corrigiu o que a revisão achou e desenhou o que faltava, sempre na estrutura que a etapa 3 já tinha decidido.

- **As correções da revisão** (nenhuma delas muda uma regra, só o desenho): a dica do mouse virou um cartão como os menus; o ícone das Preferências na Biblioteca passou a ser o da R4b-1; o círculo de "Selecionar" ficou um só (20 px) na tela Trabalhos e na coluna Referências; a lista da Biblioteca ganhou os nomes das colunas dentro da caixa e o ⋯ em cada linha, como as outras listas; as etiquetas ("faltam dados", "só neste trabalho", a pasta no cartão) ganharam canto de 6 px.
- **A Prévia, redesenhada:** com os ícones da Iconoir e a página na coluna de 560 px; o cabeçalho com "Prévia", "Ampliar" e o recolher (»); enquanto atualiza, o número da página dá lugar ao carregando pequeno com "atualizando".
- **Os dois carregandos** (**três desde a R16**: ver `sistema-de-design.md`, seção 4; a forma e o movimento são os da identidade visual, decisão 5b; aqui ficaram a cor e o lugar): o **grande** (a abelha escrevendo o favo, em cobalto, com "Montando as páginas…" embaixo, em #5A6072), na primeira montagem da Prévia e do PDF; o **pequeno** (as três palavrinhas e a abelha, 27 × 8 px), sempre antes do texto — "atualizando" no cabeçalho da Prévia, "Buscando no Crossref" embaixo do campo do DOI; no botão, "Montando o PDF" (na cor da letra do botão, sem mudar a largura).
- **O "@":** a lista abre embaixo da linha, com 452 px; primeiro "NESTE TRABALHO", depois "NA BIBLIOTECA" (cada obra com o ícone da estante); cada linha com autor em negrito, ano, o que distingue a obra e o título embaixo; a linha marcada em azul-claro; "+ Nova obra" sempre por último; no pé, "NA NORMA · ABNT (Monzelli, 2023)" e "Shift+Enter: autor na frase".
- **O formulário da obra**, na coluna Referências: "‹ Editar obra", o cadeado e o recolher no alto; a referência como vai sair, numa caixa cinza-clara, **na letra do Apud** (a caixa é para conferir o conteúdo; a letra de verdade é a da Prévia — decidido pelo Claude, em resposta a uma pergunta do Francisco); os campos com o nome em cima; "Mais dados ›"; no pé, "Cancelar" e "Salvar".
- **O que falta, em amarelo** (pedido do Francisco: "um destaque em amarelo em cada parte que falta, nada muito escandaloso"; depois, "mais sutil, pode tirar o texto 'falta'"): na caixa da referência, o que falta aparece entre colchetes, com fundo amarelo-claro ("[revista]", "[páginas]"); embaixo da caixa, uma linha cinza ("Faltam: revista e páginas"); o campo vazio que falta ganha uma faixa amarela de 4 px na borda esquerda, sem texto dentro (**trocada na R6j**, escolha do Francisco em 18/12/2026, por um ponto amarelo depois do nome do campo: ver `sistema-de-design.md`, "Campo"); só os campos que a norma exige para o tipo ganham a faixa; ao preencher, tudo isso some. A etiqueta "faltam dados" fica amarela (ver "Obras", acima).
- **O menu de um campo da barra e a coluna "Opções do bloco":** ver "Configurar", acima.
- **O Localizar e substituir** (pedido do Francisco: "pode funcionar como no Google Docs, ou uma versão simplificada"; **troca a barra da etapa 3, R3b**, que tinha a linha de substituir dentro da mesma barra do Ctrl+F): **Ctrl+F** abre uma barrinha no alto do texto, à direita — o campo "Localizar no texto" (com "1 de 6" dentro), as setas de anterior e próximo, o ⋯ (substituir e mais opções), o ✕. **Ctrl+H**, ou o ⋯, abre o cartão "Localizar e substituir": o campo "Localizar" (com "1 de 6") e as mesmas setas ao lado (no lugar dos botões "Anterior"/"Próximo"); o campo "Substituir por"; dois interruptores ("Diferenciar maiúsculas e minúsculas", "Ignorar acentos"); no pé, "Substituir" e "Substituir tudo". O cartão não tapa o texto inteiro. Fica de fora: as expressões regulares. As palavras achadas ficam em amarelo (a atual mais forte, com contorno; as outras mais claras — mantido da etapa 3). "Substituir tudo" continua mostrando o aviso com "Desfazer".
- **O Editor de modelo**, redesenhado como lugar próprio (opção A, entre três avaliadas por usabilidade — B era a janela de configurações, C uma mistura; **muda a decisão da etapa 3, R3d**, que previa a mesma janela de configurações com "Sobre o modelo" no lugar de "Trabalho"): cabeçalho com "Modelo: Univali", a etiqueta "Editando", "Vem de ABNT · usado em 5 trabalhos" (o número é uma ligação), e "Descartar"/"Salvar modelo" à direita. À esquerda, o índice "Regras do modelo", que recolhe: a busca, o filtro **"Só o que mudou"** (um interruptor com o número ao lado — só no Editor de modelo, porque nas configurações do trabalho as mudanças são pontuais e a janela já tem o assunto "Diferente da norma"), os assuntos com ícone e o número de mudanças em cobalto. No meio, o texto de exemplo com a barra de formatar em cima. À direita, a coluna das regras do bloco (os mesmos grupos "Aparência" e "Opções" de "Opções do bloco"). A Prévia abre no lugar da coluna das regras, e recolhe o índice. No pé, "Texto de exemplo" e "N mudanças por salvar", em cobalto. Nada se perde do editor de hoje: "Número da página" fica em "Página e texto"; "Citação longa" em "Citações"; "Depois do texto" (glossário, apêndice, anexo, índice) vira assunto próprio; "Idiomas" fica; "Geral" não entra (é um atalho da janela do trabalho).
- **As pastas com cor** (pedido do Francisco: "talvez a opção de mudar a cor da pasta seja interessante, ou adicionar um 'rótulo'"; **troca a recusa da R4a**, "uma cor por pasta"): cada pasta escolhe uma de seis cores no ⋯ dela (ver a tabela na seção 5); o cartão da pasta fica neutro (branco/#262626, com a linha comum), e a cor fica só no quadrado do ícone (suave no claro — fundo claro, desenho forte; cheia no escuro — cor clara com o desenho em #1B1C1F); no cartão do trabalho, o rótulo com o nome da pasta leva o fundo claro da cor e a letra na cor forte, peso 600. O Francisco pediu para refazer o claro depois de ver só o escuro, porque "as cores das pastas ficam melhor no modo escuro".
- **O interruptor**, peça nova que a R4b-6 precisou para "Só o que mudou": 34 × 20 px; desligado, branco com borda #7F89A1 e bolinha cinza; ligado, cobalto com bolinha branca.

## 8. O vazio

A ideia (Francisco, refinada em 14 rodadas, R4b-4): **a abelha saiu de casa.** O favo do logo fica apagado; no lugar da abelha (o fim da última linha) fica um anel de pontos; o voo sai dali em pontilhado, desce de leve, sobe, faz uma voltinha por cima e vai embora para cima e para a direita, onde está a abelha. Vale para todos os vazios do Apud ("Nenhum trabalho", a pasta vazia, a Biblioteca sem obras, a busca sem resultado e os outros) — troca o vazio da 0d-2 ("o favo apagado com a abelha parada", `v2-identidade-visual.md`, decisão 5b).

- O favo: o do logo, sem redesenho, em #CDD8F5 (claro) e #363D54 (escuro).
- O lugar vazio: 8 pontos num círculo de raio 5,6 (escala do favo de 96 px) em volta do lugar da abelha, na cor mais clara do rastro.
- O voo: uma curva lisa só (B-spline), sem trecho reto nem quina, com uma voltinha em forma de gota por cima do caminho, cruzando-o num ponto só. 26 pontos, à mesma distância uns dos outros, em degradê (ver a tabela de cores, seção 5); nunca menores que 0,95 px na tela.
- A abelha: o raio da abelha do logo (6,58 na escala de 96 px), na cor de destaque do tema, um passo adiante do último ponto, na direção do voo.
- Os tamanhos: 96 px nas telas inteiras, 64 px em colunas e janelas, sempre o mesmo desenho reduzido por igual. A posição não é centrada pela largura total: o centro ótico é x = 57 (escala de 96 px), alinhado com o centro do título. Os espaços: na tela inteira, 24 px do desenho ao título (18 px, peso 600) e 20 px do título aos botões (36 px de altura); em coluna, 16 px, título de 15 px, 14 px até os botões.
- **Parado, sem animação** (o Francisco achou a versão animada "demais").
- Os arquivos prontos estão em `documentos/consulta/reforma-visual/vazio-claro.svg` e `vazio-escuro.svg` (96 px; decisão do Claude: são material da marca para o código da etapa 6, e não documento interno). O voo foi feito com uma B-spline cúbica uniforme (pontas repetidas) sobre estes pontos de controle, na escala do favo de 96 px: (66,6; 79,6), (82; 83,5), (94; 84), (106; 79), (114; 68), (112; 56), (103; 53), (97; 60), (102; 73), (113; 79), (123; 74), (130; 65), (135; 57).

**O que foi recusado no caminho do vazio:** as linhas centralizadas e a folha com o favo escrito ("equalizador", contra o kit); o favo apagado com a abelha no começo, o voo até o botão animado, uma família de quatro abelhas e flores; o voo parado até o botão e a célula sendo escrita ("sem personalidade"); a padronagem ao fundo e a colmeia sendo escrita; o voo longo por cima do favo; os voos sem voltinha ("a voltinha dá a personalidade da abelha"); a voltinha como círculo; a voltinha por baixo; os voos com trechos retos.

## 9. Os sinais (resumo da R4b-6)

Uma confusão nos quadros novos (um ponto azul posto por engano no valor diferente do modelo, já recusado na R4b-3) levou o Claude a propor o ponto como regra geral; viu que isso desfazia a R4b-3 e voltou atrás antes da aprovação. **Nenhuma regra nova saiu disto** — as regras já estavam decididas (R4b-2, R4b-3, R4b-4); esta tabela só as junta:

| Sinal | Quer dizer |
| --- | --- |
| O valor em cobalto e negrito; o ⚙ do bloco em cobalto; "Na ABNT: …" em cinza ao lado, onde cabe | O que você mudou (diferente do modelo). Não é erro |
| Fundo azul-claro (#E6ECFB) com a letra em cobalto | Onde você está, ou o que está marcado (o assunto aberto, o título na Estrutura, a linha de um menu, com o ✓) |
| O botão branco, em relevo, dentro da faixa cinza; o interruptor azul quando ligado | Uma escolha entre poucas; liga e desliga |
| Letra em cobalto, sem fundo | Uma ação. A ação principal é o botão cobalto cheio, um só por peça |
| A marca cobalto com fundo, dentro do texto | Uma citação |
| O ponto | Só no "Salvo" (a abelha é o ponto, um só por tela) |
| O vermelho | Só o que apaga ou não tem volta |
| O amarelo | O que falta numa obra; e as palavras achadas pelo Localizar |

## 10. M-75, M-76 e M-28

- **M-75, as bordas dos campos e dos cartões quase não se veem:** a borda de campo, de botão e de círculo passa a #7F89A1 (claro) e #7D8393 (escuro) — 3,5:1 e 4,0:1, acima de 3:1 (Claude, R4b-5; os cinco acertos estão na seção 5). As linhas de divisória (cartões, listas, tabelas, gavetas, a barra de rolagem) ficam abaixo de 3:1 de propósito, porque o conteúdo ao redor já mostra o que é cada coisa; a regra do WCAG de 3:1 vale só quando a borda sozinha mostra onde fica um controle.
- **M-76, alvos pequenos:** a área de clique de qualquer botão tem no mínimo 24 × 24 px, mesmo que o desenho seja menor (o selo "APA", o ✕ do autor na etiqueta, "Desfazer" no aviso, as ligações "Usada em" e "Mostrar na pasta", "Sobre o Apud", a linha do "+"); a alça de arrastar já nasceu com 24 × 30 px no desenho novo. O desenho não muda; a área de clique cresce por dentro do espaço que já existe (Claude, R4b-5).
- **M-28, o espaço antes da pontuação:** o fundo da citação deixa de ocupar lugar no texto (a margem lateral interna compensa) e o ponto final encosta no parêntese (Claude, R4b-3).

## 11. O que foi recusado no caminho (por assunto, para ninguém propor de novo sem saber)

- **O cabeçalho da tela de escrita (R10c):** o cabeçalho de uma linha só, com os menus subindo para a altura dos botões da janela (não cabia tudo na janela estreita).
- **Um terceiro tema, "claro simples" (R10c):** com menos cores. O Francisco viu duas versões, "um toque de mel" e "só tinta", e decidiu não seguir com a ideia.
- **A direção geral (R4a):** três direções na rodada 1 e três na rodada 2 ("cara de app feito pelo Claude"); o grafite como cor de destaque; o favo de progresso e o voo da abelha da citação à referência (já recusados antes da etapa 4, no plano).
- **A tela Trabalhos (R4a):** a barra lateral, o painel do trabalho escolhido, a faixa de destaque no alto; a pasta desenhada com folhas, uma cor por pasta (recusada aqui, aceita depois na R4b-6), a barra do alto em cobalto, as pastas em cobalto cheio, duas versões "polidas" sem a caixa dos cartões.
- **O tema de abelha (R4a):** o ponto em cada ícone, o voo pontilhado como divisória e no estado vazio (a ideia do vazio em si foi aceita depois, na R4b-4, só não como divisória), a "dança" no carregando, as cores em favo, o ponto na aba atual.
- **Os ícones (R4b-1):** três famílias desenhadas do zero (com o ponto da abelha; com o ângulo do favo e o hexágono; em dois tons); as bibliotecas Phosphor, Solar e Feather; uma figura nova para "Opções do bloco" (o Francisco preferiu deixar como estava).
- **A Abertura e a barra da tabela (R4b-2):** nenhuma rejeição registrada além do caminho natural das rodadas.
- **"Diferente da norma" (R4b-3):** o ponto (cheio, anel, em amarelo, âmbar, violeta, turquesa), o sublinhado pontilhado, o sinal "≠", a seta de voltar (em azul e em cinza), o lápis, quatro desenhos com a abelha e o favo.
- **"Novo trabalho" (R4b-4):** a lista de tipos à esquerda com as seções ao lado; o título grande sem caixa com a folha pequena ("cara de protótipo"); a galeria de miniaturas e a capa com a primeira página; a folha pequena com a estrutura "como no editor"; só o formulário, sem a folha.
- **O vazio (R4b-4):** ver a lista completa na seção 8.
- **O vermelho (R4b-4 → R4b-5):** o botão vermelho forte com letra branca no tema escuro (ficou a versão clara, com letra escura); o tom #C62828 no claro (suavizado para #C83C3C).
- **A janela de 1000 px (R4b-5):** a Prévia estreita ao lado do texto, sem virar camada (a letra da página ficaria com uns 7 px).
- **O Editor de modelo (R4b-6):** a opção B (a mesma janela de configurações) e a opção C (uma mistura) — ficou a A, o editor de texto redesenhado.
- **As pastas com cor (R4a):** "uma cor por pasta" foi recusada na R4a e aceita depois, com um desenho diferente (o rótulo, e não a pasta inteira colorida), na R4b-6; das duas opções da R4b-6 (A, o rótulo; B, só um sinal de cor sem texto), ficou a A.

## 12. O que veio de cada referência do Francisco

Só onde os sete registros dizem.

| Referência | O que veio |
| --- | --- |
| **iA Writer** | Os três tons do modo foco, com a hierarquia importando mais que o contraste máximo fora da frase do cursor (R4b-2). |
| **Google Docs** | O jeito do Localizar e substituir: a barrinha do Ctrl+F e o cartão do Ctrl+H, com as setas de anterior e próximo ao lado do campo "Localizar" (R4b-6). |
| **A janela de configurações do Claude** | Citada como referência de partida para a janela de configurações do Apud já na etapa 3 (`reforma-decisoes-ux.md`); a etapa 4 só desenhou essa disposição (ícones nos assuntos, listas sem caixa) sem citar novas referências do Francisco para ela. |

Os sete registros da etapa 4 não citam o Bear, o Ulysses, o Notion, o Obsidian, o Zotero nem o Word, além do que a etapa 3 já tinha registrado em `v2-ux-referencias.md`.

## 13. O que fica para a etapa 5, para a etapa 6 e em aberto

**Para a etapa 5, o sistema de design:** a tabela de cores dos dois temas, as medidas e as peças desenhadas aqui viram as variáveis de `src/tema/tema.css` e o artefato Design System; a escala que junta as medidas soltas (a R4b-6 contou, nas telas do tema claro, 12 tamanhos de letra, 7 cantos, 9 alturas de botão e 16 sombras diferentes); as peças ainda não desenhadas (os menus "Inserir ▾" e "Tabela ▾" abertos, o "?", a faixa "Modelo mudou", as janelas de juntar obras e de destravar); o interruptor, peça nova da R4b-6.

**Para a etapa 6, o código de tela:** tudo o que este documento descreve — a troca dos ícones de `src/editor/icones.tsx` e `src/telas/IconeDoTipo.tsx` pela Iconoir (e os quatro da Lucide, e os quatro desenhados); a IBM Plex Sans no aplicativo; a área de clique de no mínimo 24 × 24 px em todo botão; os cinco comportamentos do modo foco (o primeiro, a linha do cursor parada, pede cuidado com a rolagem); M-28; a barra de ferramentas e a barra da tabela a 1000 px, a coluna de 340 px e o "Selecionar" como ícone nela; as licenças novas (Iconoir MIT, Lucide ISC, IBM Plex OFL) na janela "Sobre o Apud"; e o que a R4b-6 deixou pronto para o código: as correções da revisão, a Prévia e os carregandos nos lugares desenhados, o Localizar e substituir novo, o formulário da obra com o que falta em amarelo, o Editor de modelo redesenhado e a cor das pastas (um dado novo na pasta).

**Em aberto, sem prazo:** os detalhes de abelha e colmeia que dessem mais personalidade ao aplicativo (R4a). O vazio (seção 8) foi a única ideia de abelha que deu certo na etapa 4; as outras (ponto em cada ícone, voo como divisória, "dança" no carregando, cores em favo) foram recusadas (seção 11).

**O que a etapa 5 já fez (nota de 16/12/2026):** a R5a desenhou as seis peças que faltavam (os menus "Inserir ▾" e "Tabela ▾", o "?", "Modelo mudou", juntar obras e destravar as obras) e a R5b a escala; tudo está em `sistema-de-design.md`. A **R5d** pôs no `src/tema/tema.css`, ao lado das variáveis de antes, as cores com nome, a escala, as sombras, o movimento e a letra IBM Plex Sans (os arquivos e os `@font-face`), sem trocar o uso de nenhuma: a tela saiu igual. Falta da etapa 5 a R5e (as peças comuns). A etapa 6 usa as variáveis novas tela por tela.

**Nota de 21/12/2026 (R11d, as teclas):** escolhidas a tecla suave (cinza-clara, sem borda) e só o que não é óbvio. Recusadas pelo Francisco: a tecla com borda e a tecla só como palavra em negrito, sem caixa. A peça está na ficha do sistema de design, seção 5, "Teclas".
