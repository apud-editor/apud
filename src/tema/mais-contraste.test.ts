import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAVE_DO_CONTRASTE, gravarMaisContraste, lerMaisContraste, type ArmazemDoContraste } from "./mais-contraste";

function armazem(inicial: Record<string, string> = {}): ArmazemDoContraste & { dados: Record<string, string> } {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k) => (k in dados ? dados[k] : null),
    setItem: (k, v) => {
      dados[k] = v;
    },
  };
}

describe("“Mais contraste” (R25)", () => {
  it("nasce desligado, e fica só neste computador, numa chave própria", () => {
    expect(lerMaisContraste(armazem())).toBe(false);
    expect(lerMaisContraste(armazem({ [CHAVE_DO_CONTRASTE]: "roxo" }))).toBe(false);
    const a = armazem();
    expect(gravarMaisContraste(true, a)).toBe(true);
    expect(lerMaisContraste(a)).toBe(true);
    gravarMaisContraste(false, a);
    expect(lerMaisContraste(a)).toBe(false);
  });

  it("se o computador recusar guardar, não quebra", () => {
    const recusa: ArmazemDoContraste = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    };
    expect(gravarMaisContraste(true, recusa)).toBe(false);
    expect(lerMaisContraste(recusa)).toBe(false);
  });

  it("vai para a página antes da primeira tela, como o tema, nas duas janelas", () => {
    const principal = readFileSync("src/main.tsx", "utf-8");
    expect(principal.indexOf("aplicarContrasteInicial();")).toBeGreaterThan(-1);
    expect(principal.indexOf("aplicarContrasteInicial();")).toBeLessThan(principal.indexOf("raiz.render("));
    for (const arquivo of ["src/main.tsx", "src/anotar-lendo.tsx"]) expect(readFileSync(arquivo, "utf-8"), arquivo).toContain('import "./tema/mais-contraste.css";');
  });

  it("os seletores pegam só o <html>: as folhas brancas guardam as cores do claro comum", () => {
    const css = readFileSync("src/tema/mais-contraste.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    const comVariaveis = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /(^|;)\s*--/.test(m[2])).map((m) => m[1].trim());
    expect(comVariaveis).toEqual([':root[data-contraste="mais"]:not([data-tema="escuro"])', ':root[data-contraste="mais"][data-tema="escuro"]']);
  });

  it("com o fundo do texto também em “Contraste”, o texto é o do programa: nenhuma regra do fundo se aplica", () => {
    const css = readFileSync("src/estilo/texto-na-tela.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    const seletores = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => !/(^|;)\s*--(papel|cinza|contraste)-|^\s*--na-tela-/.test(m[2])).flatMap((m) => m[1].split(",\nhtml")).filter((s) => /html\[data-fundo(="contraste")?\][\s:]/.test(s));
    expect(seletores.length).toBeGreaterThanOrEqual(8);
    for (const s of seletores) expect(s, s).toContain(':not(:where([data-contraste="mais"][data-fundo="contraste"]))');
  });
});
