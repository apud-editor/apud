// @vitest-environment jsdom
// R8g (linha 32): na Estrutura, a linha da lista de referências é só o nome ("REFERÊNCIAS"), sem a frase "obras citadas, na forma da norma".
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { TitulosDoTrabalho } from "../../editor/titulos";
import type { AparenciaDaNorma } from "../../editor/extensoes";
import Estrutura from "./Estrutura";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a Estrutura e a lista de referências (R8g)", () => {
  let div: HTMLDivElement | null = null;
  afterEach(() => div?.remove());

  it("a linha das referências diz só o nome, sem frase de explicação", async () => {
    div = document.createElement("div");
    document.body.appendChild(div);
    const aparencia = Object.assign(new EventTarget(), { rotuloDasReferencias: "REFERÊNCIAS" }) as unknown as AparenciaDaNorma;
    const blocos = [{ tipo: "referencias" }] as never;
    await act(async () => createRoot(div!).render(<Estrutura blocos={blocos} editor={null} aparencia={aparencia} titulos={new TitulosDoTrabalho()} aoEsconder={() => {}} />));
    const item = div.querySelector(".md-estrutura__item")!;
    expect(item.textContent).toBe("REFERÊNCIAS");
    expect(div.textContent).not.toContain("obras citadas");
  });
});
