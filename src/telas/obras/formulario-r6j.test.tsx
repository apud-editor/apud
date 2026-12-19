// @vitest-environment jsdom
// O formulário da obra refeito na R6j (prévias aprovadas pelo Francisco em 18/12/2026): o tipo numa lista, os autores com
// “Pessoa ▾”, a alça, a lixeira e um só "+ Autor", as seções "A obra" e "Onde saiu", a referência pronta fora do formulário (na
// coluna da direita da janela) e o "+ Tradutor" atrás de "Mais dados ›".
import { act } from "react";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../../documento/modelo";
import { montagem } from "../../pecas/montar-no-teste";
import type { ChaveMostrada } from "../../referencias/previa-do-formulario";
import FormularioDeReferencia from "../FormularioDeReferencia";
import type { EstiloDoFormulario } from "../estilo-do-formulario";

const estilo: EstiloDoFormulario = {
  montar: async (rs) => rs.map((r) => [{ texto: r.titulo }]),
  camposMostrados: async () => new Set<ChaveMostrada>(["titulo"] as ChaveMostrada[]),
};

const artigo = (autores: Referencia["autores"]): Referencia => ({ id: "a", tipo: "artigo", autores, titulo: "O ato de cuidar", data: { ano: 2004 } }) as Referencia;

const porNome = (nome: string) => document.querySelector<HTMLElement>(`[aria-label="${nome}"]`);
const botaoComTexto = (raiz: ParentNode, texto: RegExp) => Array.from(raiz.querySelectorAll<HTMLButtonElement>("button")).find((b) => texto.test(b.textContent ?? ""));
const valores = (div: HTMLElement, nome: RegExp) =>
  Array.from(div.querySelectorAll<HTMLInputElement>("input"))
    .filter((i) => nome.test(i.getAttribute("aria-label") ?? ""))
    .map((i) => i.value);

describe("o formulário da obra (R6j)", () => {
  const m = montagem();
  const abrir = async (r: Referencia, extra: Partial<React.ComponentProps<typeof FormularioDeReferencia>> = {}) => {
    let salva: Referencia | null = null;
    await m.desenhar(<FormularioDeReferencia base={r} existentes={[]} aoSalvar={(x) => (salva = x)} aoCancelar={() => {}} {...extra} />);
    return () => salva as Referencia | null;
  };

  it("o tipo: a lista abre com o escolhido em foco, as setas andam, Enter escolhe e o foco volta à lista", async () => {
    await abrir(artigo([{ sobrenome: "Merhy" }]));
    const lista = m.div.querySelector<HTMLButtonElement>(".tipo-lista")!;
    expect(lista.getAttribute("aria-expanded")).toBe("false");
    await m.clicar(lista);
    await act(async () => new Promise((r) => setTimeout(r, 0)));
    expect(lista.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement?.textContent).toBe("Artigo de revista");
    await m.tecla(document.activeElement!, "ArrowDown");
    const proximo = document.activeElement as HTMLButtonElement;
    expect(proximo.classList.contains("tipo-item")).toBe(true);
    expect(proximo.textContent).not.toBe("Artigo de revista");
    await m.clicar(proximo);
    await act(async () => new Promise((r) => setTimeout(r, 0)));
    expect(m.div.querySelector(".menu-dos-tipos")).toBeNull();
    expect(m.div.querySelector(".tipo-lista__nome")?.textContent).toBe(proximo.textContent);
    expect(document.activeElement).toBe(m.div.querySelector(".tipo-lista"));
  });

  it("o tipo: Esc fecha a lista sem trocar o tipo", async () => {
    await abrir(artigo([{ sobrenome: "Merhy" }]));
    await m.clicar(m.div.querySelector(".tipo-lista")!);
    await m.tecla(m.div.querySelector(".tipo-item")!, "Escape");
    expect(m.div.querySelector(".menu-dos-tipos")).toBeNull();
    expect(m.div.querySelector(".tipo-lista__nome")?.textContent).toBe("Artigo de revista");
  });

  it("os autores: “Pessoa ▾”, a lixeira à vista e um só “+ Autor” no fim, sem o ⋯", async () => {
    await abrir(artigo([{ sobrenome: "Merhy", prenomes: "Emerson Elias" }]));
    expect(porNome("Mais opções do autor 1")).toBeNull();
    expect(botaoComTexto(m.div, /^\+ Pessoa$|^\+ Instituição$|^Tirar$|^↑$|^↓$/)).toBeUndefined();
    expect((porNome("Tipo do autor 1") as HTMLInputElement).value).toBe("Pessoa");
    // Uma linha só: sem a alça (não há ordem a mudar).
    expect(porNome("Mudar a ordem do autor 1: setas para cima e para baixo")).toBeNull();
    await m.clicar(botaoComTexto(m.div, /^Autor$/)!);
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual(["Merhy", ""]);
    expect(porNome("Mudar a ordem do autor 1: setas para cima e para baixo")).not.toBeNull();
    await m.clicar(porNome("Tirar o autor 1")!);
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual([""]);
  });

  it("os autores: a alça muda a ordem pelo teclado, e o foco acompanha a linha", async () => {
    await abrir(artigo([{ sobrenome: "Merhy" }, { sobrenome: "Franco" }, { sobrenome: "Lima" }]));
    await m.tecla(porNome("Mudar a ordem do autor 1: setas para cima e para baixo")!, "ArrowDown");
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual(["Franco", "Merhy", "Lima"]);
    await act(async () => new Promise((r) => setTimeout(r, 0)));
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Mudar a ordem do autor 2: setas para cima e para baixo");
    await m.tecla(document.activeElement!, "ArrowUp");
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual(["Merhy", "Franco", "Lima"]);
    // Na primeira linha, a seta para cima não faz nada.
    await m.tecla(porNome("Mudar a ordem do autor 1: setas para cima e para baixo")!, "ArrowUp");
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual(["Merhy", "Franco", "Lima"]);
  });

  it("os autores: “+ Nome pelo qual é conhecido” abre o campo embaixo; o × fecha e tira o dado", async () => {
    await abrir(artigo([{ sobrenome: "Castro", prenomes: "Francisco" }]));
    expect(m.div.querySelector('[id$="autores.0.conhecido"]')).toBeNull();
    await m.clicar(botaoComTexto(m.div, /Nome pelo qual é conhecido/)!);
    await act(async () => new Promise((r) => setTimeout(r, 0)));
    const campo = m.div.querySelector<HTMLInputElement>('[id$="autores.0.conhecido"]')!;
    expect(document.activeElement).toBe(campo);
    expect(botaoComTexto(m.div, /Nome pelo qual é conhecido/)).toBeUndefined();
    await m.clicar(porNome("Tirar o nome pelo qual é conhecido: autor 1")!);
    expect(m.div.querySelector('[id$="autores.0.conhecido"]')).toBeNull();
    expect(botaoComTexto(m.div, /Nome pelo qual é conhecido/)).toBeDefined();
  });

  it("os autores: “Pessoa ▾” troca por instituição, que tem “+ Sigla e jurisdição”", async () => {
    await abrir(artigo([{ sobrenome: "Castro", prenomes: "Francisco" }]));
    // R6n-1: "Pessoa ▾" é a lista da peça (ListaDaJanela), e não mais um <select>: abre e escolhe "Instituição".
    const tipo = porNome("Tipo do autor 1") as HTMLInputElement;
    await act(async () => void tipo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })));
    const opcao = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find((o) => o.textContent?.includes("Instituição"));
    expect(opcao).toBeDefined();
    await m.clicar(opcao!);
    expect((porNome("Tipo do autor 1") as HTMLInputElement).value).toBe("Instituição");
    expect(m.div.querySelector('[id$="autores.0.nome"]')).not.toBeNull();
    expect(m.div.querySelector('[id$="autores.0.sobrenome"]')).toBeNull();
    await m.clicar(botaoComTexto(m.div, /Sigla e jurisdição/)!);
    expect(m.div.querySelector('[id$="autores.0.sigla"]')).not.toBeNull();
    expect(m.div.querySelector('[id$="autores.0.jurisdicao"]')).not.toBeNull();
  });

  it("as seções “A obra” e “Onde saiu”, com o título numa e a revista na outra", async () => {
    await abrir(artigo([{ sobrenome: "Merhy" }]));
    const secoes = Array.from(m.div.querySelectorAll<HTMLElement>("section.form-ref__secao"));
    expect(secoes.map((s) => s.getAttribute("aria-label"))).toEqual(["A obra", "Onde saiu"]);
    expect(secoes[0].textContent).toContain("Título do artigo");
    expect(secoes[0].textContent).not.toContain("Revista");
    expect(secoes[1].textContent).toContain("Revista");
    expect(secoes[1].textContent).toContain("Páginas");
  });

  it("a referência pronta vai para o lugar dado (a coluna da direita da janela); sem lugar, fica no formulário", async () => {
    const lado = document.createElement("div");
    document.body.appendChild(lado);
    await abrir(artigo([{ sobrenome: "Merhy" }]), { lugarDaPronta: lado, estilo });
    expect(lado.querySelector(".form-ref__pronta")).not.toBeNull();
    expect(m.div.querySelector(".form-ref__pronta")).toBeNull();
    lado.remove();
    await abrir(artigo([{ sobrenome: "Merhy" }]), { estilo, lugarDaPronta: null });
    expect(m.div.querySelector(".form-ref__pronta")).not.toBeNull();
  });

  it("o “+ Tradutor” fica atrás de “Mais dados ›”", async () => {
    await abrir({ id: "l", tipo: "livro", autores: [{ sobrenome: "Freire" }], titulo: "Pedagogia do oprimido" } as Referencia);
    expect(botaoComTexto(m.div, /Tradutor/)).toBeUndefined();
    await m.clicar(m.div.querySelector("[data-mais-dados]")!);
    expect(botaoComTexto(m.div, /Tradutor/)).toBeDefined();
  });
});
