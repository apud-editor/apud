// Os formatos da janela Exportar (6e). A janela mostra esta lista, um formato
// por vez: o PDF, o Word (.docx, 6a-2), o Markdown (.md, 6d) e o PDF para o
// repositório (PDF/A).

import { pecasDe, textoDe } from "../documento/lista";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { FOLHAS_MONTADAS, imagensDaFigura } from "../documento/modelo";
import { formaResolvida } from "../forma";
import { BLOCOS_DO_MARKDOWN, BLOCOS_DO_TYPST, BLOCOS_DO_WORD, blocosQueNaoSaem } from "../forma/blocos";
import { avisosDasFormulas, avisosDasFormulasNoWord } from "../equacoes/avisos";
import { noFimDoTrabalho } from "../percurso/no-fim";
import { letraDoApud } from "../forma/letras";
import { letrasDoTrabalho } from "../forma/letras-do-trabalho";

export type FormatoDeExportacao = "pdf" | "docx" | "md" | "pdfa";

export interface DescricaoDoFormato {
  id: FormatoDeExportacao;
  /** O nome na lista. Não há frase de explicação em cada formato (M-57); só o PDF/A tem um "?" (a ficha, seção 6). */
  rotulo: string;
  /** O que a espera diz enquanto o arquivo é montado. */
  montando: string;
  /** O que o aviso diz depois de exportar, antes do nome do arquivo ("PDF salvo: Relato.pdf"). */
  salvo: string;
  /** O nome do arquivo na mensagem de erro ("Não consegui exportar o PDF"). */
  nome: string;
}

/** Os formatos, na ordem da janela (R6g): o PDF, o PDF/A, o Word e o Markdown. */
export const FORMATOS_DE_EXPORTACAO: DescricaoDoFormato[] = [
  { id: "pdf", rotulo: "PDF", montando: "Montando o PDF…", salvo: "PDF salvo", nome: "o PDF" },
  { id: "pdfa", rotulo: "PDF/A", montando: "Montando o PDF/A…", salvo: "PDF/A salvo", nome: "o PDF/A" },
  { id: "docx", rotulo: "Word (.docx)", montando: "Montando o documento do Word…", salvo: "Documento do Word salvo", nome: "o documento do Word" },
  { id: "md", rotulo: "Markdown (.md)", montando: "Montando o Markdown…", salvo: "Markdown salvo", nome: "o Markdown" },
];

/** A frase do "?" do PDF/A (sistema-de-design.md, seção 6; o Francisco aprovou, 16/12/2026). */
export const FRASE_DO_PDFA = "Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir.";

export const FORMATO_PADRAO: FormatoDeExportacao = "pdf";

export const descricaoDoFormato = (id: FormatoDeExportacao): DescricaoDoFormato => FORMATOS_DE_EXPORTACAO.find((f) => f.id === id) ?? FORMATOS_DE_EXPORTACAO[0];

/**
 * A página no Word (6b-1a, 6b-1b, 6b-1c): os números das linhas à esquerda (o
 * Word não numera do lado direito) e, desde a R22, a letra que só vem com o
 * Apud. Cada linha só quando o trabalho usa o recurso. As imagens saem todas: o
 * PDF e o WEBP viram PNG desde a 6b-1c, e o SVG, desde a R27e-2.
 */
function avisosDaPaginaNoWord(doc: Documento, modelo: ModeloResolvido): string[] {
  const doTexto = textoDe(doc);
  const forma = formaResolvida(modelo, doc.dados.idioma);
  const avisos: string[] = [];
  // R22: o .docx leva só o nome da letra; o Word não aceita embutir uma .otf.
  for (const letra of new Set(letrasDoTrabalho(doc, forma).flatMap((f) => letraDoApud(f) ?? []))) avisos.push(`A ${letra.nome} só aparece no Word de quem a tem instalada. Nos outros, sai a ${letra.noLugarDela}.`);
  if (forma.pagina.numeracaoDasLinhas?.lado === "direito") avisos.push("No Word, os números das linhas ficam à esquerda: o Word não numera do lado direito.");
  // 6b-2a: o Word repete o cabeçalho da tabela na página seguinte, mas não sabe onde ela se divide para escrever a indicação.
  const continua = doTexto.flatMap((b) => (b.tipo === "tabela" && b.linhas.length > b.cabecalho ? [forma.ilustracoes.doBloco(b).tabela?.continuidade] : [])).find(Boolean);
  if (continua) avisos.push(`No Word, a tabela que passa de página repete o cabeçalho, mas não escreve “${continua.continua}”.`);
  return avisos;
}

/** R27o-4: a figura que fica no alto ou no pé da página, onde couber, é só do PDF: no Word, ela continua onde está no texto. */
function avisosDasFigurasNoWord(doc: Documento, modelo: ModeloResolvido): string[] {
  const { doBloco } = formaResolvida(modelo, doc.dados.idioma).ilustracoes;
  const noFim = noFimDoTrabalho(textoDe(doc), modelo)?.todas;
  return textoDe(doc).some((b) => b.tipo === "figura" && !noFim?.has(b) && doBloco(b).ondeCouber) ? ["As figuras que ficam “onde couber melhor” na página saem onde estão no texto."] : [];
}

/** R27o-7: com “só as legendas no fim”, as imagens das figuras não saem. */
function avisoDasImagensDeFora(doc: Documento, modelo: ModeloResolvido): string[] {
  const noFim = noFimDoTrabalho(textoDe(doc), modelo);
  return noFim?.soAsLegendas && noFim.figuras.length ? ["As imagens das figuras ficam de fora: no fim do trabalho, saem só as legendas."] : [];
}

/**
 * O que sai simplificado no formato, só quando o trabalho usa o recurso: uma
 * frase por recurso, na ordem em que aparecem. O PDF e o PDF/A só avisam de um
 * bloco que o conversor não conhece e das fórmulas que o programa não entende (R27a-1). A 6b-2a tirou a linha das listas e as
 * da figura e da tabela; a 6b-2b, as das partes depois do texto (o Word escreve
 * todos os blocos de hoje: a linha só aparece para um tipo de bloco novo).
 */
export function avisosDoFormato(formato: FormatoDeExportacao, doc: Documento, modelo: ModeloResolvido): string[] {
  if (formato === "md") return avisosDoMarkdown(doc, modelo);
  if (formato === "docx") {
    const blocos = blocosQueNaoSaem(doc, BLOCOS_DO_WORD, "Word").map((a) => a.mensagem);
    return [...avisoDasImagensDeFora(doc, modelo), ...avisosDaPaginaNoWord(doc, modelo), ...avisosDasFigurasNoWord(doc, modelo), ...avisosDasFormulasNoWord(doc), ...blocos, ...avisosDasFormulas(doc)];
  }
  // Um bloco que o conversor não conhece (um tipo novo) não sai: a janela diz qual (6a-1a, decisão 33).
  const blocos = blocosQueNaoSaem(doc, BLOCOS_DO_TYPST, formato === "pdfa" ? "PDF/A" : "PDF").map((a) => a.mensagem);
  // O PDF/A (6e) não tinha a imagem em PDF; desde a 6b-1c, ela sai desenhada. Numa figura, a pessoa espera o desenho de linhas (R27e-2).
  const imagens = new Map(doc.imagens.map((im) => [im.id, im]));
  const noFim = noFimDoTrabalho(textoDe(doc), modelo);
  const emPdf = formato === "pdfa" && textoDe(doc).some((b) => b.tipo === "figura" && !(noFim?.soAsLegendas && noFim.todas.has(b)) && imagensDaFigura(b).some((id) => imagens.get(id)?.formato === "pdf"));
  return [...avisoDasImagensDeFora(doc, modelo), ...blocos, ...(emPdf ? ["As figuras em PDF saem como imagem, em alta resolução."] : []), ...avisosDasFormulas(doc)];
}

/** As folhas da Abertura que o Markdown não tem (os dados delas ficam no alto do arquivo). */
const FOLHAS_QUE_NAO_SAEM: ReadonlySet<string> = new Set([...FOLHAS_MONTADAS, "fichaCatalografica"]);

/**
 * O que sai simplificado no Markdown (6d): a aparência e as páginas, sempre
 * (é o que o formato é); o resto, só quando o trabalho usa o recurso.
 */
function avisosDoMarkdown(doc: Documento, modelo: ModeloResolvido): string[] {
  const doTexto = textoDe(doc);
  const avisos = ["A aparência (margens, fonte, tamanho, entrelinha, recuos) e as páginas (número, cabeçalho, quebra de página, Espaço) não saem: o Markdown guarda a estrutura e o texto."];
  if (pecasDe(doc).some((b) => FOLHAS_QUE_NAO_SAEM.has(b.tipo))) {
    avisos.push("A capa, a folha de rosto, o sumário e as outras folhas da Abertura não saem como folhas: o título, os autores e os outros dados ficam no alto do arquivo, e os resumos e os agradecimentos saem como texto.");
  }
  if (doTexto.some((b) => b.tipo === "indice")) avisos.push("O índice remissivo não sai: ele depende das páginas.");
  if (doTexto.some((b) => b.deitada)) avisos.push("A página deitada não vai: o que está nela sai junto com o resto do texto.");
  if (noFimDoTrabalho(doTexto, modelo)) avisos.push("As figuras e as tabelas que vão para o fim do trabalho saem onde estão no texto.");
  const tabelas = doTexto.flatMap((b) => (b.tipo === "tabela" ? [b] : []));
  if (tabelas.some((t) => t.juncoes?.length)) avisos.push("As células juntadas de uma tabela saem separadas: o Markdown não junta células.");
  if (tabelas.some((t) => t.cabecalho > 1)) avisos.push("O cabeçalho de uma tabela com mais de uma linha sai com a primeira linha de cabeçalho; as outras saem em negrito, no corpo.");
  if (formaResolvida(modelo, doc.dados.idioma).notas.latinas) avisos.push("As expressões latinas das notas (Ibid., Id.) saem por extenso: elas dependem da página.");
  return [...avisos, ...blocosQueNaoSaem(doc, BLOCOS_DO_MARKDOWN, "Markdown").map((a) => a.mensagem)];
}
