// @vitest-environment jsdom
// O que abre, entra; o que fecha, sai (R18b): as janelas, os menus e as janelinhas.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, StrictMode, useRef } from "react";
import { animarNoTeste } from "../tema/animar-no-teste";
import { Janela } from "./Janela";
import { Menu } from "./Menu";
import { montagem } from "./montar-no-teste";
import { TEMPO_DA_JANELA, TEMPO_DA_JANELA_SAINDO, TEMPO_DO_MENU, TEMPO_DO_MENU_SAINDO, TEMPO_DO_VEU } from "./movimento-das-pecas";
import { altoDaJanela } from "./useAlturaDaJanela";

const copias = () => document.querySelectorAll("[data-saindo]");
const passar = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms + 20)));
let ligada: ReturnType<typeof animarNoTeste>;
beforeEach(() => {
  ligada = animarNoTeste();
});
afterEach(() => {
  ligada.desligar();
  copias().forEach((c) => c.remove());
});

function DoisMenus({ aberto }: { aberto: "a" | "b" | null }) {
  const ancora = useRef<HTMLButtonElement>(null);
  const itens = [{ tipo: "item" as const, id: "x", rotulo: "Item", aoEscolher() {} }];
  return (
    <>
      <button ref={ancora}>Menu</button>
      {aberto ? <Menu key={aberto} rotulo={aberto} itens={itens} ancora={ancora} aoFechar={() => {}} /> : null}
    </>
  );
}

describe("o menu", () => {
  const m = montagem();

  it("entra em 0,14 s; ao fechar sai da página na hora, e a cópia dele some em 0,1 s", async () => {
    await m.desenhar(<DoisMenus aberto="a" />);
    expect(ligada.de(".ap-menu", "translate")).toMatchObject([{ duracao: TEMPO_DO_MENU, quadros: { opacity: [0, 1], translate: ["0 -6px", "0 0"] } }]);
    await m.desenhar(<DoisMenus aberto={null} />);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(copias()).toHaveLength(1);
    expect(ligada.animacoes.at(-1)!.duracao).toBe(TEMPO_DO_MENU_SAINDO);
    await passar(TEMPO_DO_MENU_SAINDO);
    expect(copias()).toHaveLength(0);
  });

  it("passar para o menu vizinho troca de uma vez: nem cópia nem entrada", async () => {
    await m.desenhar(<DoisMenus aberto="a" />);
    ligada.animacoes.length = 0;
    await m.desenhar(<DoisMenus aberto="b" />);
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(copias()).toHaveLength(0);
    expect(ligada.de('[role="menu"]:not([data-saindo] *), .ap-menu:not([data-saindo])', "opacity")).toHaveLength(0);
  });

  it("montado duas vezes pelo React (o modo de desenvolvimento), não deixa cópia ao abrir", async () => {
    await m.desenhar(
      <StrictMode>
        <DoisMenus aberto="a" />
      </StrictMode>,
    );
    expect(copias()).toHaveLength(0);
  });
});

describe("a janela", () => {
  const m = montagem();
  const janela = (nome: string) => (
    <Janela key={nome} titulo={nome} aoFechar={() => {}}>
      <p>{nome}</p>
    </Janela>
  );

  it("o véu aparece em 0,16 s e o cartão sobe 12 px em 0,24 s; ao fechar, a cópia some em 0,12 s", async () => {
    await m.desenhar(janela("Uma"));
    expect(ligada.animacoes.some((a) => a.duracao === TEMPO_DO_VEU && a.el.querySelector(".ap-janela") && "opacity" in a.quadros)).toBe(true);
    expect(ligada.de(".ap-janela", "translate")).toMatchObject([{ duracao: TEMPO_DA_JANELA, quadros: { translate: ["0 12px", "0 0"] } }]);
    await m.desenhar(null);
    expect(document.querySelector('[role="dialog"], [role="alertdialog"]')).toBeNull();
    expect(copias()).toHaveLength(1);
    await passar(TEMPO_DA_JANELA_SAINDO);
    expect(copias()).toHaveLength(0);
  });

  it("no lugar de outra, só o cartão troca: o véu não some nem aparece de novo", async () => {
    await m.desenhar(janela("Uma"));
    ligada.animacoes.length = 0;
    await m.desenhar(janela("Outra"));
    const veu = document.querySelector(".ap-janela:not([data-saindo] *)")!.parentElement!;
    expect(ligada.animacoes.filter((a) => a.el === veu && "opacity" in a.quadros)).toHaveLength(0);
    expect((copias()[0] as HTMLElement).style.backgroundColor).toBe("transparent");
  });

  it("ao mudar de altura o alto fica parado, e só sobe o que falta para o pé caber", () => {
    expect(altoDaJanela(300, 530, 24, 876)).toBe(300);
    expect(altoDaJanela(202, 530, 24, 676)).toBe(146);
    // Mais alta que a tela: não passa do começo. Encolhendo de novo, não volta a descer.
    expect(altoDaJanela(146, 900, 24, 676)).toBe(24);
    expect(altoDaJanela(146, 336, 24, 676)).toBe(146);
  });

  describe("com as medidas de mentira", () => {
    // A tela tem 752 px, com 24 de folga; a janela tem 120 além do que está no miolo.
    let conteudo = 200;
    let avisar = () => {};
    const guardadas = (["offsetHeight", "offsetTop"] as const).map((p) => [p, Object.getOwnPropertyDescriptor(HTMLElement.prototype, p)!] as const);
    beforeEach(() => {
      conteudo = 200;
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(fazer: () => void) {
            if (String(fazer).includes("cancelAnimationFrame")) return;
            avisar = fazer;
          }
          observe() {}
          disconnect() {}
        },
      );
      // No meio de um movimento, a janela mede o caminho: aqui, 400.
      const andando = () => ligada.de(".ap-janela", "height").some((a) => !a.parada);
      const altura = (el: HTMLElement) => (el.matches(".ap-janela") ? (andando() ? 400 : conteudo + 120) : el.id === "conteudo" ? conteudo : 0);
      Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: function (this: HTMLElement) { return altura(this); } });
      Object.defineProperty(HTMLElement.prototype, "offsetTop", { configurable: true, get: function (this: HTMLElement) { return this.style.marginTop ? parseFloat(this.style.marginTop) + 24 : (752 - altura(this)) / 2; } });
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(752);
      const estilo = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation((el) => (el.matches(".ap-janela-veu") ? ({ paddingTop: "24px", opacity: "1" } as CSSStyleDeclaration) : estilo(el)));
    });
    afterEach(() => {
      for (const [p, d] of guardadas) Object.defineProperty(HTMLElement.prototype, p, d);
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });
    const abrir = (vaiCrescer?: number) =>
      m.desenhar(
        <Janela titulo="J" aoFechar={() => {}} vaiCrescer={vaiCrescer}>
          <div id="conteudo" />
        </Janela>,
      );
    const alto = () => document.querySelector<HTMLElement>(".ap-janela")!.offsetTop;
    const mudarPara = (n: number) => {
      conteudo = n;
      avisar();
    };

    it("quem sabe quanto vai crescer já nasce onde a maior versão cabe, e o alto não se mexe mais", async () => {
      await abrir(280);
      // No centro seria 216, e a maior (600) passaria do pé da tela: 728 - 600.
      expect(alto()).toBe(128);
      for (const n of [480, 200, 330, 480]) {
        mudarPara(n);
        expect(alto()).toBe(128);
      }
    });

    it("cabendo do centro, nasce no centro", async () => {
      await abrir(50);
      expect(alto()).toBe(216);
    });

    it("um aviso no meio do movimento, sem nada ter mudado, não o interrompe nem o recomeça", async () => {
      await abrir(280);
      mudarPara(330);
      const doPe = () => ligada.de(".ap-janela", "height");
      expect(doPe()).toHaveLength(1);
      avisar();
      avisar();
      expect(doPe()).toHaveLength(1);
      expect(doPe()[0].parada).toBe(false);
      // Mudou mesmo: começa outro, de onde está.
      mudarPara(200);
      expect(doPe()).toHaveLength(2);
      expect(doPe()[0].parada).toBe(true);
    });
  });
});
