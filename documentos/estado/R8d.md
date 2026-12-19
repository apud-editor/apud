# Estado da V2: R8d (a Prévia e o Localizar)

Modelo: **Opus 5.5**. Etapa 8, as correções da revisão final. Roda ao mesmo tempo que a R8c (inserir, a Abertura e a margem) e a R8e (as janelinhas), em outras sessões: as três mexem no `src/editor/Editor.tsx`. A que entrar por último refaz sobre o `main` e roda tudo de novo. Os números de linha são os da lista final (`documentos/revisao-final/R7c-lista-final.md`).

## As linhas fechadas
- **25, a Prévia nunca cobre o texto** (escolha do Francisco de 19/12/2026, que substitui a de 15/12/2026). De 1360 px para cima, como antes. **De 1200 a 1359 px,** ao lado do texto: a Estrutura sai enquanto a Prévia está aberta e volta como estava; a Prévia encolhe para o texto nunca ficar com menos de 500 px nem a margem com menos de 50 (a 1200 px, ela fica com 552 px). **Abaixo de 1200 px,** no lugar do texto, com a troca "Texto | Prévia" no alto (a peça `EscolhaEntrePoucas`, no lugar do título "Prévia"): abrir mostra a Prévia; "Texto" volta ao texto com o cursor e a rolagem onde estavam; o ✕ fecha e volta ao texto; "Ampliar" não aparece. Mudar a largura da janela com a Prévia aberta troca de jeito sem perder a página nem o cursor. O `JANELA_ESTREITA` (1360) continua servindo à barra, à barra da tabela e às colunas; o limite novo é `JANELA_DA_PREVIA_AO_LADO` (1200), em `src/telas/moldura/lugar-do-texto.ts`. O `useAmpliacaoDaPrevia.ts` virou `usePreviaNaJanela.ts` (a ampliação e a troca).
- **26, o cartão do Ctrl+H cobria a ponta das linhas a 1400 px:** passou de 340 para 312 px. Medido no Chrome: a 1400 px, a borda do cartão ficava 6 px dentro do texto e agora fica 22 px fora; a 1366 px, 23 px dentro e agora 5 px fora.
- **59, o Localizar lê o trabalho inteiro,** menos a Abertura (ver "O que ficou"). Acha também o texto das citações como aparecem na tela ("(Silva, 2020, p. 5)"), das referências cruzadas ("Tabela 2") e das notas de rodapé (o texto e as citações de dentro delas). Indo a um achado: a citação fica marcada inteira; numa nota, o número dela no texto fica marcado. Nenhuma janelinha abre sozinha e o foco fica no Localizar. A conta soma tudo, na ordem do trabalho. O "Substituir" troca só no texto corrido e no texto das notas; as citações e as referências cruzadas ficam como estão, e a linha de apoio embaixo de "Substituir por" diz quantas ("3 em citações não mudam"; só aparece quando há). A lista de referências do fim continua fora da busca. No trabalho de teste: "Silva" foi de "1 de 1" para "3 de 6" (o cursor no meio do texto).
- **60, "Ampliar" mudava de página.** A causa era dupla: a Prévia multiplicava a rolagem pela razão das larguras, e o Chrome, ao mesmo tempo, segurava a página sozinho ("scroll anchoring"); a correção ia duas vezes. Agora a Prévia guarda o ponto que está à vista em pt (o tamanho do desenho, que não muda com a largura) e o navegador não segura junto (`overflow-anchor: none`). No trabalho de teste, antes: da página 18 para a 26 ao ampliar; agora fica na 18 ao ampliar, ao reduzir e a 1280, 1000, 1280 e 1400 px.
- **61, o número no alto da Prévia:** primeiro o número impresso na folha, depois a conta das folhas ("Página 2 · folha 18 de 33"); quando são iguais, ou a folha não tem número (a capa), um só ("Folha 3 de 33"). O número impresso vem do próprio Typst: na montagem da Prévia (só nela, com as marcas dos blocos), o número de cada folha ganha uma marca (`#metadata`) que o motor consulta (`<apud-numeros>`). O PDF não muda.
- **62, a Prévia abre na página do cursor:** antes ela passava pela 1, 4, 14 e 16 até chegar à 18; agora abre direto nela, e enquanto não fica pronta mostra o carregando, não outra página.
- **63, a amostra da página do bloco:** as citações e as referências cruzadas entram com o texto que mostram (antes: "Segundo , ele começa") e a amostra desenha o espaço antes e depois do bloco (o título da ABNT, por exemplo). O resto da pendência 37g continua (ver "O que ficou").

## O que a sessão decidiu sozinha (e contou ao Francisco com as fotos)
- **Abaixo de 1200 px, o Alt+P e o ícone da Prévia na tira fazem a troca** (com a Prévia aberta mostrando o texto, mostram a Prévia, e vice-versa); para fechar, o ✕ ou o Esc mostrando a Prévia.
- **Ao estreitar a janela com a Prévia aberta,** mostra o que tinha o foco: o texto (ninguém escreve às cegas debaixo da Prévia) ou a Prévia, se o foco estava nela.
- **Mostrando a Prévia, o foco vai para a troca** ("Prévia" marcada), porque o texto, escondido, não pode receber o que se digita. Alargando a janela com a Prévia à mostra, a troca some, e o cursor volta ao texto (achado na conferência no Chrome: o foco se perdia).
- **Com "Texto" escolhido, a Prévia fica montada** (só a faixa de 40 px do alto aparece, com a troca e o ✕): voltar a ela não remonta nem perde a página. O texto desce 40 px para a faixa não cobrir a primeira linha.
- **O cartão ficou com 312 px** (e não mais estreito) porque é a largura que cabe "Substituir todos" e "Substituir" lado a lado.
- **No Localizar, o "Substituir" numa citação pula para a próxima que pode ser trocada,** e "Substituir todos" sem nada para trocar avisa "Nada para trocar: essa palavra só está em citações ou referências cruzadas, que não mudam."; os botões ficam parados quando todas as achadas estão nas citações.

## O que ficou
- **A busca na Abertura** (a capa, o resumo, a dedicatória: "Itajaí", da capa, ainda dá "0 de 0"). O prompt permite entregar o resto e anotar a Abertura. As peças dela são campos de formulário e cartões que ficam fechados, fora do texto do editor: achar ali pede ler os dados da Abertura, abrir o cartão fechado e marcar a palavra dentro de um campo, um caminho à parte do Localizar de hoje. Ficou no item 32 de `documentos/pendencias.md`, sem parte.
- **A amostra do bloco** ainda não desenha a lista, a figura e a citação longa com o jeito delas (item 37g).
- A busca continua dentro de um parágrafo (não atravessa a quebra), como antes (item 32).

## Os testes
Cada erro corrigido ganhou um teste que falharia sem a correção:
- `src/telas/moldura/lugar-do-texto.test.ts`: a Prévia por largura (de 1000 a 1400 px, com todas as larguras de 1200 a 1359), o texto nunca com menos de 500 px nem a margem com menos de 50.
- `src/telas/moldura/previa-por-cima.test.tsx`: a troca, a ampliação que se desfaz ao estreitar, o Esc, e para onde vai o foco (`focoNaTroca`).
- `src/telas/previa-na-tela.test.tsx`: a troca no alto (sem "Ampliar"), "Folha 1 de 3" e "Página X · folha N de T".
- `src/telas/acompanhar.test.ts`: o ponto em pt que volta ao mesmo lugar com outra escala; o rótulo do alto.
- `src/estilo/previa-css.test.ts`: o `overflow-anchor: none`, a faixa de 40 px e o texto que desce.
- `src/conversor/numero-da-folha-na-previa.test.ts`: o número impresso de cada folha, com o Typst de verdade (ABNT com capa, folha de rosto e resumo; APA), e o código do PDF sem as marcas.
- `src/editor/localizar-pecas.test.ts` e `src/editor/localizar-no-editor.test.tsx`: achar nas citações, nas referências cruzadas e nas notas, na ordem; a citação marcada inteira; nenhuma janelinha; o foco no campo; a frase dos que ficam de fora; "Substituir" e "Substituir todos" que não mexem nas citações.
- `src/estilo/localizar-css.test.ts`: o cartão com no máximo 312 px.
- `src/telas/pagina-do-bloco.test.tsx`: as citações na amostra e o espaço antes e depois.
- O gabarito do código da Prévia (`testes/prova/codigo/prova-abnt-previa.typ`) ganhou as marcas do número da folha; os gabaritos do PDF não mudaram.

## O que foi testado no Chrome (Playwright, claro e escuro, sem erro no console)
- A Prévia a 1366, 1280 e 1000 px (as fotos foram para o Francisco), a 1400 px, e indo e voltando entre as larguras; com movimento reduzido também.
- "Ampliar" e "Reduzir" no meio do trabalho, e a Prévia abrindo na página do cursor (ver linhas 60 e 62).
- O Localizar: "Silva" 3 de 6, "Tabela" 2 de 4, "estágio" 2 de 8; o foco fica no campo e nenhuma janelinha abre; o cartão diz "5 em citações não mudam".
- **Num trabalho longo** (o trabalho de teste com os parágrafos repetidos 12 vezes: 518 parágrafos), escrever no campo não trava: uma busca, do escrever até desenhar, leva uns 16 ms; escrevendo letra por letra, a maior tarefa longa foi de 116 ms.
- As telas vizinhas, antes e depois (o texto, a coluna Referências com a mesma gaveta e o mesmo cabeçalho, a barrinha do Localizar), a 1400 e a 1000 px nos dois temas: iguais, menos a barrinha do Localizar, que agora conta as notas ("estágio": 2 de 8 em vez de 2 de 7) e vai até elas.
- A amostra da página do bloco com uma citação vizinha ("(Silva, 2019, p. 15)") e a de um título, com o espaço antes e depois.

## A conferir no Windows
1. Abrir a Prévia (Alt+P) com a janela em tela cheia e depois em meia tela (tecla Windows + seta para o lado): em tela cheia ela fica ao lado do texto; em meia tela, no lugar do texto, com "Texto | Prévia" no alto; "Texto" volta ao texto com o cursor onde estava.
2. Com o cursor no meio do trabalho, abrir a Prévia, apertar "Ampliar" e depois "Reduzir": a página fica a mesma; o alto diz o número impresso primeiro ("Página 2 · folha 18 de 33").
3. Ctrl+F com o sobrenome de um autor citado várias vezes: a conta inclui as citações e as notas; Enter vai de uma em uma, a citação fica marcada inteira e nenhuma janelinha abre; no Ctrl+H, a linha embaixo de "Substituir por" diz quantas estão nas citações.
