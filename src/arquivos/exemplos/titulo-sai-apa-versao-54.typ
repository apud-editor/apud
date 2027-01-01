// Gerado pelo Apud com o modelo APA 7, revisão 36.
#set document(title: "O acolhimento na clínica-escola")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
#set page(
  paper: "a4",
  margin: (left: 2.54cm, top: 2.54cm, right: 2.54cm, bottom: 2.54cm),
  foreground: context { place(top + right, dx: -2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))); place(top + left, dx: 2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline")[#upper[O acolhimento na clínica\-escola]]) },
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
  grid(columns: (100%,), rows: (auto, 1fr, 1fr), stack(v(3 * 2.3em), align(center)[#strong[O acolhimento na clínica\-escola: relato de dez meses]], v(1 * 2.3em + 1.15em), align(center)[Ana Beatriz Ferreira \
Universidade de teste]), [], [])
})
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[Resumo])
#{
  set text(lang: "pt", region: "BR")
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
  [O texto do resumo\, em poucas palavras\.]
  parbreak()
  set par(first-line-indent: (amount: 1.27cm, all: true))
  [#emph[Palavras\-chave\:] acolhimento\, estágio]
}
#pagebreak()

#metadata("texto") <apud-texto>
#heading(level: 1, numbering: none, outlined: false)[O acolhimento na clínica\-escola: relato de dez meses]

#block(width: 100%, below: 1.15em, pad(left: 50%, {
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: 0pt)
  [Escutar é o primeiro cuidado\.

#align(right)[Autora de teste]]
}))

#pagebreak(weak: true)

O acolhimento começa antes da primeira consulta #metadata("apud-obra")\(Silva\, 2019\, p\. 15\)\.#footnote[Uma nota da pessoa\.]

#heading(level: 1, numbering: none)[Método]

Foram dez meses de acompanhamento\, segundo #metadata("apud-obra")Lima et al\. \(2018\)\.

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = {
  set par(leading: 1.15em, spacing: 1.15em)
  let ultima = 1
  table(columns: colunas, stroke: (x, y) => if y == ultima { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    table.header(repeat: true, table.hline(stroke: 0.5pt), [Mês], [Atendimentos], table.hline(stroke: 0.5pt),),
    [Março], [12],
    table.cell(colspan: 2, inset: 0pt, breakable: false)[],
  )
}
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#strong[Tabela 1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Atendimentos por mês]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 1))))
]
})

#heading(level: 2, numbering: none)[Participantes]

Dez pessoas aceitaram participar #metadata("apud-obra")\(Costa\, 2021\, p\. 12\)\.

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[Referências])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 1.27cm, leading: 1.15em, spacing: 1.15em + 0 * 1.15em)
  set block(spacing: 1.15em + 0 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"Costa, H. (2021). O acolhimento no serviço de saúde mental. Em R. Melo & S. Nunes (Orgs.), "#emph[#"Psicologia e saúde coletiva: Práticas no SUS"]#" (pp. 9–30). Artmed."])
  block(par[#"Lima, A., Costa, B., & Reis, C. (2018). "#emph[#"Saúde mental na atenção básica"]#". Artmed."])
  block(par[#"Silva, J. P. (2019). "#emph[#"Psicologia clínica: Fundamentos e prática"]#" (2ª ed.). Vozes."])
}

