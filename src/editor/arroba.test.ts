// O "@" rápido e a citação escrita à mão, sem navegador: o que a lista mostra,
// como as setas e o Enter se comportam, e onde o editor reconhece "(Silva, 2019)".

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { consultaRapida, criarReconhecedor } from "../citacoes/rapida";
import type { Bloco, Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDoArroba, itensDoArroba, MAXIMO_NA_LISTA, obrasDoPontoEVirgula } from "./arroba";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ControleDoReconhecimento, reconhecidasNoDoc, transformarEmCitacao, trechoNoCursor } from "./reconhecer";

const referencias = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "testes", "prova", "referencias.json"), "utf8")) as Referencia[];
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const doc = (blocos: Bloco[]) => NoPM.fromJSON(esquema, editorDosBlocos(blocos));
const tecla = (key: string, extra: Partial<KeyboardEvent> = {}) => ({ key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra }) as KeyboardEvent;

describe("a lista do @", () => {
  it("mostra as obras que combinam e sempre as duas saídas fixas", () => {
    const itens = itensDoArroba(referencias, consultaRapida("costa"));
    expect(itens.filter((i) => i.tipo === "obra").length).toBeGreaterThan(0);
    expect(itens.slice(-2).map((i) => i.tipo)).toEqual(["janela", "cadastrar"]);
  });

  it("com muita obra, mostra algumas e diz quantas faltam (sem ser escolhível)", () => {
    const itens = itensDoArroba(referencias, consultaRapida(""));
    expect(itens.filter((i) => i.tipo === "obra")).toHaveLength(MAXIMO_NA_LISTA);
    const resto = itens.find((i) => i.tipo === "restantes");
    expect(resto).toEqual({ tipo: "restantes", quantas: referencias.length - MAXIMO_NA_LISTA });
  });

  it("sem nenhuma obra que combine, sobram só as saídas fixas", () => {
    const itens = itensDoArroba(referencias, consultaRapida("zzzzzz"));
    expect(itens.map((i) => i.tipo)).toEqual(["janela", "cadastrar"]);
  });
});

describe("as teclas da lista", () => {
  /**
   * Uma lista aberta como o editor a abre, com um editor de mentira: o que o
   * controle escreve no texto (o espaço da etapa da página) vai para `escrito`,
   * e o Suggestion de verdade reabriria a lista com o texto novo (`digitar`).
   */
  function aberto(busca: string, modo: "arroba" | "outra-obra" = "arroba") {
    const c = new ControleDoArroba(modo);
    c.lerReferencias = () => referencias;
    let escolhido: unknown = null;
    const escrito: string[] = [];
    let query = busca;
    const editor = {
      state: { doc: { resolve: () => ({ nodeBefore: null }) }, tr: { insertText: (t: string) => ({ inserido: t }) } },
      view: { dispatch: (tr: { inserido: string }) => escrito.push(tr.inserido) },
    };
    const abrir = () =>
      c.abrir({
        items: itensDoArroba(referencias, consultaRapida(query)),
        query,
        range: { from: 10, to: 11 + query.length },
        editor,
        command: (e: unknown) => (escolhido = e),
        clientRect: null,
      } as never);
    abrir();
    return {
      c,
      get itens() {
        return c.ler().itens;
      },
      escolhido: () => escolhido,
      escrito,
      /** O que o editor faria depois de a pessoa digitar `texto` (ou do espaço que o controle escreveu). */
      digitar: (texto: string) => {
        query += texto;
        abrir();
      },
    };
  }

  it("Enter numa obra sem página não insere: abre a etapa da página, com um espaço depois do que foi digitado", () => {
    const a = aberto("costa");
    expect(a.c.tecla(tecla("Enter"))).toBe(true);
    expect(a.escolhido()).toBeNull();
    expect(a.escrito).toEqual([" "]);
    a.digitar(" "); // o Suggestion reabre com "costa "
    expect(a.c.ler().etapaDaPagina).toBe(true);
    // Na etapa, a lista fica só com a obra escolhida.
    expect(a.itens.map((i) => i.tipo)).toEqual(["obra"]);
  });

  it("na etapa, Enter sem digitar nada insere a citação sem página", () => {
    const a = aberto("costa");
    a.c.tecla(tecla("Enter"));
    a.digitar(" ");
    a.c.tecla(tecla("Enter"));
    const e = a.escolhido() as { localizador?: unknown; item: { tipo: string } };
    expect(e.item.tipo).toBe("obra");
    expect(e.localizador).toBeUndefined();
  });

  it("na etapa, a página digitada entra junto no Enter (uma confirmação só)", () => {
    const a = aberto("costa");
    a.c.tecla(tecla("Enter"));
    a.digitar(" ");
    a.digitar("15");
    a.c.tecla(tecla("Enter"));
    expect((a.escolhido() as { localizador: unknown }).localizador).toEqual({ tipo: "pagina", valor: "15" });
  });

  it("na etapa, a obra escolhida fica mesmo se a busca digitada traria outra primeiro", () => {
    const a = aberto("co");
    a.c.tecla(tecla("ArrowDown"));
    const segunda = a.itens[a.c.ler().selecionado];
    expect(segunda.tipo).toBe("obra");
    a.c.tecla(tecla("Enter"));
    a.digitar(" ");
    a.digitar("7");
    a.c.tecla(tecla("Enter"));
    const e = a.escolhido() as { item: { referencia: { id: string } }; localizador: unknown };
    expect(e.item.referencia.id).toBe((segunda as { referencia: { id: string } }).referencia.id);
    expect(e.localizador).toEqual({ tipo: "pagina", valor: "7" });
  });

  it("digitar a página junto ('costa 15', 'costa art. 5', 'costa 3:20') insere de uma vez no primeiro Enter", () => {
    for (const [escrito, esperado] of [
      ["costa 15", { tipo: "pagina", valor: "15" }],
      ["costa art. 5", { tipo: "outro", rotulo: "art.", valor: "5" }],
      ["costa 3:20", { tipo: "outro", rotulo: "", valor: "3:20" }],
      ["costa, p. 15", { tipo: "pagina", valor: "15" }],
    ] as const) {
      const a = aberto(escrito);
      expect(a.c.tecla(tecla("Enter"))).toBe(true);
      expect((a.escolhido() as { localizador: unknown }).localizador).toEqual(esperado);
      expect(a.escrito).toEqual([]);
    }
  });

  it("Shift+Enter na primeira vez vale para a citação que sai da etapa (autor no texto)", () => {
    const a = aberto("costa");
    a.c.tecla(tecla("Enter", { shiftKey: true }));
    a.digitar(" ");
    a.c.tecla(tecla("Enter"));
    expect((a.escolhido() as { autorNoTexto: boolean }).autorNoTexto).toBe(true);
  });

  it("a etapa acaba quando a lista fecha (Esc, ou apagar o @)", () => {
    const a = aberto("costa");
    a.c.tecla(tecla("Enter"));
    a.digitar(" ");
    expect(a.c.ler().etapaDaPagina).toBe(true);
    a.c.fechar();
    expect(a.c.ler().etapaDaPagina).toBe(false);
  });

  it("'Janela completa' e 'Cadastrar' não passam pela etapa", () => {
    const a = aberto("costa");
    const k = a.itens.findIndex((i) => i.tipo === "janela");
    a.c.confirmar(k);
    expect((a.escolhido() as { item: { tipo: string } }).item.tipo).toBe("janela");
  });

  it("no ';' a etapa também vale, e a obra que já está na citação não aparece", () => {
    const a = aberto("costa", "outra-obra");
    a.c.tecla(tecla("Enter"));
    expect(a.escrito).toEqual([" "]);
  });

  it("sem obra que combine, Enter e Tab não são tomados (Enter continua sendo quebra de parágrafo)", () => {
    const a = aberto("zzzzzz");
    expect(a.c.ler().selecionado).toBe(-1);
    expect(a.c.tecla(tecla("Enter"))).toBe(false);
    expect(a.c.tecla(tecla("Tab"))).toBe(false);
    expect(a.escolhido()).toBeNull();
  });

  it("as setas pulam a linha 'e mais N' e dão a volta", () => {
    const a = aberto("");
    const idx = a.itens.map((i) => i.tipo);
    expect(idx[MAXIMO_NA_LISTA]).toBe("restantes");
    for (let k = 0; k < MAXIMO_NA_LISTA - 1; k++) a.c.tecla(tecla("ArrowDown"));
    expect(a.c.ler().selecionado).toBe(MAXIMO_NA_LISTA - 1);
    a.c.tecla(tecla("ArrowDown"));
    expect(a.itens[a.c.ler().selecionado].tipo).toBe("janela");
    a.c.tecla(tecla("ArrowUp"));
    expect(a.c.ler().selecionado).toBe(MAXIMO_NA_LISTA - 1);
  });

  it("fechada, não toma tecla nenhuma", () => {
    const c = new ControleDoArroba();
    expect(c.tecla(tecla("Enter"))).toBe(false);
  });
});

describe("reconhecer a citação escrita à mão no texto", () => {
  const reconhecer = criarReconhecedor(referencias);

  it("acha o trecho com as posições certas, mesmo depois de uma citação já feita no parágrafo", () => {
    const d = doc([
      {
        tipo: "paragrafo",
        trechos: [
          { texto: "Como visto " },
          { citacao: { tipo: "parenteses", obras: [{ referencia: "costa2021" }] } },
          { texto: " e em (Silva, 2019), a regra vale." },
        ],
      },
    ]);
    const achadas = reconhecidasNoDoc(d, reconhecer);
    expect(achadas).toHaveLength(1);
    expect(d.textBetween(achadas[0].de, achadas[0].ate)).toBe("(Silva, 2019)");
    expect(achadas[0].citacao).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva2019" }] });
  });

  it("não procura em títulos", () => {
    const d = doc([{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Sobre (Silva, 2019)" }] }]);
    expect(reconhecidasNoDoc(d, reconhecer)).toEqual([]);
  });

  it("transformar troca o texto pela citação e o cursor fica depois dela", () => {
    const e = EditorState.create({ schema: esquema, doc: doc([{ tipo: "paragrafo", trechos: [{ texto: "Veja (Silva, 2019)" }] }]) });
    const [t] = reconhecidasNoDoc(e.doc, reconhecer);
    const novo = e.apply(transformarEmCitacao(e, t));
    expect(blocosDoEditor(novo.doc.toJSON())).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "Veja " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } }] },
    ]);
    expect(novo.selection.from).toBe(t.de + 1);
  });

  it("o aviso vale com o cursor dentro do trecho ou logo no fim, e some se a pessoa pediu para ignorar", () => {
    const d = doc([{ tipo: "paragrafo", trechos: [{ texto: "Veja (Silva, 2019) agora" }] }]);
    const trechos = reconhecidasNoDoc(d, reconhecer);
    const { de, ate } = trechos[0];
    expect(trechoNoCursor(trechos, ate, [])).not.toBeNull();
    expect(trechoNoCursor(trechos, de + 3, [])).not.toBeNull();
    expect(trechoNoCursor(trechos, ate + 3, [])).toBeNull();
    expect(trechoNoCursor(trechos, ate, [{ de, ate }])).toBeNull();
  });

  it("o reconhecedor só é refeito quando a lista de obras muda", () => {
    const c = new ControleDoReconhecimento();
    let lista = referencias;
    c.lerReferencias = () => lista;
    const a = c.reconhecedor();
    expect(c.reconhecedor()).toBe(a);
    lista = [...referencias];
    expect(c.reconhecedor()).not.toBe(a);
  });
});

describe('o ";" que acrescenta outra obra à citação', () => {
  const sobrenome = (r: Referencia) => (r.autores[0] as { sobrenome?: string; instituicao?: string }).sobrenome ?? (r.autores[0] as { instituicao?: string }).instituicao ?? "";

  it("só abre com o começo do sobrenome do primeiro autor; busca vazia ou solta não abre", () => {
    expect(obrasDoPontoEVirgula(referencias, "")).toEqual([]);
    expect(obrasDoPontoEVirgula(referencias, "   ")).toEqual([]);
    expect(obrasDoPontoEVirgula(referencias, "zzzzzz")).toEqual([]);
    const costa = obrasDoPontoEVirgula(referencias, "cos");
    expect(costa.length).toBeGreaterThan(0);
    for (const r of costa) expect(sobrenome(r).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")).toMatch(/^cos/);
  });

  it("não oferece de novo a obra que já está na citação", () => {
    const todas = obrasDoPontoEVirgula(referencias, "cos");
    const primeira = todas[0].id;
    const sem = obrasDoPontoEVirgula(referencias, "cos", new Set([primeira]));
    expect(sem.map((r) => r.id)).not.toContain(primeira);
    expect(sem).toHaveLength(todas.length - 1);
  });

  it("o controle do ';' tem o seu modo e o do '@' continua igual", () => {
    expect(new ControleDoArroba("outra-obra").modo).toBe("outra-obra");
    expect(new ControleDoArroba().modo).toBe("arroba");
  });
});
