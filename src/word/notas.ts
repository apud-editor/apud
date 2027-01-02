// As notas no Word (6a-2b): a conta das notas enquanto o documento é montado
// (o número que cada uma mostra, a ordem delas no Word), a escolha das
// expressões latinas pela página e as páginas que o paginador do `docx`
// (`docx/layout`) estima.
//
// - O lugar: no pé da página, notas de rodapé do Word; no fim de cada capítulo
//   ou do trabalho, notas de fim do Word, no fim da seção (word.ts corta as
//   seções onde o PDF fecha as notas, typst.ts `fecharAsNotasDeFim`).
// - O número que a nota mostra é o da conta do Word: recomeça a cada seção
//   que começa num título de nível 1 quando a numeração é por capítulo (as
//   outras seções, como a folha que separa e o apêndice, continuam a conta,
//   como no PDF; 6b-2b) e, a cada página, pelo paginador. É ele que vai no "ref." de outra nota
//   (14d-2), e não o do motor: uma nota de um bloco que não sai no Word (uma
//   tabela, até a 6b-2) não conta no Word.
// - As expressões latinas (14d-2, escolha 2 do Francisco no item 15 do plano):
//   a latina vale quando a nota de que ela depende está na mesma página e
//   nenhuma das `outras` está, a regra do PDF (`apud-vale`, typst.ts). A página
//   é a que o paginador estima (`paginasDasNotas`); sem ela, a nota sai na
//   forma de sempre, que vale em qualquer página.

import type { DocumentLayout } from "docx/layout";
import type { Excecoes } from "../documento/modelo";
import type { LatinaDaNota } from "../citacoes/notas";
import type { FormaDaNota, FormaDasNotas } from "../forma/notas";

/** A página de cada nota (pelo número do motor) e o número que ela mostra na página, quando a numeração recomeça a cada página. */
export interface PaginasDasNotas {
  pagina: Map<number, number>;
  naPagina: Map<number, number>;
}

/** As notas do trabalho enquanto o Word é montado. */
export class NotasDoWord {
  /** O número do motor de cada nota, na ordem do Word. */
  readonly ordem: number[] = [];
  private readonly mostrados = new Map<number, number>();
  private contagem = 0;
  /** As notas da seção que está sendo montada (as notas de fim saem no fim dela). */
  naSecao = 0;
  /** As notas do que se escreve agora e só sai mais adiante (`guardarAsDe`). */
  private aparte: number[] | null = null;
  /** Se alguma expressão latina ou algum "ref." dependeu da página (o paginador faz falta). */
  pediuAPagina = false;
  /** Algum "ref." pediu o número de uma nota que só sai mais adiante (R27o-7): o Word se monta de novo, já com os números (`numeros`). */
  pediuAntes = false;

  constructor(
    readonly forma: FormaDasNotas,
    private readonly paginas?: PaginasDasNotas,
    /** Para o paginador: a numeração contínua, para cada nota ter um número só. */
    private readonly continua = false,
    /** O número de cada nota numa montagem de antes, para o "ref." de uma nota que ainda não saiu. */
    private readonly deAntes?: ReadonlyMap<number, number>,
  ) {}

  /** O número que cada nota mostra, pelo número do motor. */
  get numeros(): ReadonlyMap<number, number> {
    return this.mostrados;
  }

  /** Notas de fim (no fim de cada capítulo ou do trabalho). */
  get fim(): boolean {
    return this.forma.lugar !== "pe";
  }

  /** O "ref." de uma nota leva o campo NOTEREF do Word (e a chamada dela, o marcador): a numeração do rodapé que recomeça. */
  get comCampo(): boolean {
    return this.forma.etiquetas && !this.fim && this.forma.numeracao !== "continua";
  }

  /** Escreve agora uma figura ou uma tabela que sai no fim do trabalho (R27o-7): as notas dela só entram na conta quando ela sair (`registrar`). */
  guardarAsDe<T>(escrever: () => T): { saida: T; guardadas: number[] } {
    const guardadas: number[] = (this.aparte = []);
    try {
      return { saida: escrever(), guardadas };
    } finally {
      this.aparte = null;
    }
  }

  /** Uma nota a mais (pelo número do motor): o número que ela mostra. */
  registrar(numero: number): number {
    if (this.aparte) {
      this.aparte.push(numero);
      return numero;
    }
    this.ordem.push(numero);
    this.naSecao++;
    const mostrado = !this.continua && this.forma.numeracao === "pagina" ? (this.paginas?.naPagina.get(numero) ?? ++this.contagem) : ++this.contagem;
    this.mostrados.set(numero, mostrado);
    return mostrado;
  }

  /**
   * Uma nota de rodapé de marca própria (a afiliação, 6b-1b), que não entra na conta das notas do texto. Com as notas
   * do texto no pé, ela entra na ordem das notas do Word, sem número do motor (para o paginador não se perder).
   */
  registrarSemNumero(): void {
    if (!this.fim) this.ordem.push(Number.NaN);
  }

  /** O número que uma nota de antes mostra (para o "ref."; a cada página, pelo paginador). */
  mostrado(numero: number): number {
    if (this.forma.numeracao === "pagina" && !this.fim) this.pediuAPagina = true;
    const mostrado = this.mostrados.get(numero);
    if (mostrado === undefined) this.pediuAntes = true;
    return mostrado ?? this.deAntes?.get(numero) ?? numero;
  }

  /**
   * Uma seção nova: a conta recomeça quando a numeração é por capítulo e a seção começa num capítulo (`recomeca`;
   * as outras seções continuam a conta, como no PDF).
   * `fechaAsNotas`: as notas de fim da seção de antes saíram no fim dela (não, quando ela as passa adiante).
   */
  novaSecao(fechaAsNotas = true, recomeca = true): void {
    if (fechaAsNotas) this.naSecao = 0;
    if (recomeca) this.recomecar();
  }

  /** A conta recomeça (a numeração por capítulo, num capítulo novo; 6b-2b: só nele, como no PDF). */
  recomecar(): void {
    if (!this.continua && this.forma.numeracao === "capitulo") this.contagem = 0;
  }

  /** Se a expressão latina da nota vale: a nota de que ela depende na mesma página, e nenhuma das outras. */
  latinaVale(numero: number, latina: LatinaDaNota): boolean {
    if (!this.forma.latinas) return false;
    this.pediuAPagina = true;
    const pagina = this.paginas?.pagina;
    const aqui = pagina?.get(numero);
    if (aqui === undefined || pagina?.get(latina.depende) !== aqui) return false;
    return latina.outras.every((o) => pagina.get(o) !== aqui);
  }

  /** A forma de uma nota com "só esta" (undefined: a do estilo). */
  daNota(excecoes: Excecoes | undefined): FormaDaNota | undefined {
    return excecoes ? this.forma.daNota(excecoes) : undefined;
  }
}

/**
 * A página de cada nota e o número dela na página, pelo paginador, num Word
 * montado com a numeração contínua (`ordem`: o número do motor da nota k do
 * Word). Uma nota que continua na página seguinte conta na primeira página. As
 * notas depois de onde o paginador parou ficam sem página.
 */
export function paginasDasNotas(layout: DocumentLayout, ordem: number[], fim: boolean): PaginasDasNotas {
  const pagina = new Map<number, number>();
  const naPagina = new Map<number, number>();
  const vistas = new Set<string>();
  layout.pages.forEach((p, k) => {
    let n = 0;
    for (const nota of fim ? p.endnotes : p.footnotes) {
      if (vistas.has(nota.noteNumber)) continue;
      vistas.add(nota.noteNumber);
      const numero = ordem[Number(nota.noteNumber) - 1];
      if (numero === undefined || Number.isNaN(numero)) continue;
      pagina.set(numero, k);
      naPagina.set(numero, ++n);
    }
  });
  return { pagina, naPagina };
}

/** Se duas estimativas dão as mesmas páginas. */
export const mesmasPaginas = (a: PaginasDasNotas, b: PaginasDasNotas): boolean => a.pagina.size === b.pagina.size && [...a.pagina].every(([n, p]) => b.pagina.get(n) === p);

/** O marcador (bookmark) da chamada de uma nota, pelo número do motor: o alvo do NOTEREF do "ref.". */
export const marcadorDaNota = (numero: number): string => `_apud_nota_${numero}`;
