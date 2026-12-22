// @vitest-environment jsdom
// R14b (item 2): clicar num título da Estrutura o leva ao meio. O cursor vai sem rolar (o rolar dele, que ia só o mínimo,
// interrompia o rolar suave) e quem rola é só o bloco.

import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { carregarPerfil } from "../../../scripts/prova-lib";
import { TitulosDoTrabalho } from "../../editor/titulos";
import { AparenciaDaNorma } from "../../editor/extensoes";
import Estrutura from "./Estrutura";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("ir ao título pela Estrutura", () => {
  it("põe o cursor sem rolar e depois leva o título ao meio", async () => {
    const passos: string[] = [];
    const foco = vi.fn();
    const rolar = vi.fn(() => passos.push("rolar"));
    const corrente = {
      focus: (...a: unknown[]) => (foco(...a), corrente),
      setTextSelection: () => corrente,
      run: () => (passos.push("cursor"), true),
    };
    const titulo = { getBoundingClientRect: () => ({ height: 40 }), scrollIntoView: rolar };
    const editor = {
      state: { doc: { childCount: 1, child: () => ({ nodeSize: 2 }) }, selection: { $from: { index: () => 0 } } },
      view: { nodeDOM: () => titulo, dom: { closest: () => ({ getBoundingClientRect: () => ({ height: 700 }) }) } },
      chain: () => corrente,
      on: () => {},
      off: () => {},
    };
    const div = document.createElement("div");
    const raiz = createRoot(div);
    const blocos = [{ tipo: "titulo" as const, nivel: 1 as const, trechos: [{ texto: "Escuta inicial" }] }];
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarPerfil("abnt.txt").modelo, "tcc");
    await act(async () => raiz.render(<Estrutura blocos={blocos} editor={editor as never} aparencia={new AparenciaDaNorma()} titulos={titulos} aoEsconder={() => {}} />));
    await act(async () => div.querySelector<HTMLButtonElement>(".md-estrutura__item")!.click());
    expect(foco).toHaveBeenCalledWith(undefined, { scrollIntoView: false });
    expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ block: "center" }));
    expect(passos).toEqual(["cursor", "rolar"]);
    act(() => raiz.unmount());
  });
});
