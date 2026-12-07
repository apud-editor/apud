// A referência da obra no editor (5f-3b): a entrada nos menus e as contas da janelinha.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { buscarBlocos } from "./blocos";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ControleDaObraNoBloco, ListasNoTexto } from "./listas-no-texto";
import { blocoDoNo } from "../telas/ReferenciaDaObraNoTexto";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const doc = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) }).doc;

describe("a barra / e o bloco da referência da obra", () => {
  it("acha pelo nome e por palavras do trabalho de leitura, e pede a janelinha da obra", () => {
    for (const q of ["referencia da obra", "resenha", "fichamento", "ficha de leitura"]) {
      expect(buscarBlocos(q).map((b) => b.id)).toContain("referencia-da-obra");
    }
    expect(buscarBlocos("resenha").find((b) => b.id === "referencia-da-obra")!.pedir).toBe("referencia-da-obra");
  });

  it("o bloco vai e volta do editor com a obra, a marca e o texto à mão", () => {
    const aMao = { texto: [{ texto: "SILVA, A. Livro." }], automatica: "SILVA, A. Livro. 2020." };
    const blocos: Bloco[] = [{ tipo: "referenciaDaObra", obra: "silva", naLista: true, aMao } as Bloco];
    const d = doc(blocos);
    const no = d.child(0);
    expect(blocoDoNo(no.attrs)).toEqual({ obra: "silva", naLista: true, aMao });
    expect(blocosDoEditor(d.toJSON())).toEqual(blocos);
  });

  it("sem marca nem texto à mão, só a obra", () => {
    const d = doc([{ tipo: "referenciaDaObra", obra: "silva" } as Bloco]);
    expect(blocoDoNo(d.child(0).attrs)).toEqual({ obra: "silva" });
  });
});

describe("os controles da janelinha do bloco", () => {
  it("abre com o modo e a posição, sobe a chave a cada abertura e fecha", () => {
    const c = new ControleDaObraNoBloco();
    let avisos = 0;
    c.ouvir(() => avisos++);
    expect(c.ler().aberta).toBe(false);
    c.abrir("inserir", 5, { x: 1, y: 2, acima: 0 });
    expect(c.ler()).toMatchObject({ aberta: true, modo: "inserir", pos: 5, chave: 1 });
    c.fechar();
    expect(c.ler().aberta).toBe(false);
    c.abrir("bloco", 9, { x: 1, y: 2, acima: 0 });
    expect(c.ler()).toMatchObject({ modo: "bloco", pos: 9, chave: 2 });
    expect(avisos).toBe(3);
  });

  it("os blocos da obra se registram e saem da lista quando o bloco some", () => {
    const l = new ListasNoTexto(() => Promise.resolve(null));
    const vista = { dom: {} as HTMLElement, ler: () => null };
    const sair = l.registrarObra(vista);
    expect(l.blocosDaObra()).toEqual([vista]);
    sair();
    expect(l.blocosDaObra()).toEqual([]);
  });
});

describe("as listas sem bloco de lista, quando o Apud monta as notas (14e)", () => {
  const comCitacao = doc([{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "silva" }] } }] }]);
  const semCitacao = doc([{ tipo: "paragrafo", trechos: [{ texto: "só texto" }] }]);
  const rodar = async (d: typeof comCitacao, montaNotas: boolean) => {
    let pedidos = 0;
    const l = new ListasNoTexto(async () => {
      pedidos++;
      return null;
    }, () => montaNotas);
    l.ligar({ state: { doc: d } });
    l.recalcular();
    await Promise.resolve();
    return pedidos;
  };

  it("com notas do Apud e citações, o processador é chamado mesmo sem bloco: o editor mostra a nota completa", async () => {
    expect(await rodar(comCitacao, true)).toBe(1);
  });

  it("sem notas do Apud, ou sem citação, nada a montar sem o bloco (como era)", async () => {
    expect(await rodar(comCitacao, false)).toBe(0);
    expect(await rodar(semCitacao, true)).toBe(0);
  });
});
