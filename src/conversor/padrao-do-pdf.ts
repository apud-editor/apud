// O padrão do PDF (6e): o PDF comum, ou o PDF/A, que os repositórios das
// universidades pedem para guardar teses e dissertações por muito tempo.
//
// O compilador do navegador (typst.ts) deixa escolher o padrão só por dentro:
// `set_pdf_opts`, no "mundo" de cada montagem, e não nas funções que o Apud
// chama. Por isso o Apud chega nele por `compiler.snapshot`. Um padrão por vez
// (o PDF/UA junto, que o Typst 0.15 já faz, o typst.ts ainda não deixa passar).
// O teste padrao-do-pdf.test.ts confere esse caminho com o compilador de
// verdade: se uma versão nova do typst.ts mexer nele, o teste avisa.

/**
 * O nível do PDF/A: **PDF/A-2b**. É o nível básico mais simples que aceita
 * transparência (o PDF/A-1 não aceita) e o que o veraPDF valida nos trabalhos do Apud. Os
 * guias dos repositórios (a UFMG ensina a converter pelo Word e pelo LibreOffice,
 * que geram o PDF/A-1b) só pedem "PDF/A"; **os sites deles não abriram na hora de
 * escolher (6e), então o nível exato de cada repositório não foi conferido**: se
 * um pedir o 1b, é trocar esta linha (e o perfil do veraPDF em scripts/pdfa.ts).
 * O "b" (básico) guarda o desenho fiel da página; o "a" pediria um PDF
 * acessível com etiquetas revisadas à mão.
 */
export const PADRAO_DO_PDFA = "a-2b";

export type PadraoDoPdf = typeof PADRAO_DO_PDFA;

/** O "mundo" de uma montagem do compilador do navegador (só o que o Apud usa). */
interface MundoDaMontagem {
  set_pdf_opts(opcoes: { pdf_standard?: string }): void;
  get_artifact(formato: number, diagnosticos: number): { result?: Uint8Array; diagnostics?: unknown[] } | undefined;
  free(): void;
}

/** O que o `createTypstCompiler()` do typst.ts guarda por dentro (não está nos tipos dele). */
interface CompiladorPorDentro {
  compiler?: { snapshot?: (raiz?: string, arquivo?: string, entradas?: unknown) => MundoDaMontagem };
}

/** O formato "PDF" e o formato das mensagens "unix", como o typst.ts os numera. */
const FORMATO_PDF = 1;
const MENSAGENS_UNIX = 2;

/**
 * Monta o PDF de um arquivo já posto no compilador (`addSource`), no padrão
 * pedido. A escolha vale só para esta montagem: o PDF comum e a Prévia não mudam.
 * Devolve o que o compilador devolve: o PDF em `result`, ou as mensagens em `diagnostics`.
 */
export function pdfNoPadrao(compilador: unknown, arquivo: string, padrao: PadraoDoPdf): { result?: Uint8Array; diagnostics?: unknown[] } {
  const snapshot = (compilador as CompiladorPorDentro).compiler?.snapshot;
  if (!snapshot) throw new Error("o motor do PDF não deixa escolher o padrão do PDF (a versão do typst.ts mudou)");
  const mundo = snapshot.call((compilador as CompiladorPorDentro).compiler, undefined, arquivo, undefined);
  try {
    mundo.set_pdf_opts({ pdf_standard: padrao });
    return mundo.get_artifact(FORMATO_PDF, MENSAGENS_UNIX) ?? {};
  } catch (e) {
    // Quando o PDF/A recusa algo, o compilador joga o erro em vez de devolver as mensagens, num texto
    // interno ("[SourceDiagnostic { …, message: "…" }]"): fica só o que ele diz.
    return { diagnostics: mensagensDoErro(e) };
  } finally {
    mundo.free();
  }
}

/** As frases de um erro do compilador, sem o formato interno em volta. */
export function mensagensDoErro(erro: unknown): string[] {
  const bruto = erro instanceof Error ? erro.message : String(erro);
  const frases = [...bruto.matchAll(/message: "((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\"/g, '"'));
  return frases.length ? frases : [bruto];
}
