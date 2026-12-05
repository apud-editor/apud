// Parte 5a-2: as referências do Apud no CSL-JSON (o formato do Zotero, que o
// citeproc-js lê): a conversão pura e a preparação para os estilos do Apud.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { carregarNorma } from "../../scripts/prova-lib";
import { conferirReferencia } from "../arquivos/formato";
import { TIPOS_DE_REFERENCIA, type Referencia } from "../documento/modelo";
import { dataNoCsl, nomeNoCsl, paraCslJson } from "./csl-json";
import { anoDoItem, formaDosDados, prepararReferencias } from "./preparar";

const PASTA = join(import.meta.dirname, "..", "..", "testes", "prova");
const doApud = JSON.parse(readFileSync(join(PASTA, "referencias.json"), "utf8")) as Referencia[];
const porId = (id: string) => doApud.find((r) => r.id === id)!;
const daProva5f1b = ["tipos-da-5f-1b.json", "tipos-da-5f-1b-2.json"].flatMap((f) => JSON.parse(readFileSync(join(PASTA, f), "utf8")) as Referencia[]);
const abnt = carregarNorma("abnt.txt").perfil;
const apa = carregarNorma("apa.txt").perfil;
const preparada = (id: string, perfil = abnt) => prepararReferencias([porId(id)], perfil)[id];

describe("as referências do documento de prova", () => {
  it("são 27, dos 10 tipos da versão 1; com as da 5f-1b (testes/prova/tipos-da-5f-1b.json e tipos-da-5f-1b-2.json), todos os tipos", () => {
    expect(doApud).toHaveLength(27);
    expect(new Set(doApud.map((r) => r.tipo)).size).toBe(10);
    expect(new Set([...doApud, ...daProva5f1b].map((r) => r.tipo))).toEqual(new Set(TIPOS_DE_REFERENCIA));
  });

  it("cada uma passa na conferência do arquivo .apud sem mudar nada", () => {
    for (const r of [...doApud, ...daProva5f1b]) expect(conferirReferencia(r)).toEqual(r);
  });
});

describe("a conversão pura, como o Zotero exportaria (para um estilo importado e para a 5f)", () => {
  it("o capítulo: o livro com o subtítulo, os organizadores, a editora e a cidade", () => {
    expect(paraCslJson(porId("costa2021"))).toEqual({
      id: "costa2021",
      type: "chapter",
      title: "O acolhimento no serviço de saúde mental",
      author: [{ family: "Costa", given: "Helena" }],
      editor: [
        { family: "Melo", given: "Rui" },
        { family: "Nunes", given: "Sara" },
      ],
      "container-title": "Psicologia e saúde coletiva: práticas no SUS",
      issued: { "date-parts": [[2021]] },
      publisher: "Artmed",
      "publisher-place": "Porto Alegre",
      page: "9-30",
    });
  });

  it("a tese, o evento e a rede social", () => {
    expect(paraCslJson(porId("freitas2017"))).toMatchObject({ type: "thesis", title: "A proteção social à população em situação de rua: entre o direito e a tutela", genre: "Tese (Doutorado em Serviço Social)", "number-of-pages": "312" });
    expect(paraCslJson(porId("teles2024"))).toMatchObject({ type: "paper-conference", event: "Seminário de Políticas Públicas", "event-place": "Diamantina", "container-title": "Anais do Seminário de Políticas Públicas" });
    expect(paraCslJson(porId("prado2025"))).toMatchObject({ type: "post", genre: "Vídeo", "container-title": "Instagram" });
  });

  it("os nomes: a partícula no campo próprio, a instituição como um nome só", () => {
    expect(nomeNoCsl({ sobrenome: "Freitas", prenomes: "Lucas Moreira de" })).toEqual({ family: "Freitas", given: "Lucas Moreira", "dropping-particle": "de" });
    expect(nomeNoCsl({ sobrenome: "Lima" })).toEqual({ family: "Lima" });
    expect(nomeNoCsl({ instituicao: "Brasil. Ministério da Saúde" })).toEqual({ literal: "Brasil. Ministério da Saúde" });
  });

  it("as datas: só o ano, com o mês e com o dia", () => {
    expect(dataNoCsl({ ano: 2019 })).toEqual({ "date-parts": [[2019]] });
    expect(dataNoCsl({ ano: 2025, mes: 3 })).toEqual({ "date-parts": [[2025, 3]] });
    expect(dataNoCsl({ ano: 2024, mes: 7, dia: 3 })).toEqual({ "date-parts": [[2024, 7, 3]] });
  });
});

describe("a preparação para os estilos do Apud", () => {
  it("a forma dos dados vem do estilo do modelo, e não da norma", () => {
    expect(formaDosDados(abnt)).toBe("abnt");
    expect(formaDosDados(apa)).toBe("apa");
    expect(formaDosDados(carregarNorma("abnt-universidade-exemplo.txt").perfil)).toBe("abnt");
  });

  it("ABNT: o capítulo com o subtítulo do livro sem destaque (em genre) e o sobrenome em maiúsculas", () => {
    expect(preparada("costa2021")).toEqual({
      id: "costa2021",
      type: "chapter",
      title: "O acolhimento no serviço de saúde mental",
      author: [{ family: "COSTA", given: "Helena" }],
      editor: [
        { family: "MELO", given: "Rui" },
        { family: "NUNES", given: "Sara" },
      ],
      issued: { "date-parts": [[2021]] },
      genre: "práticas no SUS",
      "container-title": "Psicologia e saúde coletiva",
      publisher: "Artmed",
      "publisher-place": "Porto Alegre",
      page: "9-30",
    });
  });

  it("APA: o subtítulo junto do título, com maiúscula, e o sobrenome como escrito", () => {
    expect(preparada("costa2021", apa)).toMatchObject({ "container-title": "Psicologia e saúde coletiva: Práticas no SUS", author: [{ family: "Costa", given: "Helena" }] });
  });

  it("a tese: “Tese (Doutorado em …)” em archive na ABNT; “Tese de doutorado” em genre na APA", () => {
    expect(preparada("freitas2017")).toMatchObject({ archive: "Tese (Doutorado em Serviço Social)", genre: "entre o direito e a tutela", author: [{ family: "FREITAS", given: "Lucas Moreira", "dropping-particle": "de" }] });
    expect(preparada("freitas2017", apa)).toMatchObject({ genre: "Tese de doutorado", title: "A proteção social à população em situação de rua: Entre o direito e a tutela" });
  });

  it("o trabalho em evento: o evento em archive e os anais pela designação, com [...] (ABNT)", () => {
    expect(preparada("teles2024")).toMatchObject({ type: "paper-conference", archive: "SEMINÁRIO DE POLÍTICAS PÚBLICAS, 20., 2024, Diamantina", "container-title": "Anais", archive_location: "[...]" });
    expect(preparada("teles2024", apa)).toMatchObject({ "container-title": "Anais do Seminário de Políticas Públicas" });
  });

  it("a rede social: o perfil em archive_location; o tipo da postagem só na APA", () => {
    expect(preparada("prado2025")).toMatchObject({ archive_location: "@juprado" });
    expect(preparada("prado2025").genre).toBeUndefined();
    expect(preparada("prado2025", apa)).toMatchObject({ archive_location: "@juprado", genre: "Vídeo" });
  });

  it("APA: com DOI, o endereço não aparece", () => {
    expect(preparada("dias2025", apa).URL).toBeUndefined();
    expect(preparada("dias2025").URL).toBe("https://doi.org/10.0000/pe.2025.0102");
  });

  it("a obra sem autor (ABNT): a primeira palavra em maiúsculas e o título curto da chamada", () => {
    const r: Referencia = { id: "g", tipo: "livro", autores: [], titulo: "Guia de normalização", subtitulo: "trabalhos acadêmicos", data: { ano: 2025 } };
    expect(prepararReferencias([r], abnt).g).toMatchObject({ title: "GUIA de normalização: trabalhos acadêmicos", "title-short": "Guia [...]" });
  });

  it("a data incerta: escrita como está, e o ano para ordenar (ABNT)", () => {
    const r: Referencia = { id: "m", tipo: "livro", autores: [{ sobrenome: "Moura", prenomes: "Lia" }], titulo: "Memórias", dataIncerta: "[201-?]" };
    const item = prepararReferencias([r], abnt).m;
    expect(item).toMatchObject({ "call-number": "[201-?]", issued: { "date-parts": [[2010]] } });
    expect(anoDoItem(item)).toBe("[201-?]");
  });

  it("as letras 2020a e 2020b: ABNT pelo título, com os números pelo valor; APA pela data completa", () => {
    const lei = (id: string, titulo: string): Referencia => ({ id, tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo, data: { ano: 2001 } });
    const leis = prepararReferencias([lei("b", "Lei nº 12.384"), lei("a", "Lei nº 9.979")], abnt);
    expect([anoDoItem(leis.a), anoDoItem(leis.b)]).toEqual(["2001a", "2001b"]);
    const post = (id: string, titulo: string, mes: number): Referencia => ({ id, tipo: "rede-social", autores: [{ sobrenome: "Coelho", prenomes: "Robison" }], titulo, data: { ano: 2025, mes, dia: 1 }, publicacao: { titulo: "Instagram" } });
    const posts = prepararReferencias([post("x", "Alfa", 7), post("y", "Zeta", 5)], apa);
    expect([anoDoItem(posts.y), anoDoItem(posts.x)]).toEqual(["2025a", "2025b"]);
  });
});
