// @vitest-environment jsdom
// R14b (item 5): o segundo clique de um clique duplo não atravessa a janela que o primeiro fechou.

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Janela } from "./Janela";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const atras = vi.fn();
function Tela() {
  const [aberta, setAberta] = useState(true);
  return (
    <>
      <button type="button" id="atras" onMouseDown={atras}>
        atrás
      </button>
      {aberta && (
        <Janela titulo="Exportar" aoFechar={() => setAberta(false)} acoes={<button type="button" id="salvar" onClick={() => setAberta(false)}>Salvar</button>}>
          <p>miolo</p>
        </Janela>
      )}
    </>
  );
}

describe("o clique duplo e a janela", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(async () => {
    atras.mockClear();
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
    await act(async () => raiz.render(<Tela />));
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const apertar = async (alvo: Element, detail: number) => {
    const ev = new MouseEvent("mousedown", { bubbles: true, cancelable: true, detail });
    await act(async () => void alvo.dispatchEvent(ev));
    return ev;
  };
  const clicar = async (id: string, detail: number) => act(async () => void document.getElementById(id)!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail })));

  it("o segundo clique não chega ao que está atrás; um clique de verdade, logo depois, chega", async () => {
    await clicar("salvar", 1);
    expect(document.getElementById("salvar")).toBeNull();
    const segundo = await apertar(document.getElementById("atras")!, 2);
    expect(segundo.defaultPrevented).toBe(true);
    expect(atras).not.toHaveBeenCalled();
    await apertar(document.getElementById("atras")!, 1);
    expect(atras).toHaveBeenCalledTimes(1);
    // E a vigia acabou: um clique duplo de agora é da pessoa.
    await apertar(document.getElementById("atras")!, 2);
    expect(atras).toHaveBeenCalledTimes(2);
  });

  it("fechar pelo teclado (um clique sem o mouse) não engole nada", async () => {
    await clicar("salvar", 0);
    await apertar(document.getElementById("atras")!, 2);
    expect(atras).toHaveBeenCalledTimes(1);
  });
});
