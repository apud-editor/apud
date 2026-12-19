// @vitest-environment jsdom
import { useRef, useState } from "react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Botao } from "./Botao";
import { BotaoDeMenu } from "./Menu";
import { Janelinha } from "./Janelinha";
import { montagem } from "./montar-no-teste";

const foco = () => document.activeElement as HTMLElement | null;
const janelinha = () => document.body.querySelector<HTMLElement>(".ap-janelinha");

function Exemplo({ comTitulo = true, filho = <Botao>Manter</Botao> }: { comTitulo?: boolean; filho?: React.ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Botao ref={botao} onClick={() => setAberta((a) => !a)}>
        Modelo mudou
      </Botao>
      {aberta ? (
        <Janelinha nome="O modelo APA mudou" titulo={comTitulo ? "O modelo APA mudou" : undefined} apoio={comTitulo ? "4 mudanças" : undefined} ancora={botao} aoFechar={() => setAberta(false)}>
          {filho}
        </Janelinha>
      ) : null}
    </>
  );
}

describe("a Janelinha", () => {
  const m = montagem();
  afterEach(() => vi.restoreAllMocks());
  const abrir = async (props?: Parameters<typeof Exemplo>[0]) => {
    await m.desenhar(<Exemplo {...props} />);
    const gatilho = m.div.querySelector<HTMLButtonElement>("button")!;
    gatilho.focus();
    await m.clicar(gatilho);
    return gatilho;
  };

  it("é um diálogo com nome, abre embaixo do que foi clicado, sem 'OK', com o título, o apoio e o ✕", async () => {
    await abrir();
    const j = janelinha()!;
    expect(j.getAttribute("role")).toBe("dialog");
    expect(j.getAttribute("aria-modal")).toBeNull(); // é leve: não prende nem apaga o resto
    expect(j.querySelector("h2")?.textContent).toBe("O modelo APA mudou");
    expect(j.getAttribute("aria-labelledby")).toBe(j.querySelector("h2")!.id);
    expect(j.querySelector(".ap-janelinha__apoio")?.textContent).toBe("4 mudanças");
    expect(j.querySelector('button[aria-label="Fechar"]')).not.toBeNull();
    expect(j.textContent).not.toMatch(/\bOK\b/);
  });

  it("sem título, o nome vai para o leitor de tela e só o ✕ fica no alto", async () => {
    await abrir({ comTitulo: false });
    expect(janelinha()!.getAttribute("aria-label")).toBe("O modelo APA mudou");
    expect(janelinha()!.querySelector("h2")).toBeNull();
  });

  it("o foco entra no primeiro controle do conteúdo; sem controle, no ✕", async () => {
    await abrir();
    expect(foco()?.textContent).toBe("Manter");
  });
  it("sem controle no conteúdo, o foco entra no ✕", async () => {
    await abrir({ filho: <p>Só um texto</p> });
    expect(foco()?.getAttribute("aria-label")).toBe("Fechar");
  });

  it("o Esc fecha e o foco volta para onde estava; o Esc não passa para a peça de trás", async () => {
    const atras = vi.fn();
    document.addEventListener("keydown", atras);
    const gatilho = await abrir();
    await m.tecla(foco()!, "Escape");
    document.removeEventListener("keydown", atras);
    expect(janelinha()).toBeNull();
    expect(foco()).toBe(gatilho);
    expect(atras).not.toHaveBeenCalled();
  });

  it("o ✕ fecha e o foco volta", async () => {
    const gatilho = await abrir();
    await m.clicar(janelinha()!.querySelector('button[aria-label="Fechar"]')!);
    expect(janelinha()).toBeNull();
    expect(foco()).toBe(gatilho);
  });

  it("clicar fora fecha; clicar dentro não", async () => {
    await abrir();
    await act(async () => {
      janelinha()!.querySelector("h2")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(janelinha()).not.toBeNull();
    await act(async () => {
      document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(janelinha()).toBeNull();
  });

  it("o botão de onde abriu alterna: clicar nele de novo fecha, sem reabrir", async () => {
    const gatilho = await abrir();
    await act(async () => {
      gatilho.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(janelinha()).not.toBeNull();
    await m.clicar(gatilho);
    expect(janelinha()).toBeNull();
  });

  it("abre embaixo do que foi clicado, com 8 px de folga, e não sai da janela", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const r = this.classList.contains("ap-janelinha") ? { left: 0, top: 0, width: 468, height: 200 } : { left: window.innerWidth - 60, top: 10, width: 50, height: 22 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => ({}) } as DOMRect;
    });
    await abrir();
    expect(janelinha()!.style.top).toBe("40px"); // 10 + 22 + 8
    expect(janelinha()!.dataset.alinhamento).toBe("direita"); // perto da borda direita
    expect(janelinha()!.style.left).toBe(`${window.innerWidth - 10 - 468}px`);
  });

  it("uma peça leve por vez: abrir um menu fecha a janelinha, e abrir a janelinha fecha o menu", async () => {
    await m.desenhar(
      <>
        <Exemplo />
        <BotaoDeMenu texto="Inserir" nome="Inserir" itens={[{ tipo: "item", id: "a", rotulo: "Lista", aoEscolher() {} }]} />
      </>,
    );
    const [gatilho, menuBotao] = Array.from(m.div.querySelectorAll<HTMLButtonElement>("button"));
    await m.clicar(gatilho);
    expect(janelinha()).not.toBeNull();
    await m.clicar(menuBotao);
    expect(janelinha()).toBeNull();
    expect(document.body.querySelector(".ap-menu")).not.toBeNull();
    await m.clicar(gatilho);
    expect(document.body.querySelector(".ap-menu")).toBeNull();
    expect(janelinha()).not.toBeNull();
  });

  it("só o corpo rola: o corpo tem a regra de rolar na vertical, e o alto fica parado (CSS)", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/pecas-janelinha.css", "utf-8");
    expect(css).toMatch(/\.ap-janelinha__corpo\s*\{[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(/\.ap-janelinha__corpo\s*\{[^}]*overflow-x:\s*hidden/);
  });

  // R7u-2: a janelinha nunca passa do espaço da tela; o título e o pé ficam parados, e só o miolo rola.
  it("o pé fica fora do miolo que rola, e o CSS o mantém parado embaixo", async () => {
    const { readFileSync } = await import("node:fs");
    await m.desenhar(
      <Janelinha nome="Citação" titulo="Citação" ancora={{ left: 100, top: 100, right: 140, bottom: 120 }} aoFechar={() => {}} pe={<button type="button">OK</button>}>
        <p>Miolo</p>
      </Janelinha>,
    );
    const j = janelinha()!;
    const pe = j.querySelector<HTMLElement>(".ap-janelinha__pe")!;
    expect(pe.textContent).toBe("OK");
    expect(j.querySelector(".ap-janelinha__corpo")!.contains(pe)).toBe(false);
    expect(pe.parentElement).toBe(j);
    expect(readFileSync("src/estilo/pecas-janelinha.css", "utf-8")).toMatch(/\.ap-janelinha__pe\s*\{[^}]*flex:\s*none/);
  });

  it("sem pé, a janelinha não ganha a faixa dele", async () => {
    await m.desenhar(<Janelinha nome="Citação" titulo="Citação" ancora={{ left: 100, top: 100, right: 140, bottom: 120 }} aoFechar={() => {}}><p>Miolo</p></Janelinha>);
    expect(janelinha()!.querySelector(".ap-janelinha__pe")).toBeNull();
  });

  it("a altura máxima é o espaço entre o ponto clicado e a barra de estado, e o pé cabe nele", async () => {
    const barra = document.createElement("footer");
    barra.className = "md-estado";
    document.body.appendChild(barra);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const r = (top: number, bottom: number, left = 0, right = 100) => ({ top, bottom, left, right, width: right - left, height: bottom - top, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
      if (this === barra) return r(730, 760, 0, 1000);
      // Uma janelinha alta (500 px) que não cabe embaixo nem em cima do ponto clicado, a 1000 × 760 px.
      if (this.classList.contains("ap-janelinha")) return r(0, 500, 0, 420);
      return r(0, 0);
    });
    Object.defineProperty(window, "innerHeight", { value: 760, configurable: true });
    Object.defineProperty(window, "innerWidth", { value: 1000, configurable: true });
    await m.desenhar(
      <Janelinha nome="Citação" titulo="Citação" ancora={{ left: 100, top: 300, right: 140, bottom: 320 }} aoFechar={() => {}} pe={<button type="button">OK</button>}>
        <p>Miolo</p>
      </Janelinha>,
    );
    const j = janelinha()!;
    const alturaMaxima = parseFloat(j.style.maxHeight);
    const top = parseFloat(j.style.top);
    // Embaixo cabem 730 − 8 − (320 + 8) = 394 px (acima da barra de estado, e não até o fim da janela do navegador).
    expect(j.dataset.lado).toBe("baixo");
    expect(top + alturaMaxima).toBeLessThanOrEqual(730 - 8);
    barra.remove();
  });

  // R8e (resto da linha 4, pendência 43c): a janelinha não abre por cima do cabeçalho e, aberta para cima, cresce para
  // cima, sem cobrir o que foi clicado.
  describe("a beira de cima (o cabeçalho e a barra)", () => {
    const r = (top: number, bottom: number, left = 0, right = 100) => ({ top, bottom, left, right, width: right - left, height: bottom - top, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
    let cabecalho: HTMLElement;
    let alturaDaJanelinha = 400;
    beforeEach(() => {
      cabecalho = document.createElement("header");
      cabecalho.className = "md-cabecalho";
      document.body.appendChild(cabecalho);
      alturaDaJanelinha = 400;
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        if (this === cabecalho) return r(0, 72, 0, 1400);
        if (this.classList.contains("ap-janelinha")) return r(0, alturaDaJanelinha, 0, 420);
        return r(0, 0);
      });
      Object.defineProperty(window, "innerHeight", { value: 900, configurable: true });
      Object.defineProperty(window, "innerWidth", { value: 1400, configurable: true });
    });
    afterEach(() => {
      cabecalho.remove();
      vi.restoreAllMocks();
    });

    it("aberta para cima, o alto dela não passa da beira de baixo do cabeçalho", async () => {
      // Clicado a 600 px: embaixo cabem 900 − 8 − 628 = 264; em cima, 600 − 8 − 8 − 72 = 512 (sem o cabeçalho, 584).
      await m.desenhar(<Janelinha nome="Citação" titulo="Citação" ancora={{ left: 100, top: 600, right: 140, bottom: 620 }} aoFechar={() => {}}><p>Miolo</p></Janelinha>);
      const j = janelinha()!;
      expect(j.dataset.lado).toBe("cima");
      expect(parseFloat(j.style.maxHeight)).toBe(512);
      expect(parseFloat(j.style.top)).toBeGreaterThanOrEqual(72);
    });

    it("o cabeçalho escondido (o modo foco) não conta", async () => {
      cabecalho.style.visibility = "hidden";
      await m.desenhar(<Janelinha nome="Citação" titulo="Citação" ancora={{ left: 100, top: 600, right: 140, bottom: 620 }} aoFechar={() => {}}><p>Miolo</p></Janelinha>);
      expect(parseFloat(janelinha()!.style.maxHeight)).toBe(584);
    });

    it("o conteúdo que cresce depois de aberta a recoloca: para cima, o pé continua junto da citação", async () => {
      let avisarMudanca: () => void = () => {};
      const observados: Element[] = [];
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(f: () => void) {
            avisarMudanca = f;
          }
          observe(e: Element) {
            observados.push(e);
          }
          disconnect() {}
        },
      );
      await m.desenhar(<Janelinha nome="Citação" titulo="Citação" ancora={{ left: 100, top: 600, right: 140, bottom: 620 }} aoFechar={() => {}}><p>Miolo</p></Janelinha>);
      const j = janelinha()!;
      expect(parseFloat(j.style.top)).toBe(600 - 8 - 400);
      expect(observados.length).toBeGreaterThan(0);
      // O "Texto antes e depois" abriu: ela fica 100 px mais alta e sobe 100 px; o fundo dela continua acima da citação.
      alturaDaJanelinha = 500;
      act(() => avisarMudanca());
      expect(parseFloat(j.style.top)).toBe(600 - 8 - 500);
      expect(parseFloat(j.style.top) + 500).toBeLessThanOrEqual(600);
      vi.unstubAllGlobals();
    });
  });

  // R8e: o foco volta para onde estava sem rolar a tela. Voltar ao editor (um elemento do tamanho do texto todo) rolava a
  // folha até o começo, e a referência da lista sumia de vista depois do Esc.
  it("ao fechar com o Esc, o foco volta sem rolar a tela", async () => {
    const texto = document.createElement("div");
    texto.tabIndex = 0;
    document.body.appendChild(texto);
    const foco = vi.spyOn(texto, "focus");
    await m.desenhar(<Janelinha nome="Referência" titulo="Referência" ancora={{ left: 100, top: 100, right: 140, bottom: 120 }} devolverFoco={{ current: texto }} aoFechar={() => {}}><p>Miolo</p></Janelinha>);
    await m.tecla(janelinha()!, "Escape");
    expect(foco).toHaveBeenCalledWith({ preventScroll: true });
    texto.remove();
  });
});
