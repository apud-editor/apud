// A epígrafe escrita no próprio lugar (3n-4b): a frase e a autoria dentro do bloco, o Enter e o Backspace.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { backspaceNaEpigrafe, enterNaEpigrafe, epigrafeNova } from "./epigrafe";
import { buscarBlocos } from "./blocos";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const abrir = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
const volta = (e: EditorState) => blocosDoEditor(e.doc.toJSON());
const epigrafe: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: "A clínica começa pela escuta." }]], autoria: "Autora Fictícia" };

/** O cursor no começo (ou no fim) do texto de uma parte do bloco que começa em `pos`: "frase" ou "autoria". */
function cursor(e: EditorState, onde: "frase" | "autoria", ponta: "inicio" | "fim") {
  let achada = -1;
  e.doc.descendants((no, pos) => {
    if (achada < 0 && no.type.name === (onde === "autoria" ? "autoriaDaEpigrafe" : "paragraph") && e.doc.resolve(pos).parent.type.name === "epigrafeNoTexto") achada = pos;
  });
  const no = e.doc.nodeAt(achada)!;
  const pos = ponta === "inicio" ? achada + 1 : achada + 1 + no.content.size;
  return e.apply(e.tr.setSelection(TextSelection.create(e.doc, pos)));
}

describe("a epígrafe do texto, escrita no lugar (3n-4b)", () => {
  it("o bloco do editor tem a frase e a autoria dentro dele, e o arquivo continua com os mesmos campos", () => {
    const e = abrir([epigrafe]);
    const no = e.doc.child(0);
    expect(no.type.name).toBe("epigrafeNoTexto");
    expect(no.childCount).toBe(2);
    expect(no.child(0).textContent).toBe("A clínica começa pela escuta.");
    expect(no.child(1).textContent).toBe("Autora Fictícia");
    expect(volta(e)).toEqual([epigrafe]);
  });

  it("a epígrafe sem autoria e a de vários parágrafos vão e voltam iguais", () => {
    const duas: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: "Primeira " }, { texto: "frase", marcas: ["italico"] }], [{ texto: "Segunda." }]], autoria: "" };
    expect(volta(abrir([duas]))).toEqual([duas]);
  });

  it("escrever na autoria e na frase muda o que vai ao arquivo", () => {
    let e = abrir([{ tipo: "epigrafe", paragrafos: [[]], autoria: "" }]);
    e = cursor(e, "frase", "inicio");
    e = e.apply(e.tr.insertText("Uma frase."));
    e = cursor(e, "autoria", "inicio");
    e = e.apply(e.tr.insertText("Fulana"));
    expect(volta(e)).toEqual([{ tipo: "epigrafe", paragrafos: [[{ texto: "Uma frase." }]], autoria: "Fulana" }]);
  });

  it("Enter na frase vai para o fim da autoria; Enter na autoria sai para o parágrafo de baixo", () => {
    let e = abrir([epigrafe, { tipo: "paragrafo", trechos: [{ texto: "Depois." }] }]);
    e = cursor(e, "frase", "fim");
    const naAutoria = enterNaEpigrafe(e)!;
    e = e.apply(naAutoria);
    expect(e.selection.$from.parent.type.name).toBe("autoriaDaEpigrafe");
    expect(e.selection.$from.parentOffset).toBe("Autora Fictícia".length);
    e = e.apply(enterNaEpigrafe(e)!);
    expect(e.selection.$from.parent.textContent).toBe("Depois.");
    expect(enterNaEpigrafe(e)).toBeNull();
  });

  it("Enter na autoria, no fim do trabalho, cria um parágrafo", () => {
    let e = abrir([epigrafe]);
    e = cursor(e, "autoria", "fim");
    e = e.apply(enterNaEpigrafe(e)!);
    expect(volta(e)).toEqual([epigrafe, { tipo: "paragrafo", trechos: [] }]);
    expect(e.selection.$from.parent.type.name).toBe("paragraph");
  });

  it("Backspace no começo da autoria volta ao fim da frase, sem apagar nada", () => {
    let e = abrir([epigrafe]);
    e = cursor(e, "autoria", "inicio");
    e = e.apply(backspaceNaEpigrafe(e)!);
    expect(e.selection.$from.parent.type.name).toBe("paragraph");
    expect(e.selection.$from.parentOffset).toBe("A clínica começa pela escuta.".length);
    expect(volta(e)).toEqual([epigrafe]);
  });

  it("Backspace no começo da frase: vazia, o bloco vira parágrafo; com texto, não faz nada", () => {
    let vazia = abrir([{ tipo: "epigrafe", paragrafos: [[]], autoria: "" }]);
    vazia = cursor(vazia, "frase", "inicio");
    vazia = vazia.apply(backspaceNaEpigrafe(vazia)!);
    expect(vazia.doc.child(0).type.name).toBe("paragraph");
    let cheia = abrir([{ tipo: "paragrafo", trechos: [{ texto: "Antes." }] }, epigrafe]);
    cheia = cursor(cheia, "frase", "inicio");
    const tr = backspaceNaEpigrafe(cheia)!;
    expect(tr.docChanged).toBe(false);
    expect(volta(cheia)).toHaveLength(2);
  });

  it("o resto do teclado segue como sempre fora do bloco", () => {
    let e = abrir([{ tipo: "paragrafo", trechos: [{ texto: "Texto" }] }]);
    e = e.apply(e.tr.setSelection(TextSelection.create(e.doc, 1)));
    expect(enterNaEpigrafe(e)).toBeNull();
    expect(backspaceNaEpigrafe(e)).toBeNull();
  });

  it("a epígrafe nova, a que o menu e o “/” põem, é uma frase vazia e uma autoria vazia, e vai ao arquivo sem se perder", () => {
    const e = EditorState.create({ doc: NoPM.fromJSON(esquema, { type: "doc", content: [epigrafeNova()] }) });
    expect(volta(e)).toEqual([{ tipo: "epigrafe", paragrafos: [[]], autoria: "" }]);
    expect(buscarBlocos("epigrafe").map((t) => t.rotulo)).toEqual(["Epígrafe"]);
  });
});
