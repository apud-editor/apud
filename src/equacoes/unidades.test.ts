// As unidades (R27e-1), como no siunitx: o que cada código diz em texto, a letra reta e a medida que não se parte.

import { describe, expect, it } from "vitest";
import { mesmaFormula } from "./ida-e-volta";
import { lerCodigo, type No } from "./ler";
import { codigoEmTexto } from "./texto";
import { formulaNaFrase } from "./typst";

const nos = (codigo: string): No[] => lerCodigo(codigo).formula!.linhas[0].celulas.flat();
const erro = (codigo: string) => lerCodigo(codigo).erro;
const FINO = "\u202f";

describe("as unidades", () => {
  it.each([
    ["\\qty{9,81}{m/s^2}", "9,81 m/s²"],
    ["\\qty{54,8}{\\kilo\\joule\\per\\mol}", "54,8 kJ/mol"],
    ["\\qty{8,31}{\\joule\\per\\mol\\per\\kelvin}", "8,31 J/(mol K)"],
    ["\\qty{54,8}{kJ.mol^{-1}}", "54,8 kJ mol⁻¹"],
    ["\\qty{0,03}{\\per\\minute}", "0,03/min"],
    ["\\unit{\\per\\minute}", "1/min"],
    ["\\qty{0,4}{\\percent}", "0,4 %"],
    ["\\qty{0,4}{%}", "0,4 %"],
    ["\\qty{25}{\\celsius}", "25 °C"],
    ["\\num{e-3}", "10⁻³"],
    ["\\num{1,5e-3}", "1,5 × 10⁻³"],
    ["\\num{1,234(5)}", "1,234(5)"],
    ["\\num{1,2+-0,1}", "1,2 ± 0,1"],
    ["\\qty{1,2+-0,1}{m}", "(1,2 ± 0,1) m"],
    ["\\ang{30}", "30°"],
    ["\\ang{12;34;56}", "12°34′56″"],
    ["\\SI{5}{kg}", "5 kg"],
    ["\\si{kg}", "kg"],
    ["\\qty{5}{\\bar}", "5 bar"],
    ["\\qty{5}{maçãs}", "5 maçãs"],
    ["\\unit{\\metre\\squared}", "m²"],
    ["\\unit{\\square\\metre}", "m²"],
    ["\\unit{\\cubic\\centi\\metre}", "cm³"],
    ["\\unit{\\metre\\tothe{4}}", "m⁴"],
    ["\\qty[per-mode=symbol]{5}{\\metre}", "5 m"],
  ])("%s", (codigo, texto) => {
    expect(erro(codigo)).toBeUndefined();
    expect(codigoEmTexto(codigo).replaceAll(FINO, " ").replaceAll("\u00a0", " ")).toBe(texto);
  });

  it("a vírgula e o ponto ficam como a pessoa escreveu, e nada separa os milhares", () => {
    expect(codigoEmTexto("\\num{9.81}")).toBe("9.81");
    expect(codigoEmTexto("\\num{9,81}")).toBe("9,81");
    expect(codigoEmTexto("\\num{12345,678}")).toBe("12345,678");
  });

  it("os nomes das unidades só valem dentro de uma: fora, a barra é a barra e o resto é desconhecido", () => {
    expect(nos("\\bar{x}")[0]).toMatchObject({ tipo: "acento" });
    for (const x of ["\\second", "\\per", "\\kilo", "\\squared"]) expect(erro(x)?.motivo, x).toContain(x);
  });

  it("o número que não é número é um erro no lugar dele; a caixa vazia, não", () => {
    expect(erro("a+\\num{2x3}")).toMatchObject({ onde: "a+\\num{2".length });
    for (const x of ["\\qty{}{}", "\\num{}", "\\unit{}", "\\ang{}"]) expect(erro(x), x).toBeUndefined();
  });

  it("a letra da unidade é reta, e a variável ao lado, inclinada", () => {
    expect(nos("m=\\qty{3}{m}")[0]).toMatchObject({ letra: "m", alfabeto: "italico" });
    expect(JSON.stringify(nos("\\qty{3}{m}"))).toContain('"letra":"m","alfabeto":"reto"');
  });

  it("a barra na unidade não vira fração", () => {
    expect(JSON.stringify(nos("\\qty{3}{1/2}"))).not.toContain("fracao");
  });

  it("na frase, a medida que teria onde se partir vai numa caixa; a curta, não precisa", () => {
    expect(formulaNaFrase(lerCodigo("\\hbar=\\qty{6,58e-16}{eV s}").formula!)).toContain("#box(");
    expect(formulaNaFrase(lerCodigo("\\qty{5}{m}").formula!)).not.toContain("#box(");
  });

  it("para a peça de fórmula, a medida e as letras soltas não são a mesma fórmula", () => {
    expect(mesmaFormula("\\qty{5}{m}", "5\\,\\mathrm{m}")).toBe(false);
    expect(mesmaFormula("\\qty{5}{m}", "\\qty{ 5 }{m}")).toBe(true);
  });
});

describe("o grau, como se escreve por aí", () => {
  it.each(["\\qty{25}{^\\circ C}", "\\qty{25}{^{\\circ}C}", "\\qty{25}{\\degree C}", "\\qty{25}{°C}", "\\qty{25}{\\celsius}"])("%s", (codigo) => {
    expect(codigoEmTexto(codigo)).toBe("25 °C");
  });
  it("e o expoente de um comando só", () => expect(erro("\\qty{1}{m^\\alpha}")).toBeUndefined());
});
