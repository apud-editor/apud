import { EFEITOS, NEGADOS, SINAIS_SOLTOS, type Alfabeto, type Borda, type Papel } from "./catalogo";
import { lerQuimica, partirAsReacoes } from "./quimica";
import { umAngulo, umaMedida, umaUnidade, umNumero, type Emprestado } from "./unidades";

// O leitor de LaTeX do Apud (R27a-1): transforma o código de uma fórmula numa árvore. Dela saem o PDF (typst.ts) e o texto
// legível (texto.ts); a mesma árvore vai servir para o Word (R27b) e para o .tex (R28).
//
// O que ele não conhece não passa calado: a leitura volta com o erro e o lugar dele, e quem desenha mostra o código. Ele só
// aceita os comandos do catálogo (catalogo.ts).

/** Um pedaço de `\text{…}`: letras, ou uma fórmula entre cifrões ("se $x$ for par"). */
export type PedacoDoTexto =
  | { texto: string; negrito?: true; italico?: true; letra?: "semSerifa" | "maquina" }
  | { formula: No[] }
  | { espaco: number };

/** Os índices, a potência e os sinais de derivada (as "linhas" de f′) de um pedaço. */
export interface Indices {
  tipo: "indices";
  /** O que leva os índices. Ausente: nada antes deles, como em `{}^2`. */
  base?: No;
  sobe?: No[];
  desce?: No[];
  linhas?: number;
}

export type No =
  /** Uma letra ou um sinal sem espaço em volta. `sinal`: não muda de alfabeto (∞, ∅). */
  | { tipo: "letra"; letra: string; alfabeto: Alfabeto; sinal?: true }
  /** `onde` só existe durante a leitura: o lugar no código, para saber se a vírgula está colada nos algarismos. */
  | { tipo: "numero"; numero: string; alfabeto: Alfabeto; onde?: number }
  | { tipo: "sinal"; sinal: string; papel: Papel; limites?: boolean; forcado?: true; semLimites?: true; onde?: number }
  /** `forcado`: os limites ficam em cima e embaixo também dentro da frase (`\limits`). */
  | { tipo: "funcao"; nome: No[]; limites: boolean; forcado?: true }
  /** `solto`: só durante a leitura, a reação química, que a lista em volta recebe peça por peça. */
  | { tipo: "grupo"; nos: No[]; solto?: true }
  | { tipo: "texto"; pedacos: PedacoDoTexto[] }
  | Indices
  | { tipo: "fracao"; cima: No[]; baixo: No[]; tamanho?: "grande" | "pequeno"; combinacao?: true }
  | { tipo: "raiz"; dentro: No[]; grau?: No[] }
  | { tipo: "acento"; sinal: string; largo?: true; dentro: No[] }
  | { tipo: "traco"; onde: "cima" | "baixo"; dentro: No[] }
  | { tipo: "chave"; onde: "cima" | "baixo"; sinal: string; dentro: No[] }
  /** `daQuimica`: a de uma reação, que pode não ter texto nenhum. */
  | { tipo: "seta"; sinal: string; cima: No[]; baixo: No[]; daQuimica?: true }
  | { tipo: "empilhar"; onde: "cima" | "baixo"; nota: No[]; base: No[] }
  | { tipo: "linhasDoLimite"; linhas: No[][] }
  | { tipo: "riscar"; como: "sobe" | "desce" | "xis"; dentro: No[] }
  | { tipo: "caixa"; dentro: No[] }
  | { tipo: "esconder"; largura: boolean; altura: boolean; dentro: No[] }
  | { tipo: "papel"; papel: Papel; dentro: No[]; semLimites?: true }
  | { tipo: "negar"; dentro: No }
  /** O que está entre `\left` e `\right`; `partes` se separa em cada `\middle`. "" é o ponto, sem sinal. */
  | { tipo: "cerca"; abre: string; fecha: string; partes: No[][]; meios: string[] }
  /** `\big(` e os irmãos: um sinal só, do tamanho pedido. */
  | { tipo: "delimitador"; sinal: string; em: number; lado: "abre" | "fecha" | "relacao" | "letra" }
  | { tipo: "matriz"; borda: Borda; linhas: No[][][]; pequena?: true; colunas?: readonly ("l" | "c" | "r")[]; tracos?: number[]; filetes?: number[] }
  | { tipo: "casos"; lado: "abre" | "fecha"; linhas: No[][][]; grande?: true }
  | { tipo: "contas"; alinhada: boolean; linhas: No[][][] }
  | { tipo: "espaco"; em: number }
  /** O espaço com medida absoluta (`\hspace{1cm}`), em pontos. */
  | { tipo: "espacoMedido"; pt: number }
  /** `\displaystyle` e os outros: valem até o fim do grupo. */
  | { tipo: "tamanho"; como: "grande" | "linha" | "indice" | "indiceDoIndice" }
  | { tipo: "modulo"; comParenteses: boolean; dentro: No[] }
  /** Os números que vêm antes de uma letra e são dela (R27e-1): o isótopo, "²³⁸₉₂U". */
  | { tipo: "esquerda"; sobe?: No[]; desce?: No[]; base: No }
  /** O traço de uma ligação química ("C−C", "C=O"): sem espaço em volta, e não é conta nem igualdade. */
  | { tipo: "ligacao"; sinal: string }
  /** Uma medida, que não se parte no fim da linha. `falta`: uma das caixas dela ficou vazia. */
  | { tipo: "junto"; dentro: No[]; falta?: true };

/** Uma linha da equação: as células, separadas pelo `&` do LaTeX. */
export interface LinhaDaFormula {
  celulas: No[][];
  /** A pessoa escreveu `\notag` ou `\nonumber` nela. */
  semNumero?: true;
  /** O código da linha, sem o `\\`: por ele a linha se reconhece quando outra entra antes. */
  codigo: string;
}

export interface FormulaLida {
  /** Pelo menos uma. Mais de uma: a conta em várias linhas (`aligned`, `align`, ou `\\` solto). */
  linhas: LinhaDaFormula[];
  /** As linhas se alinham no `&`. Falso: cada uma no centro (`gathered`). */
  alinhada: boolean;
}

export interface ErroDaFormula {
  /** O que há de errado, em português: "comando desconhecido: \foo". */
  motivo: string;
  /** Onde, contado em letras do código. */
  onde: number;
}

export type Leitura = { formula: FormulaLida; erro?: undefined } | { formula?: undefined; erro: ErroDaFormula };

/** Além disto, uma parte dentro da outra derrubaria a montagem do PDF. Nenhuma fórmula de verdade chega perto. */
const FUNDO_MAXIMO = 24;
/** Uma fórmula maior que isto não é fórmula: é um texto colado no lugar errado. */
export const TAMANHO_MAXIMO = 20_000;

/** Uma fórmula do trabalho: o código, como a pessoa o escreveu, e o que ele vale quando usa atalhos dela (atalhos.ts). */
export interface FormulaEscrita {
  formula: string;
  /** O código com os atalhos por extenso. Não vai para o arquivo; sem atalhos na fórmula, não há. */
  vale?: string;
}
/** O começo do que vale uma fórmula cujos atalhos não têm fim: o resto é o motivo. Um sinal que ninguém digita. */
export const ATALHO_SEM_FIM = "\ufdd0";
/** O código que se entende sem conhecer os atalhos da pessoa: o que vai para outro programa. */
export const codigoInteiro = ({ formula, vale }: FormulaEscrita): string => (vale === undefined || vale.startsWith(ATALHO_SEM_FIM) ? formula : vale);

class Falha extends Error {
  constructor(
    readonly motivo: string,
    readonly onde: number,
  ) {
    super(motivo);
  }
}

const DIGITO = /[0-9]/;
const LETRA = /\p{L}/u;
/** Um acento colado pronto ("x̄"), que o Unicode põe depois da letra: é uma marca, e não uma letra. */
const MARCA = /^\p{M}/u;
/** As marcas que só dizem como desenhar a letra (a da figurinha): não mudam a fórmula. */
const SEM_DESENHO = /^[\ufe00-\ufe0f\u034f]$/;
const CEM_PT = { pt: 1, bp: 1, mm: 72 / 25.4, cm: 720 / 25.4, in: 72 } as const;

/** O que para a leitura de uma lista: o grupo que fecha, a linha ou a coluna que acaba. */
type Fim = "chave" | "colchete" | "right" | "ambiente" | "tudo" | "cifrao";

class Leitor {
  i = 0;
  private fundo = 0;
  private alfabeto: Alfabeto = "italico";
  /** As linhas em leitura do ambiente de contas de fora, para o `\notag` saber em qual está. */
  semNumero = false;

  constructor(readonly s: string) {}

  falhar(motivo: string, onde = this.i): never {
    throw new Falha(motivo, onde);
  }

  /** A letra (inteira, também fora do plano básico) neste ponto. */
  private car(): string {
    const c = this.s.codePointAt(this.i);
    return c === undefined ? "" : String.fromCodePoint(c);
  }

  pularEspacos() {
    while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++;
  }

  /** O comando que começa aqui ("\frac", "\,"), sem andar. */
  comando(): string {
    if (this.s[this.i] !== "\\") return "";
    const m = /^\\(?:[a-zA-Z]+|[^])/u.exec(this.s.slice(this.i, this.i + 60));
    return m ? m[0] : "\\";
  }

  private andarComando(c: string) {
    this.i += c.length;
    if (/^\\[a-zA-Z]/.test(c)) this.pularEspacos();
  }

  private descer<T>(fazer: () => T): T {
    if (++this.fundo > FUNDO_MAXIMO) this.falhar("há partes demais uma dentro da outra");
    try {
      return fazer();
    } finally {
      this.fundo--;
    }
  }

  private comAlfabeto<T>(alfabeto: Alfabeto, fazer: () => T): T {
    const antes = this.alfabeto;
    // O negrito por cima do reto continua reto; o resto, o de dentro manda.
    this.alfabeto = antes === "negritoItalico" && alfabeto === "reto" ? "negrito" : antes === "reto" && alfabeto === "negritoItalico" ? "negrito" : alfabeto;
    try {
      return fazer();
    } finally {
      this.alfabeto = antes;
    }
  }

  /** O argumento de um comando: o que está entre chaves, ou só a peça seguinte (`\frac12`). */
  argumento(de: string): No[] {
    return this.descer(() => {
      this.pularEspacos();
      const c = this.s[this.i];
      if (c === undefined || c === "}" || c === "&") this.falhar(`falta uma parte depois de ${de}`);
      if (c === "{") {
        const inicio = this.i++;
        const nos = this.lista("chave", inicio);
        return nos;
      }
      if (c === "^" || c === "_") this.falhar(`falta uma parte depois de ${de}`);
      const no = this.peca(true);
      return no ? soltos([semLugar(no)]) : [];
    });
  }

  /** O argumento entre colchetes, se houver (`\sqrt[3]{x}`). */
  private opcional(): No[] | undefined {
    this.pularEspacos();
    if (this.s[this.i] !== "[") return undefined;
    const inicio = this.i++;
    return this.descer(() => this.lista("colchete", inicio));
  }

  /** O que está entre as chaves, como foi escrito, e onde começa: a unidade e a reação, que têm leitura própria. */
  private cruComLugar(de: string): { texto: string; onde: number } {
    this.pularEspacos();
    const onde = this.i + 1;
    return { texto: this.cru(de), onde };
  }

  /** O que a leitura das unidades e a da química pedem a esta. */
  private emprestado(): Emprestado {
    return {
      formula: (codigo, onde, reto) => {
        const dentro = new Leitor(codigo);
        dentro.fundo = this.fundo + 1;
        if (dentro.fundo > FUNDO_MAXIMO) this.falhar("há partes demais uma dentro da outra", onde);
        dentro.alfabeto = reto ? "reto" : "italico";
        try {
          return dentro.lista("tudo", 0);
        } catch (e) {
          if (e instanceof Falha) throw new Falha(e.motivo, Math.max(0, e.onde + onde));
          throw e;
        }
      },
      falhar: (motivo, onde) => this.falhar(motivo, onde),
      descer: (fazer) => this.descer(fazer),
    };
  }

  /** As opções entre colchetes de um comando, que ficam de fora. */
  private opcoes() {
    const inicio = this.i;
    let fundo = 0;
    for (this.i++; this.i < this.s.length; this.i++) {
      const c = this.s[this.i];
      if (c === "\\") this.i++;
      else if (c === "{") fundo++;
      else if (c === "}") fundo--;
      else if (c === "]" && fundo <= 0) return void this.i++;
    }
    this.falhar("um colchete [ não fecha", inicio);
  }

  /** As letras cruas entre chaves: o nome de um ambiente, uma medida. */
  private cru(de: string): string {
    this.pularEspacos();
    const inicio = this.i;
    if (this.s[this.i] !== "{") this.falhar(`falta a chave depois de ${de}`);
    let fundo = 0;
    for (; this.i < this.s.length; this.i++) {
      if (this.s[this.i] === "\\") this.i++;
      else if (this.s[this.i] === "{") fundo++;
      else if (this.s[this.i] === "}" && --fundo === 0) return this.s.slice(inicio + 1, this.i++);
    }
    return this.falhar("uma chave { não fecha", inicio);
  }

  /**
   * As peças até o fim pedido, que fica para trás (a chave que fecha some; `\right` e `\end` ficam para quem chamou). Dentro
   * de um ambiente, para também no `&` e no `\\`.
   */
  lista(fim: Fim, inicio: number): No[] {
    const nos: No[] = [];
    const alfabeto = this.alfabeto;
    const fundo = this.fundo;
    for (;;) {
      this.pularEspacos();
      const c = this.s[this.i];
      if (c === undefined) {
        if (fim === "tudo" || fim === "ambiente") break;
        this.falhar(fim === "chave" ? "uma chave { não fecha" : fim === "colchete" ? "um colchete [ não fecha" : fim === "cifrao" ? "um cifrão $ não fecha" : "falta o \\right deste \\left", inicio);
      }
      if (c === "}") {
        if (fim === "chave") {
          this.i++;
          break;
        }
        this.falhar("há uma chave } a mais");
      }
      if (c === "]" && fim === "colchete") {
        this.i++;
        break;
      }
      if (c === "$") {
        if (fim === "cifrao") {
          this.i++;
          break;
        }
        this.falhar("há um cifrão $ dentro da fórmula");
      }
      if (c === "&") {
        if (fim === "ambiente") break;
        this.falhar("há um & fora de uma matriz ou de uma conta em várias linhas");
      }
      const comando = this.comando();
      if (comando === "\\\\" || comando === "\\end") {
        if (fim === "ambiente") break;
        this.falhar(comando === "\\end" ? "há um \\end sem o \\begin" : "há um \\\\ fora de uma matriz ou de uma conta em várias linhas");
      }
      if (comando === "\\right" || comando === "\\middle") {
        if (fim === "right") break;
        this.falhar(`há um ${comando} sem o \\left`);
      }
      if (comando === "\\limits" || comando === "\\nolimits") {
        const ultimo = nos[nos.length - 1];
        if (!ultimo || (ultimo.tipo !== "funcao" && !(ultimo.tipo === "sinal" && ultimo.papel === "grande") && !(ultimo.tipo === "papel" && ultimo.papel === "grande")))
          this.falhar(`${comando} só vale depois de uma soma, de uma integral ou de uma função`);
        this.andarComando(comando);
        if (comando === "\\limits") nos[nos.length - 1] = ultimo.tipo === "funcao" ? { ...ultimo, limites: true, forcado: true } : ({ ...ultimo, limites: true, ...(ultimo.tipo === "sinal" ? { forcado: true } : {}) } as No);
        else nos[nos.length - 1] = ultimo.tipo === "funcao" ? { tipo: "funcao", nome: ultimo.nome, limites: false } : ({ ...ultimo, semLimites: true } as No);
        continue;
      }
      if (c === "^" || c === "_" || c === "'" || c === "’" || c === "′") {
        this.indices(nos);
        continue;
      }
      const no = this.peca(false);
      if (no?.tipo === "tamanho") {
        // O resto da lista vai para dentro do tamanho novo: é uma parte dentro da outra. Dois seguidos valem o último.
        if (nos[nos.length - 1]?.tipo === "tamanho") nos.pop();
        else if (++this.fundo > FUNDO_MAXIMO) this.falhar("há partes demais uma dentro da outra");
      }
      if (no) nos.push(no);
    }
    this.alfabeto = alfabeto;
    this.fundo = fundo;
    return soltos(juntarNumeros(nos, this.s));
  }

  /** `^`, `_` e `'`: vão para a última peça. */
  private indices(nos: No[]) {
    const onde = this.i;
    const c = this.s[this.i];
    const ultimo = nos[nos.length - 1];
    let no: Indices;
    if (ultimo?.tipo === "indices") no = ultimo;
    else {
      const semBase = !ultimo || ["espaco", "espacoMedido", "tamanho"].includes(ultimo.tipo);
      no = { tipo: "indices", ...(semBase ? {} : { base: ultimo }) };
      if (semBase) nos.push(no);
      else nos[nos.length - 1] = no;
    }
    if (c === "'" || c === "’" || c === "′") {
      if (no.sobe) this.falhar("há duas potências na mesma letra", onde);
      while ("'’′".includes(this.s[this.i]) && this.i < this.s.length) {
        this.i++;
        no.linhas = (no.linhas ?? 0) + 1;
      }
      return;
    }
    this.i++;
    if (c === "^" ? no.sobe : no.desce) this.falhar(c === "^" ? "há duas potências na mesma letra" : "há dois índices na mesma letra", onde);
    const alfabeto = this.alfabeto;
    const dentro = this.argumento(c);
    this.alfabeto = alfabeto;
    if (c === "^") no.sobe = dentro;
    else no.desce = dentro;
  }

  private letra(letra: string, sinal?: true): No {
    return { tipo: "letra", letra, alfabeto: this.alfabeto, ...(sinal ? { sinal } : {}) };
  }

  /** Uma peça, com os acentos colados nela. */
  private peca(sozinha: boolean): No | null {
    let no = this.pecaSemAcento(sozinha);
    for (let c = this.car(); MARCA.test(c); c = this.car()) {
      if (!no && !SEM_DESENHO.test(c)) this.falhar("há um acento sem a letra dele");
      no = no && this.comAcento(no, c);
      this.i += c.length;
    }
    return no;
  }

  /** A peça com o acento que veio colado nela: vale o mesmo que o comando ("x̄" é `\bar{x}`; "=" com o traço, `\not=`). */
  private comAcento(no: No, marca: string): No {
    if (SEM_DESENHO.test(marca)) return no;
    if (marca === "\u0338" || marca === "\u0337") return negado(no);
    const dentro = [semLugar(no)];
    if (marca === "\u0305") return { tipo: "traco", onde: "cima", dentro };
    if (marca === "\u0331" || marca === "\u0332") return { tipo: "traco", onde: "baixo", dentro };
    if (!ACENTOS.has(marca)) this.falhar("há um acento que não se conhece");
    return { tipo: "acento", sinal: marca, dentro };
  }

  /** `sozinha`: é o argumento de um comando, e um número vale só o primeiro algarismo (`\frac12`). */
  private pecaSemAcento(sozinha: boolean): No | null {
    const onde = this.i;
    const c = this.car();
    if (c === "\\") return this.doComando(sozinha);
    this.i += c.length;
    if (c === "{") return this.descer(() => ({ tipo: "grupo", nos: this.lista("chave", onde) }) as No);
    if (c === "~") return { tipo: "espaco", em: 0.25 };
    if (c === "$") this.falhar("há um cifrão $ dentro da fórmula", onde);
    if (DIGITO.test(c)) return { tipo: "numero", numero: c, alfabeto: this.alfabeto, onde };
    if (c === "|") return { tipo: "sinal", sinal: "|", papel: "letra" };
    if (c === "‖") return { tipo: "sinal", sinal: "‖", papel: "letra" };
    const grega = GREGAS.get(c);
    if (grega) return this.letra(grega);
    const solto = SINAIS_SOLTOS.get(c);
    if (solto) return solto.papel === "letra" ? this.letra(solto.sinal, true) : ({ tipo: "sinal", ...solto, onde });
    if (LETRA.test(c)) return this.letra(c.normalize("NFC"));
    // Um sinal que não está no catálogo mas que se colou pronto sai como é: não é comando, e a letra de matemática (ou a do
    // texto) o desenha. As marcas invisíveis (largura zero, controle) somem. O sinal sem nome (o da letra Symbol, de um
    // Word antigo) nenhuma letra desenha: ele não pode sumir calado.
    if (/[\p{Co}\p{Cn}\p{Cs}]/u.test(c)) this.falhar("há um sinal que não se lê", onde);
    if (MARCA.test(c)) {
      if (SEM_DESENHO.test(c)) return null;
      this.falhar("há um acento sem a letra dele", onde);
    }
    if (/[\p{C}\p{Z}]/u.test(c)) return null;
    return this.letra(c, true);
  }

  private doComando(sozinha: boolean): No | null {
    const onde = this.i;
    let c = this.comando();
    if (c === "\\") this.falhar("há uma barra invertida no fim da fórmula");
    if (/^\\\s$/.test(c)) c = "\\ ";
    if (c === "\\begin") return this.descer(() => this.ambiente());
    if (c === "\\(" || c === "\\)" || c === "\\[" || c === "\\]") this.falhar(`${c} só vale em volta da fórmula inteira`);
    const efeito = EFEITOS.get(c);
    if (!efeito) this.falhar(`comando desconhecido: ${c}`);
    this.andarComando(c);
    switch (efeito.faz) {
      case "sinal":
        if (efeito.papel === "letra" && efeito.sinal !== "|" && efeito.sinal !== "‖") return this.letra(efeito.sinal, LETRA_DE_ALFABETO.test(efeito.sinal) ? undefined : true);
        return { tipo: "sinal", sinal: efeito.sinal, papel: efeito.papel, ...(efeito.limites ? { limites: true } : {}) };
      case "funcao":
        return { tipo: "funcao", nome: letrasDoNome(efeito.nome), limites: !!efeito.limites };
      case "nomeDeFuncao": {
        const estrela = this.s[this.i] === "*";
        if (estrela) this.i++;
        const nome = this.comAlfabeto("reto", () => this.argumento(c));
        return { tipo: "funcao", nome: nome.map(comHifen), limites: estrela };
      }
      case "fracao": {
        const cima = this.argumento(c);
        const baixo = this.argumento(c);
        return { tipo: "fracao", cima, baixo, ...(efeito.tamanho ? { tamanho: efeito.tamanho } : {}), ...(efeito.combinacao ? { combinacao: true } : {}) };
      }
      case "raiz": {
        const grau = this.opcional();
        const dentro = this.argumento(c);
        return { tipo: "raiz", dentro, ...(grau?.length ? { grau } : {}) };
      }
      case "acento":
        return { tipo: "acento", sinal: efeito.sinal, ...(efeito.largo ? { largo: true } : {}), dentro: this.argumento(c) };
      case "traco":
        return { tipo: "traco", onde: efeito.onde, dentro: this.argumento(c) };
      case "chave":
        return { tipo: "chave", onde: efeito.onde, sinal: efeito.sinal, dentro: this.argumento(c) };
      case "seta": {
        const baixo = this.opcional() ?? [];
        return { tipo: "seta", sinal: efeito.sinal, cima: this.argumento(c), baixo };
      }
      case "empilhar": {
        const nota = this.argumento(c);
        return { tipo: "empilhar", onde: efeito.onde, nota, base: this.argumento(c) };
      }
      case "linhasDoLimite": {
        this.pularEspacos();
        if (this.s[this.i] !== "{") this.falhar(`falta a chave depois de ${c}`);
        return this.descer(() => {
          const inicio = this.i;
          const dentro = new Leitor(this.cru(c));
          dentro.fundo = this.fundo;
          dentro.alfabeto = this.alfabeto;
          try {
            return { tipo: "linhasDoLimite", linhas: dentro.linhas("tudo").map((l) => l.celulas.flat()) } as No;
          } catch (e) {
            if (e instanceof Falha) throw new Falha(e.motivo, e.onde + inicio + 1);
            throw e;
          }
        });
      }
      case "alfabeto":
        return this.comAlfabeto(efeito.alfabeto, () => {
          const nos = this.argumento(c);
          return nos.length === 1 ? nos[0] : ({ tipo: "grupo", nos } as No);
        });
      case "texto": {
        const { faz: _, reto: __, ...jeito } = efeito;
        const pedacos = this.descer(() => this.texto(c, jeito));
        return this.textoOuLetras(pedacos, c);
      }
      case "riscar":
        return { tipo: "riscar", como: efeito.como, dentro: this.argumento(c) };
      case "caixa":
        return { tipo: "caixa", dentro: this.argumento(c) };
      case "esconder":
        return { tipo: "esconder", largura: efeito.largura, altura: efeito.altura, dentro: this.argumento(c) };
      case "papel":
        return { tipo: "papel", papel: efeito.papel, dentro: this.argumento(c) };
      case "ajustar":
        return this.descer(() => this.cerca(onde));
      case "tamanhoDoSinal":
        return { tipo: "delimitador", sinal: this.delimitador(c, false), em: efeito.em, lado: efeito.lado };
      case "espaco":
        return { tipo: "espaco", em: efeito.em };
      case "espacoMedido": {
        if (this.s[this.i] === "*") this.i++;
        const medida = this.cru(c).trim();
        const m = /^(-?\d{0,4}(?:[.,]\d{1,4})?)\s*(pt|bp|mm|cm|in|em|ex|mu)$/.exec(medida);
        if (!m || !/\d/.test(m[1])) this.falhar(`a medida de ${c} não foi entendida: ${medida || "vazia"}`, onde);
        const n = Number(m[1].replace(",", "."));
        const u = m[2];
        if (u === "em" || u === "ex" || u === "mu") return { tipo: "espaco", em: Math.max(-20, Math.min(20, u === "em" ? n : u === "ex" ? n * 0.45 : n / 18)) };
        return { tipo: "espacoMedido", pt: Math.max(-300, Math.min(300, n * CEM_PT[u as keyof typeof CEM_PT])) };
      }
      case "tamanho":
        if (sozinha) this.falhar(`falta uma parte depois do comando`, onde);
        return { tipo: "tamanho", como: efeito.como };
      case "negar": {
        this.pularEspacos();
        if (this.i >= this.s.length) this.falhar(`falta um sinal depois de ${c}`);
        const no = this.descer(() => this.peca(true));
        return no && negado(no);
      }
      case "alfabetoAteOFim":
        // A forma antiga (`{\bf F}`): vale até o fim do grupo, e a lista que a contém devolve a letra de antes.
        if (sozinha) this.falhar("falta uma parte depois do comando", onde);
        this.alfabeto = efeito.alfabeto;
        return null;
      case "modulo":
        return { tipo: "modulo", comParenteses: efeito.comParenteses, dentro: this.argumento(c) };
      case "quimica": {
        const { texto, onde: la } = this.cruComLugar(c);
        // Vazia, é uma caixa por preencher, como as outras.
        return { tipo: "grupo", nos: this.descer(() => lerQuimica(texto, la, this.emprestado())), ...(texto.trim() ? { solto: true as const } : {}) };
      }
      case "medida": {
        // As opções do siunitx, entre colchetes, não mudam nada aqui.
        this.pularEspacos();
        if (this.s[this.i] === "[") this.opcoes();
        if (efeito.qual === "medida") {
          const numero = this.cruComLugar(c);
          return umaMedida(numero, this.cruComLugar(c), this.emprestado());
        }
        const { texto, onde: la } = this.cruComLugar(c);
        return (efeito.qual === "numero" ? umNumero : efeito.qual === "unidade" ? umaUnidade : umAngulo)(texto, la, this.emprestado());
      }
      case "semNumero":
        this.semNumero = true;
        return null;
      case "ignorar":
        if (this.s[this.i] === "*") this.i++;
        this.cru(c);
        return null;
      case "filete":
        return this.falhar(`${c} só vale no começo de uma linha da matriz`, onde);
      case "limites":
        return this.falhar(`${c} só vale depois de uma soma, de uma integral ou de uma função`, onde);
      default:
        return this.falhar(`comando desconhecido: ${c}`, onde);
    }
  }

  /** `\textbf{F}` com uma letra ou um número só é a letra em negrito da matemática: é assim que muita gente escreve vetores. */
  private textoOuLetras(pedacos: PedacoDoTexto[], comando: string): No {
    const unico = pedacos.length === 1 && "texto" in pedacos[0] ? pedacos[0] : null;
    if (comando === "\\textbf" && unico?.negrito && !unico.italico && !unico.letra && /^[A-Za-z0-9]$/.test(unico.texto))
      return DIGITO.test(unico.texto) ? { tipo: "numero", numero: unico.texto, alfabeto: "negrito" } : { tipo: "letra", letra: unico.texto, alfabeto: "negrito" };
    return { tipo: "texto", pedacos };
  }

  /** O que está dentro de `\text{…}`: letras como a pessoa as escreveu, e fórmula só entre cifrões. */
  private texto(de: string, jeito: Omit<Extract<PedacoDoTexto, { texto: string }>, "texto">): PedacoDoTexto[] {
    this.pularEspacos();
    const inicio = this.i;
    if (this.s[this.i] !== "{") {
      const c = this.car();
      if (!c || /[\\}^_&$]/.test(c)) this.falhar(`falta a chave depois de ${de}`);
      this.i += c.length;
      return [{ texto: c, ...jeito }];
    }
    this.i++;
    return this.textoAteAChave(inicio, jeito);
  }

  private textoAteAChave(inicio: number, jeito: Omit<Extract<PedacoDoTexto, { texto: string }>, "texto">): PedacoDoTexto[] {
    const pedacos: PedacoDoTexto[] = [];
    const por = (texto: string) => {
      const ultimo = pedacos[pedacos.length - 1];
      if (ultimo && "texto" in ultimo && ultimo.negrito === jeito.negrito && ultimo.italico === jeito.italico && ultimo.letra === jeito.letra) {
        if (texto === " " && ultimo.texto.endsWith(" ")) return;
        ultimo.texto += texto;
      } else pedacos.push({ texto, ...jeito });
    };
    for (;;) {
      if (this.i >= this.s.length) this.falhar("uma chave { não fecha", inicio);
      const c = this.car();
      if (c === "}") {
        this.i++;
        return pedacos;
      }
      if (c === "{") {
        const abre = this.i++;
        pedacos.push(...this.descer(() => this.textoAteAChave(abre, jeito)));
      } else if (c === "$") {
        const abre = this.i++;
        const alfabeto = this.alfabeto;
        this.alfabeto = "italico";
        pedacos.push({ formula: this.descer(() => this.lista("cifrao", abre)) });
        this.alfabeto = alfabeto;
      } else if (c === "~" || /\s/.test(c)) {
        this.i += c.length;
        por(c === "~" ? "\u00a0" : " ");
      } else if (c === "\\") {
        const comando = this.comando();
        const onde = this.i;
        if (/^\\[{}%$#&_]$/.test(comando)) {
          this.i += 2;
          por(comando[1]);
        } else if (/^\\\s$/.test(comando)) {
          this.i += 2;
          por(" ");
        } else if (comando === "\\textasciitilde") {
          this.andarComando(comando);
          por("~");
        } else {
          const efeito = EFEITOS.get(comando);
          if (efeito?.faz === "espaco") {
            this.andarComando(comando);
            pedacos.push({ espaco: efeito.em });
          } else if (efeito?.faz === "texto") {
            this.andarComando(comando);
            const { faz: _, reto, ...mais } = efeito;
            const novo = { ...(reto ? {} : jeito), ...mais };
            pedacos.push(...this.descer(() => this.texto(comando, novo)));
          } else if (efeito?.faz === "sinal" && (efeito.papel === "reticencias" || efeito.papel === "letra" || efeito.papel === "conta")) {
            this.andarComando(comando);
            por(efeito.sinal);
          } else this.falhar(comando === "\\" || comando === "\\\\" ? "há uma barra invertida solta no texto" : `comando desconhecido dentro do texto: ${comando}`, onde);
        }
      } else {
        this.i += c.length;
        // Os caracteres de controle não são texto, e o PDF não os desenha.
        if (!/\p{Cc}/u.test(c)) por(c);
      }
    }
  }

  /** O sinal depois de `\left`, `\right`, `\middle` ou `\big`: "(", "\{", "|", "." (nenhum). */
  private delimitador(de: string, comPonto: boolean): string {
    this.pularEspacos();
    const onde = this.i;
    const comando = this.comando();
    let sinal: string | undefined;
    if (comando) {
      const efeito = EFEITOS.get(comando);
      sinal = efeito?.faz === "sinal" && DELIMITADORES.has(efeito.sinal) ? efeito.sinal : undefined;
      if (!efeito) this.falhar(`comando desconhecido: ${comando}`);
      this.andarComando(comando);
    } else {
      const c = this.car();
      this.i += c.length;
      if (c === "." && comPonto) return "";
      const troca: Record<string, string> = { "<": "⟨", ">": "⟩" };
      sinal = DELIMITADORES.has(troca[c] ?? c) ? (troca[c] ?? c) : undefined;
      // A chave do LaTeX é `\{`; `\left{` é um engano comum, e quem o escreve não vê a chave.
      if (c === "{" || c === "}") this.falhar(`depois de ${de}, a chave se escreve \\${c}`, onde);
    }
    return sinal ?? this.falhar(`falta um parêntese depois de ${de}`, onde);
  }

  private cerca(inicio: number): No {
    const abre = this.delimitador("\\left", true);
    const partes: No[][] = [];
    const meios: string[] = [];
    for (;;) {
      partes.push(this.lista("right", inicio));
      const comando = this.comando();
      this.andarComando(comando);
      if (comando === "\\middle") meios.push(this.delimitador(comando, false));
      else return { tipo: "cerca", abre, fecha: this.delimitador(comando, true), partes, meios };
    }
  }

  /** As linhas até o `\end` (que fica para quem chamou) ou até o fim. */
  linhas(fim: "ambiente" | "tudo", filetes?: number[]): LinhaDaFormula[] {
    const linhas: LinhaDaFormula[] = [];
    const antes = this.semNumero;
    for (;;) {
      this.pularEspacos();
      while (filetes && this.comando() === "\\hline") {
        this.andarComando("\\hline");
        filetes.push(linhas.length);
        this.pularEspacos();
      }
      const inicio = this.i;
      const celulas: No[][] = [];
      this.semNumero = false;
      for (;;) {
        celulas.push(this.lista("ambiente", inicio));
        if (this.s[this.i] !== "&") break;
        this.i++;
      }
      const codigo = this.s.slice(inicio, this.i).trim();
      const semNumero = this.semNumero;
      const quebra = this.comando() === "\\\\";
      // A última linha vazia, depois de um `\\` a mais, não é linha.
      if (quebra || !linhas.length || codigo) linhas.push({ celulas, codigo, ...(semNumero ? { semNumero: true } : {}) });
      if (!quebra) break;
      this.i += 2;
      if (this.s[this.i] === "*") this.i++;
      // `\\[2pt]`: o espaço a mais. A medida é do LaTeX; o Apud dá a distância entre as linhas.
      const extra = /^\[\s*-?\d*(?:[.,]\d+)?\s*(?:pt|bp|mm|cm|in|em|ex|mu)\s*\]/.exec(this.s.slice(this.i, this.i + 30));
      if (extra) this.i += extra[0].length;
    }
    if (fim === "tudo" && this.i < this.s.length) this.falhar("há um \\end sem o \\begin");
    this.semNumero = antes;
    return linhas;
  }

  /** O nome do ambiente que começa aqui, já depois dele e dos argumentos. */
  private comecoDoAmbiente(): { nome: string; efeito: NonNullable<ReturnType<typeof EFEITOS.get>>; colunas?: string; onde: number } {
    const onde = this.i;
    this.andarComando("\\begin");
    const nome = this.cru("\\begin").trim();
    const efeito = EFEITOS.get(`\\begin{${nome}}`);
    if (!efeito) this.falhar(`ambiente desconhecido: ${nome || "sem nome"}`, onde);
    // A posição (`[t]`) não muda nada aqui.
    const posicao = /^\s*\[[tbc]\]/.exec(this.s.slice(this.i, this.i + 20));
    if (posicao) this.i += posicao[0].length;
    if (efeito.faz === "tabela" || /^align(ed)?at\*?$/.test(nome)) {
      const colunas = this.cru(`\\begin{${nome}}`);
      return { nome, efeito, colunas, onde };
    }
    return { nome, efeito, onde };
  }

  private fimDoAmbiente(nome: string, onde: number) {
    if (this.comando() !== "\\end") this.falhar(`falta o \\end{${nome}}`, onde);
    const aqui = this.i;
    this.andarComando("\\end");
    const fim = this.cru("\\end").trim();
    if (fim !== nome) this.falhar(`o \\begin{${nome}} acaba com \\end{${fim}}`, aqui);
  }

  private ambiente(): No {
    const { nome, efeito, colunas, onde } = this.comecoDoAmbiente();
    const alfabeto = this.alfabeto;
    const filetes: number[] = [];
    const linhas = this.linhas("ambiente", efeito.faz === "tabela" || efeito.faz === "matriz" ? filetes : undefined).map((l) => l.celulas);
    this.fimDoAmbiente(nome, onde);
    this.alfabeto = alfabeto;
    // O filete do fim (`\\ \hline`) deixa uma linha vazia depois dele, que não é linha.
    if (filetes.includes(linhas.length - 1) && linhas.length > 1 && linhas[linhas.length - 1].every((c) => !c.length)) linhas.pop();
    switch (efeito.faz) {
      case "matriz":
        return { tipo: "matriz", borda: efeito.borda, linhas, ...(efeito.pequena ? { pequena: true } : {}), ...(filetes.length ? { filetes } : {}) };
      case "tabela": {
        const lados: ("l" | "c" | "r")[] = [];
        const tracos: number[] = [];
        for (const c of (colunas ?? "").replace(/\s/g, "")) {
          if (c === "|") tracos.push(lados.length);
          else if (c === "l" || c === "c" || c === "r") lados.push(c);
          else this.falhar(`as colunas de \\begin{array} se escrevem com l, c, r e |, e não com ${c}`, onde);
        }
        return { tipo: "matriz", borda: ["", ""], linhas, colunas: lados, ...(tracos.length ? { tracos } : {}), ...(filetes.length ? { filetes } : {}) };
      }
      case "casos":
        return { tipo: "casos", lado: efeito.lado, linhas, ...(efeito.grande ? { grande: true } : {}) };
      case "contas":
        return { tipo: "contas", alinhada: efeito.alinhada, linhas };
      default:
        return this.falhar(`ambiente desconhecido: ${nome}`, onde);
    }
  }

  /** A fórmula inteira: um ambiente de contas que a ocupa toda vira as linhas dela. */
  inteira(): FormulaLida {
    this.pularEspacos();
    const nome = /^\\begin\s*\{([^{}]*)\}/.exec(this.s.slice(this.i))?.[1].trim();
    if (nome !== undefined && EFEITOS.get(`\\begin{${nome}}`)?.faz === "contas") {
      const volta = this.i;
      const { efeito, onde } = this.comecoDoAmbiente();
      const linhas = this.linhas("ambiente");
      this.fimDoAmbiente(nome, onde);
      this.pularEspacos();
      if (this.i >= this.s.length && efeito.faz === "contas") {
        // `equation` em volta de `aligned`: as linhas são as de dentro.
        if (linhas.length === 1 && linhas[0].celulas.length === 1 && linhas[0].celulas[0].length === 1 && linhas[0].celulas[0][0].tipo === "contas") return new Leitor(linhas[0].codigo).inteira();
        return { linhas, alinhada: efeito.alinhada };
      }
      this.i = volta;
    }
    const linhas = this.linhas("tudo");
    return { linhas, alinhada: linhas.some((l) => l.celulas.length > 1) };
  }
}

/** A reação química se junta às peças em volta: assim uma comprida ainda pode quebrar a linha na seta. */
const soltos = (nos: No[]): No[] => (nos.some((n) => n.tipo === "grupo" && n.solto) ? nos.flatMap((n) => (n.tipo === "grupo" && n.solto ? n.nos : [n])) : nos);

/** Os acentos que o catálogo conhece, pelo sinal deles. */
const ACENTOS: ReadonlySet<string> = new Set([...EFEITOS.values()].flatMap((e) => (e.faz === "acento" && !e.largo ? [e.sinal] : [])));

/** A peça negada: com o sinal pronto, quando há um ("≠"); senão, com o traço por cima. */
function negado(no: No): No {
  if (no.tipo === "sinal" || no.tipo === "letra") {
    const sinal = NEGADOS[no.tipo === "sinal" ? no.sinal : no.letra];
    if (sinal) return no.tipo === "sinal" ? { ...no, sinal, ...(sinal === "∤" || sinal === "∦" ? { papel: "relacao" as const } : {}) } : { ...no, letra: sinal };
  }
  return { tipo: "negar", dentro: semLugar(no) };
}

/** As letras gregas coladas prontas ("α") valem o mesmo que o comando. */
const GREGAS: ReadonlyMap<string, string> = new Map([...EFEITOS.values()].flatMap((e) => (e.faz === "sinal" && /^[\u0370-\u03ff]$/.test(e.sinal) ? [[e.sinal, e.sinal] as const] : [])));
/** Os sinais do catálogo que mudam com o alfabeto (o negrito alcança o ∇ e o ∂). */
const LETRA_DE_ALFABETO = /^[\u0370-\u03ff∇∂ıȷ]$/;

const DELIMITADORES = new Set(["(", ")", "[", "]", "{", "}", "|", "‖", "⟨", "⟩", "⌊", "⌋", "⌈", "⌉", "⟮", "⟯", "/", "\\", "↑", "↓", "↕", "⇑", "⇓", "⇕"]);

const letrasDoNome = (nome: string): No[] => [...nome].map((l) => (l === " " ? { tipo: "espaco", em: 3 / 18 } : { tipo: "letra", letra: l, alfabeto: "reto" }));

/** Num nome de função, o traço é hífen, e não menos. */
const comHifen = (no: No): No => (no.tipo === "sinal" && no.sinal === "−" ? { tipo: "letra", letra: "-", alfabeto: "reto", sinal: true } : no);

/**
 * Junta os algarismos seguidos num número só, com o ponto e a vírgula que estão entre dois deles. A vírgula colada nos dois
 * é decimal ("2,76", "1.234,5" e também "(0,1)"); com espaço ("f(1, 2)") ela separa. `{,}` é sempre decimal. Três ou mais
 * números colados por vírgula ("1,2,3") são uma lista: aí ela separa.
 */
function juntarNumeros(nos: No[], codigo: string): No[] {
  /** Um algarismo do alfabeto do número em leitura: o "2" de sempre e o "𝟎" em negrito são dois números. */
  let alfabeto: Alfabeto | null = null;
  const algarismo = (n: No | undefined): n is Extract<No, { tipo: "numero" }> => n?.tipo === "numero" && (alfabeto === null || n.alfabeto === alfabeto);
  /** A vírgula ou o ponto, e se está colado: "virgula" é a de uma lista ou a decimal; "chaves", a `{,}`. */
  const separador = (n: No | undefined): "virgula" | "chaves" | "ponto" | null => {
    if (!n) return null;
    if (n.tipo === "sinal" && n.sinal === "," && n.onde !== undefined) return DIGITO.test(codigo[n.onde - 1] ?? "") && DIGITO.test(codigo[n.onde + 1] ?? "") ? "virgula" : null;
    if (n.tipo === "letra" && n.letra === ".") return "ponto";
    if (n.tipo === "grupo" && n.nos.length === 1 && n.nos[0].tipo === "sinal" && n.nos[0].sinal === ",") return "chaves";
    return null;
  };
  const saida: No[] = [];
  for (let i = 0; i < nos.length; i++) {
    const no = nos[i];
    alfabeto = null;
    if (!algarismo(no)) {
      saida.push(semLugar(no));
      continue;
    }
    alfabeto = no.alfabeto;
    // O pedaço todo: algarismos e separadores entre dois deles.
    const pecas: (string | "virgula" | "chaves" | "ponto")[] = [no.numero];
    let j = i;
    for (;;) {
      // Um algarismo com índice ("1,2^3") também fecha a conta: o índice vai na última peça, e o número o acompanha.
      const s = separador(nos[j + 1]);
      if (algarismo(nos[j + 1])) pecas.push((nos[++j] as { numero: string }).numero);
      else if (s && algarismo(nos[j + 2])) {
        pecas.push(s, (nos[j + 2] as { numero: string }).numero);
        j += 2;
      } else if (s && nos[j + 2]?.tipo === "indices" && algarismo((nos[j + 2] as Indices).base)) {
        pecas.push(s);
        j += 1;
        break;
      } else break;
    }
    const lista = pecas.filter((p) => p === "virgula").length > 1;
    const seguinte = nos[j + 1];
    const comIndice = seguinte?.tipo === "indices" && algarismo(seguinte.base) ? seguinte : null;
    let numero = "";
    const fechar = () => {
      if (numero) saida.push({ tipo: "numero", numero, alfabeto: no.alfabeto });
      numero = "";
    };
    for (const p of pecas) {
      if (p === "virgula" && lista) {
        fechar();
        saida.push({ tipo: "sinal", sinal: ",", papel: "pontuacao" });
      } else numero += p === "virgula" || p === "chaves" ? "," : p === "ponto" ? "." : p;
    }
    if (comIndice) {
      const base = comIndice.base as Extract<No, { tipo: "numero" }>;
      saida.push({ ...comIndice, base: { tipo: "numero", numero: numero + base.numero, alfabeto: base.alfabeto } });
      i = j + 1;
    } else {
      fechar();
      i = j;
    }
  }
  return saida;
}

/** Tira o lugar no código, que só serve para juntar os números. */
function semLugar(no: No): No {
  if (no.tipo === "indices") return no.base ? { ...no, base: semLugar(no.base) } : no;
  if (no.tipo !== "numero" && no.tipo !== "sinal") return no;
  const { onde: _, ...resto } = no;
  return resto as No;
}

/** Sem os espaços das pontas. O que vem depois de uma barra é parte dela: "\ " é um espaço do LaTeX. */
const aparado = (s: string): string => {
  const t = s.trim();
  return t.length < s.trimStart().length && (/\\*$/.exec(t) as RegExpExecArray)[0].length % 2 ? `${t} ` : t;
};

/** O código sem os cifrões (ou `\[ \]`) que a pessoa colou em volta da fórmula inteira. */
export function semCifroes(codigo: string): string {
  const s = aparado(codigo);
  for (const [abre, fecha] of [["$$", "$$"], ["\\[", "\\]"], ["\\(", "\\)"], ["$", "$"]] as const) {
    if (s.length > abre.length + fecha.length && s.startsWith(abre) && s.endsWith(fecha)) {
      const dentro = s.slice(abre.length, -fecha.length);
      if (!/(^|[^\\])\$/.test(dentro) && !dentro.endsWith("\\")) return aparado(dentro);
    }
  }
  return s;
}

/** O que cada corte de uma reação põe a mais no código: `}` e `\ce{`. */
const LETRAS_DO_CORTE = 5;

/** As leituras já feitas: o editor e o PDF leem a mesma fórmula a cada tecla. */
const LIDAS = new Map<string, Leitura>();

/**
 * Lê uma fórmula do trabalho, com os atalhos da pessoa. Pede a fórmula, e não o código, para que esquecer os atalhos seja um erro de
 * tipo; `lerCodigo` é para o código que não tem dono (o catálogo, o que ainda se digita).
 */
export function lerFormula(f: FormulaEscrita): Leitura {
  if (f.vale === undefined) return lerCodigo(f.formula);
  const leitura = lerCodigo(f.vale);
  return leitura.erro ? { erro: { motivo: leitura.erro.motivo, onde: noCodigoEscrito(f.formula, f.vale, leitura.erro.onde) } } : leitura;
}

/** O lugar de um erro do código por extenso, no código que a pessoa escreveu: o que as pontas têm de igual não mudou de lugar. */
function noCodigoEscrito(formula: string, vale: string, onde: number): number {
  const escrito = semCifroes(formula);
  const menor = Math.min(escrito.length, vale.length);
  let comeco = 0;
  while (comeco < menor && escrito[comeco] === vale[comeco]) comeco++;
  if (onde <= comeco) return onde;
  let fim = 0;
  while (fim < menor - comeco && escrito[escrito.length - 1 - fim] === vale[vale.length - 1 - fim]) fim++;
  return onde >= vale.length - fim ? escrito.length - (vale.length - onde) : comeco;
}

/** Lê um código. Nunca lança: o que não entende volta em `erro`. */
export function lerCodigo(codigo: string): Leitura {
  const guardada = LIDAS.get(codigo);
  if (guardada) return guardada;
  let leitura: Leitura;
  let cortes: number[] = [];
  try {
    if (codigo.startsWith(ATALHO_SEM_FIM)) throw new Falha(codigo.slice(ATALHO_SEM_FIM.length), 0);
    const limpo = semCifroes(codigo);
    if (limpo.length > TAMANHO_MAXIMO) throw new Falha("a fórmula é grande demais", 0);
    const partido = partirAsReacoes(limpo);
    cortes = partido.cortes;
    leitura = { formula: new Leitor(partido.codigo).inteira() };
  } catch (e) {
    // O limite do fundo vem antes, mas a pilha do navegador é menor num computador do que noutro.
    if (!(e instanceof Falha) && !(e instanceof RangeError)) throw e;
    leitura = { erro: e instanceof Falha ? { motivo: e.motivo, onde: Math.min(e.onde - cortes.filter((k) => k <= e.onde).length * LETRAS_DO_CORTE, codigo.length) } : { motivo: "há partes demais uma dentro da outra", onde: 0 } };
  }
  if (LIDAS.size > 2000) LIDAS.clear();
  LIDAS.set(codigo, leitura);
  return leitura;
}

/** A fórmula não tem nada para desenhar: a pessoa ainda não escreveu. */
export const formulaVazia = (codigo: string): boolean => !semCifroes(codigo);

/** As peças que, na ponta de um grupo, o deixam igual ao que está solto. */
const LETRA_NA_PONTA = new Set<No["tipo"]>(["letra", "numero", "fracao", "raiz", "acento", "traco", "texto", "riscar", "caixa"]);
/** O grupo entre chaves não muda o espaço de nada: as duas pontas são letras. */
export function grupoSemEfeito(nos: readonly No[]): boolean {
  const ehLetra = (n: No | undefined): boolean => !!n && (LETRA_NA_PONTA.has(n.tipo) || (n.tipo === "indices" && ehLetra(n.base)) || (n.tipo === "grupo" && grupoSemEfeito(n.nos)));
  return ehLetra(nos[0]) && ehLetra(nos[nos.length - 1]) && !nos.some((n) => n.tipo === "tamanho");
}
