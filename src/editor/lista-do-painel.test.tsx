// @vitest-environment jsdom
// Opções do bloco (R6k): os valores são campos com lista (a peça), com o nome da norma ao lado do valor que ela pede e o
// "Personalizar…" para os outros; escrever à mão grava; e "diferente da norma" vale para o modelo de cada trabalho.

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo, estilosDoApud, modeloComEstiloPronto } from "../../scripts/prova-lib";
import { mudarTodos } from "../modelos/excecoes";
import { normaDoTrabalho } from "../modelos/norma";
import { painelDoElemento } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import { diferenteDaNorma, linhasNaTela, valorNaTela } from "./painel-controles";
import PainelCompleto, { type AlvoDoPainel } from "./PainelCompleto";
import { abrirALista, escolherNaLista, linhasDaLista } from "./teste-de-lista";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");
const alvo: AlvoDoPainel = { chave: "p1", elemento: "paragrafo", nome: "Parágrafo", frase: "este parágrafo", escreverExcecoes: () => {} };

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

const campo = (propriedade: string) => div.querySelector<HTMLInputElement>(`.pc-linha[data-propriedade="${propriedade}"] input`)!;
const digitar = (el: HTMLInputElement, texto: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, texto);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

describe("os valores do painel são campos com lista", () => {
  const gravacoes: Array<[string, unknown]> = [];
  beforeEach(() => {
    gravacoes.length = 0;
    act(() =>
      raiz.render(
        createElement(PainelCompleto, {
          alvo,
          base: abnt,
          modelo: abnt,
          aoMudarTodos: (elemento: string, escrita: unknown) => {
            gravacoes.push([elemento, escrita]);
            return { ok: true as const, avisos: [] };
          },
          aoFechar: () => {},
          aoAbrirPrevia: () => {},
        }),
      ),
    );
  });

  it("a lista da entrelinha traz os valores comuns, o nome da norma ao lado do que ela pede e o “Personalizar…”", () => {
    abrirALista(campo("entrelinha"));
    // R6k-4: o Parágrafo também pode acompanhar o Texto ("como no texto"), como as outras partes.
    expect(linhasDaLista()).toEqual(["simples", "1,15", "1,5ABNT", "duplo", "como no texto", "Personalizar…"]);
    // A lista é a da peça: nada de caixa de seleção do navegador.
    expect(div.querySelector("select")).toBeNull();
  });

  it("escolher um valor grava; o do recuo traz os valores comuns, como no Word", () => {
    escolherNaLista(campo("entrelinha"), "duplo");
    expect(gravacoes).toHaveLength(1);
    expect(JSON.stringify(gravacoes[0])).toContain("duplo");
    abrirALista(campo("recuo da primeira linha"));
    const linhas = linhasDaLista();
    expect(linhas).toContain("1,25 cmABNT");
    expect(linhas.at(-1)).toBe("Personalizar…");
  });

  it("“Personalizar…” abre o campo; escrever 2,2 e sair grava “2,2 cm”", () => {
    escolherNaLista(campo("margem esquerda") ?? campo("recuo da primeira linha"), "Personalizar…");
    const aberto = div.querySelector<HTMLInputElement>('input[id$="-personalizar"]')!;
    expect(aberto).not.toBeNull();
    digitar(aberto, "2,2");
    act(() => aberto.blur());
    expect(gravacoes.at(-1)?.[0]).toBe("paragrafo");
    expect(JSON.stringify(gravacoes.at(-1))).toContain("2,2 cm");
  });
});

/** O modelo do trabalho com uma escolha de "todos os iguais" (como o trabalho guarda). */
function comEscolha(base: ModeloResolvido, elemento: string, propriedade: string, escrito: string): ModeloResolvido {
  const r = mudarTodos(base, {}, elemento, propriedade, escrito);
  if (!r.ok) throw new Error(r.erro);
  return normaDoTrabalho(base, estilosDoApud(), r.resultado).modelo;
}

/** O painel de cada elemento, para um modelo de cada norma; um valor mudado no trabalho tem de aparecer como "diferente". */
describe("“diferente da norma” (M-38) vale para o modelo de cada trabalho", () => {
  const modelos: Array<[string, ModeloResolvido]> = [
    ["ABNT", abnt],
    ["APA", carregarModelo("apa.txt")],
    ["ABNT com Vancouver", modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl", "ABNT com Vancouver").modelo],
  ];

  for (const [nome, base] of modelos) {
    it(`${nome}: sem escolha do trabalho, nenhuma linha de nenhum elemento é “diferente da norma”`, () => {
      for (const elemento of ["paragrafo", "citacaoLonga", "listas", "titulos.nivel1", "ilustracoes.figura", "ilustracoes.tabela", "nota", "pagina"]) {
        const painel = painelDoElemento(base, base, elemento);
        for (const secao of painel.secoes) {
          const linhas = Object.values(secao.abas).flat();
          for (const t of linhasNaTela(linhas)) {
            expect(diferenteDaNorma(t.linha, valorNaTela(linhas, t.linha)), `${nome} › ${elemento} › ${t.linha.propriedade}`).toBe(false);
          }
        }
      }
    });

    it(`${nome}: a entrelinha do parágrafo mudada no trabalho fica “diferente” e diz o que a norma pede`, () => {
      const antes = Object.values(painelDoElemento(base, base, "paragrafo").secoes[0].abas).flat().find((l) => l.propriedade === "entrelinha")!;
      const outra = antes.valor === "3" ? "2" : "3";
      const depois = painelDoElemento(base, comEscolha(base, "paragrafo", "entrelinha", outra), "paragrafo");
      const linhas = Object.values(depois.secoes[0].abas).flat();
      const linha = linhas.find((l) => l.propriedade === "entrelinha")!;
      expect(diferenteDaNorma(linha, valorNaTela(linhas, linha))).toBe(true);
      expect(linha.daNorma?.texto.toLowerCase()).toBe(antes.valor.toLowerCase());
      // As palavras ao lado trazem o nome da norma que pede o valor neste trabalho: a APA na APA, a ABNT na ABNT (e no ABNT com Vancouver).
      expect(linha.daNorma?.norma).toBe(nome === "APA" ? "APA" : "ABNT");
    });
  }

  it("no painel desenhado, o campo e a linha ganham a marca e dizem “na APA: …”", () => {
    const apa = modelos[1][1];
    const modelo = comEscolha(apa, "paragrafo", "entrelinha", "3");
    act(() => raiz.render(createElement(PainelCompleto, { alvo, base: apa, modelo, aoMudarTodos: () => ({ ok: true as const, avisos: [] }), aoFechar: () => {}, aoAbrirPrevia: () => {} })));
    const linha = div.querySelector('.pc-linha[data-propriedade="entrelinha"]')!;
    expect(linha.hasAttribute("data-diferente")).toBe(true);
    expect(linha.textContent).toMatch(/na APA: /);
    expect(linha.querySelector("input")?.hasAttribute("data-diferente")).toBe(true);
  });
});
