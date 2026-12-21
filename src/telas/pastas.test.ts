// Parte 4b-2: a conta das pastas dos trabalhos (sem tela).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PASTA_DO_APUD,
  contagemDasPastas,
  destinosDoTrabalho,
  lembrarPasta,
  nomeLimpoDaPasta,
  pastaLembrada,
  problemaDoNomeDaPasta,
  quantosTrabalhos,
  trabalhosDaPasta,
} from "./pastas";

const linhas = [
  { arquivo: "Solto.apud" },
  { arquivo: "Faculdade/Relato.apud" },
  { arquivo: "Faculdade/Artigo.apud" },
  { arquivo: "Revistas/Texto.apud" },
];

describe("as pastas dos trabalhos (4b-2)", () => {
  it("separa os trabalhos soltos dos de cada pasta", () => {
    expect(trabalhosDaPasta(linhas, null).map((l) => l.arquivo)).toEqual(["Solto.apud"]);
    expect(trabalhosDaPasta(linhas, "Faculdade").map((l) => l.arquivo)).toEqual(["Faculdade/Relato.apud", "Faculdade/Artigo.apud"]);
    expect(trabalhosDaPasta(linhas, "Nada")).toEqual([]);
  });

  it("conta os trabalhos de cada pasta, as vazias também", () => {
    expect(contagemDasPastas(linhas, ["Faculdade", "Revistas", "Rascunhos"])).toEqual([
      { pasta: "Faculdade", quantos: 2 },
      { pasta: "Revistas", quantos: 1 },
      { pasta: "Rascunhos", quantos: 0 },
    ]);
    expect(quantosTrabalhos(0)).toBe("Nenhum trabalho");
    expect(quantosTrabalhos(1)).toBe("1 trabalho");
    expect(quantosTrabalhos(3)).toBe("3 trabalhos");
  });

  it("explica o que impede o nome de uma pasta", () => {
    const pastas = ["Faculdade", "Revistas"];
    expect(problemaDoNomeDaPasta("Rascunhos", pastas)).toBeUndefined();
    expect(problemaDoNomeDaPasta("   ", pastas)).toContain("Escreva um nome");
    expect(problemaDoNomeDaPasta("a/b", pastas)).toContain("não pode ter");
    expect(problemaDoNomeDaPasta("Que?", pastas)).toContain("não pode ter");
    expect(problemaDoNomeDaPasta(".escondida", pastas)).toContain("ponto");
    expect(problemaDoNomeDaPasta("Fim.", pastas)).toContain("ponto");
    expect(problemaDoNomeDaPasta("Modelos", pastas)).toContain("pasta dos modelos");
    expect(problemaDoNomeDaPasta("  modelos ", pastas)).toContain("pasta dos modelos");
    // R3g-3: a subpasta do Apud (a biblioteca, os modelos, as cópias de segurança) também reserva o nome dela.
    expect(problemaDoNomeDaPasta("Arquivos do Apud", pastas)).toContain("pasta do programa");
    expect(problemaDoNomeDaPasta(" arquivos  do apud ", pastas)).toContain("pasta do programa");
    expect(problemaDoNomeDaPasta("Arquivos do Apud 2025", pastas)).toBeUndefined();
    expect(problemaDoNomeDaPasta("faculdade", pastas)).toContain("Já existe");
    // Renomear: o mesmo nome (ou só as maiúsculas) não é repetição.
    expect(problemaDoNomeDaPasta("Faculdade", pastas, "Faculdade")).toBeUndefined();
    expect(problemaDoNomeDaPasta("FACULDADE", pastas, "Faculdade")).toBeUndefined();
    expect(problemaDoNomeDaPasta("Revistas", pastas, "Faculdade")).toContain("Já existe");
    expect(nomeLimpoDaPasta("  Minha   pasta ")).toBe("Minha pasta");
  });

  it("diz para onde um trabalho pode ir", () => {
    const pastas = ["Faculdade", "Revistas"];
    expect(destinosDoTrabalho("Solto.apud", pastas).map((d) => d.pasta)).toEqual(["Faculdade", "Revistas"]);
    expect(destinosDoTrabalho("Faculdade/Relato.apud", pastas)).toEqual([
      { pasta: null, rotulo: "Nenhuma pasta (lista geral)" },
      { pasta: "Revistas", rotulo: "Revistas" },
    ]);
    expect(destinosDoTrabalho("Solto.apud", [])).toEqual([]);
  });

  it("lembra a pasta aberta enquanto o Apud está aberto", () => {
    lembrarPasta("Faculdade");
    expect(pastaLembrada()).toBe("Faculdade");
    lembrarPasta(null);
    expect(pastaLembrada()).toBeNull();
  });
});

describe("a pasta do Apud (R3g-3)", () => {
  it("a interface reserva o mesmo nome que o programa usa para a subpasta do Apud", () => {
    const rust = readFileSync(new URL("../../src-tauri/arquivos/src/lugares.rs", import.meta.url), "utf8");
    expect(rust).toContain(`pub const PASTA_DO_APUD: &str = "${PASTA_DO_APUD}";`);
    const navegador = readFileSync(new URL("../arquivos/armazenamento.ts", import.meta.url), "utf8");
    expect(navegador).toContain(`const PASTA_DO_APUD = "${PASTA_DO_APUD}";`);
  });
});
