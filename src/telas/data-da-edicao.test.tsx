// @vitest-environment jsdom
// R9a, W9: abrir um trabalho de versão antiga convertia e salvava o arquivo com a data de hoje, e a lista passava a mostrar
// "hoje" na "Última edição", com o trabalho subindo na ordem, sem a pessoa ter mexido em nada. Agora a data só muda depois de
// um gesto da pessoa na tela; o que o Apud grava sozinho ao abrir leva a data de antes.

import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DataDaEdicao, GESTOS_DA_PESSOA, useDataDaEdicao } from "./data-da-edicao";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ANTES = "2026-10-01T10:00:00.000Z";
const AGORA = new Date("2026-12-20T12:00:00.000Z");

describe("a data da última edição (R9a, W9)", () => {
  it("o que muda sozinho ao abrir (antes de qualquer gesto) não muda a data", () => {
    const d = new DataDaEdicao(ANTES);
    d.mudou(AGORA);
    d.mudou(AGORA);
    expect(d.atual).toBe(ANTES);
  });

  it("depois de um gesto da pessoa, a mudança leva a data de agora", () => {
    const d = new DataDaEdicao(ANTES);
    d.mexeu();
    expect(d.atual).toBe(ANTES);
    d.mudou(AGORA);
    expect(d.atual).toBe(AGORA.toISOString());
  });

  describe("na tela", () => {
    let raiz: Root;
    let div: HTMLDivElement;
    let data: DataDaEdicao | null = null;
    function Tela({ arquivo }: { arquivo: string }) {
      data = useDataDaEdicao(arquivo, ANTES);
      return null;
    }
    beforeEach(() => {
      div = document.createElement("div");
      document.body.appendChild(div);
      raiz = createRoot(div);
    });
    afterEach(() => {
      act(() => raiz.unmount());
      div.remove();
    });

    it.each(GESTOS_DA_PESSOA)("o gesto “%s” na tela conta como a pessoa mexendo", async (gesto) => {
      await act(async () => raiz.render(<Tela arquivo="Antigo.apud" />));
      data!.mudou(AGORA);
      expect(data!.atual).toBe(ANTES);
      document.body.dispatchEvent(new Event(gesto, { bubbles: true }));
      data!.mudou(AGORA);
      expect(data!.atual).toBe(AGORA.toISOString());
    });

    it("cada trabalho aberto começa sem gesto", async () => {
      await act(async () => raiz.render(<Tela arquivo="Um.apud" />));
      document.body.dispatchEvent(new Event("keydown", { bubbles: true }));
      await act(async () => raiz.render(<Tela arquivo="Outro.apud" />));
      data!.mudou(AGORA);
      expect(data!.atual).toBe(ANTES);
    });
  });

  it("a tela do trabalho grava a data dela, e o que entra sozinho ao abrir não a muda", () => {
    const tela = readFileSync("src/telas/TelaDoTrabalho.tsx", "utf8");
    expect(tela).toContain("modificadoEm: dataDaEdicao.atual,");
    expect(tela).not.toMatch(/modificadoEm: new Date\(\)/);
    // O modelo de agora (e a obra juntada) que entram sozinhos ao abrir gravam sem passar pela data.
    expect(tela).toMatch(/if \(atualizadoAoAbrir\) salvamento\.houveMudanca\(\);/);
    // O texto que muda passa pela data (a primeira mudança do editor, ao abrir, vem antes de qualquer gesto).
    expect(tela).toMatch(/aoMudar=\{\(\) => \{\s*mudouPelaPessoa\(\);/);
  });
});
