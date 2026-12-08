# Estado da V2: o "como no texto" no recuo dos parágrafos seguintes (entre a 3n-2b e a 3n-2c)

Modelo: **Opus** (a conversa já estava nele; pelo tamanho, o **Sonnet** bastaria: duas linhas de código e os testes).

Uma correção pequena, achada na 3n-2c (o Painel passou a mostrar a lista da medida nessa linha mesmo com "como no texto"), feita num PR próprio.

## O problema
A regra **Citação longa › recuo dos parágrafos seguintes** (3m-1) aceita "uma medida em cm, “nenhum” ou “como no texto”" (o tipo `recuo()`, src/modelos/valores.ts). Com "como no texto", o PDF não saía:

> o modelo … não dá valor a “recuo dos parágrafos seguintes” em citacaoLonga

e o Word também não ("o recuo dos parágrafos seguintes da citação longa precisa ser em cm"). Na janelinha da citação, nenhuma opção da linha acendia.

**A causa:** o "como no texto" é resolvido em dois lugares, `valorEfetivo` (src/modelos/herdar.ts) e `valorNoBloco` (src/modelos/excecoes.ts, para o "só esta"). Os dois procuravam no Texto **a mesma regra**. Para o "recuo da primeira linha" (do Parágrafo, do Resumo, das Palavras-chave) isso está certo, mas o Texto não tem "recuo dos parágrafos seguintes": a resposta era vazia.

## O que mudou
- **`propriedadeNoTexto`** (src/modelos/herdar.ts): diz qual regra do Texto um "como no texto" segue. Em geral é a mesma; o recuo dos parágrafos seguintes segue o **recuo da primeira linha** do Texto. É o que a nota da regra diz (src/modelos/elementos.ts: "do segundo em diante, a primeira linha entra este tanto a mais") e o que os modelos mostram (ABNT: Texto 1,25 cm; APA: Texto 1,27 cm, igual ao recuo dos seguintes).
- `valorEfetivo` e `valorNoBloco` usam `propriedadeNoTexto`. O conversor para o Typst, o Word (`paragrafosDaCitacaoNoWord`, src/conversor/fluidez.ts) e a janelinha passam a receber a medida pronta, sem mudar nada neles.

**O código Typst dos modelos prontos é o mesmo:** nenhum modelo usa "como no texto" nessa regra. `npm run codigo` ficou "igual" nos 81 casos.

## Os testes (falham sem a correção)
- **src/modelos/excecoes.test.ts:** na ABNT com a escolha do trabalho "como no texto", o valor é 1,25 cm; no "só esta", 1,25 cm na ABNT (vindo "deste bloco") e 1,27 cm na APA.
- **src/conversor/fluidez.test.ts:** o caso do pedido (`montarNoModeloDaPessoa` com a regra "como no texto" na ABNT) não quebra; o código Typst da lei sai com `first-line-indent: (amount: 1.25cm, all: false)` na ABNT e 1.27cm no "só esta" da APA; no Word, os parágrafos saem com 0, 1,25 e 1,25 cm.

## Conferido
- `npm run conferir-tudo` verde.
- **Nenhuma tela mudou no código.** A janelinha da citação (com 2 ou mais parágrafos) agora acende a opção da medida do Texto quando a regra está em "como no texto" (na ABNT, "1,25 cm").

## Como o Francisco confere
1. Num trabalho na ABNT, escrever uma citação longa com dois parágrafos (Shift+Enter dentro dela).
2. No Painel, em Citação longa, pôr **Recuo dos parágrafos seguintes** em "como no texto".
3. **Na Prévia e no PDF:** o primeiro parágrafo da citação sem recuo e o segundo com a primeira linha 1,25 cm para dentro (o recuo do Texto). Antes, o PDF não saía.
4. **No Word (.docx):** o mesmo recuo no segundo parágrafo.
5. Mudar o recuo da primeira linha do Texto (por exemplo, para 2 cm): o segundo parágrafo da citação acompanha.
