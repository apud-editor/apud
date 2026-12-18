// O ⚙ do Sumário da Abertura (3n-4c): "Entradas" e "Recuo de cada nível", que valem para todos os sumários.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { escreverTodos } from "../editor/janelinha";
import { linhasDoSumario } from "./abertura";
import { SumarioNoAjuste } from "./AberturaEmBlocos";

const abnt = carregarModelo("abnt.txt");
const recuadas = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Faculdade", [["abertura.sumario", "entradas", "recuadas por nível"]])).modelo;
const ativas = (l: { opcoes: Array<{ rotulo: string; ativa: boolean }> }) => l.opcoes.filter((o) => o.ativa).map((o) => o.rotulo);

describe("as linhas do ⚙ do Sumário (3n-4c)", () => {
  it("com as entradas alinhadas (o de hoje), só “Entradas”: o recuo não faria efeito", () => {
    const linhas = linhasDoSumario(abnt);
    expect(linhas.map((l) => l.rotulo)).toEqual(["Entradas"]);
    expect(ativas(linhas[0])).toEqual(["Alinhadas pelo número"]);
  });

  it("com as recuadas, aparece o “Recuo de cada nível”, com o valor que vale e o “Personalizar…”", () => {
    const linhas = linhasDoSumario(recuadas);
    expect(linhas.map((l) => l.rotulo)).toEqual(["Entradas", "Recuo de cada nível"]);
    expect(ativas(linhas[0])).toEqual(["Recuadas por nível"]);
    expect(ativas(linhas[1])).toEqual(["0,5 cm"]);
    expect(linhas[1].personalizar?.campos[0]).toMatchObject({ propriedade: "recuo de cada nível", valor: "0,5 cm", unidade: "cm" });
  });

  it("as escolhas valem para todos os sumários (sem “só este”) e entram nas escolhas do trabalho", () => {
    const [entradas] = linhasDoSumario(abnt);
    const recuadasBotao = entradas.opcoes[1];
    expect(recuadasBotao.todosEm).toBe("abertura.sumario");
    const r = escreverTodos(abnt, {}, recuadasBotao.todosEm!, recuadasBotao.escrita);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Object.values(r.ajustes)).toContain("recuadas por nível");
    const recuo = linhasDoSumario(recuadas)[1].opcoes.find((o) => o.rotulo === "1 cm")!;
    expect(recuo.escrita).toEqual([["recuo de cada nível", "1 cm"]]);
    expect(escreverTodos(recuadas, {}, recuo.todosEm!, recuo.escrita).ok).toBe(true);
  });
});

describe("o ⚙ do Sumário desenhado", () => {
  const desenhar = (m: typeof abnt) => renderToStaticMarkup(<SumarioNoAjuste modelo={m} aoMudarTodos={() => ({ ok: true, avisos: [] })} />);

  it("mostra as entradas, diz que vale para o trabalho todo e manda os destaques para “Opções avançadas…”", () => {
    const html = desenhar(abnt);
    expect(html).toContain("Entradas");
    expect(html).toContain("Alinhadas pelo número");
    expect(html).toContain("Recuadas por nível");
    expect(html).toContain("trabalho todo");
    expect(html).toContain("Opções avançadas…");
    expect(html).not.toContain("Recuo de cada nível");
  });

  it("com as entradas recuadas, mostra o recuo de cada nível", () => {
    expect(desenhar(recuadas)).toContain("Recuo de cada nível");
  });
});
