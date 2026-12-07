// Citar dentro da nota de rodapé (14c), no editor e sem navegador: a citação da
// nota casa com o texto montado dela, a dica do número da nota, o rascunho da
// janela da nota (montado com o trabalho todo) e as teclas da janela.

import { readFileSync } from "node:fs";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, NodeSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { montarTodas, textoDaCitacao } from "../citacoes/todas";
import { documentoVazio, type Bloco, type Citacao, type NotaDeRodape, type Referencia } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { CitacoesNoTexto, distribuirCitacoes } from "./citacoes";
import { citacoesDoEditor } from "./citar";
import { distribuirNaNota, enterConfirmaANota, escFechaANota, fatiaDaNota, tabDaJanelaDaNota, textoComORascunho } from "./citar-na-nota";
import { citacoesDoEditor as citacoesParaAsVezes } from "./arroba";
import { ControleDaBarra, extensoesDaNota, extensoesDoApud } from "./extensoes";
import { avisoDaNota, campoParaNota, notaParaCampo, textoDaNota } from "./notas";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const esquemaDaNota = getSchema(extensoesDaNota());

const livro = (id: string, sobrenome: string, ano: number): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo: `Obra ${id}`, data: { ano }, editora: "Vozes", cidade: "Petrópolis" });
const REFS = [livro("silva", "Silva", 2019), livro("souza", "Souza", 2020), livro("lima", "Lima", 2018)];
const par = (id: string): Citacao => ({ tipo: "parenteses", obras: [{ referencia: id }] });
const comNota = (nota: NotaDeRodape): Bloco[] => [
  { tipo: "paragrafo", trechos: [{ texto: "A " }, { citacao: par("silva") }, { texto: " B" }, { nota }, { texto: " C " }, { citacao: par("lima") }] },
  { tipo: "referencias" },
];
const NOTA: NotaDeRodape = { trechos: [{ texto: "Ver " }, { citacao: par("souza") }, { texto: " e " }, { referenciaCruzada: { alvo: "tab1" } }, { texto: "." }] };
const estado = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
const campo = (nota: NotaDeRodape | null) => NoPM.fromJSON(esquemaDaNota, notaParaCampo(nota));
const calcular = (norma: string, ajustes: Record<string, string> = {}) => (blocos: Bloco[]) => montarTodas({ ...documentoVazio(), blocos, referencias: REFS }, carregarNorma(norma, ajustes).perfil);
const NUMERICO = { "sistema de chamada": "numérico" };
/** A posição do nó da nota no texto. */
const posDaNota = (doc: NoPM) => {
  let achada = -1;
  doc.descendants((no, pos) => {
    if (no.type.name === "notaDeRodape" && achada < 0) achada = pos;
    return true;
  });
  return achada;
};

describe("as citações do editor contam as de dentro da nota, no ponto dela", () => {
  it("citacoesDoEditor devolve a da nota entre as do texto, com o número dela na nota", () => {
    const e = estado(comNota(NOTA));
    const achadas = citacoesDoEditor(e.doc);
    expect(achadas.map((c) => [c.no.type.name, c.naNota])).toEqual([
      ["citacao", undefined],
      ["notaDeRodape", 0],
      ["citacao", undefined],
    ]);
    // O "@" conta as obras mais citadas também pelas notas.
    expect(citacoesParaAsVezes(e.doc).map((c) => (c as { obras: { referencia: string }[] }).obras[0].referencia)).toEqual(["silva", "souza", "lima"]);
  });

  it("com uma citação numa nota, as do texto continuam casadas com o texto delas (a contagem bate)", () => {
    const feito = distribuirCitacoes(estado(comNota(NOTA)).doc, calcular("abnt.txt", NUMERICO));
    if (!feito || feito instanceof Promise) throw new Error("esperava a distribuição na hora");
    expect(feito.pares.map(([c, m]) => [c.naNota ?? "-", textoDaCitacao(m)])).toEqual([
      ["-", "(1)"],
      [0, "(2)"],
      ["-", "(3)"],
    ]);
  });

  it("o guardador dá o texto das citações de cada nota pelo nó da nota", () => {
    const e = estado(comNota(NOTA));
    const guarda = new CitacoesNoTexto(calcular("abnt.txt", NUMERICO));
    guarda.ligar({ state: e });
    guarda.recalcular();
    const no = e.doc.nodeAt(posDaNota(e.doc))!;
    expect(guarda.textosDaNota(no).map(textoDaCitacao)).toEqual(["(2)"]);
    const [silva, , lima] = citacoesDoEditor(e.doc);
    expect([guarda.textoDe(silva.no), guarda.textoDe(lima.no)].map((m) => m && textoDaCitacao(m))).toEqual(["(1)", "(3)"]);
    // A mesma montagem guarda a mesma lista (o número da nota não se redesenha à toa).
    const antes = guarda.textosDaNota(no);
    guarda.recalcular();
    expect(guarda.textosDaNota(no)).toBe(antes);
  });
});

describe("a dica e o aviso do número da nota", () => {
  it("mostra a citação e a referência cruzada como saem", () => {
    const m = calcular("abnt.txt")(comNota(NOTA));
    expect(textoDaNota(NOTA, [m[1]], (alvo) => (alvo === "tab1" ? "Tabela 1" : "?"))).toBe("Ver (Souza, 2020) e Tabela 1.");
    // Antes da primeira montagem, a forma simples.
    expect(textoDaNota(NOTA, [], () => "Tabela 1")).toBe("Ver [citação] e Tabela 1.");
  });

  it("no numérico sobrescrito, o número cola na palavra e sai em algarismos sobrescritos", () => {
    const m = calcular("abnt.txt", { ...NUMERICO, "citação, forma do número": "sobrescrito" })(comNota(NOTA));
    expect(textoDaNota(NOTA, [m[1]], () => "Tabela 1")).toBe("Ver² e Tabela 1.");
  });

  it("ganha o aviso quando uma citação ou referência de dentro tem aviso (grave: a obra ou a ilustração foi apagada)", () => {
    const m = calcular("abnt.txt")(comNota(NOTA));
    expect(avisoDaNota(NOTA, [m[1]], () => false)).toBeNull();
    expect(avisoDaNota(NOTA, [m[1]], (alvo) => alvo === "tab1")).toBe("grave");
    const apagada: NotaDeRodape = { trechos: [{ citacao: par("apagada") }] };
    expect(avisoDaNota(apagada, calcular("abnt.txt")(comNota(apagada)).slice(1, 2), () => false)).toBe("grave");
    const semPagina: NotaDeRodape = { trechos: [{ citacao: { ...par("souza"), direta: true } as Citacao }] };
    expect(avisoDaNota(semPagina, calcular("abnt.txt")(comNota(semPagina)).slice(1, 2), () => false)).toBe("aviso");
  });
});

describe("o campo da janela da nota", () => {
  it("leva a citação e a referência cruzada para o campo e de volta", () => {
    expect(campoParaNota(campo(NOTA).toJSON())).toEqual(NOTA);
  });

  it("uma nota só com uma citação vale; uma vazia, não", () => {
    const so: NotaDeRodape = { trechos: [{ citacao: par("silva") }] };
    expect(campoParaNota(campo(so).toJSON())).toEqual(so);
    expect(campoParaNota(campo({ trechos: [{ texto: "  " }] }).toJSON())).toBeNull();
  });
});

describe("o rascunho da janela da nota: o texto montado com o trabalho todo", () => {
  it("ao editar, a nota do campo entra no lugar da nota, e a numeração segue o trabalho", () => {
    const e = estado(comNota({ trechos: [{ texto: "Antes." }] }));
    const lugar = { modo: "editar" as const, de: posDaNota(e.doc), ate: posDaNota(e.doc) + 1 };
    // No campo, a pessoa cita Lima: no trabalho, ela vem antes da Lima do texto, e fica com o número 2.
    const c = campo({ trechos: [{ texto: "Ver " }, { citacao: par("lima") }] });
    const texto = textoComORascunho(e, lugar, c);
    expect(citacoesDoEditor(texto)).toHaveLength(3);
    const feito = distribuirNaNota(() => e, lugar)(c, calcular("abnt.txt", NUMERICO), {});
    if (!feito || feito instanceof Promise) throw new Error("esperava a distribuição na hora");
    expect(feito.pares.map(([, m]) => textoDaCitacao(m))).toEqual(["(2)"]);
  });

  it("ao inserir uma nota nova, ela entra no ponto do cursor", () => {
    const e = estado([{ tipo: "paragrafo", trechos: [{ citacao: par("silva") }, { texto: " meio " }, { citacao: par("lima") }] }]);
    // O cursor entre "meio" e a citação de Lima.
    const de = 1 + 1 + " meio ".length;
    const lugar = { modo: "inserir" as const, de, ate: de };
    const c = campo({ trechos: [{ citacao: par("souza") }, { texto: " e " }, { citacao: par("lima") }] });
    const feito = distribuirNaNota(() => e, lugar)(c, calcular("abnt.txt", NUMERICO), {});
    if (!feito || feito instanceof Promise) throw new Error("esperava a distribuição na hora");
    expect(feito.pares.map(([, m]) => textoDaCitacao(m))).toEqual(["(2)", "(3)"]);
  });

  it("num estilo importado (no worker), a resposta chega depois, com a mesma fatia", async () => {
    const e = estado(comNota({ trechos: [{ texto: "Antes." }] }));
    const lugar = { modo: "editar" as const, de: posDaNota(e.doc), ate: posDaNota(e.doc) + 1 };
    const c = campo({ trechos: [{ citacao: par("souza") }] });
    const montar = calcular("abnt.txt", NUMERICO);
    const feito = await distribuirNaNota(() => e, lugar)(c, (b) => Promise.resolve(montar(b)), {});
    expect(feito!.pares.map(([, m]) => textoDaCitacao(m))).toEqual(["(2)"]);
  });

  it("se as contagens não baterem, não distribui (a forma simples)", () => {
    const e = estado(comNota(NOTA));
    const lugar = { modo: "editar" as const, de: posDaNota(e.doc), ate: posDaNota(e.doc) + 1 };
    expect(fatiaDaNota(e.doc, lugar, campo(NOTA), [])).toBeNull();
  });
});

describe("as teclas da janela da nota", () => {
  const nada = { arroba: false, referencia: false, reconhecimento: false };

  it("o Tab é do campo com uma lista ou o aviso do reconhecimento; senão, anda entre os campos", () => {
    expect(tabDaJanelaDaNota(true, true, nada)).toBe("andar");
    expect(tabDaJanelaDaNota(true, true, { ...nada, reconhecimento: true })).toBe("do-campo");
    expect(tabDaJanelaDaNota(true, true, { ...nada, arroba: true })).toBe("do-campo");
    expect(tabDaJanelaDaNota(true, true, { ...nada, referencia: true })).toBe("do-campo");
    // Com o foco num botão da janela, o aviso do campo não conta.
    expect(tabDaJanelaDaNota(true, false, { ...nada, reconhecimento: true })).toBe("andar");
    // Com a janela da citação por cima, a janela da nota não mexe no Tab.
    expect(tabDaJanelaDaNota(false, false, nada)).toBe("de-fora");
  });

  it("o Enter confirma a nota, a não ser com uma lista aberta ou uma citação ou referência selecionada", () => {
    const e = EditorState.create({ schema: esquemaDaNota, doc: campo(NOTA) });
    expect(enterConfirmaANota(e, nada)).toBe(true);
    expect(enterConfirmaANota(e, { ...nada, arroba: true })).toBe(false);
    expect(enterConfirmaANota(e, { ...nada, referencia: true })).toBe(false);
    const posDaCitacao = 1 + "Ver ".length;
    expect(enterConfirmaANota(e.apply(e.tr.setSelection(NodeSelection.create(e.doc, posDaCitacao))), nada)).toBe(false);
    const posDaReferencia = posDaCitacao + 1 + " e ".length;
    expect(enterConfirmaANota(e.apply(e.tr.setSelection(NodeSelection.create(e.doc, posDaReferencia))), nada)).toBe(false);
  });

  it("o Esc fecha a nota só com o foco nela e nada aberto por cima do campo", () => {
    expect(escFechaANota(nada, true)).toBe(true);
    // A lista do "@" (ou do "#") fecha primeiro; o aviso do Tab deixa o trecho como texto.
    expect(escFechaANota({ ...nada, arroba: true }, true)).toBe(false);
    expect(escFechaANota({ ...nada, referencia: true }, true)).toBe(false);
    expect(escFechaANota({ ...nada, reconhecimento: true }, true)).toBe(false);
    // A janela da citação por cima: o Esc é dela.
    expect(escFechaANota(nada, false)).toBe(false);
  });
});

describe("as janelas do editor, uma por cima da outra", () => {
  // Com a janela da citação aberta por cima da nota (o "Citar @" da nota), as duas eram irmãs com a mesma chave
  // (o número da abertura, 1 nas duas): ao fechar a da citação, o React desenhava a janela da nota duas vezes.
  it("cada janela tem a chave dela, que não se confunde com a das outras", () => {
    const fonte = readFileSync(new URL("./Editor.tsx", import.meta.url), "utf8");
    const chaves = ["JanelaDaNota", "JanelinhaDaCitacao", "JanelaDeCitacao"].map((nome) => {
      const achada = new RegExp(`<${nome}\\s+key=\\{([^\\n]*)\\}\\n`).exec(fonte);
      expect(achada, nome).not.toBeNull();
      return /^`([a-z-]+)-\$\{/.exec(achada![1])?.[1];
    });
    expect(chaves).toEqual(["nota", "edicao", "citacao"]);
  });
});
