// @vitest-environment jsdom
// A janela "Editar citação" refeita na R6i (prévia aprovada pelo Francisco): a fonte, o cartão da obra com a lista no
// lugar, "Outra obra", onde na obra, o detalhe, a citação de citação, a entrevista, a escrita à mão e o Esc.
// A janela é a peça Janela, que vai num portal em document.body: os testes procuram no documento.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Citacao, Referencia } from "../documento/modelo";
import type { CitacaoMontada } from "../citacoes/motor";
import type { EstadoDaJanela } from "./citacoes";
import JanelaDeCitacao from "./JanelaDeCitacao";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const refs: Referencia[] = [
  { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Obra silva", data: { ano: 2019 } },
  { id: "lima", tipo: "livro", autores: [{ sobrenome: "Lima", prenomes: "Bia" }], titulo: "Obra lima", data: { ano: 2018 } },
  { id: "freud", tipo: "livro", autores: [{ sobrenome: "Freud", prenomes: "Sigmund" }], titulo: "Luto e melancolia", data: { ano: 1915 } },
];
const montada: CitacaoMontada = { pedacos: [{ texto: "(Silva, 2019)" }], obras: [], avisos: [] };
const estado = (citacao: Citacao | null, mais: Partial<EstadoDaJanela> = {}): EstadoDaJanela => ({ aberta: true, chave: 1, modo: citacao ? "editar" : "inserir", origem: "botao", de: 1, ate: 1, citacao, ...mais });

describe("a janela da citação refeita (R6i)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let confirmada: Citacao | null;
  let fechou: number;
  beforeEach(() => {
    vi.useFakeTimers();
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    confirmada = null;
    fechou = 0;
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    vi.useRealTimers();
  });
  const abrir = async (citacao: Citacao | null, mais: Partial<EstadoDaJanela> = {}) =>
    act(async () =>
      raiz.render(
        <JanelaDeCitacao
          estado={estado(citacao, mais)}
          referencias={refs}
          // Cada forma escreve um texto: formas com o mesmo texto viram um botão só (R19c).
          previa={(c) => (c.tipo === "narrativa" ? { ...montada, pedacos: [{ texto: `Silva (2019) ${c.autor ?? ""}` }] } : montada)}
          aoConfirmar={(c) => (confirmada = c)}
          aoRemover={() => {}}
          aoFechar={() => fechou++}
          aoEscreverArroba={() => {}}
          aoCadastrar={() => {}}
        />,
      ),
    );
  const esperar = () => act(async () => void vi.runAllTimers());
  const q = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);
  const botaoCom = (texto: string | RegExp) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find((b) => (typeof texto === "string" ? b.textContent?.trim() === texto : texto.test(b.textContent ?? "")));
  const linhaDaLista = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>(".cj-troca [data-linha]")).find((l) => l.textContent?.includes(texto));
  const clicar = async (b: Element | null | undefined) => {
    expect(b, "o que clicar").toBeTruthy();
    await act(async () => void b!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await esperar();
  };
  const tecla = async (alvo: Element, key: string) => {
    await act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
    await esperar();
  };
  const confirmar = () => act(async () => void q("#formulario-da-citacao")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  const escrever = (campo: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });

  it("citação nova: a lista de obras já vem aberta; escolher a obra põe o foco na página", async () => {
    await abrir(null);
    await esperar();
    expect(q(".cj-troca")).not.toBeNull();
    expect(document.activeElement).toBe(q(".cj-troca input"));
    await clicar(linhaDaLista("Lima"));
    expect(q(".cj-troca")).toBeNull();
    expect(q('[aria-label="Obra Lima, 2018. Trocar a obra"]')).not.toBeNull();
    expect(document.activeElement).toBe(q("#citacao-pagina-0"));
    await escrever(q<HTMLInputElement>("#citacao-pagina-0")!, "12");
    await confirmar();
    expect(confirmada).toMatchObject({ tipo: "parenteses", obras: [{ referencia: "lima", localizador: { tipo: "pagina", valor: "12" } }] });
  });

  it("o nome da obra troca a obra pela lista no lugar do cartão", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(q('[aria-label="Obra Silva, 2019. Trocar a obra"]'));
    expect(q(".cj-troca")?.textContent).toContain("Trocar a obra");
    await clicar(linhaDaLista("Freud"));
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "freud" }] });
  });

  it("o Esc na lista fecha só a lista, não a janela", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(q('[aria-label="Obra Silva, 2019. Trocar a obra"]'));
    await tecla(q(".cj-troca input")!, "Escape");
    expect(q(".cj-troca")).toBeNull();
    expect(fechou).toBe(0);
    expect(document.activeElement).toBe(q("#citacao-pagina-0"));
    // Fora da lista, o Esc fecha a janela.
    await tecla(q("#citacao-pagina-0")!, "Escape");
    expect(fechou).toBe(1);
  });

  it("“Outra obra” abre a lista para a segunda; o Esc tira a obra vazia de novo", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(botaoCom("Outra obra"));
    expect(document.querySelectorAll(".cj-obra")).toHaveLength(2);
    // A obra que já está na citação não aparece de novo na lista.
    expect(linhaDaLista("Silva")).toBeUndefined();
    await tecla(q(".cj-troca input")!, "Escape");
    expect(document.querySelectorAll(".cj-obra")).toHaveLength(1);
    expect(fechou).toBe(0);
    expect(document.activeElement).toBe(botaoCom("Outra obra"));
  });

  it("“Outra obra” e a escolha: duas obras, cada uma com o ✕ de tirar", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(botaoCom("Outra obra"));
    await clicar(linhaDaLista("Lima"));
    expect(document.querySelectorAll(".cj-obra")).toHaveLength(2);
    expect(document.activeElement).toBe(q("#citacao-pagina-1"));
    await confirmar();
    expect(confirmada).toMatchObject({ tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "lima" }] });
    await clicar(q('[aria-label="Tirar a obra 1 da citação"]'));
    expect(document.querySelectorAll(".cj-obra")).toHaveLength(1);
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "lima" }] });
  });

  it("onde na obra: o menu troca página por tempo ou outro (com o tipo ao lado)", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(q('.cj-onde button[aria-haspopup="menu"]'));
    await clicar(Array.from(document.querySelectorAll("[data-linha]")).find((l) => l.textContent?.includes("Tempo do vídeo")));
    expect(q<HTMLInputElement>("#citacao-pagina-0")!.placeholder).toBe("1:56");
    await escrever(q<HTMLInputElement>("#citacao-pagina-0")!, "1:56");
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "silva", localizador: { valor: "1:56" } }] });

    await clicar(q('.cj-onde button[aria-haspopup="menu"]'));
    await clicar(Array.from(document.querySelectorAll("[data-linha]")).find((l) => l.textContent?.includes("Outro")));
    expect(document.activeElement).toBe(q("#citacao-rotulo-0"));
    await escrever(q<HTMLInputElement>("#citacao-rotulo-0")!, "cap.");
    await escrever(q<HTMLInputElement>("#citacao-pagina-0")!, "7");
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "silva", localizador: { tipo: "outro", rotulo: "cap.", valor: "7" } }] });
  });

  it("o detalhe da obra abre com um clique: texto antes e depois, grifo e tradução", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    expect(q("#citacao-antes-0")).toBeNull();
    await clicar(botaoCom("Texto antes ou depois, grifo, tradução"));
    expect(document.activeElement).toBe(q("#citacao-antes-0"));
    await escrever(q<HTMLInputElement>("#citacao-antes-0")!, "ver");
    await escrever(q<HTMLInputElement>("#citacao-depois-0")!, "grifos no original");
    const interruptores = Array.from(document.querySelectorAll<HTMLInputElement>(".cj-interruptores input"));
    expect(interruptores).toHaveLength(2);
    await clicar(interruptores[0]);
    await clicar(interruptores[1]);
    await confirmar();
    expect(confirmada).toMatchObject({ obras: [{ referencia: "silva", antes: "ver", depois: "grifos no original", grifo: true, traducao: true }] });
  });

  it("indireta ou direta, e o autor no texto", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva", localizador: { tipo: "pagina", valor: "3" } }] });
    await clicar(Array.from(document.querySelectorAll('[role="radio"]')).find((b) => b.textContent === "Direta"));
    await clicar(q('.formas-opcoes [data-dica="Autor no texto"]'));
    await confirmar();
    expect(confirmada).toMatchObject({ tipo: "narrativa", direta: true, obra: { referencia: "silva" } });
  });

  it("citação de citação: a obra que você leu e a original, escrita ou escolhida da lista", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(Array.from(document.querySelectorAll('[role="radio"]')).find((b) => b.textContent === "Citação de citação"));
    expect(q("h3.cj-rotulo:nth-of-type(1)")).not.toBeNull();
    expect(document.body.textContent).toContain("Obra que você leu");
    expect(botaoCom("Outra obra")).toBeUndefined();
    await escrever(q<HTMLInputElement>("#citacao-original")!, "Freud, 1915");
    await confirmar();
    expect(confirmada).toMatchObject({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "silva" } });

    await clicar(botaoCom("Escolher da lista…"));
    expect(linhaDaLista("Silva")).toBeUndefined();
    await clicar(linhaDaLista("Freud"));
    expect(document.activeElement).toBe(q("#citacao-original"));
    expect(botaoCom("Voltar ao texto")).toBeTruthy();
    await confirmar();
    expect(confirmada).toMatchObject({ tipo: "apud", referenciaOriginal: "freud", obra: { referencia: "silva" } });
  });

  it("entrevista ou conversa: só quem fala, sem obra", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(Array.from(document.querySelectorAll('[role="radio"]')).find((b) => b.textContent === "Entrevista ou conversa"));
    expect(q(".cj-obra")).toBeNull();
    expect(document.activeElement).toBe(q("#citacao-fala"));
    await confirmar();
    expect(confirmada).toBeNull();
    expect(document.querySelector(".citar-erro")).not.toBeNull();
    await escrever(q<HTMLInputElement>("#citacao-fala")!, "Participante A");
    await confirmar();
    expect(confirmada).toMatchObject({ tipo: "sem-referencia", texto: "Participante A" });
  });

  it("escrever à mão: começa com o texto da norma; voltar ao automático tira", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    await clicar(botaoCom("Escrever à mão…"));
    expect(q<HTMLInputElement>("#citacao-a-mao")!.value).toBe("(Silva, 2019)");
    expect(document.activeElement).toBe(q("#citacao-a-mao"));
    await escrever(q<HTMLInputElement>("#citacao-a-mao")!, "(Silva, 2019, adaptado)");
    await confirmar();
    expect(confirmada).toMatchObject({ aMao: { texto: [{ texto: "(Silva, 2019, adaptado)" }] } });
    await clicar(botaoCom("Voltar ao automático"));
    expect(q("#citacao-a-mao")).toBeNull();
    await confirmar();
    expect((confirmada as { aMao?: unknown }).aMao).toBeUndefined();
  });

  it("aberta pelo “Escrever à mão…” da janelinha, já começa escrita à mão", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] }, { secao: "amao" });
    await esperar();
    expect(q<HTMLInputElement>("#citacao-a-mao")?.value).toBe("(Silva, 2019)");
  });

  it("editando, “Remover citação” fica no pé, à esquerda", async () => {
    await abrir({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
    expect(q(".ap-janela__frase .cj-remover button")?.textContent).toBe("Remover citação");
    expect(q('.ap-janela__acoes button[type="submit"]')?.getAttribute("form")).toBe("formulario-da-citacao");
  });
});
