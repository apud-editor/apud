// O botão "Fonte da obra…" e a janelinha dele (5e-5), em marcação estática (sem jsdom: a janelinha
// abre por `abertoDeInicio`). O caminho todo (escolher, página, "Adaptado de", o PDF) foi conferido no
// Chrome de verdade; as contas estão em fonte-da-ilustracao.test.ts.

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
import { FonteDaObra } from "./FonteDaObra";
import { figuraNova } from "./ilustracoes";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const estado = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
const editor = { state: estado([figuraNova("img1")]) } as unknown as EditorTipTap;

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };

const desenhar = (p: Partial<Parameters<typeof FonteDaObra>[0]>) =>
  renderToStaticMarkup(createElement(FonteDaObra, { editor, posDoBloco: 0, lerReferencias: () => [silva, costa], ...p }));

describe("o botão “Fonte da obra…”", () => {
  it("fechado, é só o botão", () => {
    const html = desenhar({});
    expect(html).toContain("Fonte da obra…");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("menu-da-fonte");
  });

  it("aberto, busca a obra: lista as cadastradas, com a busca", () => {
    const html = desenhar({ abertoDeInicio: true });
    expect(html).toContain('role="dialog"');
    expect(html).toContain('placeholder="Buscar por autor ou título"');
    expect(html).toContain("Silva</b> (2019)");
    expect(html).toContain("Costa</b> (2021)");
    expect(html).not.toContain("Pôr na fonte");
  });

  it("sem nenhuma obra cadastrada, manda cadastrar na gaveta", () => {
    expect(desenhar({ abertoDeInicio: true, lerReferencias: () => [] })).toContain("Nenhuma obra cadastrada ainda");
  });

  it("com a obra escolhida, pede a página e o “Adaptado de”, e põe na fonte", () => {
    const html = desenhar({ abertoDeInicio: true, escolhidaDeInicio: silva });
    expect(html).toContain("Silva</b> (2019)");
    expect(html).toContain("Página (opcional)");
    expect(html).toContain("Adaptado de");
    expect(html).toContain("Pôr na fonte");
    expect(html).toContain("Trocar");
    expect(html).not.toContain("Buscar por autor ou título");
  });
});
