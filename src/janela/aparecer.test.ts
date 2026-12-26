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

  it("já nasce com a cor do fundo do tema do Windows, a mesma das telas (R23: um clarão branco no escuro)", () => {
    const tema = readFileSync(join(import.meta.dirname, "..", "tema", "tema.css"), "utf8");
    const fundos = [...tema.matchAll(/^  --fundo: #([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2});/gm)].map((m) => m.slice(1).map((c) => parseInt(c, 16)));
    expect(fundos).toHaveLength(2);
    const doPrograma = ["FUNDO_CLARO", "FUNDO_ESCURO"].map((n) => new RegExp(`const ${n}: Color = Color\\((\\d+), (\\d+), (\\d+), 255\\)`).exec(ler("src/aparecer.rs"))?.slice(1).map(Number));
    expect(doPrograma).toEqual(fundos);
  });
});
