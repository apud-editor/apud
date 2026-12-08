// Etapa 3g-2: a tela das partes do trabalho no editor: a linha "Página nova" das
// Referências, do glossário e das partes, o "APÊNDICE A –", o glossário (termos
// novos e Backspace) e o menu Inserir.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { carregarModelo } from "../../scripts/prova-lib";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { acrescentarTermo, backspaceNoGlossario, inserirParteDoTrabalho, paginasNovasDasPartes, partesDoEditor, rotuloDaParte, tirarPaginaNova } from "./partes-na-tela";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string) => [{ texto }];
const estado = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), schema: esquema });
const paragrafo = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: texto ? t(texto) : [] });
const glossario = (...termos: Array<[string, string]>): Bloco => ({ tipo: "glossario", termos: termos.map(([a, b]) => ({ termo: t(a), definicao: t(b) })) });
/** O estado com o cursor dentro do n-ésimo bloco do topo, no começo do filho `filho` do termo `termo` (0 palavra, 1 definição). */
const noTermo = (e: EstadoComCursor, glossarioNo: number, termo: number, filho: 0 | 1, deslocamento = 0) => {
  let pos = 0;
  for (let i = 0; i < glossarioNo; i++) pos += e.doc.child(i).nodeSize;
  const g = e.doc.child(glossarioNo);
  let p = pos + 1; // dentro do glossário
  for (let i = 0; i < termo; i++) p += g.child(i).nodeSize;
  p += 1; // dentro do termo
  if (filho === 1) p += g.child(termo).child(0).nodeSize;
  return e.apply(e.tr.setSelection(TextSelection.create(e.doc, p + 1 + deslocamento)));
};
type EstadoComCursor = EditorState;

const TEXTO: Bloco[] = [paragrafo("a"), { tipo: "referencias" }, glossario(["CAPS", "Centro"]), { tipo: "apendice", trechos: t("Roteiro") }, paragrafo("b"), { tipo: "anexo", trechos: t("Termo") }];

describe("a linha “Página nova” das partes", () => {
  it("fica acima das Referências, do glossário e de cada apêndice e anexo, pela conta do modelo", () => {
    const e = estado(TEXTO);
    // ABNT: Referências “menos em artigo” (aqui, TCC: tem), glossário, apêndice e anexo em página nova.
    expect(paginasNovasDasPartes(e.doc, abnt, "tcc").map((p) => e.doc.nodeAt(p.pos)!.type.name)).toEqual(["listaDeReferencias", "glossario", "parteDepoisDoTexto", "parteDepoisDoTexto"]);
    // No artigo, a ABNT não põe página nova nas Referências.
    expect(paginasNovasDasPartes(e.doc, abnt, "artigo").map((p) => e.doc.nodeAt(p.pos)!.type.name)).not.toContain("listaDeReferencias");
    // APA: sempre.
    expect(paginasNovasDasPartes(e.doc, apa, "artigo").map((p) => e.doc.nodeAt(p.pos)!.type.name)).toContain("listaDeReferencias");
  });

  it("o primeiro bloco não tem a linha, e depois de uma quebra de página posta à mão ela não se repete", () => {
    const e = estado([{ tipo: "referencias" }, { tipo: "quebra" }, { tipo: "apendice", trechos: t("A") }]);
    const linhas = paginasNovasDasPartes(e.doc, abnt, "tcc");
    expect(linhas).toHaveLength(1);
    expect(linhas[0].depoisDeQuebra).toBe(true);
  });

  it("Delete cria o “só este: sem página nova”, e a linha some só daquele bloco", () => {
    const e = estado(TEXTO);
    for (const nome of ["listaDeReferencias", "glossario", "parteDepoisDoTexto"]) {
      const antes = paginasNovasDasPartes(e.doc, abnt, "tcc").find((p) => e.doc.nodeAt(p.pos)!.type.name === nome)!;
      const depois = e.apply(tirarPaginaNova(e, antes.pos, abnt)!);
      expect(blocosDoEditor(depois.doc.toJSON()).some((b) => (b as { excecoes?: Record<string, string> }).excecoes?.["página nova"] === "não")).toBe(true);
      expect(paginasNovasDasPartes(depois.doc, abnt, "tcc").some((p) => p.pos === antes.pos)).toBe(false);
      // Os outros continuam com a linha.
      expect(paginasNovasDasPartes(depois.doc, abnt, "tcc").length).toBe(paginasNovasDasPartes(e.doc, abnt, "tcc").length - 1);
    }
  });

  it("um parágrafo não tem página nova para tirar", () => {
    const e = estado([paragrafo("a")]);
    expect(tirarPaginaNova(e, 0, abnt)).toBeNull();
  });
});

describe("o “APÊNDICE A –” do divisor", () => {
  it("dá a letra de cada apêndice e de cada anexo, separadas, na ordem do texto", () => {
    const e = estado([
      { tipo: "apendice", trechos: t("a") },
      { tipo: "anexo", trechos: t("b") },
      { tipo: "apendice", trechos: t("c") },
    ]);
    expect(partesDoEditor(e.doc).map((p) => [p.etiqueta, p.letra, p.quantas])).toEqual([
      ["Apêndice A", "A", 2],
      ["Anexo A", "A", 1],
      ["Apêndice B", "B", 2],
    ]);
  });

  it("ABNT: o rótulo do modelo, a letra e o travessão (—, desde a 3n-2b); sem título, só o rótulo", () => {
    expect(rotuloDaParte(abnt, "apendice", "A", 2, true)).toEqual({ texto: "APÊNDICE A —", linhaDeBaixo: false });
    expect(rotuloDaParte(abnt, "anexo", "B", 2, true).texto).toBe("ANEXO B —");
    expect(rotuloDaParte(abnt, "apendice", "A", 2, false).texto).toBe("APÊNDICE A");
  });

  it("APA: “Apêndice A” com o título na linha de baixo; um só, sem a letra; o anexo sai na forma do apêndice", () => {
    expect(rotuloDaParte(apa, "apendice", "A", 2, true)).toEqual({ texto: "Apêndice A", linhaDeBaixo: true });
    expect(rotuloDaParte(apa, "apendice", "A", 1, true).texto).toBe("Apêndice");
    expect(rotuloDaParte(apa, "anexo", "A", 2, true)).toEqual({ texto: "Anexo A", linhaDeBaixo: true });
  });

  it("diz se o divisor já tem título", () => {
    const e = estado([{ tipo: "apendice", trechos: [] }, { tipo: "anexo", trechos: t("x") }]);
    expect(partesDoEditor(e.doc).map((p) => p.temTitulo)).toEqual([false, true]);
  });
});

describe("o glossário no editor", () => {
  it("“+ Termo” põe um termo em branco no fim e o cursor na palavra dele", () => {
    const e = estado([glossario(["CAPS", "Centro"])]);
    const depois = e.apply(acrescentarTermo(e, 0)!);
    expect(depois.doc.firstChild!.childCount).toBe(2);
    const { $from } = depois.selection;
    expect($from.parent.type.name).toBe("palavraDoTermo");
    expect($from.index(1)).toBe(1);
    // O termo em branco não vai para o arquivo.
    expect(blocosDoEditor(depois.doc.toJSON())).toEqual([glossario(["CAPS", "Centro"])]);
  });

  it("só acrescenta termo onde há um glossário", () => {
    expect(acrescentarTermo(estado([paragrafo("a")]), 0)).toBeNull();
  });

  it("Backspace num termo todo vazio apaga o termo e leva o cursor ao fim do de cima", () => {
    const e0 = estado([glossario(["CAPS", "Centro"])]);
    const e1 = e0.apply(acrescentarTermo(e0, 0)!);
    const tr = backspaceNoGlossario(e1)!;
    const e2 = e1.apply(tr);
    expect(e2.doc.firstChild!.childCount).toBe(1);
    const { $from } = e2.selection;
    expect($from.parent.type.name).toBe("definicaoDoTermo");
    expect($from.parentOffset).toBe("Centro".length);
  });

  it("Backspace no único termo vazio não apaga o glossário", () => {
    const e = noTermo(estado([glossario()]), 0, 0, 0);
    const tr = backspaceNoGlossario(e);
    expect(tr).not.toBeNull();
    expect(e.apply(tr!).doc.firstChild!.childCount).toBe(1);
  });

  it("Backspace no meio de uma palavra segue como sempre; no começo da definição, o cursor volta para o fim da palavra", () => {
    const e = estado([glossario(["CAPS", "Centro"])]);
    expect(backspaceNoGlossario(noTermo(e, 0, 0, 0, 2))).toBeNull();
    expect(backspaceNoGlossario(noTermo(e, 0, 0, 0))).toBeNull(); // palavra não vazia: nada de especial
    const volta = noTermo(e, 0, 0, 1);
    expect(volta.selection.$from.parent.type.name).toBe("definicaoDoTermo");
    const depois = volta.apply(backspaceNoGlossario(volta)!);
    expect(depois.selection.$from.parent.type.name).toBe("palavraDoTermo");
    expect(depois.selection.$from.parentOffset).toBe("CAPS".length);
    expect(blocosDoEditor(depois.doc.toJSON())).toEqual([glossario(["CAPS", "Centro"])]);
  });

  it("Backspace fora do glossário não é com ele", () => {
    expect(backspaceNoGlossario(estado([paragrafo("a")]))).toBeNull();
  });
});

describe("Inserir › Apêndice, Anexo e Glossário", () => {
  it("num parágrafo vazio, entra no lugar dele, com o cursor no título", () => {
    const e0 = estado([paragrafo("a"), paragrafo("")]);
    const e1 = e0.apply(e0.tr.setSelection(TextSelection.create(e0.doc, e0.doc.firstChild!.nodeSize + 1)));
    const depois = e1.apply(inserirParteDoTrabalho(e1, "apendice")!);
    expect(depois.doc.childCount).toBe(2);
    expect(depois.doc.child(1).type.name).toBe("parteDepoisDoTexto");
    expect(depois.selection.$from.parent.type.name).toBe("parteDepoisDoTexto");
  });

  it("num bloco com texto, entra logo depois dele", () => {
    const e0 = estado([paragrafo("a"), paragrafo("b")]);
    const e1 = e0.apply(e0.tr.setSelection(TextSelection.create(e0.doc, 2)));
    const depois = e1.apply(inserirParteDoTrabalho(e1, "anexo")!);
    expect(depois.doc.childCount).toBe(3);
    expect([depois.doc.child(0), depois.doc.child(1), depois.doc.child(2)].map((n) => n.type.name)).toEqual(["paragraph", "parteDepoisDoTexto", "paragraph"]);
    expect(depois.doc.child(1).attrs.tipo).toBe("anexo");
  });

  it("o glossário entra com um termo em branco e o cursor na palavra", () => {
    const e = estado([paragrafo("")]);
    const e1 = e.apply(e.tr.setSelection(TextSelection.create(e.doc, 1)));
    const depois = e1.apply(inserirParteDoTrabalho(e1, "glossario")!);
    expect(depois.doc.firstChild!.type.name).toBe("glossario");
    expect(depois.selection.$from.parent.type.name).toBe("palavraDoTermo");
  });
});
