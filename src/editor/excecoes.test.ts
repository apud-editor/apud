// As exceções "só este" no editor (etapa 2): vão e voltam com o TipTap sem mudar.

import { describe, expect, it } from "vitest";
import { getAttributesFromExtensions, getSchema, getSplittedAttributes, resolveExtensions } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { ControleDaBarra, excecoesAoTrocarDeLista, extensoesDoApud, limparExcecoes, trocarDeLista } from "./extensoes";
import { trocarNota } from "./notas";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";

const extensoes = extensoesDoApud(new ControleDaBarra());
const esquema = getSchema(extensoes);

describe("exceções no editor", () => {
  it("parágrafos e títulos levam as exceções e voltam iguais", () => {
    const blocos: Bloco[] = [
      { tipo: "titulo", nivel: 2, trechos: [{ texto: "Método" }], excecoes: { posição: "centralizado", destaque: "negrito" } },
      { tipo: "paragrafo", trechos: [{ texto: "Centralizado só aqui." }], excecoes: { alinhamento: "centralizado" } },
      { tipo: "paragrafo", trechos: [{ texto: "Sem exceção." }] },
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Resultados" }] },
    ];
    const doc = NoPM.fromJSON(esquema, editorDosBlocos(blocos));
    expect(blocosDoEditor(doc.toJSON())).toEqual(blocos);
  });

  it("o bloco com exceção é marcado para a tela; o sem exceção, não", () => {
    const doc = NoPM.fromJSON(esquema, editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "a" }], excecoes: { alinhamento: "centralizado" } }]));
    const p = doc.firstChild!;
    const [, atributos] = p.type.spec.toDOM!(p) as [string, Record<string, string>];
    expect(atributos).toHaveProperty("data-excecao");
    const semExcecao = esquema.nodes.paragraph.create();
    expect(semExcecao.type.spec.toDOM!(semExcecao)).not.toContainEqual(expect.objectContaining({ "data-excecao": "" }));
  });

  it("um bloco que muda de tipo fica só com as exceções que o elemento novo aceita", () => {
    const doc = NoPM.fromJSON(
      esquema,
      editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "vira título" }], excecoes: { entrelinha: "duplo", alinhamento: "centralizado" } }]),
    );
    const estado = EditorState.create({ doc, schema: esquema });
    const mudou = estado.tr.setNodeMarkup(0, esquema.nodes.heading, { level: 2, excecoes: { entrelinha: "duplo", alinhamento: "centralizado" } });
    const depois = estado.apply(mudou);
    const limpeza = limparExcecoes([mudou], depois);
    expect(limpeza).not.toBeNull();
    const final = depois.apply(limpeza!);
    expect(final.doc.firstChild!.attrs.excecoes).toBeNull();
    expect(blocosDoEditor(final.doc.toJSON())).toEqual([{ tipo: "titulo", nivel: 2, trechos: [{ texto: "vira título" }] }]);
    // Um bloco que só ganhou texto não tem o que limpar.
    expect(limparExcecoes([final.tr.insertText("!", 3)], final)).toBeNull();
  });

  it("Enter no fim do bloco não passa a exceção para o bloco novo", () => {
    const atributos = getAttributesFromExtensions(resolveExtensions(extensoes));
    expect(getSplittedAttributes(atributos, "paragraph", { excecoes: { alinhamento: "centralizado" } })).toEqual({});
    expect(getSplittedAttributes(atributos, "heading", { level: 2, excecoes: { destaque: "negrito" } })).toEqual({ level: 2 });
  });

  it("um nó com exceção vazia ou estragada vira um bloco sem exceções", () => {
    expect(blocosDoEditor({ type: "doc", content: [{ type: "paragraph", attrs: { excecoes: {} }, content: [{ type: "text", text: "a" }] }] })).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "a" }] },
    ]);
    expect(blocosDoEditor({ type: "doc", content: [{ type: "paragraph", attrs: { excecoes: "x" }, content: [{ type: "text", text: "a" }] }] })).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "a" }] },
    ]);
  });

  // Etapa 3d: lista, figura, tabela e nota guardam as exceções, mesmo sem tela para criá-las (a tela é da 3e).
  it("listas, figuras, tabelas e notas levam as exceções e voltam iguais", () => {
    const blocos: Bloco[] = [
      {
        tipo: "lista",
        sequencia: true,
        itens: [{ trechos: [{ texto: "um" }], subitens: [{ trechos: [{ texto: "dentro" }] }] }, { trechos: [{ texto: "dois" }] }],
        excecoes: { "marcador em sequência": "i)", "recuo à esquerda": "2 cm" },
      },
      { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "sem exceção" }] }] },
      { tipo: "figura", imagem: "img1", titulo: [{ texto: "Fluxo" }], fonte: [{ texto: "Autor" }], largura: 60, excecoes: { posição: "à esquerda" } },
      { tipo: "tabela", linhas: [[[{ texto: "a" }], [{ texto: "b" }]]], cabecalho: 1, titulo: [{ texto: "T" }], fonte: [], excecoes: { tamanho: "10 pt", fios: "todos os fios" } },
      { tipo: "paragrafo", trechos: [{ texto: "Com nota" }, { nota: { trechos: [{ texto: "pequena" }], excecoes: { tamanho: "8 pt" } } }] },
    ];
    const doc = NoPM.fromJSON(esquema, editorDosBlocos(blocos));
    expect(blocosDoEditor(doc.toJSON())).toEqual(blocos);
  });

  it("uma exceção que o bloco não aceita não chega ao arquivo", () => {
    const json = editorDosBlocos([
      { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }] }], excecoes: { fonte: "Arial", entrelinha: "simples" } as Record<string, string> },
      { tipo: "paragrafo", trechos: [{ nota: { trechos: [{ texto: "n" }], excecoes: { filete: "3 cm", tamanho: "9 pt" } } }] },
    ]);
    expect(blocosDoEditor(json)).toEqual([
      { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }] }], excecoes: { entrelinha: "simples" } },
      { tipo: "paragrafo", trechos: [{ nota: { trechos: [{ texto: "n" }], excecoes: { tamanho: "9 pt" } } }] },
    ]);
  });

  it("trocar o texto da nota mantém o “só esta” dela", () => {
    const doc = NoPM.fromJSON(esquema, editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "a" }, { nota: { trechos: [{ texto: "velha" }], excecoes: { tamanho: "8 pt" } } }] }]));
    const estado = EditorState.create({ doc, schema: esquema });
    const novo = estado.apply(trocarNota(estado, 2, { trechos: [{ texto: "nova" }] })!);
    expect(blocosDoEditor(novo.doc.toJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "a" }, { nota: { trechos: [{ texto: "nova" }], excecoes: { tamanho: "8 pt" } } }] }]);
    // Quem diz as exceções (a tela da 3e) troca também elas.
    const sem = estado.apply(trocarNota(estado, 2, { trechos: [{ texto: "nova" }], excecoes: undefined })!);
    expect(blocosDoEditor(sem.doc.toJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "a" }, { nota: { trechos: [{ texto: "nova" }] } }] }]);
  });

  it("uma lista que vira de outro tipo fica com as exceções (as duas listas aceitam as mesmas)", () => {
    const doc = NoPM.fromJSON(esquema, editorDosBlocos([{ tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }] }], excecoes: { "recuo à esquerda": "2 cm" } }]));
    const estado = EditorState.create({ doc, schema: esquema });
    const mudou = estado.tr.setNodeMarkup(0, esquema.nodes.orderedList, { ...doc.firstChild!.attrs });
    const depois = estado.apply(mudou);
    expect(limparExcecoes([mudou], depois)).toBeNull();
    expect(blocosDoEditor(depois.doc.toJSON())).toEqual([{ tipo: "lista", sequencia: true, itens: [{ trechos: [{ texto: "a" }] }], excecoes: { "recuo à esquerda": "2 cm" } }]);
  });
});

describe("trocar a lista de marcadores pela numerada", () => {
  it("o recuo e o espaçamento ficam; o marcador, que não serve para a outra lista, sai", () => {
    expect(excecoesAoTrocarDeLista({ "recuo à esquerda": "2 cm", entrelinha: "duplo", "marcador sem sequência": "–" })).toEqual({ "recuo à esquerda": "2 cm", entrelinha: "duplo" });
    expect(excecoesAoTrocarDeLista({ "marcador em sequência": "a)" })).toBeUndefined();
  });

  it("a lista nova leva o só esta da antiga", () => {
    const doc = NoPM.fromJSON(esquema, {
      type: "doc",
      content: [
        {
          type: "bulletList",
          attrs: { excecoes: { "recuo à esquerda": "2 cm", "marcador sem sequência": "–" } },
          content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "um" }] }] }],
        },
      ],
    });
    const estado = EditorState.create({ doc, schema: esquema });
    const tr = estado.tr;
    // Faz o que o toggleList do TipTap faz ao trocar o tipo: recria a lista, sem os atributos.
    const toggleList = (lista: string) => {
      tr.setNodeMarkup(0, esquema.nodes[lista]);
      return true;
    };
    expect(trocarDeLista("orderedList")({ state: estado, tr, commands: { toggleList } })).toBe(true);
    const lista = tr.doc.firstChild!;
    expect(lista.type.name).toBe("orderedList");
    expect(lista.attrs.excecoes).toEqual({ "recuo à esquerda": "2 cm" });
  });

  it("lista sem só esta, ou comando que não se aplica, não muda nada", () => {
    const doc = NoPM.fromJSON(esquema, {
      type: "doc",
      content: [{ type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph" }] }] }],
    });
    const estado = EditorState.create({ doc, schema: esquema });
    const tr = estado.tr;
    const toggleList = (lista: string) => {
      tr.setNodeMarkup(0, esquema.nodes[lista]);
      return true;
    };
    expect(trocarDeLista("orderedList")({ state: estado, tr, commands: { toggleList } })).toBe(true);
    expect(tr.doc.firstChild!.attrs.excecoes ?? null).toBeNull();
    expect(trocarDeLista("orderedList")({ state: estado, tr: estado.tr, commands: { toggleList: () => false } })).toBe(false);
  });
});

describe("nota de rodapé: o só esta vem junto da nota nova", () => {
  const comNota = (excecoes?: Record<string, string>) =>
    NoPM.fromJSON(esquema, {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "a" }, { type: "notaDeRodape", attrs: { dados: { trechos: [{ texto: "nota" }], ...(excecoes ? { excecoes } : {}) } } }] },
      ],
    });

  it("sem o campo excecoes, a nota mantém as dela; com o campo (mesmo vazio), troca", () => {
    const estado = EditorState.create({ doc: comNota({ tamanho: "10 pt" }), schema: esquema });
    const mantida = estado.apply(trocarNota(estado, 2, { trechos: [{ texto: "nova" }] })!);
    expect(mantida.doc.nodeAt(2)!.attrs.dados.excecoes).toEqual({ tamanho: "10 pt" });
    const trocada = estado.apply(trocarNota(estado, 2, { trechos: [{ texto: "nova" }], excecoes: { tamanho: "11 pt" } })!);
    expect(trocada.doc.nodeAt(2)!.attrs.dados.excecoes).toEqual({ tamanho: "11 pt" });
    const limpa = estado.apply(trocarNota(estado, 2, { trechos: [{ texto: "nova" }], excecoes: undefined })!);
    expect(limpa.doc.nodeAt(2)!.attrs.dados.excecoes).toBeUndefined();
  });
});
