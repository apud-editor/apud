// O pedido à internet (rede.ts): o caminho escolhido sozinho (o Rust no programa, o fetch no navegador),
// os mesmos erros nos dois e o cancelar.

import { afterEach, describe, expect, it, vi } from "vitest";

const invocar = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invocar(...args) }));

import { lerPagina, pedirJson, rodandoComORust, transporteDoRust, type RespostaCrua, type Transporte } from "./rede";

const sinal = () => new AbortController().signal;
const com = (status: number, corpo = "{}", tipo = "application/json") => (async () => new Response(corpo, { status, headers: { "content-type": tipo } })) as unknown as typeof fetch;
const doRust = (r: RespostaCrua): Transporte => async () => r;
const noPrograma = () => {
  (globalThis as { window?: unknown }).window = { __TAURI_INTERNALS__: {} };
};

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  invocar.mockReset();
  vi.useRealTimers();
});

describe("o caminho do pedido", () => {
  it("no navegador usa o fetch; no programa, o comando ler_pagina do Rust", async () => {
    expect(rodandoComORust()).toBe(false);
    const buscar = vi.fn(com(200, '{"a":1}'));
    expect(await pedirJson("https://x", sinal(), { buscar })).toEqual({ ok: true, json: { a: 1 } });
    expect(buscar).toHaveBeenCalledTimes(1);

    noPrograma();
    expect(rodandoComORust()).toBe(true);
    invocar.mockResolvedValue({ status: 200, tipo: "application/json", enderecoFinal: "https://x", texto: '{"b":2}' });
    expect(await pedirJson("https://x", sinal())).toEqual({ ok: true, json: { b: 2 } });
    expect(invocar).toHaveBeenCalledWith("ler_pagina", { endereco: "https://x", aceitar: "application/json" });
  });

  it("no programa, todos os pedidos de pedirJson passam pelo Rust (a BrasilAPI, a Open Library e o Crossref)", async () => {
    noPrograma();
    invocar.mockResolvedValue({ status: 200, tipo: "application/json", enderecoFinal: "x", texto: "{}" });
    for (const e of ["https://api.crossref.org/works/10.1/x", "https://brasilapi.com.br/api/isbn/v1/9788535914849", "https://openlibrary.org/api/books?bibkeys=ISBN:1"]) {
      await pedirJson(e, sinal());
    }
    expect(invocar.mock.calls.map((c) => (c[1] as { endereco: string }).endereco)).toHaveLength(3);
  });

  it("o Rust pede HTML para a página", async () => {
    noPrograma();
    invocar.mockResolvedValue({ status: 200, tipo: "text/html", enderecoFinal: "https://site/final", texto: "<html>" });
    expect(await lerPagina("https://site/a", sinal())).toEqual({ ok: true, status: 200, tipo: "text/html", endereco: "https://site/final", texto: "<html>" });
    expect((invocar.mock.calls[0][1] as { aceitar: string }).aceitar).toContain("text/html");
  });

  it("os códigos de erro do Rust viram os erros da tela; um código desconhecido é “sem-internet”", async () => {
    for (const [codigo, erro] of [["rede-local", "rede-local"], ["demorou", "demorou"], ["grande-demais", "grande-demais"], ["redirecionamentos", "redirecionamentos"], ["invalido", "invalido"], ["sem-internet", "sem-internet"], ["algo-novo", "sem-internet"]] as const) {
      invocar.mockRejectedValue(codigo);
      expect(await transporteDoRust("https://x", "text/html", sinal())).toEqual({ ok: false, erro });
    }
  });
});

describe("os mesmos erros de sempre, pelos dois caminhos", () => {
  const caminhos: Array<[string, (c: RespostaCrua) => { transporte: Transporte }]> = [["Rust", (c) => ({ transporte: doRust(c) })]];
  for (const [nome, fazer] of caminhos) {
    it(`${nome}: 404 e 400 são “nao-existe”; 503, “servico”; JSON torto, “fora-do-esperado”`, async () => {
      const resp = (status: number, texto = "{}"): RespostaCrua => ({ ok: true, status, tipo: "application/json", endereco: "x", texto });
      expect(await pedirJson("https://x", sinal(), fazer(resp(404)))).toEqual({ ok: false, erro: "nao-existe" });
      expect(await pedirJson("https://x", sinal(), fazer(resp(400)))).toEqual({ ok: false, erro: "nao-existe" });
      expect(await pedirJson("https://x", sinal(), fazer(resp(503)))).toEqual({ ok: false, erro: "servico" });
      expect(await pedirJson("https://x", sinal(), fazer(resp(200, "<html>")))).toEqual({ ok: false, erro: "fora-do-esperado" });
    });
  }

  it("fetch: 404 é “nao-existe”, 503 é “servico”, e a falta de rede é “sem-internet”", async () => {
    expect(await pedirJson("https://x", sinal(), { buscar: com(404) })).toEqual({ ok: false, erro: "nao-existe" });
    expect(await pedirJson("https://x", sinal(), { buscar: com(503) })).toEqual({ ok: false, erro: "servico" });
    const semRede = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(await pedirJson("https://x", sinal(), { buscar: semRede })).toEqual({ ok: false, erro: "sem-internet" });
  });

  it("um erro que o Rust devolve para um serviço de endereço fixo vira “fora-do-esperado” ou “servico”", async () => {
    expect(await pedirJson("https://x", sinal(), { transporte: doRust({ ok: false, erro: "rede-local" }) })).toEqual({ ok: false, erro: "fora-do-esperado" });
    expect(await pedirJson("https://x", sinal(), { transporte: doRust({ ok: false, erro: "demorou" }) })).toEqual({ ok: false, erro: "demorou" });
  });
});

describe("lerPagina", () => {
  const html = (status: number): RespostaCrua => ({ ok: true, status, tipo: "text/html", endereco: "https://x", texto: "<p>" });
  it("404 e 410 são “nao-existe”; 401 e 403, “bloqueada”; 500, “servico”", async () => {
    expect(await lerPagina("https://x", sinal(), { transporte: doRust(html(404)) })).toEqual({ ok: false, erro: "nao-existe" });
    expect(await lerPagina("https://x", sinal(), { transporte: doRust(html(410)) })).toEqual({ ok: false, erro: "nao-existe" });
    expect(await lerPagina("https://x", sinal(), { transporte: doRust(html(401)) })).toEqual({ ok: false, erro: "bloqueada" });
    expect(await lerPagina("https://x", sinal(), { transporte: doRust(html(403)) })).toEqual({ ok: false, erro: "bloqueada" });
    expect(await lerPagina("https://x", sinal(), { transporte: doRust(html(500)) })).toEqual({ ok: false, erro: "servico" });
    expect((await lerPagina("https://x", sinal(), { transporte: doRust(html(200)) })).ok).toBe(true);
  });
  it("os erros do transporte passam como estão", async () => {
    for (const erro of ["rede-local", "grande-demais", "invalido", "redirecionamentos", "sem-internet"] as const) {
      expect(await lerPagina("https://x", sinal(), { transporte: doRust({ ok: false, erro }) })).toEqual({ ok: false, erro });
    }
  });
});

describe("o limite de tempo e o cancelar", () => {
  const parado: Transporte = () => new Promise(() => {});

  it("o pedido que não responde vira “demorou” no limite", async () => {
    vi.useFakeTimers();
    const p = pedirJson("https://x", sinal(), { transporte: parado, limiteMs: 1000 });
    await vi.advanceTimersByTimeAsync(1001);
    expect(await p).toEqual({ ok: false, erro: "demorou" });
  });

  it("cancelar no meio do pedido responde “cancelada” na hora, também pelo Rust (que não se interrompe de fora)", async () => {
    noPrograma();
    invocar.mockReturnValue(new Promise(() => {}));
    const controle = new AbortController();
    const p = lerPagina("https://x", controle.signal);
    controle.abort();
    expect(await p).toEqual({ ok: false, erro: "cancelada" });
  });

  it("um pedido já cancelado nem sai", async () => {
    const controle = new AbortController();
    controle.abort();
    const transporte = vi.fn(parado);
    expect(await pedirJson("https://x", controle.signal, { transporte })).toEqual({ ok: false, erro: "cancelada" });
    expect(transporte).not.toHaveBeenCalled();
  });

  it("o sinal do transporte é cancelado junto, para o fetch parar", async () => {
    let visto: AbortSignal | undefined;
    const transporte: Transporte = (_e, _a, s) => {
      visto = s;
      return new Promise(() => {});
    };
    const controle = new AbortController();
    const p = pedirJson("https://x", controle.signal, { transporte });
    await Promise.resolve();
    controle.abort();
    await p;
    expect(visto?.aborted).toBe(true);
  });
});
