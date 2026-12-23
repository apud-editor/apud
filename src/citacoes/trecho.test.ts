import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import type { TrechoDeTexto } from "../documento/modelo";
import { avisoDeLimite, limiteDaCitacaoCurta, limiteDoPerfil } from "./limite";
import { citacaoDoTrecho, soAsPalavras, trechoNoTexto } from "./trecho";

const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const t = (texto: string): TrechoDeTexto[] => [{ texto }];
const palavras = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(" ");
const escrito = (r: ReturnType<typeof trechoNoTexto>) => r?.paragrafos.map((p) => p.map((x) => x.texto).join(""));

describe("o trecho curto", () => {
  it.each([
    ["A memória é a condição.", "“A memória é a condição”"],
    ["Quem diz “basta” não volta.", "“Quem diz ‘basta’ não volta”"],
    ['Quem diz "basta" não volta.', "“Quem diz ‘basta’ não volta”"],
    ["Ele disse: “não volto.”", "“Ele disse: ‘não volto’”"],
    ["Por quê?", "“Por quê?”"],
    ["E assim foi...", "“E assim foi...”"],
    ["E assim foi…", "“E assim foi…”"],
    ["  duas\nlinhas   e\n\num parágrafo. ", "“duas linhas e um parágrafo”"],
    ["d'água e copo d’água", "“d'água e copo d’água”"],
  ])("%s", (anotado, noTexto) => {
    expect(escrito(trechoNoTexto(t(anotado), abnt))).toEqual([noTexto]);
    expect(escrito(trechoNoTexto(t(anotado), apa))).toEqual([noTexto]);
  });

  it("vazio, não é nada", () => {
    expect(trechoNoTexto(t(" \n "), abnt)).toBeNull();
    expect(trechoNoTexto([], abnt)).toBeNull();
  });

  it("leva o destaque da pessoa, e as aspas ficam fora dele", () => {
    const r = trechoNoTexto([{ texto: "A " }, { texto: "memória.", marcas: ["negrito"] }], abnt)!;
    expect(r.paragrafos).toEqual([[{ texto: "“A " }, { texto: "memória", marcas: ["negrito"] }, { texto: "”" }]]);
  });
});

describe("curto ou longo, pelo modelo", () => {
  it("APA: 39 palavras entram na frase; 40 viram citação em bloco", () => {
    expect(trechoNoTexto(t(palavras(39)), apa)!.longo).toBe(false);
    expect(trechoNoTexto(t(palavras(40)), apa)!.longo).toBe(true);
    expect(trechoNoTexto(t(palavras(40)), apa, true)!.longo).toBe(false);
  });

  it("ABNT: até três linhas entram na frase", () => {
    const tresLinhas = "a".repeat(85 * 3 - 2);
    expect(trechoNoTexto(t(tresLinhas), abnt)!.longo).toBe(false);
    expect(trechoNoTexto(t(`${tresLinhas}b`), abnt)!.longo).toBe(true);
    // O ponto final sai antes da conta.
    expect(trechoNoTexto(t(`${tresLinhas}.`), abnt)!.longo).toBe(false);
  });

  it("o longo não leva aspas, e os parágrafos, as aspas de dentro e o ponto final ficam", () => {
    expect(escrito(trechoNoTexto(t(`${palavras(30)}.\n\nEle “disse”  ${palavras(20)}.`), apa))).toEqual([`${palavras(30)}.`, `Ele “disse” ${palavras(20)}.`]);
  });

  it("o que entra curto nunca leva o aviso de que é longo, e o limite vale com o aviso desligado", () => {
    for (const { perfil, modelo } of [carregarNorma("abnt.txt"), carregarNorma("apa.txt")]) {
      for (let n = 1; n < 60; n++) {
        const texto = t(`Ele disse “isto”: ${palavras(n)}.`);
        const r = trechoNoTexto(texto, modelo)!;
        const aviso = avisoDeLimite([...r.paragrafos[0], { texto: " " }, { citacao: citacaoDoTrecho({ obra: "a" }, texto) }], r.paragrafos[0].length + 1, limiteDoPerfil(perfil)!);
        if (!r.longo) expect(aviso).toBeNull();
      }
      const calado = { ...perfil, regras: new Map(perfil.regras) };
      const regra = calado.regras.get("citacao curta, passou do limite") ?? calado.regras.get("citação curta, passou do limite")!;
      calado.regras.set(regra.chave, { ...regra, texto: "não avisar" });
      expect(limiteDoPerfil(calado)).toBeNull();
      expect(limiteDaCitacaoCurta(calado)).toEqual(limiteDoPerfil(perfil));
    }
  });
});

describe("a citação do trecho", () => {
  const p31 = { tipo: "pagina" as const, valor: "31" };
  it("é direta, entre parênteses, com a página", () => {
    expect(citacaoDoTrecho({ obra: "a", localizador: p31 }, t("x"))).toEqual({ tipo: "parenteses", direta: true, obras: [{ referencia: "a", localizador: p31 }] });
  });
  it("com destaque, leva a marca do grifo", () => {
    expect(citacaoDoTrecho({ obra: "a" }, [{ texto: "x", marcas: ["italico"] }])).toMatchObject({ obras: [{ grifo: true }] });
  });
  it("de outra obra, é uma citação de citação com a obra lida", () => {
    expect(citacaoDoTrecho({ obra: "a", localizador: p31, original: " CNDH, 2019 ", referenciaOriginal: "b" }, t("x"))).toEqual({ tipo: "apud", direta: true, original: "CNDH, 2019", referenciaOriginal: "b", obra: { referencia: "a", localizador: p31 } });
  });
});

it("as palavras não ligam para as aspas, os espaços e o ponto final", () => {
  expect(soAsPalavras("“Quem diz ‘basta’  não volta”")).toBe(soAsPalavras('Quem diz "basta" não volta.'));
});
