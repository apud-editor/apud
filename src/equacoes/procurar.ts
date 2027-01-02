// A busca das fórmulas (R27a-2), sem tela: os grupos à vista, o que se acha pelo nome, por uma palavra parecida ou pelo comando, e
// o que fazer com um comando escrito inteiro (`\frac{`), para quem escreve em LaTeX não parar.

import { CATALOGO, EFEITOS, FUNCOES_BRASILEIRAS, type GrupoDoCatalogo, type ItemDoCatalogo } from "./catalogo";
import { amostraDoAtalho, type Atalho } from "./atalhos";
import { comandosDoCodigo } from "./ida-e-volta";
import { sinaisDoNome } from "./unidades";

/** Um símbolo ou uma peça que se põe na fórmula. */
export interface Achado {
  comando: string;
  nome: string;
  /** O que entra na fórmula, com as caixas em `#?`. */
  modelo: string;
  /** A fórmula que o mostra. */
  amostra: string;
}

export interface GrupoDaBusca {
  nome: string;
  itens: Achado[];
  /** Os nomes das funções são compridos: menos colunas. */
  largo?: true;
}

const comMaiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** O desenho das peças em que o "x" não diz nada. As outras se desenham com x, y e z nas caixas. */
const AMOSTRAS: Readonly<Record<string, string>> = {
  "\\frac": "\\frac{a}{b}",
  "\\dfrac": "\\dfrac{a}{b}",
  "\\tfrac": "\\tfrac{a}{b}",
  "\\cfrac": "\\cfrac{1}{a}",
  "\\binom": "\\binom{n}{k}",
  "\\dbinom": "\\dbinom{n}{k}",
  "\\tbinom": "\\tbinom{n}{k}",
  "\\lim": "\\lim",
  "\\substack": "\\substack{i<n\\\\j<n}",
  "\\left": "\\left(x\\right)",
  "\\limits": "\\sum\\limits_a^b",
  "\\nolimits": "\\sum\\nolimits_a^b",
  "\\hline": "\\begin{array}{c}a\\\\\\hline b\\end{array}",
  "\\begin{array}": "\\left(\\begin{array}{c|c}a&b\\end{array}\\right)",
  "\\begin{cases}": "\\begin{cases}a\\\\b\\end{cases}",
  "\\begin{dcases}": "\\begin{dcases}a\\\\b\\end{dcases}",
  "\\begin{rcases}": "\\begin{rcases}a\\\\b\\end{rcases}",
  "\\begin{matrix}": "\\begin{matrix}a&b\\\\c&d\\end{matrix}",
  "\\begin{smallmatrix}": "\\begin{smallmatrix}a&b\\\\c&d\\end{smallmatrix}",
  "\\operatorname": "\\operatorname{f}",
  "\\text": "\\text{abc}",
  "\\textrm": "\\textrm{abc}",
  "\\textnormal": "\\textnormal{abc}",
  "\\mbox": "\\mbox{abc}",
  "\\textit": "\\textit{abc}",
  "\\textbf": "\\textbf{abc}",
  "\\textsf": "\\textsf{abc}",
  "\\texttt": "\\texttt{abc}",
  "\\pmod": "\\pmod{n}",
  "\\mod": "\\mod{n}",
  "\\tilde": "\\tilde{S}",
  "\\mathbf": "\\mathbf{v}",
  "\\boldsymbol": "\\boldsymbol{v}",
  "\\bm": "\\bm{v}",
  "\\widehat": "\\widehat{AB}",
  "\\widetilde": "\\widetilde{AB}",
  "\\overline": "\\overline{AB}",
  "\\underline": "\\underline{AB}",
  "\\overrightarrow": "\\overrightarrow{AB}",
  "\\overleftarrow": "\\overleftarrow{AB}",
  "\\overleftrightarrow": "\\overleftrightarrow{AB}",
  "\\overbrace": "\\overbrace{ab}^{c}",
  "\\underbrace": "\\underbrace{ab}_{c}",
  "\\overbracket": "\\overbracket{ab}^{c}",
  "\\underbracket": "\\underbracket{ab}_{c}",
  "\\overset": "\\overset{a}{=}",
  "\\underset": "\\underset{a}{=}",
  "\\stackrel": "\\stackrel{a}{=}",
  "\\hspace": "a\\hspace{1cm}b",
  "\\not": "\\not=",
  "\\mathop": "\\mathop{A}",
  "\\ce": "\\ce{H2O}",
  "\\qty": "\\qty{5}{m/s}",
  "\\SI": "\\SI{5}{m/s}",
  "\\unit": "\\unit{m/s}",
  "\\si": "\\si{m/s}",
  "\\num": "\\num{2e5}",
  "\\ang": "\\ang{30}",
};
/** O que não se desenha sozinho: na busca aparece só com o nome. */
const SEM_DESENHO = new Set<GrupoDoCatalogo>(["Espaços", "Ajustes"]);

const LETRAS = ["x", "y", "z", "w"];
const LETRAS_DA_MATRIZ = ["a", "b", "c", "d"];
const DE_ALFABETO = /^\\math(cal|scr|bb|ds|frak|sf|tt|rm|it|normal)$/;

function amostraDe(i: ItemDoCatalogo): string {
  const pronta = AMOSTRAS[i.comando];
  if (pronta) return pronta;
  if (DE_ALFABETO.test(i.comando)) return i.modelo!.replace("#?", "A");
  // A seta com texto: só o de cima.
  if (i.efeito.faz === "seta") return `${i.comando}{a}`;
  if (SEM_DESENHO.has(i.grupo) || i.efeito.faz === "alfabetoAteOFim") return "";
  if (/^\\[bB]igg?[lrm]?$/.test(i.comando)) return `${i.comando}(`;
  if (/matrix\}$/.test(i.comando)) {
    let n = 0;
    return i.modelo!.replace(/#\?/g, () => LETRAS_DA_MATRIZ[n++]);
  }
  if (!i.modelo) return i.comando;
  let n = 0;
  return i.modelo.replace(/#\?/g, () => LETRAS[n++ % LETRAS.length]);
}

const doCatalogo = (i: ItemDoCatalogo): Achado => ({ comando: i.comando, nome: comMaiuscula(i.nome), modelo: MODELOS[i.comando] ?? i.modelo ?? i.comando, amostra: amostraDe(i) });

/** O que os botões e a busca põem a mais que o comando: a soma já vem com as caixas dos limites. */
export const MODELOS: Readonly<Record<string, string>> = {
  "\\sum": "\\sum_{#?}^{#?}#@",
  "\\prod": "\\prod_{#?}^{#?}#@",
  "\\int": "\\int #@",
};

const daqui = (comando: string, nome: string, modelo: string, amostra: string): Achado => ({ comando, nome, modelo, amostra });
const brasileiras = FUNCOES_BRASILEIRAS.map((f) => daqui(`\\operatorname{${f.nome}}`, comMaiuscula(f.descricao), `\\operatorname{${f.nome}}`, `\\operatorname{${f.nome}}`));

/** As estruturas que ficam à vista primeiro, na ordem da maquete. */
const DERIVADA = daqui("\\frac{d}{dx}", "Derivada", "\\frac{d#?}{d#?}", "\\frac{dy}{dx}");
const DERIVADA_PARCIAL = daqui("\\frac{\\partial}{\\partial x}", "Derivada parcial", "\\frac{\\partial #?}{\\partial #?}", "\\frac{\\partial y}{\\partial x}");
const RAIZ_N = daqui("\\sqrt[n]", "Raiz com o grau", "\\sqrt[#?]{#?}", "\\sqrt[n]{x}");
const ANGULOS = daqui("\\langle", "Ângulos, valor esperado", "\\left\\langle #?\\right\\rangle", "\\langle x\\rangle");
const INTEGRAL_DEFINIDA = daqui("\\int_{a}^{b}", "Integral definida", "\\int_{#?}^{#?}#@", "\\int_a^b");

const porComando = new Map(CATALOGO.map((i) => [i.comando, i]));
const achado = (comando: string): Achado => doCatalogo(porComando.get(comando)!);

const PRIMEIRAS: readonly Achado[] = [
  achado("\\frac"),
  achado("\\sqrt"),
  achado("\\sum"),
  achado("\\int"),
  DERIVADA,
  DERIVADA_PARCIAL,
  achado("\\lim"),
  achado("\\prod"),
  achado("\\iint"),
  achado("\\oint"),
  RAIZ_N,
  achado("\\binom"),
  ANGULOS,
  achado("\\xrightarrow"),
  achado("\\underbrace"),
  achado("\\text"),
];

/** Os comandos que o `\` mostra antes de qualquer letra. */
const COMUNS: readonly string[] = ["\\frac", "\\sqrt", "\\sum", "\\int", "\\alpha", "\\beta", "\\pi", "\\infty", "\\cdot", "\\times", "\\leq", "\\geq", "\\neq", "\\approx", "\\to", "\\partial", "\\vec", "\\text", "\\begin{pmatrix}", "\\begin{cases}", "\\begin{aligned}"];

const GRUPOS: readonly { nome: string; de: readonly GrupoDoCatalogo[]; primeiro?: readonly Achado[]; largo?: true }[] = [
  { nome: "Estruturas", de: ["Frações, raízes e índices", "Somas, integrais e limites", "Parênteses", "Matrizes e contas em linhas"], primeiro: PRIMEIRAS },
  { nome: "Química e unidades", de: ["Química e unidades"], largo: true },
  { nome: "Funções", de: ["Funções"], primeiro: brasileiras, largo: true },
  { nome: "Grego", de: ["Letras gregas"] },
  { nome: "Acentos e letras", de: ["Acentos, barras e setas", "Letras"] },
  { nome: "Sinais", de: ["Operações", "Relações", "Outros sinais"] },
  { nome: "Setas", de: ["Setas"] },
  { nome: "Conjuntos", de: ["Conjuntos e lógica"] },
];

/** O que é o mesmo desenho por outro nome (`\ne` e `\neq`) aparece uma vez na grade; a busca escrita acha pelos dois. */
function semRepetir(itens: readonly Achado[]): Achado[] {
  const vistos = new Set<string>();
  return itens.filter((a) => {
    const i = porComando.get(a.comando);
    if (!a.amostra) return false;
    const e = i?.efeito;
    const chave = e?.faz === "sinal" ? `s${e.sinal}` : e?.faz === "alfabeto" ? `a${e.alfabeto}` : e?.faz === "contas" ? `c${e.alinhada}` : e?.faz === "texto" ? `t${JSON.stringify({ ...e, reto: undefined })}` : e?.faz === "tamanhoDoSinal" ? `d${e.em}` : a.amostra;
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}

let prontos: GrupoDaBusca[] | null = null;
/** Tudo em grupos: o que se vê ao abrir pelo botão, sem nada escrito. */
export function gruposDaBusca(): GrupoDaBusca[] {
  prontos ??= GRUPOS.map(({ nome, de, primeiro = [], largo }) => ({
    nome,
    itens: semRepetir([...primeiro, ...CATALOGO.filter((i) => de.includes(i.grupo) && !SO_NA_BUSCA.has(i.comando) && !primeiro.some((p) => p.comando === i.comando)).map(doCatalogo)]),
    ...(largo ? { largo } : {}),
  }));
  return prontos;
}

/** As mesmas peças em tamanho forçado: só na busca escrita. */
const SO_NA_BUSCA = new Set(["\\operatorname", "\\dfrac", "\\tfrac", "\\dbinom", "\\tbinom", "\\limits", "\\nolimits", "\\hline", "\\SI", "\\si"]);

/** O que já está à vista nos botões, ou que não é símbolo, não conta como "usado neste trabalho". */
const FORA_DOS_USADOS = new Set([...PRIMEIRAS.map((p) => p.comando), "\\left", "\\right", ...SO_NA_BUSCA]);

/** Os símbolos das fórmulas do trabalho, os mais usados primeiro. */
export function usados(formulas: readonly string[], quantos = 16): Achado[] {
  const vezes = new Map<string, number>();
  for (const f of formulas)
    for (const c of comandosDoCodigo(f)) {
      const i = porComando.get(c);
      if (i && !SEM_DESENHO.has(i.grupo) && !FORA_DOS_USADOS.has(c) && !c.startsWith("\\begin")) vezes.set(c, (vezes.get(c) ?? 0) + 1);
    }
  // `sort` é estável: no empate, o que apareceu primeiro.
  return semRepetir([...vezes].sort((a, b) => b[1] - a[1]).map(([c]) => achado(c))).slice(0, quantos);
}

/** Os atalhos da pessoa, para o grupo de cima. Mudam com o trabalho: não entram nas listas que se guardam. */
export const achadosDosAtalhos = (atalhos: readonly Atalho[]): Achado[] =>
  atalhos.map((a) => ({ comando: `\\${a.nome}`, nome: a.nome, modelo: `\\${a.nome}${"{#?}".repeat(a.caixas ?? 0)}`, amostra: amostraDoAtalho(a, atalhos) }));

interface Linha {
  achado: Achado;
  nome: string;
  palavras: string[];
}
let linhas: Linha[] | null = null;
const todas = (): Linha[] =>
  (linhas ??= [
    ...brasileiras.map((a, i) => ({ achado: a, nome: semAcento(a.nome), palavras: [semAcento(FUNCOES_BRASILEIRAS[i].nome)] })),
    ...CATALOGO.map((i) => ({ achado: doCatalogo(i), nome: semAcento(i.nome), palavras: i.busca.map(semAcento) })),
    ...[{ a: DERIVADA, busca: ["derivar", "taxa"] }, { a: DERIVADA_PARCIAL, busca: ["derivar"] }, { a: RAIZ_N, busca: ["raiz cúbica", "raiz enésima", "radical"] }, { a: INTEGRAL_DEFINIDA, busca: ["área", "limites"] }, { a: ANGULOS, busca: ["média", "bra", "ket", "produto interno"] }].map(({ a, busca }) => ({ achado: a, nome: semAcento(a.nome), palavras: busca.map(semAcento) })),
  ]);

const efeitoAntigo = (comando: string) => porComando.get(comando)?.efeito.faz === "alfabetoAteOFim";
const comecaUmaPalavra = (texto: string, q: string) => texto.split(/[\s,.()-]+/).some((p) => p.startsWith(q)) || texto.startsWith(q);

/** O que a busca acha, do mais parecido para o menos. Com `\` na frente, o comando; sem, o nome, as palavras e o comando. */
export function procurar(escrito: string, quantos = 60, atalhos: readonly Atalho[] = []): Achado[] {
  const q = escrito.trim();
  if (q === "\\") return [...achadosDosAtalhos(atalhos), ...COMUNS.map(achado)];
  const porBarra = q.startsWith("\\");
  const palavra = semAcento(porBarra ? q.slice(1) : q);
  if (!palavra) return [];
  const notas: { a: Achado; nota: number; ordem: number }[] = [];
  todas().forEach(({ achado: a, nome, palavras }, ordem) => {
    const comando = a.comando.replace(/^\\(begin\{)?/, "").replace(/\}$/, "");
    const baixo = comando.toLowerCase();
    let nota = Infinity;
    const menor = (n: number) => void (nota = Math.min(nota, n));
    // A forma antiga, sem desenho ("\\bf"), só se acha pelo comando.
    if (!a.amostra && !porBarra && efeitoAntigo(a.comando)) return;
    if (a.comando === q || comando === q) menor(porBarra ? 0 : 2);
    if (porBarra && a.comando.startsWith(q)) menor(1 + comando.length / 100);
    if (baixo === palavra) menor(porBarra ? 2 : 3);
    if (baixo.startsWith(palavra)) menor(porBarra ? 3 : 6);
    if (nome === palavra) menor(porBarra ? 5 : 0);
    else if (nome.startsWith(palavra)) menor(porBarra ? 6 : 1 + (nome.startsWith(`${palavra},`) || nome.startsWith(`${palavra} `) ? 0 : 0.5));
    // A primeira palavra de cada um é a que mais diz o que ele é.
    if (palavras.includes(palavra)) menor(porBarra ? 6 : palavras[0] === palavra ? 2.5 : 3);
    else if (palavras.some((p) => comecaUmaPalavra(p, palavra))) menor(porBarra ? 7 : palavras[0].startsWith(palavra) ? (palavra.length > 2 ? 3.9 : 4.5) : 5);
    if (comecaUmaPalavra(nome, palavra)) menor(porBarra ? 7 : 4);
    if (nota < Infinity) notas.push({ a, nota, ordem });
  });
  // Os da pessoa vêm primeiro.
  const dela = achadosDosAtalhos(atalhos.filter((a) => (porBarra ? a.nome.startsWith(q.slice(1)) || a.nome.toLowerCase().startsWith(palavra) : a.nome.toLowerCase().includes(palavra))));
  // Os muitos nomes da mesma peça ("align", "alignat"…) são uma linha só: a primeira, ou a que se escreveu.
  const vistos = new Set<string>();
  const doPrograma = notas
    .sort((x, y) => x.nota - y.nota || x.ordem - y.ordem)
    .filter(({ a }) => {
      if (a.comando !== q && vistos.has(a.nome)) return false;
      vistos.add(a.nome);
      return true;
    })
    .slice(0, quantos)
    .map((n) => n.a);
  return [...dela, ...doPrograma];
}

/** O que fazer com o que se escreveu depois do `\`. */
export type OQueFazer =
  | { faz: "comando"; comando: string; modelo: string; depois: string }
  | { faz: "inserir"; modelo: string }
  | { faz: "colar"; codigo: string }
  /** O nome de uma unidade (`\\kilo`), na caixa dela: entra em sinais. */
  | { faz: "unidade"; sinais: string }
  | { faz: "linhaNova" }
  /** `\left\langle`, `\begin{pmatrix}`: o que abre, o que fecha e o sinal que veio depois. */
  | { faz: "abrir"; abre: string; fecha: string; depois: string }
  /** `\right)`, `\end{pmatrix}`. */
  | { faz: "fechar"; texto: string; depois: string }
  /** Não é um comando: fica como foi digitado. */
  | { faz: "comoEsta"; texto: string };

/**
 * O `\nome` que estava na busca quando a pessoa saiu dela (Esc, ou um clique fora; R27o-6, item 47). Um comando inteiro entra na
 * fórmula; o que não é comando fica como foi digitado, à vista. Nulo: não se digitou nenhum (só o `\`, ou uma palavra da busca).
 */
export function aoSairDaBusca(escrito: string, atalhos: readonly Atalho[] = [], naUnidade = false): OQueFazer | null {
  const texto = escrito.trim();
  if (!texto.startsWith("\\") || texto.length < 2) return null;
  const o = comandoCompleto(`${texto} `, atalhos, naUnidade);
  return !o || o.faz === "linhaNova" ? { faz: "comoEsta", texto } : o;
}

const FECHA: Readonly<Record<string, string>> = { "\\langle": "\\rangle", "\\lfloor": "\\rfloor", "\\lceil": "\\rceil", "\\lvert": "\\rvert", "\\lVert": "\\rVert", "\\{": "\\}", "\\lbrace": "\\rbrace", "\\lbrack": "\\rbrack", "\\|": "\\|", "\\vert": "\\vert", "\\Vert": "\\Vert", "(": ")", "[": "]", "<": ">" };

/**
 * Quem escreve em LaTeX não para: com o comando completo, o espaço ou o sinal seguinte já o põe. Nulo: ainda falta escrever, ou o
 * comando não existe.
 */
export function comandoCompleto(escrito: string, atalhos: readonly Atalho[] = [], naUnidade = false): OQueFazer | null {
  if (!escrito.startsWith("\\") || escrito.length < 2) return null;
  if (escrito.startsWith("\\\\")) return { faz: "linhaNova" };
  // `\begin{pmatrix}` e `\end{pmatrix}`.
  const ambiente = /^\\(begin|end)\{([a-zA-Z]*\*?)\}(.*)$/s.exec(escrito);
  if (ambiente) {
    const [, qual, nome, resto] = ambiente;
    if (qual === "end") return { faz: "fechar", texto: `\\end{${nome}}`, depois: resto };
    const comando = `\\begin{${nome}}`;
    if (!porComando.has(comando)) return null;
    // Um código inteiro, colado na busca.
    if (escrito.includes("\\end{")) return { faz: "colar", codigo: escrito };
    if (nome !== "array") return { faz: "abrir", abre: comando, fecha: `\\end{${nome}}`, depois: resto };
    // A tabela diz as colunas antes: `{cc|c}`.
    const colunas = /^\{([lcr| ]*)\}$/.exec(resto);
    if (!colunas) return null;
    return { faz: "abrir", abre: comando + resto, fecha: "\\end{array}", depois: "" };
  }
  if (/^\\(begin|end)(\{|$)/.test(escrito)) return null;
  // `\left(`, `\left\langle ` e `\right)`.
  const lado = /^\\(left|right)(?![a-zA-Z])(\\[a-zA-Z]+(?=[^a-zA-Z])|\\[^a-zA-Z]|[^\\])/.exec(escrito);
  if (lado) {
    const [tudo, qual, sinal] = lado;
    const depois = escrito.slice(tudo.length);
    if (qual === "right") return { faz: "fechar", texto: tudo, depois };
    if (depois.length > 2) return { faz: "colar", codigo: escrito };
    const fecha = FECHA[sinal] ?? sinal;
    // O espaço separa o `\rangle` da letra que já estava depois do cursor.
    return { faz: "abrir", abre: tudo, fecha: `\\right${fecha}${/[a-zA-Z]$/.test(fecha) ? " " : ""}`, depois };
  }
  if (/^\\(left|right)(\\[a-zA-Z]*)?$/.test(escrito)) return null;
  // Um sinal que não é letra (`\,`, `\{`) já está completo.
  const partes = /^(\\(?:[a-zA-Z]+|[^a-zA-Z]))(.*)$/s.exec(escrito);
  if (!partes) return null;
  const [, comando, depois] = partes;
  const unidade = naUnidade && depois ? sinaisDoNome(comando.slice(1)) : undefined;
  if (unidade !== undefined) return { faz: "unidade", sinais: unidade + depois.trim() };
  const atalho = atalhos.find((a) => `\\${a.nome}` === comando);
  if ((!atalho && !EFEITOS.has(comando)) || (/[a-zA-Z]$/.test(comando) && !depois)) return null;
  // Um código inteiro, colado na busca.
  if (depois.length > 2 || /\\./.test(depois)) return { faz: "colar", codigo: escrito };
  if (atalho) return { faz: "comando", comando, modelo: comando + "{#?}".repeat(atalho.caixas ?? 0), depois };
  const item = porComando.get(comando)!;
  // `\lim_{x\to0}`: quem escreve o índice faz a caixa dele.
  const modelo = /^[_^\\]/.test(depois) ? (item.modelo ?? comando).replace(/[_^]\{#\?\}$/, "") : (item.modelo ?? comando);
  return { faz: "comando", comando, modelo, depois };
}
