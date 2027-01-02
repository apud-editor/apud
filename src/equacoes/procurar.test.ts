import { aoSairDaBusca } from "./procurar";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "./catalogo";
import { lerCodigo } from "./ler";
import { achadosDosAtalhos, comandoCompleto, gruposDaBusca, procurar, usados } from "./procurar";

const comandos = (q: string, n = 5) => procurar(q).slice(0, n).map((a) => a.comando);

describe("a busca das fórmulas", () => {
  it.each([
    ["vetor", "\\vec"],
    ["infinito", "\\infty"],
    ["raiz", "\\sqrt"],
    ["fracao", "\\frac"],
    ["Fração", "\\frac"],
    ["soma", "\\sum"],
    ["alfa", "\\alpha"],
    ["media", "\\bar"],
    ["medida", "\\qty"],
    ["unidade", "\\qty"],
    ["metro", "\\qty"],
    ["quilo", "\\qty"],
    ["química", "\\ce"],
    ["reação", "\\ce"],
    ["íon", "\\ce"],
    ["molécula", "\\ce"],
    ["\\al", "\\alpha"],
    ["\\in", "\\in"],
    ["\\inf", "\\inf"],
    ["seno", "\\operatorname{sen}"],
    ["pertence", "\\in"],
    ["\\Delta", "\\Delta"],
    ["\\delta", "\\delta"],
    ["\\bm", "\\bm"],
  ])("%s acha primeiro %s", (q, esperado) => {
    expect(comandos(q, 1)).toEqual([esperado]);
  });

  it("acha todo comando do catálogo pelo que se digita", () => {
    // O `\ ` (barra e espaço) já entra ao ser digitado.
    const faltam = CATALOGO.filter((i) => i.comando !== "\\ " && !procurar(i.comando, 500).some((a) => a.comando === i.comando)).map((i) => i.comando);
    expect(faltam).toEqual([]);
  });

  it("junta os muitos nomes da mesma peça numa linha", () => {
    const contas = procurar("conta em várias linhas");
    expect(contas.filter((a) => a.nome === contas[0].nome)).toHaveLength(1);
  });

  it("com a palavra pela metade, a barra em cima também vem antes do ângulo que abre", () => {
    for (const q of ["méd", "médi", "média"]) expect(comandos(q, 60).indexOf("\\bar"), q).toBeLessThan(comandos(q, 60).indexOf("\\langle"));
  });

  it("a palavra pela metade já acha o que ela começa", () => {
    for (const q of ["méd", "médi", "quími", "vet"]) expect(comandos(q, 1), q).toEqual([q.startsWith("m") ? "\\bar" : q === "vet" ? "\\vec" : "\\ce"]);
  });

  it("os atalhos da pessoa vêm primeiro, pelo nome ou pela barra, e têm grupo próprio", () => {
    const dela = [
      { nome: "norma", valor: "\\|#1\\|", caixas: 1 },
      { nome: "R", valor: "\\mathbb{R}" },
    ];
    for (const q of ["norma", "nor", "\\nor", "\\"]) expect(procurar(q, 60, dela)[0], q).toMatchObject({ comando: "\\norma", modelo: "\\norma{#?}" });
    expect(procurar("\\R", 60, dela)[0].comando).toBe("\\R");
    expect(procurar("raiz", 60, dela)[0].comando).toBe("\\sqrt");
    expect(achadosDosAtalhos(dela).map((a) => a.comando)).toEqual(["\\norma", "\\R"]);
    expect(comandoCompleto("\\norma{", dela)).toEqual({ faz: "comando", comando: "\\norma", modelo: "\\norma{#?}", depois: "{" });
    expect(comandoCompleto("\\norma", dela)).toBeNull();
    expect(comandoCompleto("\\norma{", [])).toBeNull();
  });

  it("na caixa da unidade, o nome dela entra em sinais; fora, não", () => {
    expect(comandoCompleto("\\kilo ", [], true)).toEqual({ faz: "unidade", sinais: "k" });
    expect(comandoCompleto("\\per ", [], true)).toEqual({ faz: "unidade", sinais: "/" });
    expect(comandoCompleto("\\squared ", [], true)).toEqual({ faz: "unidade", sinais: "^2" });
    expect(comandoCompleto("\\kilo ")).toBeNull();
    expect(comandoCompleto("\\alpha ", [], true)).toMatchObject({ faz: "comando" });
  });

  it("não acha o que não existe", () => {
    expect(procurar("zzzz")).toEqual([]);
    expect(procurar("   ")).toEqual([]);
  });

  it("mostra os grupos na ordem combinada, sem espaços nem ajustes", () => {
    const grupos = gruposDaBusca();
    expect(grupos.map((g) => g.nome)).toEqual(["Estruturas", "Química e unidades", "Funções", "Grego", "Acentos e letras", "Sinais", "Setas", "Conjuntos"]);
    const todos = grupos.flatMap((g) => g.itens.map((i) => i.comando));
    expect(todos).not.toContain("\\quad");
    expect(todos).not.toContain("\\hline");
    // Uma peça pode estar em dois grupos (a chave embaixo é estrutura e é acento), mas não duas vezes no mesmo.
    for (const g of grupos) expect(new Set(g.itens.map((i) => i.amostra)).size).toBe(g.itens.length);
  });

  it("todo desenho da busca é uma fórmula que o leitor entende", () => {
    const ruins = [...gruposDaBusca().flatMap((g) => g.itens), ...CATALOGO.flatMap((i) => procurar(i.comando, 500))].filter((a) => a.amostra && lerCodigo(a.amostra).erro).map((a) => a.amostra);
    expect([...new Set(ruins)]).toEqual([]);
  });

  it("os usados vêm das fórmulas do trabalho, os mais usados primeiro", () => {
    expect(usados(["\\alpha+\\beta", "\\beta\\cdot\\frac{1}{2}", "\\begin{pmatrix}\\beta\\end{pmatrix}"]).map((a) => a.comando)).toEqual(["\\beta", "\\alpha", "\\cdot"]);
  });
});

describe("o comando escrito inteiro", () => {
  it.each([
    ["\\", null],
    ["\\alp", null],
    ["\\alpha", null],
    ["\\alpha ", { faz: "comando", comando: "\\alpha", modelo: "\\alpha", depois: " " }],
    ["\\frac{", { faz: "comando", comando: "\\frac", modelo: "\\frac{#?}{#?}", depois: "{" }],
    ["\\naoexiste ", null],
    ["\\\\", { faz: "linhaNova" }],
    ["\\left(", { faz: "abrir", abre: "\\left(", fecha: "\\right)", depois: "" }],
    ["\\left\\langle ", { faz: "abrir", abre: "\\left\\langle", fecha: "\\right\\rangle ", depois: " " }],
    ["\\right)", { faz: "fechar", texto: "\\right)", depois: "" }],
    ["\\begin{pma", null],
    ["\\end{pmatrix}", { faz: "fechar", texto: "\\end{pmatrix}", depois: "" }],
    ["\\begin{array}", null],
    ["\\begin{array}{c|c}", { faz: "abrir", abre: "\\begin{array}{c|c}", fecha: "\\end{array}", depois: "" }],
    ["\\frac{1}{2}", { faz: "colar", codigo: "\\frac{1}{2}" }],
  ])("%s", (escrito, esperado) => {
    expect(comandoCompleto(escrito)).toEqual(esperado);
  });
});

// R27o-6 (item 47).
describe("o comando que estava na busca quando a pessoa saiu dela", () => {
  it.each([
    ["\\", null],
    ["soma", null],
    ["\\alpha", { faz: "comando", comando: "\\alpha" }],
    ["\\alp", { faz: "comoEsta", texto: "\\alp" }],
  ])("%s", (escrito, esperado) => {
    if (esperado) expect(aoSairDaBusca(escrito)).toMatchObject(esperado);
    else expect(aoSairDaBusca(escrito)).toBeNull();
  });
});
