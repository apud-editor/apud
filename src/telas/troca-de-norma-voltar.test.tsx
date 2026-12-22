// @vitest-environment jsdom
// R14b (item 4): o Esc e o ✕ da pergunta da troca desfazem a troca, como o "Voltar"; "Manter as folhas" não desfaz.

import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import TrocaDeNorma from "./TrocaDeNorma";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("os três botões da troca de modelo", () => {
  it("Voltar, Esc e ✕ voltam; Manter as folhas mantém", async () => {
    const voltar = vi.fn();
    const manter = vi.fn();
    const div = document.createElement("div");
    document.body.append(div);
    const raiz = createRoot(div);
    const pergunta = { norma: "APA", naoPede: [{ tipo: "capa" as const, rotulo: "Capa" }], comecaCom: [] };
    await act(async () => raiz.render(<TrocaDeNorma pergunta={pergunta} nomeDeAntes="ABNT" aoAplicar={() => {}} aoManter={manter} aoVoltar={voltar} />));
    const botao = (nome: string) => Array.from(document.querySelectorAll("button")).find((b) => (b.getAttribute("aria-label") ?? b.textContent) === nome)!;
    await act(async () => botao("Voltar à ABNT").click());
    await act(async () => botao("Fechar").click());
    await act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(voltar).toHaveBeenCalledTimes(3);
    expect(manter).not.toHaveBeenCalled();
    await act(async () => botao("Manter as folhas").click());
    expect(manter).toHaveBeenCalledTimes(1);
    act(() => raiz.unmount());
    div.remove();
  });
});
