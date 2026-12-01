// Parte 4a-2: a pasta dos modelos da pessoa na prévia do navegador (no
// programa, quem cuida é o lado de dentro, src-tauri/arquivos, com os testes
// dele). Os trabalhos e os modelos ficam separados, e nada passa por cima de
// outro arquivo.

import { beforeEach, describe, expect, it } from "vitest";
import { armazenamentoDoNavegador, modelosDoNavegador } from "./armazenamento";

/** Uma memória do navegador de mentira, para os testes no Node. */
class Memoria {
  private dados = new Map<string, string>();
  getItem = (k: string) => this.dados.get(k) ?? null;
  setItem = (k: string, v: string) => void this.dados.set(k, v);
  removeItem = (k: string) => void this.dados.delete(k);
  keys = () => [...this.dados.keys()];
}

describe("a pasta dos modelos na prévia do navegador (4a-2)", () => {
  beforeEach(() => {
    const m = new Memoria();
    // Object.keys(localStorage) lista as chaves: um Proxy devolve as da memória.
    (globalThis as { localStorage?: unknown }).localStorage = new Proxy(m, { ownKeys: () => m.keys(), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
  });

  it("cria .apudmodelo, sem passar por cima de outro, e separado dos trabalhos", async () => {
    const modelos = modelosDoNavegador();
    const trabalhos = armazenamentoDoNavegador();
    expect(await modelos.criar("APA – Revista X", "m1")).toBe("APA – Revista X.apudmodelo");
    expect(await modelos.criar("APA – Revista X", "m2")).toBe("APA – Revista X (2).apudmodelo");
    expect(await modelos.criar("???", "m3")).toBe("Modelo sem nome.apudmodelo");
    expect(await trabalhos.criar("APA – Revista X", "t")).toBe("APA – Revista X.apud");
    expect((await modelos.listar()).map((a) => a.arquivo).sort()).toEqual(["APA – Revista X (2).apudmodelo", "APA – Revista X.apudmodelo", "Modelo sem nome.apudmodelo"]);
    expect((await trabalhos.listar()).map((a) => a.arquivo)).toEqual(["APA – Revista X.apud"]);
  });

  it("salva, lê e renomeia; salvar um modelo que sumiu avisa", async () => {
    const modelos = modelosDoNavegador();
    const a = await modelos.criar("Revista", "um");
    await modelos.salvar(a, "dois");
    expect(await modelos.ler(a)).toBe("dois");
    expect(await modelos.renomear(a, "Revista Y")).toBe("Revista Y.apudmodelo");
    expect(await modelos.ler("Revista Y.apudmodelo")).toBe("dois");
    await expect(modelos.salvar(a, "três")).rejects.toThrow("não está mais na pasta");
  });

  it("apaga só o modelo (4b-1); apagar o que sumiu avisa", async () => {
    const modelos = modelosDoNavegador();
    const trabalhos = armazenamentoDoNavegador();
    const a = await modelos.criar("Revista", "um");
    await trabalhos.criar("Revista", "t");
    await modelos.apagar(a);
    expect(await modelos.listar()).toEqual([]);
    expect((await trabalhos.listar()).map((x) => x.arquivo)).toEqual(["Revista.apud"]);
    await expect(modelos.apagar(a)).rejects.toThrow(/não está mais/);
  });
});
