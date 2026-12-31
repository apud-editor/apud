// O número e o rótulo dos enunciados (R27c), quem os aponta, e o que o PDF, o Word e o Markdown escrevem. O editor tem os testes dele
// em editor/enunciado.test.ts, e a volta do .docx, em trazer/texto/enunciados-ida-e-volta.test.ts.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { lerPdf, linhas } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { normaDaProvaDeMatematica, trabalhoDeMatematica } from "../../scripts/prova-de-matematica";
import { enunciado, eq, h, lista, normaDosTeoremas, p, semNumero, t, trabalhoDosTeoremas } from "../../scripts/prova-de-teoremas";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { comOsEnunciadosCertos, enunciadosDoTexto } from "../documento/enunciados";
import { textoDe } from "../documento/lista";
import { documentoVazio, FIM_DA_ABERTURA, type Bloco, type Documento } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { documentoParaWordComLista } from "../word/com-lista";
import { alvosDasReferencias, alvosDoTrabalho, alvoSeOferece } from "./alvos";
import { especieDaPalavra, numerarEnunciados } from "./enunciados";

type Ajustes = Record<string, string>;
const aj = (outros: Ajustes): Ajustes => Object.fromEntries(Object.entries(outros).map(([k, v]) => [`Teoremas e definições › ${k}`, v]));
const norma = (ajustes: Ajustes = {}, arquivo = "abnt.txt") => carregarNorma(arquivo, ajustes);
const doc = (blocos: Bloco[], mais: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), ...mais, blocos: [FIM_DA_ABERTURA, ...comOsEnunciadosCertos(blocos)] });
const teo = (texto: string, mais: Parameters<typeof enunciado>[1] = {}, ...outros: Bloco[]) => enunciado("teorema", mais, p(texto), ...outros);
const dem = (texto: string, ...outros: Bloco[]) => enunciado("demonstracao", {}, p(texto), ...outros);

const numeros = (blocos: Bloco[], ajustes?: Ajustes) => numerarEnunciados(comOsEnunciadosCertos(blocos), norma(ajustes).modelo).map((n) => `${n.palavra}${n.numero ? ` ${n.numero}` : ""}`);
const textos = (blocos: Bloco[], ids: string[], { ajustes, marcador, soNumero }: { ajustes?: Ajustes; marcador?: string; soNumero?: true } = {}) => {
  // O marcador das listas é do modelo, e não uma opção do trabalho.
  const { modelo } = marcador ? normaDosTeoremas("Times New Roman", [["listas", "marcador em sequência", marcador], ["enunciados", "numeração", "sequência"]]) : norma(ajustes);
  const conta = alvosDoTrabalho(doc(blocos), modelo);
  return ids.map((alvo) => conta.daReferencia({ alvo, ...(soNumero ? { soNumero } : {}) }).texto);
};

const typst = (blocos: Bloco[], ajustes?: Ajustes) => {
  const n = norma(ajustes);
  return documentoParaTypstComLista(doc(blocos), n.modelo, { titulo: "Teste", csl: n.csl });
};
/** As linhas do PDF, com o lugar de cada uma, a partir da página do texto. */
const pdf = async (blocos: Bloco[], ajustes?: Ajustes) => {
  const n = norma(ajustes);
  const paginas = await lerPdf({ doc: doc(blocos), modelo: n.modelo, typst: typst(blocos, ajustes) });
  return paginas.slice(Math.max(0, paginas.inicio)).map(linhas);
};
const word = async (blocos: Bloco[], ajustes?: Ajustes) => {
  const n = norma(ajustes);
  const arquivos = unzipSync(await documentoParaWordComLista(doc(blocos), n.modelo, { csl: n.csl }));
  return { xml: strFromU8(arquivos["word/document.xml"]), estilos: strFromU8(arquivos["word/styles.xml"]) };
};
const markdown = (blocos: Bloco[], ajustes?: Ajustes) => {
  const n = norma(ajustes);
  return documentoParaMarkdownComLista(doc(blocos), n.modelo, { csl: n.csl }).texto.replace(/^---[\s\S]*?---\s*/, "").trim();
};
/** Os pedaços de texto de um parágrafo do Word: o texto e "i" (itálico escrito), "r" (reto escrito) ou nada (o do estilo). */
const pedacos = (paragrafo: string) =>
  [...paragrafo.matchAll(/<w:r>(?:(?!<\/w:r>)[\s\S])*<\/w:r>/g)]
    .map(([r]) => ({ texto: [...r.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""), como: /<w:i w:val="(?:0|false)"\/>/.test(r) ? "r" : /<w:i(?: w:val="(?:1|true)")?\/>/.test(r) ? "i" : "" }))
    .filter((x) => x.texto);
const paragrafoCom = (xml: string, texto: string) => [...xml.matchAll(/<w:p>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g)].map((m) => m[0]).find((x) => x.includes(texto))!;

describe("a contagem", () => {
  const TRES = [...teo("a"), ...enunciado("lema", {}, p("b")), ...dem("c"), ...teo("d")];

  it("uma só para todos; o tipo sem número não gasta nenhum", () => {
    expect(numeros(TRES)).toEqual(["Teorema 1", "Lema 2", "Demonstração", "Teorema 3"]);
  });

  it("cada tipo com a sua; o outro nome conta pelo nome dele, com maiúscula ou não", () => {
    const outros = [...enunciado({ outro: "Conjectura" }, {}, p("e")), ...enunciado({ outro: "Axioma" }, {}, p("f")), ...enunciado({ outro: "conjectura" }, {}, p("g"))];
    expect(numeros([...TRES, ...outros], aj({ contagem: "cada tipo com a sua" }))).toEqual(["Teorema 1", "Lema 1", "Demonstração", "Teorema 2", "Conjectura 1", "Axioma 1", "conjectura 2"]);
  });

  it("por capítulo, e A.1 no apêndice", () => {
    const blocos = [h(1, "Um"), ...teo("a"), h(2, "Dentro"), ...teo("b"), h(1, "Dois"), ...teo("c"), { tipo: "apendice", trechos: t("Provas") } as Bloco, ...teo("d")];
    expect(numeros(blocos, aj({ numeração: "por capítulo" }))).toEqual(["Teorema 1.1", "Teorema 1.2", "Teorema 2.1", "Teorema A.1"]);
  });

  it("“Com número” no enunciado vale mais que o do tipo, nos dois sentidos", () => {
    const blocos = [...enunciado("observacao", { comNumero: true }, p("a")), ...teo("b", { comNumero: false }), ...teo("c")];
    expect(numeros(blocos)).toEqual(["Observação 1", "Teorema", "Teorema 2"]);
    expect(numeros(blocos, aj({ "tipos sem número": "nenhuma" }))).toEqual(["Observação 1", "Teorema", "Teorema 2"]);
    expect(numeros([...dem("a"), ...teo("b")], aj({ "tipos sem número": "Teorema, Lema" }))).toEqual(["Demonstração 1", "Teorema"]);
  });

  it("o vazio não sai nem conta, tenha nome ou não; só com uma equação, conta", () => {
    expect(numeros([...teo(""), ...teo("  ", { nome: "Banach" }), ...enunciado("lema", {}, { tipo: "quebra" }), ...enunciado("definicao", {}, eq("x=1")), ...enunciado("definicao", {}, eq(" "))])).toEqual(["Definição 1"]);
  });

  it("a equação de dentro conta com as de fora, e o enunciado não gasta número dela", () => {
    const blocos = [eq("a", "eq-1"), ...teo("b", {}, eq("c", "eq-2")), eq("d", "eq-3")];
    expect(textos(blocos, ["eq-1", "eq-2", "eq-3"])).toEqual(["equação 1", "equação 2", "equação 3"]);
  });

  it("um enunciado acaba no título, no apêndice, na lista de referências e em outro enunciado; e não em quebra, Espaço, figura ou folha deitada", () => {
    const com = (...meio: Bloco[]) => enunciadosDoTexto([...teo("a"), ...meio, { ...p("fim"), noEnunciado: true }]).map((e) => e.blocos.length);
    for (const b of [h(1, "x"), { tipo: "apendice", trechos: t("x") }, { tipo: "anexo", trechos: t("x") }, { tipo: "referencias" }] as Bloco[]) expect(com({ ...b, noEnunciado: true }), b.tipo).toEqual([1]);
    for (const b of [{ tipo: "quebra" }, { tipo: "espaco", linhas: 1 }, { tipo: "paginaEmBranco" }, { ...p("x"), deitada: true }, lista("x"), eq("x")] as Bloco[]) expect(com({ ...b, noEnunciado: true }), b.tipo).toEqual([3]);
  });

  it("toda norma tem as mesmas opções, com os mesmos valores iniciais", () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) expect(numerarEnunciados(comOsEnunciadosCertos([...teo("a"), ...dem("b")]), norma({}, arquivo).modelo), arquivo).toMatchObject([{ palavra: "Teorema", numero: "1", depois: ".", textoEmItalico: true, fim: "" }, { palavra: "Demonstração", fim: "□", textoEmItalico: false }]);
  });
});

describe("as palavras em cada idioma", () => {
  const TIPOS = ["teorema", "lema", "corolario", "proposicao", "definicao", "exemplo", "observacao", "demonstracao"] as const;
  it.each([
    ["en", "Theorem Lemma Corollary Proposition Definition Example Remark Proof", "Theorem 1"],
    ["es", "Teorema Lema Corolario Proposición Definición Ejemplo Observación Demostración", "teorema 1"],
    ["fr", "Théorème Lemme Corollaire Proposition Définition Exemple Remarque Démonstration", "théorème 1"],
    ["it", "Teorema Lemma Corollario Proposizione Definizione Esempio Osservazione Dimostrazione", "teorema 1"],
    ["de", "Satz Lemma Korollar Proposition Definition Beispiel Bemerkung Beweis", "Satz 1"],
  ])("%s", (idioma, palavras, noTexto) => {
    // O modelo no idioma do trabalho é o das três saídas (formaResolvida).
    const d = doc([...TIPOS.flatMap((e, i) => enunciado(e, i ? {} : { id: "enu-a" }, p("x"))), ...enunciado({ outro: "Conjectura" }, {}, p("x")), p("Ver @{enu-a}.")]);
    d.dados = { ...d.dados, idioma };
    const texto = documentoParaMarkdownComLista(d, norma().modelo).texto;
    expect([...texto.matchAll(/^\*\*([^\d.*]+?)(?: \d+)?\.\*\*/gm)].map((m) => m[1]).join(" ")).toBe(`${palavras} Conjectura`);
    // A maiúscula da referência segue a da equação.
    expect(texto).toContain(`Ver ${noTexto}.`);
    // E cada palavra se reconhece de volta.
    expect(palavras.split(" ").map(especieDaPalavra)).toEqual([...TIPOS]);
  });
});

describe("a referência", () => {
  const COM_LISTA = enunciado("teorema", { id: "enu-a" }, p("Vale:"), lista({ id: "item-1", trechos: t("um") }, { id: "item-2", trechos: t("dois") }));

  it("“teorema 2”, “2” e o item, com o marcador que a lista tem", () => {
    for (const [marcador, item] of [["(i)", "item (ii) do teorema 1"], ["a)", "item b do teorema 1"], ["1.", "item 2 do teorema 1"], ["(a)", "item (b) do teorema 1"]]) expect(textos(COM_LISTA, ["enu-a", "item-2"], { marcador }), marcador).toEqual(["teorema 1", item]);
    expect(textos(COM_LISTA, ["enu-a", "item-2"], { marcador: "(i)", soNumero: true })).toEqual(["1", "(ii)"]);
  });

  it("o artigo é do tipo; com o outro nome, sem artigo; na demonstração, sem número", () => {
    const com = (especie: Parameters<typeof enunciado>[0]) => textos(enunciado(especie, {}, lista({ id: "item-1", trechos: t("um") }, "dois")), ["item-1"], { marcador: "(i)" })[0];
    expect([com("definicao"), com("lema"), com("demonstracao"), com({ outro: "Conjectura" })]).toEqual(["item (i) da definição 1", "item (i) do lema 1", "item (i) da demonstração", "conjectura 1, item (i)"]);
  });

  it("trocar o tipo, com a contagem separada, corrige as dos outros", () => {
    const ajustes = aj({ contagem: "cada tipo com a sua" });
    const antes = [...teo("a", { id: "enu-a" }), ...teo("b", { id: "enu-b" })];
    expect(textos(antes, ["enu-a", "enu-b"], { ajustes })).toEqual(["teorema 1", "teorema 2"]);
    const depois = antes.map((b, i) => (i ? b : ({ ...b, especie: "lema" } as Bloco)));
    expect(textos(depois, ["enu-a", "enu-b"], { ajustes })).toEqual(["lema 1", "teorema 1"]);
  });

  it("o que ficou sem número diz isso, e o apagado, que foi apagado", () => {
    expect(textos([...teo("a", { id: "enu-a", comNumero: false })], ["enu-a", "enu-x", "item-x"])).toEqual(["[teorema sem número]", "[enunciado apagado]", "[item apagado]"]);
  });

  it("o item que foi para uma sub-lista não vira “apagado”: diz o marcador dele com o de cima, ou que não tem número", async () => {
    const com = (sub: string) => {
      const { modelo } = normaDosTeoremas("Times New Roman", [["listas", "marcador em sequência", "1."], ["listas", "marcador da sub-lista", sub], ["enunciados", "numeração", "sequência"]]);
      return alvosDoTrabalho(doc(blocos), modelo).daReferencia({ alvo: "item-3" }).texto;
    };
    const blocos = enunciado("teorema", { id: "enu-a" }, p("Vale:"), lista("um", { trechos: t("dois"), subitens: [{ trechos: t("aqui") }, { id: "item-3", trechos: t("este") }] }));
    expect([com("igual ao da lista"), com("travessão")]).toEqual(["item 2.2 do teorema 1", "[item sem número]"]);
    // E a referência leva a ele nas três saídas.
    const texto = [...blocos, p("Ver @{item-3}.")];
    expect((await pdf(texto)).flat().map((l) => l.texto).join("\n")).toMatch(/Ver \[item sem número\] ?\./);
    expect(markdown(texto)).toContain("item sem número");
    const comNumero = normaDosTeoremas("Times New Roman", [["listas", "marcador em sequência", "1."], ["listas", "marcador da sub-lista", "igual ao da lista"]]);
    const xml = strFromU8(unzipSync(await documentoParaWordComLista(doc(texto), comNumero.modelo, { csl: comNumero.csl }))["word/document.xml"]);
    const [, marcador] = /<w:hyperlink [^>]*w:anchor="(_apud_item_\d+)"[^>]*>(?:(?!<\/w:hyperlink>).)*2\.2/.exec(xml) ?? [];
    expect(xml).toMatch(new RegExp(`w:name="${marcador}"`));
  });

  it("apontar um teorema vazio ou um item vazio não impede o PDF de sair", async () => {
    const vazios: [Bloco[], string][] = [
      [enunciado("teorema", { id: "enu-a" }, p("")), "@{enu-a}"],
      [enunciado("teorema", {}, p("Vale:"), lista("um", { id: "item-1", trechos: [] })), "@{item-1}"],
      [enunciado("teorema", {}, p("Vale:"), lista("um", { id: "item-1", trechos: [], subitens: [{ trechos: t("dentro") }] })), "@{item-1}"],
    ];
    for (const [blocos, alvo] of vazios) expect((await pdf([...blocos, p(`Ver ${alvo}.`)])).flat().map((l) => l.texto).join("\n"), alvo).toContain("sem número].");
  });

  it("a lista do “#” oferece os que têm número, com o nome ou o começo do texto, e não os outros", () => {
    const blocos = comOsEnunciadosCertos([...teo("Todo x é y.", { nome: "Banach, 1922" }), ...enunciado("definicao", {}, p("Um espaço é bom.")), ...enunciado("lema", {}, eq("a=b")), ...dem("Óbvio."), lista("de fora")]);
    const alvos = alvosDasReferencias(blocos, norma().modelo, { tipo: "tcc", titulo: "" }).filter(alvoSeOferece);
    expect(alvos.filter((a) => a.bloco.tipo === "enunciado").map((a) => [a.texto, a.titulo])).toEqual([["teorema 1", "Banach, 1922"], ["definição 2", "Um espaço é bom."], ["lema 3", "a = b"]]);
    expect(alvos.filter((a) => a.item)).toEqual([]);
  });
});

describe("o rótulo nas três saídas", () => {
  it("o nome entre parênteses, a demonstração sem eles, e o que fecha o rótulo", () => {
    const blocos = [...teo("Vale.", { nome: "Banach, 1922", id: "enu-a" }), ...enunciado("demonstracao", { nome: "do @{enu-a}" }, p("Óbvio."))];
    expect(markdown(blocos)).toBe("**Teorema 1** (Banach, 1922). Vale.\n\n**Demonstração do teorema 1.** Óbvio. □");
    expect(markdown(blocos, aj({ "depois do número": "travessão", "fim da demonstração": "C.Q.D." }))).toBe("**Teorema 1** (Banach, 1922) — Vale.\n\n**Demonstração do teorema 1 —** Óbvio. C.Q.D.");
    expect(markdown(blocos, aj({ "depois do número": "nada", "fim da demonstração": "nada" }))).toBe("**Teorema 1** (Banach, 1922) Vale.\n\n**Demonstração do teorema 1** Óbvio.");
  });

  it("o nome que acaba em ponto não ganha outro", () => {
    expect(markdown(enunciado("demonstracao", { nome: "do caso 2." }, p("a")))).toBe("**Demonstração do caso 2.** a □");
  });

  it("no PDF, o rótulo começa a linha do texto; antes de uma equação ou de uma lista, fica na linha dele", async () => {
    const [pagina] = await pdf([...teo("Texto do primeiro.", { nome: "Banach" }), ...enunciado("lema", {}, eq("a=b")), ...enunciado("definicao", {}, lista("Primeiro item."))]);
    // A primeira linha é o número da página.
    const lidas = pagina.slice(1).map((l) => l.texto.trim());
    expect(lidas.slice(0, 2)).toEqual([expect.stringMatching(/^Teorema 1 \(Banach\)\. Texto do primeiro\.$/), "Lema 2."]);
    expect(lidas.findIndex((x) => x === "Definição 3.")).toBe(lidas.findIndex((x) => x.includes("Primeiro item.")) - 1);
  });

  it("no Word, o mesmo, e o rótulo sozinho não se separa do que vem depois", async () => {
    const { xml } = await word([...teo("Texto do primeiro."), ...enunciado("lema", {}, eq("a=b"))]);
    expect(pedacos(paragrafoCom(xml, "Texto do primeiro.")).map((x) => x.texto).join("")).toBe("Teorema 1. Texto do primeiro.");
    expect(paragrafoCom(xml, ">Lema<")).toContain("<w:keepNext/>");
  });

  it("a frase que continua depois de uma equação perde o recuo dentro do enunciado, e o rótulo depois de uma equação não", () => {
    const semRecuo = (blocos: Bloco[]) => typst(blocos).split("\n").filter((l) => /^#set par\(.*amount: 0pt, all: true/.test(l)).length;
    expect(semRecuo([...teo("Vale", {}, eq("a=b"), p("onde a é bom."))])).toBe(1);
    expect(semRecuo([eq("a=b"), ...enunciado({ outro: "fato" }, {}, p("minúscula no começo."))])).toBe(0);
  });
});

describe("o itálico do teorema", () => {
  const RICO = [...teo("Com 25 (vinte) [3] e uma ", {}, { tipo: "paragrafo", trechos: [{ texto: "Outra " }, { texto: "palavra", marcas: ["italico"] }, { texto: "." }, { nota: { trechos: [{ texto: "A nota." }] } }] })];

  it("no Word, está no estilo; os números, os parênteses e o itálico da pessoa ficam retos; a nota não herda", async () => {
    const { xml, estilos } = await word(RICO);
    expect(estilos).toMatch(/<w:style [^>]*w:styleId="Teorema"[^>]*>(?:(?!<\/w:style>)[\s\S])*<w:i\/>/);
    const p1 = pedacos(paragrafoCom(xml, "vinte"));
    expect(p1.slice(p1.findIndex((x) => x.texto.includes("Com ")))).toEqual([{ texto: "Com ", como: "" }, { texto: "25", como: "r" }, { texto: " ", como: "" }, { texto: "(", como: "r" }, { texto: "vinte", como: "" }, { texto: ")", como: "r" }, { texto: " ", como: "" }, { texto: "[3]", como: "r" }, { texto: " e uma ", como: "" }]);
    expect(pedacos(paragrafoCom(xml, "palavra")).slice(0, 3)).toEqual([{ texto: "Outra ", como: "" }, { texto: "palavra", como: "r" }, { texto: ".", como: "" }]);
  });

  it("no Word, a lista guarda o estilo dela, e o itálico vai escrito", async () => {
    const { xml } = await word([...enunciado("teorema", {}, p("Vale:"), lista("Um item 3."))]);
    const item = paragrafoCom(xml, "Um item");
    expect(item).toContain('<w:pStyle w:val="Alinea"/>');
    expect(pedacos(item)).toEqual([{ texto: "Um item ", como: "i" }, { texto: "3", como: "r" }, { texto: ".", como: "i" }]);
  });

  it("“Normal” e os outros tipos não têm nada disso", async () => {
    expect(typst(RICO, aj({ "texto do teorema": "normal" }))).not.toMatch(/#apud-italico\[Outra/);
    expect(typst(enunciado("definicao", {}, p("Outra coisa.")))).not.toMatch(/#apud-italico\[Outra/);
    expect((await word(RICO, aj({ "texto do teorema": "normal" }))).estilos).not.toMatch(/<w:style [^>]*w:styleId="Teorema"[^>]*>(?:(?!<\/w:style>)[\s\S])*<w:i\/>/);
  });

  it("no PDF, a legenda da figura e a tabela de dentro não ficam em itálico", () => {
    const tabela = { tipo: "tabela", cabecalho: 1, linhas: [[t("caso"), t("valor")], [t("base"), t("1")]], titulo: t("Os casos"), fonte: [], fontePropria: true } as Bloco;
    const codigo = typst([...teo("Vale:", {}, tabela)]);
    expect(codigo).toMatch(/#apud-italico\[Vale\\:\]/);
    expect(codigo.match(/#apud-italico\[/g)).toHaveLength(1);
  });
});

describe("o sinal do fim da demonstração", () => {
  /** Quantos sinais o Word põe, e em que parágrafo. */
  const doWord = async (blocos: Bloco[]) => [...(await word(blocos)).xml.matchAll(/<w:t(?: [^>]*)?>□<\/w:t>/g)].length;

  it("um só, na última linha: também com figura, quebra ou folha deitada no meio, e com outra coisa sem texto no fim", async () => {
    const tabela = { tipo: "tabela", cabecalho: 1, linhas: [[t("a")], [t("b")]], titulo: t("T"), fonte: [], fontePropria: true } as Bloco;
    const casos: Bloco[][] = [
      dem("a", p("b")),
      dem("a", { tipo: "quebra" }, p("b")),
      dem("a", { ...p("b"), deitada: true } as Bloco, p("c")),
      dem("a", eq("x=1")),
      dem("a", semNumero("x=1")),
      dem("a", lista("b", "c")),
      dem("a", tabela),
      dem("a", { tipo: "espaco", linhas: 2 } as Bloco, { tipo: "quebra" }),
      dem("a", { tipo: "citacaoLonga", paragrafos: [t("b"), t("c")] } as Bloco),
    ];
    for (const [i, c] of casos.entries()) {
      expect((markdown(c).match(/□/g) ?? []).length, `Markdown ${i}`).toBe(1);
      expect(await doWord(c), `Word ${i}`).toBe(1);
      expect(typst(c).split("\n").filter((l) => /#apud-fim(?!\s*=)|apud-fim\)/.test(l) && !l.startsWith("#let")).length, `PDF ${i}`).toBe(1);
    }
  });

  it("no Word, vai na margem, depois de uma tabulação à direita; a equação sem número vira a tabela que a deixa em linha própria", async () => {
    const { xml } = await word([...dem("Óbvio."), ...dem("Conta:", semNumero("x=1"))]);
    expect(paragrafoCom(xml, "Óbvio.")).toMatch(/<w:tab w:val="right" w:pos="\d+"\/>/);
    const tabela = /<w:tbl>[\s\S]*?<\/w:tbl>/.exec(xml)![0];
    expect(tabela).toContain("<m:oMathPara>");
    expect(tabela).toContain("□");
  });

  it("no PDF, a demonstração que passa de página tem um só, no fim", async () => {
    const paginas = await pdf(dem("Começo.", ...Array.from({ length: 40 }, (_, i) => p(`Parágrafo ${i}, ${"com algum texto para ocupar a linha ".repeat(4)}`))), aj({ "fim da demonstração": "C.Q.D." }));
    expect(paginas.length).toBeGreaterThan(1);
    const comFim = paginas.flatMap((ls, i) => ls.filter((l) => l.texto.includes("C.Q.D.")).map(() => i));
    expect(comFim).toEqual([paginas.findIndex((ls) => ls.some((l) => l.texto.includes("Parágrafo 39")))]);
  });
});

describe("os campos do Word", () => {
  it("cada contagem tem o nome dela, que não é o de uma figura nem o de uma equação, e a referência aponta o número", async () => {
    const blocos = [...teo("a", { id: "enu-a" }), ...enunciado("lema", {}, p("b")), ...enunciado({ outro: "Fato básico" }, {}, p("c")), eq("x=1"), p("Pelo @{enu-a}.")];
    const seq = (xml: string) => [...xml.matchAll(/SEQ (\S+)/g)].map((m) => m[1]);
    const uma = await word(blocos);
    expect(new Set(seq(uma.xml))).toEqual(new Set(["Enunciado", "Equação"]));
    expect(new Set(seq((await word(blocos, aj({ contagem: "cada tipo com a sua" }))).xml))).toEqual(new Set(["Enunciado_Teorema", "Enunciado_Lema", "Enunciado_Outro_1", "Equação"]));
    // O campo aberto, com o espaço no fim: no simples, o Word troca o número por "Erro! Argumento de opção desconhecido." (31/12/2026).
    expect(uma.xml).toMatch(/<w:instrText xml:space="preserve"> REF _apud_enunciado_1_numero \\h \\\* MERGEFORMAT <\/w:instrText>/);
    expect(uma.xml).not.toMatch(/w:instr="[^"]*MERGEFORMAT/);
    // O número é um campo: ao lado dele, o marcador que a referência lê.
    expect(uma.xml).toMatch(/w:name="_apud_enunciado_1_numero"/);
  });
});

describe("o trabalho de prova, com os números do LaTeX", () => {
  // testes/equacoes/prova-dos-teoremas.tex, e o PDF que o LaTeX fez dele, ao lado.
  const DO_LATEX = [
    "Definição 1.1.", "Definição 1.2 (contração).", "Observação.", "Definição 1.3.", "Exemplo 1.4.", "Lema 2.1.", "Demonstração.", "Teorema 2.2 (Banach, 1922).", "Demonstração.", "Corolário 2.3.",
    "Demonstração do teorema 2.2 sem o lema 2.1.", "Exemplo 3.1", "Proposição 3.2.",
  ];

  it("no PDF, na ordem, com as referências", async () => {
    const n = normaDosTeoremas();
    const d = trabalhoDosTeoremas(n);
    const paginas = await lerPdf({ doc: d, modelo: n.modelo, typst: documentoParaTypstComLista(d, n.modelo, { titulo: "Prova", csl: n.csl }) });
    const tudo = paginas.flatMap((x) => linhas(x).map((l) => l.texto.replace(/\s/g, ""))).join("\n");
    // O leitor do PDF separa as peças de letras diferentes: a conta é sem os espaços.
    const junto = (x: string) => x.replace(/\s/g, "");
    let de = 0;
    for (const rotulo of DO_LATEX) {
      const i = tudo.indexOf(`\n${junto(rotulo)}`, de);
      expect(i, rotulo).toBeGreaterThanOrEqual(0);
      de = i + 1;
    }
    for (const frase of ["Pela desigualdade 1.1", "com a definição 1.2", "Pelo lema 2.1", "pelo item (ii) do"]) expect(junto(tudo), frase).toContain(junto(frase));
  }, 60_000);

  it("e no Markdown", () => {
    const n = normaDosTeoremas();
    const texto = documentoParaMarkdownComLista(trabalhoDosTeoremas(n), n.modelo, { csl: n.csl }).texto.replace(/\*\*/g, "");
    expect([...texto.matchAll(/^(?:Definição|Observação|Exemplo|Lema|Demonstração|Teorema|Corolário|Proposição)[^.]*(?:\.\d)?/gm)].length).toBe(DO_LATEX.length);
    for (const rotulo of DO_LATEX) expect(texto, rotulo).toContain(`\n${rotulo}`);
  });

  it("os textos de dentro continuam todos no trabalho", () => {
    const d = trabalhoDosTeoremas(normaDosTeoremas());
    expect(enunciadosDoTexto(textoDe(d))).toHaveLength(DO_LATEX.length);
  });
});

describe("o trabalho de prova de Matemática, com os números do PDF do LaTeX", () => {
  // testes/equacoes/prova-2-matematica.tex, e o PDF que o LaTeX fez dele, ao lado. Os rótulos e, no meio deles, o que cada referência diz.
  const NA_ORDEM = [
    "Definição 1.1 (Espaço métrico).", "Definição 1.2.", "(1.1)", "Definição 1.3.", "Exemplo 1.4.", "Lema 2.1.", "Demonstração.", "Teorema 2.2 (Banach, 1922).", "Demonstração do teorema 2.2.", "item (iii) da definição 1.1, e pelo lema 2.1,",
    "(2.1)", "(2.2)", "a cota (2.2) mostra", "satisfaz (1.1).", "Corolário 2.3 (Estimativas do erro).", "Nas condições do teorema 2.2,", "(2.3a)", "(2.3b)", "Demonstração. Para (2.3a),", "Para (2.3b), use a definição", "1.3:", "Observação.",
    "Exemplo 3.1", "Tabela 1", "Figura 1", "a cota (2.3a)", "Proposição 3.2.", "Demonstração.", "O teorema 2.2 dá", "(3.1)",
  ];
  const junto = (x: string) => x.replace(/[\s*\\]/g, "");
  /** Cada um aparece depois do anterior. */
  const confere = (texto: string) => {
    let de = 0;
    for (const achado of NA_ORDEM) {
      const i = junto(texto).indexOf(junto(achado), de);
      expect(i, achado).toBeGreaterThanOrEqual(0);
      de = i + 1;
    }
  };

  it("no PDF, no Word e no Markdown", async () => {
    const n = normaDaProvaDeMatematica();
    const d = await trabalhoDeMatematica(n);
    const paginas = await lerPdf({ doc: d, modelo: n.modelo, typst: documentoParaTypstComLista(d, n.modelo, { titulo: "Prova", csl: n.csl }) });
    confere(paginas.slice(paginas.inicio).flatMap((x) => linhas(x).map((l) => l.texto)).join("\n"));
    confere(documentoParaMarkdownComLista(d, n.modelo, { csl: n.csl }).texto.replace(/\\tag\{([^}]*)\}/g, "($1)"));
    const xml = strFromU8(unzipSync(await documentoParaWordComLista(await trabalhoDeMatematica(n, true), n.modelo, { csl: n.csl }))["word/document.xml"]);
    confere(xml.slice(xml.indexOf("Espaço métrico") - 3000).replace(/<w:instrText[^>]*>[^<]*<\/w:instrText>/g, "").replace(/<[^>]*>/g, ""));
  }, 60_000);
});

it("ao abrir um arquivo, o rótulo fica na folha (em pé ou deitada) do primeiro bloco dele", () => {
  const [rotulo, texto] = teo("a");
  const folhas = (blocos: Bloco[]) => comOsEnunciadosCertos(blocos).map((b) => !!b.deitada);
  expect(folhas([{ ...rotulo, deitada: true }, texto])).toEqual([false, false]);
  expect(folhas([rotulo, { ...texto, deitada: true }])).toEqual([true, true]);
  // O rótulo sozinho ganha um parágrafo na folha dele.
  expect(folhas([{ ...rotulo, deitada: true }])).toEqual([true, true]);
});
