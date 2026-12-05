# Estado da V2: 5e-3 (o formulário de fonte e o cartão da citação)

Continuação de claude/estado-v2-etapa-5e-2.md. Esta nota registra só a 5e-3; quando a 5e acabar, os registros se juntam.

**Feita: PR #101, merge em 02/12/2026 (commit 8339768, squash), depois do "sim" do Francisco e com as três verificações verdes ("testes" duas vezes e "windows").**

## Escolhas do Francisco (02/12/2026, já tomadas na 5e-2)
- Sinal de campo vazio no formulário: **A, faixa fina âmbar na lateral**.
- Referência pronta: **fixa no pé do formulário**.
- Cartão ao passar o mouse na citação: **pequeno**.

## 5e-3: o que entrou (PR #101)
- **Referência pronta no pé do formulário** ("Como fica na lista"): a obra no estilo do trabalho, montada pelo worker da lista, depois de uma pausa de 250 ms na digitação. Fica junto de Cancelar e Salvar fonte, que passam a ficar sempre à vista (pé fixo da gaveta). Sem título, diz "Escreva o título para ver a referência." Enquanto a nova se monta, a anterior fica na tela (sem espera nova).
- **O esboço** (`esbocoDaReferencia`): a referência que o formulário já permite montar, mesmo incompleta. Autor sem sobrenome, data errada, grupo da revista sem nome e coisas assim ficam de fora do esboço, e o resto sai.
- **Faixa âmbar nos campos vazios que o modelo mostra** (`.falta`): vale para os campos de texto do tipo, para Autores (nenhum autor escrito) e para Data de publicação (sem ano e sem data incerta). Só aparece numa fonte já cadastrada ou do DOI, ou depois que a pessoa começa a preencher (o formulário novo e vazio não acende). Passar o mouse diz "Vazio: o modelo mostra este dado", e quem usa leitor de tela ouve o mesmo.
- **O que não conta como falta** (`fazFalta`): subtítulo, subtítulo da publicação, edição, número eletrônico, notas, e o endereço de obra que não é da internet (só site, notícia e rede social precisam dele). Escolha do Claude, para o formulário não acender inteiro; se o Francisco quiser todos, é trocar uma lista.
- **A dica de quem usa cada campo** (ideia 7): num campo **preenchido** que o modelo não mostra, uma linha pequena em itálico, "Este modelo não mostra este dado." Só nesse caso.
- **Quais campos o modelo mostra** (`camposQueOModeloMostra`): descoberto montando uma obra de amostra com e sem cada campo e com o campo sozinho, numa chamada só ao worker por tipo e estilo (guardada, e uma conta que falha não fica guardada). Compara dos dois jeitos porque o estilo às vezes escolhe entre campos (artigo: páginas ou número eletrônico) e alguns só saem com outros (o volume, com a revista). Mostra, por exemplo: a ABNT mostra a cidade do livro e a APA não; o nome abreviado da revista não sai em nenhum dos dois.
- **Cartão pequeno ao passar o mouse na citação** (`src/editor/cartao-da-citacao.ts`): autor, ano com a letra (2020a, quando a citação é de uma obra só e o texto a mostra), título e o que falta (por exemplo, "Esta citação direta de Silva está sem página"). Até 3 obras e "e mais N obras". As obras seguem a ordem em que o texto da citação as escreve. Aparece depois de 0,45 s; some ao tirar o mouse, rolar, clicar ou digitar; fica abaixo da citação, ou acima se não couber, sem passar do cabeçalho. Substitui a dica nativa que a citação tinha.
- **Por dentro:** `MotorDaLista.montarSolto` (monta sem guardar a resposta, para o formulário não tirar da memória as listas do trabalho), `estiloDoFormulario` (src/telas/estilo-do-formulario.ts), `CitacoesNoTexto.referencias`. Não mexe no formato do .apud, no PDF nem no Word.

## Números (no PR #101)
- **2183 testes** (150 arquivos): 37 novos (previa-do-formulario.test.ts e cartao-da-citacao.test.ts); os dois `tsc`; gabarito do código **53 casos** iguais; `vite build`.
- Chrome de verdade (Playwright), claro e escuro, 1400 e 1000 px, "reduzir movimento" ligado e desligado, no trabalho em ABNT e no em APA: formulário novo sem faixa; com o título, faixa em Cidade, Editora, Autores e Data; pé fixo (a gaveta rola, o pé não); referência pronta mudando; "não mostra" no nome abreviado da revista; cartão (espera, sumiço ao tirar o mouse, rolar e clicar, citação com aviso). **Sem erros no console.** Roteiros em /home/claude/medir/5e3 (fora do repositório; podem ter sumido).

## Deixado (para a 5e-4 ou fora)
- A conta dos campos usados é feita por tipo e estilo uma vez; se a pessoa trocar de norma com o formulário aberto, a faixa só muda ao abrir o formulário de novo (a referência pronta muda na hora).
- O cartão não aparece ao chegar na citação pelo teclado (só pelo mouse).
- 5e-4: "Novo capítulo deste livro" na gaveta, no próprio livro; ordenar a gaveta (cadastro, alfabética, ano) com busca; "2020a" na gaveta; data de acesso vazia vira a data do cadastro; fonte da ilustração ligada a uma referência (ideia 27); revisão cega, sentence case e nome abreviado da revista; obras mais citadas primeiro no "@"; a biblioteca na tela inicial, com edição (pedido do Francisco de 02/12); a lista dos tipos de obra para a 5f (ideia 8). O prompt é claude/prompt-v2-etapa-5e-4.md.

## A conferir no Windows pelo Francisco (5e-3)
- Gaveta › Referências › "Adicionar à mão": escolher Livro, escrever o título e ver a faixa âmbar em Autores, Data, Cidade e Editora (ABNT); trocar para um trabalho em APA e ver que a Cidade deixa de acender.
- Preencher o resto: a referência embaixo muda e a faixa some campo a campo; rolar a gaveta e ver que o pé (referência e botões) fica parado.
- Artigo com o nome abreviado da revista preenchido: aparece "Este modelo não mostra este dado."
- Passar o mouse numa citação do texto e esperar meio segundo: o cartão com autor, ano e título; numa citação sem página (direta), a frase do que falta.
