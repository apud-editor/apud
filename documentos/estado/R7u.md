# Estado da V2: R7u (cinco correções que não esperam a lista final)

Modelo: **Sonnet 5.5**. Roda ao mesmo tempo que a R7c (que só escreve documentos). Os cinco defeitos impedem uma tarefa, perdem o que foi escrito, citam a obra errada ou põem a frase no lugar errado, e atrapalhariam o roteiro do Francisco no Windows. O primeiro foi achado no Projeto, com o mouse; o segundo é o C1 da R7a; o quinto é o 2.1 da R7b. PDF, Word, Markdown e o formato do `.apud` não mudaram.

## O que mudou
1. **Clicar numa linha das listas do texto vale o mesmo que o Enter** ("@", ";", "/" e "#", também dentro da janela da nota).
   - **A causa** (a mesma nas quatro): a peça `Menu` fechava a lista antes de escolher, e o controle de cada lista (`ControleDoArroba`, `ControleDaBarra`, `ControleDaReferenciaCruzada`) esquece o comando de inserir ao fechar; o `confirmar` que vinha em seguida saía sem fazer nada. O Enter nunca teve o problema, porque escolhe antes de fechar.
   - **A correção:** o `Menu` ganhou `escolhaNoTexto`, que escolhe primeiro e fecha depois, sem mexer no foco (a lista nunca o tirou do texto). Ligado nas quatro listas (`ListaDoArroba` para o "@" e o ";", `MenuDeBlocos` para a "/", `MenuDaReferenciaCruzada` para o "#").
2. **A janelinha nunca passa do espaço da tela.** A `Janelinha` ganhou o `pe`: fica parado embaixo, fora do miolo que rola, e o título também fica parado. A janelinha da citação põe nele "Escrever à mão…", "Remover citação", "Mais opções…" e "OK". O `useFlutuar` ganhou `acimaDe` e a janelinha usa a barra de estado (`.md-estado`): ela não passa de cima da barra (antes, a 1400 × 900 px, o "OK" ficava embaixo dela). Os botões e o Esc não mudaram.
3. **A janela "Nova obra" (e "Editar obra") da Biblioteca guarda o rascunho.** Esc ou ✕ com algo escrito: a janela fecha, o aviso "Obra não salva" traz "Continuar", que a reabre como estava. "Nova obra" também volta com o rascunho e ganha "Limpar" (esvazia a janela e descarta). "Cancelar" descarta. Sem nada escrito, fecha sem aviso. "Editar obra" tem um rascunho por obra e só conta se algo mudou. Salvar apaga o rascunho. Ele mora na memória (`src/telas/obras/rascunho-da-obra.ts`), nunca em arquivo; o formulário (`FormularioDeReferencia`) ganhou `retomado` e `aoMudarFormulario`.
4. **A ordem da lista do "@" com busca:** (a) o sobrenome de autor, ou o nome da entidade, que começa pelo digitado; (b) uma palavra do título que começa assim; (c) o resto. Com várias palavras, vale a melhor colocação. Dentro de cada grupo, as mais citadas primeiro e o empate na ordem da gaveta. Sem busca, nada muda. Vale para as obras do trabalho e para as da biblioteca (cada uma no seu grupo) e para quem mais usa `obrasDoArroba` (a "Fonte da obra" e a janelinha da obra no bloco). A gaveta e a Biblioteca não mudam. A conta das palavras da busca foi para `palavrasDaBusca` (`src/referencias/lista.ts`), que `buscarReferencias` também usa.
5. **Num trabalho criado agora, o cursor vai para onde se escreve:** o primeiro parágrafo vazio do corpo; sem parágrafo vazio (um `.docx` com texto), o começo do primeiro parágrafo de texto. Abrir um trabalho que já existia continua no começo. `Painel` passa `novo = true` ao criar (e ao importar); `TelaDoTrabalho` passa `criadoAgora` ao `Editor`; a conta é `ondeEscreverNoTrabalhoNovo` (`src/editor/onde-escrever.ts`). A seleção do nome do trabalho que o `novo` fazia (código que nunca rodava, porque `novo` era sempre falso) saiu.

## O que a sessão decidiu sozinha
- **A coluna Referências também perde o que foi escrito** ao fechar a coluna (conferido no Chrome). Aplicar a mesma regra pede ligar o guardador à `Gaveta` e fazer o "Continuar" reabrir a coluna: é maior que o pedido, e foi para as pendências (item 43a).
- "Limpar" aparece sempre que a janela "Nova obra" tem algo escrito, e não só quando ela abriu com um rascunho.
- Um sobrenome composto ("de Souza", "Silva Neto") conta pelas palavras dele para o grupo (a).
- O rascunho volta com os dados, mas sem a faixa "de onde vieram" de uma obra achada pela busca (pendência 43b).

## Os testes
Todos escritos antes da correção e vistos falhar (menos os da janela da obra, de uma tela que ainda não existia): `listas-no-texto-com-o-mouse.test.tsx` (clica na linha, não chama `confirmar`, em cada uma das quatro listas e em "Nova obra"), `ordem-do-arroba.test.ts`, três em `foco-ao-abrir.test.tsx`, três em `Janelinha.test.tsx` (o pé fora do miolo, sem pé, e a barra de estado) e `rascunho-da-obra.test.tsx` (sete). Chrome: claro e escuro, a 1000 e a 1400 px, sem erro no console; os cliques com o mouse de verdade no "@", na "/" e dentro da nota; a janelinha da citação com duas obras no alto, no meio e no pé da tela; o artigo novo com a primeira frase embaixo de "Introdução". Fotos a 2× em `/mnt/project-files/R7u-fotos/`.

## A conferir no Windows
1. Escrever "@", clicar numa obra com o mouse; escrever "/tab" e clicar em "Tabela".
2. Clicar numa citação com duas obras, perto do pé da tela: os botões aparecem todos.
3. Biblioteca › "Nova obra", escrever um título, apertar Esc e clicar em "Continuar".
4. Escrever "@" e o começo de um sobrenome: a obra certa vem marcada.
5. Criar um artigo e escrever direto: a frase entra embaixo de "Introdução".
