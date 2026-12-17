// @vitest-environment jsdom
import { act, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ajuda } from "./Ajuda";
import { Botao } from "./Botao";
import { ATRASO_DA_DICA_MS, DicaDoMouse } from "./DicaDoMouse";
import { Janelinha } from "./Janelinha";
import { BotaoDeMenu } from "./Menu";
import { montagem } from "./montar-no-teste";

const dica = () => document.body.querySelector<HTMLElement>(".ap-dica");
const cartao = () => document.body.querySelector<HTMLElement>(".ap-ajuda-cartao");
const foco = () => document.activeElement as HTMLElement | null;
const avancar = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
const FRASE = "Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir.";

describe("a dica do mouse", () => {
  const m = montagem();
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const desenhar = () =>
    m.desenhar(
      <DicaDoMouse texto="Mostrar ou esconder a Estrutura">
        <Botao>Estrutura</Botao>
      </DicaDoMouse>,
    );
  const alvo = () => m.div.querySelector<HTMLElement>(".ap-dica-alvo")!;
  // O React escuta o mouse por mouseover e mouseout (é assim que ele sabe que o mouse entrou e saiu).
  const mouse = (tipo: "mouseenter" | "mouseleave" | "mousedown") => act(async () => void alvo().dispatchEvent(new MouseEvent({ mouseenter: "mouseover", mouseleave: "mouseout", mousedown: "mousedown" }[tipo], { bubbles: true })));

  it("aparece só depois do atraso, com a frase, e o botão passa a apontar para ela", async () => {
    await desenhar();
    await mouse("mouseenter");
    expect(dica()).toBeNull();
    await avancar(ATRASO_DA_DICA_MS - 1);
    expect(dica()).toBeNull();
    await avancar(1);
    expect(dica()!.textContent).toBe("Mostrar ou esconder a Estrutura");
    expect(dica()!.getAttribute("role")).toBe("tooltip");
    expect(m.div.querySelector("button")!.getAttribute("aria-describedby")).toBe(dica()!.id);
  });

  it("some ao tirar o mouse; e se o mouse sai antes do atraso, nem aparece", async () => {
    await desenhar();
    await mouse("mouseenter");
    await avancar(ATRASO_DA_DICA_MS);
    await mouse("mouseleave");
    expect(dica()).toBeNull();
    await mouse("mouseenter");
    await avancar(ATRASO_DA_DICA_MS - 100);
    await mouse("mouseleave");
    await avancar(1000);
    expect(dica()).toBeNull();
  });

  it("some ao apertar o botão", async () => {
    await desenhar();
    await mouse("mouseenter");
    await avancar(ATRASO_DA_DICA_MS);
    await mouse("mousedown");
    expect(dica()).toBeNull();
  });

  it("com o foco do teclado aparece já, sem atraso, e o Esc a fecha", async () => {
    await desenhar();
    await act(async () => m.div.querySelector("button")!.focus());
    expect(dica()).not.toBeNull();
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(dica()).toBeNull();
  });

  it("não sai da janela: perto do pé, abre para cima", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const r = this.classList.contains("ap-dica") ? { left: 0, top: 0, width: 200, height: 40 } : { left: 100, top: window.innerHeight - 30, width: 80, height: 24 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => ({}) } as DOMRect;
    });
    await desenhar();
    await mouse("mouseenter");
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()!.dataset.lado).toBe("cima");
    vi.restoreAllMocks();
  });

  it("uma peça leve por vez: abrir um menu fecha a dica", async () => {
    await m.desenhar(
      <>
        <DicaDoMouse texto="Dica">
          <Botao>Alvo</Botao>
        </DicaDoMouse>
        <BotaoDeMenu texto="Inserir" nome="Inserir" itens={[{ tipo: "item", id: "a", rotulo: "Lista", aoEscolher() {} }]} />
      </>,
    );
    await mouse("mouseenter");
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()).not.toBeNull();
    const menuBotao = Array.from(m.div.querySelectorAll<HTMLButtonElement>("button"))[1];
    await m.clicar(menuBotao);
    expect(dica()).toBeNull();
    expect(document.body.querySelector(".ap-menu")).not.toBeNull();
  });
});

describe("a ajuda, o ?", () => {
  const m = montagem();
  const botao = () => m.div.querySelector<HTMLButtonElement>("button.ap-ajuda")!;

  it("é um botão com nome; fechado, não mostra nada", async () => {
    await m.desenhar(<Ajuda nome="O que é PDF/A" frase={FRASE} />);
    expect(botao().getAttribute("aria-label")).toBe("O que é PDF/A");
    expect(botao().getAttribute("aria-expanded")).toBe("false");
    expect(cartao()).toBeNull();
  });

  it("clicar abre o cartão com a frase embaixo do '?', que fica aceso; o foco fica no '?'", async () => {
    await m.desenhar(<Ajuda nome="O que é PDF/A" frase={FRASE} />);
    botao().focus();
    await m.clicar(botao());
    expect(cartao()!.textContent).toBe(FRASE);
    expect(cartao()!.querySelector("button")).toBeNull(); // sem botões
    expect(botao().hasAttribute("data-aceso")).toBe(true);
    expect(botao().getAttribute("aria-describedby")).toBe(cartao()!.id);
    expect(foco()).toBe(botao());
  });

  it("Esc, o clique fora e um segundo clique no '?' fecham, com o foco no '?'", async () => {
    await m.desenhar(<Ajuda nome="O que é PDF/A" frase={FRASE} />);
    botao().focus();
    await m.clicar(botao());
    await m.tecla(foco()!, "Escape");
    expect(cartao()).toBeNull();
    expect(foco()).toBe(botao());
    await m.clicar(botao());
    await act(async () => void document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(cartao()).toBeNull();
    await m.clicar(botao());
    await m.clicar(botao());
    expect(cartao()).toBeNull();
  });

  it("uma peça leve por vez: abrir o '?' fecha a janelinha que estava aberta", async () => {
    function Duas() {
      const [aberta, setAberta] = useState(true);
      return (
        <>
          <Ajuda nome="O que é PDF/A" frase={FRASE} />
          {aberta ? (
            <Janelinha nome="Outra" ancora={{ left: 0, top: 0, right: 10, bottom: 10 }} aoFechar={() => setAberta(false)}>
              <span>conteúdo</span>
            </Janelinha>
          ) : null}
        </>
      );
    }
    await m.desenhar(<Duas />);
    expect(document.body.querySelector(".ap-janelinha")).not.toBeNull();
    await m.clicar(botao());
    expect(cartao()).not.toBeNull();
    expect(document.body.querySelector(".ap-janelinha")).toBeNull();
  });
});
