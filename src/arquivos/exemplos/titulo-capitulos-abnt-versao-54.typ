// Gerado pelo Apud com o modelo ABNT 2025, revisão 40.
#set document(title: "10 anos de \"acolhimento\" #1 & *cuidado*")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
#set page(
  paper: "a4",
  margin: (inside: 3cm, outside: 2cm, top: 3cm, bottom: 2cm),
  binding: left,
  foreground: context { let i = query(<apud-texto>); if i.len() == 0 or here().page() >= i.first().location().page() { { if calc.odd(here().page()) { place(top + right, dx: -2cm, dy: 2cm, text(size: 10pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))) } else { place(top + left, dx: 2cm, dy: 2cm, text(size: 10pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))) }; { let apud-texto = query(<apud-texto>); let apud-titulos = query(heading.where(level: 1, outlined: true)).filter(h => h.location().page() <= here().page() and (apud-texto.len() == 0 or h.location().page() >= apud-texto.first().location().page())); if apud-titulos.len() == 0 { none } else { let apud-secao = { show footnote: none; apud-titulos.last().body }; place(top + left, dx: 3cm, dy: 2cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline")[#apud-secao]) } } } } },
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
  set text(size: 10pt)
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: 0pt)
  grid(columns: (auto, 1fr), column-gutter: 0.2em, super(n), it.note.body)
}
#let alinea(recuo, marcador, corpo) = block(above: 0.575em, below: 0.575em, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {
  set par(first-line-indent: 0pt)
  corpo
})))

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto, 2fr, auto), align(center)[Universidade de teste], [], align(center)[Ana Beatriz Ferreira], [], align(center)[#strong[10 anos de "acolhimento" \#1 \& \*cuidado\*]: um relato\_de estágio], [], align(center)[Itajaí \
2026])
})
#pagebreak(to: "odd")

#counter(page).update(1)
#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto), align(center)[Ana Beatriz Ferreira], [], stack(align(center)[#strong[10 anos de "acolhimento" \#1 \& \*cuidado\*]: um relato\_de estágio], v(2 * 1.725em), pad(left: 50%, {
  set par(justify: true, leading: 0em)
  [Trabalho de Conclusão de Curso apresentado à Universidade de teste\, como requisito parcial para a conclusão do curso\.]
})), [], align(center)[Itajaí \
2026])
})
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[RESUMO])
#{
  set text(lang: "pt", region: "BR")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [O texto do resumo\, em poucas palavras\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  [#strong[Palavras\-chave\:] acolhimento\; estágio\.]
}
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[SUMÁRIO])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  context {
  let numeros = (destaque-do-titulo(1, [1]), destaque-do-titulo(1, [2]))
  let largura = calc.max(0pt, ..numeros.map(x => measure(x).width))
  let recuo = if largura == 0pt { 0pt } else { largura + 0.5em }
  show outline.entry: it => context {
    let numero = if it.element.numbering == none { [] } else { destaque-do-titulo(it.level, numbering(it.element.numbering, ..counter(heading).at(it.element.location()))) }
    block(above: 0.575em, below: 0.575em, link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#destaque-do-titulo(it.level, it.body()) #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#it.page()]))
  }
  outline(title: none, depth: 5)
  }
}
#pagebreak(to: "odd")

#metadata("texto") <apud-texto>
#heading(level: 1, numbering: none, outlined: false)[10 anos de "acolhimento" \#1 \& \*cuidado\*: um relato\_de estágio]

Um parágrafo antes do primeiro capítulo #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, João Pedro. "#strong[#"Psicologia clínica"]#": fundamentos e prática. 2. ed. Petrópolis: Vozes, 2019."#" p. 15"#"."]\.#footnote[A nota de antes do primeiro capítulo\.]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 100%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[Figura 0\.1 – Fluxo do acolhimento]
#block(above: 0pt, below: 0pt)[#image("/imagens/0-6a4e80a049583610.png", width: 100%)]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Elaborado pelo próprio autor]
]))

#pagebreak(weak: true, to: "odd")
#counter(footnote).update(0)
#heading(level: 1, numbering: (..n) => "1")[Introdução]

O acolhimento é a primeira forma de cuidado #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, João Pedro. "#strong[#"Psicologia clínica"]#": fundamentos e prática. 2. ed. Petrópolis: Vozes, 2019."#" p. 15"#"."]\.#footnote[A primeira nota do capítulo 1\.] Volta a dizer o mesmo #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, 2019, p. 16"#"."]\.

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Elaborado pelo próprio autor]
  ] })
  let junta = measure(embaixo).height + measure(table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[Março], table.cell(colspan: 1)[12],), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)
  let ultima = 1 + if topo { 1 } else { 0 }
  table(columns: (..colunas, 0pt), stroke: (x, y) => if y == ultima and x < 2 { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    table.header(repeat: true, ..if topo { (table.cell(colspan: 2, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); Tabela 1\.1 – Atendimentos por mês #context {
  let ini = locate(<apud-tabela-1.1-inicio>).page()
  let fim = locate(<apud-tabela-1.1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 2, stroke: 0.5pt), [Mês], [Atendimentos], table.cell(inset: 0pt)[], table.hline(end: 2, stroke: 0.5pt),),
    [#metadata(none)<apud-tabela-1.1-inicio>#metadata(none)<apud-tabela-1.1-fim>Março], [12], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
})
  let natural = measure(grade((auto,) * 2, topo: false), width: espaco.width).width
  let doTitulo = measure([Tabela 1\.1 – Atendimentos por mês], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 2) } else { grade((auto,) * 2) }
  align(center, block(width: largura)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, final)
])
})]

#pagebreak(weak: true, to: "odd")
#counter(footnote).update(0)
#heading(level: 1, numbering: (..n) => "2")[Método]

Foram dez meses\, segundo #metadata("apud-obra")Lima\, Costa e Reis#h(0pt, weak: true)#footnote[#"LIMA, Ana; COSTA, Bruno; REIS, Carla. "#strong[#"Saúde mental na atenção básica"]#". Porto Alegre: Artmed, 2018."#" p. 20"#"."]\.#footnote[A primeira nota do capítulo 2\.] E de novo #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, João Pedro. "#strong[#"Psicologia clínica"]#": fundamentos e prática. 2. ed. Petrópolis: Vozes, 2019."#" p. 17"#"."]\.

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 100%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[Figura 2\.1 – Outro fluxo]
#block(above: 0pt, below: 0pt)[#image("/imagens/0-6a4e80a049583610.png", width: 100%)]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Elaborado pelo próprio autor]
]))

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Elaborado pelo próprio autor]
  ] })
  let junta = measure(embaixo).height + measure(table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[A], table.cell(colspan: 1)[5],), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)
  let ultima = 1 + if topo { 1 } else { 0 }
  table(columns: (..colunas, 0pt), stroke: (x, y) => if y == ultima and x < 2 { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    table.header(repeat: true, ..if topo { (table.cell(colspan: 2, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); Tabela 2\.1 – Participantes #context {
  let ini = locate(<apud-tabela-2.1-inicio>).page()
  let fim = locate(<apud-tabela-2.1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 2, stroke: 0.5pt), [Grupo], [Total], table.cell(inset: 0pt)[], table.hline(end: 2, stroke: 0.5pt),),
    [#metadata(none)<apud-tabela-2.1-inicio>#metadata(none)<apud-tabela-2.1-fim>A], [5], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
})
  let natural = measure(grade((auto,) * 2, topo: false), width: espaco.width).width
  let doTitulo = measure([Tabela 2\.1 – Participantes], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 2) } else { grade((auto,) * 2) }
  align(center, block(width: largura)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, final)
])
})]

#pagebreak(weak: true, to: "odd")
#align(center, heading(level: 1, numbering: none, outlined: true)[REFERÊNCIAS])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 0pt, leading: 0em, spacing: 1 * 1.15em)
  set block(spacing: 1 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"LIMA, Ana; COSTA, Bruno; REIS, Carla. "#strong[#"Saúde mental na atenção básica"]#". Porto Alegre: Artmed, 2018."])
  block(par[#"SILVA, João Pedro. "#strong[#"Psicologia clínica"]#": fundamentos e prática. 2. ed. Petrópolis: Vozes, 2019."])
}

