import { formulaVazia, lerCodigo, semCifroes, type FormulaEscrita, type No, type PedacoDoTexto } from "./ler";
import { nosDaFormula } from "./typst";

// A fórmula em texto corrido (R27a-1): "E = mc²", "(a + b)/2", "√x". É o que aparece onde só cabe texto: os marcadores do
// PDF, a Estrutura, a lista do "#". Quem lê precisa reconhecer a fórmula, e não montá-la de novo: para isso há o código.

const EM_CIMA: Readonly<Record<string, string>> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ", "∘": "°", "°": "°", "′": "′", "*": "*", "∗": "*", "†": "†",
};
const EMBAIXO: Readonly<Record<string, string>> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "−": "₋", "=": "₌", "(": "₍", ")": "₎", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ",
};

const DE_LADO = new Set(["conta", "relacao"]);
/** Marcas que só existem durante a conta: o fim de um nome de função e o de uma fração ou raiz, onde o espaço depende do que vem. */
const FIM_DA_FUNCAO = "\u0001";
const FIM_DA_FRACAO = "\u0002";

/** Um pedaço só dispensa parênteses: sem conta dentro, ou já entre dois que se fecham. */
function simples(s: string): boolean {
  if (!/[\s/+−=]/.test(s)) return true;
  if (!/^[([{⟨]/.test(s)) return false;
  let fundo = 0;
  for (let i = 0; i < s.length; i++) {
    if ("([{⟨".includes(s[i])) fundo++;
    else if (")]}⟩".includes(s[i]) && --fundo === 0) return i === s.length - 1;
  }
  return false;
}
const entreParenteses = (s: string): string => (simples(s) ? s : `(${s})`);

/** Uma letra (com os índices, a potência e o acento dela) ou um número, ou algo já entre dois parênteses. */
const UMA_PECA = /^(?:\p{L}|\d[\d.,]*)[\p{M}\p{No}\p{Lm}′*†°⁺⁻₊₋]*$/u;
/** "dt", "∂x²": o de baixo de uma derivada, que se lê como uma coisa só. */
const DIFERENCIAL = /^[d∂]\p{L}[\p{M}\p{No}\p{Lm}′]*$/u;
/** Embaixo da fração e dentro da raiz: "1/2π" se leria "½ π", e "√xy" não diz onde a raiz acaba. */
function inteiro(nos: readonly No[]): string {
  const s = lista(nos);
  const palavra = nos.length > 0 && nos.every((n) => n.tipo === "texto" || (n.tipo === "letra" && n.alfabeto === "reto") || (n.tipo === "grupo" && n.nos.every((x) => x.tipo === "letra" && x.alfabeto === "reto")));
  return UMA_PECA.test(s) || DIFERENCIAL.test(s) || (/^[([{⟨|‖⌊⌈]/.test(s) && simples(s)) || (palavra && simples(s)) ? s : `(${s})`;
}

function indice(s: string, tabela: Readonly<Record<string, string>>, marca: string): string {
  const letras = [...s.replace(/ /g, "")];
  if (letras.length && letras.every((l) => tabela[l] !== undefined)) return letras.map((l) => tabela[l]).join("");
  return `${marca}${simples(s) ? s : `(${s})`}`;
}

function pedaco(p: PedacoDoTexto): string {
  return "texto" in p ? p.texto.replace(/\u00a0/g, " ") : "formula" in p ? lista(p.formula) : " ";
}

function no(n: No): string {
  switch (n.tipo) {
    case "letra":
      return n.letra;
    case "numero":
      return n.numero;
    case "sinal":
      return DE_LADO.has(n.papel) || n.sinal.length > 2 ? ` ${n.sinal} ` : n.papel === "pontuacao" ? `${n.sinal} ` : n.sinal;
    case "funcao":
      return ` ${lista(n.nome)}${FIM_DA_FUNCAO}`;
    case "grupo":
      return lista(n.nos);
    case "texto":
      return n.pedacos.map(pedaco).join("");
    case "indices": {
      // `{a+b}^2`: sem os parênteses, o quadrado seria só do b.
      const base = !n.base ? "" : n.base.tipo === "grupo" && n.sobe?.length ? entreParenteses(lista(n.base.nos)) : no(n.base);
      const fim = /[ \u0001]$/.exec(base)?.[0] ?? "";
      return `${base.replace(/[ \u0001\u0002]$/, "")}${"′".repeat(n.linhas ?? 0)}${n.desce?.length ? indice(lista(n.desce), EMBAIXO, "_") : ""}${n.sobe?.length ? indice(lista(n.sobe), EM_CIMA, "^") : ""}${fim}`;
    }
    case "fracao":
      return n.combinacao ? `C(${lista(n.cima)}, ${lista(n.baixo)})` : `${entreParenteses(lista(n.cima))}/${inteiro(n.baixo)}${FIM_DA_FRACAO}`;
    case "raiz": {
      const grau = n.grau ? lista(n.grau) : "";
      return `${grau === "3" ? "∛" : grau === "4" ? "∜" : grau ? `${indice(grau, EM_CIMA, "^")}√` : "√"}${inteiro(n.dentro)}${FIM_DA_FRACAO}`;
    }
    case "acento":
    case "traco": {
      const dentro = lista(n.dentro);
      // O acento de uma letra só cabe no texto; o de uma palavra, não.
      const marca = n.tipo === "traco" ? (n.onde === "cima" ? "\u0304" : "") : /[\u0300-\u036f\u20d0-\u20ff]/.test(n.sinal) ? n.sinal : "";
      return [...dentro].length === 1 && marca ? (dentro + marca).normalize("NFC") : dentro;
    }
    case "chave":
    case "riscar":
    case "caixa":
    case "papel":
      return lista(n.dentro);
    case "seta":
      return ` ${n.sinal} `;
    case "esquerda":
      // "²³⁸₉₂U": os números antes da letra.
      return `${n.sobe?.length ? indice(lista(n.sobe), EM_CIMA, "^") : ""}${n.desce?.length ? indice(lista(n.desce), EMBAIXO, "_") : ""}${no(n.base)}`;
    case "ligacao":
      return n.sinal;
    case "junto":
      return lista(n.dentro);
    case "empilhar":
      return n.base.length === 1 ? no(n.base[0]) : lista(n.base);
    case "linhasDoLimite":
      return n.linhas.map(lista).join(", ");
    case "esconder":
      return " ";
    case "negar":
      return `não ${no(n.dentro).trim()}`;
    case "cerca":
      return `${n.abre}${n.partes.map((p, i) => (i ? ` ${n.meios[i - 1]} ` : "") + lista(p)).join("")}${n.fecha}`;
    case "delimitador":
      return n.sinal;
    case "matriz": {
      const [abre, fecha] = n.borda;
      return `${abre || "["}${n.linhas.map((l) => l.map(lista).join(" ")).join("; ")}${fecha || "]"}`;
    }
    case "casos":
      return `${n.lado === "abre" ? "{" : ""}${linhas(n.linhas)}${n.lado === "fecha" ? "}" : ""}`;
    case "contas":
      return linhas(n.linhas);
    case "espaco":
      return n.em > 0.1 ? " " : "";
    case "espacoMedido":
      return n.pt > 0 ? " " : "";
    case "tamanho":
      return "";
    case "modulo":
      return n.comParenteses ? ` (mod ${lista(n.dentro)})` : ` mod ${lista(n.dentro)}`;
  }
}

const linhas = (l: readonly No[][][]): string => l.map((celulas) => celulas.map(lista).filter(Boolean).join(" ")).reduce((tudo, l) => (tudo ? `${tudo}${/[,;.:]$/.test(tudo) ? "" : ";"} ${l}` : l), "");

/** O sinal de menos no começo, ou depois de um parêntese ou de outra conta, fica junto do número: "−1", "(−x)". */
const lista = (nos: readonly No[]): string =>
  nos
    .map(no)
    .join("")
    .replace(/\u0001(?=[([{⟨|]|$)/g, "")
    .replace(/\u0002(?![\p{L}\p{N}∑∏∫√∛])/gu, "")
    .replace(/[\s\u0001\u0002]+/g, " ")
    .replace(/(^|[([{⟨,=<>≤≥+×⋅] ?) ?([+−±∓]) (?=\S)/gu, "$1$2")
    .replace(/ ([,;.)\]}⟩])/g, "$1")
    .replace(/([([{⟨]) /g, "$1")
    .trim();

/** A fórmula em texto legível. A que não se entende sai como o código. */
export const formulaEmTexto = (f: FormulaEscrita): string => codigoEmTexto(f.vale !== undefined && !lerCodigo(f.vale).erro ? f.vale : f.formula);

/** O mesmo, de um código que não usa os atalhos da pessoa. */
export function codigoEmTexto(codigo: string): string {
  if (formulaVazia(codigo)) return "";
  const { formula } = lerCodigo(codigo);
  return (formula ? lista(nosDaFormula(formula)) : "") || semCifroes(codigo).replace(/\s+/g, " ");
}

/** A fórmula como uma palavra só, sem espaços: na contagem de palavras e no tamanho de um trecho citado, ela vale uma. */
export const formulaComoPalavra = (f: FormulaEscrita): string => formulaEmTexto(f).replace(/[\s"“”]+/g, "");
