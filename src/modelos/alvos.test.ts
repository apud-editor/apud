// R23: o que a referência cruzada escreve, e as três saídas dela (PDF, Word e Markdown), que leem a mesma conta.

import { describe, expect, it } from "vitest";
import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { gabaritoDo } from "../../scripts/word-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Bloco, type Documento, type Excecoes, type NivelDeTitulo, type Trecho, type TrechoDaNota } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { alvosDoTrabalho } from "./alvos";
import { modeloNoIdioma } from "./idiomas";

const t = (texto: string): Trecho[] => (texto ? [{ texto }] : []);
const ref = (alvo: string, soNumero?: true): TrechoDaNota => ({ referenciaCruzada: { alvo, ...(soNumero ? { soNumero } : {}) } });
const titulo = (nivel: NivelDeTitulo, texto: string | Trecho[], id?: string, excecoes?: Excecoes): Bloco => ({
  tipo: "titulo",
  nivel,
  ...(id ? { id } : {}),
  trechos: typeof texto === "string" ? t(texto) : texto,
  ...(excecoes ? { excecoes } : {}),
});
const SUMARIO: Documento["blocos"][number] = { tipo: "sumario" };
const paragrafo = (...trechos: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos });
const documento = (blocos: Documento["blocos"], dados: Partial<Documento["dados"]> = {}): Documento => {
  const vazio = documentoVazio();
  return { ...vazio, blocos, dados: { ...vazio.dados, tipo: "tcc", titulo: "Um trabalho", ...dados } };
};

const abnt = (ajustes: Record<string, string> = {}, idioma?: string) => carregarNorma("abnt.txt", ajustes, idioma);
const apa = carregarNorma("apa.txt");
/** O que cada referência escreve, na ordem. */
const textos = (blocos: Bloco[], n = abnt(), dados?: Partial<Documento["dados"]>, ids = ["a"], soNumero?: true) => {
  const conta = alvosDoTrabalho(documento(blocos, dados), n.modelo);
  return ids.map((alvo) => conta.daReferencia({ alvo, ...(soNumero ? { soNumero } : {}) }).texto);
};

describe("o que a referência escreve", () => {
  const TRES = [titulo(1, "Introdução", "i"), titulo(1, "Método", "m"), titulo(2, "Campo", "a")];

  it("com o número automático, “seção 2.1”; só o número, “2.1”", () => {
    expect(textos(TRES, abnt(), {}, ["i", "m", "a"])).toEqual(["seção 1", "seção 2", "seção 2.1"]);
    expect(textos(TRES, abnt(), {}, ["i", "m", "a"], true)).toEqual(["1", "2", "2.1"]);
  });

  it("o ponto que o modelo põe depois do número não entra na frase", () => {
    const comPonto = abnt({ "Títulos › ponto depois do número": "sim" });
    expect(alvosDoTrabalho(documento(TRES), comPonto.modelo).daReferencia({ alvo: "a" }).texto).toBe("seção 2.1");
  });

  it("uma quantidade no começo do título não é número de seção; na ABNT, com “só este” sem número, também não", () => {
    for (const nome of ["10 anos de estágio", "3 estudos de caso", "50 Tons de cinza", "1 ano depois"]) expect(textos([titulo(1, nome, "a")], apa)).toEqual([`“${nome}”`]);
    // Os sozinhos que fazem sequência, e o 1, são números; dentro de um apêndice da ABNT, que não numera, também.
    expect(textos([titulo(1, "1 Introdução", "a"), titulo(1, "2 Método", "b"), titulo(1, "10 Anos de estágio", "c")], apa, {}, ["a", "b", "c"])).toEqual(["seção 1", "seção 2", "“10 Anos de estágio”"]);
    expect(textos([titulo(1, "3 Método", "a", { "numerar sozinho": "não" }), titulo(1, "Fim")])).toEqual(["“3 Método”"]);
    expect(textos([{ tipo: "apendice", trechos: t("Roteiro") }, titulo(1, "1 Perguntas", "a")])).toEqual(["seção 1"]);
  });

  it("num modelo que não numera, o número escrito à mão vale; sem número, o título entre aspas curvas", () => {
    expect(textos([titulo(1, "2.1 Campo", "a")], apa)).toEqual(["seção 2.1"]);
    expect(textos([titulo(1, "2.1. Campo", "a")], apa)).toEqual(["seção 2.1"]);
    expect(textos([titulo(1, "Método", "a")], apa)).toEqual(["“Método”"]);
    expect(textos([titulo(1, "Método", "a")], apa, {}, ["a"], true)).toEqual(["“Método”"]);
    expect(textos([titulo(1, "O “dito” e o feito", "a")], apa)).toEqual(["“O ‘dito’ e o feito”"]);
    expect(textos([titulo(1, "1964 e o golpe", "a")], apa)).toEqual(["“1964 e o golpe”"]);
  });

  it("“só este” sem número, na ABNT: o título entre aspas", () => {
    expect(textos([titulo(1, "Prólogo", "a", { "numerar sozinho": "não" })])).toEqual(["“Prólogo”"]);
  });

  it("dentro de um apêndice, o título é como os outros: com o número escrito, ou entre aspas", () => {
    const com = (texto: string) => [titulo(1, "Introdução"), { tipo: "apendice", trechos: t("Roteiro") } as Bloco, titulo(1, texto, "a")];
    expect(textos(com("1 Perguntas"))).toEqual(["seção 1"]);
    expect(textos(com("Perguntas"))).toEqual(["“Perguntas”"]);
  });

  it("o apêndice e o anexo: a letra, ou só o nome quando há um só e o modelo não põe a letra", () => {
    const um: Bloco[] = [{ tipo: "apendice", id: "a", trechos: t("Roteiro") }];
    const dois: Bloco[] = [...um, { tipo: "apendice", id: "b", trechos: t("Tabela") }, { tipo: "anexo", id: "c", trechos: [] }];
    expect(textos(um)).toEqual(["Apêndice A"]);
    expect(textos(dois, abnt(), {}, ["a", "b", "c"])).toEqual(["Apêndice A", "Apêndice B", "Anexo A"]);
    expect(textos(um, apa)).toEqual(["Apêndice"]);
    expect(textos(um, apa, {}, ["a"], true)).toEqual(["Apêndice"]);
    expect(textos(dois, apa, {}, ["b"], true)).toEqual(["B"]);
  });

  it("“seção” no idioma do trabalho", () => {
    const nos = ["pt-BR", "en", "es", "fr", "it", "de"].map((idioma) => textos(TRES, abnt(), { idioma }, ["a"])[0]);
    // O modelo é o do idioma do trabalho, como nas três saídas (formaResolvida).
    const saida = (idioma: string) => documentoParaMarkdownComLista(documento([...TRES, paragrafo({ texto: "Ver " }, ref("a"))], { idioma }), abnt().modelo, {}).texto.match(/Ver (.*)/)![1];
    expect(["pt-BR", "en", "es", "fr", "it", "de"].map(saida)).toEqual(["seção 2.1", "Section 2.1", "sección 2.1", "section 2.1", "sezione 2.1", "Abschnitt 2.1"]);
    expect(nos[0]).toBe("seção 2.1");
  });

  it("a seção apagada e a ilustração apagada, cada uma com o seu nome", () => {
    expect(textos(TRES, abnt(), {}, ["sec-sumiu123", "il-sumiu123", "sumiu"])).toEqual(["[seção apagada]", "[ilustração apagada]", "[ilustração apagada]"]);
  });

  it("dois títulos que se apontam: a conta termina, e dentro das aspas só entra o texto do título", () => {
    const blocos = [titulo(1, [{ texto: "Antes de " }, ref("b")], "a"), titulo(1, [{ texto: "Depois de " }, ref("a")], "b")];
    expect(textos(blocos, apa, {}, ["a", "b"])).toEqual(["“Antes de”", "“Depois de”"]);
  });
});

/** Um trabalho com uma nota e uma citação no título apontado, e a referência no texto e numa nota. */
const COM_NOTA: Bloco[] = [
  paragrafo({ texto: "Ver " }, ref("a"), { texto: "." }),
  titulo(1, [{ texto: "Método" }, { nota: { trechos: [{ texto: "A nota do título." }] } }], "a"),
  paragrafo({ texto: "Fim." }),
];
const word = (blocos: Bloco[], n = abnt()) => gabaritoDo({ doc: documento(blocos), modelo: n.modelo, opcoes: { csl: n.csl } });
const quantas = (texto: string, o: string | RegExp) => texto.match(new RegExp(typeof o === "string" ? o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : o, "g"))?.length ?? 0;

describe("no PDF, um link para o título", () => {
  const compilador = criarCompiladorDeTeste();
  const codigo = (blocos: Bloco[], n = abnt()) => documentoParaTypstComLista(documento(blocos), n.modelo, { csl: n.csl });
  /** O PDF monta, e a altura (em pontos) e a página em que o link cai. */
  const destino = (typst: string, etiqueta: string) => {
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      throw new Error("o Typst não compilou");
    }
    const sonda = `${typst}\n#context [#metadata({ let p = query(<${etiqueta}>).map(x => x.location().position()); (quantos: p.len(), pagina: p.first().page, y: p.first().y.pt(), x: p.first().x.pt()) }) <destino>]`;
    return compilador.query({ mainFileContent: sonda }, { selector: "<destino>" })[0].value as { quantos: number; pagina: number; y: number; x: number };
  };

  it("com a etiqueta no título, e a nota do título uma vez só", () => {
    const typst = codigo(COM_NOTA);
    expect(typst).toContain("link(query(<apud-secao-1>).first().location())[seção 1]");
    expect(quantas(typst, "A nota do título")).toBe(1);
    expect(destino(typst, "apud-secao-1").quantos).toBe(1);
    const naApa = codigo(COM_NOTA, apa);
    expect(quantas(naApa, "A nota do título")).toBe(1);
    expect(naApa).toContain("[“Método”]");
  });

  it("um título que já tem a etiqueta do sumário não ganha outra: o link vai por ela", () => {
    const doc = documento([SUMARIO, paragrafo(ref("a")), titulo(1, "Método", "a", { destaque: "itálico" })]);
    const n = abnt();
    const typst = documentoParaTypstComLista(doc, n.modelo, { csl: n.csl });
    const etiqueta = typst.match(/link\(query\(<(apud-titulo-\d+)>\)/)?.[1];
    expect(etiqueta).toBeTruthy();
    expect(typst).not.toContain("apud-secao");
    expect(destino(typst, etiqueta!).quantos).toBe(1);
  });

  it("na APA, o título que corre no parágrafo: o link vai para o que se vê, e não para o escondido", () => {
    const n = apa;
    const doc = documento([SUMARIO, paragrafo(ref("a")), titulo(1, "Método"), titulo(4, "Campo", "a"), paragrafo({ texto: "O campo foi a escola." })]);
    const typst = documentoParaTypstComLista(doc, n.modelo, { csl: n.csl });
    expect(typst).toMatch(/#metadata\(none\)<apud-secao-1>#/);
    expect(typst).not.toMatch(/hide\(heading\([^)]*\)\[[^\]]*\] ?<apud-secao/);
    expect(destino(typst, "apud-secao-1")).toMatchObject({ quantos: 1 });
    // O parágrafo que não vem (o título sozinho) e o destaque próprio também acham o alvo.
    for (const blocos of [[titulo(4, "Campo", "a", { destaque: "itálico" }), paragrafo({ texto: "Texto." })], [titulo(4, "Campo", "a")]]) {
      const codigoDele = documentoParaTypstComLista(documento([SUMARIO, paragrafo(ref("a")), ...blocos]), n.modelo, { csl: n.csl });
      expect(destino(codigoDele, codigoDele.match(/link\(query\(<([^>]+)>/)![1]).quantos).toBe(1);
    }
  });

  it("a referência que só existe numa nota também acha o título, o apêndice e o anexo", () => {
    for (const alvo of [titulo(1, "Método", "a"), { tipo: "apendice", id: "a", trechos: t("Roteiro") } as Bloco, { tipo: "anexo", id: "a", trechos: [] } as Bloco]) {
      for (const n of [abnt(), apa]) {
        const typst = codigo([paragrafo({ texto: "Fim" }, { nota: { trechos: [{ texto: "Ver " }, ref("a"), { texto: "." }] } }), alvo], n);
        expect(typst).toContain("query(<apud-secao-1>)");
        expect(destino(typst, "apud-secao-1").quantos).toBe(1);
      }
    }
  });

  it("sem ninguém apontar, o código é o de antes, mesmo com o código no título", () => {
    expect(codigo([titulo(1, "Método", "a"), paragrafo({ texto: "Fim." })])).toBe(codigo([titulo(1, "Método"), paragrafo({ texto: "Fim." })]));
  });
});

describe("no Word", () => {
  it("o número é um campo que se atualiza (REF … \\r \\h), com “seção” antes em texto comum e o marcador no título", async () => {
    const xml = await word(COM_NOTA);
    expect(xml).toMatch(/<w:t xml:space="preserve">seção <\/w:t>\s*<\/w:r>\s*<w:fldSimple w:instr="REF _apud_secao_1 \\r \\h">/);
    expect(quantas(xml, `<w:bookmarkStart w:name="_apud_secao_1"`)).toBe(1);
    // A nota do título não vem na referência, nem quando o campo se atualiza: o `\r` lê só o número.
    expect(quantas(xml, "A nota do título")).toBe(1);
    const titulo1 = xml.slice(xml.lastIndexOf("<w:p>", xml.indexOf("_apud_secao_1\"")), xml.indexOf("</w:p>", xml.indexOf("_apud_secao_1\"")));
    expect(xml).toMatch(/<w:pStyle w:val="Heading1"\/>[\s\S]{0,400}_apud_secao_1/);
    expect(titulo1.length).toBeGreaterThan(0);
  }, 60_000);

  it("só o número: o campo, sem “seção”; a figura ganha um marcador só do número", async () => {
    const tabela: Bloco = { tipo: "tabela", id: "t", linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: t("Dados"), fonte: [] };
    const xml = await word([paragrafo({ texto: "Nas seções " }, ref("a", true), { texto: " e na tabela " }, ref("t", true)), titulo(1, "Método", "a"), tabela]);
    expect(xml).toContain(`w:instr="REF _apud_secao_1 \\r \\h"`);
    expect(xml).not.toContain("seção ");
    expect(xml).toContain(`w:instr="REF _apud_ilustracao_1_numero \\h"`);
    expect(xml).toMatch(/_apud_ilustracao_1_numero"[^>]*>\s*<w:fldSimple w:instr="SEQ Tabela/);
  }, 60_000);

  it("sem número automático (o título da APA, o escrito à mão, o apêndice), um link interno em texto comum", async () => {
    const xml = await word([paragrafo(ref("a"), { texto: " " }, ref("b"), { texto: " " }, ref("c")), titulo(1, "Método", "a"), titulo(1, "2.1 Campo", "b"), { tipo: "apendice", id: "c", trechos: t("Roteiro") }], apa);
    expect(xml).not.toContain("REF _apud_secao");
    for (const [k, texto] of [["1", "“Método”"], ["2", "seção 2.1"], ["3", "Apêndice"]]) expect(xml).toMatch(new RegExp(`<w:hyperlink [^>]*w:anchor="_apud_secao_${k}"[^>]*>\\s*<w:r>\\s*<w:t[^>]*>${texto}</w:t>`));
  }, 60_000);
});

describe("no Markdown", () => {
  it("o texto da referência, e a nota do título uma vez só", () => {
    const n = abnt();
    const texto = documentoParaMarkdownComLista(documento(COM_NOTA), n.modelo, { csl: n.csl }).texto;
    expect(texto).toContain("Ver seção 1.");
    expect(quantas(texto, "A nota do título")).toBe(1);
  });
});

describe("as formas abreviadas da referência (R27o-3)", () => {
  const equacao = (id: string): Bloco => ({ tipo: "equacao", formula: "a=b", id });
  const figura = (id: string, especie?: string): Bloco => ({ tipo: "figura", imagem: "x", id, titulo: t("Uma figura"), fonte: t("Eu"), ...(especie ? { especie } : {}) }) as unknown as Bloco;
  const tabela = (id: string): Bloco => ({ tipo: "tabela", id, linhas: [[t("a")]], cabecalho: 0, titulo: t("Uma tabela"), fonte: t("Eu") }) as Bloco;
  const ALVOS = [titulo(1, "Método", "s"), equacao("e"), figura("f"), figura("g", "Gráfico"), tabela("t")];
  const COM = { "Equações › na referência": "Eq. (3)", "Ilustrações › Figura › na referência": "Fig. 2", "Ilustrações › Tabela › na referência": "Tab. 1", "Títulos › na referência": "Sec. 2.1" };
  /** O que cada referência do parágrafo escreve, na ordem. */
  const noParagrafo = (trechos: TrechoDaNota[], regras = COM, idioma?: string) => {
    const conta = alvosDoTrabalho(documento([...ALVOS, paragrafo(...trechos)]), modeloNoIdioma(abnt(regras).modelo, idioma));
    return trechos.flatMap((x) => ("referenciaCruzada" in x ? [conta.daReferencia(x.referenciaCruzada).texto] : []));
  };
  const meio = (id: string): TrechoDaNota[] => [{ texto: "Ver a " }, ref(id), { texto: "." }];

  it("no meio da frase, a palavra abreviada; o gráfico, que não tem abreviação, por inteiro", () => {
    expect(["e", "f", "g", "t", "s"].map((id) => noParagrafo(meio(id))[0])).toEqual(["Eq. (1)", "Fig. 1", "Gráfico 1", "Tab. 1", "Sec. 1"]);
    expect(["e", "f", "t", "s"].map((id) => noParagrafo(meio(id), COM, "en")[0])).toEqual(["Eq. (1)", "Fig. 1", "Tab. 1", "Sec. 1"]);
    expect(["e", "f", "t", "s"].map((id) => noParagrafo(meio(id), COM, "de")[0])).toEqual(["Gl. (1)", "Abb. 1", "Tab. 1", "Abschn. 1"]);
  });

  it("no começo da frase, por inteiro e com maiúscula; entre parênteses, abreviada", () => {
    const frase = (antes: string, id = "e") => noParagrafo([{ texto: antes }, ref(id), { texto: " mostra isso." }])[0];
    expect(noParagrafo([ref("e"), { texto: " mostra, com a " }, ref("f"), { texto: ". " }, ref("t"), { texto: " também. “Sim.” " }, ref("s"), { texto: " diz." }])).toEqual(["Equação (1)", "Fig. 1", "Tabela 1", "Seção 1"]);
    expect(["Acaba. ", "Será? ", "Uma lista: ", "Acaba. (", "cf. ", "(ver, por ex. ", "Silva et al. "].map((x) => frase(x))).toEqual(["Equação (1)", "Equação (1)", "Eq. (1)", "Eq. (1)", "Eq. (1)", "Eq. (1)", "Eq. (1)"]);
    // A revisão de fora: outras abreviações, as aspas que se abrem e a citação encostada no ponto.
    expect(["Ver cap. ", "No art. ", "O prof. ", "A ref. ", "São aprox. "].map((x) => frase(x))).toEqual(Array(5).fill("Eq. (1)"));
    expect(["Acaba. “", "“", "Ele diz “"].map((x) => frase(x))).toEqual(["Equação (1)", "Equação (1)", "Eq. (1)"]);
    const comPeca = (antes: string, meio: string) => noParagrafo([{ texto: antes }, { formula: "x" }, { texto: meio }, ref("e"), { texto: " mostra." }])[0];
    expect([comPeca("Foi visto.", " "), comPeca("Foi visto. ", " "), comPeca("Foi visto ", ". ")]).toEqual(["Equação (1)", "Eq. (1)", "Equação (1)"]);
    // A nota não conta; a referência sozinha numa célula não é uma frase.
    expect(noParagrafo([{ texto: "Acaba." }, { nota: { trechos: t("x") } } as unknown as TrechoDaNota, { texto: " " }, ref("e"), { texto: " mostra." }])).toEqual(["Equação (1)"]);
    expect(noParagrafo([ref("e")])).toEqual(["Eq. (1)"]);
    expect(noParagrafo([ref("e", true), { texto: " mostra." }])).toEqual(["(1)"]);
  });

  it("sem escolher nada, o de antes, também no começo da frase", () => {
    expect(["e", "f", "t", "s"].map((id) => noParagrafo([ref(id), { texto: " mostra." }], {} as typeof COM)[0])).toEqual(["equação 1", "Figura 1", "Tabela 1", "seção 1"]);
    expect(noParagrafo([ref("s"), { texto: " e " }, ref("s"), { texto: "." }], { "Títulos › na referência": "Seção 2.1, com maiúscula" } as unknown as typeof COM)).toEqual(["Seção 1", "Seção 1"]);
  });
});
