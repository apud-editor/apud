// @vitest-environment jsdom
// O que o pop-up "Anotar lendo" guarda neste computador (R15e): o que ficou sem salvar, e com que trabalho o "Também em" vem.

import { beforeEach, describe, expect, it } from "vitest";
import { guardarLugar, guardarRascunho, lembrarTambemEm, lerLugar, lerRascunhos, lerUltimoAlvo, rascunhoDe, tambemEmDaObra, tirarRascunho, type Rascunho } from "./rascunhos";

const trabalho = (nome: string, temAObra = false) => ({ arquivo: `${nome}.apud`, criadoEm: `2026-01-01 ${nome}`, nome, temAObra });
const so = ({ arquivo, criadoEm, nome }: ReturnType<typeof trabalho>) => ({ arquivo, criadoEm, nome });
const obra = (codigo: string) => ({ tipo: "obra" as const, obra: { codigo, chave: null, nome: { autor: codigo, ano: "", titulo: "" } } });
const r = (codigo: string, alvo: Rascunho["alvo"], texto = "Um trecho"): Rascunho => ({ codigo, alvo, tipo: "citacao", texto: texto ? [{ texto }] : [], comentario: [], pagina: "31" });

beforeEach(() => localStorage.clear());

describe("o que não foi salvo", () => {
  it("um por lugar; sem nada escrito, sai", () => {
    guardarRascunho(r("a1", obra("CNDH")));
    guardarRascunho(r("a2", obra("IEU")));
    guardarRascunho(r("a1", obra("CNDH"), "Outro"));
    expect(lerRascunhos().map((x) => x.codigo)).toEqual(["a1", "a2"]);
    expect(rascunhoDe(obra("CNDH"))?.texto).toEqual([{ texto: "Outro" }]);
    guardarRascunho(r("a1", obra("CNDH"), ""));
    tirarRascunho("a2");
    expect(lerRascunhos()).toEqual([]);
  });
  it("o que está estragado no computador não derruba nada", () => {
    for (const lixo of ["{", "3", '[{"codigo":1}]', '{"x":1}']) {
      for (const c of ["rascunhos", "tambem-em", "lugar", "ultimo"]) localStorage.setItem(`apud:anotar-lendo:${c}`, lixo);
      expect([lerRascunhos(), lerLugar(), lerUltimoAlvo(), tambemEmDaObra("o", [], null)]).toEqual([[], null, null, null]);
    }
    guardarLugar({ x: 1, y: -2, direita: true, baixo: false });
    expect(lerLugar()).toEqual({ x: 1, y: -2, direita: true, baixo: false });
  });
});

describe("com que trabalho o “Também em” vem", () => {
  // Vêm do mexido por último para o mais antigo, os que têm a obra primeiro.
  const [a, b, c] = [trabalho("A", true), trabalho("B", true), trabalho("C")];
  const todos = [a, b, c];
  it("aberto por um trabalho, com ele, marcado", () => {
    expect(tambemEmDaObra("o", todos, so(c))).toEqual({ trabalho: so(c), marcada: true });
  });
  it("aberto pela obra: o trabalho que a tem; se são vários, o mexido por último; se não há, nenhum", () => {
    expect(tambemEmDaObra("o", [b, c], null)).toEqual({ trabalho: so(b), marcada: true });
    expect(tambemEmDaObra("o", todos, null)).toEqual({ trabalho: so(a), marcada: true });
    expect(tambemEmDaObra("o", [c], null)).toBeNull();
  });
  it("lembra a escolha da pessoa para aquela obra, e só para ela", () => {
    lembrarTambemEm("o", { trabalho: so(c), marcada: false });
    expect(tambemEmDaObra("o", todos, null)).toEqual({ trabalho: so(c), marcada: false });
    expect(tambemEmDaObra("o", todos, so(c))).toEqual({ trabalho: so(c), marcada: false });
    expect(tambemEmDaObra("outra", todos, null)).toEqual({ trabalho: so(a), marcada: true });
  });
  it("o trabalho lembrado que mudou de nome continua sendo ele; o que saiu da pasta, não", () => {
    lembrarTambemEm("o", { trabalho: so(c), marcada: true });
    expect(tambemEmDaObra("o", [a, { ...c, arquivo: "novo.apud", nome: "Novo" }], null)?.trabalho.nome).toBe("Novo");
    expect(tambemEmDaObra("o", [a], null)).toEqual({ trabalho: so(a), marcada: true });
  });
});
