// A janela "Editar citação" cabia mal na tela: com a lista de obras aberta, o OK ficava abaixo da borda (R6i, M-26).
// Agora ela nunca passa de 90% da altura, só o miolo rola, e as ações ficam coladas no pé.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(import.meta.dirname, "..", "estilo", "janela-da-citacao.css"), "utf8");
const regra = (seletor: string) => new RegExp(`${seletor.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";

describe("a janela de citar cabe na tela", () => {
  it("tem altura máxima e rola por dentro", () => {
    const r = regra(".janela-citacao");
    expect(r).toMatch(/max-height:\s*90vh/);
    expect(r).toMatch(/overflow-y:\s*auto/);
  });
  it("as ações ficam coladas no pé", () => {
    expect(regra(".janela-acoes")).toMatch(/position:\s*sticky/);
    expect(regra(".janela-acoes")).toMatch(/bottom:\s*0/);
  });
});
