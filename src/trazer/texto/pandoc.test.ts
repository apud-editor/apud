import { describe, expect, it } from "vitest";
import { MARCA_DA_CITACAO, protegerAsCitacoes, temCitacaoDoPandoc } from "./pandoc";

const conhecidas = new Set(["silva2020", "lima2018", "rocha2018", "prado2020", "maria"]);
const protegido = (t: string, c: ReadonlySet<string> | null = conhecidas) => protegerAsCitacoes(t, c);

describe("as citações do Pandoc", () => {
  it("a citação entre colchetes, com a página", () => {
    const r = protegido("Veja [@silva2020, p. 15] aqui.");
    expect(r.citacoes).toHaveLength(1);
    expect(r.citacoes[0]).toMatchObject({ forma: "parenteses", obras: [{ chave: "silva2020", localizador: { tipo: "pagina", valor: "15" } }], textoOriginal: "[@silva2020, p. 15]" });
    expect(r.texto.replace(MARCA_DA_CITACAO, "<$1>")).toBe("Veja <0> aqui.");
  });

  it("várias obras, o texto antes e o texto depois", () => {
    const r = protegido("[cf. @silva2020, pp. 4-5; @lima2018, grifos no original]");
    expect(r.citacoes[0].obras).toEqual([
      { chave: "silva2020", localizador: { tipo: "pagina", valor: "4-5" }, antes: "cf." },
      { chave: "lima2018", depois: "grifos no original" },
    ]);
  });

  it("o localizador com o texto depois dele", () => {
    const r = protegido("[@silva2020, cap. 3, grifo nosso]");
    expect(r.citacoes[0].obras[0]).toEqual({ chave: "silva2020", localizador: { tipo: "outro", rotulo: "cap.", valor: "3" }, depois: "grifo nosso" });
  });

  it("a citação no texto: @chave com ou sem o localizador entre colchetes", () => {
    const r = protegido("Para @prado2020 [p. 412], o lugar. Segundo @lima2018, ele começa antes.");
    expect(r.citacoes.map((c) => [c.forma, c.obras[0].chave, c.obras[0].localizador, c.textoOriginal])).toEqual([
      ["narrativa", "prado2020", { tipo: "pagina", valor: "412" }, "@prado2020 [p. 412]"],
      ["narrativa", "lima2018", undefined, "@lima2018"],
    ]);
    expect(r.texto).not.toContain("@");
  });

  it("só o ano: [-@chave] e -@chave", () => {
    const r = protegido("[-@silva2020, p. 3] e -@lima2018");
    expect(r.citacoes.map((c) => [c.forma, c.obras[0].chave])).toEqual([
      ["soAno", "silva2020"],
      ["soAno", "lima2018"],
    ]);
  });

  it("a citação de citação: [original apud @chave, p. 98]", () => {
    const r = protegido("[Rose, 1985 apud @prado2020, p. 98]");
    expect(r.citacoes[0]).toMatchObject({ forma: "apud", original: "Rose, 1985", obras: [{ chave: "prado2020", localizador: { tipo: "pagina", valor: "98" } }] });
  });

  it("a barra antes do colchete é texto, e o e-mail, o link e a nota não são citação", () => {
    const r = protegido("\\[@silva2020] fala com a@silva2020.com, [@silva2020](https://x.org) e [^1] e ![@silva2020](a.png)");
    expect(r.citacoes).toHaveLength(0);
  });

  it("@maria, que o .bib tem, é citação; @joana, que ele não tem, é texto; silva2021 tem cara de obra e avisa", () => {
    const r = protegido("@maria @joana @silva2021");
    expect(r.citacoes.map((c) => c.obras[0].chave)).toEqual(["maria", "silva2021"]);
    expect(r.texto).toContain("@joana");
  });

  it("sem .bib nenhuma citação entra, e as que seriam citações são contadas", () => {
    const r = protegido("Veja [@silva2020, p. 15] e @lima2018 e @joana.", null);
    expect(r.citacoes).toHaveLength(0);
    expect(r.semObras).toEqual(["[@silva2020, p. 15]", "@lima2018"]);
    expect(r.texto).toBe("Veja [@silva2020, p. 15] e @lima2018 e @joana.");
  });

  it("o ponto final depois da chave não faz parte dela", () => {
    const r = protegido("Como disse @silva2020.");
    expect(r.citacoes[0].obras[0].chave).toBe("silva2020");
    expect(r.texto.endsWith(".")).toBe(true);
  });

  it("temCitacaoDoPandoc", () => {
    expect(temCitacaoDoPandoc("nada aqui, a@b.com")).toBe(false);
    expect(temCitacaoDoPandoc("veja [@x]")).toBe(true);
    expect(temCitacaoDoPandoc("segundo @silva2020")).toBe(true);
  });
});
