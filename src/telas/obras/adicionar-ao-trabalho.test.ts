import { describe, expect, it } from "vitest";
import { escreverConferido, lerArquivoSemDerrubar, type Trabalho } from "../../arquivos/formato";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../../biblioteca/biblioteca";
import { documentoVazio, type Referencia } from "../../documento/modelo";
import { modeloEmbutido } from "../../modelos/embutidos";
import { adicionarAoTrabalho, avisoDasAdicionadas } from "./adicionar-ao-trabalho";

const T = "2026-12-01T10:00:00.000Z";
const AGORA = "2026-12-02T10:00:00.000Z";
const livro = (id: string, sobrenome: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo: `Livro de ${sobrenome}`, data: { ano: 2019 } }) as Referencia;

describe("Adicionar a um trabalho (M-48)", () => {
  it("as obras entram no arquivo do trabalho, ligadas à Biblioteca; a que ele já tinha não repete", async () => {
    let b: Biblioteca = BIBLIOTECA_VAZIA;
    const doOutro: Referencia[] = [];
    let s = 0.03;
    for (const r of [livro("a", "Silva"), livro("b", "Costa"), livro("c", "Lima")]) {
      const g = gravarNaBiblioteca(b, r, { trabalho: "outro", doTrabalho: doOutro, agora: AGORA, sorteio: () => (s = (s + 0.171) % 1) });
      b = g.biblioteca;
      doOutro.push(g.obra);
    }
    const trabalho: Trabalho = { nome: "Artigo", modelo: modeloEmbutido("ABNT")!, ajustes: {}, criadoEm: T, modificadoEm: T, documento: { ...documentoVazio(), referencias: [{ ...doOutro[0], id: "silva" }] } };
    let texto = escreverConferido(trabalho);
    const guarda = { ler: async () => texto, guardarCopia: async () => "", salvar: async (_: string, t: string) => void (texto = t) };
    const feito = await adicionarAoTrabalho(guarda, "Artigo.apud", b.obras);
    expect(feito).toEqual({ entraram: 2, jaTinha: 1 });
    const r = lerArquivoSemDerrubar(texto);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.referencias.map((x) => x.titulo)).toEqual(["Livro de Silva", "Livro de Costa", "Livro de Lima"]);
    expect(r.trabalho.documento.referencias.every((x) => x.biblioteca?.codigo)).toBe(true);
    expect(avisoDasAdicionadas(feito, "Artigo")).toBe("2 obras entraram em “Artigo”. A outra já estava lá.");
    expect(avisoDasAdicionadas({ entraram: 1, jaTinha: 0 }, "Artigo")).toBe("1 obra entrou em “Artigo”.");
    expect(avisoDasAdicionadas({ entraram: 0, jaTinha: 1 }, "Artigo")).toBe("A obra já estava em “Artigo”.");
  });
});
