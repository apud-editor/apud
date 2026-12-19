# R7a: a revisão final da escrita

Feita em 19/12/2026 (Opus 5.5), sobre o `main` do PR #236. **Nenhuma linha de código mudou:** esta parte só olhou, mediu e leu.

**Como foi olhado.** A prévia do navegador (`npm run dev`) num Chrome de verdade, controlado pelo Playwright (um programa que clica, digita e tira fotos sozinho), com o axe-core (um conferidor automático de acessibilidade) e o `ts-prune` (que acha código que ninguém usa) numa pasta temporária, fora do projeto. Nos dois temas, a 1400 × 900 e a 1000 × 760 px, com e sem "Reduzir o movimento", e pelo teclado. Os trabalhos foram só os de teste: o "Trabalho de teste do Apud" (`npm run trabalho-de-teste`) e `testes/exemplos/abertura-por-dentro.apud` (para o "Modelo mudou"). As fotos estão em `documentos/revisao-final/fotos/R7a/`, a 2×.

**O peso:** **alto** impede uma tarefa ou perde dados; **médio** atrapalha uma tarefa comum; **baixo** é acabamento. Cada problema diz **o que é**, **onde** (a tela e o arquivo), **por quê** (a regra, a decisão ou a ficha que ele fere, ou o defeito), **onde mais** aparece e, no fim, uma linha com o caminho provável. Nenhuma solução está desenhada aqui.

## Resumo

| Peso | Quantos |
| --- | --- |
| Alto | 1 |
| Médio | 12 |
| Baixo | 25 |
| **Total** | **38** |

**Os cinco mais graves**
1. **A janelinha da citação com duas obras não cabe na tela** (C1, alto): a 1000 × 760 px, "Remover citação", "Mais opções…" e "OK" ficam cortados e não há como chegar a eles.
2. **Enter para sair de uma lista põe o cursor no começo do bloco de baixo** (E1, médio): a frase seguinte entra no título que vem depois.
3. **O Tab dentro do texto leva o foco para a lista de referências** (M3, médio): o texto rola até o fim, e o que se digita depois se perde.
4. **"Ampliar" na Prévia mostra outra página** (P1, médio): da página do cursor (18) para a 25.
5. **Escolher um item dos menus Exibir, Editar ou Arquivo deixa o foco no menu** (M1, médio): o cursor não volta ao texto, e a próxima letra não entra.

## 1. A moldura

**M1. Depois de um item de menu, o foco fica no nome do menu** · médio
- **O que é:** escolher com o mouse um item de Exibir ("Ver elementos", "Estrutura"), Editar ("Colar só o texto") ou Arquivo ("Travar as obras deste trabalho") deixa o foco no nome do menu ("Exibir", "Editar", "Arquivo"). O cursor não volta ao texto: a próxima tecla não escreve nada. No Inserir, o foco volta ao texto, como deve.
- **Onde:** os menus do cabeçalho (`src/telas/menus.ts`, a peça `Menu`).
- **Por quê:** regra 9 (nada tira a pessoa do texto sem ela pedir) e a decisão da R3a ("ao fechar, o foco volta para onde estava, quase sempre o mesmo ponto do texto").
- **Onde mais:** em todos os itens que não abrem janela nos três menus. Pelo atalho (Alt+V, por exemplo) o foco fica no texto.
- **Caminho provável:** devolver o foco ao texto depois de uma ação de menu, como o Inserir já faz.

**M2. São 10 paradas do Tab até o texto, e não 8** · baixo
- **O que é:** do símbolo do Apud até o texto: símbolo, nome do trabalho, selo do modelo, Exportar, Modo foco, menus, barra, Estrutura, "Abertura" e "+ Adicionar". São 10 paradas antes do texto; a conta da seção 6 de `reforma-decisoes-ux.md` é 8 (9 com a marca de estado).
- **Onde:** a tela de escrita, 1400 e 1000 px. A linha da Abertura soma duas paradas.
- **Por quê:** a conta da seção 6 (do primeiro botão até o texto).
- **Caminho provável:** decidir se a linha da Abertura conta como uma parada só.

**M3. O Tab dentro do texto pula para a lista de referências** · médio
- **O que é:** no texto, o Tab não fica no parágrafo: o foco vai para a primeira referência da lista de referências do texto, lá no fim do trabalho. O texto rola até ela, o cursor some, e o que se digita depois não entra em lugar nenhum. Cada uma das 27 referências é uma parada do Tab (`tabindex="0"` em `.lr-ref`) antes da tira e da barra de estado.
- **Onde:** a lista de referências no texto (`src/telas/ListaDeReferenciasNoTexto.tsx`).
- **Por quê:** regra 9 e o teclado da R3a (o texto é uma parada só).
- **Onde mais:** no título de uma tabela nova (o Tab devia ir à primeira célula, e vai para as referências), no modo foco (Tab vai para uma referência, e o Esc sai do foco com o foco preso nela). Entre as células de uma tabela o Tab anda direito.
- **Foto:** `moldura-tab-no-texto-vai-para-as-referencias-1000-claro.png`.
- **Caminho provável:** as referências do texto não entram no Tab de fora (só nas setas, ou só quando o cursor chega nelas).

**M4. A barra de ferramentas e a tira de ícones estão fora dos pontos de referência** · baixo
- **O que é:** o axe aponta a barra (`.md-barra`) e a tira (`.md-tira`) fora de qualquer ponto de referência (as "regiões" que o leitor de tela usa para pular de área em área). As regiões da tela são: o cabeçalho (`header`, sem nome), a "Estrutura do trabalho" (`nav`), o texto (`main`), a "Abertura do trabalho" (`section`), as duas barras com papel de `toolbar` ("Formatação do texto" e "Painéis") e o "Estado do trabalho" (`footer`). Fora isso, o axe não achou nada na tela de escrita, nos dois temas.
- **Onde:** `src/telas/TelaDoTrabalho.tsx`, a moldura.
- **Por quê:** a pendência 6 do grupo R2d (os pontos de referência de cada tela), que a R6a deixou para o fim.
- **Onde mais:** no Editor de modelo, o mesmo.
- **Caminho provável:** a barra e a tira dentro de uma região com nome.

**M5. O nome da letra corta sem reticências a 1000 px** · baixo
- **O que é:** o campo da letra mostra "Times New Roma", sem o "…".
- **Onde:** a barra, a 1000 px, nos dois temas.
- **Por quê:** a ficha (o texto que não cabe termina em "…").
- **Caminho provável:** o campo com o mesmo corte das outras peças.

**M6. "Lista de referências" quer dizer duas coisas** · baixo
- **O que é:** no menu Referências, "Abrir a lista de referências (Alt+R)" abre a gaveta das obras. No Inserir, "Lista de referências" é a lista que sai no fim do texto.
- **Onde:** `src/telas/menus.ts`.
- **Por quê:** regra 8 (o nome diz o que o botão faz).
- **Caminho provável:** o item do menu com o nome da gaveta ("Referências" ou "Obras").

**M7. "Adicionar à abertura…" mora no menu Modelo** · baixo
- **O que é:** o item que põe uma peça na Abertura está no menu Modelo, e não no Inserir.
- **Onde:** `src/telas/menus.ts`.
- **Por quê:** regra 4 (um só jeito de inserir) e a decisão de que a "/" e o Inserir são a mesma lista (R3b).
- **Onde mais:** ver E3.

## 2. Escrever

**E1. Enter num item vazio de lista leva o cursor ao bloco de baixo** · médio
- **O que é:** escrevendo uma lista no meio do texto, o Enter no último item vazio não cria um parágrafo: o item some e o cursor vai para o **começo do bloco de baixo**. A frase seguinte entra grudada no começo do parágrafo ou do título que vem depois. Na foto, "depois" entrou no título "Introdução" ("1 depoisIntrodução"), e a Estrutura e o sumário passaram a mostrar o nome errado.
- **Onde:** `sairDaListaParaOTextoDeBaixo` em `src/editor/extensoes.ts` (da R0c-6, de propósito: "em vez de criar um parágrafo vazio no meio, que não sai no PDF").
- **Por quê:** regra 9 (o caminho acompanha quem escreve). No Word e no Google Docs, esse Enter cria um parágrafo novo.
- **Onde mais:** em toda lista de um nível seguida de um parágrafo ou de um título (testado em quatro lugares do trabalho). Dentro da citação longa, ou antes dela, o Enter cria o parágrafo direito. O Ctrl+Z desfaz.
- **Foto:** `escrever-enter-na-lista-entra-no-titulo-1400-claro.png`.
- **Caminho provável:** decidir com o Francisco se o Enter cria o parágrafo (como nos outros editores).

**E2. "/tabela 2x3", Alt+N e Alt+T não existem** · médio
- **O que é:** a decisão da R3b promete "/tabela 2x3" (a tabela já no tamanho), Alt+N (a nota) e Alt+T (a tabela). Hoje a lista da "/" fecha no espaço, e "/tabela" cria uma tabela 3 × 3. Alt+N e Alt+T não fazem nada (a R6b já tinha anotado que não existiam).
- **Onde:** a "/" (`src/editor/Editor.tsx`, `src/editor/blocos.ts`) e os atalhos do editor.
- **Por quê:** a conta da T2 (seção 6): 8 passos, todos pelo teclado. Hoje são uns 10, e a nota ou o tamanho da tabela pedem o mouse ou mais passos ("/nota" e Enter; tirar uma linha da tabela).
- **Caminho provável:** decidir se os três entram ou se a conta da T2 muda.

**E3. A "/" e o Inserir não põem as peças da Abertura** · médio
- **O que é:** "/resumo", "/capa" e "/sumário" dizem "Nada encontrado". As peças da Abertura só entram pelo "+ Adicionar" da linha "Abertura", pelo "+" entre as peças e pelo Modelo › "Adicionar à abertura…".
- **Onde:** `src/editor/lista-de-inserir.ts` e a "/".
- **Por quê:** a conta da T4a (4 passos pela "/", 0 trocas de mão) e a regra 4. Pelo "+ Adicionar", a conta é a outra da tabela: 8 passos.
- **Caminho provável:** decidir com o Francisco se a "/" traz o grupo "Abertura".

**E4. A dica do mouse no texto não some quando se escreve** · baixo
- **O que é:** com o mouse parado sobre o número de um título ("Número posto pelo modelo") ou sobre a linha "Página nova" ("Página nova, definida pelo modelo. Clique e aperte Delete para tirar só deste título."), a dica abre e fica por cima da linha de baixo enquanto se digita. Ela só some quando o mouse sai. Fora disso, a dica aparece na hora certa: 500 ms depois do mouse, nada nas citações.
- **Onde:** `src/pecas/DicaDoMouse.tsx`, `DicasDoApp` (o `aoTeclar` só marca as teclas de andar; nenhuma tecla fecha a dica).
- **Por quê:** a pergunta do prompt ("não atrapalha quem escreve") e a regra 9. A frase da "Página nova" é também uma explicação (regra 8).
- **Onde mais:** em toda dica de dentro do texto: a nota, a referência cruzada, o termo do índice.
- **Foto:** `escrever-dica-sobre-o-texto-1400-claro.png`.
- **Caminho provável:** a dica fecha com qualquer tecla que escreve.

**E5. Esc grava a nota, mas descarta a citação** · médio
- **O que é:** na janelinha da nota de rodapé, o Esc, o ✕ e o clique fora **gravam** a nota, e só "Cancelar" descarta. Na janelinha da citação, o Esc **descarta** a mudança, e o ✕ e o clique fora gravam (testado: a página 99 escrita some com o Esc e fica com o ✕). A nota tem ainda "Cancelar" e "Inserir nota", o "OK" que a regra da janelinha tirou.
- **Onde:** `src/editor/JanelaDaNota.tsx` e a janelinha da citação (`src/editor/`).
- **Por quê:** regra 5 (janela, janelinha e menu têm um só comportamento) e a decisão da R3a ("Janelinha: não há 'OK'; toda mudança vale na hora").
- **Onde mais:** a janelinha da citação também tem "OK" (ver C2).
- **Foto:** `escrever-nota-com-ok-1400-claro.png`.
- **Caminho provável:** um só sentido para o Esc nas janelinhas, decidido com o Francisco.

**E6. Apagar vários blocos não dá aviso com "Desfazer"** · baixo
- **O que é:** com três blocos marcados (Shift+↓), o Delete apaga e deixa um parágrafo vazio no lugar, sem o aviso com "Desfazer" que a R3b prometeu. O Ctrl+Z traz tudo de volta.
- **Onde:** o editor, vários blocos (`src/editor/mover.ts` e o Delete).
- **Por quê:** a decisão da R3b ("Apagar: Delete, com aviso e 'Desfazer'").

**E7. O rótulo da margem corta e fala em código** · baixo
- **O que é:** o bloco do cursor mostra, na margem, "Título 1 · só este: num…", mesmo sem "Ver elementos". Inteiro, o texto é "só este: numerar sozinho (+1)", que não diz nada a quem escreve.
- **Onde:** os rótulos do "Ver elementos" (`src/telas/moldura/useTextoNoLugar.ts` e o editor).
- **Por quê:** regra 8 (a tela se explica sozinha).
- **Onde mais:** "Parágrafo só este: alinhamento".
- **Foto:** `escrever-ver-elementos-rotulos-1000-escuro.png`.

## 3. A Abertura, a tabela e as figuras

**A1. Dois "+" quase no mesmo lugar, e o mouse sempre acerta o de baixo** · médio
- **O que é:** entre a última linha de uma faixa e a primeira da seguinte (Autoria → Título; Subtítulo → Cidade), há duas zonas do "+" de 10 px que se sobrepõem, e os dois círculos de 20 px ficam a 9 px um do outro. Em qualquer ponto o clique acerta "Pôr uma linha no Meio, no começo": o "Pôr uma linha depois de Autoria" (o fim do Topo) não se alcança pelo mouse, só pelo Tab.
- **Onde:** a Abertura aberta, capa e folha de rosto (`src/telas/FolhaEmFaixas.tsx`, `.ab-vao`, `.ab-mais`).
- **Por quê:** o pedido do prompt (ver se alguém clica numa coisa e acerta outra) e a regra 1 (o que se cria se edita no lugar).
- **Foto:** `abertura-mais-sobrepostos-1400-claro.png`.
- **Caminho provável:** um "+" só entre duas faixas, ou zonas que não se cobrem.

**A2. A zona do "+" cobre a borda das linhas e encolhe a alça** · baixo
- **O que é:** cada zona do "+" passa por cima dos 4 px de baixo da linha de cima. A alça ⠿ de cada linha fica com 21 × 29 ou 29 × 19 px de área de clique, abaixo dos 24 × 24 px (M-76). É o que o `scripts/medir-areas-de-clique.mjs` lista como "coberto".
- **Onde:** a Abertura, todas as linhas e o ⚙ das peças.
- **Por quê:** M-76 (24 × 24 px no mínimo).

**A3. "+ Adicionar" tem frase de explicação e não tem busca** · baixo
- **O que é:** na lista do "+ Adicionar", "Página em branco" traz embaixo "Entra logo depois da capa; arraste pela alça para outro lugar; pode levar um PDF pronto". E escrever não filtra a lista, ao contrário da "/".
- **Onde:** `src/telas/MenuDeAdicionar.tsx`.
- **Por quê:** regra 8 (sem frases fixas embaixo dos itens de menu) e a R3b ("a mesma busca").
- **Foto:** `abertura-adicionar-com-frase-1400-claro.png`.

**A4. A tabela larga não se rola pelo teclado** · baixo
- **O que é:** a tabela mais larga que a coluna rola na horizontal dentro do quadro, mas o quadro não recebe o foco: pelo teclado não se vê o resto (axe, `scrollable-region-focusable`).
- **Onde:** o editor, a 1000 px, a tabela "Atividades da equipe".
- **Por quê:** a acessibilidade pelo teclado (WCAG 2.1.1).

## 4. O modo foco e o Localizar

**F1. O Localizar não acha o que está nas citações nem na Abertura** · médio (a pendência 32)
- **O que é:** "Silva" dá "1 de 1" num trabalho com dezenas de citações de Silva; "Itajaí" (na capa) dá "0 de 0". Quem quer achar onde citou um autor não consegue pelo Ctrl+F.
- **Onde:** `src/editor/` (o Localizar, R6d).
- **Por quê:** é a pendência 32. No uso, incomoda, sobretudo nas citações.
- **Onde mais:** as notas de rodapé, o mesmo.

**F2. O cartão do Ctrl+H cobre a ponta das linhas** · baixo
- **O que é:** a 1400 px, o cartão "Localizar e substituir" encosta na coluna do texto e cobre uns 5 px da ponta direita das linhas.
- **Onde:** `src/editor/TelaDoLocalizar.tsx`.

O modo foco em si está como a decisão pede (ver "O que funciona bem"). O Tab no foco é o M3.

## 5. A Prévia

**P1. "Ampliar" mostra outra página** · médio
- **O que é:** com o cursor na Introdução, a Prévia mostra a página 18 de 33. "Ampliar" passa para a página 25, e o lugar do cursor some. "Reduzir" volta à 18.
- **Onde:** a Prévia (`src/telas/moldura/useAmpliacaoDaPrevia.ts`, `src/estilo/previa.css`).
- **Por quê:** a decisão da R3a (a Prévia acompanha o cursor) e a regra 9.
- **Foto:** `previa-ampliar-muda-de-pagina-1400-claro.png`.
- **Caminho provável:** guardar a página, e não a altura da rolagem, ao ampliar.

**P2. A 1000 px, a Prévia por cima esconde o cursor** · médio
- **O que é:** a 1000 px, a Prévia abre por cima do texto e a Estrutura fica aberta. Sobram uns 80 px do texto à vista entre as duas, e a linha do cursor fica embaixo da Prévia: dá para continuar escrevendo, mas sem ver.
- **Onde:** `src/telas/moldura/lugar-do-texto.ts` (decisão da R6e: "a Estrutura fica aberta quando a Prévia é camada").
- **Por quê:** a regra 9 e a decisão da R3a ("o texto nunca fica com menos de 500 px").
- **Foto:** `previa-por-cima-cobre-o-cursor-1000-escuro.png`.
- **Caminho provável:** decidir se a Prévia como camada fecha a Estrutura, ou se o texto vai para o lado.

**P3. "Página 18 de 33" e a folha com o número 2** · baixo
- **O que é:** o alto da Prévia conta as folhas desde a capa ("Página 18 de 33"), e a folha mostra o número da norma ("2"). Lado a lado, os dois números confundem.
- **Onde:** o cabeçalho da Prévia (R6e).

**P4. A Prévia abre numa página e pula para outra** · baixo
- **O que é:** ao abrir, ela mostra a página 7 e, uns 3 s depois, pula para a 18, a do cursor.
- **Onde:** a Prévia.

## 6. Citar

**C1. A janelinha da citação com duas obras não cabe na tela** · **alto**
- **O que é:** a 1000 × 760 px, com duas obras, a janelinha abre para cima, por cima do cabeçalho e dos menus, e o pé ("Escrever à mão…", "Remover citação", "Mais opções…" e "OK") fica **cortado**: a janelinha não rola por dentro, e não há como chegar a esses botões. A 1400 × 900 px, ela abre para baixo e o "OK" fica embaixo da barra de estado.
- **Onde:** a janelinha da citação (`src/editor/`, R6i).
- **Por quê:** regra 5 ("só o miolo da peça rola; o título e os botões ficam parados") e a decisão da R3c (perto do pé da tela, o texto rola para a janelinha caber).
- **Onde mais:** em toda citação com duas obras ou mais, perto do alto ou do pé da tela.
- **Fotos:** `citar-janelinha-cortada-1000-claro.png`, `citar-janelinha-ok-sob-a-barra-de-estado-1400-claro.png`.
- **Caminho provável:** a altura da janelinha presa à tela, com o miolo rolando.

**C2. A janelinha da citação tem "OK" e uma linha sem explicação** · baixo
- **O que é:** a janelinha tem "OK" e "Remover citação" em vermelho no pé. Cada obra tem a linha "tirar da lista de referências", que não diz se tira a obra da citação ou da lista do fim do trabalho.
- **Onde:** a janelinha da citação.
- **Por quê:** a R3a (janelinha sem "OK") e a regra 8.

**C3. Alt+R põe o foco no cadeado** · baixo
- **O que é:** a gaveta Referências abre com o foco em "Travar as obras deste trabalho", e não na busca. Quem abre para procurar uma obra precisa de mais um Tab, e um Enter distraído trava as obras (o aviso tem "Desfazer").
- **Onde:** a gaveta Referências (`src/telas/Gaveta.tsx`).
- **Por quê:** a R3a ("a coluna leva o foco para ela") e o que a gaveta serve a fazer.

**C4. A 1000 px, dois botões da gaveta ficam sem nome** · médio
- **O que é:** a 1000 px, Importar e Exportar da gaveta Referências mostram só o ícone, e o leitor de tela não ouve nome nenhum (axe, `button-name`, crítico).
- **Onde:** `.ob-g-acoes` em `src/telas/Gaveta.tsx` (a gaveta Referências, R6m-2: "a 1000 px, Importar e Exportar ficam só com ícone").
- **Por quê:** acessibilidade (WCAG 4.1.2) e M-72 (cada botão de ícone tem nome).
- **Caminho provável:** o texto escondido só da vista, e não do leitor de tela.

## 7. Configurar

**G1. A amostra da página do bloco tira as citações** · baixo
- **O que é:** a folha pequena no alto da página do bloco mostra "Segundo , ele co-meça", sem a citação e com a vírgula solta. Os parágrafos vizinhos, apagados de propósito, falham o contraste no axe porque são texto.
- **Onde:** Configurações › página do bloco (Alt+O; a amostra da R6k).
- **Por quê:** a amostra devia mostrar o texto como sai.
- **Foto:** `configurar-amostra-sem-citacoes-1400-claro.png`.

**G2. "Espaço antes: nenhuma"** · baixo
- **O que é:** o valor vazio do espaço aparece como "nenhuma" (o campo é "Espaço").
- **Onde:** `src/editor/painel-controles.ts:46`, `src/editor/janelinha.ts:281`.

**G3. Na prévia do navegador, o aviso "O modelo mudou" nunca aparece** · baixo
- **O que é:** ao abrir um trabalho com o modelo antigo (`abertura-por-dentro.apud`), só a marca "Modelo mudou" aparece no cabeçalho. O aviso com "Ver o que mudou" não vem.
- **Onde:** `src/telas/TelaDoTrabalho.tsx:1400`. O efeito guarda a pergunta num `ref` e devolve o `avisar` como limpeza. No `npm run dev`, o React roda o efeito duas vezes (o `StrictMode`): a limpeza fecha o aviso e o `ref` impede que ele volte. No programa instalado o efeito roda uma vez só, e o aviso deve aparecer (não visto daqui).
- **Por quê:** a decisão da R3a ("um aviso pergunta e some sozinho"). As partes que olharam esta tela no navegador não podiam ver o aviso.
- **Onde mais:** outro efeito com o mesmo jeito, se houver.

**G4. A coluna de regras do Editor de modelo é outra tela de configurar** · médio (a pendência 39a)
- **O que é:** no Editor de modelo, a coluna "Regras: Parágrafo" mostra o nome em cima do campo, o alinhamento numa lista ("justificado") e a frase "Muda o modelo ABNT (cópia): vale em todo trabalho que o usa.". Nas Configurações do trabalho, a mesma coisa é uma linha com o nome à esquerda e quatro botões de ícone para o alinhamento.
- **Onde:** `PainelCompleto` e `PainelDoCursor` (`src/editor/`).
- **Por quê:** regra 5, a decisão "um controle por tipo de valor" (R3d) e a regra 8 (a frase).
- **Foto:** `editor-de-modelo-coluna-de-regras-1400-claro.png`.

**G5. Editor de modelo: "ainda não salvo" e "Nada por salvar"** · baixo
- **O que é:** o cabeçalho diz "ainda não salvo" e a barra de estado diz "Nada por salvar", ao mesmo tempo, antes de mexer em qualquer coisa.
- **Onde:** `src/telas/EditorDeModelo.tsx`.

**G6. A alça e o ⚙ encostam na margem estreita** · baixo
- **O que é:** quando a margem é estreita (no Editor de modelo a 1400 px com as duas colunas, ou a 1000 px com a Estrutura), a alça e o ⚙ ficam colados ("⠿⚙").
- **Onde:** `src/telas/moldura/useTextoNoLugar.ts`.
- **Foto:** `escrever-ver-elementos-rotulos-1000-escuro.png`.

**G7. Dois achados pequenos do axe** · baixo
- **O que é:** no menu do Tamanho, o nome do botão "12 ABNT" é "12, ABNT" (`label-content-name-mismatch`). Nas Configurações, duas regiões têm o mesmo nome, "Escolhas do autor" (`landmark-unique`).

**G8. "Fora da norma" abre com uma frase** · baixo
- **O que é:** a página começa com "Onde este trabalho difere da ABNT. O Apud aceita e só avisa.".
- **Onde:** Configurações › Fora da norma.
- **Por quê:** regra 8 (a função se entende de olhar).

## 8. No código

**K1. Código sem uso** · baixo
- `src/telas/LinhaDeCampo.tsx` inteiro (da R6m-1; ninguém o importa), `useSeguirAAncora` (`src/editor/seguir.ts`), `abreParaCima` (`src/telas/menus.ts`) e `rotuloDaOpcao` (`src/editor/painel-controles.ts`).

**K2. Funções que só os testes usam** · baixo
- `valoresDaBarra` e `escritaDoPersonalizar` (`src/editor/janelinha.ts`) e `secoesDaAba` (`src/editor/painel-controles.ts`) só aparecem nos testes. A tela não as usa desde a R6k-4 e a R6m-1, e os testes delas conferem código que não roda mais.

**O que o código não tem:** nenhuma cor solta nos CSS (`#…` ou `rgb(…)` fora do `tema.css`). Na escrita, nenhuma peça feita à mão onde havia uma em `src/pecas/`, além das já anotadas nas pendências (a lista dupla do "+ Adicionar" e a lista do "⋯" dentro do ⚙ de uma peça da Abertura, da R6m-1). E nenhum caminho que perca o arquivo: o Ctrl+Z desfez tudo o que foi testado (apagar vários blocos, mover, a lista, o tamanho).

## As tarefas, contadas de novo

Contadas no app, pelo caminho mais curto que a tela mostra. Em comparação, a coluna "No esboço" da seção 6 de `reforma-decisoes-ux.md`.

| Tarefa | No esboço | Hoje, no app |
| --- | --- | --- |
| Do primeiro botão até o texto, pelo Tab | 8 paradas (9 com a marca) | 10 paradas (M2) |
| **T2.** Título, dois parágrafos, lista, nota, tabela 2 × 3, mover, foco | 8 passos, 0 trocas | Uns 10 passos, 0 ou 1 troca: sem Alt+N nem "/tabela 2x3" (E2). A saída da lista põe o cursor no bloco de baixo (E1) |
| **T3a.** Citar com página | 1 ("@silva 45" Enter) | 1: confere |
| **T3b.** Duas obras juntas | 1 (";pav" Enter) | 1: confere |
| **T4a.** Capa, folha de rosto, resumo e sumário | 4 pela "/", ou 8 pelo "+ Adicionar" | 8, só pelo "+ Adicionar" (E3) |
| Mover três parágrafos juntos | 4 teclas | 4 teclas (Shift+↓ e Alt+↓): confere |
| **T5.** Configurar | 12 passos | Uns 13: o alinhamento de um parágrafo só pede o "Só este" (o menu abre em "Iguais") |
| Mudar a entrelinha de todas as citações longas | 3 passos | 3: confere |

Não contadas de novo: T3c, T3d, T3e, T4b, T4c e "Vancouver pelo selo" (não refeitas nesta parte); T1, T6, T7 e T8 são da R7b.

## A conferência das nove regras (R6n-2): onde esta revisão discorda

A tabela de `reforma-ux-ui.md` foi feita quase toda lendo os registros. Usando o app:
- **Regra 1:** não refeita aqui (os cadastros são da R7b). Concordo no que vi: o bloco, a peça e a página mostram que estão selecionados.
- **Regra 2:** concordo (vários blocos funcionam). Falta o aviso com "Desfazer" ao apagar vários (E6).
- **Regra 4, discordo em parte:** além do Sumário, **a "/" e o Inserir não põem nada da Abertura** (E3), e "Adicionar à abertura…" mora no menu Modelo (M7). Inserir ainda tem três caminhos.
- **Regra 5, discordo:** a nota e a citação dão sentidos opostos ao Esc, e as duas têm "OK" (E5, C2). A janelinha da citação não rola e corta o pé (C1). O Editor de modelo configura com outra tela (G4).
- **Regra 6:** concordo no que vi (nenhuma tela rolou a moldura). A medida da R6n-2 não foi repetida.
- **Regra 7:** concordo.
- **Regra 8, discordo em parte:** ainda há frases e nomes que não se explicam sozinhos: a "Página em branco" no "+ Adicionar" (A3), o "Fora da norma" (G8), o Editor de modelo (G4), a dica da "Página nova" (E4), "numerar sozinho (+1)" (E7), "tirar da lista de referências" (C2) e "lista de referências" com dois sentidos (M6).
- **Regra 9, discordo:** o Tab tira a pessoa do texto (M3), os menus deixam o foco fora do texto (M1), o Enter da lista leva ao bloco de baixo (E1), os atalhos prometidos não existem (E2), a dica fica sobre o texto enquanto se escreve (E4), e a Prévia por cima esconde o cursor a 1000 px (P2).

## As pendências do grupo "Etapa 7" que caem na escrita

| Pendência | O que achei | Peso no uso |
| --- | --- | --- |
| 1, as barras azuis e o interruptor (ver com pessoas) | Só se vê com pessoas; daqui, as barras aparecem e somem como a R6k-4 descreve | Fica para o roteiro |
| 20, o que a R4b-6 deixou | O que é da escrita (o Editor de modelo com o índice e "Só o que mudou") está feito. O resto é da R7b | Pode fechar a parte da escrita |
| 32, o Localizar | Confere: não acha nas citações, nas notas nem na Abertura (F1). A frase com iniciais no modo foco não foi refeita | Médio (as citações) |
| 34a, a página na janelinha da citação | A janelinha já tem o campo da página de cada obra. Só "cap." e o tempo pedem "Mais opções…", que some a 1000 px (C1) | Baixo; vale junto com C1 |
| 36a e 36b, o movimento | Com "Reduzir o movimento", nenhum elemento da escrita tem transição nem animação (medido no menu, na gaveta e na tela). O caso de ligar no meio de uma animação não foi refeito | Pode fechar |
| 37b, "Modelo mudou" | As linhas sem decisão não foram refeitas. A janelinha cabe e tem uma linha por mudança. O aviso some na prévia do navegador (G3) | Baixo |
| 37f, as setas da banca | **Já são os ícones `subir` e `descer`** (`MembrosDaBanca.tsx`): o texto da pendência está velho | Pode fechar |
| 37g, a amostra da página do bloco | Confere, e mais: ela tira as citações (G1) | Baixo |
| 39a, a coluna do Editor de modelo | Confere (G4) | Médio |
| 40c, o nome comprido do modelo | Não visto (o trabalho de teste não tem modelo da pessoa) | Fica |
| 42c, os espaços de uma peça da Abertura só nas Configurações | Confere; não atrapalhou nas tarefas | Baixo, pode ficar |
| 42d, a janelinha da referência ao rolar | Ela acompanha a referência ao rolar, e não fica solta. Só fica à vista quando a referência some embaixo do cabeçalho | Pode fechar |
| 42g, a data de entrega | Só no Windows | Fica |
| 42h, juntar os cartões de Referências | Não atrapalhou | Pode ficar |

## O que funciona bem (para não desfazer nas correções)
- **O F6 e o Esc da moldura:** o F6 anda por cabeçalho, barra, Estrutura, texto, tira e aviso, só pelo que está à vista, e o Shift+F6 volta. O Esc em qualquer ponto da moldura (símbolo, selo, menus, barra, Estrutura, tira, contador) devolve o cursor ao texto.
- **"Reduzir o movimento"** vale em tudo: nenhuma transição sobra na escrita.
- **Vários blocos:** Shift+↓ marca, o campo do tipo diz "3 blocos", Alt+↓ leva os três juntos e um Ctrl+Z desfaz.
- **A tabela:** a "/" cria a tabela com o cursor no título, e o Tab anda entre as células. A barra da tabela tem os ícones à vista e "Propriedades da tabela" segue a seleção ("Esta coluna · Mês", "Esta linha · Março").
- **Citar:** "@silva 45" e Enter fazem a citação com a página. O ";" junta a segunda obra. "NA NORMA" mostra o resultado antes de inserir, e as teclas vêm escritas no pé da lista.
- **O modo foco:** a moldura some ao escrever, os três tons do iA Writer, a linha do cursor perto dos 42% da altura, e "Sair do foco" só volta quando o mouse mexe.
- **O Localizar:** o Ctrl+F já põe o foco no campo, a contagem ("2 de 14"), e o Esc devolve o cursor ao texto com a palavra marcada.
- **Configurar:** o menu do Tamanho diz quanto muda ("Muda 23 parágrafos") e o Esc devolve ao campo. O Alt+F põe o foco dentro do ⚙. O Alt+O abre a página do bloco com "Só este parágrafo · Iguais" e "23 parágrafos mudam", e o Esc volta ao texto. O Ctrl+, põe o foco na busca.
- **A janelinha "O modelo ABNT mudou":** cabe na tela, com uma linha por mudança e "Manter" e "Atualizar".
- **Os botões pequenos:** o `scripts/medir-areas-de-clique.mjs` passou de novo: tudo com 24 × 24 px ou mais (fora o que a Abertura cobre, A2).
- **O axe na tela de escrita:** fora as regiões (M4), nada nos dois temas.
- **O menu Inserir** rola por dentro e não passa da tela.

## O que não foi visto daqui (para o roteiro do Francisco no Windows)
- **As letras do Windows:** a IBM Plex Sans na moldura e a Times New Roman no texto e na Prévia.
- **O Ctrl+F e o Ctrl+H no programa:** se abrem o Localizar do Apud e não a busca do navegador embutido.
- **O aviso "O modelo mudou" ao abrir um trabalho antigo** (G3): se aparece no programa, com "Ver o que mudou".
- **Arrastar um bloco ou uma peça da Abertura pela alça ⠿ com o mouse** (não foi testado aqui).
- **Os acentos com as teclas mortas do teclado brasileiro** (´ e ~) no texto, no "@" e na "/".
- **A Prévia num trabalho longo** (um TCC): quanto tempo leva para aparecer.
- **O leitor de tela de verdade** (o NVDA): aqui só o axe e a árvore de acessibilidade do Chrome.
- **A data de entrega** em Configurações › Dados (pendência 42g).
- **A dica do mouse:** se é o cartão branco do Apud e nunca a dica amarela do Windows.
