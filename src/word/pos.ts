// Depois de montar o .docx (6a-2b): o que a biblioteca `docx` não deixa
// escrever, trocado no XML do arquivo pronto (com o `fflate`, que veio com ela).
//
// - O filete das notas de rodapé: o Word desenha o separador dele (uma linha
//   de uns 5 cm, que não se mede). O Apud põe no lugar um parágrafo vazio com
//   uma borda em cima de 0,5 pt, do comprimento do modelo (`forma.notas.filete`,
//   5 cm na ABNT): o recuo direito é a largura do texto menos o filete. O mesmo
//   vale para a nota que continua na página seguinte (como no PDF).
// - As notas de fim não têm filete no PDF: o separador delas fica vazio.
// - O lugar das notas de fim (no fim de cada seção) e os algarismos delas, que
//   o Word lê nas configurações do documento (`settings.xml`).
// - (6b-1a) As margens espelhadas do frente e verso (`w:mirrorMargins`, nas
//   configurações): a margem esquerda é a interna e a direita, a externa.
// - (6b-1a) As seções cujas notas de fim vão para o fim da seção seguinte
//   (`w:noEndnote`): no fim do trabalho, o texto cortado em seções (a página
//   ímpar, o título da seção) guarda as notas até a seção do título "Notas".

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { FormaResolvida } from "../forma";
import { emPontos } from "../forma/medidas";
import { larguraDoTextoNaPagina } from "../forma/tabelas";
import { meiosPontos, twipsDeCm } from "./medidas";

/** Os pontos de um centímetro. */
const PONTOS_POR_CM = 72 / 2.54;

/** O parágrafo do filete: vazio, com a borda em cima e o recuo direito que deixa o comprimento do filete. */
export function paragrafoDoFilete(forma: FormaResolvida): string {
  const largura = larguraDoTextoNaPagina(forma.modelo);
  const filete = emPontos(forma.notas.filete) / PONTOS_POR_CM;
  const direito = twipsDeCm(Math.max(0, largura - filete));
  return (
    `<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:pBdr>` +
    `<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:right="${direito}" w:firstLine="0"/>` +
    `<w:rPr><w:sz w:val="${meiosPontos(forma.notas.tamanho)}"/></w:rPr></w:pPr></w:p>`
  );
}

/** O separador vazio das notas de fim. */
const PARAGRAFO_VAZIO = `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:firstLine="0"/></w:pPr></w:p>`;

/** Troca o conteúdo das notas especiais (o separador e o da continuação) de footnotes.xml ou endnotes.xml. */
function comOsSeparadores(xml: string, elemento: "footnote" | "endnote", paragrafo: string): string {
  return xml.replace(new RegExp(`(<w:${elemento} w:type="(?:separator|continuationSeparator)"[^>]*>)[\\s\\S]*?(</w:${elemento}>)`, "g"), `$1${paragrafo}$2`);
}

/** As notas de fim no fim de cada seção e em algarismos, nas configurações (antes de `w:compat`, onde o esquema as quer). */
function comAsNotasDeFim(xml: string): string {
  const notas = `<w:endnotePr><w:pos w:val="sectEnd"/><w:numFmt w:val="decimal"/></w:endnotePr>`;
  if (xml.includes("<w:endnotePr")) return xml.replace(/<w:endnotePr>[\s\S]*?<\/w:endnotePr>|<w:endnotePr\/>/, notas);
  if (xml.includes("<w:compat")) return xml.replace("<w:compat", `${notas}<w:compat`);
  return xml.replace("</w:settings>", `${notas}</w:settings>`);
}

/** As margens espelhadas, nas configurações (logo depois de `w:displayBackgroundShape`, ou no começo, onde o esquema as quer). */
export function comAsMargensEspelhadas(xml: string): string {
  if (xml.includes("<w:mirrorMargins")) return xml;
  const depois = xml.match(/<w:displayBackgroundShape[^>]*\/>/);
  if (depois) return xml.replace(depois[0], `${depois[0]}<w:mirrorMargins/>`);
  return xml.replace(/(<w:settings[^>]*>)/, "$1<w:mirrorMargins/>");
}

/**
 * O `w:noEndnote` nas seções pedidas (pela ordem: a k-ésima `w:sectPr` do
 * documento), antes de `w:titlePg`/`w:textDirection`/`w:bidi`/`w:rtlGutter`/
 * `w:docGrid`, como o esquema pede, ou no fim da seção.
 */
export function comNotasDeFimAdiante(xml: string, secoes: number[]): string {
  if (!secoes.length) return xml;
  const pedidas = new Set(secoes);
  let k = 0;
  return xml.replace(/<w:sectPr\b[^>]*>([\s\S]*?)<\/w:sectPr>/g, (inteira, corpo: string) => {
    if (!pedidas.has(k++)) return inteira;
    const antes = corpo.search(/<w:(?:titlePg|textDirection|bidi|rtlGutter|docGrid|printerSettings)\b/);
    const novo = antes < 0 ? `${corpo}<w:noEndnote/>` : `${corpo.slice(0, antes)}<w:noEndnote/>${corpo.slice(antes)}`;
    return inteira.replace(corpo, novo);
  });
}

/** O .docx pronto, com o filete das notas, o lugar das notas de fim e as margens espelhadas. */
export function depoisDeMontar(bytes: Uint8Array, forma: FormaResolvida, extras: { semNotasDeFim?: number[] } = {}): Uint8Array {
  const arquivos = unzipSync(bytes);
  const trocar = (nome: string, f: (xml: string) => string) => {
    const xml = arquivos[nome];
    if (xml) arquivos[nome] = strToU8(f(strFromU8(xml)));
  };
  trocar("word/footnotes.xml", (xml) => comOsSeparadores(xml, "footnote", paragrafoDoFilete(forma)));
  trocar("word/endnotes.xml", (xml) => comOsSeparadores(xml, "endnote", PARAGRAFO_VAZIO));
  if (forma.notas.lugar !== "pe") trocar("word/settings.xml", comAsNotasDeFim);
  if (forma.pagina.impressa.invertidasNoVerso) trocar("word/settings.xml", comAsMargensEspelhadas);
  if (extras.semNotasDeFim?.length) trocar("word/document.xml", (xml) => comNotasDeFimAdiante(xml, extras.semNotasDeFim!));
  return zipSync(arquivos);
}
