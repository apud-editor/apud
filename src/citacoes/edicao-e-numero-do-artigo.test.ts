// "42ª ed." e o número do artigo eletrônico (R27o-2, itens 18 e 19), montados pelos estilos de verdade: os que vêm no Apud e os do
// catálogo do Zotero que o programa traz.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { estilosDoApud } from "../../scripts/prova-lib";
import type { Referencia } from "../documento/modelo";
import { levarEmCslJson } from "../trazer/csl-json";
import { textoEmBibtex, textoEmRis } from "../trazer/bibtex-ris";
import { CatalogoDoZotero } from "./catalogo";
import { paraCslJson } from "./csl-json";
import { estiloParaMontar } from "./estilo-importado";
import { montarCitacoes, montarLista, textoDaReferencia } from "./lista";

vi.setConfig({ testTimeout: 60_000 });

const PASTA = join(__dirname, "..", "..", "public", "catalogo");
const doApud = estilosDoApud();
let catalogo: CatalogoDoZotero;
beforeAll(async () => {
  catalogo = await CatalogoDoZotero.abrir({
    indice: async () => readFileSync(join(PASTA, "indice.json"), "utf8"),
    pacote: async () => readFileSync(join(PASTA, "estilos.bin")),
    descomprimir: async (b) => new Uint8Array(brotliDecompressSync(b)),
  });
});

/** O texto do estilo, pronto para o processador. */
async function csl(nome: string): Promise<string> {
  const pronto = estiloParaMontar(nome, [], doApud);
  if (typeof pronto !== "string") return pronto.conteudo;
  const r = await catalogo.paraImportar(catalogo.porId(nome)!);
  if (!r.ok) throw new Error(r.erro);
  const importado = estiloParaMontar(r.estilo.nome, r.estilo.estilos, doApud);
  if (typeof importado === "string") throw new Error(importado);
  return importado.conteudo;
}
const referencia = (estilo: string, ...obras: Referencia[]) => montarLista(estilo, obras.map(paraCslJson)).referencias.map(textoDaReferencia);

const livro = (edicao: string): Referencia => ({ id: `ed-${edicao}`, tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Manual", edicao, editora: "Vozes", cidade: "Petrópolis", data: { ano: 2019 } });
const artigo = (extra: Partial<Referencia> = {}): Referencia => ({
  id: "artigo",
  tipo: "artigo",
  autores: [{ sobrenome: "Lima", prenomes: "Bruno" }],
  titulo: "Mixed effects",
  publicacao: { titulo: "Nature Communications", volume: "7" },
  numeroEletronico: "10535",
  data: { ano: 2016 },
  ...extra,
});

describe("a edição em português (item 18)", () => {
  it.each(["2", "10", "42", "100"])("sai feminina: %sª ed.", async (edicao) => {
    for (const nome of ["vancouver-nlm.csl", "the-lancet"]) {
      const [texto] = referencia((await csl(nome)).replace(/default-locale="[^"]*"/, 'default-locale="pt-BR"'), livro(edicao));
      expect(texto, nome).not.toContain("º");
    }
    expect(referencia(await csl("vancouver-nlm.csl"), livro(edicao))[0]).toContain(`${edicao}ª ed.`);
  });

  it("o dia 1º e o volume continuam masculinos", () => {
    // Um estilo que escreve tudo com ordinal: o primeiro dia do mês, o volume e a edição.
    const estilo = `<style xmlns="http://purl.org/net/xbiblio/csl" class="in-text" version="1.0" default-locale="pt-BR">
      <info><title>t</title><id>http://www.zotero.org/styles/t</id><updated>2026-01-01T00:00:00+00:00</updated></info>
      <citation><layout><text variable="title"/></layout></citation>
      <bibliography><layout><group delimiter="; ">
        <date variable="issued"><date-part name="day" form="ordinal"/><date-part name="month" prefix=" de "/></date>
        <number variable="volume" form="ordinal"/><number variable="edition" form="ordinal"/>
      </group></layout></bibliography></style>`;
    const item = { ...paraCslJson(livro("42")), volume: "3", issued: { "date-parts": [[2019, 1, 1]] } };
    expect(textoDaReferencia(montarLista(estilo, [item]).referencias[0])).toBe("1º de janeiro; 3º; 42ª");
  });
});

describe("o número do artigo sem páginas (item 19)", () => {
  it.each([
    ["nature", "7, 10535 (2016)"],
    ["scientific-reports", "7, 10535 (2016)"],
    ["the-lancet", "2016; 7: 10535"],
    ["anais-da-academia-brasileira-de-ciencias", "7: 10535"],
  ])("aparece em %s", async (nome, esperado) => {
    const [texto] = referencia(await csl(nome), artigo());
    expect(texto).toContain(esperado);
    expect(texto.split("10535")).toHaveLength(2);
    expect(texto).not.toMatch(/\bp+\.\s?10535/);
  });

  it("no Vancouver, que já o lia, sai igual: 2016;7:10535", async () => {
    const [texto] = referencia(await csl("vancouver-nlm.csl"), artigo());
    expect(texto).toContain("2016;7:10535");
    expect(texto.split("10535")).toHaveLength(2);
  });

  it("nunca sai como página, mesmo no estilo que escreve \"p.\" antes delas", async () => {
    const comRotulo = (rotulo: string) => `<style xmlns="http://purl.org/net/xbiblio/csl" class="in-text" version="1.0" default-locale="pt-BR">
      <info><title>t</title><id>http://www.zotero.org/styles/t</id><updated>2026-01-01T00:00:00+00:00</updated></info>
      <citation><layout><text variable="title"/></layout></citation>
      <bibliography><layout><group delimiter=", "><text variable="volume"/>${rotulo}</group></layout></bibliography></style>`;
    const doTermo = comRotulo('<group delimiter=" "><label variable="page" form="short"/><text variable="page"/></group>');
    const doTexto = comRotulo('<text variable="page" prefix="p. "/>');
    for (const estilo of [doTermo, doTexto]) {
      expect(referencia(estilo, artigo())[0]).toBe("7, 10535");
      // As páginas de verdade continuam com o rótulo.
      expect(referencia(estilo, artigo({ paginas: "12-20" }))[0]).toMatch(/^7, p\. 12.20$/);
    }
  });

  it.each(["093001-1", "e12–e15"])("o traço do número não vira intervalo de páginas: %s", async (numeroEletronico) => {
    // O The Lancet encurta os intervalos: "e12–e15" virava "e12–5".
    for (const nome of ["nature", "the-lancet"]) expect(referencia(await csl(nome), artigo({ numeroEletronico }))[0], nome).toContain(numeroEletronico);
  });

  it.each([
    ["civilta-italiana", "7 (2016), 3, 10535"],
    ["universita-di-bologna-lettere", "n. 3, 2016, 10535"],
    ["university-of-roehampton-harvard", "7 (3) 10535"],
  ])("sem o rótulo, a pontuação em volta dele fica: %s", async (nome, esperado) => {
    expect(referencia(await csl(nome), artigo({ publicacao: { titulo: "Nature Communications", volume: "7", numero: "3" } }))[0]).toContain(esperado);
  });

  it("o rótulo que o estilo escreve como texto sai também em outras línguas", async () => {
    for (const nome of ["gost-r-7-0-5-2008", "uspekhi-gerontologii"]) {
      const [texto] = referencia(await csl(nome), artigo());
      expect(texto, nome).toContain("10535");
      expect(texto, nome).not.toMatch(/[CС]\.\s?10535/);
    }
  });

  it("na nota de rodapé, o número sai sem o rótulo, e a página citada continua com o dela", async () => {
    const nota = async (nome: string, locator?: string) =>
      montarCitacoes(await csl(nome), [paraCslJson(artigo())], [[{ id: "artigo", ...(locator ? { locator, label: "page" } : {}) }]], false, [1]).citacoes[0].map((p) => p.texto).join("");
    for (const nome of ["associacao-brasileira-de-normas-tecnicas-note", "afro-asia"]) {
      expect(await nota(nome), nome).toContain("10535");
      expect(await nota(nome), nome).not.toMatch(/p\.\s?10535/);
    }
    expect(await nota("associacao-brasileira-de-normas-tecnicas-note", "9")).toMatch(/10535.*p\.\s9/);
    // Citada uma página com o mesmo número, ela não perde o rótulo.
    expect(await nota("associacao-brasileira-de-normas-tecnicas-note", "10535")).toMatch(/p\.\s10535/);
  });

  it("o artigo com páginas não muda, e o número da revista não conta", async () => {
    const [comPaginas] = referencia(await csl("nature"), artigo({ paginas: "12-20" }));
    expect(comPaginas).toContain("12–20");
    expect(comPaginas).not.toContain("10535");
  });

  it("vale na citação em nota, na lista de várias obras e depois de mudar a obra", async () => {
    const nature = await csl("nature");
    const outras = [livro("2"), artigo({ id: "b", numeroEletronico: "e2024017" })];
    const itens = [artigo(), ...outras].map(paraCslJson);
    const { lista, citacoes } = montarCitacoes(nature, itens, [[{ id: "artigo" }], [{ id: "ed-2" }], [{ id: "b" }]]);
    expect(citacoes.map((c) => c.map((p) => p.texto).join(""))).toEqual(["1", "2", "3"]);
    const textos = lista!.referencias.map(textoDaReferencia);
    expect(textos[0]).toContain("7, 10535");
    expect(textos[2]).toContain("7, e2024017");
    // A pessoa troca o número, e depois põe as páginas.
    expect(referencia(nature, artigo({ numeroEletronico: "999" }), ...outras)[0]).toContain("7, 999");
    expect(referencia(nature, artigo({ paginas: "1-9" }), ...outras)[0]).toContain("7, 1–9");
  });

  it("o que a pessoa exporta não muda: o número continua no campo dele", () => {
    const [item] = levarEmCslJson([artigo()]);
    expect(item.page).toBeUndefined();
    expect(item.number).toBe("10535");
    expect(textoEmBibtex([artigo()])).not.toMatch(/pages/);
    expect(textoEmRis([artigo()])).not.toMatch(/^SP /m);
  });
});
