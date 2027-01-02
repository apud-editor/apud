// O worker do Typst solta da memória as montagens antigas (R17c): sem isso, uma tarde de escrita com a Prévia aberta
// enchia a memória do programa. O Typst aqui é de mentira: o teste conta quando o worker manda limpar.

import { afterEach, beforeEach, expect, it, vi } from "vitest";

const chamadas: string[] = [];
let falha = false;
/** Cada código que o Typst recebeu, e onde ele diz que as figuras ficaram (R27o-4). */
const escritos: string[] = [];
let medir: (typst: string) => unknown = () => undefined;

vi.mock("@myriaddreamin/typst.ts", () => ({
  createTypstCompiler: () => ({
    init: async () => undefined,
    mapShadow: () => undefined,
    addSource: (_: string, texto: string) => void escritos.push(texto),
    runWithWorld: async (_: unknown, usar: (mundo: object) => unknown) => usar({ compile: async () => undefined, query: async () => [medir(escritos.at(-1)!)] }),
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

it("a figura que fica onde couber é medida, e o PDF sai com ela no lugar certo (R27o-4)", async () => {
  await import("./motor.worker");
  falha = false;
  escritos.length = 0;
  // A figura acima do título do capítulo dela: ela vai para o pé.
  medir = (t) => ({ figuras: [[[0, 1, 0], 1, 0.1, t.includes(`"a"`) ? 0.05 : 0.8]], capitulos: [[1, 1, 0.1, 0.2]], citadas: [] });
  await alvo.onmessage!({ data: { tipo: "pdf", id: 3, typst: `#let apud-lugares = "a"`, arquivos: [] } });
  expect(escritos.at(-1)).toBe(`#let apud-lugares = "p"`);
  expect(respostas).toEqual(["pdf"]);
});
