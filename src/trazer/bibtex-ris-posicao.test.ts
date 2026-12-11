// R0c-8 (A-D16 = B-S3): o caso que o TY do RIS diz (o vídeo) fica junto da obra dele, e não pela posição.
// Nenhum RIS de verdade faz uma obra falhar no `deCslJson` hoje; aqui, uma falha de mentira (a obra "Falha")
// mostra que a obra seguinte não herda o caso de outra.

import { describe, expect, it, vi } from "vitest";

vi.mock("./csl-json", async (original) => {
  const real = await original<typeof import("./csl-json")>();
  return {
    ...real,
    deCslJson: (item: unknown, opcoes: Parameters<typeof real.deCslJson>[1]) =>
      (item as { title?: string }).title === "Falha" ? { erro: "falha de prova" } : real.deCslJson(item, opcoes),
  };
});

const { lerRis } = await import("./bibtex-ris");

describe("o caso do RIS fica com a obra dele", () => {
  it("uma obra do meio que falha não passa o vídeo para a obra seguinte", () => {
    const ris = [
      "TY  - VIDEO\nTI  - Falha\nPY  - 2020\nER  - ",
      "TY  - MPCT\nTI  - Central do Brasil\nPY  - 1998\nER  - ",
      "TY  - VIDEO\nTI  - Como fazer um fichamento\nPY  - 2021\nER  - ",
    ].join("\n\n");
    const lido = lerRis(ris, { existentes: [] });
    if ("erro" in lido) throw new Error(lido.erro);
    expect(lido.erros).toEqual(["a obra 1: falha de prova"]);
    expect(lido.obras.map((o) => [o.referencia.titulo, o.referencia.subtipo])).toEqual([
      ["Central do Brasil", "filme"],
      ["Como fazer um fichamento", "vídeo"],
    ]);
  });
});
