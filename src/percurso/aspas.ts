// As aspas curvas (6a-2). No PDF, o Typst troca as aspas retas (" e ') pelas
// curvas do idioma de cada trecho, em todo o texto: no que a pessoa escreve,
// nas citações e nas referências. O Word não troca nada sozinho ao abrir um
// arquivo: o conversor do Word troca antes, com a mesma regra do Typst
// (a SmartQuoter dele), para os dois saírem iguais.

/** As aspas de um idioma: as duplas e as simples, de abrir e de fechar. */
interface AspasDoIdioma {
  duplas: [string, string];
  simples: [string, string];
}

const CURVAS: AspasDoIdioma = { duplas: ["“", "”"], simples: ["‘", "’"] };
const ANGULARES: AspasDoIdioma = { duplas: ["«", "»"], simples: ["“", "”"] };

/** As do Typst para os idiomas do Apud (conferidas no compilador); os outros ficam com as curvas. */
const POR_IDIOMA: Record<string, AspasDoIdioma> = {
  es: ANGULARES,
  it: ANGULARES,
  // No francês, um espaço fino que não quebra fica por dentro das aspas.
  fr: { duplas: ["« ", " »"], simples: ["“", "”"] },
  de: { duplas: ["„", "“"], simples: ["‚", "‘"] },
};

const aspasDoIdioma = (idioma: string | undefined) => POR_IDIOMA[(idioma ?? "").split(/[-_]/)[0].toLowerCase()] ?? CURVAS;

/**
 * Um texto que é um parágrafo inteiro (a linha da capa, o título do resumo, o
 * título no cabeçalho) com as aspas curvas do idioma (R0c-6, A-D12): fora do
 * texto, o Word também as troca, como o Typst no PDF.
 */
export const comAspasCurvas = (texto: string, idioma: string | undefined): string => new TrocaDeAspas().trocar(texto, idioma);

/**
 * Um nome (de um trabalho, de uma pasta, de um modelo) entre aspas, dentro de uma frase da tela (R0d-4): as de fora são
 * as curvas, e as retas que a pessoa pôs no nome viram as de dentro, pela mesma regra do texto.
 */
export const nomeEntreAspas = (nome: string): string => comAspasCurvas(`"${nome.replace(/"/g, "'")}"`, "pt-BR");

/**
 * Troca as aspas retas de um parágrafo, pedaço a pedaço: guarda as aspas
 * abertas e a letra de antes, porque o pedaço seguinte (uma citação, um trecho
 * em itálico) continua o mesmo parágrafo.
 */
export class TrocaDeAspas {
  private abertas: boolean[] = [];
  private antes = " ";

  /** O texto com as aspas curvas do idioma. */
  trocar(texto: string, idioma: string | undefined): string {
    const a = aspasDoIdioma(idioma);
    let saida = "";
    for (const c of texto) {
      saida += c === '"' || c === "'" ? this.aspa(c === '"', a) : c;
      this.antes = c;
    }
    return saida;
  }

  /** A regra do Typst: o primo depois de um número, o apóstrofo depois de uma letra, fechar o que está aberto ou abrir. */
  private aspa(dupla: boolean, a: AspasDoIdioma): string {
    const aberta = this.abertas[this.abertas.length - 1];
    const antes = this.antes;
    if (/\p{N}/u.test(antes) && aberta !== dupla) return dupla ? "″" : "′";
    if (!dupla && aberta !== false && /\p{L}/u.test(antes)) return "’";
    const par = dupla ? a.duplas : a.simples;
    if (aberta === dupla && !/\s/u.test(antes) && !"([{".includes(antes)) {
      this.abertas.pop();
      return par[1];
    }
    this.abertas.push(dupla);
    return par[0];
  }
}
