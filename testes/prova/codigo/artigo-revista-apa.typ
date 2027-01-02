#set document(title: "“Aqui na rua, não”")
#set super(typographic: false, baseline: -0.453em, size: 0.65em)
#set page(
  paper: "a4",
  margin: (left: 2.54cm, top: 2.54cm, right: 2.54cm, bottom: 2.54cm),
  foreground: context { place(top + right, dx: -2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline", counter(page).display("1"))); place(top + left, dx: 2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: "cap-height", bottom-edge: "baseline")[#upper[“Aqui na rua\, não”]]) },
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
  grid(columns: (100%,), rows: (auto, 1fr, 1fr), stack(v(3 * 2.3em), align(center)[#strong[“Aqui na rua\, não”: a produção de subjetividades nos decretos narrativos sobre a população em situação de rua]], v(1 * 2.3em + 1.15em), align(center)[Helena Duarte Vieira e Tiago Moreira Bastos \
Departamento de Psicologia\, Universidade do Vale do Itajaí]), [], [])
})
#pagebreak()

#align(center, heading(level: 1, numbering: none, outlined: false)[Resumo])
#{
  set text(lang: "pt", region: "BR")
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
  [Este artigo analisa os decretos narrativos dos prefeitos da região da Foz do Rio Itajaí\-Açu\, em Santa Catarina\, sobre a população em situação de rua\. Com a Análise de Práticas Discursivas\, foram examinados pronunciamentos públicos\, entrevistas\, reportagens e conteúdos de mídias institucionais de 2025\. Os gestores descrevem essa população por juízos morais e apresentam as ofertas de atendimento e os benefícios como cuidado\, enquanto as respostas se organizam pela provisoriedade\, pela triagem e pelo afastamento dos centros urbanos\. A linguagem da assistência legitima práticas de exclusão e de institucionalização\.]
  parbreak()
  set par(first-line-indent: (amount: 1.27cm, all: true))
  [#emph[Palavras\-chave\:] população em situação de rua\, políticas públicas\, práticas discursivas]
}
#pagebreak()

#align(center, block(below: 2.3em)[#strong[“Aquí en la calle\, no”\: la producción de subjetividades en los decretos narrativos sobre la población en situación de calle]])
#align(center, heading(level: 1, numbering: none, outlined: false)[Resumen])
#{
  set text(lang: "es")
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
  [Este artículo analiza los decretos narrativos de los alcaldes de la región de la Foz do Rio Itajaí\-Açu\, en Santa Catarina\, sobre la población en situación de calle\. Con el Análisis de Prácticas Discursivas\, se examinaron declaraciones públicas\, entrevistas\, reportajes y contenidos de medios institucionales de 2025\. Los gestores describen a esta población mediante juicios morales y presentan la atención y los beneficios como cuidado\, mientras las respuestas se organizan por la provisionalidad\, la selección y el alejamiento de los centros urbanos\. El lenguaje de la asistencia legitima prácticas de exclusión y de institucionalización\.]
  parbreak()
  set par(first-line-indent: (amount: 1.27cm, all: true))
  [#emph[Palabras clave\:] población en situación de calle\, políticas públicas\, prácticas discursivas]
}
#pagebreak()

#align(center, block(below: 2.3em)[#strong[“Not here on the street”\: the production of subjectivities in the narrative decrees about homeless people]])
#align(center, heading(level: 1, numbering: none, outlined: false)[Abstract])
#{
  set text(lang: "en")
  set par(justify: false, leading: 1.15em, spacing: 1.15em, first-line-indent: (amount: 0pt, all: true))
  [This article analyzes the narrative decrees of the mayors of the Foz do Rio Itajaí\-Açu region\, in Santa Catarina\, Brazil\, about homeless people\. Using the Analysis of Discursive Practices\, public statements\, interviews\, news reports and institutional media contents from 2025 were examined\. The officials describe this population through moral judgments and present care offers and benefits as care\, while the responses are organized by provisionality\, screening and removal from urban centers\. The language of assistance legitimizes practices of exclusion and institutionalization\.]
  parbreak()
  set par(first-line-indent: (amount: 1.27cm, all: true))
  [#emph[Keywords\:] homeless people\, public policies\, discursive practices]
}
#pagebreak()

#metadata("texto") <apud-texto>
#heading(level: 1, numbering: none, outlined: false)[“Aqui na rua\, não”: a produção de subjetividades nos decretos narrativos sobre a população em situação de rua]

A população em situação de rua \(PSR\) é uma das manifestações mais cruéis da produção de subjetividades\, resultante de uma combinação complexa de fatores econômicos\, políticos e sociais\, sendo um dos grupos que expressa mais fortemente a materialização da violência imposta pelo sistema capitalista sobre as vidas humanas #metadata("apud-obra")#metadata("apud-obra")\(Medeiros\, 2020\; Silva\, 2009\)\. No Brasil\, diante do crescimento substancial do número de pessoas que passam a utilizar ruas e espaços públicos como formas precárias e improvisadas de moradia\, a presença da população em situação de rua\, cada vez mais indissociável da paisagem urbana contemporânea\, tem sido progressivamente incorporada ao imaginário social\. Conforme levantamento realizado pelo Instituto de Pesquisa Econômica Aplicada \(IPEA\)\, observou\-se um aumento significativo no número de PSR no Brasil ao longo da última década\. Em 2012\, esse número estimado era de 90\.480 indivíduos\, já em 2022 a estimativa era de 281\.472 pessoas em situação de rua\. Entre os anos de 2012 e 2022\, o crescimento percentual dessa população foi de 211\% #metadata("apud-obra")\(Natalino\, 2023\)\.

#block(above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, breakable: false, width: 100%)[
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#strong[Figura 1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Estimativa da população em situação de rua no Brasil\, em 2012 e 2022]]
#block(above: 0pt, below: 0pt, width: 100%, align(center, block(width: 100%)[#image("/imagens/0-4166a527015b2ad3.png", width: 100%)]))
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] Adaptado de #metadata("apud-obra")Natalino \(2023\)]
]

Para além da naturalização desse fato no imaginário popular\, percebe\-se que o problema ainda ocupa um espaço muito limitado no âmbito das políticas públicas brasileiras #metadata("apud-obra")\(Monzelli\, Navarro\, \& Cagnin\, 2023\)\. Conforme aponta #metadata("apud-obra")Oliveira \(2017\)\, a existência de pessoas vivendo nas ruas das principais metrópoles do mundo passou a integrar as agendas das políticas públicas apenas na década de 1970\. Cinco décadas depois\, apesar dos avanços na garantia de direitos fundamentais\, a partir da Constituição da República Federativa #metadata("apud-obra")\(Constituição da República Federativa do Brasil\, 1988\)\, ainda se percebe a falta de políticas públicas eficientes para essa população\, mostrando a negligência do poder público na garantia de direitos do cidadão em situação de rua\, que deve ter condições mínimas de sobrevivência asseguradas #metadata("apud-obra")\(Ceolin\, Terra\, \& Carmona\, 2020\)\.

A insuficiência ou total ausência de direitos sociais para esse grupo populacional decorre\, segundo #metadata("apud-obra")Palhares \(2021\)\, do uso fragmentado e injustificado dos princípios e normas pela administração pública nas tomadas de decisões relativas à implementação de políticas públicas\. Dialogando com essa perspectiva\, #metadata("apud-obra")Monzelli et al\. \(2023\) compreendem que a população em situação de rua configura um dos problemas sociais mais urgentes do capitalismo contemporâneo\, na medida em que evidencia e favorece uma série de processos de desumanização\. Nessa mesma linha\, os autores sustentam que tal condição não é acidental\, mas historicamente indispensável à autorreprodução do capital\, o que contribui para a manutenção do caráter predominantemente reformista das políticas públicas brasileiras\.

Na região catarinense da Foz do Rio Itajaí\-Açu\, foco deste trabalho\, há escassez de dados precisos sobre a PSR\, uma vez que essa população não é incluída nos censos demográficos brasileiros realizados pelo Instituto Brasileiro de Geografia e Estatística \(IBGE\)\. Assim\, pesquisas de contagem nacionais\, estaduais e\/ou municipais realizadas paralelamente tentam preencher essa lacuna\. De acordo com levantamento realizado pela Secretaria de Desenvolvimento Social de Santa Catarina\, em 2019 havia 3\.640 pessoas em situação de rua cadastradas no Cadastro Único \(CadÚnico\) no estado\. Entre os municípios da região da Foz do Rio Itajaí\-Açu\, Itajaí e Balneário Camboriú apresentaram os maiores números\, com 301 e 92 pessoas em situação de rua\, respectivamente #metadata("apud-obra")\(Secretaria de Estado do Desenvolvimento Social de Santa Catarina\, 2019\)\.

Em levantamento recente\, o Ministério Público de Santa Catarina \(MPSC\) identificou\, em 2025\, 11\.588 pessoas em situação de rua cadastradas no CadÚnico em todo o estado\. Na região da Foz do Rio Itajaí\-Açu\, foram registradas 1\.675 pessoas\, sendo que\, somente em Balneário Camboriú\, o número de cadastrados chegou a 481\, representando um aumento expressivo em relação aos 92 cadastros no levantamento de 2019 #metadata("apud-obra")\(Ministério Público de Santa Catarina\, 2025\)\. Entretanto\, pode\-se supor que a quantidade real seja consideravelmente maior\, já que a ocorrência de subnotificações pelas prefeituras e o uso limitado do CadÚnico por esses municípios\, dificultam a realização de análises precisas acerca da possível saturação do sistema CadÚnico #metadata("apud-obra")\(Dias \& Migliari\, 2022\)\.

#context {
  let largura = 15.92cm
  let tabela(partir) = block(breakable: partir, above: 1.15em + 1 * 2.3em, below: 1.15em + 1 * 2.3em, width: 100%, {
let grade(colunas, topo: true) = layout(lugar => {
  let fora = (text.size, par.leading, par.spacing)
  set par(leading: 1.15em, spacing: 1.15em)
  let vestir(corpo) = { set par(first-line-indent: 0pt, justify: false, leading: 1.15em, spacing: 1.15em); corpo }
  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * text.size, (0.725em).to-absolute(), 1, ((x: 0, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([Lugar])), (x: 1, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2019])), (x: 2, y: 0, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([2025])), (x: 0, y: 1, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Santa Catarina])), (x: 1, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([3\.640])), (x: 2, y: 1, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([11\.588])), (x: 0, y: 2, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Foz do Rio Itajaí\-Açu])), (x: 1, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([–])), (x: 2, y: 2, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([1\.675])), (x: 0, y: 3, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Itajaí])), (x: 1, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([301])), (x: 2, y: 3, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([–])), (x: 0, y: 4, colunas: 1, linhas: 1, lados: (0, 1), inteira: false, minima: 1, corpo: vestir([Balneário Camboriú])), (x: 1, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([92])), (x: 2, y: 4, colunas: 1, linhas: 1, lados: (0.5, 0.5), inteira: false, minima: 1, corpo: vestir([481])),))
  let largo = lugar.width
  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [
#block(above: 1.15em + 0.3em, below: 0pt)[#set text(size: 12pt); #set par(leading: 1.15em, spacing: 1.15em); #emph[Nota\.] Adaptado de Secretaria de Estado do Desenvolvimento Social de Santa Catarina \(2019\) e de Ministério Público de Santa Catarina \(2025\)]
  ] })
  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -4, table(columns: colunas, stroke: none, inset: (x: 0.4em, y: 0.725em), table.cell(colspan: 1)[Balneário Camboriú], table.cell(colspan: 1)[92], table.cell(colspan: 1)[481],)), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)
  let ultima = 4
  let tabela = table(columns: (..colunas, 0pt), stroke: (x, y) => if y == ultima and x < 3 { (bottom: 0.5pt) } else { none }, inset: (x: 0.4em, y: 0.725em), align: (x, y) => if y < 1 { center } else if x == 0 { left } else { center },
    ..{ let cabeca = (table.hline(end: 3, stroke: 0.5pt), [Lugar], [2019], [2025], table.cell(inset: 0pt)[], table.hline(end: 3, stroke: 0.5pt),); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },
    [Santa Catarina], [3\.640], [11\.588], table.cell(inset: 0pt)[], [Foz do Rio Itajaí\-Açu], [–], [1\.675], table.cell(inset: 0pt)[], [Itajaí], [301], [–], table.cell(inset: 0pt)[], [Balneário Camboriú], [92], [481], table.cell(inset: 0pt, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],
    table.cell(colspan: 3, inset: 0pt, align: left)[#block(width: 0pt, above: 0pt, below: 0pt, embaixo)], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },
  )
  apud-tabela(partidas, 0, tabela)
})
[
#set align(left)
#set par(first-line-indent: 0pt, justify: false)
#block(above: 0pt, below: 1.15em, sticky: true)[#strong[Tabela 1]]
#block(above: 0pt, below: 1.15em, sticky: true)[#emph[Pessoas em situação de rua cadastradas no CadÚnico em Santa Catarina]]
#block(above: 0pt, below: 0pt, grade((auto, ..((1fr,) * 2))))
]
})
  let altura = measure(width: largura, tabela(false)).height
  tabela(not (altura <= 697pt))
}

A subnotificação e a falta de dados consistentes sobre essa população se refletem nas políticas públicas municipais\, que frequentemente se manifestam por meio da criminalização e da repressão das pessoas em situação de rua por agentes públicos #metadata("apud-obra")\(Medeiros\, 2020\)\. Em Balneário Camboriú\, por exemplo\, há denúncias de indícios de tortura e violência durante abordagens\, que foram objeto de investigação pelo Ministério Público de Santa Catarina #metadata("apud-obra")\(Ministério Público de Santa Catarina\, 2024\)\. Segundo o Relatório da Missão do CNDH a Santa Catarina para Apurar Violações aos Direitos Humanos da População em Situação de Rua no Estado \(2024\)\:

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
As ações de resgate social\, que em Balneário Camboriú podem ser descritas como sequestro de vidas\, que são levadas coercitivamente para instituições que apenas as poderiam receber voluntariamente\, são o retrato mais forte de higienismo social encontrado ao longo desta Missão\. #metadata("apud-obra")\(Conselho Nacional dos Direitos Humanos\, 2024\, p\. 37\)
])

Esses episódios ilustram um padrão que não se restringe a um único município\. As práticas de repressão e controle observadas em Balneário Camboriú repetem\-se em outras cidades da região\, revelando uma forma de gestão pautada pela exclusão territorial e social\. A remoção sistemática da população em situação de rua das áreas centrais\, com o seu deslocamento forçado para regiões periféricas ou até mesmo para outros municípios\, é uma prática recorrente #metadata("apud-obra")\(Medeiros\, 2020\)\. Uma amostra desse procedimento ocorreu em Itajaí\, onde\, em operação clandestina da Polícia Militar\, cerca de trinta pessoas em situação de rua foram agredidas e escoltadas a pé pela BR\-101 até Balneário Camboriú #metadata("apud-obra")\(Catie\, 2023\)\.

Essas medidas são frequentemente legitimadas pelo discurso de gestores municipais\, expressos em decretos\, entrevistas e vídeos nas redes sociais\, nos quais reforçam representações excludentes da população em situação de rua\. Nesse contexto\, as políticas direcionadas à população em situação de rua não podem ser dissociadas dos discursos públicos produzidos pelos gestores\. Relação também apontada pelo Relatório da Missão do CNDH a Santa Catarina\, ao destacar que\:

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
\.\.\. foi ficando mais e mais evidente que a violência praticada em Santa Catarina refletia\, em grande medida\, o discurso de ódio contra essa população veiculado por Prefeitos e outras autoridades municipais\, inclusive com finalidade eleitoral\, valendo\-se da imprensa local e das mídias sociais para ampliar o alcance das manifestações de ódio\. #metadata("apud-obra")\(Conselho Nacional dos Direitos Humanos\, 2024\, p\. 81\)
])

Logo\, mostra\-se indispensável realizar uma análise crítica e problematizar as narrativas que sustentam e legitimam tais práticas\, uma vez que o discurso dos gestores públicos produz sentidos e orienta modos de governo sobre essa população #metadata("apud-obra")\(Bernardes \& Menegon\, 2007\)\. Essa reflexão é essencial para superar a fragmentação das políticas públicas voltadas a esse grupo populacional e promover uma atenção integral à pessoa em situação de rua #metadata("apud-obra")\(Medeiros\, 2020\)\, conforme determinam a Constituição Federal e a Política Nacional para a População em Situação de Rua #metadata("apud-obra")#metadata("apud-obra")\(Constituição da República Federativa do Brasil\, 1988\; Decreto nº 7\.053\, 2009\)\.

Dessa maneira\, o artigo busca responder como os decretos narrativos do poder executivo municipal produzem políticas públicas para a população em situação de rua na região da Foz do Rio Itajaí\-Açu\. Aqui\, compreende\-se como decretos narrativos as entrevistas\, pronunciamentos\, publicações em redes sociais ou qualquer outra instância em que os prefeitos e prefeitas decretam algo sobre a população de rua que pode\, ou não\, estar alinhada aos decretos administrativos e leis municipais\. Assim\, o objetivo central é analisar as narrativas sobre políticas públicas voltadas para pessoas em situação de rua na região da Foz do Rio Itajaí\, identificando os desafios e impactos das medidas implementadas\.

#heading(level: 1, numbering: none)[Metodologia]

Adotamos como referencial teórico\-metodológico a Análise de Práticas Discursivas\, conforme proposta por #metadata("apud-obra")M\. J\. P\. Spink \(2013\)\, referencial construcionista que entende o discurso como prática social produtora de sentidos\, posições de sujeito e formas de governo\. Nessa perspectiva\, a linguagem não apenas descreve os atos de governo\, mas os institui como realidade\, sendo condição de sua existência #metadata("apud-obra")\(Bernardes \& Menegon\, 2007\)\. Segundo #metadata("apud-obra")M\. J\. P\. Spink e Medrado \(2013\, p\. 26\)\, pode\-se definir práticas discursivas como “linguagem em ação\, ou seja\, as maneiras a partir das quais as pessoas produzem sentidos e se posicionam em relações sociais cotidianas”\. Assim\, compreende\-se que as narrativas do poder público municipal constituem práticas discursivas que materializam políticas e configuram sentidos sobre determinados grupos sociais\, neste caso\, a população em situação de rua\.

O estudo tem como objeto de análise o panorama atual das políticas públicas destinadas às pessoas em situação de rua na região da Foz do Rio Itajaí\-Açu\, com foco nos municípios de Itajaí\, Navegantes\, Balneário Camboriú\, Camboriú e Itapema\. Busca\-se compreender de que maneira as narrativas públicas dos prefeitos\, expressas em pronunciamentos oficiais\, entrevistas\, reportagens e mídias institucionais\, produzem sentidos sobre essa população e orientam as ações da gestão municipal\.

Como ressalta #metadata("apud-obra")P\. Spink \(2013\, p\. 112\)\:

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
Os documentos de domínio público são produtos sociais tornados públicos\. Eticamente estão abertos para análise por pertencerem ao espaço público\, por terem sido tornados públicos de uma forma que permite a responsabilização\. Podem refletir as transformações lentas em posições e posturas institucionais assumidas pelos aparelhos simbólicos que permeiam o dia a dia ou\, no âmbito das redes sociais\, pelos agrupamentos e coletivos que dão forma ao informal\, refletindo o ir e vir de versões circulantes assumidas ou advogadas\.
])

O conjunto de materiais analisados é composto por pronunciamentos públicos\, entrevistas\, reportagens e registros audiovisuais de domínio público\, disponibilizados principalmente nas redes sociais oficiais dos prefeitos\. Neste estudo\, serão consideradas as declarações de prefeitos e gestores referentes ao ano de 2025\, correspondente ao primeiro ano dos atuais mandatos nos municípios da Foz do Rio Itajaí\-Açu\, incluindo também aquelas vinculadas ao período de campanha eleitoral\. No entanto\, considerando o caráter dinâmico da realidade social e das políticas municipais analisadas\, acontecimentos posteriores ao recorte temporal inicialmente estabelecido também foram incorporados quando apresentaram relevância direta para o objeto da pesquisa\, como o fechamento do Centro POP e a abertura de uma nova casa de passagem em Itajaí

Esses documentos são compreendidos como “decretos narrativos”\, isto é\, documentos verbais de domínio público nos quais a narrativa dos prefeitos produz efeitos simbólicos e políticos que ultrapassam o âmbito administrativo\, influenciando os modos de pensar\, agir e gerir a questão da população em situação de rua\.

#heading(level: 1, numbering: none)[Resultados e Discussão]

Para fins da presente análise\, o material foi organizado em três categorias centrais\: Sujeito\, Ofertas de Atendimento e Benefícios\. Essas categorias foram construídas a partir da recorrência temática observada nos documentos e da relevância discursiva dos enunciados para compreender como a população em situação de rua é nomeada\, caracterizada e inserida nas políticas públicas municipais\. Essa organização buscou identificar os sentidos produzidos pelos gestores municipais sobre quem é esse sujeito\, quais problemas são associados à sua presença nos espaços urbanos e quais formas de intervenção são apresentadas como legítimas\.

O corpus da pesquisa é composto por decretos narrativos\, reunindo pronunciamentos oficiais\, entrevistas\, reportagens e conteúdos veiculados em mídias institucionais e redes sociais\. Vale ressaltar que\, embora o município de Navegantes integre o recorte territorial definido para a análise\, não foram encontrados decretos narrativos relevantes dos gestores municipais sobre a população em situação de rua no período\.#footnote[Navegantes integra o recorte territorial da análise\, mas não teve\, em 2025\, decretos narrativos relevantes sobre a população em situação de rua\.] Por essa razão\, o foco da investigação recaiu principalmente sobre os municípios de Balneário Camboriú\, Camboriú\, Itajaí e Itapema\. Esses decretos narrativos foram analisados considerando tanto o conteúdo das falas quanto seus contextos de circulação\. Embora tenham sido organizadas analiticamente em três categorias\, essas dimensões aparecem de forma articulada no corpus\.

#heading(level: 2, numbering: none)[A Construção Do Sujeito Nos Decretos Narrativos]

Mendigo\, morador de rua\, sem\-teto\, pedinte\, andarilho\, homem de rua\, habitante da rua\. Essas são algumas das expressões que compõem o vasto repertório utilizado no Brasil para designar o sujeito que faz dos espaços públicos sua moradia\. No âmbito das políticas públicas\, porém\, consolida\-se o uso da expressão “pessoa em situação de rua”\, adotada também nesta pesquisa\.

Ao utilizar a expressão situação\, busca\-se evidenciar o caráter transitório e não permanente da condição de estar na rua\. O termo busca\, de um lado\, atentar para a situacionalidade da experiência nas ruas e\, de outro\, combater processos de estigmatização dessa população\, definindo\-os a partir de uma concepção do habitar a rua como uma forma de vida possível\. O termo busca\, também\, reconstituir alguma agência a esses sujeitos\, apontando que categorias anteriores podem acabar por esconder a pluralidade dos usos e sentidos da rua #metadata("apud-obra")\(Schuch \& Gehlen\, 2012\)\.

No que tange aos decretos narrativos dos prefeitos da Foz do Rio Itajaí\-Açu no material analisado\, o sujeito é majoritariamente denominado “pessoa em situação de rua”\, bem como por variações do termo\, como “homens em situação de rua”\, “cidadão em situação de rua” e “pessoa que está na rua”\. Contudo\, essa escolha não é homogênea\. Em pronunciamentos mais incisivos\, observa\-se o uso da expressão “morador de rua”\. Situado entre os dois\, aparece ainda o uso de expressões híbridas\, como “morador em situação de rua”\.

Apesar da predominância do uso da expressão “pessoa em situação de rua” pelos gestores municipais\, tal emprego parece operar\, em grande medida\, mais como um alinhamento à terminologia técnico\-institucional do que como a incorporação efetiva de uma perspectiva que reconheça esses sujeitos enquanto pessoas\, portadoras de direitos e inseridas em um contexto social mais amplo\. Isso se evidencia pela forma como\, nos materiais analisados\, aparece frequentemente associada a discursos centrados na higiene\, na segurança pública e na dependência química\, deslocando o foco da condição do sujeito para uma abordagem que aponta para o risco\, o controle e a gestão de comportamentos considerados desviantes\.

Nessa formulação\, o discurso oficial converte o suposto “tratamento adequado” em lastro moral para assegurar a “tranquilidade para quem vive e trabalha” nos centros urbanos #metadata("apud-obra")\(Redação BC Notícias\, 2025\, par\. 9\)\. Essa preocupação com a ordem fica evidente quando as autoridades afirmam que precisam “garantir esta segurança” e “dar suporte para os nossos moradores\, que muitas vezes\, quando se deparam com situações como essa\, acabam se sentindo inseguros” #metadata("apud-obra")\(J\. Pavan\, 2025b\, 1\:56\) diante da presença dessas pessoas nas ruas\. Assim\, as ações de controle são defendidas como medidas tomadas “para que a sua família possa caminhar tranquilamente por qualquer canto da cidade” #metadata("apud-obra")\(Coelho\, 2025d\, 0\:57\)\, funcionando como uma “medida de cuidado\, mas também de proteção coletiva” #metadata("apud-obra")\(Redação BC Notícias\, 2025\, par\. 9\)\.

Isso é também corroborado pela constante presença dos órgãos de segurança como elementos centrais das manifestações públicas analisadas\, enquadrando o sujeito enquanto um elemento possivelmente perigoso\. Logo\, a linguagem aparentemente mais humanizada convive com a reprodução de lógicas discursivas que tendem à patologização e à criminalização da população em situação de rua\. O que se evidencia é um descompasso entre a atualização lexical e a permanência de determinadas estruturas discursivas\, nas quais esses sujeitos seguem sendo compreendidos como simples objetos de intervenção estatal\.

A caracterização desse sujeito como um agente oportunista\, que subverte o espaço público em benefício próprio\, aparece com maior clareza nos materiais onde o discurso abandona o verniz técnico\-administrativo e adota expressões como “morador de rua” e suas variantes\. Aqui\, o discurso articula a presença dessas pessoas nos espaços públicos não como uma condição de vulnerabilidade\, mas como uma escolha racional orientada pelo comodismo\. Em vídeo de #metadata("apud-obra")L\. Pavan \(2025b\) sobre a retirada de pessoas em situação de rua de um ponto de ônibus\, publicado nas redes sociais\, a recorrência às ações de acolhimento institucional — “tira\, leva pro abrigo\, volta” \(1\:38\) — é apresentada como evidência de que o retorno às ruas é deliberado\: “claro\, tão \[sic\] aqui na moleza\, ponto de ônibus coberto\. E as pessoas dando recurso \[sic\] ainda para comerem” \(1\:45\)\. Essa deslegitimação é radicalizada no mesmo registro com a fala “agora não tem mais malaco aqui dentro” \(2\:13\)\, realizando um deslocamento definitivo da vulnerabilidade social para o campo da criminalidade e do desvio de caráter\.

Nos pronunciamentos analisados\, podemos perceber também uma divisão interna à própria categoria\: a distinção entre o "morador de rua" que merece acolhimento\, e aquele que representa uma ameaça\. Divisão essa que é explicitada em vídeo de #metadata("apud-obra")Coelho \(2025e\, 0\:04\)\: "\.\.\. diariamente fazemos abordagens com moradores em situação de rua\. Ali identificamos quem precisa de ajuda\, aqueles que não querem nada com nada e os bandidos disfarçados de morador de rua"\. O pronunciamento é relevante por ao menos duas razões\. Primeiro\, porque estabelece uma separação entre o vulnerável que merece assistência\, o acomodado que recusa ajuda e o criminoso disfarçado\, organizando a intervenção estatal não a partir de critérios objetivos voltados à garantia de direitos\, mas de uma avaliação moral e comportamental dos sujeitos\. Segundo\, porque introduz a figura do “bandido disfarçado de morador de rua” e\, com ele\, uma lógica de suspeição generalizada\: se o criminoso pode estar entre os demais\, toda a população em situação de rua passa a ser vista sob a presunção de perigo\, o que legitima abordagens sistemáticas como forma de triagem e controle\.

Essa operação discursiva pode ser compreendida a partir da distinção proposta por #metadata("apud-obra")Harrits e Møller \(2011\) entre categorias políticas e categorias sociais\. As categorias políticas consistem na descrição do público\-alvo que consta nas normativas das políticas públicas\. Já as categorias sociais são aquelas construídas a partir de outros sistemas\, como em práticas na família\, comunidade\, mídia\. Elas são as rotulagens que os burocratas de nível de rua \(agentes do serviço público que interagem diretamente com os cidadãos no decurso dos seus trabalhos\) atribuem aos usuários no exercício cotidiano de seus trabalhos\, consistindo na forma como de fato enxergam o público que atendem\. Possuem\, portanto\, uma forte dimensão simbólica e moral\. Nesse processo\, a noção de merecimento pode ser formulada a partir da percepção sobre a adesão dos usuários aos serviços disponíveis #metadata("apud-obra")\(Pires \& Lotta\, 2019\)\, bem como das interpretações sobre as causas de sua vulnerabilidade\, especialmente quando se avalia se o indivíduo teria ou não responsabilidade pela condição em que se encontra #metadata("apud-obra")\(Pereira \& Guareschi\, 2017\)\.

A reflexão de #metadata("apud-obra")Lima e Assis \(2024\)\, embora também analisem esse processo a partir da atuação dos burocratas de nível de rua\, contribui para compreender os pronunciamentos dos gestores municipais\. Segundo os autores\, os rótulos atribuídos pelos agentes públicos podem ser internalizados pelos próprios usuários\, interferindo negativamente em sua autoestima e em sua forma de se reconhecerem como sujeitos de direitos\. No caso dos decretos narrativos analisados\, essas classificações contribuem para legitimar respostas diferenciadas à população em situação de rua\, “separando\, muito bem\, moradores em situação de rua que precisam de ajuda e os criminosos que estão disfarçados destes” #metadata("apud-obra")\(Coelho\, 2025c\, 0\:54\)\.

No plano formal\, esses sentidos são reforçados pelo próprio formato dos vídeos\. Observa\-se que\, tanto nos discursos que recorrem às formas consideradas “tecnicamente corretas” quanto naqueles que utilizam denominações menos institucionalizadas\, a população em situação de rua aparece frequentemente associada à figura do “usuário de drogas” e ao tema da segurança pública\. Essa vinculação é intensificada por recursos estéticos e performativos\, como trilhas sonoras dramáticas\, entonações mais firmes e a presença constante de agentes vinculados aos órgãos de segurança pública\. Nesses casos\, expressões como “morador de rua”\, “usuário de drogas” e “bandido” passam a operar em uma mesma cadeia de sentidos\, aproximando situação de rua\, dependência química e criminalidade\.

Essa associação não aparece apenas de modo indireto\, mas é formulada explicitamente pelo Secretário de Assistência Social de Itajaí\, Léo Severino\, ao afirmar\, em entrevista\, que “nosso problema da pessoa em situação de rua \.\.\. é a drogadição\, a dependência química” #metadata("apud-obra")\(Jovem Pan News Litoral\, 2026\, 0\:01\)\. A fala\, a rigor\, deixa clara a centralidade atribuída ao uso de drogas na explicação do fenômeno da população em situação de rua no âmbito das políticas públicas dos municípios analisados\.

Conforme aponta #metadata("apud-obra")Adorno \(2016\)\, especialmente a partir da última década e da visibilidade das chamadas “cracolândias”\, as pessoas com vivências de rua passam a ser progressivamente reconhecidas sob a identidade de usuárias de drogas\. Essa associação indica que a figura do usuário de drogas opera como elo entre a vulnerabilidade social e a suspeição moral\. Esse processo associa\-se à consolidação do paradigma proibicionista\, sintetizado na ideia de “guerra às drogas"\, e sustenta\-se em práticas de medicalização e criminalização\, dimensões ancoradas em valores morais historicamente construídos #metadata("apud-obra")\(Rybka\, Nascimento\, \& Guzzo\, 2018\)\.

Com base nessa construção de sujeito\, as políticas públicas passam a ser formuladas e implementadas de modo a reforçar estigmas negativos sobre grupos historicamente presentes nos centros urbanos\, sendo orientadas por perspectivas e práticas de caráter repressivo\. Nesse contexto\, o combate às drogas opera como um dispositivo que favorece a retomada e a ampliação do poder psiquiátrico\, em certa medida freado após a Reforma Psiquiátrica #metadata("apud-obra")\(Souza \& Gomes\, 2019\)\.

Em última análise\, a narrativa materializada nos decretos narrativos dos gestores municipais desnuda uma faceta da violência perpetrada contra a população em situação de rua\, que ultrapassa a iminência do extermínio físico para concretizar uma morte simbólica e existencial\, experimentada em vida por esse grupo\. Essa dinâmica é sistematicamente alimentada por uma racionalidade prática e discursiva que comunica\, de forma reiterada\, a indesejabilidade desses sujeitos no espaço urbano #metadata("apud-obra")\(Medeiros\, 2020\)\. Torna\-se então necessário examinar de que maneira essas lógicas se materializam nas ofertas de serviços e benefícios\, evidenciando tanto seus alcances quanto suas limitações no atendimento a esse público\.

#heading(level: 2, numbering: none)[Ofertas De Atendimento e Benefícios nos Decretos Narrativos]

Nos materiais analisados\, as ofertas de atendimento e benefícios aparecem marcadas pela provisoriedade\, pela lógica do encaminhamento e pela retirada imediata das pessoas dos espaços públicos\. Casas de passagem\, internações em clínicas particulares ou comunidades terapêuticas\, concessão de passagens para retorno à cidade de origem\, encaminhamentos pontuais para emprego e ações integradas com órgãos de segurança pública são apresentadas como soluções recorrentes\, ainda que pouco se mencione sobre acompanhamento posterior\, acesso à moradia ou estratégias continuadas de garantia de direitos\.

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
Se tu queres ficar na rua\, aqui em Balneário\, não\. Tem saúde aí\. Pensa um pouco\. Se tu quiseres ir pra Casa de Passagem\, \[para te\] dar acolhimento\, ou senão tu pegas o rumo e volta pra tua casa\, mas aqui na rua\, não\. #metadata("apud-obra")\(J\. Pavan\, 2025a\, 0\:01\)
])

Essa lógica se evidencia\, em primeiro lugar\, pela centralidade dada às casas de passagem na resposta à presença da população em situação de rua nos espaços públicos\. As casas de passagem são equipamentos de acolhimento provisório\, voltados a pessoas e famílias em situação de vulnerabilidade\, risco social ou rompimento temporário de vínculos #metadata("apud-obra")\(Ministério do Desenvolvimento Social e Combate à Fome\, 2014\)\. Contudo\, justamente por seu caráter emergencial e transitório\, não se configuram como política permanente de moradia\. Trata\-se de uma medida orientada ao acolhimento imediato\, capaz de oferecer abrigo temporário\, mas insuficiente\, quando não articulada a políticas perenes de moradia\, saúde\, assistência social\, trabalho e acompanhamento\.

A recorrência desse equipamento também sugere uma concepção de atendimento centrada na circulação dos sujeitos entre diferentes dispositivos institucionais\. A pessoa é abordada na rua\, encaminhada à casa de passagem e\, muitas vezes\, posteriormente direcionada a outros serviços\, como internações em clínicas ou comunidades terapêuticas e retorno à “cidade de origem”\.

Nesse percurso\, a ênfase recai sobre o ato de “tirar da rua”\, enquanto permanecem pouco visíveis as estratégias posteriores de acompanhamento\. #metadata("apud-obra")Gardella \(2016\)\, ao discutir os abrigos destinados à população em situação de rua\, analisa como a lógica da urgência e da rotatividade organiza as políticas de acolhimento\. Para o autor\, trata\-se de uma cronopolítica\. Isto é\, de uma forma de gestão que impõe aos sujeitos em maior situação de precariedade um ritmo próprio\, marcado não apenas por variações sazonais\, mas também por exigências cotidianas\. A moradia descontínua\, nesse contexto\, produz efeitos de desgaste sobre indivíduos já intensamente precarizados\, mantendo\-os presos a uma temporalidade imediata e de curto prazo\. Com isso\, a instabilidade das condições de acolhimento solapa a autonomia dos sujeitos\, fragilizando suas possibilidades de projetar um outro futuro\.

No caso de Balneário Camboriú\, esse movimento se manifesta de forma contundente\, embora não exclusiva\, na localização da casa de passagem\, gerida pelo próprio município e situada às margens da BR\-101\. Essa localização obriga as pessoas em situação de rua interessadas em acessar o serviço a se deslocarem para fora das áreas centrais e turísticas da cidade\, o que contraria a orientação da Tipificação Nacional dos Serviços Socioassistenciais\, segundo a qual os serviços de acolhimento institucional devem estar distribuídos “no espaço urbano de forma democrática\, respeitando o direito de permanência e usufruto da cidade com segurança\, igualdade de condições e acesso aos serviços públicos” #metadata("apud-obra")\(Ministério do Desenvolvimento Social e Combate à Fome\, 2014\, p\. 47\)\.

Essa leitura é reforçada pelo relatório da missão do Conselho Nacional dos Direitos Humanos a Santa Catarina\, realizada para apurar violações aos direitos humanos da população em situação de rua no estado\. Em visita à casa de passagem\, a missão concluiu que\:

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
A existência da Casa de Passagem do Migrante como único equipamento no município para atendimento à população em situação \[de rua\] revela o desejo de que essa população não permaneça no território do município\, além da intenção inequívoca das autoridades municipais de a afastar do espaço central da cidade\, frequentado por munícipes e turistas\, em uma clara estratégia de higienização social\. #metadata("apud-obra")\(Conselho Nacional dos Direitos Humanos\, 2024\, p\. 41\)
])

Situação semelhante pode ser observada em Itajaí\, onde o fechamento do Centro POP\, sua realocação para um bairro às margens da BR\-101\, e sua conversão em espaço administrativo coincidiram com a transferência do atendimento para uma casa de passagem situada em área “distante das regiões mais centrais\, praticamente isolada\, com poucas moradias ao redor” #metadata("apud-obra")\(Coelho\, 2026\, 0\:35\)\. O que essa mudança revela é uma alteração estratégica na organização da assistência\, já que envolve equipamentos com funções distintas dentro da política de assistência social\. Dessa forma\, a assistência deixa de se organizar como um serviço de acesso amplo à população em situação de rua e passa a assumir a forma de um acolhimento restrito\, seletivo e orientado ao encaminhamento\.

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
Lá em janeiro \.\.\. a gente pegava a pessoa na rua e ela queria algum tipo de encaminhamento\, levávamos para o Centro POP \.\.\. Quando era possível\, no mesmo momento\, ela era encaminhada\, mas o Centro POP é um centro de serviços que funciona durante o dia \.\.\. Não é um local de acolhimento mais permanente \.\.\. Hoje nós temos essa Casa de Passagem que vai facilitar esse trabalho \.\.\. #metadata("apud-obra")\(Jovem Pan News Litoral\, 2025\, 0\:45\)
])

Assim como as casas de passagem oferecem uma resposta provisória\, voltada ao acolhimento temporário e à retirada momentânea dos sujeitos dos espaços públicos\, o auxílio\-passagem\, também chamado de auxílio\-locomoção\, opera pelo deslocamento dessas pessoas para fora do município\. Enquadrada como oportunidade para “retornar para o seu local de origem” #metadata("apud-obra")\(J\. Pavan\, 2025a\, 0\:30\)\, essa oferta de benefício caracteriza o sujeito como alguém alheio à cidade\, vindo de fora\, cuja permanência no território é explicada pelo fato de que “vem\, se aventurando na cidade\, na busca de algum espaço\, daí acaba dormindo na rua” #metadata("apud-obra")\(L\. Pavan\, 2025c\, 1\:10\)\.

Nessa formulação\, a solução para a situação de rua aparece associada ao retorno a uma origem presumida\, como se o problema se encerrasse com a saída do sujeito do município\. No entanto\, esse tipo de encaminhamento não intervém nas condições que levaram a pessoa à rua\, apenas altera seu local de permanência\. Assim\, a medida produz uma aparência de resolução imediata\, ao mesmo tempo em que transfere para outro território a responsabilidade sobre a continuidade do atendimento e da proteção social\.

A reinserção no mercado de trabalho também aparece nos decretos narrativos como uma alternativa mais permanente de saída da situação de rua\, associada à ideia de oportunidade e recomeço\. No entanto\, essa oferta é apresentada de modo genérico\, geralmente reduzida ao “encaminhamento para o mercado de trabalho”\. No máximo\, menciona\-se\, como no caso da entrevista da prefeita Juliana Pavan para o Diarinho\, a existência de “parceria com o SIME \[Sistema Municipal de Emprego\]\, pra ajudar essas pessoas a buscar um emprego e mudar de vida” #metadata("apud-obra")\(Batista\, 2025\, par\. 12\)\. Assim\, a empregabilidade é mobilizada mais como promessa abstrata de reinserção do que como parte de uma política estruturada de inclusão social\.

Nos decretos narrativos analisados\, o emprego tende a ser convertido não apenas em meio de sobrevivência\, mas também em critério moral de reconhecimento social\. A inserção no mercado de trabalho aparece como sinal de dignidade e disposição para a mudança\, separando aqueles que “querem ajuda” da “grande maioria” que “não quer trabalhar\, não quer fazer nada da vida” #metadata("apud-obra")\(Xepa\, 2025\, 0\:18\)\. Essa leitura se aproxima da análise de #metadata("apud-obra")Ugá \(2004\)\, ao identificar\, no receituário neoliberal\, uma concepção de sociedade dividida entre o indivíduo “competitivo”\, capaz de se manter no mercado de trabalho e acessar bens por meio do consumo\, e o indivíduo “incapaz”\, situado fora dos mercados de trabalho e consumidor\. Com isso\, a condição de pobreza é interpretada como expressão de um fracasso pessoal daquele que não consegue ser competitivo\.

Essa racionalidade articula\-se à centralidade assumida pelo trabalho na sociedade capitalista\. Como aponta #metadata("apud-obra")Silva \(2009\)\, em uma formação social na qual a mercadoria constitui a fonte elementar de riqueza\, a força de trabalho torna\-se uma mercadoria especial\, voltada à produção de novas mercadorias e à valorização do capital\. Nesse processo\, o trabalho deixa de aparecer como atividade existencial humana e é transformado em trabalho assalariado\, alienado e fetichizado\. O problema\, portanto\, não aparece como resultado da insuficiência de políticas estruturais\, mas como algo a ser superado pela empregabilidade e pelo esforço individual do sujeito\.

Se as casas de passagem e o auxílio\-passagem indicam uma resposta marcada pela provisoriedade e pelo deslocamento territorial\, as internações\, voluntárias e involuntárias\, em clínicas particulares e comunidades terapêuticas aprofundam a articulação entre assistência\, medicalização e controle\. Nos decretos narrativos analisados\, elas constituem o principal eixo de atendimento ofertado\, aparecendo em 25 dos 41 registros\. Nesse conjunto\, a internação involuntária e a internação compulsória são mobilizadas como solução necessária diante de um problema apresentado como urgente\, complexo e de difícil manejo pela rede pública territorializada\. Essa medida passa\, assim\, a ser construída discursivamente como resposta inevitável\, capaz de proteger simultaneamente o indivíduo\, a população em situação de rua e a ordem urbana\.

Exemplo dessa costura aparece no seguinte pronunciamento\: “Essa mulher\.\.\.\, ela está grávida\. Usuária de crack\. O que vai ser dessa criança\? Nesses casos nós precisamos repensar a questão da internação involuntária” #metadata("apud-obra")\(Coelho\, 2025b\, 0\:12\)\. Tal enunciação\, nesse caso\, produz uma situação moralmente incontornável\. O apelo emocional à gestação e ao consumo de substâncias opera como um dispositivo de comoção moral para legitimar a privação de liberdade\, enquanto interdita qualquer debate sobre a validade da solução proposta e outras possibilidades de cuidado\.

Ao apresentar a internação compulsória como medida “fundamental para trazer dignidade às pessoas que enfrentam a dependência química” e associá\-la à promessa de uma cidade “mais segura\, humana e acolhedora para todos” #metadata("apud-obra")\(J\. Pavan\, 2025e\, 0\:40\)\, o discurso transforma o tratamento forçado em resposta não apenas ao sofrimento do sujeito\, mas também à insegurança percebida pela presença dessa população no espaço urbano\.

O vocabulário utilizado para nomear essas ações é\, portanto\, fundamental para compreender seus efeitos discursivos\. Termos como “resgate”\, “recomeço”\, “salvar vidas”\, “tirar das drogas”\, “dignidade” e “humanidade” constroem uma narrativa em que a intervenção estatal aparece como gesto humanitário\, enquanto o sujeito é representado como alguém que não está mais “em condições de resolver as coisas por conta própria” #metadata("apud-obra")\(Coelho\, 2025d\, 0\:09\)\. Essa formulação produz uma assimetria entre o poder público\, colocado na posição de agente salvador\, e a pessoa em situação de rua\, situada como corpo vulnerável\, desorientado ou perigoso\, que precisa ser conduzido por outros\.

A violência\, por sua vez\, não é discutida a partir das condições concretas da abordagem\, da retirada ou da privação de liberdade\, mas é apagada pela intenção atribuída à política\. Se a finalidade declarada é proteger\, recuperar ou salvar\, a coerção passa a ser discursivamente recoberta pela retórica humanitária\. Logo\, “não é uma violência\, é um ato de humanidade” #metadata("apud-obra")\(Coelho\, 2025d\, 0\:43\)\.

Essa orientação aparece de forma explícita na Lei Municipal nº 7\.839\, de 5 de novembro de 2025\, de Itajaí\, que dispõe sobre a chamada “internação humanizada”\:

#block(above: 1.15em, below: 1.15em, width: 100%, pad(left: 1.27cm)[
#set text(size: 12pt)
#set par(first-line-indent: 0pt, leading: 1.15em, spacing: 1.15em)
§ 3º Esta Lei se aplica a todos os cidadãos de Itajaí\, especialmente aqueles que estejam em situação de rua e que se enquadrem como\: I \- pessoas com dependência química crônica\, com prejuízos à capacidades mental\, ainda que parcial\, limitando as tomadas de decisões\; II \- pessoas em vulnerabilidade\, que venha \[sic\] a causar riscos à sua integridade física ou a de terceiros\, devido a transtornos mentais pré\-existentes ou causados pelo uso de álcool e\/ou drogas\; #metadata("apud-obra")\(Lei Municipal nº 7\.839\, 2025\, § 3º\)
])

Ou seja\, ao explicitar sua incidência privilegiada sobre quem está em situação de rua e associá\-los à “dependência química crônica” e ao “risco”\, a lei cristaliza o enquadramento desses sujeitos como destinatários preferenciais de uma intervenção médico\-institucional\.

Vale aqui acrescentar que as internações voluntárias e involuntárias\/compulsórias mencionadas nos materiais analisados ocorrem\, majoritariamente\, por meio de encaminhamentos a clínicas especializadas particulares e comunidades terapêuticas\. Essa escolha é significativa porque desloca o cuidado para instituições externas à rede pública territorializada\, frequentemente afastadas do convívio comunitário\. O encaminhamento das pessoas em situação de rua para instituições localizadas em outros municípios\, revela ainda\, uma despreocupação com o acompanhamento do tratamento ofertado\, uma vez que órgãos fiscalizadores municipais\, como a Vigilância Sanitária\, perdem sua jurisdição e poder de atuação fora de seus limites territoriais #metadata("apud-obra")\(Conselho Nacional dos Direitos Humanos\, 2024\)\.

No caso das comunidades terapêuticas\, essa questão assume contornos ainda mais complexos\, uma vez que a estigmatização da pessoa em situação de rua\, frequentemente associada de forma direta ao consumo de substâncias psicoativas\, articula\-se a políticas proibicionistas que reforçam tais estigmas e contribuem para situar essas instituições como uma das principais formas de atendimento #metadata("apud-obra")\(Medeiros\, 2020\)\. Em boa parte dos decretos narrativos\, elas são apresentadas às pessoas em situação de rua — e à população em geral — como se constituíssem a principal alternativa de política pública disponível\, especialmente quando a situação de rua é associada ao uso de álcool e outras drogas\.

Essa dinâmica insere\-se diretamente na lógica de refilantropização das políticas sociais\. Trata\-se de uma configuração que reatualiza continuidades históricas profundas\, visto que\, conforme analisa #metadata("apud-obra")Medeiros \(2020\)\, o atendimento à população em situação de rua por meio de políticas sociais no Brasil e na América Latina ocorreu historicamente pela via de instituições de caridade e filantropia ligadas à Igreja Católica\. Assim\, a expansão das comunidades terapêuticas ganha fôlego em meio ao avanço de vertentes conservadoras\, as quais mobilizam o apelo à moral cristã e a práticas assistencialistas como matrizes de intervenção\, encontrando terreno fértil nos vazios deixados pelo Estado neoliberal\, que abdica da formulação de políticas estruturais de promoção de direitos para atuar como mero financiador de instituições privadas\, permitindo que estas conduzam o cuidado sob critérios próprios\.

Diferentemente das clínicas especializadas em dependência química\, as comunidades terapêuticas integram a rede suplementar de atenção\, recuperação e reinserção social de dependentes de substâncias psicoativas\. Não sendo legalmente reconhecidas como equipamentos de saúde #metadata("apud-obra")\(Ministério Público Federal \& Ministério Público do Trabalho\, 2025\)\. Além disso\, a Lei nº 13\.840\, de 5 de junho de 2019\, que dispõe sobre o Sistema Nacional de Políticas Públicas sobre Drogas\, estabelece que não são elegíveis para acolhimento em comunidades terapêuticas pessoas com comprometimentos biológicos e psicológicos de natureza grave\, que demandem atenção médico\-hospitalar contínua ou de emergência\. Vedando\, também\, a realização ou indicação médica de internação compulsória ou involuntária nessas instituições\.

Apesar disso\, o Relatório da Inspeção Nacional em Comunidades Terapêuticas constatou\, nas instituições vistoriadas\, a adoção de práticas que retomam a lógica da internação\, inclusive compulsória\, como recurso primeiro e exclusivo de suposto tratamento\, em evidente contrariedade à legislação vigente\. Segundo o relatório\, essas práticas se fundamentam no confinamento\, deslocando o cuidado em liberdade para uma lógica de isolamento institucional\. Foram identificadas\, ainda\, violações de direitos humanos\, como contenção física ou medicamentosa\, restrição da comunicação externa e alojamentos precários e distantes\, condições que dificultavam a convivência familiar e social dos acolhidos #metadata("apud-obra")\(Ministério Público Federal \& Ministério Público do Trabalho\, 2025\)\.

A retórica dos gestores municipais também ganha materialidade nas operações de abordagem à população em situação de rua\. Tais operações funcionam como a dimensão prática da política anunciada nos discursos\. A promessa de “resgate” ou “recomeço” organiza a abordagem como oportunidade de cuidado\, mas também estabelece critérios de classificação dos sujeitos\, delimitando quem será reconhecido como recuperável e quem será tratado como resistente\, perigoso ou indesejável\.

O objetivo dessas operações\, porém\, aparece de forma ambígua nos materiais analisados\. A Operação Resgate à Vida BC é definida pela prefeita como tendo a finalidade de “resgatar pessoas que se encontram em vulnerabilidade social pelas ruas da nossa cidade\, dando a oportunidade para que elas possam retornar para o seu local de origem\, procurar tratamento e um acolhimento” #metadata("apud-obra")\(J\. Pavan\, 2025a\, 0\:19\)\. A escolha do termo “resgate” é significativa\, pois mobiliza a imagem de uma intervenção humanitária voltada à salvação de sujeitos em situação de vulnerabilidade\. No entanto\, ao mesmo tempo\, a própria definição da operação explicita sua função de triagem\, uma vez que as alternativas oferecidas se restringem ao retorno à cidade de origem\, ao encaminhamento para tratamento ou ao acolhimento institucional\.

Esse caráter de triagem torna\-se ainda mais explícito na fala sobre a Operação Recomeço\, descrita de forma menos polida como uma “ação integrada da Polícia Militar\, Guarda Municipal e Prefeitura de Itajaí”\, cuja intenção seria “reprimir o tráfico de drogas e a permanência de moradores de rua” #metadata("apud-obra")\(Coelho\, 2025a\)\. Diferentemente da formulação adotada na primeira\, em que o léxico do cuidado suaviza a dimensão coercitiva da intervenção\, a descrição da segunda aproxima diretamente a presença de pessoas em situação de rua do tema da segurança pública\.

Essas operações são\, também\, sistematicamente associadas a órgãos de segurança\, como a Polícia Militar e a Guarda Municipal\. Embora equipes de assistência social e saúde integrem as ações\, sua presença aparece de forma secundária nos registros analisados\, raramente ocupando posição central na condução das atividades ou nos pronunciamentos que explicam e justificam a intervenção\. Essa composição revela uma certa hierarquia na forma como o poder público organiza a abordagem\, visualmente e institucionalmente conduzida sob a marca da segurança\.

Aliadas às operações de abordagem\, aparecem campanhas municipais contra a esmola\, com slogans como “Esmola não muda vidas\: Ligue 156” #metadata("apud-obra")\(J\. Pavan\, 2025d\)\. Essas campanhas\, além de orientar a população a acionar os canais oficiais de atendimento\, cumprem também uma função discursiva importante de sustentação da construção da pessoa em situação de rua como alguém que permanece nessa condição por comodidade\, favorecida pela ajuda direta recebida nos espaços públicos\.

Essa leitura se expressa na fala de Juliana Pavan\, que associa a oferta de dinheiro à manutenção de uma situação supostamente cômoda para quem vive nas ruas\: “temos que parar\.\.\. parar de ficar dando o dinheiro no sinal\. Quanto mais você faz isso\, mais você está alimentando uma situação que pra eles é cômodo \[sic\]” #metadata("apud-obra")\(J\. Pavan\, 2025c\, 0\:01\)\. Dessa forma\, a permanência nas ruas deixa de ser compreendida a partir da ausência de moradia\, renda\, vínculos\, trabalho\, saúde e proteção social\, passando a ser explicada por uma suposta facilidade de obter dinheiro por meio da esmola\. Essa associação é fortalecida quando o dinheiro doado é imediatamente vinculado ao consumo de álcool\, nesse caso\, ele serviria apenas “pra \[sic\] comprar pinga” #metadata("apud-obra")\(L\. Pavan\, 2025a\, 1\:02\) e o indivíduo “vai pegar dinheiro\, vai comprar Corote \.\.\. e vai continuar incomodando na rua” #metadata("apud-obra")\(Coelho\, 2025c\, 0\:12\)\. A representação da pessoa em situação de rua\, então\, é de alguém que faria mau uso da solidariedade recebida\, reforçando sua imagem como sujeito irresponsável\, acomodado ou moralmente desviante\.

A doação de “esmola” passa a ser apresentada como algo que “pode até parecer um gesto de solidariedade”\, mas que “não resolve\, e muitas vezes até atrapalha o acesso dessa pessoa a um atendimento de verdade” #metadata("apud-obra")\(J\. Pavan\, 2025d\, 0\:13\)\. Com isso\, a ajuda legítima passa a ser aquela mediada pelo poder público\, enquanto a solidariedade direta é desqualificada por supostamente estar “mantendo o morador naquela situação de rua” #metadata("apud-obra")\(Coelho\, 2025c\, 0\:27\)\.

Sendo assim\, as campanhas contra esmola parecem operar como complemento simbólico das operações de abordagem\. Enquanto estas atuam diretamente sobre os corpos e sobre a presença da população em situação de rua nos espaços urbanos\, aquelas buscam regular também a conduta da população em geral\, orientando\-a a não oferecer dinheiro e a acionar os canais institucionais de atendimento\.

A partir do cenário delineado\, constata\-se que o discurso construído em torno das ofertas de atendimento e benefícios opera como um dispositivo central de legitimação de uma política marcada pela transitoriedade\, pelo encaminhamento e pela remoção dos sujeitos do espaço urbano\. Ao organizar as respostas institucionais a partir de medidas emergenciais e provisórias\, como o acolhimento temporário nas casas de passagem\, o deslocamento territorial por meio do auxílio\-passagem\, as internações e os encaminhamentos para comunidades terapêuticas\, a retórica oficial dilui a complexidade da situação de rua e transforma a urgência da retirada imediata em narrativa de “recomeço”\.

Nesse processo\, o vocabulário da proteção\, da recuperação\, da dignidade e da humanidade produz uma assimetria central na forma como a política é narrada\. O poder público aparece como instância benevolente\, responsável por salvar\, resgatar e conduzir\, enquanto a pessoa em situação de rua é representada de modo ambivalente\: ora como vulnerável e incapaz de decidir por si\, ora como acomodada\, resistente ou irresponsável diante das ofertas disponibilizadas\. Assim\, a gramática humanitária suaviza a dimensão coercitiva das práticas analisadas e recobre a lógica que orienta medidas de triagem\, afastamento territorial e institucionalização\. Ao classificar quem aceita ajuda\, quem recusa\, quem merece cuidado e quem deve ser removido ou contido\, os decretos narrativos revelam que\, nesse contexto\, a linguagem “humanizada” não se contrapõe ao controle\; pelo contrário\, torna\-se uma das principais formas de legitimá\-lo\.

É esse tensionamento entre a linguagem “humanizada” das políticas e seus efeitos de exclusão\, disciplinamento e invisibilização que sintetiza o percurso desta seção e permite avançar\, nas considerações finais\, para a compreensão mais ampla dos modos como os decretos narrativos analisados produzem a população em situação de rua como objeto simultâneo de cuidado e controle\.

#heading(level: 1, numbering: none)[Considerações Finais]

Este trabalho buscou analisar os modos como a população em situação de rua é constituída nos pronunciamentos dos gestores municipais da Foz do Rio Itajaí\-Açú\, observando especialmente as formas de nomeação do sujeito\, as justificativas mobilizadas para a intervenção estatal e os sentidos atribuídos às ofertas de atendimento e benefícios\. Ao tomar como objeto de investigação o que denominamos aqui de “decretos narrativos” — instâncias em que a narrativa verbal dos prefeitos produz efeitos simbólicos e políticos sobre determinada população\, alinhada ou não à legislação —\, este estudo evidencia a relevância de examinar tais manifestações como documentos de domínio público dotados de profunda força política e institucional\.

A importância analítica dessa categoria reside na compreensão de que a construção concreta das políticas públicas não se restringe apenas aos textos legislativos ou atos burocráticos formais\. Na prática cotidiana da gestão municipal\, as narrativas das figuras de autoridade apropriam\-se de ideias presentes na sociedade e dão legitimidade a elas\, produzindo efeitos simbólicos e políticos que orientam diretamente os modos de gerir a cidade\. Quando um prefeito declara em vídeo “aqui na rua\, não” essa palavra adquire peso de ordem para os agentes públicos e de autorização moral para a sociedade\, funcionando\, na prática\, como um decreto\.

Assim\, mesmo sem possuírem efeito formal de lei\, os decretos narrativos instituem políticas públicas de fato\, determinando a organização prática da rede de atendimento\, a distribuição territorial dos serviços e a legitimação de medidas de controle urbano\. Distanciando\-se da formalidade técnica da administração pública\, os pronunciamentos analisados mobilizam um enredo moralizante e de urgência\, preparando o terreno simbólico para que a remoção e a internação sejam naturalizadas como respostas inevitáveis\. Tratá\-los como decretos narrativos impede que sejam minimizados como meras opiniões pessoais ou peças efêmeras de comunicação\, permitindo explicitar seu papel na materialização da política pública e responsabilizar ética e politicamente os gestores pelos efeitos concretos que suas falas autorizam\.

Verificou\-se que\, no interior dos decretos narrativos dos prefeitos da Foz do Rio Itajaí\-Açú\, a população em situação de rua é frequentemente representada por meio de categorias atravessadas por juízos morais\, estigmas e associações com uso de drogas\, transtorno mental\, desordem urbana\, insegurança e incômodo aos demais cidadãos\. Sintomático desse enquadramento é o fato de que\, nos registros audiovisuais analisados\, raramente se confere voz a esse sujeito para narrar sua própria condição\, de modo que sua existência é invariavelmente pautada pelo olhar de terceiros\. Ainda que apareça\, em alguns momentos\, sob a linguagem técnico\-institucional da vulnerabilidade e da necessidade de cuidado\, esse sujeito é simultaneamente classificado como alguém que recusa ajuda\, permanece na rua por comodidade ou representa risco à ordem pública\. Com isso\, os decretos narrativos produzem uma diferenciação entre aqueles considerados merecedores de acolhimento e aqueles enquadrados como perigosos ou indesejáveis\.

Sustentada por essa classificação\, a permanência nas ruas é deslocada das condições estruturais que a produzem para a conduta individual dos sujeitos\. Quando os gestores decretam que esses indivíduos não buscam mudança ou se aproveitam da solidariedade alheia nas ruas\, reforçam um enquadramento individualizante que oculta determinações estruturais da questão da população em situação\. Como efeito político direto\, as falhas e limites da própria rede de atendimento municipal acabam camuflados sob o argumento do fracasso pessoal e da resistência à ajuda oferecida\.

É justamente esse enquadramento moral do sujeito nos decretos narrativos que permite compreender o nosso segundo eixo da análise\, pois esse sujeito discursivamente construído pelos prefeitos não permanece no plano retórico\. Ele ganha materialidade e se constitui na realidade concreta a partir das próprias ofertas de atendimento municipais\.

Anunciadas como oportunidades de cuidado\, resgate\, as ofertas de atendimento para a população em situação de rua nos municípios funcionam\, na prática\, como dispositivos de triagem\, provisoriedade e afastamento dos centros urbanos\. Assim\, como resultado direto dessa construção prévia do sujeito\, a palavra dos prefeitos institui uma realidade institucional na qual os serviços e benefícios deixam de assegurar direitos permanentes e passam a operar a gestão e o controle da presença da população em situação de rua no território\.

Diante do exposto\, reafirma\-se a potência dos decretos narrativos enquanto categoria para compreender como são construídas e aplicadas as políticas públicas voltadas a determinadas populações\. Justamente por pertencerem ao espaço público e darem contornos institucionais ao informal\, eles desvelam que o Poder Executivo governa pela palavra\, produzindo enquadramentos sobre grupos específicos que desenham a rede de serviços e instituem práticas que antecedem\, extrapolam ou subvertem a própria lei\.

Evidentemente\, este trabalho não esgota todas as possibilidades de análise sobre a produção de sentidos em torno da população em situação de rua\. Outros aspectos ainda demandam aprofundamento em estudos futuros\, como a circulação e recepção desses discursos pelos moradores das cidades e pela própria população atingida bem como o modo como trabalhadores da assistência social\, da saúde e da segurança pública interpretam e executam essas diretrizes no cotidiano institucional\. Ao desnaturalizar a palavra oficial e revelar como o poder público opera entre a exclusão e a institucionalização\, espera\-se que o presente estudo fortaleça os horizontes de emancipação não apenas das pessoas em situação de rua\, mas de todos os sujeitos despossuídos da cidade\.

Que a busca por libertação e as disputas de sentidos em torno das populações historicamente marginalizadas sigam no centro da atividade crítica\, questionando os sentidos que legitimam sua exclusão e enfrentando as contradições sociais que\, longe de estarem resolvidas\, persistem em nos cercar\.

#pagebreak(weak: true)
#align(center, heading(level: 1, numbering: none, outlined: true)[Referências])
#{
  set par(justify: false, first-line-indent: 0pt, hanging-indent: 1.27cm, leading: 1.15em, spacing: 1.15em + 0 * 1.15em)
  set block(spacing: 1.15em + 0 * 1.15em)
  show link: set text(lang: "en")
  block(par[#"Adorno, Rubens. (2016). De vestígios e de poder: “Não adianta maquiar o Minhocão, a Cracolândia anda”. Em Taniele Rui, Mariana Martinez, & Gabriel Feltran (Orgs.), "#emph[#"Novas faces da vida nas ruas"]#" (pp. 350–395). São Carlos: EdUFSCar."])
  block(par[#"Batista, João. (2025, 17 de fevereiro). Prefeita intima moradores de rua em operação com a GM e PM. "#emph[#"Diarinho"]#". "#link("https://diarinho.net/materia/659762/Prefeita-intima-moradores-de-rua-em-operacao-com-a-GM-e-PM")[#box[#"https:"]#box[#"//"]#box[#"diarinho"]#box[#".net"]#box[#"/materia"]#box[#"/659762"]#box[#"/Prefeita"]#box[#"-intima"]#box[#"-moradores"]#box[#"-de"]#box[#"-rua"]#box[#"-em"]#box[#"-operacao"]#box[#"-com"]#box[#"-a"]#box[#"-GM"]#box[#"-e"]#box[#"-PM"]]])
  block(par[#"Bernardes, Jefferson de Souza, & Menegon, Vera Sonia Mincoff. (2007). Documentos de domínio público como produtos e autores sociais. "#emph[#"Psico"]#", "#emph[#"38"]#"(1), 11–15. "#link("https://revistaseletronicas.pucrs.br/revistapsico/article/view/1919")[#box[#"https:"]#box[#"//"]#box[#"revistaseletronicas"]#box[#".pucrs"]#box[#".br"]#box[#"/revistapsico"]#box[#"/article"]#box[#"/view"]#box[#"/1919"]]])
  block(par[#"Catie, Talita. (2023). Morador de rua detalha operação clandestina da PM em Itajaí: “Falaram que iam nos quebrar”. "#emph[#"NSC Total"]#". "#link("https://www.nsctotal.com.br/noticias/morador-de-rua-detalha-operacao-clandestina-da-pm-em-itajai-falaram-que-iam-nos-quebrar")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".nsctotal"]#box[#".com"]#box[#".br"]#box[#"/noticias"]#box[#"/morador"]#box[#"-de"]#box[#"-rua"]#box[#"-detalha"]#box[#"-operacao"]#box[#"-clandestina"]#box[#"-da"]#box[#"-pm"]#box[#"-em"]#box[#"-itajai"]#box[#"-falaram"]#box[#"-que"]#box[#"-iam"]#box[#"-nos"]#box[#"-quebrar"]]])
  block(par[#"Ceolin, Bruna, Terra, Isabella Chiara, & Carmona, Rafael. (2020). População em situação de rua: Estudo da realidade vivida. "#emph[#"Caderno Humanidades em Perspectivas"]#", "#emph[#"4"]#"(8), 117–126. "#link("https://www.cadernosuninter.com/index.php/humanidades/article/view/1492")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".cadernosuninter"]#box[#".com"]#box[#"/index"]#box[#".php"]#box[#"/humanidades"]#box[#"/article"]#box[#"/view"]#box[#"/1492"]]])
  block(par[#"Coelho, Robison [@robisoncoelho]. (2025a, 2 de janeiro). "#emph[#"Primeiro dia oficial de governo: operação RECOMEÇO, ação integrada da Polícia Militar, Guarda Municipal e Prefeitura de Itajaí no bairro"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reels/DEUkvwrRyRo/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reels"]#box[#"/DEUkvwrRyRo"]#box[#"/"]]])
  block(par[#"Coelho, Robison [@robisoncoelho]. (2025b, 24 de fevereiro). "#emph[#"Segurança Pública, respeito aos itajaienses que trabalham, oportunidade de recomeço, o trabalha não vai parar!"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reels/DGc-Df1R5dF/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reels"]#box[#"/DGc"]#box[#"-Df1R5dF"]#box[#"/"]]])
  block(par[#"Coelho, Robison [@robisoncoelho]. (2025c, 7 de maio). "#emph[#"Não dê esmola. Dê oportunidade. A gente cuida de Itajaí juntos!"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reels/DJW6cKsRqQM/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reels"]#box[#"/DJW6cKsRqQM"]#box[#"/"]]])
  block(par[#"Coelho, Robison [@robisoncoelho]. (2025d, 30 de julho). "#emph[#"Lei da Internação Involuntária, Humanizada encaminhada para a Câmara de Vereadores!"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DMuvjqHxj9b/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DMuvjqHxj9b"]#box[#"/"]]])
  block(par[#"Coelho, Robison [@robisoncoelho]. (2025e, 1 de outubro). "#emph[#"Não vamos parar com as abordagens, em defesa das famílias!"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DPSB6dVicul/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DPSB6dVicul"]#box[#"/"]]])
  block(par[#"Coelho, Robison [@robisoncoelho]. (2026, 25 de fevereiro). "#emph[#"116 pessoas enviadas de volta para suas cidades de origem"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DVLh9XZjsEH/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DVLh9XZjsEH"]#box[#"/"]]])
  block(par[#"Conselho Nacional dos Direitos Humanos. (2024). "#emph[#"Relatório da missão do CNDH a Santa Catarina para apurar violações aos direitos humanos da população em situação de rua no estado"]#"."])
  block(par[#"Constituição da República Federativa do Brasil (1988). "#link("https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/constituicao"]#box[#"/constituicao"]#box[#".htm"]]])
  block(par[#"Decreto nº 7.053, de 23 de dezembro de 2009 (2009). "#link("https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2009/decreto/d7053.htm")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".planalto"]#box[#".gov"]#box[#".br"]#box[#"/ccivil"]#box[#"_03"]#box[#"/"]#box[#"_ato2007"]#box[#"-2010"]#box[#"/2009"]#box[#"/decreto"]#box[#"/d7053"]#box[#".htm"]]])
  block(par[#"Dias, André Luiz Freitas, & Migliari, Wellington. (2022). "#emph[#"O que o CadÚnico pode nos dizer sobre o fenômeno da população em situação de rua no Município de São Paulo?"]#" Belo Horizonte: Marginália Editora."])
  block(par[#"Gardella, Édouard. (2016). A urgência como cronopolítica: O abrigo para pessoas em situação de rua. Em Taniele Rui, Mariana Martinez, & Gabriel Feltran (Orgs.), "#emph[#"Novas faces da vida nas ruas"]#" (pp. 249–305). São Carlos: EdUFSCar."])
  block(par[#"Harrits, Gitte Sommer, & Møller, Marie Østergaard. (2011). Categories and categorization: Towards a comprehensive sociological framework. "#emph[#"Distinktion: Journal of Social Theory"]#", "#emph[#"12"]#"(2), 229–247. "#link("https://doi.org/10.1080/1600910X.2011.579450")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".1080"]#box[#"/1600910X"]#box[#".2011"]#box[#".579450"]]])
  block(par[#"Jovem Pan News Litoral [@jpnewslitoral.sc]. (2025, 12 de dezembro). "#emph[#"O secretário de Assistência Social de Itajaí, Léo Severino, anunciou em primeira mão à Jovem Pan News Litoral a abertura"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reels/DSKvdHJEfWJ/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reels"]#box[#"/DSKvdHJEfWJ"]#box[#"/"]]])
  block(par[#"Jovem Pan News Litoral [@jpnewslitoral.sc]. (2026, 6 de janeiro). "#emph[#"Em entrevista à Jovem Pan News Litoral SC, o secretário municipal de Assistência Social de Itajaí, Léo Severino, falou sobre"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DTLO2iQGN7O/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DTLO2iQGN7O"]#box[#"/"]]])
  block(par[#"Lei Municipal nº 7.839, de 5 de novembro de 2025 (2025). "#link("https://leis.org/2v8ts")[#box[#"https:"]#box[#"//"]#box[#"leis"]#box[#".org"]#box[#"/2v8ts"]]])
  block(par[#"Lima, Luísa Filizzola Costa, & Assis, Marcos Arcanjo de. (2024). Burocratas de nível de rua e categorizações de pessoas em situação de rua. Em "#emph[#"Anais do 20º Seminário de Diamantina"]#". Belo Horizonte: Cedeplar/UFMG. "#link("https://diamantina.cedeplar.ufmg.br/portal/download/diamantina-2024/D20_97.pdf")[#box[#"https:"]#box[#"//"]#box[#"diamantina"]#box[#".cedeplar"]#box[#".ufmg"]#box[#".br"]#box[#"/portal"]#box[#"/download"]#box[#"/diamantina"]#box[#"-2024"]#box[#"/D20"]#box[#"_97"]#box[#".pdf"]]])
  block(par[#"Medeiros, Fernanda Cavalcanti de. (2020). "#emph[#"No fio da navalha: Entre a garantia de direitos e a higienização social nas políticas de atendimento à população em situação de rua"]#" [Tese de doutorado, Universidade Federal do Rio Grande do Norte]. "#link("https://repositorio.ufrn.br/items/20eb08e6-e817-4ca0-96e3-d26230506197")[#box[#"https:"]#box[#"//"]#box[#"repositorio"]#box[#".ufrn"]#box[#".br"]#box[#"/items"]#box[#"/20eb08e6"]#box[#"-e817"]#box[#"-4ca0"]#box[#"-96e3"]#box[#"-d26230506197"]]])
  block(par[#"Ministério do Desenvolvimento Social e Combate à Fome. (2014). "#emph[#"Tipificação nacional de serviços socioassistenciais"]#". "#link("https://www.mds.gov.br/webarquivos/publicacao/assistencia_social/Normativas/tipificacao.pdf")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".mds"]#box[#".gov"]#box[#".br"]#box[#"/webarquivos"]#box[#"/publicacao"]#box[#"/assistencia"]#box[#"_social"]#box[#"/Normativas"]#box[#"/tipificacao"]#box[#".pdf"]]])
  block(par[#"Ministério Público de Santa Catarina. (2024). "#emph[#"MPSC relata ao STF violência contra pessoas em situação de rua em Balneário Camboriú"]#". "#link("https://portal.mpsc.mp.br/noticias/mpsc-relata-ao-stf-violencia-contra-pessoas-em-situacao-de-rua-em-balneario-camboriu--")[#box[#"https:"]#box[#"//"]#box[#"portal"]#box[#".mpsc"]#box[#".mp"]#box[#".br"]#box[#"/noticias"]#box[#"/mpsc"]#box[#"-relata"]#box[#"-ao"]#box[#"-stf"]#box[#"-violencia"]#box[#"-contra"]#box[#"-pessoas"]#box[#"-em"]#box[#"-situacao"]#box[#"-de"]#box[#"-rua"]#box[#"-em"]#box[#"-balneario"]#box[#"-camboriu"]#box[#"-"]#box[#"-"]]])
  block(par[#"Ministério Público de Santa Catarina. (2025). "#emph[#"Levantamento sobre a rede de atenção às pessoas em situação de rua"]#"."])
  block(par[#"Ministério Público Federal, & Ministério Público do Trabalho. (2025). "#emph[#"Relatório da inspeção nacional em comunidades terapêuticas"]#". "#link("https://www.mpf.mp.br/o-mpf/unidades/pr-pfdc/noticias/relatorio-nacional-aponta-graves-violacoes-de-direitos-humanos-em-comunidades-terapeuticas/2o-relatorio-da-inspecao-nacional-em-comunidades-terapeuticas-pfdc-mpt-2025.pdf")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".mpf"]#box[#".mp"]#box[#".br"]#box[#"/o"]#box[#"-mpf"]#box[#"/unidades"]#box[#"/pr"]#box[#"-pfdc"]#box[#"/noticias"]#box[#"/relatorio"]#box[#"-nacional"]#box[#"-aponta"]#box[#"-graves"]#box[#"-violacoes"]#box[#"-de"]#box[#"-direitos"]#box[#"-humanos"]#box[#"-em"]#box[#"-comunidades"]#box[#"-terapeuticas"]#box[#"/2o"]#box[#"-relatorio"]#box[#"-da"]#box[#"-inspecao"]#box[#"-nacional"]#box[#"-em"]#box[#"-comunidades"]#box[#"-terapeuticas"]#box[#"-pfdc"]#box[#"-mpt"]#box[#"-2025"]#box[#".pdf"]]])
  block(par[#"Monzelli, Arthur Guilherme, Navarro, Érica Zavanella, & Cagnin, José Guilherme. (2023). População em situação de rua em meio à crise estrutural do capital. "#emph[#"Revista Katálysis"]#", "#emph[#"26"]#"(2), 202–211. "#link("https://doi.org/10.1590/1982-0259.2023.e91260")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".1590"]#box[#"/1982"]#box[#"-0259"]#box[#".2023"]#box[#".e91260"]]])
  block(par[#"Natalino, Marco. (2023). "#emph[#"Estimativa da população em situação de rua no Brasil (2012–2022)"]#" (Nota Técnica nº 103). Brasília: Instituto de Pesquisa Econômica Aplicada. "#link("https://doi.org/10.38116/ntdisoc103")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".38116"]#box[#"/ntdisoc103"]]])
  block(par[#"Oliveira, Luciano Márcio Freitas de. (2017). "#emph[#"O alcance da proteção social à população em situação de rua: A fuga do paradigma do direito"]#" [Tese de doutorado, Universidade Estadual de Londrina]. "#link("https://repositorio.uel.br/handle/123456789/16410")[#box[#"https:"]#box[#"//"]#box[#"repositorio"]#box[#".uel"]#box[#".br"]#box[#"/handle"]#box[#"/123456789"]#box[#"/16410"]]])
  block(par[#"Palhares, Tatiane Campelo da Silva. (2021). Direitos sociais e pessoas em situação de rua: Análise da (in)visibilidade de pessoas em situação de rua. "#emph[#"Revista de Direitos Sociais e Políticas Públicas"]#", "#emph[#"7"]#"(1), 102–119. "#link("https://doi.org/10.26668/IndexLawJournals/2525-9881/2021.v7i1.7868")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".26668"]#box[#"/IndexLawJournals"]#box[#"/2525"]#box[#"-9881"]#box[#"/2021"]#box[#".v7i1"]#box[#".7868"]]])
  block(par[#"Pavan, Juliana [@jupavan]. (2025a, 16 de fevereiro). "#emph[#"RESGATE A VIDA BC: Acolhendo quem precisa, oferecendo dignidade e oportunidades. AQUI NA RUA, NÃO!"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DGJlDYSxu4Y/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DGJlDYSxu4Y"]#box[#"/"]]])
  block(par[#"Pavan, Juliana [@jupavan]. (2025b, 12 de março). "#emph[#"Pessoas em situação de rua em Balneário Camboriú: Trecho da entrevista com o @linhapopular sobre o programa Resgate a Vida"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DHGYM2zu1X4/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DHGYM2zu1X4"]#box[#"/"]]])
  block(par[#"Pavan, Juliana [@jupavan]. (2025c, 4 de junho). "#emph[#"Segurança em pauta nesta quarta-feira"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DKf-2UUt-Qx/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DKf"]#box[#"-2UUt"]#box[#"-Qx"]#box[#"/"]]])
  block(par[#"Pavan, Juliana [@jupavan]. (2025d, 20 de junho). "#emph[#"Esmola Não Muda Vidas: Ligue 156 e resgate a vida em BC!"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DLIPt60xiPo/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DLIPt60xiPo"]#box[#"/"]]])
  block(par[#"Pavan, Juliana [@jupavan]. (2025e, 1 de outubro). "#emph[#"Aprovação da Lei da Internação Involuntária em Balneário Camboriú!"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DPST5fLjStp/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DPST5fLjStp"]#box[#"/"]]])
  block(par[#"Pavan, Leonel [@leonelpavan]. (2025a, 30 de maio). "#emph[#"Hoje durante as festividades de aniversário da nossa cidade me deparei com muitas pessoas em situação de rua, conversamos e"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DH13znbSovJ/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DH13znbSovJ"]#box[#"/"]]])
  block(par[#"Pavan, Leonel [@leonelpavan]. (2025b, 5 de agosto). "#emph[#"Espaço público é para todos. Ontem estive neste ponto de ônibus e pedi que os moradores em situação de rua"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DM_RN-eyIuK/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DM"]#box[#"_RN"]#box[#"-eyIuK"]#box[#"/"]]])
  block(par[#"Pavan, Leonel [@leonelpavan]. (2025c, 20 de outubro). "#emph[#"Hoje encaminhei um cidadão em situação de rua para a Casa Luz da Vida, aqui em Camboriú"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DQDJoHODFDu/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DQDJoHODFDu"]#box[#"/"]]])
  block(par[#"Pereira, Vinicius Tonollier, & Guareschi, Pedrinho Arcides. (2017). A psicologia no CRAS: Um estudo de representações sociais. "#emph[#"Psicologia & Sociedade"]#", "#emph[#"29"]#", Artigo e119584. "#link("https://doi.org/10.1590/1807-0310/2017v29119584")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".1590"]#box[#"/1807"]#box[#"-0310"]#box[#"/2017v29119584"]]])
  block(par[#"Pires, Roberto Rocha Coelho, & Lotta, Gabriela Spanghero. (2019). Burocracia de nível de rua e (re)produção de desigualdades sociais: Comparando perspectivas de análise. Em Roberto Rocha Coelho Pires (Org.), "#emph[#"Implementando desigualdades: Reprodução de desigualdades na implementação de políticas públicas"]#" (pp. 127–152). Rio de Janeiro: Instituto de Pesquisa Econômica Aplicada."])
  block(par[#"Redação BC Notícias. (2025, 15 de novembro). "#emph[#"Prefeitura de BC inicia internações involuntárias e interna dois homens em situação de rua"]#". BC Notícias. "#link("https://www.bcnoticias.com.br/prefeitura-de-bc-inicia-internacoes-involuntarias-e-interna-dois-homens-em-situacao-de-rua/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".bcnoticias"]#box[#".com"]#box[#".br"]#box[#"/prefeitura"]#box[#"-de"]#box[#"-bc"]#box[#"-inicia"]#box[#"-internacoes"]#box[#"-involuntarias"]#box[#"-e"]#box[#"-interna"]#box[#"-dois"]#box[#"-homens"]#box[#"-em"]#box[#"-situacao"]#box[#"-de"]#box[#"-rua"]#box[#"/"]]])
  block(par[#"Rybka, Livia Nemoto, Nascimento, Juliana Luporini do, & Guzzo, Raquel Souza Lobo. (2018). Os mortos e feridos na “guerra às drogas”: Uma crítica ao paradigma proibicionista. "#emph[#"Estudos de Psicologia (Campinas)"]#", "#emph[#"35"]#"(1), 99–109. "#link("https://doi.org/10.1590/1982-02752018000100010")[#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/10"]#box[#".1590"]#box[#"/1982"]#box[#"-02752018000100010"]]])
  block(par[#"Schuch, Patrice, & Gehlen, Ivaldo. (2012). A “situação de rua” para além de determinismos: Explorações conceituais. Em Aline Espindola Dornelles, Júlia Obst, & Marta Borba Silva (Orgs.), "#emph[#"A rua em movimento: Debates acerca da população adulta em situação de rua na cidade de Porto Alegre"]#" (pp. 11–25). Didática Editora do Brasil."])
  block(par[#"Secretaria de Estado do Desenvolvimento Social de Santa Catarina. (2019). "#emph[#"Levantamento sobre pessoas em situação de rua em Santa Catarina"]#". "#link("https://www.sas.sc.gov.br/images/Levantamento_Pessoa_com_Situa%C3%A7%C3%A3o_de_Rua.pdf")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".sas"]#box[#".sc"]#box[#".gov"]#box[#".br"]#box[#"/images"]#box[#"/Levantamento"]#box[#"_Pessoa"]#box[#"_com"]#box[#"_Situa"]#box[#"%C3"]#box[#"%A7"]#box[#"%C3"]#box[#"%A3o"]#box[#"_de"]#box[#"_Rua"]#box[#".pdf"]]])
  block(par[#"Silva, Maria Lucia Lopes da. (2009). "#emph[#"Trabalho e população em situação de rua no Brasil"]#". São Paulo: Cortez."])
  block(par[#"Souza, Tadeu de Paula, & Gomes, Carla Lopes Teixeira. (2019). Territórios em conflito e o medo das ruas: Crack, uma substância midiática. Em Maria Teresa Nobre, Ana Karenina Arraes Amorim, Fernanda Cavalcanti de Medeiros, & Anna Carolina Vidal Matos (Orgs.), "#emph[#"Vozes, imagens e resistências nas ruas: A vida pode mais!"]#" (pp. 237–271). Natal: EDUFRN."])
  block(par[#"Spink, Mary Jane Paris (Org.). (2013). "#emph[#"Práticas discursivas e produção de sentidos no cotidiano: Aproximações teóricas e metodológicas"]#". Rio de Janeiro: Centro Edelstein de Pesquisas Sociais."])
  block(par[#"Spink, Mary Jane Paris, & Medrado, Benedito. (2013). Produção de sentido no cotidiano: Uma abordagem teórico-metodológica para análise das práticas discursivas. Em Mary Jane Paris Spink (Org.), "#emph[#"Práticas discursivas e produção de sentidos no cotidiano: Aproximações teóricas e metodológicas"]#" (pp. 22–41). Rio de Janeiro: Centro Edelstein de Pesquisas Sociais."])
  block(par[#"Spink, Peter. (2013). Análise de documentos de domínio público. Em Mary Jane Paris Spink (Org.), "#emph[#"Práticas discursivas e produção de sentidos no cotidiano: Aproximações teóricas e metodológicas"]#" (pp. 100–126). Rio de Janeiro: Centro Edelstein de Pesquisas Sociais."])
  block(par[#"Ugá, Vivian Domínguez. (2004). A categoria “pobreza” nas formulações de política social do Banco Mundial. "#emph[#"Revista de Sociologia e Política"]#", (23), 55–62. "#link("https://www.scielo.br/j/rsocp/a/mmW4c4THp9XDfXjt9mxGSqM/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".scielo"]#box[#".br"]#box[#"/j"]#box[#"/rsocp"]#box[#"/a"]#box[#"/mmW4c4THp9XDfXjt9mxGSqM"]#box[#"/"]]])
  block(par[#"Xepa, Alexandre [@xepaitapema]. (2025, 10 de fevereiro). "#emph[#"Começamos a semana com ação! Nossa equipe da Abordagem Social está na orla nesta manhã para oferecer suporte a quem"]#" [Vídeo]. Instagram. "#link("https://www.instagram.com/reel/DF5ERRnRhZh/")[#box[#"https:"]#box[#"//"]#box[#"www"]#box[#".instagram"]#box[#".com"]#box[#"/reel"]#box[#"/DF5ERRnRhZh"]#box[#"/"]]])
}

