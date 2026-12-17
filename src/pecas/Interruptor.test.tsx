// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { Interruptor } from "./Interruptor";
import { montagem } from "./montar-no-teste";

describe("o Interruptor", () => {
  const m = montagem();
  const entrada = () => m.div.querySelector<HTMLInputElement>("input")!;

  it("é um interruptor para o leitor de tela, com o nome da linha, ligado ou desligado", async () => {
    await m.desenhar(
      <>
        <Interruptor ligado aoMudar={() => {}}>
          Numerar as páginas
        </Interruptor>
        <Interruptor ligado={false} aoMudar={() => {}}>
          Mostrar a Estrutura
        </Interruptor>
      </>,
    );
    const [a, b] = Array.from(m.div.querySelectorAll<HTMLInputElement>("input"));
    expect(a.getAttribute("role")).toBe("switch");
    expect(a.checked).toBe(true);
    expect(b.checked).toBe(false);
    // o nome vem do texto da linha, porque a caixa está dentro do <label>
    expect(a.closest("label")?.textContent).toBe("Numerar as páginas");
  });

  it("a linha inteira liga e desliga: o clique no nome também", async () => {
    const f = vi.fn();
    await m.desenhar(
      <Interruptor ligado={false} aoMudar={f}>
        Numerar as páginas
      </Interruptor>,
    );
    await m.clicar(m.div.querySelector(".ap-interruptor__nome")!);
    expect(f).toHaveBeenCalledWith(true);
  });

  it("o clique na própria caixa (o Espaço faz o mesmo no navegador) desliga o que está ligado", async () => {
    const f = vi.fn();
    await m.desenhar(
      <Interruptor ligado aoMudar={f}>
        Numerar as páginas
      </Interruptor>,
    );
    await m.clicar(entrada());
    expect(f).toHaveBeenCalledWith(false);
  });

  it("recebe o foco do teclado (Tab) e, sem poder mexer, não liga nem desliga", async () => {
    const f = vi.fn();
    await m.desenhar(
      <>
        <Interruptor ligado={false} aoMudar={f}>
          Um
        </Interruptor>
        <Interruptor ligado={false} aoMudar={f} disabled>
          Dois
        </Interruptor>
      </>,
    );
    const [um, dois] = Array.from(m.div.querySelectorAll<HTMLInputElement>("input"));
    expect(um.tabIndex).toBe(0);
    um.focus();
    expect(document.activeElement).toBe(um);
    await m.clicar(dois);
    expect(f).not.toHaveBeenCalled();
    expect(dois.closest("label")?.hasAttribute("data-desabilitado")).toBe(true);
  });
});
