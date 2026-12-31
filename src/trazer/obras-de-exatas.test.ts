// @vitest-environment jsdom
// Trazer e levar obras de exatas (R27e-3): a fórmula, o sobrescrito e o subscrito do título, o cifrão que é dinheiro, o arXiv e o
// "and others". A tabela é a do prompt da parte: cada linha dizia o que entrava estragado.

import { describe, expect, it } from "vitest";
import { t } from "../../scripts/prova-dos-titulos";
import type { Referencia, TrechoDoTitulo } from "../documento/modelo";
import { comOTitulo, MARCAS_DO_TITULO_DA_OBRA, trechosDoTitulo } from "../documento/titulo-com-forma";
import { converterCrossref } from "../referencias/crossref";
import { lerBibtex, lerRis, textoEmBibtex, textoEmRis } from "./bibtex-ris";
import { lerCslJson, textoEmCslJson, type ArquivoTrazido } from "./csl-json";

const OPCOES = { existentes: [] };
const obras = (lido: ArquivoTrazido | { erro: string }) => {
  if ("erro" in lido) throw new Error(lido.erro);
  expect(lido.erros).toEqual([]);
  return lido.obras;
};
const doBib = (campos: string, tipo = "article") => obras(lerBibtex(`@${tipo}{a,\n  author = {Silva, Ana},\n  year = 2020,\n  ${campos}\n}`, OPCOES))[0];
/** O título em trechos, numa escrita curta: `$fórmula$`, `^{…}`, `_{…}`. */
const escrito = (trechos: readonly TrechoDoTitulo[]) =>
  trechos.map((x) => ("formula" in x ? `$${x.formula}$` : x.marcas?.includes("sobrescrito") ? `^{${x.texto}}` : x.marcas?.includes("subscrito") ? `_{${x.texto}}` : x.texto)).join("");
const tituloDe = (r: Referencia) => escrito(trechosDoTitulo(r));
const titulo = (noArquivo: string) => {
  const { referencia, perdas } = doBib(`title = {${noArquivo}},`);
  return { titulo: tituloDe(referencia), legivel: referencia.titulo, perdas };
};

describe("o título do BibTeX", () => {
  it.each([
    ["Jets at $\\sqrt{s_{NN}} = 5.02$ TeV", "Jets at $\\sqrt{s_{NN}} = 5.02$ TeV", "Jets at √(s_NN) = 5.02 TeV"],
    ["Search for $B^0_s \\to \\mu^+\\mu^-$ decays", "Search for $B^0_s \\to \\mu^+\\mu^-$ decays", undefined],
    ["Decays of \\(K_L\\) mesons", "Decays of $K_L$ mesons", "Decays of K_L mesons"],
    ["Uptake of \\ce{CO2} in soil", "Uptake of CO₂ in soil", "Uptake of CO₂ in soil"],
    ["The \\ce{CO2 + H2O <=> H2CO3} system", "The $\\ce{CO2 + H2O <=> H2CO3}$ system", undefined],
    ["$^{4}$He, H$_2$O and $\\Lambda$CDM", "⁴He, H₂O and ΛCDM", "⁴He, H₂O and ΛCDM"],
    ["C$_{60}$ and US\\$ 5", "C₆₀ and US$ 5", "C₆₀ and US$ 5"],
    ["Trading at \\$5 and \\$10", "Trading at $5 and $10", "Trading at $5 and $10"],
    ["Trading at $5 and $10", "Trading at $5 and $10", "Trading at $5 and $10"],
    ["Only $5 a day", "Only $5 a day", "Only $5 a day"],
    ["x\\textsuperscript{2} and CO\\textsubscript{2}", "x^{2} and CO_{2}", "x2 and CO2"],
    ["{{$\\sqrt{s}$}} of {ALICE}", "$\\sqrt{s}$ of ALICE", "√s of ALICE"],
    ["A title with\n     $K_L$\n     in lines", "A title with $K_L$ in lines", "A title with K_L in lines"],
  ])("%s", (noArquivo, esperado, legivel) => {
    const r = titulo(noArquivo);
    expect(r.titulo).toBe(esperado);
    if (legivel) expect(r.legivel).toBe(legivel);
    expect(r.perdas).toEqual([]);
  });

  it("a letra embaixo não vira outra: o “s” de “_s” entrava como “p”", () => {
    for (const noArquivo of ["Running of $\\alpha_s$", "The $B_s$ meson", "Speed $v_s$"]) {
      const { titulo: escrita, legivel } = titulo(noArquivo);
      expect(legivel).not.toContain("ₚ");
      expect(escrita).toContain("_s$");
    }
    // Também fora do título, onde a fórmula é só texto.
    const { referencia } = doBib("title = {T}, abstract = {We measure $\\alpha_s$ and $\\sqrt{s_{NN}}$.},");
    expect(referencia.resumo).toBe("We measure αₛ and √(s_NN).");
  });

  it("a fórmula que o programa não entende entra como o código, com aviso", () => {
    const { titulo: escrita, perdas } = titulo("On $\\foo{x}$ and more");
    expect(escrita).toBe("On \\foo{x} and more");
    expect(perdas).toEqual(["não deu para ler uma fórmula do título, e ela entrou como o código: \\foo{x}"]);
  });

  it("numa definição (@string), num valor em pedaços e na revista", () => {
    const bib = '@string{jj = {Annals of $\\sqrt{s}$ Physics}}\n@article{a, author={Silva, Ana}, title = "The {$K_L$} " # {and more}, journal = jj, year = 2020}';
    const [{ referencia }] = obras(lerBibtex(bib, OPCOES));
    expect(tituloDe(referencia)).toBe("The $K_L$ and more");
    expect(escrito(trechosDoTitulo(referencia.publicacao!))).toBe("Annals of $\\sqrt{s}$ Physics");
  });

  it("o subtítulo se separa fora da fórmula", () => {
    const { referencia } = doBib("title = {Decays $K:\\ \\pi_a$ now: the $B_s$ case},");
    expect(tituloDe(referencia)).toBe("Decays $K:\\ \\pi_a$ now");
    expect(escrito(trechosDoTitulo(referencia, "subtitulo"))).toBe("the $B_s$ case");
  });

  it("um cifrão que não fecha não estraga a obra, nem as outras do arquivo", () => {
    const lidas = obras(lerBibtex("@book{a, title={The $5 book}, author={Silva, Ana}}\n@book{b, title={Outro}, author={Lima, Bia}}", OPCOES));
    expect(lidas.map((o) => o.referencia.titulo)).toEqual(["The $5 book", "Outro"]);
  });

  // O cifrão sem barra, num .bib, é sempre de matemática: também nos .bib de outras áreas.
  it.each([
    ["Children $<$5 years", "Children <5 years"],
    ["Adults $>$65 and p$<$0.05", "Adults >65 and p<0.05"],
    ["n$=$5 e 1$-$2 e ($n=$25)", "n=5 e 1-2 e (n=25)"],
    ["$ x $ and $ y $", "x and y"],
    ["$Escherichia coli$ in water", "Escherichia coli in water"],
    ["19$^{th}$ century", "19^{th} century"],
    ["T$_{\\rm c}$ de k$_B$T", "T_{c} de k_{B}T"],
    ["Prozac$^{\\textregistered}$", "Prozac®"],
    ["$\\'e$tude", "étude"],
    // E o que não é uma fórmula fica com os cifrões.
    ["Trading at $5 and $10", "Trading at $5 and $10"],
    ["$HOME and $PATH", "$HOME and $PATH"],
    ["Cost ($) and price ($)", "Cost ($) and price ($)"],
  ])("os cifrões de um .bib comum: %s", (noArquivo, certo) => {
    expect(titulo(noArquivo).titulo).toBe(certo);
  });
  it("fora do título também: as páginas “123$-$145”", () => {
    expect(doBib("title = {Um}, pages = {123$-$145}").referencia).toMatchObject({ paginas: "123-145" });
  });

  it.each([
    ["Ke\\$ha and A\\$AP", "Ke$ha and A$AP"],
    ["\\$x\\$", "$x$"],
    ["The 1\\$-2\\$ and {\\$}5", "The 1$-2$ and $5"],
    ["Option \\$S$_t$-\\$K", "Option $S_{t}-$K"],
    ["The \\$$x_1$/\\$ ratio", "The $x₁/$ ratio"],
  ])("o cifrão com barra é um cifrão, e não se lê de novo: %s", (noArquivo, certo) => {
    expect(titulo(noArquivo).titulo).toBe(certo);
  });

  it("os sinais que só o programa põe não entram de fora", () => {
    const { legivel } = titulo("A\u{e007b}\u{e007d}B \ue0120041\ue014 C");
    expect(legivel).toBe("AB 0041 C");
  });
});

describe("o arXiv e os autores do BibTeX", () => {
  it.each([
    ["eprint = {2301.00001}, archivePrefix = {arXiv}, primaryClass = {hep-ex}", "2301.00001"],
    ["eprint = {arXiv:hep-ex/9901001v2}, eprinttype = {arxiv}", "hep-ex/9901001v2"],
    ["howpublished = {arXiv:2301.00001}", "2301.00001"],
    ["howpublished = {arXiv preprint arXiv:2301.00001 [cs.CL]}", "2301.00001"],
  ])("@misc com %s: pré-impressão, no arXiv, com o link", (campos, numero) => {
    const { referencia } = doBib(`title = {T}, ${campos},`, "misc");
    expect(referencia).toMatchObject({ tipo: "pre-impressao", editora: "arXiv", url: `https://arxiv.org/abs/${numero}` });
    expect(JSON.stringify({ ...referencia, url: "" })).not.toContain(numero);
  });

  it("no artigo publicado, o link só entra sem link e sem DOI, e o tipo não muda", () => {
    const eprint = "title = {T}, journal = {Phys. Rev. D}, eprint = {2301.00001}, archivePrefix = {arXiv},";
    expect(doBib(eprint).referencia).toMatchObject({ tipo: "artigo", url: "https://arxiv.org/abs/2301.00001" });
    const comDoi = doBib(`${eprint} doi = {10.1103/PhysRevD.1.1},`).referencia;
    expect(comDoi.url).toBeUndefined();
    expect(comDoi.tipo).toBe("artigo");
    expect(doBib(`${eprint} url = {https://exemplo.org/x},`).referencia.url).toBe("https://exemplo.org/x");
  });

  it("o eprint de outro lugar não é do arXiv", () => {
    for (const campos of ["eprint = {2301.00001}, eprinttype = {jstor}", "eprint = {2301.00001}", "eprint = {33782455}, eprinttype = {pubmed}", "note = {See also arXiv:2301.00001}"]) {
      const { referencia } = doBib(`title = {T}, ${campos},`, "misc");
      expect(referencia.tipo, campos).toBe("generica");
      expect(referencia.url, campos).toBeUndefined();
    }
  });

  it("“and others”: o aviso diz que o arquivo não traz todos", () => {
    const [{ referencia, perdas }] = obras(lerBibtex("@article{a, author={Silva, Ana and others}, title={T}, journal={J}, year=2020}", OPCOES));
    expect(referencia.autores).toEqual([{ sobrenome: "Silva", prenomes: "Ana" }]);
    expect(perdas).toEqual(["os autores: o arquivo não traz todos os nomes (diz “e outros”)"]);
  });

  it("a colaboração continua uma instituição", () => {
    const [{ referencia }] = obras(lerBibtex("@article{a, author={{CMS Collaboration}}, title={T}, journal={J}, year=2020}", OPCOES));
    expect(referencia.autores).toEqual([{ instituicao: "CMS Collaboration" }]);
  });
});

const MATHML =
  '<mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML" display="inline"><mml:msqrt><mml:msub><mml:mi>s</mml:mi><mml:mi>NN</mml:mi></mml:msub></mml:msqrt><mml:mo>=</mml:mo><mml:mn>5.02</mml:mn></mml:math>';

describe("o RIS, o CSL-JSON e a busca pelo DOI", () => {
  const ficha = (title: string, mais: object = {}) => ({ status: "ok", "message-type": "work", message: { type: "journal-article", title: [title], DOI: "10.1000/x", author: [{ family: "Silva", given: "Ana" }], issued: { "date-parts": [[2020]] }, ...mais } });
  const doDoi = (title: string, mais?: object) => {
    const r = converterCrossref(ficha(title, mais), { existentes: [] });
    if (!r.ok) throw new Error(r.motivo);
    return r.referencia;
  };

  it("o MathML do Crossref entra como fórmula", () => {
    const r = doDoi(`Jets at ${MATHML} TeV`);
    expect(r.titulo).toBe("Jets at √(s_NN) = 5.02 TeV");
    expect(r.formaDoTitulo?.some((x) => "formula" in x && x.formula.includes("\\sqrt"))).toBe(true);
    expect(doDoi("T", { abstract: `<jats:p>Em ${MATHML}</jats:p>` }).resumo).toBe("Em √(s_NN) = 5.02");
  });

  it("o <sub> e o <sup>, em qualquer escrita, ficam; o itálico e a marca solta saem", () => {
    expect(tituloDe(doDoi("CO<sub>2</sub> &amp; <i>E. coli</i> m<jats:sup>2</jats:sup>"))).toBe("CO_{2} & E. coli m^{2}");
    expect(tituloDe(doDoi("A </sub> b <sub>c"))).toBe("A b c");
  });

  it("fora do BibTeX, um cifrão sem comando nem índice é só um cifrão", () => {
    for (const title of ["Ke$ha and A$AP", "Regex ^a$ and ^b$", "$x$ marks", "$5M to $10M"]) {
      expect(obras(lerCslJson(JSON.stringify([{ id: "a", type: "book", title }]), OPCOES))[0].referencia.titulo).toBe(title);
      expect(obras(lerRis(`TY  - BOOK\nTI  - ${title}\nER  - \n`, OPCOES))[0].referencia.titulo).toBe(title);
    }
  });

  it("o CSL-JSON e o RIS do Zotero", () => {
    const [csl] = obras(lerCslJson(JSON.stringify([{ id: "a", type: "article-journal", title: "CO<sub>2</sub> at $\\sqrt{s}$: <i>E. coli</i>" }]), OPCOES));
    expect(tituloDe(csl.referencia)).toBe("CO_{2} at $\\sqrt{s}$");
    expect(csl.referencia.subtitulo).toBe("E. coli");
    const [ris] = obras(lerRis("TY  - JOUR\nTI  - The CO<sub>2</sub> cost of $5 and $10\nAU  - Silva, Ana\nPY  - 2020\nER  - \n", OPCOES));
    expect(tituloDe(ris.referencia)).toBe("The CO_{2} cost of $5 and $10");
  });

  it("a pré-impressão do Zotero, com o arXiv no número: o link entra se ela não tem nenhum", () => {
    const item = { id: "a", type: "article", title: "T", publisher: "arXiv", number: "arXiv:2301.00001" };
    expect(obras(lerCslJson(JSON.stringify([item]), OPCOES))[0].referencia.url).toBe("https://arxiv.org/abs/2301.00001");
    expect(obras(lerCslJson(JSON.stringify([{ ...item, DOI: "10.1000/x" }]), OPCOES))[0].referencia.url).toBeUndefined();
  });
});

describe("levar e trazer de volta", () => {
  const base = (id: string, mais: Partial<Referencia>, escritoAssim: string): Referencia =>
    comOTitulo({ id, tipo: "artigo", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "", data: { ano: 2020 }, chave: id, ...mais } as Referencia, "titulo", t(escritoAssim), MARCAS_DO_TITULO_DA_OBRA);
  const OBRAS: Referencia[] = [
    base("a2020", { publicacao: comOTitulo({ titulo: "", volume: "3" }, "titulo", t("Annals of $\\alpha_x$"), MARCAS_DO_TITULO_DA_OBRA) as Referencia["publicacao"] }, "Jets at $\\sqrt{s_{NN}}=5{,}02$ TeV & 5% of CO~2~ m^2^"),
    // Uma fórmula de uma letra só volta fórmula, e o preço volta preço.
    base("b2020", { tipo: "livro" }, "The $x$ and the $\\Lambda$ of US"),
    { id: "c2020", tipo: "livro", autores: [{ sobrenome: "Lima", prenomes: "Bia" }], titulo: "Trading at $5 and $10, a_b^c", data: { ano: 2021 }, chave: "c2020" } as Referencia,
    base("d2020", { tipo: "pre-impressao", editora: "arXiv", url: "https://arxiv.org/abs/2301.00001" }, "On $K_L$"),
  ];
  const semId = (r: Referencia) => ({ ...r, id: "" });

  it("BibTeX: a fórmula entre cifrões, o subscrito com o comando dele, o arXiv no eprint; e a obra volta a mesma", () => {
    const bib = textoEmBibtex(OBRAS);
    expect(bib).toContain("$\\sqrt{s_{NN}}=5{,}02$ {TeV}");
    expect(bib).toContain("{CO}\\textsubscript{2} m\\textsuperscript{2}");
    expect(bib).toMatch(/eprint = \{2301\.00001\},\n\s*eprinttype = \{arxiv\}/);
    expect(bib).toContain("\\$5 and \\$10");
    expect(bib).not.toMatch(/[\ue000-\uf8ff]/);
    expect(obras(lerBibtex(bib, OPCOES)).map((o) => semId(o.referencia))).toEqual(OBRAS.map(semId));
  });

  it("BibTeX: a obra que só tem o link do arXiv não muda de tipo, e o índice de letras não vira outro", () => {
    const url = "https://arxiv.org/abs/2001.00001";
    const outras: Referencia[] = [
      base("a2020", { url }, "Um artigo sem revista"),
      base("b2020", { tipo: "site", url }, "Um site"),
      base("c2020", { tipo: "generica", doi: "10.48550/arxiv.2001.00001" }, "Outra coisa"),
      base("d2020", { publicacao: { titulo: "Revista" }, url }, "O $_B$ e o T~c~ do $E$"),
    ];
    expect(obras(lerBibtex(textoEmBibtex(outras), OPCOES)).map((o) => semId(o.referencia))).toEqual(outras.map(semId));
  });

  it("CSL-JSON: <sub> e <sup>, a fórmula em texto legível, e a obra inteira na cópia do programa", () => {
    const json = textoEmCslJson(OBRAS);
    expect(JSON.parse(json)[0].title).toBe("Jets at √(s_NN) = 5,02 TeV & 5% of CO<sub>2</sub> m<sup>2</sup>");
    expect(obras(lerCslJson(json, OPCOES)).map((o) => semId(o.referencia))).toEqual(OBRAS.map(semId));
  });

  it("RIS: o mesmo, sem a cópia", () => {
    const ris = textoEmRis(OBRAS);
    expect(ris).toContain("Jets at √(s_NN) = 5,02 TeV & 5% of CO<sub>2</sub> m<sup>2</sup>");
    expect(tituloDe(obras(lerRis(ris, OPCOES))[0].referencia)).toBe("Jets at √(s_NN) = 5,02 TeV & 5% of CO_{2} m^{2}");
  });
});
