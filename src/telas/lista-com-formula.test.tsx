// @vitest-environment jsdom
// R27o-6 (item 53): a lista de ilustrações mostrava o código da fórmula do título ("∑E_T^HF") em vez dela.
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";
import { LinhasDaLista } from "./AberturaEmBlocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("a fórmula do título aparece desenhada na lista, como no sumário", async () => {
  const blocos: Bloco[] = [{ tipo: "figura", id: "a", imagem: "x", titulo: [{ texto: "Energia " }, { formula: "E_T^{HF}" }], fonte: [] }];
  const div = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(div);
  await act(async () => raiz.render(<LinhasDaLista qual="ilustracoes" modelo={carregarModelo("abnt.txt")} lerBlocos={() => blocos} />));
  const linha = div.querySelector("li")!;
  expect(linha.textContent).toContain("Energia ");
  expect(linha.querySelector(".eq-amostra")).not.toBeNull();
  await act(async () => raiz.unmount());
});
