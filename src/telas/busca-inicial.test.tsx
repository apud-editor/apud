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
