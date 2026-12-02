// A lista de referências dentro do editor (5d-2): cada bloco mostra o que o PDF mostraria nele.

import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import type { ListaPronta, ListasProntas, ReferenciaPronta } from "./lista";
import { blocosDeLista, listasDoEditor } from "./lista-no-editor";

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
