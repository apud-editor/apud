# A tela de abertura, no lugar da barra de baixo

Modelo: **Opus**. Feita em 25/12/2026, a pedido do Francisco ("queria uma solução pra sumir com essa barra de baixo"). Nenhum formato de arquivo muda, e o motor do texto não foi tocado.

## O que mudou
1. **A barra de baixo saiu** de Trabalhos, Modelos, Biblioteca e Anotações. O conteúdo vai até o pé da janela, e o cartão de Selecionar desceu junto.
2. **A tela de abertura** (`src/telas/TelaDeAbertura.tsx`): ao abrir o programa, o logo se abre no meio e o crédito do citeproc-js fica embaixo, por 3 s. O programa carrega por baixo.
3. **"Sobre o Apud Editor"**, com a atualização, abre pelas Preferências e pelo menu Ajuda, como já abria.
4. **A prova no Windows** (`scripts/prova-das-anotacoes.mjs`) confere, com o programa montado, que a tela de abertura aparece com o crédito inteiro, fica uns 3 s e sai; as duas provas esperam ela sair antes de clicar.

## O que a licença pede
O citeproc-js entra pela CPAL-1.0 (`src/licencas/citeproc-js-CPAL-1.0.txt`). A seção 14 pede o crédito cada vez que o programa abre, em destaque, "por tempo bastante para dar notícia razoável" de quem é o autor, e aceita uma tela de abertura. O Exhibit B diz o texto e estende a obrigação a programas que só usam o citeproc-js. Ela não pede que o crédito fique sempre à vista. Só a janela "Sobre" não bastaria. A licença do Apud (MIT) não pede nada na tela.

## Decidido
- **Pelo Francisco:** a tela de abertura com o logo, e não uma etiqueta que some; com uma animação, para não parecer espera longa: a "Abertura do logo" do sistema de design (as linhas, o mel, a gota que vira a abelha e as letras, uns 2 s), no lugar da montada na primeira versão desta parte.
- **Pelo Claude:** 3 s no total, com o logo pronto e parado no último segundo; não se pula com clique nem tecla, por causa da licença; com "Reduzir o movimento", o logo aparece pronto e o tempo é o mesmo. Os botões da janela ficam por cima, e a tela arrasta a janela.

## Conferido
Num Chrome, claro e escuro, a 1279 × 752, e com movimento reduzido a 1000 px: 3,2 s com a saída, sem erros no console. Testes: `src/telas/tela-de-abertura.test.tsx`.
