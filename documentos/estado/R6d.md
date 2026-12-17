# Estado da V2: R6d (o modo foco e o Localizar e substituir)

Modelo: o prompt pediu **Sonnet**, e a parte foi feita no Sonnet 5.5. Trilha A, depois da R6c. **A próxima da trilha:** R6e (a Prévia).

## O que mudou
O estilo novo está em dois arquivos, os dois na lista de telas refeitas de `src/pecas/estilo-das-pecas.test.ts`: `src/estilo/modo-foco.css` e `src/estilo/localizar.css`. As regras de antes do modo foco (17c) saíram de `barra-de-status.css`.

### O modo foco (M-15; pendência 17)
O modo foco é fechado: sem opções. Entra pelo botão do cabeçalho ("Sair do foco" no mesmo lugar) e por Alt+M, em 0,36 s (`--tempo-foco`); com "reduzir movimento" só troca. Os cinco comportamentos:
1. **A linha do cursor fica parada um pouco acima do meio da tela** (42% da altura). O cuidado com a rolagem: quando o texto muda a cada tecla, o `scrollTo` suave do Chrome é cancelado e o cursor não acompanhava; por isso `src/editor/modo-foco.ts` faz o próprio deslizar (`rolarAte`, por quadro de animação). Um clique do mouse não move o texto (o cursor vai para onde o mouse clicou); só o teclado centraliza. Ao entrar e ao sair, o texto desliza junto com o cabeçalho.
2. **O texto some aos poucos no alto e embaixo** (degradê de `fundo`, 18% da altura, sem barra de rolagem).
3. **Os tons:** o parágrafo do cursor em `texto-2`, a frase do cursor em `texto`, os outros parágrafos em `foco-outros`.
4. **As citações sem fundo, só a cor:** `destaque` na frase do cursor, `foco-citacao-fora` nas outras (valem também para as notas e as remissivas).
5. **Nada na tela ao digitar:** o cabeçalho e a barra encolhem para zero e a moldura some; o cursor do mouse, as alças e as etiquetas dos blocos também. Ao mexer o mouse (3 px) aparecem "Sair do foco", as palavras e "Salvo" (que, se falhar, fica à vista).

### Onde a frase começa e acaba (pendência 8)
`src/editor/frases.ts`: a lista das abreviaturas mora lá (`ABREVIATURAS`), com um teste por caso (`frases.test.ts`). A frase termina em `.`, `?`, `!` ou `…` (e os fechos `)`, `”`…) seguidos de espaço ou do fim do parágrafo, menos depois das abreviaturas e do número de ordem (1 ou 2 algarismos, "1.2", "3."). Um ano com 4 algarismos ("em 2019.") termina a frase. A citação é uma peça inteira do texto: o ponto dentro dela não conta.

### O Localizar e substituir (M-15; item 20)
`src/editor/localizar.ts` (o motor: acha, troca, desenha as marcas) e `src/editor/TelaDoLocalizar.tsx` (a tela). **A barrinha do Ctrl+F:** o campo "Localizar no texto" com "1 de 6" por dentro, as setas, o ⋯ e o ✕. **O cartão do Ctrl+H** (ou o ⋯): "Localizar e substituir", o campo "Localizar" com as setas, "Substituir por", os interruptores "Diferenciar maiúsculas e minúsculas" e "Ignorar acentos", e "Substituir" e "Substituir todos". As palavras achadas ficam em `achado`; a atual em `achado-atual` com o contorno `achado-contorno`. Enter vai à seguinte, Shift+Enter à anterior. **Esc** fecha, deixa a palavra atual selecionada no texto e devolve o foco ao texto. "Substituir todos" é uma troca só no histórico (um Ctrl+Z desfaz tudo), e o aviso tem "Desfazer". Sem expressões regulares. O menu **Editar** ganhou "Localizar…" (Ctrl+F) e "Localizar e substituir…" (Ctrl+H).

## O que a sessão decidiu por não estar nos documentos
1. **As setas de anterior e próximo usam as setas para os lados** (`nav-arrow-left` e `nav-arrow-right`), as que a tabela de ícones já tem ("Setas para os lados"). A Iconoir tem as de cima e de baixo (como no Google Docs), mas elas não estão na tabela de ícones aprovada: o Francisco decide se quer trocar (é só mudar o nome do ícone).
2. **"Substituir todos"** (e não "Substituir tudo" do quadro), como o prompt pediu.
3. **A busca vale só no texto corrido,** dentro de cada parágrafo: não acha dentro das citações, das notas de rodapé e da Abertura, e não atravessa a quebra de parágrafo.
4. **Ctrl+F e Ctrl+H** só abrem o Localizar com o foco no texto ou nas barras da área do texto (nos campos de fora, vale o campo); no modo foco, o Localizar tira o modo foco primeiro.
5. **No escuro, a letra sobre a palavra atual** fica em 4,3:1 (as cores `achado-atual` e `texto` são as da ficha); o teste exige 4:1 (pendência 32).
6. **A barrinha e o cartão não são janela:** não escurecem o texto, e o texto continua à mão enquanto eles estão abertos.
7. **Nada de tela nova de peça:** a barrinha e o cartão são feitos com as peças que já existem (campo, botão de ícone, interruptor, botão), mais um estilo próprio de tela (`localizar.css`).

## Erros corrigidos, cada um com o teste
- **O Esc não fechava o Localizar depois de "Substituir todos":** o botão ficava parado (sem achados) e o foco caía no corpo da página. O foco volta ao campo, e o Esc vale também com o foco fora do cartão (`localizar-no-editor.test.tsx`).
- **O texto não acompanhava o cursor no modo foco ao digitar:** o `scrollTo` suave do Chrome era cancelado a cada tecla (`modo-foco-rolagem.test.ts`).

- **A montagem do instalador do Windows falhava:** `localizar.ts` e `Localizar.tsx` só diferiam na caixa da letra, e o Windows não os distingue (TS1149); a tela passou a se chamar `TelaDoLocalizar.tsx`. `src/arquivos-sem-igual-em-maiuscula.test.ts` barra qualquer par assim.

## Testes
Novos: `src/editor/frases.test.ts`, `modo-foco.test.ts`, `modo-foco-rolagem.test.ts`, `modo-foco-no-editor.test.ts`, `localizar.test.ts`, `localizar-no-editor.test.tsx`, `src/estilo/modo-foco-css.test.ts`, `localizar-css.test.ts`, `src/telas/moldura/foco-na-tela.test.tsx`. Mexidos: `contraste.test.ts` (os tons do modo foco e o Localizar), `estilo-das-pecas.test.ts` (as duas telas), `barra-de-status.test.tsx` (o CSS de antes saiu).

**No Chrome** (Chromium, pelo Playwright): nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, sem erros no console; o modo foco (entrar, escrever, mexer o mouse, sair com o Esc), a barrinha, o cartão, as marcas, Enter e Shift+Enter, "Substituir todos" e o Ctrl+Z, o Ctrl+F dentro do modo foco. As fotos estão no PR.

**O PDF, o Word e o Markdown não mudam:** a parte não mexe no conversor; os gabaritos do `npm run conferir-tudo` passaram.

## A conferir no Windows
1. **Escrever no modo foco:** abra um trabalho seu e aperte Alt+M (ou o botão no alto). Escreva alguns minutos. A linha onde você escreve deve ficar parada um pouco acima do meio da tela, o texto some aos poucos no alto e embaixo, e não deve aparecer nada além do texto. Mexa o mouse: aparecem "Sair do foco", as palavras e "Salvo". Aperte Esc: tudo volta.
2. **A frase em destaque:** no modo foco, só a frase onde está o cursor fica em preto (as outras do mesmo parágrafo ficam cinza, os outros parágrafos mais apagados). Escreva "ver p. 12 do livro. Depois" e veja que a frase não termina em "p.".
3. **Localizar:** aperte Ctrl+F, escreva uma palavra que aparece muitas vezes. Ela fica marcada em amarelo, a atual mais forte, e a barrinha diz "1 de N". Enter vai para a seguinte, Shift+Enter volta. Esc fecha e deixa a palavra selecionada.
4. **Substituir:** aperte Ctrl+H, escreva a palavra e outra em "Substituir por". "Substituir" troca uma e vai para a próxima. "Substituir todos" troca todas e mostra o aviso com "Desfazer"; Ctrl+Z desfaz todas de uma vez.
5. **Os atalhos no Windows:** confira se o Ctrl+F e o Ctrl+H abrem o Apud e não a busca do navegador embutido.
6. **O PDF não mudou:** exporte o PDF de um trabalho seu de antes e compare: deve sair igual.
