// @vitest-environment jsdom
// R0c-2 na tela: o DOI como campo (A-D3 = B-M9), o "×" do campo aberto pelo "+" (A-10 = B-10) e a linha do que está
// guardado com a obra, cada dado com um "×" (B-M9, B-6.6).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import type { RespostaDaConsulta } from "../referencias/buscaDoi";
import BuscaDeObra, { type OrigemDaBuscaNaTela } from "./BuscaDeObra";
import FormularioDeReferencia from "./FormularioDeReferencia";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nada = () => {};

describe("o formulário da obra (R0c-2)", () => {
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

  let salvas: Referencia[] = [];
  const desenhar = async (base?: Referencia) => {
    salvas = [];
    await act(async () => raiz.render(<FormularioDeReferencia base={base} existentes={[]} aoSalvar={(r) => salvas.push(r)} aoCancelar={nada} />));
  };
  const botoes = () => Array.from(div.querySelectorAll("button"));
  const botao = (texto: string) => botoes().find((b) => b.textContent?.trim() === texto);
  const porRotulo = (rotulo: string) => botoes().find((b) => b.getAttribute("aria-label") === rotulo);
  const clicar = (b: HTMLElement | undefined) =>
    act(async () => {
      if (!b) throw new Error("não achei o botão");
      b.click();
    });
  const escrever = (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const salvar = () => clicar(botoes().find((b) => b.type === "submit"));
  const campoDe = (rotulo: string) => Array.from(div.querySelectorAll("label")).find((l) => l.firstChild?.textContent?.trim().startsWith(rotulo))?.querySelector("input") ?? null;

  const artigo: Referencia = { id: "a", tipo: "artigo", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Um artigo", data: { ano: 2020 }, publicacao: { titulo: "Revista" }, doi: "10.1590/abc" };

  it("o DOI aparece num campo, e apagá-lo tira o DOI da obra", async () => {
    await desenhar(artigo);
    expect(div.textContent).not.toContain("DOI guardado com a obra");
    const doi = campoDe("DOI");
    expect(doi?.value).toBe("10.1590/abc");
    await escrever(doi!, "");
    await salvar();
    expect(salvas).toHaveLength(1);
    expect("doi" in salvas[0]).toBe(false);
  });

  it("o campo aberto pelo “+” se fecha pelo “×”, e o dado sai", async () => {
    await desenhar({ ...artigo, issn: "1413-389X" });
    // O ISSN já preenchido aparece aberto; o "×" o fecha e volta o "+ ISSN".
    expect(campoDe("ISSN")?.value).toBe("1413-389X");
    await clicar(porRotulo("Tirar ISSN"));
    expect(campoDe("ISSN")).toBeNull();
    await clicar(botao("Mais dados ›"));
    expect(botao("+ ISSN")).toBeDefined();
    // Aberto pelo "+" e fechado pelo "×", sem escrever nada.
    await clicar(botao("+ Idioma"));
    expect(campoDe("Idioma")).not.toBeNull();
    await clicar(porRotulo("Tirar Idioma"));
    expect(campoDe("Idioma")).toBeNull();
    await salvar();
    expect(salvas[0].issn).toBeUndefined();
  });

  it("o que a obra tem e o tipo não mostra fica numa linha no fim, cada dado com um “×”", async () => {
    const site: Referencia = { id: "g1", tipo: "site", autores: [], titulo: "Vacina", data: { ano: 2021 }, publicacao: { titulo: "Portal G1" }, semForma: { archive: "Arquivo do Zotero" } };
    await desenhar(site);
    const linha = div.querySelector('[role="group"][aria-label="Guardado com a obra"]');
    expect(linha?.textContent).toContain("Publicação: Portal G1");
    expect(linha?.textContent).toContain("Arquivo: Arquivo do Zotero");
    await clicar(porRotulo("Tirar Arquivo"));
    expect(div.querySelector('[aria-label="Guardado com a obra"]')?.textContent).not.toContain("Arquivo do Zotero");
    await salvar();
    expect(salvas[0].publicacao).toEqual({ titulo: "Portal G1" });
    expect(salvas[0].semForma).toBeUndefined();
  });

  it("a busca pelo DOI continua preenchendo o campo, e o DOI achado pode ser apagado", async () => {
    const crossref = JSON.parse(readFileSync(join(import.meta.dirname, "../referencias/crossref-exemplos/livro.json"), "utf8")) as unknown;
    const consultar = vi.fn(async () => ({ ok: true, json: crossref }) as RespostaDaConsulta);
    // A tela-mãe como a gaveta: a busca acha a obra e abre o formulário com ela.
    function Mae() {
      const [achada, setAchada] = useState<{ r: Referencia; origem: OrigemDaBuscaNaTela } | null>(null);
      return achada ? (
        <FormularioDeReferencia base={achada.r} origemDaBusca={achada.origem} existentes={[]} aoSalvar={(r) => salvas.push(r)} aoCancelar={nada} />
      ) : (
        <BuscaDeObra referencias={[]} consultar={consultar} aoAchar={(r, origem) => setAchada({ r, origem })} aoEditarRepetida={nada} inicial={{ chave: 1, texto: "10.1234/livro.2019.7", buscarJa: true }} aoUsarInicial={nada} />
      );
    }
    salvas = [];
    await act(async () => raiz.render(<Mae />));
    await act(async () => void (await new Promise((r) => setTimeout(r, 30))));
    const doi = campoDe("DOI");
    expect(doi?.value).toMatch(/^10\./);
    await escrever(doi!, "");
    await salvar();
    expect(salvas).toHaveLength(1);
    expect(salvas[0].doi).toBeUndefined();
  });

  it("uma obra sem nada guardado não tem a linha", async () => {
    await desenhar(artigo);
    expect(div.querySelector('[aria-label="Guardado com a obra"]')).toBeNull();
  });
});
