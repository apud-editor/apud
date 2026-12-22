// O bloco de dados do alto do Markdown (16c). Aqui, o que a revisão do motor achou (A-D20): um cabeçalho
// pequeno, com apelidos (&a, *a) de dentro de apelidos, vira uma estrutura gigante quando o aviso a escreve.

import { describe, expect, it } from "vitest";
import { lerOCabecalho } from "./cabecalho";

/** Uma "bomba de apelidos": cada nível repete o de antes 9 vezes, e 8 níveis dão uns 387 milhões de itens. */
function bombaDeApelidos(niveis: number): string {
  const nomes = "abcdefghijklmnop";
  const linhas = ['a: &a ["lol","lol","lol","lol","lol","lol","lol","lol","lol"]'];
  for (let i = 1; i < niveis; i++) linhas.push(`${nomes[i]}: &${nomes[i]} [${Array(9).fill("*" + nomes[i - 1]).join(",")}]`);
  linhas.push("title: Um título", "author: Ana Souza");
  return linhas.join("\n");
}

describe("o bloco de dados do alto (A-D20)", () => {
  it("um cabeçalho de 350 bytes com apelidos dentro de apelidos não trava a tela nem dá erro: os dados simples entram", () => {
    const yaml = bombaDeApelidos(9);
    expect(yaml.length).toBeLessThan(500);
    const antes = performance.now();
    const lido = lerOCabecalho(yaml);
    expect(performance.now() - antes).toBeLessThan(500);
    expect(lido.dados).toMatchObject({ titulo: "Um título", autores: ["Ana Souza"] });
    // O que o programa não tem aparece na conferência, com o texto curto.
    const avisos = lido.avisos.filter((a) => a.rotulo === "Dado do alto do arquivo que o programa não tem");
    expect(avisos.length).toBeGreaterThan(0);
    for (const a of avisos) expect((a.detalhe ?? "").length).toBeLessThanOrEqual(160);
  });

  it("um valor de lista com poucos itens continua aparecendo inteiro na conferência", () => {
    const lido = lerOCabecalho("tags: [um, dois, tres]\nanexos:\n  - a: 1\n  - b: 2\ntitle: X");
    const detalhes = lido.avisos.map((a) => a.detalhe);
    expect(detalhes).toContain("tags: um, dois, tres");
    expect(detalhes).toContain('anexos: {"a":1}, {"b":2}');
  });

  it("um cabeçalho enorme (mais de 64 KB) não é lido: o texto entra sem os dados, e a conferência diz", () => {
    const grande = "title: Um título\n" + Array.from({ length: 4000 }, (_, i) => `chave${i}: ${"x".repeat(20)}`).join("\n");
    expect(grande.length).toBeGreaterThan(64 * 1024);
    const lido = lerOCabecalho(grande);
    expect(lido.dados).toEqual({});
    expect(lido.avisos.map((a) => a.rotulo)).toEqual(["O bloco de dados do alto do arquivo (não consegui ler)"]);
  });
});
