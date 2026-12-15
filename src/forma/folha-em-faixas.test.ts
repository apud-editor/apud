// A folha em faixas (6b-1b): a regra que o PDF e o Word usam, num lugar só.
// O gabarito do Typst (npm run codigo) prova que o PDF não mudou com ela; estes
// testes dizem o que ela decide: os grupos, as frações do espaço que sobra, os
// trechos que se juntam num parágrafo e a peça escondida.

import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { pecasDe } from "../documento/lista";
import type { Documento } from "../documento/modelo";
import { formaResolvida } from ".";
import { faixasDasLinhas } from "./pecas";
import { folhaArrumada, type LinhaDaFolha } from "./folha-em-faixas";

function arrumada(folha: "capa" | "folhaDeRosto" | "paginaDeTitulo", ajustes: Record<string, string> = {}, mudar?: (d: Documento) => Documento, noAlto = false) {
  const n = carregarNorma("abnt.txt", ajustes);
  const prova = comoNaNorma(documentoDeProva().documento, n.modelo);
  const doc = mudar ? mudar(prova) : prova;
  const forma = formaResolvida(n.modelo, doc.dados.idioma);
  const bloco = pecasDe(doc).find((b) => b.tipo === folha);
  const linhas = bloco && bloco.tipo !== "errata" && "linhas" in bloco ? bloco.linhas : undefined;
  return folhaArrumada(doc, forma, folha, linhas ? faixasDasLinhas(n.modelo, folha, linhas, doc.dados) : undefined, noAlto);
}

/** As linhas da grade em resumo: a fração, ou os textos de cada trecho do grupo. */
const resumo = (linhas: LinhaDaFolha[]) =>
  linhas.map((l) =>
    "fracao" in l
      ? l.fracao
      : l.grupo.map((t) => t.pecas.map((p) => (p.tipo === "texto" ? p.linhas.map((x) => x.map((y) => ("texto" in y ? y.texto : "")).join("")).join("/") : p.tipo)).join(" + ")),
  );

describe("a folha em faixas", () => {
  it("a capa da ABNT: o Topo, o Meio e o Pé; o Meio mais para cima (1 parte acima, 2 abaixo) e um 1fr entre os grupos afastados", () => {
    const r = resumo(arrumada("capa").linhas);
    // Topo: a instituição e o curso; os autores afastados; o Meio: o título; o Pé: a cidade e o ano.
    // A instituição e o curso, peças juntas no mesmo trecho (o mesmo parágrafo no Word).
    expect(r[0]).toEqual(["Universidade do Vale do Itajaí + Psicologia"]);
    const fracoes = r.filter((x) => typeof x === "number");
    expect(fracoes.length).toBeGreaterThanOrEqual(2);
    const antesDoMeio = r.findIndex((x) => Array.isArray(x) && x.some((t) => t.startsWith("O acolhimento"))) - 1;
    expect(r[antesDoMeio]).toBe(1);
    const antesDoPe = r.findIndex((x) => Array.isArray(x) && x.some((t) => t.startsWith("Itajaí"))) - 1;
    expect(r[antesDoPe]).toBe(2);
  });

  it("o Meio no meio e mais para baixo: as partes trocam", () => {
    const fracoesEm = (posicao: string) => {
      const r = resumo(arrumada("capa", { "Abertura › Capa › posição do meio": posicao }).linhas);
      const titulo = r.findIndex((x) => Array.isArray(x) && x.some((t) => t.startsWith("O acolhimento")));
      const pe = r.findIndex((x) => Array.isArray(x) && x.some((t) => t.startsWith("Itajaí")));
      return [r[titulo - 1], r[pe - 1]];
    };
    expect(fracoesEm("no meio")).toEqual([1, 1]);
    expect(fracoesEm("mais para baixo")).toEqual([2, 1]);
  });

  it("o título e o subtítulo, na mesma posição e sem espaço entre eles, juntam num trecho; o título com o subtítulo embaixo, por regra", () => {
    const meio = arrumada("capa").linhas.flatMap((l) => ("grupo" in l ? l.grupo : [])).find((t) => t.pecas.some((p) => p.tipo === "texto" && p.peca.tipo === "dado" && p.peca.campo === "titulo"))!;
    expect(meio.pecas.map((p) => (p.peca.tipo === "dado" ? p.peca.campo : p.peca.tipo))).toEqual(["titulo", "subtitulo"]);
  });

  it("a página de título no alto (sem página própria): um grupo só, sem frações", () => {
    const a = arrumada("paginaDeTitulo", {}, undefined, true);
    expect(a.linhas).toHaveLength(1);
    expect("grupo" in a.linhas[0]).toBe(true);
  });

  it("sem identificação, o nome some e o espaço antes dele passa para a peça de baixo", () => {
    const com = arrumada("capa");
    const sem = arrumada("capa", {}, (d) => ({ ...d, semIdentificacao: true }));
    const textos = (a: typeof com) => resumo(a.linhas).flat().join("|");
    expect(textos(com)).toContain("Ana Beatriz Souza");
    expect(textos(sem)).not.toContain("Ana Beatriz Souza");
    expect(sem.linhas.flatMap((l) => ("grupo" in l ? l.grupo.flatMap((t) => t.pecas) : [])).every((p) => (p.tipo as string) !== "escondida")).toBe(true);
  });
});
