// @vitest-environment jsdom
// R6k-4: o Menu como painel de um campo da barra: o alcance, a frase, a fileira de valores com o "Outro" e o pé.
import { useState } from "react";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { Menu, paradasDoPainel, type ValorDaFileira } from "./Menu";
import { montagem } from "./montar-no-teste";

const painel = () => document.body.querySelector<HTMLElement>('.ap-menu[role="dialog"]');
const foco = () => document.activeElement as HTMLElement | null;
const teclar = (alvo: Element, key: string, shiftKey = false) =>
  act(async () => {
    alvo.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
  });

function Exemplo({ aoEscolher, aoFechar, aoIgualar }: { aoEscolher: (v: string) => void; aoFechar: () => void; aoIgualar: () => void }) {
  const [alcance, setAlcance] = useState("iguais");
  const [ligado, setLigado] = useState(false);
  const valores: ValorDaFileira[] = ["10", "11", "12", "13", "14"].map((v) => ({ id: v, rotulo: v, marcado: v === "12", ...(v === "12" ? { nota: "ABNT" } : {}), aoEscolher: () => aoEscolher(v) }));
  return (
    <Menu
      rotulo="Tamanho"
      itens={[]}
      ancora={{ left: 0, top: 0, right: 0, bottom: 0 }}
      aoFechar={aoFechar}
      alcance={{
        opcoes: [
          { valor: "este", rotulo: "Só este" },
          { valor: "iguais", rotulo: "Iguais" },
          { valor: "todo", rotulo: "Trabalho todo" },
        ],
        valor: alcance,
        aoMudar: setAlcance,
      }}
      frase={alcance === "todo" ? "Muda todo o texto" : "Muda 3 parágrafos"}
      fileira={{ rotulo: "Tamanho", valores, outro: { aoConfirmar: (t) => (Number(t) > 72 ? "O tamanho vai de 6 a 72 pt." : (aoEscolher(t), null)) } }}
      pe={alcance === "todo" ? { interruptor: { rotulo: "Citação longa acompanha o texto", ligado, aoMudar: setLigado }, acao: { rotulo: "Igualar Título 1", aoClicar: aoIgualar } } : undefined}
    />
  );
}

describe("o Menu de um campo da barra (painel)", () => {
  const m = montagem();

  async function abrir() {
    const fns = { aoEscolher: vi.fn(), aoFechar: vi.fn(), aoIgualar: vi.fn() };
    await m.desenhar(<Exemplo {...fns} />);
    return fns;
  }

  it("é um painel (dialog) com o nome; a frase é ouvida; o nome do modelo vai com o valor que ele pede", async () => {
    await abrir();
    expect(painel()?.getAttribute("aria-label")).toBe("Tamanho");
    expect(painel()!.querySelector('[role="status"]')?.textContent).toBe("Muda 3 parágrafos");
    const doze = painel()!.querySelector<HTMLElement>("[data-marcado][data-valor]")!;
    expect(doze.getAttribute("aria-pressed")).toBe("true");
    // R8a, linha 21: o nome lido é o texto da tela, na ordem dela (sem aria-label que o troque por "12, ABNT").
    expect(doze.hasAttribute("aria-label")).toBe(false);
    expect(doze.textContent).toBe("12 ABNT");
    // Abre com o foco no alcance escolhido.
    expect(foco()?.textContent).toBe("Iguais");
  });

  it("mudar o alcance muda a frase e não fecha; o pé aparece no Trabalho todo", async () => {
    const f = await abrir();
    expect(painel()!.querySelector("[data-pe]")).toBeNull();
    await m.clicar(Array.from(painel()!.querySelectorAll('[role="radio"]')).find((r) => r.textContent === "Trabalho todo")!);
    expect(f.aoFechar).not.toHaveBeenCalled();
    expect(painel()!.querySelector('[role="status"]')?.textContent).toBe("Muda todo o texto");
    expect(painel()!.querySelector('[data-pe] input[role="switch"]')).not.toBeNull();
  });

  it("o Tab anda pelo alcance, pelos valores, pelo interruptor e pela ação, e volta ao começo; as setas andam nos valores", async () => {
    await abrir();
    await m.clicar(Array.from(painel()!.querySelectorAll('[role="radio"]')).find((r) => r.textContent === "Trabalho todo")!);
    const paradas = paradasDoPainel(painel()!);
    expect(paradas.map((p) => p.textContent || p.getAttribute("role"))).toEqual(["Trabalho todo", "12 ABNT", "switch", "Igualar Título 1"]);
    paradas[0].focus();
    await teclar(foco()!, "Tab");
    expect(foco()?.textContent).toBe("12 ABNT");
    await teclar(foco()!, "ArrowDown");
    expect(foco()?.textContent).toBe("13");
    await teclar(foco()!, "Tab");
    expect(foco()?.getAttribute("role")).toBe("switch");
    await teclar(foco()!, "Tab");
    expect(foco()?.textContent).toBe("Igualar Título 1");
    await teclar(foco()!, "Tab");
    expect(foco()?.textContent).toBe("Trabalho todo");
    await teclar(foco()!, "Tab", true);
    expect(foco()?.textContent).toBe("Igualar Título 1");
  });

  it("o “Outro” vira campo; fora do limite, a frase curta fica no lugar da frase e nada muda; Enter aplica", async () => {
    const f = await abrir();
    await m.clicar(Array.from(painel()!.querySelectorAll("[data-valor]")).find((b) => b.textContent === "Outro…")!);
    const campo = painel()!.querySelector<HTMLInputElement>("[data-outro] input")!;
    expect(foco()).toBe(campo);
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(campo, "80");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await teclar(campo, "Enter");
    expect(painel()!.querySelector('[role="status"]')?.textContent).toBe("O tamanho vai de 6 a 72 pt.");
    expect(f.aoEscolher).not.toHaveBeenCalled();
    expect(campo.value).toBe("80");
    // Esc no campo volta ao botão, sem fechar o menu.
    await teclar(campo, "Escape");
    expect(f.aoFechar).not.toHaveBeenCalled();
    expect(painel()!.querySelector("[data-outro]")).toBeNull();
  });

  it("o interruptor e a ação valem e não fecham; o Esc fecha", async () => {
    const f = await abrir();
    await m.clicar(Array.from(painel()!.querySelectorAll('[role="radio"]')).find((r) => r.textContent === "Trabalho todo")!);
    const chave = painel()!.querySelector<HTMLInputElement>('[data-pe] input[role="switch"]')!;
    await m.clicar(chave);
    expect(chave.checked).toBe(true);
    await m.clicar(painel()!.querySelector("[data-acao]")!);
    expect(f.aoIgualar).toHaveBeenCalledTimes(1);
    expect(f.aoFechar).not.toHaveBeenCalled();
    await teclar(chave, "Escape");
    expect(f.aoFechar).toHaveBeenCalledTimes(1);
  });
});
