# Apud: o sistema de design (a etapa 5 da reforma)

Feito em 15/12/2026, no Projeto do Apud, em duas partes de desenho aprovadas pelo Francisco (R5a, as peças que faltavam; R5b, a escala), a partir da direção visual da etapa 4 (`reforma-decisoes-visual.md`). **É a ficha única do visual do Apud:** os nomes das cores, a escala, as sombras e as regras de cada peça. O código da etapa 6 segue este documento.

**O que vale quando dois documentos discordam:** nas cores, desde a etapa 10 (o kit "tinta e mel", 20/12/2026), vale esta ficha (seção 2); nos ícones, nas medidas da moldura e nas decisões de cada tela, vale `reforma-decisoes-visual.md`; este documento só dá nome a elas e acrescenta a escala, as seis peças novas e as regras das peças. Onde a escala (seção 3) junta medidas que a etapa 4 desenhou soltas, vale a escala.

**Os quadros** (abrem só no claude.ai; a sessão não lê): o da etapa 5, https://claude.ai/artifact/VTndsK92LN71f2zmVmqj4o (as seis peças, linhas 1 a 6, e a escala, linha 7, nos dois temas), e o artefato "Apud: sistema de design", https://claude.ai/artifact/DxUgfu6peksn1PLNve1nJU (este mesmo conteúdo, para navegar). Os três quadros da etapa 4 estão em `reforma-decisoes-visual.md`, seção 1.

**Limites:** os quadros são desenhos parados. Os dois menus a 1000 px foram desenhados só no tema claro. As telas da etapa 4 não foram redesenhadas com a escala aplicada. A letra IBM Plex Sans não carregou nas conferências do Claude da etapa 5 (o Francisco a viu no navegador).

**No código (R5d, 16/12/2026):** as seções 2 e 3 estão em `src/tema/tema.css`, com o mesmo nome (`--nome`) e o mesmo valor; o teste `src/tema/sistema-de-design.test.ts` lê as tabelas daqui e confere. Por isso **as tabelas das seções 2 e 3 têm um formato fixo** (uma linha por nome, o nome entre crases na primeira coluna): quem mudar um valor muda aqui e no `tema.css`.

## 1. O princípio, a direção e a voz

### O princípio

Um app que torna simples o processo de formatar e escrever trabalhos acadêmicos, fácil de usar, que serve como guia e não como barreira. Toda decisão é julgada por isto: guia ou atrapalha?

O app deve transmitir calma, clareza e rigor acadêmico. O protagonismo é do texto; a interface recua e parece leve.

### A direção, em poucas linhas

- **O texto é a base da janela,** sempre ali. Os painéis laterais (Estrutura, Referências, Anotações, Opções do bloco, Prévia) são gavetas brancas e retas, da altura toda, que abrem e fecham, separadas por uma linha fina (`linha`).
- **O cabeçalho e a barra de ferramentas são uma peça só,** na cor `superficie`, com a `sombra-topo` embaixo.
- **O fundo do editor é `fundo`,** o papel (um branco quase puro), só na área do texto. A tela Trabalhos usa o mesmo fundo.
- **Cada cor tem um papel só (etapa 10, o kit "tinta e mel"):** a tinta (`texto`, `principal`) é tudo o que se lê e se aperta; o mel (`mel`, `citacao`, `mudou`) é só a marca, a citação, o valor mudado e o "onde você está"; as flores (lavanda, papoula, borragem) são os avisos. Nada de cor de destaque solta: cada uso se julga pelo papel (seção 2).
- **IBM Plex Sans** no texto do editor e em toda a interface. O logo é a colmeia que pinga e o nome "apud", os dois como desenho (R16c, o kit v5, no desenho do Francisco); nas versões grandes (hoje, a janela "Sobre"), leva embaixo a palavra "editor" (em `--logo-2`), e no alto do programa, só "apud".
- **A abelha fica só no logo (também no que se abre na tela de abertura), no vazio, nos três carregandos, no ponto do "Salvo" e no pop-up "Anotar lendo" (R15e, com o aval do Francisco).** Nenhum ícone de botão ou de menu, divisória ou aba leva abelha ou favo.
- A organização vem de divisórias finas, alinhamento preciso e espaço em branco. Não usar: sombras pesadas, cartões dentro de cartões, degradês decorativos, cantos muito arredondados, emojis nos menus, ícones de "brilho de IA".

### A voz dos textos

- **O nome de um botão diz o que ele faz,** curto e no jeito comum dos programas: "Exportar…", "Juntar", "Destravar", "Atualizar tudo". Reticências quando o botão abre uma janela antes de agir.
- **A tela se explica sozinha.** Nada de linha de explicação embaixo de um item nem de bloco de texto dizendo onde ficam as coisas. Quando algo pede explicação, entra um "?" colado ao nome, com uma frase curta.
- **Um aviso informa sem assustar.** Diz o que aconteceu e oferece no máximo duas ações: "“Estudo de caso” foi para a Lixeira · Desfazer".
- **Diferente da norma não é erro.** O app diz o que mudou ("Na APA: 2"), sem tom de alerta.
- **Só o que não tem volta pede confirmação,** e a frase diz a consequência: "Os 3 trabalhos passam a usar esta obra. Não dá para desfazer."
- **O programa se chama "Apud Editor", por inteiro** (R12a). Nas frases de ajuda e nos avisos, prefira não dizer o nome: tire o sujeito ("o número entra sozinho") ou diga "o programa". "Apud Editor" só em títulos, no "Sobre", na versão e no tipo do arquivo. Ficam "Do Apud" e "Modelos do Apud" (os modelos que vêm prontos), o nome das pastas e o apud da citação. O teste `src/nome-do-programa.test.ts` barra o resto.
- Termos fixos: "modelo" (não "perfil"); "ajustável" (não "depende da faculdade"); "trabalho" (não "documento"); "obra" (o que entra na Biblioteca e na lista de referências).
- Sentença com maiúscula só na primeira palavra. Nomes de grupo, em maiúsculas pequenas (`letra-etiqueta`).

## 2. As cores, com nome

**Etapa 10, o kit "tinta e mel" (20/12/2026, aprovado pelo Francisco em telas reais do Apud), com menos amarelo desde a R10e (21/12/2026), e com a citação em âmbar e o preto mais suave no claro desde a R10f (21/12/2026).** Esta seção substitui a tabela de antes (a do cobalto, `destaque`, que fazia oito trabalhos: o botão principal, onde você está, o item escolhido, a citação, o que a pessoa mudou, o foco, a marca e o "Salvo"). O kit novo não troca o azul por amarelo nos mesmos lugares: o mel é claro demais para letra. **Cada cor passa a ter um papel só:**

1. **Papel:** o fundo e as superfícies. Preto, branco e cinza puro: nenhum cinza tem tom amarelado (os três canais são iguais; um teste confere).
2. **Tinta:** tudo o que se lê e se aperta. Letra, ícones, botões, foco do teclado (`texto`, `texto-2`, `icone`, `principal`).
3. **Mel:** só em quatro lugares. **A marca** (o favo, o "Salvo", o vazio e os carregandos); **onde você está** (o traço na aba, na Estrutura, nas Configurações e no Editor de modelo, e as marcas que só aparecem ao arrastar ou ao ajustar); **a citação e o valor que a pessoa mudou**, só na letra, em âmbar no claro e mel no escuro (`citacao` e `mudou`); e **a pasta Mel**. **Nunca é letra de ação nem fundo de botão.** O fundo claro `citacao-marcada` só aparece na citação com o mouse em cima ou selecionada.
4. **Flores:** só o que pede atenção. Lavanda (`falta-*`) para o que falta, papoula (`perigo`) para apagar, borragem (`achado*`) para o Localizar.

| Nome | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `fundo` | #fcfcfc | #161616 | Papel. Fundo do editor e das telas. |
| `superficie` | #ffffff | #1e1e1e | Papel. Barras, gavetas, cartões, menus, janelas. |
| `fundo-fichas` | #f7f7f7 | #121212 | O fundo da coluna Anotações, embaixo das fichas de papel. |
| `campo` | #ffffff | #191919 | Papel. Fundo de campo. |
| `linha` | #e5e5e5 | #363636 | Divisórias. |
| `linha-leve` | #efefef | #2b2b2b | Divisória entre linhas de uma lista. |
| `borda` | #808080 | #8c8c8c | Borda de campo, botão e círculo. |
| `texto` | #262626 | #eeeeee | Tinta. Todo texto, o foco do teclado e a ação escrita. |
| `texto-2` | #545454 | #b6b6b6 | Tinta. Texto de apoio. |
| `icone` | #525252 | #acacac | Tinta. Ícone parado e as palavrinhas do carregando pequeno. |
| `principal` | #262626 | #eeeeee | Tinta. O botão principal, o interruptor ligado, o quadrado e o círculo escolhidos. |
| `sobre-principal` | #ffffff | #141414 | Letra e desenho sobre `principal`. |
| `principal-hover` | #454545 | #ffffff | `principal` com o mouse em cima. |
| `mel` | #ffb113 | #ffb113 | Mel. O favo, o traço de "onde você está", a abelha sozinha ("Salvo", vazio, carregando pequeno) e as marcas de arrastar e ajustar. Nunca é letra nem fundo de botão. |
| `traco-lugar` | var(--mel) | var(--mel) | O traço de "onde você está" e as marcas de arrastar e ajustar. Com "Mais contraste", vira `texto`. |
| `citacao` | #aa5b02 | #d9b25b | Âmbar no claro, mel no escuro. **A letra** da citação no texto (era o fundo até a R10e). Só para citação. |
| `citacao-marcada` | #fff2e2 | #504019 | Mel claro. O fundo da citação com o mouse em cima ou selecionada. Só para citação. |
| `moldura-do-bloco` | #bebebe | #585858 | Neutra. A moldura de 1 px do bloco selecionado. |
| `mudou` | #aa5b02 | #d9b25b | Igual a `citacao`. Só em dois lugares: a letra do valor que a pessoa mudou (e o ⚙ do bloco mudado), e a citação da frase atual no modo foco. |
| `halo` | rgba(20, 20, 20, 0.10) | rgba(255, 255, 255, 0.14) | O halo de 3 px do campo com o cursor. |
| `marcado` | #ececec | #323232 | Neutro. Item marcado num menu, botão ligado da barra, selo do modelo, aba da coluna. Letra em `texto`. |
| `hover` | #f4f4f4 | #2a2a2a | Passar o mouse; a faixa da escolha entre poucas. |
| `hover-marcado` | #e0e0e0 | #404040 | Passar o mouse sobre o marcado. |
| `hover-linha` | #fafafa | #232323 | Passar o mouse numa linha de lista. |
| `escolhida` | #ffffff | #444444 | O escolhido em relevo, na escolha entre poucas. |
| `etiqueta` | #ececec | #323232 | Etiqueta neutra, marca de estado e o número da nota de rodapé. |
| `selecao` | #dedede | #424242 | O texto selecionado com o mouse ou o teclado. Neutra de propósito: em mel, as citações sumiriam dentro da seleção. |
| `moldura-previa` | #ececec | #101010 | Em volta da página, na Prévia. |
| `atras-da-folha` | #f3f3f3 | #1a1a1a | Atrás da folha, em Novo trabalho. |
| `folha` | #ffffff | #ffffff | Branca nos dois temas. |
| `folha-letra` | #262626 | #262626 | A letra sobre a folha, nos dois temas. |
| `tabela-cabecalho` | #f6f6f6 | #222222 | Cabeçalho de tabela. |
| `tabela-linha` | #d6d6d6 | #464646 | Linhas da tabela; o fio em volta da folha. |
| `quebra` | #b2b2b2 | #686868 | Linha tracejada da quebra de página. |
| `linha-mais` | #b2b2b2 | #686868 | Neutra. A linha do "+" entre elementos. |
| `foco-outros` | #8e8e8e | #7c7c7c | Modo foco: os outros parágrafos. Abaixo de 4,5:1 de propósito. |
| `foco-citacao-fora` | #b77f55 | #9d8250 | Modo foco: as citações fora da frase atual. Abaixo de 4,5:1 de propósito. |
| `perigo` | #b4232f | #ff9d96 | Papoula. Só o que apaga ou não tem volta. |
| `sobre-perigo` | #ffffff | #3d0709 | Letra sobre `perigo`. |
| `hover-perigo` | #fdeae8 | #47211f | Passar o mouse numa ação perigosa; fundo da citação apagada. |
| `falta-fundo` | #ebe3fb | #3f3168 | Lavanda. O que falta numa obra ou numa citação. |
| `falta-letra` | #4f2f96 | #dccdff | Letra sobre `falta-fundo`. |
| `falta-faixa` | #7d57c7 | #b097f0 | O ponto e o traço do que falta. |
| `achado` | #cdeaf8 | #17435a | Borragem (azul). As palavras achadas pelo Localizar. |
| `achado-atual` | #74c4ea | #1f6f97 | A palavra atual, no Localizar. |
| `achado-contorno` | #15648f | #8fd3f5 | O contorno da palavra atual. |
| `apagado` | #c8c8c8 | #4a4a4a | Peça sem poder mexer. |
| `apagado-fundo` | #f3f3f3 | #242424 | Fundo da peça sem poder mexer. |
| `veu-janela` | rgba(20, 20, 20, 0.38) | rgba(0, 0, 0, 0.6) | O véu atrás das janelas. |
| `pasta-mel` | #744c00 | #f4b92a | Pasta mel: o desenho e a letra do rótulo. |
| `pasta-mel-fundo` | #fcf0cb | #42371b | O fundo da pasta mel. |
| `pasta-azul` | #1f638c | #8ccbf0 | Pasta azul: o desenho e a letra do rótulo. |
| `pasta-azul-fundo` | #dceef8 | #1b3647 | O fundo da pasta azul. |
| `pasta-verde` | #386a3c | #9bc98f | Pasta verde: o desenho e a letra do rótulo. |
| `pasta-verde-fundo` | #e2f0df | #2a3d27 | O fundo da pasta verde. |
| `pasta-rosa` | #98356b | #f0a3c6 | Pasta rosa: o desenho e a letra do rótulo. |
| `pasta-rosa-fundo` | #f9e4ef | #43202f | O fundo da pasta rosa. |
| `pasta-violeta` | #5a3fa0 | #b9a3f5 | Pasta violeta: o desenho e a letra do rótulo. |
| `pasta-violeta-fundo` | #ebe4fa | #2f2647 | O fundo da pasta violeta. |
| `pasta-terra` | #8a4526 | #e8a583 | Pasta terra: o desenho e a letra do rótulo. |
| `pasta-terra-fundo` | #f7e5da | #4a2c1d | O fundo da pasta terra. |
| `marca-mel` | #fbe5a3 | #54431a | O marca-texto mel das anotações (R15c). Quem pinta é a pessoa: é a exceção à regra do mel. |
| `marca-mel-borda` | #d9a21b | #d9a21b | A borda da bolinha do marca-texto mel, na barra de seleção. |
| `marca-verde` | #cfe8ca | #2c4a2b | O marca-texto verde das anotações. |
| `marca-verde-borda` | #7fb377 | #7fb377 | A borda da bolinha do marca-texto verde. |
| `marca-rosa` | #f7cfe2 | #58283f | O marca-texto rosa das anotações. |
| `marca-rosa-borda` | #d58aae | #d58aae | A borda da bolinha do marca-texto rosa. |

**As regras de uso**

- **Texto:** todo par de letra da tabela passa de 4,5:1 nos dois temas, menos `foco-outros` e `foco-citacao-fora`, de propósito (no modo foco, a hierarquia vale mais que o contraste fora da frase do cursor). O teste `src/tema/kit-tinta-e-mel.test.ts` confere.
- **O mel perto de 2:1 no claro, de propósito:** por isso ele nunca é o único jeito de saber algo (onde você está também leva o fundo `marcado` e o peso 600 (R10e: no claro o traço tem só 2,2:1, e o negrito não distingue entre vizinhos também em negrito); a citação é só a letra em `citacao`, peso 500, e o fundo aparece com o mouse).
- **O marca-texto das anotações (R15c) é a exceção à regra do mel, com o aval do Francisco:** `marca-mel`, `marca-verde` e `marca-rosa` só pintam o que a pessoa escolheu pintar, numa página de anotações. O mel não quer dizer "onde você está" porque quem pinta é ela, e não a interface; e amarelo é a cor que se espera de um marca-texto. Nenhuma tela usa as três para outra coisa. A letra em cima delas é sempre `texto`, a 4,5:1 ou mais nos dois temas (`src/pecas/contraste.test.ts`).
- **Bordas:** `borda` em campo, botão e círculo, porque ali a borda sozinha mostra onde fica o controle (3:1 ou mais). `linha` e `linha-leve` só separam.
- **O tema escuro** troca cada cor pelo par dela. No escuro, o botão principal é claro com a letra escura (`sobre-principal`), e o vermelho também.
- **Sobre a folha branca** (a página da Prévia, as prévias de Trabalhos, a folha de Novo trabalho, a amostra das Configurações, as miniaturas da logo) **valem sempre as cores do claro**, também no tema escuro. A lista das folhas mora num lugar só: o seletor do tema claro, no `src/tema/tema.css`; o teste confere que toda regra com o fundo `folha` está nela. **Única exceção (R19b):** no escuro, a miniatura de Trabalhos fica a 90% do brilho, para o branco não ofuscar; nenhuma cor muda.
- **As pastas** escolhem uma de seis cores: **Mel** (a padrão, de quem nunca escolheu), Azul, Verde, Rosa, Violeta e Terra. O cartão da pasta fica neutro; a cor vai só no quadrado do ícone e no rótulo com o nome da pasta. No escuro, o quadrado também usa o fundo suave com o desenho na cor (R10e). O `Pastas.json` subiu para a versão 2 (âmbar vira mel; petróleo vira azul; sem cor vira mel).
- **O que saiu na etapa 10:** `destaque`, `sobre-destaque`, `interruptor-hover`, `pasta-ambar`, `pasta-ambar-fundo`, `pasta-petroleo` e `pasta-petroleo-fundo`, na lista de `src/tema/variaveis-de-antes.ts`, que barra a volta. O nome `destaque` saiu de propósito: cada uso foi julgado de novo pelo papel.
- **`--logo`** (o nome "apud" e a abelha junto do favo): `#271602` no claro e `#ffffff` no escuro.
- **`--logo-2`** (a palavra "editor" do logo, e mais nada; R16c): `#6b5a48` no claro e `#c9b8a3` no escuro.

### Com "Mais contraste" (R25)

Preferências › Aparência › "Mais contraste" (nasce desligado; `src/tema/mais-contraste.ts`). São as mesmas peças e os mesmos lugares, com linhas e letras mais fortes. Só estas variáveis trocam (`src/tema/mais-contraste.css`); as outras ficam como na tabela de cima, e as folhas brancas continuam com as do claro comum. A letra passa de 7:1 (menos `texto-2` sobre `hover-marcado` no escuro, 6,4:1, e a palavra atual do Localizar no escuro, 5,6:1); bordas, ícones e o traço passam de 4,5:1 (`src/pecas/contraste.test.ts`).

| Nome | Claro | Escuro |
| --- | --- | --- |
| fundo | #ffffff | #000000 |
| fundo-fichas | #ffffff | #000000 |
| superficie | como hoje | #000000 |
| campo | como hoje | #000000 |
| linha | #767676 | #8a8a8a |
| linha-leve | #949494 | #6e6e6e |
| borda | #000000 | #ffffff |
| texto | #000000 | #ffffff |
| texto-2 | #333333 | #d6d6d6 |
| icone | #000000 | #ffffff |
| principal | #000000 | #ffffff |
| principal-hover | #333333 | #d6d6d6 |
| sobre-principal | como hoje | #000000 |
| citacao | #6e3700 | #ffd166 |
| mudou | #6e3700 | #ffd166 |
| citacao-marcada | #ffe3bd | #4a3800 |
| moldura-do-bloco | #6b6b6b | #a0a0a0 |
| halo | rgba(0,0,0,.35) | rgba(255,255,255,.4) |
| marcado | #dadada | #383838 |
| hover | #ececec | #262626 |
| hover-marcado | #c8c8c8 | #474747 |
| hover-linha | #f2f2f2 | #1c1c1c |
| escolhida | como hoje | #3d3d3d |
| etiqueta | #dedede | #3d3d3d |
| selecao | #c8c8c8 | #555555 |
| tabela-cabecalho | #efefef | #1c1c1c |
| tabela-linha | #6b6b6b | #a0a0a0 |
| quebra | #6b6b6b | #a0a0a0 |
| linha-mais | #6b6b6b | #a0a0a0 |
| foco-outros | #767676 | #949494 |
| foco-citacao-fora | #9a6433 | #bd9a4e |
| perigo | #8f0f1b | #ffb3ad |
| falta-letra | #35177a | como hoje |
| falta-faixa | #4f2f96 | #cbb8ff |
| apagado | #949494 | #6e6e6e |
| logo-2 | #4a3b2c | como hoje |
| pasta-mel | #5f3e00 | #ffca4d |
| pasta-azul | #154a6b | como hoje |
| pasta-verde | #27502b | #aedaa3 |
| pasta-rosa | #7c2456 | como hoje |
| pasta-violeta | #452d85 | #c8b7fa |
| pasta-terra | #6b3218 | #f2b797 |

Além das cores: o escolhido numa faixa de opções ganha um contorno de 1,5 px em `texto` (o cartão de um trabalho não); o traço de "onde você está" e as marcas de arrastar e ajustar (`traco-lugar`) passam de mel para `texto`; `sombra-topo` e `sombra-folha` acompanham `linha` e `tabela-linha`, e a folha deitada ganha um contorno em `linha`. A marca continua em mel. Com o fundo do texto também em "Contraste", o texto é igual ao do fundo "Padrão".

### O tema de contraste do Windows (R25)

Com um tema de contraste ligado (`forced-colors: active`), o Windows troca as cores e apaga fundos e sombras, e manda mais que "Mais contraste" (o interruptor fica ligado e parado). **A regra, para toda tela ou peça nova: o que se sabe por uma cor de fundo ou por uma sombra precisa de outro sinal ali,** posto em `src/estilo/tema-do-windows.css` (um lugar só, com as cores do sistema):
- o escolhido e o ligado: fundo `Highlight`, letra `HighlightText`; a linha ou o cartão escolhido de uma lista: contorno `Highlight`;
- "onde você está" e as marcas de arrastar: `Highlight`;
- o que flutua: contorno; o que não pode ser usado: `GrayText`;
- a citação, a remissão e o valor mudado: sublinhado pontilhado (ondulado com aviso);
- as cores que a pessoa escolheu (pastas, marca-textos) ficam; as folhas brancas também.

Um `::before` não vale dentro de `:is()`. Toda tela nova se confere também com "Mais contraste" e com o tema de contraste simulado no Chrome (`forcedColors: "active"`), no claro e no escuro.

### Para onde foi cada uso do `destaque` (etapa 10)
| Antes | Agora |
| --- | --- |
| Botão principal, interruptor ligado, quadrado do "Selecionar", círculo escolhido, "Atualizar" da Prévia em destaque | `principal` com `sobre-principal`; a bolinha do interruptor ligado em `sobre-principal` |
| "Exportar…" no cabeçalho | Continua o botão principal: tinta com letra branca no claro, claro com letra escura no escuro |
| Letra de ação com ícone ou sem fundo ("+ Adicionar", "Voltar ao modelo", "Desfazer" no aviso, "Conferir ›") | `texto`, peso 600 |
| Ligação ("6 trabalhos" na Biblioteca, nos Modelos e no Editor de modelo; o endereço no "Sobre") | `texto`, peso 600, com sublinhado de 2 px em `quebra` (em `texto` com o mouse em cima), a 4 px da letra |
| Onde você está: o título na Estrutura, o assunto nas Configurações, a regra no Editor de modelo | Fundo `marcado` (`hover-marcado` com o mouse em cima, R10e), letra em `texto`, peso 600, e um traço de mel encostado na beirada esquerda da gaveta ou da janela: 3 px de largura, 4 px menor que a linha em cima e embaixo, as pontas de dentro arredondadas (2 px) |
| A aba atual na barra do alto (Trabalhos, Modelos, Biblioteca, Anotações) | Sem fundo, letra em `texto` e peso 600, com o traço de mel de 3 px embaixo, encostado na linha da barra |
| Item marcado num menu (com o ✓), botão ligado da barra e da tira da direita, selo do modelo, "Neste trabalho" / "Biblioteca", "Ver elementos" ligado | Fundo `marcado`, letra e ícone em `texto` |
| A citação no texto | **Só a letra** em `citacao` (âmbar no claro, mel no escuro), peso 500, sem fundo. Com o mouse em cima, selecionada ou aberta (logo depois de citar): fundo `citacao-marcada`, `canto-4`, **sem contorno**; o fundo passa 2 px de cada lado (R20a). No texto selecionado e em toda palavra achada pelo Localizar, a letra fica em `texto` (R10f) |
| A citação com aviso e a citação de obra apagada | Fundo `falta-*` (lavanda) ou `hover-perigo`, peso 500 e sem o traço embaixo: sem fundo na citação comum, a que tem problema já se destaca |
| O número da nota de rodapé e a referência cruzada | Fundo `etiqueta`, letra em `texto` (a referência cruzada em peso 500, com o fundo 2 px de cada lado; selecionada, fundo `hover-marcado`, sem contorno) |
| A caixa "Na norma" ao citar (`.citar-referencia`, `.cj-norma`) | Fundo `hover`, letra em `texto` |
| O número da obra no cartão da citação numérica | Como a citação no texto: sem fundo, letra em `citacao` |
| A etiqueta "Editando" do Editor de modelo | Etiqueta neutra (cinza) |
| O valor que a pessoa mudou (na barra, nas Configurações, no ⚙, em "O que mudou", no Editor de modelo) | **Só o valor**, em `mudou` e peso 700. O nome da regra fica em `texto`. O ⚙ do bloco mudado fica em `mudou`. Onde o valor não é escrito (o interruptor do ⚙), o nome dele faz as vezes do valor |
| O bloco selecionado no texto e na Abertura | Moldura cinza de 1 px em `moldura-do-bloco` (`contorno-bloco`), sem halo |
| Campo com o cursor | Borda em `texto`, com o halo de 3 px em `halo` (`contorno-campo`) |
| Foco do teclado | O contorno de 2 px em `texto` (`contorno-foco`) |
| A barra na margem que mostra o que vai mudar | `mel` |
| A linha de soltar ao arrastar, a divisa da coluna da tabela, o "+" entre elementos | `mel` (a linha de soltar e a divisa); o "+" da Abertura é neutro: a linha em `linha-mais` e o círculo com o anel de 2 px em `texto` |
| A pasta (ou "Todos os trabalhos", dentro de uma pasta) que recebe o que se arrasta, na coluna de Trabalhos | Fundo `marcado` e contorno de 2 px em `mel` para dentro; o ícone cresce a 1,12 e a linha não cresce (R21) |
| O cartão escolhido em Trabalhos | Fio de 1,5 px em `texto` com o `halo` em volta (`contorno-selecao`) |
| O texto selecionado no editor e na Prévia; as células selecionadas da tabela | `selecao` |
| O pontilhado do termo do índice e da citação possível | `icone` |
| O sublinhado que a pessoa põe no texto (R15a) | A cor da letra: um traço contínuo de 1 px, colado nela. O pontilhado fica mais embaixo, para os dois se verem no mesmo trecho |

O que não estiver na tabela se julga pelo papel: se a pessoa aperta, é tinta; se mostra um lugar, é mel; se pede atenção, é flor.

### Os sinais
| Sinal | Quer dizer |
| --- | --- |
| Só o valor em `mudou` (âmbar no claro, mel no escuro) e peso 700; o ⚙ do bloco em `mudou`; "Na ABNT: …" em `texto-2` ao lado, onde cabe | O que você mudou (diferente do modelo). Não é erro |
| Fundo `marcado`, letra em `texto` e peso 600, com o traço de mel na beirada (a aba do alto fica sem fundo) | Onde você está |
| Fundo `marcado` com a letra em `texto` (com o ✓ numa linha de menu) | O que está marcado |
| O botão `escolhida` (branco no claro) em relevo dentro da faixa `hover`; o interruptor em `principal` quando ligado | Uma escolha entre poucas; liga e desliga |
| Letra em `texto` e peso 600, sem fundo | Uma ação. A ação principal é o botão `principal` cheio, um só por peça |
| Letra em `texto` e peso 600 com o sublinhado cinza (`quebra`) | Uma ligação |
| A letra em âmbar, ou mel no escuro (`citacao`), dentro do texto | Uma citação |
| A moldura de 1 px em `moldura-do-bloco` | O bloco selecionado |
| O ponto | Só no "Salvo" (a abelha é o ponto, um só por tela, em mel). O "Salvo" do pop-up "Anotar lendo" não tem o ponto: a abelha dele é a da colmeia |
| A barra de mel de 3 px na margem, forte no bloco selecionado e suave nos outros | O que vai mudar, enquanto o menu de um campo da barra está aberto; fica 1,5 s depois de escolher e volta no Ctrl+Z (R6k-4). Fica do lado de fora da linha cinza da citação longa |
| `perigo` (papoula) | Só o que apaga ou não tem volta |
| A lavanda (`falta-*`) | O que falta numa obra ou numa citação |
| A borragem (`achado*`) | As palavras achadas pelo Localizar |

**O que saiu da lista de cores na R6n-1:**
- `previa-fundo` e `previa-escolhida` saíram, porque a tela Trabalhos deixou de usá-las na R6f (os cartões mostram a prévia do PDF sobre `hover`, sem fundo próprio) e nenhuma outra tela as usa.
- `vazio-favo`, `vazio-voo-inicio` e `vazio-voo-fim` também saíram: as cores do vazio moram dentro dos dois desenhos (`src/pecas/vazio/*.svg`), e nenhuma regra de CSS as lia.
- O tema não tem mais nenhuma variável "de antes da reforma". A lista das que saíram está em `src/tema/variaveis-de-antes.ts`, e o teste `src/sem-pecas-antigas.test.ts` barra qualquer volta. As únicas que ficam fora do sistema de cores são as duas do logo, `--logo` e `--logo-2` (os valores estão na seção 2).

## 3. A escala (R5b)

O que a R4b-6 contou solto nos desenhos (12 tamanhos de letra, 7 cantos, 9 alturas de botão, 16 sombras) vira poucos degraus com nome.

### As abas da tela inicial (R19a)

Modelos, Biblioteca e Anotações usam a janela toda, sem largura máxima: o título a 40 px da borda da esquerda e o botão principal a 40 px da direita, com rolagem ou sem ela. A página de anotações aberta continua encostada (R15c). **Trabalhos saiu desta regra na R21** (abaixo).

### A tela Trabalhos (R21, 26/12/2026; desenho decidido pelo Francisco)

- **A coluna é a mesma peça da coluna das Anotações** (`.an-lista`), com 256 px, `superficie` e linha à direita. No alto, "Novo trabalho" (principal, 36 px, a largura toda) e "Importar…" sem borda. Depois "Todos os trabalhos" com a contagem, o grupo "Pastas" com "+" e as pastas (linhas de 36 px: quadrado da cor de 24 px, nome e contagem; no mouse ou foco, "⋯" no lugar do número). Só a lista de pastas rola. O marcado: fundo `marcado`, peso 600 e o traço de mel de 3 px. **O que mudar numa coluna muda nas duas.**
- **Cabeçalho de uma linha,** com o centro na altura do "Novo trabalho": título (ou quadrado da cor, nome da pasta e "⋯"), busca (220 px, é a primeira a encolher, até 120), ordem, prévias ou lista (`EscolhaEntrePoucas` com ícones) e "Selecionar". Fica parado; o fio embaixo só depois de rolar. Abaixo de 740 px de área, duas linhas (pela área, não pela janela). Nunca há rolagem para o lado.
- **Cartões de no mínimo 204 px,** 18 px entre eles, 32 px de lado. No pé, a pasta, o cadeado e a data; "Modelo mudou" e "Não abre" ficam no alto da prévia, à direita, com um anel de 2 px (31/12/2026): no pé não cabem os três.
- **A lista:** Nome (com a etiqueta), Tipo, Modelo e Última edição, linhas de 52 px, com a miniatura de 28 × 36 antes do nome; no mouse, no foco ou em "Selecionar", o quadrado fica no lugar dela.
- **A busca** olha todas as pastas: o título conta os achados, o pedaço achado ganha o fundo `achado`, e limpar devolve para onde a pessoa estava.
- **Onde nasce o trabalho novo:** na pasta aberta; em "Todos" ou com a busca escrita, fora das pastas.
- **Primeira vez** (sem trabalho e sem pasta): sem coluna; o vazio, "O que você vai escrever?" e cinco cartões com folha desenhada (CSS e SVG, brancos nos dois temas), "Outros tipos" e "Importar…". Com pastas e sem trabalho: a coluna e "Nenhum trabalho ainda". Pasta vazia: "Esta pasta está vazia" e "Novo trabalho nesta pasta".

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
| `esp-13` | 13px | Respiro de cima e de baixo da ficha de uma anotação. |
| `esp-14` | 14px | Vão entre o texto e a ação, no aviso. |
| `esp-16` | 16px | Distância do aviso à barra de estado; folga de cartão. |
| `esp-20` | 20px | Folga lateral do cabeçalho. |
| `esp-24` | 24px | Folga de janela e da tela Trabalhos. |
| `esp-28` | 28px | Folga grande, entre blocos de uma tela. |

Os cantos juntam: 4 (de 1,5 a 5); 8 (7, 8 e 9); redondo (11 e 50%). As alturas juntam: 24 (20, 22 e 24); 28 (26 e 28); 32 (30 e 32); 36 (34, 36 e 38). A área de clique nunca tem menos de 24 × 24 px (M-76). Os espaços são os degraus propostos pelo Claude a partir dos nomes que o app já tem desde a 0e (`--esp-*`); os que o código ainda usa e não estão aqui continuam valendo até a etapa 6 trocar cada tela.

### As sombras e os contornos

| Nome | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `sombra-relevo` | `0 1px 2px rgba(20,20,20,0.14)` | `0 1px 2px rgba(0,0,0,0.30)` | O botão branco dentro da faixa cinza (escolha entre poucas). |
| `sombra-topo` | `0 1px 0 #e5e5e5, 0 6px 16px -6px rgba(20,20,20,0.12)` | `0 1px 0 #363636, 0 6px 16px -6px rgba(0,0,0,0.31)` | O cabeçalho com a barra de ferramentas, uma peça só. |
| `sombra-folha` | `0 0 0 1px #d6d6d6, 0 2px 8px rgba(20,20,20,0.08)` | `0 0 0 1px #464646, 0 2px 8px rgba(0,0,0,0.30)` | A página do PDF, as prévias, a folha de Novo trabalho. |
| `sombra-deitada` | `0 1px 2px rgba(20,20,20,0.07), 0 6px 20px -8px rgba(20,20,20,0.16)` | `0 0 0 1px #363636` | A folha da página deitada, no texto. |
| `sombra-ficha` | `0 1px 2px rgba(20,20,20,0.05), 0 4px 12px -6px rgba(20,20,20,0.12)` | `0 1px 2px rgba(0,0,0,0.30)` | A ficha de uma anotação, na coluna Anotações. |
| `sombra-flutua` | `0 12px 32px -8px rgba(20,20,20,0.24), 0 1px 2px rgba(20,20,20,0.06)` | `0 12px 32px -8px rgba(0,0,0,0.62), 0 1px 2px rgba(0,0,0,0.16)` | Menus, janelinhas, avisos, a dica do mouse, o Localizar. |
| `sombra-janela` | `0 24px 60px -12px rgba(20,20,20,0.30)` | `0 24px 60px -12px rgba(0,0,0,0.72)` | As janelas. |

Na etapa 10, a base das sombras do claro passou de `18,40,90` (azulada) para `32,30,24` e, na R10e, para `20,20,20` (preto puro); os fios da `sombra-topo` e da `sombra-deitada` usam a cor de `linha`, e o da `sombra-folha`, a de `tabela-linha`. No escuro, a base continua preta, com esses dois fios nas cores novas.

- **O contorno do bloco** (`contorno-bloco`): a moldura cinza de 1 px em `moldura-do-bloco`, sem halo. O bloco selecionado no texto e na Abertura.
- **O contorno de seleção** (`contorno-selecao`): um fio de 1,5 px em `texto`, com o `halo` de 3 px em volta (a moldura ficou cinza, e o fio de tinta continua bem visível). O cartão escolhido em Trabalhos e o que recebe o que se arrasta.
- **O contorno do campo** (`contorno-campo`): com o cursor, a borda do campo vira `texto` e ganha o `halo` de 3 px.
- **O contorno de foco** (`contorno-foco`): 2 px em `texto`, a 2 px da peça.

**O que a escala muda à vista** (contado ao Francisco e aprovado): os botões do pé das janelas e o "Exportar…" passam de 34 para 36 px; as linhas de menu e os botões da barra passam do canto de 7 para o de 8 px; menus, janelinhas, avisos, a dica e o Localizar passam a ter a mesma sombra (`sombra-flutua`).

## 4. As medidas da moldura, os ícones e o movimento

### As medidas da moldura

| Peça | Medida |
| --- | --- |
| Cabeçalho da tela de escrita | 84 px (duas linhas de 42 px, R10c) |
| Barra de ferramentas | 46 px |
| Barra do alto da tela Trabalhos | 76 px (R10c) |
| Coluna de Trabalhos (pastas) | 256 px (R21) |
| Barra de estado | 30 px |
| Estrutura | 256 px |
| Referências e Opções do bloco | 400 px (340 px na janela de 1000 px) |
| Prévia | 560 px até 1572 px de janela; dali cresce por igual até 700 px, em 1920 px ou mais (R18c). De 1200 a 1359 px, ao lado do texto (encolhe até 552 px); abaixo de 1200 px, no lugar do texto, com a troca "Texto \| Prévia" (`EscolhaEntrePoucas`) no alto (R8d). De 1536 px para cima, não fecha a Estrutura |
| Tira de ícones da direita | 48 px |
| Cabeçalho de gaveta | 40 px |
| Coluna do texto | 580 px, numa área de 708 px; nunca menos de 500 px. Sem a Prévia, no centro da janela (abrir a Estrutura não o mexe); com a Prévia ao lado, no meio do espaço entre a Estrutura (ou a borda) e a Prévia (R18c). São as medidas a 100%: a coluna cresce com o zoom do texto, e a margem não (R20b) |
| Ícone, na tela | 20 px (18 px em linha de menu) |

### O zoom do texto (R20b; desenho decidido pelo Francisco)

- **O controle:** no rodapé, à direita, antes do "Salvo": **− 100% +**, na letra do rodapé, sem contorno. Os sinais em `texto`, o número em `texto-2`, com largura fixa; no limite, o sinal se apaga (`apagado`). Clicar no número volta a 100%. Nunca na barra de ferramentas: ao lado do tamanho da letra, alguém mudaria a letra do trabalho achando que era zoom.
- **Os degraus:** 80, 90, 100, 110, 125 e 150%, nos botões, no menu Exibir e no teclado. A pinça e o Ctrl com a roda vão a qualquer porcentagem inteira entre 80 e 150, e param em 100% a até 3 pontos dele.
- **Cresce:** o texto e a Abertura, com tudo que é conteúdo deles. **Não cresce:** tudo que é do programa, inclusive a alça, o ⚙, o "+", as etiquetas de "Ver elementos", os menus, as listas, as janelinhas e as dicas.
- **O que fica parado:** na pinça e com a roda, a altura do ponto debaixo dos dedos ou do mouse; nos botões e no teclado, a linha do cursor ou, com ela fora da vista, o meio da tela.
- **Toda peça nova presa ao texto abre no lugar certo fora de 100%, sem crescer:**
  - a que abre num trecho recebe a âncora viva (`ancoraNoTexto`), e não um ponto da tela guardado; a que mostra ou escolhe fecha quando o tamanho muda, e a em que se escreve acompanha a palavra;
  - a que mora dentro do texto entra na lista do zoom contrário, no `moldura.css`;
  - conta que junta uma medida da tela com uma do estilo passa pelo `zoomDe` (`src/pecas/zoom.ts`).
- **Para conferir:** `node scripts/medir-o-zoom.mjs`, com o programa montado; a peça nova entra na lista `PECAS` dele.

### O texto na tela (R20c; desenho decidido pelo Francisco)

- **Onde:** Preferências › "Texto na tela" (ícone de linhas de texto), entre "Aparência" e "Escrever"; Exibir › "Texto na tela…". O "?" do nome diz que só muda a tela; "Voltar às opções iniciais" (quieto, à direita) só quando algo difere.
- **A amostra** (um parágrafo com citação, caixa de altura fixa) fica parada no alto enquanto as linhas do assunto rolam, e sai com o assunto seguinte; o que sobra se apaga embaixo.
- **As letras** (o nome da fonte só na dica; o tamanho da linha não muda com a letra): Padrão, IBM Plex Sans (1); Livro, Literata (0,97); Nítida, Atkinson Hyperlegible Next (1,03); Máquina, IBM Plex Mono (0,92). Espaço: Justo 1,5, Normal 1,7, Folgado 2. Largura: 500, 580 e 660 px a 100%.
- **O fundo** vale só na área do texto (com a Abertura, o modo foco, a cópia do arrasto e a amostra). O programa continua com as cores do tema. Cada fundo tem o par claro e escuro, nas variáveis `--papel-*`, `--cinza-*` e `--contraste-*` do `tema.css`:

| Variável | Papel, claro / escuro | Cinza, claro / escuro | Contraste, claro / escuro |
| --- | --- | --- | --- |
| `fundo` | #faf3e3 / #221c14 | #e9e9e7 / #2b2b2b | #ffffff / #000000 |
| `texto` | #2c261d / #ece2d0 | #262626 / #e2e2e2 | #000000 / #ffffff |
| `citacao` | #965000 / #dcb35a | #8c4a00 / #dfb862 | #6e3700 / #ffd166 |

  As outras variáveis de cada fundo estão no `tema.css`, ao lado, e os pares têm teste de contraste (4,5 para um; 7 no Contraste).
- **Toda peça nova na área do texto usa as variáveis do tema** (`--texto`, `--fundo`, `--citacao` e as outras), e nunca uma cor própria: é o que faz os fundos valerem nela.

### Os ícones

**Iconoir** (pacote `iconoir`, licença MIT; estilo normal, traço 1,5 numa grade de 24, pontas e cantos redondos, sem preenchimento). Item marcado: fundo `marcado` e ícone em `texto`. Quatro ícones vêm da **Lucide** (licença ISC), só na barra da tabela, e quatro são desenhados no mesmo traço (Destravado, Preferências, Juntar células, Separar células). A tabela completa de função → ícone está em `documentos/consulta/reforma-decisoes-visual.md`, seção 4, mais os sete do menu Inserir (etapa 5): Quebra de página, desenhada pelo Apud desde a R14g (como a Nota de rodapé); Página em branco `empty-page`; Sumário `numbered-list-left`; Glossário `open-book`; Apêndice `page-plus`; Anexo `attachment`; Índice remissivo `page-search`. E os oito que faltavam (R6n-2, 19/12/2026): Quadro `table-rows`; Cronograma `calendar`; Epígrafe `quote-message`; Referência cruzada `link`; Referência da obra `bookmark-book`; Marcar no índice `bookmark`; Idioma do trecho `language`; Espaço `align-vertical-spacing`. O do enunciado (R27c), desenhado pelo Apud: linhas de texto, a primeira mais grossa, com o quadradinho no fim. E os das equações (R27a-2): Equação `sigma-function`; Repetir a linha `playlist-plus`; Ver o código `code`; Copiar `copy`; e três desenhados no mesmo traço (Matriz, Pôr na frase, Pôr em linha própria). Todo item do menu Inserir tem ícone.

- **No código (R5e-1):** `src/pecas/Icone.tsx` (a peça `Icone`, pelo nome da função: `<Icone nome="estrutura" />`), `src/pecas/funcoes.ts` (a tabela função → ícone, com o texto da função como esta tabela o escreve) e `src/pecas/tracos.ts` (os traços copiados, com a origem e a licença anotadas; o texto das licenças está em `src/pecas/LICENCAS-DOS-ICONES.txt`).

Nunca emoji. Nunca ícone com abelha, favo ou hexágono.

### O movimento

- **Três regras (R18b): o que abre, entra; o que fecha, sai; o que continua à vista não muda de lugar.** E nenhum movimento segura a pessoa: o clique, a tecla e o foco valem na hora, e o que está saindo já não recebe nada nem é lido pelo leitor de tela.
- **Os tempos,** sempre com a curva `--curva` do tema, `cubic-bezier(.2,.8,.2,1)` (sai rápido, chega macio):

  | O que | Entra | Sai |
  | --- | --- | --- |
  | Gavetas do editor e ficha da obra | 0,24 s; o texto ou a tabela anda junto | igual |
  | Modo foco | 0,36 s | igual |
  | Janela | véu em 0,16 s; ela sobe 12 px em 0,24 s | 0,12 s; ela desce 6 px |
  | Menu e janelinha | desce 6 px em 0,14 s (sobe, se abre para cima) | 0,1 s |
  | O que a coluna da direita mostra | sobe 10 px em 0,22 s, a partir de 0,07 s | 0,09 s |
  | A coluna da direita, trocando também de largura (a Prévia pelas Referências) | a coluna anda em 0,24 s, com os dois conteúdos presos a ela; o novo aparece em 0,2 s, a partir de 0,04 s | 0,15 s |
  | Abertura | desenrola em 0,24 s | recolhe em 0,24 s |
  | Botões da tabela, na barra | 0,16 s, sem andar | de uma vez |
  | Pastas e lista, ao abrir Trabalhos | juntas, uma vez, em 0,24 s | – |

- **O toque** (R19a, escolha do Francisco): a cor, o fundo e a borda mudam em 0,1 s nos botões, itens de menu, cartões, pastas, itens da Estrutura e assuntos das Configurações; botões e cartões afundam a 0,98 ao apertar (o pop-up "Anotar lendo" fica com o 0,96 dele). Só a descida é animada: ao soltar, a peça volta de uma vez, para a janelinha presa a ela medir o lugar certo. Com "reduzir movimento", nada disso. Em `src/estilo/toque.css`.
- **Trocam de uma vez:** um menu pelo vizinho, na barra de menus; e o véu, quando uma janela abre no lugar de outra (só o cartão troca).
- **A janela que muda de altura** fica com o alto parado, e o pé desliza em 0,24 s. Ela nasce no centro ou, se a maior versão dela não couber dali, mais em cima, onde cabe (`vaiCrescer`, na `Janela`: Exportar e Novo modelo). Nas que não sabem quanto vão crescer, o alto só sobe se ela não couber na tela.
- **A lista que abre junto do cursor** (a "/", o "@", a "#") escolhe o lado ao abrir, pela maior altura que pode ter, e fica nele até fechar.
- **Uma espera curta não se anuncia:** "Procurando os trabalhos…" só aparece depois de 0,4 s, no lugar em que a lista vai ficar.
- **No código:** `src/tema/saida.ts` (o que sai é uma cópia), `src/pecas/movimento-das-pecas.ts`, `src/telas/moldura/useColunasQueAndam.ts` e `src/telas/useDesenrolar.ts`. Movimento que mexe na página anda só no desenho, nunca numa medida a cada quadro: `node scripts/medir-os-movimentos.mjs` mede isso num trabalho comprido.
- Com "reduzir movimento", nada se mexe: a tela só troca.
- **Quem decide se há movimento (R6h-2, 18/12/2026) é a preferência do Apud, "Reduzir o movimento" (Preferências › Aparência), que começa como o Windows** (ligada se o Windows pede menos movimento) **e, depois que a pessoa mexe no interruptor, vale a escolha dela** (guardada neste computador, como o tema; o Apud deixa de olhar o Windows). Muda na hora, em todas as telas. Um lugar só no código (`semMovimento()` e `comportamentoDaRolagem()`, em `src/tema/movimento.ts`) e um atributo só no estilo (`data-movimento="reduzido"` no `<html>`): regra que só vale com movimento começa por `:where(html:not([data-movimento="reduzido"]))`, e a que só vale sem, por `:where(html[data-movimento="reduzido"])` (o `:where()` não pesa nada, então a regra mantém o peso que teria). Ninguém pergunta ao navegador pelo `prefers-reduced-motion` nem rola com `behavior: "smooth"` à mão: um teste (`src/tema/movimento.test.ts`) barra.
- **Arrastar (R14e):** uma cópia a 0,78 sobre fundo quase opaco segue o mouse (cortada em 240 px quando passa de 260); o original fica a 0,28; a linha de mel (3 px, bolinha de 9 px) desliza em 0,13 s; ao soltar, a cópia pousa e os vizinhos deslizam em 0,22 s; cancelado, a cópia volta. Num trabalho levado a uma pasta, o que segue o mouse é uma etiqueta (36 px), que encolhe para o ícone da pasta (0,2 s) e o ícone pulsa (0,4 s). Peça: `src/editor/copia-do-arrasto.ts`.
- **Trocar de tela (R14e, `src/tema/transicao.ts`):** entre as abas, o traço de mel desliza (0,24 s), o conteúdo antigo some em 0,11 s e o novo sobe 10 px em 0,24 s, com a barra parada; ao abrir um trabalho e voltar, 0,13 s e 0,26 s. Nunca segura o clique.
- Toda tela nova que anima segue isso: a animação mora numa regra com `:where(html:not([data-movimento="reduzido"]))` no seletor.
- **Três carregandos, e só eles, cada um no seu lugar (R16):**
  - **a página que se escreve e vira colmeia** (`Escrevendo`), só onde o programa monta páginas: a primeira montagem da Prévia e o exportar. As linhas em `mel` e a abelha em `logo`, com o texto embaixo em `texto-2`; dentro de um botão, as duas na cor da letra do botão;
  - **o mel pingando** (`MelPingando`, 64 px), nas outras esperas com espaço: a troca da pasta dos trabalhos e as duas janelas de Importar obras. O texto fica embaixo, em `texto-2`;
  - **as palavrinhas e a abelha** (`AbelhaDaEspera`, 27 × 8 px), em todas as outras, sempre antes do texto.
- **A tela de abertura (25/12/2026, escolha do Francisco):** ao abrir o programa, o logo se abre no meio da tela com a "Abertura do logo" do kit (`LogoSeAbrindo`: as linhas se escrevem, o mel chega, a gota cai e vira a abelha, e as letras sobem uma a uma; uns 2 s, uma vez só) e o crédito do citeproc-js fica embaixo, em `texto-2`. Fica 3 s, contados de quando a janela aparece, e sai em 0,2 s. A licença do citeproc-js pede o crédito a cada abertura, por tempo bastante para ser notado: não encurtar nem deixar pular. Com "reduzir movimento", o logo está pronto desde o começo e o tempo é o mesmo. A tela de início não tem barra embaixo. Código: `src/telas/TelaDeAbertura.tsx`.
- Nos três, só a largura das linhas muda, nunca a altura; a única exceção é o pingo de mel. A bolinha nunca encosta no pingo.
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
- **Principal:** fundo `principal` (a tinta), letra `sobre-principal`, peso 600; com o mouse, `principal-hover`. Um só por peça. O mel nunca é fundo de botão.
- **Quieto:** sem borda nem fundo, letra `texto-2`. Ao passar o mouse, fundo `hover`.
- **Perigoso:** fundo `perigo`, letra `sobre-perigo`, peso 600. Só para o que apaga ou não tem volta. No menu e no botão de ícone, o texto e o ícone em `perigo` e, ao passar o mouse, fundo `hover-perigo`.
- **Tirar um nome de uma lista é o × vermelho** (R18c, escolha do Francisco): autor, organizador, tradutor, afiliação, membro da banca. É uma exceção escrita à regra do vermelho, porque tirar um nome não apaga nada que não se escreva de novo. Adicionar é "+" com o nome do que entra ("+ Autor").
- **Quieto-perigoso (R8e, linha 40 da lista final):** sem borda nem fundo, letra `perigo`; ao passar o mouse, fundo `hover-perigo`. Para o que apaga e o Ctrl+Z desfaz ("Remover nota", "Remover citação"), longe do botão principal. O vermelho cheio fica só para o que não tem volta.
- **O texto do botão nunca é cortado nem sai da caixa** (R18a): numa linha apertada, quem encolhe é o que está ao lado. A exceção é o botão que mostra um nome da pessoa (a página, na coluna Anotações): o nome termina em "…".
- **De ícone:** 32 × 32 px, ícone de 20 px em `icone`. Ligado: fundo `marcado`, ícone em `texto`.
- **O "⋯" (Mais) é a exceção da cor (R8g, 19/12/2026, a pedido do Francisco):** o botão de ícone do "⋯" usa `texto` em vez de `icone`, e o desenho é o dos três pontos cheios (raio 1,8 na grade de 24), porque o `more-horiz` da Iconoir quase sumia. A regra está em `pecas-botao.css` (`[data-mais]`, que o `BotaoDeIcone` põe quando o ícone é `mais`); o desenho, em `tracos.ts` (`desenhado:mais`). Quem usa o "⋯" não escolhe cor nem desenho.
- **"Fechar" de janela de leitura (R8g, linha 39):** a janela que só mostra e não decide (Preferências, Contagem de palavras) fecha com "Fechar" em botão comum, não principal: não há escolha a confirmar.

- **No código (R5e-1):** `src/pecas/Botao.tsx` (`Botao` e `BotaoDeIcone`), estilo em `src/estilo/pecas-botao.css`.

### Campo

- **Na barra de ferramentas** (R19a), o campo não tem contorno nem fundo: só o valor e a setinha. Com o mouse, fundo `hover`; com o foco ou o menu aberto, a caixa e o halo de sempre; desligado, só a letra apagada. A largura não muda.
- Caixa com borda `borda`, canto `canto-8`, fundo `campo`. Com o foco: borda `texto` e o `halo` de 3 px em volta (`contorno-campo`).
- Entrelinha, tamanho, recuos, margens e espaços: campo com lista (escreve-se o valor e Enter, ou escolhe-se).
- Num formulário curto, todos os campos têm caixa. **Na janela de configurações e no Editor de modelo, as listas ficam sem caixa** (só o valor, alinhado à direita, e a setinha; com o mouse, fundo `hover`; com o foco, a caixa); a caixa fica onde só se escreve. No Editor de modelo, a lista que desce para baixo do nome (`data-largo`) alinha o valor à esquerda, na linha do nome (R19b).
- **Valor próprio numa lista sem caixa** (R19b): clicar no valor mostra a caixa com o valor selecionado, pronto para escrever por cima; a setinha abre a lista. A lista que aceita valor escrito termina em **"Outro valor…"**, depois de um fio, que fecha a lista e leva o cursor ao campo, com o valor selecionado. A que só tem as opções (os níveis do sumário) não tem o item.
- **"Voltar ao modelo"** é o nome único de desfazer uma mudança na janela de configurações; no Editor de modelo, "Voltar ao da APA" (ou da ABNT) continua (R19b). Onde não há modelo (Preferências), é "Voltar às opções iniciais" (R27o-6).
- **Campos em sequência (R27o-6; `src/telas/campos-em-ordem.ts`):** o Tab e, nos campos de uma linha, o Enter vão ao campo seguinte, e pulam os botões; a eles se chega com Esc e Tab. Depois do último campo, o cursor segue para o que vem depois.
- O campo que falta numa obra ganha um ponto `falta-faixa` de 7 px depois do nome do campo (`PontoQueFalta`); a caixa fica igual às outras, e o leitor de tela ouve "Falta preencher". (R6j, escolha do Francisco, 18/12/2026, entre três prévias; a faixa de 4 px na borda esquerda, da R4b-6, saiu: ele a achou um vício de desenho.)
- Embaixo da referência pronta do formulário, a linha "Faltam: revista e páginas" leva um botão quieto de 24 px, **"Ignorar"**, que marca na obra os dados que ela não tem: o ponto e os colchetes somem, e a linha vira "Ignorados: revista e páginas" com **"Avisar de novo"** (o foco passa de um botão para o outro). As duas linhas podem aparecer juntas. No ⋯ da obra com a etiqueta "faltam dados" (coluna Referências e Biblioteca), "Ignorar os dados que faltam", com o aviso "Páginas: ignorado em Silva (2019)." e "Desfazer". A conta do que falta é uma só (`src/referencias/faltam.ts`). (R11b, 21/12/2026.)
- **Na coluna do Editor de modelo, nada termina em "…"** (R14f, 22/12/2026; decisão do Francisco): o campo e a lista com palavras descem para baixo do nome, na largura toda (`data-largo`); medida, quantidade, entrelinha e liga-desliga ficam à direita, com 128 px. O texto que não cabe quebra em linhas, no campo (`quebra` no `CampoComLista`), na lista aberta (`quebra` no `Menu`) e no título da coluna. "Voltar ao da APA" fica embaixo do nome, junto de "na APA: duplo", e a explicação longa vai para a dica do nome.
- **"Como no estilo" sempre diz o valor** (R14f): "Com 3 autores ou mais (como no estilo)". O valor vem do próprio estilo, montado pelo motor (`src/citacoes/valor-do-estilo.ts`); nunca de uma tabela escrita à mão.
- **Uma opção sobre a forma de um texto mostra o próprio texto** (R27o-5): em vez de "depois dos autores", "Sachs, I. (1986)", com o destaque de verdade. A do estilo diz "como no estilo" embaixo; a que escreve o exemplo igual, mas muda outras obras, diz "em todas as obras". Mudada, a linha mostra "no estilo: …". Os pedaços vêm do motor (`src/citacoes/forma-na-tela.ts`), nunca escritos à mão.

- **O campo de um título** (R27e-3): o do trabalho e o de uma obra têm a mesma caixa dos outros campos e aceitam fórmula (Alt+=) e índices; o do trabalho, também itálico. Não têm barra própria. O título que não cabe numa linha passa para a de baixo, e a caixa cresce. A fórmula não fica em negrito onde o título fica. No código: `src/editor/CampoDoTitulo.tsx`, estilo em `src/estilo/campo-do-titulo.css`. Nas listas e onde só cabe texto, sai o texto legível.

- **No código (R5e-1):** `src/pecas/Campo.tsx` (`CampoDeTexto`, com o campo que falta, e `CampoComLista`, com o lugar da lista para o Menu da R5e-2), estilo em `src/estilo/pecas-campo.css`.

### Busca

- **Uma só no programa inteiro** (R14c, achados 30 e 31): `CampoDeBusca`, a caixa do campo com a lupa de 18 px na frente. Com texto, o ✕ dos ícones do programa (cinza, área de clique de 24 px) limpa e devolve o cursor ao campo.
- O nome diz sempre **"Buscar"**, na tela e para o leitor de tela: "Buscar trabalho", "Buscar configuração (ex.: margem)", "Buscar atalho (ex.: nota)", "Buscar regra (ex.: recuo)", "Buscar obra ou DOI".
- **A busca de obra** (R19c) tem uma dica só: "Buscar obra ou DOI" onde o DOI é aceito (a coluna Referências e a tela Biblioteca) e "Buscar obra" onde não é (a aba Biblioteca da coluna, as listas de escolher obra).
- Nas Configurações (R19b), a busca fica no alto da coluna dos assuntos, na largura dela, e não rola; com a janela em 1000 px ou menos, no alto, acima da lista de assuntos. Diz "Buscar".
- O lugar, a largura e o que o Esc faz são de cada tela. O "Localizar" (Ctrl+F) fica de fora: procura dentro do texto.
- **No código:** `src/pecas/CampoDeBusca.tsx`, estilo em `src/estilo/pecas-campo.css`. O teste `src/busca-unica.test.ts` barra um campo de busca feito fora da peça.

### Escolha entre poucas

- Duas a quatro opções de nome curto: botões lado a lado dentro de uma faixa `hover` (canto `canto-10`, 3 px de folga); o escolhido é `escolhida` (branco no claro; no escuro, um passo mais claro que a faixa; R6a), em `sombra-relevo`, peso 600.
- Cinco ou mais: lista.
- **A troca direta entre poucas opções fica à vista,** com todas elas na tela (R15i). Um botão que diz só a escolhida e troca ao clicar não serve: a pessoa não vê o que mais há. **Uma setinha para baixo sempre abre uma lista ou um conteúdo;** nunca troca um valor direto.
- Uma escolha só, com descrição (os formatos em Exportar, os campos em Juntar obras): o círculo de 18 px com borda `borda`; escolhido, anel de 5 px em `principal`.

- **Botões na linha (R6g):** a linha da escolha com descrição aceita `junto` (colado depois do nome: o "?" do PDF/A) e `acoes` (na ponta direita da linha: "Mostrar na pasta"). Os dois ficam fora do botão que escolhe (não há botão dentro de botão): apertá-los não escolhe, e as setas neles não trocam a escolha.
- **Só o ícone (R6h-2):** a `EscolhaEntrePoucas` aceita `soIcone` (o tema: Sistema, Claro, Escuro). O botão mostra só o ícone de 18 px; o nome vai no `aria-label` e na dica do mouse (`title`). Pede o `icone` em todas as opções; as telas que não pedem não mudam.
- **No código (R5e-1):** `src/pecas/Escolha.tsx` (`EscolhaEntrePoucas` e `EscolhaComDescricao`), estilo em `src/estilo/pecas-escolha.css`.

### Interruptor

- Liga e desliga. 34 × 20 px, `canto-redondo`, bolinha de 12 px.
- Desligado: fundo `campo`, borda e bolinha em `borda`. Ligado: `principal` cheio, bolinha em `sobre-principal`.
- Com o mouse: desligado, borda e bolinha em `texto-2`; ligado, `principal-hover`.
- Sem poder mexer: `apagado` sobre `apagado-fundo`.
- A linha inteira liga e desliga.
- **Sem "Sim" nem "Não" ao lado** (R19b): o desenho já diz. O leitor de tela ouve o nome e se está ligado.

- **No código (R5e-1):** `src/pecas/Interruptor.tsx`, estilo em `src/estilo/pecas-interruptor.css`.

### Menu

- Abre embaixo do botão ou do cursor; se não couber à direita, alinha pela borda direita do botão. O botão fica aceso (fundo `marcado`, letra em `texto`).
- Cartão `superficie`, borda `linha`, `canto-10`, `sombra-flutua`, 6 px de folga.
- Linhas de 32 px, `canto-8`, ícone de 18 px em `icone`, atalho à direita em `letra-apoio` e `texto-2`. Com o mouse: `hover`. Marcada: fundo `marcado`, letra em `texto`, peso 600, com o ✓ à direita.
- **O ✓ quer dizer "é este", não "a seta está aqui"** (R14c, achado 18): numa lista ligada a um campo ou ao cursor (a "/", o "@", a "#"), a linha da seta só é pintada (`hover`) e é a que o leitor de tela anuncia; o ✓ fica no que já vale (o tipo que o bloco tem). Na "@" não há ✓.
- Grupos separados por uma linha fina (`linha`) ou por um nome de grupo em `letra-etiqueta`, maiúsculas.
- **Uma cor no lugar do ícone (R9c, W31):** a linha pode levar uma amostra de cor (`amostra`), uma bolinha de 12 px na cor da pasta (`pasta-*`), no espaço de 18 px do ícone. É o menu "Cor" de uma pasta.
- **A busca do menu (R9c, W32):** o que começa pelo que se digitou (no nome ou numa palavra dele) vem antes do que só o contém, e o grupo com o melhor achado sobe; o nome do grupo fica, a linha fina só aparece entre grupos.
- **Um aviso que vale para várias linhas vira o nome de um grupo, dito uma vez** (R11c: "A ABNT não pede" no "+ Adicionar"); não se repete em cada linha.
- **Etiqueta de linha não leva texto livre** (nome de modelo, de trabalho ou de obra): ele pode ser comprido. Quem não cabe é a etiqueta, que encolhe e termina em "…"; o nome da linha fica inteiro enquanto couber no cartão.
- **A linha recuada pelo nível (R23):** `recuo`, de 1 a 4, afasta a linha 16 px por nível. É a seção dentro do capítulo, na lista do "#".
- As setas andam; a lista rola por dentro.
- **Uma linha no pé (`noPe`, R15c):** fica parada embaixo da lista, depois de um fio, à vista com qualquer busca, e as setas chegam nela. É para criar o que a busca não achou ("Nova obra" em "Nova página").
- **O menu de um campo da barra (R6k-4):** um painel de 320 px (`dialog`), com a mesma margem de 12 px para tudo. No topo, a escolha entre poucas "Só este · Iguais · Trabalho todo" com as três opções da mesma largura; com uma escolha só, o nome em `letra-etiqueta` ("Trabalho todo"). Embaixo, a frase do que muda em `letra-apoio` e `texto-2` (o erro do "Outro" vai no lugar dela, em `texto`, sem vermelho). Os valores numa lista, como no Word: uma linha de 32 px por valor (como as linhas do menu), o nome do modelo à direita em `letra-apoio` e `texto-2` (o nome comprido termina em "…"), o de agora com fundo `marcado`, letra em `texto`, peso 600 e o ✓; no fim, "Outro…", que vira um campo no lugar. No pé, depois de uma linha fina, o interruptor e a ação, num botão pequeno com contorno `borda` e letra `texto` (não um link). O alinhamento usa as mesmas linhas, com ícone, e o que não vale fica apagado, com a dica. (Revisão do Francisco, 18/12/2026: ele escolheu a lista entre três prévias e, para o alto, o seletor de sempre com as opções da mesma largura, entre três.) A letra continua com o menu de sempre e o nome "Trabalho todo" no alto.
- **O menu que fica aberto (R15g, o "Etiquetas"):** `manterAberto` não fecha na escolha; `marcado: "mixed"` mostra um traço no lugar do ✓ ("só algumas das escolhidas têm"); `renomear` e `apagar` põem dois botões de ícone no fim da linha, só com o mouse ou o foco (F2 e Delete no teclado); a busca pode ter `criar`, a linha que depende do que se escreveu ("Criar “nome”"), e `semNada`, a frase de quando nada combina com o que se escreveu (R15e).
- **As sugestões que a pessoa pode esquecer** (R18a, os nomes de autor): `esquecer` põe um × sempre à vista no fim da linha, com a dica "Não sugerir mais"; no teclado, Delete na linha marcada. Numa lista de sugestões nada vem marcado: o Enter faz o de sempre, e só escolhe o que a seta marcou. O campo é o `CampoDoAutor` (`src/telas/comecar/`).
- **O menu Inserir:** a busca no alto, com o foco; o que já existe e é único mostra "ir até" em `texto` e peso 600, no lugar do atalho. É a mesma lista da "/".

- **No código (R5e-2):** `src/pecas/Menu.tsx` (`Menu` e `BotaoDeMenu`; `papel="lista"` é a lista do campo com lista), a posição em `src/pecas/posicao.ts` e `useFlutuar.ts`, estilo em `src/estilo/pecas-menu.css`.

### Janelinha

- Abre embaixo do que foi clicado (o ⚙, a citação, a marca de estado), sem ponta.
- Cartão `superficie`, borda `linha`, `canto-12`, `sombra-flutua`, 8 px de folga.
- **Dois tipos de janelinha** (R8e; decisão do Francisco de 19/12/2026, que muda a regra de antes, "não há OK"):
  - **De ajustar** (o ⚙, as Propriedades da tabela, o idioma, "O modelo mudou"): sem botão de confirmar. Toda mudança vale na hora, e o Ctrl+Z desfaz. Fecha com Esc, ✕ ou clique fora. O ⚙ diz o alcance ao lado do título ("Só este", em `letra-apoio` e `texto-2`, pelo `apoio` da peça); no Editor de modelo, onde tudo muda o modelo, não diz.
  - **De escrever** (a nota, a citação, o termo do índice, a referência escrita à mão): no pé, "Cancelar" e o botão principal "Salvar" ("Inserir nota" numa nota nova). Só ele e o Enter gravam, cada gravação num passo só do Ctrl+Z. O Esc, o ✕, "Cancelar" e o clique fora fecham sem gravar. O que pede uma janela maior ("Mais opções…", "Editar a obra", "Escrever à mão…") leva junto o que já foi mudado.
  - **Nada escrito se perde sem volta:** se o Esc, o ✕ ou o clique fora descartam algo mudado, aparece o aviso "Nota não salva" ("Citação não salva", "Termo não salvo", "Referência não salva") com "Continuar", que reabre a janelinha como estava, no lugar do bloco (a folha rola até ele, se preciso). É o jeito da obra pela metade (R7u e R8b). "Cancelar" descarta sem aviso; sem mudança, fecha calada. O rascunho mora só na memória, um de cada vez, e some quando o aviso sai, quando o bloco é apagado ou quando o mesmo bloco é aberto de novo, do zero (`src/editor/rascunho-da-janelinha.ts`). Abrir a janelinha de outro bloco não o apaga: o clique fora que fecha uma é muitas vezes o que abre a outra, e o aviso precisa ficar.
  - O Esc de uma lista aberta por cima (a do "@", a do "#", o aviso do Tab) fecha só a lista.
- **A janelinha da citação** (R18c) tem 480 px, para as formas do autor caberem numa linha. "Na norma" fica sempre à vista, no pé, acima dos botões, e "+ Outra obra" fica na linha dos botões, ao lado do "⋯".
- **A altura nunca passa do espaço da tela** (R7u): só o miolo rola; o título e o pé (`pe`, para os botões que não cabem no miolo) ficam sempre à vista, e a janelinha não passa de cima da barra de estado.
- **Nem do cabeçalho** (R8e): na tela de escrita, a beira de cima é a de baixo do cabeçalho e da barra (`abaixoDe`); escondidos (o modo foco), não contam. Se o conteúdo cresce depois de aberta, ela se recoloca: aberta para cima, cresce para cima e não cobre o que foi clicado.
- **O foco volta sem rolar a tela** (R8e): ao fechar, o foco volta para onde estava, sem levar a folha até o começo do texto.
- **Rolar fecha** (R14f, 22/12/2026; `aoRolar` da peça, `src/pecas/useFecharAoRolar.ts`): a de ajustar fecha depois de uns 40 px, sem contar os primeiros 350 ms; a de escrever só quando o trecho sai da vista, com o aviso "não salva" e "Continuar". Só conta a rolagem que leva o trecho junto: rolar dentro da janelinha não fecha. A que não guarda rascunho ("Nova obra", o resumo em outro idioma, o DOI colado, a fonte da obra) não fecha ao rolar.
- **Com o ⚙ aberto, o bloco em destaque é o dele até fechar** (R14f): passar o mouse por outros blocos não muda o ⚙ de lugar.

- **No código (R5e-2):** `src/pecas/Janelinha.tsx`, estilo em `src/estilo/pecas-janelinha.css`.

### Janela

- No meio da tela, sobre um véu escuro. Clicar fora não fecha.
- `superficie`, borda `linha`, `canto-12`, `sombra-janela`. Título numa faixa de 52 px (`letra-titulo`), com o ✕. Pé de 60 px, com os botões à direita (`altura-36`).
- **Fechar uma janela nunca mexe na rolagem** (R18a), com o cursor à vista ou não: o teclado volta para o texto, com o cursor onde estava, e a folha fica parada (`src/editor/voltar-ao-texto.ts`). Vale também para as janelinhas, os menus e o Localizar. Só rola quem promete levar a um lugar ("Ir ao bloco", "Editar na Abertura").
- **Confirmação de perda:** só para o que não tem volta. O foco começa em "Cancelar"; só o botão perigoso age.
- **A frase da consequência fica no miolo, na largura toda** (R19a), nas confirmações, em Juntar e em Destravar; o pé fica só com os botões, e o leitor de tela lê a frase ao abrir. O lado esquerdo do pé é para um recado curto ("3 marcadas") ou um botão.

- **Duas opções da `Janela` (R6g):** `semFolga` tira a folga do miolo (a janela "Novo trabalho" tem a folha encostada nas bordas) e `focoInicial` diz, com um seletor, onde o foco começa (Exportar: no formato escolhido).
- **Uma opção da `Janela` (R6h):** `semFechar` tira o ✕, e o Esc não faz nada: só para uma espera que não dá para interromper no meio (a troca da pasta dos trabalhos, enquanto os arquivos são copiados). A janela fecha sozinha quando a espera acaba.
- **No código (R5e-2):** `src/pecas/Janela.tsx` (`Janela` e `ConfirmacaoDePerda`), estilo em `src/estilo/pecas-janela.css`.

- **"O que mudou", nas Configurações** (R18c, no lugar de "Fora da norma"): dois grupos com a conta no nome, "Em todo o trabalho" (cada configuração diferente do modelo, uma vez, com "Voltar ao modelo" e "Ir à configuração") e "Só em alguns blocos". Nenhuma configuração sai do lugar na página do assunto; a parte recolhida diz "· 2 mudadas" em `mudou`.

### Gaveta

- Estrutura, Referências, Anotações, Opções do bloco e Prévia. `superficie`, reta, da altura toda, separada do texto por uma linha `linha`. Cabeçalho de 40 px.
- Abre e fecha em 0,24 s. Abrir leva o foco para ela, menos a Prévia, que é só para olhar.
- Abaixo de 1360 px de janela, abrir uma coluna à direita tira a Estrutura.

### Aviso

- Um cartão no canto de baixo, à direita, 16 px acima da barra de estado: `superficie`, borda `linha`, `canto-10`, `sombra-flutua`, 44 px de altura.
- O texto, a ação em `texto` e peso 600, e o ✕. No máximo duas ações.
- Some em 8 s; espera com o mouse ou o foco nele. Um erro só some pelo ✕, menos o de que um trabalho não abriu: ele também sai quando um trabalho abre (R27n).
- **O aviso de uma espera (R12c, `espera`):** o carregando pequeno antes do texto ("Baixando a versão nova"), sem ação. Não some em 8 s: sai quando a espera acaba, ou pelo ✕. Com o carregando à vista, o texto vai sem as reticências, como nas outras esperas.
- Fica acima da moldura da tela de escrita (o cabeçalho, a barra, a tira de ícones, as gavetas e a Prévia) e abaixo do véu das janelas (`--camada-aviso`; na R6g se viu que a tira escondia o ✕ do aviso).

- **No código (R5e-2):** `src/pecas/Aviso.tsx` (`Aviso`, `avisar()` e `LugarDosAvisos`), estilo em `src/estilo/pecas-aviso.css`.

### Marca de estado

- No cabeçalho, ao lado do selo do modelo, enquanto o estado durar ("Modelo mudou", "Obras travadas").
- Etiqueta `canto-redondo`, 22 px de altura, fundo `etiqueta`, letra `texto-2` em `letra-etiqueta`. O clique abre a janelinha dela; aberta, fundo `marcado` e letra em `texto`.

- **No código (R5e-1):** `src/pecas/Etiqueta.tsx` (`MarcaDeEstado`), estilo em `src/estilo/pecas-etiqueta.css`.

### Etiqueta

- 20 px de altura, `canto-6`, `letra-etiqueta`, peso 500.
- Cinza ("só neste trabalho"): fundo `etiqueta`, letra `texto-2`. Amarela ("faltam dados"): `falta-fundo` e `falta-letra`. A pasta, no cartão do trabalho: o fundo e a cor forte da pasta, peso 600.

- **No código (R5e-1):** `src/pecas/Etiqueta.tsx` (`Etiqueta`, com os oito tons), estilo em `src/estilo/pecas-etiqueta.css`.

### A ajuda, o "?"

- Colado ao nome da coisa que pede explicação. Aceso, fica em `texto` com um fundo redondo `marcado`.
- Abre um cartão como a dica do mouse, com uma frase curta, sem botões. O foco fica no "?".

- **No código (R5e-2):** `src/pecas/Ajuda.tsx`, estilo em `src/estilo/pecas-dica.css`.

### Dica do mouse

- Cartão `superficie`, letra `texto-2`, borda `linha`, `canto-8`, `sombra-flutua`, 6 × 10 px de folga. Várias linhas valem (o `\n` do texto quebra a linha).
- **Aparece** 500 ms depois de o mouse chegar; com o foco que anda pelo teclado (Tab e setas), na hora. **Some** ao sair, ao apertar o botão, ao rolar, com o Esc e quando quem a abriu sai da tela. Com o mouse apertado (um arrasto), nunca abre. Um botão apagado também mostra a dica: é onde ela diz por que está apagado.
- **Na tira de ícones da direita** (R19a), abre à esquerda do ícone, na altura dele, a 8 px (`data-dica-a-esquerda` na barra). No resto do programa, embaixo.
- **Não abre por cima de um menu nem de uma janelinha:** se há um aberto, a dica do que está fora dele não abre; a de uma linha de dentro vai para o lado dele, na altura da linha, e o menu continua aberto.
- **O leitor de tela ouve o nome uma vez:** a dica só vira a descrição do botão (`aria-describedby`, enquanto aparece) se diz algo além do `aria-label` ou do texto. A dica igual ao texto que está na tela, inteiro, não aparece; cortada com reticências, aparece (mostra o texto todo).
- **Como se usa (R6n-2):** quem explica leva `data-dica="a frase"`, **nunca `title`** (o `title` mostra a dica do Windows). `BotaoDeIcone`, a `EscolhaEntrePoucas` só com ícone, o `GrupoDeLigados` e as linhas do `Menu` já levam o nome ou a `dica` no `data-dica`. O que o editor põe no texto (a nota, o termo do índice, o espaço, o idioma do trecho, o "fora da norma") leva o atributo no `renderHTML` ou na decoração, e não entra no documento nem no histórico. Um só ouvinte, `DicasDoApp`, montado em `App.tsx`, mostra o cartão; o teste `src/pecas/sem-dica-do-navegador.test.ts` barra o `title` nas telas.
- A `DicaDoMouse` (um elemento filho dentro de um `span`) continua na peça, para quem precisa da dica presa a um elemento só; as telas usam o atributo.

- **No código:** `src/pecas/DicaDoMouse.tsx` (`DicaDoMouse` e `DicasDoApp`) e `CartaoFlutuante.tsx`, estilo em `src/estilo/pecas-dica.css`.

### Área de clique (M-76)

- Todo botão, link e campo tem no mínimo 24 × 24 px de **área de clique**, mesmo que o desenho seja menor, e o desenho não muda: o que falta vira uma área transparente em volta (`::after`). Os botões das peças já cumprem; os feitos à mão (o selo do modelo, o contador de palavras, "Usado em" e "Usada em", os endereços do "Sobre") estão em `src/estilo/area-de-clique.css`.
- **Para conferir:** com o `npm run dev` ligado, `node scripts/medir-areas-de-clique.mjs` passa pelas telas principais, com as janelas e os menus abertos, a 1400 e a 1000 px, nos dois temas. Ele aponta o mouse em volta de cada elemento e lista o que responde em menos de 24 px ("PEQUENO"); o que tem o tamanho certo mas está em parte coberto por outro elemento sai como "coberto". O texto corrido do trabalho fica fora da conta, com o motivo escrito no próprio script. A etapa 7 usa este roteiro.

### Bloco do editor

- Selecionado: a moldura de 1 px em `moldura-do-bloco` (`contorno-bloco`), sem halo. À esquerda, a alça de mover e o ⚙.
- O ⚙ de um bloco diferente do modelo fica em `mudou`, sem fundo e sem ponto.
- A citação: só a letra em `citacao` (âmbar no claro, mel no escuro), peso 500, `canto-4`, sem fundo. Com o mouse em cima ou selecionada, o fundo `citacao-marcada`, **sem contorno** (R20a). O fundo passa **2 px** de cada lado, para não encostar na palavra de antes nem no ponto, e nada muda de lugar quando ele aparece. No texto selecionado e nas palavras achadas pelo Localizar, a letra fica em `texto`. A citação com aviso e a de obra apagada também não ganham contorno.
- **A citação aberta (R14g; R20a):** logo depois de citar, até o espaço, a peça, o que se digita e o ")" se desenham como uma coisa só, com o fundo `citacao-marcada`, sem contorno. Embaixo da linha, a dica das teclas (", 15" página, ";" outra obra, "Espaço" termina), sem cobrir o que se escreve; na nota, por cima da janelinha.
- **A margem fica vazia enquanto se escreve (R14g):** a alça e o ⚙ só aparecem com o mouse na folha, no bloco dele, com a janelinha do ⚙ aberta, ao arrastar ou com o foco do teclado neles.
- **A moldura também sai ao escrever (R20a):** digitar, apagar, colar ou apertar Enter tira a moldura, a alça e o ⚙; só o mouse que anda sobre a área do texto os traz de volta (as setas e a pausa, não). Saem e voltam em 0,16 s; com o movimento reduzido, de uma vez. Ficam sempre à vista com "Ver elementos", com mais de um bloco selecionado e com a janelinha do ⚙ aberta. O cartão da figura e o da tabela não mudam.
- **O tipo e a contagem de palavras do bloco (R20a):** a etiqueta da margem e o número de palavras só aparecem com "Ver elementos".
- **A dica do parágrafo vazio do cursor (R20a):**

  | Onde está | O que diz |
  | --- | --- |
  | Logo depois de um título (ou do divisor de um apêndice ou anexo) | "Escreva aqui. Digite / para escolher o tipo de bloco e @ para citar." |
  | Num trabalho sem nada escrito | O mesmo convite |
  | Depois de outra linha vazia | "Linha vazia não sai no PDF. Para espaço: Ctrl+Shift+Enter" |
  | Nos outros lugares | Nada |
- **A folha da página deitada (R26a; desenho do Francisco):** um fundo `superficie` atrás dos blocos dela, com `sombra-deitada` e `canto-4`, sem contorno no claro (no escuro, 1 px em `linha`). A borda esquerda fica no alinhamento do texto, e a folha cresce para a direita até a proporção da página de verdade; sem lugar, tem a largura do texto. Por dentro, 16 px em cima e 20 px dos lados e embaixo. O nome fica em cima e fora dela, a 8 px: o ícone de 18 px e "Página deitada" (com "· 3 páginas", se passar de uma) em `texto-2`, `letra-apoio`, do mesmo tamanho em qualquer zoom. "Pôr em pé" fica à direita, em `texto` e peso 500, só com o mouse na folha ou com o foco do teclado nele. A tabela e a figura perdem o cartão delas ali: nada de cartão dentro de cartão. Vazia, a dica é "Escreva ou insira uma tabela ou figura".
- **A figura com partes (R26b; desenho do Francisco):** no cartão da figura, as imagens numa grade de uma, duas ou três colunas iguais, alinhadas pelo pé, e cada legenda no meio, embaixo da imagem dela, em `texto`, do tamanho da fonte da figura. Cada parte tem 8 px em volta; a última linha começa à esquerda. A letra é do programa: não se seleciona nem se copia. Vazia, a legenda mostra "Legenda (opcional)" em `texto-2`, depois da letra.
  - **A imagem selecionada:** contorno de 1,5 px em `texto`, com `canto-8`, em volta da imagem e da legenda. As dicas da barra dizem qual é: "Apagar a imagem (b)".
  - **Arrastar:** a cópia que segue o mouse é a dos blocos; onde ela vai cair, um traço de 3 px em `traco-lugar`, ao lado da imagem (em cima ou embaixo, com uma por linha). Um arquivo que passa por cima da figura a contorna com 2 px da mesma cor.
  - **Teclado:** com a imagem selecionada, as setas andam entre as imagens, Alt+← e Alt+→ mudam a ordem, Enter vai para a legenda.
  - **A barra:** "Adicionar imagem" e "Arrumação das imagens", antes do apagar, também na janela estreita.
- **Escolher a página de um PDF (R27e-2):** a `Janela` de 680 px, com a pergunta no título ("Qual página entra na figura?") e o nome do arquivo no pé, em `texto-2`. As páginas são miniaturas brancas nos dois temas, com "Página 2" embaixo; a escolhida tem o `contorno-selecao`, com `canto-10`. As setas andam, o Enter e o clique duplo usam a página. Só aparece quando há mais de uma.
- **A quinta opção de uma faixa (R27e-2):** a `EscolhaEntrePoucas` tem até quatro, e uma lista dentro de uma `Janelinha` a fecharia. O que é de outra natureza vira um `Interruptor` logo abaixo, como "Números pela vírgula" embaixo de "Alinhar o texto".
- **O "+" da margem (R14g):** um círculo de 24 px, `superficie` com contorno `linha` e o ícone `novo` de 18 px, no lugar do ⚙ e no meio do vão entre dois blocos, com o mouse na margem a até 16 px dali; entra em 0,12 s. Com o mouse nele: fundo `texto`, "+" em `superficie`, e uma linha de `mel` de 3 px na coluna, onde o parágrafo entra. Os blocos de baixo abrem espaço em 0,2 s (nada desliza com o movimento reduzido).
- **A equação (R27a-2; desenho do Francisco):** fechada, é só o desenho, sem moldura. O desenho vem da MathLive, no corpo do texto, e a fórmula aberta tem o mesmo tamanho da fechada.
  - **Aberta, em linha própria:** a moldura do bloco com fundo `superficie`; a fórmula no meio, o número à direita e, embaixo de um fio, **uma linha só de ferramentas**, com botões de 32 px. Ela empurra o texto, e não o cobre. As ferramentas são do programa: não crescem com o zoom.
  - **Aberta, na frase:** a fórmula ganha uma moldura pequena, e a mesma linha de ferramentas vai num cartão embaixo dela, na camada das janelinhas, preso à fórmula.
  - **As ferramentas:** o desenho de cada uma é a própria fórmula. As que mudam com o cursor (a conta, a matriz, o sistema, a letra selecionada) entram depois de uma divisória, e "Símbolos" vira só o ícone. Aparecem as que servem ali; nenhuma fica apagada à espera.
  - **A busca:** 296 px, com o campo no alto. Sem nada escrito, os grupos em grade de oito; escrito, uma linha por achado: o desenho, o nome (em duas linhas, se preciso) e o comando em `fonte-maquina`, `texto-2`. **O menu nunca cobre a fórmula aberta:** abre embaixo da moldura ou, sem lugar, em cima dela.
  - **O número é um botão,** e "sem nº", em `texto-2`, só aparece com a equação aberta.
  - **O código:** embaixo das ferramentas, em `fonte-maquina`. O que falta aparece num aviso em lavanda ("Falta fechar uma chave }"), sem tirar a fórmula da tela.
  - **O teclado:** Tab vai à próxima caixa vazia, às partes, ao fim da fórmula, ao número e às ferramentas; as setas passam da ponta para o texto; Esc fecha uma coisa de cada vez.
  - **A barra de símbolos** fica abaixo da linha seguinte à da fórmula; sem lugar ali, acima (R27o-6). A equação que não cabe na página leva "Sai menor no PDF", `texto-2`, no meio, embaixo.
  - **A linha de texto (R27e-1):** o que se escreve melhor como texto do que em caixas, como a reação química, vai num campo de largura inteira embaixo da fórmula, em `fonte-maquina`, e o desenho muda a cada letra. Na frase, Enter ou Esc fecha a fórmula; na equação em linha própria, Enter volta a ela. "Criar um atalho…" usa o mesmo lugar, com o nome, o que ele vale e "Criar".
  - **A medida (R27e-1):** duas caixas, a do número e a da unidade, com o texto como a pessoa o escreve.
  - **Os atalhos da pessoa (R27e-1):** "Seus atalhos" é o primeiro grupo da busca. Nas Configurações, são uma lista embaixo das opções do modelo, com o nome, o desenho e a lixeira em cada linha, e "+ Atalho" no fim; muda-se na própria linha, com "Salvar" e "Cancelar".
  - **No código:** `src/editor/equacao-aberta.ts` (a sessão), `FerramentasDaEquacao.tsx`, `BuscaDeFormulas.tsx` e `src/equacoes/campo.ts` (a MathLive, isolada ali); estilo em `src/estilo/equacoes.css`.
- **O enunciado (R27c; desenho do Francisco):** o teorema, a definição e a demonstração. O rótulo ("Teorema 2.1") é do programa, em peso 700 (a Observação e a Demonstração, em itálico, peso 400), na mesma linha do texto; o nome, entre parênteses, é texto comum. O teorema vai em itálico, com os algarismos e os parênteses retos.
  - **O rótulo é um botão:** fundo `hover` e `canto-4` com o mouse; o menu dele tem os tipos, com ✓ no atual, "Dar um nome", "Com número" e "Tirar o destaque". O nome vazio só aparece quando a pessoa o pede, com a dica "nome" em `texto-2`.
  - **Onde ele começa e acaba:** um traço de 1 px em `linha`, à esquerda, só com o cursor ou o mouse nele; some no modo foco.
  - **O fim da demonstração** (□) fica na margem direita da última linha e desce com ela quando não cabe.
  - **Várias escolhas numa opção só** ("Tipos sem número"): um campo que diz as escolhidas e abre um menu com ✓, que fica aberto (`manterAberto`).
  - **No código:** `src/editor/enunciado-no-texto.ts` e `src/estilo/enunciados.css`. O ícone é `enunciado`: linhas de texto, a primeira mais grossa, com o quadradinho no fim.
- **O código (R27d-1; desenho do Francisco):** o cartão, o título, a fonte e a nota são os da tabela. O programa fica entre dois fios de 1 px em `tabela-linha`, em `fonte-maquina` e `texto-tabela`, sem corretor. A linha comprida continua na de baixo.
  - **Os números das linhas:** em `texto-2`, alinhados à direita, numa coluna à esquerda que cresce com os algarismos. Não se selecionam nem se copiam.
  - **O destaque:** as palavras da linguagem em peso 700 e os comentários em itálico. No colorido, só a cor: os seis tons `codigo-*` do `tema.css`, a 62% com a cor do texto, para se lerem nos dois temas e em "Mais contraste".
  - **A barra:** "Código ▾", a linguagem (menu com busca, as mais usadas no alto) e "Numerar as linhas", que na janela estreita vai para o menu.
  - **Na frase:** `fonte-maquina` a 0,9 do texto, com fundo `etiqueta` e `canto-4`.
  - **Vazio,** a dica é "Cole ou escreva o código. Ctrl+Enter sai dele".
  - **No código:** `src/editor/codigo-no-texto.ts`, `marca-de-codigo.ts` e `src/estilo/codigo-no-texto.css`. O ícone do bloco é um quadro com chaves; o do trecho na frase, "</>".
- **O algoritmo (R27d-2; desenho do Francisco):** o cartão, o título, a fonte e a nota são os da tabela. Os passos ficam entre dois fios de 1 px em `tabela-linha`, na `fonte-interface` e `texto-tabela`; a linha comprida continua alinhada com o começo do texto dela.
  - **Cada nível** entra 1,6 vez o tamanho da letra e leva um traço de 1 px em `borda`, inteiro de um passo ao outro. No tema de contraste do Windows, o traço fica na cor do texto.
  - **Os números das linhas:** em `texto-2`, alinhados à direita, na base do texto, também ao lado de uma fórmula alta. Não se selecionam nem se copiam. Entrada e Saída não têm número.
  - **As palavras-chave** em peso 700, e o comentário (`//`) em itálico. O "fim" que o programa escreve fica em `texto-2`, peso 700, e não se edita.
  - **A barra:** "Algoritmo ▾" e "Numerar as linhas", que na janela estreita vai para o menu.
  - **Vazio,** a dica é "Escreva o primeiro passo. Tab entra um nível, e Ctrl+Enter sai".
  - **No código:** `src/editor/algoritmo-no-texto.ts`, `algoritmo-palavras.ts`, `algoritmo-desenho.ts` e `src/estilo/algoritmo-no-texto.css`. O ícone, desenhado no traço do Iconoir, são os passos, com os de dentro recuados.
- **O número das figuras, tabelas e quadros** (R18c) vem antes do título, na mesma linha, em `texto-2` e peso 400, posto pelo programa: não se seleciona nem se apaga, e não entra na cópia, na contagem nem no Localizar. Palavra, número e separador são os do PDF; se o modelo põe o título na linha de baixo, fica sem traço. Com o título vazio, a dica é "Título".
- O número da nota de rodapé e a referência cruzada: fundo `etiqueta`, letra em `texto` (no texto, o âmbar (mel no escuro) quer dizer só "citação").

### A Biblioteca (R15g; fotos aprovadas no prompt)

- **A tela:** encostada como a das Anotações, com 40 px dos lados e o título na altura do de Trabalhos. No alto, uma linha só, que nunca quebra: quem encolhe é a busca (280 a 180 px).
- **A tabela:** como a dos Modelos (borda `linha`, `canto-10`, sem sombra), termina na última obra e, comprida, rola por dentro com o cabeçalho parado (34 px). Linhas de 47 px: Autor (220 px, peso 600), Ano (44 px), Título, Etiquetas (230 px, duas e "+N"; sai com o painel e só volta quando ele acabou de fechar), Anotações (74 px) e a seta, só com o mouse ou o foco. "Faltam dados" é um ponto de 7 px em `falta-faixa`, no vão antes do título. A obra aberta é "onde você está": fundo `marcado` e o traço de mel.
- **O painel:** 460 px, `superficie`, com a `linha` à esquerda; abre e fecha como as gavetas do editor (R18b), e a tabela anda encostada nele. Na janela com menos de 1100 px, a ficha abre embaixo da linha.

### A página de anotações (R15c; aval do Francisco nas fotos do Projeto)

- **A tela:** encostada na barra do alto, sem margem. À esquerda, a lista (280 px, `superficie`, com a `linha` à direita): a busca na largura toda, "Nova página" e "Filtrar", e os grupos em `letra-etiqueta`. A página aberta tem o fundo `marcado` e o traço de mel de 3 px na beirada.
- **A página:** o texto começa a 72 px da lista, com no máximo 640 px. A barra do alto (52 px) fica parada; quando o título some ao rolar, o nome aparece nela, com o fio embaixo. No pé, a barra de estado do trabalho.
- **O texto:** `texto-citacao-longa` (17 px); Título e Subtítulo, 1,15 e 1,05 vezes ele, peso 600. O título da página é `letra-grande`. Os dados são linhas de nome e valor, com 84 px para o nome em `texto-2`.
- **O bloco de citação:** o traço de 3 px à esquerda do trecho, sem recuo no traço. Embaixo, a página em peso 600 (na página de um trabalho, a obra e a página em `citacao`); sem página, "Página" com o ponto lavanda. O comentário em `hover`, `canto-8`, com o ícone `comentario`.
- **A margem de cada bloco:** o "+" (os tipos de bloco) e a alça ⋮⋮ (arrastar e o menu), que só aparecem com o mouse no bloco, com o menu deles aberto ou com o foco do teclado. Não é o "+" do vão entre blocos, do editor de trabalhos.
- **A barra de seleção:** flutua em cima do que se selecionou (embaixo, se não couber): cartão `superficie`, borda `linha`, `canto-10`, `sombra-flutua`, folga de 4 px, botões de 28 px. Negrito, itálico, sublinhado e riscado; um fio; as três bolinhas do marca-texto (16 px, com a borda `marca-*-borda`) e uma vazia, que tira. O ligado tem fundo `marcado`. As setas andam nela, e o Esc volta ao texto.
- **No código:** `src/anotacoes/tela/` (`BarraDeSelecao.tsx`, `PaginaAberta.tsx`, `Margem.tsx`), estilo em `src/estilo/anotacoes.css`. A barra está na galeria.

### A coluna Anotações (R15d; as fotos e as medidas são do Francisco)

- **O alto:** o cabeçalho da gaveta, com o número das anotações em `letra-apoio`, e embaixo a linha da página: o nome com a setinha (abre o menu das páginas) e "+ Anotar" (botão de 28 px, com contorno). Os dois não rolam. Tudo começa a 16 px da borda.
- **As fichas:** a lista tem o fundo `fundo-fichas`; cada anotação é um papel `superficie`, borda `tabela-linha`, `canto-10` e `sombra-ficha`, com 12 px entre uma e outra e respiro de 13 × 16 px. Texto em 15 px. Tarefas ou itens seguidos ficam numa ficha só. O título fica solto, com 24 px em cima.
- **O trecho:** o traço de 3 px; embaixo, a página e "Usar no texto"; o comentário numa caixa `etiqueta`, `canto-8`, com o balão de 16 px, em 13,5 px. Sem comentário, não há caixa.
- **"Usar no texto":** parado, só o ícone; com o mouse na ficha ou o foco, o botão inteiro, e a borda da ficha escurece. A ficha não muda de altura. O que já está no trabalho mostra o ✓ e "No texto".
- **A alça** fica na margem de 16 px, com o desenho de 16 px; os 24 px do clique passam, transparentes, para o respiro da ficha. Não há "+" na margem.
- **A que acabou de chegar** tem um contorno de `mel` que some sozinho; com "reduzir movimento", não anima.
- **Onde vai cair:** com o mouse em "Usar no texto", um traço de `mel` no texto, em pé no cursor ou deitado embaixo do parágrafo.
- **No código:** `src/anotacoes/tela/ColunaDasAnotacoes.tsx` e `AnotacaoNova.tsx`, estilo em `src/estilo/anotacoes.css`.

### O pop-up "Anotar lendo" (R15e e R15i; as fotos, as medidas e o movimento são do Francisco)

- **A janela** tem o tamanho do que mostra, sem sombra (a parte transparente roubaria os cliques do PDF): fundo `superficie`, borda `linha-mais`, `canto-12`. Segue o tema do programa, também por cima de um PDF branco.
- **Recolhido:** uma pastilha de 38 px, toda redonda, com a colmeia (22 px de largura) e o nome da obra em peso 600; "· não salva" se ficou algo escrito.
- **Aberto,** o cartão tem sempre 360 px de largura. Vazio: o nome com a setinha, os três botões de ícone de 28 px e uma linha com o campo e "Colar".
- **Com algo escrito:** o trecho com o traço de 3 px, a página, o comentário na caixa `etiqueta`, "Também em…" com o quadrado do Selecionar e o pé numa linha: "Citação" e "Texto" (`EscolhaEntrePoucas`) à esquerda, "Descartar" (quieto) e "Salvar" (principal) à direita. Em "Texto", não há traço nem linha da página, e o trecho quebra nas mesmas linhas. A troca de obra é o Menu, dentro do cartão.
- **Cresce e encolhe** em 0,23 a 0,3 s, com a curva das gavetas, a partir do canto da tela em que está. O que é igual dos dois lados desliza; o que entra sobe 6 px, um bloco depois do outro; o que sai some em 0,08 s (os tempos estão em `documentos/consulta/anotacoes.md`). Os botões afundam a 0,96 ao apertar. Abre 120 ms depois de o mouse chegar e encolhe 400 ms depois de ele sair, se nada foi escrito.
- **A colmeia** (`src/marca/MarcaDoPopUp.tsx`): **a bolinha só voa com o cartão aberto e vazio, à espera de um trecho, e ao salvar.** No vazio, ela está fora, em `mel`, no fim de cinco pontinhos; ao salvar, sai, dá a volta e pousa em 1,2 s, e o mel corre pela linha e para em cima dela. Em todo o resto está em casa, embaixo do pingo, em `logo`. A bolinha nunca encosta no pingo nem passa por cima das letras. Com "reduzir movimento", só troca.
- **No código:** `src/anotacoes/lendo/`, estilo em `src/estilo/anotar-lendo.css`.

### Selecionar

- **O quadrado** (R8g, linha 41; decisão de 19/12/2026, opção B do Francisco) é um só em todo lugar: 20 px, canto `canto-4`; vazio, borda `borda` de 1,5 px e fundo `superficie`; escolhido, `principal` cheio com o ✓ em `sobre-principal`. (Antes era um círculo; "pode marcar vários" é o que o quadrado diz.) A classe é `.ap-selecionar__quadrado`.
- As ações ficam num cartão flutuante no pé da coluna ou da tela, igual ao do aviso.

- **No código (R5e-1):** `src/pecas/Selecionar.tsx`, estilo em `src/estilo/pecas-selecionar.css`.

### O vazio

- "A abelha saiu de casa": a colmeia apagada (quatro linhas, com o pingo, desde a R16), um anel de pontos no lugar da abelha e o voo pontilhado com a voltinha. Parado.
- 96 px nas telas inteiras, 64 px em colunas e janelas. Os arquivos estão em Assets › Vazio.
- **Nas abas da tela inicial** (R18c: Trabalhos, Biblioteca e Anotações), o título da aba fica no mesmo lugar de quando há conteúdo, e o desenho, a frase e os botões ficam na mesma altura nas três. Busca sem resultado oferece "Limpar a busca".
- **A busca vazia das Configurações** (R19b): o desenho de 64 px, "Nada encontrado para “…”", "Limpar a busca" e, embaixo, "Mais usadas" com cinco botões quietos (Margens, Fonte, Entrelinha, Capa e Sumário), que levam à linha com o foco nela. O que o trabalho não tem não aparece.

- **No código (R5e-1):** `src/pecas/Vazio.tsx` (os dois desenhos estão copiados em `src/pecas/vazio/`, e um teste confere que são iguais aos de `reforma-visual/`), estilo em `src/estilo/pecas-vazio.css`.

**A galeria das peças (R5e-1):** `npm run dev` e o endereço `http://localhost:1420/#/galeria-das-pecas` mostram cada peça em todos os estados, nos dois temas (o seletor do alto troca o tema). Só existe no `npm run dev`; o programa montado não a leva. As peças que flutuam (menu, janelinha, janela, aviso, dica, o "?") e as seis da seção 6 entraram na R5e-2: a galeria as mostra paradas num palco (para a foto) e de verdade (o botão abre a peça).

### A miniatura de Trabalhos (R19b; desenho aprovado pelo Francisco em 25/12/2026)

- A foto é a da primeira folha de verdade. **R21:** o cartão tem no mínimo 204 px e a foto, a proporção 1 × 0,86, com um esmaecido de 22 px embaixo (6 px na capa). Na capa, a foto sobe mais que 4%, até o branco de cima igualar o dos lados, para a faculdade e o título aparecerem juntos.
- **A folha fica centralizada e um pouco aproximada:** 7% de branco de cada lado do texto e 4% para cima, conta das margens do trabalho (`src/telas/trabalhos/enquadramento.ts`). Com margens estreitas, aparece inteira. Nenhuma linha é cortada.
- Embaixo, o nome ocupa até duas linhas (o lugar das duas é reservado), e a pasta, a data e o "⋯" ficam na mesma altura em todos os cartões.
- **Recusados:** a página inteira pequena sobre fundo cinza e a página redesenhada com letra maior.

### Barra de rolagem (R19a)

- Uma só, em todo lugar que rola: 12 px de área, polegar de 6 px à vista, pontas redondas, sem setas e sem trilho. Parado em `apagado`; com o mouse na área que rola, em `quebra`; com o mouse no polegar, em `borda`. Nas janelas, para antes do canto arredondado.
- Onde a barra aparece e some conforme o conteúdo, o lugar dela é reservado (`scrollbar-gutter: stable`), e a folga da direita desconta os 12 px. Menus e janelinhas ficam de fora (a folga ficaria à vista em quase todos, que não rolam).
- **Nunca `scrollbar-width` nem `scrollbar-color`** (só o `none` do modo foco): no WebView2, desligam a barra do programa.
- **No código:** `src/estilo/rolagem.css`.

### As duas peças da R6m-1 (polimento, 18/12/2026; aval do Francisco nas prévias)

- **A linha que abre (`LinhaQueAbre`):** título à esquerda, resumo do que já está preenchido ao lado (em `--texto-2`), selo opcional (`Etiqueta`) e uma seta que gira. Abre e fecha o conteúdo sem desmontá-lo (`hidden`). Para seções raras ou longas dentro de um cartão; o que a pessoa preenche sempre fica aberto. Sem resumo e sem selo, o título ocupa a linha. `src/pecas/LinhaQueAbre.tsx`, `src/estilo/pecas-linha-que-abre.css`.
- **O grupo de ligados (`GrupoDeLigados`):** botões B I U AA na faixa cinza da escolha entre poucas, mas cada um liga e desliga por conta própria (`aria-pressed`); o ligado é branco, em relevo, peso 600. Para vários estilos que se somam; para escolher um entre poucos continua a `EscolhaEntrePoucas`. `src/pecas/GrupoDeLigados.tsx`, `src/estilo/pecas-grupo-de-ligados.css`.

### Teclas (R11d, 21/12/2026; aval do Francisco)

A tecla desenhada é uma só em todo o programa: `Tecla` (uma, no meio de uma frase ou num botão) e `Teclas` (a linha de dicas), em `src/pecas/Teclas.tsx` e `src/estilo/pecas-teclas.css`. Nenhum `kbd` se escreve fora da peça.

| O quê | Como fica |
| --- | --- |
| Fundo | `hover`, sem borda e sem sombra |
| Letra | `texto-2`, `letra-etiqueta`, peso 500 |
| Tamanho | 18 px de altura, 18 px de largura mínima, `esp-6` dos lados, `canto-4`, a letra no meio |
| Duas teclas juntas | uma caixinha para cada uma (`Shift` `Enter`), com `esp-2` entre elas e sem o sinal "+" |
| Setas | uma caixinha para cada seta |
| A ação ao lado | `letra-apoio` em `texto-2`, a `esp-6` da tecla |
| Entre uma dica e outra | `esp-14`; se quebrar a linha, `esp-6` entre as linhas |
| Dentro de um botão | com o mouse em cima, a tecla usa `marcado` no lugar de `hover` |

**Quando mostrar:** só quando a tecla faz algo que a pessoa não adivinha. Não se mostram as setas de uma lista, o Enter que só escolhe a linha marcada, nem o Esc que só fecha ou volta. Sem nenhuma dica, a linha não aparece, nem a faixa e o traço do pé do menu.

Os atalhos à direita nos menus e a janela "Atalhos do teclado" continuam em texto simples, sem caixinha.

**Um atalho novo (R24, 27/12/2026):**
- Antes de escolher a tecla, veja a do Word em português e a do Google Docs. Uma tecla que neles formata o texto não abre janela aqui.
- Dois atalhos vizinhos (a mesma letra com e sem Shift, duas teclas lado a lado) não podem ser um de escrever e outro de abrir janela.
- Uma tecla que o navegador embutido também usa entra em `src/janela/teclas-do-navegador.ts` e na prova do Windows (`scripts/prova-do-zoom.mjs`).
- O que se digita no texto fica como foi digitado. Só mudam o bloco os começos de linha "# " a "##### ", "- ", "1. ", as aspas com espaço e a "/".
- Quem troca uma tecla confere que nada ficou sem atalho, e o põe na janela "Atalhos do teclado" (`src/telas/ajuda/lista-de-atalhos.ts`).

## 6. As seis peças da R5a (decisões)

De quem é cada decisão: onde diz "Francisco, ok", ele aprovou a proposta do Claude; o resto é do Claude, aprovado com o quadro.

### O menu (peça comum dos dois)
O mesmo cartão do ⋯ de um trabalho (R4b-4): superfície, linha, canto de 10 px, sombra de menu, 6 px de folga; linhas de 32 px com canto de 7 px, ícone de 18 px, atalho à direita em 12 px no texto secundário. Abre embaixo do botão, que fica aceso (fundo de item marcado, letra e ícone em `texto`). Se não couber à direita, alinha pela borda direita do botão.

### "Inserir ▾"
- 272 px de largura. No alto, a busca ("Buscar o que inserir"), com o foco.
- Três grupos, com o nome em maiúsculas pequenas (11,5 px, peso 600): **No texto** (Lista; Citação longa; Tabela, Alt+T; Figura; Nota de rodapé, Alt+N), **Página** (Quebra de página, Ctrl+Enter; Página em branco; Página deitada, desde a R26a), **Partes do trabalho** (Sumário; Lista de referências; Glossário; Apêndice; Anexo; Índice remissivo).
- O que já existe no trabalho e é único (no exemplo, o Sumário e a Lista de referências) mostra "ir até" à direita, em `texto` e peso 600, no lugar do atalho.
- É a mesma lista do menu "Inserir" do cabeçalho e da "/" (R3b).
- **Sete ícones novos, da Iconoir (Francisco, "ok"):** Quebra de página `page-flip` (trocado na R14g); Página em branco `empty-page`; Sumário `numbered-list-left`; Glossário `open-book`; Apêndice `page-plus`; Anexo `attachment`; Índice remissivo `page-search`. A Lista de referências usa o `book`, como as Referências.

### "Tabela ▾"
- A 1400 px (168 px de largura): só a troca Tabela · Quadro; a linha atual marcada, com o ✓.
- A 1000 px (232 px): a troca e, depois de uma linha fina, o que saiu da barra: Tirar a linha, Tirar a coluna; Juntar células, Separar células; Larguras das colunas… (com os ícones da barra, R4b-2).
- **Juntar e Separar na barra estreita (R9c, W35):** quando dá para juntar (duas ou mais células escolhidas) ou separar (uma célula juntada), o botão fica na barra também na janela estreita, ao lado do "Tabela ▾".

### O pé do ⚙ de uma peça da Abertura (R9c, W34)
- "Tirar da abertura" fica no pé, à esquerda do ⋯, num botão quieto com a letra em `perigo` (como as ações de apagar nos menus), e não mais escondido dentro do ⋯.

### O cartão do Ctrl+H (R9c, W37)
- A barrinha do Localizar (Ctrl+F) tem 344 px (R19c).
- O cartão do Localizar e substituir fica a 20 px (`esp-20`) da borda direita do texto, com 312 px de largura; se a folha estiver perto demais, encolhe até 256 px para não cobrir o texto (fica 8 px longe da linha).

### O alto da coluna Referências (R19c)
- Em "Neste trabalho", duas linhas entre as abas e a primeira obra: a busca com o "Selecionar" ao lado (só o ícone, o nome na dica e no leitor de tela, ligado com fundo `marcado`); embaixo, "Nova obra", o "⋯" e, à direita, a ordem. Em "Biblioteca", só a primeira.
- O botão da ordem diz o nome curto ("Autor (A–Z)", "Mais novas", "Cadastro"), e o menu o inteiro: o comprido não cabia ao lado de "Nova obra" na coluna de 340 px.
- A barra de rolagem da lista fica na borda da coluna, e o conteúdo a 24 px das duas bordas. Só quem rola reserva o lugar da barra.

### A quebra de página na Abertura (R19c)
- O desenho da quebra do texto: "Quebra de página" à esquerda, o cadeado (ou o ✕) ao lado do nome e a linha tracejada depois.

### O Sobre (R19c)
- As licenças das peças de outros ficam em texto simples (`texto-2`, `letra-apoio`), à direita, sem etiqueta.

### O "?"
- O "?" aceso fica em `texto`, com um fundo redondo de item marcado.
- Abre embaixo dele um cartão como a dica do mouse (R4b-6): superfície, linha, canto de 8 px, sombra leve, 292 px de largura, letra de 13 px no texto secundário. Uma frase curta, sem botões.
- **A frase do PDF/A (Francisco, "ok"):** "Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir."

### "Modelo mudou"
- **O aviso:** o cartão do canto de baixo (R4b-2), com "O modelo APA mudou", a ação "Ver o que mudou" e o ✕.
- **A marca de estado (Francisco, "ok"):** uma etiqueta redonda como o selo do modelo (22 px de altura), cinza (fundo da etiqueta cinza, letra no texto secundário, 11,5 px, peso 600), ao lado do selo. Com a janelinha aberta, fica com o fundo de item marcado e a letra em `texto`. A marca "Obras travadas" é igual; a janelinha dela tem 372 px, para o título caber numa linha (R19c).
- **A janelinha (Francisco, "ok"):** abre embaixo da marca, 468 px. No alto, "O modelo APA mudou", o número de mudanças e o ✕. Uma linha por mudança: onde é ("Citação longa · recuo") e, embaixo, o antes → o depois (o depois mais escuro); à direita, "Manter" e "Atualizar". No pé, "Manter tudo" e "Atualizar tudo" (o botão principal). Vale na hora, sem "OK", e o Ctrl+Z desfaz, como as outras janelinhas.

### Juntar obras
- Janela de 680 px. Uma tabela com só os campos diferentes: uma coluna por obra (no alto, autor e ano, e "usada em N trabalhos"), e em cada campo se escolhe qual valor fica (o círculo de escolha de Exportar; a célula escolhida com o fundo de item marcado). O campo sem valor mostra "vazio".
- Embaixo, "Como fica": a referência pronta, na caixa da referência do formulário da obra (R4b-6).
- No pé: "Os 3 trabalhos passam a usar esta obra. Não dá para desfazer." (Francisco, "ok"), "Cancelar" (com o foco) e **"Juntar" em vermelho (Francisco, "ok")**: juntar não tem volta, e entra na regra das ações perigosas (R4b-4).

### Destravar as obras
- Janela de 680 px. Só as obras que mudaram na Biblioteca desde que o trabalho foi travado. Em cada uma: autor e ano; o campo que mudou, com "Antes" (no texto secundário) e "Agora"; à direita, a escolha "Atualizar · Continuar travada" (o botão branco em relevo dentro da faixa cinza).
- No pé: "As outras 12 obras não mudaram na Biblioteca." (Francisco, "ok"), "Cancelar" e "Destravar" (o botão principal, com o foco). Destravar não é ação perigosa (R4b-4).

### O interruptor
- 34 × 20 px, como na R4b-6. Parado: desligado, fundo de campo, borda e bolinha na cor da borda de campo; ligado, `principal` cheio com a bolinha em `sobre-principal` (etapa 10).
- Com o mouse em cima: desligado, a borda e a bolinha escurecem para o texto secundário; ligado, `principal-hover` (etapa 10; antes era o azul um passo mais forte).
- Com o foco do teclado: o contorno de foco de 2 px em `texto`, a 2 px da peça (`contorno-foco`).
- Sem poder mexer: tudo num cinza apagado (`apagado` sobre `apagado-fundo`), e o nome da linha no texto secundário.
- A linha inteira liga e desliga; a área de clique nunca tem menos de 24 px de altura (M-76).

## 7. O que ficou para a etapa 6 (feito: a etapa 6 terminou)

Tudo o que `reforma-decisoes-visual.md` lista na seção 13, agora com os nomes e a escala deste documento: cada tela troca as variáveis antigas pelas novas, a letra pela IBM Plex Sans, os ícones pela Iconoir e as peças de hoje pelas peças comuns. As licenças novas (Iconoir MIT, Lucide ISC, IBM Plex OFL) entram na janela "Sobre o Apud" quando a primeira tela as usar.

## 8. Uma tela nova

A ordem para fazer ou mexer numa tela (foi a da etapa 6, uma parte por vez, e é a de toda tela daqui em diante):
1. **Abrir o quadro da tela** (os da estrutura em `reforma-decisoes-ux.md` e os do visual em `reforma-decisoes-visual.md`, seção 1, se ela existe lá), esta ficha e a galeria das peças (`npm run dev`, `/#/galeria-das-pecas`). O quadro manda na estrutura e no desenho; a ficha, nos nomes e nas medidas. O protótipo antigo (`v2-prototipo-guia.md`) é só registro. Tela que muda a disposição, um elemento importante, a cor, a letra, um ícone, uma animação ou o jeito de uma função é decisão do Francisco: mostre a prévia antes de programar.
2. **Só as variáveis do sistema:** cada cor, letra (`--letra-*`), canto (`--canto-*`), espaço (`--esp-*`), altura (`--altura-*`), sombra e camada (`--camada-*`) pelo nome desta ficha. Nenhuma cor nem medida solta, nem no CSS nem num `style={{…}}` (os testes `src/tema/tema.test.ts` e `src/pecas/estilo-das-pecas.test.ts` barram). Se faltar uma medida de letra, canto ou espaço, use a mais próxima ou crie uma variável no `tema.css` e diga no PR. Continuam escritos onde estão os espaços acima de 28 px, as larguras e alturas de peças, as alturas de linha e os pesos. A letra é a IBM Plex Sans (`var(--fonte-interface)`).
3. **Os ícones pela peça `Icone`,** pelo nome da função (`src/pecas/funcoes.ts`). A marca segue o kit v5 (`v2-marca-revisao.md`, "A regra da marca, kit v5"), não o protótipo; os ícones do programa e do .apud saem de `scripts/icone-do-programa.ts` e `scripts/icone-do-trabalho.ts`.
4. **As peças comuns de `src/pecas/`:** botões `Botao` e `BotaoDeIcone`; campos `CampoDeTexto` e `CampoComLista` (a lista é o `Menu` com `papel="lista"`); escolhas `EscolhaEntrePoucas` e `EscolhaComDescricao`; menu `BotaoDeMenu` ou `Menu`; janelinha `Janelinha`; janela `Janela` (ou `ConfirmacaoDePerda`); aviso `avisar()`; o "?" `Ajuda`; a dica do mouse com `data-dica` (nunca `title`; o que o editor põe no texto leva o atributo no `renderHTML`), e só se disser algo além do texto da tela. **Peça nova só entra se nenhuma serve, e com o aval do Francisco.**
5. **O estilo da tela** num arquivo de `src/estilo/`, na ordem de `indice.css`, com o par de contraste dele em `src/pecas/contraste.test.ts`. **As cores pelo papel (seção 2):** o que se lê ou se aperta é tinta (`texto`, `principal`); o que mostra onde você está é o traço de mel com a letra em `texto` e peso 600; a citação é `citacao`; o valor mudado é `mudou`; o que pede atenção é flor. O mel nunca é letra de ação nem fundo de botão. O teste `src/tema/kit-tinta-e-mel.test.ts` barra o mel, a `citacao` e o `mudou` fora dos lugares deles. Uma folha branca nova (que fica branca também no escuro) entra na lista das folhas no começo do `tema.css`. O que for botão feito à mão ganha a área de clique de 24 × 24 px (`area-de-clique.css`). A moldura nunca rola: só as áreas de conteúdo, e só na vertical. Toda espera nova usa um dos três carregandos (seção 4, "O movimento") e entra numa das três listas de `src/marca/abelha.test.ts`.
6. **Conferir:** num Chrome de verdade, nos dois temas, também com "Mais contraste" e com o tema de contraste do Windows simulado (R25), a 1400 e a 1000 px, com e sem movimento reduzido, pelo teclado, sem erros no console; `node scripts/medir-areas-de-clique.mjs` (nenhum "PEQUENO"); os testes de estilo e de contraste de `src/pecas/`. Toda peça ou opção nova de peça entra na galeria.

**As camadas da tela de escrita (R6e, pendência 30):** quem fica por cima de quem está escrito **num lugar só**, o bloco `--camada-*` do `src/tema/tema.css`, e nenhum CSS usa número solto de `z-index` acima de 3. Da de baixo para a de cima: as gavetas (`gaveta`), a tira de ícones (`tira`), a barrinha do Localizar (`localizar`), a Prévia como camada por cima do texto (`por-cima`), a barra de ferramentas (`barra`), o cabeçalho (`cabecalho`), os avisos (`aviso`), o véu e as janelas (`janela`) e, na frente de tudo, os menus, as janelinhas e as dicas (`flutua`). **O véu cobre o cabeçalho e a barra.** O teste `src/estilo/camadas-da-tela-de-escrita.test.ts` confere a ordem e que cada peça usa a camada dela.

**Como as peças que flutuam se comportam** (valem para todas as telas): abrir um menu, uma janelinha, uma dica ou o "?" fecha a anterior (`src/pecas/camadas.ts`); o Esc fecha só a peça da frente, e devolve o foco a onde estava; clicar fora fecha as leves, e não fecha a janela; o foco fica preso na janela; só o miolo rola. O botão de onde um menu ou uma janelinha abre é passado por `ref` (`Botao`, `BotaoDeIcone` e `MarcaDeEstado` aceitam), e o clique nele alterna.
