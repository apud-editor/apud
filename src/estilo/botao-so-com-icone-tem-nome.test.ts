// R8a (linha 18): o texto de um botão que fica só com o ícone some só da vista. Com `display: none` ele sumia também do leitor
// de tela, e o `data-dica` (a dica do mouse) não é nome: "Importar…" e "Exportar…" da coluna Referências, a 1000 px, ficavam
// "button" sem nome. Este teste barra o `display: none` em qualquer regra que esconda o texto de um botão.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const arquivos = readdirSync(__dirname).filter((f) => f.endsWith(".css"));

/** As regras (seletor { corpo }) de um CSS, inclusive as de dentro de @media. */
function regras(css: string): Array<{ seletor: string; corpo: string }> {
  const sem = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return Array.from(sem.matchAll(/([^{}]+)\{([^{}]*)\}/g)).map((m) => ({ seletor: m[1].trim(), corpo: m[2] }));
}

describe("o texto de um botão que fica só com o ícone", () => {
  it("nenhuma regra o tira com display: none (o leitor de tela perderia o nome)", () => {
    const culpadas = arquivos.flatMap((arq) =>
      regras(readFileSync(join(__dirname, arq), "utf8"))
        .filter((r) => /\.ap-botao__texto\b/.test(r.seletor) && /display:\s*none/.test(r.corpo))
        .map((r) => `${arq}: ${r.seletor}`),
    );
    expect(culpadas).toEqual([]);
  });

  it.each([
    ["obras.css", '.ob-g-acoes > .ap-botao[data-variante="quieto"] .ap-botao__texto'],
    ["citar.css", ".obras-da-gaveta__selecionar .ap-botao[aria-pressed] .ap-botao__texto"],
  ])("%s: %s some só da vista", (arq, seletor) => {
    const r = regras(readFileSync(join(__dirname, arq), "utf8")).find((x) => x.seletor === seletor);
    expect(r, "a regra continua lá").toBeDefined();
    expect(r!.corpo).toMatch(/clip-path:\s*inset\(50%\)/);
    expect(r!.corpo).toMatch(/position:\s*absolute/);
  });
});
