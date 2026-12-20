// O Localizar lê o trabalho inteiro (R8d, linha 59 da lista final): o texto das citações como aparece na tela, as
// referências cruzadas e as notas de rodapé. O "Substituir" troca só no texto corrido e no texto das notas; o resto é contado.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { blocosDoEditor, editorDosBlocos, NO_DA_CITACAO, NO_DA_NOTA, NO_DA_REFERENCIA_CRUZADA } from "../documento/tiptap";
import type { Bloco, NotaDeRodape } from "../documento/modelo";
import {
  acharNoTexto,
  contarOsDeFora,
  fraseDosDeFora,
  podeTrocar,
  proximoAchado,
  substituirTodos,
  substituirUm,
  type LeituraDasPecas,
  type OpcoesDaBusca,
} from "./localizar";
import { pedacosDaNotaNaBusca } from "./notas";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const SEM: OpcoesDaBusca = { diferenciar: false, ignorarAcentos: false };
const cit = (referencia: string) => ({ citacao: { tipo: "parenteses" as const, obras: [{ referencia, pagina: "5" }] } });
const ref = { referenciaCruzada: { alvo: "tab-1" } };

// O que a tela do trabalho mostra: a citação montada pela norma, "Tabela 2" na referência cruzada.
const MOSTRADO: Record<string, string> = { silva2020: "(Silva, 2020, p. 5)", costa2021: "(Costa, 2021, p. 5)" };
const leitura: LeituraDasPecas = {
  textoDaPeca: (no) => {
    if (no.type.name === NO_DA_CITACAO) return { texto: MOSTRADO[no.attrs.dados?.obras?.[0]?.referencia] ?? "", onde: "citacao" };
    if (no.type.name === NO_DA_REFERENCIA_CRUZADA) return { texto: "Tabela 2", onde: "referencia" };
    return null;
  },
  pedacosDaNota: (no) =>
    no.type.name === NO_DA_NOTA
      ? pedacosDaNotaNaBusca(no.attrs.dados as NotaDeRodape, [], () => "Tabela 2", (c) => MOSTRADO[c.tipo === "parenteses" ? c.obras[0]!.referencia : ""] ?? "")
      : null,
};

const blocos: Bloco[] = [
  { tipo: "paragrafo", trechos: [{ texto: "Silva diz que o cuidado importa " }, cit("silva2020"), { texto: ", e a " }, ref, { texto: " mostra." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Outro ponto" }, { nota: { trechos: [{ texto: "Ver Silva e a " }, ref, { texto: " de Silva" }, cit("silva2020")] } }, { texto: "." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Sem nada aqui " }, cit("costa2021"), { texto: "." }] },
];
const estado = () => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), schema: esquema });

describe("o Localizar acha o que está nas peças (R8d, linha 59)", () => {
  it("sem a leitura das peças, só o texto corrido (como antes)", () => {
    expect(acharNoTexto(estado().doc, "Silva", SEM)).toHaveLength(1);
  });

  it("com a leitura, acha nas citações, nas notas e nas citações das notas, na ordem do trabalho", () => {
    const e = estado();
    const a = acharNoTexto(e.doc, "Silva", SEM, leitura);
    expect(a.map((x) => x.onde ?? "texto")).toEqual(["texto", "citacao", "nota", "nota", "nota"]);
    expect(a.map((x) => x.de)).toEqual([...a.map((x) => x.de)].sort((x, y) => x - y));
    // A citação é achada inteira: é ela que fica marcada.
    const c = a[1]!;
    expect(e.doc.nodeAt(c.de)?.type.name).toBe(NO_DA_CITACAO);
    expect(c.ate - c.de).toBe(e.doc.nodeAt(c.de)!.nodeSize);
  });

  it("acha o texto das referências cruzadas, dentro e fora das notas", () => {
    const a = acharNoTexto(estado().doc, "Tabela", SEM, leitura);
    expect(a.map((x) => x.onde)).toEqual(["referencia", "nota"]);
    expect(a[1]!.naNota).toEqual({ trecho: null, peca: "referencia" });
  });

  it("o que se mostra, com a página: \"p. 5\"", () => {
    expect(acharNoTexto(estado().doc, "p. 5", SEM, leitura)).toHaveLength(3);
  });

  it("as setas andam também entre as palavras de uma mesma nota", () => {
    const a = acharNoTexto(estado().doc, "Silva", SEM, leitura);
    // As três da nota começam no mesmo ponto (a nota): andar pela posição pularia; o Localizar anda pela ordem da lista.
    expect(new Set(a.slice(2).map((x) => x.de)).size).toBe(1);
    expect(proximoAchado(a, a[1]!.de, 1, true)).toBe(2);
  });
});

describe("o \"Substituir\" não mexe nas citações nem nas referências cruzadas (R8d, linha 59)", () => {
  it("só o texto corrido e o texto da nota podem ser trocados", () => {
    const a = acharNoTexto(estado().doc, "Silva", SEM, leitura);
    expect(a.map(podeTrocar)).toEqual([true, false, true, true, false]);
    expect(contarOsDeFora(a)).toEqual({ citacoes: 2, referencias: 0 });
  });

  it("a frase da linha de apoio: \"3 em citações não mudam\", no singular quando é uma, e vazia sem nenhuma", () => {
    expect(fraseDosDeFora({ citacoes: 3, referencias: 0 })).toBe("3 em citações não mudam");
    expect(fraseDosDeFora({ citacoes: 1, referencias: 0 })).toBe("1 em citação não muda");
    expect(fraseDosDeFora({ citacoes: 0, referencias: 1 })).toBe("1 em referência cruzada não muda");
    expect(fraseDosDeFora({ citacoes: 2, referencias: 1 })).toBe("2 em citações e 1 em referência cruzada não mudam");
    expect(fraseDosDeFora({ citacoes: 0, referencias: 0 })).toBe("");
  });

  it("\"Substituir todos\" troca no texto e na nota, conta as de fora, e as citações ficam como estavam", () => {
    const e = estado();
    const r = substituirTodos(e, "Silva", SEM, "Souza", leitura)!;
    expect(r.quantas).toBe(3);
    expect(r.deFora).toEqual({ citacoes: 2, referencias: 0 });
    const depois = blocosDoEditor(e.apply(r.tr!).doc.toJSON());
    expect(depois[0]).toMatchObject({ trechos: [{ texto: "Souza diz que o cuidado importa " }, cit("silva2020"), { texto: ", e a " }, ref, { texto: " mostra." }] });
    expect(depois[1]).toMatchObject({ trechos: [{ texto: "Outro ponto" }, { nota: { trechos: [{ texto: "Ver Souza e a " }, ref, { texto: " de Souza" }, cit("silva2020")] } }, { texto: "." }] });
  });

  it("\"Substituir todos\" com a palavra só nas citações: nada muda", () => {
    const r = substituirTodos(estado(), "Costa", SEM, "X", leitura)!;
    expect(r.tr).toBeNull();
    expect(r.quantas).toBe(0);
    expect(r.deFora).toEqual({ citacoes: 1, referencias: 0 });
  });

  it("W36: na nota, a troca acompanha as maiúsculas da palavra achada", () => {
    const e = estado();
    const r = substituirTodos(e, "silva", SEM, "souza", leitura)!;
    const depois = blocosDoEditor(e.apply(r.tr!).doc.toJSON());
    expect(depois[0]).toMatchObject({ trechos: [{ texto: "Souza diz que o cuidado importa " }, cit("silva2020"), { texto: ", e a " }, ref, { texto: " mostra." }] });
    expect(depois[1]).toMatchObject({ trechos: [{ texto: "Outro ponto" }, { nota: { trechos: [{ texto: "Ver Souza e a " }, ref, { texto: " de Souza" }, cit("silva2020")] } }, { texto: "." }] });
  });

  it("\"Substituir\" uma: na nota troca só aquela palavra; na citação não faz nada", () => {
    const e = estado();
    const a = acharNoTexto(e.doc, "Silva", SEM, leitura);
    expect(substituirUm(e, a[1]!, "Souza")).toBeNull();
    const tr = substituirUm(e, a[3]!, "Souza")!;
    const depois = blocosDoEditor(e.apply(tr).doc.toJSON());
    expect(depois[1]).toMatchObject({ trechos: [{ texto: "Outro ponto" }, { nota: { trechos: [{ texto: "Ver Silva e a " }, ref, { texto: " de Souza" }, cit("silva2020")] } }, { texto: "." }] });
  });
});
