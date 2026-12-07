// Achar a lei pelo número (5g-3): o tipo e o número escritos de vários
// jeitos, o da obra cadastrada e os escritos numa frase.

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { chaveDaObra, designacaoNoFim, designacoesNoTexto } from "./pelo-numero";

const brasil = [{ instituicao: "Brasil" }];
const lei: Referencia = { id: "brasil2019", tipo: "lei", autores: brasil, titulo: "Lei nº 13.840, de 5 de junho de 2019", data: { ano: 2019 } };
const cf: Referencia = { id: "brasil1988", tipo: "lei", autores: brasil, titulo: "[Constituição (1988)]. Constituição da República Federativa do Brasil", data: { ano: 1988 } };
const decreto: Referencia = { id: "brasil1990", tipo: "lei", autores: brasil, titulo: "Decreto nº 8.080, de 1 de janeiro de 1990.", data: { ano: 1990 } };
const sus: Referencia = { id: "brasil1990b", tipo: "lei", autores: brasil, titulo: "Lei nº 8.080, de 19 de setembro de 1990", data: { ano: 1990 } };
const re: Referencia = { id: "stf2003", tipo: "jurisprudencia", autores: [{ instituicao: "Supremo Tribunal Federal", jurisdicao: "Brasil" }], titulo: "Recurso Extraordinário 313060/SP", data: { ano: 2003 } };
const nbr: Referencia = { id: "abnt2018", tipo: "norma-tecnica", autores: [{ instituicao: "Associação Brasileira de Normas Técnicas", sigla: "ABNT" }], numero: "ABNT NBR 6023:2018", titulo: "Informação e documentação", data: { ano: 2018 } };
const livro: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Lei nº 13.840 comentada", data: { ano: 2019 } };

const chaves = (texto: string) => designacoesNoTexto(texto).map((d) => d.chave);

describe("o tipo e o número da obra cadastrada", () => {
  it("pelo título na lei e na decisão, pelo número na norma técnica", () => {
    expect(chaveDaObra(lei)).toBe("lei|13840");
    expect(chaveDaObra(re)).toBe("re|313060");
    expect(chaveDaObra(nbr)).toBe("nbr|6023");
    // Sem o número, a norma não tem chave.
    expect(chaveDaObra({ ...nbr, numero: undefined })).toBeNull();
  });

  it("a Lei 8.080 não é o Decreto 8.080", () => {
    expect(chaveDaObra(sus)).toBe("lei|8080");
    expect(chaveDaObra(decreto)).toBe("decreto|8080");
  });

  it("a Constituição, pela palavra; os outros tipos de obra não têm chave", () => {
    expect(chaveDaObra(cf)).toBe("constituicao");
    expect(chaveDaObra(livro)).toBeNull();
    expect(chaveDaObra(undefined)).toBeNull();
  });
});

describe("os escritos numa frase", () => {
  it("todas as grafias do número dão a mesma lei", () => {
    for (const t of ["Lei nº 13.840", "Lei n. 13.840", "Lei 13.840", "Lei nº 13.840/2019", "Lei 13840", "lei n° 13.840", "LEI Nº 13.840, DE 5 DE JUNHO DE 2019"]) {
      expect(chaves(`De acordo com a ${t}, o tratamento`), t).toEqual(["lei|13840"]);
    }
  });

  it("decreto, súmula, norma técnica e decisões", () => {
    expect(chaves("o Decreto nº 7.508 e o Decreto-Lei 2.848")).toEqual(["decreto|7508", "dl|2848"]);
    expect(chaves("a Súmula 333 e a Súmula Vinculante 13")).toEqual(["sumula|333", "sv|13"]);
    expect(chaves("a NBR 6023 e a ABNT NBR 10520:2023")).toEqual(["nbr|6023", "nbr|10520"]);
    expect(chaves("o Recurso Extraordinário 313060/SP e o RE 313.060")).toEqual(["re|313060", "re|313060"]);
    expect(chaves("a Lei Complementar 101")).toEqual(["lc|101"]);
  });

  it("a Constituição, pela palavra, com ou sem acento", () => {
    expect(chaves("a Constituição Federal e a constituicao")).toEqual(["constituicao", "constituicao"]);
    expect(chaves("a Emenda Constitucional 95")).toEqual(["ec|95"]);
  });

  it("na ordem do texto, com onde começam", () => {
    const t = "A Lei nº 8.080 e o Decreto nº 7.508 dizem";
    expect(designacoesNoTexto(t)).toEqual([
      { chave: "lei|8080", de: t.indexOf("Lei") },
      { chave: "decreto|7508", de: t.indexOf("Decreto") },
    ]);
  });

  it("o que não é tipo e número não conta", () => {
    expect(chaves("a lei diz, em 2019, que a Superlei 13840 e o livro 12")).toEqual([]);
    expect(chaves("13.840")).toEqual([]);
  });
});

describe("no fim do que se digita no @", () => {
  it("o tipo e o número no fim", () => {
    for (const t of ["lei 13840", "como diz a Lei nº 13.840", "sumula 333", "nbr 6023", "decreto 7508", "lei nº 11.340, de 7 de agosto de 2006"]) expect(designacaoNoFim(t), t).toBe(true);
    expect(designacaoNoFim("silva 15")).toBe(false);
    expect(designacaoNoFim("a Superlei 13840")).toBe(false);
  });
});
