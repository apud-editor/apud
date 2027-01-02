#set document(title: "O acolhimento em saúde mental")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
#set page(
  paper: "a4",
  margin: (left: 2.54cm, top: 2.54cm, right: 2.54cm, bottom: 2.54cm),
  foreground: context place(top + right, dx: -2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))),
)
#set text(font: ("Times New Roman", "Liberation Serif"), size: 12pt, lang: "pt", region: "BR", top-edge: 0.8em, bottom-edge: -0.35em, hyphenate: false, overhang: false)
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
  let corpo = if it.numbering == none { d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 1.15em + 0 * 2.3em, below: 1.15em + 0 * 2.3em, sticky: true, posicao-do-titulo(it.level, corpo))
}
#show heading: set text(size: 12pt, weight: "regular")
#set footnote.entry(separator: box(height: 0.5em, line(length: 5cm, stroke: 0.5pt)), clearance: 1.8em, gap: 0em, indent: 0pt)
#show footnote.entry: it => {
  let n = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))
  set text(size: 10pt)
  set par(justify: false, leading: 0em, spacing: 0em, first-line-indent: 0pt)
  [#super(n) #it.note.body]
}
#let alinea(recuo, marcador, corpo) = block(above: 1.15em, below: 1.15em, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {
  set par(first-line-indent: 0pt)
  corpo
})))

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, 1fr), stack(v(3 * 2.3em), align(center)[#strong[O acolhimento em saúde mental: relato de uma experiência de estágio]], v(1 * 2.3em + 1.15em), align(center)[Ana Beatriz Souza e Carlos Eduardo Lima \
Psicologia\, Universidade do Vale do Itajaí \
Estágio Básico em Psicologia \
Profa\. Dra\. Marta Ribeiro \
30 de novembro de 2026]), [], [])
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
#pagebreak()

#align(center, block(below: 2.3em)[#strong[Welcoming in mental health\: an internship experience report]])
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
#heading(level: 1, numbering: none, outlined: false)[O acolhimento em saúde mental: relato de uma experiência de estágio]

#heading(level: 1, numbering: none)[Tabelas]

As tabelas abaixo juntam células\, alinham algumas células à direita e têm um fio a mais\.

#context {
  let largura = 15.92cm
  let tabela(partir) = block(breakable: partir, above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 1.15em, spacing: 1.15em)
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] Registro do serviço \(2026\)]
  ] })
  let junta = measure(embaixo).height + measure(table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), table.cell(colspan: 1)[#strong[Total]], table.cell(colspan: 1)[77], table.cell(colspan: 1)[93],), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    table.header(repeat: true, table.hline(end: 3, stroke: 0.5pt), table.cell(rowspan: 2)[Região], table.cell(colspan: 2)[Atendimentos], table.cell(inset: 0pt)[], [2025], [2026], table.cell(inset: 0pt)[],  table.hline(end: 3, stroke: 0.5pt),),
    table.cell(rowspan: 2)[Norte], table.cell(align: right)[32], [41], table.cell(inset: 0pt)[], table.cell(align: right)[18], [22], table.cell(inset: 0pt)[], [Sul], table.cell(align: right)[27], [30], table.cell(inset: 0pt)[], [#strong[Total]], table.cell(align: right)[77], [93], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.hline(y: 5, end: 3, stroke: 0.5pt),
    table.hline(y: 6, end: 3, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#strong[Tabela 1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Atendimentos por região e ano]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 2))))
]
})
  let altura = measure(width: largura, tabela(false)).height
  tabela(not (altura <= 697pt))
}

Um parágrafo depois da tabela\.

