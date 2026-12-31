// @vitest-environment jsdom
// O algoritmo que volta do .docx que o programa escreveu (R27d-2): cada passo com o nível, as palavras em negrito, as fórmulas e as
// referências às linhas; o "fim" do programa e o itálico do comentário não viram coisas da pessoa.

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { algoritmo, DO_LATEX, trabalhoDeAlgoritmo, type ProvaDeAlgoritmo } from "../../../scripts/prova-de-algoritmo";
import { normaDaProvaDeCodigo, p, t } from "../../../scripts/prova-de-codigo";
import { ehFormula, ehTexto, type Algoritmo, type Bloco, type Trecho } from "../../documento/modelo";
import { documentoParaWordComLista } from "../../word/com-lista";
import { abrirArquivo } from "./abrir";

type Ajuste = [string, string, string];
const ESCRITO: Ajuste = ["ilustracoes.algoritmo", "fim dos blocos", "escrito"];
const paraWord = async (blocos: Bloco[] | undefined, ajustes: Ajuste[] = [], qual: ProvaDeAlgoritmo = "do LaTeX") => {
  const n = normaDaProvaDeCodigo("Times New Roman", ajustes);
  const doc = trabalhoDeAlgoritmo(n, qual, blocos);
  return { doc, bytes: await documentoParaWordComLista(doc, n.modelo, { csl: n.csl }) };
};
const abrir = async (bytes: Uint8Array) => {
  const r = await abrirArquivo("t.docx", bytes, { apoio: [] });
  if ("erro" in r) throw new Error(r.erro);
  return r.trazido;
};
const algoritmos = (blocos: readonly Bloco[]) => blocos.filter((b): b is Algoritmo => b.tipo === "algoritmo");
const escrito = (trechos: readonly Trecho[]) =>
  trechos.map((x) => (ehTexto(x) ? `${x.marcas?.includes("negrito") ? `**${x.texto}**` : x.marcas?.includes("italico") ? `*${x.texto}*` : x.texto}` : ehFormula(x) ? `$${x.formula.replace(/\s|\\displaystyle/g, "").replace(/_\{(\w)\}/g, "_$1")}$` : "?")).join("");
const resumo = (a: Algoritmo) => a.linhas.map((l) => `${"  ".repeat(l.nivel)}${escrito(l.trechos)}`).filter((l) => l.trim());

describe("a ida e volta pelo .docx", () => {
  it.each([[[] as Ajuste[]], [[ESCRITO]]])("o Método de Euler volta igual, também com o 'fim' escrito (%j)", async (ajustes) => {
    const { doc, bytes } = await paraWord(DO_LATEX, ajustes);
    const volta = await abrir(bytes);
    const [ida] = algoritmos(doc.blocos as Bloco[]);
    const [vindo, ...outros] = algoritmos(volta.blocos);
    expect(outros).toEqual([]);
    expect(resumo(vindo)).toEqual(resumo(ida));
    expect(vindo.titulo).toEqual(ida.titulo);
    // As duas referências apontam a linha do "se" e a do "retorne y".
    const ids = [6 + 1, 11].map((i) => vindo.linhas[i].id);
    expect(ids.every(Boolean)).toBe(true);
    const alvos = volta.blocos.flatMap((b) => (b.tipo === "paragrafo" ? b.trechos : [])).flatMap((x) => ("referenciaCruzada" in x ? [x.referenciaCruzada.alvo] : []));
    expect(alvos.filter((a) => a.startsWith("lin"))).toEqual(ids);
  });

  it("os casos de beirada voltam com os mesmos passos e os mesmos números ligados ou desligados", async () => {
    // A citação volta como texto, como em qualquer .docx de um parágrafo sem os dados dela.
    const { doc, bytes } = await paraWord(undefined, [], "beiradas");
    const volta = algoritmos((await abrir(bytes)).blocos);
    const ida = algoritmos(doc.blocos as Bloco[]);
    expect(volta).toHaveLength(ida.length);
    const simples = (a: Algoritmo) => ({ passos: resumo(a).map((l) => l.replace(/\$[^$]*\$/g, "$").replace("(Burden; Faires, 2011)", "?")), sem: !!a.semNumeros });
    expect(volta.map(simples)).toEqual(ida.map(simples));
  });

  it("dois seguidos continuam dois, com a fonte de cada um", async () => {
    const { bytes } = await paraWord([algoritmo("a\n  b", "Um"), algoritmo("c", "Dois", { fontePropria: undefined, fonte: t("Os autores.") }), p("Fim.")]);
    const volta = algoritmos((await abrir(bytes)).blocos);
    expect(volta.map(resumo)).toEqual([["a", "  b"], ["c"]]);
    expect(volta[1].fonte).toEqual([{ texto: "Os autores." }]);
  });

  it("o 'fim' que a pessoa mudou no Word é uma linha dela", async () => {
    const { bytes } = await paraWord([algoritmo("enquanto a faça\n  b\nc", "Um")], [ESCRITO]);
    const arquivos = unzipSync(bytes);
    const xml = strFromU8(arquivos["word/document.xml"]);
    const mudado = xml.replace(/>fim</, ">fim do laço<");
    expect(mudado).not.toBe(xml);
    arquivos["word/document.xml"] = strToU8(mudado);
    const [volta] = algoritmos((await abrir(zipSync(arquivos))).blocos);
    expect(resumo(volta).map((l) => l.replace(/\*/g, ""))).toEqual(["enquanto a faça", "  b", "fim do laço", "c"]);
  });
});
