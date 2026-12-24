// @vitest-environment jsdom
// "A partir de um arquivo…" (R2d-2, M-6): o que o arquivo declara vira o título e o autor do trabalho novo, e a conferência não
// conta a mesma citação estragada em duas linhas.

import { strToU8, unzipSync, zipSync } from "fflate";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { abrirArquivo } from "./abrir";
import { lerDocx } from "./docx";
import { lerOdt } from "./odt";

const bytes = (caminho: string) => new Uint8Array(readFileSync(`${process.cwd()}/testes/${caminho}`));

/** Um .docx de exemplo com as propriedades que a gente escolhe (o pacote ganha um docProps/core.xml). */
function docxComPropriedades(propriedades: { titulo?: string; autor?: string }): Uint8Array {
  const zip = unzipSync(bytes("docx/zotero.docx"));
  const campos = [propriedades.titulo ? `<dc:title>${propriedades.titulo}</dc:title>` : "", propriedades.autor ? `<dc:creator>${propriedades.autor}</dc:creator>` : ""].join("");
  zip["docProps/core.xml"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">${campos}</cp:coreProperties>`,
  );
  return zipSync(zip);
}

/** Um .odt de exemplo com o meta.xml trocado (o título e o autor das propriedades). */
function odtComPropriedades(propriedades: { titulo?: string; autor?: string; criador?: string }): Uint8Array {
  const zip = unzipSync(bytes("odt/estrutura.odt"));
  const campos = [
    propriedades.titulo ? `<dc:title>${propriedades.titulo}</dc:title>` : "",
    propriedades.autor ? `<dc:creator>${propriedades.autor}</dc:creator>` : "",
    propriedades.criador ? `<meta:initial-creator>${propriedades.criador}</meta:initial-creator>` : "",
  ].join("");
  zip["meta.xml"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><office:meta>${campos}</office:meta></office:document-meta>`,
  );
  return zipSync(zip);
}

describe("o título do trabalho que vem de um .docx ou .odt", () => {
  it("vem do título das propriedades do documento, e não do nome do arquivo", async () => {
    const aberto = await abrirArquivo("zotero.docx", docxComPropriedades({ titulo: "A atenção primária e a hipertensão" }));
    expect("erro" in aberto).toBe(false);
    if (!("erro" in aberto)) expect(aberto.titulo).toBe("A atenção primária e a hipertensão");
  });
  it("sem título nas propriedades nem no texto, o nome do arquivo (é o caso do zotero.docx de exemplo)", async () => {
    expect(lerDocx(bytes("docx/zotero.docx")).titulo).toBeUndefined();
    const aberto = await abrirArquivo("zotero.docx", bytes("docx/zotero.docx"));
    if (!("erro" in aberto)) expect(aberto.titulo).toBe("zotero");
  });
  it("o .odt: o título do texto (o estilo Título) vale; é o que o estrutura.odt de exemplo traz", async () => {
    const aberto = await abrirArquivo("meu texto.odt", odtComPropriedades({ titulo: "Um título das propriedades" }));
    if (!("erro" in aberto)) expect(aberto.titulo).toBe("Um trabalho de teste");
  });
});

describe("o autor do trabalho que vem de um .docx ou .odt", () => {
  it("o .docx traz o autor das propriedades (dc:creator)", () => {
    expect(lerDocx(docxComPropriedades({ autor: "Maria Silva" })).autores).toEqual(["Maria Silva"]);
  });
  it("o .docx sem autor nas propriedades não traz nenhum", () => {
    expect(lerDocx(bytes("docx/zotero.docx")).autores).toBeUndefined();
    expect(lerDocx(docxComPropriedades({ autor: "   " })).autores).toBeUndefined();
  });
  it("o .odt traz o autor das propriedades (dc:creator, ou o criador inicial se não houver)", () => {
    expect(lerOdt(odtComPropriedades({ autor: "João Souza" })).autores).toEqual(["João Souza"]);
    expect(lerOdt(odtComPropriedades({ criador: "Ana Lima" })).autores).toEqual(["Ana Lima"]);
  });
  it("dois autores nas propriedades, separados por ponto e vírgula, viram dois, no .docx e no .odt; a vírgula não separa (R18a)", () => {
    expect(lerDocx(docxComPropriedades({ autor: "Maria Silva; João Souza" })).autores).toEqual(["Maria Silva", "João Souza"]);
    expect(lerDocx(docxComPropriedades({ autor: "Silva, Maria;Souza, João; " })).autores).toEqual(["Silva, Maria", "Souza, João"]);
    expect(lerOdt(odtComPropriedades({ autor: "Maria Silva; João Souza" })).autores).toEqual(["Maria Silva", "João Souza"]);
    expect(lerDocx(docxComPropriedades({ autor: " ; " })).autores).toBeUndefined();
  });
  it("chega aos dados do trabalho novo (o passo 2 do assistente já vem com o autor)", async () => {
    const aberto = await abrirArquivo("zotero.docx", docxComPropriedades({ autor: "Maria Silva" }));
    if ("erro" in aberto) throw new Error(aberto.erro);
    expect(aberto.trazido.dados?.autores).toEqual(["Maria Silva"]);
  });
  it("o que o texto diz (“Autora: …”) vale mais que as propriedades do arquivo", async () => {
    const zip = unzipSync(docxComPropriedades({ autor: "Quem criou o arquivo" }));
    const doc = new TextDecoder().decode(zip["word/document.xml"]!);
    zip["word/document.xml"] = strToU8(doc.replace("<w:body>", '<w:body><w:p><w:r><w:t>Autora: Maria do Texto</w:t></w:r></w:p>'));
    const aberto = await abrirArquivo("zotero.docx", zipSync(zip));
    if ("erro" in aberto) throw new Error(aberto.erro);
    expect(aberto.trazido.dados?.autores).toEqual(["Maria do Texto"]);
  });
});

describe("o resumo da conferência de um arquivo", () => {
  it("a mesma citação estragada não aparece em duas linhas (a do plugin e a da citação escrita sem obra)", async () => {
    const aberto = await abrirArquivo("zotero.docx", bytes("docx/zotero.docx"));
    if ("erro" in aberto) throw new Error(aberto.erro);
    const linhas = aberto.trazido.conferencia.simples;
    const comAPereira = linhas.filter((l) => l.ocorrencias.some((o) => o.detalhe === "(Pereira, 2017)"));
    expect(comAPereira.map((l) => l.rotulo)).toEqual(["Citação do Zotero sem os dados da obra (ficou como texto)"]);
    expect(comAPereira[0]!.ocorrencias).toHaveLength(1);
  });
});
