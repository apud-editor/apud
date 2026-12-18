import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, juntarNaBiblioteca } from "./biblioteca";
import { avisoDasObrasColadas, receberObrasColadas, tirarAsObrasColadas } from "./levar-ao-colar";

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };
const A = "2026-11-20T18:40:00.000Z"; // o trabalho de onde se copia
const B = "2026-11-25T10:00:00.000Z"; // o trabalho onde se cola
const AGORA = "2026-12-02T12:00:00.000Z";
let n = 0;
const opcoes = { trabalho: B, agora: AGORA, novoId: () => `rnovo${++n}`, sorteio: () => 0.3 };

/** A biblioteca com o Silva, e a cópia ligada do trabalho A. */
function comSilva() {
  const a = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: () => 0.1 });
  return { b: a.biblioteca, silva: a.obra };
}

describe("colar levando a obra", () => {
  it("no mesmo trabalho: nada entra e nada muda", () => {
    const { b, silva: s } = comSilva();
    const r = receberObrasColadas(b, [s], [s], opcoes);
    expect(r).toEqual({ biblioteca: b, novas: [], trocas: {}, criadasNaBiblioteca: [] });
  });

  it("a obra já na biblioteca entra no outro trabalho ligada a ela, sem entrar de novo na biblioteca", () => {
    const { b, silva: s } = comSilva();
    const r = receberObrasColadas(b, [s], [costa], opcoes);
    expect(r.biblioteca).toBe(b);
    expect(r.novas).toHaveLength(1);
    expect(r.novas[0]).toMatchObject({ titulo: "Clínica e cuidado", biblioteca: { codigo: s.biblioteca!.codigo } });
    expect(r.criadasNaBiblioteca).toEqual([]);
    // O código do trabalho é o da biblioteca (estava livre): a citação colada passa a usá-lo.
    expect(r.trocas).toEqual({ silva2019: s.biblioteca!.codigo });
  });

  it("o outro trabalho já tem a obra, com outro código: a citação aponta para a dele", () => {
    const { b, silva: s } = comSilva();
    const la = { ...s, id: "r000abc" };
    const r = receberObrasColadas(b, [s], [la], opcoes);
    expect(r.novas).toEqual([]);
    expect(r.trocas).toEqual({ silva2019: "r000abc" });
  });

  it("o mesmo código no outro trabalho, mas outra obra: a obra levada entra com outro código", () => {
    const { b, silva: s } = comSilva();
    const outra: Referencia = { ...costa, id: "silva2019" };
    const r = receberObrasColadas(b, [s], [outra], opcoes);
    expect(r.novas).toHaveLength(1);
    expect(r.novas[0].id).not.toBe("silva2019");
    expect(r.trocas.silva2019).toBe(r.novas[0].id);
  });

  it("a obra nova (fora da biblioteca) entra no trabalho e na biblioteca; o Desfazer a tira de lá", () => {
    const { b } = comSilva();
    const r = receberObrasColadas(b, [costa], [], opcoes);
    expect(r.novas).toHaveLength(1);
    expect(r.novas[0]).toMatchObject({ id: "costa2021", titulo: "Escuta no CAPS" });
    expect(r.novas[0].biblioteca?.codigo).toBeTruthy();
    expect(r.criadasNaBiblioteca).toEqual([r.novas[0].biblioteca!.codigo]);
    expect(r.biblioteca!.obras).toHaveLength(2);
    expect(r.trocas).toEqual({});
    const desfeito = tirarAsObrasColadas(r.biblioteca!, r.criadasNaBiblioteca);
    expect(desfeito.obras.map((o) => o.codigo)).toEqual(b.obras.map((o) => o.codigo));
    expect(desfeito.apagadas).toBeUndefined();
  });

  it("a obra só no trabalho de origem, com os mesmos dados de uma do trabalho: usa a dele", () => {
    const r = receberObrasColadas(null, [{ ...costa, id: "x1" }], [costa], opcoes);
    expect(r).toEqual({ biblioteca: null, novas: [], trocas: { x1: "costa2021" }, criadasNaBiblioteca: [] });
  });

  it("sem a biblioteca pronta, a obra nova entra só no trabalho, sem ligação", () => {
    const { silva: s } = comSilva();
    const r = receberObrasColadas(null, [s], [], opcoes);
    const { biblioteca: _ligacao, ...semLigacao } = s;
    expect(r.novas).toEqual([semLigacao]);
    expect(r.criadasNaBiblioteca).toEqual([]);
  });

  it("a obra juntada a outra na biblioteca vai como a que ficou", () => {
    const { b, silva: s } = comSilva();
    const c = gravarNaBiblioteca(b, costa, { trabalho: A, doTrabalho: [s], agora: AGORA, sorteio: () => 0.2 });
    const juntada = juntarNaBiblioteca(c.biblioteca, c.obra.biblioteca!.codigo, s.biblioteca!.codigo, AGORA);
    // O trabalho B já tem o Silva: a obra levada (a que saiu) aponta para ela.
    const r = receberObrasColadas(juntada, [c.obra], [{ ...s, id: "rb" }], opcoes);
    expect(r.novas).toEqual([]);
    expect(r.trocas).toEqual({ costa2021: "rb" });
  });

  it("uma obra levada duas vezes entra uma vez", () => {
    const r = receberObrasColadas(null, [costa, costa], [], opcoes);
    expect(r.novas).toHaveLength(1);
  });

  it("o aviso conta o que entrou", () => {
    expect(avisoDasObrasColadas([], [])).toBeNull();
    expect(avisoDasObrasColadas([silva], [])).toBe("A obra Silva (2019) entrou neste trabalho.");
    expect(avisoDasObrasColadas([silva], ["b1"])).toBe("A obra Silva (2019) entrou neste trabalho e na Biblioteca.");
    expect(avisoDasObrasColadas([silva, costa], [])).toBe("2 obras entraram neste trabalho.");
  });
});
