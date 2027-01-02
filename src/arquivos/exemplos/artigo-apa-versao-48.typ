// Gerado pelo Apud com o modelo APA 7, revisão 36.
#set document(title: "Trabalho de teste do Apud")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
#set page(
  paper: "a4",
  margin: (left: 2.54cm, top: 2.54cm, right: 2.54cm, bottom: 2.54cm),
  foreground: context { if query(<apud-sem-numero>).all(x => x.location().page() != here().page()) { { place(top + right, dx: -2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))); place(top + left, dx: 2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline")[#upper[Acolhimento em saúde mental]]) } } },
)
#set text(font: ("Times New Roman", "Liberation Serif"), size: 12pt, lang: "en", top-edge: 0.8em, bottom-edge: -0.35em, hyphenate: false, overhang: false)
#set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 1.27cm, all: true))
#let destaque-do-titulo(n, x) = {
  if n == 1 { strong(x) }
  else if n == 2 { strong(x) }
  else if n == 3 { emph(strong(x)) }
  else if n == 4 { strong(x) }
  else if n == 5 { emph(strong(x)) }
  else { x }
}
#let posicao-do-titulo(n, x) = {
  if n == 1 { align(center, x) }
  else if n == 2 { x }
  else if n == 3 { x }
  else if n == 4 { pad(left: 1.27cm, x) }
  else if n == 5 { pad(left: 1.27cm, x) }
  else { x }
}
#show heading: it => {
  set par(justify: false, first-line-indent: 0pt)
  let d(x) = destaque-do-titulo(it.level, x)
  let corpo = if it.numbering == none { d(it.body) } else if it.level in (1,) { d(counter(heading).display(it.numbering)); h(0.25em); d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 1.15em + 0 * 2.3em, below: 1.15em + 0 * 2.3em, sticky: true, posicao-do-titulo(it.level, corpo))
}
#show heading: set text(size: 12pt, weight: "regular")
#set footnote.entry(separator: box(height: 0.5em, line(length: 5cm, stroke: 0.5pt)), clearance: 1.8em, gap: 0em, indent: 0pt)
#let apud-notas = ("apud-nota-1": (tamanho: 8pt, entre: 0em),)
#show footnote.entry: it => {
  let n = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))
  let propria = if it.note.has("label") { apud-notas.at(str(it.note.label), default: none) } else { none }
  let entre = if propria == none { 0em } else { propria.entre }
  set text(size: if propria == none { 10pt } else { propria.tamanho })
  set par(justify: false, leading: entre, spacing: entre, first-line-indent: 0pt)
  [#super(n) #it.note.body]
}
#let apud-cabe(corpo, largura) = measure(width: largura + 0.01pt, corpo).width <= largura + 0.005pt
#let apud-letras(it) = it.text.clusters().join(h(0.001pt))
#let apud-partida(nivel, largura, minima, corpo) = {
  set text(hyphenate: true)
  // As caixas são os pedaços de um endereço: o hífen pareceria dele.
  show box: set text(hyphenate: false)
  // O Typst só parte em sílabas o que é todo de letras: um espaço invisível, que não deixa a linha quebrar, separa a chamada da nota.
  show super: it => text(size: 0.1pt, "\u{a0}") + it
  let palavra = regex("\S{" + str(minima) + ",}")
  if nivel == 1 { corpo } else if nivel == 2 {
    show palavra: it => context if apud-cabe(it, largura) { it } else { apud-letras(it) }
    corpo
  } else {
    show palavra: apud-letras
    corpo
  }
}
#let apud-colunas(colunas, largura, recuo, respiro, cabecalho, celulas, escolhidas: false) = {
  let n = colunas.len()
  let soma(larguras) = larguras.sum(default: 0pt)
  let da-celula(larguras, c) = soma(larguras.slice(c.x, c.x + c.colunas)) - recuo
  // As mais largas primeiro: as outras da coluna quase sempre cabem na medida delas, sem medir de novo.
  let celulas = celulas.map(c => c + (natural: measure(c.corpo).width)).sorted(key: c => (c.colunas, -c.natural))
  let cabe(c, lugar) = c.natural <= lugar + 0.005pt or apud-cabe(c.corpo, lugar)
  // Quanto a palavra mais larga da célula entra nos respiros, à esquerda e à direita; 'none': ela passa da coluna.
  let sobras(c, lugar) = {
    if lugar > 0pt and cabe(c, lugar) { return (0pt, 0pt) }
    let (de, ate) = (lugar, lugar + recuo / 2 / calc.max(..c.lados))
    if lugar <= 0pt or not cabe(c, ate) { return none }
    while ate - de > 0.3pt {
      let meio = (de + ate) / 2
      if cabe(c, meio) { ate = meio } else { de = meio }
    }
    c.lados.map(lado => (ate - lugar) * lado)
  }
  // As células que passam da coluna delas, e as que se encostam nas vizinhas.
  let apertadas(larguras) = {
    let medidas = ()
    for c in celulas {
      medidas.push(c + (sobras: sobras(c, da-celula(larguras, c))))
      // Para as larguras automáticas, uma basta: todas as colunas se refazem.
      if not escolhidas and medidas.last().sobras == none { return medidas }
    }
    medidas.filter(c => c.sobras != (0pt, 0pt) and (
      c.sobras == none
        or medidas.any(v => v.sobras != none and v.y < c.y + c.linhas and c.y < v.y + v.linhas and (
          (v.x == c.x + c.colunas and c.sobras.at(1) + v.sobras.at(0) > 0.75 * recuo)
            or (c.x == v.x + v.colunas and v.sobras.at(1) + c.sobras.at(0) > 0.75 * recuo)))))
  }
  let atuais = (0pt,) * n
  let autos = range(n).filter(k => colunas.at(k) == auto)
  for k in autos {
    for c in celulas {
      if autos.filter(a => a >= c.x and a < c.x + c.colunas).at(-1, default: none) != k { continue }
      let falta = (if c.natural <= largura - recuo { c.natural } else { measure(width: largura - recuo, c.corpo).width }) - da-celula(atuais, c)
      if falta > 0pt { atuais.at(k) += falta }
    }
  }
  if soma(atuais) > largura {
    let (resto, grandes, igual) = (largura, autos, 0pt)
    while grandes.len() > 0 {
      igual = resto / grandes.len()
      let menores = grandes.filter(k => atuais.at(k) <= igual)
      if menores.len() == 0 { break }
      resto -= soma(menores.map(k => atuais.at(k)))
      grandes = grandes.filter(k => atuais.at(k) > igual)
    }
    for k in grandes { atuais.at(k) = igual }
  } else if autos.len() == n and celulas.all(c => c.natural <= largura - recuo) { return (colunas, (:), true) }
  let fracoes = colunas.map(c => if type(c) == fraction { c / 1fr } else { 0 })
  let resto = largura - soma(atuais) - soma(colunas.filter(c => type(c) == length))
  for k in range(n) {
    if type(colunas.at(k)) == length { atuais.at(k) = colunas.at(k) }
    if fracoes.at(k) > 0 { atuais.at(k) = calc.max(0pt, resto) * fracoes.at(k) / fracoes.sum() }
  }
  let erradas = apertadas(atuais)
  if erradas.len() == 0 { return (colunas, (:), true) }
  let por-coluna(precisa) = {
    let larguras = (0pt,) * n
    for c in celulas {
      let falta = precisa(c, da-celula(larguras, c)) - da-celula(larguras, c)
      if falta > 0pt { for k in range(c.x, c.x + c.colunas) { larguras.at(k) += falta / c.colunas } }
    }
    larguras
  }
  let menor(vestir) = (c, tem) => {
    if c.inteira or c.natural <= tem { return c.natural }
    if tem >= 0pt and apud-cabe(vestir(tem, c), tem) { return tem }
    let (de, ate) = (calc.max(0pt, tem), c.natural)
    while ate - de > 0.3pt {
      let meio = (de + ate) / 2
      if apud-cabe(vestir(meio, c), meio) { ate = meio } else { de = meio }
    }
    ate
  }
  if not escolhidas {
    let naturais = por-coluna((c, _) => c.natural)
    let palavras = por-coluna(menor((_, c) => c.corpo))
    if soma(naturais) <= largura {
      atuais = naturais.map(l => l + (largura - soma(naturais)) / n)
    } else if soma(palavras) <= largura {
      let parte = (largura - soma(palavras)) / (soma(naturais) - soma(palavras))
      atuais = range(n).map(k => palavras.at(k) + (naturais.at(k) - palavras.at(k)) * parte)
    } else {
      // As maiores colunas descem juntas até caber; nenhuma fica menor do que a maior sílaba dela, se der.
      let nivelar(minimas, maximas) = {
        let em(teto) = range(n).map(k => calc.max(minimas.at(k), calc.min(teto, maximas.at(k))))
        let (de, ate) = (0pt, largura)
        while ate - de > 0.01pt {
          let meio = (de + ate) / 2
          if soma(em(meio)) <= largura { de = meio } else { ate = meio }
        }
        em(de)
      }
      let silabas = por-coluna(menor((lugar, c) => apud-partida(1, lugar, c.minima, c.corpo)))
      atuais = if soma(silabas) <= largura { nivelar(silabas, palavras) } else { nivelar((0pt,) * n, silabas) }
    }
  }
  let partidas = (:)
  for c in if escolhidas { erradas } else { celulas } {
    let lugar = da-celula(atuais, c)
    if lugar <= 0pt or cabe(c, lugar) { continue }
    let nivel = range(1, 4).find(nivel => apud-cabe(apud-partida(nivel, lugar, c.minima, c.corpo), lugar))
    partidas.insert(str(c.y) + "," + str(c.x), (if nivel == none { 2 } else { nivel }, lugar, c.minima))
  }
  // Um cabeçalho que ficou alto demais não se repete em cada página: sobraria pouco lugar para as linhas, e o Typst pode parar com erro.
  let altura = range(cabecalho).map(y => calc.max(0pt, ..celulas.filter(c => c.y == y and c.linhas == 1).map(c => {
    let lugar = da-celula(atuais, c)
    let partida = partidas.at(str(c.y) + "," + str(c.x), default: none)
    measure(width: calc.max(0pt, lugar), if partida == none { c.corpo } else { apud-partida(..partida, c.corpo) }).height
  })) + 2 * respiro).sum(default: 0pt)
  (if escolhidas { colunas } else { atuais }, partidas, altura <= 0.35 * page.height)
}
#let apud-tabela(partidas, primeira, tabela) = if partidas.len() == 0 { tabela } else {
  show table.cell: it => {
    let partida = partidas.at(str(it.y - primeira) + "," + str(it.x), default: none)
    if partida == none { it } else { apud-partida(..partida, it) }
  }
  tabela
}
#let alinea(recuo, marcador, corpo) = block(above: 1.15em, below: 1.15em, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {
  set par(first-line-indent: 0pt)
  corpo
})))

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto), stack(v(3 * 2.3em), align(center)[#strong[Trabalho de teste do Apud] \
Versão para a banca], v(1 * 2.3em + 1.15em), align(center)[Ana Beatriz Souza]), [], align(center)[Curso de Psicologia\, Universidade do Vale do Itajaí \
Centro de Atenção Psicossocial \(CAPS II\) de Itajaí], [], {
  align(center)[#strong[Author note]]
  set par(first-line-indent: (amount: 1.27cm, all: true), justify: false)
  set align(left)
  [Ana Beatriz Souza https\:\/\/orcid\.org\/0000\-0000\-0000\-0000 \(fictício\)]
  parbreak()
  [Não há conflitos de interesse\. Agradeço à equipe do CAPS pela acolhida\.]
  parbreak()
  [Correspondência sobre este trabalho\: Ana Beatriz Souza\, Universidade do Vale do Itajaí\, ana\.souza\@exemplo\.com\.]
})
})
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[Resumo])
#{
  set text(lang: "pt", region: "BR")
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
  [Este trabalho relata a experiência de estágio em um serviço de saúde mental\, com foco no acolhimento das pessoas que chegam ao serviço\. Descreve as atividades de escuta inicial e de encaminhamento e discute o acolhimento como prática clínica\, a partir da literatura da #emph[reforma psiquiátrica] brasileira\. Conclui que o acolhimento é o primeiro momento do cuidado e pede escuta qualificada de toda a equipe\.]
  parbreak()
  set par(first-line-indent: (amount: 1.27cm, all: true))
  [#emph[Palavras\-chave\:] acolhimento\, saúde mental\, estágio\, Psicologia]
}

#align(center, block(below: 2.3em)[#strong[Apud test work\: welcoming in mental health in an internship report]])
#align(center, heading(level: 1, numbering: none, outlined: false)[Abstract])
#{
  set text(lang: "en")
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
  [This paper reports an internship experience in a mental health service\, focusing on how people are welcomed when they arrive\. It describes the initial listening and referral activities and discusses welcoming as a clinical practice\, based on the literature of the Brazilian psychiatric reform\. It concludes that welcoming is the first moment of care and requires qualified listening from the whole team\.]
  parbreak()
  set par(first-line-indent: (amount: 1.27cm, all: true))
  [#emph[Keywords\:] welcoming\, mental health\, internship\, Psychology]
}
#pagebreak()

#metadata("texto") <apud-texto>
#heading(level: 1, numbering: none)[Apresentação]

#text(lang: "fr")[le soin] e #text(lang: "pt", region: "BR")[a nota]#footnote[#text(lang: "en")[#emph[care]]]Este trabalho#metadata(none)<apud-termo-0-0> existe para testar o Apud\. Cada parte usa um elemento diferente do programa\: títulos de cinco níveis\, listas\, notas de rodapé\, figuras\, quadros\, gráficos\, tabelas\, citações de todos os jeitos e a lista de referências\. O texto conta uma experiência de estágio em saúde mental\, com obras fictícias\.

#block(width: 100%, below: 1.15em, pad(left: 50%, {
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: 0pt)
  [A clínica começa pela escuta\.

#align(right)[Autora Fictícia]]
}))

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 6pt, width: 100%)[
#[
#set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 1.27cm, all: true))
#set align(center)
Este parágrafo está #strong[centralizado só aqui]\, como uma exceção “só este”\: os outros parágrafos seguem o alinhamento do modelo\.
]

]

#[
#show heading: set text(size: 14pt)
#heading(level: 1, numbering: (..n) => "1")[Introdução]
]

O acolhimento é a primeira forma de cuidado oferecida a quem chega a um serviço de saúde mental #metadata("apud-obra")\(J\. P\. Silva\, 2019\, p\. 15\)\. Segundo #metadata("apud-obra")Lima et al\. \(2018\)\, ele começa antes da primeira consulta\. A Lei da Reforma Psiquiátrica redirecionou o modelo assistencial para serviços abertos #metadata("apud-obra")\(Lei nº 10\.216\, 2001\)\. A ideia de cuidado em liberdade também aparece em textos de formação \(Silva\, 2019\)\, e Lima\, Costa e Reis \(2018\) chamam a atenção para a atenção básica\.

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: (amount: 1.27cm, all: false), leading: 1.15em, spacing: 1.15em)
Art\. 2º Nos atendimentos em saúde mental\, de qualquer natureza\, a pessoa e seus familiares ou responsáveis serão formalmente cientificados dos direitos enumerados no parágrafo único deste artigo\.

Parágrafo único\. São direitos da pessoa portadora de transtorno mental\:

I \- ter acesso ao melhor tratamento do sistema de saúde\, consentâneo às suas necessidades\. #metadata("apud-obra")\(Lei nº 10\.216\, 2001\, art\. 2\)
])

Neste trabalho\, palavras em #emph[itálico] marcam termos estrangeiros\, como #emph[setting]\, e o #strong[negrito] marca o que é mais importante\. Fórmulas simples usam o sobrescrito\, como m#super[2] ou o 1#super[o] atendimento\.#footnote[As atividades descritas foram #strong[autorizadas] pela coordenação do serviço \(o #emph[caps] da 2#super[a] região\) e pelo supervisor de estágio\. Ver #metadata("apud-obra")\(J\. P\. Silva\, 2019\, p\. 8\)\.]

#heading(level: 2, numbering: (..n) => "1.1")[Objetivos]

O trabalho tem três objetivos\, nesta ordem\:

#alinea(1.27cm, [1\.], [descrever o serviço e as atividades do estágio\;])
#alinea(1.27cm, [2\.], [discutir o acolhimento como prática clínica\;

Inclui a escuta inicial e o encaminhamento para a rede\.])
#alinea(1.27cm, [3\.], [apontar os desafios da articulação com a rede\.])

#[
#show heading: it => {
  set par(justify: false, first-line-indent: 0pt)
  let d(x) = strong(x)
  let corpo = if it.numbering == none { d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 1.15em + 0 * 2.3em, below: 1.15em + 0 * 2.3em, sticky: true, corpo)
}
#heading(level: 2, numbering: none)[Justificativa]
]

O relato está dividido em partes que não dependem da ordem de leitura\:

#alinea(2cm, [•], [a descrição do serviço\;])
#alinea(2cm, [•], [a discussão sobre o acolhimento\, que se divide em\:])
#alinea(2cm + 1 * 1.27cm, [\-], [escuta inicial\;])
#alinea(2cm + 1 * 1.27cm, [\-], [encaminhamento\;])
#alinea(2cm, [•], [as considerações finais\.])

#heading(level: 1, numbering: none)[Referencial teórico]

#heading(level: 2, numbering: none)[A reforma psiquiátrica]

A rede de atenção psicossocial depende da articulação entre serviços #metadata("apud-obra")\(Costa\, 2021\, p\. 12\)\. O conceito de pulsão já aparecia nos primeiros textos metapsicológicos #metadata("apud-obra")\(Freud\, 1915\, as cited in Costa\, 2021\, p\. 12\)\. A diferença entre psicopatologia e psicoterapia também é discutida por autores com o mesmo sobrenome #metadata("apud-obra")#metadata("apud-obra")\(J\. Silva\, 2021\; M\. Silva\, 2021\)\.

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
O acolhimento não é uma etapa\, um lugar ou uma pessoa\: é uma postura ética que atravessa todo o serviço\. Ele exige que cada profissional se pergunte\, a cada atendimento\, o que aquela pessoa precisa e o que o serviço pode oferecer\, sem reduzir o sofrimento a uma queixa a ser triada e encaminhada\. #metadata("apud-obra")\(J\. P\. Silva\, 2019\, p\. 47\)
])

#heading(level: 3, numbering: none)[O vínculo terapêutico]

Para #metadata("apud-obra")Dias and Lopes \(2025\, p\. 4\)\, o vínculo terapêutico se constrói “na regularidade do encontro e na confiança de que o serviço estará lá” #metadata("apud-obra")\(Dias \& Lopes\, 2025\, p\. 4\)\. Grupos terapêuticos também favorecem esse vínculo #metadata("apud-obra")\(Ferraz\, 2024\)\.

#destaque-do-titulo(4, [A supervisão clínica\.]) A supervisão ajuda o estagiário a “sustentar o não saber diante do sofrimento do outro” #metadata("apud-obra")\(Smith\, 2019\, p\. 4\, our translation\)\. Técnicas cognitivas podem complementar a escuta #metadata("apud-obra")\(Garcia\, 2015\, local\. 7\)\.

#destaque-do-titulo(5, [O lugar do estagiário\.]) O estagiário aprende a escutar antes de intervir #metadata("apud-obra")#metadata("apud-obra")\(Rudio\, 2002\, 2003\)\. Nos primeiros contatos\, a escuta qualificada orienta a conduta da equipe #metadata("apud-obra")#metadata("apud-obra")\(Souza\, 2020a\, 2020b\)\.

#heading(level: 1, numbering: none)[Método]

O estágio aconteceu num serviço que atende adultos com sofrimento psíquico intenso e segue as diretrizes da formação em psicologia #metadata("apud-obra")\(Associação Brasileira de Ensino de Psicologia\, 2023\)\. Dados nacionais mostram a distribuição dos profissionais pelo país #metadata("apud-obra")\(INPSI\, 2011\)\.

#[
#set par(justify: false, leading: 0em, spacing: 0em, first-line-indent: (amount: 1.27cm, all: true))
Este parágrafo está com entrelinha simples só aqui\, como uma nota de método\: os registros de campo foram feitos ao fim de cada turno e revistos na supervisão semanal\.
]

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, breakable: false, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#metadata(none) <apud-ilustracao-1>
#block(above: 0pt, below: 0pt, width: 100%, align(center, block(width: 100%)[#image("/imagens/0-6a4e80a049583610.png", width: 100%)]))
#block(above: 1.15em + 0.3em, below: 0pt)[#strong[Figure 1]]
#block(above: 1.15em, below: 0pt)[#emph[Fluxo do acolhimento no serviço]]
]

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, breakable: false, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-2>#strong[Figure 2]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Tipos de demanda na chegada ao serviço]]
#block(above: 0pt, below: 0pt, width: 100%, align(center, block(width: 100%)[#image("/imagens/1-73e53af03704a441.png", width: 100%)]))
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Note\.] Registro do serviço \(2026\)]
]

O caminho de quem chega está na #context link(query(<apud-ilustracao-1>).first().location())[Figure 1]\, e as demandas mais comuns aparecem no #context link(query(<apud-ilustracao-2>).first().location())[Figure 2]\. A #context link(query(<apud-ilustracao-3>).first().location())[Table 1] resume os atendimentos de acolhimento nos dois primeiros meses\, e o #context link(query(<apud-ilustracao-6>).first().location())[Figure 3] mostra os seis meses do estágio\.

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set text(size: 10pt)
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set text(size: 10pt); set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * (10pt).to-absolute(), (0.725em).to-absolute(), 2, ((x: 0, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Mês])), (x: 1, y: 0, colunas: 2, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Atendimentos])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Novos])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Retornos])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Março])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([32])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 0, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Abril])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([41])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([15])), (x: 0, y: 4, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#strong[Total]])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([#strong[73]])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([#strong[27]])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Note\.] Retornos são os atendimentos seguintes da mesma pessoa\. Registro do serviço \(2026\)]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -4, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), table.cell(colspan: 1)[#strong[Total]], table.cell(colspan: 1)[#strong[73]], table.cell(colspan: 1)[#strong[27]],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: 0.5pt, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = ( table.cell(rowspan: 2)[Mês], table.cell(colspan: 2)[Atendimentos], table.cell(inset: 0pt, stroke: none)[], [Novos], [Retornos], table.cell(inset: 0pt, stroke: none)[],  ); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [Março], table.cell(align: right)[32], table.cell(align: right)[12], table.cell(inset: 0pt, stroke: none)[], [Abril], table.cell(align: right)[41], table.cell(align: right)[15], table.cell(inset: 0pt, stroke: none)[], [#strong[Total]], table.cell(align: right)[#strong[73]], table.cell(align: right)[#strong[27]], table.cell(inset: 0pt, stroke: none, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.vline(x: 3, start: 0, end: 5, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, align: left, stroke: (top: 0.5pt, rest: none))[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-3>#strong[Table 1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Atendimentos de acolhimento por mês]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 2))))
]
})

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Atividade])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Como acontece])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Escuta inicial])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Conversa com a pessoa e com quem a acompanha\, para entender o que a trouxe ao serviço\.])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Discussão em equipe])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([O caso é apresentado na reunião da semana\, e a equipe decide o primeiro plano de cuidado\.])), (x: 0, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Retorno])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([A pessoa volta em até sete dias\, com o profissional de referência já definido\.])),), escolhidas: true)

  let tabela = table(columns: colunas, stroke: 0.5pt, inset: (x: 0.4em, y: 0.725em), 
    ..{ let cabeca = ( [Atividade], [Como acontece], ); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [Escuta inicial], [Conversa com a pessoa e com quem a acompanha\, para entender o que a trouxe ao serviço\.], [Discussão em equipe], [O caso é apresentado na reunião da semana\, e a equipe decide o primeiro plano de cuidado\.], [Retorno], [A pessoa volta em até sete dias\, com o profissional de referência já definido\.],

  )
  apud-tabela(partidas, 0, tabela)
})
[]
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-4>#strong[Table 2]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Atividades da equipe no acolhimento]]
#block(above: 0pt, below: 0pt, grade((30fr, 70fr,)))
]
})

#pagebreak(weak: true)

A #context link(query(<apud-ilustracao-5>).first().location())[Table 3] tem uma linha por semana do estágio e ocupa mais de uma página\: no PDF\, o título e o cabeçalho se repetem em cada página\. \(Esta referência aponta para uma tabela que foi apagada\: \[ilustração apagada\]\.\)

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 2, ((x: 0, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Mês])), (x: 1, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Semana])), (x: 2, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Período])), (x: 3, y: 0, colunas: 2, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Atendimentos])), (x: 3, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Acolhimentos])), (x: 4, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Encaminhamentos])), (x: 0, y: 2, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Março])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([1])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([02\/03 a 06\/03])), (x: 3, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([09\/03 a 13\/03])), (x: 3, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([3])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([16\/03 a 20\/03])), (x: 3, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 5, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([4])), (x: 2, y: 5, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([23\/03 a 27\/03])), (x: 3, y: 5, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 5, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 6, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([5])), (x: 2, y: 6, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30\/03 a 03\/04])), (x: 3, y: 6, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 6, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 0, y: 7, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Abril])), (x: 1, y: 7, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([6])), (x: 2, y: 7, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([06\/04 a 10\/04])), (x: 3, y: 7, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 7, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 8, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([7])), (x: 2, y: 8, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([13\/04 a 17\/04])), (x: 3, y: 8, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 8, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 9, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([8])), (x: 2, y: 9, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([20\/04 a 24\/04])), (x: 3, y: 9, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 9, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 10, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([9])), (x: 2, y: 10, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([27\/04 a 01\/05])), (x: 3, y: 10, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 10, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 0, y: 11, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Maio])), (x: 1, y: 11, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([10])), (x: 2, y: 11, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([04\/05 a 08\/05])), (x: 3, y: 11, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 11, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 12, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([11])), (x: 2, y: 12, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([11\/05 a 15\/05])), (x: 3, y: 12, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 12, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 13, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([12])), (x: 2, y: 13, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([18\/05 a 22\/05])), (x: 3, y: 13, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 13, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 14, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([13])), (x: 2, y: 14, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([25\/05 a 29\/05])), (x: 3, y: 14, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 14, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 0, y: 15, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Junho])), (x: 1, y: 15, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([14])), (x: 2, y: 15, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([01\/06 a 05\/06])), (x: 3, y: 15, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 15, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 16, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([15])), (x: 2, y: 16, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([08\/06 a 12\/06])), (x: 3, y: 16, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 16, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 17, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([16])), (x: 2, y: 17, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([15\/06 a 19\/06])), (x: 3, y: 17, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 17, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 18, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([17])), (x: 2, y: 18, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([22\/06 a 26\/06])), (x: 3, y: 18, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 18, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 19, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([18])), (x: 2, y: 19, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([29\/06 a 03\/07])), (x: 3, y: 19, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 19, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 0, y: 20, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Julho])), (x: 1, y: 20, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([19])), (x: 2, y: 20, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([06\/07 a 10\/07])), (x: 3, y: 20, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 20, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 21, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([20])), (x: 2, y: 21, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([13\/07 a 17\/07])), (x: 3, y: 21, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 21, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 22, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([21])), (x: 2, y: 22, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([20\/07 a 24\/07])), (x: 3, y: 22, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 22, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 23, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([22])), (x: 2, y: 23, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([27\/07 a 31\/07])), (x: 3, y: 23, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 23, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 0, y: 24, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Agosto])), (x: 1, y: 24, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([23])), (x: 2, y: 24, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([03\/08 a 07\/08])), (x: 3, y: 24, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 24, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 25, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([24])), (x: 2, y: 25, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([10\/08 a 14\/08])), (x: 3, y: 25, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 25, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 26, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([25])), (x: 2, y: 26, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([17\/08 a 21\/08])), (x: 3, y: 26, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 26, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 27, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([26])), (x: 2, y: 27, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([24\/08 a 28\/08])), (x: 3, y: 27, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 27, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 28, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([27])), (x: 2, y: 28, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([31\/08 a 04\/09])), (x: 3, y: 28, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 28, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 0, y: 29, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Setembro])), (x: 1, y: 29, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([28])), (x: 2, y: 29, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([07\/09 a 11\/09])), (x: 3, y: 29, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 29, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 30, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([29])), (x: 2, y: 30, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([14\/09 a 18\/09])), (x: 3, y: 30, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 30, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 31, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30])), (x: 2, y: 31, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([21\/09 a 25\/09])), (x: 3, y: 31, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 31, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 32, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([31])), (x: 2, y: 32, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([28\/09 a 02\/10])), (x: 3, y: 32, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 32, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 0, y: 33, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Outubro])), (x: 1, y: 33, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([32])), (x: 2, y: 33, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([05\/10 a 09\/10])), (x: 3, y: 33, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 33, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 34, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([33])), (x: 2, y: 34, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([12\/10 a 16\/10])), (x: 3, y: 34, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 34, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 35, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([34])), (x: 2, y: 35, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([19\/10 a 23\/10])), (x: 3, y: 35, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 35, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 36, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([35])), (x: 2, y: 36, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([26\/10 a 30\/10])), (x: 3, y: 36, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 36, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 0, y: 37, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Novembro])), (x: 1, y: 37, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([36])), (x: 2, y: 37, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([02\/11 a 06\/11])), (x: 3, y: 37, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 37, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 38, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([37])), (x: 2, y: 38, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([09\/11 a 13\/11])), (x: 3, y: 38, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 38, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 39, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([38])), (x: 2, y: 39, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([16\/11 a 20\/11])), (x: 3, y: 39, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 39, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 40, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([39])), (x: 2, y: 40, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([23\/11 a 27\/11])), (x: 3, y: 40, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 40, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 41, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([40])), (x: 2, y: 41, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30\/11 a 04\/12])), (x: 3, y: 41, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 41, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])),), escolhidas: true)
  let largo = lugar.width * 1.176
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Note\.] Registro do serviço \(2026\)]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -41, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), [], table.cell(colspan: 1)[40], table.cell(colspan: 1)[30\/11 a 04\/12], table.cell(colspan: 1)[7], table.cell(colspan: 1)[1],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(end: 5, stroke: 0.5pt), table.cell(rowspan: 2)[Mês], table.cell(rowspan: 2)[Semana], table.cell(rowspan: 2)[Período], table.cell(colspan: 2)[Atendimentos], table.cell(inset: 0pt)[], [Acolhimentos], [Encaminhamentos], table.cell(inset: 0pt)[],  table.hline(end: 5, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    table.cell(rowspan: 5)[Março], [1], [02\/03 a 06\/03], table.cell(align: right)[13], table.cell(align: right)[2], table.cell(inset: 0pt)[], [2], [09\/03 a 13\/03], table.cell(align: right)[11], table.cell(align: right)[3], table.cell(inset: 0pt)[], [3], [16\/03 a 20\/03], table.cell(align: right)[9], table.cell(align: right)[4], table.cell(inset: 0pt)[], [4], [23\/03 a 27\/03], table.cell(align: right)[7], table.cell(align: right)[1], table.cell(inset: 0pt)[], [5], [30\/03 a 03\/04], table.cell(align: right)[14], table.cell(align: right)[2], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Abril], [6], [06\/04 a 10\/04], table.cell(align: right)[12], table.cell(align: right)[3], table.cell(inset: 0pt)[], [7], [13\/04 a 17\/04], table.cell(align: right)[10], table.cell(align: right)[4], table.cell(inset: 0pt)[], [8], [20\/04 a 24\/04], table.cell(align: right)[8], table.cell(align: right)[1], table.cell(inset: 0pt)[], [9], [27\/04 a 01\/05], table.cell(align: right)[6], table.cell(align: right)[2], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Maio], [10], [04\/05 a 08\/05], table.cell(align: right)[13], table.cell(align: right)[3], table.cell(inset: 0pt)[], [11], [11\/05 a 15\/05], table.cell(align: right)[11], table.cell(align: right)[4], table.cell(inset: 0pt)[], [12], [18\/05 a 22\/05], table.cell(align: right)[9], table.cell(align: right)[1], table.cell(inset: 0pt)[], [13], [25\/05 a 29\/05], table.cell(align: right)[7], table.cell(align: right)[2], table.cell(inset: 0pt)[], table.cell(rowspan: 5)[Junho], [14], [01\/06 a 05\/06], table.cell(align: right)[14], table.cell(align: right)[3], table.cell(inset: 0pt)[], [15], [08\/06 a 12\/06], table.cell(align: right)[12], table.cell(align: right)[4], table.cell(inset: 0pt)[], [16], [15\/06 a 19\/06], table.cell(align: right)[10], table.cell(align: right)[1], table.cell(inset: 0pt)[], [17], [22\/06 a 26\/06], table.cell(align: right)[8], table.cell(align: right)[2], table.cell(inset: 0pt)[], [18], [29\/06 a 03\/07], table.cell(align: right)[6], table.cell(align: right)[3], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Julho], [19], [06\/07 a 10\/07], table.cell(align: right)[13], table.cell(align: right)[4], table.cell(inset: 0pt)[], [20], [13\/07 a 17\/07], table.cell(align: right)[11], table.cell(align: right)[1], table.cell(inset: 0pt)[], [21], [20\/07 a 24\/07], table.cell(align: right)[9], table.cell(align: right)[2], table.cell(inset: 0pt)[], [22], [27\/07 a 31\/07], table.cell(align: right)[7], table.cell(align: right)[3], table.cell(inset: 0pt)[], table.cell(rowspan: 5)[Agosto], [23], [03\/08 a 07\/08], table.cell(align: right)[14], table.cell(align: right)[4], table.cell(inset: 0pt)[], [24], [10\/08 a 14\/08], table.cell(align: right)[12], table.cell(align: right)[1], table.cell(inset: 0pt)[], [25], [17\/08 a 21\/08], table.cell(align: right)[10], table.cell(align: right)[2], table.cell(inset: 0pt)[], [26], [24\/08 a 28\/08], table.cell(align: right)[8], table.cell(align: right)[3], table.cell(inset: 0pt)[], [27], [31\/08 a 04\/09], table.cell(align: right)[6], table.cell(align: right)[4], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Setembro], [28], [07\/09 a 11\/09], table.cell(align: right)[13], table.cell(align: right)[1], table.cell(inset: 0pt)[], [29], [14\/09 a 18\/09], table.cell(align: right)[11], table.cell(align: right)[2], table.cell(inset: 0pt)[], [30], [21\/09 a 25\/09], table.cell(align: right)[9], table.cell(align: right)[3], table.cell(inset: 0pt)[], [31], [28\/09 a 02\/10], table.cell(align: right)[7], table.cell(align: right)[4], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Outubro], [32], [05\/10 a 09\/10], table.cell(align: right)[14], table.cell(align: right)[1], table.cell(inset: 0pt)[], [33], [12\/10 a 16\/10], table.cell(align: right)[12], table.cell(align: right)[2], table.cell(inset: 0pt)[], [34], [19\/10 a 23\/10], table.cell(align: right)[10], table.cell(align: right)[3], table.cell(inset: 0pt)[], [35], [26\/10 a 30\/10], table.cell(align: right)[8], table.cell(align: right)[4], table.cell(inset: 0pt)[], table.cell(rowspan: 5)[Novembro], [36], [02\/11 a 06\/11], table.cell(align: right)[6], table.cell(align: right)[1], table.cell(inset: 0pt)[], [37], [09\/11 a 13\/11], table.cell(align: right)[13], table.cell(align: right)[2], table.cell(inset: 0pt)[], [38], [16\/11 a 20\/11], table.cell(align: right)[11], table.cell(align: right)[3], table.cell(inset: 0pt)[], [39], [23\/11 a 27\/11], table.cell(align: right)[9], table.cell(align: right)[4], table.cell(inset: 0pt)[], [40], [30\/11 a 04\/12], table.cell(align: right)[7], table.cell(align: right)[1], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.hline(y: 7, end: 5, stroke: 0.5pt), table.hline(y: 11, end: 5, stroke: 0.5pt), table.hline(y: 15, end: 5, stroke: 0.5pt), table.hline(y: 20, end: 5, stroke: 0.5pt), table.hline(y: 24, end: 5, stroke: 0.5pt), table.hline(y: 29, end: 5, stroke: 0.5pt), table.hline(y: 33, end: 5, stroke: 0.5pt), table.hline(y: 37, end: 5, stroke: 0.5pt),
    table.hline(y: 42, end: 5, stroke: 0.5pt),
    table.cell(colspan: 5, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, move(dx: largo * -0.075, embaixo))], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, 0, tabela)
})
[]
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-5>#strong[Table 3]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Acolhimentos e encaminhamentos por semana de estágio]]
#block(above: 0pt, below: 0pt, pad(left: 7.5%, right: 7.5%)[#grade((15fr, 9fr, 21fr, 18fr, 22fr,))])
]
})

#heading(level: 1, numbering: none)[Resultados e discussão]

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, breakable: false, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-6>#strong[Figure 3]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Atendimentos de acolhimento de março a agosto]]
#block(above: 0pt, below: 0pt, width: 100%, align(center, block(width: 80%)[#image("/imagens/2-67b28617d5607072.png", width: 100%)]))
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Note\.] Registro do serviço \(2026\)]
]

#heading(level: 2, numbering: none)[Escuta inicial]

Uma usuária descreveu assim a chegada ao serviço\: “aqui ninguém me apressou” \(Usuária A\)\. O supervisor lembrou que o primeiro atendimento define o vínculo \(R\. Melo\, comunicação pessoal\, 3 de março de 2026\)\.

#[
#set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
Este parágrafo começa sem recuo só aqui\, para testar a exceção do recuo da primeira linha\.
]

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 2cm)[
#set text(size: 11pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
#set par(justify: false)
#set align(left)
Quem chega ao serviço em sofrimento precisa\, antes de qualquer encaminhamento\, ser ouvido sem pressa\. A escuta inicial não é uma triagem\: é o primeiro cuidado\, e muitas vezes é o que decide se a pessoa volta ou não ao serviço na semana seguinte\. #metadata("apud-obra")\(Dias \& Lopes\, 2025\, p\. 9\)
])

#heading(level: 2, numbering: none)[Encaminhamento]

A avaliação inicial pode usar instrumentos padronizados #metadata("apud-obra")\(Alves et al\.\, 2022\)\, com cuidado para não reduzir o sujeito ao diagnóstico\, como lembram #metadata("apud-obra")Alves et al\. \(2022\, p\. 40\)\. Na universidade\, o sofrimento psíquico de estudantes tem crescido #metadata("apud-obra")\(Morais\, 2024\)\. As normas de trabalhos acadêmicos também orientam como relatar essas experiências #metadata("apud-obra")\(#emph[Guia de normalização de trabalhos acadêmicos]\, 2025\, p\. 3\)\.#footnote[O guia citado é o da própria instituição\; outras instituições podem pedir regras diferentes\. Esta nota está em letra menor só aqui\. Segundo #metadata("apud-obra")Lima et al\. \(2018\)\, é assim\.]<apud-nota-1>

#v(2 * 2.3em)

Relatos antigos de internação ajudam a entender o modelo que a reforma superou #metadata("apud-obra")\(Moura\, n\.d\.\)\, assim como cartas e diários de profissionais #metadata("apud-obra")#metadata("apud-obra")\(Nunes\, 2016\; Pinto\, 2017\)\. A população em situação de rua cresceu na última década #metadata("apud-obra")\(Nogueira\, 2023\)\, e a proteção social a esse grupo ainda é frágil #metadata("apud-obra")\(Freitas\, 2017\)\. Discursos de gestores circulam em redes sociais #metadata("apud-obra")\(Prado\, 2025\) e na imprensa #metadata("apud-obra")\(“Abrigo municipal amplia vagas no inverno”\, 2024\)\, e já foram estudados em eventos científicos #metadata("apud-obra")\(Teles \& Andrade\, 2024\)\.

#pagebreak(weak: true)

#heading(level: 1, numbering: none)[Considerações finais]

O estágio mostrou que o acolhimento é uma prática de toda a equipe #metadata("apud-obra")#metadata("apud-obra")\(Lima et al\.\, 2018\; J\. P\. Silva\, 2019\)\. A escuta\, o vínculo e a articulação com a rede dependem uns dos outros\.

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[References])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 1.27cm, leading: 1.15em, spacing: 1.15em + 0 * 1.15em)
  set block(spacing: 1.15em + 0 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"Abrigo municipal amplia vagas no inverno. (2024, July 3). "#emph[#"Jornal Do Litoral"]#". "#link("https://jornaldolitoral.example.org/abrigo")[#box[#"https:"]#box[#"//"]#box[#"jornaldolitoral"]#box[#".example"]#box[#".org"]#box[#"/abrigo"]]])
  block(par[#"Alves, A. M., Brito, B., Cunha, C., & Dias, D. (2022). "#emph[#"Avaliação psicológica"]#". Summus."])
  block(par[#"Associação Brasileira de Ensino de Psicologia. (2023). "#emph[#"Diretrizes para o estágio em psicologia"]#". ABEP."])
  block(par[#"Costa, H. (2021). O acolhimento no serviço de saúde mental. In R. Melo & S. Nunes (Eds.), "#emph[#"Psicologia e saúde coletiva: Práticas no SUS"]#" (pp. 9–30). Artmed."])
  block(par[#"Dias, E., & Lopes, I. (2025). Vínculo terapêutico na atenção psicossocial. "#emph[#"Psicologia Em Estudo"]#", "#emph[#"10"]#"(2), 1–15. "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]])
  block(par[#"Ferraz, L. (2024). Grupos terapêuticos com adolescentes. "#emph[#"Revista Brasileira de Psicoterapia"]#", "#emph[#"26"]#", Article e2024017."])
  block(par[#"Freitas, L. M. de. (2017). "#emph[#"A proteção social à população em situação de rua: Entre o direito e a tutela"]#" [Tese de doutorado, Universidade Estadual de Londrina]. "#link("https://repositorio.example.org/freitas2017")[#box[#"https:"]#box[#"//"]#box[#"repositorio"]#box[#".example"]#box[#".org"]#box[#"/freitas2017"]]])
  block(par[#"Garcia, P. (2015). "#emph[#"Terapia cognitiva"]#". Sinopsys."])
  block(par[#emph[#"Guia de normalização de trabalhos acadêmicos"]#". (2025). Editora Universitária."])
  block(par[#"INPSI. (2011). "#emph[#"Censo da psicologia no Brasil"]#". INPSI."])
  block(par[#"Lei Nº 10.216, de 6 de Abril de 2001 (2001). "#link("https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10216.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/leis"]#box[#"/leis"]#box[#"_2001"]#box[#"/l10216"]#box[#".htm"]]])
  block(par[#"Lima, A., Costa, B., & Reis, C. (2018). "#emph[#"Saúde mental na atenção básica"]#". Artmed."])
  block(par[#"Morais, T. (2024, May 2). "#emph[#"Saúde mental de estudantes universitários"]#". Portal Psicologia Hoje. "#link("https://psicologiahoje.example.org/saude-mental-estudantes")[#box[#"https:"]#box[#"//"]#box[#"psicologiahoje"]#box[#".example"]#box[#".org"]#box[#"/saude"]#box[#"-mental"]#box[#"-estudantes"]]])
  block(par[#"Moura, L. (n.d.). "#emph[#"Memórias do hospício"]#". Livraria Central."])
  block(par[#"Nogueira, M. (2023). "#emph[#"Estimativa da população em situação de rua no Brasil"]#" (Nota Técnica no. 103). Instituto de Pesquisa Social."])
  block(par[#"Nunes, T. (2016). "#emph[#"Diário de campo"]#"."])
  block(par[#"Pinto, R. (2017). "#emph[#"Cartas a uma jovem terapeuta"]#"."])
  block(par[#"Prado, J. [@juprado]. (2025, February 16). "#emph[#"Acolhimento na orla: nossa equipe está nas ruas"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/exemplo/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/exemplo"]#box[#"/"]]])
  block(par[#"Rudio, F. (2002). "#emph[#"Introdução ao projeto de pesquisa"]#". Vozes."])
  block(par[#"Rudio, F. (2003). "#emph[#"Orientação não diretiva"]#". Vozes."])
  block(par[#"Silva, J. (2021). "#emph[#"Psicopatologia descritiva"]#". Manole."])
  block(par[#"Silva, J. P. (2019). "#emph[#"Psicologia clínica: Fundamentos e prática"]#" (2ª ed.). Vozes."])
  block(par[#"Silva, M. (2021). "#emph[#"Psicoterapia breve"]#". Manole."])
  block(par[#"Smith, J. (2019). "#emph[#"Clinical supervision in practice"]#". Northfield Press."])
  block(par[#"Souza, M. (2020a). "#emph[#"Clínica ampliada"]#". Hucitec."])
  block(par[#"Souza, M. (2020b). "#emph[#"Escuta qualificada"]#". Hucitec."])
  block(par[#"Teles, L., & Andrade, M. (2024). Categorizações de pessoas em situação de rua. In "#emph[#"Anais do Seminário de Políticas Públicas"]#" (pp. 15–30). Editora do Seminário. "#link("https://anais.example.org/teles2024.pdf")[#box[#"https:"]#box[#"//"]#box[#"anais"]#box[#".example"]#box[#".org"]#box[#"/teles2024"]#box[#".pdf"]]])
}

#page[
#metadata(none) <apud-sem-numero>
]

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[Glossary])
#{
  set par(first-line-indent: 0pt)
  [#strong[Acolhimento]\: primeira escuta de quem chega ao serviço\, feita por qualquer pessoa da equipe\.

#strong[CAPS]\: Centro de Atenção Psicossocial\, serviço aberto e comunitário do SUS #metadata("apud-obra")\(Lei nº 10\.216\, 2001\)\.

#strong[Escuta qualificada]\: atenção ao que a pessoa conta\, sem pressa de encaixar a fala num diagnóstico\.

#strong[Vínculo]\: relação de confiança entre a pessoa atendida e a equipe\, construída ao longo do cuidado\.]
}

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[Appendix A \ Roteiro da entrevista de acolhimento])

O roteiro abaixo foi usado nas primeiras conversas com as pessoas que chegavam ao serviço\.

#alinea(1.27cm, [1\.], [O que trouxe você ao serviço hoje\?])
#alinea(1.27cm, [2\.], [Há quanto tempo você sente isso\?])
#alinea(1.27cm, [3\.], [Quem está com você nesse momento\?])

#heading(level: 2, numbering: (..n) => "1", outlined: false)[Perguntas de fechamento]

No fim da conversa\, a pessoa podia acrescentar o que quisesse\. Este título fica sem número automático e fora do sumário \(o número escrito à mão fica\)\.

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Semana])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Respostas])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([15])),))

  let tabela = table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(stroke: 0.5pt), [Semana], [Respostas],  table.hline(stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [1], table.cell(align: right)[12], [2], table.cell(align: right)[15],
    
    table.hline(y: 3, stroke: 0.5pt),
    table.cell(colspan: 2, inset: 0pt, breakable: false)[],
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-7>#strong[Table 4]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Perguntas respondidas por semana]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 1))))
]
})

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[Appendix B \ Modelo do diário de campo])

Cada turno terminava com uma página do diário\: data\, atendimentos\, o que chamou atenção e o que levar para a supervisão\.

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[Annex \ Termo de consentimento livre e esclarecido])

Texto do termo usado pelo serviço\, reproduzido com autorização da coordenação\.

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[Subject index])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em)
  let paginas(etiqueta) = context {
    let ps = ()
    for x in query(etiqueta) {
      let l = x.location()
      let n = counter(page).at(l).first()
      if ps.all(p => p.at(0) != n) { ps.push((n, l)) }
    }
    let grupos = ()
    for p in ps.sorted(key: p => p.at(0)) {
      if true and grupos.len() > 0 and grupos.at(-1).at(1).at(0) + 1 == p.at(0) { grupos.at(-1).at(1) = p } else { grupos.push((p, p)) }
    }
    [, ]
    grupos.map(g => link(g.at(0).at(1), if g.at(0).at(0) == g.at(1).at(0) { str(g.at(0).at(0)) } else { str(g.at(0).at(0)) + "-" + str(g.at(1).at(0)) })).join([, ])
  }
  let entrada(sub, corpo) = block(above: 1.15em, below: 1.15em, pad(left: if sub { 0.5cm } else { 0pt }, par(hanging-indent: 0.5cm, corpo)))
  entrada(false, [Outro termo #emph[see] Acolhimento])
  entrada(false, [Trabalho])
  entrada(true, [no texto#paginas(<apud-termo-0-0>)])
}

