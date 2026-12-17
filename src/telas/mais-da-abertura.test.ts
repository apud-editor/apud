// O "+" entre os cartões da Abertura (R6c): cada vão oferece só o que a norma põe ali, a página em branco e a quebra.
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { adicionarAAbertura, type Abertura } from "../documento/modelo";
import { opcoesEntreOsCartoes } from "./mais-da-abertura";

const abnt = carregarModelo("abnt.txt");
const vazia: Abertura = { blocos: [], guardados: [], semIdentificacao: false };
const com = (...tipos: Parameters<typeof adicionarAAbertura>[1][]) => tipos.reduce((a, t) => adicionarAAbertura(a, t, t === "resumo" ? "pt-BR" : undefined), vazia);
const rotulos = (vao: ReturnType<typeof opcoesEntreOsCartoes>[number]) => vao.map((o) => o.rotulo);

describe("o “+” entre os cartões", () => {
  it("cada elemento aparece só no vão onde a norma o põe", () => {
    const a = com("capa", "folhaDeRosto", "sumario");
    const vaos = opcoesEntreOsCartoes(a, abnt);
    expect(vaos).toHaveLength(4);
    // Antes da capa: nada da norma (a capa é a primeira), nem página em branco (ela se prende ao cartão de cima).
    expect(vaos[0]).toEqual([]);
    // Entre a capa e a folha de rosto: só a página em branco (a errata vem depois da folha de rosto).
    expect(rotulos(vaos[1])).toEqual(["Página em branco"]);
    // Entre a folha de rosto e o sumário: a ficha, a errata, a dedicatória, os resumos...
    expect(rotulos(vaos[2])).toEqual(expect.arrayContaining(["Ficha catalográfica", "Errata", "Dedicatória", "Agradecimentos", "Página em branco"]));
    expect(rotulos(vaos[3])).toEqual(["Página em branco"]);
    expect(rotulos(vaos[2])).toContain("Resumo (Português)");
    // As listas de uma espécie só (são muitas) ficam no "+ Adicionar"; no "+", a de todas as ilustrações.
    expect(rotulos(vaos[2])).toContain("Lista de ilustrações");
    expect(rotulos(vaos[2])).not.toContain("Lista de gráficos");
    // Um elemento aparece num vão só.
    const todos = vaos.flatMap(rotulos).filter((r) => r !== "Página em branco");
    expect(new Set(todos).size).toBe(todos.length);
  });

  it("o elemento escolhido cai mesmo naquele vão", () => {
    const a = com("capa", "folhaDeRosto", "sumario");
    const vaos = opcoesEntreOsCartoes(a, abnt);
    for (const [k, vao] of vaos.entries())
      for (const o of vao) {
        if (o.tipo !== "elemento") continue;
        const nova = adicionarAAbertura(a, o.elemento, o.idioma, o.rotulos, o.especie);
        expect(nova.blocos.findIndex((b, i) => b !== a.blocos[i]), o.rotulo).toBe(k);
      }
  });

  it("“Outro idioma…” fica só no “+ Adicionar” (pede o título); o resumo que já está não volta a ser oferecido", () => {
    const a = com("capa", "resumo");
    const nomes = opcoesEntreOsCartoes(a, abnt).flatMap(rotulos);
    expect(nomes.some((n) => n.includes("Outro idioma"))).toBe(false);
    expect(nomes).not.toContain("Resumo (Português)");
    expect(nomes).toContain("Resumo (Inglês)");
  });

  it("a quebra de página aparece antes de um cartão que pode ficar na mesma página do de cima e hoje fica", () => {
    const a = com("capa", "resumo", "sumario");
    const iResumo = a.blocos.findIndex((b) => b.tipo === "resumo");
    const iSumario = a.blocos.findIndex((b) => b.tipo === "sumario");
    const semQuebra: Abertura = { ...a, blocos: a.blocos.map((b, i) => (i === iSumario ? { ...b, excecoes: { "página nova": "não" } } : b)) };
    const vaos = opcoesEntreOsCartoes(semQuebra, abnt);
    expect(vaos[iSumario].some((o) => o.tipo === "quebra" && o.antesDe === iSumario)).toBe(true);
    // Com a quebra (o modelo põe), não há o que pôr.
    expect(opcoesEntreOsCartoes(a, abnt)[iSumario].some((o) => o.tipo === "quebra")).toBe(false);
    // Depois da capa, a quebra é fixa: nunca é oferecida.
    expect(vaos[iResumo].some((o) => o.tipo === "quebra")).toBe(false);
  });
});
