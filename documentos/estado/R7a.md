# Estado da V2: R7a (a revisão final da escrita)

Modelo: **Opus 5.5**, como a parte pede. É a primeira das três partes da etapa 7, a revisão final. Rodou junto com a R7b (começar, organizar, as obras e o código comum), em outra sessão. Depois das duas vem a R7c, que junta tudo numa lista só.

## O que foi feito
- **Nenhuma linha de código mudou** (`src/`, `src-tauri/`, `modelos/`, `testes/` e o `package.json` estão como no `main` do PR #236).
- A escrita foi revista nos sete caminhos do prompt: a moldura, escrever, a Abertura com a tabela e as figuras, o modo foco com o Localizar, a Prévia, citar e configurar (com o Editor de modelo). Cada caminho foi feito de ponta a ponta no Chrome, controlado pelo Playwright, nos dois temas, a 1400 × 900 e a 1000 × 760 px, com e sem "Reduzir o movimento", e pelo teclado.
- **As ferramentas ficaram fora do projeto:** o axe-core (o conferidor de acessibilidade) e o `ts-prune` (o que acha código sem uso), numa pasta temporária. O `scripts/medir-areas-de-clique.mjs` rodou de novo.
- **A entrega:** `documentos/revisao-final/R7a-escrita.md`, com 38 problemas (1 alto, 12 médios, 25 baixos), as tarefas contadas de novo, onde esta revisão discorda da conferência das nove regras da R6n-2, as pendências do grupo "Etapa 7" que caem na escrita, o que funciona bem e o que não foi visto daqui. As 13 fotos citadas estão em `documentos/revisao-final/fotos/R7a/`, a 2×.

## Os cinco mais graves
1. A janelinha da citação com duas obras não cabe na tela: a 1000 × 760 px, o pé dela ("Remover citação", "Mais opções…", "OK") fica cortado (alto).
2. Enter num item vazio de lista leva o cursor ao começo do bloco de baixo, e a frase seguinte entra no título que vem depois (médio; é de propósito desde a R0c-6, e pede decisão do Francisco).
3. O Tab dentro do texto leva o foco para a lista de referências do fim do trabalho (médio).
4. "Ampliar" na Prévia mostra outra página, e não a do cursor (médio).
5. Escolher um item dos menus Exibir, Editar ou Arquivo deixa o foco no menu, e não no texto (médio).

## Decisões desta parte
- O peso segue o prompt: alto impede ou perde dados; médio atrapalha uma tarefa comum; baixo é acabamento. A janelinha cortada ficou como alta porque, a 1000 × 760 px, não há como chegar a "Mais opções…" nem a "Remover citação" por ela.
- O Enter da lista (E1) é de propósito (R0c-6), mas entrou como problema, porque a frase vai parar no título seguinte. A escolha fica com o Francisco.
- O aviso "O modelo mudou" que não aparece no navegador (G3) entrou como baixo, porque o motivo (o `StrictMode` do React) só existe no `npm run dev`. No programa, ele vai para o roteiro do Windows.
- A pendência 37f (as setas da banca) está velha: os botões já são os ícones `subir` e `descer`. Fica dito no relatório, e a R7c decide se fecha.
- `documentos/pendencias.md` **não mudou nesta parte**. O relatório diz, de cada pendência do grupo "Etapa 7" que cai na escrita, se incomoda ou se pode fechar. Quem mexe na lista é a R7c, que junta as duas revisões.

## A conferir no Windows (o roteiro do Francisco)
O que a prévia do navegador não mostra está em "O que não foi visto daqui", no fim do relatório: as letras do Windows; o Ctrl+F e o Ctrl+H no programa; o aviso "O modelo mudou" ao abrir um trabalho antigo; arrastar pela alça ⠿; os acentos com as teclas mortas; o tempo da Prévia num TCC; o NVDA; a data de entrega; a dica do mouse sem a dica amarela do Windows.

## Próxima
A R7c (Fable), quando a R7a e a R7b estiverem no `main`.
