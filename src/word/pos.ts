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

/** O .docx pronto, com o filete das notas e o lugar das notas de fim. */
export function depoisDeMontar(bytes: Uint8Array, forma: FormaResolvida): Uint8Array {
  const arquivos = unzipSync(bytes);
  const trocar = (nome: string, f: (xml: string) => string) => {
    const xml = arquivos[nome];
    if (xml) arquivos[nome] = strToU8(f(strFromU8(xml)));
  };
  trocar("word/footnotes.xml", (xml) => comOsSeparadores(xml, "footnote", paragrafoDoFilete(forma)));
  trocar("word/endnotes.xml", (xml) => comOsSeparadores(xml, "endnote", PARAGRAFO_VAZIO));
  if (forma.notas.lugar !== "pe") trocar("word/settings.xml", comAsNotasDeFim);
  return zipSync(arquivos);
}
