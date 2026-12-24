// @vitest-environment jsdom
// As colunas da tela de escrita (R18b): quem fecha não se monta de novo, a página não se refaz a cada quadro e nada sobra.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, useEffect } from "react";
import { animarNoTeste } from "../../tema/animar-no-teste";
import { montagem } from "../../pecas/montar-no-teste";
import { GavetaDaMoldura, TEMPO_DA_GAVETA_MS } from "./GavetaDaMoldura";
import { ColunasQueAndam } from "./useColunasQueAndam";

let ligada: ReturnType<typeof animarNoTeste> | null = null;
afterEach(() => {
  ligada?.desligar();
  ligada = null;
});
const passar = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms + 20)));

describe("a gaveta", () => {
  const m = montagem();
  let montagens = 0;
  function Lista() {
    useEffect(() => void montagens++, []);
    return <ul className="lista" />;
  }
  const Outra = () => <p className="outra" />;
  const gaveta = (o: React.ReactNode, largura = 400) => (
    <GavetaDaMoldura lado="direita" largura={largura} rotulo="Coluna">
      {o}
    </GavetaDaMoldura>
  );
  beforeEach(() => {
    montagens = 0;
  });

  it("ao fechar, o conteúdo é o mesmo até o fim: não se monta outra vez nem perde a rolagem (pendência 24)", async () => {
    await m.desenhar(gaveta(<Lista />));
    const lista = m.div.querySelector<HTMLElement>(".lista")!;
    lista.scrollTop = 70;
    const sumiu: boolean[] = [];
    const olho = new MutationObserver(() => sumiu.push(!lista.isConnected));
    olho.observe(m.div, { childList: true, subtree: true });
    await m.desenhar(gaveta(null));
    expect(m.div.querySelector(".lista")).toBe(lista);
    expect(lista.scrollTop).toBe(70);
    expect(montagens).toBe(1);
    expect(sumiu).toEqual([]);
    expect(m.div.querySelector(".md-gaveta")!.hasAttribute("inert")).toBe(true);
    olho.disconnect();
    await passar(TEMPO_DA_GAVETA_MS);
    expect(m.div.querySelector(".md-gaveta__dentro")).toBeNull();
  });

  it("reaberta no meio do fechar, continua a mesma e não some depois", async () => {
    await m.desenhar(gaveta(<Lista />));
    await m.desenhar(gaveta(null));
    await m.desenhar(gaveta(<Lista />));
    await passar(TEMPO_DA_GAVETA_MS);
    expect(m.div.querySelector(".lista")).not.toBeNull();
    expect(montagens).toBe(1);
  });

  it("trocar o que ela mostra: o de antes some por cima e o novo entra; mudando a largura junto, só troca", async () => {
    ligada = animarNoTeste();
    await m.desenhar(gaveta(<Lista />));
    expect(ligada.animacoes).toHaveLength(0);
    await m.desenhar(gaveta(<Outra />));
    const copia = m.div.querySelector<HTMLElement>("[data-saindo]")!;
    expect(copia.querySelector(".lista")).not.toBeNull();
    expect(ligada.de(".md-gaveta__dentro:not([data-saindo])", "translate")).toMatchObject([{ duracao: 220, quadros: { translate: ["0 10px", "0 0"] } }]);
    await passar(90);
    expect(m.div.querySelector("[data-saindo]")).toBeNull();
    await m.desenhar(gaveta(<Lista />, 560));
    expect(m.div.querySelector("[data-saindo]")).toBeNull();
  });
});

describe("o movimento das colunas", () => {
  /** A tela em medidas: a janela tem 1400 px, a tira 48; `direita` é a largura da coluna da direita. */
  function tela() {
    document.body.innerHTML = `<div class="md-colunas"><div class="md-gaveta" data-lado="esquerda" data-aberta><div class="md-gaveta__dentro"></div></div><main class="folha"><div class="texto"></div></main><div class="md-gaveta" data-lado="direita"></div><div class="md-tira"></div></div>`;
    const el = (s: string) => document.querySelector<HTMLElement>(s)!;
    const por = (e: Element, x: number, l: number) => (e.getBoundingClientRect = () => ({ x, left: x, right: x + l, width: l, top: 0, bottom: 800, height: 800, y: 0 }) as DOMRect);
    const raiz = el(".md-colunas");
    const direitaAberta = (largura: number) => {
      const g = el('[data-lado="direita"]');
      g.innerHTML = largura ? `<div class="md-gaveta__dentro"></div>` : "";
      g.toggleAttribute("data-aberta", largura > 0);
      if (largura) por(g.firstElementChild!, 1352 - largura, largura);
      por(g, 1352 - largura, largura);
      por(el(".folha"), 256, 1400 - 256 - 48 - largura);
      por(el(".texto"), largura ? 270 : 346, 708);
    };
    por(raiz, 0, 1400);
    por(el(".md-tira"), 1352, 48);
    por(el('[data-lado="esquerda"]'), 0, 256);
    direitaAberta(0);
    return { raiz, el, direitaAberta };
  }

  it("a coluna e o texto deslizam por `transform`, de onde estavam até onde ficaram, e no fim nada fica escrito", () => {
    ligada = animarNoTeste();
    const { raiz, el, direitaAberta } = tela();
    const colunas = new ColunasQueAndam(() => raiz);
    colunas.fotografar();
    direitaAberta(400);
    colunas.partir();
    expect(ligada.de('[data-lado="direita"]', "transform")[0].quadros.transform).toEqual(["translateX(400px)", "translateX(0px)"]);
    expect(ligada.de(".folha", "transform")[0].quadros.transform).toEqual(["translateX(76px)", "translateX(0px)"]);
    // Só `transform`: largura e margem animadas refariam a página a cada quadro.
    expect(new Set(ligada.animacoes.flatMap((a) => Object.keys(a.quadros)))).toEqual(new Set(["transform"]));
    expect(colunas.emMovimento).toBe(true);
    colunas.parar();
    expect(colunas.emMovimento).toBe(false);
    expect(ligada.animacoes.every((a) => a.parada)).toBe(true);
    expect(raiz.querySelectorAll("[data-andando]")).toHaveLength(0);
    for (const e of [el(".folha"), el('[data-lado="direita"]')]) expect(e.getAttribute("style") ?? "").toBe("");
  });

  it("sem nada que mude de lugar, nada anda; com “Reduzir o movimento”, também não", () => {
    ligada = animarNoTeste();
    const { raiz, direitaAberta } = tela();
    const colunas = new ColunasQueAndam(() => raiz);
    colunas.fotografar();
    colunas.partir();
    document.documentElement.dataset.movimento = "reduzido";
    colunas.fotografar();
    direitaAberta(400);
    colunas.partir();
    delete document.documentElement.dataset.movimento;
    expect(ligada.animacoes).toHaveLength(0);
  });

  it("na tela de escrita, a largura das gavetas não é animada pelo CSS", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "..", "estilo", "moldura.css"), "utf8");
    expect(css).toMatch(/\.md-colunas > \.md-gaveta \{\s*transition: none;/);
  });
});
