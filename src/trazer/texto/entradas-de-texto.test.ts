// @vitest-environment jsdom
// Os arquivos de texto que viram trabalho novo (.docx e .odt), no que a revisão do motor (R0b) achou na R0c-9:
// o símbolo do Word (A-D13), o limite de tamanho (A-D19), o leitor de XML (A-S5, A-S6) e o tempo (A-S7).

import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { textoSimples } from "../../documento/modelo";
import { abrirArquivo } from "./abrir";
import { lerDocx } from "./docx";
import { lerOdt } from "./odt";
import { traduzir } from "./tradutor";
import { abrirZip } from "./zip-com-limite";

const NS_W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const RELS = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;

/** Um .docx mínimo, escrito à mão: o `documento` é o texto do word/document.xml inteiro. */
function docxComODocumento(documento: string, extras: Record<string, Uint8Array> = {}): Uint8Array {
  return zipSync(
    { "[Content_Types].xml": strToU8("<Types/>"), "_rels/.rels": strToU8(RELS), "word/document.xml": strToU8(documento), ...extras },
    { level: 1 },
  );
}
const corpo = (xml: string) => `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="${NS_W}" xmlns:r="${NS_R}"><w:body>${xml}</w:body></w:document>`;
const paragrafo = (runs: string) => `<w:p><w:r><w:t xml:space="preserve">${runs}</w:t></w:r></w:p>`;
const textos = async (bytes: Uint8Array) => {
  const lido = lerDocx(bytes);
  const t = await traduzir(lido.documento);
  return { textos: t.blocos.map((b) => ("trechos" in b ? textoSimples(b.trechos) : "")), conferencia: t.conferencia };
};

describe("o símbolo do Word (A-D13)", () => {
  const simbolo = (fonte: string, char: string) => `<w:p><w:r><w:t xml:space="preserve">o coeficiente </w:t></w:r><w:r><w:sym w:font="${fonte}" w:char="${char}"/></w:r><w:r><w:t xml:space="preserve"> foi</w:t></w:r></w:p>`;

  it("o α do Symbol (Inserir › Símbolo) entra como a letra", async () => {
    const t = await textos(docxComODocumento(corpo(simbolo("Symbol", "F061"))));
    expect(t.textos).toEqual(["o coeficiente α foi"]);
  });

  it("o Symbol em outras letras e sinais: π, Σ, ≤, ±, °, ∞", async () => {
    const t = await textos(docxComODocumento(corpo(["F070", "F053", "F0A3", "F0B1", "F0B0", "F0A5"].map((c) => simbolo("Symbol", c)).join(""))));
    expect(t.textos.map((x) => x.split(" ")[2])).toEqual(["π", "Σ", "≤", "±", "°", "∞"]);
  });

  it("o símbolo de uma fonte de texto, com o código do Unicode (° da Calibri) ou na faixa F0xx do Word", async () => {
    const t = await textos(docxComODocumento(corpo(simbolo("Calibri", "00B0") + simbolo("Times New Roman", "F0B0"))));
    expect(t.textos).toEqual(["o coeficiente ° foi", "o coeficiente ° foi"]);
  });

  it("o símbolo que o Apud não sabe converter não some sem aviso: a conferência diz qual era", async () => {
    const t = await textos(docxComODocumento(corpo(simbolo("Wingdings", "F04A"))));
    expect(t.textos).toEqual(["o coeficiente foi"]);
    const aviso = t.conferencia.naoVeio.find((l) => /Símbolo do Word/.test(l.rotulo));
    expect(aviso?.ocorrencias[0].detalhe).toContain("Wingdings");
  });
});

describe("o limite de tamanho do .docx e do .odt (A-D19)", () => {
  const MB = 1024 * 1024;

  it("o filtro é um só, o do pacote do Markdown: um arquivo grande demais fica de fora, e o total que estoura é recusado", () => {
    const zip = zipSync({ "a.txt": new Uint8Array(3000), "b.txt": new Uint8Array(3000), "c.txt": new Uint8Array(100) }, { level: 1 });
    const um = abrirZip(zip, { limiteDeUm: 2000 });
    expect(Object.keys(um.arquivos)).toEqual(["c.txt"]);
    expect(um.grandes.sort()).toEqual(["a.txt", "b.txt"]);
    const total = abrirZip(zip, { limiteTotal: 5000 });
    expect(total.estourou).toBe(true);
    expect(abrirZip(zip).estourou).toBe(false);
  });

  it("um .docx que ocupa mais de 400 MB depois de aberto é recusado antes de abrir (sem encher a memória)", async () => {
    const enorme = new Uint8Array(90 * MB);
    const bytes = zipSync(
      {
        "[Content_Types].xml": strToU8("<Types/>"),
        "_rels/.rels": strToU8(RELS),
        "word/document.xml": strToU8(corpo(paragrafo("Oi"))),
        ...Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`word/media/foto${i}.bin`, enorme])),
      },
      { level: 1 },
    );
    expect(bytes.length).toBeLessThan(10 * MB);
    expect(() => lerDocx(bytes)).toThrow(/grande demais/);
    const aberto = await abrirArquivo("pesado.docx", bytes);
    expect("erro" in aberto && aberto.erro).toMatch(/pesado\.docx.*grande demais/);
  });

  it("um arquivo de dentro com mais de 100 MB (uma imagem) fica de fora, e a conferência diz; o texto entra", async () => {
    const bytes = docxComODocumento(corpo(paragrafo("Oi")), { "word/media/video.bin": new Uint8Array(101 * MB) });
    const t = await textos(bytes);
    expect(t.textos).toEqual(["Oi"]);
    expect(t.conferencia.naoVeio.map((l) => l.rotulo)).toContain("Arquivos grandes demais do documento");
  });

  it("o mesmo no .odt: o conteúdo que estoura o total é recusado", () => {
    const enorme = new Uint8Array(90 * MB);
    const bytes = zipSync(
      {
        mimetype: strToU8("application/vnd.oasis.opendocument.text"),
        "content.xml": strToU8('<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text><text:p>Oi</text:p></office:text></office:body></office:document-content>'),
        ...Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`Pictures/foto${i}.bin`, enorme])),
      },
      { level: 1 },
    );
    expect(() => lerOdt(bytes)).toThrow(/grande demais/);
  });
});

describe("o leitor de XML do .docx (A-S5, A-S6)", () => {
  it("A-S6: um .docx de outro programa, com o namespace do Word sob outro prefixo, abre", async () => {
    const x = `<?xml version="1.0" encoding="UTF-8"?><x:document xmlns:x="${NS_W}"><x:body><x:p><x:r><x:t>Texto de outro programa</x:t></x:r></x:p></x:body></x:document>`;
    const t = await textos(docxComODocumento(x));
    expect(t.textos).toEqual(["Texto de outro programa"]);
  });

  it("A-S6: o namespace do Word como o padrão do arquivo (sem prefixo), com o estilo e o negrito", async () => {
    const x = `<?xml version="1.0" encoding="UTF-8"?><document xmlns="${NS_W}"><body><p><r><rPr><b/></rPr><t>Forte</t></r></p></body></document>`;
    const lido = lerDocx(docxComODocumento(x));
    const t = await traduzir(lido.documento);
    const b = t.blocos[0];
    expect("trechos" in b && b.trechos).toEqual([{ texto: "Forte", marcas: ["negrito"] }]);
  });

  it("A-S6: a figura ligada pelo prefixo das relações (r:embed) com outro prefixo", async () => {
    const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4o6QERwzEcQDE4xEBYJBBnwAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
    const x = `<?xml version="1.0" encoding="UTF-8"?><x:document xmlns:x="${NS_W}" xmlns:rel="${NS_R}" xmlns:dw="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:da="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:dp="http://schemas.openxmlformats.org/drawingml/2006/picture"><x:body><x:p><x:r><x:drawing><dw:inline><da:graphic><da:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><dp:pic><dp:blipFill><da:blip rel:embed="rId9"/></dp:blipFill></dp:pic></da:graphicData></da:graphic></dw:inline></x:drawing></x:r></x:p></x:body></x:document>`;
    const rels = `<?xml version="1.0"?><rel:Relationships xmlns:rel="http://schemas.openxmlformats.org/package/2006/relationships"><rel:Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/></rel:Relationships>`;
    const lido = lerDocx(docxComODocumento(x, { "word/_rels/document.xml.rels": strToU8(rels), "word/media/image1.png": png }));
    const t = await traduzir(lido.documento);
    expect(t.blocos.map((b) => b.tipo)).toEqual(["figura"]);
  });

  it("A-S5: um XML que define entidades (a “bomba de entidades”) é recusado, no .docx e no .odt, sem expandir", () => {
    const bomba = `<!DOCTYPE bomba [<!ENTITY a "lol"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;"><!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;">]>`;
    const x = `<?xml version="1.0" encoding="UTF-8"?>${bomba}<w:document xmlns:w="${NS_W}"><w:body><w:p><w:r><w:t>&c;</w:t></w:r></w:p></w:body></w:document>`;
    expect(() => lerDocx(docxComODocumento(x))).toThrow(/entidades/);
    const odt = zipSync({
      mimetype: strToU8("application/vnd.oasis.opendocument.text"),
      "content.xml": strToU8(`<?xml version="1.0"?>${bomba}<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text><text:p>&c;</text:p></office:text></office:body></office:document-content>`),
    });
    expect(() => lerOdt(odt)).toThrow(/entidades/);
  });
});
