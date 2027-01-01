// Gerado pelo Apud com o modelo ABNT 2025, revisão 39.
#set document(title: "Acolhimento na clínica-escola")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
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
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto, 2fr, auto), align(center)[Universidade do Vale do Itajaí \
Psicologia], [], align(center)[Ana Souza], [], align(center)[#strong[Acolhimento na clínica\-escola]], [], align(center)[Itajaí \
2026])
})
#pagebreak()

#counter(page).update(1)
#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto), align(center)[Ana Souza], [], stack(align(center)[#strong[Acolhimento na clínica\-escola]], v(2 * 1.725em), pad(left: 50%, {
  set par(justify: true, leading: 0em)
  [Relatório de estágio apresentado ao curso de Psicologia da Universidade do Vale do Itajaí\, como requisito parcial para aprovação no estágio\.]
}), v(1 * 1.725em), pad(left: 50%, {
  set par(justify: true, leading: 0em)
  [Orientador\(a\)\: Maria Lima]
})), [], align(center)[Itajaí \
2026])
})
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[RESUMO])
#{
  set text(lang: "pt", region: "BR")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [Um estudo de caso sobre o acolhimento\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  [#strong[Palavras\-chave\:] acolhimento\; clínica\-escola\.]
}
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[SUMÁRIO])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  context {
  let numeros = (destaque-do-titulo(1, [1]), destaque-do-titulo(1, [2]), destaque-do-titulo(1, [3]), destaque-do-titulo(2, [3\.1]), destaque-do-titulo(2, [3\.2]), destaque-do-titulo(2, [3\.3]), destaque-do-titulo(2, [3\.4]), destaque-do-titulo(1, [4]), destaque-do-titulo(2, [4\.1]), destaque-do-titulo(2, [4\.2]), destaque-do-titulo(2, [4\.3]), destaque-do-titulo(1, [5]), destaque-do-titulo(1, [6]))
  let largura = calc.max(0pt, ..numeros.map(x => measure(x).width))
  let recuo = if largura == 0pt { 0pt } else { largura + 0.5em }
  show outline.entry: it => context {
    let numero = if it.element.numbering == none { [] } else { destaque-do-titulo(it.level, numbering(it.element.numbering, ..counter(heading).at(it.element.location()))) }
    block(above: 0.575em, below: 0.575em, link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#destaque-do-titulo(it.level, it.body()) #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#it.page()]))
  }
  outline(title: none, depth: 5)
  }
}
#pagebreak()

#metadata("texto") <apud-texto>
#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "1")[Introdução]

O acolhimento é a primeira escuta do serviço\.

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "2")[Referencial teórico]

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "3")[Método]

#heading(level: 2, numbering: (..n) => "3.1")[Tipo de estudo]

#heading(level: 2, numbering: (..n) => "3.2")[Participante e contexto]

#heading(level: 2, numbering: (..n) => "3.3")[Procedimentos]

#heading(level: 2, numbering: (..n) => "3.4")[Cuidados éticos]

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "4")[Apresentação do caso]

#heading(level: 2, numbering: (..n) => "4.1")[Identificação e queixa]

#heading(level: 2, numbering: (..n) => "4.2")[História e contexto]

#heading(level: 2, numbering: (..n) => "4.3")[Intervenção ou acompanhamento]

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "5")[Discussão]

O caso mostra que a escuta muda o percurso\.

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "6")[Considerações finais]

