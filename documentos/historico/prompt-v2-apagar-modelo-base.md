# Prompt: apagar um modelo que serve de base para outro (Opus)

Pedido do Francisco (02/12/2026, ao testar no Windows): "Acho péssimo não poder apagar um modelo personalizado porque criei outro modelo em cima dele."

## O problema
Hoje a galeria recusa apagar um modelo da pessoa quando outro modelo da pessoa vem dele: `quemDependeDe` (src/modelos/galeria.ts) acha os que têm `identificacao.herdaDe` ou `identificacao.citacoesDe` apontando para ele, e `LojaDeModelos.apagar` (src/telas/modelos-disponiveis.ts) lança `mensagemDeQuemDepende`. A janela mostra o erro em vermelho e deixa o botão "Apagar" à vista, o que confunde. Exemplo real: "Revista Psicologia Política" e "[APA] Revista Psicologia Política", que vem dele.

## A decisão do Francisco
**Apagar e deixar o outro independente.** Ao apagar o modelo de cima, o Apud copia para cada modelo que vem dele tudo o que herdava (as regras de `herdaDe` e as citações de `citacoesDe`), e o modelo de baixo continua funcionando igual, só sem "pai". Sem recusa e sem ordem obrigatória. Os trabalhos não são afetados (cada um leva a cópia do modelo).

## Por que Opus
Mexe no código central dos modelos: a resolução de `herdaDe` e `citacoesDe` (src/modelos), o arquivo `.apudmodelo` (versão 7) e o que "mandar o modelo" leva (`escreverArquivoParaMandar`). Errar aqui muda o PDF de quem usa o modelo.

## O que medir primeiro
- Como o modelo de baixo é resolvido hoje (`conferirModelosDaPessoa`, `ModeloResolvido`) e o que um modelo "solto" precisa ter escrito no arquivo para dar o mesmo `ModeloResolvido`.
- Cadeias (A vem de B, que vem de C): apagar o do meio e o do topo.
- O modelo de baixo que herda de um modelo **do Apud** (Em branco, ABNT, APA): esse não é apagável, e a regra continua valendo para ele.
- Se existe a função que já "achata" um modelo (olhar `escreverArquivoParaMandar` e `comEstiloImportado`).

## O que entregar
1. Uma operação "soltar do pai" (pura, com testes): `ModeloResolvido` do modelo de baixo igual antes e depois, em Typst e na lista de regras.
2. `LojaDeModelos.apagar` solta os de baixo, grava os de baixo, depois apaga o de cima. Se uma gravação falhar, nada é apagado.
3. A janela de apagar diz o que vai acontecer em linguagem simples, por exemplo: "O modelo “X” vem dele e passa a valer sozinho." Sem texto vermelho de recusa.
4. O gabarito do código (`npm run codigo`, 53 casos) igual, e um teste: apagar o pai e comparar o PDF do filho com o de antes.
5. Chrome real nos dois temas, 1400 e 1000 px, sem erros no console.

## Proposta de juntar (notas do Francisco de 03/12/2026, a confirmar com ele no começo da conversa)
Mexem no mesmo lugar (a galeria e o editor de modelo); detalhes em claude/v2-notas-do-francisco-02-12.md, "Notas novas do Francisco (03/12/2026)".
- **Um modelo da pessoa feito a partir do Em branco abre sem nada para editar.** O Em branco do Apud travado é de propósito (o Francisco concorda). O pedido: o modelo dele, criado com base no Em branco, mostra no editor de modelo **todos os valores padrão já preenchidos** (os do Em branco), e qualquer um pode ser mudado, como no Word; mudar grava a diferença no modelo dele. Medir primeiro por que hoje não dá (o editor só mostra o que o modelo muda? herda a trava do Em branco?). Vale também para modelos feitos a partir da ABNT e da APA, se o defeito for o mesmo.
- **Criar o modelo e ir direto ao editor de modelo** (hoje é criar e depois abrir para editar).

Regras de sempre: medir antes, explicar em linguagem simples, merge só depois do "sim" do Francisco e das verificações verdes.
