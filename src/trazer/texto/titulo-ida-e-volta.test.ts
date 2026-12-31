// O título com fórmula, itálico e índices sai no Markdown e volta igual (R27e-3): o do trabalho, o subtítulo e o do resumo em outro
// idioma. Um título só de texto sai e volta como sempre, com os cifrões de dinheiro no lugar.

import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../../scripts/prova-lib";
import { trabalhoDosTitulos } from "../../../scripts/prova-dos-titulos";
import { documentoParaMarkdownComLista } from "../../markdown/com-lista";
import { comOTitulo, comoTitulo, trechosDoTitulo } from "../../documento/titulo-com-forma";
import type { DadosDoTrabalho, TrechoDoTitulo } from "../../documento/modelo";
import { tituloEmMarkdown } from "../../markdown/titulo";
import { abrirArquivo, comAsSugestoes, type ArquivoAberto } from "./abrir";
import { tituloDoMarkdown } from "./markdown";

const abrir = async (texto: string): Promise<ArquivoAberto> => {
  const a = await abrirArquivo("prova.md", new TextEncoder().encode(texto));
  if ("erro" in a) throw new Error(a.erro);
  return a;
};
/** A fórmula por extenso, sem o atalho: é o que sai num arquivo para outro programa. */
const porExtenso = (trechos: readonly TrechoDoTitulo[]) => trechos.map((t) => ("formula" in t ? { formula: t.vale ?? t.formula, legivel: t.legivel } : t));

describe("o título com aparência no Markdown", () => {
  it("sai entre cifrões, com o itálico e os índices, e volta igual", async () => {
    const abnt = carregarNorma("abnt.txt");
    const doc = trabalhoDosTitulos(abnt);
    const { texto } = await documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl });
    expect(texto).toContain("title: " + JSON.stringify("Correlações a $\\sqrt{s_{NN}}=5{,}02$ TeV e x<sub>i</sub> em *Homo sapiens*"));
    const { trazido } = await abrir(texto);
    expect(trechosDoTitulo(trazido.dados!)).toEqual(porExtenso(trechosDoTitulo(doc.dados)));
    expect(trechosDoTitulo(trazido.dados!, "subtitulo")).toEqual(porExtenso(trechosDoTitulo(doc.dados, "subtitulo")));
    const resumo = doc.blocos.find((b) => b.tipo === "resumo" && b.titulo)!;
    const volta = trazido.abertura.find((b) => b.tipo === "resumo" && b.titulo)!;
    if (resumo.tipo !== "resumo" || volta.tipo !== "resumo") throw new Error("sem resumo");
    expect(trechosDoTitulo(volta)).toEqual(porExtenso(trechosDoTitulo(resumo)));
  });

  it.each<[string, TrechoDoTitulo[]]>([
    ["os sinais do Markdown, no texto ao lado de uma fórmula", [{ texto: "a_b * c [d] # e 1. f $5 " }, { formula: "x_1*y", legivel: "x_1*y" }]],
    ["duas fórmulas encostadas", [{ formula: "a", legivel: "a" }, { formula: "b", legivel: "b" }, { texto: "2" }]],
    ["o itálico no meio da palavra e o índice em itálico", [{ texto: "pre" }, { texto: "fixo", marcas: ["italico"] }, { texto: "s x" }, { texto: "i", marcas: ["italico", "subscrito"] }]],
  ])("%s", (_nome, trechos) => {
    const d = comOTitulo({} as DadosDoTrabalho, "titulo", trechos);
    expect(comOTitulo({}, "titulo", tituloDoMarkdown(tituloEmMarkdown(trechosDoTitulo(d))))).toEqual(d);
  });

  it.each(["De $5 a $10 por dia", "Os $5 and $10 bills", "a * b * c", "snake_case_aqui", "1. Introdução", "# Título", "Um <título> [assim]", "C:\\pasta", "R$ 5 e R$ 10"])("um título só de texto fica como está: %s", (texto) => {
    expect(tituloDoMarkdown(texto)).toEqual([{ texto }]);
    expect(tituloEmMarkdown([{ texto }])).toBe(texto);
  });

  it.each(["M*A*S*H e a televisão", "Uso de List<T> e *y*", "5*3*2", "a\\*b", "C #", "<b>x</b> &amp; `y`", "**A**"])("um título só de texto que o Markdown leria como marcas volta o mesmo: %s", (texto) => {
    expect(tituloEmMarkdown([{ texto }])).toBe(texto);
    expect(comoTitulo(tituloDoMarkdown(tituloEmMarkdown([{ texto }])))).toEqual({ texto });
  });

  it("o “#” do fim de um título com aparência não se perde", () => {
    const d = comOTitulo({} as DadosDoTrabalho, "titulo", [{ texto: "Homo", marcas: ["italico"] }, { texto: " em C #" }]);
    expect(comOTitulo({}, "titulo", tituloDoMarkdown(tituloEmMarkdown(trechosDoTitulo(d))))).toEqual(d);
  });

  it("um índice dentro do outro entra como um só: os dois juntos não se guardam, e o trabalho não se salvaria", () => {
    const dados = comOTitulo({ tipo: "tcc", idioma: "pt-BR", titulo: "", autores: [] } as DadosDoTrabalho, "titulo", tituloDoMarkdown("Um <sup><sub>x</sub></sup> título"));
    expect(dados.formaDoTitulo).toEqual([{ texto: "Um " }, { texto: "x", marcas: ["sobrescrito"] }, { texto: " título" }]);
  });

  it("uma fórmula que o programa não entende fica escrita no título, e nada se perde", () => {
    expect(tituloDoMarkdown("Em $\\naoexiste{x}$")).toEqual([{ texto: "Em $\\naoexiste{x}$" }]);
  });

  it("o título escrito no começo do texto, se a pessoa o aceita, leva a fórmula para os Dados", async () => {
    const a = await abrir("---\ntitle: 'Energia ℏω: o caso'\n---\n\n# Energia $\\hbar\\omega$: o *caso*\n\nTexto.\n\n# Outra\n\nTexto.\n");
    const sugestao = a.trazido.conferencia.sugestoes.filter((s) => s.tipo === "tituloDoTrabalho");
    expect(sugestao).toHaveLength(1);
    const { dados } = comAsSugestoes(a, sugestao).trazido;
    expect(dados).toMatchObject({ titulo: "Energia ℏω", subtitulo: "o caso", formaDoTitulo: [{ texto: "Energia " }, { formula: "\\hbar\\omega" }], formaDoSubtitulo: [{ texto: "o " }, { texto: "caso", marcas: ["italico"] }] });
  });
});
