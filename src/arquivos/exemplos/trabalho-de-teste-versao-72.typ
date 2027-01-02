// Gerado pelo Apud com o modelo ABNT 2025, revisão 48.
#let apud-letra-do-codigo(corpo, grosso: false, inclinado: false) = text(font: if grosso { ("Liberation Mono",) } else { ("Liberation Mono",) }, weight: if grosso { "bold" } else { "regular" }, style: if inclinado { "italic" } else { "normal" }, lang: "zxx", ligatures: false, hyphenate: false, corpo)
#let apud-cn(t) = apud-letra-do-codigo(t, grosso: true)
#let apud-ci(t) = apud-letra-do-codigo(t, inclinado: true)
#let apud-cc(cor, t) = text(fill: rgb(cor), t)
#let apud-trecho(t, grosso: false, inclinado: false) = { set text(font: ("Liberation Mono",), size: 1em - 1.5pt, style: if inclinado { "italic" } else { "normal" }, lang: "zxx", ligatures: false, hyphenate: false); if grosso { apud-letra-do-codigo(t, grosso: true, inclinado: inclinado) } else { t } }
#let apud-seta = box(width: 1.2em, height: 0.8em, place(top + left, curve(stroke: (thickness: 0.05em, paint: luma(45%), cap: "round", join: "round"), curve.move((0.28em, 0.26em)), curve.cubic((0.0em, 0.26em), (0.0em, 0.56em), (0.28em, 0.56em)), curve.line((0.82em, 0.56em)), curve.move((0.64em, 0.4em)), curve.line((0.82em, 0.56em)), curve.line((0.64em, 0.72em)))))
#let apud-l(corpo, coluna: 0em, presa: false, n: none, marca: none, recuo: 0em, resto: (), parte: false) = block(width: 100%, inset: (left: coluna), above: 0pt, below: 0pt, breakable: parte, sticky: presa, {
  if marca != none [#metadata(none)#label(marca)]
  if n != none [#metadata(n)<apud-numero-da-linha>]
  corpo
  for r in resto { block(above: 0pt, below: 0pt, pad(left: recuo, { apud-seta; r })) }
})
#let apud-codigo(corpo) = {
  set text(size: 10.5pt)
  set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, hanging-indent: 0pt, justify: false)
  set align(left)
  apud-letra-do-codigo(corpo)
}
#let apud-numeros-das-linhas() = { let folha = here().page(); for m in query(<apud-numero-da-linha>).filter(m => m.location().page() == folha) { let p = m.location().position(); place(top + left, dx: p.x - m.value.at(1) * 10.5pt, dy: p.y, box(width: (m.value.at(1) - 1.2) * 10.5pt, align(right, text(size: 10.5pt, fill: luma(40%), apud-letra-do-codigo(m.value.at(0)))))) } }
#let apud-tracos(nivel, passo, corpo) = if nivel == 0 { block(width: 100%, above: 0pt, below: 0pt, inset: (y: 0.08em), breakable: true, corpo) } else { block(width: 100%, above: 0pt, below: 0pt, inset: (left: passo * 0.3), breakable: true, block(width: 100%, above: 0pt, below: 0pt, stroke: (left: 0.5pt), inset: (left: passo * 0.7), breakable: true, apud-tracos(nivel - 1, passo, corpo))) }
#let apud-passo(corpo, nivel: 0, coluna: 0em, passo: 1.5em, n: none, marca: none, presa: false, parte: false) = block(width: 100%, inset: (left: coluna), above: 0pt, below: 0pt, breakable: parte, sticky: presa, apud-tracos(nivel, passo, {
  if n != none or marca != none { box({ if n != none [#metadata((n, (nivel * passo).to-absolute()))<apud-numero-do-passo>]; if marca != none [#metadata(none)#label(marca)] }) }
  corpo
}))
#let apud-numeros-dos-passos() = { let folha = here().page(); for m in query(<apud-numero-do-passo>).filter(m => m.location().page() == folha) { let p = m.location().position(); let x = p.x - m.value.at(1) - 9pt; place(top + left, dx: x - 4em, dy: p.y, box(width: 4em, align(right, text(size: 9.6pt, fill: luma(40%), top-edge: "baseline", bottom-edge: "baseline", m.value.at(0))))) } }
#set document(title: "Trabalho de teste do Apud x²")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
#set page(
  paper: "a4",
  margin: (inside: 3cm, outside: 2cm, top: 3cm, bottom: 2cm),
  binding: left,
  foreground: context { apud-numeros-das-linhas(); apud-numeros-dos-passos(); let i = query(<apud-texto>); if i.len() == 0 or here().page() >= i.first().location().page() { { if query(<apud-sem-numero>).all(x => x.location().page() != here().page()) { { if calc.odd(here().page()) { place(bottom + center, dy: -1.34cm, text(size: 10pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))) } else { place(top + left, dx: 2cm, dy: 2cm, text(size: 10pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))) }; { let apud-texto = query(<apud-texto>); let apud-titulos = query(heading.where(level: 1, outlined: true)).filter(h => h.location().page() <= here().page() and (apud-texto.len() == 0 or h.location().page() >= apud-texto.first().location().page())); if apud-titulos.len() == 0 { none } else { let apud-secao = { show footnote: none; apud-titulos.last().body }; place(top + left, dx: 3cm, dy: 2cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline")[#apud-secao]) } } } } } } },
)
#set text(font: ("Times New Roman", "Liberation Serif"), size: 12pt, lang: "en", top-edge: 0.8em, bottom-edge: -0.35em, hyphenate: false, overhang: false)
#set par(justify: true, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
#show math.equation: set text(font: ("STIX Two Math", "Latin Modern Math"), weight: "regular", style: "normal")
#let apud-formula-texto(corpo, negrito: false, italico: false, letra: none) = text(font: if letra == "maquina" { "Latin Modern Mono" } else if letra == "semSerifa" { "Liberation Sans" } else { ("Times New Roman", "Liberation Serif") }, weight: if negrito { "bold" } else { "regular" }, style: if italico { "italic" } else { "normal" }, corpo)
#let apud-formula-caixa(corpo) = box(stroke: 0.4pt, inset: 0.3em, text(top-edge: "bounds", bottom-edge: "bounds", corpo))
#let apud-formula(codigo, corpo) = math.equation(block: false, alt: codigo, corpo.body)
#let apud-formula-alta(codigo, corpo) = context {
  let vao = par.leading.to-absolute() * 0.36
  let poste = 20em.to-absolute()
  let altura(antes) = measure({ set par(leading: 0pt); antes; math.equation(block: false, corpo.body) }).height
  let fundo = altura(box(width: 0pt, height: poste)) - poste
  let cima = calc.max(0pt, altura(none) - fundo - vao)
  let baixo = calc.max(0pt, fundo - vao)
  box(width: 0pt, height: cima + baixo, baseline: baixo)
  sym.wj
  apud-formula(codigo, corpo)
}
#let apud-formula-codigo(codigo) = text(font: "Latin Modern Mono", weight: "regular", style: "normal", hyphenate: false, codigo)
#let apud-equacao(marca, linhas, numero: none, alinhada: true, fim: none, bloco: 0) = block(width: 100%, above: 0.575em + 0.6em, below: 0.575em + 0.6em, breakable: true, {
  set par(first-line-indent: 0pt, hanging-indent: 0pt, justify: false, leading: 0pt, spacing: 0pt)
  set align(left)
  set text(hyphenate: false)
  layout(tamanho => {
    let cabe = tamanho.width
    // Numa linha só, o número do conjunto é o dela.
    let (linhas, numero) = if linhas.len() == 1 and numero != none { (((..linhas.first(), numero: numero),), none) } else { (linhas, numero) }
    let fim-largura = if fim == none { 0pt } else { measure(fim).width + 0.5em.to-absolute() }
    let com-o-fim(n) = { n; h(0.5em); fim }
    // Os números das linhas abrem lugar para o sinal; sem número na última linha, ele é o dela.
    if fim != none and numero == none {
      linhas = linhas.enumerate().map(((k, l)) => (..l, numero: if k == linhas.len() - 1 { if l.numero == none { fim } else { com-o-fim(l.numero) } } else if l.numero == none { none } else { l.numero + h(fim-largura) }))
    }
    let conjunto-no-fim = if numero == none or fim == none { numero } else { com-o-fim(numero) }
    if fim != none and numero != none { numero = numero + h(fim-largura) }
    let folga = 1em.to-absolute()
    let entre = 0.4em.to-absolute()
    // A largura de cada célula, a de cada coluna e onde cada linha começa e acaba.
    let medidas = linhas.map(l => l.celulas.map(c => measure(c).width))
    let colunas = ()
    for m in medidas { for (i, x) in m.enumerate() { if i < colunas.len() { colunas.at(i) = calc.max(colunas.at(i), x) } else { colunas.push(x) } } }
    let total = colunas.sum(default: 0pt)
    let vaos = medidas.map(m => m.enumerate().map(((i, x)) => {
      let antes = if i > 0 and calc.even(i - 1) { 0pt } else if i > 0 { colunas.at(i - 1) - m.at(i - 1) } else { 0pt }
      let meu = if not alinhada { if false { 0pt } else { (total - x) / 2 } } else if calc.even(i) { colunas.at(i) - x } else { 0pt }
      antes + meu
    }))
    let larguras = medidas.zip(vaos).map(((m, v)) => m.sum(default: 0pt) + v.sum(default: 0pt))
    let escala = if total > cabe { cabe / total } else { 1 }
    let dos-numeros = linhas.map(l => if l.numero == none { 0pt } else { measure(l.numero).width })
    let do-conjunto = if numero == none { 0pt } else { measure(numero).width }
    let coluna-do-numero = calc.max(do-conjunto, ..dos-numeros)
    // A que nem sozinha cabe numa página se divide onde der: presa inteira, ela deixaria o título de antes para trás.
    let cabe-inteira = linhas.map(l => calc.max(..l.celulas.map(c => measure(c).height)) + entre).sum() <= tamanho.height
    // Até onde vai o que tem número ao lado: a equação toda, ou só as linhas numeradas.
    let com-numero = if numero != none { total } else { calc.max(0pt, ..larguras.zip(dos-numeros).map(((w, n)) => if n > 0pt { w } else { 0pt })) }
    let recuo = (cabe - total * escala) / 2
    if coluna-do-numero > 0pt and escala == 1 {
      if com-numero + coluna-do-numero + folga <= cabe and recuo + com-numero + coluna-do-numero + folga > cabe { recuo = calc.max(0pt, calc.min(cabe - total, (cabe - coluna-do-numero - com-numero) / 2)) }
    }
    let ao-lado(w, n) = recuo + w * escala + folga + n <= cabe + 0.01pt
    let conjunto-ao-lado = numero != none and ao-lado(total, do-conjunto)
    if escala < 1 [#metadata(bloco) <apud-equacao-larga>]
    // O número não é uma linha do texto: a numeração das linhas não o conta.
    let sozinho(n) = { set par.line(numbering: none); n }
    let embaixo(n, presa) = block(width: 100%, above: entre, below: 0pt, breakable: false, sticky: presa, align(right, sozinho(n)))
    for (k, l) in linhas.enumerate() {
      let ultima = k == linhas.len() - 1
      // A linha que fica na mesma página que a seguinte.
      let presa = not ultima and if linhas.len() <= 4 { cabe-inteira } else { k == 0 or k == linhas.len() - 2 }
      let formula = box(width: larguras.at(k) + 0.01pt, math.equation(block: false, alt: l.codigo, {
        for (i, c) in l.celulas.enumerate() { h(vaos.at(k).at(i)); c.body }
      }))
      if escala < 1 { formula = box(scale(x: escala * 100%, y: escala * 100%, origin: bottom + left, reflow: true, formula)) }
      let n = l.numero
      let junto = n != none and ao-lado(larguras.at(k), dos-numeros.at(k))
      let desce = (n != none and not junto) or (ultima and numero != none and not conjunto-ao-lado)
      let no-conjunto = ultima and conjunto-ao-lado
      // A haste dá a cada linha a altura de uma linha de texto, como o LaTeX faz.
      let conteudo = { box(width: 0pt, height: 1.06em, baseline: 0.32em); formula }
      let altura = measure(conteudo).height
      // Se a equação toda está na mesma coluna: a primeira linha dela e esta.
      let juntas(resultado) = context {
        let primeira = query(label(marca + "-0")).first().location().position()
        let aqui = query(label(marca + "-" + str(k))).first().location().position()
        resultado(primeira.page == aqui.page and calc.abs(primeira.x - aqui.x) < 1pt, aqui.y - primeira.y)
      }
      // O número que a linha leva: o dela ou, se a equação se partiu, o do conjunto.
      let da-linha = if junto { n } else if no-conjunto { juntas((sim, _) => if not sim { sozinho(conjunto-no-fim) } else if fim != none { sozinho(box(width: do-conjunto, align(right, fim))) }) }
      let espaco-dele = if junto { dos-numeros.at(k) } else if no-conjunto { do-conjunto } else { 0pt }
      block(width: 100%, above: if k == 0 { 0pt } else { entre }, below: 0pt, breakable: false, sticky: desce or presa, {
        place(top + left)[#metadata(k)#label(marca + "-" + str(k))]
        if no-conjunto {
          juntas((sim, caminho) => if sim { sozinho(place(top + right, dy: (altura - caminho) / 2 - 0.55em, numero)) })
        }
        h(recuo)
        conteudo
        if da-linha != none { h(1fr); box(width: espaco-dele, da-linha) }
      })
      if n != none and not junto { embaixo(n, presa) }
      if ultima and numero != none and not conjunto-ao-lado { embaixo(conjunto-no-fim, false) }
    }
  })
})
#let apud-subscrito(x) = sub(typographic: false, baseline: 0.16em, size: 0.65em, x)
#let apud-italico(corpo) = { set text(style: "italic"); show regex("[0-9()\[\]]+"): set text(style: "normal"); corpo }
#let apud-fim = { set text(style: "normal", weight: "regular"); box(width: 0.62em, height: 0.62em, stroke: (thickness: 0.045em, join: "miter")) }
#let apud-sublinhado(x) = underline(evade: false, offset: 0.12em, stroke: 0.05em, x)
#let apud-sublinhado-alto(x) = { set super(baseline: -0.453em); underline(evade: false, offset: 0.573em, stroke: 0.05em, x) }
#show underline.where(evade: true): it => { show underline.where(evade: false): dentro => dentro.body; it }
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
  block(width: 100%, above: 6.9pt + 1 * 20.7pt, below: 0.575em + 1 * 20.7pt, sticky: true, posicao-do-titulo(it.level, corpo))
}
#show heading: set text(size: 12pt, weight: "regular")
#show heading.where(level: 1): set text(size: 13pt)
#set footnote.entry(separator: box(height: 0.5em, line(length: 5cm, stroke: 0.5pt)), clearance: 1.225em, gap: 0em, indent: 0pt)
#let apud-notas = ("apud-nota-1": (tamanho: 8pt, entre: 0em),)
#show footnote.entry: it => {
  let n = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))
  let propria = if it.note.has("label") { apud-notas.at(str(it.note.label), default: none) } else { none }
  let entre = if propria == none { 0em } else { propria.entre }
  set text(size: if propria == none { 10pt } else { propria.tamanho }, hyphenate: auto)
  set par(justify: true, leading: entre, spacing: entre, first-line-indent: 0pt)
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
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto, 2fr, auto), stack(context {
  let logos = ((0cm, image("/imagens/3-09877616eb849ad1.png", width: 3cm)), (13cm, image("/imagens/0-6a4e80a049583610.png", width: 3cm)),)
  let alturas = logos.map(l => measure(l.at(1)).height)
  let altura = calc.max(..alturas)
  let esquerda = 0cm
  let sobe = 0cm
  block(width: 100%, height: calc.max(0pt, altura - sobe), logos.zip(alturas).map(((l, a)) => place(top + left, dx: l.at(0) - esquerda, dy: (altura - a) / 2 - sobe, box(height: a, l.at(1)))).join())
}, v(0.575em), align(center)[Universidade do Vale do Itajaí \
Psicologia]), [], align(center)[Ana Beatriz Souza], [], align(center)[#strong[Trabalho de teste do Apud #apud-formula("x^2", $attach(\u{1d465}, t: "2")$)]: o acolhimento em saúde mental num relato de estágio], [], align(center)[Itajaí \
2026])
})
#pagebreak(to: "odd")

#counter(page).update(1)
#block(width: 100%, height: 100%, {
  [#metadata(none)<apud-sem-numero>]
  []
})
#pagebreak(to: "odd")

#counter(page).update(1)
#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto), align(center)[Ana Beatriz Souza \
#strong[Trabalho de teste do Apud #apud-formula("x^2", $attach(\u{1d465}, t: "2")$)]: o acolhimento em saúde mental num relato de estágio], [], stack(v(1 * 1.725em), pad(left: 50%, {
  set par(justify: true, leading: 0em)
  [Advisor\: Profa\. Dra\. Marta Ribeiro \
Co\-advisor\: Carla Mendes]
})), [], align(center)[Volume único \
Itajaí \
2026])
})
#pagebreak()

#block(width: 100%, height: 100%, {
  align(bottom + center, image("/imagens/4-6cecd7090342361c.png", width: 12.5cm))
})
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[ERRATA])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  [#par[SOUZA\, Ana Beatriz\. #strong[Trabalho de teste do Apud]\: o acolhimento em saúde mental num relato de estágio\. 2026\. Trabalho de Conclusão de Curso \(Graduação em Psicologia\) – Universidade do Vale do Itajaí\, Itajaí\, 2026\.]
#v(1.725em)
]
  table(columns: (auto, auto, 1fr, 1fr), stroke: 0.5pt, inset: (x: 0.4em, y: 0.35em), align: left + top,
    table.header([Page], [Line], [For], [Read]),
    [12], [8], [acolhimeto], [acolhimento], [15], [21], [Lima \(2017\)], [Lima \(2018\)], [23], [3\-4], [#emph[setting] terapêutico], [enquadre terapêutico],
  )
}
#pagebreak(to: "odd")

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  grid(columns: (100%,), rows: (auto, 1fr, auto, 1fr, auto), align(center)[Ana Beatriz Souza], [], stack(align(center)[#strong[Trabalho de teste do Apud #apud-formula("x^2", $attach(\u{1d465}, t: "2")$)]: o acolhimento em saúde mental num relato de estágio], v(1 * 1.725em), align(center)[Approved on\: December 10\, 2026]), [], {
  set text(size: 12pt)
  set par(leading: 0.575em, spacing: 0.575em, justify: false, first-line-indent: 0pt)
  align(center, [#strong[Examination committee]])
  v(2 * 1.725em)
  align(center, block(width: 10cm, {
    set align(center)
    block(below: 0.4em, line(length: 100%, stroke: 0.5pt))
    [Profa\. Dra\. Marta Ribeiro – Advisor \
Universidade do Vale do Itajaí]
  }))
  v(2 * 1.725em)
  align(center, block(width: 10cm, {
    set align(center)
    block(below: 0.4em, line(length: 100%, stroke: 0.5pt))
    [Profa\. Ma\. Carla Mendes – Coorientadora \
Universidade do Vale do Itajaí]
  }))
  v(2 * 1.725em)
  align(center, block(width: 10cm, {
    set align(center)
    block(below: 0.4em, line(length: 100%, stroke: 0.5pt))
    [Prof\. Dr\. Rafael Prado – Membro externo \
Universidade Federal de Santa Catarina]
  }))
})
})
#pagebreak(to: "odd")

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  align(horizon, {
  set par(justify: true, leading: 0.575em, spacing: 0.575em)
  [Às equipes dos serviços de saúde mental\, que acolhem todos os dias\.]
})
})
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[ACKNOWLEDGMENTS])
À professora orientadora\, pela escuta atenta e pelas leituras do texto\.

Aos colegas de estágio e à equipe do serviço\, que abriram as portas para este trabalho\.
#pagebreak(to: "odd")

#block(width: 100%, height: 100%, {
  set par(first-line-indent: 0pt, justify: false)
  align(bottom, pad(left: 50%, {
  set par(justify: true, leading: 0.575em, spacing: 0.575em)
  [#text(lang: "en")[No one escapes the dream of flying\.]

#align(right)[Rubem Alves]]
}))
})
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[RESUMO])
#{
  set text(hyphenate: auto)
  show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
  set text(lang: "pt", region: "BR")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [Este trabalho relata a experiência de estágio em um serviço de saúde mental\, com foco no acolhimento das pessoas que chegam ao serviço\. Descreve as atividades de escuta inicial e de encaminhamento e discute o acolhimento como prática clínica\, a partir da literatura da #emph[reforma psiquiátrica] brasileira\. Conclui que o acolhimento é o primeiro momento do cuidado e pede escuta qualificada de toda a equipe\. A procura cresceu com #apud-formula-alta("x^2 + \\frac{1}{2}", $attach(\u{1d465}, t: "2")class("binary", \u{2b})class("normal", frac("1", "2"))$)\, e #strong[não] voltou a cair\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  block(width: 100%, above: 0em, below: 0.575em + 1 * 1.15em, [#strong[Palavras\-chave\:] acolhimento\; saúde mental\; estágio\; Psicologia\.#parbreak()])
}

#align(center, block(below: 1.725em)[#strong[Apud test work\: welcoming in mental health in an internship report]])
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
#pagebreak(to: "odd")

#align(center, block(below: 1.725em)[#strong[El acogimiento en salud mental\: relato de una experiencia de prácticas]])
#align(center, heading(level: 1, numbering: none, outlined: false)[RESUMEN])
#{
  set text(hyphenate: auto)
  show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
  set text(lang: "es")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [Este trabajo relata una experiencia de prácticas en un servicio de salud mental\, centrada en el acogimiento de las personas que llegan al servicio\. Describe las actividades de escucha inicial y de derivación y discute el acogimiento como práctica clínica\. Concluye que el acogimiento es el primer momento del cuidado\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  [#strong[Palabras clave\:] acogimiento\; salud mental\; prácticas\; Psicología\.]
}
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[LIST OF ILLUSTRATIONS])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  let prefixos = ([Listing 0\.1 — ], [Algorithm 0\.1 — ], [Listing 0\.2 — ], [Photograph 3\.I — ], [Photograph 3\.II — ], [Box 3\.I — ], [Box 3\.II — ], [Graph 4\.I — ])
  context {
  let medida(x) = measure(x + [|]).width - measure([|]).width
  let largura = calc.max(0pt, ..prefixos.map(medida))
  let linha(etiqueta, prefixo, titulo) = context {
    let q = query(etiqueta)
    let pagina = if q.len() > 0 { str(counter(page).at(q.first().location()).first()) } else { "" }
    let corpo = par(hanging-indent: largura)[#prefixo#h(largura - medida(prefixo))#titulo #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#pagina]
    block(above: 0.575em, below: 0.575em, if q.len() > 0 { link(q.first().location(), corpo) } else { corpo })
  }
  linha(<apud-ilustracao-1>, prefixos.at(0), [A média em Python])
  linha(<apud-ilustracao-2>, prefixos.at(1), [Soma dos inversos dos quadrados])
  linha(<apud-ilustracao-3>, prefixos.at(2), [Os aprovados])
  linha(<apud-ilustracao-4>, prefixos.at(3), [O fluxo no serviço])
  linha(<apud-ilustracao-5>, prefixos.at(4), [Fluxo do acolhimento no serviço])
  linha(<apud-ilustracao-6>, prefixos.at(5), [Tipos de demanda na chegada ao serviço])
  linha(<apud-ilustracao-8>, prefixos.at(6), [Atividades da equipe no acolhimento])
  linha(<apud-ilustracao-10>, prefixos.at(7), [Atendimentos de acolhimento de março a agosto])
  }
}
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[LIST OF PHOTOGRAPHS])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  let prefixos = ([Photograph 3\.I — ], [Photograph 3\.II — ])
  context {
  let medida(x) = measure(x + [|]).width - measure([|]).width
  let largura = calc.max(0pt, ..prefixos.map(medida))
  let linha(etiqueta, prefixo, titulo) = context {
    let q = query(etiqueta)
    let pagina = if q.len() > 0 { str(counter(page).at(q.first().location()).first()) } else { "" }
    let corpo = par(hanging-indent: largura)[#prefixo#h(largura - medida(prefixo))#titulo #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#pagina]
    block(above: 0.575em, below: 0.575em, if q.len() > 0 { link(q.first().location(), corpo) } else { corpo })
  }
  linha(<apud-ilustracao-4>, prefixos.at(0), [O fluxo no serviço])
  linha(<apud-ilustracao-5>, prefixos.at(1), [Fluxo do acolhimento no serviço])
  }
}
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[LIST OF TABLES])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  let prefixos = ([Table 3\.1 — ], [Table 3\.2 — ], [Table 6\.1 — ], [Table 6\.2 — ], [Table 6\.3 — ], [Table A\.1 — ])
  context {
  let medida(x) = measure(x + [|]).width - measure([|]).width
  let largura = calc.max(0pt, ..prefixos.map(medida))
  let linha(etiqueta, prefixo, titulo) = context {
    let q = query(etiqueta)
    let pagina = if q.len() > 0 { str(counter(page).at(q.first().location()).first()) } else { "" }
    let corpo = par(hanging-indent: largura)[#prefixo#h(largura - medida(prefixo))#titulo #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#pagina]
    block(above: 0.575em, below: 0.575em, if q.len() > 0 { link(q.first().location(), corpo) } else { corpo })
  }
  linha(<apud-ilustracao-7>, prefixos.at(0), [Atendimentos de acolhimento por mês])
  linha(<apud-ilustracao-9>, prefixos.at(1), [Acolhimentos e encaminhamentos por semana de estágio])
  linha(<apud-ilustracao-11>, prefixos.at(2), [Tabela com #apud-sublinhado[legenda]])
  linha(<apud-ilustracao-12>, prefixos.at(3), [Medidas de #apud-formula("\\ce{H2O2}", $attach(upright(\u{48}), b: "2")attach(upright(\u{4f}), b: "2")$)])
  linha(<apud-ilustracao-13>, prefixos.at(4), [Os erros das medidas])
  linha(<apud-ilustracao-14>, prefixos.at(5), [Perguntas respondidas por semana])
  }
}
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[LIST OF ABBREVIATIONS AND ACRONYMS])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  grid(columns: (auto, 1fr), column-gutter: 1.5em, row-gutter: 0.575em, [ABNT], [Associação Brasileira de Normas Técnicas], [CAPS], [Centro de Atenção Psicossocial], [RAPS], [Rede de Atenção Psicossocial], [SUS], [Sistema Único de Saúde])
}

#align(center, heading(level: 1, numbering: none, outlined: false)[LIST OF SYMBOLS])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  grid(columns: (auto, 1fr), column-gutter: 1.5em, row-gutter: 0.575em, [\%], [Porcentagem], [#emph[n]], [Número de participantes], [§], [Parágrafo])
}
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[CONTENTS])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
  let proprios = ("apud-titulo-35": x => x,)
  context {
  let numeros = (destaque-do-titulo(1, [1]), destaque-do-titulo(2, [1\.1]), [1\.2], destaque-do-titulo(1, [2]), destaque-do-titulo(2, [2\.1]), destaque-do-titulo(3, [2\.1\.1]), destaque-do-titulo(4, [2\.1\.1\.1]), destaque-do-titulo(5, [2\.1\.1\.1\.1]), destaque-do-titulo(1, [3]), destaque-do-titulo(1, [4]), destaque-do-titulo(2, [4\.1]), destaque-do-titulo(2, [4\.2]), destaque-do-titulo(1, [5]), destaque-do-titulo(1, [6]), destaque-do-titulo(2, [6\.1]), destaque-do-titulo(2, [A\.1]))
  let largura = calc.max(0pt, ..numeros.map(x => measure(x).width))
  let recuo = if largura == 0pt { 0pt } else { largura + 0.5em }
  let primeira = query(heading.where(outlined: true)).filter(h => h.level <= 5).map(h => h.location()).at(0, default: none)
  show outline.entry: it => context {
    let chave = if it.element.has("label") { str(it.element.label) } else { "" }
    let d(x) = if chave in proprios { proprios.at(chave)(x) } else { destaque-do-titulo(it.level, x) }
    let numero = if it.element.numbering == none { [] } else { d(numbering(it.element.numbering, ..counter(heading).at(it.element.location()))) }
    block(above: 0.575em + if it.level == 1 and it.element.location() != primeira { 6pt } else { 0pt }, below: 0.575em, link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#d(it.body()) #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#it.page()]))
  }
  outline(title: none, depth: 5)
  }
}
#pagebreak(to: "odd")

#metadata("texto") <apud-texto>
#counter(page).update(1)
#set par.line(numbering: n => text(size: 10pt, weight: "regular", style: "normal")[#n], numbering-scope: "document", number-margin: left)
#show footnote.entry: set par.line(numbering: none)
#set footnote.entry(separator: { set par.line(numbering: none); box(height: 0.5em, line(length: 5cm, stroke: 0.5pt)) })
#set text(hyphenate: auto)
#show heading: set text(hyphenate: false)
#show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
#heading(level: 1, numbering: none)[#strong[#emph[Trabalho]] de teste do Apud\: o acolhimento em saúde mental num relato de estágio] <apud-secao-1>

#heading(level: 1, numbering: none)[Apresentação]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O #context link(query(<apud-ilustracao-1>).first().location())[Listing 0\.1] calcula a média\, e a #context link(query(<apud-linha-1-8>).first().location())[line 8 of Listing 0\.1] devolve o valor\; rode #apud-trecho("python media.py")\.

]

#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[#metadata(none) <apud-ilustracao-1>Listing 0\.1 — A média em Python]
#block(width: 100%, above: 0pt, below: 0.3em, sticky: true, line(length: 100%, stroke: 0.5pt))
#apud-codigo[
#let l = apud-l.with(coluna: 1.81em)
#l([#apud-cn("import")#" math"], presa: true, n: ("1", 1.81))
#l([#" "], n: ("2", 1.81))
#l([#apud-cn("def")#" "#"media"#"(valores):"], n: ("3", 1.81))
#l([#"    "#"\"\"\"A média simples.\"\"\""], n: ("4", 1.81))
#l([#"    soma = "#"0"], n: ("5", 1.81))
#l([#"    "#apud-cn("for")#" v "#apud-cn("in")#" valores:"], n: ("6", 1.81))
#l([#"        soma += v  "#apud-ci("# um por vez")], presa: true, n: ("7", 1.81))
#l([#"    "#apud-cn("return")#" soma / "#"len"#"(valores)"], presa: true, n: ("8", 1.81), marca: "apud-linha-1-8")
]
#block(width: 100%, above: 0.3em, below: 0pt, sticky: true, line(length: 100%, stroke: 0.5pt))
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Source\: Prepared by the author]
]

]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
A conta está na linha #context link(query(<apud-linha-2-2>).first().location())[line 1 of Algorithm 0\.1] do algoritmo\, com #apud-formula("x^2 + \\mathbb{R}", $attach(\u{1d465}, t: "2")class("binary", \u{2b})\u{211d}$)\.

]

#[
#set text(hyphenate: false)
#layout(espaco => { let corpo = [
#set align(left)
#set par(first-line-indent: 0pt, hanging-indent: 0pt, justify: false)
#block(width: 100%, above: 0pt, below: 0.5em, sticky: true, line(length: 100%, stroke: 0.5pt))
#block(above: 0pt, below: 0.575em, sticky: true)[#metadata(none) <apud-ilustracao-2>Algorithm 0\.1 — Soma dos inversos dos quadrados]
#block(width: 100%, above: 0.3em, below: 0.3em, sticky: true, line(length: 100%, stroke: 0.5pt))
#[
#set par(leading: 0pt, spacing: 0pt)
#apud-passo([#strong[Entrada\:] um número #apud-formula("n", $\u{1d45b}$)], coluna: 1.15em, presa: true)
#apud-passo([#strong[para] #apud-formula("i \\leftarrow 1", $\u{1d456}class("relation", \u{2190})"1"$) #strong[até] #apud-formula("n", $\u{1d45b}$)], coluna: 1.15em, n: "1", marca: "apud-linha-2-2")
#apud-passo([#apud-formula-alta("s \\leftarrow s + \\frac{1}{i^2}", $\u{1d460}class("relation", \u{2190})\u{1d460}class("binary", \u{2b})class("normal", frac("1", attach(\u{1d456}, t: "2")))$)], nivel: 1, coluna: 1.15em, n: "2", presa: true)
#apud-passo([#strong[retorne] #apud-formula("s", $\u{1d460}$)], coluna: 1.15em, n: "3", presa: true)
]
#block(width: 100%, above: 0.3em, below: 0pt, sticky: true, line(length: 100%, stroke: 0.5pt))
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Source\: Elaborado pela autora\.]
]; block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, inset: (top: 0.35em), width: 100%, breakable: measure(block(width: espaco.width, corpo)).height > 686pt, corpo) })

]

#apud-equacao("apud-equacao-1", ((codigo: "E &= mc^2", numero: none, celulas: ($display(\u{1d438})$, $display(#h(0.2778em)class("relation", \u{3d})\u{1d45a}attach(\u{1d450}, t: "2"))$, )), (codigo: "F &= \\left\\lVert a \\right\\rVert", numero: none, celulas: ($display(\u{1d439})$, $display(#h(0.2778em)class("relation", \u{3d})class("normal", lr(class("opening", \u{2016})\u{1d44e}class("closing", \u{2016}))))$, )), ), numero: [\(1\)], bloco: 6)

#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[#metadata(none) <apud-ilustracao-3>Listing 0\.2 — Os aprovados]
#block(width: 100%, above: 0pt, below: 0.3em, sticky: true, line(length: 100%, stroke: 0.5pt))
#apud-codigo[
#let l = apud-l.with(coluna: 0em)
#l([#apud-cn("SELECT")#" nome, nota"], presa: true)
#l([#apud-cn("FROM")#" alunos"])
#l([#apud-cn("WHERE")#" nota >= "#"7"#"  "#apud-ci("-- os aprovados")], presa: true)
#l([#"    "#apud-cn("ORDER")#" "#apud-cn("BY")#" nome;"], presa: true)
]
#block(width: 100%, above: 0.3em, below: 0pt, sticky: true, line(length: 100%, stroke: 0.5pt))
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Source\: Dados fictícios\.]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); A nota vai de 0 a 10\.]
]

]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
#metadata(none)<apud-enunciado-3>#text(hyphenate: false)[#strong[Definition 1] (contração)\.] A função #apud-formula("f", $\u{1d453}$) é uma contração se existe #apud-formula("c<1", $\u{1d450}class("relation", \u{3c})"1"$) com

]

#apud-equacao("apud-equacao-2", ((codigo: "d(f(x),f(y))\\leq c\\,d(x,y).", numero: none, celulas: ($display(\u{1d451}class("opening", \u{28})\u{1d453}class("opening", \u{28})\u{1d465}class("closing", \u{29})class("punctuation", \u{2c})\u{1d453}class("opening", \u{28})\u{1d466}class("closing", \u{29})class("closing", \u{29})class("relation", \u{2264})\u{1d450}#h(0.1667em)\u{1d451}class("opening", \u{28})\u{1d465}class("punctuation", \u{2c})\u{1d466}class("closing", \u{29})class("normal", \u{2e}))$, )), ), numero: [\(2\)], alinhada: false, bloco: 10)

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
#metadata(none)<apud-enunciado-1>#text(hyphenate: false)[#strong[Theorem 2] (Banach\, 1922)\.] #apud-italico[Seja #apud-formula("f", $\u{1d453}$) uma #emph[contração]\. Então\:]

]

#alinea(1.25cm, [a\)], [#apud-italico[#apud-formula("f", $\u{1d453}$) tem um só ponto fixo\;]])
#alinea(1.25cm, [b\)], [#metadata(none)<apud-enunciado-2>#apud-italico[a sequência converge para ele\.]])

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
#text(hyphenate: false)[#apud-italico[Proof\.]] Fica como exercício\.#h(0.7em)#h(1fr)#apud-fim

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
#text(hyphenate: false)[#strong[Conjectura\.]] #apud-italico[Vale também sem a hipótese\.]

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
Pelo #context link(query(<apud-enunciado-1>).first().location())[Theorem 2] e pelo #context link(query(<apud-enunciado-2>).first().location())[item b of Theorem 2]\, com a #context link(query(<apud-enunciado-3>).first().location())[Definition 1] e a #context link(query(<apud-equacao-2-0>).first().location())[Equation 2]\, o caso está resolvido\.

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
#text(lang: "fr")[le soin] e #text(lang: "pt", region: "BR")[a nota]#footnote[#text(lang: "en")[#emph[care]]]Este trabalho#metadata(none)<apud-termo-0-0> existe para testar o Apud\. Cada parte usa um elemento diferente do programa\: títulos de cinco níveis\, listas\, notas de rodapé\, figuras\, quadros\, gráficos\, tabelas\, citações de todos os jeitos e a lista de referências\. O texto conta uma experiência de estágio em saúde mental\, com obras fictícias\.

]

#[
#set text(hyphenate: false)
#block(width: 100%, below: 0.575em, pad(left: 50%, {
  set par(justify: true, leading: 0.575em, spacing: 0.575em, first-line-indent: 0pt)
  [A clínica começa pela escuta\.

#align(right)[Autora Fictícia]]
}))

]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 6pt, width: 100%)[
#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
#set align(center)
Este parágrafo está #strong[centralizado só aqui]\, como uma exceção “só este”\: os outros parágrafos seguem o alinhamento do modelo\.
]

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
A massa e a energia\, com #apud-formula("c^2", $attach(\u{1d450}, t: "2")$) na frase\, dão

]

#apud-equacao("apud-equacao-3", ((codigo: "E = mc^2", numero: none, celulas: ($display(\u{1d438}class("relation", \u{3d})\u{1d45a}attach(\u{1d450}, t: "2"))$, )), ), numero: [\(3\)], alinhada: false, bloco: 23)

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
#[
#set par(justify: true, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 0pt, all: true))
onde #apud-formula("c", $\u{1d450}$) é a velocidade da luz\, como na #context link(query(<apud-equacao-3-0>).first().location())[Equation 3]\.#footnote[Na nota\, #apud-formula-alta("\\frac{1}{2}", $class("normal", frac("1", "2"))$)\.]
]

]

#apud-equacao("apud-equacao-4", ((codigo: "a &= b + c", numero: [\(4a\)], celulas: ($display(\u{1d44e})$, $display(#h(0.2778em)class("relation", \u{3d})\u{1d44f}class("binary", \u{2b})\u{1d450})$, )), (codigo: "&= d", numero: none, celulas: ($display("")$, $display(#h(0.2778em)class("relation", \u{3d})\u{1d451})$, )), ), bloco: 25)

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
A #context link(query(<apud-equacao-4-0>).first().location())[4a] fecha a conta\.

]

#apud-equacao("apud-equacao-5", ((codigo: "\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}", numero: none, celulas: ($display(class("normal", mat(delim: #("(", ")"), column-gap: #1em, row-gap: #0.2em, inline("1"#box(width: 0pt, height: 1.06em, baseline: 0.3em)), inline("0") ; inline("0"#box(width: 0pt, height: 1.06em, baseline: 0.3em)), inline("1"))))$, )), ), alinhada: false, bloco: 27)

#pagebreak(weak: true, to: "odd")
#[
#show heading: set text(size: 14pt)
#heading(level: 1, numbering: (..n) => "1")[Introdução]
]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O acolhimento é a primeira forma de cuidado oferecida a quem chega a um serviço de saúde mental #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, João Pedro (2019). "#emph[#"Psicologia clínica CO"]#h(0pt, weak: true)#sub[#emph[#"2"]]#": fundamentos e prática. 2. ed. Petrópolis: Vozes."#" p. 15"#"."]\. Segundo #metadata("apud-obra")Lima\, Costa and Reis#h(0pt, weak: true)#footnote[#"LIMA, Ana; COSTA, Bruno; REIS, Carla (2018). "#emph[#"Saúde mental na atenção básica"]#". Porto Alegre: Artmed."]\, ele começa antes da primeira consulta\. A Lei da Reforma Psiquiátrica redirecionou o modelo assistencial para serviços abertos #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"BRASIL. "#emph[#"Lei nº 10.216, de 6 de abril de 2001"]#". Dispõe sobre a proteção e os direitos das pessoas portadoras de transtornos mentais e redireciona o modelo assistencial em saúde mental. Brasília, DF: Presidência da República, 2001. Available at: "#link("https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10216.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/leis"]#box[#"/leis"]#box[#"_2001"]#box[#"/l10216"]#box[#".htm"]]#". Accessed on: 15 May 2025."]\. A ideia de cuidado em liberdade também aparece em textos de formação \(Silva\, 2019\)\, e Lima\, Costa e Reis \(2018\) chamam a atenção para a atenção básica\.

]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
Art\. 2º Nos atendimentos em saúde mental\, de qualquer natureza\, a pessoa e seus familiares ou responsáveis serão formalmente cientificados dos direitos enumerados no parágrafo único deste artigo\.

Parágrafo único\. São direitos da pessoa portadora de transtorno mental\:

I \- ter acesso ao melhor tratamento do sistema de saúde\, consentâneo às suas necessidades #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"BRASIL, 2001, art. 2"#"."]\.
])

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
Neste trabalho\, palavras em #emph[itálico] marcam termos estrangeiros\, como #emph[setting]\, e o #strong[negrito] marca o que é mais importante\. Fórmulas simples usam o sobrescrito\, como m#super[2] ou o 1#super[o] atendimento\.#footnote[As atividades descritas foram #strong[autorizadas] pela coordenação do serviço \(o #emph[caps] da 2#super[a] região\) e pelo supervisor de estágio\. Ver #metadata("apud-obra")#"SILVA, 2019, p. 8"\.]

]

#heading(level: 2, numbering: (..n) => "1.1")[Objetivos]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O trabalho tem três objetivos\, nesta ordem\:

]

#alinea(1.25cm, [a\)], [descrever o serviço e as atividades do estágio\;])
#alinea(1.25cm, [b\)], [discutir o acolhimento como prática clínica\;

Inclui a escuta inicial e o encaminhamento para a rede\.])
#alinea(1.25cm, [c\)], [apontar os desafios da articulação com a rede\.])

#[
#show heading: it => {
  set par(justify: false, first-line-indent: 0pt)
  let d(x) = x
  let corpo = if it.numbering == none { d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 6.9pt + 1 * 20.7pt, below: 0.575em + 1 * 20.7pt, sticky: true, corpo)
}
#heading(level: 2, numbering: (..n) => "1.2")[Justificativa] <apud-titulo-35>
]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O relato está dividido em partes que não dependem da ordem de leitura\:

]

#alinea(2cm, [•], [a descrição do serviço\;])
#alinea(2cm, [•], [a discussão sobre o acolhimento\, que se divide em\:])
#alinea(2cm + 1 * 1.25cm, [\-], [escuta inicial\;])
#alinea(2cm + 1 * 1.25cm, [\-], [encaminhamento\;])
#alinea(2cm, [•], [as considerações finais\.])

#pagebreak(weak: true, to: "odd")
#heading(level: 1, numbering: (..n) => "2")[Referencial teórico]

#heading(level: 2, numbering: (..n) => "2.1")[A reforma psiquiátrica]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
A rede de atenção psicossocial depende da articulação entre serviços #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"COSTA, Helena (2021). O acolhimento no serviço de saúde mental. "#emph[#"In"]#": MELO, Rui; NUNES, Sara (eds.). "#emph[#"Psicologia e saúde coletiva"]#": práticas no SUS. Porto Alegre: Artmed. p. 9-30."#" p. 12"#"."]\. O conceito de pulsão já aparecia nos primeiros textos metapsicológicos #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"Freud, 1915 "#emph[#"apud"]#" COSTA, 2021, p. 12"#"."]\. A diferença entre psicopatologia e psicoterapia também é discutida por autores com o mesmo sobrenome #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, José (2021). "#emph[#"Psicopatologia descritiva"]#". Barueri: Manole"#"; "#"SILVA, Marta (2021). "#emph[#"Psicoterapia breve"]#". Barueri: Manole."]\.

]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
O acolhimento não é uma etapa\, um lugar ou uma pessoa\: é uma postura ética que atravessa todo o serviço\. Ele exige que cada profissional se pergunte\, a cada atendimento\, o que aquela pessoa precisa e o que o serviço pode oferecer\, sem reduzir o sofrimento a uma queixa a ser triada e encaminhada #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, 2019, p. 47, emphasis added"#"."]\.
])

#heading(level: 3, numbering: (..n) => "2.1.1")[O vínculo terapêutico]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
Para #metadata("apud-obra")Dias and Lopes#h(0pt, weak: true)#footnote[#"DIAS, Eva; LOPES, Ivo (2025). Vínculo terapêutico na atenção psicossocial. "#emph[#"Psicologia em Estudo"]#", Maringá, vol. 10, no. 2, p. 1-15, Mar. DOI: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Available at: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Accessed on: 15 May 2025."#" p. 4"#"."]\, o vínculo terapêutico se constrói “na regularidade do encontro e na confiança de que o serviço estará lá” #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"DIAS; LOPES, 2025, p. 4"#"."]\. Grupos terapêuticos também favorecem esse vínculo #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"FERRAZ, Lia (2024). Grupos terapêuticos com adolescentes. "#emph[#"Revista Brasileira de Psicoterapia"]#", Porto Alegre, vol. 26, e2024017."]\.

]

#heading(level: 4, numbering: (..n) => "2.1.1.1")[A supervisão clínica]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
A supervisão ajuda o estagiário a “sustentar o não saber diante do sofrimento do outro” #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SMITH, John (2019). "#emph[#"Clinical supervision in practice"]#". New York: Northfield Press."#" p. 4, our translation"#"."]\. Técnicas cognitivas podem complementar a escuta #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"GARCIA, Paulo (2015). "#emph[#"Terapia cognitiva"]#". Novo Hamburgo: Sinopsys."#" local. 7"#"."]\.

]

#heading(level: 5, numbering: (..n) => "2.1.1.1.1")[O lugar do estagiário]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O estagiário aprende a escutar antes de intervir #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#footnote[#"RUDIO, Franz (2002). "#emph[#"Introdução ao projeto de pesquisa"]#". Petrópolis: Vozes"#"; "#"RUDIO, Franz (2003). "#emph[#"Orientação não diretiva"]#". Petrópolis: Vozes."]\. Nos primeiros contatos\, a escuta qualificada orienta a conduta da equipe #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SOUZA, Maria (2020a). "#emph[#"Clínica ampliada"]#". São Paulo: Hucitec"#"; "#"SOUZA, Maria (2020b). "#emph[#"Escuta qualificada"]#". São Paulo: Hucitec."]\.

]

#pagebreak(weak: true, to: "odd")
#heading(level: 1, numbering: (..n) => "3")[Método]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O estágio aconteceu num serviço que atende adultos com sofrimento psíquico intenso e segue as diretrizes da formação em psicologia #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"ASSOCIAÇÃO BRASILEIRA DE ENSINO DE PSICOLOGIA (2023). "#emph[#"Diretrizes para o estágio em psicologia"]#". Brasília: ABEP."]\. Dados nacionais mostram a distribuição dos profissionais pelo país #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"INPSI (2011). "#emph[#"Censo da psicologia no Brasil"]#". Rio de Janeiro: INPSI."]\.

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
#[
#set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 1.25cm, all: true))
Este parágrafo está com entrelinha simples só aqui\, como uma nota de método\: os registros de campo foram feitos ao fim de cada turno e revistos na supervisão semanal\.
]

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
Veja a #context link(query(<apud-ilustracao-5>).first().location())[Photograph 3\.IIa] e a #context link(query(<apud-ilustracao-5>).first().location())[3\.II]\.

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
O caminho de quem chega está na #context link(query(<apud-ilustracao-4>).first().location())[Photograph 3\.I]\, e as demandas mais comuns aparecem no #context link(query(<apud-ilustracao-6>).first().location())[Box 3\.I]\. A #context link(query(<apud-ilustracao-7>).first().location())[Table 3\.1] resume os atendimentos de acolhimento nos dois primeiros meses\, e o #context link(query(<apud-ilustracao-10>).first().location())[Graph 4\.I] mostra os seis meses do estágio\.

]

#page(flipped: true, columns: 1)[
#[
#set text(hyphenate: false)
#context {
  let largura = 24.7cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set text(size: 10pt)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set text(size: 10pt); set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * (10pt).to-absolute(), (0.15em).to-absolute(), 2, ((x: 0, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Mês]])), (x: 1, y: 0, colunas: 2, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Atendimentos]])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Novos]])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Retornos]])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Março])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([32])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 0, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Abril])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([41])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([15])), (x: 0, y: 4, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#strong[Total]])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([#strong[73]])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([#strong[27]])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Source\: Registro do serviço \(2026\)]
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Retornos são os atendimentos seguintes da mesma pessoa\.]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -4, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[#strong[Total]], table.cell(colspan: 1)[#strong[73]], table.cell(colspan: 1)[#strong[27]],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: 0.5pt, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 3 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 3, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em), stroke: none)[#set text(size: 12pt); #set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-7>Table 3\.1 — Atendimentos de acolhimento por mês #context {
  let ini = locate(<apud-tabela-3.1-inicio>).page()
  let fim = locate(<apud-tabela-3.1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continued\)] else if aqui == fim [\(concluded\)] else [\(continued\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () },  table.cell(rowspan: 2)[#strong[Mês]], table.cell(colspan: 2)[#strong[Atendimentos]], table.cell(inset: 0pt, stroke: none)[], [#strong[Novos]], [#strong[Retornos]], table.cell(inset: 0pt, stroke: none)[],  ); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#metadata(none)<apud-tabela-3.1-inicio>Março], table.cell(align: right)[32], table.cell(align: right)[12], table.cell(inset: 0pt, stroke: none)[], [Abril], table.cell(align: right)[41], table.cell(align: right)[15], table.cell(inset: 0pt, stroke: none)[], [#metadata(none)<apud-tabela-3.1-fim>#strong[Total]], table.cell(align: right)[#strong[73]], table.cell(align: right)[#strong[27]], table.cell(inset: 0pt, stroke: none, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.vline(x: 3, start: if topo { 1 } else { 0 }, end: 5 + if topo { 1 } else { 0 }, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, align: left, stroke: (top: 0.5pt, rest: none))[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 3, topo: false), width: espaco.width).width
  let doTitulo = measure([#metadata(none) <apud-ilustracao-7>Table 3\.1 — Atendimentos de acolhimento por mês], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let final = if doTitulo > natural { grade((1fr,) * 3) } else { grade((auto,) * 3) }
  align(center, block(width: largura)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, final)
])
})]
  let altura = measure(width: largura, tabela(false)).height
  tabela(not (altura <= 453pt))
}

]

#[
#set text(hyphenate: false)
#context {
  let largura = 24.7cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#strong[Atividade]])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#strong[Como acontece]])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Escuta inicial])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Conversa com a pessoa e com quem a acompanha\, para entender o que a trouxe ao serviço\.])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Discussão em equipe])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([O caso é apresentado na reunião da semana\, e a equipe decide o primeiro plano de cuidado\.])), (x: 0, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Retorno])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([A pessoa volta em até sete dias\, com o profissional de referência já definido\.])),), escolhidas: true)
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Source\: Prepared by the author]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -3, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[Retorno], table.cell(colspan: 1)[A pessoa volta em até sete dias\, com o profissional de referência já definido\.],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: 0.5pt, inset: (x: 0.4em, y: 0.15em), 
    ..{ let cabeca = (..if topo { (table.cell(colspan: 2, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em), stroke: none)[#set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-8>Box 3\.II — Atividades da equipe no acolhimento #context {
  let ini = locate(<apud-quadro-3.II-inicio>).page()
  let fim = locate(<apud-quadro-3.II-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continued\)] else if aqui == fim [\(concluded\)] else [\(continued\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () },  [#strong[Atividade]], [#strong[Como acontece]], table.cell(inset: 0pt, stroke: none)[], ); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#metadata(none)<apud-quadro-3.II-inicio>Escuta inicial], [Conversa com a pessoa e com quem a acompanha\, para entender o que a trouxe ao serviço\.], table.cell(inset: 0pt, stroke: none)[], [Discussão em equipe], [O caso é apresentado na reunião da semana\, e a equipe decide o primeiro plano de cuidado\.], table.cell(inset: 0pt, stroke: none)[], [#metadata(none)<apud-quadro-3.II-fim>Retorno], [A pessoa volta em até sete dias\, com o profissional de referência já definido\.], table.cell(inset: 0pt, stroke: none, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.vline(x: 2, start: if topo { 1 } else { 0 }, end: 4 + if topo { 1 } else { 0 }, stroke: 0.5pt),
    table.cell(colspan: 2, inset: 0pt, align: left, stroke: (top: 0.5pt, rest: none))[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
[]
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, grade((30fr, 70fr,)))
]
})
  let altura = measure(width: largura, tabela(false)).height
  tabela(not (altura <= 453pt))
}

]

]
#pagebreak(weak: true)

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
A #context link(query(<apud-ilustracao-9>).first().location())[Table 3\.2] tem uma linha por semana do estágio e ocupa mais de uma página\: no PDF\, o título e o cabeçalho se repetem em cada página\. \(Esta referência aponta para uma tabela que foi apagada\: \[ilustração apagada\]\.\)

]

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 2, ((x: 0, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Mês]])), (x: 1, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Semana]])), (x: 2, y: 0, colunas: 1, linhas: 2, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Período]])), (x: 3, y: 0, colunas: 2, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Atendimentos]])), (x: 3, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Acolhimentos]])), (x: 4, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Encaminhamentos]])), (x: 0, y: 2, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Março])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([1])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([02\/03 a 06\/03])), (x: 3, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([09\/03 a 13\/03])), (x: 3, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 3, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([3])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([16\/03 a 20\/03])), (x: 3, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 4, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 5, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([4])), (x: 2, y: 5, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([23\/03 a 27\/03])), (x: 3, y: 5, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 5, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 6, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([5])), (x: 2, y: 6, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30\/03 a 03\/04])), (x: 3, y: 6, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 6, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 0, y: 7, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Abril])), (x: 1, y: 7, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([6])), (x: 2, y: 7, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([06\/04 a 10\/04])), (x: 3, y: 7, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 7, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 8, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([7])), (x: 2, y: 8, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([13\/04 a 17\/04])), (x: 3, y: 8, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 8, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 9, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([8])), (x: 2, y: 9, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([20\/04 a 24\/04])), (x: 3, y: 9, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 9, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 10, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([9])), (x: 2, y: 10, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([27\/04 a 01\/05])), (x: 3, y: 10, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 10, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 0, y: 11, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Maio])), (x: 1, y: 11, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([10])), (x: 2, y: 11, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([04\/05 a 08\/05])), (x: 3, y: 11, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 11, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 12, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([11])), (x: 2, y: 12, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([11\/05 a 15\/05])), (x: 3, y: 12, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 12, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 13, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([12])), (x: 2, y: 13, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([18\/05 a 22\/05])), (x: 3, y: 13, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 13, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 14, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([13])), (x: 2, y: 14, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([25\/05 a 29\/05])), (x: 3, y: 14, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 14, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 0, y: 15, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Junho])), (x: 1, y: 15, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([14])), (x: 2, y: 15, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([01\/06 a 05\/06])), (x: 3, y: 15, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 15, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 16, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([15])), (x: 2, y: 16, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([08\/06 a 12\/06])), (x: 3, y: 16, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 16, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 17, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([16])), (x: 2, y: 17, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([15\/06 a 19\/06])), (x: 3, y: 17, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 17, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 18, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([17])), (x: 2, y: 18, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([22\/06 a 26\/06])), (x: 3, y: 18, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 18, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 19, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([18])), (x: 2, y: 19, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([29\/06 a 03\/07])), (x: 3, y: 19, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 19, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 0, y: 20, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Julho])), (x: 1, y: 20, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([19])), (x: 2, y: 20, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([06\/07 a 10\/07])), (x: 3, y: 20, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 20, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 21, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([20])), (x: 2, y: 21, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([13\/07 a 17\/07])), (x: 3, y: 21, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 21, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 22, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([21])), (x: 2, y: 22, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([20\/07 a 24\/07])), (x: 3, y: 22, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 22, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 23, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([22])), (x: 2, y: 23, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([27\/07 a 31\/07])), (x: 3, y: 23, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 23, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 0, y: 24, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Agosto])), (x: 1, y: 24, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([23])), (x: 2, y: 24, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([03\/08 a 07\/08])), (x: 3, y: 24, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 24, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 25, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([24])), (x: 2, y: 25, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([10\/08 a 14\/08])), (x: 3, y: 25, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 25, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 26, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([25])), (x: 2, y: 26, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([17\/08 a 21\/08])), (x: 3, y: 26, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 26, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 27, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([26])), (x: 2, y: 27, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([24\/08 a 28\/08])), (x: 3, y: 27, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 27, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 28, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([27])), (x: 2, y: 28, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([31\/08 a 04\/09])), (x: 3, y: 28, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 28, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 0, y: 29, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Setembro])), (x: 1, y: 29, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([28])), (x: 2, y: 29, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([07\/09 a 11\/09])), (x: 3, y: 29, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 29, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 30, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([29])), (x: 2, y: 30, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([14\/09 a 18\/09])), (x: 3, y: 30, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 30, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 31, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30])), (x: 2, y: 31, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([21\/09 a 25\/09])), (x: 3, y: 31, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 31, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 32, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([31])), (x: 2, y: 32, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([28\/09 a 02\/10])), (x: 3, y: 32, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 32, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 0, y: 33, colunas: 1, linhas: 4, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Outubro])), (x: 1, y: 33, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([32])), (x: 2, y: 33, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([05\/10 a 09\/10])), (x: 3, y: 33, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([14])), (x: 4, y: 33, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 34, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([33])), (x: 2, y: 34, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([12\/10 a 16\/10])), (x: 3, y: 34, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 4, y: 34, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 35, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([34])), (x: 2, y: 35, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([19\/10 a 23\/10])), (x: 3, y: 35, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([10])), (x: 4, y: 35, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 36, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([35])), (x: 2, y: 36, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([26\/10 a 30\/10])), (x: 3, y: 36, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([8])), (x: 4, y: 36, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 0, y: 37, colunas: 1, linhas: 5, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Novembro])), (x: 1, y: 37, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([36])), (x: 2, y: 37, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([02\/11 a 06\/11])), (x: 3, y: 37, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([6])), (x: 4, y: 37, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 38, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([37])), (x: 2, y: 38, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([09\/11 a 13\/11])), (x: 3, y: 38, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([13])), (x: 4, y: 38, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 39, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([38])), (x: 2, y: 39, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([16\/11 a 20\/11])), (x: 3, y: 39, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([11])), (x: 4, y: 39, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([3])), (x: 1, y: 40, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([39])), (x: 2, y: 40, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([23\/11 a 27\/11])), (x: 3, y: 40, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([9])), (x: 4, y: 40, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([4])), (x: 1, y: 41, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([40])), (x: 2, y: 41, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([30\/11 a 04\/12])), (x: 3, y: 41, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7])), (x: 4, y: 41, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([1])),), escolhidas: true)
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Source\: Registro do serviço \(2026\)]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -41, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), [], table.cell(colspan: 1)[40], table.cell(colspan: 1)[30\/11 a 04\/12], table.cell(colspan: 1)[7], table.cell(colspan: 1)[1],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 3 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 5, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-9>Table 3\.2 — Acolhimentos e encaminhamentos por semana de estágio #context {
  let ini = locate(<apud-tabela-3.2-inicio>).page()
  let fim = locate(<apud-tabela-3.2-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continued\)] else if aqui == fim [\(concluded\)] else [\(continued\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 5, stroke: 0.5pt), table.cell(rowspan: 2)[#strong[Mês]], table.cell(rowspan: 2)[#strong[Semana]], table.cell(rowspan: 2)[#strong[Período]], table.cell(colspan: 2)[#strong[Atendimentos]], table.cell(inset: 0pt)[], [#strong[Acolhimentos]], [#strong[Encaminhamentos]], table.cell(inset: 0pt)[],  table.hline(end: 5, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    table.cell(rowspan: 5)[#metadata(none)<apud-tabela-3.2-inicio>Março], [1], [02\/03 a 06\/03], table.cell(align: right)[13], table.cell(align: right)[2], table.cell(inset: 0pt)[], [2], [09\/03 a 13\/03], table.cell(align: right)[11], table.cell(align: right)[3], table.cell(inset: 0pt)[], [3], [16\/03 a 20\/03], table.cell(align: right)[9], table.cell(align: right)[4], table.cell(inset: 0pt)[], [4], [23\/03 a 27\/03], table.cell(align: right)[7], table.cell(align: right)[1], table.cell(inset: 0pt)[], [5], [30\/03 a 03\/04], table.cell(align: right)[14], table.cell(align: right)[2], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Abril], [6], [06\/04 a 10\/04], table.cell(align: right)[12], table.cell(align: right)[3], table.cell(inset: 0pt)[], [7], [13\/04 a 17\/04], table.cell(align: right)[10], table.cell(align: right)[4], table.cell(inset: 0pt)[], [8], [20\/04 a 24\/04], table.cell(align: right)[8], table.cell(align: right)[1], table.cell(inset: 0pt)[], [9], [27\/04 a 01\/05], table.cell(align: right)[6], table.cell(align: right)[2], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Maio], [10], [04\/05 a 08\/05], table.cell(align: right)[13], table.cell(align: right)[3], table.cell(inset: 0pt)[], [11], [11\/05 a 15\/05], table.cell(align: right)[11], table.cell(align: right)[4], table.cell(inset: 0pt)[], [12], [18\/05 a 22\/05], table.cell(align: right)[9], table.cell(align: right)[1], table.cell(inset: 0pt)[], [13], [25\/05 a 29\/05], table.cell(align: right)[7], table.cell(align: right)[2], table.cell(inset: 0pt)[], table.cell(rowspan: 5)[Junho], [14], [01\/06 a 05\/06], table.cell(align: right)[14], table.cell(align: right)[3], table.cell(inset: 0pt)[], [15], [08\/06 a 12\/06], table.cell(align: right)[12], table.cell(align: right)[4], table.cell(inset: 0pt)[], [16], [15\/06 a 19\/06], table.cell(align: right)[10], table.cell(align: right)[1], table.cell(inset: 0pt)[], [17], [22\/06 a 26\/06], table.cell(align: right)[8], table.cell(align: right)[2], table.cell(inset: 0pt)[], [18], [29\/06 a 03\/07], table.cell(align: right)[6], table.cell(align: right)[3], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Julho], [19], [06\/07 a 10\/07], table.cell(align: right)[13], table.cell(align: right)[4], table.cell(inset: 0pt)[], [20], [13\/07 a 17\/07], table.cell(align: right)[11], table.cell(align: right)[1], table.cell(inset: 0pt)[], [21], [20\/07 a 24\/07], table.cell(align: right)[9], table.cell(align: right)[2], table.cell(inset: 0pt)[], [22], [27\/07 a 31\/07], table.cell(align: right)[7], table.cell(align: right)[3], table.cell(inset: 0pt)[], table.cell(rowspan: 5)[Agosto], [23], [03\/08 a 07\/08], table.cell(align: right)[14], table.cell(align: right)[4], table.cell(inset: 0pt)[], [24], [10\/08 a 14\/08], table.cell(align: right)[12], table.cell(align: right)[1], table.cell(inset: 0pt)[], [25], [17\/08 a 21\/08], table.cell(align: right)[10], table.cell(align: right)[2], table.cell(inset: 0pt)[], [26], [24\/08 a 28\/08], table.cell(align: right)[8], table.cell(align: right)[3], table.cell(inset: 0pt)[], [27], [31\/08 a 04\/09], table.cell(align: right)[6], table.cell(align: right)[4], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Setembro], [28], [07\/09 a 11\/09], table.cell(align: right)[13], table.cell(align: right)[1], table.cell(inset: 0pt)[], [29], [14\/09 a 18\/09], table.cell(align: right)[11], table.cell(align: right)[2], table.cell(inset: 0pt)[], [30], [21\/09 a 25\/09], table.cell(align: right)[9], table.cell(align: right)[3], table.cell(inset: 0pt)[], [31], [28\/09 a 02\/10], table.cell(align: right)[7], table.cell(align: right)[4], table.cell(inset: 0pt)[], table.cell(rowspan: 4)[Outubro], [32], [05\/10 a 09\/10], table.cell(align: right)[14], table.cell(align: right)[1], table.cell(inset: 0pt)[], [33], [12\/10 a 16\/10], table.cell(align: right)[12], table.cell(align: right)[2], table.cell(inset: 0pt)[], [34], [19\/10 a 23\/10], table.cell(align: right)[10], table.cell(align: right)[3], table.cell(inset: 0pt)[], [35], [26\/10 a 30\/10], table.cell(align: right)[8], table.cell(align: right)[4], table.cell(inset: 0pt)[], table.cell(rowspan: 5)[Novembro], [36], [02\/11 a 06\/11], table.cell(align: right)[6], table.cell(align: right)[1], table.cell(inset: 0pt)[], [37], [09\/11 a 13\/11], table.cell(align: right)[13], table.cell(align: right)[2], table.cell(inset: 0pt)[], [38], [16\/11 a 20\/11], table.cell(align: right)[11], table.cell(align: right)[3], table.cell(inset: 0pt)[], [39], [23\/11 a 27\/11], table.cell(align: right)[9], table.cell(align: right)[4], table.cell(inset: 0pt)[], [#metadata(none)<apud-tabela-3.2-fim>40], [30\/11 a 04\/12], table.cell(align: right)[7], table.cell(align: right)[1], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.hline(y: 7 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt), table.hline(y: 11 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt), table.hline(y: 15 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt), table.hline(y: 20 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt), table.hline(y: 24 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt), table.hline(y: 29 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt), table.hline(y: 33 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt), table.hline(y: 37 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt),
    table.hline(y: 42 + if topo { 1 } else { 0 }, end: 5, stroke: 0.5pt),
    table.cell(colspan: 5, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
[]
pad(left: 7.5%, right: 7.5%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0pt, grade((15fr, 9fr, 21fr, 18fr, 22fr,)))
]
})
  let altura = measure(width: largura, tabela(false)).height
  tabela(not (altura <= 700pt))
}

]

#pagebreak(weak: true, to: "odd")
#heading(level: 1, numbering: (..n) => "4")[Resultados e discussão]

#heading(level: 2, numbering: (..n) => "4.1")[Escuta inicial]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
Uma usuária descreveu assim a chegada ao serviço\: “aqui ninguém me apressou” \(Usuária A\)\. O supervisor lembrou que o primeiro atendimento define o vínculo \(R\. Melo\, comunicação pessoal\, 3 de março de 2026\)\.

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
#[
#set par(justify: true, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 0pt, all: true))
Este parágrafo começa sem recuo só aqui\, para testar a exceção do recuo da primeira linha\.
]

]

#block(above: 0.575em, below: 0.575em, width: 100%, pad(left: 2cm)[
#set text(size: 11pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
#set par(justify: false)
#set align(left)
Quem chega ao serviço em sofrimento precisa\, antes de qualquer encaminhamento\, ser ouvido sem pressa\. A escuta inicial não é uma triagem\: é o primeiro cuidado\, e muitas vezes é o que decide se a pessoa volta ou não ao serviço na semana seguinte #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"DIAS; LOPES, 2025, p. 9"#"."]\.
])

#heading(level: 2, numbering: (..n) => "4.2")[Encaminhamento]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
A avaliação inicial pode usar instrumentos padronizados #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"ALVES, Ana Maria; BRITO, Bruno; CUNHA, Carla; DIAS, Davi (2022). "#emph[#"Avaliação psicológica"]#". São Paulo: Summus."]\, com cuidado para não reduzir o sujeito ao diagnóstico\, como lembram #metadata("apud-obra")Alves\, Brito\, Cunha and Dias#h(0pt, weak: true)#footnote[#"ALVES; BRITO; CUNHA; DIAS, 2022, p. 40"#"."]\. Na universidade\, o sofrimento psíquico de estudantes tem crescido #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"MORAIS, Tânia (2024). "#emph[#"Saúde mental de estudantes universitários"]#". São Paulo: Portal Psicologia Hoje, 2 May. Available at: "#link("https://psicologiahoje.example.org/saude-mental-estudantes")[#box[#"https:"]#box[#"//"]#box[#"psicologiahoje"]#box[#".example"]#box[#".org"]#box[#"/saude"]#box[#"-mental"]#box[#"-estudantes"]]#". Accessed on: 15 May 2025."]\. As normas de trabalhos acadêmicos também orientam como relatar essas experiências #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"GUIA de normalização de trabalhos acadêmicos (2025). Curitiba: Editora Universitária."#" p. 3"#"."]\.#footnote[O guia citado é o da própria instituição\; outras instituições podem pedir regras diferentes\. Esta nota está em letra menor só aqui\. Segundo #metadata("apud-obra")Lima\, Costa and Reis#" ("#"LIMA; COSTA; REIS, 2018"#")"\, é assim\.]<apud-nota-1>

]

#v(2 * 1.725em)

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
Relatos antigos de internação ajudam a entender o modelo que a reforma superou #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"MOURA, Lúcia (201-?). "#emph[#"Memórias do hospício"]#". "#emph[#"[S. l.]"]#": Livraria Central."]\, assim como cartas e diários de profissionais #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#footnote[#"NUNES, Teresa (2016). "#emph[#"Diário de campo"]#". "#emph[#"[S. l.: s. n.]"]#""#"; "#"PINTO, Rosa (2017). "#emph[#"Cartas a uma jovem terapeuta"]#". Recife: "#emph[#"[s. n.]"]#"."]\. A população em situação de rua cresceu na última década #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"NOGUEIRA, Marcos (2023). "#emph[#"Estimativa da população em situação de rua no Brasil"]#". Brasília: Instituto de Pesquisa Social. (Nota Técnica, no. 103)."]\, e a proteção social a esse grupo ainda é frágil #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"FREITAS, Lucas Moreira de (2017). "#emph[#"A proteção social à população em situação de rua"]#": entre o direito e a tutela. 312 f. Tese (Doutorado em Serviço Social) – Universidade Estadual de Londrina, Londrina. Available at: "#link("https://repositorio.example.org/freitas2017")[#box[#"https:"]#box[#"//"]#box[#"repositorio"]#box[#".example"]#box[#".org"]#box[#"/freitas2017"]]#". Accessed on: 20 May 2026."]\. Discursos de gestores circulam em redes sociais #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"PRADO, Juliana (2025). "#emph[#"Acolhimento na orla: nossa equipe está nas ruas"]#". "#emph[#"[S. l.]"]#", 16 Feb. Instagram: @juprado. Available at: "#link("https://www.instagram.com/reel/exemplo/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/exemplo"]#box[#"/"]]#". Accessed on: 20 May 2026."] e na imprensa #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"ABRIGO municipal amplia vagas no inverno (2024). "#emph[#"Jornal do Litoral"]#", Itajaí, 3 July. Available at: "#link("https://jornaldolitoral.example.org/abrigo")[#box[#"https:"]#box[#"//"]#box[#"jornaldolitoral"]#box[#".example"]#box[#".org"]#box[#"/abrigo"]]#". Accessed on: 3 July 2024."]\, e já foram estudados em eventos científicos #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"TELES, Luísa; ANDRADE, Marcos (2024). Categorizações de pessoas em situação de rua. "#emph[#"In"]#": SEMINÁRIO DE POLÍTICAS PÚBLICAS, 20., 2024, Diamantina. "#emph[#"Anais"]#" [...]. Belo Horizonte: Editora do Seminário. p. 15-30. Available at: "#link("https://anais.example.org/teles2024.pdf")[#box[#"https:"]#box[#"//"]#box[#"anais"]#box[#".example"]#box[#".org"]#box[#"/teles2024"]#box[#".pdf"]]#". Accessed on: 20 May 2026."]\.

]

#pagebreak(weak: true)

#pagebreak(weak: true, to: "odd")
#heading(level: 1, numbering: (..n) => "5")[Considerações finais]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O estágio mostrou que o acolhimento é uma prática de toda a equipe #metadata("apud-obra")#metadata("apud-obra")#h(0pt, weak: true)#footnote[#"LIMA; COSTA; REIS, 2018; SILVA, 2019"#"."]\. A escuta\, o vínculo e a articulação com a rede dependem uns dos outros\.

]

#pagebreak(weak: true, to: "odd")
#heading(level: 1, numbering: (..n) => "6")[O começo #apud-sublinhado[sublinhado] de um capítulo]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
Aqui\, #apud-sublinhado[parágrafo liso]\, #apud-sublinhado[#strong[parágrafo forte]]\, #apud-sublinhado[#emph[parágrafo leve]] e #apud-sublinhado[#strong[#emph[parágrafo total]]]\. A área tem 5 m#apud-sublinhado-alto[#super[2]] e uma nota#footnote[Aqui\, #apud-sublinhado[nota liso]\, #apud-sublinhado[#strong[nota forte]]\, #apud-sublinhado[#emph[nota leve]] e #apud-sublinhado[#strong[#emph[nota total]]]\.] no meio\.

]

#heading(level: 2, numbering: (..n) => "6.1")[Uma seção #apud-sublinhado[#emph[de leve]]]

#alinea(1.25cm, [a\)], [Aqui\, #apud-sublinhado[item liso]\, #apud-sublinhado[#strong[item forte]]\, #apud-sublinhado[#emph[item leve]] e #apud-sublinhado[#strong[#emph[item total]]]\.])
#alinea(1.25cm + 1 * 1.25cm, [—], [um subitem #apud-sublinhado[com traço]\;])
#alinea(1.25cm, [b\)], [o último item\.])

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
Aqui\, #apud-sublinhado[citação liso]\, #apud-sublinhado[#strong[citação forte]]\, #apud-sublinhado[#emph[citação leve]] e #apud-sublinhado[#strong[#emph[citação total]]]\.
])

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Grupo]])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Valor #apud-sublinhado[#strong[médio]]]])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#apud-sublinhado[Célula]])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([12])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Source\: Dados da #apud-sublinhado[pesquisa]\.]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -1, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[#apud-sublinhado[Célula]], table.cell(colspan: 1)[12],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)
  let ultima = 1 + if topo { 1 } else { 0 }
  let tabela = table(columns: (..colunas, 0pt), stroke: (x, y) => if y == ultima and x < 2 { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 2, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-11>Table 6\.1 — Tabela com #apud-sublinhado[legenda] #context {
  let ini = locate(<apud-tabela-6.1-inicio>).page()
  let fim = locate(<apud-tabela-6.1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continued\)] else if aqui == fim [\(concluded\)] else [\(continued\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 2, stroke: 0.5pt), [#strong[Grupo]], [#strong[Valor #apud-sublinhado[#strong[médio]]]], table.cell(inset: 0pt)[], table.hline(end: 2, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#metadata(none)<apud-tabela-6.1-inicio>#metadata(none)<apud-tabela-6.1-fim>#apud-sublinhado[Célula]], [12], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 2, topo: false), width: espaco.width).width
  let doTitulo = measure([#metadata(none) <apud-ilustracao-11>Table 6\.1 — Tabela com #apud-sublinhado[legenda]], width: espaco.width).width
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

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O fim do texto\.

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
Como mostra a #context link(query(<apud-ilustracao-11>).first().location())[Table 6\.1]\, o dado confere#footnote[Ver também a #context link(query(<apud-ilustracao-11>).first().location())[Table 6\.1]\.]\. A que sumiu\: \[ilustração apagada\]\.

]

#block(above: 0.575em + 6pt, below: 0.575em + 6pt, width: 100%)[
Para todo #apud-formula("x \\in \\mathbb{R}", $\u{1d465}class("relation", \u{2208})\u{211d}$)\, com #apud-formula-alta("\\left\\lVert x\\right\\rVert < \\qty{9,81}{m/s^2}", $class("normal", lr(class("opening", \u{2016})\u{1d465}class("closing", \u{2016})))class("relation", \u{3c})class("normal", "9,81"#h(0.1667em)"m"class("normal", \u{2f})attach(upright(\u{73}), t: "2"))$)\, a reação é #apud-formula-alta("\\ce{2H2 + O2 -> 2H2O}", $"2"#h(0.1667em)attach(upright(\u{48}), b: "2")class("binary", \u{2b})attach(upright(\u{4f}), b: "2")class("relation", attach(limits(stretch(\u{2192}, size: #(100% + 1.2em)))))"2"#h(0.1667em)attach(upright(\u{48}), b: "2")"O"$)\.

]

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Tempo \(min\)]])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Volume]])), (x: 2, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Erro]])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([0])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([#apud-formula("\\num{3.168,2}", $class("normal", "3.168,2")$)])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([0\,05\*])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([10])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7\.253\,9])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([–])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Source\: Dados da pesquisa\.]
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Valores fictícios\.]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -2, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[10], table.cell(colspan: 1)[7\.253\,9], table.cell(colspan: 1)[–],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 3, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-12>Table 6\.2 — Medidas de #apud-formula("\\ce{H2O2}", $attach(upright(\u{48}), b: "2")attach(upright(\u{4f}), b: "2")$) #context {
  let ini = locate(<apud-tabela-6.2-inicio>).page()
  let fim = locate(<apud-tabela-6.2-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continued\)] else if aqui == fim [\(concluded\)] else [\(continued\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 3, stroke: 0.5pt), [#strong[Tempo \(min\)]], [#strong[Volume]], [#strong[Erro]], table.cell(inset: 0pt)[],  table.hline(end: 3, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#metadata(none)<apud-tabela-6.2-inicio>0], table.cell(align: right)[#apud-formula("\\num{3.168,2}", $class("normal", "3.168,2")$)], [0\,05\*], table.cell(inset: 0pt)[], [#metadata(none)<apud-tabela-6.2-fim>10], table.cell(align: right)[7\.253\,9], [–], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.hline(y: 3 + if topo { 1 } else { 0 }, end: 3, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 3, topo: false), width: espaco.width).width
  let doTitulo = measure([#metadata(none) <apud-ilustracao-12>Table 6\.2 — Medidas de #apud-formula("\\ce{H2O2}", $attach(upright(\u{48}), b: "2")attach(upright(\u{4f}), b: "2")$)], width: espaco.width).width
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

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let largura-de(corpo) = measure({ box(width: 0pt); corpo }).width
  let metades-1 = ("1": ([0], [\,5]), "2": ([12], [\,25]),)
  let antes-1 = calc.max(..metades-1.values().map(p => largura-de(p.at(0))))
  let depois-1 = calc.max(..metades-1.values().map(p => largura-de(p.at(1))))
  let numero-1(linha, marcas, haste, inteira) = layout(lugar => { let (a, b) = metades-1.at(linha); marcas; if antes-1 + depois-1 <= lugar.width + 0.01pt { box({ haste; h(antes-1 - largura-de(a)); a; b; h(depois-1 - largura-de(b)) }) } else { inteira } })
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Medida]])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Erro]])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([a])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: true, minima: 1, corpo: vestir([#numero-1("1", [], none, [0\,5])])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([b])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: true, minima: 1, corpo: vestir([#numero-1("2", [], none, [12\,25])])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Source\: Dados de teste\.]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -2, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[b], table.cell(colspan: 1)[12\,25],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 2, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-13>Table 6\.3 — Os erros das medidas #context {
  let ini = locate(<apud-tabela-6.3-inicio>).page()
  let fim = locate(<apud-tabela-6.3-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continued\)] else if aqui == fim [\(concluded\)] else [\(continued\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 2, stroke: 0.5pt), [#strong[Medida]], [#strong[Erro]], table.cell(inset: 0pt)[],  table.hline(end: 2, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#metadata(none)<apud-tabela-6.3-inicio>a], table.cell(align: center)[#numero-1("1", [], none, [0\,5])], table.cell(inset: 0pt)[], [#metadata(none)<apud-tabela-6.3-fim>b], table.cell(align: center)[#numero-1("2", [], none, [12\,25])], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.hline(y: 3 + if topo { 1 } else { 0 }, end: 2, stroke: 0.5pt),
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 2, topo: false), width: espaco.width).width
  let doTitulo = measure([#metadata(none) <apud-ilustracao-13>Table 6\.3 — Os erros das medidas], width: espaco.width).width
  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)
  let medir(c) = measure(block(inset: (x: 0.4em), { set par(leading: 0em, spacing: 0em); c })).width
  let naturais = (calc.max(0pt, ..([#strong[Medida]], [a], [b],).map(medir)), calc.max(0pt, ..([#strong[Erro]], [0\,5], [12\,25],).map(medir), calc.max(..([0], [12],).map(medir)) + calc.max(..([\,5], [\,25],).map(medir)) - medir([])),)
  let sobra = (largura - naturais.sum()) / 2
  let final = if doTitulo > natural { grade(naturais.map(l => l + sobra)) } else { grade((auto,) * 2) }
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

#pagebreak(weak: true, to: "odd")
#align(center, heading(level: 1, numbering: none, outlined: true)[REFERENCES])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 0pt, leading: 0em, spacing: 1 * 1.15em)
  set block(spacing: 1 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"ABRIGO municipal amplia vagas no inverno (2024). "#emph[#"Jornal do Litoral"]#", Itajaí, 3 July. Available at: "#link("https://jornaldolitoral.example.org/abrigo")[#box[#"https:"]#box[#"//"]#box[#"jornaldolitoral"]#box[#".example"]#box[#".org"]#box[#"/abrigo"]]#". Accessed on: 3 July 2024."])
  block(par[#"ALVES, Ana Maria; BRITO, Bruno; CUNHA, Carla; DIAS, Davi (2022). "#emph[#"Avaliação psicológica"]#". São Paulo: Summus."])
  block(par[#"ASSOCIAÇÃO BRASILEIRA DE ENSINO DE PSICOLOGIA (2023). "#emph[#"Diretrizes para o estágio em psicologia"]#". Brasília: ABEP."])
  block(par[#"BRASIL. "#emph[#"Lei nº 10.216, de 6 de abril de 2001"]#". Dispõe sobre a proteção e os direitos das pessoas portadoras de transtornos mentais e redireciona o modelo assistencial em saúde mental. Brasília, DF: Presidência da República, 2001. Available at: "#link("https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10216.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/leis"]#box[#"/leis"]#box[#"_2001"]#box[#"/l10216"]#box[#".htm"]]#". Accessed on: 15 May 2025."])
  block(par[#"COSTA, Helena (2021). O acolhimento no serviço de saúde mental. "#emph[#"In"]#": MELO, Rui; NUNES, Sara (eds.). "#emph[#"Psicologia e saúde coletiva"]#": práticas no SUS. Porto Alegre: Artmed. p. 9-30."])
  block(par[#"DIAS, Eva; LOPES, Ivo (2025). Vínculo terapêutico na atenção psicossocial. "#emph[#"Psicologia em Estudo"]#", Maringá, vol. 10, no. 2, p. 1-15, Mar. DOI: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Available at: "#link("https://doi.org/10.0000/pe.2025.0102")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".0000"]#box[#"/pe"]#box[#".2025"]#box[#".0102"]]#". Accessed on: 15 May 2025."])
  block(par[#"FERRAZ, Lia (2024). Grupos terapêuticos com adolescentes. "#emph[#"Revista Brasileira de Psicoterapia"]#", Porto Alegre, vol. 26, e2024017."])
  block(par[#"FREITAS, Lucas Moreira de (2017). "#emph[#"A proteção social à população em situação de rua"]#": entre o direito e a tutela. 312 f. Tese (Doutorado em Serviço Social) – Universidade Estadual de Londrina, Londrina. Available at: "#link("https://repositorio.example.org/freitas2017")[#box[#"https:"]#box[#"//"]#box[#"repositorio"]#box[#".example"]#box[#".org"]#box[#"/freitas2017"]]#". Accessed on: 20 May 2026."])
  block(par[#"GARCIA, Paulo (2015). "#emph[#"Terapia cognitiva"]#". Novo Hamburgo: Sinopsys."])
  block(par[#"GUIA de normalização de trabalhos acadêmicos (2025). Curitiba: Editora Universitária."])
  block(par[#"INPSI (2011). "#emph[#"Censo da psicologia no Brasil"]#". Rio de Janeiro: INPSI."])
  block(par[#"LIMA, Ana; COSTA, Bruno; REIS, Carla (2018). "#emph[#"Saúde mental na atenção básica"]#". Porto Alegre: Artmed."])
  block(par[#"MORAIS, Tânia (2024). "#emph[#"Saúde mental de estudantes universitários"]#". São Paulo: Portal Psicologia Hoje, 2 May. Available at: "#link("https://psicologiahoje.example.org/saude-mental-estudantes")[#box[#"https:"]#box[#"//"]#box[#"psicologiahoje"]#box[#".example"]#box[#".org"]#box[#"/saude"]#box[#"-mental"]#box[#"-estudantes"]]#". Accessed on: 15 May 2025."])
  block(par[#"MOURA, Lúcia (201-?). "#emph[#"Memórias do hospício"]#". "#emph[#"[S. l.]"]#": Livraria Central."])
  block(par[#"NOGUEIRA, Marcos (2023). "#emph[#"Estimativa da população em situação de rua no Brasil"]#". Brasília: Instituto de Pesquisa Social. (Nota Técnica, no. 103)."])
  block(par[#"NUNES, Teresa (2016). "#emph[#"Diário de campo"]#". "#emph[#"[S. l.: s. n.]"]#"."])
  block(par[#"PINTO, Rosa (2017). "#emph[#"Cartas a uma jovem terapeuta"]#". Recife: "#emph[#"[s. n.]"]#"."])
  block(par[#"PRADO, Juliana (2025). "#emph[#"Acolhimento na orla: nossa equipe está nas ruas"]#". "#emph[#"[S. l.]"]#", 16 Feb. Instagram: @juprado. Available at: "#link("https://www.instagram.com/reel/exemplo/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/exemplo"]#box[#"/"]]#". Accessed on: 20 May 2026."])
  block(par[#"RUDIO, Franz (2002). "#emph[#"Introdução ao projeto de pesquisa"]#". Petrópolis: Vozes."])
  block(par[#"RUDIO, Franz (2003). "#emph[#"Orientação não diretiva"]#". Petrópolis: Vozes."])
  block(par[#"SILVA, João Pedro (2019). "#emph[#"Psicologia clínica CO"]#h(0pt, weak: true)#sub[#emph[#"2"]]#": fundamentos e prática. 2. ed. Petrópolis: Vozes."])
  block(par[#"SILVA, José (2021). "#emph[#"Psicopatologia descritiva"]#". Barueri: Manole."])
  block(par[#"SILVA, Marta (2021). "#emph[#"Psicoterapia breve"]#". Barueri: Manole."])
  block(par[#"SMITH, John (2019). "#emph[#"Clinical supervision in practice"]#". New York: Northfield Press."])
  block(par[#"SOUZA, Maria (2020a). "#emph[#"Clínica ampliada"]#". São Paulo: Hucitec."])
  block(par[#"SOUZA, Maria (2020b). "#emph[#"Escuta qualificada"]#". São Paulo: Hucitec."])
  block(par[#"TELES, Luísa; ANDRADE, Marcos (2024). Categorizações de pessoas em situação de rua. "#emph[#"In"]#": SEMINÁRIO DE POLÍTICAS PÚBLICAS, 20., 2024, Diamantina. "#emph[#"Anais"]#" [...]. Belo Horizonte: Editora do Seminário. p. 15-30. Available at: "#link("https://anais.example.org/teles2024.pdf")[#box[#"https:"]#box[#"//"]#box[#"anais"]#box[#".example"]#box[#".org"]#box[#"/teles2024"]#box[#".pdf"]]#". Accessed on: 20 May 2026."])
}

#page[
#metadata(none) <apud-sem-numero>
]

#page(flipped: true, columns: 1)[
#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 34.8%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#metadata(none) <apud-ilustracao-4>
#block(above: 0pt, below: 0pt)[#image("/imagens/5-pdf-de-teste.pdf", page: 3, width: 100%)]
#block(above: 0.575em + 0.3em, below: 0pt)[Photograph 3\.I — Fluxo do acolhimento no serviço]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Source\: Prepared by the author]
]))

]
]
#page(flipped: true, columns: 1)[
#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 100%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#metadata(none) <apud-ilustracao-5>
#block(above: 0pt, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #grid(columns: (12.15cm, 12.15cm, ), column-gutter: 0.4cm, row-gutter: (0.5em, 0.35cm, 0.5em, ),
align(bottom + center, image("/imagens/0-6a4e80a049583610.png", width: 12.15cm, alt: "(a) A primeira imagem")), align(bottom + center, image("/imagens/0-6a4e80a049583610.png", width: 12.15cm, alt: "(b) A mesma, ao lado")),
align(top + center)[\(a\) A primeira imagem], align(top + center)[\(b\) A mesma\, ao lado#footnote[Repetida de propósito\.]],
align(bottom + center, image("/imagens/0-6a4e80a049583610.png", width: 12.15cm, alt: "(c)")), [],
align(top + center)[\(c\)], [],
)]
#block(above: 0.575em + 0.3em, below: 0pt)[Photograph 3\.II — Fluxo do acolhimento no serviço]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Source\: Prepared by the author]
]))

]
]
#page(columns: 1)[
#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 100%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[#metadata(none) <apud-ilustracao-6>Box 3\.I — Tipos de demanda na chegada ao serviço]
#block(above: 0pt, below: 0pt)[#image("/imagens/1-73e53af03704a441.png", width: 100%)]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Source\: Registro do serviço \(2026\)]
]))

]
]
#page(columns: 1)[
#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 80%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[#metadata(none) <apud-ilustracao-10>Graph 4\.I — Atendimentos de acolhimento de março a agosto]
#block(above: 0pt, below: 0pt)[#image("/imagens/2-67b28617d5607072.png", width: 100%)]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Source\: Registro do serviço \(2026\)]
]))

]
]
#pagebreak(weak: true, to: "odd")
#align(center, heading(level: 1, numbering: none, outlined: true)[GLOSSARY])
#{
  set par(first-line-indent: 0pt)
  [#strong[Acolhimento]\: primeira escuta de quem chega ao serviço\, feita por qualquer pessoa da equipe\.

#strong[CAPS]\: Centro de Atenção Psicossocial\, serviço aberto e comunitário do SUS #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"BRASIL, 2001"#"."]\.

#strong[Escuta qualificada]\: atenção ao que a pessoa conta\, sem pressa de encaixar a fala num diagnóstico\.

#strong[Vínculo]\: relação de confiança entre a pessoa atendida e a equipe\, construída ao longo do cuidado\.]
}

#pagebreak(weak: true, to: "odd")
#block(width: 100%, height: 100%, {
  align(center + horizon, [
#align(center, heading(level: 1, numbering: none, outlined: false)[APPENDICES])
])
})
#pagebreak(weak: true, to: "odd")
#align(center, heading(level: 1, numbering: none, outlined: true)[APPENDIX A — Roteiro da entrevista de acolhimento])

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
O roteiro abaixo foi usado nas primeiras conversas com as pessoas que chegavam ao serviço\.

]

#alinea(1.25cm, [a\)], [O que trouxe você ao serviço hoje\?])
#alinea(1.25cm, [b\)], [Há quanto tempo você sente isso\?])
#alinea(1.25cm, [c\)], [Quem está com você nesse momento\?])

#heading(level: 2, numbering: (..n) => "A.1")[Perguntas de fechamento]

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
No fim da conversa\, a pessoa podia acrescentar o que quisesse\. Este título fica sem número automático e fora do sumário \(o número escrito à mão fica\)\.

]

#[
#set text(hyphenate: false)
#context {
  let largura = 16cm
  let tabela(partir) = block(breakable: partir, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%)[#layout(espaco => {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 0em, spacing: 0em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 0em, spacing: 0em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Semana]])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([#strong[Respostas]])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([1])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([12])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([2])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([15])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt, width: 100%)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); #set align(right); Source\: Prepared by the author]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -2, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[2], table.cell(colspan: 1)[15],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 2, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); #metadata(none) <apud-ilustracao-14>Table A\.1 — Perguntas respondidas por semana #context {
  let ini = locate(<apud-tabela-A.1-inicio>).page()
  let fim = locate(<apud-tabela-A.1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continued\)] else if aqui == fim [\(concluded\)] else [\(continued\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 2, stroke: 0.5pt), [#strong[Semana]], [#strong[Respostas]], table.cell(inset: 0pt)[],  table.hline(end: 2, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#metadata(none)<apud-tabela-A.1-inicio>1], table.cell(align: right)[12], table.cell(inset: 0pt)[], [#metadata(none)<apud-tabela-A.1-fim>2], table.cell(align: right)[15], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.hline(y: 3 + if topo { 1 } else { 0 }, end: 2, stroke: 0.5pt),
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 2, topo: false), width: espaco.width).width
  let doTitulo = measure([#metadata(none) <apud-ilustracao-14>Table A\.1 — Perguntas respondidas por semana], width: espaco.width).width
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

#pagebreak(weak: true, to: "odd")
#align(center, heading(level: 1, numbering: none, outlined: true)[APPENDIX B — Modelo do diário de campo])

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
Cada turno terminava com uma página do diário\: data\, atendimentos\, o que chamou atenção e o que levar para a supervisão\.

]

#pagebreak(weak: true, to: "odd")
#align(center, heading(level: 1, numbering: none, outlined: true)[ANNEX A — Termo de consentimento livre e esclarecido])

#block(above: 0.575em, below: 0.575em + 6pt, width: 100%)[
Texto do termo usado pelo serviço\, reproduzido com autorização da coordenação\. A água é H#apud-subscrito[2]O \(ver #context link(query(<apud-secao-1>).first().location())[“Trabalho de teste do Apud\: o acolhimento em saúde mental num relato de estágio”]\, isto é\, #context link(query(<apud-secao-1>).first().location())[“Trabalho de teste do Apud\: o acolhimento em saúde mental num relato de estágio”]\)\.

]

#pagebreak(weak: true, to: "odd")
#align(center, heading(level: 1, numbering: none, outlined: true)[SUBJECT INDEX])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 0.575em, spacing: 0.575em)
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
  let entrada(sub, corpo) = block(above: 0.575em, below: 0.575em, pad(left: if sub { 1cm } else { 0pt }, par(hanging-indent: 1cm, corpo)))
  entrada(false, [Outro termo #emph[see] Acolhimento])
  entrada(false, [Trabalho])
  entrada(true, [no texto#paginas(<apud-termo-0-0>)])
}

