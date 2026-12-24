// @vitest-environment jsdom
// R2d-1, item M-51: o menu "Levar…" das obras não fechava como os outros. Desde a R6j ele não existe: é o botão
// "Exportar…", que abre a janela "Exportar obras" (desenho da R3c, escolha 13), com quais obras e o formato. A janela
// fecha como as outras (o Esc, Cancelar), lembra o formato e avisa onde o arquivo ficou.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import LevarObras from "./LevarObras";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const obra = (id: string, sobrenome: string) => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo: "Um livro", data: { ano: 2020 } }) as unknown as Referencia;

describe("a janela “Exportar obras” (M-51, R6j)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    localStorage.clear();
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    limparOsAvisos();
  });

  const montar = (obras: Parameters<typeof LevarObras>[0]["obras"], levar: (n: string, t: string) => Promise<string | null> = async () => null, mostrar?: (c: string) => Promise<void>) =>
    act(async () =>
      raiz.render(
        <div>
          <LevarObras obras={obras} nomeDoArquivo="Obras" levar={levar} mostrar={mostrar} />
          <LugarDosAvisos />
        </div>,
      ),
    );
  const botao = () => div.querySelector<HTMLButtonElement>("button[aria-haspopup=dialog]")!;
  const janela = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const escolha = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>('[role="radio"]')).find((r) => r.textContent?.includes(texto))!;
  const doPe = (texto: string) => Array.from(janela()!.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === texto)!;
  // Exportar carrega o conversor na primeira vez, e com a máquina ocupada isso passa de qualquer espera fixa: espera o aviso sair.
  const esperar = async (jaFoi = () => !!div.querySelector(".ap-aviso")) => {
    for (let i = 0; i < 500 && !jaFoi(); i++) await act(async () => new Promise((r) => setTimeout(r, 10)));
  };

  it("o botão “Exportar…” abre a janela com os três formatos, só com os nomes (sem a frase de cada um, R8g); o CSL-JSON vem escolhido", async () => {
    await montar([obra("a", "Silva")]);
    expect(botao().textContent).toContain("Exportar…");
    await act(async () => botao().click());
    expect(janela()?.textContent).toContain("Exportar obras");
    expect(janela()?.textContent).toContain("1 obra");
    expect(escolha("CSL-JSON").textContent).toBe("CSL-JSON");
    expect(escolha("BibTeX").textContent).toBe("BibTeX");
    expect(escolha("RIS").textContent).toBe("RIS");
    expect(escolha("BibTeX")).toBeTruthy();
    expect(escolha("RIS")).toBeTruthy();
    expect(escolha("CSL-JSON").getAttribute("aria-checked")).toBe("true");
  });

  it("o Esc fecha a janela e devolve o foco ao botão; Cancelar também fecha", async () => {
    await montar([obra("a", "Silva")]);
    await act(async () => botao().focus());
    await act(async () => botao().click());
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(janela()).toBeNull();
    expect(document.activeElement).toBe(botao());
    await act(async () => botao().click());
    await act(async () => doPe("Cancelar").click());
    expect(janela()).toBeNull();
  });

  it("exporta no formato escolhido, avisa onde o arquivo ficou e lembra o formato", async () => {
    const levar = vi.fn(async (nome: string) => `C:\\${nome}`);
    await montar([obra("a", "Silva")], levar);
    await act(async () => botao().click());
    await act(async () => escolha("RIS").click());
    await act(async () => doPe("Exportar…").click());
    await esperar();
    expect(levar).toHaveBeenCalledWith("Obras.ris", expect.stringContaining("Silva"));
    expect(janela()).toBeNull();
    expect(div.textContent).toContain("Exportei 1 obra em RIS: Obras.ris. Alguns dados só o CSL-JSON guarda.");
    await act(async () => botao().click());
    expect(escolha("RIS").getAttribute("aria-checked")).toBe("true");
  });

  it("W39: o aviso mostra só o nome do arquivo, sem o caminho, com “Mostrar na pasta” no programa", async () => {
    const mostrar = vi.fn(async () => {});
    await montar([obra("a", "Silva")], async (nome: string) => `C:\\Users\\Fulano\\Documents\\${nome}`, mostrar);
    await act(async () => botao().click());
    await act(async () => escolha("BibTeX").click());
    await act(async () => doPe("Exportar…").click());
    await esperar();
    const aviso = div.querySelector<HTMLElement>(".ap-aviso")!;
    expect(aviso.textContent).toContain("Exportei 1 obra em BibTeX: Obras.bib.");
    expect(aviso.textContent).not.toContain("Users");
    const naPasta = Array.from(aviso.querySelectorAll("button")).find((b) => b.textContent === "Mostrar na pasta")!;
    await act(async () => naPasta.click());
    expect(mostrar).toHaveBeenCalledWith("C:\\Users\\Fulano\\Documents\\Obras.bib");
  });

  it("cancelar a janela “Salvar como” deixa a janela aberta, sem aviso", async () => {
    const levar = vi.fn(async () => null);
    await montar([obra("a", "Silva")], levar);
    await act(async () => botao().click());
    await act(async () => doPe("Exportar…").click());
    await esperar(() => levar.mock.calls.length > 0);
    expect(levar).toHaveBeenCalled();
    expect(janela()).not.toBeNull();
    expect(div.textContent).not.toContain("Exportei");
  });

  it("com escolhidas, a janela pergunta quais obras: as escolhidas vêm primeiro", async () => {
    const levar = vi.fn(async () => "C:\\Obras.json");
    const todas = [obra("a", "Silva"), obra("b", "Souza"), obra("c", "Lima")];
    await montar(
      [
        { id: "escolhidas", rotulo: "As 2 escolhidas", obras: todas.slice(0, 2) },
        { id: "todas", rotulo: "Todas (3)", obras: todas },
      ],
      levar,
    );
    await act(async () => botao().click());
    expect(escolha("As 2 escolhidas").getAttribute("aria-checked")).toBe("true");
    await act(async () => escolha("Todas (3)").click());
    await act(async () => doPe("Exportar…").click());
    await esperar();
    const texto = (levar.mock.calls[0] as unknown as [string, string])[1];
    expect(texto).toContain("Lima");
  });

  it("sem obras, o botão fica desligado", async () => {
    await montar([]);
    expect(botao().disabled).toBe(true);
  });
});
