// Etapa 3m-2: mudar o tipo do bloco no jeito do Notion (decisão 25): os atalhos
// Ctrl+Shift+1 a 8 e P, a digitação no começo da linha, o menu de estilo, o
// "Transformar em…" do ⚙, o aviso das exceções que saem, o Espaço com os cinco
// tamanhos e a dica da linha vazia.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getSchema, resolveExtensions } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { ATALHO_DO_TIPO, COMECO_DA_LINHA, fraseDoQueSaiu, tipoDaDigitacao, tipoDoAtalho, TIPOS_POR_NUMERO, type TeclaDoTipo } from "./atalhos-do-tipo";
import { TIPOS_DE_BLOCO, TIPOS_DO_MENU } from "./blocos";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { DICA_DA_ITEM_VAZIO, DICA_DA_LINHA_VAZIA, dicaDoItemVazio, DICA_DO_ESPACO, enterNaCitacao, inicioDoTextoDeBaixo, linhaVaziaEntreBlocos, rotuloDoTamanhoDoEspaco, sairParaOProximo } from "./fluidez";
import { blocoAjustavel, linhasDaJanelinha } from "./janelinha";
import { ListaDeTipos, TransformarEm } from "./MenuDoTipo";
import { ehTransformavel, META_DO_TRANSFORMAR, transformar, TIPOS_DO_TRANSFORMAR, type MarcaDoTransformar, type TipoDoTransformar } from "./transformar";
import { carregarModelo } from "../../scripts/prova-lib";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco, Trecho } from "../documento/modelo";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const extensoes = extensoesDoApud(new ControleDaBarra());
const esquema = getSchema(extensoes);
const t = (texto: string): Trecho[] => [{ texto }];
const tecla = (code: string, mais: Partial<TeclaDoTipo> = {}): TeclaDoTipo => ({ code, ctrlKey: true, shiftKey: true, altKey: false, metaKey: false, ...mais });
const estado = (blocos: Bloco[], posicao?: number) => {
  const doc = NoPM.fromJSON(esquema, editorDosBlocos(blocos));
  doc.check();
  return EditorState.create({ doc, schema: esquema, selection: posicao === undefined ? TextSelection.atStart(doc) : TextSelection.create(doc, posicao) });
};

describe("os atalhos Ctrl+Shift+número", () => {
  it("0 é o Parágrafo, 1 a 5 os Títulos, 6 a Citação longa, 7 a Lista e 8 a Lista em sequência", () => {
    const esperado = ["texto", "titulo1", "titulo2", "titulo3", "titulo4", "titulo5", "citacao", "lista", "listaNumerada"];
    esperado.forEach((tipo, n) => expect(tipoDoAtalho(tecla(`Digit${n}`)), `Digit${n}`).toBe(tipo));
    expect([...TIPOS_POR_NUMERO]).toEqual(esperado);
    expect(TIPOS_POR_NUMERO).toEqual(TIPOS_DO_TRANSFORMAR);
  });

  it("o Parágrafo também tem a letra P, porque o Windows pode engolir o Ctrl+Shift+0", () => {
    expect(tipoDoAtalho(tecla("KeyP"))).toBe("texto");
    expect(tipoDoAtalho(tecla("Digit0"))).toBe("texto");
    expect(tipoDoAtalho(tecla("KeyP", { altKey: true }))).toBeNull(); // Alt+P é a Prévia
    expect(tipoDoAtalho(tecla("KeyP", { shiftKey: false }))).toBeNull(); // Ctrl+P é imprimir
  });

  it("usa o código da tecla, então vale em qualquer teclado (Shift+6 é tecla morta no ABNT2)", () => {
    expect(tipoDoAtalho({ ...tecla("Digit6"), ...{ key: "¨" } } as TeclaDoTipo)).toBe("citacao");
  });

  it("só vale com Ctrl+Shift: sem um deles, com Alt (AltGr), com Cmd, repetindo ou com o 9", () => {
    expect(tipoDoAtalho(tecla("Digit1", { ctrlKey: false }))).toBeNull();
    expect(tipoDoAtalho(tecla("Digit1", { shiftKey: false }))).toBeNull();
    expect(tipoDoAtalho(tecla("Digit1", { altKey: true }))).toBeNull();
    expect(tipoDoAtalho(tecla("Digit1", { metaKey: true }))).toBeNull();
    expect(tipoDoAtalho(tecla("Digit1", { repeat: true }))).toBeNull();
    expect(tipoDoAtalho(tecla("Digit9"))).toBeNull();
    expect(tipoDoAtalho(tecla("KeyA"))).toBeNull();
    expect(tipoDoAtalho(tecla("Numpad1"))).toBeNull();
  });

  it("o atalho escrito de cada tipo bate com o número", () => {
    expect(ATALHO_DO_TIPO.texto).toBe("Ctrl+Shift+P");
    expect(ATALHO_DO_TIPO.titulo3).toBe("Ctrl+Shift+3");
    expect(ATALHO_DO_TIPO.citacao).toBe("Ctrl+Shift+6");
    expect(ATALHO_DO_TIPO.lista).toBe("Ctrl+Shift+7");
    expect(ATALHO_DO_TIPO.listaNumerada).toBe("Ctrl+Shift+8");
  });

  it("os atalhos de fábrica que brigavam com a decisão 25 foram desligados", () => {
    const resolvidas = resolveExtensions(extensoes);
    const teclas = new Set<string>();
    for (const e of resolvidas) {
      const f = e.config.addKeyboardShortcuts;
      if (!f) continue;
      const mapa = (f as (this: unknown) => Record<string, unknown>).call({ name: e.name, options: e.options, storage: e.storage, editor: {}, type: null, parent: undefined });
      Object.keys(mapa).forEach((k) => teclas.add(k));
    }
    for (const k of ["Mod-Alt-0", "Mod-Alt-1", "Mod-Alt-2", "Mod-Alt-3", "Mod-Alt-4", "Mod-Alt-5", "Mod-Shift-7", "Mod-Shift-8"]) expect(teclas.has(k), k).toBe(false);
  });
});

describe("a digitação no começo da linha", () => {
  it("# a ##### são os títulos, - a lista, 1. a lista em sequência, aspas a citação longa", () => {
    expect(["# ", "## ", "### ", "#### ", "##### "].map(tipoDaDigitacao)).toEqual(["titulo1", "titulo2", "titulo3", "titulo4", "titulo5"]);
    expect(["- ", "+ ", "* "].map(tipoDaDigitacao)).toEqual(["lista", "lista", "lista"]);
    expect(tipoDaDigitacao("1. ")).toBe("listaNumerada");
    expect(['" ', "“ ", "” ", "« "].map(tipoDaDigitacao)).toEqual(["citacao", "citacao", "citacao", "citacao"]);
  });

  it("não vale sem o espaço, com seis #, com outro número ou com texto antes", () => {
    for (const x of ["#", "###### ", "2. ", "1.", "a# ", "- a", "#  ", "-", '"']) expect(tipoDaDigitacao(x), x).toBeNull();
  });

  it("o molde e a conta concordam", () => {
    for (const x of ["# ", "##### ", "- ", "1. ", '" ', "###### ", "2. ", "oi "]) expect(COMECO_DA_LINHA.test(x), x).toBe(tipoDaDigitacao(x) !== null);
  });

  it("apaga o que foi digitado e muda o tipo na mesma jogada, sem perder o texto (e o Ctrl+Z volta tudo)", () => {
    const s = estado([{ tipo: "paragrafo", trechos: t("# Introdução") }], 3);
    const tr = s.tr.delete(1, 3);
    const r = transformar(s, "titulo1", tr)!;
    expect(r.tr).toBe(tr);
    expect(blocosDoEditor(s.apply(r.tr).doc.toJSON())).toEqual([{ tipo: "titulo", nivel: 1, trechos: t("Introdução") }]);
  });
});

describe("o aviso das exceções que saem", () => {
  it("uma só: no singular, com o nome da propriedade e do tipo novo", () => {
    expect(fraseDoQueSaiu([{ propriedades: ["numerar"] }], "texto")).toBe("Saiu o “só este” de numerar, que não vale no Parágrafo. Ctrl+Z volta.");
  });
  it("várias: no plural, sem repetir, juntando com vírgula e “e”", () => {
    expect(fraseDoQueSaiu([{ propriedades: ["alinhamento", "tamanho"] }, { propriedades: ["tamanho", "recuo"] }], "citacao")).toBe("Saíram os “só este” de alinhamento, tamanho e recuo, que não valem na Citação longa. Ctrl+Z volta.");
    expect(fraseDoQueSaiu([{ propriedades: ["a", "b"] }], "lista")).toBe("Saíram os “só este” de a e b, que não valem na Lista. Ctrl+Z volta.");
  });
  it("não diz nada quando nada saiu", () => {
    expect(fraseDoQueSaiu([], "texto")).toBe("");
    expect(fraseDoQueSaiu([{ propriedades: [] }], "texto")).toBe("");
  });

  it("o transformar leva na marca o tipo novo e o que saiu (a tela avisa por ela)", () => {
    const s = estado([{ tipo: "paragrafo", trechos: t("Centralizado"), excecoes: { "recuo da primeira linha": "nenhum" } }], 3);
    const r = transformar(s, "citacao")!;
    const marca = r.tr.getMeta(META_DO_TRANSFORMAR) as MarcaDoTransformar;
    expect(marca.para).toBe("citacao");
    expect(marca.saiu).toEqual(r.saiu);
    expect(marca.saiu.length).toBeGreaterThan(0);
    expect(fraseDoQueSaiu(marca.saiu, marca.para)).toContain("Citação longa");
    // Sem exceções, a marca vai com a lista vazia (e a tela não avisa).
    const sem = transformar(estado([{ tipo: "paragrafo", trechos: t("Oi") }], 2), "lista")!;
    expect((sem.tr.getMeta(META_DO_TRANSFORMAR) as MarcaDoTransformar).saiu).toEqual([]);
  });
});

describe("o menu de estilo e o Transformar em…", () => {
  it("o menu tem os nove tipos, na ordem do atalho, cada um com o atalho escrito", () => {
    expect(TIPOS_DO_MENU.map((x) => x.para)).toEqual([...TIPOS_POR_NUMERO]);
    expect(TIPOS_DO_MENU.map((x) => x.atalho)).toEqual(TIPOS_POR_NUMERO.map((_, n) => (n === 0 ? "Ctrl+Shift+P" : `Ctrl+Shift+${n}`)));
    expect(TIPOS_DO_MENU[0].rotulo).toBe("Parágrafo");
  });

  it("a lista da “/” mostra o atalho dos tipos que têm; Espaço e Quebra de página também", () => {
    const por = (id: string) => TIPOS_DE_BLOCO.find((x) => x.id === id)!;
    expect(TIPOS_DE_BLOCO.filter((x) => x.para).map((x) => x.atalho ?? ATALHO_DO_TIPO[x.para!])).toHaveLength(TIPOS_DO_MENU.length);
    expect(por("espaco").atalho).toBe("Ctrl+Shift+Enter");
    expect(por("quebra").atalho).toBe("Ctrl+Enter");
  });

  it("a lista desenha os nove tipos, marca o de agora e escreve o atalho ao lado", () => {
    const html = renderToStaticMarkup(<ListaDeTipos tipoAtual="titulo2" aoEscolher={() => {}} aoFechar={() => {}} comFoco={false} rotulo="Estilo do bloco" />);
    expect(html.match(/role="menuitemradio"/g)).toHaveLength(9);
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(html).toContain("Ctrl+Shift+2");
    expect(html).toContain("Citação longa");
    expect(html).toContain("Lista em sequência");
  });

  it("o “Transformar em…” do ⚙ começa fechado, só com o botão", () => {
    const html = renderToStaticMarkup(<TransformarEm tipoAtual="texto" aoEscolher={() => {}} />);
    expect(html).toContain("Transformar em");
    expect(html).not.toContain('role="menuitemradio"');
  });

  it("só os blocos que mudam de tipo têm o menu (figura, tabela e Espaço não)", () => {
    const s = estado([{ tipo: "paragrafo", trechos: t("a") }, { tipo: "espaco", linhas: 2 }, { tipo: "citacaoLonga", paragrafos: [t("c")] }]);
    expect(ehTransformavel(s.doc.child(0))).toBe(true);
    expect(ehTransformavel(s.doc.child(1))).toBe(false);
    expect(ehTransformavel(s.doc.child(2))).toBe(true);
    expect(ehTransformavel(undefined)).toBe(false);
  });
});

describe("a citação longa na janelinha: o recuo dos parágrafos seguintes", () => {
  const linhas = (paragrafos: Trecho[][], modelo = abnt) => {
    const s = estado([{ tipo: "citacaoLonga", paragrafos }]);
    return linhasDaJanelinha(modelo, "disciplina", blocoAjustavel(s.doc.child(0))!, "todos");
  };
  const rotulos = (l: ReturnType<typeof linhas>) => l.map((x) => x.rotulo);

  it("só aparece quando a citação tem dois ou mais parágrafos", () => {
    expect(rotulos(linhas([t("Um.")]))).not.toContain("Recuo dos parágrafos seguintes");
    expect(rotulos(linhas([t("Um."), t("Dois.")]))).toContain("Recuo dos parágrafos seguintes");
    expect(rotulos(linhas([t("Um."), t("Dois.")], apa))).toContain("Recuo dos parágrafos seguintes");
  });
});

describe("o Espaço e a linha vazia", () => {
  it("o texto de cada tamanho diz a tecla", () => {
    expect(rotuloDoTamanhoDoEspaco(1)).toBe("1 linha · tecla 1");
    expect(rotuloDoTamanhoDoEspaco(4)).toBe("4 linhas · tecla 4");
    expect(DICA_DO_ESPACO).toContain("1 a 5");
  });

  it("a dica da linha vazia só vale num parágrafo vazio entre dois blocos", () => {
    const vazio: Bloco = { tipo: "paragrafo", trechos: [] };
    const a: Bloco = { tipo: "paragrafo", trechos: t("a") };
    const entre = estado([a, vazio, a]);
    expect(linhaVaziaEntreBlocos(entre.doc, entre.doc.child(0).nodeSize)).toBe(true);
    // No começo, no fim, com texto ou num título: não.
    const comeco = estado([vazio, a]);
    expect(linhaVaziaEntreBlocos(comeco.doc, 0)).toBe(false);
    const fim = estado([a, vazio]);
    expect(linhaVaziaEntreBlocos(fim.doc, fim.doc.child(0).nodeSize)).toBe(false);
    expect(linhaVaziaEntreBlocos(entre.doc, 0)).toBe(false);
    const titulo = estado([a, { tipo: "titulo", nivel: 1, trechos: [] }, a]);
    expect(linhaVaziaEntreBlocos(titulo.doc, titulo.doc.child(0).nodeSize)).toBe(false);
    expect(DICA_DA_LINHA_VAZIA).toContain("Ctrl+Shift+Enter");
  });
});

describe("mudar de tipo não perde nada (resumo)", () => {
  it("passa por todos os tipos e volta ao Parágrafo igual, com o cursor no mesmo lugar", () => {
    const original: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Um " }, { texto: "teste", marcas: ["italico"] }, { texto: " longo." }] }];
    let s = estado(original, 5);
    for (const para of ["titulo1", "titulo5", "citacao", "lista", "listaNumerada", "texto"] as TipoDoTransformar[]) {
      const r = transformar(s, para)!;
      expect(r, para).not.toBeNull();
      s = s.apply(r.tr);
      expect(s.doc.textBetween(s.selection.from, s.selection.to), para).toBe("");
      expect(s.doc.textBetween(0, s.selection.from, "\n", "\n").endsWith("Um t"), para).toBe(true);
    }
    expect(blocosDoEditor(s.doc.toJSON())).toEqual(original);
  });
});

describe("sair da lista, da citação e do título para o parágrafo de baixo", () => {
  const a: Bloco = { tipo: "paragrafo", trechos: t("fim") };
  const lista = (...itens: string[]): Bloco => ({ tipo: "lista", sequencia: false, itens: itens.map((i) => ({ trechos: t(i) })) });
  /** A posição do começo do texto do N-ésimo bloco de cima (dentro dele, na marca de texto). */
  const posDoFimDoItemVazio = (st: EditorState) => {
    let alvo = -1;
    st.doc.descendants((no, pos) => {
      if (no.type.name === "paragraph" && no.content.size === 0 && alvo < 0) alvo = pos + 1;
    });
    return alvo;
  };

  it("a dica do item vazio diz como sair", () => {
    expect(DICA_DA_ITEM_VAZIO).toContain("Enter sai da lista");
    expect(DICA_DA_ITEM_VAZIO).toContain("Alt+Enter");
  });

  it("a dica aparece só com o cursor no item vazio", () => {
    const vazio = estado([{ tipo: "lista", sequencia: false, itens: [{ trechos: t("a") }, { trechos: [] }] }]);
    const cursor = EditorState.create({ doc: vazio.doc, selection: TextSelection.create(vazio.doc, posDoFimDoItemVazio(vazio)) });
    expect(dicaDoItemVazio(cursor).find().length).toBe(1);
    expect(dicaDoItemVazio(vazio).find().length).toBe(0); // cursor no item com texto
  });

  it("inicioDoTextoDeBaixo: só vale se embaixo houver parágrafo ou título", () => {
    const st = estado([lista("x"), a]);
    expect(inicioDoTextoDeBaixo(st.doc, st.doc.child(0).nodeSize)).toBe(st.doc.child(0).nodeSize + 1);
    const fim = estado([lista("x")]);
    expect(inicioDoTextoDeBaixo(fim.doc, fim.doc.child(0).nodeSize)).toBeNull();
    const espaco = estado([lista("x"), { tipo: "espaco", linhas: 1 } as Bloco]);
    expect(inicioDoTextoDeBaixo(espaco.doc, espaco.doc.child(0).nodeSize)).toBeNull();
  });

  it("Alt+Enter na lista vai para o começo do parágrafo de baixo, sem criar nada", () => {
    const st = estado([lista("um", "dois"), a], 4);
    const tr = sairParaOProximo(st)!;
    const novo = st.apply(tr);
    expect(novo.doc.childCount).toBe(2);
    expect(novo.selection.$from.parent.textContent).toBe("fim");
    expect(novo.selection.$from.parentOffset).toBe(0);
  });

  it("Alt+Enter no último bloco cria um parágrafo novo embaixo", () => {
    const st = estado([lista("um", "dois")], 4);
    const novo = st.apply(sairParaOProximo(st)!);
    expect(novo.doc.childCount).toBe(2);
    expect(novo.doc.child(1).type.name).toBe("paragraph");
    expect(novo.doc.child(1).content.size).toBe(0);
    expect(novo.selection.$from.parent).toBe(novo.doc.child(1));
  });

  it("Alt+Enter antes de um Espaço cria o parágrafo antes dele (não entra nele)", () => {
    const st = estado([a, { tipo: "espaco", linhas: 2 } as Bloco], 2);
    const novo = st.apply(sairParaOProximo(st)!);
    expect(novo.doc.childCount).toBe(3);
    expect(novo.doc.child(1).type.name).toBe("paragraph");
    expect(novo.doc.child(2).type.name).toBe("espaco");
  });

  it("Alt+Enter num título vai para o parágrafo de baixo e numa citação longa também", () => {
    const st = estado([{ tipo: "titulo", nivel: 1, trechos: t("T") }, a], 2);
    expect(st.apply(sairParaOProximo(st)!).selection.$from.parent.textContent).toBe("fim");
    const c = estado([{ tipo: "citacaoLonga", paragrafos: [t("c1"), t("c2")] } as Bloco, a], 3);
    expect(c.apply(sairParaOProximo(c)!).selection.$from.parent.textContent).toBe("fim");
  });

  it("Enter na citação longa, no parágrafo vazio do fim, vai ao texto que já existe embaixo (sem linha vazia)", () => {
    const base = estado([{ tipo: "citacaoLonga", paragrafos: [t("c1"), []] } as Bloco, a]);
    const st = EditorState.create({ doc: base.doc, selection: TextSelection.create(base.doc, posDoFimDoItemVazio(base)) });
    const novo = st.apply(enterNaCitacao(st)!);
    expect(novo.doc.childCount).toBe(2);
    expect(novo.selection.$from.parent.textContent).toBe("fim");
    expect(novo.selection.$from.parentOffset).toBe(0);
  });

  it("Enter na citação longa, no parágrafo vazio do fim, sem nada embaixo, cria o parágrafo (como antes)", () => {
    const base = estado([{ tipo: "citacaoLonga", paragrafos: [t("c1"), []] } as Bloco]);
    const st = EditorState.create({ doc: base.doc, selection: TextSelection.create(base.doc, posDoFimDoItemVazio(base)) });
    const novo = st.apply(enterNaCitacao(st)!);
    expect(novo.doc.childCount).toBe(2);
    expect(novo.doc.child(1).type.name).toBe("paragraph");
  });
});
