// R27o-3 (itens 29 e 30): o cabeçalho de duas linhas se repete no PDF e no Word, e o destaque dele é o do modelo.
// A tela tem o teste dela (editor/cabecalho-na-tela.test.ts).

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { lerPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Documento, type Excecoes, type Tabela } from "../documento/modelo";
import { documentoParaWordComLista } from "../word/com-lista";

const c = (texto: string) => (texto ? [{ texto }] : []);
/** "Grupo" e "Notas" em cima, "Antes" e "Depois" embaixo; e um corpo que passa de uma página. */
const tabela = (excecoes?: Excecoes): Tabela => ({
  tipo: "tabela",
  titulo: c("Notas"),
  fonte: [],
  cabecalho: 2,
  linhas: [[c("Grupo"), c("Notas"), c("")], [c(""), c("Antes"), c("Depois")], ...Array.from({ length: 60 }, (_, i) => [c(`g${i}`), c("7"), c("8")])],
  juncoes: [
    { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
  ],
  ...(excecoes ? { excecoes } : {}),
});
const doc = (t: Tabela): Documento => {
  const vazio = documentoVazio();
  return { ...vazio, dados: { ...vazio.dados, tipo: "tcc", titulo: "T" }, blocos: [t] };
};
const NEGRITO = { "Ilustrações › Tabela › destaque do cabeçalho": "negrito" };
const abnt = (regras: Record<string, string> = {}) => carregarNorma("abnt.txt", regras).modelo;

describe("nas saídas", () => {
  const typst = (t: Tabela, modelo = abnt()) => documentoParaTypstComLista(doc(t), modelo, { titulo: "T" });
  const pdf = async (t: Tabela, modelo = abnt()) => (await lerPdf({ doc: doc(t), modelo, typst: typst(t, modelo) })).map((p) => p.pedacos.map((x) => x.texto).join(" "));

  it("no PDF, as duas linhas do cabeçalho se repetem em cada página, e o negrito é o do modelo", async () => {
    for (const modelo of [abnt(), abnt(NEGRITO)]) {
      const paginas = await pdf(tabela(), modelo);
      expect(paginas.length).toBeGreaterThan(1);
      for (const p of paginas) for (const t of ["Grupo", "Notas", "Antes", "Depois"]) expect(p).toContain(t);
    }
    for (const t of ["Grupo", "Notas", "Antes", "Depois"]) {
      expect(typst(tabela()), t).not.toContain(`#strong[${t}]`);
      expect(typst(tabela(), abnt(NEGRITO)), t).toContain(`#strong[${t}]`);
      expect(typst(tabela({ "destaque do cabeçalho": "negrito" })), t).toContain(`#strong[${t}]`);
    }
    expect(typst(tabela(), abnt(NEGRITO))).not.toContain("#strong[g3]");
  });

  it("no Word, as duas linhas são de cabeçalho, e o negrito é o do modelo", async () => {
    const xml = async (t: Tabela, modelo = abnt()) => strFromU8(unzipSync(await documentoParaWordComLista(doc(t), modelo, {}))["word/document.xml"]);
    const celula = (x: string, texto: string) => x.match(new RegExp(`<w:r>(?:(?!</w:r>)[\\s\\S])*>${texto}</w:t></w:r>`))![0];
    const comum = await xml(tabela());
    // A linha do título, que se repete, e as duas do cabeçalho.
    expect(comum.match(/<w:tblHeader\/>/g)).toHaveLength(3);
    expect(celula(comum, "Antes")).not.toContain("<w:b/>");
    const negrito = await xml(tabela(), abnt(NEGRITO));
    for (const t of ["Grupo", "Notas", "Antes", "Depois"]) expect(celula(negrito.slice(negrito.indexOf("Grupo") - 400), t)).toContain("<w:b/>");
    expect(celula(negrito, "g3")).not.toContain("<w:b/>");
  });
});
