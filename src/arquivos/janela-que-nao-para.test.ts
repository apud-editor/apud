// A janela que não para (R0c-12, B-D19): os comandos do Rust rodam longe do fio da janela, e o texto do trabalho
// atravessa até o Rust em bytes, como o PDF já ia, e não como JSON de novo (o que sobrou de B-M3 na R0c-4).

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

const invocar = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invocar(...args) }));

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  invocar.mockReset();
  vi.resetModules();
});

/** O lib.rs do programa, sem os testes. */
const programa = () => readFileSync(new URL("../../src-tauri/src/lib.rs", import.meta.url), "utf8").split("#[cfg(test)]")[0];

/** Cada comando do Rust: o nome e a linha que o declara. */
function comandos(texto: string): Array<{ nome: string; linha: string }> {
  const saida: Array<{ nome: string; linha: string }> = [];
  const re = /#\[tauri::command[^\]]*\]\s*\n\s*([^\n]*\bfn\s+(\w+)[^\n]*)/g;
  for (const m of texto.matchAll(re)) saida.push({ nome: m[2], linha: m[1] });
  return saida;
}

/** O programa no modo do Tauri, com o `invoke` de mentira. */
async function noPrograma() {
  (globalThis as { window?: unknown }).window = { __TAURI_INTERNALS__: {} };
  return import("./armazenamento");
}

describe("os comandos do Rust longe do fio da janela (B-D19)", () => {
  it("todo comando é async: um comando sem async roda no fio da janela, que fica parada enquanto ele grava", () => {
    const lista = comandos(programa());
    expect(lista.length).toBeGreaterThan(30);
    expect(lista.filter((c) => !/^async fn /.test(c.linha)).map((c) => c.nome)).toEqual([]);
  });

  it("os comandos de arquivo mandam o trabalho para fora da fila assíncrona (spawn_blocking), na mesma fila de antes", () => {
    const texto = programa();
    // O que lê e grava não segura um fio da fila assíncrona: vai para os fios feitos para esperar.
    expect(texto).toMatch(/spawn_blocking/);
    for (const nome of ["listar_trabalhos", "ler_trabalho", "salvar_trabalho", "criar_trabalho", "renomear_trabalho", "mover_trabalho", "ler_biblioteca", "salvar_biblioteca", "apagar_trabalho"]) {
      const corpo = texto.split(new RegExp(`async fn ${nome}\\b`))[1]?.split(/\n\}\n/)[0];
      expect(corpo, nome).toBeDefined();
      expect(corpo, nome).toMatch(/no_fundo\(/);
    }
  });
});

describe("o texto do trabalho atravessa em bytes (o que a R0c-4 deixou de B-M3)", () => {
  it("salvar manda os bytes do texto, com o nome do arquivo no cabeçalho, e não o texto dentro de um JSON", async () => {
    invocar.mockResolvedValue(null);
    const { armazenamento } = await noPrograma();
    await armazenamento.salvar("Estágio/Relato de estágio.apud", "{ \"nome\": \"Relato — ç\" }\n");
    const [comando, corpo, opcoes] = invocar.mock.lastCall!;
    expect(comando).toBe("salvar_trabalho");
    expect(corpo).toBeInstanceOf(Uint8Array);
    expect(new TextDecoder().decode(corpo as Uint8Array)).toBe("{ \"nome\": \"Relato — ç\" }\n");
    expect(opcoes).toEqual({ headers: { arquivo: encodeURIComponent("Estágio/Relato de estágio.apud") } });
  });

  it("ler recebe os bytes do arquivo e os devolve como texto", async () => {
    invocar.mockResolvedValue(new TextEncoder().encode("{ \"nome\": \"Relato — ç\" }").buffer);
    const { armazenamento } = await noPrograma();
    expect(await armazenamento.ler("Relato.apud")).toBe("{ \"nome\": \"Relato — ç\" }");
    expect(invocar).toHaveBeenLastCalledWith("ler_trabalho", { arquivo: "Relato.apud", abrindo: false });
  });

  it("\"Salvar uma cópia em…\" (R8b) manda o .apud inteiro em bytes, com o nome sugerido no cabeçalho, e devolve onde ficou", async () => {
    invocar.mockResolvedValue("C:\\Users\\ana\\Desktop\\Relato.apud");
    const { armazenamento } = await noPrograma();
    expect(await armazenamento.salvarCopiaEm!("Relato de estágio.apud", "{ \"nome\": \"ç\" }")).toBe("C:\\Users\\ana\\Desktop\\Relato.apud");
    const [comando, corpo, opcoes] = invocar.mock.lastCall!;
    expect(comando).toBe("salvar_copia_do_trabalho");
    expect(new TextDecoder().decode(corpo as Uint8Array)).toBe("{ \"nome\": \"ç\" }");
    expect(opcoes).toEqual({ headers: { nome: encodeURIComponent("Relato de estágio.apud") } });
    // O lado do Rust confere o texto e põe a extensão (gravar_copia_do_trabalho, com teste em src-tauri/arquivos).
    expect(programa().split(/fn salvar_copia_do_trabalho\b/)[1].split(/\n\}\n/)[0]).toMatch(/gravar_copia_do_trabalho\(/);
  });

  it("o erro do Rust ao salvar chega em português, como antes", async () => {
    invocar.mockRejectedValue("não consegui salvar Relato.apud: o disco está cheio");
    const { armazenamento } = await noPrograma();
    await expect(armazenamento.salvar("Relato.apud", "x")).rejects.toThrow("não consegui salvar Relato.apud: o disco está cheio");
  });

  it("o Rust lê o texto do corpo, confere que é UTF-8 e não o aceita sem o nome do arquivo", () => {
    const corpoDe = (fn: string) => programa().split(new RegExp(`fn ${fn}\\b`))[1].split(/\n\}\n/)[0];
    const corpo = corpoDe("salvar_trabalho");
    expect(corpo).toMatch(/texto_e_arquivo\(/);
    expect(corpo).toMatch(/salvar_bytes/);
    const ajudante = corpoDe("texto_e_arquivo");
    expect(ajudante).toMatch(/InvokeBody::Raw/);
    expect(ajudante).toMatch(/"arquivo"/);
  });
});
