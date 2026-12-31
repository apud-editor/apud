// @vitest-environment jsdom
// A ida e volta das equações pelo arquivo (R27b): as fórmulas de prova e o catálogo inteiro, na frase e em linha própria, exportadas
// pelo Apud em Word e em Markdown e abertas de novo pela porta de entrada. E o trabalho de Física, com os números, as contas em
// linhas e as referências.

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../../scripts/prova-lib";
import { normaDaProvaDeFisica, provaDeFisicaNoWord, trabalhoDeFisica } from "../../../scripts/prova-de-fisica";
import { textoDe } from "../../documento/lista";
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

describe("pelo Word, o que não pode mudar na volta", () => {
  const volta = async (blocos: Bloco[], ajustes: Record<string, string> = {}) => {
    const norma = carregarNorma("abnt.txt", ajustes);
    const doc = { ...comoNaNorma(documentoDeProva().documento, norma.modelo), blocos } as Documento;
    return (await abrir("t.docx", await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl }))).trazido;
  };

  it("a equação antes do primeiro capítulo, numerada por capítulo", async () => {
    const { blocos } = await volta(
      [{ tipo: "paragrafo", trechos: [{ texto: "Pela equação " }, { referenciaCruzada: { alvo: "e", soNumero: true } }, { texto: "." }] }, { tipo: "equacao", formula: "x=1", id: "e" }, { tipo: "titulo", nivel: 1, trechos: [{ texto: "Um" }] }, { tipo: "equacao", formula: "y=1" }],
      { "Equações › numeração": "por capítulo" },
    );
    expect(blocos.map((b) => b.tipo)).toEqual(["paragrafo", "equacao", "titulo", "equacao"]);
    expect(JSON.stringify(blocos[0])).toContain("referenciaCruzada");
  });

  it("a larga, com o número embaixo e a letra menor, e a de mais de quatro linhas", async () => {
    const soma = (n: number) => Array.from({ length: n }, (_, i) => `a_{${i}}`).join("+");
    const casos: Equacao[] = [
      { tipo: "equacao", formula: soma(34) },
      { tipo: "equacao", formula: `x&=${soma(60)}\\\\\n&=b` },
      { tipo: "equacao", formula: `x&=${soma(60)}\\\\\n&=b`, numeracao: "nenhuma" },
      { tipo: "equacao", formula: `x&=${soma(60)}\\\\\n&=b`, numeracao: "linhas" },
      { tipo: "equacao", formula: `x&=${soma(60)}\\\\\n&=b`, numeracao: "letras" },
      { tipo: "equacao", formula: "x&=1\\\\\n&=2\\\\\n&=3\\\\\n&=4\\\\\n&=5" },
      { tipo: "equacao", formula: "x&=1\\\\\n&=2\\\\\n&=3\\\\\n&=4\\\\\n&=5", numeracao: "nenhuma" },
    ];
    for (const ajustes of [{}, { "Equações › lado do número": "esquerdo" }] as Record<string, string>[]) {
      const { blocos } = await volta(casos.flatMap((e, i): Bloco[] => [{ tipo: "paragrafo", trechos: [{ texto: `Caso ${i}.` }] }, e]), ajustes);
      const lidas = blocos.filter((b): b is Equacao => b.tipo === "equacao");
      expect(blocos.filter((b) => b.tipo === "tabela")).toEqual([]);
      expect(lidas.map((e, i) => mesmaFormula(casos[i].formula, e.formula))).toEqual(casos.map(() => true));
      expect(lidas.map((e) => e.numeracao)).toEqual(casos.map((e) => e.numeracao));
    }
  });

  it("a equação que a pessoa acrescentou, no Word, na tabela de outra não some", async () => {
    const soma = Array.from({ length: 14 }, (_, i) => `a_{${i}}`).join("+");
    const q = "<m:oMath><m:r><m:t>q</m:t></m:r></m:oMath>";
    for (const formula of [`x&=${soma}\\\\\n&=b`, "x&=1\\\\\n&=2\\\\\n&=3\\\\\n&=4\\\\\n&=5"]) {
      const doc = comEstes([{ tipo: "paragrafo", trechos: [{ texto: "a" }] }, { tipo: "equacao", formula }]);
      const arquivos = unzipSync(await documentoParaWordComLista(doc, abnt.modelo, { csl: abnt.csl }));
      const xml = strFromU8(arquivos["word/document.xml"]);
      for (const [de, para] of [
        ["</m:oMathPara></w:p>", `</m:oMathPara></w:p><w:p><m:oMathPara>${q}</m:oMathPara></w:p>`],
        [/<w:t [^>]*>\(<\/w:t><\/w:r>/.exec(xml)![0], `<w:t>(</w:t></w:r>${q}`],
      ]) {
        expect(xml).toContain(de);
        const r = await abrir("t.docx", zipSync({ ...arquivos, "word/document.xml": strToU8(xml.replace(de, () => para)) }));
        expect(JSON.stringify(r.trazido.blocos)).toMatch(/"formula":"q"/);
      }
    }
  });

  it("a que não desenha nada, e o til dentro de um texto", async () => {
    const { blocos, conferencia } = await volta([
      { tipo: "paragrafo", trechos: [{ texto: "a" }] },
      { tipo: "equacao", formula: "{}" },
      { tipo: "equacao", formula: "x=\\text{a\\textasciitilde{}b}", numeracao: "nenhuma" },
    ]);
    expect(blocos.slice(1)).toMatchObject([{ tipo: "equacao", formula: "{}" }, { tipo: "equacao", formula: "x=\\text{a\\textasciitilde{}b}" }]);
    expect(conferencia.naoVeio).toEqual([]);
  });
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
    const antes = textoDe(trabalhoDeFisica(normaDaProvaDeFisica()));
    const r = await abrir("fisica.docx", await provaDeFisicaNoWord());
    const [a, b] = [equacoesDe(antes), equacoesDe(r.trazido.blocos)];
    expect(b.map((e) => e.numeracao ?? "uma")).toEqual(a.map((e) => e.numeracao ?? "uma"));
    a.forEach((e, i) => expect(mesmaFormula(e.formula, b[i].formula) || mesmaFormula(noWord(e.formula).replace("p\\Big|", "p|"), b[i].formula), `${e.formula}  →  ${b[i].formula}`).toBe(true));
    expect(referencias(r.trazido.blocos)).toEqual(referencias(antes));
    expect(r.trazido.conferencia.naoVeio.filter((l) => /quação/.test(l.rotulo))).toEqual([]);
  }, 60_000);
});
