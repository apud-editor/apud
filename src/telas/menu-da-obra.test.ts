// O "⋯" de cada obra (17e-B, item 14 da revisão): a lista de itens, na ordem de sempre.

import { describe, expect, it } from "vitest";
import { itensDoMenuDaObra } from "./menu-da-obra";

const nada = () => {};
const nomes = (itens: ReturnType<typeof itensDoMenuDaObra>) => itens.map((i) => (i.tipo === "acao" ? i.rotulo : i.tipo));

describe("o ⋯ da obra", () => {
  it("o Apagar vem por último, separado do resto", () => {
    const itens = itensDoMenuDaObra({ aoNovoCapitulo: nada, marca: { atual: null, aoMarcar: nada }, aoApagar: nada });
    expect(nomes(itens)).toEqual(["Novo capítulo deste livro", "Adicionar nas referências", "Marcar como consultada", "separador", "Apagar…"]);
    expect(itens.at(-1)).toMatchObject({ id: "apagar", perigo: true });
  });

  it("sem outra ação, o menu é só o Apagar, sem separador solto", () => {
    expect(nomes(itensDoMenuDaObra({ aoApagar: nada }))).toEqual(["Apagar…"]);
  });

  it("a obra já marcada oferece tirar a marca, e não pôr outra", () => {
    const itens = itensDoMenuDaObra({ marca: { atual: "consultada", aoMarcar: nada }, aoApagar: nada });
    expect(nomes(itens)).toEqual(["Tirar a marca “consultada”", "separador", "Apagar…"]);
  });

  it("cada ação chama o que a tela mandou", () => {
    const feito: string[] = [];
    const itens = itensDoMenuDaObra({
      marca: { atual: null, aoMarcar: (m) => feito.push(`marca ${m}`) },
      foraDaLista: { fora: false, aoMudar: (f) => feito.push(`fora ${f}`) },
      aoApagar: () => feito.push("apagar"),
    });
    for (const i of itens) if (i.tipo === "acao") i.aoEscolher();
    expect(feito).toEqual(["marca nas referências", "marca consultada", "fora true", "apagar"]);
  });

  it("a obra que um trabalho usa não se apaga, e o item diz por quê", () => {
    const apagar = itensDoMenuDaObra({ aoApagar: nada, motivoDeNaoApagar: "Esta obra está em uso." })[0];
    expect(apagar).toMatchObject({ desativado: true, dica: "Esta obra está em uso." });
    expect(itensDoMenuDaObra({ aoApagar: nada })[0]).toMatchObject({ desativado: false });
  });
});
