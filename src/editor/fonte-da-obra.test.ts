// O miolo da janelinha "Fonte da obra" (5e-5; desde a R6c ela abre pelo menu "Tabela ▾" ou pelo
// botão "Fonte…" da barra de contexto), em marcação estática. O caminho todo (escolher, página,
// "Adaptado de", o PDF) foi conferido no Chrome de verdade; as contas estão em fonte-da-ilustracao.test.ts.

import { getSchema } from "@tiptap/core";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Bloco, Referencia } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ConteudoDaFonte } from "./FonteDaObra";
import { figuraNova } from "./ilustracoes";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const estado = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
const editor = { state: estado([figuraNova("img1")]) } as unknown as EditorTipTap;

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };

const desenhar = (p: Partial<Parameters<typeof ConteudoDaFonte>[0]>) =>
  renderToStaticMarkup(createElement(ConteudoDaFonte, { editor, posDoBloco: 0, lerReferencias: () => [silva, costa], aoFechar: () => {}, ...p }));

describe("a janelinha “Fonte da obra”", () => {
  it("busca a obra: lista as cadastradas, com a busca", () => {
    const html = desenhar({});
    expect(html).toContain('placeholder="Buscar por autor ou título"');
    expect(html).toContain("Silva</b> (2019)");
    expect(html).toContain("Costa</b> (2021)");
    expect(html).not.toContain("Pôr na fonte");
  });

  it("sem nenhuma obra cadastrada, manda cadastrar na gaveta", () => {
    expect(desenhar({ lerReferencias: () => [] })).toContain("Nenhuma obra cadastrada ainda");
  });

  it("com a obra escolhida, pede a página e o “Adaptado de”, e põe na fonte", () => {
    const html = desenhar({ escolhidaDeInicio: silva });
    expect(html).toContain("Silva</b> (2019)");
    expect(html).toContain("Página (opcional)");
    expect(html).toContain("Adaptado de");
    expect(html).toContain("Pôr na fonte");
    expect(html).toContain("Trocar");
    expect(html).not.toContain("Buscar por autor ou título");
  });
});
