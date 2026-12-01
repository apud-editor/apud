// Parte 4b-4: o catálogo de estilos do Zotero dentro do Apud. O gerador
// (scripts/catalogo-lib.ts) é testado com estilos de verdade (testes/estilos),
// e o catálogo que vai no programa (public/catalogo), pelas medidas que a tela precisa.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { montarCatalogo, type ArquivoDeEstilo } from "../../scripts/catalogo-lib";
import { CatalogoDoZotero, ehEstiloDeNotas, paraBusca, type FonteDoCatalogo, type IndiceDoCatalogo } from "./catalogo";

const raiz = join(import.meta.dirname, "..", "..");
const pastaDeEstilos = join(raiz, "testes", "estilos");
const ler = (sub: string, dependente: boolean): ArquivoDeEstilo[] =>
  readdirSync(join(pastaDeEstilos, sub))
    .filter((n) => n.endsWith(".csl"))
    .map((nome) => ({ nome, dependente, conteudo: readFileSync(join(pastaDeEstilos, sub, nome), "utf8") }));
const arquivos = [...ler("", false), ...ler("dependentes", true)];
const FONTE = { repositorio: "teste", commit: "0000", data: "2026-12-01" };

const comoFonte = (indice: IndiceDoCatalogo, pacote: Uint8Array): FonteDoCatalogo => ({
  indice: async () => JSON.stringify(indice),
  pacote: async () => pacote,
  descomprimir: async (b) => new Uint8Array(brotliDecompressSync(b)),
});

describe("o gerador do catálogo", () => {
  // Qualidade baixa: nos testes, a compactação não precisa ser a melhor.
  const { indice, pacote, semPai } = montarCatalogo(arquivos, FONTE, { qualidade: 4 });

  it("põe todos os estilos no índice, com os dados que a busca usa", () => {
    expect(indice.estilos).toHaveLength(arquivos.length);
    const apa = indice.estilos.find((e) => e.a === "apa")!;
    expect(apa.t).toMatch(/7th edition/);
    expect(typeof apa.c).toBe("string");
    expect(apa.f).toBe("author-date");
    expect(apa.p).toBeUndefined();
    const dependente = indice.estilos.find((e) => e.a === "revista-brasileira-de-ciencias-do-esporte")!;
    expect(dependente.p).toBeTruthy();
    expect(dependente.i?.length).toBeGreaterThan(0);
  });

  it("o texto de cada estilo volta byte a byte do pacote", async () => {
    const catalogo = await CatalogoDoZotero.abrir(comoFonte(indice, pacote));
    for (const a of arquivos) {
      const e = catalogo.porId(a.nome.replace(/\.csl$/, ""))!;
      expect(await catalogo.texto(e), a.nome).toBe(a.conteudo);
    }
  });

  it("avisa quando um dependente fica sem o pai", () => {
    expect(semPai).toEqual(expect.arrayContaining(indice.estilos.filter((e) => e.p && !indice.estilos.some((o) => o.a === e.p && !o.p)).map((e) => e.a)));
  });
});

describe("a busca", () => {
  const { indice, pacote } = montarCatalogo(arquivos, FONTE, { qualidade: 4 });
  const catalogo = new CatalogoDoZotero(indice, comoFonte(indice, pacote));

  it("sem acento, sem maiúsculas e com as palavras em qualquer ordem", () => {
    expect(paraBusca("Ciências  do Esporte!")).toBe("ciencias do esporte");
    const r = catalogo.buscar("esporte ciencias");
    expect(r.achados.map((x) => x.estilo.a)).toContain("revista-brasileira-de-ciencias-do-esporte");
  });

  it("acha pelo nome curto e pelo ISSN", () => {
    expect(catalogo.buscar("APA").achados[0].estilo.a).toBe("apa");
    const issn = indice.estilos.find((e) => e.a === "revista-brasileira-de-ciencias-do-esporte")!.i![0];
    expect(catalogo.buscar(issn).achados.map((x) => x.estilo.a)).toContain("revista-brasileira-de-ciencias-do-esporte");
  });

  it("marca o estilo de notas, que o Apud ainda não monta, e filtra por português", () => {
    const notas = catalogo.buscar("note").achados.find((x) => x.estilo.a === "associacao-brasileira-de-normas-tecnicas-note");
    expect(notas?.deNotas).toBe(true);
    expect(ehEstiloDeNotas({ f: "author-date" })).toBe(false);
    const pt = catalogo.buscar("a", { soPortugues: true }).achados;
    expect(pt.length).toBeGreaterThan(0);
    expect(pt.every((x) => /^pt/i.test(x.estilo.l ?? ""))).toBe(true);
  });

  it("uma busca vazia não acha nada, e o limite vale", () => {
    expect(catalogo.buscar("   ")).toEqual({ achados: [], total: 0 });
    expect(catalogo.buscar("a", { limite: 2 }).achados.length).toBeLessThanOrEqual(2);
  });
});

describe("o estilo do catálogo vira o estilo de um modelo", () => {
  const { indice, pacote } = montarCatalogo(arquivos, FONTE, { qualidade: 4 });
  const catalogo = new CatalogoDoZotero(indice, comoFonte(indice, pacote));

  it("um estilo completo entra sozinho", async () => {
    const r = await catalogo.paraImportar(catalogo.porId("apa")!);
    if (!r.ok) throw new Error(r.erro);
    expect(r.estilo.estilos).toHaveLength(1);
    expect(r.estilo.nome).toBe("apa-importado.csl");
  });

  it("um dependente traz o pai do próprio catálogo", async () => {
    const dep = indice.estilos.find((e) => e.p && indice.estilos.some((o) => o.a === e.p && !o.p));
    if (!dep) return; // nenhum dependente de teste com o pai junto
    const r = await catalogo.paraImportar(dep);
    if (!r.ok) throw new Error(r.erro);
    expect(r.estilo.estilos).toHaveLength(2);
  });

  it("o estilo de notas é recusado, explicando", async () => {
    const r = await catalogo.paraImportar(catalogo.porId("associacao-brasileira-de-normas-tecnicas-note")!);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toMatch(/estilo de notas/);
  });

  it("um dependente sem o pai no catálogo é recusado, dizendo qual falta", async () => {
    const sozinho = new CatalogoDoZotero({ ...indice, estilos: indice.estilos.filter((e) => e.p) }, comoFonte(indice, pacote));
    const dep = sozinho.indice.estilos.find((e) => e.p && !sozinho.porId(e.p))!;
    const r = await sozinho.paraImportar(dep);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toContain(dep.p!);
  });

  it("o pai de um dependente que veio num arquivo é achado pelo endereço", async () => {
    const pai = await catalogo.paiPeloEndereco("http://www.zotero.org/styles/apa");
    expect(pai).toContain("American Psychological Association");
    expect(await catalogo.paiPeloEndereco("http://www.zotero.org/styles/nao-existe")).toBeUndefined();
  });

  it("um bloco estragado dá erro claro, e a pessoa pode tentar de novo", async () => {
    const ruim = new CatalogoDoZotero(indice, { pacote: async () => new Uint8Array(pacote.length), descomprimir: async () => new Uint8Array(3) });
    await expect(ruim.texto(indice.estilos[0])).rejects.toThrow(/estragado/);
    await expect(ruim.texto(indice.estilos[0])).rejects.toThrow(/estragado/);
  });
});

describe("o catálogo que vai no programa (public/catalogo)", () => {
  const indice = JSON.parse(readFileSync(join(raiz, "public", "catalogo", "indice.json"), "utf8")) as IndiceDoCatalogo;
  const pacote = new Uint8Array(readFileSync(join(raiz, "public", "catalogo", "estilos.bin")));
  const catalogo = new CatalogoDoZotero(indice, comoFonte(indice, pacote));

  it("tem os estilos do Zotero, todo dependente com o pai, e vem de um commit conhecido", () => {
    expect(indice.estilos.length).toBeGreaterThan(10000);
    const completos = new Set(indice.estilos.filter((e) => !e.p).map((e) => e.a));
    expect(indice.estilos.filter((e) => e.p && !completos.has(e.p))).toEqual([]);
    expect(indice.fonte.commit).toMatch(/^[0-9a-f]{40}$/);
  });

  it("o arquivo que o Sobre mostra diz o mesmo que o índice", () => {
    const fonte = JSON.parse(readFileSync(join(raiz, "src", "citacoes", "catalogo-fonte.json"), "utf8"));
    expect(fonte).toEqual({ ...indice.fonte, estilos: indice.estilos.length });
  });

  it("o pacote está inteiro: os blocos cobrem o arquivo e cada estilo cabe no seu bloco", () => {
    let fim = 0;
    for (const [o, c] of indice.blocos) {
      expect(o).toBe(fim);
      fim += c;
    }
    expect(fim).toBe(pacote.length);
    for (const e of indice.estilos) expect(e.o + e.n).toBeLessThanOrEqual(indice.blocos[e.b][2]);
  });

  it("a APA, uma revista brasileira dependente e um ISSN se acham e entram como estilo do modelo", async () => {
    const apa = catalogo.buscar("american psychological association 7th").achados[0].estilo;
    expect(apa.a).toBe("apa");
    const r1 = await catalogo.paraImportar(apa);
    expect(r1.ok).toBe(true);
    const rev = catalogo.buscar("revista brasileira de ciencias do esporte").achados[0].estilo;
    expect(rev.t).toMatch(/Ciências do Esporte/i);
    const r2 = await catalogo.paraImportar(rev);
    if (!r2.ok) throw new Error(r2.erro);
    expect(r2.estilo.estilos.length).toBe(rev.p ? 2 : 1);
    expect(catalogo.buscar(rev.i![0]).achados.map((x) => x.estilo.a)).toContain(rev.a);
  });

  it("há estilos em português, e os de notas aparecem marcados", () => {
    expect(catalogo.buscar("a", { soPortugues: true, limite: 5 }).total).toBeGreaterThan(20);
    expect(indice.estilos.filter(ehEstiloDeNotas).length).toBeGreaterThan(300);
  });
});
