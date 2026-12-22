// @vitest-environment jsdom
// A janela da obra na Biblioteca (R6j, "Duas colunas", escolha do Francisco em 18/12/2026): os campos à esquerda e "Como
// fica na lista" à direita, com a referência pronta; em "Nova obra", a busca no alto e "ou preencha" embaixo.
import { act } from "react";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../../documento/modelo";
import { montagem } from "../../pecas/montar-no-teste";
import type { ChaveMostrada } from "../../referencias/previa-do-formulario";
import type { EstiloDoFormulario } from "../estilo-do-formulario";
import { JanelaDaObra } from "./JanelaDaObra";

const estilo: EstiloDoFormulario = {
  montar: async (rs) => rs.map((r) => [{ texto: r.titulo }]),
  camposMostrados: async () => new Set<ChaveMostrada>(["titulo"] as ChaveMostrada[]),
};
const merhy = { id: "m", tipo: "artigo", autores: [{ sobrenome: "Merhy" }], titulo: "O ato de cuidar", data: { ano: 2004 } } as Referencia;

describe("a janela da obra (R6j)", () => {
  const m = montagem();
  const esperar = () => act(async () => new Promise((r) => setTimeout(r, 400)));

  it("“Editar obra”: duas colunas, e a referência pronta na da direita", async () => {
    await m.desenhar(<JanelaDaObra base={merhy} existentes={[]} outras={[]} estilo={estilo} aoSalvar={() => {}} aoCancelar={() => {}} />);
    await esperar();
    const janela = document.querySelector(".ob-janela-da-obra")!;
    const campos = janela.querySelector(".ob-janela-da-obra__campos")!;
    const lado = janela.querySelector(".ob-janela-da-obra__lado")!;
    expect(lado.getAttribute("aria-label")).toBe("Como fica na lista");
    expect(campos.querySelector(".form-ref")).not.toBeNull();
    expect(campos.querySelector(".form-ref__pronta")).toBeNull();
    expect(lado.querySelector(".form-ref__pronta")?.textContent).toContain("O ato de cuidar");
    // Editando, sem a busca nem o "ou preencha".
    expect(janela.querySelector(".ob-janela-da-obra__ou")).toBeNull();
    expect(document.body.textContent).toContain("Editar obra");
  });

  it("“Nova obra”: a busca no alto e “ou preencha” antes do formulário", async () => {
    await m.desenhar(<JanelaDaObra existentes={[]} outras={[]} estilo={estilo} aoSalvar={() => {}} aoCancelar={() => {}} />);
    await esperar();
    const campos = document.querySelector(".ob-janela-da-obra__campos")!;
    const filhos = Array.from(campos.children).map((c) => c.className);
    const ou = filhos.findIndex((c) => c.includes("ob-janela-da-obra__ou"));
    expect(ou).toBeGreaterThan(0);
    expect(filhos.slice(0, ou).some((c) => c.includes("doi-busca"))).toBe(true);
    expect(filhos.slice(ou + 1).some((c) => c.includes("form-ref"))).toBe(true);
    expect(document.body.textContent).toContain("Nova obra");
  });

  it("o exemplo e a referência pronta saem com o arranjo da lista do modelo (R14c, 24)", async () => {
    const comForma: EstiloDoFormulario = { ...estilo, forma: async () => ({ entrelinha: 2, alinhamento: "à esquerda", recuoEmCm: 1.27 }) };
    await m.desenhar(<JanelaDaObra base={merhy} existentes={[]} outras={[]} estilo={comForma} aoSalvar={() => {}} aoCancelar={() => {}} />);
    await esperar();
    const texto = document.querySelector<HTMLElement>(".ob-janela-da-obra__lado .form-ref__pronta-texto")!;
    expect(texto.style.lineHeight).toBe("2.4");
    expect(texto.style.textAlign).toBe("left");
    expect(texto.style.paddingLeft).toBe("1.27cm");
    expect(texto.style.textIndent).toBe("-1.27cm");
  });
});
