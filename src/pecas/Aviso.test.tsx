// @vitest-environment jsdom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Aviso, LugarDosAvisos, TEMPO_DO_AVISO_MS, avisar, haAvisoNaTela, limparOsAvisos, ouvirOsAvisos } from "./Aviso";
import { montagem } from "./montar-no-teste";

const aviso = () => document.querySelector<HTMLElement>(".ap-aviso");
const avancar = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));

describe("o Aviso", () => {
  const m = montagem();
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    act(() => limparOsAvisos());
    vi.useRealTimers();
  });

  it("o tempo é 8 s", () => {
    expect(TEMPO_DO_AVISO_MS).toBe(8000);
  });

  it("mostra o texto, a ação e o ✕; o ✕ tem nome", async () => {
    await m.desenhar(<Aviso texto="“Estudo de caso” foi para a Lixeira" acoes={[{ rotulo: "Desfazer", aoClicar() {} }]} aoFechar={() => {}} />);
    expect(aviso()!.textContent).toContain("“Estudo de caso” foi para a Lixeira");
    expect(Array.from(aviso()!.querySelectorAll("button")).map((b) => b.getAttribute("aria-label") ?? b.textContent)).toEqual(["Desfazer", "Fechar o aviso"]);
    expect(aviso()!.getAttribute("role")).toBe("status");
  });

  it("a ação faz o que diz e fecha o aviso", async () => {
    const aoClicar = vi.fn();
    const aoFechar = vi.fn();
    await m.desenhar(<Aviso texto="Foi para a Lixeira" acoes={[{ rotulo: "Desfazer", aoClicar }]} aoFechar={aoFechar} />);
    await m.clicar(aviso()!.querySelector("button")!);
    expect(aoClicar).toHaveBeenCalledTimes(1);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("some em 8 s, nem um instante antes", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Aviso texto="Salvo" aoFechar={aoFechar} />);
    await avancar(TEMPO_DO_AVISO_MS - 1);
    expect(aoFechar).not.toHaveBeenCalled();
    await avancar(1);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("espera com o mouse em cima; ao sair, os 8 s recomeçam", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Aviso texto="Salvo" aoFechar={aoFechar} />);
    await avancar(5000);
    await act(async () => {
      aviso()!.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      aviso()!.dispatchEvent(new MouseEvent("mouseenter"));
    });
    await avancar(60000);
    expect(aoFechar).not.toHaveBeenCalled();
    await act(async () => {
      aviso()!.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }));
      aviso()!.dispatchEvent(new MouseEvent("mouseleave"));
    });
    await avancar(TEMPO_DO_AVISO_MS - 1);
    expect(aoFechar).not.toHaveBeenCalled();
    await avancar(1);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("espera com o foco dentro dele", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Aviso texto="Foi para a Lixeira" acoes={[{ rotulo: "Desfazer", aoClicar() {} }]} aoFechar={aoFechar} />);
    await act(async () => aviso()!.querySelector("button")!.focus());
    await avancar(60000);
    expect(aoFechar).not.toHaveBeenCalled();
    await act(async () => aviso()!.querySelector("button")!.blur());
    await avancar(TEMPO_DO_AVISO_MS);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("o erro só some pelo ✕", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Aviso texto="Não deu para salvar" erro aoFechar={aoFechar} />);
    expect(aviso()!.getAttribute("role")).toBe("alert");
    await avancar(10 * TEMPO_DO_AVISO_MS);
    expect(aoFechar).not.toHaveBeenCalled();
    await m.clicar(aviso()!.querySelector('button[aria-label="Fechar o aviso"]')!);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("um aviso que fica (o de depois de exportar, R8g) não some sozinho: só pelo ✕ ou por uma ação", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Aviso texto="PDF salvo: a.pdf" fica acoes={[{ rotulo: "Abrir", aoClicar() {} }]} aoFechar={aoFechar} />);
    expect(aviso()!.getAttribute("role")).toBe("status");
    await avancar(10 * TEMPO_DO_AVISO_MS);
    expect(aoFechar).not.toHaveBeenCalled();
    await m.clicar(aviso()!.querySelector("button")!);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("um aviso de espera (R12c) não some sozinho e, passado o atraso, mostra o carregando pequeno no lugar das reticências", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Aviso texto="Baixando a versão nova" espera aoFechar={aoFechar} />);
    expect(aviso()!.textContent).toBe("Baixando a versão nova…");
    await avancar(10 * TEMPO_DO_AVISO_MS);
    expect(aviso()!.querySelector(".mk-palavras")).not.toBeNull();
    expect(aviso()!.textContent).toBe("Baixando a versão nova");
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("no máximo duas ações", async () => {
    const tres = [1, 2, 3].map((n) => ({ rotulo: `Ação ${n}`, aoClicar() {} }));
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(m.desenhar(<Aviso texto="x" acoes={tres} aoFechar={() => {}} />)).rejects.toThrow(/duas ações/);
    erro.mockRestore();
  });

  describe("o lugar dos avisos do programa", () => {
    it("um aviso novo toma o lugar do anterior: nunca dois ao mesmo tempo", async () => {
      await m.desenhar(<LugarDosAvisos />);
      expect(aviso()).toBeNull();
      await act(async () => void avisar({ texto: "Primeiro" }));
      expect(aviso()!.textContent).toContain("Primeiro");
      await act(async () => void avisar({ texto: "Segundo" }));
      expect(document.querySelectorAll(".ap-aviso").length).toBe(1);
      expect(aviso()!.textContent).toContain("Segundo");
    });

    it("o tempo do aviso novo começa do zero", async () => {
      await m.desenhar(<LugarDosAvisos />);
      await act(async () => void avisar({ texto: "Primeiro" }));
      await avancar(7000);
      await act(async () => void avisar({ texto: "Segundo" }));
      await avancar(7000); // o primeiro já teria sumido; o segundo ainda não
      expect(aviso()!.textContent).toContain("Segundo");
      await avancar(1000);
      expect(aviso()).toBeNull();
    });

    it("o ✕ tira o aviso; a função devolvida por avisar() também, mas só o aviso dela", async () => {
      await m.desenhar(<LugarDosAvisos />);
      let tirar = () => {};
      await act(async () => void (tirar = avisar({ texto: "Primeiro" })));
      await act(async () => void avisar({ texto: "Segundo" }));
      await act(async () => tirar()); // o primeiro já saiu: tirar de novo não leva o segundo
      expect(aviso()!.textContent).toContain("Segundo");
      await m.clicar(aviso()!.querySelector('button[aria-label="Fechar o aviso"]')!);
      expect(aviso()).toBeNull();
    });

    it("um erro fica: o aviso comum que chega espera atrás dele e aparece quando o erro sai pelo ✕ (R6a)", async () => {
      await m.desenhar(<LugarDosAvisos />);
      const sumiu = vi.fn();
      await act(async () => void avisar({ texto: "Não consegui salvar.", erro: true, aoSumir: sumiu }));
      await act(async () => void avisar({ texto: "Preparando a imagem" }));
      expect(aviso()!.textContent).toContain("Não consegui salvar.");
      expect(sumiu).not.toHaveBeenCalled();
      await m.clicar(aviso()!.querySelector('button[aria-label="Fechar o aviso"]')!);
      expect(sumiu).toHaveBeenCalledTimes(1);
      expect(aviso()!.textContent).toContain("Preparando a imagem");
    });

    it("diz se há um aviso na tela, e avisa quando muda (R12c)", async () => {
      await m.desenhar(<LugarDosAvisos />);
      const mudou = vi.fn();
      const parar = ouvirOsAvisos(mudou);
      expect(haAvisoNaTela()).toBe(false);
      let tirar = () => {};
      await act(async () => void (tirar = avisar({ texto: "Oi" })));
      expect(haAvisoNaTela()).toBe(true);
      await act(async () => tirar());
      expect(haAvisoNaTela()).toBe(false);
      expect(mudou).toHaveBeenCalledTimes(2);
      parar();
    });

    it("um erro novo toma o lugar do erro de antes", async () => {
      await m.desenhar(<LugarDosAvisos />);
      const sumiu = vi.fn();
      await act(async () => void avisar({ texto: "Erro 1", erro: true, aoSumir: sumiu }));
      await act(async () => void avisar({ texto: "Erro 2", erro: true }));
      expect(aviso()!.textContent).toContain("Erro 2");
      expect(sumiu).toHaveBeenCalledTimes(1);
    });

    it("quem mostrou e tira o aviso não recebe o aoSumir (o efeito que se desfaz não apaga o que guardava)", async () => {
      await m.desenhar(<LugarDosAvisos />);
      const sumiu = vi.fn();
      let tirar = () => {};
      await act(async () => void (tirar = avisar({ texto: "Exportado", aoSumir: sumiu })));
      await act(async () => tirar());
      expect(aviso()).toBeNull();
      expect(sumiu).not.toHaveBeenCalled();
    });
  });
});
