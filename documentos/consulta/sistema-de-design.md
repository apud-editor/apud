# Apud: o sistema de design (a etapa 5 da reforma)

Feito em 15/12/2026, no Projeto do Apud, em duas partes de desenho aprovadas pelo Francisco (R5a, as peças que faltavam; R5b, a escala), a partir da direção visual da etapa 4 (`reforma-decisoes-visual.md`). **É a ficha única do visual do Apud:** os nomes das cores, a escala, as sombras e as regras de cada peça. O código da etapa 6 segue este documento.

**O que vale quando dois documentos discordam:** nas cores, nos ícones, nas medidas da moldura e nas decisões de cada tela, vale `reforma-decisoes-visual.md`; este documento só dá nome a elas e acrescenta a escala, as seis peças novas e as regras das peças. Onde a escala (seção 3) junta medidas que a etapa 4 desenhou soltas, vale a escala.

**Os quadros** (abrem só no claude.ai; a sessão não lê): o da etapa 5, https://claude.ai/artifact/VTndsK92LN71f2zmVmqj4o (as seis peças, linhas 1 a 6, e a escala, linha 7, nos dois temas), e o artefato "Apud: sistema de design", https://claude.ai/artifact/DxUgfu6peksn1PLNve1nJU (este mesmo conteúdo, para navegar). Os três quadros da etapa 4 estão em `reforma-decisoes-visual.md`, seção 1.

**Limites:** os quadros são desenhos parados. Os dois menus a 1000 px foram desenhados só no tema claro. As telas da etapa 4 não foram redesenhadas com a escala aplicada. A letra IBM Plex Sans não carregou nas conferências do Claude da etapa 5 (o Francisco a viu no navegador).

**No código (R5d, 16/12/2026):** as seções 2 e 3 estão em `src/tema/tema.css`, com o mesmo nome (`--nome`) e o mesmo valor; o teste `src/tema/sistema-de-design.test.ts` lê as tabelas daqui e confere. Por isso **as tabelas das seções 2 e 3 têm um formato fixo** (uma linha por nome, o nome entre crases na primeira coluna): quem mudar um valor muda aqui e no `tema.css`.

## 1. O princípio, a direção e a voz

### O princípio

Um app que torna simples o processo de formatar e escrever trabalhos acadêmicos, fácil de usar, que serve como guia e não como barreira. Toda decisão é julgada por isto: guia ou atrapalha?

O app deve transmitir calma, clareza e rigor acadêmico. O protagonismo é do texto; a interface recua e parece leve.

### A direção, em poucas linhas

- **O texto é a base da janela,** sempre ali. Os painéis laterais (Estrutura, Referências, Opções do bloco, Prévia) são gavetas brancas e retas, da altura toda, que abrem e fecham, separadas por uma linha fina (`linha`).
- **O cabeçalho e a barra de ferramentas são uma peça só,** na cor `superficie`, com a `sombra-topo` embaixo.
- **O fundo do editor é `fundo`,** um branco levemente azulado, só na área do texto. A tela Trabalhos usa o mesmo fundo.
- **O cobalto (`destaque`) é a única cor de destaque.**
- **IBM Plex Sans** no texto do editor e em toda a interface. O logo não muda: o favo de parágrafo e o nome "apud" em Outfit Medium, como desenho.
- **A abelha fica só no logo, no vazio e no ponto do "Salvo".** Nenhum ícone, divisória, carregando ou aba leva abelha ou favo.
- A organização vem de divisórias finas, alinhamento preciso e espaço em branco. Não usar: sombras pesadas, cartões dentro de cartões, degradês decorativos, cantos muito arredondados, emojis nos menus, ícones de "brilho de IA".

### A voz dos textos

- **O nome de um botão diz o que ele faz,** curto e no jeito comum dos programas: "Exportar…", "Juntar", "Destravar", "Atualizar tudo". Reticências quando o botão abre uma janela antes de agir.
- **A tela se explica sozinha.** Nada de linha de explicação embaixo de um item nem de bloco de texto dizendo onde ficam as coisas. Quando algo pede explicação, entra um "?" colado ao nome, com uma frase curta.
- **Um aviso informa sem assustar.** Diz o que aconteceu e oferece no máximo duas ações: "“Estudo de caso” foi para a Lixeira · Desfazer".
- **Diferente da norma não é erro.** O app diz o que mudou ("Na APA: 2"), sem tom de alerta.
- **Só o que não tem volta pede confirmação,** e a frase diz a consequência: "Os 3 trabalhos passam a usar esta obra. Não dá para desfazer."
- Termos fixos: "modelo" (não "perfil"); "ajustável" (não "depende da faculdade"); "trabalho" (não "documento"); "obra" (o que entra na Biblioteca e na lista de referências).
- Sentença com maiúscula só na primeira palavra. Nomes de grupo, em maiúsculas pequenas (`letra-etiqueta`).

## 2. As cores, com nome

Os valores são os da tabela de `reforma-decisoes-visual.md`, seção 5, mais as cores do interruptor (R5a). O nome é o do sistema de design; a parte de código que os leva para o `src/tema/tema.css` diz, no registro dela, como cada nome ficou lá.

| Nome | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `fundo` | #f9fafd | #1b1c1f | Fundo do editor e da tela Trabalhos. Só na área do texto e do conteúdo. |
| `superficie` | #ffffff | #262626 | Barras, gavetas, cartões, menus, janelas e a dica do mouse. |
| `campo` | #ffffff | #1e1f22 | Fundo de campo de texto e do interruptor desligado. |
| `linha` | #e3e7f0 | #383a40 | Divisórias. Abaixo de 3:1 de propósito: separa, não marca controle. |
| `linha-leve` | #edf0f6 | #303237 | Divisória entre linhas de uma mesma lista ou janela. |
| `borda` | #7f89a1 | #7d8393 | Borda de campo, de botão e de círculo (M-75): 3,5:1 no claro, 4,0:1 no escuro. |
| `texto` | #262626 | #ecedef | Texto principal, sobre fundo e superficie. |
| `texto-2` | #5a6072 | #a9afbd | Texto de apoio, atalhos, datas, nomes de campo. Sobre fundo, superficie e marcado. |
| `icone` | #69708a | #9aa0b0 | Ícone parado, sobre superficie e fundo. |
| `destaque` | #1248d2 | #8eabff | Cobalto. Ação (letra sem fundo), botão principal (um por peça), o que você mudou, citação. |
| `sobre-destaque` | #ffffff | #0b1a4a | Letra sobre o botão em destaque. |
| `marcado` | #e6ecfb | #2b3555 | Fundo do item marcado ou de onde você está (com a letra em destaque). |
| `citacao` | #e9eefc | #273052 | Fundo da citação no texto (com a letra em destaque). |
| `hover` | #eef1f8 | #34363b | Passar o mouse, geral. Também a faixa cinza da escolha entre poucas. |
| `hover-marcado` | #d6e0f8 | #323d63 | Passar o mouse sobre o item marcado. (R6a: no escuro era #36426b; o Francisco escureceu para a letra em `destaque` e o atalho em `texto-2` passarem de 4,5:1, 16/12/2026.) |
| `escolhida` | #ffffff | #3e3e3e | O botão escolhido da escolha entre poucas, em relevo dentro da faixa `hover` (R6a, decisão do Francisco, 16/12/2026; no escuro é o valor da mistura que a R5e-1 usava). |
| `hover-linha` | #fafbfe | #2b2c2f | Passar o mouse numa linha de lista; o quadro do arquivo em Importar. |
| `etiqueta` | #eaeef6 | #34363b | Fundo da etiqueta cinza e da marca de estado (letra em texto-2). |
| `halo` | rgba(18,72,210,0.09) | rgba(142,171,255,0.16) | Halo de 3 px do contorno de seleção. |
| `veu-janela` | rgba(30,32,40,0.35) | rgba(0,0,0,0.6) | O véu escuro atrás das janelas (R5e-2: a ficha não dava a cor; é a do véu de hoje; o Francisco a manteve, 16/12/2026). |
| `moldura-previa` | #e9edf5 | #17181a | Moldura em volta da página, na Prévia. |
| `atras-da-folha` | #eef2fa | #1f2023 | Atrás da folha, em Novo trabalho. |
| `folha` | #ffffff | #ffffff | A página do PDF, as prévias e a folha de Novo trabalho: brancas nos dois temas. |
| `folha-letra` | #262626 | #262626 | A letra sobre a folha: o nome na folha em branco do trabalho que ainda não tem prévia, na tela Trabalhos (R6f). Escura nos dois temas, como a folha é branca nos dois. |
| `tabela-cabecalho` | #f4f6fb | #26272b | Cabeçalho da tabela, no editor; a caixa da referência no formulário da obra. |
| `tabela-linha` | #d5dbe8 | #44474f | Linhas da tabela, no editor; o fio em volta da folha. |
| `quebra` | #b3bccd | #5d6270 | Linha tracejada da quebra de página. |
| `linha-mais` | #b9c8f2 | #4d5f99 | Linha do "+" entre elementos; borda do cartão escolhido, em Trabalhos. |
| `foco-outros` | #a6adbd | #555962 | Modo foco: os outros parágrafos. Abaixo de 4,5:1 de propósito. |
| `foco-citacao-fora` | #93a5dc | #4c5c90 | Modo foco: a citação fora da frase do cursor. Abaixo de 4,5:1 de propósito. |
| `perigo` | #c83c3c | #f28b82 | Vermelho. Só o que apaga ou não tem volta: letra, ícone e botão. |
| `sobre-perigo` | #ffffff | #3b0a0a | Letra sobre o botão vermelho. |
| `hover-perigo` | #fef3f2 | #3d2a2b | Passar o mouse numa ação perigosa. |
| `falta-fundo` | #fff4d1 | #4d3d10 | Amarelo: fundo do que falta numa obra ("[revista]") e da etiqueta "faltam dados". |
| `falta-letra` | #6b5200 | #f5d77a | Letra sobre falta-fundo. |
| `falta-faixa` | #e3ad1a | #e8c35a | O ponto de 7 px depois do nome do campo que falta (R6j, escolha do Francisco, 18/12/2026; antes, a faixa de 4 px na borda esquerda). Abaixo de 3:1 no claro de propósito, decisão do Francisco (16/12/2026). |
| `achado` | #fdeeb5 | #4f3f12 | Localizar: as palavras achadas (no escuro, com letra branca). |
| `achado-atual` | #ffd34d | #846512 | Localizar: a palavra atual. |
| `achado-contorno` | #c79a12 | #e8c35a | Contorno da palavra atual, no Localizar. |
| `interruptor-hover` | #0f3db4 | #a8beff | O interruptor ligado, com o mouse em cima. |
| `apagado` | #c3c9d6 | #4a4d55 | Peça sem poder mexer: borda e bolinha do interruptor. |
| `apagado-fundo` | #f1f3f8 | #2b2c2f | Fundo da peça sem poder mexer. |
| `pasta-azul` | #1248d2 | #8eabff | Cor forte da pasta azul: o desenho do ícone e a letra do rótulo, sobre pasta-azul-fundo. |
| `pasta-azul-fundo` | #e6ecfb | #24304d | Fundo do ícone e do rótulo da pasta azul. |
| `pasta-verde` | #276f44 | #7fd1a0 | Cor forte da pasta verde: o desenho do ícone e a letra do rótulo, sobre pasta-verde-fundo. |
| `pasta-verde-fundo` | #e2f2e8 | #1f3a2a | Fundo do ícone e do rótulo da pasta verde. |
| `pasta-ambar` | #985800 | #f2b866 | Cor forte da pasta ambar: o desenho do ícone e a letra do rótulo, sobre pasta-ambar-fundo. |
| `pasta-ambar-fundo` | #fbeed8 | #3d2f17 | Fundo do ícone e do rótulo da pasta ambar. |
| `pasta-rosa` | #b5306a | #f59ac0 | Cor forte da pasta rosa: o desenho do ícone e a letra do rótulo, sobre pasta-rosa-fundo. |
| `pasta-rosa-fundo` | #fae3ed | #43202f | Fundo do ícone e do rótulo da pasta rosa. |
| `pasta-violeta` | #6a47c2 | #b9a3f5 | Cor forte da pasta violeta: o desenho do ícone e a letra do rótulo, sobre pasta-violeta-fundo. |
| `pasta-violeta-fundo` | #ece6fa | #2f2647 | Fundo do ícone e do rótulo da pasta violeta. |
| `pasta-petroleo` | #0c7480 | #77cdd6 | Cor forte da pasta petroleo: o desenho do ícone e a letra do rótulo, sobre pasta-petroleo-fundo. |
| `pasta-petroleo-fundo` | #ddf0f2 | #183a3e | Fundo do ícone e do rótulo da pasta petroleo. |

**As regras de uso**

- **Texto:** `texto` e `texto-2` sobre `fundo`, `superficie` e `marcado`. Todo par de texto usado fica em 4,5:1 ou mais, salvo três de propósito no modo foco (`foco-outros`, `foco-citacao-fora`), em que a hierarquia vale mais que o contraste fora da frase do cursor.
- **Bordas:** `borda` em campo, botão e círculo, porque ali a borda sozinha mostra onde fica o controle (3:1 ou mais). `linha` e `linha-leve` só separam.
- **O tema escuro** troca cada cor pelo par dela. A página do PDF, as prévias e a folha de "Novo trabalho" (`folha`) continuam brancas nos dois temas. No escuro, o botão em destaque é claro com a letra escura (`sobre-destaque`), e o vermelho também.
- **As pastas** escolhem uma de seis cores (`pasta-azul` … `pasta-petroleo`). O cartão da pasta fica neutro; a cor vai só no quadrado do ícone e no rótulo com o nome da pasta.

### Os sinais
| Sinal | Quer dizer |
| --- | --- |
| O valor em `destaque` e peso 600; o ⚙ do bloco em `destaque`; "Na ABNT: …" em `texto-2` ao lado, onde cabe | O que você mudou (diferente do modelo). Não é erro |
| Fundo `marcado` com a letra em `destaque` | Onde você está, ou o que está marcado (com o ✓ numa linha de menu) |
| O botão `escolhida` (branco no claro) em relevo dentro da faixa `hover`; o interruptor em `destaque` quando ligado | Uma escolha entre poucas; liga e desliga |
| Letra em `destaque`, sem fundo | Uma ação. A ação principal é o botão em `destaque` cheio, um só por peça |
| A marca em `destaque` com fundo `citacao`, dentro do texto | Uma citação |
| O ponto | Só no "Salvo" (a abelha é o ponto, um só por tela) |
| A barra azul de 3 px na margem, forte (`destaque`) no bloco selecionado e suave nos outros | O que vai mudar, enquanto o menu de um campo da barra está aberto; fica 1,5 s depois de escolher e volta no Ctrl+Z (R6k-4). Fica do lado de fora da linha cinza da citação longa |
| `perigo` | Só o que apaga ou não tem volta |
| O amarelo (`falta-*`, `achado*`) | O que falta numa obra; e as palavras achadas pelo Localizar |

**O que saiu da lista de cores na R6n-1:**
- `previa-fundo` e `previa-escolhida` saíram, porque a tela Trabalhos deixou de usá-las na R6f (os cartões mostram a prévia do PDF sobre `hover`, sem fundo próprio) e nenhuma outra tela as usa.
- `vazio-favo`, `vazio-voo-inicio` e `vazio-voo-fim` também saíram: as cores do vazio moram dentro dos dois desenhos (`src/pecas/vazio/*.svg`), e nenhuma regra de CSS as lia.
- O tema não tem mais nenhuma variável "de antes da reforma". A lista das que saíram está em `src/tema/variaveis-de-antes.ts`, e o teste `src/sem-pecas-antigas.test.ts` barra qualquer volta. A única que ficou fora do sistema de cores é `--logo` (as letras e o símbolo da marca: grafite no claro, branco no escuro), porque a marca não muda.

## 3. A escala (R5b)

O que a R4b-6 contou solto nos desenhos (12 tamanhos de letra, 7 cantos, 9 alturas de botão, 16 sombras) vira poucos degraus com nome.

### A letra

| Nome | Tamanho | Entrelinha | Peso | Uso |
| --- | --- | --- | --- | --- |
| `letra-etiqueta` | 11.5px | 1.3 | 600 | Interface: Etiquetas, selos, marcas de estado, nomes de grupo. |
| `letra-apoio` | 12.5px | 1.3 | 400 | Interface: Texto de apoio, atalhos, datas, nomes de campo. |
| `letra-base` | 13.5px | 1.3 | 400 | Interface: A interface: botões, menus, campos, listas. |
| `letra-titulo` | 15px | 1.3 | 600 | Interface: Título de janela e de coluna. |
| `letra-nome` | 18px | 1.25 | 600 | Interface: Nome do trabalho no cabeçalho; título do vazio. |
| `letra-grande` | 22px | 1.2 | 600 | Interface: Títulos grandes, raros. |
| `texto-paragrafo` | 18px | 1.7 | 400 | Texto do trabalho: Parágrafo no editor: coluna de 580 px, uns 70 caracteres por linha. |
| `texto-citacao-longa` | 17px | 1.6 | 400 | Texto do trabalho: Citação longa; os valores da Abertura. |
| `texto-tabela` | 16px | 1.45 | 400 | Texto do trabalho: Tabela e legenda, no editor. |
| `texto-fonte` | 14px | 1.45 | 400 | Texto do trabalho: A fonte da ilustração, no editor. |

A família: `"IBM Plex Sans", "Segoe UI", system-ui, sans-serif` (licença OFL). Pesos 400, 500 e 600 na interface; o 700 só no negrito do texto. As medidas que cada degrau junta: 11,5 (era 11,4 e 11,5); 12,5 (12 e 12,5); 13,5 (13, 13,5 e 14); 15 (14,5, 15 e 15,5); 18 (17 e 18); 22 (20, 21 e 24). O texto do trabalho fica como a etapa 4 desenhou.

### Os cantos

| Nome | Valor | Uso |
| --- | --- | --- |
| `canto-4` | 4px | Marcas no texto: citação, palavra achada. |
| `canto-6` | 6px | Etiquetas. |
| `canto-8` | 8px | Botões, campos, linhas de menu. |
| `canto-10` | 10px | Cartões, menus, avisos. |
| `canto-12` | 12px | Janelas e janelinhas. |
| `canto-redondo` | 999px | Selo do modelo, marca de estado, interruptor, círculos. As gavetas não têm canto. |

### As alturas de botão

| Nome | Valor | Uso |
| --- | --- | --- |
| `altura-24` | 24px | Os menores: o ✕ da etiqueta, as setas. |
| `altura-28` | 28px | Pequeno: dentro de cartões e janelinhas. |
| `altura-32` | 32px | O padrão: barras, menus, campos. |
| `altura-36` | 36px | Principal: pé de janela, barra do alto, Exportar… |

### Os espaços

| Nome | Valor | Uso |
| --- | --- | --- |
| `esp-2` | 2px | Vão entre botões de ícone vizinhos. |
| `esp-4` | 4px | Vão mínimo dentro de uma peça. |
| `esp-6` | 6px | Folga de menu e de janelinha; vão entre ícone e texto curto. |
| `esp-8` | 8px | Vão entre botões; folga de linha. |
| `esp-10` | 10px | Vão entre ícone e texto numa linha de menu; folga lateral de linha. |
| `esp-12` | 12px | Folga lateral de barra e de campo. |
| `esp-14` | 14px | Vão entre o texto e a ação, no aviso. |
| `esp-16` | 16px | Distância do aviso à barra de estado; folga de cartão. |
| `esp-20` | 20px | Folga lateral do cabeçalho. |
| `esp-24` | 24px | Folga de janela e da tela Trabalhos. |
| `esp-28` | 28px | Folga grande, entre blocos de uma tela. |

Os cantos juntam: 4 (de 1,5 a 5); 8 (7, 8 e 9); redondo (11 e 50%). As alturas juntam: 24 (20, 22 e 24); 28 (26 e 28); 32 (30 e 32); 36 (34, 36 e 38). A área de clique nunca tem menos de 24 × 24 px (M-76). Os espaços são os degraus propostos pelo Claude a partir dos nomes que o app já tem desde a 0e (`--esp-*`); os que o código ainda usa e não estão aqui continuam valendo até a etapa 6 trocar cada tela.

### As sombras e os dois contornos

| Nome | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `sombra-relevo` | `0 1px 2px rgba(18,40,90,0.14)` | `0 1px 2px rgba(0,0,0,0.30)` | O botão branco dentro da faixa cinza (escolha entre poucas). |
| `sombra-topo` | `0 1px 0 #e3e7f0, 0 6px 16px -6px rgba(18,40,90,0.12)` | `0 1px 0 #383a40, 0 6px 16px -6px rgba(0,0,0,0.31)` | O cabeçalho com a barra de ferramentas, uma peça só. |
| `sombra-folha` | `0 0 0 1px #d5dbe8, 0 2px 8px rgba(18,40,90,0.08)` | `0 0 0 1px #44474f, 0 2px 8px rgba(0,0,0,0.30)` | A página do PDF, as prévias, a folha de Novo trabalho. |
| `sombra-flutua` | `0 12px 32px -8px rgba(18,40,90,0.24), 0 1px 2px rgba(18,40,90,0.06)` | `0 12px 32px -8px rgba(0,0,0,0.62), 0 1px 2px rgba(0,0,0,0.16)` | Menus, janelinhas, avisos, a dica do mouse, o Localizar. |
| `sombra-janela` | `0 24px 60px -12px rgba(18,40,90,0.30)` | `0 24px 60px -12px rgba(0,0,0,0.72)` | As janelas. |

- **O contorno de seleção:** a borda de 1 px em `destaque`, com o `halo` de 3 px.
- **O contorno de foco:** 2 px em `destaque`, a 2 px da peça.

**O que a escala muda à vista** (contado ao Francisco e aprovado): os botões do pé das janelas e o "Exportar…" passam de 34 para 36 px; as linhas de menu e os botões da barra passam do canto de 7 para o de 8 px; menus, janelinhas, avisos, a dica e o Localizar passam a ter a mesma sombra (`sombra-flutua`).

## 4. As medidas da moldura, os ícones e o movimento

### As medidas da moldura

| Peça | Medida |
| --- | --- |
| Cabeçalho da tela de escrita | 72 px |
| Barra de ferramentas | 46 px |
| Barra do alto da tela Trabalhos | 60 px |
| Barra de estado | 30 px |
| Estrutura | 256 px |
| Referências e Opções do bloco | 400 px (340 px na janela de 1000 px) |
| Prévia | 560 px; de 1200 a 1359 px de janela, ao lado do texto (encolhe até 552 px); abaixo de 1200 px, no lugar do texto, com a troca "Texto \| Prévia" (`EscolhaEntrePoucas`) no alto (R8d) |
| Tira de ícones da direita | 48 px |
| Cabeçalho de gaveta | 40 px |
| Coluna do texto | 580 px, numa área de 708 px; nunca menos de 500 px |
| Ícone, na tela | 20 px (18 px em linha de menu) |

### Os ícones

**Iconoir** (pacote `iconoir`, licença MIT; estilo normal, traço 1,5 numa grade de 24, pontas e cantos redondos, sem preenchimento). Item marcado: fundo `marcado` e ícone em `destaque`. Quatro ícones vêm da **Lucide** (licença ISC), só na barra da tabela, e quatro são desenhados no mesmo traço (Destravado, Preferências, Juntar células, Separar células). A tabela completa de função → ícone está em `documentos/consulta/reforma-decisoes-visual.md`, seção 4, mais os sete do menu Inserir (etapa 5): Quebra de página `page-flip`; Página em branco `empty-page`; Sumário `numbered-list-left`; Glossário `open-book`; Apêndice `page-plus`; Anexo `attachment`; Índice remissivo `page-search`. E os oito que faltavam (R6n-2, 19/12/2026): Quadro `table-rows`; Cronograma `calendar`; Epígrafe `quote-message`; Referência cruzada `link`; Referência da obra `bookmark-book`; Marcar no índice `bookmark`; Idioma do trecho `language`; Espaço `align-vertical-spacing`. Todo item do menu Inserir tem ícone.

- **No código (R5e-1):** `src/pecas/Icone.tsx` (a peça `Icone`, pelo nome da função: `<Icone nome="estrutura" />`), `src/pecas/funcoes.ts` (a tabela função → ícone, com o texto da função como esta tabela o escreve) e `src/pecas/tracos.ts` (os traços copiados, com a origem e a licença anotadas; o texto das licenças está em `src/pecas/LICENCAS-DOS-ICONES.txt`).

Nunca emoji. Nunca ícone com abelha, favo ou hexágono.

### O movimento

- Abrir e fechar as gavetas: 0,24 s. Entrar e sair do modo foco: 0,36 s. A curva das duas: `cubic-bezier(.2,.8,.2,1)` (sai rápido, chega macio).
- Com "reduzir movimento", nada se mexe: a tela só troca.
- **Quem decide se há movimento (R6h-2, 18/12/2026) é a preferência do Apud, "Reduzir o movimento" (Preferências › Aparência), que começa como o Windows** (ligada se o Windows pede menos movimento) **e, depois que a pessoa mexe no interruptor, vale a escolha dela** (guardada neste computador, como o tema; o Apud deixa de olhar o Windows). Muda na hora, em todas as telas. Um lugar só no código (`semMovimento()` e `comportamentoDaRolagem()`, em `src/tema/movimento.ts`) e um atributo só no estilo (`data-movimento="reduzido"` no `<html>`): regra que só vale com movimento começa por `:where(html:not([data-movimento="reduzido"]))`, e a que só vale sem, por `:where(html[data-movimento="reduzido"])` (o `:where()` não pesa nada, então a regra mantém o peso que teria). Ninguém pergunta ao navegador pelo `prefers-reduced-motion` nem rola com `behavior: "smooth"` à mão: um teste (`src/tema/movimento.test.ts`) barra.
- Toda tela nova que anima segue isso: a animação mora numa regra com `:where(html:not([data-movimento="reduzido"]))` no seletor.
- Dois carregandos, e só eles: o grande (a abelha escrevendo o favo, em `destaque`, com o texto embaixo em `texto-2`) e o pequeno (27 × 8 px, sempre antes do texto).
- O vazio é parado.

## 5. As regras das peças

As regras de comportamento e de desenho de cada peça comum. A estrutura (o que abre onde) é da etapa 3 da reforma; o desenho, das etapas 4 e 5.

### Regras de todas as peças

- Esc fecha a peça da frente, e o ✕ faz o mesmo em todas. Ao fechar, o foco volta para onde estava.
- Só o miolo da peça rola; o título e os botões ficam parados. A moldura do app nunca rola.
- Uma peça leve por vez: abrir outra fecha a anterior.
- Todo botão de ícone tem nome para o mouse e para o leitor de tela.

### Botão

- Alturas: `altura-32` é o padrão; `altura-36` no pé de janela e na barra do alto; `altura-28` dentro de cartões e janelinhas; `altura-24` nos menores. Canto `canto-8`, letra `letra-base`.
- **Comum:** fundo `superficie`, borda `borda`, peso 500.
- **Principal:** fundo `destaque`, letra `sobre-destaque`, peso 600. Um só por peça.
- **Quieto:** sem borda nem fundo, letra `texto-2`. Ao passar o mouse, fundo `hover`.
- **Perigoso:** fundo `perigo`, letra `sobre-perigo`, peso 600. Só para o que apaga ou não tem volta. No menu e no botão de ícone, o texto e o ícone em `perigo` e, ao passar o mouse, fundo `hover-perigo`.
- **Quieto-perigoso (R8e, linha 40 da lista final):** sem borda nem fundo, letra `perigo`; ao passar o mouse, fundo `hover-perigo`. Para o que apaga e o Ctrl+Z desfaz ("Remover nota", "Remover citação"), longe do botão principal. O vermelho cheio fica só para o que não tem volta.
- **De ícone:** 32 × 32 px, ícone de 20 px em `icone`. Ligado: fundo `marcado`, ícone em `destaque`.
- **O "⋯" (Mais) é a exceção da cor (R8g, 19/12/2026, a pedido do Francisco):** o botão de ícone do "⋯" usa `texto` em vez de `icone`, e o desenho é o dos três pontos cheios (raio 1,8 na grade de 24), porque o `more-horiz` da Iconoir quase sumia. A regra está em `pecas-botao.css` (`[data-mais]`, que o `BotaoDeIcone` põe quando o ícone é `mais`); o desenho, em `tracos.ts` (`desenhado:mais`). Quem usa o "⋯" não escolhe cor nem desenho.
- **"Fechar" de janela de leitura (R8g, linha 39):** a janela que só mostra e não decide (Preferências, Contagem de palavras) fecha com "Fechar" em botão comum, não principal: não há escolha a confirmar.

- **No código (R5e-1):** `src/pecas/Botao.tsx` (`Botao` e `BotaoDeIcone`), estilo em `src/estilo/pecas-botao.css`.

### Campo

- Caixa com borda `borda`, canto `canto-8`, fundo `campo`. Com o foco: borda `destaque` e mais 1 px de `destaque` em volta.
- Entrelinha, tamanho, recuos, margens e espaços: campo com lista (escreve-se o valor e Enter, ou escolhe-se).
- Num formulário curto, todos os campos têm caixa. Na janela de configurações, as listas ficam sem caixa (só o valor e a setinha); a caixa fica onde se escreve.
- O campo que falta numa obra ganha um ponto `falta-faixa` de 7 px depois do nome do campo (`PontoQueFalta`); a caixa fica igual às outras, e o leitor de tela ouve "Falta preencher". (R6j, escolha do Francisco, 18/12/2026, entre três prévias; a faixa de 4 px na borda esquerda, da R4b-6, saiu: ele a achou um vício de desenho.)

- **No código (R5e-1):** `src/pecas/Campo.tsx` (`CampoDeTexto`, com o campo que falta, e `CampoComLista`, com o lugar da lista para o Menu da R5e-2), estilo em `src/estilo/pecas-campo.css`.

### Escolha entre poucas

- Duas a quatro opções de nome curto: botões lado a lado dentro de uma faixa `hover` (canto `canto-10`, 3 px de folga); o escolhido é `escolhida` (branco no claro; no escuro, um passo mais claro que a faixa; R6a), em `sombra-relevo`, peso 600.
- Cinco ou mais: lista.
- Uma escolha só, com descrição (os formatos em Exportar, os campos em Juntar obras): o círculo de 18 px com borda `borda`; escolhido, anel de 5 px em `destaque`.

- **Botões na linha (R6g):** a linha da escolha com descrição aceita `junto` (colado depois do nome: o "?" do PDF/A) e `acoes` (na ponta direita da linha: "Mostrar na pasta"). Os dois ficam fora do botão que escolhe (não há botão dentro de botão): apertá-los não escolhe, e as setas neles não trocam a escolha.
- **Só o ícone (R6h-2):** a `EscolhaEntrePoucas` aceita `soIcone` (o tema: Sistema, Claro, Escuro). O botão mostra só o ícone de 18 px; o nome vai no `aria-label` e na dica do mouse (`title`). Pede o `icone` em todas as opções; as telas que não pedem não mudam.
- **No código (R5e-1):** `src/pecas/Escolha.tsx` (`EscolhaEntrePoucas` e `EscolhaComDescricao`), estilo em `src/estilo/pecas-escolha.css`.

### Interruptor

- Liga e desliga. 34 × 20 px, `canto-redondo`, bolinha de 12 px.
- Desligado: fundo `campo`, borda e bolinha em `borda`. Ligado: `destaque` cheio, bolinha em `superficie`.
- Com o mouse: desligado, borda e bolinha em `texto-2`; ligado, `interruptor-hover`.
- Sem poder mexer: `apagado` sobre `apagado-fundo`.
- A linha inteira liga e desliga.

- **No código (R5e-1):** `src/pecas/Interruptor.tsx`, estilo em `src/estilo/pecas-interruptor.css`.

### Menu

- Abre embaixo do botão ou do cursor; se não couber à direita, alinha pela borda direita do botão. O botão fica aceso (fundo `marcado`, letra em `destaque`).
- Cartão `superficie`, borda `linha`, `canto-10`, `sombra-flutua`, 6 px de folga.
- Linhas de 32 px, `canto-8`, ícone de 18 px em `icone`, atalho à direita em `letra-apoio` e `texto-2`. Com o mouse: `hover`. Marcada: fundo `marcado`, letra em `destaque`, peso 600, com o ✓ à direita.
- Grupos separados por uma linha fina (`linha`) ou por um nome de grupo em `letra-etiqueta`, maiúsculas.
- **Uma cor no lugar do ícone (R9c, W31):** a linha pode levar uma amostra de cor (`amostra`), uma bolinha de 12 px na cor da pasta (`pasta-*`), no espaço de 18 px do ícone. É o menu "Cor" de uma pasta.
- **A busca do menu (R9c, W32):** o que começa pelo que se digitou (no nome ou numa palavra dele) vem antes do que só o contém, e o grupo com o melhor achado sobe; o nome do grupo fica, a linha fina só aparece entre grupos.
- As setas andam; a lista rola por dentro.
- **O menu de um campo da barra (R6k-4):** um painel de 320 px (`dialog`), com a mesma margem de 12 px para tudo. No topo, a escolha entre poucas "Só este · Iguais · Trabalho todo" com as três opções da mesma largura; com uma escolha só, o nome em `letra-etiqueta` ("Trabalho todo"). Embaixo, a frase do que muda em `letra-apoio` e `texto-2` (o erro do "Outro" vai no lugar dela, em `texto`, sem vermelho). Os valores numa lista, como no Word: uma linha de 32 px por valor (como as linhas do menu), o nome do modelo à direita em `letra-apoio` e `texto-2` (o nome comprido termina em "…"), o de agora com fundo `marcado`, letra em `destaque`, peso 600 e o ✓; no fim, "Outro…", que vira um campo no lugar. No pé, depois de uma linha fina, o interruptor e a ação, num botão pequeno com contorno `borda` e letra `texto` (não um link). O alinhamento usa as mesmas linhas, com ícone, e o que não vale fica apagado, com a dica. (Revisão do Francisco, 18/12/2026: ele escolheu a lista entre três prévias e, para o alto, o seletor de sempre com as opções da mesma largura, entre três.) A letra continua com o menu de sempre e o nome "Trabalho todo" no alto.
- **O menu Inserir:** a busca no alto, com o foco; o que já existe e é único mostra "ir até" em `destaque`, no lugar do atalho. É a mesma lista da "/".

- **No código (R5e-2):** `src/pecas/Menu.tsx` (`Menu` e `BotaoDeMenu`; `papel="lista"` é a lista do campo com lista), a posição em `src/pecas/posicao.ts` e `useFlutuar.ts`, estilo em `src/estilo/pecas-menu.css`.

### Janelinha

- Abre embaixo do que foi clicado (o ⚙, a citação, a marca de estado), sem ponta.
- Cartão `superficie`, borda `linha`, `canto-12`, `sombra-flutua`, 8 px de folga.
- **Dois tipos de janelinha** (R8e; decisão do Francisco de 19/12/2026, que muda a regra de antes, "não há OK"):
  - **De ajustar** (o ⚙, as Propriedades da tabela, o idioma, "O modelo mudou"): sem botão de confirmar. Toda mudança vale na hora, e o Ctrl+Z desfaz. Fecha com Esc, ✕ ou clique fora. O ⚙ diz o alcance ao lado do título ("Só este", em `letra-apoio` e `texto-2`, pelo `apoio` da peça); no Editor de modelo, onde tudo muda o modelo, não diz.
  - **De escrever** (a nota, a citação, o termo do índice, a referência escrita à mão): no pé, "Cancelar" e o botão principal "Salvar" ("Inserir nota" numa nota nova). Só ele e o Enter gravam, cada gravação num passo só do Ctrl+Z. O Esc, o ✕, "Cancelar" e o clique fora fecham sem gravar. O que pede uma janela maior ("Mais opções…", "Editar a obra", "Escrever à mão…") leva junto o que já foi mudado.
  - **Nada escrito se perde sem volta:** se o Esc, o ✕ ou o clique fora descartam algo mudado, aparece o aviso "Nota não salva" ("Citação não salva", "Termo não salvo", "Referência não salva") com "Continuar", que reabre a janelinha como estava, no lugar do bloco (a folha rola até ele, se preciso). É o jeito da obra pela metade (R7u e R8b). "Cancelar" descarta sem aviso; sem mudança, fecha calada. O rascunho mora só na memória, um de cada vez, e some quando o aviso sai, quando o bloco é apagado ou quando o mesmo bloco é aberto de novo, do zero (`src/editor/rascunho-da-janelinha.ts`). Abrir a janelinha de outro bloco não o apaga: o clique fora que fecha uma é muitas vezes o que abre a outra, e o aviso precisa ficar.
  - O Esc de uma lista aberta por cima (a do "@", a do "#", o aviso do Tab) fecha só a lista.
- **A altura nunca passa do espaço da tela** (R7u): só o miolo rola; o título e o pé (`pe`, para os botões que não cabem no miolo) ficam sempre à vista, e a janelinha não passa de cima da barra de estado.
- **Nem do cabeçalho** (R8e): na tela de escrita, a beira de cima é a de baixo do cabeçalho e da barra (`abaixoDe`); escondidos (o modo foco), não contam. Se o conteúdo cresce depois de aberta, ela se recoloca: aberta para cima, cresce para cima e não cobre o que foi clicado.
- **O foco volta sem rolar a tela** (R8e): ao fechar, o foco volta para onde estava, sem levar a folha até o começo do texto.

- **No código (R5e-2):** `src/pecas/Janelinha.tsx`, estilo em `src/estilo/pecas-janelinha.css`.

### Janela

- No meio da tela, sobre um véu escuro. Clicar fora não fecha.
- `superficie`, borda `linha`, `canto-12`, `sombra-janela`. Título numa faixa de 52 px (`letra-titulo`), com o ✕. Pé de 60 px, com os botões à direita (`altura-36`).
- **Confirmação de perda:** só para o que não tem volta. O foco começa em "Cancelar"; só o botão perigoso age. A frase do pé diz a consequência.

- **Duas opções da `Janela` (R6g):** `semFolga` tira a folga do miolo (a janela "Novo trabalho" tem a folha encostada nas bordas) e `focoInicial` diz, com um seletor, onde o foco começa (Exportar: no formato escolhido).
- **Uma opção da `Janela` (R6h):** `semFechar` tira o ✕, e o Esc não faz nada: só para uma espera que não dá para interromper no meio (a troca da pasta dos trabalhos, enquanto os arquivos são copiados). A janela fecha sozinha quando a espera acaba.
- **No código (R5e-2):** `src/pecas/Janela.tsx` (`Janela` e `ConfirmacaoDePerda`), estilo em `src/estilo/pecas-janela.css`.

### Gaveta

- Estrutura, Referências, Opções do bloco e Prévia. `superficie`, reta, da altura toda, separada do texto por uma linha `linha`. Cabeçalho de 40 px.
- Abre e fecha em 0,24 s. Abrir leva o foco para ela, menos a Prévia, que é só para olhar.
- Abaixo de 1360 px de janela, abrir uma coluna à direita tira a Estrutura.

### Aviso

- Um cartão no canto de baixo, à direita, 16 px acima da barra de estado: `superficie`, borda `linha`, `canto-10`, `sombra-flutua`, 44 px de altura.
- O texto, a ação em `destaque` e peso 600, e o ✕. No máximo duas ações.
- Some em 8 s; espera com o mouse ou o foco nele. Um erro só some pelo ✕.
- Fica acima da moldura da tela de escrita (o cabeçalho, a barra, a tira de ícones, as gavetas e a Prévia) e abaixo do véu das janelas (`--camada-aviso`; na R6g se viu que a tira escondia o ✕ do aviso).

- **No código (R5e-2):** `src/pecas/Aviso.tsx` (`Aviso`, `avisar()` e `LugarDosAvisos`), estilo em `src/estilo/pecas-aviso.css`.

### Marca de estado

- No cabeçalho, ao lado do selo do modelo, enquanto o estado durar ("Modelo mudou", "Obras travadas").
- Etiqueta `canto-redondo`, 22 px de altura, fundo `etiqueta`, letra `texto-2` em `letra-etiqueta`. O clique abre a janelinha dela; aberta, fundo `marcado` e letra em `destaque`.

- **No código (R5e-1):** `src/pecas/Etiqueta.tsx` (`MarcaDeEstado`), estilo em `src/estilo/pecas-etiqueta.css`.

### Etiqueta

- 20 px de altura, `canto-6`, `letra-etiqueta`, peso 500.
- Cinza ("só neste trabalho"): fundo `etiqueta`, letra `texto-2`. Amarela ("faltam dados"): `falta-fundo` e `falta-letra`. A pasta, no cartão do trabalho: o fundo e a cor forte da pasta, peso 600.

- **No código (R5e-1):** `src/pecas/Etiqueta.tsx` (`Etiqueta`, com os oito tons), estilo em `src/estilo/pecas-etiqueta.css`.

### A ajuda, o "?"

- Colado ao nome da coisa que pede explicação. Aceso, fica em `destaque` com um fundo redondo `marcado`.
- Abre um cartão como a dica do mouse, com uma frase curta, sem botões. O foco fica no "?".

- **No código (R5e-2):** `src/pecas/Ajuda.tsx`, estilo em `src/estilo/pecas-dica.css`.

### Dica do mouse

- Cartão `superficie`, letra `texto-2`, borda `linha`, `canto-8`, `sombra-flutua`, 6 × 10 px de folga. Várias linhas valem (o `\n` do texto quebra a linha).
- **Aparece** 500 ms depois de o mouse chegar; com o foco que anda pelo teclado (Tab e setas), na hora. **Some** ao sair, ao apertar o botão, ao rolar, com o Esc e quando quem a abriu sai da tela. Com o mouse apertado (um arrasto), nunca abre. Um botão apagado também mostra a dica: é onde ela diz por que está apagado.
- **Não abre por cima de um menu nem de uma janelinha:** se há um aberto, a dica do que está fora dele não abre; a de uma linha de dentro vai para o lado dele, na altura da linha, e o menu continua aberto.
- **O leitor de tela ouve o nome uma vez:** a dica só vira a descrição do botão (`aria-describedby`, enquanto aparece) se diz algo além do `aria-label` ou do texto. A dica igual ao texto que está na tela, inteiro, não aparece; cortada com reticências, aparece (mostra o texto todo).
- **Como se usa (R6n-2):** quem explica leva `data-dica="a frase"`, **nunca `title`** (o `title` mostra a dica do Windows). `BotaoDeIcone`, a `EscolhaEntrePoucas` só com ícone, o `GrupoDeLigados` e as linhas do `Menu` já levam o nome ou a `dica` no `data-dica`. O que o editor põe no texto (a nota, o termo do índice, o espaço, o idioma do trecho, o "fora da norma") leva o atributo no `renderHTML` ou na decoração, e não entra no documento nem no histórico. Um só ouvinte, `DicasDoApp`, montado em `App.tsx`, mostra o cartão; o teste `src/pecas/sem-dica-do-navegador.test.ts` barra o `title` nas telas.
- A `DicaDoMouse` (um elemento filho dentro de um `span`) continua na peça, para quem precisa da dica presa a um elemento só; as telas usam o atributo.

- **No código:** `src/pecas/DicaDoMouse.tsx` (`DicaDoMouse` e `DicasDoApp`) e `CartaoFlutuante.tsx`, estilo em `src/estilo/pecas-dica.css`.

### Área de clique (M-76)

- Todo botão, link e campo tem no mínimo 24 × 24 px de **área de clique**, mesmo que o desenho seja menor, e o desenho não muda: o que falta vira uma área transparente em volta (`::after`). Os botões das peças já cumprem; os feitos à mão (o selo do modelo, o contador de palavras, "Usado em" e "Usada em", os endereços do "Sobre") estão em `src/estilo/area-de-clique.css`.
- **Para conferir:** com o `npm run dev` ligado, `node scripts/medir-areas-de-clique.mjs` passa pelas telas principais, com as janelas e os menus abertos, a 1400 e a 1000 px, nos dois temas. Ele aponta o mouse em volta de cada elemento e lista o que responde em menos de 24 px ("PEQUENO"); o que tem o tamanho certo mas está em parte coberto por outro elemento sai como "coberto". O texto corrido do trabalho fica fora da conta, com o motivo escrito no próprio script. A etapa 7 usa este roteiro.

### Bloco do editor

- Selecionado: o contorno de seleção (borda de 1 px em `destaque`, `halo` de 3 px). À esquerda, a alça de mover e o ⚙.
- O ⚙ de um bloco diferente do modelo fica em `destaque`, sem fundo e sem ponto.
- A citação: fundo `citacao`, letra em `destaque`, `canto-4`. Selecionada, ganha um contorno de 1,5 px em `destaque`.

### Selecionar

- **O quadrado** (R8g, linha 41; decisão de 19/12/2026, opção B do Francisco) é um só em todo lugar: 20 px, canto `canto-4`; vazio, borda `borda` de 1,5 px e fundo `superficie`; escolhido, `destaque` cheio com o ✓. (Antes era um círculo; "pode marcar vários" é o que o quadrado diz.) A classe é `.ap-selecionar__quadrado`.
- As ações ficam num cartão flutuante no pé da coluna ou da tela, igual ao do aviso.

- **No código (R5e-1):** `src/pecas/Selecionar.tsx`, estilo em `src/estilo/pecas-selecionar.css`.

### O vazio

- "A abelha saiu de casa": o favo apagado, um anel de pontos no lugar da abelha e o voo pontilhado com a voltinha. Parado.
- 96 px nas telas inteiras, 64 px em colunas e janelas. Os arquivos estão em Assets › Vazio.

- **No código (R5e-1):** `src/pecas/Vazio.tsx` (os dois desenhos estão copiados em `src/pecas/vazio/`, e um teste confere que são iguais aos de `reforma-visual/`), estilo em `src/estilo/pecas-vazio.css`.

**A galeria das peças (R5e-1):** `npm run dev` e o endereço `http://localhost:1420/#/galeria-das-pecas` mostram cada peça em todos os estados, nos dois temas (o seletor do alto troca o tema). Só existe no `npm run dev`; o programa montado não a leva. As peças que flutuam (menu, janelinha, janela, aviso, dica, o "?") e as seis da seção 6 entraram na R5e-2: a galeria as mostra paradas num palco (para a foto) e de verdade (o botão abre a peça).

### As duas peças da R6m-1 (polimento, 18/12/2026; aval do Francisco nas prévias)

- **A linha que abre (`LinhaQueAbre`):** título à esquerda, resumo do que já está preenchido ao lado (em `--texto-2`), selo opcional (`Etiqueta`) e uma seta que gira. Abre e fecha o conteúdo sem desmontá-lo (`hidden`). Para seções raras ou longas dentro de um cartão; o que a pessoa preenche sempre fica aberto. Sem resumo e sem selo, o título ocupa a linha. `src/pecas/LinhaQueAbre.tsx`, `src/estilo/pecas-linha-que-abre.css`.
- **O grupo de ligados (`GrupoDeLigados`):** botões B I U AA na faixa cinza da escolha entre poucas, mas cada um liga e desliga por conta própria (`aria-pressed`); o ligado é branco, em relevo, peso 600. Para vários estilos que se somam; para escolher um entre poucos continua a `EscolhaEntrePoucas`. `src/pecas/GrupoDeLigados.tsx`, `src/estilo/pecas-grupo-de-ligados.css`.

## 6. As seis peças da R5a (decisões)

De quem é cada decisão: onde diz "Francisco, ok", ele aprovou a proposta do Claude; o resto é do Claude, aprovado com o quadro.

### O menu (peça comum dos dois)
O mesmo cartão do ⋯ de um trabalho (R4b-4): superfície, linha, canto de 10 px, sombra de menu, 6 px de folga; linhas de 32 px com canto de 7 px, ícone de 18 px, atalho à direita em 12 px no texto secundário. Abre embaixo do botão, que fica aceso (fundo de item marcado, letra e ícone em destaque). Se não couber à direita, alinha pela borda direita do botão.

### "Inserir ▾"
- 272 px de largura. No alto, a busca ("Buscar o que inserir"), com o foco.
- Três grupos, com o nome em maiúsculas pequenas (11,5 px, peso 600): **No texto** (Lista; Citação longa; Tabela, Alt+T; Figura; Nota de rodapé, Alt+N), **Página** (Quebra de página, Ctrl+Enter; Página em branco), **Partes do trabalho** (Sumário; Lista de referências; Glossário; Apêndice; Anexo; Índice remissivo).
- O que já existe no trabalho e é único (no exemplo, o Sumário e a Lista de referências) mostra "ir até" à direita, em destaque, no lugar do atalho.
- É a mesma lista do menu "Inserir" do cabeçalho e da "/" (R3b).
- **Sete ícones novos, da Iconoir (Francisco, "ok"):** Quebra de página `page-flip`; Página em branco `empty-page`; Sumário `numbered-list-left`; Glossário `open-book`; Apêndice `page-plus`; Anexo `attachment`; Índice remissivo `page-search`. A Lista de referências usa o `book`, como as Referências.

### "Tabela ▾"
- A 1400 px (168 px de largura): só a troca Tabela · Quadro; a linha atual marcada, com o ✓.
- A 1000 px (232 px): a troca e, depois de uma linha fina, o que saiu da barra: Tirar a linha, Tirar a coluna; Juntar células, Separar células; Larguras das colunas… (com os ícones da barra, R4b-2).
- **Juntar e Separar na barra estreita (R9c, W35):** quando dá para juntar (duas ou mais células escolhidas) ou separar (uma célula juntada), o botão fica na barra também na janela estreita, ao lado do "Tabela ▾".

### O pé do ⚙ de uma peça da Abertura (R9c, W34)
- "Tirar da abertura" fica no pé, à esquerda do ⋯, num botão quieto com a letra em `perigo` (como as ações de apagar nos menus), e não mais escondido dentro do ⋯.

### O cartão do Ctrl+H (R9c, W37)
- O cartão do Localizar e substituir fica a 20 px (`esp-20`) da borda direita do texto, com 312 px de largura; se a folha estiver perto demais, encolhe até 256 px para não cobrir o texto (fica 8 px longe da linha).

### O "?"
- O "?" aceso fica em destaque, com um fundo redondo de item marcado.
- Abre embaixo dele um cartão como a dica do mouse (R4b-6): superfície, linha, canto de 8 px, sombra leve, 292 px de largura, letra de 13 px no texto secundário. Uma frase curta, sem botões.
- **A frase do PDF/A (Francisco, "ok"):** "Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir."

### "Modelo mudou"
- **O aviso:** o cartão do canto de baixo (R4b-2), com "O modelo APA mudou", a ação "Ver o que mudou" e o ✕.
- **A marca de estado (Francisco, "ok"):** uma etiqueta redonda como o selo do modelo (22 px de altura), cinza (fundo da etiqueta cinza, letra no texto secundário, 11,5 px, peso 600), ao lado do selo. Com a janelinha aberta, fica com o fundo de item marcado e a letra em destaque. A marca "Obras travadas" é igual.
- **A janelinha (Francisco, "ok"):** abre embaixo da marca, 468 px. No alto, "O modelo APA mudou", o número de mudanças e o ✕. Uma linha por mudança: onde é ("Citação longa · recuo") e, embaixo, o antes → o depois (o depois mais escuro); à direita, "Manter" e "Atualizar". No pé, "Manter tudo" e "Atualizar tudo" (o botão principal). Vale na hora, sem "OK", e o Ctrl+Z desfaz, como as outras janelinhas.

### Juntar obras
- Janela de 680 px. Uma tabela com só os campos diferentes: uma coluna por obra (no alto, autor e ano, e "usada em N trabalhos"), e em cada campo se escolhe qual valor fica (o círculo de escolha de Exportar; a célula escolhida com o fundo de item marcado). O campo sem valor mostra "vazio".
- Embaixo, "Como fica": a referência pronta, na caixa da referência do formulário da obra (R4b-6).
- No pé: "Os 3 trabalhos passam a usar esta obra. Não dá para desfazer." (Francisco, "ok"), "Cancelar" (com o foco) e **"Juntar" em vermelho (Francisco, "ok")**: juntar não tem volta, e entra na regra das ações perigosas (R4b-4).

### Destravar as obras
- Janela de 680 px. Só as obras que mudaram na Biblioteca desde que o trabalho foi travado. Em cada uma: autor e ano; o campo que mudou, com "Antes" (no texto secundário) e "Agora"; à direita, a escolha "Atualizar · Continuar travada" (o botão branco em relevo dentro da faixa cinza).
- No pé: "As outras 12 obras não mudaram na Biblioteca." (Francisco, "ok"), "Cancelar" e "Destravar" (o botão principal, com o foco). Destravar não é ação perigosa (R4b-4).

### O interruptor
- 34 × 20 px, como na R4b-6. Parado: desligado, fundo de campo, borda e bolinha na cor da borda de campo; ligado, destaque cheio com a bolinha na cor da superfície.
- Com o mouse em cima: desligado, a borda e a bolinha escurecem para o texto secundário; ligado, o destaque um passo mais forte (#0F3DB4 no claro, #A8BEFF no escuro).
- Com o foco do teclado: o contorno de foco de 2 px em destaque, a 2 px da peça.
- Sem poder mexer: tudo num cinza apagado (#C3C9D6 sobre #F1F3F8 no claro; #4A4D55 sobre #2B2C2F no escuro), e o nome da linha no texto secundário.
- A linha inteira liga e desliga; a área de clique nunca tem menos de 24 px de altura (M-76).

## 7. O que ficou para a etapa 6 (feito: a etapa 6 terminou)

Tudo o que `reforma-decisoes-visual.md` lista na seção 13, agora com os nomes e a escala deste documento: cada tela troca as variáveis antigas pelas novas, a letra pela IBM Plex Sans, os ícones pela Iconoir e as peças de hoje pelas peças comuns. As licenças novas (Iconoir MIT, Lucide ISC, IBM Plex OFL) entram na janela "Sobre o Apud" quando a primeira tela as usar.

## 8. Uma tela nova

A ordem para fazer ou mexer numa tela (foi a da etapa 6, uma parte por vez, e é a de toda tela daqui em diante):
1. **Abrir o quadro da tela** (`reforma-decisoes-visual.md`, seção 1, se ela existe lá), esta ficha e a galeria das peças (`npm run dev`, `/#/galeria-das-pecas`). O quadro manda na estrutura e no desenho; a ficha, nos nomes e nas medidas. Tela que muda a disposição, um elemento importante, a cor, a letra, um ícone, uma animação ou o jeito de uma função é decisão do Francisco: mostre a prévia antes de programar.
2. **Só as variáveis do sistema:** cada cor, letra (`--letra-*`), canto (`--canto-*`), espaço (`--esp-*`), altura (`--altura-*`), sombra e camada (`--camada-*`) pelo nome desta ficha. Nenhuma cor nem medida solta. A letra é a IBM Plex Sans (`var(--fonte-interface)`).
3. **Os ícones pela peça `Icone`,** pelo nome da função (`src/pecas/funcoes.ts`).
4. **As peças comuns de `src/pecas/`:** botões `Botao` e `BotaoDeIcone`; campos `CampoDeTexto` e `CampoComLista` (a lista é o `Menu` com `papel="lista"`); escolhas `EscolhaEntrePoucas` e `EscolhaComDescricao`; menu `BotaoDeMenu` ou `Menu`; janelinha `Janelinha`; janela `Janela` (ou `ConfirmacaoDePerda`); aviso `avisar()`; o "?" `Ajuda`; a dica do mouse com `data-dica` (nunca `title`). **Peça nova só entra se nenhuma serve, e com o aval do Francisco.**
5. **O estilo da tela** num arquivo de `src/estilo/`, na ordem de `indice.css`, com o par de contraste dele em `src/pecas/contraste.test.ts`. O que for botão feito à mão ganha a área de clique de 24 × 24 px (`area-de-clique.css`).
6. **Conferir:** num Chrome de verdade, nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, pelo teclado, sem erros no console; `node scripts/medir-areas-de-clique.mjs` (nenhum "PEQUENO"); os testes de estilo e de contraste de `src/pecas/`. Toda peça ou opção nova de peça entra na galeria.

**As camadas da tela de escrita (R6e, pendência 30):** quem fica por cima de quem está escrito **num lugar só**, o bloco `--camada-*` do `src/tema/tema.css`, e nenhum CSS usa número solto de `z-index` acima de 3. Da de baixo para a de cima: as gavetas (`gaveta`), a tira de ícones (`tira`), a barrinha do Localizar (`localizar`), a Prévia como camada por cima do texto (`por-cima`), a barra de ferramentas (`barra`), o cabeçalho (`cabecalho`), os avisos (`aviso`), o véu e as janelas (`janela`) e, na frente de tudo, os menus, as janelinhas e as dicas (`flutua`). **O véu cobre o cabeçalho e a barra.** O teste `src/estilo/camadas-da-tela-de-escrita.test.ts` confere a ordem e que cada peça usa a camada dela.

**Como as peças que flutuam se comportam** (valem para todas as telas): abrir um menu, uma janelinha, uma dica ou o "?" fecha a anterior (`src/pecas/camadas.ts`); o Esc fecha só a peça da frente, e devolve o foco a onde estava; clicar fora fecha as leves, e não fecha a janela; o foco fica preso na janela; só o miolo rola. O botão de onde um menu ou uma janelinha abre é passado por `ref` (`Botao`, `BotaoDeIcone` e `MarcaDeEstado` aceitam), e o clique nele alterna.
