// @vitest-environment jsdom
// O grupo de botões que ligam e desligam (R6m-1, polimento): cada botão por conta própria, nome acessível e estado.

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GrupoDeLigados } from "./GrupoDeLigados";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReturnType<typeof createRoot> | undefined;
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = undefined;
  document.body.innerHTML = "";
});

describe("GrupoDeLigados", () => {
  it("é um grupo com nome, e cada botão diz o que é e se está ligado", () => {
    const alvo = document.body.appendChild(document.createElement("div"));
    raiz = createRoot(alvo);
    const alternar = vi.fn();
    act(() =>
      raiz!.render(
        <GrupoDeLigados
          rotulo="Estilo"
          itens={[
            { nome: "Negrito", conteudo: <b>B</b>, ligado: true, aoAlternar: alternar },
            { nome: "Itálico", conteudo: <i>I</i>, ligado: false, aoAlternar: () => {} },
          ]}
        />,
      ),
    );
    const grupo = alvo.querySelector('[role="group"]')!;
    expect(grupo.getAttribute("aria-label")).toBe("Estilo");
    const [negrito, italico] = Array.from(grupo.querySelectorAll("button"));
    expect(negrito.getAttribute("aria-label")).toBe("Negrito");
    expect(negrito.getAttribute("aria-pressed")).toBe("true");
    expect(italico.getAttribute("aria-pressed")).toBe("false");
    act(() => negrito.click());
    expect(alternar).toHaveBeenCalledTimes(1);
  });
});
