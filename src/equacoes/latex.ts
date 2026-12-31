import { CATALOGO, EFEITOS, type Alfabeto, type Papel } from "./catalogo";
import { letraMatematica } from "./letras-matematicas";
import { lerCodigo, type FormulaLida, type No, type PedacoDoTexto } from "./ler";

// Da árvore da fórmula de volta para o código em LaTeX (R27b): é assim que entra no trabalho a equação que veio do Word, de uma
// página ou de um .odt. Só usa comandos do catálogo, e o nosso leitor lê de volta a mesma árvore.

/** O primeiro comando do catálogo para cada sinal, com o papel dele e sem. */
const COMANDOS = new Map<string, string>();
for (const { comando, efeito } of CATALOGO) {
  if (efeito.faz !== "sinal") continue;
  for (const chave of [`${efeito.sinal} ${efeito.papel}`, efeito.sinal]) if (!COMANDOS.has(chave)) COMANDOS.set(chave, comando);
}
/** Os sinais do teclado, que se escrevem como são. */
const DO_TECLADO: Readonly<Record<string, string>> = {
  "+": "+", "−": "-", "∗": "*", "=": "=", "<": "<", ">": ">", ":": ":", "(": "(", ")": ")", "[": "[", "]": "]", "!": "!", "?": "?", ",": ",", ";": ";", ".": ".", "/": "/", "@": "@", "\"": "\"", "|": "|",
};
/** Pelo papel, os que têm mais de um comando. */
const PELO_PAPEL: Readonly<Record<string, string>> = { "| relacao": "\\mid", "| abre": "\\lvert", "| fecha": "\\rvert", "‖ abre": "\\lVert", "‖ fecha": "\\rVert", ": pontuacao": "\\colon", "− letra": "-" };

/** O sinal em LaTeX. O que não tem comando vai como é: o leitor o aceita, e a letra de matemática o desenha. */
export function sinalEmLatex(sinal: string, papel?: Papel): string {
  const comando = (papel && PELO_PAPEL[`${sinal} ${papel}`]) ?? DO_TECLADO[sinal] ?? (papel && COMANDOS.get(`${sinal} ${papel}`)) ?? COMANDOS.get(sinal);
  // Um sinal riscado que não tem comando próprio (⊭): o risco e o sinal.
  const semRisco = comando ? "" : (/^(.*)\u0338$/u.exec(sinal.normalize("NFD"))?.[1] ?? "");
  return comando ?? (semRisco ? `\\not${sinalEmLatex(semRisco, papel)}` : sinal);
}

const DO_ALFABETO: Readonly<Record<Exclude<Alfabeto, "italico">, string>> = {
  reto: "\\mathrm", negrito: "\\mathbf", negritoItalico: "\\boldsymbol", caligrafica: "\\mathcal", dupla: "\\mathbb", gotica: "\\mathfrak", semSerifa: "\\mathsf", maquina: "\\mathtt",
};

/** Os comandos que levam uma peça, pelo que fazem. */
const comando = (serve: (e: NonNullable<ReturnType<typeof EFEITOS.get>>) => boolean): string => CATALOGO.find((i) => serve(i.efeito))?.comando ?? "";

const FUNCOES = new Map(CATALOGO.flatMap((i) => (i.efeito.faz === "funcao" ? [[i.efeito.nome, { comando: i.comando, limites: !!i.efeito.limites }] as const] : [])));
/** Os nomes de função que o LaTeX tem pronto ("sin", "lim sup"), e os brasileiros. */
export const ehNomeDeFuncao = (nome: string): boolean => FUNCOES.has(nome);
export const funcaoTemLimites = (nome: string): boolean => !!FUNCOES.get(nome)?.limites;

/** Junta dois pedaços do código: depois de um comando, uma letra emendaria no nome dele. */
export const emendar = (a: string, b: string): string => (/\\[A-Za-z]+$/.test(a) && /^[A-Za-z]/.test(b) ? `${a} ${b}` : a + b);
const juntar = (partes: readonly string[]): string => partes.reduce(emendar, "");

const chaves = (nos: readonly No[]): string => `{${lista(nos)}}`;
/** Entre colchetes, um "]" de dentro fecharia antes da hora. */
const colchetes = (nos: readonly No[]): string => {
  const s = lista(nos);
  return `[${s.includes("]") ? `{${s}}` : s}]`;
};

function delimitador(sinal: string): string {
  return sinal ? ({ "|": "|", "‖": "\\|" }[sinal] ?? sinalEmLatex(sinal)) : ".";
}

const mesmoAlfabeto = (n: No | undefined, alfabeto: Alfabeto): n is Extract<No, { tipo: "letra" | "numero" }> => (n?.tipo === "letra" && !n.sinal && n.alfabeto === alfabeto) || (n?.tipo === "numero" && n.alfabeto === alfabeto);

const letraSo = (letra: string): string => (/^[a-zA-Z]$/.test(letra) ? letra : letra === "-" ? "-" : sinalEmLatex(letra));
/** A vírgula decimal vai entre chaves, como o LaTeX pede. */
const numeroSo = (numero: string): string => numero.replace(/,/g, "{,}");

function espaco(em: number): string {
  const perto = CATALOGO.find((i) => i.efeito.faz === "espaco" && Math.abs(i.efeito.em - em) < 0.005);
  return perto?.comando ?? `\\hspace{${Math.round(em * 1000) / 1000}em}`;
}

/** A medida absoluta, em centímetros quando dá um número redondo. */
function medida(pt: number): string {
  const cm = (pt * 2.54) / 72;
  return Math.abs(cm - Math.round(cm * 100) / 100) < 1e-6 ? `${Math.round(cm * 100) / 100}cm` : `${Math.round(pt * 1000) / 1000}pt`;
}

function lista(nos: readonly No[]): string {
  const partes: string[] = [];
  for (let i = 0; i < nos.length; i++) {
    const no = nos[i];
    if ((no.tipo === "letra" || no.tipo === "numero") && no.alfabeto !== "italico" && !(no.tipo === "letra" && no.sinal)) {
      let dentro: string[] = [];
      for (let n: No | undefined = no; mesmoAlfabeto(n, no.alfabeto); n = nos[++i]) dentro = [...dentro, n.tipo === "letra" ? letraSo(n.letra) : numeroSo(n.numero)];
      i--;
      partes.push(`${DO_ALFABETO[no.alfabeto]}{${juntar(dentro)}}`);
      continue;
    }
    // Entre dois números, a vírgula colada seria decimal.
    if (no.tipo === "sinal" && no.sinal === "," && nos[i + 1]?.tipo !== undefined) partes.push(", ");
    else partes.push(peca(no));
  }
  // A barra com o espaço (`\ `) no fim é um espaço pedido.
  return juntar(partes).replace(/(\\ )?\s*$/, "$1").trimStart();
}

function celulas(linhas: readonly No[][][]): string {
  return linhas.map((l) => l.map(lista).join("&")).join("\\\\");
}
const ambiente = (nome: string, linhas: readonly No[][][], depois = ""): string => `\\begin{${nome}}${depois}${celulas(linhas)}\\end{${nome}}`;

function matriz(no: Extract<No, { tipo: "matriz" }>): string {
  if (no.colunas || no.tracos?.length) {
    const quantas = Math.max(...no.linhas.map((l) => l.length), 1);
    const tracos = (k: number) => "|".repeat((no.tracos ?? []).filter((t) => t === k).length);
    const colunas = Array.from({ length: quantas }, (_, k) => tracos(k) + (no.colunas?.[k] ?? "c")).join("") + tracos(quantas);
    const filetes = (k: number) => ((no.filetes ?? []).includes(k) ? "\\hline " : "");
    const corpo = no.linhas.map((l, k) => filetes(k) + l.map(lista).join("&")).join("\\\\") + (filetes(no.linhas.length) ? `\\\\${filetes(no.linhas.length)}` : "");
    const tabela = `\\begin{array}{${colunas}}${corpo}\\end{array}`;
    return no.borda[0] || no.borda[1] ? `\\left${delimitador(no.borda[0])}${tabela}\\right${delimitador(no.borda[1])}` : tabela;
  }
  const filetes = (k: number) => ((no.filetes ?? []).includes(k) ? "\\hline " : "");
  const corpo = no.linhas.map((l, k) => filetes(k) + l.map(lista).join("&")).join("\\\\") + (filetes(no.linhas.length) ? `\\\\${filetes(no.linhas.length)}` : "");
  const nome = no.pequena ? "smallmatrix" : comando((e) => e.faz === "matriz" && !e.pequena && e.borda[0] === no.borda[0] && e.borda[1] === no.borda[1]).replace(/^\\begin\{(.*)\}$/, "$1");
  if (nome) return `\\begin{${nome}}${corpo}\\end{${nome}}`;
  return `\\left${emendar(delimitador(no.borda[0]), `\\begin{matrix}${corpo}\\end{matrix}`)}\\right${delimitador(no.borda[1])}`;
}

/** As letras de um texto, com a barra antes do que o LaTeX leria como comando. */
const noTexto = (s: string): string => s.replace(/\\/g, "\\backslash{}").replace(/(?<!\\backslash)[{}%$#&_]/g, (c, i: number, t: string) => (t.slice(0, i).endsWith("\\backslash{") ? c : `\\${c}`)).replace(/~/g, "\\textasciitilde{}").replace(/\u00a0/g, "~");

function pedaco(p: PedacoDoTexto): string {
  if ("espaco" in p) return espaco(p.espaco);
  if ("formula" in p) return `$${lista(p.formula)}$`;
  const t = noTexto(p.texto);
  const jeito = p.letra === "maquina" ? "\\texttt" : p.letra === "semSerifa" ? "\\textsf" : p.negrito ? "\\textbf" : p.italico ? "\\textit" : "";
  if (!jeito) return t;
  return `${jeito}{${p.negrito && p.italico && !p.letra ? `\\textit{${t}}` : t}}`;
}

function texto(pedacos: readonly PedacoDoTexto[]): string {
  // Um jeito só no texto todo dispensa o `\text` de fora.
  if (pedacos.length === 1 && "texto" in pedacos[0] && (pedacos[0].negrito || pedacos[0].italico || pedacos[0].letra)) return pedaco(pedacos[0]);
  return `\\text{${pedacos.map(pedaco).join("")}}`;
}

/** A base de um índice: uma peça só fica solta; várias, entre chaves. */
function base(no: No | undefined): string {
  if (!no) return "{}";
  const s = no.tipo === "grupo" ? chaves(no.nos) : peca(no);
  return no.tipo === "grupo" || no.tipo === "indices" || no.tipo === "junto" || (no.tipo === "numero" && no.numero.length > 1 && no.numero.includes(",")) ? (s.startsWith("{") && no.tipo === "grupo" ? s : `{${s}}`) : s;
}

const doLimite = (no: { forcado?: true; semLimites?: true }): string => (no.forcado ? "\\limits" : no.semLimites ? "\\nolimits" : "");

function peca(no: No): string {
  switch (no.tipo) {
    case "letra":
      return no.alfabeto === "italico" || no.sinal ? letraSo(no.letra) : `${DO_ALFABETO[no.alfabeto]}{${letraSo(no.letra)}}`;
    case "numero":
      return no.alfabeto === "italico" ? numeroSo(no.numero) : `${DO_ALFABETO[no.alfabeto]}{${numeroSo(no.numero)}}`;
    case "sinal":
      return no.sinal === "mod" ? "\\bmod" : sinalEmLatex(no.sinal, no.papel) + doLimite(no);
    case "funcao": {
      const nome = no.nome.map((n) => (n.tipo === "letra" && n.alfabeto === "reto" ? n.letra : n.tipo === "espaco" ? " " : "\u0000")).join("");
      const pronta = FUNCOES.get(nome);
      if (pronta && (pronta.limites || !no.limites || no.forcado)) return pronta.comando + (no.forcado ? "\\limits" : pronta.limites && !no.limites ? "\\nolimits" : "");
      const dentro = no.nome.map((n) => (n.tipo === "letra" && n.alfabeto === "reto" ? letraSo(n.letra) : n.tipo === "numero" ? numeroSo(n.numero) : peca(n)));
      return `\\operatorname${no.limites && !no.forcado ? "*" : ""}{${juntar(dentro)}}${no.forcado ? "\\limits" : ""}`;
    }
    case "grupo":
      return chaves(no.nos);
    case "texto":
      return texto(no.pedacos);
    case "indices":
      return `${base(no.base)}${"'".repeat(no.linhas ?? 0)}${no.desce ? `_${chaves(no.desce)}` : ""}${no.sobe ? `^${chaves(no.sobe)}` : ""}`;
    case "fracao":
      return `\\${no.tamanho === "grande" ? "d" : no.tamanho === "pequeno" ? "t" : ""}${no.combinacao ? "binom" : "frac"}${chaves(no.cima)}${chaves(no.baixo)}`;
    case "raiz":
      return `\\sqrt${no.grau ? colchetes(no.grau) : ""}${chaves(no.dentro)}`;
    case "acento":
      return `${comando((e) => e.faz === "acento" && e.sinal === no.sinal && !!e.largo === !!no.largo)}${chaves(no.dentro)}`;
    case "traco":
      return `${no.onde === "cima" ? "\\overline" : "\\underline"}${chaves(no.dentro)}`;
    case "chave":
      return `${comando((e) => e.faz === "chave" && e.sinal === no.sinal)}${chaves(no.dentro)}`;
    case "seta":
      return `${comando((e) => e.faz === "seta" && e.sinal === no.sinal)}${no.baixo.length ? colchetes(no.baixo) : ""}${chaves(no.cima)}`;
    case "esquerda":
      return `{}${no.desce ? `_${chaves(no.desce)}` : ""}${no.sobe ? `^${chaves(no.sobe)}` : ""}${peca(no.base)}`;
    case "ligacao":
      return `{${sinalEmLatex(no.sinal)}}`;
    case "junto":
      return lista(no.dentro);
    case "empilhar":
      return `${no.onde === "cima" ? "\\overset" : "\\underset"}${chaves(no.nota)}${chaves(no.base)}`;
    case "linhasDoLimite":
      return `\\substack{${no.linhas.map(lista).join("\\\\")}}`;
    case "riscar":
      return `${no.como === "sobe" ? "\\cancel" : no.como === "desce" ? "\\bcancel" : "\\xcancel"}${chaves(no.dentro)}`;
    case "caixa":
      return `\\boxed${chaves(no.dentro)}`;
    case "esconder":
      return `\\${no.largura && no.altura ? "" : no.largura ? "h" : "v"}phantom${chaves(no.dentro)}`;
    case "papel":
      return `\\math${{ grande: "op", conta: "bin", relacao: "rel", letra: "ord", pontuacao: "punct", abre: "ord", fecha: "ord", reticencias: "ord" }[no.papel]}${chaves(no.dentro)}${no.semLimites ? "\\nolimits" : ""}`;
    case "negar":
      return emendar("\\not", peca(no.dentro));
    case "cerca":
      return `${emendar(`\\left${delimitador(no.abre)}`, no.partes.map(lista).reduce((tudo, p, k) => `${tudo}${k ? emendar(`\\middle${delimitador(no.meios[k - 1])}`, p) : p}`, ""))}\\right${delimitador(no.fecha)}`;
    case "delimitador":
      return `${comando((e) => e.faz === "tamanhoDoSinal" && e.em === no.em && e.lado === no.lado)}${delimitador(no.sinal)}`;
    case "matriz":
      return matriz(no);
    case "casos":
      return ambiente(no.lado === "fecha" ? "rcases" : no.grande ? "dcases" : "cases", no.linhas);
    case "contas":
      return ambiente(no.alinhada ? "aligned" : "gathered", no.linhas);
    case "espaco":
      return espaco(no.em);
    case "espacoMedido":
      return `\\hspace{${medida(no.pt)}}`;
    case "tamanho":
      return { grande: "\\displaystyle", linha: "\\textstyle", indice: "\\scriptstyle", indiceDoIndice: "\\scriptscriptstyle" }[no.como];
    case "modulo":
      return `${no.comParenteses ? "\\pmod" : "\\mod"}${chaves(no.dentro)}`;
  }
}

/** O código em LaTeX de uma fórmula. Várias linhas saem dentro de `aligned` ou de `gathered`. */
export function escreverFormula({ linhas, alinhada }: FormulaLida): string {
  if (linhas.length === 1 && linhas[0].celulas.length === 1) return emendar(lista(linhas[0].celulas[0]), linhas[0].semNumero ? "\\notag" : "");
  return `\\begin{${alinhada ? "aligned" : "gathered"}}${linhas.map((l) => emendar(l.celulas.map(lista).join("&"), l.semNumero ? "\\notag" : "")).join("\\\\")}\\end{${alinhada ? "aligned" : "gathered"}}`;
}

/** Uma fórmula de uma linha só, das peças dela. */
export const umaLinha = (nos: No[]): FormulaLida => ({ linhas: [{ celulas: [nos], codigo: "" }], alinhada: false });

/** A letra de matemática do Unicode ("𝑥", "ℒ") de volta à letra comum e ao alfabeto dela. */
const DO_UNICODE = new Map<string, readonly [letra: string, alfabeto: Alfabeto]>();
for (const alfabeto of ["italico", "negrito", "negritoItalico", "caligrafica", "dupla", "gotica", "semSerifa", "maquina"] as const)
  for (const letra of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ıȷΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρςστυφχψω∂ϵϑϰϕϱϖ∇") {
    const pronta = letraMatematica(letra, alfabeto);
    if (pronta !== letra && !DO_UNICODE.has(pronta)) DO_UNICODE.set(pronta, [letra, alfabeto]);
  }
// O "ℜ" e o "ℑ" são a parte real e a imaginária, com comando próprio.
DO_UNICODE.delete("ℜ");
DO_UNICODE.delete("ℑ");
/** Os blocos do Unicode que juntam dois jeitos, e o Apud só tem um deles: a letra fica, e quem chama sabe que mudou. */
const DOIS_JEITOS: readonly (readonly [de: number, letras: string, alfabeto: Alfabeto])[] = [
  [0x1d4d0, "Aa", "caligrafica"], [0x1d56c, "Aa", "gotica"], [0x1d5d4, "Aa", "semSerifa"], [0x1d608, "Aa", "semSerifa"], [0x1d63c, "Aa", "semSerifa"], [0x1d7ec, "0", "semSerifa"],
];
export function doUnicode(c: string): { letra: string; alfabeto: Alfabeto; mudou?: true } | null {
  const pronta = DO_UNICODE.get(c);
  if (pronta) return { letra: pronta[0], alfabeto: pronta[1] };
  const p = c.codePointAt(0) as number;
  for (const [de, letras, alfabeto] of DOIS_JEITOS) {
    const n = p - de;
    if (n < 0 || n >= (letras === "0" ? 10 : 52)) continue;
    return { letra: letras === "0" ? String(n) : String.fromCharCode(n < 26 ? 65 + n : 97 + n - 26), alfabeto, mudou: true };
  }
  // A grega maiúscula inclinada: a do LaTeX é reta.
  if (p >= 0x1d6e2 && p <= 0x1d6fa) return { letra: String.fromCodePoint(p === 0x1d6f3 ? 0x398 : 0x391 + p - 0x1d6e2), alfabeto: "italico" };
  return null;
}

/** O código serve para o Apud: o nosso leitor o entende inteiro. */
export const entendida = (codigo: string): boolean => !!codigo.trim() && !lerCodigo(codigo).erro;
