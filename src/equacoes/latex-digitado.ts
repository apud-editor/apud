import { valeDe, type Atalho } from "./atalhos";
import { EFEITOS } from "./catalogo";
import { SINAL_DA_TECLA } from "./escrever";
import { lerCodigo } from "./ler";
import { abreALista, dentroDeUmaLista, ehConta, fechaAoContrario, fechaOPar, semMarcas, SINAL_DO_LADO, UM_LADO } from "./pares";

// Quem escreve em LaTeX sem parar (R27a-2): `\frac{1}{2}`, letra por letra. A partir do primeiro `{` (ou de um `\left`, de um
// `\begin`…), o que se digita é código, e quem o entende é o nosso leitor, e não uma imitação dele com o cursor da peça. Aqui fica
// o código em dois pedaços, o de antes e o de depois do cursor, com o que falta fechar já no de depois. Sem tela: a peça só o mostra.
//
// O que se escreve é o que se guarda: `(` é um parêntese comum, `x_ij` é "x com índice i, vezes j", `/` é uma barra. É assim que o
// LaTeX lê, e é o que a pessoa espera de quem abriu uma chave.
//
// O par que a tecla abriu antes da primeira chave ("S(" e então `\mathbf{`) chega aqui com o lado que fecha já depois do cursor, e com
// uma marca (pares.ts). O `)` que a pessoa digita passa por cima dele, e não entra de novo.

/** Marca o lugar do cursor num código que se vai mostrar. Uma letra que ninguém digita. */
export const CURSOR = "\ua66e";

const TEXTOS = new Set(["\\text", "\\textrm", "\\textnormal", "\\mbox", "\\textit", "\\textbf", "\\textsf", "\\texttt", "\\textmd", "\\textup", "\\operatorname"]);
const CRUS = new Set([...EFEITOS].flatMap(([comando, { faz }]) => (faz === "medida" || faz === "quimica" ? [comando] : [])));
/** Os que aceitam um `[…]` antes do `{…}`. */
const COM_COLCHETE = /\\(?:sqrt|x[a-zA-Z]*(?:arrow|mapsto|harpoons))$/;
const NO_FIM_DE_UM_COMANDO = /(?:^|[^\\])(?:\\\\)*\\[a-zA-Z]+$/;
/** Os comandos que fecham um par, pelo sinal do teclado. */
const FECHAM = new Set(["\\}", "\\rbrace", "\\rbrack", "\\rvert"]);
/** `\left(` e o que o fecha, também com a marca. */
const ABRIU_O_PAR = /^(?:\\m?left\s*(?:\\[a-zA-Z]+|\\?[^a-zA-Z\\])|\\begin\{[^}]*\})\s*$/;
const A_DIREITA = /^\\m?right\s*(?:\\[a-zA-Z]+|\\?[^a-zA-Z\\])/;

interface Aberto {
  /** Onde abriu. */
  de: number;
  /** "par": o que a tecla abriu (pares.ts). */
  tipo: "{" | "[" | "left" | "par" | "begin";
  fecha: string;
  /** De um par: o sinal que o abre, e onde começa o que está dentro. */
  abre?: string;
  dentro?: number;
  texto?: boolean;
  /** Uma medida ou uma reação: o que está dentro tem uma escrita própria, e entra letra por letra. */
  cru?: boolean;
  /** Aqui o `\\` separa linhas. */
  linhas?: boolean;
}

/** O que está aberto no fim de um código. */
function abertos(codigo: string): Aberto[] {
  const pilha: Aberto[] = [];
  let comando = "";
  let fechouCru = -1;
  for (let i = 0; i < codigo.length; ) {
    const topo = pilha[pilha.length - 1];
    const de = i;
    if (codigo[i] === "\\") {
      const c = (/^\\(?:[a-zA-Z]+|[^])?/.exec(codigo.slice(i, i + 60)) as RegExpExecArray)[0];
      i += c.length;
      comando = c;
      if (topo?.texto || topo?.cru) continue;
      if (/^\\m?(?:left|right)$/.test(c)) {
        const lado = UM_LADO.exec(codigo.slice(i))?.[0] ?? "";
        i += lado.length;
        if (c === "\\left") pilha.push({ de, tipo: "left", fecha: "\\right.", abre: lado.trim(), dentro: i });
        else if (c === "\\mleft") pilha.push({ de, tipo: "par", fecha: "\\mright.", abre: lado.trim(), dentro: i });
        else if (topo?.tipo === "left" || topo?.tipo === "par") pilha.pop();
      } else if (c === "\\begin" || c === "\\end") {
        const nome = /^\{([^}]*)\}/.exec(codigo.slice(i));
        if (!nome) continue;
        i += nome[0].length;
        if (c === "\\begin") pilha.push({ de, tipo: "begin", fecha: `\\end{${nome[1]}}`, linhas: true });
        else if (topo?.tipo === "begin") pilha.pop();
      }
      continue;
    }
    const c = codigo[i++];
    if (c === "{") pilha.push({ de, tipo: "{", fecha: "}", texto: topo?.texto || TEXTOS.has(comando), cru: topo?.cru || CRUS.has(comando) || fechouCru === de, linhas: comando === "\\substack" });
    else if (c === "}" && topo?.tipo === "{") {
      pilha.pop();
      // A segunda parte da medida: `\qty{5}{m}`.
      if (topo.cru && !pilha[pilha.length - 1]?.cru) fechouCru = codigo[i] === "{" ? i : -1;
    }
    else if (c === "[" && !topo?.texto && COM_COLCHETE.test(comando)) pilha.push({ de, tipo: "[", fecha: "]" });
    else if (c === "]" && topo?.tipo === "[") pilha.pop();
    if (!/\s/.test(c)) comando = "";
  }
  return pilha;
}

/** O que falta para o código de antes do cursor ser lido: quantos `{}`. Null: nem assim ele se lê. */
function quantasFaltam(antes: string, atalhos: readonly Atalho[]): number | null {
  const faltas = faltasDe(atalhos);
  const sabido = faltas.get(antes);
  if (sabido !== undefined) return sabido;
  const fecho = abertos(antes)
    .reverse()
    .map((a) => a.fecha + "{}".repeat(faltamDepois(antes.slice(0, a.de), a.tipo, atalhos)))
    .join("");
  let quantas: number | null = null;
  for (let n = 0; n <= 3 && quantas === null; n++) {
    const codigo = antes + "{}".repeat(n) + fecho;
    if (!codigo.trim() || ler(codigo, atalhos).formula) quantas = n;
  }
  if (faltas.size > 500) faltas.clear();
  faltas.set(antes, quantas);
  return quantas;
}
/** O que já se contou, para cada lista de atalhos: com outra, o mesmo código pode pedir outras caixas. */
const contadas = new WeakMap<readonly Atalho[], Map<string, number | null>>();
function faltasDe(atalhos: readonly Atalho[]): Map<string, number | null> {
  let m = contadas.get(atalhos);
  if (!m) contadas.set(atalhos, (m = new Map()));
  return m;
}
const NENHUM: readonly Atalho[] = [];
const ler = (marcado: string, atalhos: readonly Atalho[]) => {
  const codigo = semMarcas(marcado, atalhos);
  return lerCodigo(valeDe(codigo, atalhos) ?? codigo);
};

/** Depois de fechar o que se abriu ali, quantas caixas ainda faltam: depois do numerador, o denominador. */
function faltamDepois(antes: string, tipo: Aberto["tipo"], atalhos: readonly Atalho[]): number {
  if (tipo === "left" || tipo === "par" || tipo === "begin") return 0;
  return Math.max(0, (quantasFaltam(antes, atalhos) ?? 0) - (tipo === "{" ? 1 : 0));
}

/** Onde abriu o `[` que fecha no fim. */
const abreEm = (s: string): number => s.lastIndexOf("[");

/** Um comando e a letra que vem depois dele não se juntam. */
const juntar = (a: string, b: string): string => (NO_FIM_DE_UM_COMANDO.test(a) && /^[a-zA-Z]/.test(b) ? `${a} ${b}` : a + b);

export class LatexDigitado {
  constructor(
    public antes = "",
    public depois = "",
    private readonly atalhos: readonly Atalho[] = NENHUM,
  ) {}

  /** O cursor está dentro de uma medida ou de uma reação. */
  get noCru(): boolean {
    return !!this.topo?.cru;
  }

  /** O cursor está dentro de um `\text{…}`. */
  get noTexto(): boolean {
    return !!this.topo?.texto;
  }

  private get topo(): Aberto | undefined {
    const p = abertos(this.antes);
    return p[p.length - 1];
  }

  /** Uma tecla. Falso: ali ela não faz sentido (uma chave que não abriu, um expoente sobre outro). */
  tecla(c: string): boolean {
    const { topo } = this;
    if (topo?.cru) {
      if (c === "}") return this.passar("}");
      if (c === "{") return this.abrir("{", "}");
      this.antes += c;
      return true;
    }
    if (topo?.texto) {
      if (c === "}") return this.passar("}");
      if (c === "{") return this.abrir("{", "}");
      this.antes += /[%#&$_^~]/.test(c) ? `\\${c}` : c;
      return true;
    }
    if (/\s/.test(c)) {
      if (NO_FIM_DE_UM_COMANDO.test(this.antes)) this.antes += " ";
      return true;
    }
    if (c === "{") {
      // A caixa que já está ali, à espera: `\frac{1}` e o `{}` do denominador.
      if (this.depois.startsWith("{}") && quantasFaltam(this.antes, this.atalhos)) {
        this.antes += "{";
        this.depois = this.depois.slice(1);
        return true;
      }
      return this.abrir("{", `}${"{}".repeat(faltamDepois(this.antes, "{", this.atalhos))}`);
    }
    if (c === "}") return topo?.tipo === "{" && this.passar("}");
    if (c === "[" && COM_COLCHETE.test(this.antes)) return this.abrir("[", `]${"{}".repeat(faltamDepois(this.antes, "[", this.atalhos))}`);
    if (c === "]" && topo?.tipo === "[") return this.passar("]");
    if (this.passarDoPar(c)) return true;
    if (c === "&") {
      this.antes += topo?.tipo === "begin" ? "&" : "\\&";
      return true;
    }
    if (c === "^" || c === "_" || c === "'") {
      const de = quantasFaltam(this.antes, this.atalhos);
      this.antes += c;
      if (de === null || quantasFaltam(this.antes, this.atalhos) !== null) return true;
      this.antes = this.antes.slice(0, -1);
      return false;
    }
    if (/[0-9]/.test(c)) this.virgulaDeAntes();
    this.gastarACaixa();
    this.antes = juntar(this.antes, /[%#$]/.test(c) ? SINAL_DA_TECLA[c] : c);
    this.virgulasDaConta();
    return true;
  }

  /**
   * O número que começa depois de uma vírgula diz o que ela é: decimal ("2,5") ou, entre parênteses ou chaves, a de uma lista
   * ("f(1, 2)"), que leva um espaço, porque a colada se lê como decimal. Com o terceiro número ("1,2,3"), era uma lista.
   */
  private virgulaDeAntes() {
    const lista = /([0-9])(?:\{,\}|, ?)([0-9]+,)$/;
    if (lista.test(this.antes)) this.antes = this.antes.replace(lista, "$1,$2");
    else if (/[0-9],$/.test(this.antes)) this.antes = this.antes.slice(0, -1) + (dentroDeUmaLista(soOsSinais(this.antes.slice(0, -1))) ? ", " : "{,}");
  }

  /** "(2,5\pm": o sinal diz que aquilo era um número, e não uma lista. */
  private virgulasDaConta() {
    const pecas = emSinais(this.antes);
    const sinais = pecas.map((p) => p.sinal).join("");
    if (!/[±;+\-×]$/.test(sinais) || !ehConta(sinais)) return;
    const de = pecas[abreALista(sinais)].onde;
    let fundo = 0;
    const trecho = this.antes.slice(de);
    this.antes =
      this.antes.slice(0, de) +
      trecho.replace(/[()[\]]|\\[{}]|(?<![0-9]|[0-9], ?)([0-9]+), ([0-9]+)(?![0-9]|, ?[0-9])/g, (s, a?: string, b?: string) => {
        if (a !== undefined) return fundo > 1 ? s : `${a}{,}${b}`;
        fundo += /[([{]$/.test(s) ? 1 : -1;
        return s;
      });
  }

  /** `{`, `\left(`, `\begin{pmatrix}`: abre, e o que fecha já fica depois do cursor. */
  abrir(abre: string, fecha: string): true {
    this.antes += abre;
    this.depois = fecha + this.depois;
    return true;
  }

  /** O que se digitou para fechar já estava ali: o cursor passa dele. */
  private passar(fecha: string): boolean {
    if (!this.depois.startsWith(fecha)) return false;
    this.antes += fecha;
    this.depois = this.depois.slice(fecha.length);
    return true;
  }

  /**
   * O `)` do par que a tecla abriu já está depois do cursor: a tecla passa dele. Falso: ela fecha outra coisa, ou é uma letra. Um
   * parêntese comum aberto lá dentro fecha antes; e no `\left(` que a pessoa escreveu, só o sinal igual passa.
   */
  private passarDoPar(c: string): boolean {
    const { topo } = this;
    const direita = /^\\m?right/.exec(this.depois);
    if (!direita || (topo?.tipo !== "par" && topo?.tipo !== "left")) return false;
    const abre = SINAL_DO_LADO[topo.abre ?? ""];
    const lado = UM_LADO.exec(this.depois.slice(direita[0].length))?.[0] ?? "";
    const igual = SINAL_DO_LADO[lado.trim()] === c;
    const aoContrario = c === "[" && topo.tipo === "par" && fechaAoContrario(`[${soOsSinais(this.antes.slice(topo.dentro))}`);
    if (!abre || (!fechaOPar(abre, c) && !(abre === "[" && aoContrario)) || (topo.tipo === "left" && (!igual || c === "|"))) return false;
    const dentro = this.antes.slice(topo.dentro);
    if (c === "|" ? !dentro.trim() : sobraAberto(dentro, c)) return false;
    this.antes += direita[0] + (igual ? lado : c);
    this.depois = this.depois.slice(direita[0].length + lado.length);
    return true;
  }

  /** `\right)` e `\end{…}`. O lado que fecha é o que a pessoa escreveu. */
  fechar(texto: string): boolean {
    const { topo } = this;
    if (/^\\end/.test(texto)) return topo?.tipo === "begin" && this.passar(topo.fecha);
    const direita = /^\\m?right/.exec(this.depois);
    if ((topo?.tipo !== "left" && topo?.tipo !== "par") || !direita) return false;
    const lado = UM_LADO.exec(this.depois.slice(direita[0].length))?.[0].length ?? 0;
    this.antes += topo.tipo === "par" ? texto.replace("\\right", "\\mright") : texto;
    this.depois = this.depois.slice(direita[0].length + lado);
    return true;
  }

  /**
   * O Backspace: desfaz a última coisa digitada. A chave que fechou se abre de novo, e um comando sai inteiro. Falso: ali não há o
   * que apagar deste lado, e o apagar é o da peça.
   */
  apagar(): boolean {
    const { antes, depois, topo } = this;
    const tirar = (quantas: number, resto = depois) => ((this.antes = antes.slice(0, antes.length - quantas)), (this.depois = resto), true);
    if (!antes.trim()) return false;
    if (topo?.cru && !antes.endsWith("{")) return antes.endsWith("}") ? tirar(1, `}${depois}`) : tirar([...antes].pop()?.length ?? 1);
    if (topo?.texto && !antes.endsWith("{")) return tirar(/\\[^a-zA-Z]$/.test(antes) ? 2 : [...antes].pop()?.length ?? 1);
    // A que acabou de abrir leva a que a fecha, e as caixas que vieram com ela.
    const abriu = topo && (topo.tipo === "{" || topo.tipo === "[" ? antes.length === topo.de + 1 : ABRIU_O_PAR.test(antes.slice(topo.de)));
    if (topo && abriu) {
      const fecha = topo.tipo === "left" || topo.tipo === "par" ? (A_DIREITA.exec(depois)?.[0] ?? null) : depois.startsWith(topo.fecha) ? topo.fecha : null;
      if (fecha === null) return false;
      let resto = depois.slice(fecha.length);
      for (let n = topo.tipo !== "{" && topo.tipo !== "[" ? 0 : faltamDepois(antes.slice(0, topo.de), topo.tipo, this.atalhos); n > 0 && resto.startsWith("{}"); n--) resto = resto.slice(2);
      return tirar(antes.length - topo.de, resto);
    }
    const s = antes.trimEnd();
    const sobra = antes.length - s.length;
    const fechou = /(?:\\m?right\s*(?:\\[a-zA-Z]+|\\?[^a-zA-Z\\])|\\end\{[^}]*\})$/.exec(s)?.[0];
    if (fechou) return tirar(fechou.length + sobra, fechou + depois);
    const comando = /\\(?:[a-zA-Z]+|[^])$/.exec(s)?.[0];
    if (comando && NO_FIM_DE_UM_COMANDO.test(s)) return tirar(comando.length + sobra);
    if (s.endsWith("{,}")) return tirar(3 + sobra);
    if (comando && comando.length === 2 && /(?:^|[^\\])(?:\\\\)*\\[^]$/.test(s)) return tirar(2 + sobra);
    if (s.endsWith("}") || (s.endsWith("]") && COM_COLCHETE.test(s.slice(0, abreEm(s))))) return tirar(1 + sobra, s.slice(-1) + depois);
    return tirar(([...s].pop()?.length ?? 1) + sobra);
  }

  comando(comando: string) {
    if (FECHAM.has(comando) && this.passarDoPar(SINAL_DO_LADO[comando])) return;
    this.gastarACaixa();
    this.antes += comando;
    this.virgulasDaConta();
  }

  /** `\frac{1}2`: o que se escreve sem abrir a chave é o denominador, e a caixa que o esperava sai. */
  private gastarACaixa() {
    if (this.depois.startsWith("{}") && quantasFaltam(this.antes, this.atalhos)) this.depois = this.depois.slice(2);
  }

  /** O `\\`: a linha seguinte. Falso: ali não há linhas. */
  linha(): boolean {
    if (!this.topo?.linhas) return false;
    this.antes += "\\\\";
    return true;
  }

  /** O que falta para ele se ler, quando está pela metade. */
  erro(): string | null {
    return this.vista() ? null : (ler(this.antes + this.depois, this.atalhos).erro?.motivo ?? null);
  }

  /** O código como ele está, com as caixas que faltam vazias. Null: pela metade, ele não se lê. */
  codigo(): string | null {
    return this.vista()?.codigo ?? null;
  }

  /** O mesmo, e com o cursor marcado. `marcado` e `comCursor` levam a marca dos pares abertos pela tecla. */
  vista(): { codigo: string; marcado: string; comCursor: string } | null {
    const faltam = quantasFaltam(this.antes, this.atalhos);
    if (faltam === null) return null;
    // Dentro de uma reação a peça não põe o cursor: ele fica logo depois dela.
    const pilha = abertos(this.antes);
    const reacao = pilha.findIndex((a) => a.cru);
    if (reacao >= 0 && /\\ce\s*$/.test(this.antes.slice(0, pilha[reacao].de))) {
      const fim = pilha.length - reacao - 1;
      return this.lida(this.antes + this.depois, `${this.antes}${this.depois.slice(0, fim + 1)}${CURSOR}${this.depois.slice(fim + 1)}`);
    }
    // O denominador que já estava ali é o que falta.
    if (faltam && this.depois.startsWith("{")) return this.lida(this.antes + this.depois, `${this.antes}{${CURSOR}${this.depois.slice(1)}`);
    if (faltam) return this.lida(this.antes + "{}".repeat(faltam) + this.depois, `${this.antes}{${CURSOR}}${"{}".repeat(faltam - 1)}${this.depois}`);
    return this.lida(juntar(this.antes, this.depois), this.antes + CURSOR + this.depois);
  }

  private lida(marcado: string, comCursor: string) {
    return !marcado.trim() || ler(marcado, this.atalhos).formula ? { codigo: semMarcas(marcado, this.atalhos).trim(), marcado: marcado.trim(), comCursor } : null;
  }

  /** O código pela metade, como ele está. */
  cru(): string {
    return semMarcas(this.antes + this.depois, this.atalhos);
  }
}

const DE_CONTA: Readonly<Record<string, string>> = { "\\pm": "±", "\\mp": "±", "\\times": "×", "\\cdot": "×", "·": "×", "*": "×" };

/** O código com um sinal por peça e o lugar de cada um, só com os parênteses, os colchetes e as chaves que se veem. */
const emSinais = (codigo: string): { sinal: string; onde: number }[] =>
  [...codigo.matchAll(/\\(?:[a-zA-Z]+ ?|[^])|[^]/gu)].flatMap((m) => {
    const c = m[0].trim();
    if (!c || c === "{" || c === "}" || /^\\m?(?:left|right)$/.test(c)) return [];
    return [{ sinal: SINAL_DO_LADO[c] ?? DE_CONTA[c] ?? (c.length > 1 && c[0] === "\\" ? "x" : c), onde: m.index }];
  });
const soOsSinais = (codigo: string): string => emSinais(codigo).map((p) => p.sinal).join("");

/** Há um parêntese (ou uma chave de conjunto) comum ainda aberto neste pedaço: é ele que a tecla fecha. */
function sobraAberto(dentro: string, c: string): boolean {
  const [abre, fecha] = c === "}" ? [/\\(?:\{|lbrace(?![a-zA-Z]))/g, /\\(?:\}|rbrace(?![a-zA-Z]))/g] : [/[([]/g, /[)\]]/g];
  const solto = dentro.replace(/\\m?(?:left|right)\s*[([\])]/g, "");
  return (solto.match(abre)?.length ?? 0) > (solto.match(fecha)?.length ?? 0);
}
