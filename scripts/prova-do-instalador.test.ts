// No PowerShell, maiúscula e minúscula são a mesma variável: na primeira rodada da prova do instalador (R12a), o
// caminho "$antigo" apagou o endereço "$ANTIGO" antes do download. Este teste barra duas grafias do mesmo nome.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("a prova do instalador", () => {
  it("não tem duas variáveis que só diferem na maiúscula", () => {
    const roteiro = readFileSync(join(__dirname, "prova-do-instalador.ps1"), "utf8");
    const grafias = new Map<string, Set<string>>();
    for (const [, nome] of roteiro.matchAll(/\$(?:script:)?([A-Za-z_]\w*)/g)) {
      const chave = nome.toLowerCase();
      grafias.set(chave, (grafias.get(chave) ?? new Set()).add(nome));
    }
    expect([...grafias.values()].filter((g) => g.size > 1).map((g) => [...g])).toEqual([]);
  });
});
