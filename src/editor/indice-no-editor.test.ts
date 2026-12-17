// @vitest-environment jsdom
// O índice remissivo no editor (3n-2b): o nó do bloco e a marca do termo, para
// o trabalho ir e voltar do arquivo sem se perder; e (3n-4c-2) o "/" e os termos.

import { getSchema } from "@tiptap/core";
import { DOMParser as ParserPM, DOMSerializer, Node as NoPM } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos, normalizar } from "../documento/tiptap";
import { Editor } from "@tiptap/core";
import { buscarBlocos } from "./blocos";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { termosDoTexto } from "./termo-do-indice";
import { EditorState } from "@tiptap/pm/state";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
/** Os blocos passam pelo esquema de verdade do editor (um nó ou marca que o editor não conhece daria erro aqui). */
const idaEVolta = (blocos: Bloco[]) => blocosDoEditor(NoPM.fromJSON(esquema, editorDosBlocos(blocos)).toJSON());

const BLOCOS: Bloco[] = [
  {
    tipo: "paragrafo",
    trechos: [
      { texto: "A " },
      { texto: "transferência", indice: { forma: "Transferência" } },
      { texto: " e a " },
      { texto: "contra", marcas: ["italico"], indice: { forma: "Transferência", sub: "contratransferência" } },
      { texto: "transferência", indice: { forma: "Transferência", sub: "contratransferência" } },
      { texto: ", em " },
      { texto: "Freud", indice: { forma: "Freud, Sigmund", tipo: "nome" } },
      { texto: "." },
    ],
  },
  { tipo: "indice", lista: "todos", remissivas: [{ de: "Psicanálise", para: "Teoria psicanalítica" }, { de: "Transferência", para: "Acolhimento", tambem: true }] },
  { tipo: "indice", lista: "nomes", excecoes: { "página nova": "não" } },
];

describe("o índice remissivo no editor (3n-2b)", () => {
  it("a marca do termo (com a forma, o subcabeçalho e o tipo) e o bloco do índice vão e voltam", () => {
    expect(idaEVolta(BLOCOS)).toEqual(BLOCOS);
  });

  it("pedaços vizinhos com termos diferentes não se juntam; com o mesmo termo e as mesmas marcas, sim", () => {
    expect(normalizar([{ texto: "a", indice: { forma: "A" } }, { texto: "b", indice: { forma: "B" } }, { texto: "c" }])).toEqual([
      { texto: "a", indice: { forma: "A" } },
      { texto: "b", indice: { forma: "B" } },
      { texto: "c" },
    ]);
    expect(normalizar([{ texto: "Monte ", indice: {} }, { texto: "Alegre", indice: {} }])).toEqual([{ texto: "Monte Alegre", indice: {} }]);
  });

  it("copiado e colado (pelo HTML), o bloco, as remissivas e a marca não se perdem", () => {
    const doc = NoPM.fromJSON(esquema, editorDosBlocos(BLOCOS));
    const html = DOMSerializer.fromSchema(esquema).serializeFragment(doc.content, { document });
    const caixa = document.createElement("div");
    caixa.append(html);
    const colado = ParserPM.fromSchema(esquema).parse(caixa);
    // O "só este" não vai pelo HTML, como em qualquer bloco.
    expect(blocosDoEditor(colado.toJSON())).toEqual(BLOCOS.map((b) => (b.tipo === "indice" ? { tipo: "indice", lista: b.lista, ...(b.remissivas ? { remissivas: b.remissivas } : {}) } : b)));
    expect(caixa.querySelector("[data-indice-remissivo]")?.textContent).toBe("Índice: assuntos e nomes · 2 remissivas");
  });
});

describe("o índice remissivo na tela (3n-4c-2)", () => {
  it("o “/” acha o índice, e ele entra com a lista “todos” e sem remissivas; pode entrar dois", () => {
    const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paragrafo", trechos: [] }]) });
    try {
      const bloco = buscarBlocos("indice").find((b) => b.id === "indice-remissivo")!;
      expect(bloco).toMatchObject({ id: "indice-remissivo", rotulo: "Índice remissivo", soNaBarra: true });
      bloco.aplicar(editor.chain().focus()).run();
      // O segundo, num parágrafo novo depois do primeiro (o de nomes, por exemplo).
      editor.commands.insertContentAt(editor.state.doc.content.size, { type: "paragraph" });
      editor.commands.setTextSelection(editor.state.doc.content.size - 1);
      bloco.aplicar(editor.chain().focus()).run();
      expect(blocosDoEditor(editor.getJSON()).filter((b) => b.tipo === "indice")).toEqual([
        { tipo: "indice", lista: "todos" },
        { tipo: "indice", lista: "todos" },
      ]);
    } finally {
      editor.destroy();
    }
  });

  it("os termos que o texto marca, como entram no índice, sem repetir e em ordem", () => {
    const e = EditorState.create({
      doc: NoPM.fromJSON(
        esquema,
        editorDosBlocos([
          {
            tipo: "paragrafo",
            trechos: [
              { texto: "Freud", indice: { forma: "Freud, Sigmund", tipo: "nome" } },
              { texto: " e a " },
              { texto: "contra", marcas: ["italico"], indice: { sub: "x" } },
              { texto: "transferência", indice: { sub: "x" } },
              { texto: "; de novo ", },
              { texto: "Freud", indice: { forma: "Freud, Sigmund", tipo: "nome" } },
              { texto: " e " },
              { texto: "acolhimento", indice: {} },
            ],
          },
        ]),
      ),
    });
    expect(termosDoTexto(e)).toEqual(["acolhimento", "contratransferência", "Freud, Sigmund"]);
  });
});
