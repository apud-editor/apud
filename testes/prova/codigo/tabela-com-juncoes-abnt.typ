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
  show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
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
  show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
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
    block(above: 0.575em, below: 0.575em, link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#destaque-do-titulo(it.level, it.body()) #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#it.page()]))
  }
  outline(title: none, depth: 5)
  }
}
#pagebreak()

#metadata("texto") <apud-texto>
#set text(hyphenate: auto)
#show heading: set text(hyphenate: false)
#show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "1")[Tabelas]

As tabelas abaixo juntam células\, alinham algumas células à direita e têm um fio a mais\.

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 2, ((x: 0, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Região])), (x: 1, y: 0, colunas: 2, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Atendimentos])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2025])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2026])), (x: 0, y: 2, colunas: 1, linhas: 2, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Norte])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([32])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([41])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([18])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([22])), (x: 0, y: 4, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Sul])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([27])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30])), (x: 0, y: 5, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#strong[Total]])), (x: 1, y: 5, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([77])), (x: 2, y: 5, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([93])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Registro do serviço \(2026\)]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -5, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[#strong[Total]], table.cell(colspan: 1)[77], table.cell(colspan: 1)[93],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 3 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 3, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); Tabela 1 – Atendimentos por região e ano #context {
  let ini = locate(<apud-tabela-1-inicio>).page()
  let fim = locate(<apud-tabela-1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 3, stroke: 0.5pt), table.cell(rowspan: 2)[Região], table.cell(colspan: 2)[Atendimentos], table.cell(inset: 0pt)[], [2025], [2026], table.cell(inset: 0pt)[],  table.hline(end: 3, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    table.cell(rowspan: 2)[#metadata(none)<apud-tabela-1-inicio>Norte], table.cell(align: right)[32], [41], table.cell(inset: 0pt)[], table.cell(align: right)[18], [22], table.cell(inset: 0pt)[], [Sul], table.cell(align: right)[27], [30], table.cell(inset: 0pt)[], [#metadata(none)<apud-tabela-1-fim>#strong[Total]], table.cell(align: right)[77], [93], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.hline(y: 5 + if topo { 1 } else { 0 }, end: 3, stroke: 0.5pt),
    table.hline(y: 6 + if topo { 1 } else { 0 }, end: 3, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 3, topo: false), width: espaco.width).width
  let doTitulo = measure([Tabela 1 – Atendimentos por região e ano], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 3) } else { grade((auto,) * 3) }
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

Um parágrafo depois da tabela\.

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 2, ((x: 0, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Região])), (x: 1, y: 0, colunas: 2, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Atendimentos])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2025])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2026])), (x: 0, y: 2, colunas: 1, linhas: 2, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Norte])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([32])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([41])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([18])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([22])), (x: 0, y: 4, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Sul])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([27])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30])), (x: 0, y: 5, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#strong[Total]])), (x: 1, y: 5, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([77])), (x: 2, y: 5, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([93])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Registro do serviço \(2026\)]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -5, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[#strong[Total]], table.cell(colspan: 1)[77], table.cell(colspan: 1)[93],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: 0.5pt, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 3 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 3, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em), stroke: none)[#set par(leading: 0.575em, spacing: 0.575em); Tabela 2 – Atendimentos por região e ano #context {
  let ini = locate(<apud-tabela-2-inicio>).page()
  let fim = locate(<apud-tabela-2-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () },  table.cell(rowspan: 2)[Região], table.cell(colspan: 2)[Atendimentos], table.cell(inset: 0pt, stroke: none)[], [2025], [2026], table.cell(inset: 0pt, stroke: none)[],  ); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    table.cell(rowspan: 2)[#metadata(none)<apud-tabela-2-inicio>Norte], table.cell(align: right)[32], [41], table.cell(inset: 0pt, stroke: none)[], table.cell(align: right)[18], [22], table.cell(inset: 0pt, stroke: none)[], [Sul], table.cell(align: right)[27], [30], table.cell(inset: 0pt, stroke: none)[], [#metadata(none)<apud-tabela-2-fim>#strong[Total]], table.cell(align: right)[77], [93], table.cell(inset: 0pt, stroke: none, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.vline(x: 3, start: if topo { 1 } else { 0 }, end: 6 + if topo { 1 } else { 0 }, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, align: left, stroke: (top: 0.5pt, rest: none))[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 3, topo: false), width: espaco.width).width
  let doTitulo = measure([Tabela 2 – Atendimentos por região e ano], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 3) } else { grade((auto,) * 3) }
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

Um parágrafo depois da tabela\.

