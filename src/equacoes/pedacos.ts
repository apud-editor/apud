import { EFEITOS } from "./catalogo";

// O código de uma fórmula em pedaços (R27a-2): sinais, grupos entre chaves, ambientes e o que não se mexe. É por eles que o código se
// prepara para entrar na peça de fórmula e se conserta ao sair dela (ida-e-volta.ts).

/** Os comandos que levam letras, e não uma fórmula: o que está entre as chaves deles fica cru. */
export const DE_TEXTO = new Set(["\\text", "\\textrm", "\\textnormal", "\\mbox", "\\textit", "\\textbf", "\\textsf", "\\texttt", "\\textmd", "\\textup"]);
/** Quantas partes tem uma medida ou uma reação (R27e-1). O que está dentro delas tem uma escrita própria, e também fica cru. */
const PARTES_CRUAS = new Map([...EFEITOS].flatMap(([comando, e]): [string, number][] => (e.faz === "quimica" ? [[comando, 1]] : e.faz === "medida" ? [[comando, e.qual === "medida" ? 2 : 1]] : [])));
/** O disfarce do `\substack`: um ambiente que a peça conhece e o nosso leitor não, e que por isso nunca veio da pessoa. */
export const LINHAS_DO_LIMITE = "smallmatrix*";

/** Um pedaço do código: um sinal ou comando, um grupo entre chaves, um texto (que não se mexe) ou um ambiente. */
export type Pedaco =
  | { tipo: "sinal"; s: string }
  | { tipo: "grupo"; dentro: Pedaco[] }
  | { tipo: "cru"; s: string }
  | { tipo: "ambiente"; nome: string; argumento: string; linhas: Pedaco[][][] };

class Partidor {
  i = 0;
  constructor(readonly s: string) {}

  private cru(): string {
    let fundo = 0;
    const inicio = this.i;
    for (; this.i < this.s.length; this.i++) {
      if (this.s[this.i] === "\\") this.i++;
      else if (this.s[this.i] === "{") fundo++;
      else if (this.s[this.i] === "}" && --fundo === 0) return this.s.slice(inicio, ++this.i);
    }
    return this.s.slice(inicio);
  }

  /** Uma parte de `\qty[…]{…}{…}`, com as chaves dela. */
  private parteCrua(saida: Pedaco[], primeira: boolean) {
    this.pularEspacos();
    const opcoes = primeira ? /^\[[^\]]*\]\s*(?=\{)/.exec(this.s.slice(this.i)) : null;
    if (opcoes) {
      saida.push({ tipo: "cru", s: opcoes[0].trim() });
      this.i += opcoes[0].length;
    }
    const c = this.s[this.i];
    if (c === "{") return void saida.push({ tipo: "cru", s: this.cru() });
    if (c === undefined || /[}&]/.test(c)) return;
    const [uma] = /^(?:\\(?:[a-zA-Z]+|[^])|[^])/u.exec(this.s.slice(this.i, this.i + 60)) as RegExpExecArray;
    if (uma === "\\\\" || uma === "\\end") return;
    this.i += uma.length;
    saida.push({ tipo: "cru", s: `{${uma}}` });
  }

  private pularEspacos() {
    while (/\s/.test(this.s[this.i] ?? "")) this.i++;
  }

  /** Os pedaços até a chave que fecha ou, com `ambiente`, até o `&`, o `\\` ou o `\end` (que ficam para quem chamou). */
  lista(ambiente: boolean): Pedaco[] {
    const saida: Pedaco[] = [];
    while (this.i < this.s.length) {
      const c = this.s[this.i];
      if (c === "}") return saida;
      if (c === "{") {
        this.i++;
        saida.push({ tipo: "grupo", dentro: this.lista(false) });
        this.i++;
        continue;
      }
      if (c === "&" && ambiente) return saida;
      if (c !== "\\") {
        const letra = String.fromCodePoint(this.s.codePointAt(this.i) as number);
        this.i += letra.length;
        saida.push({ tipo: "sinal", s: letra });
        continue;
      }
      const comando = (/^\\(?:[a-zA-Z]+|[^])?/u.exec(this.s.slice(this.i, this.i + 60)) as RegExpExecArray)[0];
      if (ambiente && (comando === "\\\\" || comando === "\\end")) return saida;
      this.i += comando.length;
      if (comando === "\\begin") saida.push(this.ambiente());
      else {
        saida.push({ tipo: "sinal", s: comando });
        if (DE_TEXTO.has(comando)) {
          this.pularEspacos();
          if (this.s[this.i] === "{") saida.push({ tipo: "cru", s: this.cru() });
        }
        for (let n = PARTES_CRUAS.get(comando) ?? 0, k = n; k > 0; k--) this.parteCrua(saida, k === n);
      }
    }
    return saida;
  }

  private ambiente(): Pedaco {
    this.pularEspacos();
    const nome = this.cru().slice(1, -1).trim();
    const posicao = /^\s*\[[tbc]\]/.exec(this.s.slice(this.i, this.i + 20));
    if (posicao) this.i += posicao[0].length;
    let argumento = "";
    if (nome === "array" || /^align(ed)?at\*?$/.test(nome)) {
      this.pularEspacos();
      argumento = this.cru();
    } else if (nome === LINHAS_DO_LIMITE && this.s[this.i] === "[") {
      this.i = this.s.indexOf("]", this.i) + 1;
    }
    const linhas: Pedaco[][][] = [];
    for (;;) {
      const celulas: Pedaco[][] = [];
      for (;;) {
        celulas.push(this.lista(true));
        // Uma chave a mais: o código não se lê, e aqui só não se pode parar para sempre.
        if (this.s[this.i] === "}") this.i++;
        if (this.s[this.i] !== "&") break;
        this.i++;
      }
      linhas.push(celulas);
      if (this.s.startsWith("\\\\", this.i)) {
        this.i += 2;
        if (this.s[this.i] === "*") this.i++;
        const extra = /^\[\s*-?\d*(?:[.,]\d+)?\s*[a-z]{2}\s*\]/.exec(this.s.slice(this.i, this.i + 30));
        if (extra) this.i += extra[0].length;
        continue;
      }
      if (this.s.startsWith("\\end", this.i)) {
        this.i += 4;
        this.pularEspacos();
        this.cru();
      }
      return { tipo: "ambiente", nome, argumento, linhas };
    }
  }
}

export function partir(codigo: string): Pedaco[] {
  const p = new Partidor(codigo);
  const saida: Pedaco[] = [];
  while (p.i < codigo.length) {
    saida.push(...p.lista(false));
    if (p.i < codigo.length) {
      saida.push({ tipo: "sinal", s: "}" });
      p.i++;
    }
  }
  return saida;
}

export const sinal = (s: string): Pedaco => ({ tipo: "sinal", s });
export const grupo = (dentro: Pedaco[]): Pedaco => ({ tipo: "grupo", dentro });
export const letras = (s: string): Pedaco => grupo([...s].map(sinal));
export const ehSinal = (p: Pedaco | undefined, s?: string): p is { tipo: "sinal"; s: string } => p?.tipo === "sinal" && (s === undefined || p.s === s);
export const ehEspaco = (p: Pedaco | undefined): boolean => p?.tipo === "sinal" && /^\s$/.test(p.s);
export const vazia = (l: readonly Pedaco[]): boolean => l.every(ehEspaco);
export const semPontas = (l: readonly Pedaco[]): Pedaco[] => {
  let de = 0;
  let ate = l.length;
  while (de < ate && ehEspaco(l[de])) de++;
  while (ate > de && ehEspaco(l[ate - 1])) ate--;
  return l.slice(de, ate);
};

export function escrever(l: readonly Pedaco[]): string {
  let s = "";
  for (const p of l) {
    const parte =
      p.tipo === "sinal" || p.tipo === "cru"
        ? p.s
        : p.tipo === "grupo"
          ? `{${escrever(p.dentro)}}`
          : `\\begin{${p.nome}}${p.argumento}${p.linhas.map((celulas) => celulas.map((c) => escrever(c)).join("&")).join("\\\\")}\\end{${p.nome}}`;
    // Um comando de letras e a letra seguinte se juntariam noutro comando; dois espaços seguidos não dizem nada.
    if (/\\[a-zA-Z]+$/.test(s) && /^[a-zA-Z]/.test(parte) && !/\\\\[a-zA-Z]*$/.test(s)) s += " ";
    s += parte;
  }
  return s;
}

/** O argumento que começa em `i` (um grupo, ou só a peça seguinte), e onde ele acaba. */
export function argumento(l: readonly Pedaco[], i: number): { dentro: Pedaco[]; fim: number } | null {
  while (ehEspaco(l[i])) i++;
  const p = l[i];
  if (!p) return null;
  return { dentro: p.tipo === "grupo" ? p.dentro : [p], fim: i + 1 };
}
