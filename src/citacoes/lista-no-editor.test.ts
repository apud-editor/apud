// A lista de referências dentro do editor (5d-2): cada bloco mostra o que o PDF mostraria nele.

import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import type { ListaPronta, ListasProntas, ReferenciaPronta } from "./lista";
import { blocosDeLista, blocosParaMontar, listasDoEditor } from "./lista-no-editor";

const ref = (id: string): ReferenciaPronta => ({ id, pedacos: [{ texto: `Ref ${id}.` }] });
const lista = (...ids: string[]): ListaPronta => ({ referencias: ids.map(ref) }) as ListaPronta;
const paragrafo: Bloco = { tipo: "paragrafo", trechos: [] } as unknown as Bloco;
const bloco: Bloco = { tipo: "referencias" };

describe("o que cada bloco da lista mostra no editor", () => {
  it("sem nenhuma lista pronta (nada citado), cada bloco fica vazio", () => {
    const r = listasDoEditor({ blocos: [paragrafo, bloco, bloco] }, undefined);
    expect(r.blocos).toEqual([{ estilo: [] }, { estilo: [] }]);
    expect(r.porCapitulo).toBe(false);
    expect(blocosDeLista([paragrafo, bloco, bloco])).toBe(2);
  });

  it("no fim do trabalho: a lista fica no primeiro bloco; um segundo bloco não a repete", () => {
    const prontas: ListasProntas = { porBloco: [{ bloco: 1, lista: lista("a", "b") }], porCapitulo: false };
    const r = listasDoEditor({ blocos: [paragrafo, bloco, paragrafo, bloco] }, prontas);
    expect(r.blocos.map((b) => b.estilo.map((x) => x.id))).toEqual([["a", "b"], []]);
  });

  it("ao fim de cada capítulo: cada bloco tem a sua lista, e as consultadas saem no último", () => {
    const prontas: ListasProntas = {
      porBloco: [
        { bloco: 1, lista: lista("a") },
        { bloco: 3, lista: lista("b", "c") },
      ],
      consultadas: lista("z"),
      porCapitulo: true,
    };
    const r = listasDoEditor({ blocos: [paragrafo, bloco, paragrafo, bloco] }, prontas, "Obras consultadas");
    expect(r.porCapitulo).toBe(true);
    expect(r.blocos.map((b) => [b.estilo.map((x) => x.id), b.consultadas?.map((x) => x.id)])).toEqual([[["a"], undefined], [["b", "c"], ["z"]]]);
  });

  it("só consultadas, sem nenhuma citação: saem no primeiro bloco", () => {
    const prontas: ListasProntas = { porBloco: [], consultadas: lista("z"), porCapitulo: false };
    const r = listasDoEditor({ blocos: [bloco, bloco] }, prontas, "Leituras");
    expect(r.blocos.map((b) => b.consultadas?.map((x) => x.id))).toEqual([["z"], undefined]);
    expect(r.tituloDasConsultadas).toBe("Leituras");
  });
});

describe("a referência da obra no editor (5f-3b)", () => {
  const daObra: Bloco = { tipo: "referenciaDaObra", obra: "silva" } as Bloco;

  it("o bloco da obra também pede a conta do processador (mas não é um bloco de lista)", () => {
    expect(blocosParaMontar([paragrafo, daObra])).toBe(1);
    expect(blocosParaMontar([paragrafo, bloco, daObra])).toBe(2);
    expect(blocosParaMontar([paragrafo])).toBe(0);
    expect(blocosDeLista([paragrafo, daObra])).toBe(0);
  });

  it("cada obra dos blocos chega ao editor com a referência montada, pelo código", () => {
    const prontas: ListasProntas = { porBloco: [], porCapitulo: false, daObra: { silva: lista("silva"), lima: lista("lima") } };
    const r = listasDoEditor({ blocos: [daObra] }, prontas);
    expect(Object.keys(r.daObra).sort()).toEqual(["lima", "silva"]);
    expect(r.daObra.silva?.pedacos).toEqual([{ texto: "Ref silva." }]);
  });

  it("sem lista pronta, nenhuma obra (o bloco mostra o aviso até a conta chegar)", () => {
    expect(listasDoEditor({ blocos: [daObra] }, undefined).daObra).toEqual({});
  });
});
