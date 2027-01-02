// As frases embaixo das opções da R27o-7: onde a tela não mostra o que mudou, a linha diz.

import { expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { explicacaoDaLinha } from "./exemplos-do-painel";

const com = (ajustes: Record<string, string> = {}) => carregarNorma("abnt.txt", ajustes).modelo;

it("o lugar no trabalho diz onde elas saem e que a tela não muda; no texto, nada", () => {
  expect(explicacaoDaLinha(com(), "ilustracoes.figura", "lugar no trabalho", "no texto")).toBeUndefined();
  expect(explicacaoDaLinha(com(), "ilustracoes.tabela", "lugar no trabalho", "no fim do trabalho")).toContain("Na tela, nada muda de lugar");
  expect(explicacaoDaLinha(com(), "ilustracoes.figura", "lugar no trabalho", "só as legendas no fim")).toContain("as imagens ficam de fora do PDF e do Word");
});

it("com as figuras no fim, o lugar na página diz que só vale para as do texto", () => {
  expect(explicacaoDaLinha(com(), "ilustracoes.figura", "lugar na página", "onde está no texto")).toBeUndefined();
  expect(explicacaoDaLinha(com({ "Ilustrações › Figura › lugar no trabalho": "no fim do trabalho" }), "ilustracoes.figura", "lugar na página", "onde está no texto")).toBe("Só vale para as figuras que ficam no texto.");
});

it("a forma do número mostra um exemplo, com o capítulo quando ele entra; em arábicos, nada", () => {
  expect(explicacaoDaLinha(com(), "ilustracoes.tabela", "forma do número", "arábicos")).toBeUndefined();
  expect(explicacaoDaLinha(com(), "ilustracoes.tabela", "forma do número", "romanos")).toBe("Ex.: Tabela II.");
  expect(explicacaoDaLinha(com(), "ilustracoes.figura", "forma do número", "letras")).toBe("Ex.: Figura B.");
  expect(explicacaoDaLinha(com({ "Ilustrações › numeração": "por capítulo" }), "ilustracoes.tabela", "forma do número", "romanos")).toBe("Ex.: Tabela 3.II. O número do capítulo não muda.");
});
