// Gerado pelo Apud com o modelo ABNT 2025, revisão 39.
#set document(title: "O cuidado na atenção básica")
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

#align(center, heading(level: 1, numbering: none, outlined: false)[RESUMO])
#{
  set text(lang: "pt", region: "BR")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [Este artigo trata do cuidado na atenção básica\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  [#strong[Palavras\-chave\:] cuidado\; saúde\.]
}

#metadata("texto") <apud-texto>
#heading(level: 1, numbering: (..n) => "1")[Introdução]

A primeira frase do texto do artigo\.

#heading(level: 1, numbering: (..n) => "2")[Referencial teórico]

#heading(level: 1, numbering: (..n) => "3")[Método]

#heading(level: 2, numbering: (..n) => "3.1")[Participantes ou material]

#heading(level: 2, numbering: (..n) => "3.2")[Instrumentos e procedimentos]

#heading(level: 2, numbering: (..n) => "3.3")[Análise dos dados]

#heading(level: 1, numbering: (..n) => "4")[Resultados]

#heading(level: 1, numbering: (..n) => "5")[Discussão]

#heading(level: 1, numbering: (..n) => "6")[Considerações finais]

