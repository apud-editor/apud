// A fonte da figura ou tabela ligada a uma obra (5e-5), sem navegador.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { acrescentarFonte, citacaoDaFonte } from "./fonte-da-ilustracao";
import { figuraNova, tabelaNova } from "./ilustracoes";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const estado = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
const blocosDe = (e: EditorState) => blocosDoEditor(e.doc.toJSON());
const aplicar = (e: EditorState, pos: number, nova: Parameters<typeof acrescentarFonte>[2]) => {
  const tr = acrescentarFonte(e, pos, nova);
  if (!tr) throw new Error("não acrescentou");
  return e.apply(tr);
};

const silva = citacaoDaFonte("silva2019", "15");

describe("a citação da fonte", () => {
  it("entra no texto (narrativa), com a página se a pessoa a escreveu", () => {
    expect(silva).toEqual({ tipo: "narrativa", obra: { referencia: "silva2019", localizador: { tipo: "pagina", valor: "15" } } });
    expect(citacaoDaFonte("silva2019", "  ")).toEqual({ tipo: "narrativa", obra: { referencia: "silva2019" } });
  });
});

describe("acrescentar a obra à fonte da figura", () => {
  it("a linha vazia ganha só a citação", () => {
    const e = aplicar(estado([figuraNova("img1")]), 0, { citacao: silva, adaptado: false });
    expect((blocosDe(e)[0] as { fonte: unknown }).fonte).toEqual([{ citacao: silva }]);
  });

  it("com \"Adaptado de\", o texto vem antes da citação", () => {
    const e = aplicar(estado([figuraNova("img1")]), 0, { citacao: silva, adaptado: true });
    expect((blocosDe(e)[0] as { fonte: unknown }).fonte).toEqual([{ texto: "Adaptado de " }, { citacao: silva }]);
  });

  it("a linha que já tem texto recebe a obra depois de um ponto e vírgula", () => {
    const base = { ...figuraNova("img1"), fonte: [{ texto: "Registro do serviço (2026)" }] } as Bloco;
    const e = aplicar(estado([base]), 0, { citacao: silva, adaptado: true });
    expect((blocosDe(e)[0] as { fonte: unknown }).fonte).toEqual([{ texto: "Registro do serviço (2026); Adaptado de " }, { citacao: silva }]);
  });

  it("depois de um ponto e vírgula ou de um espaço, não repete o separador", () => {
    const comPontoEVirgula = { ...figuraNova("img1"), fonte: [{ texto: "IBGE;" }] } as Bloco;
    expect((blocosDe(aplicar(estado([comPontoEVirgula]), 0, { citacao: silva, adaptado: false }))[0] as { fonte: unknown }).fonte).toEqual([{ texto: "IBGE; " }, { citacao: silva }]);
    const comEspaco = { ...figuraNova("img1"), fonte: [{ texto: "IBGE " }] } as Bloco;
    expect((blocosDe(aplicar(estado([comEspaco]), 0, { citacao: silva, adaptado: false }))[0] as { fonte: unknown }).fonte).toEqual([{ texto: "IBGE " }, { citacao: silva }]);
  });

  it("uma figura marcada \"elaborado pelo próprio autor\" deixa de estar", () => {
    const propria = { ...figuraNova("img1"), fontePropria: true } as Bloco;
    const e = aplicar(estado([propria]), 0, { citacao: silva, adaptado: false });
    expect((blocosDe(e)[0] as { fontePropria?: true }).fontePropria).toBeUndefined();
  });

  it("o cursor vai para depois da citação, na linha da fonte", () => {
    const e = aplicar(estado([figuraNova("img1")]), 0, { citacao: silva, adaptado: true });
    expect(e.selection.$from.parent.type.name).toBe("fonteDaIlustracao");
    expect(e.selection.$from.parentOffset).toBe(e.selection.$from.parent.content.size);
  });

  it("a tabela também, e a figura que não é a primeira", () => {
    const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Antes." }] }, tabelaNova(2, 2)];
    const e0 = estado(blocos);
    let pos = 0;
    e0.doc.forEach((no, desvio) => {
      if (no.type.name === "tabela") pos = desvio;
    });
    const e = aplicar(e0, pos, { citacao: silva, adaptado: true });
    expect((blocosDe(e)[1] as { fonte: unknown }).fonte).toEqual([{ texto: "Adaptado de " }, { citacao: silva }]);
  });

  it("onde não há figura nem tabela, não faz nada", () => {
    expect(acrescentarFonte(estado([{ tipo: "paragrafo", trechos: [{ texto: "Texto." }] }]), 0, { citacao: silva, adaptado: false })).toBeNull();
  });
});
