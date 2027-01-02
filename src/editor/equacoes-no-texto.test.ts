// @vitest-environment jsdom
// As fórmulas e as equações no editor (R27a-1), antes de haver a tela delas: copiar, colar, desfazer, localizar e apontar não
// podem perder nenhuma.

import { Editor } from "@tiptap/core";
import { DOMParser } from "@tiptap/pm/model";
import { undo } from "@tiptap/pm/history";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import type { Bloco, Equacao } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos, NO_DA_AUTORIA_DA_EPIGRAFE, NO_DA_EPIGRAFE, NO_DA_EQUACAO, NO_DA_FORMULA, NO_DA_PALAVRA_DO_TERMO } from "../documento/tiptap";
import { comValeEmTudo } from "../documento/atalhos";
import type { Atalho } from "../equacoes/atalhos";
import { ligarOsAtalhosDoTrabalho } from "./atalhos-no-texto";
import { colarPeloMenu } from "./colar";
import { codigoDaFormula, comEquacoesNaFrase } from "./equacoes-no-texto";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { acharNoTexto, contarOsDeFora, fraseDosDeFora, podeTrocar, substituirTodos, type LeituraDasPecas } from "./localizar";

const abertos: Editor[] = [];
afterEach(() => abertos.splice(0).forEach((e) => e.destroy()));
const novo = (blocos: Bloco[]) => {
  const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  abertos.push(editor);
  return editor;
};
const blocos = (e: Editor) => blocosDoEditor(e.getJSON());
const copiar = (e: Editor, de = 0, ate = e.state.doc.content.size) => {
  e.view.dispatch(e.state.tr.setSelection(TextSelection.between(e.state.doc.resolve(de), e.state.doc.resolve(ate))));
  if (de === 0 && ate === e.state.doc.content.size) e.commands.selectAll();
  const { dom, text } = e.view.serializeForClipboard(e.state.doc.slice(de, ate));
  return { html: dom.innerHTML, texto: text };
};

const NA_FRASE: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Com " }, { formula: "\\frac{1}{2} \\text{ de \"#x\" <b>}" }, { texto: " vale." }] };
const DE_LINHAS: Equacao = { tipo: "equacao", id: "eq-todo", formula: "a &= 1 \\\\ b &= 2", numeracao: "linhas", linhas: [{ semNumero: true }, { id: "eq-b" }] };
const REFERENCIA: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Ver a " }, { referenciaCruzada: { alvo: "eq-b" } }] };

describe("copiar e colar", () => {
  it("noutro trabalho, volta igual; para outro programa, vai o código", () => {
    const dados = copiar(novo([NA_FRASE, DE_LINHAS, REFERENCIA]));
    expect(dados.texto).toContain('Com \\frac{1}{2} \\text{ de "#x" <b>} vale.');
    expect(dados.texto).toContain("a &= 1 \\\\ b &= 2");
    const b = novo([{ tipo: "paragrafo", trechos: [] }]);
    expect(colarPeloMenu(b, dados, false)).toBe(true);
    // O código do conjunto, que ninguém aponta, não vem; o da linha apontada, sim.
    const { id: _, ...semId } = DE_LINHAS;
    expect(blocos(b).filter((x) => x.tipo !== "paragrafo" || x.trechos.length)).toEqual([NA_FRASE, semId, REFERENCIA]);
  });

  it("no mesmo trabalho, a cópia não rouba a referência da original", () => {
    const e = novo([DE_LINHAS, REFERENCIA, { tipo: "paragrafo", trechos: [] }]);
    const dados = copiar(e, 0, e.state.doc.child(0).nodeSize);
    e.commands.focus("end");
    expect(colarPeloMenu(e, dados, false)).toBe(true);
    const equacoes = blocos(e).filter((b) => b.tipo === "equacao");
    expect(equacoes).toEqual([DE_LINHAS, { tipo: "equacao", formula: DE_LINHAS.formula, numeracao: "linhas", linhas: [{ semNumero: true }] }]);
  });

  it("um HTML de fora com atributos estranhos não estraga a equação", () => {
    const e = novo([{ tipo: "paragrafo", trechos: [] }]);
    const div = document.createElement("div");
    div.innerHTML = '<div data-equacao="x" data-numeracao="[1,2]" data-linhas="{&quot;id&quot;:5}">x</div><p><span data-formula="">vazia</span></p>';
    e.view.dispatch(e.state.tr.replaceSelection(DOMParser.fromSchema(e.schema).parseSlice(div)));
    expect(blocos(e)).toContainEqual({ tipo: "equacao", formula: "x" });
    expect(JSON.stringify(blocos(e))).toContain("vazia");
  });

  it("onde só cabe uma linha, a equação em linha própria vira a fórmula na frase", () => {
    const e = novo([DE_LINHAS]);
    const fatia = comEquacoesNaFrase(e.state.doc.slice(0, e.state.doc.content.size));
    expect(fatia.content.toJSON()).toEqual([{ type: "paragraph", content: [{ type: NO_DA_FORMULA, attrs: { formula: DE_LINHAS.formula, vale: null } }] }].map((x) => expect.objectContaining({ type: x.type, content: x.content })));
  });
});

describe("copiar uma fórmula com um atalho da pessoa (R27e-1)", () => {
  const R = { nome: "R", valor: "\\mathbb{R}" };
  const COM_ATALHO: Bloco[] = [
    { tipo: "paragrafo", trechos: [{ texto: "Em " }, { formula: "x \\in \\R" }, { nota: { trechos: [{ texto: "Ou " }, { formula: "\\R^2" }] } }] },
    { tipo: "equacao", formula: "\\R^n" },
    // R27o-3: o título curto da lista vai num atributo da tabela.
    { tipo: "tabela", titulo: [{ texto: "T" }], tituloCurto: [{ texto: "Em " }, { formula: "\\R" }], fonte: [], cabecalho: 0, linhas: [[[{ texto: "a" }]]] },
  ];
  /** Copia no trabalho que tem `\\R` e cola num com estes atalhos. */
  const colarEm = (atalhos: readonly Atalho[]) => {
    let daqui: readonly Atalho[] = [R];
    const soltar = ligarOsAtalhosDoTrabalho(() => daqui);
    const dados = copiar(novo(comValeEmTudo(COM_ATALHO, [R])));
    daqui = atalhos;
    const b = novo([{ tipo: "paragrafo", trechos: [] }]);
    expect(colarPeloMenu(b, dados, false)).toBe(true);
    const colado = blocos(b).filter((x) => x.tipo !== "paragrafo" || x.trechos.length);
    soltar();
    return { dados, colado };
  };
  const POR_EXTENSO: Bloco[] = JSON.parse(JSON.stringify(COM_ATALHO).replace(/\\\\R/g, "\\\\mathbb{R}"));

  it("para fora do programa e para um trabalho sem o atalho, ou com outro de mesmo nome, vai por extenso", () => {
    expect(colarEm([]).colado).toEqual(POR_EXTENSO);
    expect(colarEm([{ nome: "R", valor: "\\mathrm{R}" }]).colado).toEqual(POR_EXTENSO);
    expect(colarEm([]).dados.texto).toContain("Em x \\in \\mathbb{R}");
    expect(colarEm([]).dados.texto).not.toMatch(/\\R(?![a-zA-Z])/);
  });

  it("para um trabalho com o mesmo atalho, ele continua atalho", () => {
    expect(colarEm([R]).colado).toEqual(comValeEmTudo(COM_ATALHO, [R]));
  });
});

describe("onde a fórmula não cabe, ela entra como o código, e nunca some (a revisão de fora)", () => {
  const FORMULA_SO: Bloco = { tipo: "paragrafo", trechos: [{ texto: "vale " }, { formula: "x^2" }] };
  const daFonte = () => copiar(novo([FORMULA_SO]));
  const cursorEm = (e: Editor, tipo: string) => {
    let onde = -1;
    e.state.doc.descendants((no, pos) => {
      if (onde < 0 && no.type.name === tipo) onde = pos + 1;
    });
    e.commands.setTextSelection(onde);
  };

  it("na frase e na autoria da epígrafe, e no termo do glossário", () => {
    const epigrafe: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: "Frase " }]], autoria: "" };
    for (const [bloco, tipo] of [[epigrafe, "paragraph"], [epigrafe, NO_DA_AUTORIA_DA_EPIGRAFE], [{ tipo: "glossario", termos: [{ termo: "", definicao: [] }] }, NO_DA_PALAVRA_DO_TERMO]] as unknown as [Bloco, string][]) {
      for (const dados of [daFonte(), copiar(novo([{ tipo: "equacao", formula: "x^2" }]))]) {
        const e = novo([bloco]);
        cursorEm(e, tipo);
        expect(colarPeloMenu(e, dados, false)).toBe(true);
        expect(JSON.stringify(blocos(e)), tipo).toContain("x^2");
        expect(JSON.stringify(e.getJSON()), tipo).not.toContain(`"type":"${NO_DA_FORMULA}"`);
      }
    }
  });

  it("a que chegou à epígrafe por outro caminho (arrastada) é salva como o código", () => {
    const json = { type: "doc", content: [{ type: NO_DA_EPIGRAFE, content: [{ type: "paragraph", content: [{ type: "text", text: "a " }, { type: NO_DA_FORMULA, attrs: { formula: "x^2" } }] }, { type: NO_DA_AUTORIA_DA_EPIGRAFE }] }] };
    expect(blocosDoEditor(json)).toMatchObject([{ tipo: "epigrafe", paragrafos: [[{ texto: "a " }, { texto: "x^2" }]] }]);
  });
});

it("apagar e desfazer devolve a equação inteira, e a fórmula na frase também", () => {
  const e = novo([NA_FRASE, DE_LINHAS, REFERENCIA]);
  const antes = blocos(e);
  e.view.dispatch(e.state.tr.setSelection(NodeSelection.create(e.state.doc, e.state.doc.child(0).nodeSize)));
  expect((e.state.selection as NodeSelection).node.type.name).toBe(NO_DA_EQUACAO);
  e.commands.deleteSelection();
  expect(blocos(e).some((b) => b.tipo === "equacao")).toBe(false);
  undo(e.state, e.view.dispatch);
  expect(blocos(e)).toEqual(antes);
});

it("na tela, a fórmula aparece em texto legível, sem virar HTML", () => {
  const e = novo([NA_FRASE, { tipo: "equacao", formula: "E = mc^2" }]);
  expect(e.view.dom.querySelector(".equacao")!.textContent).toBe("E = mc²");
  expect(e.view.dom.querySelector(".formula b")).toBeNull();
});

describe("localizar", () => {
  const leitura: LeituraDasPecas = {
    textoDaPeca: (no) => (no.type.name === NO_DA_FORMULA || no.type.name === NO_DA_EQUACAO ? { texto: codigoDaFormula(no), onde: "formula" } : null),
    pedacosDaNota: () => null,
  };
  const SEM = { diferenciar: false, ignorarAcentos: false };

  it("acha pelo código, e o Substituir não mexe nela e avisa", () => {
    const e = novo([{ tipo: "paragrafo", trechos: [{ texto: "o alpha e " }, { formula: "\\alpha + 1" }] }, { tipo: "equacao", formula: "\\alpha = 2" }]);
    const achados = acharNoTexto(e.state.doc, "alpha", SEM, leitura);
    expect(achados.map((a) => [a.onde ?? "texto", podeTrocar(a)])).toEqual([["texto", true], ["formula", false], ["formula", false]]);
    expect(fraseDosDeFora(contarOsDeFora(achados))).toBe("2 em fórmulas não mudam");
    const troca = substituirTodos(e.state, "alpha", SEM, "beta", leitura)!;
    expect([troca.quantas, troca.deFora.formulas]).toEqual([1, 2]);
    e.view.dispatch(troca.tr!);
    expect(blocos(e).slice(0, 2)).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "o beta e " }, { formula: "\\alpha + 1" }] }, { tipo: "equacao", formula: "\\alpha = 2" }]);
  });
});
