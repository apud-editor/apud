// @vitest-environment jsdom
// A ida e volta das equações pelo arquivo (R27b): as fórmulas de prova e o catálogo inteiro, na frase e em linha própria, exportadas
// pelo Apud em Word e em Markdown e abertas de novo pela porta de entrada. E o trabalho de Física, com os números, as contas em
// linhas e as referências.

import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../../scripts/prova-lib";
import { normaDaProvaDeFisica, provaDeFisicaNoWord, trabalhoDeFisica } from "../../../scripts/prova-de-fisica";
import type { Bloco, Documento, Equacao } from "../../documento/modelo";
import { FORMULAS, noWord } from "../../equacoes/exemplos/formulas";
import { mesmaFormula } from "../../equacoes/ida-e-volta";
import { documentoParaMarkdownComLista } from "../../markdown/com-lista";
import { documentoParaWordComLista } from "../../word/com-lista";
import { abrirArquivo, type ArquivoAberto } from "./abrir";

const abnt = carregarNorma("abnt.txt", {});
const abrir = async (nome: string, bytes: Uint8Array): Promise<ArquivoAberto> => {
  const r = await abrirArquivo(nome, bytes, { apoio: [] });
  if ("erro" in r) throw new Error(r.erro);
  return r;
};
const comEstes = (blocos: Bloco[]): Documento => ({ ...comoNaNorma(documentoDeProva().documento, abnt.modelo), blocos }) as Documento;
/** Cada fórmula na frase e em linha própria, numerada e sem número por vez. */
const TODAS: Bloco[] = FORMULAS.flatMap((formula, i): Bloco[] => [
  { tipo: "paragrafo", trechos: [{ texto: `Caso ${i}, com ` }, { formula }, { texto: " no meio." }] },
  { tipo: "equacao", formula, ...(i % 2 ? { numeracao: "nenhuma" as const } : {}) },
]);

/** O `\\notag` tira o número no Apud e nos outros programas: escrito ou não no código, a equação volta sem ele. */
const SEM_NUMERO = /\\(?:notag|nonumber)/;
/** O que voltou diferente, com o número do caso. */
function diferentes(blocos: Bloco[], como: (x: string) => string): string[] {
  const erros: string[] = [];
  let caso = -1;
  const vistas: { naFrase?: string; propria?: Equacao }[] = [];
  for (const b of blocos) {
    if (b.tipo === "paragrafo") {
      const [primeiro, segundo] = b.trechos;
      const n = primeiro && "texto" in primeiro ? /^Caso (\d+), com/.exec(primeiro.texto)?.[1] : undefined;
      if (n === undefined) continue;
      caso = Number(n);
      vistas[caso] = { naFrase: segundo && "formula" in segundo ? segundo.formula : undefined };
    } else if (b.tipo === "equacao" && vistas[caso]) vistas[caso].propria = b as Equacao;
  }
  FORMULAS.forEach((x, i) => {
    const v = vistas[i];
    for (const volta of [v?.naFrase, v?.propria?.formula]) if (volta === undefined || !(mesmaFormula(x, volta) || mesmaFormula(como(x), volta))) erros.push(`${i}: ${x}  →  ${volta}`);
    if ((v?.propria?.numeracao === "nenhuma") !== (!!(i % 2) || SEM_NUMERO.test(x))) erros.push(`${i}: ${x}: o número`);
  });
  return erros;
}

describe("as fórmulas de prova e o catálogo", () => {
  it("pelo Word", async () => {
    const r = await abrir("t.docx", await documentoParaWordComLista(comEstes(TODAS), abnt.modelo, { csl: abnt.csl }));
    expect(diferentes(r.trazido.blocos, noWord)).toEqual([]);
    expect(r.trazido.conferencia.naoVeio.filter((l) => /quação/.test(l.rotulo))).toEqual([]);
  }, 60_000);

  it("pelo Markdown", async () => {
    const { texto } = documentoParaMarkdownComLista(comEstes(TODAS), abnt.modelo, { csl: abnt.csl });
    const r = await abrir("t.md", new TextEncoder().encode(texto));
    expect(diferentes(r.trazido.blocos, (x) => x.replace(SEM_NUMERO, ""))).toEqual([]);
    expect(r.trazido.conferencia.naoVeio.filter((l) => /quação/.test(l.rotulo))).toEqual([]);
  }, 60_000);
});

describe("o trabalho de Física", () => {
  const equacoesDe = (blocos: Bloco[]) => blocos.filter((b): b is Equacao => b.tipo === "equacao");
  /** Os alvos das referências, pela posição da equação e da linha no texto: os códigos (ids) são outros na volta. */
  const referencias = (blocos: Bloco[]) => {
    const lugar = new Map<string, string>();
    equacoesDe(blocos).forEach((e, i) => {
      if (e.id) lugar.set(e.id, `${i}`);
      e.linhas?.forEach((l, j) => l?.id && lugar.set(l.id, `${i}.${j}`));
    });
    return [...JSON.stringify(blocos).matchAll(/"alvo":"([^"]+)"/g)].flatMap((m) => lugar.get(m[1]) ?? []);
  };

  it("volta do Word com as equações no lugar, os números e as referências", async () => {
    const antes = trabalhoDeFisica(normaDaProvaDeFisica()).blocos;
    const r = await abrir("fisica.docx", await provaDeFisicaNoWord());
    const [a, b] = [equacoesDe(antes), equacoesDe(r.trazido.blocos)];
    expect(b.map((e) => e.numeracao ?? "uma")).toEqual(a.map((e) => e.numeracao ?? "uma"));
    a.forEach((e, i) => expect(mesmaFormula(e.formula, b[i].formula) || mesmaFormula(noWord(e.formula).replace("p\\Big|", "p|"), b[i].formula), `${e.formula}  →  ${b[i].formula}`).toBe(true));
    expect(referencias(r.trazido.blocos)).toEqual(referencias(antes));
    expect(r.trazido.conferencia.naoVeio.filter((l) => /quação/.test(l.rotulo))).toEqual([]);
  }, 60_000);
});
