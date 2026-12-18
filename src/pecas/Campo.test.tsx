// @vitest-environment jsdom
import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CampoComLista, CampoDeTexto } from "./Campo";
import { montagem } from "./montar-no-teste";

describe("o CampoDeTexto", () => {
  const m = montagem();

  it("tem nome para o leitor de tela e mostra o valor", async () => {
    await m.desenhar(<CampoDeTexto rotulo="Título do trabalho" value="Estudo de caso" onChange={() => {}} />);
    const c = m.div.querySelector("input")!;
    expect(c.getAttribute("aria-label")).toBe("Título do trabalho");
    expect(c.value).toBe("Estudo de caso");
  });

  it("devolve o texto escrito, e não o evento", async () => {
    const aoMudar = vi.fn();
    function Pai() {
      const [v, setV] = useState("");
      return (
        <CampoDeTexto
          rotulo="Autor"
          value={v}
          onChange={(x) => {
            aoMudar(x);
            setV(x);
          }}
        />
      );
    }
    await m.desenhar(<Pai />);
    const c = m.div.querySelector("input")!;
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(c, "Ana");
      c.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(aoMudar).toHaveBeenCalledWith("Ana");
    expect(c.value).toBe("Ana");
  });

  it("o que falta fica marcado (data-falta) e o leitor de tela ouve que falta, sem texto à vista (o ponto vai no nome do campo)", async () => {
    await m.desenhar(<CampoDeTexto rotulo="Ano" value="" onChange={() => {}} falta />);
    const caixa = m.div.querySelector<HTMLElement>(".ap-campo")!;
    expect(caixa.hasAttribute("data-falta")).toBe(true);
    const id = m.div.querySelector("input")!.getAttribute("aria-describedby")!;
    const aviso = m.div.querySelector(`[id="${id}"]`)!;
    expect(aviso.textContent).toBe("Falta preencher");
    expect(aviso.className).toBe("ap-so-leitor"); // fora da vista
  });

  it("sem poder mexer: o campo fica desabilitado e a caixa se marca", async () => {
    await m.desenhar(<CampoDeTexto rotulo="Ano" value="2026" onChange={() => {}} disabled />);
    expect(m.div.querySelector("input")!.disabled).toBe(true);
    expect(m.div.querySelector(".ap-campo")!.hasAttribute("data-desabilitado")).toBe(true);
  });
});

describe("o CampoComLista", () => {
  const m = montagem();

  const desenhar = (extra: Partial<Parameters<typeof CampoComLista>[0]> = {}) => {
    const alternou = vi.fn();
    const confirmou = vi.fn();
    const mudou = vi.fn();
    return {
      alternou,
      confirmou,
      mudou,
      pronto: m.desenhar(
        <CampoComLista rotulo="Entrelinha" value="1,5" onChange={mudou} aoConfirmar={confirmou} aberta={false} aoAlternar={alternou} {...extra} />,
      ),
    };
  };

  it("é um campo com lista (combobox), fechado, que aponta a lista só quando ela abre", async () => {
    const t = desenhar();
    await t.pronto;
    const c = m.div.querySelector("input")!;
    expect(c.getAttribute("role")).toBe("combobox");
    expect(c.getAttribute("aria-expanded")).toBe("false");
    expect(c.getAttribute("aria-haspopup")).toBe("listbox");
    expect(c.getAttribute("aria-controls")).toBeNull();
  });

  it("Enter confirma o valor escrito", async () => {
    const t = desenhar({ value: "2" });
    await t.pronto;
    await m.tecla(m.div.querySelector("input")!, "Enter");
    expect(t.confirmou).toHaveBeenCalledWith("2");
  });

  it("a seta para baixo abre a lista, e a setinha abre com o mouse", async () => {
    const t = desenhar();
    await t.pronto;
    await m.tecla(m.div.querySelector("input")!, "ArrowDown");
    expect(t.alternou).toHaveBeenLastCalledWith(true);
    await m.clicar(m.div.querySelector("button")!);
    expect(t.alternou).toHaveBeenLastCalledWith(true);
  });

  it("aberta, desenha o lugar da lista (com o id que o campo aponta); Esc fecha só a lista e não deixa o Esc passar", async () => {
    const t = desenhar({ aberta: true, lista: (id) => <ul id={id} role="listbox" /> });
    await t.pronto;
    const c = m.div.querySelector("input")!;
    const lista = m.div.querySelector("[role=listbox]")!;
    expect(c.getAttribute("aria-expanded")).toBe("true");
    expect(c.getAttribute("aria-controls")).toBe(lista.id);
    const passou = vi.fn();
    document.body.addEventListener("keydown", passou);
    await m.tecla(c, "Escape");
    expect(t.alternou).toHaveBeenLastCalledWith(false);
    document.body.removeEventListener("keydown", passou);
    expect(passou).toHaveBeenCalledTimes(0); // o Esc ficou na lista: a peça de trás não fecha junto
  });

  it("a setinha tem nome, não entra no Tab (o teclado abre pela seta) e some do teclado se o campo está sem poder mexer", async () => {
    const t = desenhar({ disabled: true });
    await t.pronto;
    const seta = m.div.querySelector("button")!;
    expect(seta.getAttribute("aria-label")).toBe("Abrir a lista");
    expect(seta.tabIndex).toBe(-1);
    expect(seta.disabled).toBe(true);
  });

  it("sem caixa e o que falta são marcas do estilo", async () => {
    const t = desenhar({ semCaixa: true, falta: true });
    await t.pronto;
    const caixa = m.div.querySelector(".ap-campo")!;
    expect(caixa.hasAttribute("data-sem-caixa")).toBe(true);
    expect(caixa.hasAttribute("data-falta")).toBe(true);
  });
});
