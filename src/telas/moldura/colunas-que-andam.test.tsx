// @vitest-environment jsdom
// As colunas da tela de escrita (R18b): quem fecha não se monta de novo, a página não se refaz a cada quadro e nada sobra.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, useEffect } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { animarNoTeste } from "../../tema/animar-no-teste";
import { montagem } from "../../pecas/montar-no-teste";
import ColunaDeIcones from "../ColunaDeIcones";
import { ESPERA_DA_TROCA_MS, GavetaDaMoldura, TEMPO_DA_GAVETA_MS } from "./GavetaDaMoldura";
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

  it("trocar o que ela mostra: o de antes some por cima e o novo entra", async () => {
    ligada = animarNoTeste();
    await m.desenhar(gaveta(<Lista />));
    expect(ligada.animacoes).toHaveLength(0);
    await m.desenhar(gaveta(<Outra />));
    const copia = m.div.querySelector<HTMLElement>("[data-saindo]")!;
    expect(copia.querySelector(".lista")).not.toBeNull();
    expect(ligada.de(".md-gaveta__dentro:not([data-saindo])", "translate")).toMatchObject([{ duracao: 220, quadros: { translate: ["0 10px", "0 0"] } }]);
    await passar(90);
    expect(m.div.querySelector("[data-saindo]")).toBeNull();
  });

  it("trocar com a largura junto (a Prévia pelas Referências): o de antes fica montado, sem receber nada, e some enquanto o novo aparece", async () => {
    ligada = animarNoTeste();
    await m.desenhar(gaveta(<Lista />, 560));
    const lista = m.div.querySelector<HTMLElement>(".lista")!;
    await m.desenhar(gaveta(<Outra />, 400));
    const saindo = m.div.querySelector<HTMLElement>("[data-saindo]")!;
    // É o mesmo, e não uma cópia: tirá-lo da página no primeiro quadro é o que segurava o movimento.
    expect(saindo.contains(lista)).toBe(true);
    expect(saindo.hasAttribute("inert")).toBe(true);
    expect(saindo.getAttribute("aria-hidden")).toBe("true");
    expect(saindo.style.width).toBe("560px");
    expect(m.div.querySelector<HTMLElement>(".md-gaveta__dentro:not([data-saindo])")!.style.width).toBe("400px");
    expect(ligada.de("[data-saindo]", "opacity").at(-1)!.quadros.opacity.at(-1)).toBe(0);
    expect(ligada.de(".md-gaveta__dentro:not([data-saindo])", "opacity").at(-1)!.quadros.opacity).toEqual(["0", 1]);
    await passar(ESPERA_DA_TROCA_MS);
    expect(m.div.querySelector("[data-saindo], .lista")).toBeNull();
    expect(m.div.querySelector(".outra")).not.toBeNull();
  });

  it("voltar no meio da troca: é o mesmo conteúdo que volta, com a rolagem, e no fim só ele fica", async () => {
    ligada = animarNoTeste();
    await m.desenhar(gaveta(<Lista />, 560));
    const lista = m.div.querySelector<HTMLElement>(".lista")!;
    lista.scrollTop = 70;
    for (const volta of [<Outra />, <Lista />, <Outra />, <Lista />]) await m.desenhar(gaveta(volta, volta.type === Lista ? 560 : 400));
    expect(m.div.querySelector(".md-gaveta__dentro:not([data-saindo]) .lista")).toBe(lista);
    expect(montagens).toBe(1);
    expect(lista.scrollTop).toBe(70);
    expect(m.div.querySelectorAll("[data-saindo]")).toHaveLength(1);
    await passar(ESPERA_DA_TROCA_MS);
    expect(m.div.querySelectorAll(".md-gaveta__dentro")).toHaveLength(1);
    expect(m.div.querySelector(".lista")).toBe(lista);
  });

  it("fechar no meio da troca, e trocar com “Reduzir o movimento”: nada sobra", async () => {
    ligada = animarNoTeste();
    await m.desenhar(gaveta(<Lista />, 560));
    await m.desenhar(gaveta(<Outra />, 400));
    await m.desenhar(gaveta(null));
    await passar(TEMPO_DA_GAVETA_MS);
    expect(m.div.querySelector(".md-gaveta__dentro")).toBeNull();
    document.documentElement.dataset.movimento = "reduzido";
    await m.desenhar(gaveta(<Lista />, 560));
    await m.desenhar(gaveta(<Outra />, 400));
    expect(m.div.querySelectorAll(".md-gaveta__dentro")).toHaveLength(1);
    delete document.documentElement.dataset.movimento;
  });
});

describe("o movimento das colunas", () => {
  /**
   * A tela em medidas: a janela tem 1400 px, a tira 48; `direita` é a largura da coluna da direita. A tira é a do programa:
   * a daqui, escrita à mão, não tinha a região em volta, e a conta que não a achava passava (a Prévia ia 48 px além e voltava).
   */
  function tela() {
    const tira = renderToStaticMarkup(<ColunaDeIcones aberto={null} aoAlternar={() => {}} />);
    document.body.innerHTML = `<div class="md-colunas"><div class="md-gaveta" data-lado="esquerda" data-aberta><div class="md-gaveta__dentro"></div></div><main class="folha"><div class="texto"></div></main><div class="md-gaveta" data-lado="direita"></div>${tira}</div>`;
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
    // A folha sai de onde a borda direita dela estava; o texto, dentro dela, anda só o que é dele (76 px).
    expect(ligada.de(".folha", "transform")[0].quadros.transform).toEqual(["translateX(400px)", "translateX(0px)"]);
    expect(el(".folha").style.marginLeft).toBe("-400px");
    expect(ligada.de(".texto", "translate")[0].quadros.translate).toEqual(["76px", "400px"]);
    // Só `transform` e `translate`: largura e margem animadas refariam a página a cada quadro.
    expect(new Set(ligada.animacoes.flatMap((a) => Object.keys(a.quadros)))).toEqual(new Set(["transform", "translate"]));
    expect(colunas.emMovimento).toBe(true);
    colunas.parar();
    expect(colunas.emMovimento).toBe(false);
    expect(ligada.animacoes.every((a) => a.parada)).toBe(true);
    expect(raiz.querySelectorAll("[data-andando]")).toHaveLength(0);
    for (const e of [el(".folha"), el('[data-lado="direita"]')]) expect(e.getAttribute("style") ?? "").toBe("");
  });

  it("a coluna para no lugar dela, ao lado da tira: abrindo, trocando de largura ou fechando, nunca passa dele", () => {
    ligada = animarNoTeste();
    const { raiz, el, direitaAberta } = tela();
    const colunas = new ColunasQueAndam(() => raiz);
    const direita = el('[data-lado="direita"]');
    // A gaveta fica encostada na tira: a largura emprestada mais o que ela anda dá a parte à vista, no começo e no fim.
    for (const [de, ate] of [[0, 560], [560, 400], [400, 560], [560, 0]]) {
      direitaAberta(de);
      colunas.fotografar();
      direitaAberta(ate);
      if (!ate) {
        // Fechando, o conteúdo continua montado até o fim, já do lado de fora.
        direita.innerHTML = `<div class="md-gaveta__dentro"></div>`;
        direita.firstElementChild!.getBoundingClientRect = () => ({ left: 1352, right: 1352 + de, width: de }) as DOMRect;
      }
      colunas.partir();
      const maior = Math.max(de, ate);
      expect(direita.style.minWidth).toBe(`${maior}px`);
      expect(direita.style.marginLeft).toBe(`${ate - maior}px`);
      expect(ligada.de('[data-lado="direita"]', "transform").at(-1)!.quadros.transform).toEqual([`translateX(${maior - de}px)`, `translateX(${maior - ate}px)`]);
      colunas.parar();
    }
  });

  // A barra de rolagem do texto piscava: a folha ficava por baixo da coluna que abria, e a barra reaparecia só no fim.
  it("a borda direita da folha, onde fica a barra de rolagem, anda junto com a coluna: nunca fica por baixo dela", () => {
    ligada = animarNoTeste();
    const { raiz, el, direitaAberta } = tela();
    const colunas = new ColunasQueAndam(() => raiz);
    for (const [de, ate] of [[0, 400], [400, 560], [560, 0]]) {
      direitaAberta(de);
      colunas.fotografar();
      direitaAberta(ate);
      colunas.partir();
      // A borda direita no lugar final é a da coluna; no começo, o `transform` a põe onde a coluna estava.
      expect(ligada.de(".folha", "transform").at(-1)!.quadros.transform).toEqual([`translateX(${ate - de}px)`, "translateX(0px)"]);
      expect(el(".folha").style.marginRight).toBe("");
      colunas.parar();
      expect(el(".folha").getAttribute("style") ?? "").toBe("");
    }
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

  it("a área das colunas não rola para mostrar o foco que cai numa coluna ainda fora da tela", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "..", "estilo", "moldura.css"), "utf8");
    // Com `hidden`, o navegador rola: ao abrir as Referências, o texto e a tira de ícones iam até 339 px para a esquerda e voltavam.
    expect(css).toMatch(/\n\.md-colunas \{[^}]*overflow: clip;/);
    expect(css).not.toMatch(/\n\.md-colunas \{[^}]*overflow: hidden/);
  });

  it("na tela de escrita, a largura das gavetas não é animada pelo CSS", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "..", "estilo", "moldura.css"), "utf8");
    expect(css).toMatch(/\.md-colunas > \.md-gaveta \{\s*transition: none;/);
  });
});
