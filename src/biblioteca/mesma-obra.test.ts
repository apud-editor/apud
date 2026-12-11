// A regra de "mesma obra" (R0c-3; B-M7 e B-D3 da revisão do motor): uma só, num lugar só, usada ao trazer,
// ao abrir um .docx com citações do Zotero ou do Mendeley e na busca. O DOI igual basta; o ISBN só vale
// para a obra inteira (o livro e o relatório); título, autor e ano só valem com o mesmo tipo e o mesmo volume.

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { ligarAsObrasDoTrabalhoNovo, trazerParaABiblioteca } from "../trazer/biblioteca";
import { ObrasDoWord } from "../trazer/texto/citacoes-do-word";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca, ligarAoAbrir, trazerOsTrabalhos, type Biblioteca } from "./biblioteca";
import { jaNaBiblioteca, mesmaObra } from "./mesma-obra";

const AGORA = "2026-12-11T10:00:00.000Z";

const anais = (id: string, titulo: string, autor: string): Referencia => ({
  id,
  tipo: "evento",
  autores: [{ sobrenome: autor, prenomes: "A." }],
  titulo,
  isbn: "978-85-7600-000-1",
  publicacao: { titulo: "Anais do Congresso Brasileiro de Psicologia" },
  data: { ano: 2019 },
});
const obrasCompletas = (id: string, volume: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome: "Freud", prenomes: "Sigmund" }], titulo: "Obras completas", volume, data: { ano: 2010 } });

/** Uma loja de mentira, só na memória. */
function loja(inicial: Biblioteca) {
  let atual = inicial;
  return {
    mudar<T>(f: (b: Biblioteca) => { biblioteca: Biblioteca; valor: T }) {
      const r = f(atual);
      atual = r.biblioteca;
      return { valor: r.valor };
    },
    atual: () => atual,
  };
}

describe("a regra de mesma obra", () => {
  it("o DOI igual basta, mesmo com outro título ou outro tipo", () => {
    const a: Referencia = { id: "a", tipo: "artigo", autores: [], titulo: "Um", doi: "10.1000/abc", data: { ano: 2020 } };
    const b: Referencia = { id: "b", tipo: "pre-impressao", autores: [], titulo: "Outro", doi: "https://doi.org/10.1000/ABC", data: { ano: 2019 } };
    expect(mesmaObra(a, b)).toBe(true);
  });

  it("dois trabalhos dos mesmos anais (o mesmo ISBN) são obras diferentes (B-D3)", () => {
    expect(mesmaObra(anais("a", "Escuta no CAPS", "Costa"), anais("b", "Grupos na atenção básica", "Rocha"))).toBe(false);
  });

  it("o ISBN não vale no capítulo nem no verbete, e vale no livro e no relatório", () => {
    const capitulo = (id: string, titulo: string): Referencia => ({ id, tipo: "capitulo", autores: [{ sobrenome: "Lima", prenomes: "B." }], titulo, isbn: "9788563560000", publicacao: { titulo: "Livro" }, data: { ano: 2011 } });
    expect(mesmaObra(capitulo("a", "Um"), capitulo("b", "Dois"))).toBe(false);
    const verbete = (id: string, titulo: string): Referencia => ({ id, tipo: "verbete", autores: [], titulo, isbn: "9788563560000", publicacao: { titulo: "Dicionário" }, data: { ano: 2011 } });
    expect(mesmaObra(verbete("a", "Angústia"), verbete("b", "Afeto"))).toBe(false);
    const livro = (id: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome: "Lima", prenomes: "B." }], titulo, isbn: "978-85-63560-00-0", data: { ano: 2011 } });
    expect(mesmaObra(livro("a", "Um título"), livro("b", "Um título escrito de outro jeito"))).toBe(true);
    const relatorio = (id: string, titulo: string): Referencia => ({ id, tipo: "relatorio", autores: [], titulo, isbn: "9788563560000", data: { ano: 2011 } });
    expect(mesmaObra(relatorio("a", "Relatório"), relatorio("b", "Relatório anual"))).toBe(true);
  });

  it("“Obras completas” v. 1 e v. 2 (o mesmo título, autor e ano) são obras diferentes (B-D3); o mesmo volume, escrito de outro jeito, é a mesma", () => {
    expect(mesmaObra(obrasCompletas("a", "1"), obrasCompletas("b", "2"))).toBe(false);
    expect(mesmaObra(obrasCompletas("a", "2"), obrasCompletas("b", "v. 2"))).toBe(true);
    // O mesmo ISBN da coleção também não junta dois volumes.
    expect(mesmaObra({ ...obrasCompletas("a", "1"), isbn: "9788563560000" }, { ...obrasCompletas("b", "2"), isbn: "9788563560000" })).toBe(false);
  });

  it("título, autor e ano só valem com o mesmo tipo", () => {
    const livro: Referencia = { id: "a", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "A." }], titulo: "Clínica e cuidado", data: { ano: 2019 } };
    expect(mesmaObra(livro, { ...livro, id: "b", titulo: "CLINICA E CUIDADO" })).toBe(true);
    expect(mesmaObra(livro, { ...livro, id: "b", tipo: "tese" })).toBe(false);
  });
});

describe("a regra vale ao trazer, ao abrir um .docx e na biblioteca", () => {
  it("trazer os dois trabalhos dos mesmos anais: os dois entram na biblioteca", () => {
    const r = trazerParaABiblioteca(BIBLIOTECA_VAZIA, [anais("a", "Escuta no CAPS", "Costa"), anais("b", "Grupos na atenção básica", "Rocha")], AGORA);
    expect(r.novas).toHaveLength(2);
    expect(r.repetidas).toEqual([]);
    const v = trazerParaABiblioteca(BIBLIOTECA_VAZIA, [obrasCompletas("a", "1"), obrasCompletas("b", "2")], AGORA);
    expect(v.novas).toHaveLength(2);
  });

  it("o trabalho novo de um .docx: a obra dos mesmos anais que já está na biblioteca não troca a outra (B-D3)", () => {
    const l = loja(cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, anais("x", "Escuta no CAPS", "Costa"), AGORA).biblioteca);
    const ligadas = ligarAsObrasDoTrabalhoNovo(l, [anais("rocha2019", "Grupos na atenção básica", "Rocha")], AGORA)!;
    expect(ligadas[0]).toMatchObject({ id: "rocha2019", titulo: "Grupos na atenção básica" });
    expect(l.atual().obras.map((o) => o.obra.titulo)).toEqual(["Escuta no CAPS", "Grupos na atenção básica"]);
  });

  it("as citações do Zotero num .docx: dois trabalhos dos mesmos anais viram duas obras", () => {
    const item = (titulo: string, autor: string) => ({
      type: "paper-conference",
      title: titulo,
      author: [{ family: autor, given: "A." }],
      ISBN: "978-85-7600-000-1",
      "container-title": "Anais do Congresso Brasileiro de Psicologia",
      issued: { "date-parts": [[2019]] },
    });
    const obras = new ObrasDoWord(() => {});
    const pedacos = obras.citacao("Zotero", [{ item: item("Escuta no CAPS", "Costa"), uri: "http://zotero.org/users/1/items/A" }, { item: item("Grupos na atenção básica", "Rocha"), uri: "http://zotero.org/users/1/items/B" }], "(Costa, 2019; Rocha, 2019)");
    expect(obras.obras.map((o) => o.referencia.titulo)).toEqual(["Escuta no CAPS", "Grupos na atenção básica"]);
    expect(pedacos).toMatchObject([{ tipo: "citacao", obras: [{ chave: obras.obras[0].chave }, { chave: obras.obras[1].chave }] }]);
  });

  it("os dois volumes que já estavam em dois trabalhos ficam dois na biblioteca, e cada trabalho se liga ao seu", () => {
    const b = trazerOsTrabalhos(
      BIBLIOTECA_VAZIA,
      [
        { criadoEm: "2026-01-01T00:00:00.000Z", referencias: [obrasCompletas("freud1", "1")] },
        { criadoEm: "2026-02-01T00:00:00.000Z", referencias: [obrasCompletas("freud2", "2")] },
      ],
      AGORA,
    );
    expect(b.obras.map((o) => o.obra.volume)).toEqual(["1", "2"]);
    const l = ligarAoAbrir(b, { criadoEm: "2026-02-01T00:00:00.000Z", referencias: [obrasCompletas("freud2", "2")] }, AGORA);
    expect(l.referencias[0].biblioteca?.codigo).toBe(b.obras[1].codigo);
  });
});

describe("o índice das marcas (A-M1)", () => {
  const nomes = ["Silva", "Souza", "Costa", "Lima"];
  const tipos = ["livro", "artigo", "capitulo", "evento", "relatorio"] as const;
  /** Uma obra "sorteada" (previsível), com marcas que se repetem de propósito. */
  const sorteada = (i: number): Referencia => ({
    id: `o${i}`,
    tipo: tipos[i % 5],
    autores: [{ sobrenome: nomes[i % 4], prenomes: "A." }],
    titulo: `Título ${i % 23}`,
    data: { ano: 2000 + (i % 3) },
    ...(i % 7 === 0 ? { doi: `10.1000/${i % 11}` } : {}),
    ...(i % 5 === 0 || i % 5 === 3 ? { isbn: `97885635600${i % 13}`.padEnd(13, "0") } : {}),
    ...(i % 6 === 0 ? { volume: String(i % 2) } : {}),
  });

  it("acha a mesma obra que a comparação uma a uma, e na ordem da biblioteca", () => {
    let b: Biblioteca = BIBLIOTECA_VAZIA;
    for (let i = 0; i < 120; i += 2) b = cadastrarNaBiblioteca(b, sorteada(i), AGORA).biblioteca;
    for (let i = 0; i < 160; i++) {
      const r = sorteada(i);
      expect(jaNaBiblioteca(b, r)?.codigo).toBe(b.obras.find((o) => mesmaObra(o.obra, r))?.codigo);
    }
  });

  it("trazer 2.000 obras para a biblioteca vazia leva menos de 3 s (eram 9 s)", () => {
    const obras = Array.from({ length: 2000 }, (_, i): Referencia => ({ id: `o${i}`, tipo: "livro", autores: [{ sobrenome: `Autor${i % 97}`, prenomes: "A." }], titulo: `Título número ${i}`, data: { ano: 1950 + (i % 70) }, ...(i % 3 === 0 ? { doi: `10.1000/${i}` } : {}) }));
    const comeco = performance.now();
    const r = trazerParaABiblioteca(BIBLIOTECA_VAZIA, obras, AGORA);
    expect(performance.now() - comeco).toBeLessThan(3000);
    expect(r.novas).toHaveLength(2000);
    expect(new Set(r.biblioteca.obras.map((o) => o.obra.chave)).size).toBe(2000);
    expect(new Set(r.biblioteca.obras.map((o) => o.codigo)).size).toBe(2000);
    // De novo, todas repetidas.
    expect(trazerParaABiblioteca(r.biblioteca, obras, AGORA).repetidas).toHaveLength(2000);
  });
});
