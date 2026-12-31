# R27-uso, os defeitos de uso da revisão

Modelo: **Opus**. Feita em 31/12/2026, etapa 27. Corrige os cinco defeitos de uso que a revisão no computador do Francisco achou (os do Word são das partes R27g em diante). Nenhum formato de arquivo muda; o PDF, o Word e o Markdown não mudam.

## O que mudou
1. **A lista do "@" perto do pé da tela** (D8) escolhia o lado ainda vazia, abria para baixo e não tinha lugar para as obras. Agora espera as obras (`ControleDoArroba.abrir`, `src/editor/arroba.ts`), como a do "#" faz desde a R23. Vale também para a lista do ";".
2. **A "/" aceita espaço** (D10): "/lista de ref" e Enter põem a lista de referências, como o aviso manda. Com espaço, a lista só continua se algum nome começa assim (`nomeComEspaco`, `src/editor/blocos.ts`); senão fecha, e o que se escreveu é texto, como antes.
3. **Uma lista aberta pelo mouse dentro de uma janela** (D14): o teclado vai para o campo. O Esc fecha só a lista, e a seta anda nela. O mesmo defeito estava na lista dos assuntos em janela estreita, nas linhas do Editor de modelo e na setinha de todo campo com lista (`CampoComLista`), e foi corrigido junto.
4. **"Modelo mudou" no cartão** (D13) tomava o lugar da pasta, que ficava com largura 0. Foi para o alto da prévia, à direita, e "Não abre" também.
5. **O Enter na reação química** (D7): na frase, fecha a fórmula, como o de uma medida, e o que se digita depois é do texto.

## Decidido sem o Francisco
- **O lugar de "Modelo mudou":** no pé do cartão não cabem a pasta, a marca e a data. Embaixo da prévia, a marca cobriria o título de uma capa; no alto à direita, cobre no máximo o número da página e a ponta de um título centralizado. Na vista em lista nada mudou.
- **A equação em linha própria:** ali o Enter da reação continua voltando à fórmula, porque nela o Enter seguinte faz uma linha nova. A reação pela metade também não fecha: a fórmula fica à vista, com o que falta.

## O que foi conferido
- Cada conserto tem teste que falha sem ele.
- **Num Chrome de verdade,** nos dois temas, com o programa montado e a tela do tamanho da do Francisco (1280 × 752): a lista do "@" a 90, 130, 220 e 420 px do pé (antes, a 130 px, cabia meia obra; agora a lista abre para cima com as seis); "/lista de ref"; a reação seguida de texto; o Esc e a seta nas Configurações; os cartões com pasta. Nenhum erro na página.

## A revisão de fora
Um segundo Claude, que não viu o trabalho, não achou nada grave. Um ponto foi corrigido, com teste: "/de " e "/em " seguiam com a lista aberta, por causa de palavras do meio dos nomes. Fica assim: depois de "/tabela " ou "/nota ", com um espaço só, a lista continua aberta, porque há nomes que começam desse jeito, e o Enter escolhe a linha marcada (o Ctrl+Z desfaz).

## A conferir pelo Francisco
Nada obrigatório. O lugar novo de "Modelo mudou" é gosto: dizer se incomoda.
