// @vitest-environment jsdom
// 17e-A, pendência 4 do Polimento: no Editor de modelo (e no painel do trabalho), o aviso de fora da norma aparece uma vez,
// junto da linha que mudou; a faixa amarela do alto só fica com o que a linha não diz. E o painel não repete mais, em cada
// elemento, "Vale no PDF" nem "não tem só este" (item 7 da revisão de usabilidade).

import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import { EdicaoDoModeloContexto } from "./edicao-do-modelo";
import PainelCompleto, { type AlvoDoPainel } from "./PainelCompleto";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");

const alvo = (over: Partial<AlvoDoPainel>): AlvoDoPainel => ({ chave: "a1", elemento: "paragrafo", nome: "Parágrafo", frase: "este parágrafo", escreverExcecoes: () => {}, ...over });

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

function mudarSelect(el: HTMLSelectElement, valor: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(el, valor);
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

describe("o aviso de fora da norma no Editor de modelo (pendência 4)", () => {
  function NoEditorDeModelo() {
    const [atual, setAtual] = useState(() => modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }));
    return (
      <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT" }}>
        <PainelCompleto
          alvo={alvo({ elemento: "titulos.nivel1", nome: "Título 1", frase: "este título" })}
          base={abnt}
          modelo={porCimaDe(abnt, atual)}
          aoMudarTodos={(elemento, escrita) => {
            const r = mudarNoModelo(abnt, atual, elemento, escrita);
            if (!r.ok) return r;
            setAtual(r.modelo);
            return { ok: true, avisos: r.avisos };
          }}
          aoFechar={() => {}}
          aoAbrirPrevia={() => {}}
        />
      </EdicaoDoModeloContexto.Provider>
    );
  }

  it("a frase “o modelo sai da norma neste ponto” aparece uma vez só: na linha, e não também na faixa do alto", () => {
    act(() => raiz.render(createElement(NoEditorDeModelo)));
    const espacoAntes = div.querySelector<HTMLSelectElement>("select#pc-titulos-espa-o-antes, select[id^='pc-titulos-espa']");
    expect(espacoAntes).not.toBeNull();
    mudarSelect(espacoAntes!, "2 linhas");
    const aviso = "o modelo sai da norma neste ponto";
    expect(div.textContent!.split(aviso).length - 1).toBe(1);
    expect(div.querySelector(".pc-aviso")).toBeNull();
    expect(espacoAntes!.closest(".pc-linha")!.querySelector(".pc-fora")?.textContent).toContain(aviso);
  });
});

describe("o painel sem as frases que se repetiam (item 7)", () => {
  it("não diz “Vale no PDF” nem “não tem só este”, nem num elemento com “só este” nem num sem", () => {
    for (const [elemento, nome] of [
      ["paragrafo", "Parágrafo"],
      ["pagina", "Página"],
      ["abertura.sumario", "Sumário"],
    ]) {
      act(() => raiz.render(createElement(PainelCompleto, { alvo: alvo({ elemento, nome, chave: elemento }), base: abnt, modelo: abnt, aoMudarTodos: () => ({ ok: true as const, avisos: [] }), aoFechar: () => {}, aoAbrirPrevia: () => {} })));
      expect(div.textContent, elemento).not.toContain("Vale no PDF");
      expect(div.textContent, elemento).not.toContain("não tem");
      expect(div.textContent, elemento).not.toContain("Veja o efeito na Prévia");
    }
  });
});
