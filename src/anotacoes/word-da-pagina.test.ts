// A página de anotações em Word (R15f): os estilos do próprio Word, o marca-texto, as tarefas e um XML que ele abre sem reparar.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import type { BlocoDaAnotacao, NomeDaObra, PaginaDeAnotacoes } from "./modelo";
import { paginaEmWord } from "./word-da-pagina";

const silva: NomeDaObra = { autores: "Silva", ano: "2019", titulo: "Ética & cuidado" };
const outra: NomeDaObra = { autores: "Costa", ano: "2005", titulo: "Outra obra" };
const pagina = (blocos: unknown[]): PaginaDeAnotacoes => ({ codigo: "p1", dono: { tipo: "obra", obra: { codigo: "o1", nome: silva } }, criadaEm: "", mudadaEm: "", blocos: blocos.map((b, i) => ({ codigo: `a${i}`, ...(b as object) })) as BlocoDaAnotacao[] });
const nomes = { titulo: silva.titulo, referencia: [{ texto: "SILVA, Ana. " }, { texto: "Ética & cuidado", marcas: ["negrito" as const] }, { texto: ". 2019." }], daPagina: silva, nomeDaObra: () => outra };

async function abrir(blocos: unknown[]) {
  const arquivos = unzipSync(await paginaEmWord(pagina(blocos), nomes));
  const documento = strFromU8(arquivos["word/document.xml"]);
  const paragrafos = [...documento.matchAll(/<w:p>[\s\S]*?<\/w:p>/g)].map(([xml]) => ({
    xml,
    estilo: /<w:pStyle w:val="([^"]+)"/.exec(xml)?.[1] ?? "",
    texto: [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|(<w:br\/>)|(<w:tab\/>)/g)].map((m) => (m[2] ? "\n" : m[3] ? "\t" : m[1])).join(""),
  }));
  return { arquivos, documento, paragrafos };
}

describe("a página de anotações em Word", () => {
  it("o título, a referência, os trechos com a página e o comentário embaixo", async () => {
    const { paragrafos } = await abrir([
      { tipo: "titulo", texto: [{ texto: "Capítulo 1" }] },
      { tipo: "citacao", trecho: [{ texto: "A escuta cuida.\nE acolhe." }], localizador: { tipo: "pagina", valor: "31" }, comentario: [{ texto: "Ligar com o capítulo 2." }] },
      { tipo: "citacao", trecho: [{ texto: "De outra." }], obra: { codigo: "o2", nome: outra } },
      { tipo: "texto", texto: [] },
      { tipo: "subtitulo", texto: [{ texto: "Método" }] },
    ]);
    expect(paragrafos.map((p) => [p.estilo, p.texto])).toEqual([
      ["Title", "Ética &amp; cuidado"],
      ["", "SILVA, Ana. Ética &amp; cuidado. 2019."],
      ["Heading1", "Capítulo 1"],
      ["Quote", "A escuta cuida.\nE acolhe. (p. 31)"],
      ["", "Comentário: Ligar com o capítulo 2."],
      ["Quote", "De outra. (Costa, 2005, Outra obra)"],
      ["Heading2", "Método"],
    ]);
  });

  it("as listas do Word (cada numerada começa do 1), as tarefas, as marcas e as três cores", async () => {
    const { paragrafos, documento, arquivos } = await abrir([
      { tipo: "item", texto: [{ texto: "um", marcas: ["italico", "riscado"] }] },
      { tipo: "item-numerado", texto: [{ texto: "a" }] },
      { tipo: "item-numerado", texto: [{ texto: "b" }] },
      { tipo: "divisoria" },
      { tipo: "item-numerado", texto: [{ texto: "c", marcas: ["sublinhado"] }] },
      { tipo: "tarefa", feita: true, texto: [{ texto: "ler" }] },
      { tipo: "tarefa", feita: false, texto: [{ texto: "reler" }] },
      { tipo: "texto", texto: [{ texto: "x", marcaTexto: "mel" }, { texto: "y", marcaTexto: "verde" }, { texto: "z", marcaTexto: "rosa" }] },
    ]);
    const blocos = paragrafos.slice(2);
    expect(blocos.map((p) => p.estilo)).toEqual(["ListBullet", "ListNumber", "ListNumber", "", "ListNumber", "", "", ""]);
    const numero = (i: number) => /<w:numId w:val="(\d+)"/.exec(blocos[i].xml)?.[1];
    expect(numero(1)).toBe(numero(2));
    expect(numero(4)).not.toBe(numero(1));
    expect(strFromU8(arquivos["word/numbering.xml"])).toContain("w:startOverride");
    expect(blocos[0].xml).toMatch(/<w:i\/>[\s\S]*<w:strike\/>/);
    expect(blocos[3].xml).toContain("<w:pBdr>");
    expect(blocos.slice(5, 7).map((p) => /<w14:checked w14:val="(\w+)"/.exec(p.xml)?.[1])).toEqual(["1", "0"]);
    expect([...documento.matchAll(/<w:highlight w:val="(\w+)"/g)].map((m) => m[1])).toEqual(["yellow", "green", "magenta"]);
    expect(documento).toContain("xmlns:w14=");
  });

  it("abre sem reparar: todo estilo e toda lista existem, e nenhum caractere que o XML não aceita", async () => {
    const { arquivos, documento, paragrafos } = await abrir([
      { tipo: "texto", texto: [{ texto: "a\u000Bb\u0001c￾d <x> & y" }] },
      { tipo: "citacao", trecho: [], comentario: [{ texto: "só o comentário\u0002" }] },
      { tipo: "item", texto: [{ texto: "x" }] },
      { tipo: "item-numerado", texto: [{ texto: "x" }] },
    ]);
    for (const [nome, bytes] of Object.entries(arquivos)) if (/\.(xml|rels)$/.test(nome)) expect(strFromU8(bytes), nome).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/);
    const estilos = strFromU8(arquivos["word/styles.xml"]);
    for (const p of paragrafos) if (p.estilo) expect(estilos.split(`w:styleId="${p.estilo}"`), p.estilo).toHaveLength(2);
    const listas = strFromU8(arquivos["word/numbering.xml"]);
    for (const [, n] of `${documento}${estilos}`.matchAll(/<w:numId w:val="(\d+)"/g)) expect(listas).toContain(`<w:num w:numId="${n}"`);
    expect(paragrafos[2].texto).toContain("&lt;x&gt; &amp; y");
  });
});
