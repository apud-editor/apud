# Estado da V2: etapa 5, parte 3 (a 5d: editar à mão citações e referências)

Registro da 5d, o item 11 da ordem de claude/v2-modelos-configuraveis.md. O prompt é claude/prompt-v2-etapa-5d.md; onde ele for mais velho, vale este documento. A 5c está em claude/estado-v2-etapa-5-parte-2.md.

- **5d-1a (as citações, por dentro, Opus): feita.** PR #94, merge em 02/12/2026 (commit ce00d70, squash), depois do "sim" do Francisco, com as três verificações verdes ("testes" duas vezes e "windows").
- **5d-1b (a lista, por dentro, Opus): feita.** PR #95, merge em 02/12/2026 (commit 85749da, squash), depois do "sim" do Francisco, com as três verificações verdes.
- **5d-2 (as telas, Sonnet): feita.** PR #96, merge em 02/12/2026 (commit 60cab45, squash), depois do "sim" do Francisco, com as verificações verdes.
- **5d-3 (a ordem das referências, Opus; pedido do Francisco depois da 5d-2): feita.** PR #97, merge em 02/12/2026 (commit c20634a, squash), depois do "sim" do Francisco, com as três verificações verdes ("testes" duas vezes e "windows").
- **Com ela, a 5d está fechada.** O próximo passo é a 5e (claude/prompt-v2-etapa-5e.md).

## Escolhas do Francisco (02/12/2026, antes de começar)
- **A 5d em três PRs** (recomendação do Claude): 5d-1a, as citações (o texto livre antes e depois, a obra original do apud cadastrada, a citação escrita à mão); 5d-1b, a lista (as obras consultadas, a lista por capítulo, a referência escrita à mão, mover uma referência "só esta", a lista como texto no editor); 5d-2, as telas.
- **O voo da abelha da citação à lista** (decisão 36): fica para o **Polimento**.

## Escolhas do Francisco (02/12/2026, depois da 5d-1a)
- **A lista de referências por capítulo é uma regra do trabalho** (recomendação do Claude): "lista de referências: no fim do trabalho | ao fim de cada capítulo", com o valor de hoje ("no fim do trabalho"). Com "ao fim de cada capítulo", a pessoa põe um bloco "Lista de referências" no fim de cada capítulo, e cada bloco lista as obras citadas desde o bloco da lista de antes (tudo o que sai no PDF aparece no editor); o Apud oferece inserir os blocos que faltam.
- **As obras consultadas: numa lista separada**, logo depois das referências, com o título "Obras consultadas", que a pessoa pode trocar (o valor da ABNT e da APA).
- **Pedido do Francisco, junto:** um botão **"adicionar nas referências"** para a obra entrar na lista de referências sem citação no texto, para os casos que a pessoa não conseguiu citar do jeito de sempre (escreveu à mão, a referência está dentro de uma imagem). Ou seja, além de "consultada" (a lista separada), a obra pode entrar **na própria lista de referências** sem citação (o "nocite" do LaTeX, as "uncited items" do citeproc-js). Entra na 5d-1b (por dentro) e na 5d-2 (o botão).

## Escolhas do Francisco (02/12/2026, depois da 5d-1b)
- **A lista de cada capítulo sai sem página nova e fora do sumário** (recomendação do Claude): o sumário teria um "Referências" em cada capítulo, e a lista fecha o capítulo.

## Escolhas do Francisco (02/12/2026, no começo da 5d-2; todas as recomendadas, mostradas com imagens)
- **O texto livre antes e depois da obra: um link discreto "+ texto antes e depois"** que abre as duas caixas, embaixo da página, na janelinha (revelação progressiva, como o Notion e o Ulysses). Na janela de citar, as duas caixas ficam sempre à vista, em cada obra.
- **A lista no editor: o texto das referências dentro do próprio bloco**, e clicar numa referência abre a janelinha dela (escrever à mão, mover, voltar ao automático). Alt+↑ e Alt+↓ movem com o teclado (Obsidian e Notion: teclado primeiro).
- **As marcas "nas referências" e "consultada": só nas obras sem citação** (numa obra citada a marca não faz sentido), na gaveta e no formulário da obra.
- **O "@": também aceita o texto livre, só o "depois".** Depois do localizador, uma vírgula e o texto: `@silva 15, grifos no original`. O "antes" fica só na janelinha e na janela de citar.

## Escolhas do Francisco (02/12/2026, depois da 5d-2: a 5d-3)
- **A pergunta que abriu a 5d-3:** mover uma referência mudava a ordem da lista, mas não as letras 2025a e 2025b (que o Apud calcula antes, pela regra das letras). A lista podia sair com "2025b" antes de "2025a".
- **A ordem das referências vira uma regra do modelo**, com opções (ideia do Francisco): "como o estilo manda" (o de hoje), "alfabética", "pelo ano, da mais antiga" e "pelo ano, da mais nova". Em qualquer uma, as obras do mesmo autor e ano seguem as letras das citações.
- **Só a referência escrita à mão se move** (ideia do Francisco, "para evitar erros do Apud na ordenação": o Apud ordena pelo cadastro, e o texto da pessoa pode dizer outra coisa). A automática segue a regra.
- **A escrita à mão entra no lugar pelo próprio texto** quando a lista segue o texto (sugestão do Claude, aprovada), e a pessoa ainda pode movê-la.
- **O aviso da letra do ano** (sugestão do Claude, aprovada): a escrita à mão que não traz a letra que as citações usam.
- **Sem linha de explicação na janelinha da referência automática** ("tem muitos avisos já no app"): os botões de mover só somem.
- **Outros jeitos de separar o mesmo autor e ano** (lembrança do Francisco: o número [1], [2] do Vancouver e do IEEE; o título curto do MLA): as regras foram desenhadas com espaço para eles, mas só entra agora o que funciona hoje. "Pela ordem em que aparecem no texto" e o número chegam com o sistema numérico (parte Sistemas); o título curto, com o modelo do MLA (depois da V2). Estilos numéricos importados (IEEE) já numeram sozinhos.
- **O .apud sobe para a versão 28 e o .apudmodelo para a 7** (aprovado: "Pode subir a versão").

## Números de hoje (no `main`, depois da 5d-3)
- .apud na **versão 28**; `.apudmodelo` na **versão 7**.
- Gabarito do código: **53 casos**, todos iguais (`npm run codigo`).
- **2096 testes** (138 arquivos); `cargo test` sem mudança (16).
- Modelos: **Em branco revisão 16, ABNT 26, APA 22, Universidade Exemplo 18, ABNT com citações da APA 7.**

## 5d-1a: o que entrou (PR #94)
**O texto livre antes e depois da obra** (ideia 31 da decisão 37)
- `ObraCitada.antes` e `ObraCitada.depois` (src/documento/referencias.ts).
- No motor (src/citacoes/motor.ts): `comOAntes` e `comODepois`. Entre parênteses, "(cf. Silva, 2019, p. 15, grifos no original)"; com várias obras, cada texto fica com a sua, e uma obra com texto antes não se junta à de antes do mesmo autor; com o autor no texto, o antes na frente do nome ("cf. Silva (2019)") e o depois dentro dos parênteses; só o ano, "(cf. 2021)"; no apud, o antes no começo dos parênteses. O depois que começa por pontuação entra colado ("; ver também").
- Num estilo importado (src/citacoes/do-estilo.ts): o antes vai como "prefix", o depois como "suffix" (`sufixoDoApud`, `prefixoLivre`); na narrativa, o antes vai pelo Apud, na frente do autor (com só o ano, dentro, pelo processador); numa citação sobrescrita, fora do número.

**A obra original do apud cadastrada** (ideia 24)
- `Citacao.referenciaOriginal` (só no apud) e `obraOriginalDaCitacao(c)`. O texto `original` continua: vale quando a obra foi apagada (com o aviso "referencia-apagada").
- A regra **`citação de citação, nas referências`** ganhou efeito (`OBRA_ORIGINAL_NAS_REFERENCIAS`: "só a obra consultada" | "também a obra original"), com `naTela` ("Obra original da citação de citação"). Conferido nas normas: a ABNT (NBR 10520:2023; guias da USP, UFSCar, UNESP, UDESC) e a APA (APA 7, 8.6) põem na lista só a consultada; alguns guias da ABNT pedem a original numa nota de rodapé. **Escolha** na ABNT 24 e na APA 20 (como o "SILVA, como até 2022"), porque uma regra fixa não se troca no trabalho.
- No motor: `Motor.original(c)`; a original entra em `citadas` (antes da lida) quando vai para a lista, ou só no texto (sem as letras 2020a da lista); `CitacaoMontada.obras` a traz quando vai para a lista.
- Num estilo importado: o Apud escreve a chamada da original (`motor.original`) no prefixo; na lista, ela vai ao processador como "não citada" (`montarCitacoes`, src/citacoes/lista.ts, passa as obras que nenhuma chamada leva).
- A gaveta conta a original como citação (`contarCitacoes`, src/referencias/lista.ts): apagá-la pede confirmação.

**A citação escrita à mão** (decisão 6)
- `Citacao.aMao: CitacaoAMao` (`texto: TrechoAMao[]`, só o itálico; `automatica`: o que o Apud escrevia, com o itálico entre asteriscos) e `citacaoAMao(c)`.
- `comAMao(c, montada)` (src/citacoes/motor.ts): o texto da pessoa no lugar do montado; `CitacaoMontada.automatica` guarda o montado; o aviso **"a-mao-mudou"** quando o montado não é mais o que era. Um texto à mão vazio não vale. Num estilo importado, o automático é o do processador.
- A janela de citar (src/citacoes/janela.ts) leva e traz o texto livre (`ObraNoFormulario.antes/depois`), a original cadastrada (`FormularioDeCitacao.referenciaOriginal`) e o texto à mão (`FormularioDeCitacao.aMao`). Trocar a forma do autor (`comFormaNoTexto`) ou acrescentar uma obra (`acrescentarObra`) não tira o texto à mão.

**No arquivo e nos modelos**
- **.apud na versão 26** (`VERSAO_DO_ARQUIVO`, `VERSAO_DO_FORMATO`); um arquivo até a 25 abre como está, e a cópia do modelo ganha a regra com o neutro (`REGRAS_NOVAS_DA_5D`, `copiaDaVersao25`, src/modelos/arquivo.ts).
- **`.apudmodelo` na versão 5** (a regra pode valer "também a obra original"); um da versão 4 abre como está.
- **Modelos:** Em branco 14, ABNT 24, APA 20, Universidade Exemplo 16, ABNT com citações da APA 5. A regra entrou no Editor de modelo em D · Expressões (`REGRAS_DAS_EXPRESSOES`).

## Para o Word (5d-1a)
- O texto livre e a citação à mão chegam prontos nos pedaços da citação (`CitacaoMontada.pedacos`); a obra original na lista, na `ListaPronta`. `CitacaoMontada.automatica` traz o que o Apud escreveria.

## Conferido (5d-1a)
- `npm test`: 2038 testes (131 arquivos); os dois `tsc`; `conferir-modelos`; `termos-do-csl --conferir`; `vite build`; `prova` e `artigos` iguais aos gabaritos.
- `npm run codigo`: os 48 casos de antes iguais e 2 novos (50): `texto-livre-apud-cadastrado-e-a-mao-abnt` e `…-estilo-importado`, conferidos de olho no PDF.
- O código Typst de 63 trabalhos (48 casos e 15 .apud de verdade): idêntico. Roteiros em /home/claude/medir (fora do repositório): `zz-medir.test.ts` (copiado para src/ com `MEDIR=<pasta>`), `comparar.sh <antes> <depois>`, `zz-mudou.test.ts` (com `MEDIR_MUDOU=<arquivo>`: as perguntas do "o modelo mudou" nos 15 .apud).
- "O modelo mudou" nos 15 .apud: as mesmas perguntas; a regra nova entra sozinha.
- O Chrome de verdade (claro a 1400 px; escuro a 1000 px com "reduzir movimento"): a linha nova nas Escolhas do autor de um trabalho com a ABNT de agora (num trabalho antigo, ela só aparece depois de aceitar "o modelo mudou", como na 5c-1). Roteiro em /home/claude/medir/5d1a/escolhas.py.

## A conferir no Windows pelo Francisco (5d-1a)
- Abrir um trabalho seu de antes: a Prévia e o PDF iguais; depois de salvar (versão 26), abrir de novo.
- Num trabalho novo em ABNT, a linha "Obra original da citação de citação" nas Escolhas do autor.

## 5d-1b: o que entrou (PR #95)
**As obras que entram na lista sem citação** (escolhas do Francisco; ideia 32)
- `Documento.obrasSemCitacao: Record<código, ObraSemCitacao>` (`"nas referências"` | `"consultada"`, `OBRAS_SEM_CITACAO`, src/documento/modelo.ts). A marca é do trabalho, e não da obra (pronta para a biblioteca da 5e). Uma marca de obra apagada não estraga nada.
- "nas referências" (o botão pedido pelo Francisco: a obra citada à mão ou dentro de uma imagem): na própria lista, depois das citadas, na ordem do cadastro; conta nas letras 2020a e 2020b.
- "consultada" (lida e não citada): a regra **`referências, obras consultadas`** (`OBRAS_CONSULTADAS`: "numa lista separada" | "junto das referências"; `naTela` "Obras consultadas"), **escolha na ABNT 25 e na APA 21** ("numa lista separada"; a NBR 14724 e a NBR 6023 não tratam delas, e a lista da APA traz só as citadas, APA 7, 9.1). A lista separada sai logo depois da última lista, com o título da Lista de referências › **`título das obras consultadas`** ("Obras consultadas", ajustável no Em branco). As consultadas à parte não entram nas letras das citadas. Uma obra citada e marcada sai uma vez, na lista.
- No motor (src/citacoes/motor.ts): `Motor.citadas` passou a ser "as obras da lista" (as citadas e depois as sem citação); `Motor.consultadas` (as à parte, no CSL-JSON); `Motor.item(código)`.
- Num estilo importado: as sem citação vão ao processador como "não citadas" (`montarCitacoes`, src/citacoes/lista.ts; `porAsObras` tira as não citadas de antes com `updateUncitedItems([])`, só quando o pedido de citações as deixou).
- O editor do modelo: a parte "G · Obras consultadas" (`REGRAS_DAS_OBRAS_SEM_CITACAO`, src/telas/editor-de-modelo.ts), que vale em qualquer estilo.

**A lista ao fim de cada capítulo** (ideia 24; escolha do Francisco: uma regra do trabalho inteiro)
- Lista de referências › **`listas`** (`LUGAR_DAS_LISTAS`: "no fim do trabalho" | "ao fim de cada capítulo"; src/modelos/elementos.ts), ajustável no Em branco, com o valor de hoje.
- O plano (`planoDasListas`, `listasPorCapitulo`, src/citacoes/dados-da-lista.ts): no fim do trabalho, uma lista no primeiro bloco; ao fim de cada capítulo, cada bloco com as obras citadas desde o bloco de antes (a mesma obra em dois capítulos sai nas duas), o último com o que vem depois dele e as "nas referências"; as consultadas à parte depois do último. As letras são as do trabalho inteiro.
- As listas prontas: `ListasProntas` (`porBloco`, `consultadas`, `porCapitulo`) e `montarListas`, `listaPrincipal` (src/citacoes/lista.ts). `doProcessador` (src/conversor/com-lista.ts) e `doProcessadorNoWorker` (src/citacoes/lista-no-worker.ts) devolvem `{ listas, citacoes }` (antes, `{ lista, citacoes }`); o conversor recebe `listas` (antes, `lista`). O worker guarda até 32 listas.
- No PDF (src/conversor/typst.ts): cada lista de capítulo **sem página nova e fora do sumário** (`outlined: false`); as consultadas no bloco da última lista, com o título delas, logo depois.
- Os avisos (`avisosDoTexto(blocos, { porCapitulo, semCitacao })`, src/citacoes/todas.ts): por capítulo, "capitulo-sem-lista" (o capítulo com citações e sem a lista no fim) no lugar de "lista-repetida"; "sem-lista" também quando só há obras sem citação. **O editor chamava sem as opções; a 5d-2 ligou** (src/editor/citacoes.ts).

**A referência escrita à mão e a movida** (decisões 6 e 15)
- No bloco da lista (`ListaDeReferencias.aMao: Record<código, ReferenciaAMao>`, com `TrechoDaReferencia` (as marcas da lista pronta e o endereço) e `automatica`; `ListaDeReferencias.movidas: MovidaNaLista[]`, `{ referencia, depoisDe }`), como "só esta". Vale também para as consultadas do mesmo bloco.
- `comAsMudancas(referencias, bloco)` (src/citacoes/lista-a-mao.ts): a mesma conta para o PDF, o Word e o editor; `ReferenciaNaLista.automatica` e `.movida`; o aviso "a-mao-mudou" (`AvisoDaLista`). A movida cuja referência saiu da lista fica no lugar do estilo. **Desde a 5d-3, só a escrita à mão se move** (ver abaixo).
- O editor leva e traz `aMao` e `movidas` com o bloco (os atributos do nó da lista, src/editor/extensoes.ts; `mudancasDaListaDe`, src/documento/tiptap.ts).

**No arquivo e nos modelos**
- **.apud na versão 27** (`VERSAO_DO_ARQUIVO`, `VERSAO_DO_FORMATO`); um arquivo até a 26 abre como está, e a cópia ganha as três propriedades novas no valor do Em branco (`PROPRIEDADES_NOVAS_DA_5D_1B`, `copiaDaVersao26`, src/modelos/arquivo.ts).
- **`.apudmodelo` na versão 6.**
- **Modelos:** Em branco 15, ABNT 25, APA 21, Universidade Exemplo 17, ABNT com citações da APA 6.

## Para o Word (5d-1b)
- As listas chegam em `ListasProntas` (uma por bloco que sai, e as consultadas), do mesmo worker (`doProcessadorNoWorker`); a referência à mão e a movida, pela mesma `comAsMudancas` com o bloco (desde a 5d-3, com `ListasProntas.ordem`).
- A lista de cada capítulo: o título sem número, fora do sumário, sem quebra de página; as consultadas logo depois, com o título delas.

## Conferido (5d-1b)
- `npm test`: 2054 testes (132 arquivos); os dois `tsc`; `conferir-modelos`; `termos-do-csl --conferir`; `vite build`; `prova` e `artigos` iguais.
- `npm run codigo`: os 50 casos de antes iguais e 2 novos (52): `lista-por-capitulo-abnt` (três listas no documento de prova, fora do sumário) e `obras-sem-citacao-e-lista-a-mao-abnt` (uma "nas referências" escrita à mão e movida para o começo; duas consultadas em "OBRAS CONSULTADAS", com uma movida), conferidos de olho no PDF (roteiro em /home/claude/medir/5d1b/pdf.ts).
- O código Typst de 63 trabalhos: idêntico. "O modelo mudou" nos 15 .apud: as mesmas perguntas.
- O Chrome de verdade (claro a 1400 px; escuro a 1000 px com "reduzir movimento"): a linha "Obras consultadas" nas Escolhas do autor e o painel da Lista de referências sem erros (roteiro em /home/claude/medir/5d1b/escolhas.py). O painel da lista ainda não mostrava `listas` nem `título das obras consultadas`: a 5d-2 pôs.

## A conferir no Windows pelo Francisco (5d-1b)
- Abrir um trabalho seu de antes: a Prévia e o PDF iguais; depois de salvar (versão 27), abrir de novo.
- A linha "Obras consultadas" nas Escolhas do autor de um trabalho novo em ABNT.

## 5d-2: o que entrou (PR #96)
**Nada por dentro mudou:** o conversor, o formato do .apud, o motor e o código Typst ficaram como estavam (só telas e a conta delas). Uma correção de dado, abaixo, em "As marcas das obras".

**O texto livre antes e depois da obra** (ideia 31)
- A janelinha da citação (src/editor/JanelinhaDaCitacao.tsx): em cada obra, o link "+ texto antes e depois" abre as duas caixas (`#jc-antes-N`, `#jc-depois-N`); uma obra que já tem texto livre abre com as caixas à vista; Enter confirma. A linha "Como entra no texto" continua embaixo.
- A janela de citar (src/editor/JanelaDeCitacao.tsx): as duas caixas ficam sempre à vista em cada obra (`#citacao-antes-N`, `#citacao-depois-N`).
- A conta: `textosLivresDa` e `aplicarTextosLivres` (src/citacoes/leve.ts); `LinhaDaJanelinha` ganhou `antes` e `depois`; um texto vazio tira o campo, e nada mudado devolve a mesma citação.
- O "@" (src/citacoes/rapida.ts): `consultaRapida` entende `@silva 15, grifos no original` (o `depois` só vale quando um localizador veio antes da vírgula; `@silva 4, 9` continua como era: o último localizador vale); `citacaoRapida(..., depois)`, `acrescentarObra(c, referencia, localizador, depois)`.

**A obra original do apud cadastrada** (ideia 24)
- Na janela de citar, a seção do apud ganhou "Ou escolha uma obra cadastrada": a lista (até 8, sem a obra que se leu), com busca (`#citacao-busca-original`; Enter escolhe a primeira, Esc fecha só a lista). Escolher grava `referenciaOriginal` e o texto `original` ("Autor, ano"; sem autor, o começo do título) para o caso de a obra ser apagada. "Trocar" e "Voltar ao texto" tiram a escolha.

**"Escrever à mão" a citação** (decisão 6)
- Em `SECOES` (src/citacoes/secoes.ts), a sétima: `amao` ("Escrever à mão"), depois de "Fala sem referência". Dentro: "Escrever o texto à mão" (começa com o texto montado), uma caixa de texto (itálico entre asteriscos, `*assim*`) e "Voltar ao automático".
- No ⋯ da janelinha (`descreverJanelinha`, src/citacoes/leve.ts): "Escrever à mão…" (abre a janela de citar já na seção) ou, se já está à mão, "Voltar ao automático"; a fala sem referência não tem nenhuma das duas. `ControleDaJanela.abrirParaEditar(pos, citacao, secao?)` leva a seção.
- A prévia mostra "Automático: …" (o `CitacaoMontada.automatica`) e o aviso "a-mao-mudou". Escrever de novo confirma o que o Apud escreveria agora (o aviso some).
- A conta: src/citacoes/a-mao-na-tela.ts (`trechosDaCitacao`, `textoDaCitacaoAMao`, `comACitacaoAMao`, `semACitacaoAMao`; o mesmo para a referência: `trechosDaReferencia`, `textoDaReferenciaAMao`, `aReferenciaAMao`). Um texto à mão vazio não vale (`formularioParaCitacao`).

**A lista de referências como texto no editor** (pedido do uso)
- O bloco "Lista de referências" mostra as referências montadas, uma por linha, com as consultadas embaixo (com o título delas), pela **mesma conta do PDF** (`doProcessadorNoWorker` → `ListasProntas` → `comAsMudancas`). Sem lista montada, ou sem obras, o bloco diz o que sempre disse ("As obras citadas entram aqui…"); com a lista por capítulo, "Nenhuma obra foi citada neste capítulo."; no fim do trabalho, um segundo bloco diz "A lista de referências sai uma vez só, no primeiro bloco."
- As peças: `listasDoEditor` (src/citacoes/lista-no-editor.ts: separa as listas prontas por bloco, com a regra das consultadas do PDF); `ListasNoTexto` e `ControleDaReferenciaNaLista` (src/editor/listas-no-texto.ts: refaz a lista depois das citações, que mudam com o texto, as obras e a norma); o bloco (src/editor/extensoes.ts) guarda um espaço onde o React desenha (um portal; `update` leva as mudanças do bloco); a tela (src/telas/ListaDeReferenciasNoTexto.tsx); a TelaDoTrabalho faz o cálculo (`listasNoTexto`).
- **A espera:** "Montando a lista…" com a `AbelhaDaEspera` (só depois da pausa de `useEspera`), registrada na lista das esperas pequenas do teste (src/marca/abelha.test.ts).

**Escrever à mão e mover uma referência** (decisões 6 e 15)
- Clicar numa referência abre a janelinha dela (src/editor/JanelinhaDaReferencia.tsx): o texto montado ou o escrito à mão (com "Automático: …" e o aviso "a-mao-mudou"), "Escrever à mão…" / "Mudar o texto…" (itálico `*assim*`, negrito `**assim**`, endereços https:// viram link; Ctrl+Enter guarda, Esc volta), "Voltar ao automático", "Subir", "Descer", "Para o começo" e "Voltar ao lugar do estilo". **Alt+↑ e Alt+↓** movem (na referência com o foco ou na janelinha); Enter, espaço ou F2 abrem. **Desde a 5d-3, os botões de mover e o Alt+↑↓ só valem na escrita à mão**, e "Voltar ao lugar do estilo" virou "Voltar ao lugar automático".
- Os selos na linha: "à mão", "movida" e "mudou" (o texto à mão não acompanhou a obra). Uma linha abaixo da lista conta quantas.
- A conta: src/citacoes/lista-na-tela.ts (`movendoNaLista`: acrescenta uma entrada a `movidas`, nunca reescreve as de antes, e volta a `[]` quando a ordem é a automática; `noLugarDoEstilo`; `escrevendoAMao`; `noAutomatico`; `temMudancas`). Grava nos atributos do bloco (`gravarNoBloco`: `aMao` e `movidas`, que vão e voltam com o .apud desde a 5d-1b).

**As marcas das obras** (ideias 24 e 32; pedido do Francisco)
- Na gaveta (src/telas/Gaveta.tsx), **só nas obras ainda não citadas**: "adicionar nas referências" e "marcar como consultada"; com a marca, o selo e "tirar". A linha de situação diz "entra nas referências, sem citação" ou "consultada, sem citação" (`situacaoDaObra`); apagar uma obra marcada avisa e tira a marca. No formulário da obra (src/telas/FormularioDeReferencia.tsx), "Sem citação no texto" com os mesmos botões (só para uma obra cadastrada e não citada). Componente: src/telas/MarcasDaObra.tsx; a conta: src/referencias/marcas.ts.
- **Defeito achado e corrigido:** a TelaDoTrabalho não guardava `Documento.obrasSemCitacao` ao montar o documento para salvar (a 5d-1b só cuidou do arquivo). Agora o trabalho guarda (`obrasSemCitacao` ao lado das referências) e passa as marcas ao cálculo das listas e das citações.

**O painel da Lista de referências e as listas que faltam**
- O painel (src/modelos/painel.ts) mostra `listas` e `título das obras consultadas` (a primeira na aba Opções, uma regra do trabalho inteiro; só a "página nova" aceita "só este").
- **"Inserir as listas que faltam"**: na faixa de avisos do texto, ao lado dos avisos "O capítulo … tem citações, mas não tem a lista de referências no fim". Insere o bloco da lista no fim de cada capítulo que cita e não tem (`posicoesDasListasQueFaltam`, src/editor/listas-que-faltam.ts: a mesma regra do aviso). O layout da faixa ganhou o botão ao lado.

**Os avisos do texto:** `CitacoesNoTexto` recebe `{ porCapitulo, semCitacao }` (src/editor/citacoes.ts; a TelaDoTrabalho os lê do modelo e das marcas). No modo por capítulo, o editor não diz mais "a lista aparece 2 vezes".

**Também:** a Estrutura da esquerda diz "obras citadas, na forma da norma" no lugar de "lista montada pela norma".

## Para o Word (5d-2)
- Nada novo: a 5d-2 só escreve nos dados da 5d-1 (o texto livre, a citação e a referência à mão, `movidas`, `obrasSemCitacao`).
- O texto escrito à mão de uma **referência** guarda só o itálico, o negrito e o endereço; outras marcas do texto montado (sobrescrito, versalete) se perdem ao escrever à mão.

## Conferido (5d-2)
- `npm test`: 2085 testes (137 arquivos); os dois `tsc`; `conferir-modelos`; `termos-do-csl --conferir`; `vite build`; `prova` ABNT e APA iguais; `artigos` (os dois .apud de teste restaurados depois).
- `npm run codigo`: **os 52 casos iguais** ao gabarito.
- **Nenhum arquivo de `src/conversor`, `src/arquivos`, `src/documento` nem o motor, o formato ou o worker da lista foi mexido:** um .apud de verdade abre e sai com o mesmo PDF (por construção; os roteiros de medir estão em /home/claude/medir).
- **O Chrome de verdade**, trabalho "Aqui na rua, não" (UNIVALI, ABNT): a lista com 40 referências no bloco; clicar, subir, escrever à mão e voltar ao automático e ao lugar do estilo; a lista por capítulo com "Inserir as listas que faltam" (4 blocos, cada um com a sua lista); as marcas na gaveta e no formulário; o texto antes e depois, o "Escrever à mão" e "Voltar ao automático" na citação; a obra original cadastrada no apud. Os temas claro e escuro, a 1400 e a 1000 px, com "reduzir movimento" ligado e desligado, sem rolagem horizontal e **sem erros no console** (só o aviso conhecido do Typst). Roteiros em /home/claude/medir/5d2 (base.py, lista1 a 6, cit1 e cit2, matriz.py).

## A conferir no Windows pelo Francisco (5d-2)
- Abrir um trabalho seu de antes: a lista aparece no bloco; a Prévia e o PDF iguais; depois de salvar, abrir de novo.
- Clicar numa referência da lista, escrever à mão e exportar o PDF (o texto à mão sai); mover a escrita à mão com Alt+↑ e Alt+↓ e pelos botões, e ver a ordem no PDF; voltar ao automático.
- Trocar "Listas" para "ao fim de cada capítulo" (Opções do bloco da lista), usar "Inserir as listas que faltam" e exportar o PDF.
- Na gaveta, "adicionar nas referências" e "marcar como consultada" numa obra não citada; ver as duas no PDF (a consultada, na lista "Obras consultadas").
- Numa citação: "+ texto antes e depois", "Escrever à mão…" e "Voltar ao automático"; `@nome 15, grifos no original`; no apud, escolher a obra original cadastrada.

## Deixado pela 5d-2
- **Depois de "Guardar" o texto à mão de uma referência, a janelinha fica aberta** (mostrando o resultado), e fecha com Esc ou clicando fora. Ver no uso se incomoda.
- **O texto à mão da referência perde o sobrescrito e o versalete** (só itálico, negrito e endereço); ver no uso.
- **Os avisos "capítulo sem lista" são um por capítulo**, e a faixa fica alta quando são muitos; o botão "Inserir as listas que faltam" resolve de uma vez. Se incomodar, juntar numa frase só (os testes de `avisosDoTexto` esperam o começo da frase).
- **"Inserir as listas que faltam" está na faixa de avisos do texto, e não no painel da lista** (o painel é do bloco que está com o cursor; a faixa aparece onde o problema aparece).
- **O "@" só entende o "depois"** (depois do localizador e da vírgula); o "antes" fica na janelinha.
- **Num estilo importado**, o "Automático: …" da citação e o da referência vêm do processador (a janelinha espera o worker); não foi conferido com uma revista de verdade no uso.
- **Para a 5e:** a lista das obras para escolher a original do apud (até 8) e a da gaveta são as mesmas que a biblioteca da pessoa vai ampliar; a marca da obra (`obrasSemCitacao`) é do trabalho (pronta para a biblioteca).
- **Para a 6 (Word):** nada novo.

## 5d-3: o que entrou (PR #97)
**A regra da ordem** (src/modelos/elementos.ts)
- Lista de referências › **`ordem`** (`ORDENS_DAS_REFERENCIAS`: "como o estilo manda" | "alfabética" | "pelo ano, da mais antiga" | "pelo ano, da mais nova"), ajustável no Em branco com "como o estilo manda". Vale para o trabalho inteiro (todas as listas, as consultadas também). Na tela: o painel da lista, aba Opções, linha "Ordem" (`painel.ts`).
- `ordemDasReferencias(modelo)` (src/citacoes/dados-da-lista.ts): sem a regra (a cópia de um trabalho antigo), "como o estilo manda".

**A ordem, por cima do processador** (src/citacoes/ordem-da-lista.ts, só conta)
- `naOrdemPedida(lista, itens, pedida)`: "alfabética" ordena pelo texto da referência como ela sai (`compararTextos`, a comparação do citeproc-js: sem caixa, acento e pontuação, números pelo valor); "pelo ano" ordena pelo ano da data (sem ano, no fim; no mesmo ano, a ordem do estilo); "como o estilo manda" não muda nada.
- `nasLetras`: **em qualquer ordem, as obras do mesmo autor e ano ficam na ordem das letras das citações**, nos lugares que o grupo ocupa. Isso também fecha o item 9 da 5c (a ABNT "pela data" com o abnt.csl ordenando pelo título), que a ligação do abnt.csl já resolvia; agora vale em qualquer estilo e ordem.
- As letras: `letrasDasObras(itens, soAPrincipal)` (src/citacoes/preparar.ts) lê o ano com a letra que `marcarLetras` já escreveu (o call-number) e o grupo (o mesmo autor e ano). Num estilo importado, o processador faz as letras e a lista dele, e o Apud não mexe.
- O plano leva a ordem (`PlanoDasListas.ordem`: a regra e as letras); `listasNaOrdem` (src/citacoes/lista.ts) aplica a ordem no Node (`montarListas`) e no worker (`doProcessadorNoWorker`). `ListasProntas.ordem` (`OrdemDasListas`: `peloTexto` e `letras`) vai para as mudanças à mão.
- `estiloOrdenaPeloAutor(csl)`: a bibliografia do estilo tem `<sort>` e não começa pelo número da citação (os do Apud e os de autor e data, sim; IEEE e Vancouver numérico, não).

**Só a escrita à mão se move** (src/citacoes/lista-a-mao.ts)
- `comAsMudancas(referencias, bloco, ordem?)`: as movidas valem só para referências escritas à mão (`escritasAMao`); uma movida automática de antes é ignorada (nenhum .apud tinha).
- **A escrita à mão entra no lugar pelo próprio texto** (`peloTexto`: a regra "alfabética", ou "como o estilo manda" num estilo que ordena pelo autor). Com "pelo ano" ou num estilo numérico, fica no lugar da obra. Depois, a pessoa ainda pode movê-la.
- **O aviso "letra-do-ano"**: a escrita à mão que não traz o ano com a letra que as citações usam ("2025b"). Aparece na janelinha (todos os avisos da referência, não só o primeiro), no selo "letra do ano" e na frase embaixo da lista (`avisoGeralDaLista`, src/telas/ListaDeReferenciasNoTexto.tsx).
- `movendoNaLista(..., ordem?)` e `podeMover` (src/citacoes/lista-na-tela.ts): devolve `undefined` para a automática; `[]` quando a escrita à mão volta ao lugar automático.

**As telas**
- A janelinha da referência automática: só "Escrever à mão…" e "Esc fechar" (sem os botões de mover nem Alt+↑↓, sem linha de explicação). A escrita à mão: Subir, Descer, Para o começo, **"Voltar ao lugar automático"**; "Voltar ao automático" também tira a mudança de lugar.
- Na lista do bloco: Alt+↑↓ só na escrita à mão; o rótulo de acessibilidade diz isso.

**No arquivo e nos modelos**
- **.apud na versão 28** (`VERSAO_DO_ARQUIVO`, `VERSAO_DO_FORMATO`): o documento não muda; a cópia do modelo de um arquivo até a 27 ganha `ordem` no valor do Em branco (`PROPRIEDADES_NOVAS_DA_5D_3`, `copiaDaVersao27`; o completar ficou numa função só, `comAsDoEmBranco`, src/modelos/arquivo.ts).
- **`.apudmodelo` na versão 7.**
- **Modelos:** Em branco 16, ABNT 26, APA 22, Universidade Exemplo 18, ABNT com citações da APA 7 (só as notas da revisão; nenhum valor do PDF mudou).

## Para o Word (5d-3)
- A lista que vai para o Word é a das `ListasProntas`, já na ordem do modelo; a escrita à mão e a movida pela mesma `comAsMudancas`, com `ListasProntas.ordem`.

## Conferido (5d-3)
- `npm test`: 2096 testes (138 arquivos; novo: src/citacoes/ordem-da-lista.test.ts); os dois `tsc`; `conferir-modelos`; `vite build`; `prova` ABNT e APA e `artigos` iguais (os .apud de teste restaurados).
- `npm run codigo`: **os 52 casos iguais**, sem gravar de novo (o `obras-sem-citacao-e-lista-a-mao-abnt` passou a mover só escritas à mão, com o texto do Apud, e sai igual) e **1 novo (53)**: `ordem-pelo-ano-abnt` (a prova pelo ano, da mais nova; Souza 2020a antes de 2020b), conferido de olho.
- **Os 15 .apud de verdade que abrem** (versões 8 a 24): o mesmo código Typst antes e depois (roteiro em /home/claude/medir/5d3/zz-medir.test.ts, copiado para src/ com `SAIDA=<pasta>`). O da versão 3 continua recusado.
- **O Chrome de verdade** ("Aqui na rua, não", ABNT; claro a 1400 px, escuro a 1000 px com "reduzir movimento"): a automática só com "Escrever à mão…", e Alt+↑ não a move; a escrita à mão como "ZZZ" vai para o fim da lista, sobe, "Voltar ao lugar automático" e "Voltar ao automático" devolvem a ordem de antes; o painel com "Ordem", e "pelo ano, da mais nova" reordena a lista no editor; "o modelo mudou" mostra as notas novas e as mesmas duas perguntas de antes (da 5c). **Sem erros no console.** Roteiros em /home/claude/medir/5d3 (tela1.py, painel.py, painel2.py).

## A conferir no Windows pelo Francisco (5d-3)
- Clicar numa referência automática: só "Escrever à mão…", e Alt+↑ não a move.
- Escrever uma referência à mão com outro sobrenome: ela vai para o lugar pelo texto; mover com os botões e Alt+↑↓; "Voltar ao lugar automático"; exportar o PDF.
- No painel da lista, trocar "Ordem" para "pelo ano" e "alfabética", e ver a lista e o PDF.
- Abrir um trabalho seu de antes: a lista na mesma ordem; depois de salvar (versão 28), abrir de novo.

## Deixado pela 5d-3
- **A "alfabética" ordena pelo texto como ele sai** (o sobrenome do primeiro autor e depois o que o estilo escreve). Numa ABNT, a do estilo já é alfabética, e as duas dão o mesmo resultado; a "alfabética" serve mais para um estilo importado que não ordena.
- **"Pelo ano" usa só o ano** (no mesmo ano, a ordem do estilo). Uma data incerta ("[201-?]") usa o ano que o cadastro tem.
- **A escrita à mão entra no lugar pelo texto só numa lista que segue o texto.** Com "pelo ano" ou num estilo numérico importado, fica no lugar da obra.
- **Para depois:** "pela ordem em que aparecem no texto" e o número [1], [2] (parte Sistemas, Vancouver); o título curto do MLA no mesmo autor (modelo do MLA, depois da V2). As regras ficam com espaço para os valores.
