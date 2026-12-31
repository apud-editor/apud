import { mhchemParser } from "mhchemparser";
import { describe, expect, it } from "vitest";
import { lerCodigo, type No } from "./ler";
import { comAsChavesEmOrdem, reacoes } from "./quimica";
import { codigoEmTexto } from "./texto";

// A leitura da química (R27e-1), comparada com a do mhchem, o pacote do LaTeX que faz isto (a mhchemparser é dele, e só serve aqui
// nos testes): as mesmas letras, retas ou em itálico, no mesmo lugar (na linha, em cima, embaixo).

/** Um sinal, o lugar dele e se está em itálico. */
type Sinal = string;
const sinal = (l: string, lugar: string, italico: boolean): Sinal => `${lugar}${l}${italico ? "/" : ""}`;
const MESMO: Readonly<Record<string, string>> = { "-": "−", "‐": "−", "∙": "•", "∗": "*", "′": "'", "→": "→", ".": ".", "≈": "≈" };
const acertar = (l: string) => MESMO[l] ?? l;

/** O LaTeX que o mhchem dá, sem o que só ajusta o desenho. */
function doMhchem(tex: string): Sinal[] {
  let i = 0;
  const saida: Sinal[] = [];
  const COMANDOS: Readonly<Record<string, string>> = {
    rightarrow: "→", longrightarrow: "→", longleftarrow: "←", longleftrightarrow: "↔", longrightleftharpoons: "⇌", longRightleftharpoons: "⥂", longLeftrightharpoons: "⥄", longleftrightarrows: "⇄", downarrow: "↓", uparrow: "↑", cdot: "⋅", equiv: "≡", pm: "±", ldots: "…", bullet: "•", prime: "'", ll: "≪", gg: "≫", approx: "≈", times: "×",
    Delta: "Δ", alpha: "α", beta: "β", gamma: "γ", lambda: "λ", mu: "μ", leftarrow: "←",
  };
  const grupo = (): string => {
    while (tex[i] === " ") i++;
    if (tex[i] !== "{") {
      const m = /^\\[a-zA-Z]+|^[^]/.exec(tex.slice(i))![0];
      i += m.length;
      return m;
    }
    let fundo = 0;
    const abre = i;
    for (; i < tex.length; i++) {
      if (tex[i] === "\\") i++;
      else if (tex[i] === "{") fundo++;
      else if (tex[i] === "}" && --fundo === 0) break;
    }
    return tex.slice(abre + 1, i++);
  };
  const ler = (dentro: string, lugar: string, reto: boolean) => {
    const [t, k] = [tex, i];
    [tex, i] = [dentro, 0];
    andar(lugar, reto);
    [tex, i] = [t, k];
  };
  function andar(lugar: string, reto: boolean) {
    while (i < tex.length) {
      const c = tex[i];
      if (/[\s~&]/.test(c)) i++;
      else if (c === "{") ler(grupo(), lugar, reto);
      else if (c === "^" || c === "_") {
        i++;
        ler(grupo(), c === "^" ? "^" : "_", reto);
      } else if (c === "\\") {
        const nome = /^\\([a-zA-Z]+|[^])/.exec(tex.slice(i))![1];
        i += nome.length + 1;
        if (nome === "mathrm" || nome === "text") ler(grupo(), lugar, true);
        else if (nome === "vphantom" || nome === "hphantom") grupo();
        else if (nome === "smash") {
          if (tex[i] === "[") i = tex.indexOf("]", i) + 1;
          ler(grupo(), lugar, reto);
        } else if (nome === "llap" || nome === "mathrel") ler(grupo(), lugar, reto);
        else if (nome === "mkern" || nome === "mskip" || nome === "lower") i += /^-?[\d.]+(?:mu|em)?\s*/.exec(tex.slice(i))![0].length;
        else if (nome === "mathchoice") {
          ler(grupo(), lugar, reto);
          for (let k = 0; k < 3; k++) grupo();
        } else if (nome === "textstyle" || nome === "/" || /^[,;: ]$/.test(nome)) continue;
        else if (nome === "frac") {
          ler(grupo(), lugar, reto);
          saida.push(sinal("/", lugar, false));
          ler(grupo(), lugar, reto);
        } else if (nome === "overset" || nome === "underset") {
          const nota = grupo();
          const base = grupo();
          ler(base, lugar, reto);
          ler(nota, nome === "overset" ? "^" : "_", reto);
        } else if (/^x(right|left)/.test(nome)) {
          let baixo = "";
          if (tex[i] === "[") {
            i++;
            baixo = grupo();
            i++;
          }
          saida.push(sinal(COMANDOS[nome.slice(1)] ?? { leftrightarrow: "↔" }[nome.slice(1)] ?? nome, lugar, false));
          ler(grupo(), "^", reto);
          ler(baixo, "_", reto);
        } else if (/^[{}%$#_&]$/.test(nome)) saida.push(sinal(nome, lugar, false));
        else if (COMANDOS[nome]) saida.push(sinal(COMANDOS[nome], lugar, /^(?:alpha|beta|gamma|lambda|mu)$/.test(nome) && !reto));
        else throw new Error(`o teste não conhece \\${nome} em ${tex}`);
      } else {
        i++;
        saida.push(sinal(acertar(c), lugar, /[a-zA-Z]/.test(c) && !reto));
      }
    }
  }
  andar("", false);
  return saida;
}

/** O mesmo, da nossa árvore. */
function daArvore(nos: readonly No[], lugar = ""): Sinal[] {
  return nos.flatMap((n): Sinal[] => {
    const la = (l: No[] | undefined, onde: string) => daArvore(l ?? [], onde);
    switch (n.tipo) {
      case "letra":
        return [sinal(acertar(n.letra), lugar, n.alfabeto === "italico" && !n.sinal && /[a-zA-Zα-ω]/.test(n.letra))];
      case "numero":
        return [...n.numero].map((c) => sinal(c, lugar, false));
      case "sinal":
      case "ligacao":
        return n.sinal === "⋯" ? ["⋅", "⋅", "⋅"].map((l) => sinal(l, lugar, false)) : [sinal(acertar(n.sinal), lugar, false)];
      case "grupo":
        return daArvore(n.nos, lugar);
      case "texto":
        return n.pedacos.flatMap((p) => ("texto" in p ? [...p.texto.replace(/\s/g, "")].map((c) => sinal(acertar(c), lugar, false)) : "formula" in p ? daArvore(p.formula, lugar) : []));
      case "indices":
        return [...(n.base ? daArvore([n.base], lugar) : []), ...la(n.sobe, "^"), ...la(n.desce, "_")];
      case "esquerda":
        return [...la(n.sobe, "^"), ...la(n.desce, "_"), ...daArvore([n.base], lugar)];
      case "fracao":
        return [...daArvore(n.cima, lugar), sinal("/", lugar, false), ...daArvore(n.baixo, lugar)];
      case "seta":
        return [sinal(n.sinal, lugar, false), ...la(n.cima, "^"), ...la(n.baixo, "_")];
      case "empilhar":
        return [...daArvore(n.base, lugar), ...la(n.nota, n.onde === "cima" ? "^" : "_")];
      case "espaco":
        return [];
      default:
        throw new Error(`o teste não conhece ${n.tipo}`);
    }
  });
}

const nos = (codigo: string): No[] => {
  const { formula, erro } = lerCodigo(codigo);
  if (!formula) throw new Error(`${codigo}: ${erro.motivo}`);
  return formula.linhas.flatMap((l) => l.celulas.flat());
};

/** O que o mhchem e nós lemos igual: os exemplos do manual dele e os da prova 3. */
const IGUAIS = [
  "H2O", "Sb2O3", "H+", "CrO4^2-", "[AgCl2]-", "Y^99+", "Y^{99+}", "2 H2O", "2H2O", "0.5 H2O", "1/2H2O", "(1/2)H2O", "$n$ H2O", "n H2O", "x Na(NH4)HPO4", "^{227}_{90}Th+", "^227_90Th+", "^{0}_{-1}n^{-}", "^0_-1n-", "H{}^3HO", "H^3HO",
  "A -> B", "A <- B", "A <-> B", "A <=> B", "A <=>> B", "A <<=> B", "A <--> B", "A ->[H2O] B", "A ->[{text above}][{text below}] B", "A ->[$x$][$x_i$] B", "A ->[\\Delta][Pt] B",
  "(NH4)2S", "[\\{(X2)3\\}2]^3+", "CH4 + 2 $\\left( \\ce{O2} \\right)$", "H2(aq)", "CO3^2-_{(aq)}", "NaOH(aq,$\\infty$)", "Fe^{II}Fe^{III}2O4", "OCO^{.-}", "NO^{(2.)-}", "Li^x_{Li,1-2x}Mg^._{Li,x}V'_{Li,x}Cl^x_{Cl}", "O''_{i,x}", "NO_x", "Fe^n+", "x Na(NH4)HPO4 ->[\\Delta] (NaPO3)_x + x NH3 ^ + x H2O",
  "\\mu\\hyp{}Cl", "C6H5-CHO", "A-B=C#D", "A\\bond{-}B\\bond{=}C\\bond{#}D", "A\\bond{->}B\\bond{<-}C", "KCr(SO4)2*12H2O", "KCr(SO4)2.12H2O", "KCr(SO4)2 * 12 H2O", "2Na + 2H2O -> 2NaOH + H2 ^", "SO4^2- + Ba^2+ -> BaSO4 v", "A v B (v) -> B ^ B (^)",
  "Zn^2+  <=>[+ 2OH-][+ 2H+]  $\\underset{\\text{amphoteres Hydroxid}}{\\ce{Zn(OH)2 v}}$  <=>[+ 2OH-][+ 2H+]  $\\underset{\\text{Hydroxozikat}}{\\ce{[Zn(OH)4]^2-}}$",
  "NO3-", "CH3-CH3", "CH3-", "e-", "e^-", "Ag+ + Cl- -> AgCl v", "CO2", "Co2", "CO", "[Cu(NH3)4]^2+", "SO4^{2-}", "Hg^2+ ->[I-] HgI2 ->[I-] [Hg^{II}I4]^2-", "^14C", "^{238}_{92}U -> ^{234}_{90}Th + ^4_2He", "2 ^{4}_{2}He", "2H2O2 ->[\\ce{I-}] 2H2O + O2", "N2(g) + 3H2(g) <=> 2NH3(g)", "CuSO4*5H2O", "HC#CH", "CH2=CH2", "$\\alpha$-D", "\\alpha-D", "$cis${-}[PtCl2(NH3)2]", "Na+Cl-", "NH4+", "H3O+ + OH- <=> 2H2O", "A, B", "Fe(s) + 2Ag+(aq) -> Fe^2+(aq) + 2Ag(s)", "C_nH_{2n+2}", "C_{n}H_{2n+1}OH", "+ e-", "- e-", "->[-H2O]", "3 A", "A + B", "A = B", "0,5O2", "pH", "pOH = 3", "1s^2", "2p^5", "Ce^4+ + Fe^2+", "OH^.", "\\frac{A}{B}", "\\overset{X}{->}", "X'", "Mg^{2+}SO4^{2-}", "D_2O", "H_2^+", "Cl^-_{(aq)}", "$K_a$", "A...B", "A ... B",
].filter((c) => !/\\hyp|\\left|underset\{\\text|\\infty/.test(c));

describe("a química, comparada com o mhchem", () => {
  it.each(IGUAIS)("%s", (codigo) => {
    expect(daArvore(nos(`\\ce{${codigo}}`)), mhchemParser.toTex(codigo, "ce")).toEqual(doMhchem(mhchemParser.toTex(codigo, "ce")));
  });
});

describe("a química em texto", () => {
  it.each([
    ["\\ce{H2O}", "H₂O"],
    ["\\ce{^{238}_{92}U}", "²³⁸₉₂U"],
    ["\\ce{SO4^2-}", "SO₄²⁻"],
    ["\\ce{Ag+ + Cl- -> AgCl v}", "Ag⁺ + Cl⁻ → AgCl ↓"],
    ["\\ce{CH2=CH2}", "CH₂=CH₂"],
  ])("%s", (codigo, texto) => expect(codigoEmTexto(codigo)).toBe(texto));
});

describe("a linha da química", () => {
  it("acha o de dentro de cada reação, e não o que só se parece com uma", () => {
    const de = (codigo: string) => reacoes(codigo).map((r) => codigo.slice(r.de, r.ate));
    expect(de("K = \\ce{A ->[\\ce{X}] B} + \\ce {C} \\cel{D}")).toEqual(["A ->[\\ce{X}] B", "C"]);
    expect(de("\\\\ce{A}")).toEqual([]);
    expect(de("\\ce{A")).toEqual([]);
  });

  it.each([
    ["H2O", "H2O", false],
    ["A ->[\\ce{I-", "A ->[\\ce{I-}", true],
    ["H2}", "H2\\}", false],
    ["[\\{X\\}]", "[\\{X\\}]", false],
    ["A\\", "A\\ ", false],
    ["} {", "\\} {}", true],
  ])("%s se guarda sem engolir o resto da fórmula", (escrito, codigo, falta) => {
    expect(comAsChavesEmOrdem(escrito)).toEqual({ codigo, falta });
    expect(reacoes(`\\ce{${codigo}}+y`)).toEqual([{ de: 4, ate: 4 + codigo.length }]);
  });
});

describe("a química, onde o mhchem estranha e a pessoa não", () => {
  it.each([
    ["SO4 ^2-", "SO₄²⁻"],
    ["Fe ^3+ + e^-", "Fe³⁺ + e⁻"],
    ["SO4^-2", "SO₄⁻²"],
    ["n-C4H10", "n-C₄H₁₀"],
    ["A ^ B", "A ↑ B"],
  ])("%s", (codigo, texto) => expect(codigoEmTexto(`\\ce{${codigo}}`)).toBe(texto));
});
