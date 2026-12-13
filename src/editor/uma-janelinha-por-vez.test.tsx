// @vitest-environment jsdom
// Abrir uma janelinha fecha a outra que estiver aberta (R0d-4, item 26 do roteiro): a pessoa clicou numa citação (abriu a
// janelinha dela) e apertou Alt+F: as duas ficaram abertas, uma sobre a outra, e foi preciso Esc duas vezes.

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { previaDaCitacao } from "../citacoes/todas";
import type { Referencia } from "../documento/modelo";
import JanelinhaDaCitacao from "./JanelinhaDaCitacao";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const refs: Referencia[] = [{ id: "pavan", tipo: "livro", autores: [{ sobrenome: "Pavan", prenomes: "Leonel" }], titulo: "Obra", data: { ano: 2025 } }];

function Outra({ aoFechar }: { aoFechar: () => void }) {
  useUmaJanelinhaPorVez(aoFechar);
  return <div id="outra" />;
}

describe("uma janelinha por vez", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const citacao = (aoFechar: () => void) => {
    const perfil = carregarNorma("abnt.txt").perfil;
    return (
      <JanelinhaDaCitacao
        estado={{ aberta: true, chave: 1, pos: 1, citacao: { tipo: "parenteses", obras: [{ referencia: "pavan" }] }, posicao: { x: 10, y: 10, acima: 0 } }}
        referencias={refs}
        previa={(c) => previaDaCitacao([], refs, perfil, c)}
        aoAplicar={() => {}}
        aoAbrirJanela={() => {}}
        aoRemover={() => {}}
        aoFechar={aoFechar}
      />
    );
  };

  it("a janelinha da citação fecha quando outra janelinha abre", async () => {
    const fechou = vi.fn();
    let abrir: () => void = () => {};
    const Tela = () => {
      const [outra, setOutra] = useState(false);
      abrir = () => setOutra(true);
      return (
        <>
          {citacao(fechou)}
          {outra && <Outra aoFechar={() => {}} />}
        </>
      );
    };
    await act(async () => raiz.render(<Tela />));
    expect(fechou).not.toHaveBeenCalled();
    await act(async () => abrir());
    expect(fechou).toHaveBeenCalledTimes(1);
  });

  it("quem abriu não se fecha, e a outra, que já estava aberta, fecha", async () => {
    const primeira = vi.fn();
    const segunda = vi.fn();
    let abrir: () => void = () => {};
    const Tela = () => {
      const [dois, setDois] = useState(false);
      abrir = () => setDois(true);
      return (
        <>
          <Outra aoFechar={primeira} />
          {dois && <Outra aoFechar={segunda} />}
        </>
      );
    };
    await act(async () => raiz.render(<Tela />));
    await act(async () => abrir());
    expect(primeira).toHaveBeenCalledTimes(1);
    expect(segunda).not.toHaveBeenCalled();
  });
});
