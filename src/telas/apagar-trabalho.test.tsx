// Apagar um trabalho (R0c-12, percepção 11 do Francisco; regra 1 da reforma: tudo o que se cria se apaga). No
// programa, o arquivo vai para a Lixeira do Windows (o Rust confere o nome e que o arquivo saiu: src-tauri/arquivos,
// `mandar_para_a_lixeira`). Desde a R6f (M-68), sem janela de confirmação: o aviso traz "Desfazer", e o arquivo espera o
// aviso sair antes de ir para a Lixeira (src/telas/trabalhos/apagar-depois.ts; o comportamento na tela, em
// src/telas/trabalhos/TelaTrabalhos.test.tsx).

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { armazenamentoDoNavegador } from "../arquivos/armazenamento";
import { ListaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import { escreverArquivo, type Trabalho } from "../arquivos/formato";
import { documentoVazio } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { lerOEstilo } from "../estilo/ler-o-estilo";

const invocar = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invocar(...args) }));

const trabalho: Trabalho = {
  nome: "Relato",
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: "2026-12-01T10:00:00.000Z",
  modificadoEm: "2026-12-01T10:00:00.000Z",
  documento: documentoVazio(),
};

describe("o menu ⋯ das últimas linhas", () => {
  it("abre inteiro: a lista dos trabalhos recorta os cantos, mas o menu ⋯ é uma peça que flutua num portal, por cima de tudo (o “Apagar…” ficava escondido)", () => {
    // R6f: a lista (.tt-lista) tem overflow: hidden para os cantos redondos; o menu ⋯ não mora dentro dela (peça Menu).
    expect(readFileSync("src/pecas/Menu.tsx", "utf-8")).toContain("createPortal");
    const css = lerOEstilo();
    const lista = css.split(/\n\.tt-lista \{/)[1].split("}")[0];
    expect(lista).toMatch(/overflow:\s*hidden/);
  });
});

describe("apagar sai da pasta e da lista", () => {
  beforeEach(() => {
    // A memória do navegador, como em src/arquivos/pastas-dos-trabalhos.test.ts.
    const m = new Map<string, string>();
    const memoria = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    vi.stubGlobal("localStorage", new Proxy(memoria, { ownKeys: () => [...m.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (globalThis as { window?: unknown }).window;
    invocar.mockReset();
    vi.resetModules();
  });

  it("na prévia, o trabalho sai, e a lista do Painel não o mostra mais", async () => {
    const arm = armazenamentoDoNavegador();
    const a = await arm.criar("Relato", escreverArquivo(trabalho));
    const b = await arm.criar("Outro", escreverArquivo({ ...trabalho, nome: "Outro" }));
    const lista = new ListaDosTrabalhos(arm);
    expect((await lista.linhas()).map((l) => l.arquivo).sort()).toEqual([b, a].sort());
    await arm.apagar(a);
    expect((await lista.linhas()).map((l) => l.arquivo)).toEqual([b]);
    await expect(arm.apagar(a)).rejects.toThrow("não está mais na pasta");
  });

  it("no programa, pede ao Rust que mande o arquivo para a Lixeira", async () => {
    (globalThis as { window?: unknown }).window = { __TAURI_INTERNALS__: {} };
    invocar.mockResolvedValue(null);
    const { armazenamento } = await import("../arquivos/armazenamento");
    await armazenamento.apagar("TCC/Relato.apud");
    expect(invocar).toHaveBeenLastCalledWith("apagar_trabalho", { arquivo: "TCC/Relato.apud" });
  });
});
