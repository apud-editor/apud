// O "Desfazer" das etiquetas (R15g) volta só o que a ação mudou, e não o arquivo como estava.

import { describe, expect, it } from "vitest";
import { apagarEtiqueta, desfazerEtiquetar, etiquetar, obrasComEtiqueta, restaurarEtiqueta } from "./etiquetas";
import { SEM_ETIQUETAS } from "./modelo";

const com = () => etiquetar(etiquetar(SEM_ETIQUETAS, ["a", "b"], "método"), ["a"], "lendo");

describe("desfazer uma ação de etiqueta", () => {
  it("a apagada volta com o mesmo código e as mesmas obras, sem mexer no que veio depois", () => {
    const antes = com();
    const metodo = antes.lista[0];
    const depois = etiquetar(apagarEtiqueta(antes, metodo.codigo), ["c"], "nova");
    const volta = restaurarEtiqueta(depois, metodo, obrasComEtiqueta(antes, metodo.codigo));
    expect(volta.lista.find((e) => e.nome === "método")).toEqual(metodo);
    expect(obrasComEtiqueta(volta, metodo.codigo).sort()).toEqual(["a", "b"]);
    expect(volta.lista.some((e) => e.nome === "nova")).toBe(true);
  });

  it("se nasceu outra com o mesmo nome, as obras voltam para ela, sem duas iguais", () => {
    const antes = com();
    const metodo = antes.lista[0];
    const depois = etiquetar(apagarEtiqueta(antes, metodo.codigo), ["c"], "Método");
    const volta = restaurarEtiqueta(depois, metodo, ["a", "b"]);
    expect(volta.lista.filter((e) => e.nome.toLowerCase() === "método")).toHaveLength(1);
    expect(obrasComEtiqueta(volta, volta.lista.find((e) => e.nome === "Método")!.codigo).sort()).toEqual(["a", "b", "c"]);
  });

  it("desfazer um “pôr” tira só das obras que ganharam; a que nasceu ali some, a de antes fica", () => {
    const antes = com();
    const nasceu = etiquetar(antes, ["c", "d"], "nova");
    const codigo = nasceu.lista.at(-1)!.codigo;
    expect(desfazerEtiquetar(nasceu, codigo, ["c", "d"], true)).toEqual(antes);
    const metodo = antes.lista[0].codigo;
    const mais = etiquetar(antes, ["c"], "método");
    expect(desfazerEtiquetar(mais, metodo, ["c"], false)).toEqual(antes);
  });
});
