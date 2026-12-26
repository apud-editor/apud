// A forma da própria Lista de referências no painel (5c-2): a fonte, o tamanho
// e o alinhamento, que a 5c-1 fez por dentro. Na lista, cada
// um é uma linha, que escreve só na lista.

import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { painelDoElemento } from "./painel";

const linhas = (arquivo: string, elemento: string) => painelDoElemento(carregarModelo(arquivo), carregarModelo(arquivo), elemento).secoes[0].abas.aparência;

describe("a forma da Lista de referências no painel", () => {
  it("a fonte, o tamanho e o alinhamento, vindos do Texto, nas duas normas", () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const l = linhas(arquivo, "referencias");
      expect(l.map((x) => x.propriedade)).toEqual(expect.arrayContaining(["fonte", "tamanho", "alinhamento"]));
      const tamanho = l.find((x) => x.propriedade === "tamanho")!;
      expect(tamanho).toMatchObject({ valor: "12 pt", onde: "texto", todosEm: "referencias" });
    }
    // No Texto da APA, a fonte e o tamanho também são duas linhas (R22b).
    expect(linhas("apa.txt", "texto").map((x) => x.propriedade)).toEqual(expect.arrayContaining(["fonte", "tamanho"]));
  });
});
