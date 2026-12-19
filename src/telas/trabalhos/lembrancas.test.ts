// A ordem, a vista e "aberto por último" da tela Trabalhos (R6f, M-61 e M-62).

import { describe, expect, it } from "vitest";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { dataDaOrdem, lembrancaMovida, lembrarAberto, lerAbertos, lerOrdem, lerVista, gravarOrdem, gravarVista, nomeLidoDoTrabalho, ordenar, quando, type Armazem } from "./lembrancas";

const memoria = (): Armazem => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

const linha = (arquivo: string, nome: string, editado: string): LinhaDoPainel => ({ arquivo, modificado: 0, trabalho: { nome, modificadoEm: editado } as LinhaDoPainel["trabalho"] });

describe("a ordem dos trabalhos", () => {
  const linhas = [linha("b.apud", "Bárbara", "2026-12-02T10:00:00Z"), linha("a.apud", "abelha", "2026-12-03T10:00:00Z"), linha("c.apud", "Caderno 10", "2026-12-01T10:00:00Z"), linha("d.apud", "Caderno 9", "2026-12-01T10:00:00Z")];

  it("última edição: a mais recente primeiro", () => {
    expect(ordenar(linhas, "edicao").map((l) => l.arquivo)).toEqual(["a.apud", "b.apud", "d.apud", "c.apud"]);
  });

  it("nome: de A a Z em português, sem ligar para maiúsculas e acentos, com os números em ordem", () => {
    expect(ordenar(linhas, "nome").map((l) => l.trabalho!.nome)).toEqual(["abelha", "Bárbara", "Caderno 9", "Caderno 10"]);
  });

  it("aberto por último: os abertos primeiro; os nunca abertos no fim, pela edição, e sem data", () => {
    const abertos = { "c.apud": 200, "b.apud": 100 };
    expect(ordenar(linhas, "aberto", abertos).map((l) => l.arquivo)).toEqual(["c.apud", "b.apud", "a.apud", "d.apud"]);
    expect(dataDaOrdem(linhas[1], "aberto", abertos)).toBeUndefined();
  });
});

describe("o que a tela lembra", () => {
  it("a vista e a ordem; um valor estranho volta ao padrão", () => {
    const a = memoria();
    expect(lerVista(a)).toBe("previas");
    expect(lerOrdem(a)).toBe("edicao");
    gravarVista("lista", a);
    gravarOrdem("nome", a);
    expect(lerVista(a)).toBe("lista");
    expect(lerOrdem(a)).toBe("nome");
    a.setItem("apud:trabalhos-ordem", "qualquer");
    expect(lerOrdem(a)).toBe("edicao");
  });

  it("aberto por último acompanha o trabalho que muda de pasta ou de nome", () => {
    const a = memoria();
    lembrarAberto("Relato.apud", 123, a);
    lembrancaMovida("Relato.apud", "TCC/Relato.apud", a);
    expect(lerAbertos(a)).toEqual({ "TCC/Relato.apud": 123 });
  });
});

describe("a data ao lado do trabalho", () => {
  const agora = new Date(2026, 11, 17, 15, 0);
  it("hoje, ontem, ou a data", () => {
    expect(quando(new Date(2026, 11, 17, 9, 5).getTime(), agora)).toBe("hoje, 09:05");
    expect(quando(new Date(2026, 11, 16, 21, 30).getTime(), agora)).toBe("ontem, 21:30");
    expect(quando(new Date(2026, 10, 2, 8, 0).getTime(), agora)).toBe("02/11/2026");
    expect(quando(undefined, agora)).toBe("");
  });
});

describe("nomeLidoDoTrabalho (R8a, linhas 20 e 21)", () => {
  it("começa pelo que está escrito: o nome do trabalho", () => {
    const n = nomeLidoDoTrabalho({ nome: "Meu artigo", naLista: false, data: "ontem", obrasTravadas: true });
    expect(n.startsWith("Meu artigo")).toBe(true);
    expect(n).toContain("obras travadas");
  });
  it("na lista, o tipo, o modelo e a data vêm na ordem das colunas", () => {
    const n = nomeLidoDoTrabalho({ nome: "Meu artigo", naLista: true, tipo: "Artigo", modelo: "ABNT", data: "ontem" });
    expect(n).toBe("Meu artigo, Artigo, ABNT, ontem");
  });
  it("sem obras travadas, não fala delas", () => {
    expect(nomeLidoDoTrabalho({ nome: "X", naLista: false })).not.toContain("travadas");
  });
});
