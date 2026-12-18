// @vitest-environment jsdom
// O formulário da obra refeito na R6j (prévias aprovadas pelo Francisco em 18/12/2026): o tipo numa lista, os autores com
// o ⋯ de cada linha e um só "+ Autor", as seções "A obra" e "Onde saiu", a referência pronta fora do formulário (na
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
const itemDoMenu = (rotulo: string) => Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((b) => b.textContent?.trim() === rotulo);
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

  it("os autores: um só “+ Autor” no fim, e as outras ações no ⋯ de cada linha", async () => {
    await abrir(artigo([{ sobrenome: "Merhy", prenomes: "Emerson Elias" }]));
    // Sem a lista "Pessoa/Instituição" e sem os botões de antes na linha.
    expect(m.div.querySelector("select")?.getAttribute("aria-label") ?? "").not.toMatch(/Tipo do autor/);
    expect(botaoComTexto(m.div, /^\+ Pessoa$|^\+ Instituição$|^Tirar$|^↑$|^↓$/)).toBeUndefined();
    const mais = botaoComTexto(m.div, /^Autor$/)!;
    expect(mais).toBeDefined();
    await m.clicar(mais);
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual(["Merhy", ""]);

    // Com uma linha só, o ⋯ não oferece subir nem descer.
    await m.clicar(porNome("Mais opções do autor 1")!);
    expect(itemDoMenu("Subir")).toBeDefined();
    expect(itemDoMenu("Descer")).toBeDefined();
    await m.clicar(itemDoMenu("Descer")!);
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual(["", "Merhy"]);

    await m.clicar(porNome("Mais opções do autor 1")!);
    await m.clicar(itemDoMenu("Tirar")!);
    expect(valores(m.div, /^Sobrenome do autor/)).toEqual(["Merhy"]);
    await m.clicar(porNome("Mais opções do autor 1")!);
    expect(itemDoMenu("Subir")).toBeUndefined();
    expect(itemDoMenu("Descer")).toBeUndefined();
  });

  it("os autores: “Trocar por instituição” e “Nome pelo qual é conhecida” pelo ⋯", async () => {
    await abrir(artigo([{ sobrenome: "Castro", prenomes: "Francisco" }]));
    expect(m.div.querySelector('[id$="autores.0.conhecido"]')).toBeNull();
    await m.clicar(porNome("Mais opções do autor 1")!);
    await m.clicar(itemDoMenu("Nome pelo qual é conhecida")!);
    expect(m.div.querySelector('[id$="autores.0.conhecido"]')).not.toBeNull();
    // Aberto, o item sai do ⋯.
    await m.clicar(porNome("Mais opções do autor 1")!);
    expect(itemDoMenu("Nome pelo qual é conhecida")).toBeUndefined();
    await m.clicar(itemDoMenu("Trocar por instituição")!);
    expect(m.div.querySelector('[id$="autores.0.nome"]')).not.toBeNull();
    await m.clicar(porNome("Mais opções do autor 1")!);
    expect(itemDoMenu("Trocar por pessoa")).toBeDefined();
    expect(itemDoMenu("Sigla e jurisdição")).toBeDefined();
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
