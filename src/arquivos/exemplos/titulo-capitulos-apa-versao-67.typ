// Gerado pelo Apud com o modelo APA 7, revisão 38.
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
#set document(title: "10 anos de \"acolhimento\" #1 & *cuidado* x²")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
#set page(
  paper: "a4",
  margin: (left: 2.54cm, top: 2.54cm, right: 2.54cm, bottom: 2.54cm),
  foreground: context { apud-numeros-das-linhas(); apud-numeros-dos-passos(); { if calc.odd(here().page()) { place(top + right, dx: -2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))) } else { place(top + left, dx: 2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))) }; { let apud-texto = query(<apud-texto>); let apud-titulos = query(heading.where(level: 1, outlined: true)).filter(h => h.location().page() <= here().page() and (apud-texto.len() == 0 or h.location().page() >= apud-texto.first().location().page())); if apud-titulos.len() == 0 { none } else { let apud-secao = { show footnote: none; apud-titulos.last().body }; place(top + left, dx: 2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline")[#upper(apud-secao)]) } } } },
)
#set text(font: ("Times New Roman", "Liberation Serif"), size: 12pt, lang: "pt", region: "BR", top-edge: 0.8em, bottom-edge: -0.35em, hyphenate: false, overhang: false)
#set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 1.27cm, all: true))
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
#let apud-equacao(marca, linhas, numero: none, alinhada: true, fim: none, bloco: 0) = block(width: 100%, above: 1.15em + 0.6em, below: 1.15em + 0.6em, breakable: true, {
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
#show footnote.entry: it => {
  let n = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))
  set text(size: 10pt)
  set par(justify: false, leading: 0em, spacing: 0em, first-line-indent: 0pt)
  [#super(n) #it.note.body]
}
#let apud-nota-de-fim(n, propria, corpo) = {
  let entre = 0em
  set text(size: 10pt)
  set par(justify: false, leading: entre, spacing: entre, first-line-indent: 0pt)
  block(spacing: entre, width: 100%, [#super(n) #corpo])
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
  grid(columns: (100%,), rows: (auto, 1fr, 1fr), stack(v(3 * 2.3em), align(center)[#strong[10 anos de "acolhimento" \#1 \& \*cuidado\* #apud-formula("x^2", $attach(\u{1d465}, t: "2")$): um relato\_de estágio]], v(1 * 2.3em + 1.15em), align(center)[Ana Beatriz Ferreira \
Universidade de teste]), [], [])
})
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[Resumo])
#{
  set text(lang: "pt", region: "BR")
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
  [O texto do resumo\, em poucas palavras\.]
  parbreak()
  set par(first-line-indent: (amount: 1.27cm, all: true))
  [#emph[Palavras\-chave\:] acolhimento\, estágio]
}
#pagebreak(to: "odd")

#align(center, heading(level: 1, numbering: none, outlined: false)[Sumário])
#{
  set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em)
  show <apud-final>: none
  context {
  let numeros = (destaque-do-titulo(1, [10]), destaque-do-titulo(1, [1]), destaque-do-titulo(1, [2]), destaque-do-titulo(1, [3]))
  let largura = calc.max(0pt, ..numeros.map(x => measure(x).width))
  let recuo = if largura == 0pt { 0pt } else { largura + 0.5em }
  show outline.entry: it => context {
    let numero = if it.element.numbering == none { [] } else { destaque-do-titulo(it.level, numbering(it.element.numbering, ..counter(heading).at(it.element.location()))) }
    block(above: 1.15em, below: 1.15em, link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#destaque-do-titulo(it.level, it.body()) #box(width: 1fr, repeat(gap: 0.15em)[.])#sym.wj~#it.page()]))
  }
  outline(title: none, depth: 5)
  }
}
#pagebreak(to: "odd")

#metadata("texto") <apud-texto>
#heading(level: 1, numbering: (..n) => "10")[#strong[#emph[anos de]] "acolhimento" \#1 \& \*cuidado\*\: um relato\_de estágio] <apud-secao-1>

Um parágrafo antes do primeiro capítulo #metadata("apud-obra")\(Silva\, 2019\, p\. 15\)\.#super[1]

#page(flipped: true, columns: 1)[
#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, breakable: false, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-1>#strong[Figura 0\.1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Fluxo do acolhimento]]
#block(above: 0pt, below: 0pt, width: 100%, align(center, block(width: 96.7%)[#image("/imagens/0-6a4e80a049583610.png", width: 100%)]))
]

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, breakable: false, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-2>#strong[Figura 0\.2]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Fluxo do acolhimento]]
#block(above: 0pt, below: 0pt, width: 100%, align(center, block(width: 100%)[#block(above: 0pt, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #grid(columns: (12.11cm, 12.11cm, ), column-gutter: 0.4cm, row-gutter: (0.5em, 0.35cm, 0.5em, ),
align(bottom + center, image("/imagens/0-6a4e80a049583610.png", width: 12.11cm, alt: "(a) A primeira imagem")), align(bottom + center, image("/imagens/0-6a4e80a049583610.png", width: 12.11cm, alt: "(b) A mesma, ao lado")),
align(top + center)[\(a\) A primeira imagem], align(top + center)[\(b\) A mesma\, ao lado#super[2]],
align(bottom + center, image("/imagens/0-6a4e80a049583610.png", width: 12.11cm, alt: "(c)")), [],
align(top + center)[\(c\)], [],
)]]))
]

]
Veja a #context link(query(<apud-ilustracao-2>).first().location())[Figura 0\.2a] e a #context link(query(<apud-ilustracao-2>).first().location())[0\.2]\.

#align(center, heading(level: 1, numbering: none, outlined: false)[Notas])
#apud-nota-de-fim("1", none, [A nota de antes do primeiro capítulo\.])
#apud-nota-de-fim("2", none, [Repetida de propósito\.])

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "1")[Introdução]

O #context link(query(<apud-ilustracao-3>).first().location())[Código 1\.1] calcula a média\, e a #context link(query(<apud-linha-1-8>).first().location())[linha 8 do Código 1\.1] devolve o valor\; rode #apud-trecho("python media.py")\.

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-3>#strong[Código 1\.1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[A média em Python]]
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
#block(width: 100%, above: 0.3em, below: 0pt, sticky: false, line(length: 100%, stroke: 0.5pt))
]

A conta está na linha #context link(query(<apud-linha-2-2>).first().location())[linha 1 do Algoritmo 1\.1] do algoritmo\, com #apud-formula("x^2 + \\mathbb{R}", $attach(\u{1d465}, t: "2")class("binary", \u{2b})\u{211d}$)\.

#layout(espaco => { let corpo = [
#set align(left)
#set par(first-line-indent: 0pt, hanging-indent: 0pt, justify: false)
#block(width: 100%, above: 0pt, below: 0.5em, sticky: true, line(length: 100%, stroke: 0.5pt))
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-4>#strong[Algoritmo 1\.1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Soma dos inversos dos quadrados]]
#block(width: 100%, above: 0.3em, below: 0.3em, sticky: true, line(length: 100%, stroke: 0.5pt))
#[
#set par(leading: 0pt, spacing: 0pt)
#apud-passo([#strong[Entrada\:] um número #apud-formula("n", $\u{1d45b}$)], coluna: 1.15em, presa: true)
#apud-passo([#strong[para] #apud-formula("i \\leftarrow 1", $\u{1d456}class("relation", \u{2190})"1"$) #strong[até] #apud-formula("n", $\u{1d45b}$)], coluna: 1.15em, n: "1", marca: "apud-linha-2-2")
#apud-passo([#apud-formula-alta("s \\leftarrow s + \\frac{1}{i^2}", $\u{1d460}class("relation", \u{2190})\u{1d460}class("binary", \u{2b})class("normal", frac("1", attach(\u{1d456}, t: "2")))$)], nivel: 1, coluna: 1.15em, n: "2", presa: true)
#apud-passo([#strong[retorne] #apud-formula("s", $\u{1d460}$)], coluna: 1.15em, n: "3", presa: true)
]
#block(width: 100%, above: 0.3em, below: 0pt, sticky: true, line(length: 100%, stroke: 0.5pt))
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] Elaborado pela autora\.]
]; block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, inset: (top: 0.35em), width: 100%, breakable: measure(block(width: espaco.width, corpo)).height > 683pt, corpo) })

#apud-equacao("apud-equacao-1", ((codigo: "E &= mc^2", numero: none, celulas: ($display(\u{1d438})$, $display(#h(0.2778em)class("relation", \u{3d})\u{1d45a}attach(\u{1d450}, t: "2"))$, )), (codigo: "F &= \\left\\lVert a \\right\\rVert", numero: none, celulas: ($display(\u{1d439})$, $display(#h(0.2778em)class("relation", \u{3d})class("normal", lr(class("opening", \u{2016})\u{1d44e}class("closing", \u{2016}))))$, )), ), numero: [\(1\)], bloco: 10)

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-5>#strong[Código 1\.2]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Os aprovados]]
#block(width: 100%, above: 0pt, below: 0.3em, sticky: true, line(length: 100%, stroke: 0.5pt))
#apud-codigo[
#let l = apud-l.with(coluna: 0em)
#l([#apud-cn("SELECT")#" nome, nota"], presa: true)
#l([#apud-cn("FROM")#" alunos"])
#l([#apud-cn("WHERE")#" nota >= "#"7"#"  "#apud-ci("-- os aprovados")], presa: true)
#l([#"    "#apud-cn("ORDER")#" "#apud-cn("BY")#" nome;"], presa: true)
]
#block(width: 100%, above: 0.3em, below: 0pt, sticky: true, line(length: 100%, stroke: 0.5pt))
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] A nota vai de 0 a 10\. Dados fictícios\.]
]

#metadata(none)<apud-enunciado-3>#strong[Definição 1] (contração)\. A função #apud-formula("f", $\u{1d453}$) é uma contração se existe #apud-formula("c<1", $\u{1d450}class("relation", \u{3c})"1"$) com

#apud-equacao("apud-equacao-2", ((codigo: "d(f(x),f(y))\\leq c\\,d(x,y).", numero: none, celulas: ($display(\u{1d451}class("opening", \u{28})\u{1d453}class("opening", \u{28})\u{1d465}class("closing", \u{29})class("punctuation", \u{2c})\u{1d453}class("opening", \u{28})\u{1d466}class("closing", \u{29})class("closing", \u{29})class("relation", \u{2264})\u{1d450}#h(0.1667em)\u{1d451}class("opening", \u{28})\u{1d465}class("punctuation", \u{2c})\u{1d466}class("closing", \u{29})class("normal", \u{2e}))$, )), ), numero: [\(2\)], alinhada: false, bloco: 14)

#metadata(none)<apud-enunciado-1>#strong[Teorema 2] (Banach\, 1922)\. #apud-italico[Seja #apud-formula("f", $\u{1d453}$) uma #emph[contração]\. Então\:]

#alinea(1.27cm, [1\.], [#apud-italico[#apud-formula("f", $\u{1d453}$) tem um só ponto fixo\;]])
#alinea(1.27cm, [2\.], [#metadata(none)<apud-enunciado-2>#apud-italico[a sequência converge para ele\.]])

#apud-italico[Demonstração\.] Fica como exercício\.#h(0.7em)#h(1fr)#apud-fim

#strong[Conjectura\.] #apud-italico[Vale também sem a hipótese\.]

Pelo #context link(query(<apud-enunciado-1>).first().location())[teorema 2] e pelo #context link(query(<apud-enunciado-2>).first().location())[item 2 do teorema 2]\, com a #context link(query(<apud-enunciado-3>).first().location())[definição 1] e a #context link(query(<apud-equacao-2-0>).first().location())[equação 2]\, o caso está resolvido\.

O acolhimento é a primeira forma de cuidado #metadata("apud-obra")\(Silva\, 2019\, p\. 15\)\.#super[1] Volta a dizer o mesmo #metadata("apud-obra")\(Silva\, 2019\, p\. 16\)\.

#page(flipped: true, columns: 1)[
#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Mês])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Atendimentos])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Março])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([12])),))
  let ultima = 1
  let tabela = table(columns: colunas, stroke: (x, y) => if y == ultima { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(stroke: 0.5pt), [Mês], [Atendimentos], table.hline(stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [Março], [12],
    table.cell(colspan: 2, inset: 0pt, breakable: false)[],
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-6>#strong[Tabela 1\.1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Atendimentos por mês]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 1))))
]
})

#align(center, heading(level: 1, numbering: none, outlined: false)[Notas])
#apud-nota-de-fim("1", none, [A primeira nota do capítulo 1\.])

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "2")[O começo #apud-sublinhado[sublinhado] de um capítulo]

]
Aqui\, #apud-sublinhado[parágrafo liso]\, #apud-sublinhado[#strong[parágrafo forte]]\, #apud-sublinhado[#emph[parágrafo leve]] e #apud-sublinhado[#strong[#emph[parágrafo total]]]\. A área tem 5 m#apud-sublinhado-alto[#super[2]] e uma nota#super[1] no meio\.

#heading(level: 2, numbering: none)[Uma seção #apud-sublinhado[#emph[de leve]]]

#alinea(1.27cm, [•], [Aqui\, #apud-sublinhado[item liso]\, #apud-sublinhado[#strong[item forte]]\, #apud-sublinhado[#emph[item leve]] e #apud-sublinhado[#strong[#emph[item total]]]\.])
#alinea(1.27cm + 1 * 1.27cm, [•], [um subitem #apud-sublinhado[com traço]\;])
#alinea(1.27cm, [•], [o último item\.])

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
Aqui\, #apud-sublinhado[citação liso]\, #apud-sublinhado[#strong[citação forte]]\, #apud-sublinhado[#emph[citação leve]] e #apud-sublinhado[#strong[#emph[citação total]]]\.
])

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Grupo])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Valor #apud-sublinhado[#strong[médio]]])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([#apud-sublinhado[Célula]])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([12])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] Dados da #apud-sublinhado[pesquisa]\.]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -1, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), table.cell(colspan: 1)[#apud-sublinhado[Célula]], table.cell(colspan: 1)[12],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)
  let ultima = 1
  let tabela = table(columns: (..colunas, 0pt), stroke: (x, y) => if y == ultima and x < 2 { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(end: 2, stroke: 0.5pt), [Grupo], [Valor #apud-sublinhado[#strong[médio]]], table.cell(inset: 0pt)[], table.hline(end: 2, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#apud-sublinhado[Célula]], [12], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-7>#strong[Tabela 2\.1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Tabela com #apud-sublinhado[legenda]]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 1))))
]
})

O fim do texto\.

Como mostra a #context link(query(<apud-ilustracao-7>).first().location())[Tabela 2\.1]\, o dado confere#super[2]\. A que sumiu\: \[ilustração apagada\]\.

Para todo #apud-formula("x \\in \\mathbb{R}", $\u{1d465}class("relation", \u{2208})\u{211d}$)\, com #apud-formula-alta("\\left\\lVert x\\right\\rVert < \\qty{9,81}{m/s^2}", $class("normal", lr(class("opening", \u{2016})\u{1d465}class("closing", \u{2016})))class("relation", \u{3c})class("normal", "9,81"#h(0.1667em)"m"class("normal", \u{2f})attach(upright(\u{73}), t: "2"))$)\, a reação é #apud-formula-alta("\\ce{2H2 + O2 -> 2H2O}", $"2"#h(0.1667em)attach(upright(\u{48}), b: "2")class("binary", \u{2b})attach(upright(\u{4f}), b: "2")class("relation", attach(limits(stretch(\u{2192}, size: #(100% + 1.2em)))))"2"#h(0.1667em)attach(upright(\u{48}), b: "2")"O"$)\.

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Tempo \(min\)])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Volume])), (x: 2, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Erro])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([0])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([#apud-formula("\\num{3.168,2}", $class("normal", "3.168,2")$)])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([0\,05\*])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([10])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (1, 0), inteira: false, minima: 1, corpo: vestir([7\.253\,9])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([–])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] Valores fictícios\. Dados da pesquisa\.]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -2, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), table.cell(colspan: 1)[10], table.cell(colspan: 1)[7\.253\,9], table.cell(colspan: 1)[–],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(end: 3, stroke: 0.5pt), [Tempo \(min\)], [Volume], [Erro], table.cell(inset: 0pt)[],  table.hline(end: 3, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [0], table.cell(align: right)[#apud-formula("\\num{3.168,2}", $class("normal", "3.168,2")$)], [0\,05\*], table.cell(inset: 0pt)[], [10], table.cell(align: right)[7\.253\,9], [–], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.hline(y: 3, end: 3, stroke: 0.5pt),
    table.cell(colspan: 3, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-8>#strong[Tabela 2\.2]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Medidas de #apud-formula("\\ce{H2O2}", $attach(upright(\u{48}), b: "2")attach(upright(\u{4f}), b: "2")$)]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 2))))
]
})

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 1.15em, spacing: 1.15em)
  let largura-de(corpo) = measure({ box(width: 0pt); corpo }).width
  let metades-1 = ("1": ([0], [\,5]), "2": ([12], [\,25]),)
  let antes-1 = calc.max(..metades-1.values().map(p => largura-de(p.at(0))))
  let depois-1 = calc.max(..metades-1.values().map(p => largura-de(p.at(1))))
  let numero-1(linha, marcas, haste, inteira) = layout(lugar => { let (a, b) = metades-1.at(linha); marcas; if antes-1 + depois-1 <= lugar.width + 0.01pt { box({ haste; h(antes-1 - largura-de(a)); a; b; h(depois-1 - largura-de(b)) }) } else { inteira } })
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Medida])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Erro])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([a])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: true, minima: 1, corpo: vestir([#numero-1("1", [], none, [0\,5])])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([b])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: true, minima: 1, corpo: vestir([#numero-1("2", [], none, [12\,25])])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] Dados de teste\.]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -2, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), table.cell(colspan: 1)[b], table.cell(colspan: 1)[12\,25],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)

  let tabela = table(columns: (..colunas, 0pt), stroke: none, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(end: 2, stroke: 0.5pt), [Medida], [Erro], table.cell(inset: 0pt)[],  table.hline(end: 2, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [a], table.cell(align: center)[#numero-1("1", [], none, [0\,5])], table.cell(inset: 0pt)[], [b], table.cell(align: center)[#numero-1("2", [], none, [12\,25])], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    
    table.hline(y: 3, end: 2, stroke: 0.5pt),
    table.cell(colspan: 2, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-9>#strong[Tabela 2\.3]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Os erros das medidas]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 1))))
]
})

#align(center, heading(level: 1, numbering: none, outlined: false)[Notas])
#apud-nota-de-fim("1", none, [Aqui\, #apud-sublinhado[nota liso]\, #apud-sublinhado[#strong[nota forte]]\, #apud-sublinhado[#emph[nota leve]] e #apud-sublinhado[#strong[#emph[nota total]]]\.])
#apud-nota-de-fim("2", none, [Ver também a #context link(query(<apud-ilustracao-7>).first().location())[Tabela 2\.1]\.])

#align(center, heading(level: 1, numbering: none, outlined: false)[Referências])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 1.27cm, leading: 1.15em, spacing: 1.15em + 0 * 1.15em)
  set block(spacing: 1.15em + 0 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"Silva, J. P. (2019). "#emph[#"Psicologia clínica CO"]#h(0pt, weak: true)#sub[#emph[#"2"]]#emph[#": Fundamentos e prática"]#" (2ª ed.). Vozes."])
}

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "3")[Método]

Foram dez meses\, segundo #metadata("apud-obra")Lima et al\. \(2018\, p\. 20\)\.#super[1] E de novo #metadata("apud-obra")\(Silva\, 2019\, p\. 17\)\. A água é H#apud-subscrito[2]O \(ver #context link(query(<apud-secao-1>).first().location())[“10 anos de ‘acolhimento’ \#1 \& \*cuidado\*\: um relato\_de estágio”]\, isto é\, #context link(query(<apud-secao-1>).first().location())[“10 anos de ‘acolhimento’ \#1 \& \*cuidado\*\: um relato\_de estágio”]\)\.

#apud-equacao("apud-equacao-3", ((codigo: "\\overline{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i", numero: none, celulas: ($display(class("normal", overline(\u{1d465}))class("relation", \u{3d})class("normal", frac("1", \u{1d45b}))attach(\u{2211}, t: \u{1d45b}, b: \u{1d456}class("relation", \u{3d})"1")attach(\u{1d465}, b: \u{1d456}))$, )), ), numero: [\(3\)], alinhada: false, bloco: 39)

#[
#set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
onde #apud-formula("n", $\u{1d45b}$) é o tamanho da amostra\. A #context link(query(<apud-equacao-3-0>).first().location())[equação 3] resume os dados\, e a conta segue em duas linhas\:
]

#apud-equacao("apud-equacao-4", ((codigo: "a &= b + c", numero: [\(4a\)], celulas: ($display(\u{1d44e})$, $display(#h(0.2778em)class("relation", \u{3d})\u{1d44f}class("binary", \u{2b})\u{1d450})$, )), (codigo: "&= d", numero: [\(4b\)], celulas: ($display("")$, $display(#h(0.2778em)class("relation", \u{3d})\u{1d451})$, )), ), bloco: 41)

Os passos vêm a seguir\.

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, breakable: false, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-10>#strong[Figura 3\.1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Outro fluxo]]
#block(above: 0pt, below: 0pt, width: 100%, align(center, block(width: 100%)[#image("/imagens/0-6a4e80a049583610.png", width: 100%)]))
]

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Grupo])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Total])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([A])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([5])),))
  let ultima = 1
  let tabela = table(columns: colunas, stroke: (x, y) => if y == ultima { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(stroke: 0.5pt), [Grupo], [Total], table.hline(stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [A], [5],
    table.cell(colspan: 2, inset: 0pt, breakable: false)[],
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#metadata(none) <apud-ilustracao-11>#strong[Tabela 3\.1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Participantes]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 1))))
]
})

#align(center, heading(level: 1, numbering: none, outlined: false)[Notas])
#apud-nota-de-fim("1", none, [A primeira nota do capítulo 2\.])

#align(center, heading(level: 1, numbering: none, outlined: false)[Referências])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 1.27cm, leading: 1.15em, spacing: 1.15em + 0 * 1.15em)
  set block(spacing: 1.15em + 0 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"Lima, A., Costa, B., & Reis, C. (2018). "#emph[#"Saúde mental na atenção básica"]#". Artmed."])
  block(par[#"Silva, J. P. (2019). "#emph[#"Psicologia clínica CO"]#h(0pt, weak: true)#sub[#emph[#"2"]]#emph[#": Fundamentos e prática"]#" (2ª ed.). Vozes."])
}

