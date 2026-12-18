// A tabela de Idiomas no Editor de modelo (3n-4d): os grupos, "sem tradução", o que o modelo escreve, o "Alterado" e a busca.

import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import { modeloNoIdioma } from "../modelos/idiomas";
import { GRUPOS_DE_PALAVRAS } from "../modelos/palavras-dos-idiomas";
import { valorEfetivo } from "../modelos/herdar";
import { buscarRegras, elementosAlterados, itemDoIndice, ASSUNTOS } from "./editor-de-modelo";
import { ehTabelaDeIdioma, ELEMENTOS_DOS_IDIOMAS, escritaDoCampo, gruposDoIdioma, tituloDoGrupo } from "./idiomas-do-modelo";

const apa = carregarModelo("apa.txt");
const revista = () => modeloAPartirDe(apa, "Revista X", { codigo: "m-1a2b3c4d", data: "08/12/2026" });
const linha = (grupos: ReturnType<typeof gruposDoIdioma>, propriedade: string) => grupos.flatMap((g) => g.linhas).find((l) => l.propriedade === propriedade)!;

describe("o assunto Idiomas", () => {
  it("tem um item para cada idioma que tem tabela (o português não tem), com o nome do idioma", () => {
    const h = ASSUNTOS.find((m) => m.id === "idiomas")!;
    expect(h.nome).toBe("Idiomas");
    expect(h.itens.map((i) => i.nome)).toEqual(["Inglês", "Espanhol", "Francês", "Italiano", "Alemão"]);
    expect(h.itens.map((i) => i.elemento)).toEqual(ELEMENTOS_DOS_IDIOMAS);
    expect(itemDoIndice("idiomas.frances")?.nome).toBe("Francês");
    expect(ELEMENTOS_DOS_IDIOMAS.every(ehTabelaDeIdioma)).toBe(true);
    expect(ehTabelaDeIdioma("paragrafo")).toBe(false);
  });
});

describe("os grupos da tabela de um idioma", () => {
  const grupos = gruposDoIdioma(apa, apa, "idiomas.ingles", "APA");

  it("começam pelas datas e seguem os grupos do arquivo do modelo, sem a explicação entre parênteses", () => {
    expect(grupos[0]).toMatchObject({ titulo: "Datas" });
    expect(grupos[0].linhas.map((l) => l.rotulo)).toEqual(["Data por extenso", "Mês e ano", "Meses por extenso"]);
    expect(grupos.slice(1).map((g) => g.titulo)).toEqual(GRUPOS_DE_PALAVRAS.map((g) => tituloDoGrupo(g.grupo)));
    expect(grupos.every((g) => !g.titulo.includes("("))).toBe(true);
    // Toda palavra da lista está numa linha, uma vez só.
    const todas = grupos.slice(1).flatMap((g) => g.linhas.map((l) => l.propriedade));
    expect(todas).toEqual(GRUPOS_DE_PALAVRAS.flatMap((g) => [...g.palavras]));
  });

  it("cada linha mostra a palavra em português e a tradução, e as datas, o molde", () => {
    expect(linha(grupos, "Sumário")).toMatchObject({ rotulo: "Sumário", valor: "Contents", campo: "Contents", alterado: false });
    expect(linha(grupos, "data por extenso")).toMatchObject({ valor: "{mês} {dia}, {ano}", campo: "{mês} {dia}, {ano}" });
    expect(linha(grupos, "meses por extenso").campo.startsWith("January, February")).toBe(true);
  });

  it("uma palavra que fica como está aparece sem tradução (campo vazio)", () => {
    expect(linha(grupos, "Errata")).toMatchObject({ valor: "Errata", campo: "" });
    // Uma palavra que tem tradução mostra a tradução.
    expect(linha(gruposDoIdioma(apa, apa, "idiomas.alemao", "APA"), "Sumário").campo).not.toBe("");
  });

  it("toda palavra de todo idioma tem linha com valor (nenhum campo some por falta de valor)", () => {
    for (const e of ELEMENTOS_DOS_IDIOMAS) for (const g of gruposDoIdioma(apa, apa, e, "APA")) for (const l of g.linhas) expect(l.valor, `${e}: ${l.propriedade}`).not.toBe("");
  });
});

describe("escrever no modelo", () => {
  it("o campo vazio escreve a própria palavra (sem tradução), e um texto escreve o texto", () => {
    expect(escritaDoCampo("Sumário", "", false)).toBe("Sumário");
    expect(escritaDoCampo("Sumário", "   ", false)).toBe("Sumário");
    expect(escritaDoCampo("Sumário", " Table of contents ", false)).toBe("Table of contents");
    // Uma data vazia não vira a própria palavra: o modelo recusa (um molde precisa de valor).
    expect(escritaDoCampo("data por extenso", "", true)).toBe("");
  });

  it("uma tradução do modelo vale no trabalho em inglês, acende o Alterado e o “Voltar” traz a de cima", () => {
    const r = mudarNoModelo(apa, revista(), "idiomas.ingles", [["Sumário", "Table of contents"]]);
    if (!r.ok) throw new Error(r.erro);
    const meu = porCimaDe(apa, r.modelo);
    const grupos = gruposDoIdioma(meu, apa, "idiomas.ingles", "Revista X");
    expect(linha(grupos, "Sumário")).toMatchObject({ valor: "Table of contents", alterado: true, doDeCima: "Contents" });
    expect(linha(grupos, "Referências").alterado).toBe(false);
    expect(elementosAlterados(apa, meu).has("idiomas.ingles")).toBe(true);
    expect(elementosAlterados(apa, meu).has("idiomas.espanhol")).toBe(false);
    // O PDF em inglês usa a tradução do modelo.
    expect(valorEfetivo(modeloNoIdioma(meu, "en"), "abertura.sumario", "título")?.texto).toMatch(/table of contents/i);
    // Voltar: escrever o valor de cima tira a escrita do modelo.
    const volta = mudarNoModelo(apa, r.modelo, "idiomas.ingles", [["Sumário", "Contents"]]);
    if (!volta.ok) throw new Error(volta.erro);
    const depois = gruposDoIdioma(porCimaDe(apa, volta.modelo), apa, "idiomas.ingles", "Revista X");
    expect(linha(depois, "Sumário")).toMatchObject({ valor: "Contents", alterado: false });
    expect(elementosAlterados(apa, porCimaDe(apa, volta.modelo)).has("idiomas.ingles")).toBe(false);
  });

  it("“sem tradução”: a palavra sai como no modelo, em português, no trabalho em inglês", () => {
    const r = mudarNoModelo(apa, revista(), "idiomas.ingles", [["Sumário", escritaDoCampo("Sumário", "", false)]]);
    if (!r.ok) throw new Error(r.erro);
    const meu = porCimaDe(apa, r.modelo);
    expect(linha(gruposDoIdioma(meu, apa, "idiomas.ingles", "Revista X"), "Sumário")).toMatchObject({ campo: "", alterado: true });
    expect(valorEfetivo(modeloNoIdioma(meu, "en"), "abertura.sumario", "título")?.texto).toMatch(/sum[aá]rio/i);
  });

  it("um molde de data sem valor é recusado, e o modelo fica como estava", () => {
    const r = mudarNoModelo(apa, revista(), "idiomas.ingles", [["data por extenso", escritaDoCampo("data por extenso", "", true)]]);
    expect(r.ok).toBe(false);
  });

  it("os doze meses: menos de doze é recusado", () => {
    expect(mudarNoModelo(apa, revista(), "idiomas.ingles", [["meses por extenso", "January, February"]]).ok).toBe(false);
  });
});

describe("a busca acha as palavras dos idiomas", () => {
  it("pela palavra em português ou pela tradução, com o idioma no nome, e leva a linha dela", () => {
    const achados = buscarRegras(apa, apa, "contents");
    expect(achados).toContainEqual({ elemento: "idiomas.ingles", linha: "Sumário", rotulo: "Sumário (Inglês)", onde: "Idiomas · Inglês" });
    const porPalavra = buscarRegras(apa, apa, "sumário").filter((a) => a.elemento.startsWith("idiomas."));
    expect(porPalavra.map((a) => a.elemento).sort()).toEqual([...ELEMENTOS_DOS_IDIOMAS].sort());
  });

  it("o nome do idioma acha o idioma, não as cem palavras dele", () => {
    const achados = buscarRegras(apa, apa, "francês");
    expect(achados.filter((a) => a.elemento === "idiomas.frances")).toEqual([{ elemento: "idiomas.frances", rotulo: "Francês", onde: "Idiomas" }]);
  });
});
