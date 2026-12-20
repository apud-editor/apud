// R7u-4: a ordem das obras na lista do "@" quando há busca: primeiro o nome (sobrenome ou entidade) que começa pelo que foi
// digitado, depois a palavra do título que começa assim, depois o resto do que a busca acha. Antes, "@si" punha "Brasil (2001)"
// antes de "Silva", e "@cos" punha "Dias e Lopes" (por causa de "Psicossocial") antes de "Costa".

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { obrasDoArroba } from "./rapida";
import { obrasDaBibliotecaNoArroba, obrasDoPontoEVirgula } from "../editor/arroba";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";

const pessoa = (sobrenome: string) => ({ sobrenome, prenomes: "Ana" });
const livro = (id: string, autores: Referencia["autores"], titulo: string, ano = 2020): Referencia => ({ id, tipo: "livro", autores, titulo, data: { ano } }) as unknown as Referencia;

const brasil = livro("brasil", [{ instituicao: "Brasil" }] as never, "Constituição da República", 2001);
const silva = livro("silva", [pessoa("Silva")], "Um livro", 2019);
const dias = livro("dias", [pessoa("Dias"), pessoa("Lopes")], "Saúde psicossocial na escola", 2018);
const costa = livro("costa", [pessoa("Costa")], "Outro livro", 2021);
const passos = livro("passos", [pessoa("Passos")], "Silvicultura no Brasil", 2010);
const todas = [brasil, silva, dias, costa, passos];
const ids = (rs: Referencia[]) => rs.map((r) => r.id);

describe("a ordem da lista do @ com busca (R7u-4)", () => {
  it("“si”: o sobrenome Silva vem antes de Brasil, que só tem “si” no meio", () => {
    expect(ids(obrasDoArroba(todas, "si"))).toEqual(["silva", "passos", "brasil", "dias"]);
  });

  it("“sil”: o sobrenome, depois a palavra do título (Silvicultura), e nenhuma obra some", () => {
    const r = ids(obrasDoArroba(todas, "sil"));
    expect(r[0]).toBe("silva");
    expect(r[1]).toBe("passos");
    expect(r.slice().sort()).toEqual(ids(todas.filter((o) => ["silva", "passos", "brasil"].includes(o.id))).sort());
  });

  it("“cos”: Costa vem antes de Dias e Lopes (que só tem “cos” em Psicossocial)", () => {
    expect(ids(obrasDoArroba(todas, "cos"))).toEqual(["costa", "dias"]);
  });

  it("o nome da entidade que começa pelo que foi digitado conta como autor", () => {
    expect(ids(obrasDoArroba(todas, "bra"))[0]).toBe("brasil");
  });

  it("as mais citadas ficam na frente dentro de cada grupo, e o empate fica na ordem da gaveta", () => {
    const silvaB = livro("silva-b", [pessoa("Silva")], "Outro de Silva", 2015);
    const vezes = new Map([["silva-b", 2], ["passos", 9], ["brasil", 5]]);
    // O grupo do sobrenome (Silva, Silva-b) vem inteiro antes do grupo do título (Passos) e do resto (Brasil), mesmo que estes sejam mais citados.
    expect(ids(obrasDoArroba([...todas, silvaB], "si", vezes))).toEqual(["silva-b", "silva", "passos", "brasil", "dias"]);
  });

  it("com mais de uma palavra, vale a melhor colocação entre elas", () => {
    expect(ids(obrasDoArroba(todas, "livro sil"))).toEqual(["silva"]);
    expect(ids(obrasDoArroba([silva, costa], "livro co"))[0]).toBe("costa");
  });

  it("W16 (R9b): o primeiro autor que começa pelo digitado vem antes do segundo autor, mesmo menos citado", () => {
    const cunda = livro("cunda", [pessoa("Cunda"), pessoa("Silva")], "Clínica de rua", 2020);
    const vezes = new Map([["cunda", 7]]);
    // Silva primeiro autor; depois Cunda e Silva (Silva é o segundo); depois o título (Silvicultura); depois o resto (Brasil).
    expect(ids(obrasDoArroba([...todas, cunda], "silva", vezes))).toEqual(["silva", "cunda"]);
    expect(ids(obrasDoArroba([...todas, cunda], "sil", vezes))).toEqual(["silva", "cunda", "passos", "brasil"]);
  });

  it("sem busca, a lista fica como está (a ordem da gaveta)", () => {
    expect(ids(obrasDoArroba(todas, ""))).toEqual(["brasil", "costa", "dias", "passos", "silva"]);
  });

  it("o “;” segue a mesma ordem (já só aceita o começo do sobrenome do primeiro autor)", () => {
    expect(ids(obrasDoPontoEVirgula(todas, "cos"))).toEqual(["costa"]);
  });

  it("as obras da biblioteca seguem a mesma ordem, cada uma no seu grupo", () => {
    const daBib = todas.map((obra) => ({ codigo: obra.id, revisao: 1, obra }) as unknown as ObraDaBiblioteca);
    expect(obrasDaBibliotecaNoArroba(daBib, [], "si").map((o) => o.obra.id)).toEqual(["silva", "passos", "brasil", "dias"]);
  });
});
