// Mover e escrever à mão uma referência da lista (5d-2). Desde a 5d-3, só a
// escrita à mão se move: aqui, as quatro estão escritas à mão (com o mesmo texto
// do Apud), para testar só o movimento.

import { describe, expect, it } from "vitest";
import { comAsMudancas } from "./lista-a-mao";
import { movendoNaLista, noAutomatico, noLugarDoEstilo, escrevendoAMao, podeMover, temMudancas } from "./lista-na-tela";
import type { ReferenciaPronta } from "./lista";

const estilo: ReferenciaPronta[] = ["a", "b", "c", "d"].map((id) => ({ id, pedacos: [{ texto: `Ref ${id}.` }] }));
const aMao = Object.fromEntries(estilo.map((r) => [r.id, { texto: [{ texto: `Ref ${r.id}.` }], automatica: `Ref ${r.id}.` }]));
const ordem = (b: Parameters<typeof comAsMudancas>[1]) => comAsMudancas(estilo, { aMao, ...b }).referencias.map((r) => r.id).join("");
const mover = (b: Parameters<typeof movendoNaLista>[1], id: string, para: Parameters<typeof movendoNaLista>[3]) => movendoNaLista(estilo, { aMao, ...b }, id, para);

describe("mover uma referência na lista", () => {
  it("sobe, desce, vai para o começo e para o fim", () => {
    expect(ordem({ movidas: mover({}, "c", "cima") })).toBe("acbd");
    expect(ordem({ movidas: mover({}, "b", "baixo") })).toBe("acbd");
    expect(ordem({ movidas: mover({}, "d", "comeco") })).toBe("dabc");
    expect(ordem({ movidas: mover({}, "a", "fim") })).toBe("bcda");
  });

  it("não há para onde ir no começo e no fim", () => {
    expect(mover({}, "a", "cima")).toBeUndefined();
    expect(mover({}, "a", "comeco")).toBeUndefined();
    expect(mover({}, "d", "baixo")).toBeUndefined();
    expect(mover({}, "d", "fim")).toBeUndefined();
    expect(mover({}, "zzz", "cima")).toBeUndefined();
  });

  it("voltar à ordem do estilo não guarda nada", () => {
    const subiu = mover({}, "c", "cima")!;
    expect(mover({ movidas: subiu }, "c", "baixo")).toEqual([]);
  });

  it("vários passos seguidos dão sempre a ordem que a pessoa viu", () => {
    // Um passeio com muitos movimentos, conferido contra uma conta simples na lista.
    const passos: [string, "cima" | "baixo" | "comeco" | "fim"][] = [["c", "cima"], ["c", "cima"], ["a", "fim"], ["d", "comeco"], ["b", "baixo"], ["a", "cima"], ["c", "fim"], ["d", "baixo"], ["b", "comeco"]];
    let esperado = ["a", "b", "c", "d"];
    let movidas: ReturnType<typeof mover> = [];
    for (const [id, para] of passos) {
      const de = esperado.indexOf(id);
      const alvo = para === "cima" ? de - 1 : para === "baixo" ? de + 1 : para === "comeco" ? 0 : esperado.length - 1;
      const novas = mover({ movidas }, id, para);
      if (alvo < 0 || alvo >= esperado.length || alvo === de) {
        expect(novas).toBeUndefined();
        continue;
      }
      esperado = esperado.filter((x) => x !== id);
      esperado.splice(alvo, 0, id);
      movidas = novas;
      expect(ordem({ movidas })).toBe(esperado.join(""));
    }
  });

  it("uma referência que saiu da lista não atrapalha: a movida some no lugar do estilo", () => {
    const sem = estilo.filter((r) => r.id !== "b");
    const m = [{ referencia: "c", depoisDe: "b" as string | null }];
    expect(comAsMudancas(sem, { aMao, movidas: m }).referencias.map((r) => r.id).join("")).toBe("acd");
  });

  it("voltar uma referência ao lugar do estilo tira só as mudanças de lugar dela", () => {
    const m = mover({ movidas: mover({}, "c", "cima")! }, "d", "comeco")!;
    expect(noLugarDoEstilo(m, "d").map((x) => x.referencia)).toEqual(["c"]);
    expect(noLugarDoEstilo(undefined, "d")).toEqual([]);
  });
});

describe("escrever à mão e voltar ao automático", () => {
  it("guarda o texto e o que o Apud escrevia, e tira o campo quando não sobra nenhuma", () => {
    const aMao = escrevendoAMao(undefined, "b", "Minha *forma*.", "Ref b.");
    expect(aMao).toEqual({ b: { texto: [{ texto: "Minha " }, { texto: "forma", italico: true }, { texto: "." }], automatica: "Ref b." } });
    expect(comAsMudancas(estilo, { aMao }).referencias[1]).toMatchObject({ id: "b", automatica: [{ texto: "Ref b." }] });
    expect(noAutomatico(aMao, "b")).toBeUndefined();
    expect(noAutomatico(escrevendoAMao(aMao, "c", "x", "Ref c."), "b")).toEqual({ c: expect.any(Object) });
    expect(noAutomatico(undefined, "b")).toBeUndefined();
  });

  it("o bloco com mudanças é o que tem texto à mão ou referência movida", () => {
    expect(temMudancas({})).toBe(false);
    expect(temMudancas({ movidas: [] })).toBe(false);
    expect(temMudancas({ movidas: [{ referencia: "a", depoisDe: null }] })).toBe(true);
    expect(temMudancas({ aMao: escrevendoAMao(undefined, "a", "x", "Ref a.") })).toBe(true);
  });
});

describe("só a escrita à mão se move (5d-3)", () => {
  it("a automática não se move, e uma movida automática de antes não vale", () => {
    expect(podeMover({}, "c")).toBe(false);
    expect(movendoNaLista(estilo, {}, "c", "cima")).toBeUndefined();
    expect(comAsMudancas(estilo, { movidas: [{ referencia: "d", depoisDe: null }] }).referencias.map((r) => r.id).join("")).toBe("abcd");
    const soC = { aMao: { c: aMao.c } };
    expect(podeMover(soC, "c")).toBe(true);
    expect(comAsMudancas(estilo, { ...soC, movidas: movendoNaLista(estilo, soC, "c", "comeco") }).referencias.map((r) => r.id).join("")).toBe("cabd");
  });

  it("numa lista pelo texto, a escrita à mão entra no lugar pelo próprio texto, e ainda pode ser movida", () => {
    const lista: ReferenciaPronta[] = ["ALVES", "BRAGA", "COSTA", "DIAS"].map((n) => ({ id: n.toLowerCase(), pedacos: [{ texto: `${n}, Ana. Obra.` }] }));
    const ordemPeloTexto = { peloTexto: true, letras: {} };
    // A obra de Alves, escrita à mão como "CUNHA": vai para depois de Costa.
    const bloco = { aMao: { alves: { texto: [{ texto: "CUNHA, Ana. Obra." }], automatica: "ALVES, Ana. Obra." } } };
    const ids = (b: Parameters<typeof comAsMudancas>[1]) => comAsMudancas(lista, b, ordemPeloTexto).referencias.map((r) => r.id);
    expect(ids(bloco)).toEqual(["braga", "costa", "alves", "dias"]);
    // Sem a ordem pelo texto (pelo ano, um estilo numérico): fica no lugar da obra.
    expect(comAsMudancas(lista, bloco, { peloTexto: false, letras: {} }).referencias.map((r) => r.id)).toEqual(["alves", "braga", "costa", "dias"]);
    const subiu = movendoNaLista(lista, bloco, "alves", "cima", ordemPeloTexto)!;
    expect(ids({ ...bloco, movidas: subiu })).toEqual(["braga", "alves", "costa", "dias"]);
    // Voltar ao lugar pelo texto não guarda nada.
    expect(movendoNaLista(lista, { ...bloco, movidas: subiu }, "alves", "baixo", ordemPeloTexto)).toEqual([]);
  });

  it("o aviso da letra do ano: a escrita à mão que não traz a letra das citações", () => {
    const lista: ReferenciaPronta[] = [{ id: "a", pedacos: [{ texto: "SILVA, Ana. Obra A. 2025a." }] }, { id: "b", pedacos: [{ texto: "SILVA, Ana. Obra B. 2025b." }] }];
    const letras = { peloTexto: true, letras: { a: "2025a", b: "2025b" } };
    const r = comAsMudancas(lista, { aMao: { b: { texto: [{ texto: "SILVA, Ana. Obra B. 2025." }], automatica: "SILVA, Ana. Obra B. 2025b." } } }, letras);
    expect(r.avisos).toEqual([{ tipo: "letra-do-ano", referencia: "b", mensagem: expect.stringContaining("“2025b”") }]);
    const certo = comAsMudancas(lista, { aMao: { b: { texto: [{ texto: "SILVA, Ana. Obra B, 2ª ed. 2025b." }], automatica: "SILVA, Ana. Obra B. 2025b." } } }, letras);
    expect(certo.avisos).toEqual([]);
  });
});
