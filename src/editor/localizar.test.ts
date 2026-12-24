// O motor do Localizar e substituir (R6d): onde as palavras estão, qual é a atual, e o que "Substituir" e "Substituir todos" fazem.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { history, undo } from "@tiptap/pm/history";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { acharNoTexto, acharNaLinha, comAsMaiusculasDe, proximoAchado, substituirTodos, substituirUm, type OpcoesDaBusca } from "./localizar";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const citacao = { citacao: { tipo: "parenteses" as const, obras: [{ referencia: "costa2021" }] } };
const p = (...t: (string | typeof citacao)[]): Bloco => ({ tipo: "paragrafo", trechos: t.map((x) => (typeof x === "string" ? { texto: x } : x)) });
const estadoCom = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), schema: esquema, plugins: [history()] });
const SEM: OpcoesDaBusca = { diferenciar: false, ignorarAcentos: false };
const trechos = (e: EditorState, achados: { de: number; ate: number }[]) => achados.map((a) => e.doc.textBetween(a.de, a.ate, undefined, "￼"));

describe("achar as palavras", () => {
  it("acha todas, na ordem, em todos os parágrafos", () => {
    const e = estadoCom([p("O vínculo é o vínculo."), p("Sem nada."), p("Outro vínculo aqui.")]);
    const a = acharNoTexto(e.doc, "vínculo", SEM);
    expect(trechos(e, a)).toEqual(["vínculo", "vínculo", "vínculo"]);
    expect(a.map((x) => x.de)).toEqual([...a.map((x) => x.de)].sort((x, y) => x - y));
  });

  it("não diferencia maiúsculas e minúsculas, a menos que se peça", () => {
    const e = estadoCom([p("Casa casa CASA")]);
    expect(acharNoTexto(e.doc, "casa", SEM)).toHaveLength(3);
    expect(trechos(e, acharNoTexto(e.doc, "casa", { diferenciar: true, ignorarAcentos: false }))).toEqual(["casa"]);
  });

  it("ignora acentos quando se pede, e só então", () => {
    const e = estadoCom([p("Ação, acao, AÇÃO e açao.")]);
    expect(acharNoTexto(e.doc, "acao", SEM)).toHaveLength(1);
    expect(acharNoTexto(e.doc, "acao", { diferenciar: false, ignorarAcentos: true })).toHaveLength(4);
    // Escrever com acento também acha o sem acento.
    expect(acharNoTexto(e.doc, "ação", { diferenciar: false, ignorarAcentos: true })).toHaveLength(4);
    // Diferenciando as maiúsculas e ignorando os acentos: “AÇÃO” não é “ação”.
    expect(trechos(e, acharNoTexto(e.doc, "ação", { diferenciar: true, ignorarAcentos: true }))).toEqual(["acao", "açao"]);
  });

  it("o trecho achado é o texto de verdade, com o acento que ele tem (a conta volta ao documento)", () => {
    const e = estadoCom([p("Uma AÇÃO urgente.")]);
    const a = acharNoTexto(e.doc, "acao", { diferenciar: false, ignorarAcentos: true });
    expect(trechos(e, a)).toEqual(["AÇÃO"]);
  });

  it("acha com a citação no meio do parágrafo: as posições continuam certas", () => {
    const e = estadoCom([p("Como mostra ", citacao, " o vínculo, e o vínculo outra vez.")]);
    const a = acharNoTexto(e.doc, "vínculo", SEM);
    expect(trechos(e, a)).toEqual(["vínculo", "vínculo"]);
  });

  it("a citação não é texto: o que ela mostra não é achado, e uma busca não atravessa uma citação", () => {
    const e = estadoCom([p("antes ", citacao, " depois")]);
    expect(acharNoTexto(e.doc, "Costa", SEM)).toEqual([]);
    expect(acharNoTexto(e.doc, "antes  depois", SEM)).toEqual([]);
    expect(acharNoTexto(e.doc, "antes ", SEM)).toHaveLength(1);
  });

  it("não atravessa um parágrafo para o outro", () => {
    const e = estadoCom([p("fim do um"), p("começo do dois")]);
    expect(acharNoTexto(e.doc, "umcomeço", SEM)).toEqual([]);
    expect(acharNoTexto(e.doc, "um começo", SEM)).toEqual([]);
  });

  it("uma busca vazia não acha nada", () => {
    const e = estadoCom([p("texto")]);
    expect(acharNoTexto(e.doc, "", SEM)).toEqual([]);
  });

  it("achados que se tocam não se sobrepõem (aa em aaaa são dois)", () => {
    const e = estadoCom([p("aaaa")]);
    expect(acharNoTexto(e.doc, "aa", SEM)).toHaveLength(2);
  });

  it("os caracteres especiais de expressão regular valem como texto (não há expressão regular)", () => {
    const e = estadoCom([p("custa (R$ 5,00)... e a.b?")]);
    expect(trechos(e, acharNoTexto(e.doc, "(R$ 5,00)", SEM))).toEqual(["(R$ 5,00)"]);
    expect(trechos(e, acharNoTexto(e.doc, "a.b?", SEM))).toEqual(["a.b?"]);
    expect(acharNoTexto(e.doc, ".*", SEM)).toEqual([]);
  });

  it("acharNaLinha: o mesmo com um texto solto", () => {
    expect(acharNaLinha("Casa casa", "casa", SEM)).toEqual([
      { de: 0, ate: 4 },
      { de: 5, ate: 9 },
    ]);
  });
});

describe("qual é a atual", () => {
  const a = [
    { de: 10, ate: 12 },
    { de: 30, ate: 32 },
    { de: 50, ate: 52 },
  ];
  it("a primeira depois do cursor; no fim do texto, volta à primeira", () => {
    expect(proximoAchado(a, 0, 1, false)).toBe(0);
    expect(proximoAchado(a, 11, 1, false)).toBe(1);
    expect(proximoAchado(a, 40, 1, false)).toBe(2);
    expect(proximoAchado(a, 60, 1, false)).toBe(0);
  });
  it("as setas andam e dão a volta nas pontas (o ponto de partida é o da atual)", () => {
    expect(proximoAchado(a, 11, 1, true)).toBe(1); // da primeira para a segunda
    expect(proximoAchado(a, 51, 1, true)).toBe(0); // da última para a primeira
    expect(proximoAchado(a, 10, -1, true)).toBe(2); // da primeira para a última
    expect(proximoAchado(a, 30, -1, true)).toBe(0); // da segunda para a primeira
  });
  it("sem achados, nenhuma", () => {
    expect(proximoAchado([], 0, 1, false)).toBeNull();
    expect(proximoAchado([], 0, 1, true)).toBeNull();
  });
});

describe("W36: a troca acompanha as maiúsculas da palavra achada (como no Word), sem “diferenciar maiúsculas”", () => {
  it("Frase → Oracao, FRASE → ORACAO, frase → oracao", () => {
    expect(comAsMaiusculasDe("Frase", "oracao")).toBe("Oracao");
    expect(comAsMaiusculasDe("FRASE", "oracao")).toBe("ORACAO");
    expect(comAsMaiusculasDe("frase", "oracao")).toBe("oracao");
    // O que a pessoa escreveu com maiúscula continua: a troca só sobe letras, nunca desce.
    expect(comAsMaiusculasDe("frase", "Oração")).toBe("Oração");
    // Uma letra só em maiúscula é a inicial (o Word faz igual).
    expect(comAsMaiusculasDe("É", "está")).toBe("Está");
    expect(comAsMaiusculasDe("Ética", "ética")).toBe("Ética");
    expect(comAsMaiusculasDe("ÉTICA", "moral")).toBe("MORAL");
  });

  it("“Substituir todas” de “frase” por “oracao”: cada uma como estava", () => {
    const e = estadoCom([p("Frase curta. Outra frase. FRASE ALTA.")]);
    const r = substituirTodos(e, "frase", SEM, "oracao")!;
    expect(r.tr!.doc.textContent).toBe("Oracao curta. Outra oracao. ORACAO ALTA.");
  });

  it("“Substituir” uma acompanha também", () => {
    const e = estadoCom([p("Frase curta.")]);
    const a = acharNoTexto(e.doc, "frase", SEM);
    expect(substituirUm(e, a[0]!, "oracao", SEM)!.doc.textContent).toBe("Oracao curta.");
  });

  it("com “diferenciar maiúsculas” ligado, a troca entra como foi escrita", () => {
    const COM = { diferenciar: true, ignorarAcentos: false };
    const e = estadoCom([p("Frase curta. FRASE alta.")]);
    expect(substituirTodos(e, "Frase", COM, "oracao")!.tr!.doc.textContent).toBe("oracao curta. FRASE alta.");
    const a = acharNoTexto(e.doc, "FRASE", COM);
    expect(substituirUm(e, a[0]!, "oracao", COM)!.doc.textContent).toBe("Frase curta. oracao alta.");
  });
});

describe("substituir", () => {
  it("Substituir troca só a palavra atual", () => {
    const e = estadoCom([p("um vínculo e outro vínculo")]);
    const a = acharNoTexto(e.doc, "vínculo", SEM);
    const tr = substituirUm(e, a[1]!, "laço")!;
    expect(tr.doc.textContent).toBe("um vínculo e outro laço");
  });

  it("Substituir todos troca todas, de trás para frente, e conta quantas", () => {
    const e = estadoCom([p("vínculo, vínculo e vínculo."), p("Outro vínculo.")]);
    const r = substituirTodos(e, "vínculo", SEM, "laço");
    expect(r?.quantas).toBe(4);
    expect(r?.tr!.doc.textContent).toBe("laço, laço e laço.Outro laço.");
  });

  it("Substituir todos é uma mudança só: um Ctrl+Z desfaz todas", () => {
    let e = estadoCom([p("vínculo, vínculo e vínculo."), p("Outro vínculo.")]);
    const antes = e.doc.textContent;
    e = e.apply(substituirTodos(e, "vínculo", SEM, "laço")!.tr!);
    expect(e.doc.textContent).not.toBe(antes);
    let depois = e;
    undo(e, (tr) => (depois = e.apply(tr)));
    expect(depois.doc.textContent).toBe(antes);
  });

  it("a citação do parágrafo continua onde estava depois de trocar o que vem antes e depois dela", () => {
    const e = estadoCom([p("vínculo ", citacao, " e vínculo")]);
    const r = substituirTodos(e, "vínculo", SEM, "laço")!;
    const filhos: string[] = [];
    r.tr!.doc.child(0).forEach((f) => filhos.push(f.isText ? (f.text ?? "") : f.type.name));
    expect(filhos).toEqual(["laço ", "citacao", " e laço"]);
  });

  it("trocar por um texto vazio apaga; trocar por um texto maior ou menor não perde nenhuma", () => {
    const e = estadoCom([p("a b a b a")]);
    expect(substituirTodos(e, "a", SEM, "")!.tr!.doc.textContent).toBe(" b  b ");
    expect(substituirTodos(e, "a", SEM, "xyz")!.tr!.doc.textContent).toBe("xyz b xyz b xyz");
  });

  it("o que foi posto não é achado de novo (trocar “a” por “aa” acaba)", () => {
    const e = estadoCom([p("a a")]);
    expect(substituirTodos(e, "a", SEM, "aa")!.tr!.doc.textContent).toBe("aa aa");
  });

  it("sem achados, não há troca", () => {
    const e = estadoCom([p("nada")]);
    expect(substituirTodos(e, "xyz", SEM, "abc")).toBeNull();
  });

  it("o negrito do que se troca fica no que entra", () => {
    const e = estadoCom([{ tipo: "paragrafo", trechos: [{ texto: "uma " }, { texto: "palavra", marcas: ["negrito"] }, { texto: " aqui" }] }]);
    const r = substituirTodos(e, "palavra", SEM, "coisa")!;
    const negrito = r.tr!.doc.child(0).child(1);
    expect(negrito.text).toBe("coisa");
    expect(negrito.marks.map((m) => m.type.name)).toContain("bold");
  });

  it("a palavra trocada continua no índice remissivo e no idioma dela (R17b, nº 17)", () => {
    const e = estadoCom([{ tipo: "paragrafo", trechos: [{ texto: "O " }, { texto: "habitus", idioma: "la", indice: { forma: "Habitus" } }, { texto: " de classe." }] }]);
    const [a] = acharNoTexto(e.doc, "habitus", SEM);
    const certo = [{ texto: "O " }, { texto: "ethos", idioma: "la", indice: { forma: "Habitus" } }, { texto: " de classe." }];
    expect(blocosDoEditor(substituirUm(e, a!, "ethos")!.doc.toJSON())[0]).toEqual({ tipo: "paragrafo", trechos: certo });
    expect(blocosDoEditor(substituirTodos(e, "habitus", SEM, "ethos")!.tr!.doc.toJSON())[0]).toEqual({ tipo: "paragrafo", trechos: certo });
    expect(substituirUm(e, a!, "")!.doc.textContent).toBe("O  de classe.");
  });

  it("o cursor fica depois do que entrou", () => {
    const e0 = estadoCom([p("um vínculo e outro")]);
    const e = e0.apply(e0.tr.setSelection(TextSelection.create(e0.doc, 1)));
    const a = acharNoTexto(e.doc, "vínculo", SEM)[0]!;
    const tr = substituirUm(e, a, "laço")!;
    expect(tr.selection.from).toBe(a.de + "laço".length);
  });
});

describe("W37: a largura do cartão do Ctrl+H", () => {
  it("cabe no espaço livre à direita das linhas, entre 256 e 312 px", async () => {
    const { larguraDoCartao } = await import("./TelaDoLocalizar");
    expect(larguraDoCartao(400)).toBe(312);
    expect(larguraDoCartao(290)).toBe(282);
    expect(larguraDoCartao(100)).toBe(256);
  });
});
