// A anotação que entra no trabalho aberto (R15d): de que obra dele ela é, a obra original e os trechos do "@".

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { buscarReferencias } from "../referencias/lista";
import { obrasDoArroba } from "../citacoes/rapida";
import { exemploDeProva } from "./tela/exemplo-de-prova";
import { originalNaTela } from "./tela/lista";
import type { CitacaoAnotada, PaginaDeAnotacoes } from "./modelo";
import { obrasAoAlcance, trechoParaUsar, trechosDaPagina, trechosNoArroba } from "./usar";

const cit = (codigo: string, pagina?: string, tipo: "pagina" | "capitulo" = "pagina") => ({ codigo, tipo: "citacao", trecho: [{ texto: codigo }], comentario: [], ...(pagina ? { localizador: { tipo, valor: pagina } } : {}) }) as unknown as PaginaDeAnotacoes["blocos"][number];
const e = exemploDeProva();
const { documento, criadoEm } = e.trabalhos.artigo.trabalho;
const anotacoes = new Map(e.paginas.map((p) => [p.codigo, p]));
const daSigla = (l: readonly Referencia[]) => l.find((r) => r.autores.some((a) => "sigla" in a && a.sigla === "IEU"))!;

describe("os trechos de uma página", () => {
  const pagina = { codigo: "p", dono: { tipo: "obra", obra: { codigo: "x", nome: "X" } }, blocos: [cit("a", "3"), cit("b", "30-32"), cit("c", "xii"), cit("d", "31", "capitulo"), cit("e"), cit("f", "12, 31"), cit("g", "131")] } as unknown as PaginaDeAnotacoes;
  const ordem = (valor: string) => trechosDaPagina(pagina, { tipo: "pagina", valor }).map((t) => t.codigo).join("");
  it("com a página digitada, os dela vêm antes, e nenhum some", () => {
    expect(ordem("31")).toBe("bfacdeg");
    expect(ordem("3")).toBe("abcdefg");
    expect(ordem("xii")).toBe("cabdefg");
    expect(ordem("29-30")).toBe("bacdefg");
    expect(trechosDaPagina(pagina).map((t) => t.codigo).join("")).toBe("abcdefg");
    expect(trechosDaPagina(undefined)).toEqual([]);
  });
});

describe("o trecho no trabalho", () => {
  const alcance = obrasAoAlcance(e.biblioteca, { criadoEm, referencias: documento.referencias });
  const obra = documento.referencias[0];
  const codigo = alcance.codigoDe(obra)!;
  const c = { tipo: "citacao", trecho: [{ texto: "um ", marcas: ["riscado"] }, { texto: "dois", marcas: ["negrito", "marcaTexto"] }], comentario: [{ texto: "meu" }], original: "CNDH, 2019" } as unknown as CitacaoAnotada;
  it("leva só o destaque da pessoa; o comentário, o riscado e o marca-texto ficam", () => {
    expect(trechoParaUsar(c, obra.id, alcance)).toEqual({ obra: obra.id, texto: [{ texto: "um " }, { texto: "dois", marcas: ["negrito"] }], original: "CNDH, 2019" });
  });
  it("a original se liga à obra do trabalho só se ele já a tem", () => {
    expect(trechoParaUsar({ ...c, referenciaOriginal: codigo }, "outra", alcance)).toMatchObject({ referenciaOriginal: obra.id });
    const semEla = obrasAoAlcance(e.biblioteca, { criadoEm, referencias: [] });
    expect(trechoParaUsar({ ...c, referenciaOriginal: codigo }, "outra", semEla)).not.toHaveProperty("referenciaOriginal");
  });
  it("a obra original se lê como na frase", () => {
    expect(["CNDH, 2019", "Silva e Costa 2020a", "Brasil, s. d.", "Um relatório antigo"].map(originalNaTela)).toEqual(["CNDH (2019)", "Silva e Costa (2020a)", "Brasil (s. d.)", "Um relatório antigo"]);
  });
});

describe("no “@”", () => {
  it("até cinco trechos, com o nome curto da obra e a página; sem anotações, nada", () => {
    const comTrechos = documento.referencias.map((r) => trechosNoArroba(anotacoes, e.biblioteca, { criadoEm, referencias: documento.referencias }, r)).filter((t) => t.length);
    expect(comTrechos.length).toBeGreaterThan(0);
    for (const t of comTrechos.flat()) expect(t.onde).toMatch(/, \d{4}/);
    expect(comTrechos.every((t) => t.length <= 5)).toBe(true);
    expect(trechosNoArroba(new Map(), e.biblioteca, { criadoEm, referencias: documento.referencias }, documento.referencias[0])).toEqual([]);
  });
  it("a busca acha a entidade pela sigla, e a põe na frente", () => {
    const todas = e.biblioteca.obras.map((o) => o.obra);
    const r = daSigla(todas);
    expect(buscarReferencias(todas, "ieu").map((x) => x.id)).toEqual([r.id]);
    const outra = { ...todas.find((x) => x !== r)!, id: "z", titulo: "O livro do ieu" };
    expect(obrasDoArroba([outra, r], "ieu").map((x) => x.id)).toEqual([r.id, "z"]);
  });
});
