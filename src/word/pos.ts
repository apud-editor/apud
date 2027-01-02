// Depois de montar o .docx (6a-2b): o que a biblioteca `docx` não deixa
// escrever, trocado no XML do arquivo pronto (com o `fflate`, que veio com ela).
//
// - O filete das notas de rodapé: o Word desenha o separador dele (uma linha
//   de uns 5 cm, que não se mede). O Apud põe no lugar um parágrafo vazio com
//   uma borda em cima de 0,5 pt, do comprimento do modelo (`forma.notas.filete`,
//   5 cm na ABNT): o recuo direito é a largura do texto menos o filete. O mesmo
//   vale para a nota que continua na página seguinte (como no PDF). Com
//   páginas deitadas (R26a), o comprimento é o de uma tabulação sublinhada.
// - As notas de fim não têm filete no PDF: o separador delas fica vazio.
// - O lugar das notas de fim (no fim de cada seção) e os algarismos delas, que
//   o Word lê nas configurações do documento (`settings.xml`).
// - (6b-1a) As margens espelhadas do frente e verso (`w:mirrorMargins`, nas
//   configurações): a margem esquerda é a interna e a direita, a externa.
// - (6b-1a) As seções cujas notas de fim vão para o fim da seção seguinte
//   (`w:noEndnote`): no fim do trabalho, o texto cortado em seções (a página
//   ímpar, o título da seção) guarda as notas até a seção do título "Notas".
// - (6b-1b) As notas das afiliações com a marca própria (*, †...): na chamada,
//   `w:customMarkFollows` e a marca escrita; dentro da nota, a marca no lugar
//   do número automático (`w:footnoteRef`).
// - (6b-1c) O sumário como o do PDF (sumario.ts).
// - (6b-2a) As listas de ilustrações e de tabelas como as do PDF (listas.ts).
// - (R0d-5) A lista dos títulos sem o "comece em 1" (`w:lvlOverride` com
//   `w:startOverride`), que a biblioteca escreve em todo `w:num`: com ele e um
//   título numerado com quebra de página antes, o Word recomeçava a numeração
//   dos títulos no meio do trabalho. As listas das alíneas ficam com o delas.
// - (R22) A letra que quase ninguém tem instalada (a Latin Modern): a tabela
//   de letras (`fontTable.xml`) diz o que o Word põe no lugar dela.
// - (R23) As marcas da hifenização (hifenizacao.ts), só quando ela está ligada.
// - (R27b) As equações no lugar das caixas que o paginador mede (equacoes.ts).
// - (R0c-6) Por último, em todas as partes de texto do arquivo, os caracteres
//   que o XML não aceita (os de controle, o U+FFFE): com um deles, o Word diz
//   que o arquivo está estragado. A entrada já os tira (R0c-1); este filtro
//   protege os trabalhos que já os têm e o que for escrito sem passar pela
//   biblioteca `docx` (as listas de ilustrações, o sumário, as marcas).

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { FormaResolvida } from "../forma";
import { LETRAS_DO_APUD } from "../forma/letras";
import { emPontos } from "../forma/medidas";
import { larguraDoTextoNaPagina } from "../forma/tabelas";
import { meiosPontos, twipsDeCm, twipsDePontos } from "./medidas";
import { semControles } from "../documento/texto-limpo";
import { comAsMarcasDaHifenizacao } from "./hifenizacao";
import { comOTamanhoDoCodigo } from "./codigo";
import { comAsEquacoes } from "./equacoes";
import { comAsListasArrumadas, noXml, type ItemDaLista } from "./listas";
import { comOSumarioArrumado } from "./sumario";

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

/**
 * O mesmo filete num trabalho com páginas deitadas (R26a). O separador é um só para o arquivo inteiro, e o recuo direito, que
 * conta com a página em pé, deixaria o filete mais comprido na virada: aqui ele é uma tabulação sublinhada, do comprimento
 * do modelo em qualquer página. A altura do parágrafo continua a mesma.
 */
export function paragrafoDoFileteEmQualquerPagina(forma: FormaResolvida): string {
  const filete = Math.min(emPontos(forma.notas.filete) / PONTOS_POR_CM, larguraDoTextoNaPagina(forma.modelo));
  if (filete <= 0) return PARAGRAFO_VAZIO;
  const doFilete = 6;
  const resto = Math.max(0, twipsDePontos(emPontos(forma.notas.tamanho) * 1.15 - doFilete));
  return (
    `<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="${twipsDeCm(filete)}"/></w:tabs>` +
    `<w:spacing w:before="0" w:after="${resto}" w:line="${twipsDePontos(doFilete)}" w:lineRule="exact"/><w:ind w:left="0" w:right="0" w:firstLine="0"/></w:pPr>` +
    `<w:r><w:rPr><w:sz w:val="${meiosPontos(forma.notas.tamanho)}"/><w:u w:val="single"/></w:rPr><w:tab/></w:r></w:p>`
  );
}

/** O separador vazio das notas de fim. */
const PARAGRAFO_VAZIO = `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:firstLine="0"/></w:pPr></w:p>`;

/** Troca o conteúdo das notas especiais (o separador e o da continuação) de footnotes.xml ou endnotes.xml. */
function comOsSeparadores(xml: string, elemento: "footnote" | "endnote", paragrafo: string): string {
  return xml.replace(new RegExp(`(<w:${elemento} w:type="(?:separator|continuationSeparator)"[^>]*>)[\\s\\S]*?(</w:${elemento}>)`, "g"), `$1${paragrafo}$2`);
}

/**
 * As notas nas configurações (antes de `w:compat`, onde o esquema as quer). R27i: o Word só usa os separadores do arquivo se as
 * configurações apontam para eles (os números são os que a biblioteca dá); sem isso, põe o traço padrão dele, com o recuo do
 * parágrafo do texto. As notas de fim ficam no fim de cada seção e em algarismos.
 */
function comAsNotas(xml: string, deFim: boolean): string {
  const separadores = (elemento: "footnote" | "endnote") => `<w:${elemento} w:id="-1"/><w:${elemento} w:id="0"/>`;
  const notas =
    `<w:footnotePr>${separadores("footnote")}</w:footnotePr>` +
    (deFim ? `<w:endnotePr><w:pos w:val="sectEnd"/><w:numFmt w:val="decimal"/>${separadores("endnote")}</w:endnotePr>` : "");
  const limpo = xml.replace(/<w:(footnotePr|endnotePr)>[\s\S]*?<\/w:\1>|<w:(?:footnotePr|endnotePr)\/>/g, "");
  return limpo.includes("<w:compat") ? limpo.replace("<w:compat", `${notas}<w:compat`) : limpo.replace("</w:settings>", `${notas}</w:settings>`);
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

/** A chamada de uma nota de afiliação: o marcador `_apud_afiliacao_…` em volta da referência (faixas.ts). */
const CHAMADA_DA_AFILIACAO =
  /(<w:bookmarkStart w:name="_apud_afiliacao_[^"]*" w:id="\d+"\/><w:r>(?:<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?)<w:footnoteReference w:id="(\d+)"\/>/g;

/** Os números (`w:id`) das notas das afiliações, na ordem do documento. */
export function idsDasNotasDasAfiliacoes(xml: string, quantas: number): string[] {
  return [...xml.matchAll(CHAMADA_DA_AFILIACAO)].map((m) => m[2]).slice(0, quantas);
}

/**
 * (6b-1b) As chamadas das notas das afiliações com a marca própria (*, †...): `w:customMarkFollows` e a marca
 * escrita logo depois, no mesmo trecho. O Word não conta essas notas na numeração automática: as do texto começam em 1.
 */
export function comAsChamadasProprias(xml: string, ids: string[], marcas: string[]): string {
  const marcaDe = new Map(ids.map((id, k) => [id, marcas[k]]));
  return xml.replace(CHAMADA_DA_AFILIACAO, (inteira, antes: string, id: string) => {
    const marca = marcaDe.get(id);
    if (marca === undefined) return inteira;
    return `${antes}<w:footnoteReference w:customMarkFollows="1" w:id="${id}"/><w:t xml:space="preserve">${noXml(marca)}</w:t>`;
  });
}

/** Dentro das notas das afiliações, a marca própria no lugar do número automático (`w:footnoteRef`). */
export function comAsMarcasNasNotas(xml: string, ids: string[], marcas: string[]): string {
  const marcaDe = new Map(ids.map((id, k) => [id, marcas[k]]));
  return xml.replace(/<w:footnote w:id="(\d+)">([\s\S]*?)<\/w:footnote>/g, (inteira, id: string, corpo: string) => {
    const marca = marcaDe.get(id);
    if (marca === undefined) return inteira;
    return `<w:footnote w:id="${id}">${corpo.replace("<w:footnoteRef/>", `<w:t xml:space="preserve">${noXml(marca)}</w:t>`)}</w:footnote>`;
  });
}

/**
 * (R0d-5) A lista dos títulos (o `w:num` cuja lista abstrata tem os estilos de título, Heading1 a Heading5) sem os
 * `w:lvlOverride`. Os títulos contam do começo ao fim do trabalho e nunca recomeçam; o nível 1 começa em 1 pela
 * própria lista abstrata (`w:start`).
 */
export function comOsTitulosSemRecomecar(xml: string): string {
  const abstratas = new Set(
    [...xml.matchAll(/<w:abstractNum\b[^>]*w:abstractNumId="(\d+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/g)]
      .filter((m) => /<w:pStyle w:val="Heading1"\/>/.test(m[2]))
      .map((m) => m[1]),
  );
  if (!abstratas.size) return xml;
  return xml.replace(/(<w:num\b[^>]*>)([\s\S]*?)(<\/w:num>)/g, (inteira, abre: string, corpo: string, fecha: string) => {
    const abstrata = corpo.match(/<w:abstractNumId w:val="(\d+)"\/>/)?.[1];
    if (!abstrata || !abstratas.has(abstrata)) return inteira;
    return `${abre}${corpo.replace(/<w:lvlOverride\b[^>]*>[\s\S]*?<\/w:lvlOverride>|<w:lvlOverride\b[^>]*\/>/g, "")}${fecha}`;
  });
}

/** A Times New Roman na classificação PANOSE: uma letra com serifa, de peso normal. */
const PANOSE_DA_TIMES = "02020603050405020304";
const PANOSE_DA_ARIAL = "020B0604020202020204";

/**
 * (R22) A tabela de letras do arquivo, com o que pôr no lugar da letra que só vem com o Apud: outro nome (`w:altName`) e a
 * família com serifa (também na classificação PANOSE, que é a da Times New Roman: a do arquivo da Latin Modern vem zerada). Sem isso, o Word pode escolher uma letra sem serifa. As outras letras do trabalho não precisam.
 */
export function comAsLetrasDoApud(xml: string, escritos: string): string {
  const letras = LETRAS_DO_APUD.filter((l) => escritos.includes(`w:ascii="${noXml(l.noWord)}"`));
  if (!letras.length) return xml;
  const entradas = letras
    .map((l) => `<w:font w:name="${noXml(l.noWord)}"><w:altName w:val="${noXml(l.noLugarDela)}"/><w:panose1 w:val="${l.semSerifa ? PANOSE_DA_ARIAL : PANOSE_DA_TIMES}"/><w:charset w:val="00"/><w:family w:val="${l.semSerifa ? "swiss" : "roman"}"/><w:pitch w:val="variable"/></w:font>`)
    .join("");
  return xml.includes("</w:fonts>") ? xml.replace("</w:fonts>", `${entradas}</w:fonts>`) : xml.replace(/(<w:fonts\b[^>]*?)\/>/, `$1>${entradas}</w:fonts>`);
}

/** O .docx pronto, com o filete das notas, o lugar das notas de fim, as margens espelhadas, o sumário e as listas arrumados. */
export function depoisDeMontar(bytes: Uint8Array, forma: FormaResolvida, extras: { semNotasDeFim?: number[]; marcas?: string[]; itens?: ItemDaLista[]; equacoes?: readonly string[] } = {}): Uint8Array {
  const arquivos = unzipSync(bytes);
  const trocar = (nome: string, f: (xml: string) => string) => {
    const xml = arquivos[nome];
    if (xml) arquivos[nome] = strToU8(f(strFromU8(xml)));
  };
  const temPaginaDeitada = /<w:pgSz\b[^>]*w:orient="landscape"/.test(strFromU8(arquivos["word/document.xml"]));
  trocar("word/footnotes.xml", (xml) => comOsSeparadores(xml, "footnote", temPaginaDeitada ? paragrafoDoFileteEmQualquerPagina(forma) : paragrafoDoFilete(forma)));
  trocar("word/endnotes.xml", (xml) => comOsSeparadores(xml, "endnote", PARAGRAFO_VAZIO));
  trocar("word/settings.xml", (xml) => comAsNotas(xml, forma.notas.lugar !== "pe"));
  if (forma.pagina.impressa.invertidasNoVerso) trocar("word/settings.xml", comAsMargensEspelhadas);
  trocar("word/numbering.xml", comOsTitulosSemRecomecar);
  const comLetras = ["word/styles.xml", "word/document.xml"].map((nome) => strFromU8(arquivos[nome])).join("");
  trocar("word/fontTable.xml", (xml) => comAsLetrasDoApud(xml, comLetras));
  trocar("word/document.xml", (xml) => comAsListasArrumadas(xml, forma, extras.itens ?? []));
  trocar("word/document.xml", (xml) => comOSumarioArrumado(xml, forma));
  // O cabeçalho pode levar a fórmula do título do trabalho (R27e-3).
  if (extras.equacoes?.length) for (const nome of ["word/document.xml", "word/footnotes.xml", "word/endnotes.xml", ...Object.keys(arquivos).filter((n) => /^word\/header\d+\.xml$/.test(n))]) trocar(nome, (xml) => comAsEquacoes(xml, extras.equacoes!));
  const estilos = strFromU8(arquivos["word/styles.xml"]);
  for (const nome of ["word/document.xml", "word/footnotes.xml", "word/endnotes.xml"]) trocar(nome, (xml) => comOTamanhoDoCodigo(xml, estilos));
  if (extras.semNotasDeFim?.length) trocar("word/document.xml", (xml) => comNotasDeFimAdiante(xml, extras.semNotasDeFim!));
  if (extras.marcas?.length) {
    const ids = idsDasNotasDasAfiliacoes(strFromU8(arquivos["word/document.xml"]), extras.marcas.length);
    trocar("word/document.xml", (xml) => comAsChamadasProprias(xml, ids, extras.marcas!));
    trocar("word/footnotes.xml", (xml) => comAsMarcasNasNotas(xml, ids, extras.marcas!));
  }
  if (forma.texto.hifenizacao) for (const nome of ["word/document.xml", "word/styles.xml"]) trocar(nome, comAsMarcasDaHifenizacao);
  for (const nome of Object.keys(arquivos)) {
    if (!/\.(xml|rels)$/.test(nome)) continue;
    const xml = strFromU8(arquivos[nome]);
    const limpo = semCaracteresInvalidos(xml);
    if (limpo !== xml) arquivos[nome] = strToU8(limpo);
  }
  return zipSync(arquivos);
}

/**
 * O XML sem os caracteres que ele não aceita (R0c-6; a saída de A-D10 e B-D13), com a mesma regra da
 * entrada (`semControles`): a quebra manual do Word (`\v`) vira um espaço, como no PDF; os outros somem.
 * O Tab, a quebra de linha e o retorno ficam.
 */
export const semCaracteresInvalidos = (xml: string): string => semControles(xml, " ");
