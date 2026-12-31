// @vitest-environment jsdom
// O campo que falta numa obra (R6j, escolha do Francisco em 18/12/2026, "Um ponto no nome"): um ponto amarelo depois do
// nome do campo; a caixa fica igual às outras (a faixa amarela de 4 px na borda esquerda saiu).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Referencia } from "../../documento/modelo";
import type { ChaveMostrada } from "../../referencias/previa-do-formulario";
import FormularioDeReferencia from "../FormularioDeReferencia";
import type { EstiloDoFormulario } from "../estilo-do-formulario";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const estilo: EstiloDoFormulario = {
  montar: async (rs) => rs.map((r) => [{ texto: r.titulo }]),
  camposMostrados: async () => new Set<ChaveMostrada>(["publicacao.titulo", "titulo"] as ChaveMostrada[]),
};

const artigo: Referencia = { id: "a", tipo: "artigo", autores: [{ sobrenome: "Merhy", prenomes: "Emerson Elias" }], titulo: "O ato de cuidar", data: { ano: 2004 } } as Referencia;

describe("o campo que falta (R6j)", () => {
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

  it("ganha um ponto amarelo depois do nome; o campo preenchido não", async () => {
    await act(async () => {
      raiz.render(<FormularioDeReferencia base={artigo} existentes={[]} aoSalvar={() => {}} aoCancelar={() => {}} estilo={estilo} />);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    const revista = Array.from(div.querySelectorAll(".campo-form")).find((l) => l.textContent?.startsWith("Revista"));
    expect(revista?.classList.contains("falta")).toBe(true);
    expect(revista?.querySelector(".ap-ponto-que-falta")).not.toBeNull();
    const titulo = Array.from(div.querySelectorAll(".campo-form")).find((l) => l.textContent?.startsWith("Título do artigo"));
    expect(titulo?.querySelector(".ap-ponto-que-falta")).toBeNull();
  });

  it("W18 (R9b): clicar no dado que falta, na referência pronta, leva ao campo dele, com o foco", async () => {
    // A referência pronta leva a revista (que falta) entre os marcadores: o estilo de mentira põe o título da revista.
    const comARevista: EstiloDoFormulario = { ...estilo, montar: async (rs) => rs.map((r) => [{ texto: `${r.titulo}. ${r.publicacao?.titulo ?? ""}` }]) };
    await act(async () => {
      raiz.render(<FormularioDeReferencia base={artigo} existentes={[]} aoSalvar={() => {}} aoCancelar={() => {}} estilo={comARevista} />);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400));
    });
    const marca = div.querySelector<HTMLButtonElement>(".form-ref__falta button");
    expect(marca?.textContent).toBe("[revista]");
    await act(async () => marca!.click());
    const revista = Array.from(div.querySelectorAll(".campo-form")).find((l) => l.textContent?.startsWith("Revista"));
    expect(document.activeElement).toBe(revista?.querySelector("[contenteditable]"));
  });

  it("nenhum estilo põe a faixa na borda do campo que falta", () => {
    for (const arquivo of ["obras.css", "pecas-campo.css", "campo-do-titulo.css"]) {
      const css = readFileSync(join(import.meta.dirname, "..", "..", "estilo", arquivo), "utf8");
      expect(css, arquivo).not.toMatch(/border-left:[^;]*--falta-faixa/);
    }
  });
});
