// O painel completo nos blocos da Abertura e nas peças (etapa 3e-3).

import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Abertura } from "../documento/modelo";
import { painelDoElemento } from "../modelos/painel";
import { aberturaComExcecoes, alvoNaAbertura } from "./alvo-da-abertura";
import { copiaDasFaixas } from "./pecas";

const abnt = carregarModelo("abnt.txt");

const abertura = (): Abertura => ({
  semIdentificacao: false,
  guardados: [],
  blocos: [{ tipo: "capa" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }, { tipo: "agradecimentos", paragrafos: [] }],
});

describe("o alvo do painel na Abertura", () => {
  it("um bloco da abertura: o elemento, o nome e as exceções dele", () => {
    const a = abertura();
    a.blocos[2] = { tipo: "agradecimentos", paragrafos: [], excecoes: { "página nova": "não" } };
    expect(alvoNaAbertura(a, abnt, { tipo: "bloco", bloco: 2 })).toEqual({ elemento: "abertura.agradecimentos", nome: "Agradecimentos", frase: "este bloco", excecoes: { "página nova": "não" } });
    expect(alvoNaAbertura(a, abnt, { tipo: "bloco", bloco: 1 })).toMatchObject({ elemento: "abertura.resumo", frase: "este bloco" });
  });

  it("uma peça da capa: o elemento da peça, mesmo sem a capa ter sido arrumada", () => {
    const a = abertura();
    const peca = copiaDasFaixas(abnt, "capa", undefined).topo[0];
    const alvo = alvoNaAbertura(a, abnt, { tipo: "peça", bloco: 0, faixa: "topo", peca: 0 });
    expect(alvo?.elemento).toMatch(/^abertura\.pecas\./);
    expect(alvo?.nome).toMatch(/^Capa · /);
    expect(alvo?.frase).toBe("esta peça");
    expect(alvo?.excecoes).toBe(peca.excecoes);
  });

  it("lugar que não existe mais, ou bloco que não tem peças: nada", () => {
    expect(alvoNaAbertura(abertura(), abnt, { tipo: "bloco", bloco: 9 })).toBeNull();
    expect(alvoNaAbertura(abertura(), abnt, { tipo: "peça", bloco: 1, faixa: "topo", peca: 0 })).toBeNull();
    expect(alvoNaAbertura(abertura(), abnt, { tipo: "peça", bloco: 0, faixa: "topo", peca: 99 })).toBeNull();
  });

  it("o painel existe para todo alvo", () => {
    const a = abertura();
    for (const lugar of [{ tipo: "bloco", bloco: 0 }, { tipo: "bloco", bloco: 1 }, { tipo: "bloco", bloco: 2 }, { tipo: "peça", bloco: 0, faixa: "topo", peca: 0 }] as const) {
      const alvo = alvoNaAbertura(a, abnt, lugar)!;
      expect(() => painelDoElemento(abnt, abnt, alvo.elemento, alvo.excecoes), alvo.elemento).not.toThrow();
    }
  });
});

describe("gravar o só este na Abertura", () => {
  it("num bloco: grava e tira, sem mexer nos outros", () => {
    const a = abertura();
    const com = aberturaComExcecoes(a, abnt, { tipo: "bloco", bloco: 2 }, { "página nova": "não" });
    expect(com.blocos[2]).toMatchObject({ tipo: "agradecimentos", excecoes: { "página nova": "não" } });
    expect(com.blocos[0]).toBe(a.blocos[0]);
    const sem = aberturaComExcecoes(com, abnt, { tipo: "bloco", bloco: 2 }, undefined);
    expect("excecoes" in sem.blocos[2]).toBe(false);
    // Vazio também tira.
    expect("excecoes" in aberturaComExcecoes(com, abnt, { tipo: "bloco", bloco: 2 }, {}).blocos[2]).toBe(false);
  });

  it("numa peça: a folha passa a guardar as faixas dela, com a exceção só nessa peça; tirar volta às faixas do modelo", () => {
    const a = abertura();
    const lugar = { tipo: "peça", bloco: 0, faixa: "topo", peca: 0 } as const;
    const alvo = alvoNaAbertura(a, abnt, lugar)!;
    const linha = painelDoElemento(abnt, abnt, alvo.elemento).secoes[0].abas.aparência.find((l) => l.aceitaSoEste)!;
    const com = aberturaComExcecoes(a, abnt, lugar, { [linha.propriedade]: "x" });
    const capa = com.blocos[0] as { faixas?: Record<string, Array<{ excecoes?: object }>> };
    expect(capa.faixas?.topo[0].excecoes).toEqual({ [linha.propriedade]: "x" });
    expect(capa.faixas?.topo[1]?.excecoes).toBeUndefined();
    const sem = aberturaComExcecoes(com, abnt, lugar, undefined);
    expect((sem.blocos[0] as { faixas?: unknown }).faixas).toBeUndefined();
  });

  it("lugar que não existe: a mesma abertura", () => {
    const a = abertura();
    expect(aberturaComExcecoes(a, abnt, { tipo: "bloco", bloco: 9 }, { x: "y" })).toBe(a);
    expect(aberturaComExcecoes(a, abnt, { tipo: "peça", bloco: 1, faixa: "topo", peca: 0 }, { x: "y" })).toBe(a);
  });
});
