# Apud v2: paridade entre as normas (decisão do Francisco, 29/11/2026)

**PR #55, merge feito em 29/11/2026 (Opus; 1253 testes; código Typst dos 21 casos do gabarito igual).** Este documento é a decisão 24 da v2. Ainda não foi copiado para claude/v2-decisoes.md: faça isso na próxima vez que aquele documento for reescrito (ao fim da 3i).

## A regra (palavras do Francisco)
1. **Perfis são presets, não versões fechadas.** ABNT, APA e os modelos que a pessoa vai criar (etapa 4) são configurações iniciais sobre a mesma base do editor. O sistema fica desacoplado, com o máximo de personalização em qualquer modelo.
2. **Paridade total de recursos.** Tudo o que dá para fazer, inserir ou editar numa norma dá também, do mesmo jeito, em qualquer outra.
3. **Template, não limitador.** A norma agiliza a formatação padrão, mas nunca bloqueia, esconde ou engessa uma ferramenta.

**Um caso que escapou, corrigido na R22b (26/12/2026):** na APA, a letra e o tamanho eram uma escolha só, e trocar a letra mudava o tamanho sozinho. Agora são duas em qualquer norma, e as combinações que a APA cita são só informação: mudar uma opção nunca muda outra que a pessoa não tocou.

## Como ficou
- **"existe: sim/não"** de cada elemento da Abertura passou a dizer só **o que a norma pede**, ou seja, o que vem num trabalho novo (`pedidoNoModelo`, antes `existeNoModelo`, em src/conversor/abertura.ts). Ele deixou de ser um portão:
  - qualquer elemento entra pelo "+ Adicionar à abertura", em qualquer norma;
  - tudo o que está na Abertura sai no PDF;
  - onde a norma não define a forma, vale a do Em branco.
- **Nota discreta**, cinza e em itálico, no bloco que a norma não pede: "A APA não pede capa: sai no PDF do mesmo jeito." (`notaDaNorma`; `quemPede` escreve "O modelo X" para modelos de faculdade ou da pessoa). No "+ Adicionar à abertura" o que a norma não pede (`naoPedido`) fica embaixo, sob o título de grupo "A APA não pede" ("A ABNT não pede"; "O modelo não pede" em qualquer outro modelo, sem o nome dele); desde a R11c não é mais uma etiqueta em cada linha. A etiqueta do cartão da Abertura segue o mesmo nome curto (`quemPedeCurto`). O bloco não fica mais apagado.
- **Título curto e nota do autor em qualquer norma:**
  - a linha do cabeçalho aparece em toda página de título (na ABNT, fina, como desligada);
  - Configurações › Dados mostra os dois campos sempre e diz por que não saem (`porqueOTituloCurtoNaoSai`);
  - a nota do autor sai quando qualquer folha tem a peça.
- **Todas as peças em todas as folhas:**
  - `camposDaFolha` devolve as 13 peças nas três folhas;
  - a página de título aceita no modelo também instituição, curso, cidade, ano e as demais;
  - os elementos das peças já existiam nos dois grupos.
- **Janela ao trocar de norma** (src/telas/troca-de-norma.ts e TrocaDeNorma.tsx):
  - lista o que a nova norma não pede, marcado para tirar (o texto fica guardado e volta com "Adicionar à abertura");
  - lista o que ela põe num trabalho novo daquele tipo, marcado para pôr (pela conta de `aberturaPadrao`);
  - "Deixar como está" e Esc não mudam nada;
  - capa ou folha de rosto **arrumada** e ficha **posta** começam desmarcadas, com aviso, porque "Tirar da abertura" só guarda texto (achado no teste do Chrome: a logo da capa se perdia).
- **Trabalhos antigos:** um bloco que ficava escondido (a capa de um TCC trocado para APA) passa a sair no PDF, com a nota.

## Escolhas do Francisco (29/11/2026, todas as recomendadas)
- Ao trocar de norma: perguntar na hora.
- Elemento que a norma não pede: nota discreta.
- Trabalhos antigos: passam a sair no PDF.
- Peças: todas em todas as folhas.

## Decisões do Claude (contadas no PR #55)
- A janela da troca também oferece **pôr** o que a nova norma usa de início.
- **Testes:** o documento de prova e o trabalho de teste têm na Abertura elementos das duas normas. Cada caso do gabarito fica só com o que a sua norma pede (`comoNaNorma` em scripts/prova-lib.ts; `codigo()` tem a opção `tudoDaAbertura`).
- **O "Trabalho de teste do Apud.apud"** (TCC em ABNT) não leva mais a página de título; ao trocar para APA, a janela oferece pô-la. Mandado ao Francisco em 29/11/2026.
- **Ficam como estão:** as Escolhas do autor das citações, que são do motor de citações de cada norma e viram peças na etapa 5.
- **Efeito do preset da APA:** uma capa na APA leva o número da página, porque a APA numera desde a primeira folha. Dá para mudar no painel.

## Proteção
`src/conversor/paridade.test.ts` passa por **todos os modelos** (Em branco, ABNT, APA, o exemplo da universidade e um "modelo da pessoa" que herda da APA e não pede nada). Para cada um, confere que:
- o "+ Adicionar à abertura" oferece todos os elementos;
- o PDF com tudo na Abertura monta, e tirar qualquer elemento muda o código;
- a nota só aparece no que não é pedido;
- as três folhas oferecem todas as peças, com forma.

**Daqui em diante:** nenhuma parte nova pode esconder ou bloquear uma ferramenta pela norma. A norma só muda valores iniciais. Um modelo novo (etapa 4) entra automaticamente nesse teste.

## A testar no Windows (Francisco)
1. Trocar um trabalho de ABNT para APA pelo menu Modelo e testar "Deixar como está" e "Aplicar". Depois, voltar para ABNT e ver a dedicatória voltar com o texto.
2. Num artigo APA, pôr uma capa e conferir na Prévia e no PDF exportado.
3. Abrir o trabalho de teste novo em ABNT: o PDF sai como antes.
