// O catálogo das fórmulas (R27a-1): tudo o que o Apud entende de LaTeX, numa lista só. Cada linha tem o comando, o nome em
// português e as palavras de busca. O leitor (ler.ts) só conhece o que está aqui, e a tela das equações (R27a-2) mostra
// esta mesma lista: um comando novo entra nos dois ao entrar aqui.
//
// Um comando que não está na lista não passa calado: a fórmula sai no PDF como o código, com aviso.

/**
 * O papel de um sinal na conta, que decide o espaço em volta dele, como no TeX: "letra" (nenhum), "grande" (∑, ∫), "conta"
 * (+, ×), "relacao" (=, <), "abre" e "fecha" (os parênteses), "pontuacao" (a vírgula) e "reticencias" (…).
 */
export type Papel = "letra" | "grande" | "conta" | "relacao" | "abre" | "fecha" | "pontuacao" | "reticencias";

/** Os alfabetos da matemática. "italico" é o de sempre (𝑥); "reto", o de unidades e nomes (eV). */
export type Alfabeto = "italico" | "reto" | "negrito" | "negritoItalico" | "caligrafica" | "dupla" | "gotica" | "semSerifa" | "maquina";

/** As bordas de uma matriz: os sinais que a abrem e fecham. */
export type Borda = readonly [abre: string, fecha: string];

/** O que o leitor faz com o comando. */
export type Efeito =
  | { faz: "sinal"; sinal: string; papel: Papel; /** O sinal grande com os limites em cima e embaixo, na linha própria (∑); sem isto, ao lado (∫). */ limites?: true }
  | { faz: "funcao"; nome: string; limites?: true }
  | { faz: "nomeDeFuncao" }
  | { faz: "fracao"; tamanho?: "grande" | "pequeno"; combinacao?: true }
  | { faz: "raiz" }
  | { faz: "acento"; sinal: string; largo?: true }
  | { faz: "traco"; onde: "cima" | "baixo" }
  | { faz: "chave"; onde: "cima" | "baixo"; sinal: string }
  | { faz: "seta"; sinal: string }
  | { faz: "empilhar"; onde: "cima" | "baixo" }
  | { faz: "linhasDoLimite" }
  | { faz: "alfabeto"; alfabeto: Alfabeto }
  /** A forma antiga (`{\bf F}`): vale até o fim do grupo. */
  | { faz: "alfabetoAteOFim"; alfabeto: Alfabeto }
  | { faz: "texto"; negrito?: true; italico?: true; letra?: "semSerifa" | "maquina"; reto?: true }
  | { faz: "riscar"; como: "sobe" | "desce" | "xis" }
  | { faz: "caixa" }
  | { faz: "esconder"; largura: boolean; altura: boolean }
  | { faz: "papel"; papel: Papel }
  | { faz: "ajustar" }
  | { faz: "tamanhoDoSinal"; em: number; lado: "abre" | "fecha" | "relacao" | "letra" }
  | { faz: "espaco"; em: number }
  | { faz: "espacoMedido" }
  | { faz: "tamanho"; como: "grande" | "linha" | "indice" | "indiceDoIndice" }
  | { faz: "limites"; sim: boolean }
  | { faz: "negar" }
  | { faz: "modulo"; comParenteses: boolean }
  | { faz: "semNumero" }
  | { faz: "ignorar" }
  /** `\begin{nome}`: a matriz com cada borda, o sistema, a tabela de colunas e a conta em várias linhas. */
  | { faz: "matriz"; borda: Borda; pequena?: true }
  | { faz: "tabela" }
  | { faz: "filete" }
  /** `\ce{…}`: a reação ou a substância (quimica.ts). */
  | { faz: "quimica" }
  /** `\qty`, `\num`, `\unit` e `\ang` (unidades.ts). */
  | { faz: "medida"; qual: "medida" | "numero" | "unidade" | "angulo" }
  | { faz: "casos"; lado: "abre" | "fecha"; grande?: true }
  | { faz: "contas"; alinhada: boolean };

export const GRUPOS_DO_CATALOGO = [
  "Frações, raízes e índices",
  "Somas, integrais e limites",
  "Parênteses",
  "Química e unidades",
  "Matrizes e contas em linhas",
  "Funções",
  "Letras",
  "Acentos, barras e setas",
  "Letras gregas",
  "Operações",
  "Relações",
  "Setas",
  "Conjuntos e lógica",
  "Outros sinais",
  "Espaços",
  "Ajustes",
] as const;
export type GrupoDoCatalogo = (typeof GRUPOS_DO_CATALOGO)[number];

export interface ItemDoCatalogo {
  /** Como se escreve: "\frac", "\begin{pmatrix}". */
  comando: string;
  nome: string;
  busca: readonly string[];
  grupo: GrupoDoCatalogo;
  /** O código inteiro, com o que falta preencher em `#?` (a tela o insere assim). Ausente: só o comando. */
  modelo?: string;
  efeito: Efeito;
}

const itens: ItemDoCatalogo[] = [];

/** Uma linha do catálogo: "comando", "nome", "palavras de busca separadas por vírgula", o efeito e o modelo. */
function por(grupo: GrupoDoCatalogo, linhas: readonly (readonly [comando: string, nome: string, busca: string, efeito: Efeito, modelo?: string])[]) {
  for (const [comando, nome, busca, efeito, modelo] of linhas)
    itens.push({ comando, nome, busca: busca ? busca.split(",").map((b) => b.trim()) : [], grupo, ...(modelo ? { modelo } : {}), efeito });
}

/** As linhas de sinais de um grupo: "comando", "sinal", "nome", "busca". */
function sinais(grupo: GrupoDoCatalogo, papel: Papel, linhas: readonly (readonly [comando: string, sinal: string, nome: string, busca?: string])[], resto: { limites?: true } = {}) {
  por(
    grupo,
    linhas.map(([comando, sinal, nome, busca]) => [comando, nome, busca ?? "", { faz: "sinal", sinal, papel, ...resto }] as const),
  );
}

const F = "Frações, raízes e índices";
por(F, [
  ["\\frac", "fração", "dividir, divisão, razão, sobre", { faz: "fracao" }, "\\frac{#?}{#?}"],
  ["\\dfrac", "fração grande", "dividir, divisão", { faz: "fracao", tamanho: "grande" }, "\\dfrac{#?}{#?}"],
  ["\\tfrac", "fração pequena", "dividir, divisão", { faz: "fracao", tamanho: "pequeno" }, "\\tfrac{#?}{#?}"],
  ["\\cfrac", "fração contínua", "dividir, divisão", { faz: "fracao", tamanho: "grande" }, "\\cfrac{#?}{#?}"],
  ["\\sqrt", "raiz quadrada", "raiz, raiz cúbica, radical, raiz enésima", { faz: "raiz" }, "\\sqrt{#?}"],
  ["\\binom", "combinação", "binomial, número binomial, coeficiente", { faz: "fracao", combinacao: true }, "\\binom{#?}{#?}"],
  ["\\dbinom", "combinação grande", "binomial", { faz: "fracao", combinacao: true, tamanho: "grande" }, "\\dbinom{#?}{#?}"],
  ["\\tbinom", "combinação pequena", "binomial", { faz: "fracao", combinacao: true, tamanho: "pequeno" }, "\\tbinom{#?}{#?}"],
]);

por("Química e unidades", [
  ["\\ce", "química", "reação, reação química, íon, molécula, substância, elemento, isótopo, carga, seta de reação, mhchem", { faz: "quimica" }, "\\ce{#?}"],
  ["\\qty", "número com unidade", "unidade, medida, metro, quilo, grandeza, segundo, siunitx", { faz: "medida", qual: "medida" }, "\\qty{#?}{#?}"],
  ["\\unit", "só a unidade", "unidade, medida, metro, quilo", { faz: "medida", qual: "unidade" }, "\\unit{#?}"],
  ["\\num", "número com potência de dez", "notação científica, incerteza, expoente, mais ou menos", { faz: "medida", qual: "numero" }, "\\num{#?}"],
  ["\\ang", "ângulo em graus", "graus, minutos, segundos, latitude, longitude", { faz: "medida", qual: "angulo" }, "\\ang{#?}"],
  ["\\SI", "número com unidade (nome antigo)", "unidade, medida", { faz: "medida", qual: "medida" }, "\\SI{#?}{#?}"],
  ["\\si", "só a unidade (nome antigo)", "unidade, medida", { faz: "medida", qual: "unidade" }, "\\si{#?}"],
]);

const S = "Somas, integrais e limites";
sinais(
  S,
  "grande",
  [
    ["\\sum", "∑", "soma", "somatório, somatória, sigma"],
    ["\\prod", "∏", "produtório", "produto, pi"],
    ["\\coprod", "∐", "coproduto"],
    ["\\bigcup", "⋃", "união de vários", "conjuntos"],
    ["\\bigcap", "⋂", "interseção de vários", "conjuntos"],
    ["\\bigsqcup", "⨆", "união disjunta de vários"],
    ["\\bigvee", "⋁", "ou de vários", "disjunção, supremo"],
    ["\\bigwedge", "⋀", "e de vários", "conjunção, ínfimo"],
    ["\\bigoplus", "⨁", "soma direta de vários"],
    ["\\bigotimes", "⨂", "produto tensorial de vários"],
    ["\\bigodot", "⨀", "ponto no círculo de vários"],
    ["\\biguplus", "⨄", "união com soma de vários"],
  ],
  { limites: true },
);
sinais(S, "grande", [
  ["\\int", "∫", "integral", "área, primitiva"],
  ["\\iint", "∬", "integral dupla", "superfície"],
  ["\\iiint", "∭", "integral tripla", "volume"],
  ["\\oint", "∮", "integral fechada", "circuito, circulação, linha"],
  ["\\oiint", "∯", "integral de superfície fechada", "fluxo, gauss"],
  ["\\oiiint", "∰", "integral de volume fechada"],
]);
por(S, [
  ["\\lim", "limite", "tende, lim", { faz: "funcao", nome: "lim", limites: true }, "\\lim_{#?}"],
  ["\\limsup", "limite superior", "lim sup", { faz: "funcao", nome: "lim sup", limites: true }],
  ["\\liminf", "limite inferior", "lim inf", { faz: "funcao", nome: "lim inf", limites: true }],
  ["\\substack", "várias linhas no limite", "empilhar, soma", { faz: "linhasDoLimite" }, "\\substack{#?\\\\#?}"],
  ["\\limits", "limites em cima e embaixo", "soma, integral", { faz: "limites", sim: true }],
  ["\\nolimits", "limites ao lado", "soma, integral", { faz: "limites", sim: false }],
]);
sinais(S, "letra", [
  ["\\partial", "∂", "derivada parcial", "del, parcial, derivar"],
  ["\\nabla", "∇", "nabla", "gradiente, divergente, rotacional, del"],
]);
sinais(S, "letra", [["\\infty", "∞", "infinito"]]);

const P = "Parênteses";
sinais(P, "abre", [
  ["\\{", "{", "chave que abre", "chaves, conjunto"],
  ["\\lbrace", "{", "chave que abre", "chaves, conjunto"],
  ["\\lbrack", "[", "colchete que abre", "colchetes"],
  ["\\langle", "⟨", "ângulo que abre", "bra, média, valor esperado, produto interno"],
  ["\\lfloor", "⌊", "piso que abre", "parte inteira, arredondar"],
  ["\\lceil", "⌈", "teto que abre", "arredondar"],
  ["\\lvert", "|", "módulo que abre", "valor absoluto, barra"],
  ["\\lVert", "‖", "norma que abre", "barra dupla"],
  ["\\lgroup", "⟮", "parêntese achatado que abre"],
]);
sinais(P, "fecha", [
  ["\\}", "}", "chave que fecha", "chaves, conjunto"],
  ["\\rbrace", "}", "chave que fecha", "chaves, conjunto"],
  ["\\rbrack", "]", "colchete que fecha", "colchetes"],
  ["\\rangle", "⟩", "ângulo que fecha", "ket, média, valor esperado, produto interno"],
  ["\\rfloor", "⌋", "piso que fecha", "parte inteira, arredondar"],
  ["\\rceil", "⌉", "teto que fecha", "arredondar"],
  ["\\rvert", "|", "módulo que fecha", "valor absoluto, barra"],
  ["\\rVert", "‖", "norma que fecha", "barra dupla"],
  ["\\rgroup", "⟯", "parêntese achatado que fecha"],
]);
sinais(P, "letra", [
  ["\\vert", "|", "barra", "módulo, valor absoluto"],
  ["\\|", "‖", "barra dupla", "norma"],
  ["\\Vert", "‖", "barra dupla", "norma"],
]);
por(P, [
  ["\\left", "parênteses que crescem", "tamanho, parêntese, colchete, módulo, ajustar", { faz: "ajustar" }, "\\left(#?\\right)"],
  ...(["", "l", "r", "m"] as const).flatMap((lado) =>
    (
      [
        ["\\big", 1.2, "um pouco maior"],
        ["\\Big", 1.8, "maior"],
        ["\\bigg", 2.4, "bem maior"],
        ["\\Bigg", 3, "o maior"],
      ] as const
    ).map(
      ([comando, em, nome]) =>
        [
          `${comando}${lado}`,
          `parêntese ${nome}${lado === "l" ? ", que abre" : lado === "r" ? ", que fecha" : lado === "m" ? ", no meio" : ""}`,
          "tamanho, parêntese, barra",
          { faz: "tamanhoDoSinal", em, lado: lado === "l" ? "abre" : lado === "r" ? "fecha" : lado === "m" ? "relacao" : "letra" },
        ] as const,
    ),
  ),
]);

const M = "Matrizes e contas em linhas";
const matriz = (nome: string) => `\\begin{${nome}}#?&#?\\\\#?&#?\\end{${nome}}`;
por(M, [
  ["\\begin{pmatrix}", "matriz entre parênteses", "matriz, vetor coluna", { faz: "matriz", borda: ["(", ")"] }, matriz("pmatrix")],
  ["\\begin{bmatrix}", "matriz entre colchetes", "matriz, vetor coluna", { faz: "matriz", borda: ["[", "]"] }, matriz("bmatrix")],
  ["\\begin{vmatrix}", "determinante", "matriz, barras", { faz: "matriz", borda: ["|", "|"] }, matriz("vmatrix")],
  ["\\begin{Vmatrix}", "matriz entre barras duplas", "matriz, norma", { faz: "matriz", borda: ["‖", "‖"] }, matriz("Vmatrix")],
  ["\\begin{Bmatrix}", "matriz entre chaves", "matriz", { faz: "matriz", borda: ["{", "}"] }, matriz("Bmatrix")],
  ["\\begin{matrix}", "matriz sem borda", "matriz", { faz: "matriz", borda: ["", ""] }, matriz("matrix")],
  ["\\begin{smallmatrix}", "matriz pequena", "matriz, na frase", { faz: "matriz", borda: ["", ""], pequena: true }, matriz("smallmatrix")],
  ["\\begin{array}", "colunas à escolha", "matriz aumentada, tabela", { faz: "tabela" }, "\\begin{array}{cc|c}#?&#?&#?\\\\#?&#?&#?\\end{array}"],
  ["\\hline", "filete entre duas linhas", "matriz, tabela, traço", { faz: "filete" }],
  ["\\begin{cases}", "sistema ou função por partes", "chave, casos, equações, se", { faz: "casos", lado: "abre" }, "\\begin{cases}#?&#?\\\\#?&#?\\end{cases}"],
  ["\\begin{dcases}", "sistema ou função por partes, com frações grandes", "chave, casos", { faz: "casos", lado: "abre", grande: true }, "\\begin{dcases}#?&#?\\\\#?&#?\\end{dcases}"],
  ["\\begin{rcases}", "chave à direita de várias linhas", "casos", { faz: "casos", lado: "fecha" }, "\\begin{rcases}#?\\\\#?\\end{rcases}"],
  ["\\begin{aligned}", "conta em várias linhas", "alinhar, igual, passos, desenvolvimento", { faz: "contas", alinhada: true }, "\\begin{aligned}#?&=#?\\\\&=#?\\end{aligned}"],
  ["\\begin{gathered}", "várias linhas no centro", "centralizar", { faz: "contas", alinhada: false }, "\\begin{gathered}#?\\\\#?\\end{gathered}"],
  // Os nomes que quem vem do LaTeX escreve em volta da equação inteira.
  ...(["align", "align*", "split", "eqnarray", "eqnarray*", "alignat", "alignat*", "alignedat", "flalign", "flalign*"] as const).map(
    (n) => [`\\begin{${n}}`, "conta em várias linhas", "alinhar", { faz: "contas", alinhada: true }, `\\begin{${n}}${n.includes("at") ? "{1}" : ""}#?&=#?\\\\&=#?\\end{${n}}`] as const,
  ),
  ...(["gather", "gather*", "equation", "equation*", "displaymath", "multline", "multline*"] as const).map(
    (n) => [`\\begin{${n}}`, "várias linhas no centro", "centralizar", { faz: "contas", alinhada: false }, `\\begin{${n}}#?\\\\#?\\end{${n}}`] as const,
  ),
]);

const funcoes = (linhas: readonly (readonly [comando: string, nome: string, busca?: string])[], limites?: true) =>
  por(
    "Funções",
    linhas.map(([comando, nome, busca]) => [comando, nome, busca ?? "", { faz: "funcao", nome: comando.slice(1), ...(limites ? { limites } : {}) }] as const),
  );
por("Funções", [
  ["\\operatorname", "função com o nome que você escrever", "sen, tg, cotg, arcsen, senh, nome", { faz: "nomeDeFuncao" }, "\\operatorname{#?}"],
]);
funcoes([
  ["\\sin", "seno, em inglês", "sen, trigonometria"],
  ["\\cos", "cosseno", "trigonometria"],
  ["\\tan", "tangente, em inglês", "tg, trigonometria"],
  ["\\cot", "cotangente, em inglês", "cotg, trigonometria"],
  ["\\sec", "secante", "trigonometria"],
  ["\\csc", "cossecante", "cossec, trigonometria"],
  ["\\arcsin", "arco seno, em inglês", "arcsen"],
  ["\\arccos", "arco cosseno"],
  ["\\arctan", "arco tangente, em inglês", "arctg"],
  ["\\sinh", "seno hiperbólico, em inglês", "senh"],
  ["\\cosh", "cosseno hiperbólico"],
  ["\\tanh", "tangente hiperbólica, em inglês", "tgh"],
  ["\\coth", "cotangente hiperbólica", "cotgh"],
  ["\\log", "logaritmo", "log"],
  ["\\ln", "logaritmo natural", "neperiano, ln"],
  ["\\lg", "logaritmo na base 10 ou 2", "log"],
  ["\\exp", "exponencial", "e"],
  ["\\arg", "argumento", "complexo, ângulo"],
  ["\\deg", "grau de um polinômio"],
  ["\\dim", "dimensão"],
  ["\\hom", "homomorfismos"],
  ["\\ker", "núcleo", "kernel"],
]);
funcoes(
  [
    ["\\max", "máximo"],
    ["\\min", "mínimo"],
    ["\\sup", "supremo"],
    ["\\inf", "ínfimo"],
    ["\\det", "determinante"],
    ["\\gcd", "máximo divisor comum", "mdc"],
    ["\\Pr", "probabilidade"],
  ],
  true,
);
por("Funções", [
  ["\\bmod", "resto da divisão, entre dois números", "módulo, mod", { faz: "sinal", sinal: "mod", papel: "conta" }],
  ["\\pmod", "congruência módulo n", "mod, resto", { faz: "modulo", comParenteses: true }, "\\pmod{#?}"],
  ["\\mod", "congruência módulo n, sem parênteses", "mod, resto", { faz: "modulo", comParenteses: false }, "\\mod{#?}"],
]);

const L = "Letras";
const alfabeto = (a: Alfabeto): Efeito => ({ faz: "alfabeto", alfabeto: a });
por(L, [
  ["\\text", "texto", "palavra, frase, se, escrever", { faz: "texto" }, "\\text{#?}"],
  ["\\textrm", "texto reto", "palavra", { faz: "texto", reto: true }, "\\textrm{#?}"],
  ["\\textnormal", "texto comum", "palavra", { faz: "texto", reto: true }, "\\textnormal{#?}"],
  ["\\mbox", "texto numa caixa", "palavra", { faz: "texto" }, "\\mbox{#?}"],
  ["\\textit", "texto em itálico", "palavra", { faz: "texto", italico: true }, "\\textit{#?}"],
  ["\\textbf", "texto em negrito", "vetor, palavra", { faz: "texto", negrito: true }, "\\textbf{#?}"],
  ["\\textsf", "texto sem serifa", "palavra", { faz: "texto", letra: "semSerifa" }, "\\textsf{#?}"],
  ["\\texttt", "texto de largura fixa", "palavra, código", { faz: "texto", letra: "maquina" }, "\\texttt{#?}"],
  ["\\mathrm", "letra reta", "unidade, metro, segundo, eV, nome", alfabeto("reto"), "\\mathrm{#?}"],
  ["\\mathbf", "negrito", "vetor, matriz", alfabeto("negrito"), "\\mathbf{#?}"],
  ["\\boldsymbol", "negrito inclinado, também nas letras gregas", "vetor, matriz, grego", alfabeto("negritoItalico"), "\\boldsymbol{#?}"],
  ["\\bm", "negrito inclinado, também nas letras gregas", "vetor, matriz, grego", alfabeto("negritoItalico"), "\\bm{#?}"],
  ["\\mathit", "itálico", "", alfabeto("italico"), "\\mathit{#?}"],
  ["\\mathnormal", "letra de sempre", "", alfabeto("italico"), "\\mathnormal{#?}"],
  ["\\mathcal", "caligráfica", "laplace, hamiltoniano, lagrangiana, conjunto", alfabeto("caligrafica"), "\\mathcal{#?}"],
  ["\\mathscr", "manuscrita", "caligráfica, laplace", alfabeto("caligrafica"), "\\mathscr{#?}"],
  ["\\mathbb", "dupla", "reais, naturais, inteiros, racionais, complexos, conjunto, R, N, Z, Q, C", alfabeto("dupla"), "\\mathbb{#?}"],
  ["\\mathds", "dupla", "reais, naturais, inteiros, conjunto, indicadora", alfabeto("dupla"), "\\mathds{#?}"],
  ["\\mathfrak", "gótica", "fraktur, álgebra de lie", alfabeto("gotica"), "\\mathfrak{#?}"],
  ["\\mathsf", "sem serifa", "tensor", alfabeto("semSerifa"), "\\mathsf{#?}"],
  ["\\mathtt", "largura fixa", "código, máquina de escrever", alfabeto("maquina"), "\\mathtt{#?}"],
  ["\\rm", "letra reta, até o fim do grupo", "forma antiga, unidade", { faz: "alfabetoAteOFim", alfabeto: "reto" }],
  ["\\bf", "negrito, até o fim do grupo", "forma antiga, vetor", { faz: "alfabetoAteOFim", alfabeto: "negrito" }],
  ["\\it", "itálico, até o fim do grupo", "forma antiga", { faz: "alfabetoAteOFim", alfabeto: "italico" }],
  ["\\cal", "caligráfica, até o fim do grupo", "forma antiga", { faz: "alfabetoAteOFim", alfabeto: "caligrafica" }],
]);

const A = "Acentos, barras e setas";
const acento = (sinal: string, largo?: true): Efeito => ({ faz: "acento", sinal, ...(largo ? { largo } : {}) });
por(A, [
  ["\\vec", "vetor, seta em cima", "seta", acento("\u20d7"), "\\vec{#?}"],
  ["\\bar", "barra em cima", "média, conjugado", acento("\u0304"), "\\bar{#?}"],
  ["\\hat", "chapéu", "circunflexo, operador, estimador, versor", acento("\u0302"), "\\hat{#?}"],
  ["\\dot", "ponto em cima", "derivada no tempo, velocidade", acento("\u0307"), "\\dot{#?}"],
  ["\\ddot", "dois pontos em cima", "segunda derivada no tempo, aceleração, trema", acento("\u0308"), "\\ddot{#?}"],
  ["\\dddot", "três pontos em cima", "terceira derivada no tempo", acento("\u20db"), "\\dddot{#?}"],
  ["\\tilde", "til", "", acento("\u0303"), "\\tilde{#?}"],
  ["\\check", "chapéu virado", "caron", acento("\u030c"), "\\check{#?}"],
  ["\\breve", "bráquia", "breve", acento("\u0306"), "\\breve{#?}"],
  ["\\acute", "acento agudo", "", acento("\u0301"), "\\acute{#?}"],
  ["\\grave", "acento grave", "crase", acento("\u0300"), "\\grave{#?}"],
  ["\\mathring", "bolinha em cima", "anel, angstrom", acento("\u030a"), "\\mathring{#?}"],
  ["\\widehat", "chapéu largo", "circunflexo, transformada, fourier, ângulo", acento("\u0302", true), "\\widehat{#?}"],
  ["\\widetilde", "til largo", "transformada", acento("\u0303", true), "\\widetilde{#?}"],
  ["\\overline", "barra larga em cima", "segmento, média, conjugado, complementar", { faz: "traco", onde: "cima" }, "\\overline{#?}"],
  ["\\underline", "barra embaixo", "sublinhar", { faz: "traco", onde: "baixo" }, "\\underline{#?}"],
  ["\\overrightarrow", "seta larga em cima", "vetor, semirreta", acento("\u2192", true), "\\overrightarrow{#?}"],
  ["\\overleftarrow", "seta larga em cima, para a esquerda", "", acento("\u2190", true), "\\overleftarrow{#?}"],
  ["\\overleftrightarrow", "seta larga em cima, dos dois lados", "reta", acento("\u2194", true), "\\overleftrightarrow{#?}"],
  ["\\overbrace", "chave em cima", "total, agrupar", { faz: "chave", onde: "cima", sinal: "⏞" }, "\\overbrace{#?}^{#?}"],
  ["\\underbrace", "chave embaixo", "total, agrupar", { faz: "chave", onde: "baixo", sinal: "⏟" }, "\\underbrace{#?}_{#?}"],
  ["\\overbracket", "colchete em cima", "agrupar", { faz: "chave", onde: "cima", sinal: "⎴" }, "\\overbracket{#?}^{#?}"],
  ["\\underbracket", "colchete embaixo", "agrupar", { faz: "chave", onde: "baixo", sinal: "⎵" }, "\\underbracket{#?}_{#?}"],
  ["\\overset", "escrever em cima de um sinal", "por definição, sobre, acima", { faz: "empilhar", onde: "cima" }, "\\overset{#?}{#?}"],
  ["\\underset", "escrever embaixo de um sinal", "sob, abaixo", { faz: "empilhar", onde: "baixo" }, "\\underset{#?}{#?}"],
  ["\\stackrel", "escrever em cima de uma relação", "por definição", { faz: "empilhar", onde: "cima" }, "\\stackrel{#?}{#?}"],
  ["\\cancel", "riscar", "cortar, cancelar, simplificar", { faz: "riscar", como: "sobe" }, "\\cancel{#?}"],
  ["\\bcancel", "riscar para o outro lado", "cortar, cancelar", { faz: "riscar", como: "desce" }, "\\bcancel{#?}"],
  ["\\xcancel", "riscar com um xis", "cortar, cancelar", { faz: "riscar", como: "xis" }, "\\xcancel{#?}"],
  ["\\boxed", "moldura", "resultado, caixa, destacar", { faz: "caixa" }, "\\boxed{#?}"],
]);

sinais("Letras gregas", "letra", [
  ["\\alpha", "α", "alfa"],
  ["\\beta", "β", "beta"],
  ["\\gamma", "γ", "gama"],
  ["\\delta", "δ", "delta"],
  ["\\epsilon", "ϵ", "épsilon"],
  ["\\varepsilon", "ε", "épsilon aberto", "épsilon"],
  ["\\zeta", "ζ", "zeta"],
  ["\\eta", "η", "eta"],
  ["\\theta", "θ", "teta", "ângulo"],
  ["\\vartheta", "ϑ", "teta aberto", "teta"],
  ["\\iota", "ι", "iota"],
  ["\\kappa", "κ", "capa"],
  ["\\varkappa", "ϰ", "capa curvo", "capa"],
  ["\\lambda", "λ", "lambda", "comprimento de onda, autovalor"],
  ["\\mu", "μ", "mi", "média, mu, micro"],
  ["\\nu", "ν", "ni", "nu, frequência"],
  ["\\xi", "ξ", "csi", "xi"],
  ["\\omicron", "ο", "ômicron"],
  ["\\pi", "π", "pi", "3,14"],
  ["\\varpi", "ϖ", "pi curvo", "pi"],
  ["\\rho", "ρ", "rô", "ro, densidade, correlação"],
  ["\\varrho", "ϱ", "rô curvo", "ro"],
  ["\\sigma", "σ", "sigma", "desvio padrão"],
  ["\\varsigma", "ς", "sigma final", "sigma"],
  ["\\tau", "τ", "tau", "torque"],
  ["\\upsilon", "υ", "ípsilon"],
  ["\\phi", "ϕ", "fi", "phi, fase"],
  ["\\varphi", "φ", "fi curvo", "phi, fase, fi"],
  ["\\chi", "χ", "qui", "qui-quadrado"],
  ["\\psi", "ψ", "psi", "função de onda"],
  ["\\omega", "ω", "ômega", "frequência angular"],
  ["\\Alpha", "Α", "alfa maiúsculo"],
  ["\\Beta", "Β", "beta maiúsculo"],
  ["\\Gamma", "Γ", "gama maiúsculo", "função gama"],
  ["\\Delta", "Δ", "delta maiúsculo", "variação, diferença, bhaskara"],
  ["\\Epsilon", "Ε", "épsilon maiúsculo"],
  ["\\Zeta", "Ζ", "zeta maiúsculo"],
  ["\\Eta", "Η", "eta maiúsculo"],
  ["\\Theta", "Θ", "teta maiúsculo"],
  ["\\Iota", "Ι", "iota maiúsculo"],
  ["\\Kappa", "Κ", "capa maiúsculo"],
  ["\\Lambda", "Λ", "lambda maiúsculo"],
  ["\\Mu", "Μ", "mi maiúsculo"],
  ["\\Nu", "Ν", "ni maiúsculo"],
  ["\\Xi", "Ξ", "csi maiúsculo"],
  ["\\Omicron", "Ο", "ômicron maiúsculo"],
  ["\\Pi", "Π", "pi maiúsculo"],
  ["\\Rho", "Ρ", "rô maiúsculo"],
  ["\\Sigma", "Σ", "sigma maiúsculo"],
  ["\\Tau", "Τ", "tau maiúsculo"],
  ["\\Upsilon", "Υ", "ípsilon maiúsculo"],
  ["\\Phi", "Φ", "fi maiúsculo", "fluxo"],
  ["\\Chi", "Χ", "qui maiúsculo"],
  ["\\Psi", "Ψ", "psi maiúsculo", "função de onda"],
  ["\\Omega", "Ω", "ômega maiúsculo", "ohm, espaço amostral"],
]);

sinais("Operações", "conta", [
  ["\\pm", "±", "mais ou menos"],
  ["\\mp", "∓", "menos ou mais"],
  ["\\times", "×", "vezes", "multiplicar, produto vetorial, xis"],
  ["\\cdot", "⋅", "ponto de multiplicar", "vezes, produto escalar"],
  ["\\div", "÷", "dividido por", "divisão"],
  ["\\ast", "∗", "asterisco", "convolução"],
  ["\\star", "⋆", "estrela"],
  ["\\circ", "∘", "composição", "bolinha, grau, função composta"],
  ["\\bullet", "•", "ponto cheio", "bola"],
  ["\\oplus", "⊕", "soma no círculo", "soma direta, ou exclusivo"],
  ["\\ominus", "⊖", "menos no círculo"],
  ["\\otimes", "⊗", "vezes no círculo", "produto tensorial"],
  ["\\oslash", "⊘", "divisão no círculo"],
  ["\\odot", "⊙", "ponto no círculo", "sol"],
  ["\\wedge", "∧", "e lógico", "conjunção, produto exterior, cunha"],
  ["\\land", "∧", "e lógico", "conjunção"],
  ["\\vee", "∨", "ou lógico", "disjunção"],
  ["\\lor", "∨", "ou lógico", "disjunção"],
  ["\\cap", "∩", "interseção", "conjuntos"],
  ["\\cup", "∪", "união", "conjuntos"],
  ["\\sqcap", "⊓", "interseção quadrada", "ínfimo"],
  ["\\sqcup", "⊔", "união quadrada", "supremo"],
  ["\\uplus", "⊎", "união com soma"],
  ["\\setminus", "∖", "diferença de conjuntos", "menos, complementar"],
  ["\\smallsetminus", "∖", "diferença de conjuntos", "menos"],
  ["\\dagger", "†", "adaga", "adjunto, operador de criação"],
  ["\\ddagger", "‡", "adaga dupla"],
  ["\\amalg", "⨿", "coproduto"],
  ["\\wr", "≀", "produto entrelaçado"],
  ["\\diamond", "⋄", "losango"],
  ["\\triangleleft", "◃", "triângulo para a esquerda", "subgrupo normal"],
  ["\\triangleright", "▹", "triângulo para a direita"],
  ["\\ltimes", "⋉", "produto semidireto à esquerda"],
  ["\\rtimes", "⋊", "produto semidireto à direita"],
]);

sinais("Relações", "relacao", [
  ["\\neq", "≠", "diferente", "não é igual"],
  ["\\ne", "≠", "diferente", "não é igual"],
  ["\\lt", "<", "menor que"],
  ["\\gt", ">", "maior que"],
  ["\\leq", "≤", "menor ou igual"],
  ["\\le", "≤", "menor ou igual"],
  ["\\geq", "≥", "maior ou igual"],
  ["\\ge", "≥", "maior ou igual"],
  ["\\leqslant", "⩽", "menor ou igual, com o traço inclinado"],
  ["\\geqslant", "⩾", "maior ou igual, com o traço inclinado"],
  ["\\leqq", "≦", "menor ou igual, com dois traços"],
  ["\\geqq", "≧", "maior ou igual, com dois traços"],
  ["\\ll", "≪", "muito menor que"],
  ["\\gg", "≫", "muito maior que"],
  ["\\lll", "⋘", "muito, muito menor que"],
  ["\\ggg", "⋙", "muito, muito maior que"],
  ["\\approx", "≈", "aproximadamente igual", "quase igual, cerca de"],
  ["\\approxeq", "≊", "aproximadamente igual, com traço"],
  ["\\simeq", "≃", "assintoticamente igual", "aproximadamente"],
  ["\\sim", "∼", "da ordem de", "til, segue a distribuição, semelhante, proporcional"],
  ["\\cong", "≅", "congruente", "isomorfo"],
  ["\\equiv", "≡", "idêntico", "equivalente, congruência, definição"],
  ["\\propto", "∝", "proporcional"],
  ["\\varpropto", "∝", "proporcional"],
  ["\\doteq", "≐", "igual com ponto", "definição"],
  ["\\coloneqq", "≔", "é definido como", "dois pontos e igual, definição"],
  ["\\coloneq", "≔", "é definido como", "definição"],
  ["\\eqqcolon", "≕", "define", "definição"],
  ["\\trianglelefteq", "⊴", "subgrupo normal, ou igual", "triângulo"],
  ["\\trianglerighteq", "⊵", "contém como subgrupo normal, ou igual", "triângulo"],
  ["\\ntriangleleft", "⋪", "não é subgrupo normal", "triângulo"],
  ["\\triangleq", "≜", "igual por definição", "delta"],
  ["\\asymp", "≍", "da mesma ordem"],
  ["\\prec", "≺", "precede"],
  ["\\succ", "≻", "sucede"],
  ["\\preceq", "⪯", "precede ou é igual"],
  ["\\succeq", "⪰", "sucede ou é igual"],
  ["\\lesssim", "≲", "menor ou da ordem de"],
  ["\\gtrsim", "≳", "maior ou da ordem de"],
  ["\\mid", "|", "tal que", "divide, dado que, condicional, barra"],
  ["\\nmid", "∤", "não divide"],
  ["\\parallel", "∥", "paralelo"],
  ["\\nparallel", "∦", "não paralelo"],
  ["\\perp", "⟂", "perpendicular", "ortogonal"],
  ["\\models", "⊨", "satisfaz", "modelo"],
  ["\\vdash", "⊢", "deduz"],
  ["\\dashv", "⊣", "adjunto à esquerda"],
  ["\\nless", "≮", "não é menor que"],
  ["\\ngtr", "≯", "não é maior que"],
  ["\\nleq", "≰", "não é menor nem igual"],
  ["\\ngeq", "≱", "não é maior nem igual"],
  ["\\nsim", "≁", "não é semelhante"],
  ["\\ncong", "≇", "não é congruente"],
  ["\\bowtie", "⋈", "junção", "gravata"],
]);
sinais("Relações", "pontuacao", [["\\colon", ":", "dois pontos, sem espaço antes", "função, de"]]);

sinais("Setas", "relacao", [
  ["\\to", "→", "tende a", "seta, função, para, limite"],
  ["\\rightarrow", "→", "seta para a direita", "tende a"],
  ["\\leftarrow", "←", "seta para a esquerda"],
  ["\\gets", "←", "recebe", "seta para a esquerda, atribuição"],
  ["\\leftrightarrow", "↔", "seta dos dois lados"],
  ["\\Rightarrow", "⇒", "implica", "seta dupla, então"],
  ["\\Leftarrow", "⇐", "é implicado por", "seta dupla"],
  ["\\Leftrightarrow", "⇔", "equivale a", "se e somente se, seta dupla"],
  ["\\implies", "⟹", "implica", "então"],
  ["\\impliedby", "⟸", "é implicado por"],
  ["\\iff", "⟺", "se e somente se", "equivale"],
  ["\\longrightarrow", "⟶", "seta longa para a direita", "reação"],
  ["\\longleftarrow", "⟵", "seta longa para a esquerda"],
  ["\\longleftrightarrow", "⟷", "seta longa dos dois lados"],
  ["\\Longrightarrow", "⟹", "implica, com seta longa"],
  ["\\Longleftarrow", "⟸", "é implicado por, com seta longa"],
  ["\\Longleftrightarrow", "⟺", "equivale a, com seta longa"],
  ["\\mapsto", "↦", "leva em", "função, associa"],
  ["\\longmapsto", "⟼", "leva em, com seta longa", "função"],
  ["\\uparrow", "↑", "seta para cima", "spin, gás"],
  ["\\downarrow", "↓", "seta para baixo", "spin, precipitado"],
  ["\\updownarrow", "↕", "seta para cima e para baixo"],
  ["\\Uparrow", "⇑", "seta dupla para cima"],
  ["\\Downarrow", "⇓", "seta dupla para baixo"],
  ["\\Updownarrow", "⇕", "seta dupla para cima e para baixo"],
  ["\\nearrow", "↗", "seta para o nordeste", "cresce"],
  ["\\searrow", "↘", "seta para o sudeste", "decresce"],
  ["\\swarrow", "↙", "seta para o sudoeste"],
  ["\\nwarrow", "↖", "seta para o noroeste"],
  ["\\hookrightarrow", "↪", "inclusão", "seta com gancho"],
  ["\\hookleftarrow", "↩", "seta com gancho para a esquerda"],
  ["\\twoheadrightarrow", "↠", "sobrejetora", "seta de duas pontas"],
  ["\\rightharpoonup", "⇀", "meia seta para a direita, em cima"],
  ["\\rightharpoondown", "⇁", "meia seta para a direita, embaixo"],
  ["\\leftharpoonup", "↼", "meia seta para a esquerda, em cima"],
  ["\\leftharpoondown", "↽", "meia seta para a esquerda, embaixo"],
  ["\\rightleftharpoons", "⇌", "equilíbrio químico", "reação reversível"],
  ["\\leftrightharpoons", "⇋", "equilíbrio químico, invertido"],
  ["\\rightleftarrows", "⇄", "setas para os dois lados", "reação reversível"],
  ["\\nrightarrow", "↛", "não tende a", "seta cortada"],
  ["\\nRightarrow", "⇏", "não implica"],
  ["\\nLeftrightarrow", "⇎", "não equivale a"],
  ["\\rightsquigarrow", "⇝", "seta ondulada"],
]);
const seta = (sinal: string): Efeito => ({ faz: "seta", sinal });
por("Setas", [
  ["\\xrightarrow", "seta com texto", "reação, condição, limite", seta("→"), "\\xrightarrow[#?]{#?}"],
  ["\\xleftarrow", "seta com texto, para a esquerda", "reação", seta("←"), "\\xleftarrow[#?]{#?}"],
  ["\\xleftrightarrow", "seta com texto, dos dois lados", "", seta("↔"), "\\xleftrightarrow[#?]{#?}"],
  ["\\xRightarrow", "seta dupla com texto", "implica", seta("⇒"), "\\xRightarrow[#?]{#?}"],
  ["\\xLeftarrow", "seta dupla com texto, para a esquerda", "", seta("⇐"), "\\xLeftarrow[#?]{#?}"],
  ["\\xLeftrightarrow", "seta dupla com texto, dos dois lados", "equivale", seta("⇔"), "\\xLeftrightarrow[#?]{#?}"],
  ["\\xmapsto", "leva em, com texto", "função", seta("↦"), "\\xmapsto[#?]{#?}"],
  ["\\xrightleftharpoons", "equilíbrio com texto", "reação reversível, química", seta("⇌"), "\\xrightleftharpoons[#?]{#?}"],
]);

const C = "Conjuntos e lógica";
sinais(C, "relacao", [
  ["\\in", "∈", "pertence", "elemento de"],
  ["\\notin", "∉", "não pertence"],
  ["\\ni", "∋", "contém o elemento"],
  ["\\subset", "⊂", "está contido", "subconjunto"],
  ["\\supset", "⊃", "contém"],
  ["\\subseteq", "⊆", "está contido ou é igual", "subconjunto"],
  ["\\supseteq", "⊇", "contém ou é igual"],
  ["\\subsetneq", "⊊", "está contido e é diferente", "subconjunto próprio"],
  ["\\supsetneq", "⊋", "contém e é diferente"],
  ["\\nsubseteq", "⊈", "não está contido"],
  ["\\nsupseteq", "⊉", "não contém"],
  ["\\sqsubseteq", "⊑", "está contido ou é igual, quadrado"],
  ["\\sqsupseteq", "⊒", "contém ou é igual, quadrado"],
  ["\\therefore", "∴", "portanto", "logo"],
  ["\\because", "∵", "porque", "pois"],
]);
sinais(C, "letra", [
  ["\\emptyset", "∅", "conjunto vazio"],
  ["\\varnothing", "∅", "conjunto vazio"],
  ["\\forall", "∀", "para todo", "qualquer que seja"],
  ["\\exists", "∃", "existe"],
  ["\\nexists", "∄", "não existe"],
  ["\\neg", "¬", "não", "negação"],
  ["\\lnot", "¬", "não", "negação"],
  ["\\top", "⊤", "verdadeiro", "transposta"],
  ["\\bot", "⊥", "falso", "ortogonal"],
  ["\\complement", "∁", "complementar"],
]);

const O = "Outros sinais";
sinais(O, "letra", [
  ["\\hbar", "ℏ", "h cortado", "planck, constante"],
  ["\\hslash", "ℏ", "h cortado", "planck"],
  ["\\ell", "ℓ", "l manuscrito", "comprimento, litro"],
  ["\\Re", "ℜ", "parte real", "complexo"],
  ["\\Im", "ℑ", "parte imaginária", "complexo"],
  ["\\wp", "℘", "p de weierstrass"],
  ["\\aleph", "ℵ", "alef", "cardinal"],
  ["\\beth", "ℶ", "bet", "cardinal"],
  ["\\imath", "ı", "i sem pingo"],
  ["\\jmath", "ȷ", "j sem pingo"],
  ["\\prime", "′", "linha", "derivada, minuto"],
  ["\\backprime", "‵", "linha ao contrário"],
  ["\\degree", "°", "grau", "ângulo, temperatura, celsius"],
  ["\\angle", "∠", "ângulo"],
  ["\\measuredangle", "∡", "ângulo medido"],
  ["\\triangle", "△", "triângulo"],
  ["\\square", "□", "quadrado", "fim da demonstração, dalembertiano"],
  ["\\Box", "□", "quadrado", "dalembertiano"],
  ["\\blacksquare", "■", "quadrado cheio", "fim da demonstração, cqd"],
  ["\\bigtriangleup", "△", "triângulo"],
  ["\\lozenge", "◊", "losango"],
  ["\\bigstar", "★", "estrela cheia"],
  ["\\checkmark", "✓", "certo"],
  ["\\clubsuit", "♣", "paus"],
  ["\\diamondsuit", "♢", "ouros"],
  ["\\heartsuit", "♡", "copas"],
  ["\\spadesuit", "♠", "espadas"],
  ["\\backslash", "\\", "barra invertida"],
  ["\\%", "%", "por cento", "porcentagem"],
  ["\\#", "#", "cerquilha", "número de, jogo da velha"],
  ["\\$", "$", "cifrão", "dinheiro"],
  ["\\&", "&", "e comercial"],
  ["\\_", "_", "traço baixo", "sublinhado"],
  ["\\S", "§", "parágrafo", "seção"],
  ["\\pounds", "£", "libra"],
]);
sinais(O, "reticencias", [
  ["\\dots", "…", "reticências", "três pontos"],
  ["\\ldots", "…", "reticências embaixo", "três pontos"],
  ["\\hdots", "…", "reticências embaixo", "três pontos"],
  ["\\dotsc", "…", "reticências entre vírgulas", "três pontos"],
  ["\\dotso", "…", "reticências", "três pontos"],
  ["\\cdots", "⋯", "reticências no meio", "três pontos, soma"],
  ["\\dotsb", "⋯", "reticências entre operações", "três pontos"],
  ["\\dotsm", "⋯", "reticências entre fatores", "três pontos"],
  ["\\dotsi", "⋯", "reticências entre integrais", "três pontos"],
  ["\\vdots", "⋮", "reticências em pé", "três pontos, matriz"],
  ["\\ddots", "⋱", "reticências na diagonal", "três pontos, matriz"],
]);

por("Espaços", [
  ["\\,", "espaço fino", "separar", { faz: "espaco", em: 3 / 18 }],
  ["\\thinspace", "espaço fino", "separar", { faz: "espaco", em: 3 / 18 }],
  ["\\:", "espaço médio", "separar", { faz: "espaco", em: 4 / 18 }],
  ["\\>", "espaço médio", "separar", { faz: "espaco", em: 4 / 18 }],
  ["\\;", "espaço grosso", "separar", { faz: "espaco", em: 5 / 18 }],
  ["\\ ", "espaço de texto", "separar", { faz: "espaco", em: 0.25 }],
  ["\\enspace", "meio espaço de parágrafo", "separar", { faz: "espaco", em: 0.5 }],
  ["\\quad", "espaço grande", "separar", { faz: "espaco", em: 1 }],
  ["\\qquad", "espaço duplo", "separar", { faz: "espaco", em: 2 }],
  ["\\!", "espaço negativo", "aproximar", { faz: "espaco", em: -3 / 18 }],
  ["\\negthinspace", "espaço negativo", "aproximar", { faz: "espaco", em: -3 / 18 }],
  ["\\hspace", "espaço com a medida que você escrever", "separar, cm", { faz: "espacoMedido" }, "\\hspace{1cm}"],
  ["\\phantom", "espaço do tamanho de uma fórmula", "esconder, alinhar", { faz: "esconder", largura: true, altura: true }, "\\phantom{#?}"],
  ["\\hphantom", "espaço da largura de uma fórmula", "esconder, alinhar", { faz: "esconder", largura: true, altura: false }, "\\hphantom{#?}"],
  ["\\vphantom", "espaço da altura de uma fórmula", "esconder, alinhar", { faz: "esconder", largura: false, altura: true }, "\\vphantom{#?}"],
]);

const J = "Ajustes";
por(J, [
  ["\\displaystyle", "tamanho de linha própria", "grande", { faz: "tamanho", como: "grande" }],
  ["\\textstyle", "tamanho de dentro da frase", "pequeno", { faz: "tamanho", como: "linha" }],
  ["\\scriptstyle", "tamanho de índice", "pequeno", { faz: "tamanho", como: "indice" }],
  ["\\scriptscriptstyle", "tamanho de índice do índice", "pequeno", { faz: "tamanho", como: "indiceDoIndice" }],
  ["\\not", "negar o sinal seguinte", "não, cortar", { faz: "negar" }],
  ["\\mathop", "tratar como função", "espaço", { faz: "papel", papel: "grande" }, "\\mathop{#?}"],
  ["\\mathbin", "tratar como operação", "espaço", { faz: "papel", papel: "conta" }, "\\mathbin{#?}"],
  ["\\mathrel", "tratar como relação", "espaço", { faz: "papel", papel: "relacao" }, "\\mathrel{#?}"],
  ["\\mathord", "tratar como letra", "espaço", { faz: "papel", papel: "letra" }, "\\mathord{#?}"],
  ["\\mathpunct", "tratar como pontuação", "espaço", { faz: "papel", papel: "pontuacao" }, "\\mathpunct{#?}"],
  ["\\notag", "linha sem número", "numeração", { faz: "semNumero" }],
  ["\\nonumber", "linha sem número", "numeração", { faz: "semNumero" }],
  ["\\label", "o nome da equação no LaTeX (não aparece)", "referência", { faz: "ignorar" }],
  ["\\tag", "o número escrito à mão no LaTeX (o programa conta sozinho)", "numeração", { faz: "ignorar" }],
]);

export const CATALOGO: readonly ItemDoCatalogo[] = itens;

/** O efeito de cada comando ("\frac") e de cada ambiente ("\begin{pmatrix}"). */
export const EFEITOS: ReadonlyMap<string, Efeito> = new Map(itens.map((i) => [i.comando, i.efeito]));

/**
 * As funções com nome brasileiro. O LaTeX não as tem: a tela as insere como `\operatorname{sen}`, que abre em qualquer
 * programa e que o leitor lê como qualquer nome de função.
 */
export const FUNCOES_BRASILEIRAS: readonly { nome: string; descricao: string }[] = [
  { nome: "sen", descricao: "seno" },
  { nome: "tg", descricao: "tangente" },
  { nome: "cotg", descricao: "cotangente" },
  { nome: "cossec", descricao: "cossecante" },
  { nome: "arcsen", descricao: "arco seno" },
  { nome: "arctg", descricao: "arco tangente" },
  { nome: "senh", descricao: "seno hiperbólico" },
  { nome: "tgh", descricao: "tangente hiperbólica" },
];

/** Os sinais do teclado (e os que se colam prontos, como "≤") que não são letra: o sinal que sai e o papel. */
export const SINAIS_SOLTOS: ReadonlyMap<string, { sinal: string; papel: Papel; limites?: true }> = new Map<string, { sinal: string; papel: Papel; limites?: true }>([
  // Os prontos, do próprio catálogo ("≤" vale o mesmo que \leq); o primeiro comando de cada sinal manda.
  ...[...itens].reverse().flatMap((i) => (i.efeito.faz === "sinal" && [...i.efeito.sinal].length === 1 && !"|\\".includes(i.efeito.sinal) ? [[i.efeito.sinal, { sinal: i.efeito.sinal, papel: i.efeito.papel, ...(i.efeito.limites ? { limites: true as const } : {}) }] as const] : [])),
  ["+", { sinal: "+", papel: "conta" }],
  ["-", { sinal: "−", papel: "conta" }],
  ["−", { sinal: "−", papel: "conta" }],
  ["–", { sinal: "−", papel: "conta" }],
  ["*", { sinal: "∗", papel: "conta" }],
  ["·", { sinal: "⋅", papel: "conta" }],
  ["=", { sinal: "=", papel: "relacao" }],
  ["<", { sinal: "<", papel: "relacao" }],
  [">", { sinal: ">", papel: "relacao" }],
  [":", { sinal: ":", papel: "relacao" }],
  ["(", { sinal: "(", papel: "abre" }],
  ["[", { sinal: "[", papel: "abre" }],
  [")", { sinal: ")", papel: "fecha" }],
  ["]", { sinal: "]", papel: "fecha" }],
  ["!", { sinal: "!", papel: "fecha" }],
  ["?", { sinal: "?", papel: "fecha" }],
  [",", { sinal: ",", papel: "pontuacao" }],
  [";", { sinal: ";", papel: "pontuacao" }],
  [".", { sinal: ".", papel: "letra" }],
  ["/", { sinal: "/", papel: "letra" }],
  ["@", { sinal: "@", papel: "letra" }],
  ["\"", { sinal: "\"", papel: "letra" }],
  ["`", { sinal: "‘", papel: "letra" }],
  ["%", { sinal: "%", papel: "letra" }],
  ["µ", { sinal: "μ", papel: "letra" }],
]);

/** Os sinais que `\not` sabe negar com um sinal pronto; nos outros, o traço vai por cima. */
export const NEGADOS: Readonly<Record<string, string>> = {
  "=": "≠", "<": "≮", ">": "≯", "≤": "≰", "≥": "≱", "∈": "∉", "∋": "∌", "⊂": "⊄", "⊃": "⊅", "⊆": "⊈", "⊇": "⊉", "≡": "≢", "∼": "≁", "≃": "≄",
  "≅": "≇", "≈": "≉", "∃": "∄", "|": "∤", "∥": "∦", "→": "↛", "←": "↚", "↔": "↮", "⇒": "⇏", "⇐": "⇍", "⇔": "⇎", "⊢": "⊬", "⊨": "⊭",
};
