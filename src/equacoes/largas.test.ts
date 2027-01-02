// R27o-6 (item 49): a marca da equação larga pergunta ao motor do PDF, e só com as equações que talvez não caibam.
import { describe, expect, it } from "vitest";
import { documentoVazio, type Bloco } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import { soAsQueTalvezNaoCaibam } from "./largas";

const eq = (formula: string) => ({ tipo: "equacao", formula }) as Bloco;
const par = { tipo: "paragrafo", trechos: [{ texto: "Texto." }] } as Bloco;
const COMPRIDA = Array.from({ length: 30 }, (_, i) => `x_{${i}}`).join("+");

describe("as equações que talvez não caibam", () => {
  it("só as compridas vão ao motor, com o lugar delas no texto", () => {
    const r = soAsQueTalvezNaoCaibam({ ...documentoVazio(), blocos: [par, eq("a=b"), par, eq(COMPRIDA)] });
    expect(r?.lugares).toEqual([3]);
    expect(textoDe(r!.doc)).toEqual([eq(COMPRIDA)]);
  });
  it("sem nenhuma, não há o que perguntar", () => {
    expect(soAsQueTalvezNaoCaibam({ ...documentoVazio(), blocos: [par, eq("a=b")] })).toBeNull();
  });
  it("a página deitada vai junto: o que cabe deitado não leva a marca", () => {
    const deitada = { ...eq(COMPRIDA), deitada: true } as Bloco;
    expect(textoDe(soAsQueTalvezNaoCaibam({ ...documentoVazio(), blocos: [deitada] })!.doc)).toEqual([deitada]);
  });
});
