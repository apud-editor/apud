// A janela "Editar citação" cabia mal na tela: com a lista de obras aberta, o OK ficava abaixo da borda (R6i, M-26).
// Desde a R6i ela é a peça Janela: a folha nunca passa da altura da tela, só o miolo rola, e as ações ficam no pé, fora
// do que rola. Este teste garante que a janela de citar continua na peça (e não volta ao casco antigo).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(join(import.meta.dirname, "JanelaDeCitacao.tsx"), "utf8");
const css = readFileSync(join(import.meta.dirname, "..", "estilo", "pecas-janela.css"), "utf8");
const regra = (seletor: string) => new RegExp(`(?:^|\\n)${seletor.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";

describe("a janela de citar cabe na tela", () => {
  it("é a peça Janela, com as ações no rodapé da peça", () => {
    expect(fonte).toMatch(/import \{ Janela \} from "\.\.\/pecas\/Janela"/);
    expect(fonte).toMatch(/<Janela\b/);
    expect(fonte).toMatch(/\bacoes=\{/);
    expect(fonte).not.toMatch(/janela-citacao|janela-fundo|janela-acoes/);
  });
  it("a folha da peça não passa da tela e só o miolo rola", () => {
    expect(css).toMatch(/max-height:\s*100%/);
    expect(regra(".ap-janela__miolo")).toMatch(/overflow-y:\s*auto/);
  });
});
