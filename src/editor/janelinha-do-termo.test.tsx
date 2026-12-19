// @vitest-environment jsdom
// A janelinha de marcar um termo do índice (3n-4c-2), na peça `Janelinha` (R6m-1): os campos, o Enter e o OK que aplicam,
// "Tirar do índice". Desde a R8e (linha 6 da lista final), é uma janelinha de escrever: "Salvar" e o Enter gravam; o Esc,
// o ✕ e o clique fora fecham sem gravar e, com algo mudado, guardam o rascunho (o aviso "Termo não salvo"); "Cancelar"
// descarta calado.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { EstadoDaMarcaDoIndice } from "./edicao-do-termo";
import JanelinhaDoTermo from "./JanelinhaDoTermo";
import type { DadosDoTermo, TrechoDoTermo } from "./termo-do-indice";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a janelinha do termo do índice", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let aplicou: DadosDoTermo | null;
  let tirou: boolean;
  let fechou: boolean;
  let rascunho: DadosDoTermo | null;

  const abrir = async (jaMarcado = false, retomado?: DadosDoTermo) => {
    rascunho = null;
    aplicou = null;
    tirou = false;
    fechou = false;
    const trecho: TrechoDoTermo = { from: 1, to: 6, texto: "Freud", jaMarcado, dados: { forma: "", sub: "", tipo: "assunto" } };
    const estado: EstadoDaMarcaDoIndice = { aberta: true, chave: 1, trecho, posicao: { x: 10, y: 10, acima: 0 }, rascunho: retomado };
    await act(async () =>
      raiz.render(<JanelinhaDoTermo estado={estado} aoAplicar={(d) => (aplicou = d)} aoTirar={() => (tirou = true)} aoFechar={() => (fechou = true)} aoGuardarRascunho={(d) => (rascunho = d)} />),
    );
  };
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  // A janelinha (peça `Janelinha`) desenha num portal em `document.body`.
  const campo = (nome: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${nome}"]`)!;
  const escrever = (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });

  it("mostra o trecho e os campos, com o foco no primeiro", async () => {
    await abrir();
    expect(document.querySelector(".jx-trecho")?.textContent).toContain("Freud");
    expect(campo("Como entra no índice")).not.toBeNull();
    expect(campo("Subcabeçalho")).not.toBeNull();
    expect(document.querySelectorAll('[role="radio"]')).toHaveLength(2);
    expect(document.activeElement).toBe(campo("Como entra no índice"));
    expect(document.body.textContent).not.toContain("Tirar do índice");
  });

  it("Enter num campo aplica o que foi escrito", async () => {
    await abrir();
    await escrever(campo("Como entra no índice"), "Freud, Sigmund");
    await act(async () => campo("Como entra no índice").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    expect(aplicou).toEqual({ forma: "Freud, Sigmund", sub: "", tipo: "assunto" });
  });

  it("escolher Nome e apertar Salvar aplica o tipo", async () => {
    await abrir();
    await act(async () => Array.from(document.querySelectorAll<HTMLElement>('[role="radio"]')).find((b) => b.textContent === "Nome")!.click());
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Salvar")!.click());
    expect(aplicou?.tipo).toBe("nome");
  });

  it("num termo já marcado há “Tirar do índice”", async () => {
    await abrir(true);
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Tirar do índice")!.click());
    expect(tirou).toBe(true);
  });

  it("Esc não grava o que foi escrito: guarda o rascunho", async () => {
    await abrir();
    await escrever(campo("Subcabeçalho"), "Obras");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(aplicou).toBeNull();
    expect(rascunho).toEqual({ forma: "", sub: "Obras", tipo: "assunto" });
  });

  it("“Cancelar” descarta calado, sem rascunho", async () => {
    await abrir();
    await escrever(campo("Subcabeçalho"), "Obras");
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Cancelar")!.click());
    expect(fechou).toBe(true);
    expect(aplicou).toBeNull();
    expect(rascunho).toBeNull();
  });

  it("o rascunho volta como estava (o “Continuar”)", async () => {
    await abrir(false, { forma: "Freud, S.", sub: "Obras", tipo: "nome" });
    expect(campo("Como entra no índice").value).toBe("Freud, S.");
    expect(campo("Subcabeçalho").value).toBe("Obras");
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Salvar")!.click());
    expect(aplicou).toEqual({ forma: "Freud, S.", sub: "Obras", tipo: "nome" });
  });

  it("clicar fora sem ter mudado nada só fecha", async () => {
    await abrir();
    await act(async () => document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(fechou).toBe(true);
    expect(aplicou).toBeNull();
  });

  it("clicar fora depois de uma mudança não grava: guarda o rascunho", async () => {
    await abrir();
    await escrever(campo("Subcabeçalho"), "Obras");
    await act(async () => document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(aplicou).toBeNull();
    expect(rascunho).toEqual({ forma: "", sub: "Obras", tipo: "assunto" });
  });
});
