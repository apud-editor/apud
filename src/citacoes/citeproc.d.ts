// O citeproc-js (o processador de CSL do Zotero) não traz tipos para o
// TypeScript. Aqui ficam só as partes que o Apud usa (src/citacoes/lista.ts).

declare module "citeproc" {
  export interface SistemaDoCiteproc {
    /** O arquivo de termos de um idioma ("pt-BR"), como texto XML. */
    retrieveLocale(idioma: string): string;
    /** Uma obra pelo código, no CSL-JSON. */
    retrieveItem(id: string): unknown;
  }

  /** O que makeBibliography devolve junto com as referências. */
  export interface ParametrosDaLista {
    /** O código de cada referência, na ordem da lista. */
    entry_ids: string[][];
    /** Se o estilo pede recuo nas linhas seguintes (hanging-indent="true"). */
    hangingindent: boolean | number;
    [outro: string]: unknown;
  }

  export class Engine {
    constructor(sistema: SistemaDoCiteproc, estilo: string, idioma?: string, forcarIdioma?: boolean);
    opt: { development_extensions: Record<string, boolean> };
    setOutputFormat(formato: string): void;
    updateItems(ids: string[]): void;
    /** As obras da lista sem citação (as "uncited items"): updateUncitedItems([]) as tira. */
    updateUncitedItems(ids: string[]): void;
    makeBibliography(): [ParametrosDaLista, string[]] | false;
    /** Monta as citações do texto, na ordem, do zero: [código da citação, número da nota, texto]. */
    rebuildProcessorState(citacoes: unknown[], formato?: string, naoCitadas?: string[]): Array<[string, number, string]>;
    /**
     * Refaz uma chamada, com as de antes e as de depois (o código e o número da nota de cada uma):
     * devolve as chamadas que mudaram, com a posição, o texto e o código (14a-2).
     */
    processCitationCluster(citacao: unknown, antes: Array<[string, number]>, depois: Array<[string, number]>, formato?: string): [unknown, Array<[number, string, string]>];
  }

  const CSL: {
    Engine: typeof Engine;
    /** O rótulo de uma variável ("p.", "v."), que o processador chama ao escrever um `<label>`. */
    evaluateLabel: (no: { strings: { term?: string } }, estado: unknown, item: Record<string, unknown> & { id: string; type: string }, citado: unknown) => string;
    Output: { Formats: Record<string, Record<string, unknown>> };
  };
  export default CSL;
}
