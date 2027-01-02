// O campo da fórmula aberta (R27a-2): a MathLive com o jeito de escrever do Apud. É o único lugar que mexe por dentro dela (o
// `_mathfield`), que pode mudar numa versão nova: o teste do navegador (testes/navegador/equacoes.test.ts) passa por tudo daqui.
//
// Quem manda no código é o trabalho: a cada mudança o campo o entrega (`aoMudar`), e recebe de volta o que o desfazer mudar
// (`por`). Ele não tem histórico próprio. As teclas são nossas: a MathLive recebe só as setas, o apagar e a seleção.

import { temDefinicoes, valeDe, type Atalho } from "./atalhos";
import { EFEITOS } from "./catalogo";
import { Disfarces, jeitoDoAlfabeto, RETAS, sinalDaUnidade, sinalDoNumero } from "./disfarces";
import { palavraCompleta, semTeclaMorta, SINAL_DA_TECLA, sinalCompleto } from "./escrever";
import { daPeca, daPecaMarcado, emConta, mesmaFormula, paraAPeca, semConta } from "./ida-e-volta";
import { CURSOR, LatexDigitado } from "./latex-digitado";
import { lerCodigo, semCifroes } from "./ler";
import { dentroDeUmaLista, ehConta, fechaAoContrario, fechaOPar, semMarcas, SINAL_DO_LADO } from "./pares";
import { macrosDaPeca, type CampoDaPeca, type Peca } from "./peca";
import { codigoEmTexto } from "./texto";

/** Um pedaço da fórmula, por dentro da MathLive. Só o que usamos. */
interface Atomo {
  type: string;
  command?: string;
  /** O que o comando recebeu: num `\\class`, o primeiro é o nome. */
  args?: readonly unknown[];
  value?: string;
  parent?: Atomo;
  parentBranch?: string | [number, number];
  /** Um símbolo feito de outros (`\\dots`): o cursor não para dentro dele. */
  captureSelection?: boolean;
  isFirstSibling: boolean;
  isLastSibling: boolean;
  leftSibling: Atomo;
  rightSibling?: Atomo;
  firstChild: Atomo;
  lastChild: Atomo;
  body?: Atomo[];
  children: Atomo[];
  isDirty: boolean;
  verbatimLatex?: string;
  leftDelim?: string;
  rightDelim?: string;
  environmentName?: string;
  rows?: Atomo[][][];
  rowCount: number;
  colCount: number;
  addRowAfter(linha: number): void;
  removeRow(linha: number): void;
  getCell(linha: number, coluna: number): Atomo[] | undefined;
  branch(ramo: string | [number, number]): Atomo[] | undefined;
  removeBranch(ramo: string): Atomo[];
  addChildrenAfter(filhos: Atomo[], depois: Atomo): void;
  removeChild(filho: Atomo): void;
}

interface Modelo {
  at(i: number): Atomo;
  offsetOf(a: Atomo): number;
  position: number;
  lastOffset: number;
  root: Atomo;
  selectionIsCollapsed: boolean;
  parentEnvironment?: Atomo;
}

/** Onde o cursor está, para a linha de ferramentas saber o que mostrar. */
export interface LugarNaFormula {
  /** A peça de várias linhas mais de dentro: a conta, a matriz ou o sistema (a função por partes também). */
  onde: "conta" | "matriz" | "sistema" | null;
  /** O ambiente da matriz do cursor ("pmatrix"), que diz a borda dela. */
  ambiente: string | null;
  linhas: number;
  colunas: number;
  /** Há letras selecionadas: os botões de negrito, seta, barra, chapéu, ponto e til. */
  letras: boolean;
  /** O cursor está na caixa de uma medida: ali, um número pela metade ("9,") ainda não é um erro. */
  medida: boolean;
}

/** Uma peça que não se muda dentro do desenho, com o código da fórmula em volta dela. */
export interface PecaFechada {
  /** O código dela: `\\ce{H2O}`, `\\dobro{x}`. */
  peca: string;
  antes: string;
  depois: string;
}

export const LUGAR_NENHUM: LugarNaFormula = { onde: null, ambiente: null, linhas: 1, colunas: 1, letras: false, medida: false };

export interface OpcoesDoCampo {
  codigo: string;
  naFrase: boolean;
  /** A fórmula mudou. `passo`: começa um passo novo do desfazer. */
  aoMudar: (codigo: string, passo: boolean) => void;
  /** O cursor passou da ponta (as setas) ou a pessoa apertou Esc. */
  aoSair: (para: "antes" | "depois") => void;
  /** O Tab passou da última parte (ou o Shift+Tab, da primeira). Sem isto, é como sair pelas setas. */
  aoPassarPeloTab?: (passo: 1 | -1) => void;
  aoDesfazer: () => void;
  aoRefazer: () => void;
  /** A pessoa digitou `\`: a busca abre com ele. */
  aoPedirABusca: () => void;
  /** O cursor mudou de lugar, ou a fórmula mudou. */
  aoMover: (lugar: LugarNaFormula) => void;
  /** O código colado não se entende. */
  aoRecusar: (motivo: string) => void;
  /** Os atalhos da pessoa, os de agora. */
  atalhos?: () => readonly Atalho[];
  /** A pessoa clicou numa peça que se muda por fora do desenho (uma reação, um atalho fechado), ou acabou de pô-la vazia. */
  aoAbrirAFechada?: (p: PecaFechada) => void;
  /** Colaram-se definições de atalhos (`\\newcommand`). */
  aoDefinir?: (texto: string) => void;
}

const MATRIZES = new Set(["matrix", "pmatrix", "bmatrix", "Bmatrix", "vmatrix", "Vmatrix", "smallmatrix", "array"]);
const SISTEMAS = new Set(["cases", "dcases", "rcases"]);
const CONTAS = new Set(["aligned", "gathered"]);

/** Os pares que crescem com o que está dentro (pares.ts). A chave de fechar de cada um, e como ele se escreve. */
const PARES: Readonly<Record<string, { fecha: string; abreLatex: string; fechaLatex: string }>> = {
  "(": { fecha: ")", abreLatex: "(", fechaLatex: ")" },
  "[": { fecha: "]", abreLatex: "[", fechaLatex: "]" },
  "{": { fecha: "}", abreLatex: "\\{", fechaLatex: "\\}" },
  "|": { fecha: "|", abreLatex: "\\lvert ", fechaLatex: "\\rvert " },
};
/** As teclas que ficam com a MathLive: andar e selecionar. O resto é daqui (o apagar dela às vezes não avisa que mudou a fórmula). */
const TECLAS_DELA = [
  ["left", "moveToPreviousChar"],
  ["right", "moveToNextChar"],
  ["up", "moveUp"],
  ["down", "moveDown"],
  ["shift+[ArrowLeft]", "extendSelectionBackward"],
  ["shift+[ArrowRight]", "extendSelectionForward"],
  ["shift+[ArrowUp]", "extendSelectionUpward"],
  ["shift+[ArrowDown]", "extendSelectionDownward"],
  ["ctrl+[ArrowLeft]", "moveToPreviousWord"],
  ["ctrl+[ArrowRight]", "moveToNextWord"],
  ["shift+ctrl+[ArrowLeft]", "extendToPreviousWord"],
  ["shift+ctrl+[ArrowRight]", "extendToNextWord"],
  ["[Home]", "moveToGroupStart"],
  ["[End]", "moveToGroupEnd"],
  ["ctrl+[Home]", "moveToMathfieldStart"],
  ["ctrl+[End]", "moveToMathfieldEnd"],
  ["shift+[Home]", "extendToGroupStart"],
  ["shift+[End]", "extendToGroupEnd"],
  ["shift+ctrl+[Home]", "extendToMathFieldStart"],
  ["shift+ctrl+[End]", "extendToMathFieldEnd"],
  ["ctrl+a", "selectAll"],
] as const;

/** O que se copia de uma fórmula que usa atalhos: o código dela e o que ele vale. */
const FORMULA_COPIADA = "application/x-apud-formula";
const DIGITO = /^[0-9]$/;
const LETRA = /^\p{L}$/u;
/** Um conjunto (ℝ) e uma letra caligráfica são de uma letra só. */
const DE_UMA_LETRA = /^\\(?:mathbb|mathds|mathcal|mathscr|mathfrak)$/;
/** O que termina um expoente, um índice ou um denominador escritos à mão ("x^2 +" segue fora do expoente). */
const TERMINA = /^[+\-=<>,;:*/!]$/;
/** O modo de fórmula se diz sempre: com o cursor num `\text`, ela escreveria o código em letras. */
const TROCAR = { silenceNotifications: true, selectionMode: "after", mode: "math" } as const;

/** O estilo dentro do campo: as cores do tema e o disfarce do negrito inclinado (ida-e-volta.ts). */
const ESTILO = `
.ML__text{font-family:inherit;background:none!important}
.apud-negrito-inclinado,.apud-negrito-inclinado *,.apud-negrito-inclinado-bm,.apud-negrito-inclinado-bm *{font-weight:700}
.ML__center[style*="margin-left"]:has(> span > span > .ML__stretchy){margin-left:0!important}
[part=menu-toggle],[part=virtual-keyboard-toggle]{display:none!important}
[part=container]{overflow:visible;padding:0}
[part=content]{padding:0;overflow:visible;justify-content:center}
`;

/** Uma parte da fórmula que uma tecla abriu: o expoente, o índice, o denominador. */
interface Parte {
  pai: Atomo;
  ramo: string | [number, number];
  /** A que estava aberta em volta dela: em "e^-x^2", o segundo expoente é do x. */
  dentroDe?: Parte | null;
}

export class CampoDaFormula {
  readonly campo: CampoDaPeca;
  /** Falso: a peça não garante que mudar uma letra não muda o resto. A fórmula se muda pelo código. */
  fiel = true;
  private original: string;
  private entregue: string;
  private calado = false;
  private destruido = false;
  /** Cada letra que se está escrevendo, com o lugar em que ela entrou. */
  private escrito: { c: string; onde: number }[] = [];
  private escritoDe: "palavra" | "sinal" | null = null;
  /** O expoente, o índice ou o denominador que se abriu pela tecla e ainda não acabou. */
  private fresco: Parte | null = null;
  /** O expoente que era só um comando (`x^\\infty`): a tecla seguinte já é de fora dele. */
  private frescoCheio = false;
  /** O código que se está digitando em LaTeX. Enquanto ele existe, é ele que manda, e a peça só o mostra. */
  private latex: LatexDigitado | null = null;
  /** A pessoa já abriu uma chave nesta fórmula: ela escreve em LaTeX, e o que digita vale como código. */
  private emLatex = false;
  /** A linha nova da conta já veio com o "=". Quem escreve em LaTeX ainda digita o dela ("&= c"): é nesta linha que ele não se repete. */
  private igualPosto: { a: Atomo; linha: number } | null = null;
  /** O próximo `{` só abre a caixa em que o cursor já está (`\frac{`). */
  private esperaChave = false;
  /** Onde o cursor estava em cada estado da fórmula: o desfazer o devolve. */
  private cursores = new Map<string, number>();
  /** Cada estado com a marca dos pares que a tecla abriu (pares.ts): o que cresceu encolhe se a fração sair, também depois de desfazer. */
  private marcados = new Map<string, string>();
  private aoVivo: HTMLSpanElement;
  /** Os atalhos da pessoa, as medidas e as reações, como a peça os vê (disfarces.ts). */
  private readonly d: Disfarces;
  private readonly comandosDeSempre: object;
  private readonly lerOsAtalhos: () => readonly Atalho[];
  /** O que a fórmula à vista valia quando se desenhou: um atalho que muda muda o desenho, com o mesmo código. */
  private desenhada = "";

  constructor(
    peca: Peca,
    private readonly lugar: HTMLElement,
    private readonly o: OpcoesDoCampo,
  ) {
    const { MathfieldElement } = peca;
    this.original = this.entregue = o.codigo;
    const nenhum: readonly Atalho[] = [];
    this.lerOsAtalhos = o.atalhos ?? (() => nenhum);
    this.d = new Disfarces(this.lerOsAtalhos);
    const f = (this.campo = new MathfieldElement());
    f.className = "apud-campo-da-formula";
    lugar.append(f);
    // As opções só valem com o campo na página.
    f.mathVirtualKeyboardPolicy = "manual";
    f.popoverPolicy = "off";
    f.environmentPopoverPolicy = "off";
    f.menuItems = [];
    f.smartFence = false;
    f.smartMode = false;
    f.smartSuperscript = false;
    f.removeExtraneousParentheses = false;
    f.letterShapeStyle = "tex";
    f.defaultMode = o.naFrase ? "inline-math" : "math";
    f.maxMatrixCols = 60;
    f.inlineShortcuts = {};
    f.keybindings = TECLAS_DELA.map(([key, command]) => ({ key, command })) as never;
    this.comandosDeSempre = { ...f.macros, ...macrosDaPeca() };
    f.macros = this.comandosDeSempre as never;
    f.placeholderSymbol = "▢";
    // Depois de um vetor em negrito, a letra seguinte é uma letra comum. No meio de "\\mathrm{SQ}", ela continua reta.
    f.onInsertStyle = (_, __, { before, after }) => {
      // Na caixa da unidade, e na de um atalho em negrito, a letra já sai do jeito dela.
      const daCaixa = this.jeitoDaCaixa();
      if (daCaixa) return daCaixa as never;
      const de = this.m.at(before) as unknown as { style?: { variant?: string; variantStyle?: string } } | undefined;
      const ate = this.m.at(after) as unknown as typeof de;
      const igual = before >= 0 && after > before && de?.style?.variant === ate?.style?.variant && de?.style?.variantStyle === ate?.style?.variantStyle;
      return (igual ? { ...de?.style } : {}) as never;
    };
    const estilo = document.createElement("style");
    estilo.textContent = ESTILO;
    f.shadowRoot?.append(estilo);
    this.aoVivo = document.createElement("span");
    this.aoVivo.className = "ap-so-leitor";
    this.aoVivo.setAttribute("role", "status");
    lugar.append(this.aoVivo);
    this.escrever(o.codigo);
    this.conferir(o.codigo);
    this.nomear();
    f.addEventListener("input", this.aoEntrar);
    f.addEventListener("selection-change", this.aoSelecionar);
    f.addEventListener("move-out", this.aoPassarDaPonta);
    f.addEventListener("announce", this.aoAnunciar);
    // Na descida, no elemento de fora: antes de a MathLive ver a tecla.
    for (const [nome, fazer] of this.ouvidos) lugar.addEventListener(nome, fazer as EventListener, true);
  }

  private readonly ouvidos: [string, (ev: never) => void][] = [
    ["keydown", (ev: KeyboardEvent) => this.aoTeclar(ev)],
    ["beforeinput", (ev: InputEvent) => this.aoEscrever(ev)],
    ["compositionstart", (ev: CompositionEvent) => ev.stopPropagation()],
    ["compositionupdate", (ev: CompositionEvent) => ev.stopPropagation()],
    ["compositionend", (ev: CompositionEvent) => this.aoCompor(ev)],
    ["paste", (ev: ClipboardEvent) => this.aoColar(ev)],
    ["copy", (ev: ClipboardEvent) => this.aoCopiar(ev, false)],
    ["cut", (ev: ClipboardEvent) => this.aoCopiar(ev, true)],
    ["click", (ev: MouseEvent) => this.aoClicar(ev)],
  ];

  destruir() {
    if (this.destruido) return;
    this.destruido = true;
    for (const [nome, fazer] of this.ouvidos) this.lugar.removeEventListener(nome, fazer as EventListener, true);
    this.campo.remove();
    this.aoVivo.remove();
  }

  // ---- Por dentro da MathLive ----

  private get m(): Modelo {
    return (this.campo as unknown as { _mathfield: { model: Modelo } })._mathfield.model;
  }

  private get fosso(): HTMLElement | null {
    return this.campo.shadowRoot?.querySelector<HTMLElement>("[part=keyboard-sink]") ?? null;
  }

  private get aqui(): Atomo {
    return this.m.at(this.m.position);
  }

  /** O átomo cuja linha tem o cursor (o pai) e o ramo dele. */
  private noRamo(c: Parte | null): boolean {
    const a = this.aqui;
    return !!c && a.parent === c.pai && String(a.parentBranch) === String(c.ramo);
  }

  /** O ambiente de várias linhas mais de dentro, com a linha e a coluna do cursor. */
  private ambiente(): { a: Atomo; linha: number; coluna: number } | null {
    for (let x: Atomo | undefined = this.aqui; x?.parent; x = x.parent) {
      if (x.parent.type === "array" && Array.isArray(x.parentBranch) && x.parent.environmentName !== "smallmatrix*") return { a: x.parent, linha: x.parentBranch[0], coluna: x.parentBranch[1] };
    }
    return null;
  }

  private porCursor(a: Atomo) {
    this.m.position = this.m.offsetOf(a);
  }

  /** O cursor na célula: na caixa vazia, se ela tem uma, ou no fim. */
  private naCelula(a: Atomo, linha: number, coluna: number) {
    const celula = a.getCell(linha, coluna);
    if (!celula) return;
    const caixa = celula.find((x) => x.type === "placeholder");
    if (caixa) this.selecionar(this.m.offsetOf(caixa) - 1, this.m.offsetOf(caixa));
    else this.porCursor(celula[celula.length - 1]);
  }

  /** Sem o `format`, ela tenta adivinhar se é LaTeX e às vezes escreve o comando em letras. */
  private insere(latex: string, opcoes: { selectionMode?: "placeholder" | "after"; mode?: "text" } = {}): boolean {
    return this.campo.insert(latex, { format: "latex", ...opcoes });
  }

  /** O código do pedaço selecionado. A caixa vazia em que o cursor está não é um pedaço. */
  private pedaco(): string {
    const [de, ate] = this.campo.selection.ranges[0];
    return de === ate || (ate - de === 1 && this.m.at(ate).type === "placeholder") ? "" : this.campo.getValue(de, ate, "latex");
  }

  private selecionar(de: number, ate: number) {
    this.campo.selection = { ranges: [[de, ate]], direction: "forward" };
  }

  // ---- O código ----

  /** O código de agora, como ele se guarda no trabalho. */
  codigo(): string {
    return this.entregue;
  }

  /** O código com a marca dos pares que a tecla abriu: o que volta para a peça. */
  private lerMarcado(): string {
    const latex = daPecaMarcado(this.campo.getValue("latex"), this.original, this.d);
    return semConta(latex) ?? latex;
  }

  /** O código com os atalhos por extenso: o que se diz ao leitor de tela, e o que o nosso leitor entende. */
  private inteiro = (codigo: string): string => valeDe(codigo, this.lerOsAtalhos()) ?? codigo;

  /** O código no jeito da peça. Os comandos que ele inventou precisam estar nela antes. */
  private paraEla(codigo: string): string {
    const pronto = paraAPeca(codigo, this.d);
    this.ensinar();
    return pronto;
  }
  private ensinar() {
    if (!this.d.novas) return;
    this.d.novas = false;
    const { calado } = this;
    this.calado = true;
    try {
      this.campo.macros = { ...this.comandosDeSempre, ...this.d.comandos() } as never;
    } finally {
      this.calado = calado;
    }
  }
  private emConta(): string {
    const pronto = emConta(this.lerMarcado(), this.d);
    this.ensinar();
    return pronto;
  }

  /** Põe um código no campo, sem avisar ninguém. */
  private escrever(codigo: string) {
    this.calado = true;
    try {
      this.campo.setValue(this.paraEla(this.marcados.get(codigo) ?? codigo), TROCAR);
    } finally {
      this.calado = false;
    }
    this.limparEscrita();
  }

  /** O código dividido no cursor, com a marca dos pares. Null: ali não entra letra nenhuma. O campo fica com o que ele tinha. */
  private divididoNoCursor(): [string, string] | null {
    const onde = this.campo.selection;
    let codigo = "";
    this.calado = true;
    try {
      // Uma letra que ninguém digita entra ali, e o código dela se corta em dois.
      this.insere(CURSOR, { selectionMode: "after" });
      codigo = this.lerMarcado();
    } finally {
      this.calado = false;
    }
    // Ela só serviu para isso: sai antes que alguém a guarde.
    this.escrever(this.entregue);
    this.campo.selection = onde;
    const partes = codigo.split(CURSOR);
    return partes.length === 2 ? [partes[0], partes[1]] : null;
  }

  /** A moldura de um atalho mudou, e ele ficou por extenso: o campo se escreve de novo sem o disfarce, com o cursor no lugar. */
  private semODisfarce() {
    this.d.desfez = false;
    this.calado = true;
    try {
      this.insere(CURSOR, { selectionMode: "after" });
      const comCursor = this.lerMarcado();
      this.d.desfez = false;
      this.campo.setValue(this.paraEla(comCursor), TROCAR);
      const { m } = this;
      let onde = m.lastOffset;
      for (let i = 1; i <= m.lastOffset; i++) if (m.at(i).value === CURSOR) onde = i - 1;
      this.campo.setValue(this.paraEla(comCursor.replace(CURSOR, "")), TROCAR);
      m.position = Math.min(onde, m.lastOffset);
    } finally {
      this.calado = false;
    }
  }

  /**
   * A peça devolve esta fórmula igual, mesmo reescrevendo tudo? Apaga-se a lembrança que ela tem do código de cada pedaço, e
   * compara-se a árvore do nosso leitor. Se não, `fiel` fica falso, e quem abre mostra o código.
   */
  private conferir(codigo: string) {
    this.d.semPares = false;
    this.fiel = this.voltaIgual(codigo);
    if (!this.fiel && /[()[\]{|]|brac|vert/.test(codigo)) {
      this.d.semPares = true;
      this.escrever(codigo);
      this.fiel = this.voltaIgual(codigo);
      if (!this.fiel) this.d.semPares = false;
    }
    // Um atalho em cujas caixas a peça se perde entra fechado, e o resto da fórmula continua a se escrever nela.
    if (!this.fiel && !this.d.soFechadas && this.lerOsAtalhos().some((a) => a.caixas)) {
      this.d.soFechadas = true;
      this.escrever(codigo);
      this.fiel = this.voltaIgual(codigo);
      if (!this.fiel) this.d.soFechadas = false;
    }
    this.d.desfez = false;
    this.escrever(codigo);
    this.campo.readOnly = !this.fiel;
  }

  private voltaIgual(codigo: string): boolean {
    if (!codigo.trim()) return true;
    try {
      const sujar = (a: Atomo) => {
        if (a.type !== "macro" && a.type !== "error") a.verbatimLatex = undefined;
        a.children?.forEach(sujar);
      };
      sujar(this.m.root);
      return mesmaFormula(codigo, daPeca(this.campo.getValue("latex"), codigo, this.d), this.lerOsAtalhos());
    } catch {
      return false;
    }
  }

  /** O campo já mostra este código, com o que os atalhos valem hoje. */
  estaComo = (codigo: string): boolean => codigo === this.entregue && this.inteiro(codigo) === this.desenhada;

  /** O código mudou por fora (o desfazer, o painel do código): o campo o mostra, com o cursor onde ele estava nesse estado. */
  por(codigo: string) {
    if (this.estaComo(codigo)) return;
    this.d.soFechadas = false;
    this.latex = null;
    this.original = this.entregue = codigo;
    this.escrever(codigo);
    this.conferir(codigo);
    const cursor = this.cursores.get(codigo);
    this.m.position = Math.min(cursor ?? this.m.lastOffset, this.m.lastOffset);
    this.nomear();
    this.moveu();
  }

  /** Entrega o código, se ele mudou. */
  private entregar(passo = false) {
    if (this.calado || this.destruido) return;
    this.d.desfez = false;
    const marcado = this.lerMarcado();
    const codigo = semMarcas(marcado, this.lerOsAtalhos());
    if (codigo === this.entregue) return;
    if (this.d.desfez) this.semODisfarce();
    this.guardar(codigo, passo, marcado);
    this.moveu();
  }

  private guardar(codigo: string, passo: boolean, marcado = codigo) {
    if (marcado !== codigo) this.marcados.set(codigo, marcado);
    this.cursores.set(this.entregue, this.cursorDeAntes);
    this.entregue = codigo;
    this.cursores.set(codigo, this.m.position);
    this.cursorDeAntes = this.m.position;
    this.nomear();
    this.o.aoMudar(codigo, passo);
  }
  private cursorDeAntes = 0;

  /** Uma mudança nossa: um passo só, por mais voltas que ela dê por dentro. */
  private mudar(fazer: () => void, passo = true) {
    const calado = this.calado;
    this.cursorDeAntes = this.m.position;
    this.calado = true;
    try {
      fazer();
    } finally {
      this.calado = calado;
    }
    this.entregar(passo);
  }

  // ---- O nome para o leitor de tela ----

  private nomear() {
    this.desenhada = this.inteiro(this.entregue);
    const texto = this.entregue.trim() ? codigoEmTexto(this.inteiro(this.entregue)) || this.entregue : "";
    this.fosso?.setAttribute("aria-label", texto ? `Fórmula: ${texto}` : "Fórmula vazia. Digite a fórmula.");
  }

  /** Ela fala inglês: o que se ouve ao andar é o pedaço antes do cursor, no nosso texto. */
  private aoAnunciar = (ev: Event) => {
    ev.preventDefault();
    const { command } = (ev as CustomEvent<{ command: string }>).detail;
    if (command === "plonk" || command === "line" || this.calado) return;
    try {
      const { ranges } = this.campo.selection;
      const [de, ate] = ranges[0];
      const trecho = de === ate ? [Math.max(0, de - 1), de] : [de, ate];
      const texto = trecho[0] === trecho[1] ? "" : codigoEmTexto(this.inteiro(daPeca(this.campo.getValue(trecho[0], trecho[1], "latex"), "", this.d)));
      this.aoVivo.textContent = texto || (this.aqui.type === "placeholder" ? "caixa vazia" : "começo");
    } catch {
      this.aoVivo.textContent = "";
    }
  };

  // ---- O cursor ----

  /** O teclado vai para o campo. Depois de outra caixa ter o cursor, o `focus()` dela não funciona: o de dentro, sim. */
  focar(onde?: "comeco" | "fim" | { x: number; y: number }) {
    this.fosso?.focus({ preventScroll: true });
    if (onde === "comeco") this.m.position = 0;
    else if (onde === "fim") this.m.position = this.m.lastOffset;
    else if (onde) {
      const p = this.campo.getOffsetFromPoint(onde.x, onde.y);
      if (p >= 0) this.m.position = p;
    }
    this.porSeta = null;
    this.aoSelecionar();
    this.cursorDeAntes = this.m.position;
    if (typeof onde === "object" && this.o.aoAbrirAFechada) this.abrirNoPonto(onde.x, onde.y);
  }

  /** Quem recebe o cursor: o elemento de dentro dela, e não ela (o `focus()` dela falha depois que outra caixa teve o cursor). */
  get alvoDoFoco(): HTMLElement | null {
    return this.fosso;
  }

  /** O cursor (ou o que está selecionado), na tela. */
  lugarDoCursor(): DOMRect | null {
    return this.campo.shadowRoot?.querySelector(".ML__caret, .ML__text-caret, .ML__selection")?.getBoundingClientRect() ?? null;
  }

  get temOFoco(): boolean {
    return this.campo.shadowRoot?.activeElement === this.fosso && !!this.fosso;
  }

  private limparEscrita() {
    this.sairDoLatex();
    this.escrito = [];
    this.escritoDe = null;
    this.fresco = null;
    this.frescoCheio = false;
    this.esperaChave = false;
    this.igualPosto = null;
  }

  /** A seta que acabou de andar: é por ela que se sai da conta. */
  private porSeta: string | null = null;

  private aoSelecionar = () => {
    if (this.calado) return;
    if (this.latex) {
      // O aviso da própria mudança chega aqui também: só o que tira o cursor do lugar acaba com a escrita.
      if (this.lugarEscolhido() === this.lugarDoLatex) return this.moveu();
      this.sairDoLatex();
    }
    const seta = this.porSeta;
    this.porSeta = null;
    this.foraDoSimbolo(seta);
    const conta = this.contaDeFora();
    if (conta && this.aqui.parent === this.m.root && this.m.selectionIsCollapsed) {
      // Ao lado da conta não há onde escrever: a seta sai dela, e o clique vai para a ponta mais perto.
      const noFim = this.m.position > 0;
      // Depois que ela acabar de tratar a tecla: sair desmonta o campo, e ela ainda mexe nele.
      if (seta) return queueMicrotask(() => !this.destruido && this.o.aoSair(noFim ? "depois" : "antes"));
      this.dentroDaConta(conta, noFim);
    }
    this.moveu();
  };

  /**
   * Um clique ou uma seta podem pôr o cursor onde a letra apareceria e não entraria no código: dentro de um símbolo feito de outros
   * e na parte de baixo de um `\stackrel`, que não existe. Ele passa adiante (ou para trás, com a seta para a esquerda).
   */
  private foraDoSimbolo(seta: string | null = null) {
    if (!this.m.selectionIsCollapsed) return;
    const paraTras = seta === "ArrowLeft";
    const { aqui } = this;
    if (aqui.parentBranch === "below" && aqui.parent?.command === "\\stackrel") return void (paraTras ? (this.m.position = this.m.offsetOf(aqui) - 1) : this.porCursor(aqui.parent));
    let fora: Atomo | undefined;
    // O acento também "se seleciona inteiro", mas nele se escreve: "\vec{AB}".
    for (let a: Atomo | undefined = this.aqui.parent; a; a = a.parent) if ((a.captureSelection && a.type !== "accent") || a.type === "macro") fora = a;
    if (fora) this.porCursor(paraTras ? fora.leftSibling : fora);
    this.foraDaMoldura(seta);
  }

  /** O nome da classe de um pedaço disfarçado ("apud-arg-1"). */
  private classe = (a: Atomo | undefined): string => (a?.command === "\\class" && typeof a.args?.[0] === "string" ? a.args[0] : "");
  private ehCaixa = (a: Atomo | undefined): boolean => /^apud-(?:arg-|num$|unit$)/.test(this.classe(a));
  private ehMoldura = (a: Atomo | undefined): boolean => /^apud-[mq]\d/.test(this.classe(a));

  /** A caixa (de um atalho, de uma medida) em que o cursor está. */
  private caixaDoCursor(): Atomo | null {
    for (let a: Atomo | undefined = this.aqui.parent; a; a = a.parent) {
      if (this.ehCaixa(a)) return a;
      if (this.ehMoldura(a)) return null;
    }
    return null;
  }
  private molduraDa(caixa: Atomo): Atomo | null {
    for (let a = caixa.parent; a; a = a.parent) if (this.ehMoldura(a)) return a;
    return null;
  }
  /** As caixas de uma moldura, na ordem. As de um atalho dentro de uma caixa são dele. */
  private caixasDe(moldura: Atomo): Atomo[] {
    const saida: Atomo[] = [];
    const ver = (a: Atomo) => {
      for (const f of a.children ?? []) if (this.ehCaixa(f)) saida.push(f);
      else if (!this.ehMoldura(f)) ver(f);
    };
    // `children` já vem com os netos: cada um uma vez.
    ver(moldura);
    return [...new Set(saida)].filter((c) => this.molduraDa(c) === moldura).sort((a, b) => this.m.offsetOf(a) - this.m.offsetOf(b));
  }
  private jeitoDaCaixa() {
    const caixa = this.caixaDoCursor();
    if (!caixa) return undefined;
    const classe = this.classe(caixa);
    if (!classe.startsWith("apud-arg-")) return RETAS;
    const moldura = this.molduraDa(caixa);
    const alfabeto = moldura && this.d.molduraDoNome(this.classe(moldura))?.alfabetos[Number(classe.slice(-1)) - 1];
    return alfabeto ? jeitoDoAlfabeto(alfabeto) : undefined;
  }

  /**
   * Em volta das caixas não se escreve: a letra apareceria ao lado da barra da norma e sairia do atalho. O cursor vai para a caixa
   * seguinte, na direção da seta, ou para fora; com o mouse, para o lugar mais perto.
   */
  private foraDaMoldura(seta: string | null) {
    let moldura: Atomo | undefined;
    for (let a: Atomo | undefined = this.aqui.parent; a; a = a.parent) {
      if (this.ehCaixa(a)) break;
      if (this.ehMoldura(a)) {
        moldura = a;
        break;
      }
    }
    if (!moldura) return;
    const { m } = this;
    const p = m.position;
    const caixas = this.caixasDe(moldura).map((c) => ({ de: m.offsetOf(c.firstChild), ate: m.offsetOf(c.lastChild) }));
    const antes = m.offsetOf(moldura.leftSibling);
    const depois = m.offsetOf(moldura);
    if (seta === "ArrowRight") return this.irParaACaixa(caixas.find((c) => c.de > p)?.de ?? depois);
    if (seta === "ArrowLeft") return this.irParaACaixa([...caixas].reverse().find((c) => c.ate < p)?.ate ?? antes);
    const lugares = [...caixas.flatMap((c) => [c.de, c.ate]), antes, depois];
    this.irParaACaixa(lugares.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a)));
  }
  /** O cursor ali; numa caixa vazia, ela fica escolhida, como nas outras. */
  private irParaACaixa(onde: number) {
    const { m } = this;
    const aqui = m.at(onde);
    const vazia = aqui.type === "placeholder" ? onde : m.at(onde + 1)?.type === "placeholder" && m.at(onde + 1).parent === aqui.parent && this.ehCaixa(aqui.parent) ? onde + 1 : null;
    if (vazia !== null && this.ehCaixa(aqui.parent)) this.selecionar(vazia - 1, vazia);
    else m.position = onde;
  }
  /** A caixa que ficou sem nada volta a mostrar que é uma caixa. */
  private mostrarACaixaVazia() {
    const caixa = this.caixaDoCursor();
    if (!caixa || this.aqui.parent !== caixa || this.irmaos().length) return;
    this.calado = true;
    try {
      this.insere("\\placeholder{}", { selectionMode: "after" });
      const p = this.m.position;
      if (this.m.at(p).type === "placeholder") this.selecionar(p - 1, p);
    } finally {
      this.calado = false;
    }
  }

  // ---- As peças fechadas ----

  /** A peça fechada à direita ou à esquerda de um lugar do cursor, com o código em volta dela. */
  private fechadaEm(a: Atomo | undefined): PecaFechada | null {
    const peca = a?.type === "macro" ? this.d.codigoDaFechada(a.command) : undefined;
    if (!a || peca === undefined || !this.fiel) return null;
    this.sairDoLatex();
    const onde = this.campo.selection;
    this.porCursor(a);
    const partes = this.divididoNoCursor();
    this.campo.selection = onde;
    if (!partes || !partes[0].trimEnd().endsWith(peca)) return null;
    const [antes, depois] = semMarcas(partes.join(CURSOR), this.lerOsAtalhos()).split(CURSOR);
    return { peca, antes: antes.slice(0, antes.lastIndexOf(peca)), depois };
  }
  /** A do cursor, ou a que está escolhida; sem nenhuma, a primeira que `serve`. */
  fechadaDoCursor(serve: (peca: string) => boolean): PecaFechada | null {
    const { m } = this;
    const [de, ate] = this.campo.selection.ranges[0];
    const todas: number[] = [];
    for (let i = 1; i <= m.lastOffset; i++) if (serve(this.d.codigoDaFechada(m.at(i).command) ?? "") && m.at(i).type === "macro") todas.push(i);
    if (!todas.length) return null;
    const longe = (i: number) => (i >= de && i <= ate ? 0 : Math.min(Math.abs(i - ate), Math.abs(m.offsetOf(m.at(i).leftSibling) - de)));
    return this.fechadaEm(m.at(todas.reduce((a, b) => (longe(b) < longe(a) ? b : a))));
  }
  private aoClicar(ev: MouseEvent) {
    if (this.o.aoAbrirAFechada && this.m.selectionIsCollapsed) this.abrirNoPonto(ev.clientX, ev.clientY);
  }
  private abrirNoPonto(x: number, y: number) {
    const { m } = this;
    for (let i = 1; i <= m.lastOffset; i++) {
      const a = m.at(i);
      const codigo = a.type === "macro" ? this.d.codigoDaFechada(a.command) : undefined;
      // Um `\\R` não tem nada para mudar: o clique só põe o cursor ao lado.
      if (codigo === undefined || !codigo.includes("{")) continue;
      const r = this.campo.getElementInfo(i)?.bounds;
      if (!r || x < r.left || x > r.right || y < r.top - 3 || y > r.bottom + 3) continue;
      const f = this.fechadaEm(a);
      if (f) this.o.aoAbrirAFechada?.(f);
      return;
    }
  }

  /** A conta que ocupa a fórmula inteira. */
  private contaDeFora(): Atomo | null {
    const dentro = this.m.root.children.filter((a) => a.parent === this.m.root && a.type !== "first");
    return dentro.length === 1 && dentro[0].type === "array" && CONTAS.has(dentro[0].environmentName ?? "") ? dentro[0] : null;
  }

  private dentroDaConta(a: Atomo, noFim: boolean) {
    const celula = noFim ? a.getCell(a.rowCount - 1, a.colCount - 1) : a.getCell(0, 0);
    if (celula) this.porCursor(noFim ? celula[celula.length - 1] : celula[0]);
  }

  private moveu() {
    if (this.destruido) return;
    this.o.aoMover(this.lerOLugar());
  }

  lerOLugar(): LugarNaFormula {
    const amb = this.ambiente();
    const nome = amb?.a.environmentName ?? null;
    const onde = nome === null ? null : CONTAS.has(nome) ? "conta" : SISTEMAS.has(nome) ? "sistema" : MATRIZES.has(nome) ? "matriz" : null;
    let letras = false;
    if (!this.m.selectionIsCollapsed) {
      const [de, ate] = this.campo.selection.ranges[0];
      for (let i = de + 1; i <= ate && !letras; i++) {
        const a = this.m.at(i);
        letras = a.type !== "placeholder" && a.type !== "text" && (LETRA.test(a.value ?? "") || (a.type === "group" && !!a.body?.some((b) => LETRA.test(b.value ?? ""))));
      }
    }
    return { onde, ambiente: onde ? nome : null, linhas: amb?.a.rowCount ?? 1, colunas: amb?.a.colCount ?? 1, letras, medida: !!this.medidaDoCursor() };
  }

  /** A caixa do número ou a da unidade, se é nela que o cursor está. */
  private medidaDoCursor(): "numero" | "unidade" | null {
    const caixa = this.classe(this.caixaDoCursor() ?? undefined);
    return caixa === "apud-num" ? "numero" : caixa === "apud-unit" ? "unidade" : null;
  }

  private aoPassarDaPonta = (ev: Event) => {
    ev.preventDefault();
    const { direction } = (ev as CustomEvent<{ direction: string }>).detail;
    // Depois que ela acabar de tratar a tecla: sair desmonta o campo, e ela ainda mexe nele.
    queueMicrotask(() => !this.destruido && this.o.aoSair(direction === "backward" || direction === "upward" ? "antes" : "depois"));
  };

  /** Uma mudança que a própria MathLive fez (apagar). */
  private aoEntrar = () => {
    // No LaTeX digitado e na que só se muda pelo código, a peça mostra o que o programa guardou, e não o contrário. Ela avisa um
    // instante depois da mudança: sem isto, o aviso atrasado trocava o código guardado pelo pedaço que estava à vista.
    if (this.calado || this.latex || !this.fiel) return;
    this.entregar();
  };

  // ---- As teclas ----

  private aoTeclar(ev: KeyboardEvent) {
    if (ev.isComposing || ev.key === "Process" || ev.key === "Dead") return void ev.stopPropagation();
    const ctrl = (ev.ctrlKey || ev.metaKey) && !ev.altKey;
    const alt = ev.altKey && !ev.ctrlKey && !ev.metaKey;
    const feito = () => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    if (ctrl && !ev.shiftKey && ev.code === "KeyZ") return feito(), this.o.aoDesfazer();
    if (ctrl && ((ev.shiftKey && ev.code === "KeyZ") || (!ev.shiftKey && ev.code === "KeyY"))) return feito(), this.o.aoRefazer();
    if (ctrl && !ev.shiftKey && ev.code === "KeyD") return feito(), void this.repetirALinha();
    if (ctrl && !ev.shiftKey && (ev.code === "KeyN" || ev.code === "KeyB")) return feito(), void this.comAEfeito("\\mathbf");
    if (ctrl && !ev.shiftKey && (ev.code === "KeyI" || ev.code === "KeyU")) return feito();
    if (ev.key === "Escape") return feito(), this.o.aoSair("depois");
    if (ev.key === "Enter") return feito(), this.aoDarEnter(ctrl);
    if (ev.key === "Tab" && !ctrl && !alt) return feito(), this.proximaCaixa(ev.shiftKey ? -1 : 1);
    // As teclas de letra seguem para o `beforeinput`; a MathLive não as vê (ela as escreveria duas vezes, com os atalhos dela).
    if ([...ev.key].length === 1 && !ctrl && !alt) return void ev.stopPropagation();
    if (/^(Arrow|Home|End|Page)/.test(ev.key)) {
      // As setas do teclado numérico, com o NumLock desligado: a MathLive olha a tecla, e não o que ela faz, e não as entendia.
      if (ev.code.startsWith("Numpad")) {
        const { key, ctrlKey, shiftKey, altKey, metaKey } = ev;
        return feito(), void this.fosso?.dispatchEvent(new KeyboardEvent("keydown", { key, code: key, ctrlKey, shiftKey, altKey, metaKey, bubbles: true, cancelable: true, composed: true }));
      }
      this.limparEscrita();
      this.porSeta = !ev.shiftKey && ev.key.startsWith("Arrow") ? ev.key : null;
      // Com um pedaço selecionado, o Home e o End dela começavam da seleção, e a letra seguinte a apagava.
      if (!ev.shiftKey && (ev.key === "Home" || ev.key === "End") && !this.m.selectionIsCollapsed) this.m.position = this.campo.selection.ranges[0][ev.key === "Home" ? 0 : 1];
    }
    if (ev.key === "Delete" || ev.key === "Backspace") return feito(), this.apagar(ev.key === "Backspace" ? -1 : 1, ctrl || alt);
  }

  private aoEscrever(ev: InputEvent) {
    // Ela também avisa por aqui o que ela mesma vai pôr: só interessa o que veio do teclado.
    if (ev.composedPath()[0] !== this.fosso) return;
    if (ev.inputType === "insertCompositionText") return;
    ev.stopPropagation();
    ev.preventDefault();
    if (ev.inputType === "insertText" && ev.data) this.digitar(ev.data);
  }

  private aoCompor(ev: CompositionEvent) {
    ev.stopPropagation();
    if (this.fosso) this.fosso.textContent = "";
    if (ev.data) this.digitar(ev.data);
  }

  private aoColar(ev: ClipboardEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    const texto = ev.clipboardData?.getData("text/plain") ?? "";
    if (texto.trim()) this.colar(this.comOsAtalhosDaqui(ev.clipboardData?.getData(FORMULA_COPIADA)) ?? texto);
  }

  /** O que se copiou de outra fórmula do Apud Editor: o código com os atalhos, se aqui eles valem o mesmo. */
  private comOsAtalhosDaqui(copiada: string | undefined): string | null {
    if (!copiada) return null;
    try {
      const { formula, vale } = JSON.parse(copiada) as { formula?: unknown; vale?: unknown };
      return typeof formula === "string" && this.inteiro(formula) === vale ? formula : null;
    } catch {
      return null;
    }
  }

  /** Cola um código, com ou sem os cifrões. Numa fórmula vazia, ele entra como foi escrito. */
  colar(texto: string) {
    this.sairDoLatex();
    if (this.o.aoDefinir && temDefinicoes(texto)) return this.o.aoDefinir(texto);
    const codigo = semCifroes(texto);
    if (this.medidaDoCursor() && !codigo.includes("\\")) return this.digitar(codigo);
    this.foraDaMedida();
    const leitura = lerCodigo(this.inteiro(codigo));
    if (leitura.erro) return this.o.aoRecusar(leitura.erro.motivo);
    if (!this.entregue.trim()) {
      this.cursorDeAntes = 0;
      this.original = codigo;
      this.escrever(codigo);
      this.conferir(codigo);
      this.entregue = codigo;
      this.nomear();
      this.o.aoMudar(codigo, true);
      return this.moveu();
    }
    this.mudar(() => this.insere(this.paraEla(codigo), { selectionMode: "after" }));
  }

  private aoCopiar(ev: ClipboardEvent, recortar: boolean) {
    ev.preventDefault();
    ev.stopPropagation();
    if (this.m.selectionIsCollapsed) return;
    const codigo = this.codigoEscolhido();
    const inteiro = this.inteiro(codigo);
    // Para outro programa, por extenso. Aqui dentro, o atalho continua atalho, se quem recebe tem o mesmo.
    ev.clipboardData?.setData("text/plain", inteiro);
    if (inteiro !== codigo) ev.clipboardData?.setData(FORMULA_COPIADA, JSON.stringify({ formula: codigo, vale: inteiro }));
    if (recortar && this.fiel) this.mudar(() => this.campo.executeCommand("deleteBackward"));
  }

  /** Nas caixas de uma medida só entram letras, números e sinais: uma fração, um atalho ou uma reação vêm depois dela. */
  private foraDaMedida() {
    const caixa = this.medidaDoCursor() && this.caixaDoCursor();
    if (caixa) this.porCursor(this.molduraDa(caixa) as Atomo);
  }

  /** Escreve um texto como se a pessoa o digitasse. */
  digitar(texto: string) {
    if (!this.fiel) return;
    if (!this.latex) this.foraDoSimbolo();
    for (const c of this.campo.mode === "text" || this.latex?.noTexto ? texto : semTeclaMorta(texto)) this.tecla(c);
  }

  /** Uma tecla na caixa do número ou na da unidade. Ali o que se escreve é o que se guarda: nada vira fração nem palavra. */
  private teclaNaMedida(c: string, qual: "numero" | "unidade"): void {
    this.escrito = [];
    this.escritoDe = null;
    this.esperaChave = false;
    const caixa = this.caixaDoCursor() as Atomo;
    const noExpoente = this.aqui.parent !== caixa;
    const { m } = this;
    if (/\s/.test(c)) {
      // O espaço acaba o número e vai para a unidade; na unidade, sai da medida.
      const moldura = this.molduraDa(caixa) as Atomo;
      const caixas = this.caixasDe(moldura);
      const outra = caixas[caixas.indexOf(caixa) + 1];
      if (outra) this.irParaACaixa(m.offsetOf(outra.firstChild));
      else this.porCursor(moldura);
      return this.moveu();
    }
    if (c === "{") return;
    if (c === "}") return void (noExpoente && this.sairDoExpoente(caixa));
    if (c === "^") {
      if (!noExpoente) this.mudar(() => void this.campo.executeCommand("moveToSuperscript"), false);
      return this.moveu();
    }
    const deCima = "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c);
    if (deCima >= 0) return (this.teclaNaMedida("^", qual), this.teclaNaMedida(String(deCima), qual), this.sairDoExpoente(caixa));
    // "m^2.s": depois do número do expoente, o resto é de fora dele.
    if (noExpoente && !/[\d\-−+/]/.test(c)) this.sairDoExpoente(caixa);
    else if (noExpoente && c === "/" && this.irmaos().every((a) => DIGITO.test(a.value ?? "") || /[-−]/.test(a.value ?? ""))) this.sairDoExpoente(caixa);
    this.mudar(() => {
      const antes = this.aqui;
      // "+-": a incerteza.
      const incerteza = qual === "numero" && /[-−]/.test(c) && antes.type === "group" && antes.body?.some((b) => b.value === "+");
      if (incerteza) this.selecionar(m.offsetOf(antes.leftSibling), m.offsetOf(antes));
      this.insere(incerteza ? "\\pm " : qual === "numero" ? sinalDoNumero(c) : sinalDaUnidade(c), { selectionMode: "after" });
    }, false);
    this.moveu();
  }
  private sairDoExpoente(caixa: Atomo) {
    let a = this.aqui;
    while (a.parent && a.parent !== caixa) a = a.parent;
    if (a.parent === caixa) this.porCursor(a);
    this.moveu();
  }

  private tecla(c: string) {
    // `\\qty{5}{\\kilo\\metre}`: ali dentro a barra é uma letra como as outras.
    if (this.latex?.noCru) return this.teclaNoLatex(c);
    const medida = this.latex || c === "\\" ? null : this.medidaDoCursor();
    if (medida) return this.teclaNaMedida(c, medida);
    if (this.nome && c !== "\\" && !(LETRA.test(c) || (DIGITO.test(c) && !this.nome.umaLetra))) this.acabarONome();
    if (c === "\\") {
      // `x^2\\pi`: o expoente era o 2.
      if (this.fresco && this.temAlgo(this.fresco)) this.sairDoRamo(this.fresco);
      return this.o.aoPedirABusca();
    }
    if (!this.latex && this.campo.mode === "text") return this.teclaNoTexto(c);
    const esperava = this.esperaChave;
    this.esperaChave = false;
    if ((this.latex || this.emLatex || (c === "{" && esperava)) && this.entrarNoLatex()) {
      this.teclaNoLatex(c, esperava);
      if (this.nome?.umaLetra) this.acabarONome();
      return;
    }
    if (c === "," && this.virgulaEntreChaves()) return;
    if (this.frescoCheio && c !== "^" && c !== "_") this.sairDeTodos();
    this.frescoCheio = false;
    if (c === " ") {
      this.escrito = [];
      this.escritoDe = null;
      if (!this.sairDeTodos()) this.sairDoFim();
      return this.moveu();
    }
    if (c === "^" || c === "_") return this.abrirIndice(c);
    if (c === "/") return this.fracao();
    if (c === "&") return this.proximaColuna();
    if (c === "=" && this.igualPosto && this.irmaos().every((a) => a.type === "placeholder" || a.value === "=")) return void (this.igualPosto = null);
    if (c === "'" || c === "’") return this.por1("'", () => void this.insere("^{\\prime}", { selectionMode: "after" }));
    if (c in PARES || c === ")" || c === "]" || c === "}") return this.parentese(c);
    if (this.fresco && this.noRamo(this.fresco) && this.temAlgo(this.fresco)) {
      // "x^2 y" e "x_1 + 2": o expoente de um número acaba na letra; o de letras, no primeiro sinal.
      const soNumero = this.irmaos().every((a) => DIGITO.test(a.value ?? ""));
      const fracao = this.fresco.pai.type === "genfrac";
      // "n!/k!": o fatorial é do denominador.
      if (TERMINA.test(c) && !(c === "!" && fracao)) this.sairDeTodos();
      else if (LETRA.test(c) && soNumero && !fracao) this.sairDoRamo(this.fresco);
    }
    this.por1(c, () => {
      if (DIGITO.test(c)) this.virgulaDecimal();
      this.insere(SINAL_DA_TECLA[c] ?? c, { selectionMode: "after" });
    });
    this.virgulasDaConta();
    this.completar();
  }

  /** Um sinal digitado: letras seguidas ficam no mesmo passo do desfazer, como no texto. */
  private por1(c: string, fazer: () => void) {
    const de = LETRA.test(c) ? "palavra" : "sinal";
    if (this.escritoDe !== de || DIGITO.test(c)) this.escrito = [];
    this.escritoDe = DIGITO.test(c) ? null : de;
    if (!this.m.selectionIsCollapsed) this.escrito = [];
    const antes = this.m.selectionIsCollapsed ? this.m.position : this.campo.selection.ranges[0][0];
    this.mudar(fazer, false);
    if (!DIGITO.test(c)) this.escrito.push({ c, onde: antes });
  }

  /** "raiz", "alfa", "<=": o que se acabou de escrever vira o que diz. Um passo à parte: um Ctrl+Z devolve as letras. */
  private completar() {
    const texto = this.escrito.map((e) => e.c).join("");
    const achada = this.escritoDe === "palavra" ? palavraCompleta(texto) : this.escritoDe === "sinal" ? sinalCompleto(texto) : null;
    if (!achada) return;
    const i = this.escrito.length - [...achada.palavra].length;
    const { onde } = this.escrito[i];
    const guardado = this.escrito.slice();
    this.mudar(() => {
      this.selecionar(onde, this.m.position);
      this.insere(achada.vira, { selectionMode: achada.vira.includes("#?") ? "placeholder" : "after" });
      this.virgulasDaConta();
    });
    // "sen" ainda pode virar "senh": as letras continuam contando, todas a partir do mesmo lugar.
    if (achada.vira.includes("#?")) this.escrito = [];
    else this.escrito = guardado.map((e, n) => (n >= i ? { ...e, onde } : e));
  }

  /** Os átomos do ramo do cursor, sem o do começo. */
  private irmaos(): Atomo[] {
    const a = this.aqui;
    const ramo = a.parent?.branch(a.parentBranch as string) ?? [];
    return ramo.filter((x) => x.type !== "first");
  }

  private temAlgo(c: Parte): boolean {
    return !!c.pai.branch(c.ramo)?.some((a) => a.type !== "first" && a.type !== "placeholder");
  }

  /** Sai do expoente, do índice ou do denominador que se abriu pela tecla. */
  private sairDoRamo(c: Parte | null): boolean {
    if (!c || !this.noRamo(c)) return false;
    if (c === this.fresco) this.fresco = c.dentroDe ?? null;
    this.semParentesesSobrando(c);
    this.porCursor(c.pai);
    return true;
  }

  /** "e^-x^2 + 1": o sinal e o espaço acabam o expoente de dentro e o de fora. */
  private sairDeTodos(): boolean {
    let saiu = false;
    while (this.fresco && this.temAlgo(this.fresco) && this.sairDoRamo(this.fresco)) saiu = true;
    return saiu;
  }

  /** No fim de uma caixa, o espaço passa para fora dela. */
  private sairDoFim() {
    const a = this.aqui;
    if (a.parent?.parent && a.isLastSibling && !Array.isArray(a.parentBranch)) this.porCursor(a.parent);
  }

  /** `1/(x+1)` e `x^(n+1)`: os parênteses só juntavam o que está dentro, e a fração já junta. */
  private semParentesesSobrando(c: Parte) {
    const dentro = c.pai.branch(c.ramo)?.filter((a) => a.type !== "first") ?? [];
    const p = dentro[0];
    if (dentro.length !== 1 || p.type !== "leftright" || SINAL_DO_LADO[p.leftDelim ?? ""] !== "(" || SINAL_DO_LADO[p.rightDelim ?? ""] !== ")") return;
    this.mudar(() => {
      c.pai.addChildrenAfter(p.removeBranch("body"), p);
      c.pai.removeChild(p);
      c.pai.isDirty = true;
      this.semALista(c);
      this.porCursor(c.pai);
    });
  }

  /** "1/(2,5+x)": sem os parênteses, a vírgula entre dois números volta a ser decimal. Com três números, é uma lista. */
  private semALista(c: Parte) {
    const dentro = c.pai.branch(c.ramo) ?? [];
    const algarismo = (i: number) => DIGITO.test(dentro[i]?.value ?? "");
    const fimDoNumero = (i: number, passo: 1 | -1) => {
      while (algarismo(i)) i += passo;
      return dentro[i]?.value;
    };
    const decimais = dentro.filter((a, i) => a.value === "," && algarismo(i - 1) && algarismo(i + 1) && fimDoNumero(i - 1, -1) !== "," && fimDoNumero(i + 1, 1) !== ",");
    for (const a of decimais.reverse()) {
      const fim = this.m.offsetOf(a);
      this.selecionar(fim - 1, fim);
      this.insere("{,}", { selectionMode: "after" });
    }
  }

  private abrirIndice(c: "^" | "_") {
    const ramo = c === "^" ? "superscript" : "subscript";
    // "x_i^2": o segundo é da mesma letra, e não do índice. "e^-x^2": o segundo é do x, dentro do primeiro.
    if (this.fresco && (this.fresco.ramo === "superscript" || this.fresco.ramo === "subscript") && this.fresco.ramo !== ramo && this.noRamo(this.fresco) && this.temAlgo(this.fresco)) this.sairDoRamo(this.fresco);
    const dentroDe = this.fresco && this.noRamo(this.fresco) ? this.fresco : null;
    this.escrito = [];
    this.mudar(() => {
      if (!this.m.selectionIsCollapsed) this.juntarOPedaco();
      this.campo.executeCommand(c === "^" ? "moveToSuperscript" : "moveToSubscript");
      // O expoente que já estava ali ("f'^2") fica: ela o deixaria escolhido, e a letra seguinte o apagaria.
      const { parent, parentBranch } = this.aqui;
      const jaTem = parent?.branch(parentBranch as string)?.filter((x) => x.type !== "first" && x.type !== "placeholder") ?? [];
      if (parentBranch === ramo && jaTem.length) this.porCursor(jaTem[jaTem.length - 1]);
    });
    const a = this.aqui;
    if (a.parent && a.parentBranch !== undefined) this.fresco = { pai: a.parent, ramo: a.parentBranch as string, dentroDe };
    this.esperaChave = true;
    this.moveu();
  }

  /** Com um pedaço selecionado, o expoente é dele todo: mais de um sinal vai para dentro de parênteses. */
  private juntarOPedaco() {
    const [de, ate] = this.campo.selection.ranges[0];
    const um = this.m.at(ate).leftSibling === this.m.at(de);
    if (!this.pedaco() || um) return void (this.m.position = ate);
    this.insere("\\mleft(#@\\mright)", { selectionMode: "after" });
  }

  /** A fração que o "/" acabou de abrir, e como a fórmula estava antes dele: a segunda barra a desfaz. */
  private barra: { antes: string; onde: number; noRamo: boolean; depois: string; cursor: number } | null = null;

  /** "R//2": a segunda barra seguida troca a fração, ainda vazia, pela barra simples, na mesma linha (R27o-6, item 48). */
  private barraSimples(): boolean {
    const { barra } = this;
    this.barra = null;
    if (!barra || this.entregue !== barra.depois || this.m.position !== barra.cursor) return false;
    this.mudar(() => {
      this.campo.setValue(this.paraEla(this.marcados.get(barra.antes) ?? barra.antes), TROCAR);
      this.m.position = Math.min(barra.onde, this.m.lastOffset);
      this.insere("/", { selectionMode: "after" });
    });
    this.limparEscrita();
    // Dentro de um denominador ou de um expoente, o "+" e o espaço continuam saindo dele.
    const { parent, parentBranch } = this.aqui;
    if (barra.noRamo && parent && parentBranch !== undefined) this.fresco = { pai: parent, ramo: parentBranch as string };
    this.moveu();
    return true;
  }

  private fracao() {
    if (this.barraSimples()) return;
    const antes = this.entregue;
    const onde = this.m.selectionIsCollapsed ? this.m.position : this.campo.selection.ranges[0][1];
    const noRamo = this.noRamo(this.fresco);
    this.abrirAFracao();
    this.barra = { antes, onde, noRamo, depois: this.entregue, cursor: this.m.position };
  }

  private abrirAFracao() {
    const { fresco } = this;
    if (fresco && this.noRamo(fresco) && this.temAlgo(fresco)) {
      this.sairDoRamo(fresco);
      // "a/b/c": a segunda barra divide a fração inteira.
      if (fresco.pai.type === "genfrac" && this.aqui === fresco.pai) this.selecionar(this.m.offsetOf(fresco.pai.leftSibling), this.m.offsetOf(fresco.pai));
    }
    this.escrito = [];
    this.escolherAsPecas();
    const escolhido = this.pedaco();
    // O que está escolhido vai para cima como código: ela desmancharia uma medida sozinha, e não levaria um atalho.
    const emCima = /\\class\{apud-|\\apudpeca/.test(escolhido) || this.soUmaMoldura() ? this.paraEla(this.codigoEscolhido()) : "#@";
    this.mudar(() => void this.insere(`\\frac{${emCima}}{#?}`, { selectionMode: "placeholder" }));
    const a = this.aqui;
    const pai = a.parent;
    if (pai?.type === "genfrac") {
      this.semParentesesSobrandoEm(pai, "above");
      const temEmCima = this.temAlgo({ pai, ramo: "above" });
      if (temEmCima && a.parentBranch === "below") this.fresco = { pai, ramo: "below" };
      this.esperaChave = true;
    }
    this.moveu();
  }

  /** Antes da "/", o que ela não leva para o numerador sozinha: um atalho fechado, uma reação, uma medida, e o que está junto deles. */
  private escolherAsPecas() {
    if (!this.m.selectionIsCollapsed) return;
    const fechado = (a: Atomo) => a.type === "macro" || this.ehMoldura(a);
    let a: Atomo | undefined = this.aqui;
    let tem = false;
    while (a && a.type !== "first" && (fechado(a) || /^(mord|surd|subsup|leftright|mop|mclose)$/.test(a.type))) {
      tem ||= fechado(a);
      a = a.leftSibling;
    }
    if (tem && a) this.selecionar(this.m.offsetOf(a), this.m.position);
  }

  /** O numerador entre parênteses ("(a+b)/2") também os perde, sem tirar o cursor do denominador. */
  private semParentesesSobrandoEm(pai: Atomo, ramo: string) {
    this.semParentesesSobrando({ pai, ramo });
    const baixo = pai.branch("below");
    const caixa = baixo?.find((x) => x.type === "placeholder");
    if (caixa) this.selecionar(this.m.offsetOf(caixa) - 1, this.m.offsetOf(caixa));
    else if (baixo) this.porCursor(baixo[0]);
  }

  /** "13{,}6": a vírgula decimal de quem escreve em LaTeX. A chave depois do algarismo tinha virado um par de chaves. */
  private virgulaEntreChaves(): boolean {
    const par = this.aqui.parent;
    if (par?.type !== "leftright" || SINAL_DO_LADO[par.leftDelim ?? ""] !== "{" || this.irmaos().some((a) => a.type !== "placeholder") || !DIGITO.test(par.leftSibling?.value ?? "")) return false;
    const fim = this.m.offsetOf(par);
    this.mudar(() => {
      this.selecionar(this.m.offsetOf(par.leftSibling), fim);
      this.campo.executeCommand("deleteBackward");
    }, false);
    if (!this.entrarNoLatex()) return false;
    this.teclaNoLatex("{");
    this.teclaNoLatex(",");
    return true;
  }

  /** "2,5": a vírgula entre dois algarismos é decimal. Com três números ("1,2,3"), é uma lista, e volta a separar. */
  private virgulaDecimal() {
    if (!this.m.selectionIsCollapsed) return;
    const fim = this.m.position;
    const virgula = this.aqui;
    const algarismo = (a?: Atomo) => !!a && DIGITO.test(a.value ?? "");
    if (virgula.value !== "," || !algarismo(virgula.leftSibling)) return;
    // Volta pelo número: outra vírgula antes diz que é uma lista.
    let i = virgula.leftSibling;
    while (algarismo(i)) i = i.leftSibling;
    const outraDecimal = i.type === "group" && i.body?.some((b) => b.value === ",") && algarismo(i.leftSibling);
    if (outraDecimal) {
      const onde = this.m.offsetOf(i);
      const tamanho = this.m.lastOffset;
      this.selecionar(this.m.offsetOf(i.leftSibling), onde);
      this.insere(",", { selectionMode: "after" });
      this.m.position = fim + (this.m.lastOffset - tamanho);
      return;
    }
    if (i.value === "," && algarismo(i.leftSibling)) return;
    if (this.numaLista(virgula)) return;
    this.selecionar(fim - 1, fim);
    this.insere("{,}", { selectionMode: "after" });
  }

  /** A vírgula separa as peças de uma lista: "f(1,2)", "{1,2}", "]0,1[". Os parênteses em volta contam, abertos pela tecla ou não. */
  private numaLista(virgula: Atomo): boolean {
    return dentroDeUmaLista(this.sinaisAntes(virgula));
  }

  /** O que vem antes de um átomo, desde o começo da fórmula, um sinal por peça (pares.ts). */
  private sinaisAntes(de: Atomo): string {
    const sinal = (x: Atomo) => {
      if (x.value === "±" || x.value === "∓") return "±";
      if (x.value === ";") return ";";
      return SINAL_DO_LADO[x.command ?? ""] ?? SINAL_DO_LADO[x.value ?? ""] ?? (x.type === "mbin" ? "+" : /^(?:mrel|mpunct)$/.test(x.type) ? "," : x.type === "mop" || LETRA.test(x.value ?? "") ? "x" : "0");
    };
    let sinais = "";
    for (let a: Atomo | undefined = de; a?.parent; a = a.parent) {
      const ramo = a.parent.branch(a.parentBranch as string) ?? [];
      const antes = ramo.slice(0, ramo.indexOf(a)).filter((x) => x.type !== "first" && x.type !== "placeholder");
      sinais = (SINAL_DO_LADO[a.parent.leftDelim ?? ""] ?? "") + antes.map(sinal).join("") + sinais;
    }
    return sinais;
  }

  /** "(2,5±": o sinal diz que aquilo era um número, e não uma lista, e a vírgula volta a ser decimal. */
  private virgulasDaConta() {
    const sinal = this.aqui;
    const par = sinal.parent;
    if (par?.type !== "leftright" || !(sinal.type === "mbin" || sinal.value === ";") || !ehConta(`${this.sinaisAntes(sinal)}${sinal.value === ";" ? ";" : /[±∓]/.test(sinal.value ?? "") ? "±" : "+"}`)) return;
    const onde = this.m.position;
    const tamanho = this.m.lastOffset;
    this.mudar(() => {
      this.semALista({ pai: par, ramo: "body" });
      const mais = this.m.lastOffset - tamanho;
      this.m.position = onde + mais;
      // O "+" de um "+-" que ainda vem também andou.
      this.escrito = this.escrito.map((e) => ({ ...e, onde: e.onde + mais }));
    }, false);
  }

  /** O par que cresce em volta do cursor, contando de dentro para fora: o átomo e se o cursor está no fim dele. */
  private parEmVolta(fecha: string): Atomo | null {
    let a: Atomo | undefined = this.aqui;
    while (a?.parent) {
      if (!a.isLastSibling) return null;
      const pai: Atomo = a.parent;
      if (pai.type === "leftright") {
        const abre = SINAL_DO_LADO[pai.leftDelim ?? ""];
        return fechaOPar(abre, fecha) ? pai : null;
      }
      if (Array.isArray(a.parentBranch)) return null;
      a = pai;
    }
    return null;
  }

  private parentese(c: string) {
    this.escrito = [];
    const fecha = c === "|" ? "|" : c;
    if (c === ")" || c === "]" || c === "}" || c === "|") {
      const par = this.parEmVolta(fecha);
      const vazio = par && !par.body?.some((a) => a.type !== "first" && a.type !== "placeholder");
      // "C(]0,1[)": num par sem nada, o colchete ao contrário começa um intervalo.
      if (par && !(vazio && (c === "|" || (c === "]" && SINAL_DO_LADO[par.leftDelim ?? ""] === "(")))) {
        const de = SINAL_DO_LADO[par.rightDelim ?? ""];
        if (de !== fecha)
          this.mudar(() => {
            par.rightDelim = fecha === "]" ? "\\rbrack" : fecha;
            par.isDirty = true;
          });
        this.porCursor(par);
        const f = this.fresco;
        if (f && this.noRamo(f) && this.irmaos().length === 1 && this.irmaos()[0] === par) {
          this.sairDoRamo(f);
        }
        return this.moveu();
      }
      if (c === ")" || c === "]") return this.por1(c, () => void this.insere(c, { selectionMode: "after" }));
      if (c === "}") return;
    }
    // "[0,1[": depois do segundo número, o colchete ao contrário fecha o intervalo, e não abre outro par.
    const intervalo = c === "[" && this.m.selectionIsCollapsed ? this.aqui.parent : undefined;
    if (intervalo?.type === "leftright" && this.aqui.isLastSibling && fechaAoContrario(this.sinaisAntes(this.aqui) + (this.aqui.type === "mpunct" || this.aqui.type === "mbin" ? "," : "x"))) {
      this.mudar(() => {
        intervalo.rightDelim = "\\lbrack";
        intervalo.isDirty = true;
      });
      this.porCursor(intervalo);
      return this.moveu();
    }
    const p = PARES[c];
    const antes = this.aqui;
    // "P(A|B)" e "]0, 1[": depois de uma letra, a barra é uma só; e o colchete ao contrário não abre par.
    const solto = this.m.selectionIsCollapsed && ((c === "|" && antes.type !== "first" && antes.type !== "placeholder" && !["mbin", "mrel", "mopen", "mpunct", "operator", "extensible-symbol"].includes(antes.type)) || (c === "[" && this.irmaos().some((a) => a.type === "mclose" && SINAL_DO_LADO[a.command ?? a.value ?? ""] === "]" && this.m.offsetOf(a) <= this.m.position)));
    if (solto) return this.por1(c, () => void this.insere(c, { selectionMode: "after" }));
    this.mudar(() => {
      const dentro = this.pedaco();
      this.insere(`\\mleft${p.abreLatex}${dentro}\\mright${p.fechaLatex}`, { selectionMode: "after" });
      const novo = this.aqui;
      // O cursor entra no par vazio; em volta de um pedaço, fica depois dele.
      if (!dentro && novo.type === "leftright") this.porCursor(novo.firstChild);
    });
  }

  private teclaNoTexto(c: string) {
    if (c === "}") {
      this.campo.executeCommand(["switchMode", "math"] as never);
      return this.moveu();
    }
    this.mudar(() => void this.insere(/[%#&$_]/.test(c) ? `\\${c}` : c, { mode: "text", selectionMode: "after" }), false);
  }

  // ---- O que os botões e a busca fazem ----

  /** Põe um pedaço do catálogo (`\frac{#?}{#?}`). O que está selecionado vai para o `#@`; sem ele, para a primeira caixa. */
  inserir(modelo: string) {
    if (!this.fiel) return;
    this.sairDoLatex();
    this.escrito = [];
    if (EFEITOS.get(modelo.trim())?.faz !== "sinal") this.foraDaMedida();
    const dentro = this.pedaco();
    const temPedaco = !!dentro;
    if (/^\\(text|mbox)/.test(modelo) && modelo.includes("#?") && !temPedaco) {
      this.mudar(() => void this.campo.executeCommand(["switchMode", "text"] as never));
      this.esperaChave = false;
      return this.moveu();
    }
    const deLetras = /^(\\[a-zA-Z]+)\{#\?\}$/.exec(modelo)?.[1];
    if (deLetras && !temPedaco && ["alfabeto", "nomeDeFuncao"].includes(EFEITOS.get(deLetras)?.faz ?? "")) return this.comecarONome(deLetras);
    // O expoente de um pedaço, ou da letra de antes.
    if (modelo === "^{#?}" || modelo === "_{#?}") {
      this.abrirIndice(modelo[0] as "^");
      this.fresco = null;
      this.esperaChave = false;
      return;
    }
    // Uma reação, ou um atalho em que não se escreve: o que estava escolhido vai para dentro, e ela se abre.
    const comando = /^\\[a-zA-Z]+/.exec(modelo)?.[0] ?? "";
    const atalho = this.lerOsAtalhos().find((a) => `\\${a.nome}` === comando);
    if (EFEITOS.get(comando)?.faz === "quimica" || (atalho?.caixas && !this.d.moldura(atalho))) {
      const codigo = modelo.replace("#?", () => (temPedaco ? daPeca(dentro, "", this.d) : "")).replace(/#\?/g, "");
      this.mudar(() => void this.insere(this.paraEla(codigo), { selectionMode: "after" }));
      const f = this.fechadaEm(this.aqui);
      if (f) this.o.aoAbrirAFechada?.(f);
      return this.moveu();
    }
    const comLugar = modelo.includes("#@");
    // A soma: depois dos limites, a caixa do que se soma, para o Tab parar nela.
    let pronto = this.paraEla(modelo.replace("#@", !dentro && modelo.includes("#?") ? "#?" : "").replace(/#\?/g, "\\placeholder{}")) + (comLugar && dentro ? ` ${dentro}` : "");
    if (temPedaco && !comLugar && pronto.includes("\\placeholder{}")) pronto = pronto.replace("\\placeholder{}", () => dentro);
    this.mudar(() => {
      this.insere(pronto, { selectionMode: pronto.includes("\\placeholder") ? "placeholder" : "after" });
      this.virgulasDaConta();
    });
    this.moveu();
  }

  /** O que está escolhido é um atalho ou uma medida, e mais nada. */
  private soUmaMoldura(): boolean {
    const [de, ate] = this.campo.selection.ranges[0];
    const a = this.m.at(ate);
    return this.ehMoldura(a) && this.m.offsetOf(a.leftSibling) === de;
  }
  /** O código do que está escolhido. De uma moldura sozinha, ela só devolve o de dentro. */
  private codigoEscolhido(): string {
    const [de, ate] = this.campo.selection.ranges[0];
    const dentro = this.campo.getValue(de, ate, "latex");
    const classe = this.soUmaMoldura() && !/^\\class\{apud-[mq]/.test(dentro) ? this.classe(this.m.at(ate)) : "";
    return daPeca(classe ? `\\class{${classe}}{${dentro}}` : dentro, this.original, this.d);
  }

  /** O código do que está escolhido, e onde, para se criar um atalho com ele. */
  escolhido(): { codigo: string; de: number; ate: number } | null {
    const dentro = this.fiel && !this.latex ? this.pedaco() : "";
    if (!dentro || this.medidaDoCursor()) return null;
    const [de, ate] = this.campo.selection.ranges[0];
    return { codigo: this.codigoEscolhido(), de, ate };
  }
  /** Põe um código no lugar de um pedaço. */
  trocar(de: number, ate: number, codigo: string) {
    this.selecionar(de, ate);
    this.mudar(() => void this.insere(this.paraEla(codigo), { selectionMode: "after" }));
    this.moveu();
  }

  /** O negrito, a seta, a barra… nas letras selecionadas. Repetido, tira. */
  comAEfeito(comando: string) {
    if (!this.fiel) return;
    this.sairDoLatex();
    const [de, ate] = this.campo.selection.ranges[0];
    if (de === ate) return;
    const dentro = daPeca(this.campo.getValue(de, ate, "latex"), this.original, this.d);
    const irmaos = comando === "\\mathbf" ? ["\\mathbf", "\\boldsymbol", "\\bm"] : [comando];
    const tirar = irmaos.find((c) => dentro.startsWith(`${c}{`) && fechaNoFim(dentro, c.length));
    const novo = tirar ? dentro.slice(tirar.length + 1, -1) : `${comando}{${dentro}}`;
    this.mudar(() => {
      this.selecionar(de, ate);
      this.insere(this.paraEla(novo), { selectionMode: "after" });
      this.selecionar(de, this.m.position);
    });
    this.moveu();
  }

  private aoDarEnter(ctrl: boolean) {
    if (!this.fiel) return;
    const amb = this.ambiente();
    if (this.o.naFrase && !amb) return this.o.aoSair("depois");
    if (ctrl && !amb) return this.o.aoSair("depois");
    this.linhaNova();
  }

  /** A linha seguinte: na conta, alinhada no "="; na matriz e no sistema, com as caixas. Fora deles, a fórmula vira uma conta. */
  linhaNova() {
    if (!this.fiel) return;
    this.limparEscrita();
    const amb = this.ambiente();
    this.mudar(() => {
      if (!amb) {
        const conta = this.emConta();
        this.campo.setValue(conta, { silenceNotifications: true, selectionMode: "after" });
        const a = this.m.root.children.find((x) => x.type === "array");
        if (a) {
          this.naCelula(a, a.rowCount - 1, a.colCount - 1);
          this.igualPosto = { a, linha: a.rowCount - 1 };
        }
        return;
      }
      const { a, linha } = amb;
      const nome = a.environmentName ?? "";
      a.addRowAfter(linha);
      if (nome === "aligned" && a.colCount > 1) {
        this.trocarACelula(a, linha + 1, 0, "");
        this.trocarACelula(a, linha + 1, 1, "=\\placeholder{}");
        for (let c = 2; c < a.colCount; c++) this.trocarACelula(a, linha + 1, c, "");
        this.naCelula(a, linha + 1, 1);
        this.igualPosto = { a, linha: linha + 1 };
      } else this.naCelula(a, linha + 1, 0);
    });
  }

  /** Troca o que está numa célula. */
  private trocarACelula(a: Atomo, linha: number, coluna: number, latex: string) {
    const celula = a.getCell(linha, coluna);
    if (!celula) return;
    this.selecionar(this.m.offsetOf(celula[0]), this.m.offsetOf(celula[celula.length - 1]));
    if (!this.m.selectionIsCollapsed) this.campo.executeCommand("deleteBackward");
    if (latex) {
      this.porCursor((a.getCell(linha, coluna) as Atomo[])[0]);
      this.insere(latex, { selectionMode: "after" });
    }
  }

  /** Ctrl+D: a linha do cursor de novo, logo abaixo. Fora de várias linhas, a fórmula vira uma conta com as duas iguais. */
  repetirALinha() {
    if (!this.fiel || !this.entregue.trim() || (this.o.naFrase && !this.ambiente())) return;
    this.limparEscrita();
    if (!this.ambiente()) {
      this.mudar(() => {
        const conta = this.emConta();
        this.campo.setValue(conta, { silenceNotifications: true, selectionMode: "after" });
        const a = this.m.root.children.find((x) => x.type === "array");
        if (a) this.copiarALinha(a, 0, 1);
      });
      return;
    }
    const { a, linha } = this.ambiente() as { a: Atomo; linha: number };
    this.mudar(() => {
      a.addRowAfter(linha);
      this.copiarALinha(a, linha, linha + 1);
    });
  }

  private copiarALinha(a: Atomo, de: number, para: number) {
    for (let c = 0; c < a.colCount; c++) {
      const celula = a.getCell(de, c);
      if (!celula) continue;
      const ini = this.m.offsetOf(celula[0]);
      const fim = this.m.offsetOf(celula[celula.length - 1]);
      this.trocarACelula(a, para, c, ini === fim ? "" : this.campo.getValue(ini, fim, "latex"));
    }
    const ultima = a.getCell(para, a.colCount - 1);
    if (ultima) this.porCursor(ultima[ultima.length - 1]);
  }

  /** Tira a linha do cursor. A conta que fica com uma linha só volta a ser a fórmula de sempre. */
  tirarALinha() {
    const amb = this.ambiente();
    if (!this.fiel || !amb || amb.a.rowCount < 2) return;
    this.limparEscrita();
    this.mudar(() => {
      const { a, linha, coluna } = amb;
      a.removeRow(linha);
      const c = a.getCell(Math.max(0, linha - 1), coluna);
      if (c) this.porCursor(c[c.length - 1]);
      const uma = CONTAS.has(a.environmentName ?? "") && a.rowCount === 1 ? semConta(this.campo.getValue("latex")) : null;
      if (uma !== null) this.campo.setValue(uma, TROCAR);
      // A linha de baixo saiu: o cursor fica no fim da de cima.
      else if (CONTAS.has(a.environmentName ?? "")) this.naCelula(a, Math.max(0, linha - 1), a.colCount - 1);
    });
  }

  coluna(oQue: "nova" | "tirar") {
    const amb = this.ambiente();
    // Numa tabela `array`, as colunas e os fios estão escritos no código, e a peça não os acompanha: ali é por ele que se muda.
    if (!this.fiel || !amb || amb.a.environmentName === "array" || (oQue === "tirar" && amb.a.colCount < 2)) return;
    this.limparEscrita();
    const { a, linha, coluna } = amb;
    this.mudar(() => {
      this.campo.executeCommand(oQue === "nova" ? "addColumnAfter" : "removeColumn");
      if (oQue === "tirar") return;
      // A coluna nova nasce com as caixas, como a linha.
      for (let i = 0; i < a.rowCount; i++) if (a.getCell(i, coluna + 1)?.every((x) => x.type === "first")) this.trocarACelula(a, i, coluna + 1, "\\placeholder{}");
      this.naCelula(a, linha, coluna + 1);
    });
  }

  /** A borda da matriz do cursor, e só a dela. */
  borda(ambiente: string) {
    this.sairDoLatex();
    if (!this.fiel || !this.ambiente()) return;
    const { a } = this.ambiente() as { a: Atomo };
    this.mudar(() => {
      this.campo.executeCommand(["setEnvironment", ambiente] as never);
      a.isDirty = true;
    });
  }

  /** O `&` de quem escreve em LaTeX: a coluna seguinte, que se cria se for a última de uma matriz. */
  private proximaColuna() {
    const amb = this.ambiente();
    if (!amb) return this.por1("&", () => void this.insere("\\&", { selectionMode: "after" }));
    this.escrito = [];
    const { a, linha, coluna } = amb;
    if (this.igualPosto?.a === a && this.igualPosto.linha === linha && coluna === 1) {
      // "\\\\ &= c" e "\\\\ x &= c": o que se escreveu depois do "=" era o lado esquerdo.
      const celula = a.getCell(linha, 1) as Atomo[];
      const antes = this.campo.getValue(this.m.offsetOf(celula[1] ?? celula[0]), this.m.offsetOf(celula[celula.length - 1]), "latex").replace(/\\placeholder\{\}/g, "").trim();
      this.igualPosto = null;
      this.mudar(() => {
        if (antes) this.trocarACelula(a, linha, 0, antes);
        this.trocarACelula(a, linha, 1, "\\placeholder{}");
        this.naCelula(a, linha, 1);
      });
      return this.moveu();
    }
    if (coluna + 1 < a.colCount) this.naCelula(a, linha, coluna + 1);
    else this.coluna("nova");
    this.moveu();
  }

  /** Tab: a próxima caixa vazia. Sem nenhuma, a próxima parte; na última, sai. */
  proximaCaixa(passo: 1 | -1) {
    this.limparEscrita();
    const { m } = this;
    const [de, ate] = this.campo.selection.ranges[0];
    for (let i = passo > 0 ? ate + 1 : de; i > 0 && i <= m.lastOffset; i += passo) {
      if (m.at(i).type === "placeholder") {
        this.selecionar(i - 1, i);
        return this.moveu();
      }
    }
    const caixa = this.caixaDoCursor();
    const moldura = caixa && (this.aqui.parent === caixa || this.medidaDoCursor()) && this.molduraDa(caixa);
    if (caixa && moldura) {
      const caixas = this.caixasDe(moldura);
      const outra = caixas[caixas.indexOf(caixa) + passo];
      if (outra) this.irParaACaixa(m.offsetOf(outra.lastChild));
      else this.porCursor(passo > 0 ? moldura : moldura.leftSibling);
      return this.moveu();
    }
    if (this.paraForaDaParte(passo)) return this.moveu();
    if (this.o.aoPassarPeloTab) this.o.aoPassarPeloTab(passo);
    else this.o.aoSair(passo > 0 ? "depois" : "antes");
  }

  /** Sem caixa vazia, o Tab passa para a célula seguinte, para fora da parte em que está ou para a ponta. Falso: já estava nela. */
  private paraForaDaParte(passo: 1 | -1): boolean {
    const { m } = this;
    const { parent, parentBranch } = this.aqui;
    if (parent?.type === "array" && Array.isArray(parentBranch)) {
      const n = parentBranch[0] * parent.colCount + parentBranch[1] + passo;
      const celula = n >= 0 ? parent.getCell(Math.floor(n / parent.colCount), n % parent.colCount) : undefined;
      if (celula) return this.porCursor(celula[celula.length - 1]), true;
      if (parent === this.contaDeFora()) return false;
    }
    if (parent?.parent) return this.porCursor(passo > 0 ? parent : parent.leftSibling), true;
    if (passo > 0 ? m.position >= m.lastOffset : m.position <= 0) return false;
    m.position = passo > 0 ? m.lastOffset : 0;
    return true;
  }

  private apagar(para: -1 | 1, palavra: boolean) {
    if (!this.fiel) return;
    if (para < 0 && !palavra && this.apagarNoLatex()) return;
    this.sairDoLatex();
    this.foraDoSimbolo();
    this.escrito = [];
    this.esperaChave = false;
    if (para < 0 && !palavra && this.apagarParaTras()) return;
    // Com algo selecionado, o que se apaga é um passo; letra por letra, elas se juntam como no texto.
    this.mudar(() => {
      this.campo.executeCommand(para < 0 ? (palavra ? "deletePreviousWord" : "deleteBackward") : palavra ? "deleteNextWord" : "deleteForward");
      this.mostrarACaixaVazia();
    }, !this.m.selectionIsCollapsed);
    // O expoente voltou a ficar vazio: um `{` só o abre, como antes da letra errada.
    if (this.fresco && this.noRamo(this.fresco) && !this.temAlgo(this.fresco)) this.esperaChave = true;
    this.moveu();
  }

  /** No LaTeX que se está digitando, o apagar desfaz a última coisa digitada. */
  private apagarNoLatex(): boolean {
    const { latex, nome } = this;
    if (!latex || !this.m.selectionIsCollapsed && this.aqui.type !== "placeholder") return false;
    const semLetra = !!nome && latex.antes.endsWith("{");
    if (!latex.apagar()) return false;
    if (semLetra) latex.apagar();
    this.mostrarOLatex();
    if (semLetra) this.sairDoLatex();
    return true;
  }

  /** O apagar que a MathLive erra: em `\log_{10}` ela apagaria o "log" inteiro; numa linha vazia da conta, nada. */
  private apagarParaTras(): boolean {
    if (this.fiel && this.apagarNaMoldura()) return true;
    if (!this.fiel || !this.m.selectionIsCollapsed) return false;
    const a = this.aqui;
    const par = a.parent;
    // "f(" e o Backspace: o lado que fecha entrou com o que abre, e sai com ele.
    if (par?.type === "leftright" && a.isFirstSibling && SINAL_DO_LADO[par.rightDelim ?? ""] && this.irmaos().every((x) => x.type === "placeholder")) {
      this.mudar(() => {
        this.selecionar(this.m.offsetOf(par.leftSibling), this.m.offsetOf(par));
        this.campo.executeCommand("deleteBackward");
      }, false);
      return this.moveu(), true;
    }
    const amb = this.ambiente();
    if (amb && a.parent === amb.a && CONTAS.has(amb.a.environmentName ?? "")) {
      const { linha, coluna } = amb;
      const vazia = (amb.a.rows?.[linha] ?? []).every((c) => c.every((x) => x.type === "first" || x.type === "placeholder" || x.value === "="));
      if (vazia && amb.a.rowCount > 1 && (a.isFirstSibling || a.value === "=")) return this.tirarALinha(), true;
      if (a.isFirstSibling && (coluna > 0 || linha > 0)) {
        const c = coluna > 0 ? amb.a.getCell(linha, coluna - 1) : amb.a.getCell(linha - 1, amb.a.colCount - 1);
        if (c) this.porCursor(c[c.length - 1]);
        return this.moveu(), true;
      }
    }
    if (a.type !== "first" && a.parentBranch !== "body" && (a.parent?.command === "\\log" || a.parent?.command === "\\ln")) {
      const p = this.m.position;
      this.mudar(() => {
        this.selecionar(p - 1, p);
        this.campo.executeCommand("deleteBackward");
      }, false);
      return true;
    }
    return false;
  }

  /** O apagar em volta das caixas de um atalho ou de uma medida. */
  private apagarNaMoldura(): boolean {
    const { m } = this;
    const a = this.aqui;
    const temEscrito = (c: Atomo) => (c.children ?? []).some((x) => x.parent === c && x.type !== "first" && x.type !== "placeholder");
    // Logo depois dela: entra na última caixa, como na fração. Sem nada escrito, sai inteira.
    if (m.selectionIsCollapsed && this.ehMoldura(a)) {
      const caixas = this.caixasDe(a);
      if (!caixas.some(temEscrito)) return false;
      this.irParaACaixa(m.offsetOf(caixas[caixas.length - 1].lastChild));
      return this.moveu(), true;
    }
    const caixa = this.caixaDoCursor();
    const moldura = caixa && this.molduraDa(caixa);
    if (!caixa || !moldura || a.parent !== caixa) return false;
    const noComeco = m.selectionIsCollapsed ? a.type === "first" : a.type === "placeholder" && !temEscrito(caixa);
    if (!noComeco) return false;
    const caixas = this.caixasDe(moldura);
    if (!caixas.some(temEscrito)) {
      this.mudar(() => {
        this.selecionar(m.offsetOf(moldura.leftSibling), m.offsetOf(moldura));
        this.campo.executeCommand("deleteBackward");
      });
      return this.moveu(), true;
    }
    const antes = caixas[caixas.indexOf(caixa) - 1];
    if (antes) this.irParaACaixa(m.offsetOf(antes.lastChild));
    // Na primeira caixa de um atalho, o que se apaga é a moldura dele, e ele fica por extenso; antes de uma medida não há nada.
    else if (/^apud-q/.test(this.classe(moldura)) || caixa.parent === moldura) this.porCursor(moldura.leftSibling);
    else
      this.mudar(() => {
        m.position = m.offsetOf(caixa.leftSibling);
        this.campo.executeCommand("deleteBackward");
      });
    return this.moveu(), true;
  }

  // ---- O que se escreve em LaTeX com `\` ----

  /**
   * A partir da primeira chave que a pessoa abre, o que ela digita é código (latex-digitado.ts), e a peça só o mostra. Uma seta, um
   * clique, um botão ou o apagar voltam ao jeito de sempre, até a letra seguinte.
   */
  private entrarNoLatex(): boolean {
    if (this.latex) return true;
    if (this.campo.mode === "text") return false;
    // O cursor dentro do código, que se corta em dois.
    const partes = this.divididoNoCursor();
    if (!partes) return false;
    this.limparEscrita();
    this.latex = new LatexDigitado(partes[0], partes[1], this.lerOsAtalhos());
    this.emLatex = true;
    return true;
  }

  private teclaNoLatex(c: string, esperava = false) {
    const { latex } = this;
    if (!latex) return;
    // No código, a barra já é simples: quem aprendeu o "//" não fica com duas.
    if (c === "/" && !latex.noCru && !latex.noTexto && /(^|[^\\/])\/$/.test(latex.antes)) return;
    // A chave do expoente que a tecla `^` já abriu.
    if (!(c === "{" && esperava && latex.antes.endsWith("{"))) latex.tecla(c);
    this.mostrarOLatex();
  }

  /** O código digitado, na peça, com o cursor no lugar. Pela metade (um `\hspace{1`), fica à vista o que já se lia. */
  private mostrarOLatex(passo = false) {
    const vista = this.latex?.vista();
    if (!vista) {
      // Um número pela metade ("9,") ainda não é um erro.
      const falta = this.latex?.noCru ? null : this.latex?.erro();
      if (falta) this.o.aoRecusar(falta);
      return this.moveu();
    }
    const { m } = this;
    this.calado = true;
    try {
      this.campo.setValue(this.paraEla(vista.comCursor), TROCAR);
      let onde = m.lastOffset;
      for (let i = 1; i <= m.lastOffset; i++) if (m.at(i).value === CURSOR) onde = i - 1;
      this.campo.setValue(this.paraEla(vista.marcado), TROCAR);
      if (onde < m.lastOffset && m.at(onde + 1).type === "placeholder") this.selecionar(onde, onde + 1);
      else m.position = Math.min(onde, m.lastOffset);
    } finally {
      this.calado = false;
    }
    this.lugarDoLatex = this.lugarEscolhido();
    this.original = vista.codigo;
    if (vista.codigo !== this.entregue) this.guardar(vista.codigo, passo, vista.marcado);
    this.moveu();
  }
  private lugarDoLatex = "";
  private lugarEscolhido = () => JSON.stringify(this.campo.selection.ranges);

  /** O R de `\mathbb`, o "pH" de `\mathrm`, o nome de uma função: letras que a pessoa vai escrever depois de escolher o jeito delas. */
  private nome: { umaLetra: boolean; emLatex: boolean } | null = null;

  /** Na peça, a letra que entra na caixa perde o jeito que a caixa tinha: elas se escrevem no código. */
  private comecarONome(comando: string) {
    const { emLatex } = this;
    if (!this.entrarNoLatex()) return;
    this.latex?.comando(comando);
    this.latex?.tecla("{");
    this.nome = { umaLetra: DE_UMA_LETRA.test(comando), emLatex };
    this.mostrarOLatex();
  }

  /** O primeiro sinal que não é letra já é de fora do nome. */
  private acabarONome() {
    const { nome, latex } = this;
    this.nome = null;
    if (!nome || !latex) return;
    latex.tecla("}");
    this.mostrarOLatex();
    this.emLatex = nome.emLatex;
    if (!nome.emLatex) this.sairDoLatex();
  }

  /** A fórmula vai fechar: o LaTeX pela metade se guarda como está. */
  terminar() {
    const { latex } = this;
    if (latex && !this.destruido && !latex.vista()) this.guardar(latex.cru(), false);
  }

  private sairDoLatex() {
    const { latex } = this;
    if (!latex || this.destruido) return;
    if (this.nome) this.emLatex = this.nome.emLatex;
    this.nome = null;
    this.latex = null;
    const onde = this.campo.selection;
    // Pela metade, o código fica guardado como está, e a fórmula passa a se mudar por ele: nada do que se digitou se perde.
    if (!latex.vista()) this.guardar(latex.cru(), false);
    this.conferir(this.entregue);
    this.campo.selection = onde;
    if (!this.fiel) this.o.aoMudar(this.entregue, false);
  }

  /** Um comando completo, digitado na busca, e o que veio depois dele. Os que têm caixas são código; um sinal só é um sinal. */
  comando(comando: string, modelo: string, depois: string) {
    if (!this.fiel) return;
    // `\}`: a chave do par que a tecla abriu, com o cursor ainda dentro dele.
    const fecha = /^\\(?:\}|r(?:brace|brack|vert))$/.test(comando) ? SINAL_DO_LADO[comando] : undefined;
    if (fecha && !this.latex && !this.emLatex && this.parEmVolta(fecha)) return this.parentese(fecha), depois === " " ? undefined : this.digitar(depois);
    const faz = EFEITOS.get(comando)?.faz;
    // Sem a chave, a medida abre as caixas dela, e a reação, a linha.
    if (depois !== "{" && (faz === "medida" || faz === "quimica")) return this.inserir(modelo);
    if (faz !== "sinal") this.foraDaMedida();
    const soUmSinal = !modelo.includes("#?") && ["sinal", "funcao", "espaco"].includes(EFEITOS.get(comando)?.faz ?? "sinal");
    if ((this.emLatex || !soUmSinal || depois === "{") && this.entrarNoLatex()) {
      this.latex?.comando(comando);
      this.mostrarOLatex(true);
    } else {
      this.inserir(modelo);
      if (this.fresco && this.noRamo(this.fresco)) this.frescoCheio = true;
      // O espaço só acabou o comando.
      if (depois === " ") return;
    }
    this.digitar(depois);
  }

  /** Um `\nome` que não é um comando, ao sair: fica no código como foi digitado, e a fórmula leva a marca de que não se entende (R27o-6). */
  comoFoiDigitado(texto: string) {
    if (!this.fiel) return;
    this.sairDoLatex();
    const partes = this.fiel && this.divididoNoCursor();
    if (!partes) return;
    const [antes, depois] = semMarcas(partes.join(CURSOR), this.lerOsAtalhos()).split(CURSOR);
    this.guardar(`${antes}${texto}${/^[a-zA-Z]/.test(depois) ? " " : ""}${depois}`, true);
    this.conferir(this.entregue);
    this.o.aoMudar(this.entregue, false);
  }

  /** `\left(` e `\begin{pmatrix}`. */
  abrirNoLatex(abre: string, fecha: string, depois: string) {
    if (!this.fiel || !this.entrarNoLatex()) return;
    this.latex?.abrir(abre, fecha);
    this.mostrarOLatex(true);
    this.digitar(depois);
  }

  /** `\right)` e `\end{pmatrix}`. */
  fecharNoLatex(texto: string, depois: string) {
    if (!this.fiel || !this.entrarNoLatex()) return;
    this.latex?.fechar(texto);
    this.mostrarOLatex();
    this.digitar(depois);
  }

  /** O `\\`: a linha seguinte da matriz que se está digitando. Fora dela, é o Enter. */
  linhaNoLatex() {
    if (this.emLatex && this.entrarNoLatex() && this.latex?.linha()) return this.mostrarOLatex(true);
    this.linhaNova();
    this.emLatex = false;
  }
}

/** A chave que abre em `i` é a que fecha no fim do código. */
function fechaNoFim(s: string, i: number): boolean {
  let fundo = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "\\") j++;
    else if (s[j] === "{") fundo++;
    else if (s[j] === "}" && --fundo === 0) return j === s.length - 1;
  }
  return false;
}
