// Os exemplos de .docx dos testes da 16b (testes/docx/): grava cada um a partir do XML escrito aqui.
//
// Daqui não dá para rodar o Word nem os plugins do Zotero e do Mendeley: os exemplos são refeitos à mão,
// no formato que eles gravam (o guia está em testes/docx/LEIA-ME.md). O XML fica neste arquivo, legível,
// e o .docx é o que os testes leem. Para gravar de novo: `npx tsx scripts/exemplos-do-word.ts`.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { strToU8, zipSync } from "fflate";

const PASTA = join(process.cwd(), "testes", "docx");

const NS =
  'xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" mc:Ignorable="w14"';
const CABECA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

/** Um PNG de 4 × 4 pixels (vermelho), para a figura. */
const PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4o6QERwzEcQDE4xEBYJBBnwAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
);

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------------------------------------------------------------------------
// Os pedaços do XML do Word

/** Um run de texto, com as marcas do Word. */
function r(texto: string, rPr = ""): string {
  return `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(texto)}</w:t></w:r>`;
}
const i = (t: string) => r(t, "<w:i/>");
const b = (t: string) => r(t, "<w:b/>");

/** Um parágrafo; `estilo` é o styleId (no Word em português: "Ttulo1", "Citao"…). */
function p(conteudo: string, estilo?: string, pPr = ""): string {
  const props = `${estilo ? `<w:pStyle w:val="${estilo}"/>` : ""}${pPr}`;
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${conteudo}</w:p>`;
}

/** O campo complexo do Word, com a instrução partida em pedaços de 255 letras, como o Word grava. */
function campo(instrucao: string, resultado: string): string {
  const pedacos = instrucao.match(/[\s\S]{1,255}/g) ?? [];
  return (
    `<w:r><w:fldChar w:fldCharType="begin"/></w:r>` +
    pedacos.map((t) => `<w:r><w:instrText xml:space="preserve">${esc(t)}</w:instrText></w:r>`).join("") +
    `<w:r><w:fldChar w:fldCharType="separate"/></w:r>${resultado}<w:r><w:fldChar w:fldCharType="end"/></w:r>`
  );
}
const comecoDoCampo = (instrucao: string) =>
  `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve">${esc(instrucao)}</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>`;
const fimDoCampo = `<w:r><w:fldChar w:fldCharType="end"/></w:r>`;

const nota = (id: number) => `<w:r><w:rPr><w:rStyle w:val="Refdenotaderodap"/></w:rPr><w:footnoteReference w:id="${id}"/></w:r>`;
const notaDeFim = (id: number) => `<w:r><w:rPr><w:rStyle w:val="Refdenotadefim"/></w:rPr><w:endnoteReference w:id="${id}"/></w:r>`;

function notas(tipo: "footnote" | "endnote", lista: Array<[number, string]>): string {
  const raiz = tipo === "footnote" ? "footnotes" : "endnotes";
  const ref = tipo === "footnote" ? "footnoteRef" : "endnoteRef";
  return (
    `${CABECA}<w:${raiz} ${NS}>` +
    `<w:${tipo} w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:${tipo}>` +
    `<w:${tipo} w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:${tipo}>` +
    lista.map(([id, conteudo]) => `<w:${tipo} w:id="${id}"><w:p><w:pPr><w:pStyle w:val="Textodenotaderodap"/></w:pPr><w:r><w:rPr><w:rStyle w:val="Refdenotaderodap"/></w:rPr><w:${ref}/></w:r>${conteudo}</w:p></w:${tipo}>`).join("") +
    `</w:${raiz}>`
  );
}

/** Os estilos do Word em português: o styleId traduzido e o nome em inglês (o do Word, em qualquer idioma). */
const ESTILOS = `${CABECA}<w:styles ${NS}>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Ttulo1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Ttulo2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Ttulo3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="2"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Ttulo6"><w:name w:val="heading 6"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="5"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Ttulo"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:sz w:val="56"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Citao"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:left="2268"/></w:pPr><w:rPr><w:i/></w:rPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="TtulodoCaptulo"><w:name w:val="Título do capítulo"/><w:basedOn w:val="Ttulo2"/><w:next w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="Seoprpria"><w:name w:val="Seção própria"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:caps/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Legenda"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:i/><w:sz w:val="18"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="PargrafodaLista"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:left="720"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Bibliografia"><w:name w:val="Bibliography"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Textodenotaderodap"><w:name w:val="footnote text"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Cabealho"><w:name w:val="header"/><w:basedOn w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Rodap"><w:name w:val="footer"/><w:basedOn w:val="Normal"/></w:style>
<w:style w:type="character" w:default="1" w:styleId="Fontepargpadro"><w:name w:val="Default Paragraph Font"/></w:style>
<w:style w:type="character" w:styleId="Forte"><w:name w:val="Strong"/><w:basedOn w:val="Fontepargpadro"/><w:qFormat/><w:rPr><w:b/><w:bCs/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Refdenotaderodap"><w:name w:val="footnote reference"/><w:basedOn w:val="Fontepargpadro"/><w:rPr><w:vertAlign w:val="superscript"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Refdenotadefim"><w:name w:val="endnote reference"/><w:basedOn w:val="Fontepargpadro"/><w:rPr><w:vertAlign w:val="superscript"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:basedOn w:val="Fontepargpadro"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="Tabelanormal"><w:name w:val="Normal Table"/></w:style>
</w:styles>`;

/** A numeração: a lista numerada (1., a.) e a com marcadores (• e o). */
const NUMERACAO = `${CABECA}<w:numbering ${NS}>
<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>
<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>
<w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="%2."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="1440" w:hanging="360"/></w:pPr></w:lvl>
</w:abstractNum>
<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>
<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>
<w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="o"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="1440" w:hanging="360"/></w:pPr></w:lvl>
</w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
<w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`;

const naLista = (numId: number, nivel: number) => `<w:numPr><w:ilvl w:val="${nivel}"/><w:numId w:val="${numId}"/></w:numPr>`;

/** Uma imagem no meio do parágrafo (DrawingML), com o texto alternativo. */
function imagem(rid: string, descricao: string, id: number): string {
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="1800000" cy="1800000"/><wp:docPr id="${id}" name="Imagem ${id}" descr="${esc(descricao)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="imagem${id}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1800000" cy="1800000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

const sectPr = (cabecalho?: string, rodape?: string) =>
  `<w:sectPr>${cabecalho ? `<w:headerReference w:type="default" r:id="${cabecalho}"/>` : ""}${rodape ? `<w:footerReference w:type="default" r:id="${rodape}"/>` : ""}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1701" w:right="1134" w:bottom="1134" w:left="1701" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>`;

// ---------------------------------------------------------------------------
// O pacote

interface Parte {
  nome: string;
  conteudo: string | Uint8Array;
  /** O tipo no [Content_Types].xml (as partes XML); as imagens vão pelo Default da extensão. */
  tipo?: string;
  /** O tipo da ligação a partir do document.xml, e o código dela. */
  ligacao?: { id: string; tipo: string };
}

function pacote(documento: string, partes: Parte[], extras: Array<{ id: string; tipo: string; alvo: string; externa?: true }> = [], titulo?: string): Uint8Array {
  const todas: Parte[] = [
    { nome: "word/document.xml", conteudo: documento, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml" },
    { nome: "word/styles.xml", conteudo: ESTILOS, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml", ligacao: { id: "rIdEstilos", tipo: "styles" } },
    ...partes,
  ];
  const sobre = todas.filter((x) => x.tipo).map((x) => `<Override PartName="/${x.nome}" ContentType="${x.tipo}"/>`);
  const core = titulo
    ? `${CABECA}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(titulo)}</dc:title></cp:coreProperties>`
    : null;
  const arquivos: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(
      `${CABECA}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${sobre.join("")}${core ? `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>` : ""}</Types>`,
    ),
    "_rels/.rels": strToU8(
      `${CABECA}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/>${core ? `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` : ""}</Relationships>`,
    ),
    "word/_rels/document.xml.rels": strToU8(
      `${CABECA}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${todas
        .filter((x) => x.ligacao)
        .map((x) => `<Relationship Id="${x.ligacao!.id}" Type="${REL}/${x.ligacao!.tipo}" Target="${x.nome.replace(/^word\//, "")}"/>`)
        .join("")}${extras.map((e) => `<Relationship Id="${e.id}" Type="${REL}/${e.tipo}" Target="${esc(e.alvo)}"${e.externa ? ' TargetMode="External"' : ""}/>`).join("")}</Relationships>`,
    ),
  };
  if (core) arquivos["docProps/core.xml"] = strToU8(core);
  for (const x of todas) arquivos[x.nome] = typeof x.conteudo === "string" ? strToU8(x.conteudo) : x.conteudo;
  return zipSync(arquivos);
}

const documento = (corpo: string, sect = sectPr()) => `${CABECA}<w:document ${NS}><w:body>${corpo}${sect}</w:body></w:document>`;
const parteDeNotas = (conteudo: string): Parte => ({ nome: "word/footnotes.xml", conteudo, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml", ligacao: { id: "rIdNotas", tipo: "footnotes" } });
const parteDeNotasDeFim = (conteudo: string): Parte => ({ nome: "word/endnotes.xml", conteudo, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.endnotes+xml", ligacao: { id: "rIdNotasDeFim", tipo: "endnotes" } });
const parteDaNumeracao: Parte = { nome: "word/numbering.xml", conteudo: NUMERACAO, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml", ligacao: { id: "rIdNumeracao", tipo: "numbering" } };

// ---------------------------------------------------------------------------
// As obras, como o Zotero e o Mendeley as guardam (o CSL-JSON de cada citação)

const SILVA = {
  id: 101,
  type: "book",
  title: "Atenção primária à saúde: organização e cuidado",
  publisher: "Editora Fiocruz",
  "publisher-place": "Rio de Janeiro",
  ISBN: "978-85-7541-000-1",
  author: [{ family: "Silva", given: "Maria Aparecida" }],
  issued: { "date-parts": [["2020"]] },
};
const SOUZA = {
  id: 102,
  type: "article-journal",
  title: "Adesão ao tratamento da hipertensão na atenção básica",
  "container-title": "Revista de Saúde Coletiva",
  volume: "12",
  issue: "3",
  page: "45-60",
  DOI: "10.1590/rsc.2019.0102",
  author: [
    { family: "Souza", given: "João Pedro" },
    { family: "Lima", given: "Ana" },
  ],
  issued: { "date-parts": [["2019", 5]] },
};
const COSTA = {
  id: "ITEM-1",
  type: "article-journal",
  title: "Grupos de educação em saúde e o controle da pressão",
  "container-title": "Cadernos de Saúde Pública",
  volume: "37",
  page: "e00123421",
  DOI: "10.1590/0102-311X00123421",
  author: [{ family: "Costa", given: "Beatriz", "dropping-particle": "", "non-dropping-particle": "", "parse-names": false, suffix: "" }],
  issued: { "date-parts": [["2021"]] },
};
const ROCHA = {
  id: "ITEM-2",
  type: "book",
  title: "O cuidado da pessoa com hipertensão",
  publisher: "Hucitec",
  "publisher-place": "São Paulo",
  author: [{ family: "Rocha", given: "Bruno" }],
  issued: { "date-parts": [["2018"]] },
};

const ESQUEMA = "https://github.com/citation-style-language/schema/raw/master/csl-citation.json";
const uriDoZotero = (chave: string) => `http://zotero.org/users/local/k3Jd9sQa/items/${chave}`;

function citacaoDoZotero(id: string, texto: string, itens: Array<Record<string, unknown>>, nota = 0): string {
  const json = { citationID: id, properties: { formattedCitation: texto, plainCitation: texto, noteIndex: nota }, citationItems: itens, schema: ESQUEMA };
  return campo(` ADDIN ZOTERO_ITEM CSL_CITATION ${JSON.stringify(json)} `, r(texto));
}

// ---------------------------------------------------------------------------
// zotero.docx

function zotero(): Uint8Array {
  const silva = { id: 101, uris: [uriDoZotero("ABCD1234")], itemData: SILVA };
  const souza = { id: 102, uris: [uriDoZotero("EFGH5678")], itemData: SOUZA };
  const corpo = [
    p(r("Introdução"), "Ttulo1"),
    p(r("A atenção primária organiza o cuidado da pessoa com hipertensão ") + citacaoDoZotero("a1x9", "(Silva, 2020, p. 15)", [{ ...silva, locator: "15", label: "page" }]) + r(".")),
    p(r("Outros estudos mostram o mesmo ") + citacaoDoZotero("b2y8", "(Souza; Lima, 2019; cf. Silva, 2020, cap. 3)", [souza, { ...silva, locator: "3", label: "chapter", prefix: "cf." }]) + r(".")),
    p(r("Segundo Souza e Lima ") + citacaoDoZotero("c3z7", "(2019)", [{ ...souza, "suppress-author": true }]) + r(", a adesão melhora com o vínculo.") + nota(1)),
    p(r("Uma citação estragada fica como texto ") + campo(" ADDIN ZOTERO_ITEM CSL_CITATION {\"citationID\":\"quebrada\",\"citationItems\":[{\"id\":1", r("(Pereira, 2017)")) + r(".")),
    p(r("Referências"), "Ttulo1"),
    p(comecoDoCampo(' ADDIN ZOTERO_BIBL {"uncited":[],"omitted":[],"custom":[]} CSL_BIBLIOGRAPHY ') + r("SILVA, M. A. Atenção primária à saúde: organização e cuidado. Rio de Janeiro: Editora Fiocruz, 2020."), "Bibliografia"),
    p(r("SOUZA, J. P.; LIMA, A. Adesão ao tratamento da hipertensão na atenção básica. Revista de Saúde Coletiva, v. 12, n. 3, p. 45-60, 2019.") + fimDoCampo, "Bibliografia"),
  ].join("");
  const notasDeRodape = notas("footnote", [[1, r(" ") + citacaoDoZotero("d4w6", "Silva, 2020, p. 20.", [{ ...silva, locator: "20", label: "page" }], 1)]]);
  return pacote(documento(corpo), [parteDeNotas(notasDeRodape)]);
}

// ---------------------------------------------------------------------------
// mendeley.docx: o Mendeley Desktop (o campo) e o Mendeley Cite (o controle de conteúdo)

function citacaoDoMendeleyDesktop(texto: string, itens: Array<Record<string, unknown>>): string {
  const json = { citationItems: itens, mendeley: { formattedCitation: texto, plainTextFormattedCitation: texto, previouslyFormattedCitation: texto }, properties: { noteIndex: 0 }, schema: ESQUEMA };
  return campo(`ADDIN CSL_CITATION ${JSON.stringify(json)}`, r(texto));
}

function citacaoDoMendeleyCite(texto: string, itens: Array<Record<string, unknown>>): string {
  const json = {
    citationID: "MENDELEY_CITATION_6f1c2d3e-0000-4a5b-9c8d-111111111111",
    properties: { noteIndex: 0 },
    isEdited: false,
    manualOverride: { isManuallyOverridden: false, citeprocText: texto, manualOverrideText: "" },
    citationTag: "MENDELEY_CITATION_v3_",
    citationItems: itens,
  };
  const etiqueta = `MENDELEY_CITATION_v3_${Buffer.from(JSON.stringify(json), "utf8").toString("base64")}`;
  return `<w:sdt><w:sdtPr><w:rPr><w:color w:val="000000"/></w:rPr><w:tag w:val="${etiqueta}"/><w:id w:val="-1234567"/></w:sdtPr><w:sdtContent>${r(texto)}</w:sdtContent></w:sdt>`;
}

function mendeley(): Uint8Array {
  const costa = { id: "ITEM-1", itemData: COSTA, uris: ["http://www.mendeley.com/documents/?uuid=1a2b3c4d-0000-4e5f-8a9b-222222222222"], isTemporary: false };
  const rocha = { id: "ITEM-2", itemData: ROCHA, uris: ["http://www.mendeley.com/documents/?uuid=5e6f7a8b-0000-4c1d-9e2f-333333333333"], isTemporary: false, locator: "42", label: "page" };
  // O Mendeley Cite guarda o id da obra (sem as uris) e o mesmo DOI: a obra é a mesma do Desktop.
  const costaDoCite = { id: "b7c8d9e0-0000-4f1a-8b2c-444444444444", itemData: { ...COSTA, id: "b7c8d9e0-0000-4f1a-8b2c-444444444444" }, isTemporary: false };
  const corpo = [
    p(r("Resultados"), "Ttulo1"),
    p(r("Os grupos de educação em saúde ajudam no controle da pressão ") + citacaoDoMendeleyDesktop("(Costa, 2021; Rocha, 2018, p. 42)", [costa, rocha]) + r(".")),
    p(r("O mesmo resultado aparece na citação feita pelo Mendeley Cite ") + citacaoDoMendeleyCite("(Costa, 2021)", [costaDoCite]) + r(".")),
    p(r("Referências"), "Ttulo1"),
    p(comecoDoCampo("ADDIN Mendeley Bibliography CSL_BIBLIOGRAPHY ") + r("COSTA, B. Grupos de educação em saúde e o controle da pressão. Cadernos de Saúde Pública, v. 37, 2021."), "Bibliografia"),
    p(r("ROCHA, B. O cuidado da pessoa com hipertensão. São Paulo: Hucitec, 2018.") + fimDoCampo, "Bibliografia"),
    `<w:sdt><w:sdtPr><w:tag w:val="MENDELEY_BIBLIOGRAPHY"/><w:id w:val="-7654321"/></w:sdtPr><w:sdtContent>${p(r("COSTA, B. Grupos de educação em saúde e o controle da pressão. 2021."), "Bibliografia")}</w:sdtContent></w:sdt>`,
  ].join("");
  return pacote(documento(corpo), []);
}

// ---------------------------------------------------------------------------
// revisoes-e-comentarios.docx: o controle de alterações, os comentários, a caixa de texto e o cabeçalho

function revisoesEComentarios(): Uint8Array {
  const ins = (t: string) => `<w:ins w:id="10" w:author="Orientadora" w:date="2026-12-01T10:00:00Z">${r(t)}</w:ins>`;
  const del = (t: string) => `<w:del w:id="11" w:author="Orientadora" w:date="2026-12-01T10:00:00Z"><w:r><w:delText xml:space="preserve">${esc(t)}</w:delText></w:r></w:del>`;
  const caixa = `<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing><wp:anchor distT="0" distB="0" distL="114300" distR="114300" simplePos="0" relativeHeight="1" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="2000000" cy="600000"/><wp:wrapSquare wrapText="bothSides"/><wp:docPr id="20" name="Caixa de Texto 20"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2000000" cy="600000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></wps:spPr><wps:txbx><w:txbxContent>${p(r("Destaque: o vínculo vem antes do remédio."))}</w:txbxContent></wps:txbx><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice><mc:Fallback><w:pict><v:shape id="Caixa20" style="width:157pt;height:47pt" type="#_x0000_t202"><v:textbox><w:txbxContent>${p(r("Destaque: o vínculo vem antes do remédio."))}</w:txbxContent></v:textbox></v:shape></w:pict></mc:Fallback></mc:AlternateContent></w:r>`;
  const corpo = [
    p(r("Discussão"), "Ttulo1"),
    p(r("A equipe ") + ins("de saúde ") + r("acompanha ") + del("muito ") + r("de perto as pessoas com hipertensão.")),
    p(`<w:commentRangeStart w:id="0"/>${r("Esta frase precisa de uma fonte.")}<w:commentRangeEnd w:id="0"/><w:r><w:commentReference w:id="0"/></w:r>` + r(" O texto continua depois do comentário.")),
    p(r("O cuidado continua em casa.") + caixa),
    p(`<w:moveTo w:id="12" w:author="Orientadora" w:date="2026-12-01T10:00:00Z">${r("Esta frase foi movida para cá.")}</w:moveTo>`),
    p(`<w:moveFrom w:id="13" w:author="Orientadora" w:date="2026-12-01T10:00:00Z">${r("Esta frase foi movida para cá.")}</w:moveFrom>` + r("E o parágrafo termina aqui.")),
  ].join("");
  const comentarios = `${CABECA}<w:comments ${NS}><w:comment w:id="0" w:author="Orientadora" w:date="2026-12-01T10:00:00Z" w:initials="OR">${p(`<w:r><w:annotationRef/></w:r>${r("Qual é a fonte desse dado?")}`)}</w:comment></w:comments>`;
  const cabecalho = `${CABECA}<w:hdr ${NS}>${p(r("Universidade de Teste — Curso de Enfermagem"), "Cabealho")}</w:hdr>`;
  const rodape = `${CABECA}<w:ftr ${NS}>${p(campo(" PAGE ", r("1")), "Rodap")}</w:ftr>`;
  return pacote(documento(corpo, sectPr("rIdCabecalho", "rIdRodape")), [
    { nome: "word/comments.xml", conteudo: comentarios, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml", ligacao: { id: "rIdComentarios", tipo: "comments" } },
    { nome: "word/header1.xml", conteudo: cabecalho, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml", ligacao: { id: "rIdCabecalho", tipo: "header" } },
    { nome: "word/footer1.xml", conteudo: rodape, tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml", ligacao: { id: "rIdRodape", tipo: "footer" } },
  ]);
}

// ---------------------------------------------------------------------------
// estrutura.docx: os estilos do Word em português, as listas, a tabela, a figura e o que não tem lugar

function estrutura(): Uint8Array {
  const celula = (conteudo: string, tcPr = "") => `<w:tc><w:tcPr><w:tcW w:w="3000" w:type="dxa"/>${tcPr}</w:tcPr>${conteudo}</w:tc>`;
  const tabela =
    `<w:tbl><w:tblPr><w:tblStyle w:val="Tabelanormal"/><w:tblW w:w="9000" w:type="dxa"/></w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="3000"/><w:gridCol w:w="3000"/></w:tblGrid>` +
    `<w:tr><w:trPr><w:tblHeader/></w:trPr>${celula(p(r("Grupo")), '<w:vMerge w:val="restart"/>')}${celula(p(r("Resultado")), '<w:gridSpan w:val="2"/>')}</w:tr>` +
    `<w:tr><w:trPr><w:tblHeader/></w:trPr>${celula(p(""), "<w:vMerge/>")}${celula(p(r("Antes")))}${celula(p(r("Depois")))}</w:tr>` +
    `<w:tr>${celula(p(i("Visita")))}${celula(p(r("140")))}${celula(p(r("128")) + p(r("(média)")))}</w:tr>` +
    `</w:tbl>`;
  const equacao = `<m:oMath><m:r><m:t>a</m:t></m:r><m:r><m:t>=</m:t></m:r><m:r><m:t>b+c</m:t></m:r></m:oMath>`;
  const corpo = [
    p(r("Um trabalho de teste"), "Ttulo"),
    p(r("Introdução"), "Ttulo1"),
    p(r("Texto com ") + i("itálico") + r(", ") + b("negrito") + r(", ") + r("forte", '<w:rStyle w:val="Forte"/>') + r(", H") + r("2", '<w:vertAlign w:val="subscript"/>') + r("O e x") + r("2", '<w:vertAlign w:val="superscript"/>') + r(".") + nota(1)),
    p(""),
    p(r("O método"), "TtulodoCaptulo"),
    p(r("Uma seção pelo nível"), "Seoprpria"),
    p(r("Primeiro item"), "PargrafodaLista", naLista(1, 0)),
    p(r("Segundo item"), "PargrafodaLista", naLista(1, 0)),
    p(r("Subitem a"), "PargrafodaLista", naLista(1, 1)),
    p(r("Subitem b"), "PargrafodaLista", naLista(1, 1)),
    p(r("Terceiro item"), "PargrafodaLista", naLista(1, 0)),
    p(r("Um marcador"), "PargrafodaLista", naLista(2, 0)),
    p(r("Outro marcador"), "PargrafodaLista", naLista(2, 0)),
    p(r("O primeiro parágrafo da citação longa.") + `<w:r><w:br/></w:r>` + r("A linha depois da quebra."), "Citao"),
    p(r("O segundo parágrafo da citação longa."), "Citao"),
    p(r("Um parágrafo com nota de fim.") + notaDeFim(1)),
    p(r("Tabela 1 – Pressão antes e depois"), "Legenda"),
    tabela,
    p(imagem("rIdImagem", "Gráfico de barras", 1), undefined, '<w:jc w:val="center"/>'),
    p(r("Figura 1: Uma imagem de teste"), "Legenda"),
    p(r("Veja ") + `<w:hyperlink r:id="rIdLink" w:history="1">${r("o site do projeto", '<w:rStyle w:val="Hyperlink"/>')}</w:hyperlink>` + r(" e ") + `<w:hyperlink r:id="rIdLink2">${r("https://exemplo.org/outro", '<w:rStyle w:val="Hyperlink"/>')}</w:hyperlink>` + r(".")),
    p(r("A conta ") + equacao + r(" fecha.")),
    p(r("Nível escrito no parágrafo"), undefined, '<w:outlineLvl w:val="1"/>'),
    p(r("Um título de nível 6"), "Ttulo6"),
    p(r("Fim.")),
  ].join("");
  return pacote(
    documento(corpo),
    [
      parteDaNumeracao,
      parteDeNotas(notas("footnote", [[1, r(" Uma nota de rodapé com ") + i("itálico") + r(".")]])),
      parteDeNotasDeFim(notas("endnote", [[1, r(" Uma nota de fim.")]])),
      { nome: "word/media/image1.png", conteudo: PNG, ligacao: { id: "rIdImagem", tipo: "image" } },
    ],
    [
      { id: "rIdLink", tipo: "hyperlink", alvo: "https://exemplo.org/projeto", externa: true },
      { id: "rIdLink2", tipo: "hyperlink", alvo: "https://exemplo.org/outro", externa: true },
    ],
    "Título nas propriedades",
  );
}

mkdirSync(PASTA, { recursive: true });
for (const [nome, bytes] of Object.entries({ "zotero.docx": zotero(), "mendeley.docx": mendeley(), "revisoes-e-comentarios.docx": revisoesEComentarios(), "estrutura.docx": estrutura() })) {
  writeFileSync(join(PASTA, nome), bytes);
  console.log(`gravado: testes/docx/${nome} (${bytes.length} bytes)`);
}
