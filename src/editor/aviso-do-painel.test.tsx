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
import { escolherNaLista } from "./teste-de-lista";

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

  it("“o modelo sai da norma neste ponto” só se lê na dica do nome, que o Tab alcança: nem na linha, nem na faixa do alto (R14f)", () => {
    act(() => raiz.render(createElement(NoEditorDeModelo)));
    const espacoAntes = div.querySelector<HTMLInputElement>(".ap-campo__entrada[id^='pc-titulos-espa']");
    expect(espacoAntes).not.toBeNull();
    const nome = () => espacoAntes!.closest(".pc-linha")!.querySelector<HTMLElement>(".pc-rotulo")!;
    expect(nome().hasAttribute("tabindex")).toBe(false);
    escolherNaLista(espacoAntes!, "2 linhas");
    const aviso = "o modelo sai da norma neste ponto";
    expect(div.textContent).not.toContain(aviso);
    expect(div.querySelector(".pc-aviso")).toBeNull();
    expect(nome().dataset.dica).toContain(aviso);
    expect(nome().tabIndex).toBe(0);
  });

  it("“Voltar ao da …” fica com o nome da regra e “na …: …”, e não embaixo do campo (R14f)", () => {
    act(() => raiz.render(createElement(NoEditorDeModelo)));
    const espacoAntes = div.querySelector<HTMLInputElement>(".ap-campo__entrada[id^='pc-titulos-espa']");
    escolherNaLista(espacoAntes!, "2 linhas");
    const doNome = espacoAntes!.closest(".pc-linha")!.querySelector(".pc-rotulo-linha")!;
    expect(Array.from(doNome.children).map((e) => (e.hasAttribute("data-voltar") ? "voltar" : e.className))).toEqual(["pc-rotulo", "pc-fora-na-norma", "voltar"]);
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
