# Estado da V2: R6i (citar: o "@", a janelinha da citação e a gaveta Referências)

Modelo: Sonnet (como o prompt pede); a sessão rodou no Sonnet 5.5 e, para refazer a janela completa "Editar citação", no Opus 5.5. Trilha C da etapa 6. **Mudança de ordem (17/12/2026):** rodou já, junto com a R6e (outra sessão, trilha A). A segunda a entrar no `main` refaz o PR sobre ele e roda tudo de novo; se a R6e entrar antes, a janelinha da citação segue a ordem das camadas que ela escreveu (menus, janelinhas, janelas). Depois desta e da R6e vem a R6h-2, sozinha; depois, a R6j e a R6k.

## O que mudou
O "@", a janelinha da citação, o cartão da citação e a gaveta Referências foram refeitos com as peças de `src/pecas/`. O estilo novo está em `src/estilo/citar.css` (em `TELAS_REFEITAS`, no fim do índice, antes do modo foco).

1. **O "@"** (M-23, M-24, M-69) abre sob o cursor na peça `Menu`, com a linha marcada sempre à vista. Procura no trabalho **e em toda a biblioteca**: "Neste trabalho" em cima, "Na biblioteca" embaixo (até 4 obras; as outras aparecem ao digitar mais). Cada linha mostra o autor, o ano, o título e, quando duas obras se parecem, o que as distingue (a letra do ano, a revista, o volume). Citar uma obra da biblioteca a traz para o trabalho. Embaixo, os atalhos (↑↓, Enter, Shift+Enter "autor na frase", -@ "só o ano", Esc).
2. **"Nova obra" sem sair da frase** (M-24): a linha "Nova obra" abre uma janelinha curta, no lugar do cursor, com sobrenome, título e ano (o que se digitou já vem no sobrenome); "Citar" cadastra a obra e cita (precisa do título); "Mais dados…" abre a gaveta no formulário inteiro, como antes.
3. **O DOI colado** (M-24): colar um DOI (ou um endereço com DOI) no texto abre a janelinha do colado, que mostra a obra achada (a referência pronta) e "Citar" ou "Conferir no formulário".
4. **Várias obras numa citação** (M-22): logo depois de citar, aparece o cartãozinho "outra obra · ou digite ;" (só em citação entre parênteses, e só se o trabalho tem pelo menos duas obras). Ele some ao digitar ou mexer o cursor. Na janelinha, "Outra obra" abre a lista de obras no próprio cartão (sem fechar a janelinha).
5. **A janelinha da citação** (M-25, M-21, M-22) é a peça `Janelinha` (420 px) e abre sob a citação ou, se não couber, acima, **sem cobrir o texto citado**. Por obra: o nome (clique troca a obra, com busca no trabalho e na biblioteca), a página, o lápis "Editar a obra" (abre a gaveta no formulário dela; o formulário novo é da R6j), o ✕ "Tirar a obra"; "tirar da lista de referências"; "Texto antes e depois". Embaixo: as formas do autor, "Na norma" (a citação pronta), "Escrever à mão…", "Voltar ao automático", "Remover citação", "Mais opções…" e "OK". Esc descarta; ✕ ou clique fora grava.
6. **O cartão da citação pelo teclado** (M-74): ao chegar à citação com as setas, o cartão abre depois de uma pequena espera, como o do mouse; Enter abre a janelinha.
7. **O aviso do Tab:** "(Silva, 2019) · Tab transformar em citação · Esc deixa como texto" virou o cartãozinho (a mesma peça do "outra obra"). O estilo `.aviso-citacao` saiu.
8. **A janela "Editar citação" foi refeita com a peça `Janela`** (M-26; a prévia foi aprovada pelo Francisco). Nada fica escondido em seções que abrem e fecham:
   - **Fonte**, no alto: "Obra", "Citação de citação" ou "Entrevista ou conversa" (antes, "apud" e "fala sem referência", nas seções).
   - **Obra** (ou **Obras**, ou "Obra que você leu"): um cartão por obra. O nome troca a obra (a lista de obras abre no lugar do cartão, com a busca); ao lado, "Página", "Tempo" ou "Outro" (um menu; "Outro" põe ao lado o campo do tipo, como "cap.") e o campo do número; o ✕ tira a obra quando há mais de uma. Recolhido no cartão, "Texto antes ou depois, grifo, tradução" abre "Texto antes", "Texto depois", "Grifo nosso" e "Tradução nossa" (já aberto quando a citação usa algum). Na citação em nota, os botões *Cf.*, *passim* e *et seq.* ficam no cartão.
   - **Outra obra** abre a lista para a segunda obra; o Esc na lista tira a obra vazia de novo.
   - **Citada por ela** (na citação de citação): o texto da obra original ("Freud, 1915") ou "Escolher da lista…"; "Só a obra que você leu entra nas referências."
   - **Quem fala** (na entrevista): "Não entra na lista de referências."
   - **Citação:** Indireta ou Direta. **Autor no texto:** as formas do autor (só com uma obra).
   - **Na norma:** a citação pronta, com "Escrever à mão…"; escrita à mão, o campo do texto e "Voltar ao automático".
   - No pé: "Remover citação" (vermelho, à esquerda), "Escrever só o @" (quando abriu pelo "@"), Cancelar e "Salvar citação" (ou "Inserir citação").
   - A janela cabe na tela porque a peça só deixa o miolo rolar; os botões ficam parados no pé. O que a janela grava não mudou (`src/citacoes/janela.ts`).
9. **A gaveta Referências** (M-27, M-47): o alto é de botões (Trazer…, Levar…, "Adicionar à mão"), a busca ("Autor ou título") e a ordem (um menu); a lista tem **a obra aberta no lugar**: clicar numa obra abre a referência (como sai na norma) com "Citar", "Editar" e o ⋯ (Novo capítulo, tirar da lista, marcas, Apagar…); clicar de novo fecha; uma por vez. **"Selecionar"** (ícone a 1000 px) põe um círculo em cada obra e um cartão no pé ("2 obras escolhidas", Cancelar, **Citar**); Ctrl/Shift+clique também escolhe. **Cadeado cinza** na obra travada; etiquetas **"só neste trabalho"** (cinza) e **"faltam dados"** (amarela, calculada com o modelo do trabalho: sem autor, sem ano ou um campo que o modelo mostra e está vazio) — só marcas; o que travar faz é da R6j. Embaixo, "Abrir a Biblioteca".
10. **"Citar" a partir da gaveta:** cita as obras escolhidas no cursor do texto (uma citação com todas).

## Decisões do Francisco
- Valem as do prompt (a ordem das camadas, "jeito B" da gaveta, só as marcas na gaveta).
- **A janela "Editar citação" refeita (17/12/2026):** ele não gostou da janela só ajustada ("mais próxima do protótipo do que do novo sistema de design") e pediu uma prévia antes do código. Depois de três prévias, aprovou: a fonte com "Obra", "Citação de citação" (não "apud", que confunde com o nome do programa) e "Entrevista ou conversa"; "Direta" e "Indireta" sem explicação; "Obra que você leu" no lugar de "obra lida"; o cartão da obra com o detalhe recolhido; "Na norma" numa caixa embaixo.

## O que a sessão decidiu (para o Francisco aprovar)
- **A peça `Menu` ganhou opções** (sem mudar nenhuma outra tela, e todas opcionais): `detalhe` e `forte` na linha, `marca` e `marcaDica` (o distintivo à direita), `textoDeBusca` (o que a busca procura além do rótulo) e `rodape` (a linha de atalhos). Nenhuma peça nova.
- **A lista de obras da janelinha é o próprio `Menu` "em palco"** (sem camada): a regra "uma peça leve por vez" fecharia a janelinha se um menu abrisse por cima dela.
- **"Grifo nosso" e "Tradução nossa"** nos interruptores da janela, como a NBR 10520:2023 escreve (antes, "Grifo meu" e "Tradução minha").
- **O aviso do que falta** ("Atenção: a citação direta… está sem página") fica logo abaixo da caixa "Na norma", e não dentro dela: o vermelho sobre o fundo azul-claro da caixa não chega a 4,5:1.
- **A lista de obras dentro da janela** tem no máximo 216 px de altura (rola por dentro), para a janela caber melhor nas telas baixas.
- **A janelinha traz só o antes e o depois por obra:** as outras opções da citação continuam na janela completa ("Mais opções…"). Na janelinha não há o seletor de "Página", "Tempo" e "Outro"; ele está na janela completa.
- **A lista do "@" perdeu a linha "Mais opções…":** a janela completa abre por Inserir › Citação e pela janelinha.
- **"Faltam dados" é calculado pelo modelo do trabalho** (`src/referencias/faltam.ts`), não por uma lista fixa de campos.
- **Escopo do estilo da gaveta:** o casco `.gaveta` também é da aba Biblioteca, do formulário da obra, de Configurações e da Conferência (ainda no estilo de antes). O visual novo vem só da classe `.gaveta-referencias` e só dentro do que a R6i refez (a aba "Neste trabalho").

## O que a sessão decidiu sozinha (pequenos ajustes)
- Só 4 obras da biblioteca aparecem no "@" sem busca (para a lista não crescer sem fim); com texto, aparecem todas as que servem.
- O cartãozinho "outra obra" some ao digitar, mexer o cursor ou clicar no texto.
- "Selecionar" mostra o texto a 1400 px e só o ícone a 1000 px (menos de 1100 px).
- O nome do botão do lápis é "Editar a obra <autor>" (para o leitor de tela).

## Erros corrigidos, cada um com o teste
- **A janela "Editar citação" passava da altura da tela** (o botão "Salvar citação" ficava fora a 900 px): agora é a peça `Janela`; `janela-de-citar-cabe-na-tela.test.ts` confere que ela continua na peça.
- **Escolher a segunda obra depois de "Outra obra" a apagava:** a lista avisa que fechou antes de avisar a escolha, e a obra vazia saía antes de receber a escolhida. Achado ao escrever os testes; `janela-de-citacao-comportamento.test.tsx` ("Outra obra" e a escolha).
- **Clicar na janela da citação aberta por cima da nota podia fechar a nota:** a nota reconhecia só o casco antigo da janela; agora reconhece também o formulário novo (`JanelaDaNota.tsx`).
- **O estilo novo da gaveta mexia na aba Biblioteca** (borda à esquerda, tamanho e altura da letra do casco, `.dica-form` de toda a gaveta): achado **na comparação com o `main`, pixel a pixel**; `gaveta-referencias-estilo-escopo.test.ts` barra as três.
- **A barra de ferramentas da gaveta passava da largura** ("Adicionar à mão" cortado): achado nas fotos, corrigido com a quebra de linha; o rótulo do topo ocupa a linha toda.
- **Uma obra só da biblioteca mostrava "(referência apagada)" na "Na norma":** agora diz que a obra está na biblioteca e entra no trabalho ao citar (`janelinha-da-citacao.test.tsx`).

## Os testes
- `src/editor/janelinha-da-citacao.test.tsx` (13): abrir, trocar a obra (trabalho e biblioteca), página, "Outra obra", tirar a obra, antes/depois, lápis, Esc e ✕, o foco.
- `src/editor/citar-pelo-arroba.test.tsx` (10): obra da biblioteca vem para o trabalho, o cartãozinho "outra obra" (aparece, abre a janelinha na lista, some ao digitar, não aparece com uma obra só), o cartão pelo teclado (falha se o plugin for desligado), a janelinha da obra nova.
- `src/editor/arroba.test.ts` (+3, biblioteca no "@"), `src/pecas/Menu.test.tsx` (+3, as opções novas), `src/telas/obras-da-gaveta.test.tsx` (8), `src/telas/gaveta-do-arroba.test.tsx` (o ⋯ de cada obra, agora com a obra aberta no lugar), `src/telas/gaveta-referencias-estilo-escopo.test.ts` (3), `src/referencias/faltam.test.ts` (3), `src/referencias/distintivo.test.ts`, `src/editor/janela-de-citar-cabe-na-tela.test.ts` (2).
- A janela completa: `src/editor/janela.test.ts` (12, refeito para a janela nova), `src/editor/janela-de-citacao-comportamento.test.tsx` (13: a lista no lugar do cartão, o foco, o Esc só na lista, "Outra obra", Página/Tempo/Outro, o detalhe, direta e autor no texto, citação de citação, entrevista, escrever à mão, o pé), `src/editor/janela-das-expressoes.test.tsx` (Cf., passim e et seq.). Saiu `src/citacoes/secoes.test.ts`, com as seções da janela antiga.
- `src/pecas/contraste.test.ts`: dois pares novos (texto-2 sobre a citação; texto sobre o hover do perigoso). Atualizados: `listas-do-arroba-e-da-barra.test.tsx`, `trazer-e-levar.test.tsx`.
- Saíram do estilo e dos testes os cartões de antes do "@" (`.opcao-obra`, `.linha-restantes`, `.aviso-citacao`).

## Conferido no Chrome
Nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, **sem erros no console**: o "@" (com obras da biblioteca), "Nova obra" e a citação, o DOI colado, a janelinha da citação (abrindo acima quando não cabe embaixo), a lista de obras da janelinha com a busca, "Outra obra" e a citação de duas obras, a janela "Editar citação" refeita a 900 px de altura (editar, o detalhe aberto, "Outra obra" com a lista, duas obras, o menu Página/Tempo/Outro, citação de citação, entrevista, escrita à mão e a citação nova pelo botão Citar), a gaveta (obra aberta, Selecionar com dois círculos e o cartão, 1000 px com o ícone). As fotos estão na conversa do projeto (pasta R6i-fotos), não no PR.
**Comparação com o `main`, pixel a pixel** (editor, menus Arquivo, Inserir e Modelo, o chip ABNT/Configurações, a aba Biblioteca da gaveta; dois temas × duas larguras): iguais, **depois de corrigir** a diferença da aba Biblioteca (acima). A única variação restante é o "27 obras" do alto da gaveta, que muda de uma foto para outra até entre duas fotos do próprio `main` (meio pixel; é a abertura da gaveta).

## O estilo que saiu
- `citar-no-texto.css`: `.opcao-obra`, `.linha-restantes`, `.aviso-citacao` (e o `kbd` dele).
- `janela-de-citar.css`: `.jc-obras`, `.jc-obra`, `.jc-linha`, `.jc-nome` (e o hover), `.jc-nome-seta`, `.jc-icone`, `.jc-lista`.
- `como-entra-no-texto.css`: `.jc-menu`, `.jc-menu-caixa`; as `.formas-*` passaram para o `citar.css`, com as variáveis do sistema de design.
- `gaveta-de-referencias.css`: `.janelinha-do-colado*`, `.referencia-pronta`, `.avisos-do-colado`, `.opcao-identificador`.
- Com a janela refeita: `janela-da-citacao.css` (`.janela-obra*`, `.janela-onde`, `.jc-expressao*`, `.fonte-escolha`, `.janela-fontes`, `.janela-marcas`, `.janela-previa`, `.janela-acoes`, `.janela-original-lista`, `.jc-acoes-da-original`), `janela-de-citar.css` (`.janela-secao*`, `.janela-secoes`, `.jc-mais-texto`, `.jc-texto-livre`, `.jc-nome-*`, `.opcao-obra .obra-*`), `citar-no-texto.css` (`.obra-autores`, `.obra-ano`, `.obra-titulo`), `como-entra-no-texto.css` e `trazer-e-levar-obras.css` (o que era da janela antiga). O casco `.janela-fundo` e `.janela-citacao` fica: Sobre, Troca de norma e Configurações ainda o usam.
- **Ficou, porque outras telas ainda usam:** `.menu-arroba`, `.opcao*`, `.obra-*` (o menu da referência cruzada), `.teclas*`, `.jc-previa`, `.jc-acoes`, `.jc-rodape`, `.jc-automatica`, `.janela-texto`, `.janela-rotulo` (outras janelinhas e o formulário da obra), `.janelinha-citacao` (a janelinha da obra no bloco e da referência), `.fontes` e `.fonte*` (Biblioteca).

## As variáveis de antes da reforma (para a R6n)
Ficou sem uso por causa desta parte: `--esp-11`. As sem uso que já eram assim: `--canto-16`, `--erro-citacao`, `--erro-citacao-texto`, `--erro-realce`, `--letra-15-5`, `--letra-19`, `--letra-22`, `--papel-linha`, `--previa-escolhida`, `--previa-fundo`, `--previa-fundo-antes`, `--texto-citacao-longa-peso`, `--vazio-favo`, `--vazio-voo-fim`, `--vazio-voo-inicio`.

## O que ficou (em `pendencias.md`, item 34)
As janelinhas do idioma, do termo e da nota no estilo de antes; a dica da gaveta sem abas no estilo de antes. O formulário da obra, a Biblioteca, travar, juntar e levar/trazer são da R6j.

## A conferir no Windows
Use trabalhos de teste.
1. **Citar três obras numa frase sem tirar a mão do teclado:** digite "@", as primeiras letras de uma obra, ↑↓ e Enter; logo depois digite ";" e repita para a segunda; mais um ";" para a terceira. A citação deve ficar "(A, 2019; B, 2020; C, 2021)".
2. **O "@" com a biblioteca:** digite "@" e o sobrenome de uma obra que só está na biblioteca (não no trabalho). Ela aparece em "Na biblioteca"; Enter a cita e ela passa a existir na gaveta Referências.
3. **Nova obra:** digite "@" e um sobrenome que não existe; Enter em "Nova obra"; preencha o título e o ano e aperte "Citar": a citação entra na frase e a obra está na gaveta.
4. **O DOI colado:** cole um DOI (por exemplo, 10.1000/xyz123, do Crossref) numa frase: a janelinha mostra a obra; "Citar" a põe no texto.
5. **A janelinha:** clique numa citação (ou chegue nela com as setas e espere o cartão): a janelinha abre sem cobrir a citação. Troque a obra pelo nome, mude a página, aperte "Outra obra" e escolha uma segunda; o "Na norma" mostra as duas. Esc descarta; OK grava.
6. **O lápis** da janelinha leva à gaveta, no formulário da obra.
7. **A janela "Editar citação"** ("Mais opções…" na janelinha, ou o botão Citar da barra): troque a fonte entre "Obra", "Citação de citação" e "Entrevista ou conversa"; mude "Página" para "Tempo"; abra "Texto antes ou depois, grifo, tradução" e ligue "Grifo nosso"; "Salvar citação" e confira o texto e o PDF. Com a janela do programa pequena, o botão "Salvar citação" sempre aparece. (Até a R6e entrar, o cabeçalho do editor cobre o alto de uma janela alta; é a pendência 30, que a R6e resolve.)
8. **A gaveta Referências:** clique numa obra (abre no lugar), clique de novo (fecha); "Selecionar", marque duas e aperte "Citar" com o cursor no texto. Com a janela estreita (menos de 1100 px), "Selecionar" vira ícone. Uma obra travada mostra o cadeado cinza.
9. **O Tab:** digite "(Silva, 2019)" à mão: aparece o cartãozinho "Tab transformar em citação"; Tab transforma, Esc deixa como texto.
