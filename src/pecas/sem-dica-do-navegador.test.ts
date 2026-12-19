// Nenhuma tela usa a dica do navegador (R6n-2): o atributo `title` mostra o cartão do Windows, e não o cartão do Apud.
// Quem explica usa `data-dica="a frase"` (a peça `DicasDoApp`, em `src/pecas/DicaDoMouse.tsx`). Se uma tela precisar mesmo
// do `title`, ela entra em PERMITIDOS, com o arquivo e o motivo.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(__dirname, "..");
/** Onde `title` não é a dica de tela: o texto de apoio das imagens do Word, o `title` do CSL e do Markdown, o `#set document(title:)` do Typst e as respostas de serviços (Crossref, ISBN). */
const FORA_DA_TELA = [/^word\//, /^markdown\//, /^conversor\//, /^citacoes\//, /^trazer\//, /^forma\//, /^referencias\//, /^modelos\//, /^arquivos\/exemplos\//, /^pdf\//];
/** O que fica com `title`, e por quê. Vazia de propósito. */
const PERMITIDOS: { arquivo: string; motivo: string }[] = [];

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
  });
}

const DA_TELA = arquivos(RAIZ)
  .map((c) => c.slice(RAIZ.length + 1).split("\\").join("/"))
  .filter((a) => /\.(tsx?|jsx?)$/.test(a) && !/\.test\.tsx?$/.test(a) && !FORA_DA_TELA.some((r) => r.test(a)) && !PERMITIDOS.some((p) => p.arquivo === a));

describe("a dica do navegador", () => {
  it("nenhum arquivo de tela põe `title` em elemento nem em peça (JSX)", () => {
    const achados = DA_TELA.filter((a) => /(^|[\s"'`{(])title=/.test(readFileSync(join(RAIZ, a), "utf8")));
    expect(achados).toEqual([]);
  });

  it("nenhum código do editor ou das telas escreve `title` no DOM (elemento.title, setAttribute, atributos do ProseMirror)", () => {
    const achados = DA_TELA.filter((a) => {
      const t = readFileSync(join(RAIZ, a), "utf8");
      return /\.title\s*=[^=]/.test(t) || /setAttribute\(\s*["']title["']/.test(t) || (/^(editor|telas)\//.test(a) && /[{,]\s*title\s*:/.test(t));
    });
    expect(achados).toEqual([]);
  });

  it("o que fica de fora tem motivo", () => {
    for (const p of PERMITIDOS) expect(p.motivo.trim().length).toBeGreaterThan(10);
  });
});
