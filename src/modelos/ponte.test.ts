// A regra "colunas" da Página, lida pelo editor (3n-4b): o "Ocupar as duas colunas" da figura e da tabela só aparece com duas.

import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { modeloAPartirDe } from "./arquivo-de-modelo";
import { mudarNoModelo } from "./editar";
import { porCimaDe } from "./herdar";
import { textoEmDuasColunas } from "./ponte";

describe("o texto em duas colunas, lido pelo editor (3n-4b)", () => {
  const abnt = carregarModelo("abnt.txt");

  it("um modelo com uma coluna não oferece; ligado a duas, oferece", () => {
    expect(textoEmDuasColunas(abnt)).toBe(false);
    const revista = modeloAPartirDe(abnt, "Revista X", { codigo: "m-1a2b3c4d", data: "07/12/2026" });
    const r = mudarNoModelo(abnt, revista, "pagina", [["colunas", "duas"]]);
    if (!r.ok) throw new Error(r.erro);
    expect(textoEmDuasColunas(porCimaDe(abnt, r.modelo))).toBe(true);
  });
});
