// Mover e escrever à mão uma referência da lista (5d-2).

import { describe, expect, it } from "vitest";
import { comAsMudancas } from "./lista-a-mao";
import { movendoNaLista, noAutomatico, noLugarDoEstilo, escrevendoAMao, temMudancas } from "./lista-na-tela";
import type { ReferenciaPronta } from "./lista";

const estilo: ReferenciaPronta[] = ["a", "b", "c", "d"].map((id) => ({ id, pedacos: [{ texto: `Ref ${id}.` }] }));
const ordem = (b: Parameters<typeof comAsMudancas>[1]) => comAsMudancas(estilo, b).referencias.map((r) => r.id).join("");

describe("mover uma referência na lista", () => {
  it("sobe, desce, vai para o começo e para o fim", () => {
    expect(ordem({ movidas: movendoNaLista(estilo, {}, "c", "cima") })).toBe("acbd");
    expect(ordem({ movidas: movendoNaLista(estilo, {}, "b", "baixo") })).toBe("acbd");
    expect(ordem({ movidas: movendoNaLista(estilo, {}, "d", "comeco") })).toBe("dabc");
    expect(ordem({ movidas: movendoNaLista(estilo, {}, "a", "fim") })).toBe("bcda");
  });

  it("não há para onde ir no começo e no fim", () => {
    expect(movendoNaLista(estilo, {}, "a", "cima")).toBeUndefined();
    expect(movendoNaLista(estilo, {}, "a", "comeco")).toBeUndefined();
    expect(movendoNaLista(estilo, {}, "d", "baixo")).toBeUndefined();
    expect(movendoNaLista(estilo, {}, "d", "fim")).toBeUndefined();
    expect(movendoNaLista(estilo, {}, "zzz", "cima")).toBeUndefined();
  });

  it("voltar à ordem do estilo não guarda nada", () => {
    const subiu = movendoNaLista(estilo, {}, "c", "cima")!;
    expect(movendoNaLista(estilo, { movidas: subiu }, "c", "baixo")).toEqual([]);
  });

  it("vários passos seguidos dão sempre a ordem que a pessoa viu", () => {
    // Um passeio com muitos movimentos, conferido contra uma conta simples na lista.
    const passos: [string, "cima" | "baixo" | "comeco" | "fim"][] = [["c", "cima"], ["c", "cima"], ["a", "fim"], ["d", "comeco"], ["b", "baixo"], ["a", "cima"], ["c", "fim"], ["d", "baixo"], ["b", "comeco"]];
    let esperado = ["a", "b", "c", "d"];
    let movidas: ReturnType<typeof movendoNaLista> = [];
    for (const [id, para] of passos) {
      const de = esperado.indexOf(id);
      const alvo = para === "cima" ? de - 1 : para === "baixo" ? de + 1 : para === "comeco" ? 0 : esperado.length - 1;
      const novas = movendoNaLista(estilo, { movidas }, id, para);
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
    expect(comAsMudancas(sem, { movidas: m }).referencias.map((r) => r.id).join("")).toBe("acd");
  });

  it("voltar uma referência ao lugar do estilo tira só as mudanças de lugar dela", () => {
    const m = movendoNaLista(estilo, { movidas: movendoNaLista(estilo, {}, "c", "cima")! }, "d", "comeco")!;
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
