#set document(title: "O acolhimento em saúde mental")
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
  set text(size: 10pt, hyphenate: auto)
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: 0pt)
  grid(columns: (auto, 1fr), column-gutter: 0.2em, super(n), it.note.body)
}
#let apud-nota-de-fim(n, propria, corpo) = {
  let entre = 0em
  set text(size: 10pt, hyphenate: auto)
  set par(justify: true, leading: entre, spacing: entre, first-line-indent: 0pt)
  block(spacing: entre, grid(columns: (auto, 1fr), column-gutter: 0.2em, super(n), corpo))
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
  let numeros = (destaque-do-titulo(1, [1]), destaque-do-titulo(1, [2]), destaque-do-titulo(2, [2\.1]), destaque-do-titulo(3, [2\.1\.1]), destaque-do-titulo(4, [2\.1\.1\.1]), destaque-do-titulo(5, [2\.1\.1\.1\.1]), destaque-do-titulo(4, [2\.1\.1\.2]), destaque-do-titulo(2, [2\.2]), destaque-do-titulo(1, [3]))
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
#set text(hyphenate: auto)
#show heading: set text(hyphenate: false)
#show regex("\b\p{Lu}{2,}\b"): set text(hyphenate: false)
#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "1")[Introdução]

O acolhimento é a primeira forma de cuidado oferecida a quem chega a um serviço de saúde mental #metadata("apud-obra")#h(0pt, weak: true)#super[1]\. Segundo #metadata("apud-obra")Lima\, Costa e Reis#h(0pt, weak: true)#super[2]\, ele começa antes da primeira consulta\. A Lei da Reforma Psiquiátrica redirecionou o modelo assistencial para serviços abertos #metadata("apud-obra")#h(0pt, weak: true)#super[3]\.

Este relato está dividido em três partes\:

#alinea(1.25cm, [a\)], [a descrição do serviço e das atividades\;])
#alinea(1.25cm, [b\)], [a discussão sobre o acolhimento\, que se divide em\:])
#alinea(1.25cm + 1 * 1.25cm, [—], [escuta inicial\;])
#alinea(1.25cm + 1 * 1.25cm, [—], [encaminhamento\;])
#alinea(1.25cm, [c\)], [as considerações finais\.])

#align(center, heading(level: 1, numbering: none, outlined: false)[Notas])
#apud-nota-de-fim("1", none, [#"SILVA, João Pedro. "#strong[#"Psicologia clínica"]#": fundamentos e prática. 2. ed. Petrópolis: Vozes, 2019."#" p. 15"#"."])
#apud-nota-de-fim("2", none, [#"LIMA, Ana; COSTA, Bruno; REIS, Carla. "#strong[#"Saúde mental na atenção básica"]#". Porto Alegre: Artmed, 2018."])
#apud-nota-de-fim("3", none, [#"BRASIL. "#strong[#"Lei nº 10.216, de 6 de abril de 2001"]#". Dispõe sobre a proteção e os direitos das pessoas portadoras de transtornos mentais e redireciona o modelo assistencial em saúde mental. Brasília, DF: Presidência da República, 2001. Disponível em: "#link("https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10216.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/leis"]#box[#"/leis"]#box[#"_2001"]#box[#"/l10216"]#box[#".htm"]]#". Acesso em: 15 maio 2025."])

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "2")[Desenvolvimento]

#heading(level: 2, numbering: (..n) => "2.1")[O serviço de saúde mental]

O serviço atende adultos com sofrimento psíquico intenso e segue as diretrizes da formação em psicologia #metadata("apud-obra")#h(0pt, weak: true)#super[4]\. Dados nacionais mostram a distribuição dos profissionais pelo país #metadata("apud-obra")#h(0pt, weak: true)#super[5]\.#super[6]

#heading(level: 3, numbering: (..n) => "2.1.1")[Atividades realizadas]

#heading(level: 4, numbering: (..n) => "2.1.1.1")[Escuta inicial]

#heading(level: 5, numbering: (..n) => "2.1.1.1.1")[Primeiros contatos]

Nos primeiros contatos\, a escuta qualificada orienta a conduta da equipe #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#super[7]\. Uma usuária descreveu assim a chegada ao serviço\: “aqui ninguém me apressou” \(Usuária A\)\. O supervisor lembrou que o primeiro atendimento define o vínculo \(R\. Melo\, comunicação pessoal\, 3 de março de 2026\)\.

#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 100%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[#metadata(none) <apud-ilustracao-1>Figura 1 – Fluxo do acolhimento no serviço]
#block(above: 0pt, below: 0pt)[#image("/imagens/0-6a4e80a049583610.png", width: 100%)]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Elaborado pelo próprio autor]
]))

]

#heading(level: 4, numbering: (..n) => "2.1.1.2")[Encaminhamento]

A rede de atenção psicossocial depende da articulação entre serviços #metadata("apud-obra")#h(0pt, weak: true)#super[8]\. A avaliação inicial pode usar instrumentos padronizados #metadata("apud-obra")#h(0pt, weak: true)#super[9]\, com cuidado para não reduzir o sujeito ao diagnóstico\, como lembram #metadata("apud-obra")Alves\, Brito\, Cunha e Dias#h(0pt, weak: true)#super[10]\.

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Registro do serviço \(2026\)]
  ] })
  let junta = measure(embaixo).height + measure(table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[Abril], table.cell(colspan: 1)[41],), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)
  let ultima = 2 + if topo { 1 } else { 0 }
  table(columns: (..colunas, 0pt), stroke: (x, y) => if y == ultima and x < 2 { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    table.header(repeat: true, ..if topo { (table.cell(colspan: 2, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-2>Tabela 1 – Atendimentos de acolhimento por mês #context {
  let ini = locate(<apud-tabela-1-inicio>).page()
  let fim = locate(<apud-tabela-1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 2, stroke: 0.5pt), [Mês], [Atendimentos], table.cell(inset: 0pt)[], table.hline(end: 2, stroke: 0.5pt),),
    [#metadata(none)<apud-tabela-1-inicio>Março], [32], table.cell(inset: 0pt)[], [#metadata(none)<apud-tabela-1-fim>Abril], [41], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
})
  let natural = measure(grade((auto,) * 2, topo: false), width: espaco.width).width
  let doTitulo = measure([#metadata(none) <apud-ilustracao-2>Tabela 1 – Atendimentos de acolhimento por mês], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 2) } else { grade((auto,) * 2) }
  align(center, block(width: largura)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, final)
])
})]
  let altura = measure(width: largura, tabela(false)).height
  tabela(not (altura <= 700pt))
}

]

#heading(level: 2, numbering: (..n) => "2.2")[O acolhimento como prática clínica]

Para #metadata("apud-obra")Dias e Lopes#h(0pt, weak: true)#super[11]\, o vínculo terapêutico se constrói “na regularidade do encontro e na confiança de que o serviço estará lá” #metadata("apud-obra")#h(0pt, weak: true)#super[12]\. Grupos terapêuticos também favorecem esse vínculo #metadata("apud-obra")#h(0pt, weak: true)#super[13]\.

O conceito de pulsão já aparecia nos primeiros textos metapsicológicos #metadata("apud-obra")#h(0pt, weak: true)#super[14]\. A diferença entre psicopatologia e psicoterapia também é discutida por autores com o mesmo sobrenome #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#super[15]\. A pesquisa clínica tem uma longa tradição de orientação não diretiva #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#super[16]\.

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
O acolhimento não é uma etapa\, um lugar ou uma pessoa\: é uma postura ética que atravessa todo o serviço\. Ele exige que cada profissional se pergunte\, a cada atendimento\, o que aquela pessoa precisa e o que o serviço pode oferecer\, sem reduzir o sofrimento a uma queixa a ser triada e encaminhada #metadata("apud-obra")#h(0pt, weak: true)#super[17]\.
])

A supervisão clínica ajuda o estagiário a “sustentar o não saber diante do sofrimento do outro” #metadata("apud-obra")#h(0pt, weak: true)#super[18]\. Técnicas cognitivas podem complementar a escuta #metadata("apud-obra")#h(0pt, weak: true)#super[19]\.

Na universidade\, o sofrimento psíquico de estudantes tem crescido #metadata("apud-obra")#h(0pt, weak: true)#super[20]\. As normas de trabalhos acadêmicos também orientam como relatar essas experiências #metadata("apud-obra")#h(0pt, weak: true)#super[21]\. Relatos antigos de internação ajudam a entender o modelo que a reforma superou #metadata("apud-obra")#h(0pt, weak: true)#super[22]\, assim como cartas e diários de profissionais #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#super[23]\.

A população em situação de rua cresceu na última década #metadata("apud-obra")#h(0pt, weak: true)#super[24]\, e a proteção social a esse grupo ainda é frágil #metadata("apud-obra")#h(0pt, weak: true)#super[25]\. Discursos de gestores circulam em redes sociais #metadata("apud-obra")#h(0pt, weak: true)#super[26] e na imprensa #metadata("apud-obra")#h(0pt, weak: true)#super[27]\, e já foram estudados em eventos científicos #metadata("apud-obra")#h(0pt, weak: true)#super[28]\.

#align(center, heading(level: 1, numbering: none, outlined: false)[Notas])
#apud-nota-de-fim("4", none, [#"ASSOCIAÇÃO BRASILEIRA DE ENSINO DE PSICOLOGIA. "#strong[#"Diretrizes para o estágio em psicologia"]#". Brasília: ABEP, 2023."])
#apud-nota-de-fim("5", none, [#"INPSI. "#strong[#"Censo da psicologia no Brasil"]#". Rio de Janeiro: INPSI, 2011."])
#apud-nota-de-fim("6", none, [As atividades descritas foram autorizadas pela coordenação do serviço e pelo supervisor de estágio\. Ver #metadata("apud-obra")#"COSTA, Helena. O acolhimento no serviço de saúde mental. "#emph[#"In"]#": MELO, Rui; NUNES, Sara (org.). "#strong[#"Psicologia e saúde coletiva"]#": práticas no SUS. Porto Alegre: Artmed, 2021. p. 9-30."#" p. 8" e #context link(query(<apud-ilustracao-2>).first().location())[Tabela 1]\.])
#apud-nota-de-fim("7", none, [#"SOUZA, Maria. "#strong[#"Clínica ampliada"]#". São Paulo: Hucitec, 2020a"#"; "#"SOUZA, Maria. "#strong[#"Escuta qualificada"]#". São Paulo: Hucitec, 2020b."])
#apud-nota-de-fim("8", none, [#"COSTA, 2021, p. 12"#"."])
#apud-nota-de-fim("9", none, [#"ALVES, Ana Maria; BRITO, Bruno; CUNHA, Carla; DIAS, Davi. "#strong[#"Avaliação psicológica"]#". São Paulo: Summus, 2022."])
#apud-nota-de-fim("10", none, [#"ALVES; BRITO; CUNHA; DIAS, 2022, p. 40"#"."])
#apud-nota-de-fim("11", none, [#"DIAS, Eva; LOPES, Ivo. Vínculo terapêutico na atenção psicossocial. "#strong[#"Psicologia em Estudo"]#", Maringá, v. 10, n. 2, p. 1-15, mar. 2025. DOI: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Disponível em: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Acesso em: 15 maio 2025."#" p. 4"#"."])
#apud-nota-de-fim("12", none, [#"DIAS; LOPES, 2025, p. 4"#"."])
#apud-nota-de-fim("13", none, [#"FERRAZ, Lia. Grupos terapêuticos com adolescentes. "#strong[#"Revista Brasileira de Psicoterapia"]#", Porto Alegre, v. 26, e2024017, 2024."])
#apud-nota-de-fim("14", none, [#"Freud, 1915 "#emph[#"apud"]#" COSTA, 2021, p. 12"#"."])
#apud-nota-de-fim("15", none, [#"SILVA, José. "#strong[#"Psicopatologia descritiva"]#". Barueri: Manole, 2021"#"; "#"SILVA, Marta. "#strong[#"Psicoterapia breve"]#". Barueri: Manole, 2021."])
#apud-nota-de-fim("16", none, [#"RUDIO, Franz. "#strong[#"Introdução ao projeto de pesquisa"]#". Petrópolis: Vozes, 2002"#"; "#"RUDIO, Franz. "#strong[#"Orientação não diretiva"]#". Petrópolis: Vozes, 2003."])
#apud-nota-de-fim("17", none, [#"SILVA, 2019, p. 47, grifo nosso"#"."])
#apud-nota-de-fim("18", none, [#"SMITH, John. "#strong[#"Clinical supervision in practice"]#". New York: Northfield Press, 2019."#" p. 4, tradução nossa"#"."])
#apud-nota-de-fim("19", none, [#"GARCIA, Paulo. "#strong[#"Terapia cognitiva"]#". Novo Hamburgo: Sinopsys, 2015."#" local. 7"#"."])
#apud-nota-de-fim("20", none, [#"MORAIS, Tânia. "#strong[#"Saúde mental de estudantes universitários"]#". São Paulo: Portal Psicologia Hoje, 2 maio 2024. Disponível em: "#link("https://psicologiahoje.example.org/saude-mental-estudantes")[#box[#"https:"]#box[#"//"]#box[#"psicologiahoje"]#box[#".example"]#box[#".org"]#box[#"/saude"]#box[#"-mental"]#box[#"-estudantes"]]#". Acesso em: 15 maio 2025."])
#apud-nota-de-fim("21", none, [#"GUIA de normalização de trabalhos acadêmicos. Curitiba: Editora Universitária, 2025."#" p. 3"#"."])
#apud-nota-de-fim("22", none, [#"MOURA, Lúcia. "#strong[#"Memórias do hospício"]#". "#emph[#"[S. l.]"]#": Livraria Central, [201-?]."])
#apud-nota-de-fim("23", none, [#"NUNES, Teresa. "#strong[#"Diário de campo"]#". "#emph[#"[S. l.: s. n.]"]#", 2016"#"; "#"PINTO, Rosa. "#strong[#"Cartas a uma jovem terapeuta"]#". Recife: "#emph[#"[s. n.]"]#", 2017."])
#apud-nota-de-fim("24", none, [#"NOGUEIRA, Marcos. "#strong[#"Estimativa da população em situação de rua no Brasil"]#". Brasília: Instituto de Pesquisa Social, 2023. (Nota Técnica, n. 103)."])
#apud-nota-de-fim("25", none, [#"FREITAS, Lucas Moreira de. "#strong[#"A proteção social à população em situação de rua"]#": entre o direito e a tutela. 2017. 312 f. Tese (Doutorado em Serviço Social) – Universidade Estadual de Londrina, Londrina, 2017. Disponível em: "#link("https://repositorio.example.org/freitas2017")[#box[#"https:"]#box[#"//"]#box[#"repositorio"]#box[#".example"]#box[#".org"]#box[#"/freitas2017"]]#". Acesso em: 20 maio 2026."])
#apud-nota-de-fim("26", none, [#"PRADO, Juliana. "#strong[#"Acolhimento na orla: nossa equipe está nas ruas"]#". "#emph[#"[S. l.]"]#", 16 fev. 2025. Instagram: @juprado. Disponível em: "#link("https://www.instagram.com/reel/exemplo/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/exemplo"]#box[#"/"]]#". Acesso em: 20 maio 2026."])
#apud-nota-de-fim("27", none, [#"ABRIGO municipal amplia vagas no inverno. "#strong[#"Jornal do Litoral"]#", Itajaí, 3 jul. 2024. Disponível em: "#link("https://jornaldolitoral.example.org/abrigo")[#box[#"https:"]#box[#"//"]#box[#"jornaldolitoral"]#box[#".example"]#box[#".org"]#box[#"/abrigo"]]#". Acesso em: 3 jul. 2024."])
#apud-nota-de-fim("28", none, [#"TELES, Luísa; ANDRADE, Marcos. Categorizações de pessoas em situação de rua. "#emph[#"In"]#": SEMINÁRIO DE POLÍTICAS PÚBLICAS, 20., 2024, Diamantina. "#strong[#"Anais"]#" [...]. Belo Horizonte: Editora do Seminário, 2024. p. 15-30. Disponível em: "#link("https://anais.example.org/teles2024.pdf")[#box[#"https:"]#box[#"//"]#box[#"anais"]#box[#".example"]#box[#".org"]#box[#"/teles2024"]#box[#".pdf"]]#". Acesso em: 20 maio 2026."])

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "3")[Considerações finais]

O estágio mostrou que o acolhimento é uma prática de toda a equipe #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#super[29]\.

#align(center, heading(level: 1, numbering: none, outlined: false)[Notas])
#apud-nota-de-fim("29", none, [#"LIMA; COSTA; REIS, 2018; SILVA, 2019"#"."])

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[REFERÊNCIAS])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 0pt, leading: 0em, spacing: 1 * 1.15em)
  set block(spacing: 1 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"ABRIGO municipal amplia vagas no inverno. "#strong[#"Jornal do Litoral"]#", Itajaí, 3 jul. 2024. Disponível em: "#link("https://jornaldolitoral.example.org/abrigo")[#box[#"https:"]#box[#"//"]#box[#"jornaldolitoral"]#box[#".example"]#box[#".org"]#box[#"/abrigo"]]#". Acesso em: 3 jul. 2024."])
  block(par[#"ALVES, Ana Maria; BRITO, Bruno; CUNHA, Carla; DIAS, Davi. "#strong[#"Avaliação psicológica"]#". São Paulo: Summus, 2022."])
  block(par[#"ASSOCIAÇÃO BRASILEIRA DE ENSINO DE PSICOLOGIA. "#strong[#"Diretrizes para o estágio em psicologia"]#". Brasília: ABEP, 2023."])
  block(par[#"BRASIL. "#strong[#"Lei nº 10.216, de 6 de abril de 2001"]#". Dispõe sobre a proteção e os direitos das pessoas portadoras de transtornos mentais e redireciona o modelo assistencial em saúde mental. Brasília, DF: Presidência da República, 2001. Disponível em: "#link("https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10216.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/leis"]#box[#"/leis"]#box[#"_2001"]#box[#"/l10216"]#box[#".htm"]]#". Acesso em: 15 maio 2025."])
  block(par[#"COSTA, Helena. O acolhimento no serviço de saúde mental. "#emph[#"In"]#": MELO, Rui; NUNES, Sara (org.). "#strong[#"Psicologia e saúde coletiva"]#": práticas no SUS. Porto Alegre: Artmed, 2021. p. 9-30."])
  block(par[#"DIAS, Eva; LOPES, Ivo. Vínculo terapêutico na atenção psicossocial. "#strong[#"Psicologia em Estudo"]#", Maringá, v. 10, n. 2, p. 1-15, mar. 2025. DOI: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Disponível em: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Acesso em: 15 maio 2025."])
  block(par[#"FERRAZ, Lia. Grupos terapêuticos com adolescentes. "#strong[#"Revista Brasileira de Psicoterapia"]#", Porto Alegre, v. 26, e2024017, 2024."])
  block(par[#"FREITAS, Lucas Moreira de. "#strong[#"A proteção social à população em situação de rua"]#": entre o direito e a tutela. 2017. 312 f. Tese (Doutorado em Serviço Social) – Universidade Estadual de Londrina, Londrina, 2017. Disponível em: "#link("https://repositorio.example.org/freitas2017")[#box[#"https:"]#box[#"//"]#box[#"repositorio"]#box[#".example"]#box[#".org"]#box[#"/freitas2017"]]#". Acesso em: 20 maio 2026."])
  block(par[#"GARCIA, Paulo. "#strong[#"Terapia cognitiva"]#". Novo Hamburgo: Sinopsys, 2015."])
  block(par[#"GUIA de normalização de trabalhos acadêmicos. Curitiba: Editora Universitária, 2025."])
  block(par[#"INPSI. "#strong[#"Censo da psicologia no Brasil"]#". Rio de Janeiro: INPSI, 2011."])
  block(par[#"LIMA, Ana; COSTA, Bruno; REIS, Carla. "#strong[#"Saúde mental na atenção básica"]#". Porto Alegre: Artmed, 2018."])
  block(par[#"MORAIS, Tânia. "#strong[#"Saúde mental de estudantes universitários"]#". São Paulo: Portal Psicologia Hoje, 2 maio 2024. Disponível em: "#link("https://psicologiahoje.example.org/saude-mental-estudantes")[#box[#"https:"]#box[#"//"]#box[#"psicologiahoje"]#box[#".example"]#box[#".org"]#box[#"/saude"]#box[#"-mental"]#box[#"-estudantes"]]#". Acesso em: 15 maio 2025."])
  block(par[#"MOURA, Lúcia. "#strong[#"Memórias do hospício"]#". "#emph[#"[S. l.]"]#": Livraria Central, [201-?]."])
  block(par[#"NOGUEIRA, Marcos. "#strong[#"Estimativa da população em situação de rua no Brasil"]#". Brasília: Instituto de Pesquisa Social, 2023. (Nota Técnica, n. 103)."])
  block(par[#"NUNES, Teresa. "#strong[#"Diário de campo"]#". "#emph[#"[S. l.: s. n.]"]#", 2016."])
  block(par[#"PINTO, Rosa. "#strong[#"Cartas a uma jovem terapeuta"]#". Recife: "#emph[#"[s. n.]"]#", 2017."])
  block(par[#"PRADO, Juliana. "#strong[#"Acolhimento na orla: nossa equipe está nas ruas"]#". "#emph[#"[S. l.]"]#", 16 fev. 2025. Instagram: @juprado. Disponível em: "#link("https://www.instagram.com/reel/exemplo/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/exemplo"]#box[#"/"]]#". Acesso em: 20 maio 2026."])
  block(par[#"RUDIO, Franz. "#strong[#"Introdução ao projeto de pesquisa"]#". Petrópolis: Vozes, 2002."])
  block(par[#"RUDIO, Franz. "#strong[#"Orientação não diretiva"]#". Petrópolis: Vozes, 2003."])
  block(par[#"SILVA, João Pedro. "#strong[#"Psicologia clínica"]#": fundamentos e prática. 2. ed. Petrópolis: Vozes, 2019."])
  block(par[#"SILVA, José. "#strong[#"Psicopatologia descritiva"]#". Barueri: Manole, 2021."])
  block(par[#"SILVA, Marta. "#strong[#"Psicoterapia breve"]#". Barueri: Manole, 2021."])
  block(par[#"SMITH, John. "#strong[#"Clinical supervision in practice"]#". New York: Northfield Press, 2019."])
  block(par[#"SOUZA, Maria. "#strong[#"Clínica ampliada"]#". São Paulo: Hucitec, 2020a."])
  block(par[#"SOUZA, Maria. "#strong[#"Escuta qualificada"]#". São Paulo: Hucitec, 2020b."])
  block(par[#"TELES, Luísa; ANDRADE, Marcos. Categorizações de pessoas em situação de rua. "#emph[#"In"]#": SEMINÁRIO DE POLÍTICAS PÚBLICAS, 20., 2024, Diamantina. "#strong[#"Anais"]#" [...]. Belo Horizonte: Editora do Seminário, 2024. p. 15-30. Disponível em: "#link("https://anais.example.org/teles2024.pdf")[#box[#"https:"]#box[#"//"]#box[#"anais"]#box[#".example"]#box[#".org"]#box[#"/teles2024"]#box[#".pdf"]]#". Acesso em: 20 maio 2026."])
}

