// Uma página de anotações em Word (R15f). Nada aqui é da norma de um trabalho: os estilos são os do próprio Word (Título,
// Título 1 e 2, Citação e as listas), para a pessoa mudar o arquivo todo mexendo neles. O marca-texto é o do Word, e a tarefa,
// a caixinha que se marca com um clique. O que diz de onde é cada trecho é o mesmo do Markdown (markdown/de-quem.ts).

import { AlignmentType, BorderStyle, CheckBox, Document, LevelFormat, Packer, Paragraph, Tab, TextRun, UnderlineType, type IParagraphOptions, type ParagraphChild } from "docx";
import { semControles } from "../documento/texto-limpo";
import { twipsDeCm } from "../word/medidas";
import { COMENTARIO, ondeDoBloco, type NomesParaExportar } from "./markdown/escrever";
import type { ConteudoDoBloco, CorDoMarcaTexto, PaginaDeAnotacoes, TextoDaAnotacao } from "./modelo";
import { blocoVazio } from "./somar";

/** As cores do marca-texto do Word mais perto das daqui: ele só tem as dele. */
const CORES = { mel: "yellow", verde: "green", rosa: "magenta" } as const satisfies Record<CorDoMarcaTexto, string>;

/** Os nomes que o Word dá aos próprios estilos ("Quote" aparece como "Citação" num Word em português). */
export const ESTILOS_DA_PAGINA = { titulo: "Title", titulo1: "Heading1", titulo2: "Heading2", citacao: "Quote", item: "ListBullet", numerado: "ListNumber" } as const;

const PRETO = "000000";
const pontos = (n: number) => n * 20;
const recuo = (nivel: number) => ({ left: twipsDeCm(nivel), hanging: twipsDeCm(0.63) });

/** O texto com as marcas; a quebra de linha continua dentro do parágrafo. */
function corrido(t: TextoDaAnotacao): TextRun[] {
  return t.flatMap((x) =>
    semControles(x.texto)
      .split("\n")
      .map(
        (texto, i) =>
          new TextRun({
            text: texto,
            ...(i ? { break: 1 } : {}),
            ...(x.marcas?.includes("negrito") ? { bold: true } : {}),
            ...(x.marcas?.includes("italico") ? { italics: true } : {}),
            ...(x.marcas?.includes("riscado") ? { strike: true } : {}),
            ...(x.marcas?.includes("sublinhado") ? { underline: { type: UnderlineType.SINGLE } } : {}),
            ...(x.marcaTexto ? { highlight: CORES[x.marcaTexto] } : {}),
          }),
      ),
  );
}

/** O texto sem as linhas em branco do começo e do fim. */
function semSobras(t: TextoDaAnotacao): TextoDaAnotacao {
  const saida = t.map((x) => ({ ...x }));
  while (saida.length && !(saida[0].texto = saida[0].texto.trimStart())) saida.shift();
  while (saida.length && !(saida[saida.length - 1].texto = saida[saida.length - 1].texto.trimEnd())) saida.pop();
  return saida;
}

function paragrafos(p: PaginaDeAnotacoes, nomes: NomesParaExportar): Paragraph[] {
  const saida: Paragraph[] = [];
  const por = (filhos: ParagraphChild[], opcoes: IParagraphOptions = {}) => saida.push(new Paragraph({ ...opcoes, children: filhos }));
  if (nomes.titulo) por(corrido([{ texto: nomes.titulo }]), { style: ESTILOS_DA_PAGINA.titulo });
  if (nomes.referencia?.length) por(corrido(nomes.referencia), { spacing: { after: pontos(18) } });
  let antes: ConteudoDoBloco["tipo"] | "divisoria" | null = null;
  // Cada lista numerada começa do 1.
  let lista = 0;
  for (const b of p.blocos) {
    if (b.tipo === "divisoria") {
      por([], { border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 1, color: "auto" } } });
      antes = "divisoria";
      continue;
    }
    if (blocoVazio(b)) continue;
    const c: ConteudoDoBloco = b.tipo === "aparece" ? b.copia : b;
    if (c.tipo === "citacao") {
      const onde = ondeDoBloco(b, c, nomes);
      const trecho = semSobras(c.trecho);
      const comentario = c.comentario ? semSobras(c.comentario) : [];
      por([...corrido(trecho), ...(trecho.length && onde.length ? [new TextRun(" ")] : []), ...corrido(onde)], { style: ESTILOS_DA_PAGINA.citacao, ...(comentario.length ? { keepNext: true } : {}) });
      if (comentario.length) por([new TextRun({ text: COMENTARIO, bold: true }), new TextRun(" "), ...corrido(comentario)]);
    } else if (c.tipo === "titulo" || c.tipo === "subtitulo") por(corrido(semSobras(c.texto)), { style: c.tipo === "titulo" ? ESTILOS_DA_PAGINA.titulo1 : ESTILOS_DA_PAGINA.titulo2 });
    else if (c.tipo === "tarefa") {
      const caixa = new CheckBox({ checked: c.feita, checkedState: { value: "2612", font: "MS Gothic" }, uncheckedState: { value: "2610", font: "MS Gothic" } });
      por([caixa, new TextRun({ children: [new Tab()] }), ...corrido(semSobras(c.texto))], { indent: recuo(0.63), contextualSpacing: true });
    } else if (c.tipo === "item") por(corrido(semSobras(c.texto)), { style: ESTILOS_DA_PAGINA.item });
    else if (c.tipo === "item-numerado") {
      if (antes !== "item-numerado") lista++;
      por(corrido(semSobras(c.texto)), { style: ESTILOS_DA_PAGINA.numerado, numbering: { reference: "numeros", level: 0, instance: lista } });
    } else por(corrido(semSobras(c.texto)));
    antes = c.tipo;
  }
  return saida;
}

/** O .docx da página. */
export async function paginaEmWord(p: PaginaDeAnotacoes, nomes: NomesParaExportar): Promise<Uint8Array> {
  const estilo = (id: string, name: string, run: { size?: number; bold?: boolean; italics?: boolean }, paragraph: IParagraphOptions) => ({ id, name, basedOn: "Normal", next: "Normal", quickFormat: true, run: { color: PRETO, ...run }, paragraph });
  const documento = new Document({
    title: semControles(nomes.titulo, " "),
    creator: "Apud Editor",
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22, language: { value: "pt-BR" } }, paragraph: { spacing: { after: pontos(8), line: 276 } } },
        title: { run: { size: 36, bold: true, color: PRETO }, paragraph: { spacing: { after: pontos(12), line: 240 } } },
        heading1: { run: { size: 28, bold: true, color: PRETO }, paragraph: { keepNext: true, spacing: { before: pontos(18), after: pontos(6) } } },
        heading2: { run: { size: 24, bold: true, color: PRETO }, paragraph: { keepNext: true, spacing: { before: pontos(12), after: pontos(4) } } },
      },
      paragraphStyles: [
        estilo(ESTILOS_DA_PAGINA.citacao, "Quote", { size: 20 }, { indent: { left: twipsDeCm(4) }, spacing: { before: pontos(6), after: pontos(8), line: 240 } }),
        { ...estilo(ESTILOS_DA_PAGINA.item, "List Bullet", {}, { numbering: { reference: "marcas", level: 0 }, contextualSpacing: true }), next: ESTILOS_DA_PAGINA.item },
        { ...estilo(ESTILOS_DA_PAGINA.numerado, "List Number", {}, { numbering: { reference: "numeros", level: 0 }, contextualSpacing: true }), next: ESTILOS_DA_PAGINA.numerado },
      ],
    },
    numbering: {
      config: [
        { reference: "marcas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: recuo(0.63) } } }] },
        { reference: "numeros", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: recuo(0.63) } } }] },
      ],
    },
    sections: [{ properties: { page: { size: { width: twipsDeCm(21), height: twipsDeCm(29.7) }, margin: { top: twipsDeCm(2.5), bottom: twipsDeCm(2.5), left: twipsDeCm(2.5), right: twipsDeCm(2.5) } } }, children: paragrafos(p, nomes) }],
  });
  return Packer.pack(documento, "uint8array");
}
