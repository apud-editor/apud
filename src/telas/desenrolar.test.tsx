// @vitest-environment jsdom
// Abrir e recolher a Abertura (R18b): o que está à vista não pula, e no fim nada fica preso. O desenho de verdade é medido em
// scripts/medir-os-movimentos.mjs, cena "abertura"; aqui, as contas, com uma folha de mentira.
import { act, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { montagem } from "../pecas/montar-no-teste";
import { AntesDeMudar } from "../tema/AntesDeMudar";
import { animarNoTeste } from "../tema/animar-no-teste";
import { TEMPO_DA_GAVETA_MS } from "./moldura/GavetaDaMoldura";
import { useDesenrolar } from "./useDesenrolar";

const LINHA = 38;
const DENTRO = 3000;
/** O alto e o pé da folha na tela. */
const FOLHA = { top: 100, bottom: 800 };

function Tela({ aberta }: { aberta: boolean }) {
  const secao = useRef<HTMLElement>(null);
  const desenrolar = useDesenrolar(secao, aberta);
  return (
    <main className="folha">
      <section ref={secao} className="ab">
        <div className="ab-divisor" />
        <AntesDeMudar chave={aberta} fazer={desenrolar.fotografar} />
        {aberta ? <div className="ab-dentro" id="miolo" /> : null}
      </section>
      <div className="texto" />
    </main>
  );
}

let ligada: ReturnType<typeof animarNoTeste>;
const medir = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  ligada = animarNoTeste();
  Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const caixa = (top: number, height: number) => ({ top, height, bottom: top + height, left: 0, width: 580, right: 580, x: 0, y: top }) as DOMRect;
    if (this.matches(".folha")) return caixa(FOLHA.top, FOLHA.bottom - FOLHA.top);
    const folha = document.querySelector<HTMLElement>(".folha")!;
    const comeco = FOLHA.top + 20 - folha.scrollTop;
    const aberta = !!folha.querySelector(".ab-dentro:not([data-saindo])");
    if (this.matches(".ab-divisor")) return caixa(comeco, LINHA);
    if (this.matches(".ab-dentro")) return caixa(comeco + LINHA, DENTRO);
    if (this.matches(".texto")) return caixa(comeco + LINHA + (aberta ? DENTRO : 0), 5000);
    return caixa(comeco, LINHA);
  };
});
afterEach(() => {
  Element.prototype.getBoundingClientRect = medir;
  ligada.desligar();
});

describe("abrir e recolher a Abertura", () => {
  const m = montagem();
  const folha = () => m.div.querySelector<HTMLElement>(".folha")!;
  const texto = () => m.div.querySelector<HTMLElement>(".texto")!.getBoundingClientRect().top;
  const passar = () => act(() => new Promise((r) => setTimeout(r, TEMPO_DA_GAVETA_MS + 20)));

  it("já vem como estava, sem movimento", async () => {
    await m.desenhar(<Tela aberta />);
    expect(ligada.animacoes).toHaveLength(0);
  });

  it("abre e recolhe com o texto acompanhando, só até o pé da folha; a cópia que recolhe não sobra", async () => {
    await m.desenhar(<Tela aberta={false} />);
    await m.desenhar(<Tela aberta />);
    // O texto estava em 158 e foi para 3158: desliza de 158 até o pé (800).
    expect(ligada.de(".texto", "transform")[0].quadros.transform).toEqual([`translateY(-${DENTRO}px)`, `translateY(${800 - 3158}px)`]);
    await passar();
    expect(ligada.animacoes.every((a) => a.parada)).toBe(true);
    ligada.animacoes.length = 0;
    await m.desenhar(<Tela aberta={false} />);
    expect(ligada.de(".texto", "transform")[0].quadros.transform).toEqual([`translateY(${800 - 158}px)`, "translateY(0px)"]);
    const copia = m.div.querySelector<HTMLElement>(".ab-dentro")!;
    expect([copia.hasAttribute("data-saindo"), copia.id]).toEqual([true, ""]);
    await passar();
    expect(m.div.querySelector(".ab-dentro")).toBeNull();
  });

  it("com a pessoa no meio dela, recolher traz a linha para o alto da folha", async () => {
    await m.desenhar(<Tela aberta />);
    folha().scrollTop = 1200;
    await m.desenhar(<Tela aberta={false} />);
    const linha = m.div.querySelector(".ab-divisor")!.getBoundingClientRect();
    expect(linha.top).toBeGreaterThanOrEqual(FOLHA.top);
    expect(linha.top).toBeLessThan(FOLHA.top + 30);
  });

  it("com só o texto à vista, ele não sai do lugar, e nada se anima", async () => {
    await m.desenhar(<Tela aberta />);
    folha().scrollTop = DENTRO + 400;
    const antes = texto();
    await m.desenhar(<Tela aberta={false} />);
    expect(texto()).toBe(antes);
    await m.desenhar(<Tela aberta />);
    expect(texto()).toBe(antes);
    expect(ligada.animacoes).toHaveLength(0);
  });
});
