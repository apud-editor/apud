// @vitest-environment jsdom
// "Editar na Abertura" e "Ir ao bloco" com a Abertura fechada (R18a). Ela se abre acima de onde a pessoa está, e o
// navegador, ao segurar o texto no lugar, às vezes cortava o movimento no meio: a folha parava longe da Abertura. O jsdom
// não rola: aqui se vê que o movimento parte do alto da folha. O caminho inteiro foi conferido num Chrome de verdade.

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios } from "../documento/modelo";
import { ImagensNoEditor } from "../editor/imagens";
import AberturaEmBlocos from "./AberturaEmBlocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = "";
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

it("a Abertura fechada: a folha vai ao alto antes de levar ao bloco; já aberta, o movimento sai de onde a pessoa está", async () => {
  const folha = document.body.appendChild(document.createElement("main"));
  folha.className = "folha";
  const raiz = createRoot(folha);
  const mostrar = async (pedidoDeIr: { bloco: number; n: number } | null) => {
    await act(async () =>
      raiz.render(
        <AberturaEmBlocos
          abertura={{ ...aberturaVazia(), blocos: [{ tipo: "capa" }, { tipo: "sumario" }] }}
          dados={dadosVazios()}
          nomeDaNorma="ABNT"
          modelo={carregarPerfil("abnt.txt").modelo}
          aoMudar={() => {}}
          aoMudarDados={() => {}}
          imagens={new ImagensNoEditor(() => [], () => {})}
          pedidoDeIr={pedidoDeIr}
        />,
      ),
    );
    await new Promise((ok) => setTimeout(ok, 60));
  };
  await mostrar(null);
  const deOnde: number[] = [];
  Element.prototype.scrollIntoView = vi.fn(() => void deOnde.push(folha.scrollTop));
  folha.scrollTop = 6000;
  await mostrar({ bloco: 0, n: 1 });
  expect(deOnde).toEqual([0]);
  folha.scrollTop = 900;
  await mostrar({ bloco: 1, n: 2 });
  expect(deOnde).toEqual([0, 900]);
  act(() => raiz.unmount());
});
