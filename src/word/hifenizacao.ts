// A hifenização no Word (R23): só o texto justificado se parte no fim da linha, como no PDF.
//
// A hifenização automática do Word (`w:autoHyphenation`) vale para o documento inteiro, também para o que está à
// esquerda. Quem não se parte precisa dizer que não quer (`w:suppressAutoHyphens`):
//
// - no estilo: os títulos, o sumário, as legendas, as tabelas, o cabeçalho, o índice e a epígrafe, sempre; o texto, a
//   citação longa, as alíneas, as notas, o glossário e as referências, quando o modelo não os justifica;
// - no parágrafo: o que está num alinhamento ("só este") que não é o do estilo, e as folhas da Abertura escritas no
//   estilo do texto (os agradecimentos).
//
// A biblioteca `docx` não escreve o `w:suppressAutoHyphens`. Ele vai por duas opções dela que o Apud não usa e que ficam
// no mesmo lugar do XML (o esquema do Word cobra a ordem), trocadas no arquivo pronto (pos.ts).
//
// Sem a hifenização, nada disto entra no arquivo.

import { AlignmentType, type IParagraphStyleOptions } from "docx";
import { ESTILOS } from "./estilos";
import type { ParagrafoDoWord } from "./secoes";

type Marca = { overflowPunctuation?: true; wordWrap?: true };
const INTEIRO: Marca = { overflowPunctuation: true };
const SE_PARTE: Marca = { wordWrap: true };

/** As marcas trocadas pelo que elas querem dizer. */
export const comAsMarcasDaHifenizacao = (xml: string): string =>
  xml.replace(/<w:overflowPunct\/>/g, "<w:suppressAutoHyphens/>").replace(/<w:wordWrap w:val="(?:0|false)"\/>/g, `<w:suppressAutoHyphens w:val="0"/>`);

/** Os estilos do que se parte, quando justificado. */
const DO_TEXTO: ReadonlySet<string> = new Set(["Normal", ESTILOS.citacaoLonga, ESTILOS.alinea, ESTILOS.nota, ESTILOS.notaDeFim, ESTILOS.referencias, ESTILOS.glossario]);

const justificado = (a: ParagrafoDoWord["alignment"]) => a === AlignmentType.JUSTIFIED;

/** Os estilos do que se parte que o modelo justifica: o alinhamento do estilo ou o do estilo de que ele vem. */
function osJustificados(estilos: readonly IParagraphStyleOptions[]): Set<string> {
  const pelosIds = new Map(estilos.map((e) => [e.id, e]));
  const alinhamentoDe = (id: string | undefined): ParagrafoDoWord["alignment"] => {
    const e = id === undefined ? undefined : pelosIds.get(id);
    return e && (e.paragraph?.alignment ?? alinhamentoDe(e.basedOn));
  };
  return new Set([...DO_TEXTO].filter((id) => pelosIds.has(id) && justificado(alinhamentoDe(id))));
}

/** Os estilos do trabalho, cada um dizendo se as palavras dele se partem. */
export function estilosComHifenizacao(estilos: readonly IParagraphStyleOptions[]): IParagraphStyleOptions[] {
  const sePartem = osJustificados(estilos);
  // O estilo que se parte só precisa dizer isto quando o Normal, de que ele vem, não se parte.
  const daMarca = (id: string): Marca => (!sePartem.has(id) ? INTEIRO : sePartem.has("Normal") ? {} : SE_PARTE);
  return estilos.map((e) => ({ ...e, paragraph: { ...e.paragraph, ...daMarca(e.id) } }));
}

/** Os parágrafos que não seguem o estilo deles. */
export function hifenizarOsParagrafos(paragrafos: readonly ParagrafoDoWord[], estilos: readonly IParagraphStyleOptions[]): void {
  const sePartem = osJustificados(estilos);
  for (const p of paragrafos) {
    const estilo = p.style ?? "Normal";
    if (!DO_TEXTO.has(estilo) || p.alignment === undefined || justificado(p.alignment) === sePartem.has(estilo)) continue;
    Object.assign(p, justificado(p.alignment) && !p.overflowPunctuation ? SE_PARTE : INTEIRO);
  }
}

/** Um parágrafo no estilo do texto que não se parte (as folhas da Abertura e as células delas). */
export const semPartir = <P extends ParagrafoDoWord>(p: P): P => ({ ...p, ...INTEIRO });
