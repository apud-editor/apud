// @vitest-environment jsdom
// O erro achado na 5f-5a, no Windows: depois de trazer um PDF, o "Cancelar" do formulário não funcionava
// (o formulário reabria sozinho). A tela de buscar sai do ar com o formulário aberto e, ao voltar, lia de novo
// a busca do PDF e a rodava outra vez.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Consultador, RespostaDaConsulta } from "../referencias/buscaDoi";
import BuscaDeObra from "./BuscaDeObra";
import { useBuscaInicial } from "./busca-inicial";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const crossref = JSON.parse(readFileSync(join(import.meta.dirname, "../referencias/crossref-exemplos/livro.json"), "utf8")) as unknown;

/** A tela-mãe como a gaveta e o Painel: a busca sai do ar enquanto o formulário está aberto. */
function Mae({ consultar, aoPronto }: { consultar: Consultador; aoPronto: (deixar: () => void) => void }) {
  const { deixarPronta, paraABusca } = useBuscaInicial();
  const [formulario, setFormulario] = useState(false);
  aoPronto(() => deixarPronta({ texto: "10.1234/livro.2019.7", buscarJa: true, doPdf: { nome: "a.pdf", primeiraPagina: "" } }));
  return formulario ? (
    <button type="button" onClick={() => setFormulario(false)}>
      Cancelar o formulário
    </button>
  ) : (
    <BuscaDeObra {...paraABusca} referencias={[]} consultar={consultar} aoAchar={() => setFormulario(true)} aoEditarRepetida={() => {}} />
  );
}

describe("a busca que um PDF deixa pronta vale uma vez só", () => {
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
  const espera = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));

  it("cancelar o formulário não roda a busca de novo nem reabre o formulário", async () => {
    const consultar = vi.fn(async () => ({ ok: true, json: crossref }) as RespostaDaConsulta);
    let deixar!: () => void;
    await act(async () => raiz.render(<Mae consultar={consultar} aoPronto={(d) => (deixar = d)} />));
    await act(async () => deixar());
    await espera();
    // A busca achou a obra e o formulário abriu (no lugar da busca).
    const botao = div.querySelector("button");
    expect(botao?.textContent).toBe("Cancelar o formulário");
    const consultasAntes = consultar.mock.calls.length;
    expect(consultasAntes).toBeGreaterThan(0);

    await act(async () => botao!.click());
    await espera();

    // A busca voltou, parada, sem o formulário.
    expect(div.querySelector("#busca-de-obra")).not.toBeNull();
    expect(div.textContent).not.toContain("Cancelar o formulário");
    expect(consultar.mock.calls.length).toBe(consultasAntes);
  });
});

describe("o Cancelar da busca em andamento", () => {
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

  it("cancela de verdade: a busca não recomeça (o botão Cancelar não pode ser o mesmo elemento que vira o Buscar)", async () => {
    // Uma consulta que não responde, até a pessoa cancelar.
    const consultar = vi.fn((_doi: string, sinal: AbortSignal) => new Promise<RespostaDaConsulta>((resolve) => sinal.addEventListener("abort", () => resolve({ ok: false, erro: "cancelada" }))));
    await act(async () => raiz.render(<BuscaDeObra referencias={[]} consultar={consultar} aoAchar={() => {}} aoEditarRepetida={() => {}} />));
    const campo = div.querySelector<HTMLInputElement>("#busca-de-obra")!;
    await act(async () => {
      const definir = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      definir.call(campo, "10.1234/livro.2019.7");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => div.querySelector<HTMLButtonElement>("button[type=submit]")!.click());
    expect(consultar).toHaveBeenCalledTimes(1);
    const cancelar = Array.from(div.querySelectorAll("button")).find((b) => b.textContent === "Cancelar")!;
    expect(cancelar).toBeTruthy();

    await act(async () => cancelar.click());
    await act(async () => void (await new Promise((r) => setTimeout(r, 20))));

    // A causa do defeito: o React reaproveitava o mesmo botão do HTML (que passava de "button" para "submit" no meio do
    // clique), e o navegador, depois do clique, enviava o formulário. Os dois botões precisam ser elementos diferentes.
    const buscar = div.querySelector("button[type=submit]")!;
    expect(buscar).not.toBe(cancelar);
    expect(consultar).toHaveBeenCalledTimes(1); // não buscou de novo
    expect(div.textContent).not.toContain("Buscando a obra");
    expect(div.querySelector("button[type=submit]")?.textContent).toBe("Buscar");
  });
});

describe("o e-mail do Crossref saiu da busca (R6j, R6h)", () => {
  it("a busca não tem mais o campo do e-mail: ele mora nas Preferências, no mesmo lugar de antes", async () => {
    const div = document.createElement("div");
    document.body.appendChild(div);
    const raiz = createRoot(div);
    await act(async () => raiz.render(<BuscaDeObra referencias={[]} consultar={async () => ({ ok: false, erro: "cancelada" }) as RespostaDaConsulta} aoAchar={() => {}} aoEditarRepetida={() => {}} />));
    expect(div.textContent).not.toMatch(/Crossref/);
    expect(div.querySelector(".email-crossref, input[type=email]")).toBeNull();
    act(() => raiz.unmount());
    div.remove();
  });
});
