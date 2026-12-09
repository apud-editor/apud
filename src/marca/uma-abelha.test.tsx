// @vitest-environment jsdom
// Uma abelha em movimento por vez (17b): se a Prévia atualiza durante a
// exportação do PDF, só a da exportação se mexe; a outra espera por baixo e
// volta quando a exportação sai.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ATRASO_DA_ESPERA, esquecerAsEsperas, entrarNaVista, PRIORIDADE_DA_EXPORTACAO, quemSeMexe, sairDaVista, useEspera } from "./espera";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("quem se mexe", () => {
  beforeEach(esquecerAsEsperas);
  afterEach(esquecerAsEsperas);

  it("a de maior prioridade; no empate, a que apareceu primeiro; sem nenhuma, ninguém", () => {
    const a = Symbol("a");
    const b = Symbol("b");
    const exportacao = Symbol("exportacao");
    expect(quemSeMexe()).toBeUndefined();
    entrarNaVista(a);
    entrarNaVista(b);
    expect(quemSeMexe()).toBe(a);
    entrarNaVista(exportacao, PRIORIDADE_DA_EXPORTACAO);
    expect(quemSeMexe()).toBe(exportacao);
    sairDaVista(exportacao);
    expect(quemSeMexe()).toBe(a);
    sairDaVista(a);
    expect(quemSeMexe()).toBe(b);
  });
});

describe("a Prévia e a exportação ao mesmo tempo", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    vi.useFakeTimers();
    esquecerAsEsperas();
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    vi.useRealTimers();
    esquecerAsEsperas();
  });

  /** As duas esperas de verdade: a da Prévia (comum) e a da exportação (com a prioridade dela). */
  function Telas({ atualizando, exportando }: { atualizando: boolean; exportando: boolean }) {
    const previa = useEspera(atualizando);
    const exportacao = useEspera(exportando, PRIORIDADE_DA_EXPORTACAO);
    return (
      <div>
        {previa.visivel && <i className="abelha-da-previa" />}
        {exportacao.visivel && <i className="abelha-da-exportacao" />}
      </div>
    );
  }
  const abelhas = () => Array.from(div.querySelectorAll("i")).map((i) => i.className);
  const desenhar = (atualizando: boolean, exportando: boolean) => act(async () => raiz.render(<Telas atualizando={atualizando} exportando={exportando} />));
  const passar = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));

  it("a Prévia sozinha mostra a abelha dela depois do atraso", async () => {
    await desenhar(true, false);
    expect(abelhas()).toEqual([]);
    await passar(ATRASO_DA_ESPERA + 10);
    expect(abelhas()).toEqual(["abelha-da-previa"]);
  });

  it("a Prévia atualiza durante a exportação: só a da exportação se mexe; saindo a exportação, a da Prévia volta", async () => {
    await desenhar(true, false);
    await passar(ATRASO_DA_ESPERA + 10);
    expect(abelhas()).toEqual(["abelha-da-previa"]);

    await desenhar(true, true);
    await passar(ATRASO_DA_ESPERA + 10);
    // Nunca as duas ao mesmo tempo.
    expect(abelhas()).toEqual(["abelha-da-exportacao"]);

    await desenhar(true, false);
    await passar(10_000);
    expect(abelhas()).toEqual(["abelha-da-previa"]);
  });

  it("a Prévia que acaba enquanto não era a sua vez não deixa a espera presa", async () => {
    await desenhar(true, true);
    await passar(ATRASO_DA_ESPERA + 10);
    await desenhar(false, true);
    await passar(10_000);
    expect(abelhas()).toEqual(["abelha-da-exportacao"]);
    await desenhar(false, false);
    await passar(10_000);
    expect(abelhas()).toEqual([]);
  });
});
