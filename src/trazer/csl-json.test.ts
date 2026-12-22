// A parte 5f-2a: trazer e levar referências no CSL-JSON, e trazê-las para a biblioteca sem duplicar.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { Referencia } from "../documento/modelo";
import { paraCslJson } from "../citacoes/csl-json";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca } from "../biblioteca/biblioteca";
import { CAMPO_DO_APUD, deCslJson, lerCslJson, levarEmCslJson, textoEmCslJson, type ObraTrazida } from "./csl-json";
import { trazerParaABiblioteca } from "./biblioteca";
import { jaNaBiblioteca } from "../biblioteca/mesma-obra";

const ler = (arquivo: string) => JSON.parse(readFileSync(new URL(`../../testes/prova/${arquivo}`, import.meta.url), "utf8")) as Referencia[];
/** As obras de prova de todos os tipos: as 27 da versão 1 e as da 5f-1b. */
const todas = [...ler("referencias.json"), ...ler("tipos-da-5f-1b.json"), ...ler("tipos-da-5f-1b-2.json")];
/** Um sorteio que muda a cada vez (um constante repetiria o código da biblioteca para sempre). */
let k = 0;
const sorteio = () => ((k += 0.137) % 1);
let n = 0;
const opcoes = () => ({ existentes: [] as string[], sorteio: () => (n++ % 997) / 997 });
const semCodigo = ({ id: _id, ...resto }: Referencia) => resto;
const trazida = (item: unknown): ObraTrazida => {
  const t = deCslJson(item, opcoes());
  if ("erro" in t) throw new Error(t.erro);
  return t;
};

describe("levar e trazer de volta pelo Apud (com a cópia no campo extra)", () => {
  it("as 48 obras de prova voltam iguais, só com a chave legível escrita", () => {
    const texto = textoEmCslJson(todas);
    const lido = lerCslJson(texto, opcoes());
    if ("erro" in lido) throw new Error(lido.erro);
    expect(lido.erros).toEqual([]);
    const chaves = levarEmCslJson(todas).map((i) => i.id);
    expect(lido.obras.map((o) => semCodigo(o.referencia))).toEqual(todas.map((r, i) => semCodigo({ ...r, chave: chaves[i] })));
    expect(lido.obras.every((o) => o.perdas.length === 0)).toBe(true);
  });

  it("cada item é o que o Zotero leria, com a chave legível no código e a cópia do Apud à parte", () => {
    const [item] = levarEmCslJson([todas.find((r) => r.id === "costa2021")!]);
    expect(item.id).toBe("costa2021");
    expect(item["citation-key"]).toBe("costa2021");
    expect(item.type).toBe("chapter");
    expect(item[CAMPO_DO_APUD]).toMatchObject({ tipo: "capitulo", titulo: "O acolhimento no serviço de saúde mental" });
    expect((item[CAMPO_DO_APUD] as Record<string, unknown>).id).toBeUndefined();
  });

  it("a obra editada fora do Apud (no Zotero): vale o que veio de fora, e voltam da cópia só os dados que o CSL-JSON não tem", () => {
    const stf = ler("tipos-da-5f-1b.json").find((r) => r.id === "stf2006")!;
    const [item] = levarEmCslJson([stf]);
    const editado = { ...item, title: "Recurso Extraordinário 313.060/SP" };
    const { referencia } = trazida(editado);
    expect(referencia.titulo).toBe("Recurso Extraordinário 313.060/SP");
    expect(referencia.relator).toBe(stf.relator);
    expect(referencia.dataDoJulgamento).toEqual(stf.dataDoJulgamento);
  });
});

describe("trazer o que outro programa levou (sem a cópia do Apud)", () => {
  it("o que o CSL-JSON tem volta igual, em todos os tipos", () => {
    for (const r of todas) {
      const { [CAMPO_DO_APUD]: _copia, ...item } = levarEmCslJson([r])[0];
      const { referencia } = trazida(item);
      expect(referencia.tipo, r.id).toBe(r.tipo);
      const comoItem = (x: Referencia) => ({ ...paraCslJson(x), id: "" });
      expect(comoItem(referencia), r.id).toEqual(comoItem({ ...r, chave: levarEmCslJson([r])[0].id as string }));
    }
  });

  it("um arquivo como o Zotero exporta: a instituição, a partícula, as datas em texto, o Extra e as palavras-chave", () => {
    const zotero = [
      {
        id: "http://zotero.org/users/1/items/ABC",
        type: "article-journal",
        title: "Psicologia social e compromisso: uma leitura",
        "container-title": "Psicologia & Sociedade",
        "container-title-short": "Psicol. Soc.",
        author: [{ family: "Lane", given: "Silvia T. M." }, { family: "Oliveira", given: "Lucas Freitas", "non-dropping-particle": "de" }, { literal: "Grupo de Pesquisa X" }],
        issued: { "date-parts": [["2006", "3"]] },
        volume: "12",
        issue: 2,
        page: "45-60",
        DOI: "https://doi.org/10.1590/S0102-71822006000100002",
        note: "tex.ids: lane2006",
        keyword: "psicologia social; compromisso",
        "publisher-place": "Porto Alegre",
      },
    ];
    const lido = lerCslJson(JSON.stringify(zotero), opcoes());
    if ("erro" in lido) throw new Error(lido.erro);
    const [{ referencia, perdas }] = lido.obras;
    expect(referencia).toMatchObject({
      tipo: "artigo",
      titulo: "Psicologia social e compromisso",
      subtitulo: "uma leitura",
      autores: [{ sobrenome: "Lane", prenomes: "Silvia T. M." }, { sobrenome: "Oliveira", prenomes: "Lucas Freitas de" }, { instituicao: "Grupo de Pesquisa X" }],
      data: { ano: 2006, mes: 3 },
      doi: "10.1590/s0102-71822006000100002",
      publicacao: { titulo: "Psicologia & Sociedade", tituloAbreviado: "Psicol. Soc.", volume: "12", numero: "2", cidade: "Porto Alegre" },
      paginas: "45-60",
      semForma: { note: "tex.ids: lane2006", keyword: "psicologia social; compromisso" },
    });
    expect(referencia.id).not.toBe("http://zotero.org/users/1/items/ABC");
    expect(perdas).toEqual(["ficou guardado sem lugar no programa: o campo Extra (note), as palavras-chave"]);
    // O que ficou guardado volta igual ao levar de novo.
    expect(paraCslJson(referencia)).toMatchObject({ note: "tex.ids: lane2006", keyword: "psicologia social; compromisso" });
  });

  it("um tipo que o Apud não tem vira o mais parecido, e a tela diz; o livro só de organizadores leva o (org.)", () => {
    const { referencia, perdas } = trazida({ type: "review", title: "Resenha de um livro", author: [{ family: "Silva", given: "Ana" }], "container-title": "Revista X" });
    expect(referencia.tipo).toBe("artigo");
    expect(perdas[0]).toMatch(/“review” não existe no programa/);
    const organizado = trazida({ type: "book", title: "Clínica ampliada", editor: [{ family: "Spink", given: "Mary Jane" }], issued: { "date-parts": [[2011]] } }).referencia;
    expect(organizado).toMatchObject({ autores: [{ sobrenome: "Spink", prenomes: "Mary Jane" }], autoresOrganizadores: true });
  });

  it("a data incerta entre colchetes, a tese com o grau, e o que não é obra", () => {
    expect(trazida({ type: "book", title: "Livro", issued: { literal: "[201-?]" } }).referencia.dataIncerta).toBe("[201-?]");
    expect(trazida({ type: "thesis", title: "Tese", genre: "Tese (Doutorado em Psicologia)" }).referencia).toMatchObject({ tipoDoTrabalho: "Tese", grau: "Doutorado em Psicologia" });
    expect(lerCslJson("não é json", opcoes())).toEqual({ erro: "o arquivo não é um CSL-JSON (o texto não é JSON)" });
    expect(lerCslJson("[1, {\"type\": \"book\", \"title\": \"Ok\"}]", opcoes())).toMatchObject({ erros: ["a obra 1: não é uma obra do CSL-JSON"], obras: [{ referencia: { titulo: "Ok" } }] });
  });
});

// R0c-8 (A-D14): um autor ou uma data escritos como texto. O que é claro é lido; o resto fica guardado, com aviso.
describe("nada some sem aviso: o autor e a data escritos como texto", () => {
  it("o autor “Sobrenome, Nome” e o ano sozinho são lidos, sem aviso", () => {
    const { referencia, perdas } = trazida({ type: "book", title: "Livro", author: "Silva, João", issued: "2020", accessed: "2025-05-15" });
    expect(referencia).toMatchObject({ autores: [{ sobrenome: "Silva", prenomes: "João" }], data: { ano: 2020 }, acesso: { ano: 2025, mes: 5, dia: 15 } });
    expect(referencia.semForma).toBeUndefined();
    expect(perdas).toEqual([]);
    expect(trazida({ type: "book", title: "Livro", author: ["Silva, João", { family: "Costa", given: "Ana" }], issued: 2019 }).referencia).toMatchObject({
      autores: [{ sobrenome: "Silva", prenomes: "João" }, { sobrenome: "Costa", prenomes: "Ana" }],
      data: { ano: 2019 },
    });
  });

  it("o que não é claro fica guardado com a obra, e a tela diz", () => {
    const { referencia, perdas } = trazida({ type: "book", title: "Livro", author: "João Silva e Ana Costa", issued: "no inverno passado" });
    expect(referencia.autores).toEqual([]);
    expect(referencia.data).toBeUndefined();
    expect(referencia.semForma).toEqual({ author: "João Silva e Ana Costa", issued: "no inverno passado" });
    expect(perdas).toEqual(["ficou guardado sem lugar no programa: os autores, a data"]);
  });

  it("um nome que não se lê no meio de outros: os outros entram, e a tela diz qual ficou de fora", () => {
    const { referencia, perdas } = trazida({ type: "book", title: "Livro", author: [{ family: "Costa", given: "Ana" }, "João Silva e outros"] });
    expect(referencia.autores).toEqual([{ sobrenome: "Costa", prenomes: "Ana" }]);
    expect(perdas).toEqual(["não deu para ler o nome “João Silva e outros” (os autores): ficou de fora"]);
  });

  it("a data em texto com mais que o ano: fica o ano, e a tela diz", () => {
    const { referencia, perdas } = trazida({ type: "book", title: "Livro", issued: { raw: "Primavera de 2020" } });
    expect(referencia.data).toEqual({ ano: 2020 });
    expect(perdas).toEqual(["da data “Primavera de 2020”, ficou só o ano"]);
    expect(trazida({ type: "book", title: "Livro", issued: { raw: "2020-03-15" } })).toMatchObject({ referencia: { data: { ano: 2020, mes: 3, dia: 15 } }, perdas: [] });
  });

  it("a data incerta fora da data de publicação, e a data com o ano curto: ficam guardadas, com aviso", () => {
    const { referencia, perdas } = trazida({ type: "book", title: "Livro", "original-date": { literal: "[1950?]" }, accessed: "15-03-20" });
    expect(referencia.original).toBeUndefined();
    expect(referencia.acesso).toBeUndefined();
    expect(referencia.semForma).toEqual({ "original-date": { literal: "[1950?]" }, accessed: "15-03-20" });
    expect(perdas).toEqual(["ficou guardado sem lugar no programa: a data da obra original, a data de acesso"]);
  });

  it("uma data impossível: o dia (ou o mês) que não existe é recusado, com aviso", () => {
    const fevereiro = trazida({ type: "book", title: "Livro", issued: { "date-parts": [[2019, 2, 31]] } });
    expect(fevereiro.referencia.data).toEqual({ ano: 2019, mes: 2 });
    expect(fevereiro.perdas).toEqual(["a data 31/2/2019 não existe: ficou sem o dia"]);
    expect(trazida({ type: "book", title: "Livro", issued: { "date-parts": [[2020, 2, 29]] } })).toMatchObject({ referencia: { data: { ano: 2020, mes: 2, dia: 29 } }, perdas: [] });
    const mes13 = trazida({ type: "book", title: "Livro", issued: { "date-parts": [[2019, 13, 5]] } });
    expect(mes13.referencia.data).toEqual({ ano: 2019 });
    expect(mes13.perdas).toEqual(["a data 5/13/2019 não existe: ficou só o ano"]);
  });
});

// R0c-8 (B-D8 e B-D12): o nome do site e o endereço sem "https://".
describe("o site trazido do Zotero", () => {
  it("o nome do site (container-title) vai para o “Site ou instituição”, que a ABNT e a APA leem", () => {
    const { referencia, perdas } = trazida({ type: "webpage", title: "Como votar", "container-title": "Portal X", author: [{ family: "Souza", given: "Ana" }] });
    expect(referencia).toMatchObject({ tipo: "site", editora: "Portal X" });
    expect(referencia.publicacao).toBeUndefined();
    expect(perdas).toEqual([]);
    // O mesmo nome nos dois campos não se repete.
    const igual = trazida({ type: "webpage", title: "Como votar", "container-title": "Portal X", publisher: "Portal X" }).referencia;
    expect([igual.editora, igual.publicacao, igual.semForma]).toEqual(["Portal X", undefined, undefined]);
    // Uma editora diferente do site fica guardada com a obra, com aviso.
    const outra = trazida({ type: "post-weblog", title: "Uma postagem", "container-title": "Blog X", publisher: "Editora Y" });
    expect([outra.referencia.editora, outra.referencia.semForma]).toEqual(["Blog X", { publisher: "Editora Y" }]);
    expect(outra.perdas).toEqual(["ficou guardado sem lugar no programa: a editora"]);
  });

  it("o endereço sem “https://” é completado ao trazer, como no formulário", () => {
    expect(trazida({ type: "webpage", title: "Censo", URL: "www.ibge.gov.br/censo" }).referencia.url).toBe("https://www.ibge.gov.br/censo");
    expect(trazida({ type: "webpage", title: "Censo", URL: "http://ibge.gov.br" }).referencia.url).toBe("http://ibge.gov.br");
  });
});

describe("trazer para a biblioteca sem duplicar (escolha do Francisco)", () => {
  const livro = (id: string, extra: Partial<Referencia> = {}): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome: "Freud", prenomes: "Sigmund" }], titulo: "O mal-estar na civilização", data: { ano: 2011 }, ...extra });
  const naBiblioteca = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", { isbn: "978-85-63560-00-0", chave: "freud2011" }), "2026-12-05T12:00:00.000Z", sorteio).biblioteca;

  it("a mesma obra pelo ISBN, pelo DOI ou pelo título, autor e ano, sem diferença de acentos e maiúsculas", () => {
    expect(jaNaBiblioteca(naBiblioteca, livro("a", { isbn: "9788563560000" }))).toBeDefined();
    expect(jaNaBiblioteca(naBiblioteca, livro("b", { titulo: "O MAL ESTAR NA CIVILIZACAO" }))).toBeDefined();
    expect(jaNaBiblioteca(naBiblioteca, livro("c", { data: { ano: 2010 } }))).toBeUndefined();
    const comDoi = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("d", { titulo: "Outro", doi: "10.1000/abc" }), "2026-12-05T12:00:00.000Z", sorteio).biblioteca;
    expect(jaNaBiblioteca(comDoi, livro("e", { titulo: "Título diferente", doi: "https://doi.org/10.1000/ABC" }))).toBeDefined();
  });

  it("as repetidas ficam de fora, com a da biblioteca ao lado; a pessoa pode trazê-las assim mesmo; a chave repetida dá lugar a outra", () => {
    const obras = [livro("a"), livro("b", { titulo: "Totem e tabu", data: { ano: 2012 }, chave: "freud2011" }), livro("c", { titulo: "Totem e tabu", data: { ano: 2012 } })];
    const r = trazerParaABiblioteca(naBiblioteca, obras, "2026-12-05T13:00:00.000Z", { sorteio });
    expect(r.novas.map((o) => o.obra.titulo)).toEqual(["Totem e tabu"]);
    expect(r.novas[0].obra.chave).toBe("freud2012");
    expect(r.repetidas.map((x) => [x.indice, x.naBiblioteca.obra.titulo])).toEqual([
      [0, "O mal-estar na civilização"],
      [2, "Totem e tabu"],
    ]);
    const mesmo = trazerParaABiblioteca(naBiblioteca, obras, "2026-12-05T13:00:00.000Z", { sorteio, tambem: new Set([0]) });
    expect(mesmo.novas.map((o) => o.obra.titulo)).toEqual(["O mal-estar na civilização", "Totem e tabu"]);
    expect(mesmo.biblioteca.obras).toHaveLength(3);
  });

  it("o capítulo não é o livro só porque tem o mesmo ISBN", () => {
    const capitulo: Referencia = { id: "k", tipo: "capitulo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Um capítulo", isbn: "978-85-63560-00-0", publicacao: { titulo: "Livro" }, data: { ano: 2011 } };
    expect(jaNaBiblioteca(naBiblioteca, capitulo)).toBeUndefined();
  });
});
