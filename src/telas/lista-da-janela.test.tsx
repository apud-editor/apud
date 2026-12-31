// @vitest-environment jsdom
// Revisão de 31/12/2026, D14: nas Configurações, com uma lista aberta pelo mouse, o teclado continuava no botão do assunto: o Esc
// fechava a janela inteira, e a seta trocava de seção.

import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CampoComLista } from "../pecas/Campo";
import { Janela } from "../pecas/Janela";
import { montagem } from "../pecas/montar-no-teste";
import ListaDaJanela from "./ListaDaJanela";

const itens = ["Autor e data", "Numérico"].map((r) => ({ tipo: "item" as const, id: r, rotulo: r, aoEscolher: () => {} }));
const lista = () => document.querySelector(".ap-menu");
/** A tecla vai para quem tem o foco, como no teclado. */
const teclar = (key: string) => act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
const apertarOMouse = (alvo: Element) => act(async () => void alvo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })));

function DeEscrever() {
  const [aberta, setAberta] = useState(false);
  return <CampoComLista rotulo="Como citar" value="Autor e data" onChange={() => {}} aberta={aberta} aoAlternar={setAberta} lista={() => <div className="ap-menu" />} />;
}

describe("uma lista aberta pelo mouse dentro de uma janela", () => {
  const m = montagem();
  async function naJanela(campo: React.ReactNode) {
    const fechar = vi.fn();
    await m.desenhar(
      <Janela titulo="Configurações" aoFechar={fechar}>
        <button type="button" id="assunto">
          Referências
        </button>
        {campo}
      </Janela>,
    );
    document.getElementById("assunto")!.focus();
    return { fechar, campo: document.querySelector<HTMLElement>("[role=combobox]")! };
  }

  it("o Esc fecha só a lista; o seguinte, a janela", async () => {
    const { fechar, campo } = await naJanela(<ListaDaJanela id="c" rotulo="Como citar" valor="Autor e data" itens={itens} />);
    await apertarOMouse(campo);
    expect(lista()).not.toBeNull();
    await teclar("Escape");
    expect(lista()).toBeNull();
    expect(fechar).not.toHaveBeenCalled();
    await teclar("Escape");
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it("a seta para baixo anda na lista", async () => {
    const { campo } = await naJanela(<ListaDaJanela id="c" rotulo="Como citar" valor="Autor e data" itens={itens} />);
    await apertarOMouse(campo);
    await teclar("ArrowDown");
    expect((document.activeElement as HTMLElement).dataset.item).toBe("Autor e data");
  });

  it("aberta pela setinha, vale o mesmo", async () => {
    const { fechar, campo } = await naJanela(<DeEscrever />);
    const setinha = document.querySelector<HTMLElement>("[aria-label='Abrir a lista']")!;
    setinha.focus();
    await m.clicar(setinha);
    expect(document.activeElement).toBe(campo);
    await teclar("Escape");
    expect(lista()).toBeNull();
    expect(fechar).not.toHaveBeenCalled();
  });
});
