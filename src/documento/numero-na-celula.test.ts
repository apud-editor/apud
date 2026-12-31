// O número da célula "Pela vírgula" (R27e-2): onde ele se parte, e o que não é número.

import { describe, expect, it } from "vitest";
import { escreverFormula, umaLinha } from "../equacoes/latex";
import { metadesDaCelula, numeroDaCelula, numerosDaTabela, sinalDecimalDoIdioma, type Metade, type SinalDecimal } from "./numero-na-celula";
import { ehFormula, ehTexto, type Trecho } from "./modelo";

const escrita = (m: Metade) => m.map((t) => ("pedaco" in t ? `$${escreverFormula(umaLinha(t.pedaco))}$` : ehTexto(t) ? t.texto : ehFormula(t) ? `$${t.formula}$` : "·")).join("");
/** "3.168|,2": as duas metades com um traço no meio; "centro" quando não é número. */
const partida = (celula: string | Trecho[], idioma: SinalDecimal = ","): string => {
  const trechos = typeof celula === "string" ? [{ texto: celula }] : celula;
  const n = numeroDaCelula(trechos, idioma);
  if (!n) return "centro";
  const [a, b] = metadesDaCelula(trechos, n);
  return `${escrita(a)}|${escrita(b)}`;
};
const formula = (f: string): Trecho[] => [{ formula: f }];

describe("a vírgula decimal de um número", () => {
  it.each([
    ["3,5", "3|,5"],
    ["3.168,2", "3.168|,2"],
    ["1.234.567", "1.234.567|"],
    ["1.234.567,89", "1.234.567|,89"],
    ["3.168", "3.168|"],
    ["3,168", "3|,168"],
    ["0.05", "0|.05"],
    ["0.053", "0|.053"],
    ["1234.567", "1234|.567"],
    ["3,168.2", "3,168|.2"],
    ["12", "12|"],
    ["2024", "2024|"],
    [",05", "|,05"],
    ["12 345,6", "12 345|,6"],
    ["12\u202f345", "12\u202f345|"],
    ["  7,1 ", "  7|,1 "],
  ])("num trabalho em português, %s", (celula, esperado) => expect(partida(celula)).toBe(esperado));

  it.each([
    ["3,168.2", "3,168|.2"],
    ["3,168", "3,168|"],
    ["3.168", "3|.168"],
    ["0,05", "0|,05"],
    [".05", "|.05"],
    ["1,234,567", "1,234,567|"],
  ])("num trabalho em inglês, %s", (celula, esperado) => expect(partida(celula, ".")).toBe(esperado));

  it.each([
    ["5,00 €", "5|,00 €"],
    ["5 €", "5| €"],
    ["1.250,5 R$", "1.250|,5 R$"],
    ["12,5 US$/kg", "12|,5 US$/kg"],
  ])("a moeda depois do número, %s", (celula, esperado) => expect(partida(celula)).toBe(esperado));

  it("o sinal decimal vem do idioma do trabalho", () => {
    expect(["pt-BR", "en", "en-US", "es", "fr", "it", "de"].map(sinalDecimalDoIdioma)).toEqual([",", ".", ".", ",", ",", ",", ","]);
  });
});

describe("o que acompanha o número fica no lado dele", () => {
  it.each([
    ["−0,5", "−0|,5"],
    ["–0,5", "–0|,5"],
    ["-0,5", "-0|,5"],
    ["1,000(5)", "1|,000(5)"],
    ["2,5 ± 0,1", "2|,5 ± 0,1"],
    ["± 0,1", "± 0|,1"],
    ["0,03*", "0|,03*"],
    ["12***", "12|***"],
    ["50%", "50|%"],
    ["12,5 %", "12|,5 %"],
    ["2,61 × 10⁻¹", "2|,61 × 10⁻¹"],
    ["2,61 × 10^-1", "2|,61 × 10^-1"],
    ["2,6e-5", "2|,6e-5"],
    ["< 0,001", "< 0|,001"],
    ["(0,03)", "(0|,03)"],
    ["(−0,03)", "(−0|,03)"],
    ["12 (34,5%)", "12| (34,5%)"],
    ["0,53 [0,12; 0,99]", "0|,53 [0,12; 0,99]"],
    ["R$ 1.234,50", "R$ 1.234|,50"],
    ["2,5 kg/m3", "2|,5 kg/m3"],
    ["1,2 mg·L⁻¹", "1|,2 mg·L⁻¹"],
    ["5 anos", "5| anos"],
    ["37,5 °C", "37|,5 °C"],
  ])("%s", (celula, esperado) => expect(partida(celula)).toBe(esperado));

  it("uma nota ou uma citação depois do número, e o que está sobrescrito", () => {
    expect(partida([{ texto: "3,5" }, { nota: { trechos: [{ texto: "Estimado." }] } }])).toBe("3|,5·");
    expect(partida([{ texto: "12" }, { texto: "2", marcas: ["sobrescrito"] }])).toBe("12|2");
    expect(partida([{ texto: "2,61 × 10" }, { texto: "−1", marcas: ["sobrescrito"] }])).toBe("2|,61 × 10−1");
    expect(partida([{ texto: "2,3 " }, { formula: "\\times 10^4" }])).toBe("2|,3 $\\times 10^4$");
  });
  it("o número escrito em dois pedaços, um deles em negrito", () => {
    expect(partida([{ texto: "3", marcas: ["negrito"] }, { texto: ",5" }])).toBe("3|,5");
    expect(partida([{ texto: "3.1", marcas: ["negrito"] }, { texto: "68,2" }])).toBe("3.168|,2");
  });
});

describe("o que não é número fica no centro", () => {
  it.each(["", " ", "–", "-", "n.d.", "12/03/2024", "12.10.2024", "10–20", "10-20", "10 a 20", "10h30", "10:30", "1/2", "5 de maio", "Grupo 1", "1,23,4", "1.23.456", "192.168.1.1", "3 de 4", "1,234.567,8"])("“%s”", (celula) =>
    expect(partida(celula)).toBe("centro"),
  );
  it("só uma nota, ou só uma citação", () => expect(partida([{ nota: { trechos: [] } }])).toBe("centro"));
});

describe("a célula com fórmula", () => {
  const semChaves = (s: string) => s.replace(/\{\}|\s/g, "").replace(/\{,\}/g, ",").replace(/\{\.\}/g, ".");
  it.each([
    ["2,61 \\times 10^{-1}", "$2$|$,61\\times10^{-1}$"],
    ["-0,5", "$-0$|$,5$"],
    ["<0,001", "$<0$|$,001$"],
    ["\\num{3.168,2(5)}", "$3.168$|$,2(5)$"],
    ["\\num{-5,2+-0,1}", "$-5$|$,2\\pm0,1$"],
    ["\\qty{2,5}{\\kilo\\gram}", "$2$|$,5\\,\\mathrm{kg}$"],
    ["12", "$12$|"],
    ["10^{4}", "$10$|$^{4}$"],
    ["12\\,345,6", "$12\\,345$|$,6$"],
    ["12\\,345", "$12\\,345$|"],
    ["0,05^{*}", "$0$|${,05}^{*}$"],
    ["\\left(0,05\\right)", "$(0$|$,05)$"],
  ])("%s", (f, esperado) => expect(semChaves(partida(formula(f)))).toBe(semChaves(esperado)));
  it("o ponto do milhar entre chaves ({.}) é do número, e não o fim dele", () => {
    expect(semChaves(partida(formula("1{.}234{,}5")))).toBe("$1.234$|$,5$");
    expect(semChaves(partida(formula("1{.}234")))).toBe("$1.234$|");
    expect(semChaves(partida(formula("1{,}234"), "."))).toBe("$1,234$|");
  });

  it("um atalho do trabalho que vale um número", () => {
    const n = numeroDaCelula([{ formula: "\\massa", vale: "9,81" }], ",")!;
    expect("metades" in n.corte && n.corte.metades.map((m) => m.map((x) => x.tipo === "numero" && x.numero))).toEqual([["9"], [",81"]]);
  });
  it.each(["x + 1", "\\frac{1}{2}", "10-20", "\\alpha", "\\foo", ""])("%s não começa por um número", (f) => expect(partida(formula(f))).toBe("centro"));
  it("com um sinal de fora da fórmula", () => expect(semChaves(partida([{ texto: "< " }, { formula: "0,01" }]))).toBe("<$0$|$,01$"));
});

describe("a tabulação decimal do Word só serve quando acha o mesmo lugar", () => {
  const simples = (c: string | Trecho[], idioma: SinalDecimal = ",") => numeroDaCelula(typeof c === "string" ? [{ texto: c }] : c, idioma)?.simples;
  it("serve", () => expect(["3,5", "3.168,2", "3.168", "12", "< 0,001", "0,03*", "2,61 × 10⁻¹"].map((c) => simples(c))).toEqual(Array(7).fill(true)));
  it("não serve o inteiro com o sinal decimal nos milhares: a tabulação pararia no primeiro", () => expect(simples("1,234,567")).toBe(false));
  it("não serve: espaço de milhar, o sinal do outro idioma, a fórmula e o decimal só depois", () => {
    expect(["12 345,6", "0.05", "12 (34,5%)"].map((c) => simples(c))).toEqual([false, false, false]);
    expect(simples(formula("3,5"))).toBe(false);
    expect(simples([{ texto: "2,3 " }, { formula: "\\times 10^4" }])).toBe(false);
  });
});

describe("a tabela", () => {
  it("o cabeçalho fica de fora, a célula juntada para o lado vai para o centro, e só as células escolhidas entram", () => {
    const c = (texto: string): Trecho[] => (texto ? [{ texto }] : []);
    const numeros = numerosDaTabela(
      {
        linhas: [[c("Ano"), c("2024")], [c("a"), c("3,5")], [c("4,5"), c("")], [c("b"), c("7,5")], [c("c"), c("8,5")]],
        cabecalho: 1,
        juncoes: [{ linha: 2, coluna: 0, linhas: 1, colunas: 2 }],
        alinhamentos: [
          { linha: 0, coluna: 1, alinhamento: "pela vírgula" },
          { linha: 1, coluna: 1, alinhamento: "pela vírgula" },
          { linha: 2, coluna: 0, alinhamento: "pela vírgula" },
          { linha: 3, coluna: 1, alinhamento: "à direita" },
          { linha: 4, coluna: 1, alinhamento: "pela vírgula" },
        ],
      },
      ",",
    );
    expect([...numeros].map(([k, n]) => [k, !!n])).toEqual([["1,1", true], ["2,0", false], ["4,1", true]]);
  });
});
