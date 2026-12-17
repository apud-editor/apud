// @vitest-environment jsdom
// Passim, Cf. e et seq. na janela da citação (14e): os três botões no cartão da obra, só em citação em nota.
// A janela é a peça Janela, que vai num portal em document.body: os testes procuram no documento, não no div.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Citacao, Referencia } from "../documento/modelo";
import type { CitacaoMontada } from "../citacoes/motor";
import type { EstadoDaJanela } from "./citacoes";
import JanelaDeCitacao from "./JanelaDeCitacao";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const refs: Referencia[] = [
  { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Obra silva", data: { ano: 2019 } },
  { id: "lima", tipo: "livro", autores: [{ sobrenome: "Lima", prenomes: "Bia" }], titulo: "Obra lima", data: { ano: 2018 } },
];
const montada: CitacaoMontada = { pedacos: [{ texto: "(Silva, 2019)" }], obras: [], avisos: [] };
const estado = (citacao: Citacao | null): EstadoDaJanela => ({ aberta: true, chave: 1, modo: citacao ? "editar" : "inserir", origem: "botao", de: 1, ate: 1, citacao });

describe("os botões passim, Cf. e et seq. na janela da citação", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let confirmada: Citacao | null;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    confirmada = null;
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });
  const abrir = async (citacao: Citacao | null, emNotas = true) =>
    act(async () => raiz.render(<JanelaDeCitacao estado={estado(citacao)} referencias={refs} previa={() => montada} citacaoEmNotas={emNotas} aoConfirmar={(c) => (confirmada = c)} aoRemover={() => {}} aoFechar={() => {}} aoEscreverArroba={() => {}} />));
  const botao = (nome: string, i = 0) => Array.from(document.querySelectorAll(".cj-expressoes"))[i].querySelector<HTMLButtonElement>(`button:nth-child(${["Cf.", "passim", "et seq."].indexOf(nome) + 1})`)!;
  const clicar = (b: HTMLElement) => act(async () => void b.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const confirmar = () => act(async () => void document.querySelector("#formulario-da-citacao")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  const pagina = (i = 0) => document.querySelector<HTMLInputElement>(`#citacao-pagina-${i}`)!;
  const escrever = (campo: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });

  it("só aparecem na citação em nota", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] }, false);
    expect(document.querySelector(".cj-expressoes")).toBeNull();
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] }, true);
    expect(document.querySelectorAll(".cj-expressoes")).toHaveLength(1);
  });

  it("passim fica no lugar da página: o campo esvazia e desativa; desligar devolve o campo", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva", localizador: { tipo: "pagina", valor: "15" } }] });
    expect(pagina().value).toBe("15");
    await clicar(botao("passim"));
    expect(pagina().value).toBe("");
    expect(pagina().disabled).toBe(true);
    expect(botao("passim").getAttribute("aria-pressed")).toBe("true");
    expect(botao("et seq.").disabled).toBe(true);
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "silva", depois: "passim" }] });
    await clicar(botao("passim"));
    expect(pagina().disabled).toBe(false);
  });

  it("Cf. e et seq. com a página; o et seq. só liga com a página escrita e sai quando a página some", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    expect(botao("et seq.").disabled).toBe(true);
    await escrever(pagina(), "15");
    expect(botao("et seq.").disabled).toBe(false);
    await clicar(botao("Cf."));
    await clicar(botao("et seq."));
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "silva", antes: "Cf.", depois: "et seq.", localizador: { valor: "15" } }] });
    await escrever(pagina(), "");
    expect(botao("et seq.").getAttribute("aria-pressed")).toBe("false");
  });

  it("o “cf.” escrito à mão em “Antes” acende o Cf. e não se repete", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva", antes: "cf." }] });
    expect(botao("Cf.").getAttribute("aria-pressed")).toBe("true");
    await clicar(botao("Cf."));
    await confirmar();
    expect((confirmada as { obras: { antes?: string }[] }).obras[0].antes).toBeUndefined();
  });

  it("com duas obras, cada uma tem os seus três botões", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva", localizador: { tipo: "pagina", valor: "15" } }, { referencia: "lima" }] });
    expect(document.querySelectorAll(".cj-expressoes")).toHaveLength(2);
    await clicar(botao("et seq.", 0));
    await clicar(botao("passim", 1));
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "silva", depois: "et seq." }, { referencia: "lima", depois: "passim" }] });
  });
});
