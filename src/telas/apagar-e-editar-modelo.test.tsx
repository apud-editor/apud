// Apagar um modelo que serve de base para outro e o modelo feito a partir do
// Em branco no Editor de modelo (pedidos do Francisco, 02 e 03/12/2026): o que
// a janela de apagar diz e o modelo de cima que o editor acha.

import { describe, expect, it } from "vitest";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { modeloEmbutido, modelosDoApud } from "../modelos/embutidos";
import { modeloDaReferencia } from "./EditorDeModelo";
import { fraseDeQuemVemDele } from "./JanelasDosModelos";

describe("a janela de apagar um modelo", () => {
  it("diz, em linguagem simples, que os modelos que vêm dele passam a valer sozinhos", () => {
    expect(fraseDeQuemVemDele("Revista X", [])).toBeUndefined();
    expect(fraseDeQuemVemDele("Revista X", ["Minha revista"])).toBe("O modelo “Minha revista” vem dele e passa a valer sozinho, com tudo o que tirava de “Revista X”.");
    expect(fraseDeQuemVemDele("Revista X", ["A", "B", "C"])).toBe("Os modelos “A”, “B” e “C” vêm dele e passam a valer sozinhos, com tudo o que tiravam de “Revista X”.");
  });
});

describe("o Editor de modelo acha o modelo de cima", () => {
  const modelos = { doApud: modelosDoApud(), daPessoa: [], ilegiveis: [], arquivos: [] };

  it("também o Em branco, que não está entre os do Apud que se usam num trabalho (achado pelo Francisco, 03/12/2026)", () => {
    expect(modelos.doApud.map((m) => m.identificacao.nome)).not.toContain("Em branco");
    const doEmBranco = modeloAPartirDe(modeloEmbutido("Em branco"), "Meu modelo");
    expect(modeloDaReferencia(doEmBranco.identificacao.herdaDe, modelos)?.identificacao.nome).toBe("Em branco");
    expect(modeloDaReferencia({ id: "apa", nome: "APA", versao: "7", revisao: 1 }, modelos)?.identificacao.nome).toBe("APA");
    expect(modeloDaReferencia(undefined, modelos)).toBeUndefined();
  });
});
