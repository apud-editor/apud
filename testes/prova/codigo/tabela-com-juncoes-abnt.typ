#set document(title: "Documento de prova")
#set page(
  paper: "a4",
  margin: (left: 3cm, top: 3cm, right: 2cm, bottom: 2cm),
  foreground: context { let i = query(<apud-texto>); if i.len() == 0 or here().page() >= i.first().location().page() { place(top + right, dx: -2cm, dy: 2cm, text(size: 10pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))) } },
)
#set text(font: ("Times New Roman", "Liberation Serif"), size: 12pt, lang: "pt", region: "BR", top-edge: 0.8em, bottom-edge: -0.35em, hyphenate: false, overhang: false)
#set par(justify: true, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
#let destaque-do-titulo(n, x) = {
  if n == 1 { strong(upper(x)) }
  else if n == 2 { upper(x) }
  else if n == 3 { strong(x) }
  else if n == 4 { x }
  else if n == 5 { emph(x) }
  else { x }
}
#let posicao-do-titulo(n, x) = {
  if n == 1 { x }
  else if n == 2 { x }
  else if n == 3 { x }
  else if n == 4 { x }
  else if n == 5 { x }
  else { x }
}
#show heading: it => {
  set par(justify: false, first-line-indent: 0pt)
  let d(x) = destaque-do-titulo(it.level, x)
  let corpo = if it.numbering == none { d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, sticky: true, posicao-do-titulo(it.level, corpo))
}
#show heading: set text(size: 12pt, weight: "regular")
#set footnote.entry(separator: box(height: 0.5em, line(length: 5cm, stroke: 0.5pt)), clearance: 1.225em, gap: 0em, indent: 0pt)
#show footnote.entry: it => {
  let n = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))
  set text(size: 10pt, hyphenate: auto)
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: 0pt)
  grid(columns: (auto, 1fr), column-gutter: 0.2em, super(n), it.note.body)
}
#let alinea(recuo, marcador, corpo) = block(above: 0.575em, below: 0.575em, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {
  set par(first-line-indent: 0pt)
  corpo
})))

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto, 2fr, auto), align(center)[Universidade do Vale do Itajaí \
Psicologia], [], align(center)[Ana Beatriz Souza \
Carlos Eduardo Lima], [], align(center)[#strong[O acolhimento em saúde mental]: relato de uma experiência de estágio], [], align(center)[Itajaí \
2026])
})
#pagebreak()

#counter(page).update(1)
#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto), align(center)[Ana Beatriz Souza \
Carlos Eduardo Lima], [], stack(align(center)[#strong[O acolhimento em saúde mental]: relato de uma experiência de estágio], v(2 * 1.725em), pad(left: 50%, {
  set par(justify: true, leading: 0em)
  [Trabalho apresentado à disciplina de Estágio Básico em Psicologia\, do curso de Psicologia da Universidade do Vale do Itajaí\, como requisito parcial para aprovação na disciplina\.]
}), v(1 * 1.725em), pad(left: 50%, {
  set par(justify: true, leading: 0em)
  [Professor\(a\)\: Profa\. Dra\. Marta Ribeiro]
})), [], align(center)[Itajaí \
2026])
})
#pagebreak()

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  align(bottom, pad(left: 50%, {
  set par(justify: true, leading: 0.575em, spacing: 0.575em)
  [Às equipes dos serviços de saúde mental\, que acolhem todos os dias\.]
}))
})
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[AGRADECIMENTOS])
À professora orientadora\, pela escuta atenta e pelas leituras do texto\.

Aos colegas de estágio e à equipe do serviço\, que abriram as portas para este trabalho\.
#pagebreak()

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  align(bottom, pad(left: 50%, {
  set par(justify: true, leading: 0.575em, spacing: 0.575em)
  [Ninguém escapa ao sonho de voar\, de ultrapassar os limites do espaço onde nasceu\.

#align(right)[Rubem Alves]]
}))
})
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[RESUMO])
#{
  set text(hyphenate: auto)
  show regex("\b\p{Lu}{2,}\b"): set text(hyphenate: false)
  set text(lang: "pt", region: "BR")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [Este trabalho relata a experiência de estágio em um serviço de saúde mental\, com foco no acolhimento das pessoas que chegam ao serviço\. Descreve as atividades de escuta inicial e de encaminhamento e discute o acolhimento como prática clínica\, a partir da literatura da #emph[reforma psiquiátrica] brasileira\. Conclui que o acolhimento é o primeiro momento do cuidado e pede escuta qualificada de toda a equipe\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  [#strong[Palavras\-chave\:] acolhimento\; saúde mental\; estágio\; Psicologia\.]
}
#pagebreak()

#align(center, block(below: 1.725em)[#strong[Welcoming in mental health\: an internship experience report]])
#align(center, heading(level: 1, numbering: none, outlined: false)[ABSTRACT])
#{
  set text(hyphenate: auto)
  show regex("\b\p{Lu}{2,}\b"): set text(hyphenate: false)
  set text(lang: "en")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [This paper reports an internship experience in a mental health service\, focusing on how people are welcomed when they arrive\. It describes the initial listening and referral activities and discusses welcoming as a clinical practice\, based on the literature of the Brazilian psychiatric reform\. It concludes that welcoming is the first moment of care and requires qualified listening from the whole team\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  [#strong[Keywords\:] welcoming\; mental health\; internship\; Psychology\.]
}
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[SUMÁRIO])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  context {
  let numeros = (destaque-do-titulo(1, [1]),)
  let largura = calc.max(0pt, ..numeros.map(x => measure(x).width))
  let recuo = if largura == 0pt { 0pt } else { largura + 0.5em }
  show outline.entry: it => context {
    let numero = if it.element.numbering == none { [] } else { destaque-do-titulo(it.level, numbering(it.element.numbering, ..counter(heading).at(it.element.location()))) }
    block(above: 0.575em, below: 0.575em, link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#destaque-do-titulo(it.level, it.body()) #box(width: 1fr, repeat(gap: 0.15em)[.]) #it.page()]))
  }
  outline(title: none, depth: 5)
  }
}
#pagebreak()

#metadata("texto") <apud-texto>
#set text(hyphenate: auto)
#show heading: set text(hyphenate: false)
#show regex("\b\p{Lu}{2,}\b"): set text(hyphenate: false)
#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "1")[Tabelas]

As tabelas abaixo juntam células\, alinham algumas células à direita e têm um fio a mais\.

#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = {
  set par(leading: 0em, spacing: 0em)

  table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 3 { center } else if x == 0 { left } else { center },
    table.header(repeat: true, ..if topo { (table.cell(colspan: 3, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); Tabela 1 – Atendimentos por região e ano #context {
  let ini = locate(<apud-tabela-1-inicio>).page()
  let fim = locate(<apud-tabela-1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}],) } else { () }, table.hline(stroke: 0.5pt), table.cell(rowspan: 2)[Região], table.cell(colspan: 2)[Atendimentos], [2025], [2026],  table.hline(stroke: 0.5pt),),
    table.cell(rowspan: 2)[#metadata(none)<apud-tabela-1-inicio>Norte], table.cell(align: right)[32], [41], table.cell(align: right)[18], [22], [Sul], table.cell(align: right)[27], [30], [#metadata(none)<apud-tabela-1-fim>#strong[Total]], table.cell(align: right)[77], [93],
    table.hline(y: 5 + if topo { 1 } else { 0 }, stroke: 0.5pt),
    table.hline(y: 6 + if topo { 1 } else { 0 }, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, breakable: false)[],
  )
}
  let natural = measure(grade((auto,) * 3, topo: false), width: espaco.width).width
  let doTitulo = measure([Tabela 1 – Atendimentos por região e ano], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 3) } else { grade((auto,) * 3) }
  align(center, block(width: largura)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, final)
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Registro do serviço \(2026\)]
])
})]

]

Um parágrafo depois da tabela\.

#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = {
  set par(leading: 0em, spacing: 0em)

  table(columns: colunas, stroke: 0.5pt, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 3 { center } else if x == 0 { left } else { center },
    table.header(repeat: true, ..if topo { (table.cell(colspan: 3, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em), stroke: none)[#set par(leading: 0.575em, spacing: 0.575em); Tabela 2 – Atendimentos por região e ano #context {
  let ini = locate(<apud-tabela-2-inicio>).page()
  let fim = locate(<apud-tabela-2-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}],) } else { () },  table.cell(rowspan: 2)[Região], table.cell(colspan: 2)[Atendimentos], [2025], [2026],  ),
    table.cell(rowspan: 2)[#metadata(none)<apud-tabela-2-inicio>Norte], table.cell(align: right)[32], [41], table.cell(align: right)[18], [22], [Sul], table.cell(align: right)[27], [30], [#metadata(none)<apud-tabela-2-fim>#strong[Total]], table.cell(align: right)[77], [93],
    

  )
}
  let natural = measure(grade((auto,) * 3, topo: false), width: espaco.width).width
  let doTitulo = measure([Tabela 2 – Atendimentos por região e ano], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 3) } else { grade((auto,) * 3) }
  align(center, block(width: largura)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, final)
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Registro do serviço \(2026\)]
])
})]

]

Um parágrafo depois da tabela\.

