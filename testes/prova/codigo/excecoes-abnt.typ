#set document(title: "“Aqui na rua, não”")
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

#align(center, heading(level: 1, numbering: none, outlined: false)[RESUMO])
#{
  set text(hyphenate: auto)
  show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
  set text(lang: "pt", region: "BR")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [Este artigo analisa como a população em situação de rua é constituída nos decretos verbais dos prefeitos da região da Foz do Rio Itajaí\-Açu\, em Santa Catarina\, em 2025\. Com a Análise de Práticas Discursivas\, foram examinados 41 pronunciamentos públicos\, entrevistas\, reportagens e conteúdos de mídias institucionais\, organizados em três categorias\: sujeito\, ofertas de atendimento e benefícios\. Os resultados mostram que os gestores descrevem essa população por juízos morais e associações com drogas\, desordem e insegurança\, e apresentam casas de passagem\, auxílio\-passagem\, internações e campanhas contra a esmola como cuidado\. Conclui\-se que a linguagem da assistência legitima práticas de higienização\, exclusão e institucionalização\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  block(width: 100%, above: 0em, below: 0.575em + 1 * 1.15em, [#strong[Palavras\-chave\:] população em situação de rua\; políticas públicas\; práticas discursivas\; Psicologia\.#parbreak()])
}

#align(center, block(below: 1.725em)[#strong[“Not here on the street”\: homeless people in the mayors’ verbal decrees in the Foz do Rio Itajaí\-Açu region]])
#align(center, heading(level: 1, numbering: none, outlined: false)[ABSTRACT])
#{
  set text(hyphenate: auto)
  show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
  set text(lang: "en")
  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: (amount: 0pt, all: true))
  [This article analyzes how homeless people are constituted in the verbal decrees of the mayors of the Foz do Rio Itajaí\-Açu region\, in Santa Catarina\, Brazil\, in 2025\. Using the Analysis of Discursive Practices\, 41 public statements\, interviews\, news reports and institutional media contents were examined and organized into three categories\: subject\, care offers and benefits\. The results show that the officials describe this population through moral judgments and associations with drugs\, disorder and insecurity\, and present shelters\, bus tickets\, hospitalizations and campaigns against almsgiving as care\. The language of assistance legitimizes practices of social cleansing\, exclusion and institutionalization\.]
  parbreak()
  v(1 * 1.15em)
  set par(first-line-indent: (amount: 0pt, all: true))
  block(width: 100%, above: 0em, below: 0.575em + 1 * 1.15em, [#strong[Keywords\:] homeless people\; public policies\; discursive practices\; Psychology\.#parbreak()])
}

#metadata("texto") <apud-texto>
#set text(hyphenate: auto)
#show heading: set text(hyphenate: false)
#show regex("\b\p{Lu}{2,}\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }
#[
#show heading: it => {
  set par(justify: false, first-line-indent: 0pt)
  let d(x) = emph(x)
  let corpo = if it.numbering == none { d(it.body) } else if true { d(counter(heading).display(it.numbering)); h(0.25em); d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, sticky: true, align(center, corpo))
}
#heading(level: 1, numbering: (..n) => "1")[Introdução]
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A população em situação de rua \(PSR\)\, é uma das manifestações mais cruéis da questão social\, resultante de uma combinação complexa de fatores econômicos\, políticos e sociais\, sendo um dos grupos que expressa mais fortemente a materialização da violência imposta pelo sistema capitalista sobre as vidas humanas #metadata("apud-obra")#metadata("apud-obra")\(Medeiros\, 2020\; Silva\, 2009\)\. No Brasil\, diante do crescimento substancial do número de pessoas que passam a utilizar ruas e espaços públicos como formas precárias e improvisadas de moradia\, a presença da população em situação de rua\, cada vez mais indissociável da paisagem urbana contemporânea\, tem sido progressivamente incorporada ao imaginário social\. Conforme levantamento realizado pelo Instituto de Pesquisa Econômica Aplicada \(IPEA\)\, observou\-se um aumento significativo no número de PSR no Brasil ao longo da última década\. Em 2013\, esse número era de 21\.934 indivíduos\, já em 2023 a estimativa era de 227\.087 pessoas em situação de rua\. Entre os anos de 2012 e 2022\, o crescimento percentual dessa população foi de 211\% #metadata("apud-obra")\(Natalino\, 2023\)\.
]

#[
#set par(justify: false, leading: 0em, spacing: 0em, first-line-indent: (amount: 1.25cm, all: true))
#set align(center)
Para além da naturalização desse fato no imaginário popular\, percebe\-se que o problema ainda ocupa um espaço muito limitado no âmbito das políticas públicas brasileiras #metadata("apud-obra")\(Monzelli\; Navarro\; Cagnin\, 2023\)\. Conforme aponta #metadata("apud-obra")Oliveira \(2017\)\, a existência de pessoas vivendo nas ruas das principais metrópoles do mundo passou a integrar as agendas das políticas públicas apenas na década de 1970\. Cinco décadas depois\, apesar dos avanços na garantia de direitos fundamentais\, a partir da Constituição da República Federativa #metadata("apud-obra")\(Brasil\, 1988\)\, ainda se percebe a falta de políticas públicas eficientes para essa população\, mostrando a negligência do poder público na garantia de direitos do cidadão em situação de rua\, que deve ter condições mínimas de sobrevivência asseguradas #metadata("apud-obra")\(Ceolin\; Terra\; Carmona\, 2020\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 0pt, all: true))
A insuficiência ou total ausência de direitos sociais para esse grupo populacional decorre\, segundo #metadata("apud-obra")Palhares \(2021\)\, do uso fragmentado e injustificado dos princípios e normas pela administração pública nas tomadas de decisões relativas à implementação de políticas públicas\. Dialogando com essa perspectiva\, #metadata("apud-obra")Monzelli\, Navarro e Cagnin \(2023\) compreendem que a população em situação de rua configura um dos problemas sociais mais urgentes do capitalismo contemporâneo\, na medida em que evidencia e favorece uma série de processos de desumanização\. Nessa mesma linha\, os autores sustentam que tal condição não é acidental\, mas historicamente indispensável à autorreprodução do capital\, o que contribui para a manutenção do caráter predominantemente reformista das políticas públicas brasileiras\.
]

Adensando essa compreensão acerca da gênese econômica do fenômeno\, #metadata("apud-obra")Silva \(2009\) aponta que a causa principal dessa realidade está na criação de uma superpopulação relativa\, ou exército industrial de reserva\, gerada pelo próprio avanço da acumulação capitalista\. Essa população supérflua constitui a parcela de trabalhadores desempregados que\, embora plenamente apta ao trabalho\, permanece à margem do mercado e não é absorvida pela estrutura produtiva\. Afastados dos postos formais\, esses sujeitos passam a depender da mendicância ou de ocupações informais para sobreviver #metadata("apud-obra")\(Engels\, 2008\)

#[
#set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 1.25cm, all: true))
#set align(right)
Na região catarinense da Foz do Rio Itajaí\-açu\, foco deste trabalho\, há escassez de dados precisos sobre a PSR\, uma vez que essa população não é incluída nos censos demográficos brasileiros realizados pelo Instituto Brasileiro de Geografia e Estatística \(IBGE\)\. Assim\, pesquisas de contagem nacionais\, estaduais e\/ou municipais realizadas paralelamente tentam preencher essa lacuna #metadata("apud-obra")\(Arantes\, 2017\)\. De acordo com levantamento realizado pela Secretaria de Desenvolvimento Social de Santa Catarina\, em 2019 havia 3\.640 pessoas em situação de rua cadastradas no Cadastro Único \(CadÚnico\) no estado\. Entre os municípios da região da Foz do Rio Itajaí\-açú\, Itajaí e Balneário Camboriú apresentaram os maiores números\, com 301 e 92 pessoas em situação de rua\, respectivamente #metadata("apud-obra")\(Santa Catarina\, 2019\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Em levantamento mais recente\, o Ministério Público de Santa Catarina \(MPSC\) identificou\, em 2025\, 11\.588 pessoas em situação de rua cadastradas no CadÚnico em todo o estado\. Na região da Foz do Rio Itajaí\-açú\, foram registradas 1\.675 pessoas\, sendo que\, somente em Balneário Camboriú\, o número de cadastrados chegou a 481\, representando um aumento expressivo em relação aos 92 cadastros no levantamento de 2019 #metadata("apud-obra")\(Ministério Público de Santa Catarina\, 2025\)\. Entretanto\, pode\-se supor que a quantidade real seja consideravelmente maior\, já que a ocorrência de subnotificações pelas prefeituras e o uso limitado do CadÚnico por esses municípios\, dificultam a realização de análises precisas acerca da possível saturação do sistema CadÚnico #metadata("apud-obra")\(Dias\; Migliari\, 2022\)\.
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
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.15em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Lugar])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2019])), (x: 2, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2025])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Santa Catarina])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([3\.640])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([11\.588])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Foz do Rio Itajaí\-Açu])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([–])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([1\.675])), (x: 0, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Itajaí])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([301])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([–])), (x: 0, y: 4, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Balneário Camboriú])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([92])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([481])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Santa Catarina \(2019\) e Ministério Público de Santa Catarina \(2025\)]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -4, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.15em), table.cell(colspan: 1)[Balneário Camboriú], table.cell(colspan: 1)[92], table.cell(colspan: 1)[481],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)
  let ultima = 4 + if topo { 1 } else { 0 }
  let tabela = table(columns: (..colunas, 0pt), stroke: (x, y) => if y == ultima and x < 3 { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.15em), align: (x, y) => if y < 2 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (..if topo { (table.cell(colspan: 3, align: left, inset: (x: 0pt, top: 0pt, bottom: 0.575em))[#set par(leading: 0.575em, spacing: 0.575em); Tabela 1 – Pessoas em situação de rua cadastradas no CadÚnico em Santa Catarina #context {
  let ini = locate(<apud-tabela-1-inicio>).page()
  let fim = locate(<apud-tabela-1-fim>).page()
  let aqui = here().page()
  if ini != fim {
    block(above: 0.575em, below: 0pt, width: 100%, align(right, if aqui == ini [\(continua\)] else if aqui == fim [\(conclusão\)] else [\(continuação\)]))
  }
}], table.cell(inset: 0pt, stroke: none)[]) } else { () }, table.hline(end: 3, stroke: 0.5pt), [Lugar], [2019], [2025], table.cell(inset: 0pt)[], table.hline(end: 3, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [#metadata(none)<apud-tabela-1-inicio>Santa Catarina], [3\.640], [11\.588], table.cell(inset: 0pt)[], [Foz do Rio Itajaí\-Açu], [–], [1\.675], table.cell(inset: 0pt)[], [Itajaí], [301], [–], table.cell(inset: 0pt)[], [#metadata(none)<apud-tabela-1-fim>Balneário Camboriú], [92], [481], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.cell(colspan: 3, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, if topo { 1 } else { 0 }, tabela)
})
  let natural = measure(grade((auto,) * 3, topo: false), width: espaco.width).width
  let doTitulo = measure([Tabela 1 – Pessoas em situação de rua cadastradas no CadÚnico em Santa Catarina], width: espaco.width).width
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
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A subnotificação e a falta de dados consistentes sobre essa população refletem nas políticas públicas municipais\, que frequentemente se manifestam por meio da criminalização e da repressão das pessoas em situação de rua por agentes públicos \(referência apagada\)\. Em Balneário Camboriú\, por exemplo\, há denúncias de indícios de tortura e violência durante abordagens\, que são objeto de investigação pelo Ministério Público de Santa Catarina #metadata("apud-obra")\(Ministério Público de Santa Catarina\, 2024\)\. Segundo o Relatório da Missão do CNDH a Santa Catarina para Apurar Violações aos Direitos Humanos da População em Situação de Rua no Estado \(2024\)\:
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
As ações de resgate social\, que em Balneário Camboriú podem ser descritas como sequestro de vidas\, que são levadas coercitivamente para instituições que apenas as poderiam receber voluntariamente\, são o retrato mais forte de higienismo social encontrado ao longo desta Missão #metadata("apud-obra")\(Conselho Nacional de Direitos Humanos\, 2024\, p\. 37\)\.
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Esses episódios ilustram um padrão que não se restringe a um único município\. As práticas de repressão e controle observadas em Balneário Camboriú repetem\-se em outras cidades da região\, revelando uma forma de gestão pautada pela exclusão territorial e social\. A remoção sistemática da população em situação de rua das áreas centrais\, com o seu deslocamento forçado para regiões periféricas ou até mesmo para outros municípios\, é uma prática recorrente \(referência apagada\)\. Uma amostra desse procedimento ocorreu em Itajaí\, onde\, em operação clandestina da Polícia Militar\, cerca de trinta pessoas em situação de rua foram agredidas e escoltadas a pé pela BR\-101 até Balneário Camboriú #metadata("apud-obra")\(Morador \[\.\.\.\]\, 2024\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Para além das forças de segurança\, essas ações repressivas envolvem também o campo da assistência social\. De modo geral\, são também muito frequentes as cobranças aos serviços do Sistema Único de Assistência Social \(SUAS\) para a retirada da população em situação de rua dos espaços públicos ou de estabelecimentos comerciais #metadata("apud-obra")\(Medeiros\, 2020\)\. Essas medidas são frequentemente legitimadas pelo discurso de gestores municipais\, expressos em decretos\, entrevistas e vídeos nas redes sociais\, nos quais reforçam representações excludentes da população em situação de rua\. Nesse contexto\, o Estado atua como higienizador\, utilizando o ordenamento jurídico para aplicar medidas como a eliminação dos doentes\, o controle dos contagiosos e a exclusão dos delinquentes e dos considerados "degenerados" #metadata("apud-obra")\(Foucault\, 1979\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Desse modo\, as políticas direcionadas à população em situação de rua não podem ser dissociadas dos discursos públicos produzidos pelos gestores\. Relação também apontada pelo Relatório da Missão do CNDH a Santa Catarina\, ao destacar que\:
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
\[\.\.\.\] foi ficando mais e mais evidente que a violência praticada em Santa Catarina refletia\, em grande medida\, o discurso de ódio contra essa população veiculado por Prefeitos e outras autoridades municipais\, inclusive com finalidade eleitoral\, valendo\-se da imprensa local e das mídias sociais para ampliar o alcance das manifestações de ódio #metadata("apud-obra")\(Conselho Nacional de Direitos Humanos\, 2024\, p\. 81\)\.
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A Constituição da República Federativa do Brasil \(CF\)\, de 1988\, em seu artigo 1º\, inciso III\, dispõe sobre a dignidade da pessoa humana\, assegurando os direitos fundamentais e as garantias individuais do ser humano #metadata("apud-obra")\(Brasil\, 1988\)\. Nesse sentido\, mostra\-se indispensável realizar uma análise crítica e problematizar as narrativas que sustentam e legitimam tais práticas\, uma vez que o discurso dos gestores públicos\, expresso em decretos\, pronunciamentos e mídias institucionais\, produz sentidos e orienta modos de governo sobre essa população #metadata("apud-obra")\(Bernardes\; Menegon\, 2007\)\. Essa reflexão é essencial para superar a fragmentação das políticas públicas voltadas a esse grupo populacional e promover uma atenção integral à pessoa em situação de rua \(referência apagada\)\, conforme determinam a Constituição Federal e a Política Nacional para a População em Situação de Rua #metadata("apud-obra")\(Brasil\, 2009\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Neste sentido\, o artigo busca responder como os decretos narrativos do poder executivo municipal produzem políticas públicas para a população em situação de rua na região da Foz do Rio Itajaí\-açú\. Compreende\-se como decretos narrativos as entrevistas\, publicações em redes sociais em que os prefeitos e prefeitas decretam algo sobre a população de rua que pode\, ou não\, estar alinhada aos decretos administrativos e leis municipais\. Assim\, o objetivo central é analisar as narrativas sobre políticas públicas voltadas para pessoas em situação de rua na região da Foz do Rio Itajaí\, identificando os desafios e impactos das medidas implementadas\.
]

#heading(level: 1, numbering: (..n) => "2")[Metodologia]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Adotamos como referencial teórico\-metodológico a Análise de Práticas Discursivas\, conforme proposta por #metadata("apud-obra")Spink \(2013\)\, referencial construcionista que entende o discurso como prática social produtora de sentidos\, posições de sujeito e formas de governo\. Nessa perspectiva\, a linguagem não apenas descreve os atos de governo\, mas os institui como realidade\, sendo condição de sua existência #metadata("apud-obra")\(Bernardes\; Menegon\, 2007\)\. Segundo #metadata("apud-obra")Spink e Medrado \(2013\)\, pode\-se definir práticas discursivas como “linguagem em ação\, ou seja\, as maneiras a partir das quais as pessoas produzem sentidos e se posicionam em relações sociais cotidianas”\. Assim\, compreende\-se que as narrativas do poder público municipal constituem práticas discursivas que materializam políticas e configuram sentidos sobre determinados grupos sociais\, neste caso\, a população em situação de rua\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
O estudo tem como objeto de análise o panorama atual das políticas públicas destinadas às pessoas em situação de rua na região da Foz do Rio Itajaí\-açú\, com foco nos municípios de Itajaí\, Navegantes\, Balneário Camboriú\, Camboriú e Itapema\. Busca\-se compreender de que maneira as narrativas públicas dos prefeitos\, expressas em pronunciamentos oficiais\, entrevistas\, reportagens e mídias institucionais\, produzem sentidos sobre essa população e orientam as ações da gestão municipal\. A análise pretende identificar como essas falas se articulam à práticas de exclusão e institucionalização\, bem como confrontar essas abordagens com as diretrizes nacionais e internacionais de proteção aos direitos humanos e com as políticas voltadas à população em situação de rua\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Como ressalta #metadata("apud-obra")Spink \(2013\, p\. 112\)\:
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
Os documentos de domínio público são produtos sociais tornados públicos\. Eticamente estão abertos para análise por pertencerem ao espaço público\, por terem sido tornados públicos de uma forma que permite a responsabilização\. Podem refletir as transformações lentas em posições e posturas institucionais assumidas pelos aparelhos simbólicos que permeiam o dia a dia ou\, no âmbito das redes sociais\, pelos agrupamentos e coletivos que dão forma ao informal\, refletindo o ir e vir de versões circulantes assumidas ou advogadas\.
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
O conjunto de materiais analisados é composto por decretos municipais\, pronunciamentos públicos\, entrevistas\, reportagens e registros audiovisuais de domínio público\, disponibilizados em canais oficiais das prefeituras e na mídia local\. Neste estudo\, serão consideradas as declarações de prefeitos e gestores referentes ao ano de 2025\, correspondente ao primeiro ano dos atuais mandatos nos municípios da Foz do Rio Itajaí\-açu\, incluindo também aquelas vinculadas ao período de campanha eleitoral\. No entanto\, considerando o caráter dinâmico da realidade social e das políticas municipais analisadas\, acontecimentos posteriores ao recorte temporal inicialmente estabelecido também foram incorporados quando apresentaram relevância direta para o objeto da pesquisa\, como o fechamento do Centro POP e a abertura de uma nova casa de passagem em um dos municípios analisados\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Esses documentos são compreendidos como “decretos narrativos”\, isto é\, documentos verbais de domínio público nos quais a narrativa dos prefeitos produz efeitos simbólicos e políticos que ultrapassam o âmbito administrativo\, influenciando os modos de pensar\, agir e gerir a questão da população em situação de rua\.
]

#heading(level: 1, numbering: none)[Resultados e Discussão]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Para fins da presente análise\, o material foi organizado em três categorias centrais\: Sujeito\, Ofertas de Atendimento e Benefícios\. Essas categorias foram construídas a partir da recorrência temática observada nos documentos e da relevância discursiva dos enunciados para compreender como a população em situação de rua é nomeada\, caracterizada e inserida nas políticas públicas municipais\. Essa organização buscou identificar os sentidos produzidos pelos gestores municipais sobre quem é esse sujeito\, quais problemas são associados à sua presença nos espaços urbanos e quais formas de intervenção são apresentadas como legítimas\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
O corpus da pesquisa é composto por 41 decretos verbais\, reunindo pronunciamentos oficiais\, entrevistas\, reportagens e conteúdos veiculados em mídias institucionais e redes sociais\. Vale ressaltar que\, embora o município de Navegantes integre o recorte territorial definido para a análise\, não foram encontrados decretos verbais relevantes dos gestores municipais sobre a população em situação de rua\.#footnote[Navegantes integra o recorte territorial da análise\, mas não teve\, em 2025\, decretos verbais relevantes sobre a população em situação de rua\.] Por essa razão\, o foco da investigação recaiu principalmente sobre os municípios de Balneário Camboriú\, Camboriú\, Itajaí e Itapema\. Esses decretos narrativos foram analisados considerando tanto o conteúdo das falas quanto seus contextos de circulação\. Embora tenham sido organizadas analiticamente em três categorias\, essas dimensões aparecem de forma articulada no corpus\. Desse modo\, a análise busca evidenciar como os decretos verbais produzem uma cadeia discursiva que vai da definição do sujeito à legitimação das formas de intervenção\, revelando os sentidos atribuídos à situação de rua e às responsabilidades do poder público municipal\.
]

#[
#show heading: it => {
  set par(justify: false, first-line-indent: 0pt)
  let d(x) = x
  let corpo = if it.numbering == none { d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, sticky: true, corpo)
}
#heading(level: 2, numbering: (..n) => "2.1")[A construção do sujeito nos decretos verbais]
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Para compreender as construções do sujeito presentes nos decretos verbais analisados\, é necessário\, inicialmente\, definir a própria categoria “sujeito”\. Conforme #metadata("apud-obra")Spink\, Figueiredo e Brasilino \(2011\)\, é “nomenclatura ao léu semântico”\, podendo referir\-se tanto ao “assujeitamento”\, entendido como a passividade frente a processos sociais impositivos\, quanto à possibilidade de subjetivação\, relacionada à capacidade de ter consciência de si\. A partir de uma leitura foucaultiana\, #metadata("apud-obra")Fonseca \(2003\) esclarece que o termo “sujeito” serviria para designar um indivíduo preso a uma identidade que reconhece como própria\, constituída pelos processos de subjetivação\. Esses processos\, justapostos aos de objetivação \(a constituição do indivíduo moderno como objeto\, como corpo dócil e útil a partir dos mecanismos disciplinares\)\, permitem compreender de forma mais abrangente a identidade do indivíduo moderno\, marcada pela condição simultânea de sujeito e de objeto dócil e útil\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
No Brasil\, expressões como mendigo\, andarilho\, errante\, morador de rua\, homem de rua\, habitante da rua\, sem\-teto\, pedinte\, compõem um vasto repertório utilizado para designar o sujeito que faz dos espaços públicos sua moradia\. Essa pluralidade reflete a heterogeneidade desse grupo social e as distintas formas de vivenciar tal condição #metadata("apud-obra")\(Mattos\, 2006\)\. No âmbito das políticas públicas\, consolida\-se o uso da expressão “pessoa em situação de rua”\, adotada também nesta pesquisa\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Diferentemente de outras expressões amplamente utilizadas\, como “morador de rua” e “população de rua”\, a denominação “pessoas em situação de rua” enfatiza\, de forma intencional\, o termo pessoa antes de qualquer outra qualificação\, considerando a necessidade de reconhecê\-las\, primordialmente\, como seres humanos #metadata("apud-obra")\(Mattos\, 2006\)\. Como apontam \(referência apagada\)\, a noção de pessoa é “intrinsecamente relacional” e se constitui no interior das relações sociais por meio de um processo de negociação\, no qual se engaja em trocas simbólicas em um espaço de intersubjetividade\, ou\, mais precisamente\, de interpessoalidade\. Acrescenta\-se que\, para além dessas dinâmicas relacionais\, a noção de pessoa aponta para a importância de considerar o papel das tecnologias de governo\, sobretudo dos documentos que cristalizam identidades \(RG\, passaportes\, certificados de nascimento\, de batismo\, entre outros\)\, na conformação de uma complexa matriz de práticas sociais que\, historicamente\, tornaram necessário teorizar sobre esse ser que somos\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Ao utilizar a expressão situação\, busca\-se evidenciar o caráter transitório e não permanente da condição de estar na rua\. O termo destaca a dimensão dinâmica dessa realidade social\, não só pela possibilidade de saída das ruas\, mas\, sobretudo\, por remeter a um modo de vida volátil\, móvel\, indefinido #metadata("apud-obra")\(Mattos\, 2006\)\. Ainda assim\, essa designação pode ser problematizada\, uma vez que tende a invisibilizar aqueles sujeitos que têm uma relação constante e prolongada com o habitar as ruas #metadata("apud-obra")\(Santos\, 2014\)\, pois\, ao enfatizar a ideia de que essa condição é temporária\, o termo acaba refletindo uma forma de organização da cidade pensada verticalmente\, que reduz os espaços públicos e amplia os espaços privados\, fazendo com que a rua seja vista apenas como um lugar de passagem\. Nesse contexto\, a rua passa a ser tratada como um “não\-lugar” para essas pessoas\, já que sua permanência ali é socialmente percebida como inadequada ou indesejada #metadata("apud-obra")\(Cunda\; Silva\, 2020\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
No que tange aos decretos verbais dos prefeitos da Foz do Rio Itajaí\-açú no material analisado\, o sujeito é majoritariamente denominado “pessoa em situação de rua”\, bem como por variações do termo\, como “homens em situação de rua”\, “cidadão em situação de rua” e “pessoa que está na rua”\. Contudo\, essa escolha não é homogênea\. Em pronunciamentos mais incisivos\, observa\-se o uso da expressão “morador de rua”\. Situado entre os dois\, aparece ainda o uso de expressões híbridas\, como “morador em situação de rua”\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Apesar da predominância do uso da expressão “pessoa em situação de rua” pelos gestores municipais\, tal emprego parece operar\, em grande medida\, mais como um alinhamento à terminologia técnico\-institucional do que como a incorporação efetiva de uma perspectiva que reconheça esses sujeitos enquanto pessoas\, portadoras de direitos e inseridas em um contexto social mais amplo\. Isso se evidencia pela forma como\, nos materiais analisados\, aparece frequentemente associada a discursos centrados na higiene\, na segurança pública e na dependência química\, deslocando o foco da condição do sujeito para uma abordagem que aponta para o risco\, o controle e a gestão de comportamentos considerados desviantes\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa racionalidade política encontra expressão nos pronunciamentos que articulam a premissa de “oferecer suporte a quem precisa” à necessidade de “garantir que nossos espaços públicos continuem organizados e seguros” \(Prefeito 04\, 2025\)\. Nessa formulação\, o discurso oficial converte o suposto “tratamento adequado” em lastro moral para assegurar a “tranquilidade para quem vive e trabalha” nos centros urbanos \(Secretário 02\, 2025\)\. Isso é também corroborado\, pela constante presença dos órgãos de segurança como elementos centrais das manifestações públicas analisadas\, enquadrando o sujeito enquanto um elemento possivelmente perigoso\. Logo\, a linguagem aparentemente mais humanizada convive com a reprodução de lógicas discursivas que tendem à patologização e à criminalização da população em situação de rua\, esvaziando\, em certa medida\, o potencial político da terminologia ao reduzi\-la a um marcador administrativo\. O que se evidencia é um descompasso entre a atualização lexical e a permanência de determinadas estruturas discursivas\, nas quais esses sujeitos seguem sendo compreendidos como simples objetos de intervenção estatal\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A caracterização desse sujeito como um agente oportunista\, que subverte o espaço público em benefício próprio\, aparece com maior clareza nos materiais onde o discurso abandona o verniz técnico\-administrativo e adota expressões como “morador de rua” e suas variantes\. Aqui\, o discurso articula a presença dessas pessoas nos espaços públicos não como uma condição de vulnerabilidade\, mas como uma escolha racional orientada pelo comodismo\. Em vídeo do Prefeito 03 \(2025\) sobre a retirada de pessoas em situação de rua de um ponto de ônibus\, publicado nas redes sociais\, a recorrência às ações de acolhimento institucional — “tira\, leva pro abrigo\, volta” — é apresentada como evidência de que o retorno às ruas é deliberado\: “claro\, tão \[sic\] aqui na moleza\, ponto de ônibus coberto\. E as pessoas dando recurso \[sic\] ainda para comerem”\. Essa deslegitimação é radicalizada no mesmo registro com a fala “agora não tem mais malaco aqui dentro”\, realizando um deslocamento definitivo da vulnerabilidade social para o campo da criminalidade e do desvio de caráter\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nos pronunciamentos analisados\, podemos perceber também uma divisão interna à própria categoria\: a distinção entre o "morador de rua" que merece acolhimento\, e aquele que representa uma ameaça\. Divisão essa que é explicitada em vídeo do Prefeito 01 \(2025\)\: "\[\.\.\.\] diariamente fazemos abordagens com moradores em situação de rua\. Ali identificamos quem precisa de ajuda\, aqueles que não querem nada com nada e os bandidos disfarçados de morador de rua"\. O pronunciamento é relevante por ao menos duas razões\. Primeiro\, porque estabelece uma separação entre o vulnerável que merece assistência\, o acomodado que recusa ajuda e o criminoso disfarçado\, organizando a intervenção estatal não a partir de critérios objetivos voltados à garantia de direitos\, mas de uma avaliação moral e comportamental dos sujeitos\. Segundo\, porque introduz a figura do “bandido disfarçado de morador de rua” e\, com ele\, uma lógica de suspeição generalizada\: se o criminoso pode estar entre os demais\, toda a população em situação de rua passa a ser vista sob a presunção de perigo\, o que legitima abordagens sistemáticas como forma de triagem e controle\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa operação discursiva pode ser compreendida a partir da distinção proposta por #metadata("apud-obra")Harrits e Møller \(2011\) entre categorias políticas e categorias sociais\. As categorias políticas consistem na descrição do público\-alvo que consta nas normativas das políticas públicas\. Já as categorias sociais são aquelas construídas a partir de outros sistemas\, como em práticas na família\, comunidade\, mídia\. Elas são as rotulagens que os burocratas de nível de rua \(agentes do serviço público que interagem diretamente com os cidadãos no decurso dos seus trabalhos\) atribuem aos usuários no exercício cotidiano de seus trabalhos\, consistindo na forma como de fato enxergam o público que atendem\. Possuem\, portanto\, uma forte dimensão simbólica e moral\. Nesse processo\, a noção de merecimento pode ser formulada a partir da percepção sobre a adesão dos usuários aos serviços disponíveis #metadata("apud-obra")\(Pires\; Lotta\, 2019\)\, bem como das interpretações sobre as causas de sua vulnerabilidade\, especialmente quando se avalia se o indivíduo teria ou não responsabilidade pela condição em que se encontra #metadata("apud-obra")\(Pereira\; Guareschi\, 2017\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A reflexão de #metadata("apud-obra")Lima e Assis \(2024\)\, embora também analisem esse processo a partir da atuação dos burocratas de nível de rua\, contribui para compreender os pronunciamentos dos gestores municipais\. Segundo os autores\, essas categorias sociais são frequentemente baseadas em estigmas e no senso comum\, podendo levar à exclusão de grupos vulneráveis das políticas públicas\. Além disso\, os rótulos atribuídos pelos agentes públicos podem ser internalizados pelos próprios usuários\, interferindo negativamente em sua autoestima e em sua forma de se reconhecerem como sujeitos de direitos\. No caso dos decretos verbais analisados\, essas classificações contribuem para legitimar respostas diferenciadas à população em situação de rua\, “separando\, muito bem\, moradores em situação de rua que precisam de ajuda e os criminosos que estão disfarçados destes” \(Prefeito 01\, 2025\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
No plano formal\, esses sentidos são reforçados pelo próprio formato dos vídeos\. Observa\-se que\, tanto nos discursos que recorrem às formas consideradas “tecnicamente corretas” quanto naqueles que utilizam denominações menos institucionalizadas\, a população em situação de rua aparece frequentemente associada à figura do “usuário de drogas” e ao tema da segurança pública\. Essa vinculação é intensificada por recursos estéticos e performativos\, como trilhas sonoras dramáticas\, entonações mais firmes e a presença constante de agentes vinculados aos órgãos de segurança pública\. Esses elementos conferem aos materiais um tom de urgência e enfrentamento\, aproximando\-os de uma lógica de combate\. Nesses casos\, expressões como “morador de rua”\, “usuário de drogas” e “bandido” passam a operar em uma mesma cadeia de sentidos\, aproximando situação de rua\, dependência química e criminalidade\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa associação não aparece apenas de modo indireto\, mas é formulada explicitamente pelo Secretário 01 \(2025\)\, ao afirmar\, em entrevista\, que “nosso problema da pessoa em situação de rua \[\.\.\.\] é a drogadição\, a dependência química” A fala\, a rigor\, deixa clara a centralidade atribuída ao uso de drogas na explicação do fenômeno da população em situação de rua no âmbito das políticas públicas dos municípios analisados\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Conforme aponta #metadata("apud-obra")Adorno \(2016\)\, especialmente a partir da última década e da visibilidade das chamadas “cracolândias”\, as pessoas com vivências de rua passam a ser progressivamente reconhecidas sob a identidade de usuárias de drogas\. Essa associação indica que a figura do usuário de drogas opera como elo entre a vulnerabilidade social e a suspeição moral\. Esse processo associa\-se à consolidação do paradigma proibicionista\, sintetizado na ideia de “guerra às drogas"\, e sustenta\-se em práticas de medicalização e criminalização\, dimensões ancoradas em valores morais historicamente construídos #metadata("apud-obra")\(Rybka\; Nascimento\; Guzzo\, 2018\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Com base nessa construção de sujeito\, as políticas públicas passam a ser formuladas e implementadas de modo a reforçar estigmas negativos sobre grupos historicamente presentes nos centros urbanos\, sendo orientadas por perspectivas e práticas de caráter repressivo\. Nesse contexto\, o combate às drogas opera como um dispositivo que favorece a retomada e a ampliação do poder psiquiátrico\, em certa medida freado após a Reforma Psiquiátrica #metadata("apud-obra")\(Souza\; Gomes\, 2019\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Em última análise\, a narrativa materializada nos decretos verbais dos gestores municipais desnuda uma faceta da violência perpetrada contra a população em situação de rua\, que ultrapassa a iminência do extermínio físico para concretizar uma morte simbólica e existencial\, experimentada em vida por esse grupo\. Essa dinâmica é sistematicamente alimentada por uma racionalidade prática e discursiva que comunica\, de forma reiterada\, a indesejabilidade desses sujeitos no espaço urbano #metadata("apud-obra")\(Medeiros\, 2020\)\. É justamente nesse entrelaçamento entre práticas repressivas\, estratégias de medicalização e ações assistenciais que se configuram as formas concretas de atendimento destinadas à essa população\. Torna\-se então necessário examinar de que maneira essas lógicas se materializam nas ofertas de serviços e benefícios\, evidenciando tanto seus alcances quanto suas limitações no atendimento a esse público\.
]

#[
#show heading: it => {
  set par(justify: false, first-line-indent: 0pt)
  let d(x) = underline(strong(x))
  let corpo = if it.numbering == none { d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }
  block(width: 100%, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, sticky: true, corpo)
}
#heading(level: 2, numbering: (..n) => "2.2")[Benefícios\, ofertas de atendimento e controle nos decretos verbais]
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nos materiais analisados\, as ofertas de atendimento e benefícios aparecem marcadas pela provisoriedade\, pela lógica do encaminhamento e pela retirada imediata das pessoas dos espaços públicos\. Casas de passagem\, internações em clínicas particulares ou comunidades terapêuticas\, concessão de passagens para retorno à cidade de origem\, encaminhamentos pontuais para emprego e ações integradas com órgãos de segurança pública são apresentadas como soluções recorrentes\, ainda que pouco se mencione sobre acompanhamento posterior\, acesso à moradia ou estratégias continuadas de garantia de direitos\.
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
Se tu queres ficar na rua\, aqui \[\.\.\.\] não\. Tem saúde aí\. Pensa um pouco\. Se tu quiseres ir pra Casa de Passagem\, \[pra te\] dar acolhimento\, ou senão tu pegas o rumo e volta pra tua casa\, mas aqui na rua\, não \(Prefeito 02\, 2025\)\.
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa lógica se evidencia\, em primeiro lugar\, pela centralidade dada às casas de passagem na resposta à presença da população em situação de rua nos espaços públicos\. As casas de passagem são equipamentos de acolhimento provisório\, voltados a pessoas e famílias em situação de vulnerabilidade\, risco social ou rompimento temporário de vínculos #metadata("apud-obra")\(Brasil\, 2014\)\. Contudo\, justamente por seu caráter emergencial e transitório\, não se configuram como política permanente de moradia\. Trata\-se de uma medida orientada ao acolhimento imediato\, capaz de oferecer abrigo temporário\, mas insuficiente\, quando não articulada a políticas perenes de moradia\, saúde\, assistência social\, trabalho e acompanhamento\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A recorrência desse equipamento também sugere uma concepção de atendimento centrada na circulação dos sujeitos entre diferentes dispositivos institucionais\. A pessoa é abordada na rua\, encaminhada à casa de passagem e\, muitas vezes\, posteriormente direcionada a outros serviços\, como internações em clínicas ou comunidades terapêuticas e retorno à “cidade de origem”\.
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
Tem oportunidade de trabalho\, tem oportunidade de tratamento e tem oportunidade de retornar pra sua cidade\, pra sua família\. Aquela outra que cês \[sic\] estavam utilizando\, que é a opção das ruas\, essa tá \[sic\] fora \(Prefeito 01\, 2026\)\.
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nesse percurso\, o atendimento não parece orientado à construção de um projeto continuado de vida\, mas à administração imediata da presença dessas pessoas no espaço urbano\. A ênfase recai sobre o ato de “tirar da rua”\, enquanto permanecem pouco visíveis as estratégias posteriores de acompanhamento\. #metadata("apud-obra")Gardella \(2016\)\, ao discutir os abrigos destinados à população em situação de rua\, analisa como a lógica da urgência e da rotatividade organiza as políticas de acolhimento\. Para o autor\, trata\-se de uma cronopolítica\. Isto é\, de uma forma de gestão que impõe aos sujeitos em maior situação de precariedade um ritmo próprio\, marcado não apenas por variações sazonais\, mas também por exigências cotidianas\. A moradia descontínua\, nesse contexto\, produz efeitos de desgaste sobre indivíduos já intensamente precarizados\, mantendo\-os presos a uma temporalidade imediata e de curto prazo\. Com isso\, a instabilidade das condições de acolhimento solapa a autonomia dos sujeitos\, fragilizando suas possibilidades de projetar um outro futuro\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
No caso do Município 02\, esse movimento se manifesta de forma contundente\, embora não exclusiva\, na localização da casa de passagem\, gerida pelo próprio município e situada às margens da BR\-101\. Essa localização obriga as pessoas em situação de rua interessadas em acessar o serviço a se deslocarem para fora das áreas centrais e turísticas da cidade\, o que contraria a orientação da Tipificação Nacional dos Serviços Socioassistenciais\, segundo a qual os serviços de acolhimento institucional devem estar distribuídos “no espaço urbano de forma democrática\, respeitando o direito de permanência e usufruto da cidade com segurança\, igualdade de condições e acesso aos serviços públicos” #metadata("apud-obra")\(Brasil\, 2014\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa leitura é reforçada pelo relatório da missão do Conselho Nacional de Direitos Humanos a Santa Catarina\, realizada para apurar violações aos direitos humanos da população em situação de rua no estado\. Em visita à casa de passagem\, a missão concluiu que\:
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
A existência \[\.\.\.\] como único equipamento no município para atendimento à população em situação \[de rua\] revela o desejo de que essa população não permaneça no território do município\, além da intenção inequívoca das autoridades municipais de a afastar do espaço central da cidade\, frequentado por munícipes e turistas\, em uma clara estratégia de higienização social #metadata("apud-obra")\(Conselho Nacional de Direitos Humanos\, 2024\, p\. 41\)
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Situação semelhante pode ser observada no Município 01\, onde o fechamento do Centro POP\, sua realocação para um bairro às margens da BR\-101\, e sua conversão em espaço administrativo coincidiram com a transferência do atendimento para uma casa de passagem situada em área “distante das regiões mais centrais\, praticamente isolada\, com poucas moradias ao redor” \(Prefeito 01\, 2026\)\. O que essa mudança revela é uma alteração estratégica na organização da assistência\, já que envolve equipamentos com funções distintas dentro da política de assistência social\. O Centro POP é um serviço de média complexidade voltado ao atendimento especializado da população em situação de rua\, com capacidade de acolher demandas variadas de um público circulante e numericamente instável\. Já a casa de passagem integra o serviço de acolhimento institucional\, de alta complexidade\, e atende apenas aqueles que conseguem ser acolhidos no equipamento #metadata("apud-obra")\(Brasil\, 2014\)\. Dessa forma\, a assistência deixa de se organizar como um serviço de acesso amplo à população em situação de rua e passa a assumir a forma de um acolhimento restrito\, seletivo e orientado ao encaminhamento\.
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
Lá em janeiro \[\.\.\.\] a gente pegava a pessoa na rua e ela queria algum tipo de encaminhamento\, levávamos para o Centro POP \[\.\.\.\] Quando era possível\, ela era encaminhada\, mas o Centro POP é um serviço que funciona durante o dia \[\.\.\.\] Não é um local de acolhimento mais permanente \[\.\.\.\] Hoje nós temos essa Casa de Passagem que vai facilitar esse trabalho \[\.\.\.\] \(Secretário 01\, 2025\)\.
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Assim como as casas de passagem oferecem uma resposta provisória\, voltada ao acolhimento temporário e à retirada momentânea dos sujeitos dos espaços públicos\, o auxílio\-passagem\, também chamado de auxílio\-locomoção\, opera pelo deslocamento dessas pessoas para fora do município\. Enquadrada como oportunidade para “retornar de onde vieram” \(Prefeito 03\, 2025\)\, essa oferta de benefício caracteriza o sujeito como alguém alheio à cidade\, vindo de fora\, cuja permanência no território é explicada pelo fato de que “vem\, se aventurando na cidade\, na busca de algum espaço\, daí acaba dormindo na rua” \(Prefeito 03\, 2025\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nessa formulação\, a solução para a situação de rua aparece associada ao retorno a uma origem presumida\, como se o problema se encerrasse com a saída do sujeito do município\. Essa leitura é reforçada quando o encaminhamento para outras cidades passa a ser apresentado como resultado positivo da gestão\: “37 pessoas já foram encaminhadas pra sua cidade de origem em 10 dias\! É apenas o começo da nossa gestão” \(Prefeito 01\, 2025\)\. No entanto\, esse tipo de encaminhamento não intervém nas condições que levaram a pessoa à rua\, apenas altera seu local de permanência\. Assim\, a medida produz uma aparência de resolução imediata\, ao mesmo tempo em que transfere para outro território a responsabilidade sobre a continuidade do atendimento e da proteção social\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A reinserção no mercado de trabalho também aparece nos decretos verbais como uma alternativa mais permanente de saída da situação de rua\, associada à ideia de oportunidade e recomeço\. No entanto\, essa oferta é apresentada de modo genérico\, geralmente reduzida ao “encaminhamento para o mercado de trabalho” \(Prefeito 01\, 2025\)\, sem maior discussão sobre as condições concretas necessárias para a inserção e a permanência no emprego\, como moradia\, documentação\, saúde\, qualificação profissional e acompanhamento continuado\. No máximo\, menciona\-se a existência de “parceria com o SIME \[Sistema Municipal de Emprego\]\, pra ajudar essas pessoas a buscar um emprego e mudar de vida” \(Prefeito 02\, 2025\)\. Assim\, a empregabilidade é mobilizada mais como promessa abstrata de reinserção do que como parte de uma política estruturada de inclusão social\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nos decretos verbais analisados\, o emprego tende a ser convertido não apenas em meio de sobrevivência\, mas também em critério moral de reconhecimento social\. A inserção no mercado de trabalho aparece como sinal de dignidade e disposição para a mudança\, separando aqueles que “querem ajuda” da “grande maioria” que “não quer trabalhar\, não quer fazer nada da vida” \(Prefeito 04\, 2025\)\. Essa leitura se aproxima da análise de #metadata("apud-obra")Ugá \(2004\)\, ao identificar\, no receituário neoliberal\, uma concepção de sociedade dividida entre o indivíduo “competitivo”\, capaz de se manter no mercado de trabalho e acessar bens por meio do consumo\, e o indivíduo “incapaz”\, situado fora dos mercados de trabalho e consumidor\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nessa perspectiva\, conforme observa #metadata("apud-obra")Ugá \(2004\)\, a pobreza é deslocada das condições estruturais que a produzem e passa a ser atribuída à suposta incapacidade do indivíduo de garantir emprego e subsistência\. Com isso\, a condição de pobreza é interpretada como expressão de um fracasso pessoal daquele que não consegue ser competitivo\. Essa racionalidade articula\-se à centralidade assumida pelo trabalho na sociedade capitalista\. Como aponta #metadata("apud-obra")Silva \(2006\)\, em uma formação social na qual a mercadoria constitui a fonte elementar de riqueza\, a força de trabalho torna\-se uma mercadoria especial\, voltada à produção de novas mercadorias e à valorização do capital\. Nesse processo\, o trabalho deixa de aparecer como atividade existencial humana e é transformado em trabalho assalariado\, alienado e fetichizado\. O problema\, portanto\, não aparece como resultado da insuficiência de políticas estruturais\, mas como algo a ser superado pela empregabilidade e pelo esforço individual do sujeito\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Se as casas de passagem e o auxílio\-passagem indicam uma resposta marcada pela provisoriedade e pelo deslocamento territorial\, as internações\, voluntárias e involuntárias\, em clínicas particulares e comunidades terapêuticas aprofundam a articulação entre assistência\, medicalização e controle\. Nos decretos verbais analisados\, elas constituem o principal eixo de atendimento ofertado\, aparecendo em 25 dos 41 registros\, o que reforça o peso atribuído ao uso de drogas e aos transtornos mentais na explicação da situação de rua e na definição das respostas institucionais dirigidas a essa população\. Nesse conjunto\, a internação involuntária e a internação compulsória são mobilizadas como solução necessária diante de um problema apresentado como urgente\, complexo e de difícil manejo pela rede pública territorializada\. Essa medida passa\, assim\, a ser construída discursivamente como resposta inevitável\, capaz de proteger simultaneamente o indivíduo\, a população em situação de rua e a ordem urbana\.A construção narrativa de urgência das internações involuntárias acontece frequentemente a partir da mobilização do caso extremo como justificativa geral\, que associa a situação de vulnerabilidade com o risco imediato a si e a terceiros\. Exemplo dessa costura aparece no seguinte pronunciamento\: “Essa mulher que tá aqui atrás\, ela está grávida\. Usuária de crack\. O que vai ser dessa criança\? Nesses casos nós precisamos repensar a questão da internação involuntária” \(Prefeito 01\, 2025\)\. Tal enunciação\, nesse caso\, produz uma situação moralmente incontornável\. O apelo emocional à gestação e ao consumo de substâncias opera como um dispositivo de comoção moral para legitimar a privação de liberdade\, enquanto interdita qualquer debate sobre a validade da solução proposta e outras possibilidades de cuidado\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa mesma racionalidade aparece quando o cuidado clínico é vinculado à segurança pública\. Ao apresentar a internação compulsória como medida “fundamental para trazer dignidade às pessoas que enfrentam a dependência química” e associá\-la à promessa de uma cidade “mais segura\, humana e acolhedora para todos” \(Prefeito 02\, 2025\)\, o discurso transforma o tratamento forçado em resposta não apenas ao sofrimento do sujeito\, mas também à presença dessa população no espaço urbano\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
O vocabulário utilizado para nomear essas ações é\, portanto\, fundamental para compreender seus efeitos discursivos\. Termos como “resgate”\, “recomeço”\, “salvar vidas”\, “tirar das drogas”\, “dignidade” e “humanidade” constroem uma narrativa em que a intervenção estatal aparece como gesto humanitário\, enquanto o sujeito é representado como alguém que não está mais “em condições de resolver as coisas por conta própria” \(Prefeito 01\, 2025\)\. Essa formulação produz uma assimetria entre o poder público\, colocado na posição de agente salvador\, e a pessoa em situação de rua\, situada como corpo vulnerável\, desorientado ou perigoso\, que precisa ser conduzido por outros\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Assim\, ainda que mobilize a linguagem do cuidado\, a política não se orienta prioritariamente pelo sofrimento da população alvo da internação\, mas “para a saúde e principalmente para a segurança e para a diminuição de moradores em situação de rua” \(Prefeito 01\, 2025\)\. A violência\, por sua vez\, não é discutida a partir das condições concretas da abordagem\, da retirada ou da privação de liberdade\, mas é apagada pela intenção atribuída à política\. Se a finalidade declarada é proteger\, recuperar ou salvar\, a coerção passa a ser discursivamente recoberta pela retórica humanitária\. Logo\, “não é uma violência\, é um ato de humanidade” \(Prefeito 01\, 2025\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa orientação aparece de forma explícita na Lei Municipal nº 7\.839\, de 5 de novembro de 2025\, de Itajaí\, que dispõe sobre a chamada “internação humanizada”\:
]

#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, width: 100%, pad(left: 4cm)[
#set text(size: 10pt)
#set par(first-line-indent: 0pt, leading: 0em, spacing: 0em)
§ 3º Esta Lei se aplica a todos os cidadãos de Itajaí\, especialmente aqueles que estejam em situação de rua e que se enquadrem como\: I \- pessoas com dependência química crônica\, com prejuízos à capacidades mental\, ainda que parcial\, limitando as tomadas de decisões\; II \- pessoas em vulnerabilidade\, que venha a causar riscos à sua integridade física ou a de terceiros\, devido a transtornos mentais pré\-existentes ou causados pelo uso de álcool e\/ou drogas\;
])

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Ou seja\, ao explicitar sua incidência privilegiada sobre quem está em situação de rua e associá\-los à “dependência química crônica” e ao “risco”\, a lei cristaliza o enquadramento desses sujeitos como destinatários preferenciais de uma intervenção médico\-institucional\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Vale aqui acrescentar que as internações voluntárias e involuntárias\/compulsórias mencionadas nos materiais analisados ocorrem\, majoritariamente\, por meio de encaminhamentos a clínicas especializadas particulares e comunidades terapêuticas\. Essa escolha é significativa porque desloca o cuidado para instituições externas à rede pública territorializada\, frequentemente afastadas do convívio comunitário\. O encaminhamento das pessoas em situação de rua para instituições localizadas em outros municípios\, revela ainda\, para além da lógica higienista\, uma despreocupação com o acompanhamento do tratamento ofertado\, uma vez que órgãos fiscalizadores municipais\, como a Vigilância Sanitária\, perdem sua jurisdição e poder de atuação fora de seus limites territoriais #metadata("apud-obra")\(Conselho Nacional de Direitos Humanos\, 2024\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
No caso das comunidades terapêuticas\, essa questão assume contornos ainda mais complexos\, uma vez que a estigmatização da pessoa em situação de rua\, frequentemente associada de forma direta ao consumo de substâncias psicoativas\, articula\-se a políticas proibicionistas que reforçam tais estigmas e contribuem para situar essas instituições como uma das principais formas de atendimento #metadata("apud-obra")\(Medeiros\, 2020\)\. Em boa parte dos decretos verbais\, elas são apresentadas às pessoas em situação de rua — e à população em geral — como se constituíssem a principal alternativa de política pública disponível\, especialmente quando a situação de rua é associada ao uso de álcool e outras drogas\. Em apenas um dos municípios da região\, “foram 722 encaminhamentos para comunidades terapêuticas ao longo de 2025\, um crescimento de 55\% quando comparados a 2024” \(Prefeito 01\, 2025\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa dinâmica insere\-se diretamente na lógica de refilantropização das políticas sociais\. Trata\-se de uma configuração que reatualiza continuidades históricas profundas\, visto que\, conforme analisa #metadata("apud-obra")Medeiros \(2020\)\, o atendimento à população em situação de rua por meio de políticas sociais no Brasil e na América Latina ocorreu historicamente pela via de instituições de caridade e filantropia ligadas à Igreja Católica\. Assim\, a expansão das comunidades terapêuticas ganha fôlego em meio ao avanço de vertentes conservadoras\, as quais mobilizam o apelo à moral cristã e a práticas assistencialistas como matrizes de intervenção\, encontrando terreno fértil nos vazios deixados pelo Estado neoliberal\, que abdica da formulação de políticas estruturais de promoção de direitos para atuar como mero financiador de instituições privadas\, permitindo que estas conduzam o cuidado sob critérios próprios\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Diferentemente das clínicas especializadas em dependência química\, que são unidades de saúde de natureza médica voltadas à internação de pessoas que fazem uso nocivo de álcool e outras drogas\, as comunidades terapêuticas integram a rede suplementar de atenção\, recuperação e reinserção social de dependentes de substâncias psicoativas\. Não sendo legalmente reconhecidas como equipamentos de saúde \(referência apagada\)\. Além disso\, a Lei nº 13\.840\, de 5 de junho de 2019\, que dispõe sobre o Sistema Nacional de Políticas Públicas sobre Drogas\, estabelece que não são elegíveis para acolhimento em comunidades terapêuticas pessoas com comprometimentos biológicos e psicológicos de natureza grave\, que demandem atenção médico\-hospitalar contínua ou de emergência\. Vedando\, também\, a realização ou indicação médica de internação compulsória ou involuntária nessas instituições \(referência apagada\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Apesar disso\, o Relatório da Inspeção Nacional em Comunidades Terapêuticas constatou\, nas instituições vistoriadas\, a adoção de práticas que retomam a lógica da internação\, inclusive compulsória\, como recurso primeiro e exclusivo de suposto tratamento\, em evidente contrariedade à legislação vigente\. Segundo o relatório\, essas práticas se fundamentam no confinamento\, deslocando o cuidado em liberdade para uma lógica de isolamento institucional\. Foram identificadas\, ainda\, violações de direitos humanos\, como contenção física ou medicamentosa\, restrição da comunicação externa e alojamentos precários e distantes\, condições que dificultavam a convivência familiar e social dos acolhidos #metadata("apud-obra")\(Ministério Público Federal\; Ministério Público do Trabalho\, 2025\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Esse diagnóstico é corroborado pela #metadata("apud-obra")Associação Brasileira de Saúde Mental \(2026\)\, ao afirmar que as comunidades terapêuticas não apenas são incompatíveis com a RAPS do ponto de vista legal\, mas também contrariam frontalmente os princípios de direitos humanos e de cuidado em liberdade que estruturam o SUS\. Isso porque a Política Nacional de Saúde Mental\, consolidada pela Lei nº 10\.216\/2001\, estabelece como diretrizes fundamentais a desinstitucionalização\, o cuidado territorial e comunitário\, a promoção da autonomia e a inclusão social #metadata("apud-obra")\(Brasil\, 2001\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A retórica dos gestores municipais também ganha materialidade nas operações de abordagem à população em situação de rua\. Embora apresentadas sob a linguagem do cuidado\, do acolhimento e da proteção\, sua forma de organização e seus efeitos práticos indicam uma articulação entre assistência\, triagem e controle dos espaços urbanos\. Nesse sentido\, tais operações funcionam como a dimensão prática da política anunciada nos discursos\: é nelas que a associação entre situação de rua\, uso de drogas\, transtorno mental e desordem urbana se converte em intervenção concreta\. A promessa de “resgate” ou “recomeço” organiza a abordagem como oportunidade de cuidado\, mas também estabelece critérios de classificação dos sujeitos\, delimitando quem será reconhecido como recuperável e quem será tratado como resistente\, perigoso ou indesejável\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
O objetivo dessas operações\, porém\, aparece de forma ambígua nos materiais analisados\. Uma delas é definida pelos gestores como tendo a finalidade de “resgatar pessoas que se encontram em vulnerabilidade social pelas ruas da nossa cidade\, dando a oportunidade para que elas possam retornar para o seu local de origem\, procurar tratamento e um acolhimento” \(Prefeito 02\, 2025\)\. A escolha do termo “resgate” é significativa\, pois mobiliza a imagem de uma intervenção humanitária voltada à salvação de sujeitos em situação de vulnerabilidade\. No entanto\, ao mesmo tempo\, a própria definição da operação explicita sua função de triagem\, uma vez que as alternativas oferecidas se restringem ao retorno à cidade de origem\, ao encaminhamento para tratamento ou ao acolhimento institucional\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Esse caráter de triagem torna\-se ainda mais explícito na fala sobre a outra das operações\, descrita de forma menos polida como uma “ação integrada da Polícia Militar\, Guarda Municipal e Prefeitura de Itajaí”\, cuja intenção seria “reprimir o tráfico de drogas e a permanência de moradores de rua” \(Prefeito 01\, 2025\)\. Diferentemente da formulação adotada na primeira\, em que o léxico do cuidado suaviza a dimensão coercitiva da intervenção\, a descrição da segunda aproxima diretamente a presença de pessoas em situação de rua do tema da segurança pública\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa aproximação entre assistência e segurança também se apresenta na forma como as operações são organizadas e executadas\. Ambas ocorrem prioritariamente à noite ou nas primeiras horas da manhã\, períodos em que a permanência da população em situação de rua nos espaços públicos está em maior evidência\, e são sistematicamente associadas a órgãos de segurança\, como a Polícia Militar e a Guarda Municipal\. Embora equipes de assistência social e saúde integrem as ações\, sua presença aparece de forma secundária nos registros analisados\, raramente ocupando posição central na condução das atividades ou nos pronunciamentos que explicam e justificam a intervenção\. Essa composição revela uma certa hierarquia na forma como o poder público organiza a abordagem\, visualmente e institucionalmente conduzida sob a marca da segurança
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Aliadas às operações de abordagem\, também aparecem campanhas municipais contra a esmola\, com slogans como “Esmola não muda vidas\: Ligue 156” \(Prefeito 02\, 2025\)\. Essas campanhas\, além de orientar a população a acionar os canais oficiais de atendimento\, cumpre também uma função discursiva importante de sustentação da construção da pessoa em situação de rua como alguém que permanece nessa condição por comodidade\, favorecida pela ajuda direta recebida nos espaços públicos\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa leitura aparece na afirmação que “temos que parar de dar dinheiro no sinal e alimentar essa situação que pra eles é cômoda” \(Prefeito 02\, 2025\)\. Dessa forma\, a permanência nas ruas deixa de ser compreendida a partir da ausência de moradia\, renda\, vínculos\, trabalho\, saúde e proteção social\, passando a ser explicada por uma suposta facilidade de obter dinheiro por meio da esmola\. Essa associação é fortalecida quando o dinheiro doado é imediatamente vinculado ao consumo de álcool e à manutenção da presença incômoda nas ruas\, nesse caso\, ele serviria apenas “pra \[sic\] comprar pinga” \(Prefeito 03\, 2025\) e o indivíduo “vai comprar Corote \[\.\.\.\] e vai continuar incomodando na rua” \(Prefeito 01\, 2025\)\. A representação da pessoa em situação de rua\, então\, é de alguém que faria mau uso da solidariedade recebida\, reforçando sua imagem como sujeito irresponsável\, acomodado ou moralmente desviante\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A doação de “esmola” passa a ser apresentada como algo que “pode até parecer um gesto de solidariedade”\, mas que “não resolve\, e muitas vezes até atrapalha o acesso dessa pessoa a um atendimento de verdade” \(Prefeito 02\, 2025\)\. Com isso\, a ajuda legítima passa a ser aquela mediada pelo poder público\, enquanto a solidariedade direta é desqualificada por supostamente estar “mantendo o morador naquela situação de rua” \(Prefeito 01\, 2025\)\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Sendo assim\, as campanhas contra esmola parecem operar como complemento simbólico das operações de abordagem\. Enquanto estas atuam diretamente sobre os corpos e sobre a presença da população em situação de rua nos espaços urbanos\, aquelas buscam regular também a conduta da população em geral\, orientando\-a a não oferecer dinheiro e a acionar os canais institucionais de atendimento\. Nesse movimento\, a responsabilidade pela permanência nas ruas é novamente deslocada das condições estruturais para o comportamento individual dos sujeitos\, agora incorporando também as práticas de solidariedade imediata da população como parte do problema a ser corrigido\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A partir do cenário delineado\, constata\-se que o discurso construído em torno das ofertas de atendimento e benefícios opera como um dispositivo central de legitimação de uma política marcada pela transitoriedade\, pelo encaminhamento e pela remoção dos sujeitos do espaço urbano\. Ao organizar as respostas institucionais a partir de medidas emergenciais e provisórias\, como o acolhimento temporário nas casas de passagem\, o deslocamento territorial por meio do auxílio\-passagem\, as internações e os encaminhamentos para comunidades terapêuticas\, a retórica oficial dilui a complexidade da situação de rua e transforma a urgência da retirada imediata em narrativa de “recomeço”\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nesse processo\, o vocabulário da proteção\, da recuperação\, da dignidade e da humanidade produz uma assimetria central na forma como a política é narrada\. O poder público aparece como instância benevolente\, responsável por salvar\, resgatar e conduzir\, enquanto a pessoa em situação de rua é representada de modo ambivalente\: ora como vulnerável e incapaz de decidir por si\, ora como acomodada\, resistente ou irresponsável diante das ofertas disponibilizadas\. Assim\, a gramática humanitária suaviza a dimensão coercitiva das práticas analisadas e recobre a lógica que orienta medidas de triagem\, afastamento territorial e institucionalização\. Ao classificar quem aceita ajuda\, quem recusa\, quem merece cuidado e quem deve ser removido ou contido\, os decretos verbais revelam que\, nesse contexto\, a linguagem “humanizada” não se contrapõe ao controle\; pelo contrário\, torna\-se uma das principais formas de legitimá\-lo\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
É esse tensionamento entre a linguagem “humanizada” das políticas e seus efeitos de exclusão\, disciplinamento e invisibilização que sintetiza o percurso desta seção e permite avançar\, nas considerações finais\, para a compreensão mais ampla dos modos como os decretos verbais analisados produzem a população em situação de rua como objeto simultâneo de cuidado e controle\.
]

#pagebreak(weak: true)
#heading(level: 1, numbering: (..n) => "3")[Considerações Finais]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Este trabalho buscou analisar os modos como a população em situação de rua é constituída nos decretos verbais de gestores municipais\, observando especialmente as formas de nomeação do sujeito\, as justificativas mobilizadas para a intervenção estatal e os sentidos atribuídos às ofertas de atendimento e benefícios\. A partir do material analisado\, foi possível identificar que tais pronunciamentos participam ativamente da produção de sentidos sobre quem são essas pessoas\, quais problemas elas representam para a cidade e quais respostas públicas seriam consideradas legítimas\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
A própria distribuição temporal dos pronunciamentos reforça essa leitura\, ao revelar que as manifestações não ocorrem de maneira uniforme ao longo do ano\. Observou\-se maior concentração em fevereiro\, com 8 manifestações\, seguido por junho\, com 6\, e janeiro\, com 5\. Em um nível intermediário\, aparecem os meses de maio\, outubro e novembro\, cada um com 4 manifestações\, enquanto março registra 3 e abril e dezembro\, 2 pronunciamentos cada\. Por fim\, os meses de julho\, agosto e setembro apresentam apenas 1 manifestação cada\. A concentração das falas em determinados meses\, sugere que o tema ganha maior visibilidade em períodos específicos do calendário municipal\, possivelmente associados às dinâmicas sazonais do turismo e à maior visibilidade pública da população em situação de rua nos espaços urbanos\.
]

#[
#set text(hyphenate: false)
#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, breakable: false, width: 100%, align(center, block(width: 100%)[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 0.575em, sticky: true)[Gráfico 1 – Decretos verbais dos prefeitos por mês\, em 2025]
#block(above: 0pt, below: 0pt)[#image("/imagens/0-af9b409b0b8c300c.png", width: 100%)]
#block(above: 0em + 0.3em, below: 0pt)[#set text(size: 10pt); #set par(leading: 0em, spacing: 0em); Fonte\: Elaborado pelos autores \(2026\)]
]))

]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
No primeiro eixo da análise\, verificou\-se que a população em situação de rua é frequentemente representada por meio de categorias atravessadas por juízos morais\, estigmas e associações com uso de drogas\, transtorno mental\, desordem urbana\, insegurança e incômodo aos demais cidadãos\. Sintomático desse enquadramento é o fato de que\, nos registros audiovisuais analisados\, raramente se confere voz a esse sujeito para narrar sua própria condição\, de modo que sua existência é invariavelmente pautada\, descrita e traduzida pelo olhar de terceiros\. Ainda que apareça\, em alguns momentos\, sob a linguagem da vulnerabilidade e da necessidade de cuidado\, esse sujeito é também classificado como alguém que recusa ajuda\, permanece na rua por comodidade ou representa risco à ordem pública\. Assim\, os decretos verbais produzem uma diferenciação interna entre aqueles considerados merecedores de acolhimento e aqueles enquadrados como resistentes\, perigosos ou indesejáveis\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Essa construção discursiva é fundamental para compreender o segundo eixo da análise\. Casas de passagem\, auxílio\-passagem\, internações\, encaminhamentos para comunidades terapêuticas\, operações de abordagem e campanhas contra a esmola são apresentados pelos gestores como oportunidades de cuidado e dignidade\. No entanto\, a análise demonstrou que essas respostas aparecem marcadas pela provisoriedade\, pela triagem e pelo afastamento dos centros urbanos\. Com isso\, o atendimento tende a se organizar em torno da administração da presença da população em situação de rua na cidade\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Também verificou\-se que a permanência nas ruas é deslocada das condições estruturais que produzem a situação de rua para a conduta individual dos sujeitos\. Ao afirmar que determinadas pessoas não querem ajuda\, fazem mau uso da esmola ou permanecem nas ruas por comodidade\, os gestores municipais reforçam uma leitura moralizante do fenômeno\. Essa operação discursiva contribui para apagar dimensões centrais da questão social\, como a ausência de moradia\, renda\, trabalho\, vínculos\, acesso contínuo à saúde\, proteção social e políticas públicas perenes\. A consequência é a produção de uma narrativa na qual a insuficiência das respostas institucionais é recoberta pela ideia de recusa individual\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Desse modo\, a análise evidencia que os decretos verbais examinados constroem a população em situação de rua como objeto simultâneo de assistência e ordenamento urbano\. O sujeito é reconhecido como vulnerável quando aceita os encaminhamentos ofertados\, mas passa a ser tratado como problema quando permanece na rua\, recusa a institucionalização ou ocupa espaços considerados incompatíveis com o projeto de cidade defendido pelos gestores\. Ao final\, o que se demonstra é que a linguagem da assistência constitui uma das condições de legitimação das práticas de intervenção\. Por meio dela\, medidas provisórias\, seletivas e\, por vezes\, coercitivas são apresentadas como respostas suficientes à situação de rua\, enquanto permanecem secundarizadas as políticas capazes de assegurar permanência digna no território\, cuidado em liberdade\, moradia\, proteção social e reconhecimento pleno dessas pessoas como sujeitos de direitos\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Nesse cenário\, a vivência nas ruas manifesta uma complexa interseção de opressões e assimetrias históricas de poder\. Na cidade contemporânea\, concomitante à aceleração do capital e à emergência de novas dinâmicas tecnológicas\, intensificam\-se práticas de higienização social\, moralização disciplinar e segregação espacial\. Por meio dessas estratégias\, o poder público opera entre a exclusão e a institucionalização dos sujeitos que tensionam a ordem urbana idealizada\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Diante disso\, é evidente que este trabalho não esgota todas as possibilidades de análise sobre a produção de sentidos em torno da população em situação de rua\. Outros aspectos ainda demandam aprofundamento\, como a forma como esses discursos são recebidos pelos moradores das cidades e pela própria população atingida\, bem como o modo como trabalhadores da assistência social\, da saúde e da segurança pública interpretam e executam essas diretrizes no cotidiano institucional\. Também permanece como campo relevante de investigação a relação entre os pronunciamentos dos gestores e a formulação concreta das políticas municipais\, especialmente no que se refere ao financiamento\, à fiscalização dos serviços conveniados e à fragilidade das políticas permanentes de moradia\.
]

#[
#set par(justify: false, leading: 0.575em, spacing: 0.575em, first-line-indent: (amount: 1.25cm, all: true))
Ainda assim\, espera\-se que este estudo possa contribuir para os processos de emancipação não apenas da população em situação de rua\, mas também de todos os sujeitos despossuídos da cidade\. Que a busca por libertação e as disputas de sentidos em torno das populações historicamente marginalizadas sigam no centro da atividade crítica\, incitando uma vigilância contínua diante das contradições sociais que\, longe de estarem resolvidas\, persistem em nos cercar\.
]

#align(center, heading(level: 1, numbering: none, outlined: true)[REFERÊNCIAS])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 0pt, leading: 0em, spacing: 1 * 1.15em)
  set block(spacing: 1 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"ADORNO, Rubens. De vestígios e de poder: “Não adianta maquiar o Minhocão, a Cracolândia anda”. "#emph[#"In"]#": RUI, Taniele; MARTINEZ, Mariana; FELTRAN, Gabriel (org.). "#strong[#"Novas faces da vida nas ruas"]#". São Carlos: EdUFSCAR, 2016. p. 197-221."])
  block(par[#"ARANTES, Rodrigo. "#strong[#"Diagnóstico situacional da população em situação de rua de Belo Horizonte/MG e equipes Consultório na Rua"]#": desafios e limites da atenção básica nas Redes de Atenção à Saúde. Rio de Janeiro: "#emph[#"[s. n.]"]#", 2017."])
  block(par[#"ASSOCIAÇÃO BRASILEIRA DE SAÚDE MENTAL. "#strong[#"Nota Técnica ABRASME 01/2026"]#": inadequação técnica da inclusão das Comunidades Terapêuticas na Rede de Atenção Psicossocial (RAPS). São Paulo, SP: ABRASME, 2026."])
  block(par[#"BERNARDES, Jefferson de Souza; MENEGON, Vera Sonia Mincoff. Documentos de domínio público como produtos e autores sociais. "#strong[#"Psico"]#", "#emph[#"[S. l.]"]#", v. 38, n. 1, 2007. Disponível em: "#link("https://revistaseletronicas.pucrs.br/revistapsico/article/view/1919")[#box[#"https:"]#box[#"//"]#box[#"revistaseletronicas"]#box[#".pucrs"]#box[#".br"]#box[#"/revistapsico"]#box[#"/article"]#box[#"/view"]#box[#"/1919"]]#". Acesso em: 17 out. 2025."])
  block(par[#"BRASIL. [Constituição (1988)]. "#strong[#"Constituição da República Federativa do Brasil"]#". Brasília, DF: Presidência da República, 1988."])
  block(par[#"BRASIL. "#strong[#"Decreto nº 7.053, de 23 de dezembro de 2009"]#". Institui a Política Nacional para a População em Situação de Rua e seu Comitê Intersetorial de Acompanhamento e Monitoramento, e dá outras providências. Brasília, DF: Presidência da República, 2009. Disponível em: "#link("https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2009/decreto/d7053.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/"]#box[#"_ato2007"]#box[#"-2010"]#box[#"/2009"]#box[#"/decreto"]#box[#"/d7053"]#box[#".htm"]]#". Acesso em: 31 out. 2025."])
  block(par[#"BRASIL. "#strong[#"Lei nº 10.216, de 6 de abril de 2001"]#". Dispõe sobre a proteção e os direitos das pessoas portadoras de transtornos mentais e redireciona o modelo assistencial em saúde mental. Brasília, DF: Presidência da República, 2001. Disponível em: "#link("https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10216.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/leis"]#box[#"/leis"]#box[#"_2001"]#box[#"/l10216"]#box[#".htm"]]#". Acesso em: 20 maio 2026."])
  block(par[#"BRASIL. Ministério do Desenvolvimento Social e Combate à Fome. "#strong[#"Tipificação Nacional de Serviços Socioassistenciais"]#". Brasília, DF: MDS, 2014. Disponível em: "#link("https://www.gov.br/mds/pt-br/centrais-de-conteudo/assistencia-social/tipificacao-nacional-de-servicos-socioassistenciais")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".gov"]#box[#".br"]#box[#"/mds"]#box[#"/pt"]#box[#"-br"]#box[#"/centrais"]#box[#"-de"]#box[#"-conteudo"]#box[#"/assistencia"]#box[#"-social"]#box[#"/tipificacao"]#box[#"-nacional"]#box[#"-de"]#box[#"-servicos"]#box[#"-socioassistenciais"]]#". Acesso em: 20 maio 2026."])
  block(par[#"CEOLIN, Bruna; TERRA, Isabella Chiara; CARMONA, Rafael. População em situação de rua: estudo da realidade vivida. "#strong[#"Humanidades em Perspectivas"]#", "#emph[#"[S. l.]"]#", v. 4, n. 8, 2020."])
  block(par[#"CONSELHO NACIONAL DE DIREITOS HUMANOS. "#strong[#"Relatório da missão do CNDH a Santa Catarina para apurar violações aos direitos humanos da população em situação de rua no estado"]#". Brasília: "#emph[#"[s. n.]"]#", 2024."])
  block(par[#"CUNDA, Mateus Freitas; SILVA, Rosane Neves. Me chamam rua, população, uma situação: os nomes da rua e as políticas da cidade. "#strong[#"Psicologia & Sociedade"]#", "#emph[#"[S. l.]"]#", v. 32, e223876, 2020. Disponível em: "#link("https://doi.org/10.1590/1807-0310/2020v32223876")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".1590"]#box[#"/1807"]#box[#"-0310"]#box[#"/2020v32223876"]]#". Acesso em: 20 maio 2026."])
  block(par[#"DIAS, André Luiz Freitas; MIGLIARI, Wellington. "#strong[#"O que o CadÚnico pode nos dizer sobre o fenômeno da população em situação de rua no Município de São Paulo?"]#" Belo Horizonte: Marginália Editora, 2022. Observatório Brasileiro de Políticas Públicas com a População em Situação de Rua."])
  block(par[#"ENGELS, Friedrich. "#strong[#"A situação da classe trabalhadora na Inglaterra"]#". São Paulo: Boitempo, 2008. Tradução de Beatriz Alves Schumann. Edição de José Paulo Netto. Originalmente publicado em 1845."])
  block(par[#"FONSECA, Márcio Alves da. "#strong[#"Michel Foucault e a constituição do sujeito"]#". São Paulo: EDUC, 2003."])
  block(par[#"FOUCAULT, Michel. "#strong[#"Microfísica do poder"]#". 1. ed. Rio de Janeiro: Graal, 1979."])
  block(par[#"GARDELLA, Édouard. A urgência como cronopolítica: o abrigo para pessoas em situação de rua. "#emph[#"In"]#": RUI, Taniele; MARTINEZ, Mariana; FELTRAN, Gabriel (org.). "#strong[#"Novas faces da vida nas ruas"]#". São Carlos: EdUFSCAR, 2016. p. 141-174."])
  block(par[#"HARRITS, Gitte Sommer; MØLLER, Marie Østergaard. Categories and categorization: towards a comprehensive sociological framework. "#strong[#"Distinktion"]#": Journal of Social Theory, "#emph[#"[S. l.]"]#", v. 12, n. 2, p. 229-247, 2011."])
  block(par[#"LIMA, Luísa Filizzola Costa; ASSIS, Marcos Arcanjo de. Burocratas de nível de rua e categorizações de pessoas em situação de rua. "#emph[#"In"]#": SEMINÁRIO DE DIAMANTINA, 20., 2024, Diamantina. "#strong[#"Anais"]#". Belo Horizonte: Cedeplar/UFMG, 2024. Disponível em: "#link("https://diamantina.cedeplar.ufmg.br/portal/download/diamantina-2024/D20_97.pdf")[#box[#"https:"]#box[#"//"]#box[#"diamantina"]#box[#".cedeplar"]#box[#".ufmg"]#box[#".br"]#box[#"/portal"]#box[#"/download"]#box[#"/diamantina"]#box[#"-2024"]#box[#"/D20"]#box[#"_97"]#box[#".pdf"]]#". Acesso em: 20 maio 2026."])
  block(par[#"MATTOS, Ricardo Mendes. "#strong[#"Situação de rua e modernidade"]#": a saída das ruas como processo de criação de novas formas de vida na atualidade. 2006. Dissertação (Mestrado em Psicologia) – Programa de Pós-Graduação em Psicologia, Universidade São Marcos, São Paulo, 2006."])
  block(par[#"MEDEIROS, Fernanda Cavalcanti de. "#strong[#"No fio da navalha"]#": entre a garantia de direitos e a higienização social nas políticas de atendimento à população em situação de rua. 2020. Tese (Doutorado em Psicologia) – Universidade Federal do Rio Grande do Norte, Natal, 2020."])
  block(par[#"MINISTÉRIO PÚBLICO DE SANTA CATARINA. "#strong[#"Levantamento sobre a rede de atenção às pessoas em situação de rua"]#". Florianópolis: MPSC, 2025."])
  block(par[#"MINISTÉRIO PÚBLICO DE SANTA CATARINA. "#strong[#"MPSC relata ao STF violência contra pessoas em situação de rua em Balneário Camboriú"]#". Florianópolis: MPSC, 2024. Disponível em: "#link("https://portal.mpsc.mp.br/noticias/mpsc-relata-ao-stf-violencia-contra-pessoas-em-situacao-de-rua-em-balneario-camboriu--")[#box[#"https:"]#box[#"//"]#box[#"portal"]#box[#".mpsc"]#box[#".mp"]#box[#".br"]#box[#"/noticias"]#box[#"/mpsc"]#box[#"-relata"]#box[#"-ao"]#box[#"-stf"]#box[#"-violencia"]#box[#"-contra"]#box[#"-pessoas"]#box[#"-em"]#box[#"-situacao"]#box[#"-de"]#box[#"-rua"]#box[#"-em"]#box[#"-balneario"]#box[#"-camboriu"]#box[#"-"]#box[#"-"]]#". Acesso em: 3 jul. 2024."])
  block(par[#"MINISTÉRIO PÚBLICO FEDERAL. Procuradoria Federal dos Direitos do Cidadão; MINISTÉRIO PÚBLICO DO TRABALHO. "#strong[#"Relatório da inspeção nacional em comunidades terapêuticas"]#". Brasília: MPF; MPT, 2025."])
  block(par[#"MONZELLI, Arthur Guilherme; NAVARRO, Érica Zavanella; CAGNIN, José Guilherme. População em situação de rua em meio à crise estrutural do capital. "#strong[#"Revista Katálysis"]#", "#emph[#"[S. l.]"]#", v. 26, n. 2, p. 202-211, 2023."])
  block(par[#"MORADOR de rua detalha operação clandestina da PM em Itajaí: “Falaram que iam nos quebrar”. "#strong[#"NSC Total"]#", Florianópolis, 2024. Disponível em: "#link("https://www.nsctotal.com.br/noticias/morador-de-rua-detalha-operacao-clandestina-da-pm-em-itajai-falaram-que-iam-nos-quebrar")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".nsctotal"]#box[#".com"]#box[#".br"]#box[#"/noticias"]#box[#"/morador"]#box[#"-de"]#box[#"-rua"]#box[#"-detalha"]#box[#"-operacao"]#box[#"-clandestina"]#box[#"-da"]#box[#"-pm"]#box[#"-em"]#box[#"-itajai"]#box[#"-falaram"]#box[#"-que"]#box[#"-iam"]#box[#"-nos"]#box[#"-quebrar"]]#". Acesso em: 3 jul. 2024."])
  block(par[#"NATALINO, Marco. "#strong[#"Estimativa da população em situação de rua no Brasil (2012-2022)"]#". Brasília: Ipea, 2023."])
  block(par[#"OLIVEIRA, Luciano Márcio Freitas de. "#strong[#"O alcance da proteção social à população em situação de rua"]#": a fuga do paradigma do direito. 2017. 312 f. Tese (Doutorado em Serviço Social e Política Social) – Universidade Estadual de Londrina, Londrina, 2017."])
  block(par[#"PALHARES, Tatiane. Direitos sociais e pessoas em situação de rua: análise da (in)visibilidade de pessoas em situação de rua. "#strong[#"Revista de Direito Sociais e Políticas Públicas"]#", "#emph[#"[S. l.]"]#", v. 7, n. 1, p. 102, ago. 2021."])
  block(par[#"PEREIRA, Vinicius Tonollier; GUARESCHI, Pedrinho Arcides. A psicologia no CRAS: um estudo de representações sociais. "#strong[#"Psicologia & Sociedade"]#", "#emph[#"[S. l.]"]#", v. 29, e119584, 2017. Disponível em: "#link("https://doi.org/10.1590/1807-0310/2017v29119584")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".1590"]#box[#"/1807"]#box[#"-0310"]#box[#"/2017v29119584"]]#". Acesso em: 21 maio 2026."])
  block(par[#"PIRES, Roberto Rocha Coelho; LOTTA, Gabriela Spanghero. Burocracia de nível de rua e (re)produção de desigualdades sociais: comparando perspectivas de análise. "#emph[#"In"]#": PIRES, Roberto Rocha Coelho (org.). "#strong[#"Implementando desigualdades"]#": reprodução de desigualdades na implementação de políticas públicas. Rio de Janeiro: Ipea, 2019. p. 127-152."])
  block(par[#"RYBKA, Livia Nemoto; NASCIMENTO, Juliana Luporini do; GUZZO, Raquel Souza Lobo. Os mortos e feridos na “guerra às drogas”: uma crítica ao paradigma proibicionista. "#strong[#"Estudos de Psicologia"]#", Campinas, v. 35, n. 1, p. 99-109, 2018. Disponível em: "#link("https://doi.org/10.1590/1982-02752018000100010")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".1590"]#box[#"/1982"]#box[#"-02752018000100010"]]#". Acesso em: 20 maio 2026."])
  block(par[#"SANTA CATARINA. Secretaria de Estado do Desenvolvimento Social. "#strong[#"Levantamento sobre pessoas em situação de rua em Santa Catarina"]#". Florianópolis: SDS, 2019."])
  block(par[#"SANTOS, Verônica Bem dos. "#strong[#"Mulheres em vivência de rua e a integralidade no cuidado em saúde"]#". 2014. Dissertação (Mestrado em Psicologia) – Programa de Pós-Graduação em Psicologia, Universidade Federal de Santa Maria, Santa Maria, 2014."])
  block(par[#"SILVA, Maria Lucia Lopes da. "#strong[#"Mudanças recentes no mundo do trabalho e o fenômeno população em situação de rua no Brasil"]#": 1995-2005. 2006. Dissertação (Mestrado em Política Social) – Departamento de Serviço Social, Universidade de Brasília, Brasília, 2006."])
  block(par[#"SILVA, Maria Lucia Lopes da. "#strong[#"Trabalho e população em situação de rua no Brasil"]#". São Paulo: Cortez, 2009."])
  block(par[#"SOUZA, Tadeu de Paula; GOMES, Carla Lopes Teixeira. Territórios em conflito e o medo das ruas: crack, uma substância midiática. "#emph[#"In"]#": NOBRE, Maria Teresa; AMORIM, Ana Karenina Arraes; MEDEIROS, Fernanda Cavalcanti de; MATOS, Anna Carolina Vidal (org.). "#strong[#"Vozes, imagens e resistências nas ruas"]#": a vida pode mais! Natal: EDUFRN, 2019. p. 237-271."])
  block(par[#"SPINK, Mary Jane; FIGUEIREDO, Pedro; BRASILINO, Jullyane (org.). "#strong[#"Psicologia social e pessoalidade"]#". Rio de Janeiro: Centro Edelstein de Pesquisas Sociais: ABRAPSO, 2011."])
  block(par[#"SPINK, Mary Jane P.; MEDRADO, Benedito. Produção de sentidos no cotidiano: uma abordagem teórico-metodológica para análise das práticas discursivas. "#emph[#"In"]#": SPINK, Mary Jane (org.). "#strong[#"Práticas discursivas e produção de sentidos no cotidiano"]#". Rio de Janeiro: Centro Edelstein de Pesquisas Sociais, 2013."])
  block(par[#"SPINK, Peter. Análise de Documentos de Domínio Público. "#emph[#"In"]#": SPINK, Mary Jane (org.). "#strong[#"Práticas discursivas e produção de sentidos no cotidiano"]#". Rio de Janeiro: Centro Edelstein de Pesquisas Sociais, 2013."])
  block(par[#"UGÁ, Vivian Domínguez. A categoria “pobreza” nas formulações de política social do Banco Mundial. "#strong[#"Revista de Sociologia e Política"]#", Curitiba, n. 23, p. 55-62, nov. 2004."])
}

