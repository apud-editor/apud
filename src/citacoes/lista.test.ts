// Parte 5a: a lista de referências montada pelo citeproc-js, fora do Typst.

import { describe, expect, it } from "vitest";
import { moduloDosTermos } from "../../scripts/termos-do-csl";
import { carregarNorma, documentoDoTexto, referenciaComoTexto } from "../../scripts/prova-lib";
import { listaDoTrabalho } from "../conversor/com-lista";
import { referenciaParaTypst } from "../conversor/typst";
import type { Referencia } from "../documento/modelo";
import { paraCslJson } from "./csl-json";
import { acabamento, montarLista, pedacosDoHtml, textoDaReferencia, type PedacoDaLista } from "./lista";
import { TERMOS_DO_CSL } from "./termos-do-csl";
import { readFileSync } from "node:fs";

const pessoa = (sobrenome: string, prenomes: string) => ({ sobrenome, prenomes });

/** A lista de um texto curto com as referências, na norma, como texto com as marcas do gabarito. */
function lista(texto: string, referencias: Referencia[], arquivo = "abnt.txt", ajustes: Record<string, string> = {}): string[] {
  const { documento } = documentoDoTexto(`${texto}\n\n::: referências\n:::`, referencias);
  const norma = carregarNorma(arquivo, ajustes);
  return (listaDoTrabalho(documento, norma.modelo, norma.csl)?.referencias ?? []).map(referenciaComoTexto);
}

describe("do HTML do citeproc-js para os pedaços", () => {
  it("itálico, negrito, o itálico desligado dentro do itálico, e as entidades", () => {
    expect(pedacosDoHtml('<div class="csl-entry">A &#38; B. <i>Título <span style="font-style:normal;">Nome</span> fim</i>. <b>Negrito</b></div>')).toEqual([
      { texto: "A & B. " },
      { texto: "Título ", italico: true },
      { texto: "Nome" },
      { texto: " fim", italico: true },
      { texto: ". " },
      { texto: "Negrito", negrito: true },
    ]);
  });

  it("o endereço vira um pedaço que se clica, com o endereço inteiro (também o do DOI)", () => {
    expect(pedacosDoHtml('Disponível em: <a href="https://exemplo.org/a?b=1&#38;c=2">https://exemplo.org/a?b=1&#38;c=2</a>.')).toEqual([
      { texto: "Disponível em: " },
      { texto: "https://exemplo.org/a?b=1&c=2", endereco: "https://exemplo.org/a?b=1&c=2" },
      { texto: "." },
    ]);
    expect(pedacosDoHtml('https://doi.org/<a href="https://doi.org/10.1/x">10.1/x</a>')).toEqual([
      { texto: "https://doi.org/" },
      { texto: "10.1/x", endereco: "https://doi.org/10.1/x" },
    ]);
  });

  it("versalete, sublinhado e sobrescrito", () => {
    expect(pedacosDoHtml('<span style="font-variant:small-caps;">Silva</span><span style="text-decoration:underline;">x</span><sup>1</sup>')).toEqual([
      { texto: "Silva", versalete: true },
      { texto: "x", sublinhado: true },
      { texto: "1", sobrescrito: true },
    ]);
  });
});

describe("o acabamento do Apud", () => {
  const p = (texto: string, marcas: Omit<PedacoDaLista, "texto"> = {}): PedacoDaLista => ({ texto, ...marcas });

  it("o ponto de “et al.” fica fora do itálico, como o Typst escrevia", () => {
    expect(acabamento([p("ALVES, A. M. "), p("et al.", { italico: true }), p(" "), p("Avaliação", { negrito: true })])).toEqual([
      p("ALVES, A. M. "),
      p("et al", { italico: true }),
      p(". "),
      p("Avaliação", { negrito: true }),
    ]);
  });

  it("sem o ponto depois do ? ou do !, no mesmo texto e logo depois do negrito ou do itálico", () => {
    expect(acabamento([p("Lima. Vozes: a vida pode mais!. Natal. Fim?.")])).toEqual([p("Lima. Vozes: a vida pode mais! Natal. Fim?")]);
    expect(acabamento([p("DIAS, André. "), p("O que pode São Paulo?", { negrito: true }), p(". Belo Horizonte")])).toEqual([
      p("DIAS, André. "),
      p("O que pode São Paulo?", { negrito: true }),
      p(" Belo Horizonte"),
    ]);
    // O ponto de um título comum fica.
    expect(acabamento([p("Título", { negrito: true }), p(". Natal")])).toEqual([p("Título", { negrito: true }), p(". Natal")]);
  });

  it("na lista de verdade, nas duas normas", () => {
    const refs: Referencia[] = [
      { id: "a", tipo: "livro", autores: [pessoa("Dias", "André")], titulo: "O que pode São Paulo?", data: { ano: 2022 }, cidade: "Belo Horizonte", editora: "Marginália" },
      { id: "b", tipo: "livro", autores: [pessoa("Lima", "Ana")], titulo: "Vozes", subtitulo: "a vida pode mais!", data: { ano: 2019 }, cidade: "Natal", editora: "EDUFRN" },
    ];
    expect(lista("[@a; @b]", refs)).toEqual([
      "DIAS, André. **O que pode São Paulo?** Belo Horizonte: Marginália, 2022.",
      "LIMA, Ana. **Vozes**: a vida pode mais! Natal: EDUFRN, 2019.",
    ]);
    expect(lista("[@a; @b]", refs, "apa.txt")).toEqual(["Dias, A. (2022). *O que pode São Paulo?* Marginália.", "Lima, A. (2019). *Vozes: A vida pode mais!* EDUFRN."]);
  });
});

describe("a lista montada pelo citeproc-js", () => {
  const brasil = [{ instituicao: "Brasil" }];

  it("o “º” e o “ª” saem como caracteres, e não como letra sobrescrita (o HTML do citeproc-js trocaria)", () => {
    const [lei] = lista("[@l]", [{ id: "l", tipo: "lei", autores: brasil, titulo: "Lei nº 10.216, de 6 de abril de 2001", cidade: "Brasília, DF", editora: "Presidência da República", data: { ano: 2001 } }]);
    expect(lei).toBe("BRASIL. **Lei nº 10.216, de 6 de abril de 2001**. Brasília, DF: Presidência da República, 2001.");
    const [livro] = lista("[@s]", [{ id: "s", tipo: "livro", autores: [pessoa("Silva", "João")], titulo: "Psicologia", edicao: "2", data: { ano: 2019 }, editora: "Vozes" }], "apa.txt");
    expect(livro).toContain("(2ª ed.)");
  });

  it("ABNT: os acentos e os números em ordem, sem a chave escondida de antes (NBR 6023:2025, 9.1)", () => {
    const refs: Referencia[] = [
      { id: "z", tipo: "livro", autores: [pessoa("Zé", "Ana")], titulo: "Z", data: { ano: 2001 } },
      { id: "a", tipo: "livro", autores: [pessoa("Ávila", "Bruno")], titulo: "A", data: { ano: 2001 } },
      { id: "b", tipo: "livro", autores: [pessoa("Barros", "Clara")], titulo: "B", data: { ano: 2001 } },
    ];
    expect(lista("[@z; @a; @b]", refs).map((r) => r.slice(0, 6))).toEqual(["ÁVILA,", "BARROS", "ZÉ, An"]);
  });

  it("ABNT: o mesmo autor pelo título, antes do ano", () => {
    const refs: Referencia[] = [
      { id: "x", tipo: "livro", autores: [pessoa("Rudio", "Franz")], titulo: "Zeta", data: { ano: 1998 } },
      { id: "y", tipo: "livro", autores: [pessoa("Rudio", "Franz")], titulo: "Alfa", data: { ano: 2003 } },
    ];
    expect(lista("[@x; @y]", refs).map((r) => r.slice(0, 22))).toEqual(["RUDIO, Franz. **Alfa**", "RUDIO, Franz. **Zeta**"]);
  });

  it("o organizador no lugar do autor sai com os prenomes como a escolha pede (antes, a APA abreviava)", () => {
    const org: Referencia = { id: "o", tipo: "livro", autoresOrganizadores: true, autores: [pessoa("Spink", "Mary Jane Paris")], titulo: "Práticas discursivas", data: { ano: 2013 }, editora: "Cortez" };
    expect(lista("[@o]", [org], "apa.txt")[0]).toMatch(/^Spink, M\. J\. P\. \(Org\.\)/);
    expect(lista("[@o]", [org], "apa.txt", { "referências, prenomes": "por extenso" })[0]).toMatch(/^Spink, Mary Jane Paris \(Org\.\)/);
    expect(lista("[@o]", [org])[0]).toMatch(/^SPINK, Mary Jane Paris \(org\.\)/);
    expect(lista("[@o]", [org], "abnt.txt", { "referências, prenomes": "abreviados" })[0]).toMatch(/^SPINK, M\. J\. P\. \(org\.\)/);
  });

  it("APA: duas instituições como autoras, com a vírgula antes do “&” (o pacote antigo do npm tirava)", () => {
    const rel: Referencia = { id: "r", tipo: "relatorio", autores: [{ instituicao: "Ministério Público Federal" }, { instituicao: "Ministério Público do Trabalho" }], titulo: "Relatório", data: { ano: 2025 } };
    expect(lista("[@r]", [rel], "apa.txt")[0]).toMatch(/^Ministério Público Federal, & Ministério Público do Trabalho\. \(2025\)/);
  });

  it("a APA pede o recuo nas linhas seguintes (hanging-indent); a ABNT, não", () => {
    const { documento } = documentoDoTexto("[@s]\n\n::: referências\n:::", [{ id: "s", tipo: "livro", autores: [pessoa("Silva", "João")], titulo: "Livro", data: { ano: 2019 } }]);
    for (const [arquivo, recuo] of [["apa.txt", true], ["abnt.txt", false]] as const) {
      const norma = carregarNorma(arquivo);
      expect(listaDoTrabalho(documento, norma.modelo, norma.csl)!.recuoDoEstilo).toBe(recuo);
    }
  });

  it("cada referência leva o código da obra, na ordem da lista (para o “só esta” da 5d)", () => {
    const refs: Referencia[] = [
      { id: "z", tipo: "livro", autores: [pessoa("Zé", "Ana")], titulo: "Z", data: { ano: 2001 } },
      { id: "a", tipo: "livro", autores: [pessoa("Ávila", "Bruno")], titulo: "A", data: { ano: 2001 } },
    ];
    const { documento } = documentoDoTexto("[@z; @a]\n\n::: referências\n:::", refs);
    const norma = carregarNorma("abnt.txt");
    expect(listaDoTrabalho(documento, norma.modelo, norma.csl)!.referencias.map((r) => r.id)).toEqual(["a", "z"]);
  });

  it("uma obra que mudou sai mudada (o citeproc-js não relê sozinho uma obra que já tem)", () => {
    const { csl } = carregarNorma("abnt.txt");
    const item = (titulo: string) => paraCslJson("s", { type: "book", title: titulo, author: ["SILVA, João"], date: 2019 });
    expect(textoDaReferencia(montarLista(csl, [item("Primeiro")]).referencias[0])).toContain("Primeiro");
    expect(textoDaReferencia(montarLista(csl, [item("Segundo")]).referencias[0])).toContain("Segundo");
    // Uma obra que sai da lista não fica nela.
    const outra = paraCslJson("t", { type: "book", title: "Outra", author: ["TAVARES, Ana"], date: 2020 });
    expect(montarLista(csl, [item("Segundo"), outra]).referencias).toHaveLength(2);
    expect(montarLista(csl, [outra]).referencias.map((r) => r.id)).toEqual(["t"]);
  });

  it("a mesma lista pedida de novo vem pronta, sem montar outra vez", () => {
    const { csl } = carregarNorma("apa.txt");
    const itens = [paraCslJson("s", { type: "book", title: "Livro", author: ["Silva, João"], date: 2019 })];
    expect(montarLista(csl, itens)).toBe(montarLista(csl, structuredClone(itens)));
  });

  it("sem obras, a lista vem vazia", () => {
    const { csl } = carregarNorma("abnt.txt");
    expect(montarLista(csl, []).referencias).toEqual([]);
  });
});

describe("as obras de hoje no CSL-JSON (a ponte do primeiro passo)", () => {
  it("cada campo vai para o lugar em que o hayagriva o punha", () => {
    expect(
      paraCslJson("c", {
        type: "chapter",
        title: "Capítulo",
        author: [{ name: "OLIVEIRA", "given-name": "Lucas Freitas", prefix: "de" }],
        "page-range": "9-30",
        parent: { type: "anthology", title: "Livro", editor: ["MELO, Rita"], edition: 2, publisher: { name: "Artmed", location: "Porto Alegre" }, date: 2020 },
      }),
    ).toEqual({
      id: "c",
      type: "chapter",
      title: "Capítulo",
      author: [{ family: "OLIVEIRA", given: "Lucas Freitas", "dropping-particle": "de" }],
      editor: [{ family: "MELO", given: "Rita" }],
      "container-title": "Livro",
      issued: { "date-parts": [[2020]] },
      publisher: "Artmed",
      "publisher-place": "Porto Alegre",
      page: "9-30",
      edition: "2",
    });
  });

  it("a lei sem editora é um projeto de lei (bill) no CSL; com editora, legislation", () => {
    expect(paraCslJson("l", { type: "legislation", title: "Lei" }).type).toBe("bill");
    expect(paraCslJson("l", { type: "legislation", title: "Lei", publisher: { name: "Presidência" } }).type).toBe("legislation");
  });

  it("o artigo pela revista, a notícia pelo jornal, o trabalho em evento pelos anais", () => {
    expect(paraCslJson("a", { type: "article", title: "A", parent: { type: "periodical", title: "Revista", volume: 10, issue: 2 } })).toMatchObject({ type: "article-journal", "container-title": "Revista", volume: "10", issue: "2" });
    expect(paraCslJson("n", { type: "article", title: "N", parent: { type: "newspaper", title: "Jornal" } }).type).toBe("article-newspaper");
    expect(paraCslJson("e", { type: "article", title: "E", parent: { type: "proceedings", title: "Anais" } }).type).toBe("paper-conference");
  });

  it("a data, o endereço e o acesso, o DOI e o número", () => {
    expect(
      paraCslJson("x", { type: "report", title: "R", date: "2024-05-02", url: { value: "https://x.org", date: "2025-03" }, "serial-number": { doi: "10.1/x", serial: "103" } }),
    ).toMatchObject({ issued: { "date-parts": [[2024, 5, 2]] }, URL: "https://x.org", accessed: { "date-parts": [[2025, 3]] }, DOI: "10.1/x", number: "103" });
  });
});

describe("a lista no Typst", () => {
  it("cada referência é um bloco; o texto vai como texto do Typst, sem passar pela marcação", () => {
    const ref = { id: "a", pedacos: [{ texto: 'SILVA, J. "A*b" #c. ' }, { texto: "Livro", negrito: true as const }, { texto: ". Em: " }, { texto: "https://x.org", endereco: "https://x.org" }] };
    expect(referenciaParaTypst(ref, false)).toBe(String.raw`block[#"SILVA, J. \"A*b\" #c. "#strong[#"Livro"]#". Em: "#link("https://x.org")[#"https://x.org"]]`);
  });

  it("com o recuo do estilo (APA), o bloco tem 1,5 em à esquerda e a primeira linha volta, como o Typst fazia", () => {
    expect(referenciaParaTypst({ id: "a", pedacos: [{ texto: "Silva", italico: true }] }, true)).toBe(`block(inset: (left: 1.5em))[#h(-1.5em)#emph[#"Silva"]]`);
  });
});

describe("os termos do CSL", () => {
  it("o módulo gerado está em dia com os arquivos de modelos/estilos/termos", () => {
    expect(readFileSync(new URL("./termos-do-csl.ts", import.meta.url), "utf8")).toBe(moduloDosTermos());
  });

  it("vêm o pt-BR (os estilos do Apud) e o en-US (a reserva do CSL)", () => {
    expect(Object.keys(TERMOS_DO_CSL).sort()).toEqual(["en-US", "pt-BR"]);
    expect(TERMOS_DO_CSL["pt-BR"]).toContain('xml:lang="pt-BR"');
  });
});
