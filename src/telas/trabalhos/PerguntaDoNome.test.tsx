// @vitest-environment jsdom
// A pergunta "Já existe um trabalho com este nome" (R14d): os textos, o Esc e o Enter que confirmou o nome, que não pode
// responder por engano (achado no Chrome: ele clicava em "Manter os dois" antes de a pessoa ler).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JanelaDoNomeRepetido } from "./PerguntaDoNome";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: Root | undefined;
afterEach(async () => {
  await act(async () => raiz?.unmount());
  document.body.innerHTML = "";
});

async function abrir(quantos: number) {
  const aoResponder = vi.fn();
  const lugar = document.body.appendChild(document.createElement("div"));
  await act(async () => {
    raiz = createRoot(lugar);
    raiz.render(<JanelaDoNomeRepetido nome="TCC" livre="TCC (2)" quantos={quantos} aoResponder={aoResponder} />);
  });
  await act(async () => void (await new Promise((r) => setTimeout(r, 30))));
  return aoResponder;
}
const texto = () => document.body.textContent!.replace(/\u00a0/g, " ");
const botoes = () => Array.from(document.querySelectorAll("button")).map((b) => b.textContent).filter(Boolean);
/** Aperta a tecla no que está com o foco; devolve se o navegador seguiria com ela (num botão, o Enter vira clique). */
const apertar = (key: string, repeat = false) => {
  const e = new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true });
  act(() => void document.activeElement!.dispatchEvent(e));
  return !e.defaultPrevented;
};

describe("a pergunta do nome repetido", () => {
  it("diz o nome que este recebe, e o foco começa em Manter os dois", async () => {
    await abrir(1);
    expect(texto()).toContain("“TCC” já está nesta pasta. Se mantiver os dois, este fica “TCC (2)”.");
    expect(botoes()).toEqual(["Cancelar", "Substituir", "Manter os dois"]);
    expect(document.activeElement?.textContent).toBe("Manter os dois");
  });

  it("o Enter que confirmou o nome, ainda apertado, não responde; um Enter novo responde", async () => {
    await abrir(1);
    expect(apertar("Enter", true)).toBe(false);
    expect(apertar("Enter")).toBe(true);
  });

  it("o Esc cancela", async () => {
    const aoResponder = await abrir(1);
    apertar("Escape");
    await act(async () => void (await new Promise((r) => setTimeout(r, 400))));
    expect(aoResponder).toHaveBeenCalledWith("cancelar");
  });

  it("com mais de um trabalho com o nome, não oferece Substituir", async () => {
    await abrir(2);
    expect(botoes()).toEqual(["Cancelar", "Manter todos"]);
    expect(texto()).toContain("Mais de um trabalho desta pasta se chama “TCC”.");
  });
});
