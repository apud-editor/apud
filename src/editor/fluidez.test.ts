// Etapa 3m-1: no editor, o Espaço, a citação longa e o item de vários
// parágrafos (Shift+Enter, como no Notion), o Enter que sai da citação e a
// função que muda o tipo do bloco sem perder nada.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, NodeSelection, TextSelection } from "@tiptap/pm/state";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { BOTOES_DO_ESPACO, DICA_DA_CITACAO_VAZIA, dicaDaCitacaoVazia, dicaDoBotaoDoEspaco, enterNaCitacao, espacoSelecionado, lerTamanhoDoEspaco, mudarEspaco, novoParagrafoNoMesmoBloco, rotuloDoEspaco } from "./fluidez";
import { transformar, type TipoDoTransformar } from "./transformar";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco, Citacao, Trecho } from "../documento/modelo";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string): Trecho[] => [{ texto }];
const citacao: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "brasil2001", localizador: { tipo: "outro", rotulo: "art.", valor: "2" } }] };
const nota = { nota: { trechos: [{ texto: "Uma nota." }] } };

/** O estado do editor com os blocos e o cursor logo depois do texto `antes` (a primeira vez que ele aparece). */
function estado(blocos: Bloco[], antes?: string, ate?: string): EditorState {
  const doc = NoPM.fromJSON(esquema, editorDosBlocos(blocos));
  doc.check();
  const achar = (texto: string) => {
    let onde = -1;
    doc.descendants((n, pos) => {
      if (onde >= 0 || !n.isText) return onde < 0;
      const i = n.text!.indexOf(texto);
      if (i >= 0) onde = pos + i + texto.length;
      return false;
    });
    if (onde < 0) throw new Error(`não achei “${texto}”`);
    return onde;
  };
  const de = antes === undefined ? TextSelection.atStart(doc).from : achar(antes);
  return EditorState.create({ doc, schema: esquema, selection: TextSelection.create(doc, de, ate === undefined ? de : achar(ate)) });
}

const blocos = (s: EditorState) => blocosDoEditor(s.doc.toJSON());

describe("a citação longa de vários parágrafos no editor", () => {
  it("vai e volta igual, com citações e notas dentro e com o “só este”", () => {
    const b: Bloco[] = [{ tipo: "citacaoLonga", paragrafos: [t("Art. 2º Nos atendimentos."), [...t("Parágrafo único "), nota], [...t("I - acesso "), { citacao }]], excecoes: { tamanho: "11 pt" } }];
    expect(blocos(estado(b))).toEqual(b);
  });

  it("Shift+Enter cria o parágrafo seguinte da citação, no cursor", () => {
    const s = estado([{ tipo: "citacaoLonga", paragrafos: [t("Art. 2º Nos atendimentos.Parágrafo único.")] }], "atendimentos.");
    const depois = s.apply(novoParagrafoNoMesmoBloco(s)!);
    expect(blocos(depois)).toEqual([{ tipo: "citacaoLonga", paragrafos: [t("Art. 2º Nos atendimentos."), t("Parágrafo único.")] }]);
    // O cursor vai para o começo do parágrafo novo, dentro da citação.
    expect(depois.selection.$from.parent.textContent).toBe("Parágrafo único.");
    expect(depois.selection.$from.node(1).type.name).toBe("citacaoLonga");
  });

  it("o Enter no fim do último parágrafo sai da citação para um parágrafo de Texto", () => {
    const s = estado([{ tipo: "citacaoLonga", paragrafos: [t("Um."), t("Dois.")] }], "Dois.");
    const depois = s.apply(enterNaCitacao(s)!);
    expect(blocos(depois)).toEqual([{ tipo: "citacaoLonga", paragrafos: [t("Um."), t("Dois.")] }, { tipo: "paragrafo", trechos: [] }]);
    expect(depois.selection.$from.parent.type.name).toBe("paragraph");
    expect(depois.selection.$from.depth).toBe(1);
  });

  it("o Enter num último parágrafo vazio tira ele da citação; numa citação só com ele, ela vira Texto", () => {
    const vazio = estado([{ tipo: "citacaoLonga", paragrafos: [t("Um."), []] }]);
    const noFim = vazio.apply(vazio.tr.setSelection(TextSelection.atEnd(vazio.doc)));
    expect(blocos(noFim.apply(enterNaCitacao(noFim)!))).toEqual([{ tipo: "citacaoLonga", paragrafos: [t("Um.")] }, { tipo: "paragrafo", trechos: [] }]);
    const so = estado([{ tipo: "citacaoLonga", paragrafos: [[]], excecoes: { tamanho: "11 pt" } }]);
    expect(blocos(so.apply(enterNaCitacao(so)!))).toEqual([{ tipo: "paragrafo", trechos: [] }]);
  });

  it("o Enter no meio divide a citação em duas, como antes, e as duas ficam com o “só este”", () => {
    const s = estado([{ tipo: "citacaoLonga", paragrafos: [t("Primeira metade. Segunda metade.")], excecoes: { tamanho: "11 pt" } }], "Primeira metade. ");
    const depois = s.apply(enterNaCitacao(s)!);
    expect(blocos(depois)).toEqual([
      { tipo: "citacaoLonga", paragrafos: [t("Primeira metade. ")], excecoes: { tamanho: "11 pt" } },
      { tipo: "citacaoLonga", paragrafos: [t("Segunda metade.")], excecoes: { tamanho: "11 pt" } },
    ]);
    expect(depois.selection.$from.parent.textContent).toBe("Segunda metade.");
    // Entre dois parágrafos, a divisão fica entre eles.
    const entre = estado([{ tipo: "citacaoLonga", paragrafos: [t("Um."), t("Dois.")] }], "Um.");
    expect(blocos(entre.apply(enterNaCitacao(entre)!))).toEqual([
      { tipo: "citacaoLonga", paragrafos: [t("Um.")] },
      { tipo: "citacaoLonga", paragrafos: [t("Dois.")] },
    ]);
  });

  it("o Enter no começo da citação põe um parágrafo de Texto antes dela, e o cursor fica na citação", () => {
    const s = estado([{ tipo: "citacaoLonga", paragrafos: [t("Começo.")] }]);
    const noComeco = s.apply(s.tr.setSelection(TextSelection.atStart(s.doc)));
    const depois = noComeco.apply(enterNaCitacao(noComeco)!);
    expect(blocos(depois)).toEqual([{ tipo: "paragrafo", trechos: [] }, { tipo: "citacaoLonga", paragrafos: [t("Começo.")] }]);
    expect(depois.selection.$from.node(1).type.name).toBe("citacaoLonga");
  });

  it("a citação vazia, com o cursor nela, mostra a dica de sempre; com texto, não", () => {
    const vazia = dicaDaCitacaoVazia(estado([{ tipo: "citacaoLonga", paragrafos: [[]] }])).find();
    expect(vazia).toHaveLength(1);
    expect((vazia[0] as unknown as { type: { attrs: Record<string, string> } }).type.attrs).toMatchObject({ class: "is-empty", "data-placeholder": DICA_DA_CITACAO_VAZIA });
    expect(dicaDaCitacaoVazia(estado([{ tipo: "citacaoLonga", paragrafos: [t("Com texto.")] }], "Com")).find()).toHaveLength(0);
    expect(dicaDaCitacaoVazia(estado([{ tipo: "citacaoLonga", paragrafos: [t("Um."), []] }])).find()).toHaveLength(0);
  });

  it("fora da citação, o Enter dela não faz nada (o Enter de sempre segue)", () => {
    expect(enterNaCitacao(estado([{ tipo: "paragrafo", trechos: t("Texto.") }], "Texto"))).toBeNull();
  });

  it("uma citação colada de um Apud antigo (texto direto no bloco) vira um parágrafo só", () => {
    const html = { type: "doc", content: [{ type: "citacaoLonga", content: [{ type: "text", text: "Antiga." }] }] };
    expect(blocosDoEditor(html)).toEqual([{ tipo: "citacaoLonga", paragrafos: [t("Antiga.")] }]);
  });
});

describe("o item de lista de vários parágrafos no editor", () => {
  it("Shift+Enter cria um parágrafo novo no mesmo item (escolha do Francisco), e o item vai e volta igual", () => {
    const s = estado([{ tipo: "lista", sequencia: false, itens: [{ trechos: t("Primeiro.Mais um parágrafo.") }, { trechos: t("Outro item.") }] }], "Primeiro.");
    const depois = s.apply(novoParagrafoNoMesmoBloco(s)!);
    const b = blocos(depois);
    expect(b).toEqual([{ tipo: "lista", sequencia: false, itens: [{ trechos: t("Primeiro."), maisParagrafos: [t("Mais um parágrafo.")] }, { trechos: t("Outro item.") }] }]);
    expect(blocos(estado(b))).toEqual(b);
    expect(depois.selection.$from.node(-1).type.name).toBe("listItem");
  });

  it("num título ou parágrafo, não cria nada (o Shift+Enter de antes, de ir para a linha em branco de baixo, continua)", () => {
    expect(novoParagrafoNoMesmoBloco(estado([{ tipo: "paragrafo", trechos: t("Texto.") }], "Tex"))).toBeNull();
    expect(novoParagrafoNoMesmoBloco(estado([{ tipo: "titulo", nivel: 1, trechos: t("Título") }], "Tí"))).toBeNull();
  });

  it("os subitens continuam depois dos parágrafos do item", () => {
    const b: Bloco[] = [{ tipo: "lista", sequencia: true, itens: [{ trechos: t("a"), maisParagrafos: [t("a2")], subitens: [{ trechos: t("b"), maisParagrafos: [t("b2")] }] }] }];
    expect(blocos(estado(b))).toEqual(b);
  });
});

describe("o Espaço no editor", () => {
  it("vai e volta igual, com o tamanho", () => {
    const b: Bloco[] = [{ tipo: "paragrafo", trechos: t("Antes.") }, { tipo: "espaco", linhas: 3 }, { tipo: "paragrafo", trechos: t("Depois.") }];
    expect(blocos(estado(b))).toEqual(b);
  });

  it("mostra o tamanho em linhas", () => {
    expect([rotuloDoEspaco({ linhas: 1 }), rotuloDoEspaco({ linhas: 2 })]).toEqual(["Espaço · 1 linha", "Espaço · 2 linhas"]);
    const no = esquema.nodes.espaco.create({ linhas: 2 });
    const dom = no.type.spec.toDOM!(no) as [string, Record<string, string>, [string, object, string]];
    expect(dom[1]).toMatchObject({ "data-espaco": "", "data-linhas": "2", contenteditable: "false" });
    expect(dom[2][2]).toBe("Espaço · 2 linhas");
  });

  it("com ele selecionado, 1 a 5 mudam o tamanho; outro número ou outro bloco, não", () => {
    const s = estado([{ tipo: "paragrafo", trechos: t("Antes.") }, { tipo: "espaco", linhas: 1 }]);
    const pos = s.doc.firstChild!.nodeSize;
    const selecionado = s.apply(s.tr.setSelection(NodeSelection.create(s.doc, pos)));
    expect(espacoSelecionado(selecionado)).toEqual({ pos, tamanho: { linhas: 1 } });
    const tres = selecionado.apply(mudarEspaco(selecionado, { linhas: 3 })!);
    expect(blocos(tres)[1]).toEqual({ tipo: "espaco", linhas: 3 });
    expect(espacoSelecionado(tres)?.tamanho).toEqual({ linhas: 3 });
    expect(mudarEspaco(tres, { linhas: 3 })).toBeNull();
    expect(mudarEspaco(tres, { linhas: 6 })).toBeNull();
    expect(mudarEspaco(s, { linhas: 2 })).toBeNull();
  });

  it("um tamanho estragado no editor vira 1 linha (o arquivo nunca recebe outro)", () => {
    expect(blocosDoEditor({ type: "doc", content: [{ type: "espaco", attrs: { linhas: 9 } }] })).toEqual([{ tipo: "espaco", linhas: 1 }]);
    expect(blocosDoEditor({ type: "doc", content: [{ type: "espaco", attrs: { linhas: 1.25 } }] })).toEqual([{ tipo: "espaco", linhas: 1 }]);
    expect(blocosDoEditor({ type: "doc", content: [{ type: "espaco", attrs: { linhas: null, pontos: 200 } }] })).toEqual([{ tipo: "espaco", linhas: 1 }]);
  });

  it("guarda meia linha e pontos (4a-1), e mostra o tamanho", () => {
    const b: Bloco[] = [{ tipo: "paragrafo", trechos: t("Antes.") }, { tipo: "espaco", linhas: 0.5 }, { tipo: "espaco", pontos: 6 }, { tipo: "paragrafo", trechos: t("Depois.") }];
    expect(blocos(estado(b))).toEqual(b);
    expect([rotuloDoEspaco({ linhas: 0.5 }), rotuloDoEspaco({ linhas: 1.5 }), rotuloDoEspaco({ pontos: 6 })]).toEqual(["Espaço · meia linha", "Espaço · 1,5 linha", "Espaço · 6 pt"]);
    const no = esquema.nodes.espaco.create({ linhas: null, pontos: 6 });
    const dom = no.type.spec.toDOM!(no) as [string, Record<string, string>, [string, object, string]];
    expect(dom[1]).toMatchObject({ "data-espaco": "", "data-pontos": "6", class: "quebra espaco" });
    expect(dom[1]).not.toHaveProperty("data-linhas");
    expect(dom[2][2]).toBe("Espaço · 6 pt");
  });

  it("o tamanho muda de linhas para pontos e volta; as teclas 1 a 5 voltam às linhas", () => {
    const s = estado([{ tipo: "paragrafo", trechos: t("Antes.") }, { tipo: "espaco", linhas: 1 }]);
    const pos = s.doc.firstChild!.nodeSize;
    const selecionado = s.apply(s.tr.setSelection(NodeSelection.create(s.doc, pos)));
    const seis = selecionado.apply(mudarEspaco(selecionado, { pontos: 6 })!);
    expect(blocos(seis)[1]).toEqual({ tipo: "espaco", pontos: 6 });
    expect(espacoSelecionado(seis)?.tamanho).toEqual({ pontos: 6 });
    const meia = seis.apply(mudarEspaco(seis, { linhas: 0.5 })!);
    expect(blocos(meia)[1]).toEqual({ tipo: "espaco", linhas: 0.5 });
    expect(blocos(meia.apply(mudarEspaco(meia, { linhas: 2 })!))[1]).toEqual({ tipo: "espaco", linhas: 2 });
    expect(mudarEspaco(seis, { pontos: 100 })).toBeNull();
  });
});

describe("mudar o tipo do bloco sem perder nada (3m-1, decisão 25)", () => {
  const depois = (b: Bloco[], para: TipoDoTransformar, antes?: string, ate?: string) => {
    const s = estado(b, antes, ate);
    const r = transformar(s, para);
    if (!r) return null;
    return { blocos: blocos(s.apply(r.tr)), saiu: r.saiu, estado: s.apply(r.tr) };
  };
  const comTudo: Trecho[] = [{ texto: "Texto " }, { texto: "itálico", marcas: ["italico"] }, nota, { citacao }];

  it("o texto, as marcas, as notas e as citações vão junto, em todos os tipos", () => {
    for (const para of ["titulo1", "titulo5", "citacao", "lista", "listaNumerada"] as const) {
      const r = depois([{ tipo: "paragrafo", trechos: comTudo }], para, "Texto")!;
      const b = r.blocos[0];
      const trechos = b.tipo === "titulo" ? b.trechos : b.tipo === "citacaoLonga" ? b.paragrafos[0] : b.tipo === "lista" ? b.itens[0].trechos : [];
      expect(trechos, para).toEqual(comTudo);
      // E volta para Texto igual.
      const volta = transformar(r.estado, "texto")!;
      expect(blocos(r.estado.apply(volta.tr))).toEqual([{ tipo: "paragrafo", trechos: comTudo }]);
    }
  });

  it("três parágrafos selecionados viram uma citação de três parágrafos, e ela volta a ser três parágrafos", () => {
    const tres: Bloco[] = [{ tipo: "paragrafo", trechos: t("Art. 2º") }, { tipo: "paragrafo", trechos: t("Parágrafo único.") }, { tipo: "paragrafo", trechos: t("I - acesso.") }];
    const r = depois(tres, "citacao", "Art", "aces")!;
    expect(r.blocos).toEqual([{ tipo: "citacaoLonga", paragrafos: [t("Art. 2º"), t("Parágrafo único."), t("I - acesso.")] }]);
    // A seleção continua cobrindo o mesmo texto.
    expect(r.estado.doc.textBetween(r.estado.selection.from, r.estado.selection.to, "|")).toBe(". 2º|Parágrafo único.|I - aces");
    const volta = transformar(r.estado, "texto")!;
    expect(blocos(r.estado.apply(volta.tr))).toEqual(tres);
  });

  it("vários parágrafos viram vários títulos, ou uma lista com um item por parágrafo", () => {
    const dois: Bloco[] = [{ tipo: "paragrafo", trechos: t("Um") }, { tipo: "paragrafo", trechos: t("Dois") }];
    expect(depois(dois, "titulo2", "U", "Do")!.blocos).toEqual([{ tipo: "titulo", nivel: 2, trechos: t("Um") }, { tipo: "titulo", nivel: 2, trechos: t("Dois") }]);
    expect(depois(dois, "listaNumerada", "U", "Do")!.blocos).toEqual([{ tipo: "lista", sequencia: true, itens: [{ trechos: t("Um") }, { trechos: t("Dois") }] }]);
  });

  it("a citação de vários parágrafos vira uma lista com um item por parágrafo, e a lista vira parágrafos, com os subitens", () => {
    const lei: Bloco[] = [{ tipo: "citacaoLonga", paragrafos: [t("I"), t("II")] }];
    expect(depois(lei, "lista", "I")!.blocos).toEqual([{ tipo: "lista", sequencia: false, itens: [{ trechos: t("I") }, { trechos: t("II") }] }]);
    const lista: Bloco[] = [{ tipo: "lista", sequencia: false, itens: [{ trechos: t("a"), maisParagrafos: [t("a2")], subitens: [{ trechos: t("b") }] }] }];
    expect(depois(lista, "texto", "a")!.blocos).toEqual([
      { tipo: "paragrafo", trechos: t("a") },
      { tipo: "paragrafo", trechos: t("a2") },
      { tipo: "paragrafo", trechos: t("b") },
    ]);
  });

  it("entre as duas listas, só o marcador muda: os subitens e os parágrafos dos itens ficam, e o “só esta” perde só o marcador", () => {
    const lista: Bloco[] = [
      { tipo: "lista", sequencia: false, itens: [{ trechos: t("a"), maisParagrafos: [t("a2")], subitens: [{ trechos: t("b") }] }], excecoes: { "marcador sem sequência": "•", "recuo à esquerda": "2 cm" } },
    ];
    const r = depois(lista, "listaNumerada", "a")!;
    expect(r.blocos).toEqual([{ tipo: "lista", sequencia: true, itens: [{ trechos: t("a"), maisParagrafos: [t("a2")], subitens: [{ trechos: t("b") }] }], excecoes: { "recuo à esquerda": "2 cm" } }]);
    expect(r.saiu).toEqual([{ elemento: "listas", propriedades: ["marcador sem sequência"] }]);
  });

  it("o “só este” que vale no tipo novo fica; o que não vale sai e é contado", () => {
    const r = depois([{ tipo: "paragrafo", trechos: t("Centralizado"), excecoes: { alinhamento: "centralizado", "recuo da primeira linha": "nenhum" } }], "citacao", "Cen")!;
    expect(r.blocos).toEqual([{ tipo: "citacaoLonga", paragrafos: [t("Centralizado")], excecoes: { alinhamento: "centralizado" } }]);
    expect(r.saiu).toEqual([{ elemento: "paragrafo", propriedades: ["recuo da primeira linha"] }]);
    const titulo = depois([{ tipo: "titulo", nivel: 1, trechos: t("Sem número"), excecoes: { "numerar sozinho": "não" } }], "texto", "Sem")!;
    expect(titulo.blocos).toEqual([{ tipo: "paragrafo", trechos: t("Sem número") }]);
    expect(titulo.saiu).toEqual([{ elemento: "titulos.nivel1", propriedades: ["numerar sozinho"] }]);
  });

  it("figuras, tabelas e quebras no meio da seleção ficam como estão, e separam as citações", () => {
    const b: Bloco[] = [{ tipo: "paragrafo", trechos: t("Um") }, { tipo: "quebra" }, { tipo: "paragrafo", trechos: t("Dois") }];
    expect(depois(b, "citacao", "U", "Do")!.blocos).toEqual([
      { tipo: "citacaoLonga", paragrafos: [t("Um")] },
      { tipo: "quebra" },
      { tipo: "citacaoLonga", paragrafos: [t("Dois")] },
    ]);
  });

  it("nada a mudar quando o bloco já é do tipo pedido", () => {
    expect(depois([{ tipo: "titulo", nivel: 3, trechos: t("Já é") }], "titulo3", "Já")).toBeNull();
    expect(depois([{ tipo: "paragrafo", trechos: t("Texto") }], "texto", "Tex")).toBeNull();
  });

  it("o cursor fica no mesmo lugar do texto", () => {
    const r = depois([{ tipo: "paragrafo", trechos: t("Abcdef") }], "titulo2", "Abc")!;
    expect(r.estado.selection.$from.parentOffset).toBe(3);
    expect(r.estado.selection.$from.parent.type.name).toBe("heading");
  });
});

describe("o Espaço com ½ e “Outro…” (4b-5, decisão 18)", () => {
  it("os botões são meia linha e as linhas de 1 a 5; só as linhas têm tecla", () => {
    expect([...BOTOES_DO_ESPACO]).toEqual([0.5, 1, 2, 3, 4, 5]);
    expect(dicaDoBotaoDoEspaco(0.5)).toBe("Meia linha");
    expect(dicaDoBotaoDoEspaco(3)).toBe("3 linhas · tecla 3");
  });

  it("“Outro…” lê meia linha, linhas de meia em meia e pontos, como o modelo", () => {
    const tamanho = (t: string) => {
      const r = lerTamanhoDoEspaco(t);
      return r.ok ? r.tamanho : r.erro;
    };
    expect(tamanho("meia linha")).toEqual({ linhas: 0.5 });
    expect(tamanho("1,5 linha")).toEqual({ linhas: 1.5 });
    expect(tamanho("2 linhas")).toEqual({ linhas: 2 });
    expect(tamanho("6 pt")).toEqual({ pontos: 6 });
    expect(tamanho("7,5 pt")).toEqual({ pontos: 7.5 });
    // O número sozinho vale como linhas.
    expect(tamanho("1,5")).toEqual({ linhas: 1.5 });
    expect(tamanho("4")).toEqual({ linhas: 4 });
  });

  it("“Outro…” recusa o que o Espaço não guarda, com a mensagem de como escrever", () => {
    for (const ruim of ["", "   ", "0", "0 pt", "6 linhas", "1,3 linha", "80 pt", "muito", "2 cm", "nenhuma"]) {
      const r = lerTamanhoDoEspaco(ruim);
      expect(r.ok, ruim).toBe(false);
      if (!r.ok) expect(r.erro).toContain("meia linha a 5 linhas");
    }
  });

  it("o tamanho de “Outro…” entra no Espaço selecionado e volta igual ao arquivo", () => {
    const s = estado([{ tipo: "paragrafo", trechos: t("Antes.") }, { tipo: "espaco", linhas: 1 }]);
    const pos = s.doc.firstChild!.nodeSize;
    const selecionado = s.apply(s.tr.setSelection(NodeSelection.create(s.doc, pos)));
    const lido = lerTamanhoDoEspaco("1,5 linha");
    if (!lido.ok) throw new Error(lido.erro);
    const novo = selecionado.apply(mudarEspaco(selecionado, lido.tamanho)!);
    expect(blocos(novo)[1]).toEqual({ tipo: "espaco", linhas: 1.5 });
  });
});

