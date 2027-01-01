// As listas do alto do trabalho (R27o-1, itens 9 e 9b): o número da página nunca fica sozinho na linha de baixo, à esquerda, e a
// primeira linha de cada entrada começa onde começam as seguintes. Com títulos de todo tamanho, para a linha encher até o fim.

import { describe, expect, it } from "vitest";
import { LARGURA_A4, lerPdf, linhas, montarNoModeloDaPessoa, type Pedaco } from "../../scripts/pdf-de-teste";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";
import type { Bloco } from "../documento/modelo";

// Os mais compridos primeiro: a "Tabela 1", de número mais estreito, tem de ter a segunda linha.
const TAMANHOS = Array.from({ length: 36 }, (_, i) => 35 - i);
/** Um título de uma linha e pouco: cada um tem uma ou duas letras a mais do que o de antes. */
const titulo = (i: number) => `Distribuição do tempo de atendimento por turno ${"mi".repeat(1 + (i % 12)).slice(0, 1 + (i % 12))} ${"nível ".repeat(1 + 2 * Math.floor(i / 12))}fim`;
const tabela = (i: number): Bloco => ({ tipo: "tabela", id: `tab-${i}`, titulo: [{ texto: titulo(i) }], cabecalho: 1, linhas: [[[{ texto: "a" }]], [[{ texto: "b" }]]], fonte: [{ texto: "Fonte" }] }) as Bloco;

const comListas = (d: DocumentoDeAntes): DocumentoDeAntes => ({
  ...d,
  blocos: TAMANHOS.flatMap((i): Bloco[] => [{ tipo: "titulo", nivel: 1 + (i % 3), trechos: [{ texto: titulo(i) }] } as Bloco, { ...tabela(i) }]),
  abertura: { ...d.abertura, blocos: [{ tipo: "listaDeTabelas" }, { tipo: "sumario" }] },
});

describe.each([
  ["com o pontilhado", []],
  ["sem ligação nenhuma", [["abertura.listas", "ligação até a página", "nenhuma"], ["abertura.sumario", "ligação até a página", "nenhuma"]]],
] as [string, [string, string, string][]][])("as páginas das listas e do sumário, %s", (_, regras) => {
  it("nenhum número de página fica sozinho à esquerda, e as linhas de cada entrada começam no mesmo lugar", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", regras, comListas));
    const doAlto = pdf.slice(0, pdf.inicio).map(linhas);
    const todas = doAlto.flat();
    expect(todas.filter((l) => /^Tabela \d/.test(l.texto)).length).toBe(TAMANHOS.length);
    expect(todas.filter((l) => /^[\d\s.]+$/.test(l.texto) && /\d/.test(l.texto) && l.fim < LARGURA_A4 / 2)).toEqual([]);
    // O título, na primeira linha, começa onde a linha de baixo começa.
    const pares: [Pedaco, Pedaco][] = [];
    for (const [n, pagina] of doAlto.entries())
      for (const [k, l] of pagina.entries()) {
        if (!/^Tabela \d/.test(l.texto)) continue;
        const doTitulo = pdf[n].pedacos.find((p) => Math.abs(p.y - l.y) < 1 && p.texto.startsWith("Distribui"));
        const seguinte = pagina[k + 1];
        if (doTitulo && seguinte && /^(fim|nível|m)/.test(seguinte.texto)) pares.push([doTitulo, seguinte]);
      }
    expect(pares.length).toBeGreaterThan(5);
    for (const [primeira, outra] of pares) expect(Math.abs(primeira.x - outra.x), `${primeira.texto} / ${outra.texto}`).toBeLessThan(0.2);
  }, 60_000);
});
