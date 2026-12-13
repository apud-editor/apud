// Parte 5a: a lista de referências montada pelo citeproc-js, fora do Typst.

import { describe, expect, it } from "vitest";
import { moduloDosTermos } from "../../scripts/termos-do-csl";
import { carregarNorma, documentoDoTexto, referenciaComoTexto } from "../../scripts/prova-lib";
import { documentoParaTypstComLista, listaDoTrabalho } from "../conversor/com-lista";
import { referenciaParaTypst } from "../conversor/typst";
import type { Referencia } from "../documento/modelo";
import type { ItemCsl } from "./csl-json";
import { acabamento, montarLista, pedacosDoHtml, textoDaReferencia, type PedacoDaLista } from "./lista";
import { TERMOS_DO_CSL } from "./termos-do-csl";
import { readFileSync } from "node:fs";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";

const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "..", "public", "fontes")] }] });
import { join } from "node:path";
import { documentoDeProva } from "../../scripts/prova-lib";
import { itensDoTrabalho } from "./dados-da-lista";
import type { Documento } from "../documento/modelo";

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
    expect(lista("[@o]", [org], "apa.txt", { "estilo, prenomes": "por extenso" })[0]).toMatch(/^Spink, Mary Jane Paris \(Org\.\)/);
    expect(lista("[@o]", [org])[0]).toMatch(/^SPINK, Mary Jane Paris \(org\.\)/);
    expect(lista("[@o]", [org], "abnt.txt", { "estilo, prenomes": "iniciais" })[0]).toMatch(/^SPINK, M\. J\. P\. \(org\.\)/);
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
    const item = (titulo: string): ItemCsl => ({ id: "s", type: "book", title: titulo, author: [{ family: "SILVA", given: "João" }], issued: { "date-parts": [[2019]] } });
    expect(textoDaReferencia(montarLista(csl, [item("Primeiro")]).referencias[0])).toContain("Primeiro");
    expect(textoDaReferencia(montarLista(csl, [item("Segundo")]).referencias[0])).toContain("Segundo");
    // Uma obra que sai da lista não fica nela.
    const outra: ItemCsl = { id: "t", type: "book", title: "Outra", author: [{ family: "TAVARES", given: "Ana" }], issued: { "date-parts": [[2020]] } };
    expect(montarLista(csl, [item("Segundo"), outra]).referencias).toHaveLength(2);
    expect(montarLista(csl, [outra]).referencias.map((r) => r.id)).toEqual(["t"]);
  });

  it("a mesma lista pedida de novo vem pronta, sem montar outra vez", () => {
    const { csl } = carregarNorma("apa.txt");
    const itens: ItemCsl[] = [{ id: "s", type: "book", title: "Livro", author: [{ family: "Silva", given: "João" }], issued: { "date-parts": [[2019]] } }];
    expect(montarLista(csl, itens)).toBe(montarLista(csl, structuredClone(itens)));
  });

  it("sem obras, a lista vem vazia", () => {
    const { csl } = carregarNorma("abnt.txt");
    expect(montarLista(csl, []).referencias).toEqual([]);
  });
});

describe("as letras 2020a e 2020b do Apud batem com a ordem da lista do citeproc-js (5a-2)", () => {
  // As letras são do Apud (o editor mostra as citações enquanto a pessoa digita,
  // e o citeproc-js roda no worker); a ordem da lista é do citeproc-js. Aqui se
  // confere que, nos trabalhos de teste, cada grupo do mesmo autor e ano sai na
  // lista na ordem das letras: a, b, c.
  const artigo = (pasta: string, norma: string, ajustes: Record<string, string>): [string, Documento, string, Record<string, string>] => {
    const dir = join(import.meta.dirname, "..", "..", "testes", "artigos", pasta);
    const refs = JSON.parse(readFileSync(join(dir, "referencias.json"), "utf8")) as Referencia[];
    return [pasta, documentoDoTexto(readFileSync(join(dir, "artigo.md"), "utf8"), refs, dir).documento, norma, ajustes];
  };
  const ajustesDo = (pasta: string) => JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "testes", "artigos", pasta, "trabalho.json"), "utf8")).ajustes ?? {};
  const casos: Array<[string, Documento, string, Record<string, string>]> = [
    ["prova", documentoDeProva().documento, "abnt.txt", {}],
    ["prova", documentoDeProva().documento, "apa.txt", {}],
    artigo("revista-apa", "apa.txt", ajustesDo("revista-apa")),
    artigo("univali-abnt", "abnt.txt", ajustesDo("univali-abnt")),
  ];
  for (const [nome, doc, arquivo, ajustes] of casos) {
    it(`${nome} em ${arquivo}`, () => {
      const norma = carregarNorma(arquivo, ajustes);
      const itens = new Map(itensDoTrabalho(doc, norma.modelo).map((i) => [i.id, i]));
      const lista = listaDoTrabalho(doc, norma.modelo, norma.csl)!;
      const visto = new Map<string, string>();
      let comLetra = 0;
      for (const { id } of lista.referencias) {
        const ano = String(itens.get(id)!["call-number"] ?? "");
        const m = /^(.*\d)([a-z])$/.exec(ano);
        if (!m) continue;
        comLetra++;
        const grupo = `${JSON.stringify(itens.get(id)!.author ?? itens.get(id)!.editor)}|${m[1]}`;
        const anterior = visto.get(grupo);
        expect(m[2], `${id} (${ano}) na lista`).toBe(anterior ? String.fromCharCode(anterior.charCodeAt(0) + 1) : "a");
        visto.set(grupo, m[2]);
      }
      if (nome !== "univali-abnt") expect(comLetra).toBeGreaterThan(0);
    });
  }
});

describe("a lista no Typst", () => {
  it("cada referência é um parágrafo num bloco; o texto vai como texto do Typst, sem passar pela marcação, e as aspas retas com o Typst (R0c-6)", () => {
    // As aspas retas viram a aspa do Typst (#smartquote), que as curva pela regra e pelo idioma do texto; antes,
    // dentro do texto do Typst, elas saíam retas no PDF e curvas no Word (A-D12). O endereço vai em caixas que não se
    // partem, um pedaço por caixa (R0d-5; conversor/enderecos.ts).
    const ref = { id: "a", pedacos: [{ texto: `SILVA, J. "A*b" #c. O'Brien. ` }, { texto: "Livro", negrito: true as const }, { texto: ". Em: " }, { texto: "https://x.org", endereco: "https://x.org" }] };
    expect(referenciaParaTypst(ref)).toBe(
      String.raw`block(par[#"SILVA, J. "#smartquote(double: true)#"A*b"#smartquote(double: true)#" #c. O"#smartquote(double: false)#"Brien. "#strong[#"Livro"]#". Em: "#link("https://x.org")[#box[#"https:"]#box[#"//"]#box[#"x"]#box[#".org"]]])`,
    );
  });

  it("5a-2: cada referência é um parágrafo de verdade, e o recuo das linhas seguintes do modelo vale (APA: 1,27 cm; antes saía 0,63 cm)", () => {
    // A sonda conta os parágrafos da lista e o recuo de cada um. Até a 5a-1, a
    // referência era um bloco sem parágrafo: a sonda não achava nenhum, e o recuo do modelo não valia.
    const refs: Referencia[] = [
      { id: "a", tipo: "livro", autores: [pessoa("Silva", "João")], titulo: "Livro", data: { ano: 2019 } },
      { id: "b", tipo: "livro", autores: [pessoa("Souza", "Ana")], titulo: "Outro", data: { ano: 2020 } },
    ];
    const { documento } = documentoDoTexto("[@a; @b]\n\n::: referências\n:::", refs);
    for (const [arquivo, ajustes, recuo] of [["apa.txt", {}, 1.27], ["apa.txt", { "Lista de referências › recuo das linhas seguintes": "2 cm" }, 2], ["abnt.txt", {}, 0]] as const) {
      const norma = carregarNorma(arquivo, ajustes);
      const typst = documentoParaTypstComLista(documento, norma.modelo, { csl: norma.csl }).replace(
        `  show link: set text(lang: "en")\n`,
        `  show link: set text(lang: "en")\n  show par: it => { context [#metadata(par.hanging-indent.abs.cm())<sonda>]; it }\n`,
      );
      const valores = compilador.query({ mainFileContent: typst }, { selector: "<sonda>", field: "value" }) as number[];
      expect(valores.map((v) => Math.round(v * 100) / 100), `${arquivo} ${JSON.stringify(ajustes)}`).toEqual([recuo, recuo]);
    }
  });
});

describe("os termos do CSL", () => {
  it("o módulo gerado está em dia com os arquivos de modelos/estilos/termos", () => {
    expect(readFileSync(new URL("./termos-do-csl.ts", import.meta.url), "utf8")).toBe(moduloDosTermos());
  });

  it("vêm os seis idiomas do trabalho (3n-3a), e o en-US é também a reserva do CSL", () => {
    expect(Object.keys(TERMOS_DO_CSL).sort()).toEqual(["de-DE", "en-US", "es-ES", "fr-FR", "it-IT", "pt-BR"]);
    for (const [idioma, texto] of Object.entries(TERMOS_DO_CSL)) expect(texto).toContain(`xml:lang="${idioma}"`);
  });
});
