// O worker do Typst solta da memória as montagens antigas (R17c): sem isso, uma tarde de escrita com a Prévia aberta
// enchia a memória do programa. O Typst aqui é de mentira: o teste conta quando o worker manda limpar.

import { afterEach, beforeEach, expect, it, vi } from "vitest";

const chamadas: string[] = [];
let falha = false;

vi.mock("@myriaddreamin/typst.ts", () => ({
  createTypstCompiler: () => ({
    init: async () => undefined,
    mapShadow: () => undefined,
    addSource: () => undefined,
    compile: async () => {
      chamadas.push("montar");
      return falha ? { diagnostics: ["erro"] } : { result: new Uint8Array([1]) };
    },
    evictCache: async (n: number) => {
      chamadas.push(`limpar ${n > 0}`);
    },
  }),
  createTypstRenderer: () => ({ init: async () => undefined }),
  initOptions: { disableDefaultFontAssets: () => undefined },
  loadFonts: () => undefined,
}));
vi.mock("./padrao-do-pdf", () => ({ pdfNoPadrao: () => ({}) }));

const respostas: string[] = [];
const alvo = { postMessage: (r: { tipo: string }) => respostas.push(r.tipo), onmessage: null as null | ((e: { data: unknown }) => Promise<void>) };

beforeEach(() => {
  chamadas.length = respostas.length = 0;
  vi.stubGlobal("self", alvo);
});
afterEach(() => vi.unstubAllGlobals());

it("depois de cada montagem, com ou sem erro, o worker manda o Typst soltar o que envelheceu", async () => {
  await import("./motor.worker");
  const pedir = (data: unknown) => alvo.onmessage!({ data });
  await pedir({ tipo: "iniciar", fontes: [] });
  expect(chamadas).toEqual([]);
  await pedir({ tipo: "pdf", id: 1, typst: "", arquivos: [] });
  falha = true;
  await pedir({ tipo: "pdf", id: 2, typst: "", arquivos: [] });
  expect(chamadas).toEqual(["montar", "limpar true", "montar", "limpar true"]);
  expect(respostas).toEqual(["pronto", "pdf", "erro"]);
});
