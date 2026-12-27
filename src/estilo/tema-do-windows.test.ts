import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nomesDoIndice } from "./ler-o-estilo";

// O tema de contraste do Windows (R25). O vitest não desenha a tela: a conferência é no Chrome, com `forcedColors`. Aqui ficam
// as regras que um descuido quebraria sem ninguém ver.

const semComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const css = semComentarios(readFileSync("src/estilo/tema-do-windows.css", "utf-8"));

describe("o estilo do tema de contraste do Windows", () => {
  it("nenhum `::before` ou `::after` dentro de `:is()`, `:where()` ou `:not()`: o navegador o ignora, e o sinal some", () => {
    for (const nome of readdirSync("src/estilo").filter((n) => n.endsWith(".css"))) {
      const texto = semComentarios(readFileSync(`src/estilo/${nome}`, "utf-8"));
      // O que está dentro dos parênteses, um nível de parênteses por dentro.
      const dentro = [...texto.matchAll(/:(?:is|where|not)\(((?:[^()]|\([^()]*\))*)\)/g)].map((m) => m[1]);
      expect(dentro.filter((d) => d.includes("::")), nome).toEqual([]);
    }
  });

  it("vem no fim do índice e só vale com um tema de contraste ligado", () => {
    expect(nomesDoIndice().at(-1)).toBe("tema-do-windows.css");
    expect(css.trim().startsWith("@media (forced-colors: active) {")).toBe(true);
    // Só há este @media, e ele fecha no fim do arquivo.
    expect(css.match(/@media/g)).toHaveLength(1);
  });

  it("os traços de \"onde você está\" têm a cor do sistema", () => {
    for (const traco of [".tt-barra__traco", ".tt-lugar[data-marcado]::before", ".md-estrutura__item[data-marcado]::before", ".cfg-assunto[data-aberto]::after", ".em-item[data-marcado]::before", ".an-item[data-marcado]::before", ".ob-linha[data-aberta] > .ob-faixa::before"]) {
      const regra = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1].split(",").some((s) => s.trim() === traco));
      expect(regra?.[2], traco).toContain("background: Highlight");
    }
  });
});
