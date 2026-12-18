// @vitest-environment jsdom
// 17e-A, item 6 da revisão de usabilidade: "de onde vem" só quando o valor mudou. A origem é um selo curto ("Deste trabalho",
// "Só neste parágrafo"); o valor do modelo não leva nada; e o modelo de base ("Em branco") nunca aparece num trabalho.

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { descreverProcedencia } from "../modelos/excecoes";
import { ELEMENTOS } from "../modelos/elementos";
import { painelDoElemento } from "../modelos/painel";
import PainelCompleto, { type AlvoDoPainel } from "./PainelCompleto";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");
const alvo = (over: Partial<AlvoDoPainel> = {}): AlvoDoPainel => ({ chave: "a1", elemento: "paragrafo", nome: "Parágrafo", frase: "este parágrafo", escreverExcecoes: () => {}, ...over });

let div: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
});

const desenhar = (a: AlvoDoPainel, modelo = abnt) =>
  act(() => raiz.render(createElement(PainelCompleto, { alvo: a, base: abnt, modelo, aoMudarTodos: () => ({ ok: true as const, avisos: [] }), aoFechar: () => {}, aoAbrirPrevia: () => {} })));
const origens = () => Array.from(div.querySelectorAll(".pc-origem")).map((o) => o.textContent);

describe("a origem de cada linha do painel", () => {
  it("o painel de um parágrafo sem nada mudado não diz “Do modelo…” em linha nenhuma", () => {
    desenhar(alvo());
    expect(div.textContent).not.toContain("Do modelo");
    // A fonte e a hifenização do Parágrafo são as do Texto: a única origem que sobra diz isso, sem nomear modelo nenhum.
    // R6k-4: o Parágrafo tem Tamanho próprio, e o do Texto só aparece no par "Fonte e tamanho" (APA).
    expect(origens()).toEqual(["Vale para o texto todo", "Vale para o texto todo"]);
  });

  it("o valor mudado que sai da norma diz só “na ABNT: …”, sem repetir “Deste trabalho” (M-38)", () => {
    const modelo = carregarNorma("abnt.txt", { "Parágrafo › entrelinha": "duplo" }).modelo;
    desenhar(alvo(), modelo);
    const linha = div.querySelector('.pc-linha[data-propriedade="entrelinha"]');
    expect(linha?.querySelector(".pc-origem")).toBeNull();
    expect(linha?.querySelector(".pc-fora-na-norma")?.textContent).toMatch(/^na ABNT: /);
  });

  it("em “Só este”, a linha com exceção diz “Só neste parágrafo”", () => {
    desenhar(alvo({ excecoes: { alinhamento: "centralizado" } }));
    const so = div.querySelector('.pc-linha[data-propriedade="alinhamento"] .pc-origem');
    expect(so?.textContent).toBe("Só neste parágrafo");
  });

  it("o modelo de base (“Em branco”) não aparece como origem de nenhuma linha de nenhum elemento", () => {
    for (const e of ELEMENTOS) {
      let painel;
      try {
        painel = painelDoElemento(abnt, abnt, e.id);
      } catch {
        continue; // elemento sem painel
      }
      for (const s of painel.secoes) for (const abas of Object.values(s.abas)) for (const l of abas) expect(l.deOndeVem, `${e.id}/${l.propriedade}`).not.toContain("Em branco");
    }
  });

  it("o texto da procedência (o nome do bloco no ⚙) também não diz “Em branco”", () => {
    expect(descreverProcedencia({ tipo: "elemento", elemento: "pagina", de: "Em branco" }, "parágrafo")).toBe("Do modelo (Página)");
    expect(descreverProcedencia({ tipo: "elemento", elemento: "texto", de: "ABNT" }, "parágrafo")).toBe("Do modelo ABNT (Texto)");
  });
});
