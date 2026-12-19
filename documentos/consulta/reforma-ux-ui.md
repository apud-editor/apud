# Apud: reforma da UX e da UI, com o sistema de design

Dec 10, 2026 · @Francisco

A reforma existe para o Apud funcionar como uma coisa só. Hoje ele parece feito de retalhos: foi construído em mais de cem partes, e cada parte criou seu próprio jeito de inserir, editar, configurar e mostrar as coisas.

## Por que reformar

O motor do Apud (normas, PDF, citações e referências) é forte. O que está fraco é a costura entre as funções. A interface foi desenhada para o protótipo, e as ideias que entraram depois foram sendo encaixadas parte por parte. Meia hora de uso da V2 em 10/12/2026 rendeu 21 percepções (anexo), e quase todas vêm dessa mesma raiz.

**O princípio do Apud, nas palavras do Francisco:** um app que torna simples o processo de formatar e escrever trabalhos acadêmicos, fácil de usar, que serve como guia e não como barreira. Toda proposta da reforma é julgada por ele: isto guia ou atrapalha?

Por isso a reforma é completa, e não um ajuste. Ela cobre a UX (como o app funciona: os caminhos, onde cada coisa fica, o que aparece em cada momento), a UI (a aparência) e o sistema de design (a ficha única de cores, letras, espaços e componentes que desenhos e código seguem).

## Objetivos, não objetivos e o que seria fracasso

**Objetivos**

- Quem aprende a fazer uma coisa no Apud já sabe fazer as outras. Inserir, mover, apagar e configurar funcionam do mesmo jeito num parágrafo, na Abertura, numa referência ou num título repetido.
- A moldura do app fica parada e limpa. As opções aparecem onde a pessoa espera, sem poluir a tela.
- Começar um trabalho pede poucas decisões, e a pessoa escreve logo.
- O app guia a pessoa pela norma sem travar a escrita.

**Não objetivos**

- Mudar o motor: normas, PDF, citações e referências continuam como estão, salvo o que a reforma precisar acrescentar (por exemplo, a Abertura guardada como blocos).
- Trocar a marca.
- Fazer a versão do Mac. O Apud continua um programa de Windows.

**O que seria fracasso, mesmo funcionando**

- Redesenhar tela por tela sem regras comuns: os retalhos velhos viram retalhos novos.
- Estragar o motor no caminho, ou fazer um trabalho antigo abrir diferente.
- Uma interface bonita que esconde as opções e obriga a pessoa a procurar.

## O que fica fixo

Quatro coisas não se mexem (Francisco, 10/12/2026). Todo o resto está aberto, inclusive a separação entre o editor e a Prévia, o jeito da Abertura, onde ficam as configurações, a tela inicial e a letra e as cores da interface.

| O que | Como fica |
| --- | --- |
| O princípio | Simples de usar, guia e não barreira. É o critério de toda decisão. |
| O motor | Normas, PDF, citações e referências. A reforma pode acrescentar ao motor, sem mudar o que ele já faz. |
| O formato .apud | Pode crescer, mas todo trabalho antigo continua abrindo, sem perder nada. É a regra que a V2 já segue (a versão atual está no código, em VERSAO\_DO\_ARQUIVO). |
| A marca | A colmeia e a abelha, as cores e o logo (kit v2, `documentos/consulta/v2-marca-revisao.md`). |

Continuam valendo também as regras de trabalho do projeto: decisão visual (disposição, cor, letra, ícone, animação) só com o aval do Francisco, depois de ver as opções lado a lado; uma parte por vez; código aberto, com licença MIT.

## As nove regras da costura

As percepções de 10/12/2026 mostram sete regras que o app ainda não segue, e as notas do Francisco de 13/12/2026, conferidas no diagnóstico da etapa 2, acrescentaram a 8 e a 9. Elas são a base da reforma: o diagnóstico confere cada tela contra elas, e a nova UX é desenhada para cumpri-las. A regra 4 é a mais funda, porque muda a ideia de como o trabalho é montado.

| # | A regra | O que mostrou que ela falta | Onde mais deve aparecer (a conferir) |
| --- | --- | --- | --- |
| 1 | Tudo o que se cria se edita, se apaga e mostra que está selecionado. | O DOI preso na referência; os campos de "Mais dados" só aumentam; não dá para apagar um trabalho; o título repetido não mostra que foi selecionado. | Afiliações, membros da banca, termos do índice, idiomas, pastas, obras da biblioteca. |
| 2 | O trabalho acadêmico é plural: o app aceita "vários". | Várias obras numa citação só pelas configurações; um bloco por vez para mover. | Várias obras na gaveta, vários trabalhos para uma pasta, apagar várias obras. |
| 3 | Cada obra existe uma vez só, e a citação leva a obra junto aonde for. | Copiar e colar vira "\[citação\]"; o JSON duplica obras que já estão na biblioteca; trazer texto de um arquivo só pelo Painel. | Importar RIS e BibTeX; colar de um trabalho do Apud em outro; arrastar arquivos. |
| 4 | Tudo é bloco do editor, com um só jeito de inserir, mover e apagar. | A Abertura funciona de um jeito próprio, com o "Adicionar à abertura" para tudo; o título repetido é uma peça à parte (ele deve ser só um título comum, como os elementos do PDF que aparecem como blocos); tipo do trabalho e esqueleto em dois lugares. | Sumário, lista de referências no texto, índice, página em branco, apêndices e anexos: no código, cada um tem barra e tela próprias. |
| 5 | Janela, janelinha e menu têm um só comportamento. | O menu Inserir não rola; janelinhas presas, longas ou que empurram a página. | Os menus da barra não têm limite de altura (conferido no código). As janelas grandes usam uma peça comum e rolam bem; as janelinhas, cerca de 40 arquivos, são feitas cada uma do seu jeito. O estilo do app inteiro está num arquivo só, de 8.127 linhas. |
| 6 | A moldura do app nunca se mexe: só a área de conteúdo rola, e só na vertical. | No vídeo de 10/12/2026, a janela inteira rola como uma página da web: o cabeçalho some e o painel de Referências desliza para o lado. | Todas as telas. Causa provável: a "página" que fica por baixo do app não tem a rolagem travada. Deve explicar também a janelinha que "não acompanha o cabeçalho". |
| 7 | As configurações se dividem em básicas e avançadas. As básicas (as mais comuns, as que se mudam na hora, no texto) ficam à vista. As avançadas têm um lugar que a própria tela deixa claro, sem bloco de texto explicando onde estão. | Janelinhas longas e poluídas; "Modelo" nas configurações do trabalho só com ABNT/APA. | É a mesma queixa da decisão 26 (configuração sem lugar claro). A janela de configurações da 17d já separa "Mais usadas" do resto; falta a mesma divisão no ⚙ de cada elemento, no painel e no Editor de modelo, e um caminho entre eles que não dependa de aviso escrito. |
| 8 | A tela se explica sozinha. O nome de um botão diz o que ele faz, curto e no jeito comum dos programas; a função se entende de olhar, sem aviso nem linha de explicação; e um aviso, quando precisa existir, informa sem assustar. | Frases fixas embaixo de itens de menu e nas janelas; nomes que não dizem o que o botão faz ("Trazer…", "Levar…", "Desfazer a pasta…"); avisos que assustam ou empurram o texto. A conferência da etapa 2 achou o problema em 46 dos 77 itens do mapa, 5 dos 14 altos. | Todas as telas, os menus, os avisos e as janelas de obras e de configurações. |
| 9 | O caminho acompanha quem escreve. Nada tira a pessoa do texto sem ela pedir; as tarefas comuns se fazem em poucos passos, pelo teclado, sem parar a frase; a tela mostra só o que serve àquele momento. | O cursor que não vai para o texto ao criar ou abrir um trabalho; os atalhos que deixam o foco fora da peça aberta; tarefas comuns que pedem muitos passos ou levam para outra tela. A conferência da etapa 2 achou o problema em 30 dos 77 itens, 7 dos 14 altos. | Começar um trabalho, citar, montar a Abertura, importar e exportar, todo caminho que se faz com o teclado. |

### A conferência das nove regras contra o app (R6n-2, 19/12/2026)

Feita no fecho da etapa 6, com o app do `main` no Chrome e com os registros das partes (`documentos/estado/R6a.md` a `R6m-1b.md`). **O que foi medido por programa:** a regra 6 (nas 22 telas, janelas e menus abertos, a 1400 e a 1000 px, nos dois temas) e a área de clique de 24 × 24 px (`scripts/medir-areas-de-clique.mjs`). **O que foi lido nos registros e nos testes das partes,** sem repetir o uso: as outras. A revisão da etapa 7 é quem repete tudo com olhos novos.

| # | Vale? | Onde vale | Onde não vale (e para onde vai) |
| --- | --- | --- | --- |
| 1 | Vale | Trabalhos (apagar para a Lixeira, mover, cor da pasta, selecionar vários, R6f), obras (editar, apagar, travar, juntar; R6j), blocos do texto (selecionado mostra contorno, ⚙ e alça; R6b), peças da Abertura (apagar e voltar ao dado; R6c, R6m-1), afiliações e banca (R6m-1), termos do índice, idiomas e notas (janelinhas da R6m-1). | Nada achado. A etapa 7 confere de novo os "cadastros" menores (afiliações, banca, pastas). |
| 2 | Vale | Vários blocos (Shift+setas, Alt+↑ e Alt+↓ movem juntos; R6b), várias obras numa citação (o cartão "outra obra · ou digite ;"; R6i), várias obras na gaveta e na Biblioteca (Selecionar; R6j), vários trabalhos (Selecionar em Trabalhos; R6f). | A janelinha da citação só tem "antes" e "depois" por obra; página, tempo e "cap." só na janela completa (pendência 34a, etapa 7). |
| 3 | Vale | A Biblioteca manda: colar leva a obra junto, Importar liga ao que já existe, Juntar obras repetidas (R6j, R6m-2). | A obra "parecida" não existe no código, só a "repetida" (pendência 41c, etapa 7). |
| 4 | Vale em quase tudo | A Abertura, o título repetido, a lista de referências no texto, o índice e a página em branco são blocos do editor (R3g-1, R6b, R6c, R6m-1). | **O Sumário não é bloco:** o motor não tem (R6b). A Abertura ainda tem o "+ Adicionar" próprio, ao lado da Estrutura (desenho aprovado na etapa 3). |
| 5 | Vale | Menu, janelinha e janela são as peças de `src/pecas/` nas telas refeitas: um só abrir e fechar, Esc fecha só a da frente, clique fora fecha as leves, o foco volta (testes de `src/pecas/`). A dica do mouse também (R6n-2). | A janelinha da referência, na lista, não fecha ao rolar o texto (pendência 42d, etapa 7). |
| 6 | **Vale, medido** | Nas 22 telas, a 1400 e a 1000 px, a janela nunca rola e nenhuma área de conteúdo rola na horizontal. | Só a tabela de um trabalho que é mais larga que a coluna: ela rola dentro do próprio quadro (é o comportamento de uma tabela no texto, e não da moldura). |
| 7 | Vale | Configurações do trabalho com "Mais usadas", o ⚙ de cada bloco com o básico e "Opções avançadas…", Preferências em assuntos, Editor de modelo com o filtro "Só o que mudou" (R6h, R6k, R6l, R6m-1). | "Espaço antes", "Afastar da peça de cima" e "Subtítulo na mesma linha" de uma peça da Abertura só aparecem nas Configurações (pendência 42c, etapa 7). |
| 8 | Vale em parte | Nomes curtos e comuns em botões e menus, sem frases fixas embaixo dos itens de menu; **a dica do mouse agora é a do Apud em toda tela** (R6n-2) e some o que só repetia o texto. | Os avisos de "fora da norma" e as explicações das Configurações ainda são longos em alguns pontos; é o que a revisão da etapa 7 mede, com pessoas (pendência 1 de "Etapa 7, ver com pessoas"). |
| 9 | Vale | Criar ou abrir um trabalho leva o cursor ao texto (R6g); F6 anda pela moldura e o Esc devolve o cursor (R6a); toda janela põe o foco no que o conteúdo marca (`focoInicial`); tudo se faz pelo teclado. | O Localizar procura só no texto corrido, dentro de um parágrafo (pendência 32, etapa 7). |

**Nada disto precisou de código nesta parte** além do que a R6n-2 já fez (a dica, a área de clique, a galeria). O que ficou vai para o grupo "Etapa 7" de `documentos/pendencias.md`.

Duas percepções não cabem numa regra só e entram direto na reforma: **começar pede decisões demais** (tipo e esqueleto separados, falta "Página em branco", os recentes não aparecem em "Trabalhos", com a etiqueta da pasta) e **o modo foco** (falta um botão, e o modo pode melhorar). O texto que pula quando a coluna da direita abre (17a) entra na regra 6.

## Caminhos considerados

O caminho escolhido é o C: primeiro a UX, depois a direção visual em poucas telas, depois o sistema de design tirado dela, e só então aplicar ao resto.

| Caminho | Como é | O que ganha | O que custa |
| --- | --- | --- | --- |
| A. Sistema de design primeiro | Organizar as medidas, cores e componentes de hoje e redesenhar em cima (a decisão 39 como está escrita). | O código fica arrumado logo. | Guarda as regras do protótipo, que são justamente o que se quer deixar; boa parte seria refeita depois. |
| B. Redesenho completo primeiro | Desenhar todas as telas novas e tirar o sistema de design no fim. | Vê-se tudo novo de uma vez. | Muito tempo sem nada mudar no app, e as cerca de 60 telas tendem a sair desencontradas: retalhos novos. |
| **C. Em etapas (escolhido)** | UX primeiro; direção visual nas 3 ou 4 telas que definem o Apud; sistema de design tirado da direção aprovada; aplicar tela por tela. | O sistema nasce do visual novo, e o resultado aparece cedo, nas telas mais importantes. | Muda a decisão 39 (de "sistema de design primeiro" para "direção primeiro"). |

A UX vem antes da UI porque não dá para escolher o visual de uma tela sem saber o que ela terá e para que serve. O Francisco pediu a reforma completa da UX em 10/12/2026, depois de ver os caminhos.

## As etapas, na ordem

São sete etapas. As duas primeiras deixam o app sem os defeitos conhecidos e fecham a V2; as cinco seguintes são a reforma. Cada etapa só começa quando a anterior foi aprovada pelo Francisco.

> **Nota (R0c-6):** aqui ficava o desenho das sete etapas, da revisão do código à aplicação tela por tela. Ele não veio na exportação em Markdown: está no documento original, no claude.ai. A lista abaixo traz as mesmas etapas, por escrito.

1. **Etapa 0: revisão e correções.**
   - **0a, a tela que rola (já):** uma parte curta que trava a rolagem da janela inteira em todas as telas. Depois dela, conferir se a janelinha "presa" e a que empurra a página também se resolveram.
   - **0b, a revisão do código, só lendo:** duas sessões independentes do Claude Code leem o código sem mudar nada e entregam, cada uma, uma lista de problemas com as causas; depois, comparar as duas. Ponto de partida: os defeitos do anexo ("ache a causa e diga onde mais ela aparece"). Foco no motor e nas causas; o código das telas não é polido agora, porque a reforma vai refazê-lo. A lista entra em `documentos/pendencias.md`.
   - **0c, as correções, uma parte por vez,** a partir dessa lista. Os defeitos já conhecidos estão no anexo.
2. **Etapa 1: o marco da V2** (item 18 do plano): o artigo APA, o TCC ABNT e o trabalho em Vancouver, escritos no Apud e entregues em .docx. As percepções do uso são anotadas como as de 10/12/2026 e vão para o diagnóstico.
3. **Etapa 2: o diagnóstico da UX.**
   - Inventário dos caminhos principais, com capturas: começar um trabalho, escrever, citar, montar a Abertura, configurar, trazer e levar obras, exportar.
   - Cada tela conferida contra as nove regras.
   - O uso do Francisco, gravado em vídeos curtos como o de 10/12/2026, com as percepções anotadas na hora (por enquanto, só ele testa). Se aparecerem colegas, 3 a 5 deles fazendo tarefas reais sem ajuda.
   - Revisão de acessibilidade: contraste, teclado, leitor de tela.
   - Entrega: um mapa dos problemas por caminho, com prioridade.
4. **Etapa 3: a reforma da UX. Feita em 14/12/2026** (cinco partes de esboço, R3a a R3e, todas aprovadas pelo Francisco; o fecho está no repositório desde a R3f: `documentos/consulta/reforma-decisoes-ux.md`). A estrutura nova, desenhada como esboços no Design. **Os esboços ficaram na letra e nas cores de hoje do Apud, e não "sem cor"** (escolha do Francisco, 14/12/2026); a etapa 4 continua livre para mudar o visual. Cobre:
   - o "tudo é bloco": Abertura, título repetido, sumário, lista de referências, índice e página em branco como blocos do editor;
   - começar um trabalho: tipo e esqueleto numa escolha só, com "Página em branco", e os recentes em "Trabalhos" com a etiqueta da pasta;
   - a divisão entre configurações básicas e avançadas em todo o app, e o caminho até as avançadas, claro pela própria tela, sem texto avisando;
   - o plural: várias obras e páginas numa citação pelo caminho curto do texto (hoje já dá, mas pelas configurações da citação), vários blocos selecionados e movidos juntos;
   - entrada e saída: colar, importar, trazer texto de um arquivo dentro do trabalho;
   - o modo foco, com um botão. Entrega: os esboços aprovados e um documento de decisões da UX (`documentos/consulta/reforma-decisoes-ux.md`). As mudanças que mexem no motor ou no formato (como a Abertura guardada como blocos) viram partes próprias, com conversão dos trabalhos antigos. **Essas partes de código (R3g-1 a R3g-4: a Abertura em blocos, a biblioteca que manda e o trabalho que pode travar, a subpasta "Arquivos do Apud" e a lista única de tipos) rodam entre a etapa 3 e a etapa 4** (escolha do Francisco, 14/12/2026); o que é só código de tela fica para a etapa 6, com o sistema de design. A ordem e o que cada uma muda estão no plano (`documentos/plano-v2.md`, item 17, R3).
5. **Etapa 4: a direção visual. Feita em 14 e 15/12/2026** (sete partes: R4a, a direção; R4b-1 a R4b-6, o refino; fechada no repositório na R4c, `documentos/consulta/reforma-decisoes-visual.md`). O plano original (duas ou três direções lado a lado, numa seleção de telas) mudou no caminho: as "três direções" foram recusadas duas vezes, e a direção saiu só da tela de escrita, decidida ponto a ponto; depois, cada tela da reforma foi desenhada nela. A marca ficou fixa, salvo quatro pontos (a letra, o vermelho, o vazio e o uso do ponto), registrados em `documentos/consulta/v2-marca-revisao.md`. O favo de progresso e o voo da abelha da citação à referência foram recusados; a citação mais quieta no texto (M-28) e a coluna estreita entraram (580 px); o tema "papel" não foi retomado. Os ícones viraram uma parte própria (R4b-1, com a Iconoir). Entrega: a direção aprovada, os três quadros do Design e o documento das decisões.
6. **Etapa 5: o sistema de design,** tirado da direção aprovada.
   - Um artefato Design System com as cores dos dois temas, a escala de letras e de espaços (no lugar das cerca de 50 medidas de hoje e dos valores escritos à mão), os componentes com as regras de comportamento (janela, janelinha, menu, botão, campo, bloco, barra, lista, cartão, aviso), o movimento da abelha e a voz dos textos.
   - No código: o tema com a escala, o estilo dividido por componente e peças comuns para janelinha e menu.
   - **Nota (16/12/2026): o desenho da etapa 5 foi feito em 15/12/2026,** em duas partes aprovadas pelo Francisco: a **R5a** (as seis peças que faltavam: os menus "Inserir ▾" e "Tabela ▾", o "?", "Modelo mudou", juntar obras e destravar as obras, mais o interruptor com mouse e sem poder mexer) e a **R5b** (a escala: seis tamanhos de letra da interface e quatro do texto do trabalho, seis cantos, quatro alturas de botão, onze espaços e cinco sombras). O resultado é a ficha `documentos/consulta/sistema-de-design.md`. **Escolha do Francisco (15/12/2026): a etapa 5 só prepara;** a cara do app muda tela por tela na etapa 6.
   - **As partes de código da etapa 5:** R5c (o estilo dividido por peça, em `src/estilo/`), **R5d (o tema novo: as variáveis do sistema de design ao lado das de hoje e a letra IBM Plex Sans dentro do programa, sem trocar o uso de nenhuma; feita em 16/12/2026)** e **R5e-1 e R5e-2 (as peças comuns de base e as que flutuam; feitas em 17/12/2026).**
   - **A etapa 5 está feita (17/12/2026).** O que mudou em relação ao plano dela: o "artefato Design System" virou a ficha `documentos/consulta/sistema-de-design.md`; "peças comuns para janelinha e menu" virou `src/pecas/` inteira (ícone, botão, campo, escolha, interruptor, etiqueta, Selecionar, vazio, menu, janelinha, janela, aviso, dica e "?"), com a galeria no `npm run dev`; e, por escolha do Francisco, **nenhuma tela de hoje passou a usar as peças novas.** **A próxima é a etapa 6:** refazer as telas, uma parte por vez, na ordem da seção 8 da ficha.
7. **Etapa 6: aplicar, tela por tela,** uma parte por vez no Claude Code, as telas principais primeiro. Cada parte segue o sistema de design. No fim, conferir de novo contra as nove regras e repetir o uso gravado (com colegas, se houver).
   - **Nota (17/12/2026): o plano da etapa 6** foi escrito no Projeto em 16/12/2026 e está no plano (`documentos/plano-v2.md`, item 17, etapa 6): catorze partes, da R6a à R6n, em quatro trilhas (A: o texto, a Abertura, o modo foco e a Prévia; B: Trabalhos, Novo trabalho, Importar, Exportar, Preferências e Modelos; C: citar e as obras; D: configurar e o Editor de modelo), com a R6a (a moldura) sozinha no começo, a R6m (as telas que sobraram) depois das trilhas C e D, e a R6n (o fecho) por último. **Escolhas do Francisco (16/12/2026):** tela por tela (cada parte refaz uma área inteira e entra no `main`; por umas semanas, telas novas convivem com antigas); trocar a pasta dos trabalhos sempre leva tudo (copiar, conferir a cópia e só então tirar da antiga); e as quatro cores (a faixa amarela fica, a cor `escolhida`, o `hover-marcado` do escuro em #323D63 e o véu das janelas fica). **A R6a, a moldura da tela de escrita, foi feita em 17/12/2026** (`documentos/estado/R6a.md`).

## O que muda no plano do repositório

Este desenho muda três coisas já escritas no repositório `apud-editor/apud`. Elas entram por uma parte do Claude Code, como qualquer mudança nos documentos do Apud.

| Onde | Hoje | Passa a ser |
| --- | --- | --- |
| `documentos/plano-v2.md`, decisão 39 | O redesenho começa pelo sistema de design. | A reforma começa pela UX; o sistema de design vem depois da direção visual aprovada (etapas 3 a 5). |
| `documentos/plano-v2.md` e `documentos/pendencias.md`, "Depois da V2", item 8 | A revisão completa do código vem depois da V2, junto com o redesenho. | A revisão do código vem antes do marco (etapa 0), e o redesenho vira a reforma completa de UX e UI. |
| `documentos/consulta/` | Não há documento da reforma. | Este desenho entra como documento de consulta, e as decisões da UX ganham o seu, como `v2-decisoes.md`. |

O guia `documentos/consulta/v2-ux-referencias.md` (iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero, e, desde a etapa 3, o Word e o Google Docs e a janela de configurações do Claude) e a revisão de usabilidade da 17a continuam valendo como material do diagnóstico.

## Decisões que ficam para quem constrói

Quem constrói decide sozinho o que não muda o que a pessoa vê nem como o app funciona, e conta no PR:

- os nomes e os degraus exatos da escala de letras e de espaços, dentro da direção aprovada;
- como dividir o estilo por componente e como nomear os componentes no código;
- a ordem das telas na etapa 6, depois das quatro principais;
- como testar cada parte, seguindo o `npm run conferir-tudo` e o gancho que já existem.

Mudança de disposição, cor, letra, ícone, animação ou do jeito de uma função funcionar continua sendo do Francisco.

**Escolhas do Claude neste desenho, para o Francisco conferir:**

- **O modelo de cada etapa:** Opus para a revisão do código, o diagnóstico, a reforma da UX e as partes que mexem no motor ou no formato; Sonnet para as telas, como manda a regra do projeto.
- **Apagar um trabalho entra nas correções (0c),** e não na reforma: é pequeno e segue a regra 1.
- **As ideias novas de depois da V2** (Ctrl+K, nota no pé da página, "ir até a citação", clicar na Prévia e ir ao trecho) ganham lugar na estrutura da etapa 3, para a nova UX não precisar ser refeita quando elas chegarem; a construção delas continua à parte.
- **O protótipo antigo não é atualizado:** os esboços e a direção no Design tomam o lugar dele. **Desde 14/12/2026, os cinco quadros da etapa 3 são o guia da estrutura** (disposição, o que abre onde, o jeito de cada função); o protótipo continua guia do visual até a etapa 4 escolher a direção. As regras de trabalho do `CLAUDE.md` não mudaram.
- **A versão do Mac fica fora da reforma,** como já está no plano.
- **"Modelo" só com ABNT/APA** entra como defeito a conferir: pode ser sobra de antes da 4b.

## Anexo: as percepções de 10/12/2026

O Francisco usou a V2 por 15 a 30 minutos e anotou 21 percepções, mais um vídeo da tela rolando. Onze são defeitos e vão para a etapa 0; dez vão para a reforma.

| # | Percepção | Regra | Vai para |
| --- | --- | --- | --- |
| 1 | A janela inteira rola como página da web: o cabeçalho some e painéis deslizam para o lado (vídeo). | 6 | Etapa 0a |
| 2 | Buscando pelo título ou DOI, o DOI fica preso na referência e na citação final. | 1 | Etapa 0 |
| 3 | Os campos de "Mais dados" de uma referência só se acrescentam, não se tiram. | 1 | Etapa 0 |
| 4 | Copiar e colar o texto transforma a citação em "\[citação\]". | 3 | Etapa 0 |
| 5 | Trazer referências em JSON que já estão na biblioteca duplica as obras, em vez de só ligá-las ao trabalho. | 3 | Etapa 0 |
| 6 | A janela do menu Inserir é grande demais e não rola. Ver outras janelas e abas. | 5 | Etapa 0 |
| 7 | A janelinha de configurações empurra a rolagem da página para baixo. | 5, 6 | Etapa 0 (conferir depois da 0a) |
| 8 | As janelas ficam presas no mesmo lugar; a do elemento não acompanha o cabeçalho. | 5, 6 | Etapa 0 (conferir depois da 0a) |
| 9 | O título repetido não mostra que foi selecionado para apagar. | 1 | Etapa 0 |
| 10 | Em "Modelo", nas configurações do trabalho, só aparecem ABNT e APA. | 7 | Etapa 0 (conferir) |
| 11 | Não dá para apagar um trabalho pelo app. | 1 | Etapa 0 |
| 12 | Citar mais de uma obra numa citação dá trabalho demais: só pelas configurações, com "+ obra". Mais de uma página: a conferir. | 2 | Etapa 3 (regras 2 e 7: acrescentar uma obra é básico) |
| 13 | Selecionar vários blocos e movê-los juntos. | 2 | Etapa 3 |
| 14 | Em vez da peça "título repetido", só acrescentar um título repetido: os elementos do PDF devem aparecer como blocos do editor. | 4 | Etapa 3 |
| 15 | A Abertura deve parecer mais com o resto do texto, diferenciando-se um pouco; hoje ela funciona muito diferente do resto. | 4 | Etapas 3 e 4 |
| 16 | Voltar sempre ao "Adicionar à abertura" para acrescentar qualquer coisa cansa. | 4 | Etapa 3 |
| 17 | Os esqueletos confundem: o tipo do trabalho e o esqueleto ficam em dois lugares. Juntar as duas ideias e oferecer "Página em branco". | 4 | Etapa 3 |
| 18 | Os trabalhos mais recentes devem aparecer em "Trabalhos", com uma etiqueta da pasta quando estiverem numa. | — | Etapa 3 |
| 19 | Trazer texto de um arquivo também de dentro do trabalho, e não só pelo Painel. | 3 | Etapa 3 |
| 20 | As janelinhas de configurações são longas; o lugar das configurações deve ser intuitivo e sem poluição visual. | 7 | Etapas 3 e 4 |
| 21 | Falta um botão para o modo foco, e o modo pode melhorar. | — | Etapa 3 |
