// @vitest-environment jsdom
// Um trabalho novo a partir de um Markdown (16c): o que o assistente leva do arquivo (os dados do alto), o que o trabalho
// novo ganha dele (o texto, as imagens, as obras ligadas, os resumos da Abertura) e que o arquivo gravado volta igual.

import { describe, expect, it } from "vitest";
import { pedidoDoArtigo } from "../../scripts/word-lib";
import { pacoteDoMarkdownComLista } from "../markdown/com-lista";
import { escreverArquivo, lerArquivo } from "../arquivos/formato";
import { pecasDe, textoDe } from "../documento/lista";
import { dadosVazios } from "../documento/modelo";
import { elementosDaAbertura } from "../forma/abertura";
import { abrirArquivo } from "../trazer/texto/abrir";
import { resumoDoAssistente, trabalhoNovo } from "./trabalho";

async function doTcc() {
  const p = pedidoDoArtigo("tcc-saude-vancouver");
  const { csl, listas, citacoes } = p.opcoes;
  const pacote = await pacoteDoMarkdownComLista(p.doc, p.modelo, { nomeBase: "trabalho", csl, listas, citacoes, citacoesComo: "pandoc" });
  if (pacote.tipo === "pasta") throw new Error("era para ser um arquivo só");
  const aberto = await abrirArquivo("trabalho.zip", pacote.bytes, { apoio: [] });
  if ("erro" in aberto) throw new Error(aberto.erro);
  return { p, aberto };
}

describe("o trabalho novo a partir de um Markdown", () => {
  it("leva o texto, as imagens, as obras e os resumos; os dados do alto preenchem o assistente; o arquivo gravado volta igual", async () => {
    const { p, aberto } = await doTcc();
    const { trazido } = aberto;
    const t = trabalhoNovo(
      { dados: { ...dadosVazios(), ...trazido.dados, titulo: trazido.dados?.titulo ?? aberto.titulo ?? "", autores: trazido.dados?.autores ?? [] }, resumo: null, texto: { blocos: trazido.blocos, imagens: trazido.imagens, referencias: trazido.referencias, abertura: trazido.abertura } },
      p.modelo,
    );
    expect(t.documento.dados.titulo).toBe(p.doc.dados.titulo);
    expect(t.documento.dados.curso).toBe(p.doc.dados.curso);
    expect(textoDe(t.documento)).toEqual(trazido.blocos);
    expect(t.documento.referencias).toEqual(trazido.referencias);
    expect(t.documento.referencias.length).toBeGreaterThan(0);
    expect(t.documento.imagens).toHaveLength(p.doc.imagens.length);
    const resumos = pecasDe(t.documento).filter((b) => b.tipo === "resumo");
    expect(resumos.map((r) => r.tipo === "resumo" && r.idioma)).toEqual(pecasDe(p.doc).filter((b) => b.tipo === "resumo").map((r) => r.tipo === "resumo" && r.idioma));
    const lido = lerArquivo(escreverArquivo(t));
    expect(lido.ok && lido.trabalho.documento).toEqual(t.documento);
    if (lido.ok) expect(elementosDaAbertura(lido.trabalho.documento, p.modelo).some((e) => e.tipo === "resumo")).toBe(true);
  });

  it("o resumo que a pessoa escreveu no assistente vale mais que o do arquivo no mesmo idioma, e o resumo de outro idioma fica", async () => {
    const { p, aberto } = await doTcc();
    const { trazido } = aberto;
    const doAssistente = resumoDoAssistente("pt-BR", "Resumo escrito no assistente.", "a; b");
    const t = trabalhoNovo({ dados: { ...dadosVazios(), titulo: "Um título", autores: ["Maria"] }, resumo: doAssistente, texto: { blocos: trazido.blocos, imagens: trazido.imagens, referencias: trazido.referencias, abertura: trazido.abertura } }, p.modelo);
    const pt = pecasDe(t.documento).filter((b) => b.tipo === "resumo" && b.idioma === "pt-BR");
    expect(pt).toEqual([doAssistente]);
    expect(pecasDe(t.documento).filter((b) => b.tipo === "resumo")).toHaveLength(trazido.abertura.filter((b) => b.tipo === "resumo" && b.idioma !== "pt-BR").length + 1);
  });
});
