// R6k-4: o menu da barra no Editor de modelo. A base das contas é o modelo de cima, e as escolhas são as diferenças do
// modelo editado; o resultado volta para o modelo editado sem mexer no que não mudou.

import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { mudarOTrabalhoTodo, type PropriedadeDoAlcance } from "./alcance";
import { escolhasDoModelo, modeloComAsEscolhas } from "./alcance-no-modelo";
import { modeloAPartirDe } from "./arquivo-de-modelo";
import { mudarUmValor } from "./editar";
import { porCimaDe, valorEfetivo } from "./herdar";
import type { Modelo, ModeloResolvido } from "./tipos";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");

function ok(r: { ok: true; modelo: Modelo } | { ok: false; erro: string }): Modelo {
  if (!r.ok) throw new Error(r.erro);
  return r.modelo;
}

/** "Modelo todo" no menu do Editor de modelo: a conta parte do modelo de cima, e o resultado volta ao modelo editado. */
function modeloTodo(deCima: ModeloResolvido, modelo: Modelo, propriedade: PropriedadeDoAlcance, valor: string): Modelo {
  const antes = escolhasDoModelo(modelo);
  const r = mudarOTrabalhoTodo(deCima, antes, propriedade, valor);
  if (!r.ok) throw new Error(r.erro);
  return ok(modeloComAsEscolhas(deCima, modelo, antes, r.resultado));
}

const vale = (deCima: ModeloResolvido, m: Modelo, elemento: string, propriedade = "tamanho") => valorEfetivo(porCimaDe(deCima, m), elemento, propriedade)?.texto;

describe("“Modelo todo” no Editor de modelo", () => {
  it("a partir da ABNT: 10, 12 e 14 deixam a citação longa em 10 pt, como a ABNT; o Parágrafo mudado em “Iguais” acompanha", () => {
    let m = modeloAPartirDe(abnt, "Revista de teste");
    m = ok(mudarUmValor(abnt, m, "paragrafo", "tamanho", "11 pt"));
    for (const valor of ["10 pt", "12 pt", "14 pt"]) {
      m = modeloTodo(abnt, m, "tamanho", valor);
      expect({ valor, texto: vale(abnt, m, "texto"), paragrafo: vale(abnt, m, "paragrafo"), citacao: vale(abnt, m, "citacaoLonga"), nota: vale(abnt, m, "nota") }).toEqual({
        valor,
        texto: valor,
        paragrafo: valor,
        citacao: "10 pt",
        nota: "10 pt",
      });
    }
    // 12 pt é o da ABNT: o modelo não escreve nada no tamanho de novo.
    m = modeloTodo(abnt, m, "tamanho", "12 pt");
    expect(escolhasDoModelo(m)).toEqual({});
  });

  it("a partir da APA: a citação longa segue o texto (como no modelo de cima)", () => {
    let m = modeloAPartirDe(apa, "Revista de teste");
    for (const valor of ["10 pt", "12 pt", "14 pt"]) {
      m = modeloTodo(apa, m, "tamanho", valor);
      expect([vale(apa, m, "paragrafo"), vale(apa, m, "citacaoLonga")]).toEqual([valor, valor]);
    }
  });

  it("o par “fonte e tamanho” do modelo: o tamanho muda no par, a fonte fica, com a origem dela", () => {
    let m = modeloAPartirDe(apa, "Revista de teste");
    m = ok(mudarUmValor(apa, m, "texto", "fonte e tamanho", "Arial 11 pt"));
    const parAntes = m.atalhos.get("texto")!.get("fonte e tamanho")!;
    expect(escolhasDoModelo(m)).toEqual({ "Texto › fonte e tamanho": "Arial 11 pt" });
    m = modeloTodo(apa, m, "tamanho", "14 pt");
    expect(vale(apa, m, "texto")).toBe("14 pt");
    expect(vale(apa, m, "texto", "fonte")).toBe("Arial");
    const par = m.atalhos.get("texto")!.get("fonte e tamanho")!;
    expect({ origem: par.origem, situacao: par.situacao.tipo, texto: par.texto }).toEqual({ origem: parAntes.origem, situacao: parAntes.situacao.tipo, texto: "Arial 14 pt" });
    // Voltar ao 12 pt da APA com a fonte Arial: o par continua (a fonte é diferente).
    m = modeloTodo(apa, m, "tamanho", "12 pt");
    expect([vale(apa, m, "texto"), vale(apa, m, "texto", "fonte")]).toEqual(["12 pt", "Arial"]);
  });

  it("o que o menu não mudou fica como estava: a origem, a situação e o comentário", () => {
    let m = modeloAPartirDe(abnt, "Revista de teste");
    m = ok(mudarUmValor(abnt, m, "texto", "fonte", "Arial"));
    const fonte = { ...m.diferencas.get("texto")!.get("fonte")!, nota: "O manual da revista pede Arial." };
    m.diferencas.get("texto")!.set("fonte", fonte);
    m = modeloTodo(abnt, m, "entrelinha", "1,5");
    expect(m.diferencas.get("texto")!.get("fonte")).toEqual(fonte);
    expect(vale(abnt, m, "paragrafo", "entrelinha")).toBe("1,5");
  });

  it("uma chave que não é do menu é recusada", () => {
    const m = modeloAPartirDe(abnt, "Revista de teste");
    expect(modeloComAsEscolhas(abnt, m, {}, { "Texto › fonte": "Arial" })).toEqual({ ok: false, erro: "“Texto › fonte” não é do menu da barra." });
  });
});
