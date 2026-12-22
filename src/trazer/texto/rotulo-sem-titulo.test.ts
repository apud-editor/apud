// @vitest-environment jsdom
// R0d-3 (12): a tabela sem título, exportada em Markdown, sai com a linha "Tabela 1" em cima (o Apud numera as
// tabelas sozinho). Aberta de volta, essa linha tem de voltar como o rótulo da tabela, e não como um parágrafo
// solto: com o "sim" da conferência, a tabela volta como estava.

import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../../scripts/prova-lib";
import { documentoParaMarkdownComLista } from "../../markdown/com-lista";
import { aberturaDe, ehTituloRepetido } from "../../documento/lista";
import type { Bloco, Documento, Trecho } from "../../documento/modelo";
import { abrirArquivo, comAsSugestoes, type ArquivoAberto } from "./abrir";
import { sugestaoNaTela } from "./conferencia";

const abnt = carregarNorma("abnt.txt");
const celula = (t: string): Trecho[] => [{ texto: t }];
const semTitulo = (extra: object = {}): Bloco => ({ tipo: "tabela", titulo: [], fonte: [], cabecalho: 1, linhas: [[celula("Mês"), celula("Total")], [celula("Março"), celula("32")]], ...extra }) as Bloco;

async function idaEVolta(blocos: Bloco[]): Promise<{ md: string; aberto: ArquivoAberto; confirmado: ArquivoAberto }> {
  const base = comoNaNorma(documentoDeProva().documento, abnt.modelo);
  // Sem peças na Abertura: fica só o título repetido (se houver).
  const doc: Documento = { ...base, blocos: [...aberturaDe(base).filter(ehTituloRepetido), ...blocos] };
  const { texto } = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl });
  const aberto = await abrirArquivo("trabalho.md", new TextEncoder().encode(texto));
  if ("erro" in aberto) throw new Error(aberto.erro);
  return { md: texto, aberto, confirmado: comAsSugestoes(aberto, aberto.trazido.conferencia.sugestoes) };
}

const paragrafos = (b: Bloco[]) => b.filter((x) => x.tipo === "paragrafo");

describe("o rótulo sozinho acima da tabela (12)", () => {
  it("a tabela sem título: a linha “Tabela 1” é sugerida como o rótulo dela, e confirmada a tabela volta sem parágrafo solto", async () => {
    const { md, aberto, confirmado } = await idaEVolta([semTitulo()]);
    expect(md).toContain("Tabela 1\n\n| Mês | Total |");
    expect(aberto.trazido.conferencia.sugestoes.map((s) => s.tipo)).toEqual(["legenda"]);
    expect(paragrafos(confirmado.trazido.blocos)).toEqual([]);
    const tabela = confirmado.trazido.blocos.find((b) => b.tipo === "tabela");
    expect(tabela).toMatchObject({ tipo: "tabela", titulo: [], cabecalho: 1 });
  });

  it("a janela de conferência diz o que a sugestão faz, sem uma linha de título vazia", async () => {
    const { aberto } = await idaEVolta([semTitulo()]);
    expect(sugestaoNaTela(aberto.trazido.conferencia.sugestoes[0])).toEqual({ rotulo: "Rótulo da tabela (a numeração é automática; sai do texto)" });
  });

  it("o quadro sem título continua quadro", async () => {
    const { confirmado } = await idaEVolta([semTitulo({ especie: "quadro" })]);
    expect(paragrafos(confirmado.trazido.blocos)).toEqual([]);
    expect(confirmado.trazido.blocos.find((b) => b.tipo === "tabela")).toMatchObject({ especie: "quadro" });
  });

  it("duas tabelas sem título: cada rótulo vai para a tabela de baixo dele", async () => {
    const { confirmado } = await idaEVolta([semTitulo(), semTitulo()]);
    expect(confirmado.trazido.blocos.map((b) => b.tipo)).toEqual(["tabela", "tabela"]);
  });

  it("a tabela que tem título continua como estava (o rótulo e o título viram o título da tabela)", async () => {
    const { confirmado } = await idaEVolta([semTitulo({ titulo: celula("Atendimentos") })]);
    expect(confirmado.trazido.blocos.map((b) => b.tipo)).toEqual(["tabela"]);
    expect(confirmado.trazido.blocos[0]).toMatchObject({ titulo: celula("Atendimentos") });
  });

  it("um parágrafo “Tabela 1” que não está colado numa tabela não é mexido", async () => {
    const aberto = await abrirArquivo("a.md", new TextEncoder().encode("Tabela 1\n\nUm texto qualquer.\n"));
    if ("erro" in aberto) throw new Error(aberto.erro);
    expect(aberto.trazido.conferencia.sugestoes).toEqual([]);
  });
});
