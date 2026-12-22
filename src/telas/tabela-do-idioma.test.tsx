// @vitest-environment jsdom
// A tabela de um idioma no Editor de modelo (3n-4d): o que o campo mostra e o que grava.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import TabelaDoIdioma from "./TabelaDoIdioma";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const apa = carregarModelo("apa.txt");
const revista = () => modeloAPartirDe(apa, "Revista X", { codigo: "m-1a2b3c4d", data: "08/12/2026" });

describe("a tabela do idioma", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let escritas: Array<[string, string, string]>;
  let recusar: string | null;

  const abrir = async (modelo = apa) => {
    escritas = [];
    recusar = null;
    await act(async () =>
      raiz.render(
        <TabelaDoIdioma
          elemento="idiomas.ingles"
          modelo={modelo}
          deCima={apa}
          nomeDoModelo={modelo === apa ? "APA" : "Revista X"}
          nomeDeCima="APA"
          aoEscrever={(e, p, t) => {
            escritas.push([e, p, t]);
            return recusar ? { ok: false, erro: recusar } : { ok: true };
          }}
        />,
      ),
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

  const campo = (propriedade: string) => div.querySelector<HTMLTextAreaElement>(`.ti-linha[data-propriedade="${CSS.escape(propriedade)}"] .ap-campo__entrada`)!;
  const linha = (propriedade: string) => div.querySelector<HTMLElement>(`.ti-linha[data-propriedade="${CSS.escape(propriedade)}"]`)!;
  const escrever = (el: HTMLTextAreaElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const sair = (el: HTMLTextAreaElement) =>
    act(async () => {
      el.focus();
      el.blur();
    });

  it("mostra os grupos, a palavra em português ao lado da tradução e as datas em cima", async () => {
    await abrir();
    expect(Array.from(div.querySelectorAll("h4")).map((h) => h.textContent)).toEqual([
      "Datas",
      "A Abertura e as listas",
      "As peças da capa, da folha de rosto, da folha de aprovação e do artigo",
      "As ilustrações",
      "As referências, as notas e o que vem depois do texto",
      "As citações e o estilo da lista",
      "Os rótulos que o programa escreve nas referências",
    ]);
    expect(linha("Sumário").querySelector("label")?.textContent).toBe("Sumário");
    expect(campo("Sumário").value).toBe("Contents");
    expect(campo("data por extenso").value).toBe("{mês} {dia}, {ano}");
    // Sem tradução: o campo fica vazio, com o aviso cinza.
    expect(campo("Errata").value).toBe("");
    expect(campo("Errata").placeholder).toBe("sem tradução");
    expect(campo("data por extenso").placeholder).toBe("");
  });

  it("gravar ao sair do campo: a palavra e o que foi escrito", async () => {
    await abrir();
    await escrever(campo("Sumário"), " Table of contents ");
    expect(escritas).toEqual([]);
    await sair(campo("Sumário"));
    expect(escritas).toEqual([["idiomas.ingles", "Sumário", "Table of contents"]]);
  });

  it("sem mudar nada, nada se grava", async () => {
    await abrir();
    await escrever(campo("Sumário"), "Contents");
    await sair(campo("Sumário"));
    expect(escritas).toEqual([]);
  });

  it("esvaziar o campo grava a própria palavra (sem tradução)", async () => {
    await abrir();
    await escrever(campo("Sumário"), "");
    await sair(campo("Sumário"));
    expect(escritas).toEqual([["idiomas.ingles", "Sumário", "Sumário"]]);
  });

  it("Enter grava, e Esc desfaz o que se escreveu", async () => {
    await abrir();
    await escrever(campo("Sumário"), "Index");
    await act(async () => campo("Sumário").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(campo("Sumário").value).toBe("Contents");
    await sair(campo("Sumário"));
    expect(escritas).toEqual([]);
    await escrever(campo("Sumário"), "Index");
    campo("Sumário").focus();
    await act(async () => campo("Sumário").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    expect(escritas).toEqual([["idiomas.ingles", "Sumário", "Index"]]);
  });

  it("o “Voltar” só aparece onde o modelo escreveu a palavra, e escreve a de cima", async () => {
    await abrir();
    expect(div.querySelector(".ti-voltar")).toBeNull();
    const r = mudarNoModelo(apa, revista(), "idiomas.ingles", [["Sumário", "Table of contents"]]);
    if (!r.ok) throw new Error(r.erro);
    await abrir(porCimaDe(apa, r.modelo));
    expect(div.querySelectorAll(".ti-voltar")).toHaveLength(1);
    expect(linha("Sumário").querySelector(".ti-voltar")).not.toBeNull();
    await act(async () => linha("Sumário").querySelector<HTMLButtonElement>(".ti-voltar button")!.click());
    expect(escritas).toEqual([["idiomas.ingles", "Sumário", "Contents"]]);
  });

  it("um valor recusado aparece embaixo do campo", async () => {
    await abrir();
    recusar = "“meses por extenso” precisa de 12 meses.";
    await escrever(campo("meses por extenso"), "January");
    await sair(campo("meses por extenso"));
    expect(linha("meses por extenso").querySelector('[role="alert"]')?.textContent).toBe("“meses por extenso” precisa de 12 meses.");
  });
});
