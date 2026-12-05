# Plano da etapa 2 da v2 (primeira fatia visível: os títulos), 24/11/2026

Prompt: claude/prompt-v2-etapa-2.md. Ponto de partida: main em de74563 (PR #33), 741 testes verdes. Plano aprovado pelo Francisco em 24/11/2026. **2a feita (PR #34), 2b feita (PR #35) e 2c feita (PR #37), merges em 24/11/2026; 2d feita (PR #38, merge em 24/11/2026, depois de testada pelo Francisco no Windows).** Trabalho de teste com todos os elementos: PR #36 (merge em 24/11/2026).

## Decisões do Francisco (24/11/2026)
- **"Todos" num valor fixo pela norma:** deixa mudar, **com aviso** ("a ABNT pede 1,5; assim o trabalho sai da norma"). Fica só neste trabalho (camada "este trabalho", nos ajustes do .apud) até a etapa 4 trazer "Salvar como modelo".
- **Números escritos à mão nos títulos:** com a numeração automática valendo para o título, o Apud **tira o número do texto sozinho**, sem perguntar (ao abrir o trabalho e ao ligar a opção), numa mudança só, que o Ctrl+Z desfaz. O conversor também ignora um número à mão nesse caso, para nunca sair duplicado. Cuidado: só conta como número de seção o padrão 1, 1.1, 2.3.1 com partes de 1 ou 2 algarismos (um título "1964 e o golpe" não perde o ano).
- **Modelo ABNT:** numeração e maiúsculas ligadas; página nova no nível 1 **menos em artigo** (NBR 6022 não pede). Tudo com a situação "ajustável". A APA e o Em branco continuam com tudo desligado.
- **Página nova aparece como uma quebra (Francisco, 24/11/2026, revisando a ideia de pôr uma quebra de verdade ao criar um Título 1):** a página nova continua sendo opção do modelo, mas no editor aparece **como uma quebra**: a linha tracejada "Página nova" acima do título. Clicar nela e apertar Delete tira a página nova só daquele título (vira um "só este: sem página nova"); no ⚙, "Todos os iguais" desliga em todos. Assim, trocar de norma, arrastar o título ou mudar o nível acertam tudo sozinhos, e num artigo da ABNT a linha simplesmente não aparece. As quebras postas à mão (Ctrl+Enter) continuam como hoje. Foi descartado inserir uma quebra de verdade ao criar o Título 1: ela sobraria ao trocar de norma, ficaria para trás ao arrastar e não entraria em texto colado nem nos trabalhos que já existem.
- **Trabalhos de teste seguem o modelo novo:** o artigo da UNIVALI (ABNT) passa a sair numerado e com as maiúsculas do modelo (sem página nova, por ser artigo); o gabarito muda e o diferencas.md explica. Prova ABNT e TCC também mudam.
- **Trabalho de teste com todos os elementos (pedido do Francisco, 24/11/2026):** testes/trabalho-de-teste, gerado por `npm run trabalho-de-teste` (PR #36). Usado para testar cada etapa no Windows.

## 1. "Só este": onde fica e como entra na herança (feito na 2a)
- Parágrafo e título ganham o campo opcional `excecoes` (propriedade → valor como texto): `{ "tipo": "titulo", "nivel": 1, "trechos": [...], "excecoes": { "numerar sozinho": "não" } }`. Conferido pelo tipo da propriedade ao abrir; estragado recusa o arquivo.
- **.apud versão 6.** Motivo: um Apud mais antigo abriria um arquivo 5 com exceções e as jogaria fora ao salvar, sem avisar. Com a 6, ele recusa e nada se perde. Arquivos da versão 5 abrem sem conversão.
- Herança: **exceção do bloco › elemento (Título 2) › elemento de cima (Títulos › Texto)**, sobre as camadas Em branco › norma › este trabalho. O "de onde vem" diz também "só neste título".
- "Todos" num Parágrafo muda o elemento Parágrafo (não o Texto); num título, o nível dele.
- No editor, as exceções são um atributo do nó (ida e volta com o TipTap). Trocar o tipo do bloco (parágrafo para título, Título 1 para Título 2) deixa só as exceções que o elemento novo aceita. Enter no fim do bloco começa um bloco sem a exceção; Enter no meio divide o bloco e as duas partes ficam com ela (como no Word; mudou em relação à primeira versão do plano, que dizia que a parte nova ficaria sem).

## 2. Conversor (feito na 2b)
- **Numeração:** uma função pura (src/modelos/titulos.ts) conta 1, 1.1, 1.1.1 a partir do modelo e das exceções; serve ao PDF, ao número cinza do editor e à Estrutura. Título "só este: sem número" não gasta número. Nível pulado sai 1.0.1 (como no Word), com aviso na Estrutura. No Typst, o número entra pronto pelo mesmo caminho do número à mão (`numbering: (..n) => "1.1"`).
- **Maiúsculas:** com "maiúsculas sozinho: sim", o "maiúsculas" do destaque do nível passa a valer no PDF e no sumário (`upper(...)`). No editor, o título fica como foi escrito (decisão 12).
- **Página nova:** `#pagebreak(weak: true)` antes do título (e antes da marca da prévia, para a prévia e o PDF terem as mesmas páginas). A opção tem três valores: não, sim, menos em artigo.
- **Gabarito do código:** a 2a não mudou o código dos casos que existiam e ganhou 2 casos novos com exceções; a 2b regravou os 7 casos ABNT (número pronto, `upper`, `pagebreak`), e os 4 da APA ficaram iguais.
- Exceções de parágrafo (entrelinha, alinhamento, recuo da primeira linha) e de título (destaque, posição, numerar, maiúsculas, página nova) entram no Typst só no bloco que as tem. Limite: no sumário, o título segue o destaque do nível (a exceção de destaque ou de maiúsculas não chega lá).

## 3. Janelinha e quadro de valores (segue o protótipo)
- ⚙ na margem ao passar o mouse; clique ou **Alt+F** (livre: os menus não usam Alt) abre a janelinha encostada no bloco.
- Topo: nome do elemento, de onde vem, "Vale no PDF. Veja o efeito na Prévia." Depois "Aplicar a: Todos os iguais | Só este".
- Parágrafo: Espaçamento (1 · 1,5 · 2), Alinhamento (esquerda · justificado · centro), Recuo da primeira linha (sim · não).
- Título: Negrito · Itálico · Sublinhado; Posição (esquerda · centro · com recuo); Numerar sozinho, Maiúsculas sozinho, Começar em página nova.
- Embaixo: "Voltar ao do modelo" (com exceção), "Mover para cima / para baixo", "Mais opções…" apagado (etapa 3).
- Outros elementos: valores só de leitura e "Mover"; as opções são da etapa 3.
- Quadro na barra (só leitura, abre a janelinha): "No PDF: Times New Roman · 12 · esp. 1,5 · Justificado"; num título, "No PDF: Título 1 · negrito, maiúsculas · numerado · página nova".
- No texto: selo âmbar "Exceção"; número do título em cinza; linha tracejada "Página nova" acima do título, que anda com ele e se apaga como uma quebra (feitos na 2b). Valor fixo da norma mudado: aviso na janelinha.

## 4. Partes (um PR cada)
1. **[feito] 2a, exceções por dentro (Opus): PR #34, merge em 24/11/2026.** Campo `excecoes`, .apud 6, ida e volta com o editor, herança com o "só este", "todos" aceitando valor fixo com aviso, conversor com as exceções de parágrafo e título. A tela não mudou; código Typst igual nos 9 casos que existiam.
2. **[feito] 2b, títulos automáticos (Opus): PR #35, merge em 24/11/2026.** Numeração, maiúsculas e página nova no PDF; número cinza e linha de página nova no editor (Delete na linha cria a exceção); números na Estrutura; tirar os números à mão; ABNT na revisão 11; gabarito e artigos regravados com explicação.
3. **[feito] 2c, ⚙, janelinha e quadro (Sonnet): PR #37, merge em 24/11/2026.** ⚙, Alt+F, janelinha "todos / só este", selo, "Voltar ao do modelo", aviso de valor fixo, quadro na barra.
4. **[feito, merge em 24/11/2026] 2d, blocos e arrastar (Sonnet): PR #38.** etiqueta ao passar o mouse ou selecionar, contorno, "Ver elementos", alça ⋮⋮ com arrastar pelo mouse (não o arrastar do navegador, que falha no WebView), linha cobalto, "Mover para cima / para baixo"; numeração, Estrutura, citações e Prévia se refazem. A conta de para onde vai o bloco é função pura e testada.

Fica para a etapa 3: "página nova" da Lista de referências (está reservada, mas é outro elemento), o painel completo e a Abertura desmembrada em elementos (ver "Em aberto" em v2-decisoes.md).
