// A janela só aparece pronta (R18b). O resto é do Windows: scripts/prova-do-instalador.ps1 abre o programa montado e mede.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { corLida } from "./aparecer";

const ler = (nome: string) => readFileSync(join(import.meta.dirname, "..", "..", "src-tauri", nome), "utf8");

describe("a janela ao abrir o programa", () => {
  it("lê a cor do fundo, e só uma cor lisa", () => {
    expect(corLida("rgb(28, 28, 28)")).toEqual([28, 28, 28]);
    expect(corLida("rgba(0, 0, 0, 0)")).toBeNull();
  });

  it("nasce escondida, e o programa a mostra sozinho se a tela não avisar", () => {
    expect(JSON.parse(ler("tauri.conf.json")).app.windows[0].visible).toBe(false);
    expect(ler("src/lib.rs")).toContain("aparecer::preparar(app);");
    expect(ler("src/aparecer.rs")).toContain("Duration::from_secs(2)");
  });
});
