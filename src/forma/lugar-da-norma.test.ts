import { describe, expect, it } from "vitest";
import { modeloEmbutido } from "../modelos/embutidos";
import { modeloComAjustes } from "../modelos/ajustes";
import { TITULO_REPETIDO, type BlocoNaAbertura, type PecaDaAbertura } from "../documento/modelo";
import { comPecaNoLugarDaNorma, foraDaOrdemDaNorma, lugarDaNorma, quebraFixa, quebrasForaDaNorma } from "./lugar-da-norma";

// R3g-1: o lugar da norma de cada peça da Abertura, que o motor não usa para montar (ele segue a lista),
// mas que diz o que a norma faria: a ordem, a página nova e a quebra que não se tira.
const abnt = modeloEmbutido("ABNT");
/** A ABNT com os resumos sem página nova (como no artigo, em que o resumo vem logo depois do título). */
const resumoSemPagina = modeloComAjustes(abnt, { ABNT: { "Abertura › Resumo › página nova": "não" } });
const quebra: BlocoNaAbertura = { tipo: "quebra" };
const resumo = (idioma: string): PecaDaAbertura => ({ tipo: "resumo", idioma, trechos: [], palavrasChave: [] });
const tipos = (lista: readonly BlocoNaAbertura[]) => lista.map((b) => (b.tipo === "titulo" ? "título repetido" : b.tipo));

describe("o lugar da norma de cada peça", () => {
  it("a ordem é a da NBR 14724 (capa primeiro, sumário por último); a página em branco não tem lugar", () => {
    expect(lugarDaNorma(abnt, "capa").ordem).toBe(0);
    expect(lugarDaNorma(abnt, "sumario").ordem).toBeGreaterThan(lugarDaNorma(abnt, "listaDeSimbolos").ordem!);
    expect(lugarDaNorma(abnt, "resumo").ordem).toBeGreaterThan(lugarDaNorma(abnt, "epigrafe").ordem!);
    expect(lugarDaNorma(abnt, "paginaEmBranco").ordem).toBeUndefined();
  });

  it("a página nova vem do modelo; onde a norma a força (capa, errata, dedicatória...), ela é fixa", () => {
    expect(lugarDaNorma(abnt, "resumo")).toMatchObject({ paginaNova: true, quebraFixa: false });
    expect(lugarDaNorma(resumoSemPagina, "resumo")).toMatchObject({ paginaNova: false, quebraFixa: false });
    for (const tipo of ["capa", "folhaDeRosto", "errata", "folhaDeAprovacao", "dedicatoria", "epigrafe"] as const) {
      expect(lugarDaNorma(resumoSemPagina, tipo), tipo).toMatchObject({ paginaNova: true, quebraFixa: true });
    }
  });

  it("depois de uma peça que ocupa a folha inteira, a quebra é fixa (a página nova sai mesmo sem ela)", () => {
    // A pergunta (a) da R3g-1: tirar a quebra depois da epígrafe ou da dedicatória não junta a página.
    expect(quebraFixa("epigrafe", "resumo", resumoSemPagina)).toBe(true);
    expect(quebraFixa("dedicatoria", "agradecimentos", resumoSemPagina)).toBe(true);
    expect(quebraFixa("capa", "sumario", abnt)).toBe(true);
    // Entre dois resumos, ou entre o resumo e o sumário, ela pode sair.
    expect(quebraFixa("resumo", "resumo", abnt)).toBe(false);
    expect(quebraFixa("resumo", "sumario", abnt)).toBe(false);
  });
});

describe("o que foge da norma na lista", () => {
  it("uma peça depois de outra que a norma põe depois dela está fora da ordem; a página em branco nunca", () => {
    const naOrdem: BlocoNaAbertura[] = [{ tipo: "capa" }, quebra, { tipo: "paginaEmBranco" }, quebra, resumo("pt-BR"), quebra, { tipo: "sumario" }, { ...TITULO_REPETIDO }];
    expect(foraDaOrdemDaNorma(naOrdem)).toEqual([]);
    const sumarioAntes: BlocoNaAbertura[] = [{ tipo: "capa" }, quebra, { tipo: "sumario" }, quebra, resumo("pt-BR"), { ...TITULO_REPETIDO }];
    expect(foraDaOrdemDaNorma(sumarioAntes)).toEqual([4]);
  });

  it("a quebra tirada onde a norma a põe, ou posta onde ela não a põe, foge da norma; a fixa e a primeira peça, nunca", () => {
    const juntos: BlocoNaAbertura[] = [{ tipo: "capa" }, quebra, resumo("pt-BR"), resumo("en"), quebra, { tipo: "sumario" }];
    expect(quebrasForaDaNorma(juntos, abnt)).toEqual([3]);
    expect(quebrasForaDaNorma(juntos, resumoSemPagina)).toEqual([]);
    // Sem a quebra depois da capa: ela é fixa, nada a marcar.
    expect(quebrasForaDaNorma([{ tipo: "capa" }, resumo("pt-BR")], abnt)).toEqual([]);
    // Com o resumo sem página nova pelo modelo, a quebra entre os dois resumos foge da norma.
    expect(quebrasForaDaNorma([{ tipo: "capa" }, quebra, resumo("pt-BR"), quebra, resumo("en")], resumoSemPagina)).toEqual([4]);
  });
});

describe("a peça nova entra no lugar da norma", () => {
  const base: BlocoNaAbertura[] = [{ tipo: "capa" }, quebra, { tipo: "folhaDeRosto" }, quebra, { tipo: "sumario" }, { ...TITULO_REPETIDO }];

  it("antes da primeira peça que a norma põe depois dela, com a quebra antes dela", () => {
    expect(tipos(comPecaNoLugarDaNorma(base, resumo("pt-BR"), abnt))).toEqual(["capa", "quebra", "folhaDeRosto", "quebra", "resumo", "quebra", "sumario", "título repetido"]);
    // Sem página nova pelo modelo, sem a quebra antes dele (a página nova sai assim mesmo: a folha de rosto ocupa a folha).
    expect(tipos(comPecaNoLugarDaNorma(base, resumo("pt-BR"), resumoSemPagina))).toEqual(["capa", "quebra", "folhaDeRosto", "resumo", "quebra", "sumario", "título repetido"]);
  });

  it("no fim das peças, antes do título repetido; num trabalho sem Abertura, sozinha", () => {
    const semSumario: BlocoNaAbertura[] = [{ tipo: "capa" }, quebra, { tipo: "folhaDeRosto" }, { ...TITULO_REPETIDO }];
    expect(tipos(comPecaNoLugarDaNorma(semSumario, { tipo: "sumario" }, abnt))).toEqual(["capa", "quebra", "folhaDeRosto", "quebra", "sumario", "título repetido"]);
    expect(tipos(comPecaNoLugarDaNorma([], { tipo: "capa" }, abnt))).toEqual(["capa"]);
  });

  it("no começo, a peça de baixo ganha a quebra que a norma põe antes dela", () => {
    const soOResumo: BlocoNaAbertura[] = [resumo("pt-BR"), { ...TITULO_REPETIDO }];
    expect(tipos(comPecaNoLugarDaNorma(soOResumo, { tipo: "capa" }, abnt))).toEqual(["capa", "quebra", "resumo", "título repetido"]);
  });

  it("a página em branco entra logo depois da capa", () => {
    expect(tipos(comPecaNoLugarDaNorma(base, { tipo: "paginaEmBranco" }, abnt))).toEqual(["capa", "quebra", "paginaEmBranco", "quebra", "folhaDeRosto", "quebra", "sumario", "título repetido"]);
  });
});
