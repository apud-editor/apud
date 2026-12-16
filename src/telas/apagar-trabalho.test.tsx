// Apagar um trabalho (R0c-12, percepção 11 do Francisco; regra 1 da reforma: tudo o que se cria se apaga). No
// Painel, pelo ⋯ do trabalho, com confirmação; no programa, o arquivo vai para a Lixeira do Windows (o Rust confere
// o nome e que o arquivo saiu: src-tauri/arquivos, `mandar_para_a_lixeira`).

import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { armazenamentoDoNavegador } from "../arquivos/armazenamento";
import { ListaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import { escreverArquivo, type Trabalho } from "../arquivos/formato";
import { documentoVazio } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { JanelaDeApagarTrabalho } from "./JanelasDasPastas";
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

describe("a janela de apagar um trabalho", () => {
  it("no programa, diz que o trabalho vai para a Lixeira do Windows, de onde volta", () => {
    const html = renderToStaticMarkup(<JanelaDeApagarTrabalho nome="Relato" naLixeira aoConfirmar={async () => {}} aoCancelar={() => {}} />);
    expect(html).toContain("Apagar o trabalho “Relato”?");
    expect(html).toContain("Lixeira do Windows");
    expect(html).toContain(">Cancelar</button>");
    expect(html).toContain(">Apagar</button>");
  });

  // R0d-4, item 104 do roteiro: com aspas retas no título, a janela misturava as curvas dela com as retas do nome.
  it("o nome com aspas retas sai com as curvas, as de dentro como aspas de dentro", () => {
    const html = renderToStaticMarkup(<JanelaDeApagarTrabalho nome={'Roteiro Claude: o "acolhimento" no SUS'} naLixeira aoConfirmar={async () => {}} aoCancelar={() => {}} />);
    expect(html).toContain("Apagar o trabalho “Roteiro Claude: o ‘acolhimento’ no SUS”?");
    expect(html).not.toContain('"acolhimento"');
  });

  it("na prévia no navegador, não promete a Lixeira", () => {
    const html = renderToStaticMarkup(<JanelaDeApagarTrabalho nome="Relato" naLixeira={false} aoConfirmar={async () => {}} aoCancelar={() => {}} />);
    expect(html).not.toContain("Lixeira");
    expect(html).toContain("não dá para desfazer");
  });

  it("o Painel oferece “Apagar…” no ⋯ de cada trabalho, também do que não abre", () => {
    const painel = readFileSync(new URL("./Painel.tsx", import.meta.url), "utf8");
    const itens = painel.split("const itensDoTrabalho")[1].split("];")[0];
    expect(itens).toMatch(/rotulo: "Apagar…"/);
    expect(painel).toMatch(/<JanelaDeApagarTrabalho[\s\S]*?naLixeira=\{rodandoNoPrograma\}/);
  });
});

describe("o menu ⋯ das últimas linhas", () => {
  it("abre inteiro: a tabela dos trabalhos não recorta o que passa da borda (o “Apagar…” ficava escondido)", () => {
    const css = lerOEstilo();
    const tabela = css.split(/\n\.tabela \{/)[1].split("}")[0];
    expect(tabela).not.toMatch(/overflow/);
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
