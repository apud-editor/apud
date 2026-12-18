// @vitest-environment jsdom
// A janela do que foi colado (16f-2): com as sugestões do trecho colado, as caixinhas (nenhuma marcada), o
// "Marcar todas" e o "Aplicar as marcadas"; sem elas, só o "Fechar", como na 16a.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Conferencia } from "../trazer/texto/tradutor";
import type { SugestaoDaConferencia } from "../trazer/texto/reconhecer";
import { JanelaDoQueNaoVeio } from "./ConferenciaDoTexto";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SUGESTOES: SugestaoDaConferencia[] = [
  { id: "titulo:0", tipo: "titulo", bloco: 0, nivel: 1, texto: "A escuta clínica" },
  { id: "legenda:2", tipo: "legenda", bloco: 2, alvo: 3, parte: "titulo", ilustracao: "tabela", texto: "Atendimentos" },
];
const conferencia = (sugestoes = SUGESTOES): Conferencia => ({
  reconhecido: { titulos: 0, paragrafos: 3, citacoesLongas: 0, listas: 0, notas: 0, tabelas: 1, figuras: 0 },
  simples: [],
  naoVeio: [{ rotulo: "Comentário", ocorrencias: [{ detalhe: "rever" }] }],
  sugestoes,
});

describe("a janela do que foi colado", () => {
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
  const botao = (texto: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === texto) as HTMLButtonElement | undefined;
  const clicar = (el: Element) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));

  it("as sugestões vêm desmarcadas; o Aplicar leva só as marcadas", async () => {
    let aplicadas: SugestaoDaConferencia[] | null = null;
    await act(async () => raiz.render(<JanelaDoQueNaoVeio conferencia={conferencia()} aoFechar={() => {}} aoAplicar={(e) => ((aplicadas = e), true)} />));
    const caixas = () => Array.from(document.querySelectorAll<HTMLElement>('[role="checkbox"]'));
    expect(caixas().map((c) => c.getAttribute("aria-checked"))).toEqual(["false", "false"]);
    expect(document.body.textContent).toContain("Comentário");
    // Polimento da R6m-2: o botão diz quantas vão ser aplicadas, e o pé da janela conta as marcadas.
    expect(botao("Aplicar")!.disabled).toBe(true);
    expect(document.querySelector(".ap-janela__frase")?.textContent).toBe("Marque o que quer aplicar");
    await clicar(caixas()[1]);
    expect(document.querySelector(".ap-janela__frase")?.textContent).toBe("1 marcada");
    await clicar(botao("Aplicar 1 sugestão")!);
    expect(aplicadas!.map((s) => s.id)).toEqual(["legenda:2"]);
    await clicar(botao("Marcar todas")!);
    expect(caixas().map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "true"]);
    expect(botao("Aplicar 2 sugestões")).toBeDefined();
    expect(document.querySelector(".ap-janela__frase")?.textContent).toBe("2 marcadas");
  });

  it("o trecho que mudou: o aviso diz que as sugestões não valem mais, e o Aplicar fica apagado", async () => {
    await act(async () => raiz.render(<JanelaDoQueNaoVeio conferencia={conferencia()} aoFechar={() => {}} aoAplicar={() => false} />));
    await clicar(document.querySelector('[role="checkbox"]')!);
    await clicar(botao("Aplicar 1 sugestão")!);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain("as sugestões não valem mais");
    expect(botao("Aplicar 1 sugestão")!.disabled).toBe(true);
  });

  it("sem sugestões (ou sem como aplicar), só o Fechar", async () => {
    await act(async () => raiz.render(<JanelaDoQueNaoVeio conferencia={conferencia([])} aoFechar={() => {}} />));
    expect(botao("Aplicar")).toBeUndefined();
    expect(botao("Fechar")).toBeDefined();
    expect(document.querySelector('[role="checkbox"]')).toBeNull();
  });
});
