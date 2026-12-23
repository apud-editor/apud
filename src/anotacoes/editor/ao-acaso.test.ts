// @vitest-environment jsdom
// R15c: as duas páginas ligadas, com tudo o que se faz nelas sorteado (`ao-acaso.ts`).

import { it } from "vitest";
import { aoAcaso } from "./ao-acaso";

it.each(Array.from({ length: 20 }, (_, i) => i + 1))("as duas páginas abertas, sorteio %i", (semente) => aoAcaso(semente, 300, "as duas"));
it.each(Array.from({ length: 10 }, (_, i) => i + 1))("só a do trabalho aberta, sorteio %i", (semente) => aoAcaso(semente, 200, "só o trabalho"));
it.each(Array.from({ length: 10 }, (_, i) => i + 1))("só a da obra aberta, sorteio %i", (semente) => aoAcaso(semente, 200, "só a obra"));

// Com o "+ Anotar" da coluna do editor de trabalhos (R15d).
it.each([["as duas", 10], ["só o trabalho", 6], ["só a obra", 6]] as const)("com o “+ Anotar”, %s", async (arranjo, sementes) => {
  for (let semente = 1; semente <= sementes; semente++) await aoAcaso(semente, 200, arranjo, true);
});

// Com o pop-up "Anotar lendo" salvando e desfazendo no meio (R15e).
it.each([["as duas", 10], ["só o trabalho", 6], ["só a obra", 6]] as const)("com o pop-up, %s", async (arranjo, sementes) => {
  for (let semente = 1; semente <= sementes; semente++) await aoAcaso(semente, 200, arranjo, true, true);
});

// Os que o Projeto achou com mais sorteios (PR 280).
it("o Ctrl+Z não trava com a mesma anotação duas vezes na página", () => aoAcaso(5459, 200, "só o trabalho"));
it("nem com as duas páginas abertas", () => aoAcaso(1089, 300, "as duas"));
it("a página da obra que volta por um Ctrl+Z, depois de vazia, diz o mesmo que o trabalho", () => aoAcaso(1033, 300, "as duas"));
// E os que as 500 sementes de cada arranjo acharam depois.
it.each([260, 277])("o que volta no trabalho não fica ligado a uma anotação que não existe mais, sorteio %i", (semente) => aoAcaso(semente, 300, "as duas"));
it.each([[238, "as duas"], [324, "só a obra"], [491, "só a obra"], [252, "só o trabalho"]] as const)("nada congela com só linhas vazias selecionadas, sorteio %i, %s", (semente, arranjo) => aoAcaso(semente, 300, arranjo));
