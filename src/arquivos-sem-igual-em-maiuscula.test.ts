// O Windows não diferencia maiúscula de minúscula no nome de arquivo: dois arquivos de `src` que só diferem nisso
// (`localizar.ts` e `Localizar.tsx`, na R6d) quebram a montagem do instalador (TS1149), mesmo passando aqui no Linux.

import { readdirSync } from "node:fs";
import { join, parse } from "node:path";
import { describe, expect, it } from "vitest";

function arquivos(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = join(pasta, e.name);
    return e.isDirectory() ? arquivos(caminho) : [caminho];
  });
}

describe("os nomes de arquivo de src", () => {
  it("nenhum par difere só na caixa da letra, nem pelo nome sem a extensão (localizar.ts × Localizar.tsx)", () => {
    const porNome = new Map<string, Set<string>>();
    for (const a of arquivos("src")) {
      if (!/\.tsx?$/.test(a)) continue;
      const { dir, name } = parse(a);
      const chave = join(dir, name).toLowerCase();
      porNome.set(chave, (porNome.get(chave) ?? new Set()).add(join(dir, name)));
    }
    // `x.ts` e `x.tsx` (o mesmo nome) é comum; o que quebra é o mesmo nome escrito com letras diferentes.
    const repetidos = [...porNome.values()].filter((v) => v.size > 1).map((v) => [...v]);
    expect(repetidos).toEqual([]);
  });
});
