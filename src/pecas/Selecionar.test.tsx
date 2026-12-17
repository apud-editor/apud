// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { Selecionar } from "./Selecionar";
import { montagem } from "./montar-no-teste";

describe("o Selecionar", () => {
  const m = montagem();
  const botao = () => m.div.querySelector<HTMLButtonElement>("button")!;

  it("é uma caixa de seleção com o nome de quem se escolhe, vazia ou escolhida (com o ✓)", async () => {
    await m.desenhar(
      <>
        <Selecionar nome="Estudo de caso" marcado={false} aoMudar={() => {}} />
        <Selecionar nome="Relatório" marcado aoMudar={() => {}} />
      </>,
    );
    const [a, b] = Array.from(m.div.querySelectorAll("button"));
    expect(a.getAttribute("role")).toBe("checkbox");
    expect(a.getAttribute("aria-label")).toBe("Estudo de caso");
    expect(a.getAttribute("aria-checked")).toBe("false");
    expect(a.querySelector("svg")).toBeNull();
    expect(b.getAttribute("aria-checked")).toBe("true");
    expect(b.querySelector("svg")).not.toBeNull();
  });

  it("o clique inverte; o teclado usa o Espaço e o Enter do botão", async () => {
    const f = vi.fn();
    await m.desenhar(<Selecionar nome="Estudo de caso" marcado={false} aoMudar={f} />);
    await m.clicar(botao());
    expect(f).toHaveBeenCalledWith(true);
    expect(botao().tabIndex).toBe(0);
  });

  it("sem poder mexer, não muda", async () => {
    const f = vi.fn();
    await m.desenhar(<Selecionar nome="Estudo de caso" marcado={false} aoMudar={f} disabled />);
    await m.clicar(botao());
    expect(f).not.toHaveBeenCalled();
  });

  it("sem nome é barrado (o leitor de tela diria só 'caixa de seleção')", async () => {
    const quieto = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(m.desenhar(<Selecionar nome="" marcado={false} aoMudar={() => {}} />)).rejects.toThrow("sem nome");
    quieto.mockRestore();
  });
});
