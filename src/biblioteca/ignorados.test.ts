// Os dados ignorados na biblioteca (R11b): a versão 7 do arquivo, a marca que passa de um trabalho para os outros, e as
// duas perguntas diferentes: "é a mesma obra?" (a marca não conta) e "há algo a gravar ou a levar?" (a marca conta).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lerArquivo } from "../arquivos/formato";
import type { Referencia } from "../documento/modelo";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "./arquivo";
import {
  BIBLIOTECA_VAZIA,
  camposDiferentes,
  dadosDaObra,
  gravarNaBiblioteca,
  impressaoDosDados,
  juntarNaBiblioteca,
  ligarAoAbrir,
  mesmaObra,
  mesmosDados,
  obraDaBiblioteca,
  oQueMudouNaBiblioteca,
  type Biblioteca,
} from "./biblioteca";
import { destravarObras } from "./trava";

const AGORA = "2026-12-21T15:00:00.000Z";
const A = "2026-11-20T18:40:00.000Z";
const B = "2026-11-25T10:00:00.000Z";
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };

const exemplo = (nome: string) => readFileSync(new URL(`../arquivos/exemplos/${nome}`, import.meta.url), "utf8");

describe("a biblioteca da versão 6 (o exemplo gravado antes da R11b)", () => {
  const texto = exemplo("biblioteca-versao-6.apudbiblioteca");
  const lida = lerBiblioteca(texto);
  if (!lida.ok) throw new Error(lida.erro);
  const b = lida.biblioteca;

  it("abre como está, e a próxima gravação a passa para a de hoje sem mudar nenhuma obra", () => {
    expect(JSON.parse(texto).versao).toBe(6);
    expect(lida.versaoDoArquivo).toBe(6);
    expect(VERSAO_DA_BIBLIOTECA).toBe(8);
    expect(b.obras).toHaveLength(27);
    expect(JSON.parse(escreverBiblioteca(b))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DA_BIBLIOTECA });
  });

  it("nenhuma obra parece mudada: a impressão dos dados é a que as origens guardaram, e abrir o trabalho não muda nada", () => {
    for (const o of b.obras) for (const origem of o.origens ?? []) expect(impressaoDosDados(o.obra), o.codigo).toBe(origem.dados);
    const t = lerArquivo(exemplo("trabalho-de-teste-versao-53.apud"));
    if (!t.ok) throw new Error(t.erro);
    const l = ligarAoAbrir(b, { criadoEm: t.trabalho.criadoEm, referencias: t.trabalho.documento.referencias }, AGORA);
    expect(l.atualizadas).toEqual([]);
    expect(l.travadas).toEqual([]);
    expect(l.biblioteca.obras.map((o) => o.revisao)).toEqual(b.obras.map((o) => o.revisao));
    // E o trabalho já ligado, aberto de novo, também não muda nada.
    const outra = ligarAoAbrir(l.biblioteca, { criadoEm: t.trabalho.criadoEm, referencias: l.referencias }, AGORA);
    expect(outra.atualizadas).toEqual([]);
    expect(oQueMudouNaBiblioteca(outra.biblioteca, outra.referencias)).toEqual([]);
  });

  it("uma obra com a lista dos ignorados num arquivo da 6 o estraga; na 7, vai e volta", () => {
    const comMarca = (versao: number) => {
      const j = JSON.parse(texto);
      j.versao = versao;
      j.obras[0].obra.ignorados = ["paginas"];
      return lerBiblioteca(JSON.stringify(j));
    };
    expect(comMarca(6).ok).toBe(false);
    const nova = comMarca(7);
    if (!nova.ok) throw new Error(nova.erro);
    expect(nova.biblioteca.obras[0].obra.ignorados).toEqual(["paginas"]);
    expect(lerBiblioteca(escreverBiblioteca(nova.biblioteca))).toEqual({ ...nova, versaoDoArquivo: VERSAO_DA_BIBLIOTECA });
  });
});

/** A biblioteca com a obra de Costa, gravada pelo trabalho A e aberta no trabalho B. */
function comCosta(): { b: Biblioteca; doA: Referencia; doB: Referencia } {
  const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, costa, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: () => 0.5 });
  const l = ligarAoAbrir(g.biblioteca, { criadoEm: B, referencias: [{ ...costa, id: "costa" }] }, AGORA);
  return { b: l.biblioteca, doA: g.obra, doB: l.referencias[0] };
}

describe("a marca na biblioteca (R11b)", () => {
  it("a marca passa como qualquer mudança: o trabalho A ignora as páginas, e o B recebe a marca ao abrir", () => {
    const { b, doA, doB } = comCosta();
    expect(doB.biblioteca?.codigo).toBe(doA.biblioteca?.codigo);
    const marcada = { ...doA, ignorados: ["paginas"] };
    const g = gravarNaBiblioteca(b, marcada, { trabalho: A, doTrabalho: [], agora: AGORA });
    const naBiblioteca = obraDaBiblioteca(g.biblioteca, doA.biblioteca!.codigo)!;
    expect(naBiblioteca.revisao).toBe(2);
    expect(naBiblioteca.obra.ignorados).toEqual(["paginas"]);
    const l = ligarAoAbrir(g.biblioteca, { criadoEm: B, referencias: [doB] }, AGORA);
    expect(l.atualizadas).toEqual([doB.id]);
    expect(l.referencias[0].ignorados).toEqual(["paginas"]);
  });

  it("“é a mesma obra?” não olha a marca; “há algo a gravar?” olha", () => {
    const marcada = { ...costa, ignorados: ["paginas"] };
    expect(mesmaObra(costa, marcada)).toBe(true);
    expect(mesmosDados(costa, marcada)).toBe(false);
    expect(camposDiferentes(costa, marcada)).toEqual([]);
    expect(camposDiferentes(costa, { ...marcada, paginas: "1-9" })).toEqual(["paginas"]);
    // A obra sem marca tem os mesmos dados de antes da R11b (a lista vazia não se grava).
    expect(dadosDaObra(costa)).not.toContain("ignorados");
  });

  it("a obra que só difere na marca se liga à da biblioteca (não vira obra nova), e a marca sobe", () => {
    const { b } = comCosta();
    const noC = { ...costa, id: "costa-c", ignorados: ["paginas"] };
    const l = ligarAoAbrir(b, { criadoEm: "2026-12-01T00:00:00.000Z", referencias: [noC] }, AGORA);
    expect(l.biblioteca.obras).toHaveLength(1);
    expect(l.referencias[0].biblioteca?.codigo).toBe(b.obras[0].codigo);
  });

  it("a obra travada com outra marca não aparece no “Destravar”; ao destravar, a marca sobe para a biblioteca", () => {
    const { b, doB } = comCosta();
    const travada = { ...doB, ignorados: ["paginas"], biblioteca: { ...doB.biblioteca!, travada: true as const } };
    expect(oQueMudouNaBiblioteca(b, [travada])).toEqual([]);
    const [destravada] = destravarObras(b, [travada], {});
    expect(destravada.ignorados).toEqual(["paginas"]);
    expect(destravada.biblioteca?.travada).toBeUndefined();
    const l = ligarAoAbrir(b, { criadoEm: B, referencias: [destravada] }, AGORA);
    expect(obraDaBiblioteca(l.biblioteca, doB.biblioteca!.codigo)!.obra.ignorados).toEqual(["paginas"]);
    // Com outro dado diferente, ela aparece, e a marca não é um dos campos.
    const comOutroDado = { ...travada, paginas: "1-9" };
    expect(oQueMudouNaBiblioteca(b, [comOutroDado]).map((m) => m.campos)).toEqual([["paginas"]]);
  });

  it("juntar fica com as marcas das duas obras dos dados que continuam vazios na que fica", () => {
    let b = gravarNaBiblioteca(BIBLIOTECA_VAZIA, { ...costa, ignorados: ["paginas"] }, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: () => 0.1 }).biblioteca;
    const outra: Referencia = { ...costa, id: "costa-b", paginas: "10-20", publicacao: { ...costa.publicacao!, numero: undefined }, ignorados: ["publicacao.numero", "publicacao.cidade"] } as Referencia;
    b = gravarNaBiblioteca(b, outra, { trabalho: B, doTrabalho: [], agora: AGORA, sorteio: () => 0.9 }).biblioteca;
    const [fica, sai] = b.obras;
    // Sem escolher dados: a que fica ganha as marcas da outra que valem nela (o número e a cidade da revista estão vazios).
    const juntadas = juntarNaBiblioteca(b, sai.codigo, fica.codigo, AGORA);
    expect(obraDaBiblioteca(juntadas, fica.codigo)!.obra.ignorados).toEqual(["paginas", "publicacao.cidade", "publicacao.numero"]);
    // Escolhendo as páginas da que sai: a marca das páginas sai (o dado não está mais vazio).
    const dados = { ...fica.obra, paginas: "10-20" };
    const comAsPaginas = juntarNaBiblioteca(b, sai.codigo, fica.codigo, AGORA, dados);
    expect(obraDaBiblioteca(comAsPaginas, fica.codigo)!.obra.ignorados).toEqual(["publicacao.cidade", "publicacao.numero"]);
  });
});
