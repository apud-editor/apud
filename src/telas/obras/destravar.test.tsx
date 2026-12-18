// @vitest-environment jsdom
// R6j (pendência 12): a janela "Destravar as obras" e a marca "Obras travadas" do cabeçalho.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JanelaDestravar, fraseDasOutras } from "./JanelaDestravar";
import { MarcaDasObrasTravadas, desdeQuando } from "./MarcaDasObrasTravadas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: Root;
let div: HTMLDivElement;
beforeEach(() => {
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
});

const clicar = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
const botao = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>("button, [role=radio]")).find((b) => b.textContent?.trim() === texto);

describe("a janela Destravar", () => {
  const linhas = [
    { obra: "silva2019", titulo: "Clínica e cuidado", nome: "Silva (2019)", mudancas: [{ campo: "editora", rotulo: "Editora", antes: "Ática", depois: "Vozes" }] },
    { obra: "costa2021", titulo: "Escuta no CAPS", nome: "Costa (2021)", mudancas: [{ campo: "volume", rotulo: "Volume", antes: "", depois: "33" }] },
  ];

  it("mostra só as obras que mudaram, com Antes e Agora; todas começam em Atualizar; o foco vai para Destravar", async () => {
    const aoDestravar = vi.fn();
    await act(async () => raiz.render(<JanelaDestravar linhas={linhas} outras={3} aoCancelar={() => {}} aoDestravar={aoDestravar} />));
    const janela = document.querySelector('[role="dialog"]')!;
    expect(janela.textContent).toContain("Destravar as obras");
    expect(janela.textContent).toContain("Editora: Antes Ática · Agora Vozes");
    expect(janela.textContent).toContain("Volume: Antes vazio · Agora 33");
    expect(janela.textContent).toContain("As outras 3 obras não mudaram na Biblioteca.");
    expect(document.activeElement?.textContent).toBe("Destravar");
    // "Continuar travada" no Costa.
    const radios = Array.from(janela.querySelectorAll<HTMLElement>('[role="radio"], input[type="radio"]')).filter((r) => (r.textContent || r.getAttribute("aria-label") || (r as HTMLInputElement).value || "").includes("Continuar"));
    await clicar(radios[1] ?? radios[0]);
    await clicar(botao("Destravar"));
    expect(aoDestravar).toHaveBeenCalledWith({ silva2019: "atualizar", costa2021: "continuar travada" });
  });

  it("a frase do pé conta as outras obras", () => {
    expect(fraseDasOutras(0)).toBeUndefined();
    expect(fraseDasOutras(1)).toBe("A outra obra não mudou na Biblioteca.");
    expect(fraseDasOutras(2)).toBe("As outras 2 obras não mudaram na Biblioteca.");
  });
});

describe("a marca Obras travadas", () => {
  it("abre a janelinha com a data e Destravar as obras…, que fecha a janelinha e pede o destravar", async () => {
    const aoDestravar = vi.fn();
    await act(async () => raiz.render(<MarcaDasObrasTravadas travadasEm="2026-12-18T12:00:00.000Z" aoDestravar={aoDestravar} />));
    const marca = botao("Obras travadas")!;
    expect(marca.getAttribute("aria-expanded")).toBe("false");
    await clicar(marca);
    expect(document.body.textContent).toContain("Desde 18 de dezembro de 2026");
    await clicar(botao("Destravar as obras…"));
    expect(aoDestravar).toHaveBeenCalledTimes(1);
    expect(botao("Destravar as obras…")).toBeUndefined();
  });

  it("a data vazia ou estragada não aparece", () => {
    expect(desdeQuando("xyz")).toBe("");
  });
});
