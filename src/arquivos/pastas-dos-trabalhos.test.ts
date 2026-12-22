// Parte 4b-2: as pastas dos trabalhos na prévia do navegador (no programa, o
// lado de dentro, src-tauri/arquivos, tem os testes dele). Pastas de um nível
// só; a dos modelos nunca é uma pasta de trabalhos; nada passa por cima de outro
// arquivo nem se perde ao mexer nas pastas.

import { beforeEach, describe, expect, it } from "vitest";
import { arquivoNaPasta, armazenamentoDoNavegador, modelosDoNavegador, partesDoArquivo } from "./armazenamento";

class Memoria {
  private dados = new Map<string, string>();
  getItem = (k: string) => this.dados.get(k) ?? null;
  setItem = (k: string, v: string) => void this.dados.set(k, v);
  removeItem = (k: string) => void this.dados.delete(k);
  keys = () => [...this.dados.keys()];
}

describe("as pastas dos trabalhos na prévia do navegador (4b-2)", () => {
  beforeEach(() => {
    const m = new Memoria();
    (globalThis as { localStorage?: unknown }).localStorage = new Proxy(m, { ownKeys: () => m.keys(), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
  });

  it("a cópia de um trabalho convertido guarda o texto do arquivo, uma vez, e fica fora da lista (R0c-4)", async () => {
    const a = armazenamentoDoNavegador();
    const criado = await a.criar("Relato", "o texto da versão 40");
    expect(await a.guardarCopia(criado, 40)).toBe("Relato (versão 40).apud");
    // A cópia é o texto do arquivo, e não o registro da prévia (com a data junto).
    expect(localStorage.getItem("apud:copia-de-seguranca:Relato (versão 40).apud")).toBe("o texto da versão 40");
    await a.salvar(criado, "o texto da versão de hoje");
    await a.guardarCopia(criado, 40);
    expect(localStorage.getItem("apud:copia-de-seguranca:Relato (versão 40).apud")).toBe("o texto da versão 40");
    expect((await a.listar()).map((l) => l.arquivo)).toEqual(["Relato.apud"]);
    await expect(a.guardarCopia("Sumiu.apud", 40)).rejects.toThrow();
  });

  it("separa e junta o nome da pasta e o do arquivo", () => {
    expect(partesDoArquivo("Faculdade/Relato.apud")).toEqual({ pasta: "Faculdade", nome: "Relato.apud" });
    expect(partesDoArquivo("Relato.apud")).toEqual({ pasta: null, nome: "Relato.apud" });
    expect(arquivoNaPasta("Faculdade", "Relato.apud")).toBe("Faculdade/Relato.apud");
    expect(arquivoNaPasta(null, "Relato.apud")).toBe("Relato.apud");
  });

  it("cria pastas sem repetir nome, aceita as vazias e recusa o nome da pasta dos modelos", async () => {
    const a = armazenamentoDoNavegador();
    expect(await a.criarPasta("Faculdade")).toBe("Faculdade");
    expect(await a.criarPasta("faculdade")).toBe("faculdade (2)");
    expect(await a.criarPasta("a/b: c")).toBe("a b c");
    expect(await a.criarPasta("???")).toBe("Pasta sem nome");
    await expect(a.criarPasta("Modelos")).rejects.toThrow("pasta dos modelos");
    await expect(a.criarPasta("Arquivos do Apud")).rejects.toThrow("arquivos do programa");
    await expect(a.criarPasta("modelos")).rejects.toThrow("pasta dos modelos");
    expect(await a.pastas()).toEqual(["a b c", "Faculdade", "faculdade (2)", "Pasta sem nome"]);
  });

  it("cria, lê, salva e lista trabalhos dentro de uma pasta, e renomear mantém a pasta", async () => {
    const a = armazenamentoDoNavegador();
    await a.criarPasta("Revistas");
    expect(await a.criar("Artigo", "um", "Revistas")).toBe("Revistas/Artigo.apud");
    expect(await a.criar("Artigo", "dois", "Revistas")).toBe("Revistas/Artigo (2).apud");
    expect(await a.criar("Artigo", "fora")).toBe("Artigo.apud");
    await a.salvar("Revistas/Artigo.apud", "um!");
    expect(await a.ler("Revistas/Artigo.apud")).toBe("um!");
    expect((await a.listar()).map((x) => x.arquivo).sort()).toEqual(["Artigo.apud", "Revistas/Artigo (2).apud", "Revistas/Artigo.apud"]);
    expect(await a.renomear("Revistas/Artigo.apud", "Resumo")).toBe("Revistas/Resumo.apud");
    expect(await a.ler("Revistas/Resumo.apud")).toBe("um!");
    await expect(a.ler("Revistas/Artigo.apud")).rejects.toThrow("não está mais");
    await expect(a.criar("X", "x", "Nada")).rejects.toThrow("não existe");
  });

  it("move para uma pasta e de volta, sem passar por cima de um trabalho de mesmo nome", async () => {
    const a = armazenamentoDoNavegador();
    await a.criarPasta("Revistas");
    const dentro = await a.criar("Artigo", "dentro", "Revistas");
    const fora = await a.criar("Artigo", "fora");
    expect(await a.mover(fora, "Revistas")).toBe("Revistas/Artigo (2).apud");
    expect(await a.ler(dentro)).toBe("dentro");
    expect(await a.ler("Revistas/Artigo (2).apud")).toBe("fora");
    await expect(a.ler(fora)).rejects.toThrow();
    expect(await a.mover("Revistas/Artigo (2).apud", null)).toBe("Artigo (2).apud");
    expect(await a.mover("Artigo (2).apud", null)).toBe("Artigo (2).apud");
    await expect(a.mover("Artigo (2).apud", "Nada")).rejects.toThrow("não existe");
    await expect(a.mover("Sumiu.apud", "Revistas")).rejects.toThrow("não está mais");
    expect(await a.ler("Artigo (2).apud")).toBe("fora");
  });

  it("renomear a pasta leva os trabalhos junto; só apaga pasta vazia", async () => {
    const a = armazenamentoDoNavegador();
    await a.criarPasta("Rascunhos");
    await a.criar("Ideia", "x", "Rascunhos");
    expect(await a.renomearPasta("Rascunhos", "Ideias")).toBe("Ideias");
    expect(await a.ler("Ideias/Ideia.apud")).toBe("x");
    expect(await a.pastas()).toEqual(["Ideias"]);
    await expect(a.renomearPasta("Ideias", "Modelos")).rejects.toThrow("pasta dos modelos");
    await expect(a.renomearPasta("Ideias", "arquivos do apud")).rejects.toThrow("arquivos do programa");
    await expect(a.renomearPasta("Nada", "X")).rejects.toThrow("não está mais");
    await expect(a.apagarPasta("Ideias")).rejects.toThrow("ainda tem arquivos");
    expect(await a.ler("Ideias/Ideia.apud")).toBe("x");
    await a.mover("Ideias/Ideia.apud", null);
    await a.apagarPasta("Ideias");
    expect(await a.pastas()).toEqual([]);
    await expect(a.apagarPasta("Ideias")).rejects.toThrow("não está mais");
  });

  it("a pasta dos modelos não tem pastas e os dois não se misturam", async () => {
    const m = modelosDoNavegador();
    const a = armazenamentoDoNavegador();
    await expect(m.criar("X", "x")).resolves.toBe("X.apudmodelo");
    expect((await a.listar()).length).toBe(0);
    await a.criarPasta("Pasta");
    await a.criar("T", "t", "Pasta");
    expect((await m.listar()).map((x) => x.arquivo)).toEqual(["X.apudmodelo"]);
  });
});
