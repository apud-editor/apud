// R27o-3 (item 32): o espaço antes de cada nível 1 no sumário, as linhas de baixo da legenda sob o título e o título curto da lista.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { linhas, lerPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo } from "../arquivos/formato";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Bloco, type Documento, type Tabela } from "../documento/modelo";
import { lerTituloCurto, tituloCurtoParaGuardar } from "../documento/titulo-com-forma";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { documentoParaWordComLista } from "../word/com-lista";
import { larguraDoTexto } from "../word/largura-do-texto";

const abnt = (regras: Record<string, string> = {}) => carregarNorma("abnt.txt", regras).modelo;
const t = (texto: string) => [{ texto }];
const titulo = (nivel: 1 | 2, texto: string): Bloco => ({ tipo: "titulo", nivel, trechos: t(texto) });
const doc = (blocos: Documento["blocos"]): Documento => {
  const vazio = documentoVazio();
  return { ...vazio, dados: { ...vazio.dados, tipo: "tcc", titulo: "Um trabalho" }, blocos };
};
const pdf = async (d: Documento, modelo = abnt()) => (await lerPdf({ doc: d, modelo, typst: documentoParaTypstComLista(d, modelo, { titulo: "T" }) })).map((p) => linhas(p));
const word = async (d: Documento, modelo = abnt()) => {
  const arquivos = unzipSync(await documentoParaWordComLista(d, modelo, {}));
  return { documento: strFromU8(arquivos["word/document.xml"]), estilos: strFromU8(arquivos["word/styles.xml"]) };
};
const paragrafos = (xml: string) => [...xml.matchAll(/<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g)].map((m) => m[0]);
const textoDe = (xml: string) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");

describe("o espaço antes do nível 1 no sumário", () => {
  const TRABALHO = doc([{ tipo: "sumario" }, titulo(1, "Introdução"), titulo(2, "Objetivo"), titulo(1, "Método"), titulo(1, "Conclusão"), { tipo: "apendice", trechos: t("Roteiro") }, titulo(1, "Perguntas")]);
  const COM = { "Abertura › Sumário › espaço antes do nível 1": "6 pt", "Depois do texto › Apêndice › numerar as seções": "sim" };
  const SEM = { "Depois do texto › Apêndice › numerar as seções": "sim" };
  /** A distância de cada entrada à de cima. */
  const distancias = async (regras: Record<string, string>) => {
    const [sumario] = await pdf(TRABALHO, abnt(regras));
    const daqui = sumario.slice(sumario.findIndex((l) => /introdução/i.test(l.texto)) - 1);
    return daqui.slice(1, 7).map((l, k) => Math.round((l.y - daqui[k].y) * 10) / 10);
  };

  it("no PDF, entra antes de cada nível 1, menos da primeira entrada e da seção de um apêndice", async () => {
    const [antes, depois] = [await distancias(SEM), await distancias(COM)];
    // Introdução, Objetivo, Método, Conclusão, APÊNDICE A, A.1.
    expect(depois.map((d, k) => Math.round(d - antes[k]))).toEqual([0, 0, 6, 6, 6, 0]);
  });

  it("no Word, é do estilo do nível 1, e a primeira entrada e a seção do apêndice saem sem ele", async () => {
    const com = await word(TRABALHO, abnt(COM));
    const doEstilo = (x: string) => x.match(/<w:style [^>]*w:styleId="TOC1"[\s\S]*?<\/w:style>/)![0].match(/w:before="(\d+)"/)![1];
    expect([doEstilo((await word(TRABALHO)).estilos), doEstilo(com.estilos)]).toEqual(["0", "120"]);
    const entradas = paragrafos(com.documento).filter((p) => p.includes('<w:pStyle w:val="TOC1"/>'));
    expect(entradas.map((p) => p.includes('<w:spacing w:before="0"/>'))).toEqual([true, false, false, false, true]);
    expect(paragrafos((await word(TRABALHO)).documento).filter((p) => p.includes('<w:pStyle w:val="TOC1"/>') && p.includes("<w:spacing"))).toEqual([]);
  });
});

const COMPRIDO = "Distribuição dos entrevistados por faixa de idade, por município de residência e por ano de ingresso no programa de acolhimento da universidade";
const tabela = (mais: Partial<Tabela> = {}): Tabela => ({ tipo: "tabela", id: "il-aaaaaaaa", titulo: t(COMPRIDO), fonte: t("Os autores"), cabecalho: 1, linhas: [[t("a"), t("b")], [t("1"), t("2")]], larguras: [50, 50], ...mais });

describe("as linhas de baixo da legenda", () => {
  const SOB = { "Ilustrações › Identificação › linhas seguintes": "sob o título" };
  const daLegenda = async (regras: Record<string, string>, b: Bloco = tabela()) => {
    const d = doc([b]);
    const [pagina] = await lerPdf({ doc: d, modelo: abnt(regras), typst: documentoParaTypstComLista(d, abnt(regras), { titulo: "T" }) });
    const todas = linhas(pagina);
    const k = todas.findIndex((l) => /^(Tabela|Figura) 1/.test(l.texto));
    return { primeira: todas[k], segunda: todas[k + 1] };
  };

  it("no PDF, começam sob a primeira letra do título; na margem, como sempre", async () => {
    const comum = await daLegenda({});
    expect(comum.segunda.x).toBeCloseTo(comum.primeira.x, 0);
    for (const b of [tabela(), { tipo: "figura", imagem: "", titulo: t(COMPRIDO), fonte: [], largura: 100 } as Bloco]) {
      const { primeira, segunda } = await daLegenda(SOB, b);
      expect(segunda.texto.length).toBeGreaterThan(5);
      const numero = primeira.texto.slice(0, primeira.texto.indexOf("Distribuição"));
      expect(numero).toMatch(/^(Tabela|Figura) 1 – $/);
      expect(Math.abs(segunda.x - primeira.x - larguraDoTexto(numero, "Times New Roman", 12))).toBeLessThan(1);
    }
  });

  it("o título de uma linha só não alarga a tabela: ela sai como com as linhas na margem (R27s)", async () => {
    const ler = async (regras: Record<string, string>, b: Tabela) => {
      const [pagina] = await lerPdf({ doc: doc([b]), modelo: abnt(regras), typst: documentoParaTypstComLista(doc([b]), abnt(regras), { titulo: "T" }) });
      const textos = b.linhas.flat().map((c) => c.map((x) => ("texto" in x ? x.texto : "")).join(""));
      const legenda = linhas(pagina).find((l) => l.texto.startsWith("Tabela 1"))!;
      const celulas = pagina.pedacos.filter((p) => p.y > legenda.y + 3 && textos.includes(p.texto)).map((p) => `${p.texto} ${p.x.toFixed(1)}`);
      expect(celulas).toHaveLength(textos.length);
      return { celulas, legenda: legenda.texto };
    };
    const motivos = [["Motivo", "Responsabilidade", "Total"], ["Trabalho", "40", "12"], ["Estudo", "31", "9"]].map((l) => l.map(t));
    // Curto, mais largo que o conteúdo, quase da largura da página, e de mais de uma linha.
    for (const texto of ["Motivos da procura", "Motivos da procura pelo programa", "Distribuição dos entrevistados por faixa de idade e cidade", COMPRIDO])
      for (const mais of [{}, { linhas: motivos }]) {
        const b = tabela({ titulo: t(texto), larguras: undefined, ...mais });
        const [margem, sob] = [await ler({}, b), await ler(SOB, b)];
        expect(sob.celulas, texto).toEqual(margem.celulas);
        if (texto !== COMPRIDO) expect(sob.legenda).toBe(`Tabela 1 – ${texto}`);
      }
  });

  it("com a nota na linha do título, a tabela guarda o lugar do recuo, e a nota não fica espremida (R27s)", async () => {
    const regras = { ...SOB, "Ilustrações › Fonte e nota › lugar da nota": "na linha do título" };
    const b = tabela({ titulo: t("Uso"), nota: t("A nota segue aqui com a explicação dos dados"), larguras: undefined });
    const [pagina] = await lerPdf({ doc: doc([b]), modelo: abnt(regras), typst: documentoParaTypstComLista(doc([b]), abnt(regras), { titulo: "T" }) });
    // Só com a largura do título, sairia uma palavra por linha.
    expect(linhas(pagina).map((l) => l.texto)).toContain("segue aqui");
  });

  it("no Word, o recuo é o da largura do número, somado ao da largura da tabela", async () => {
    const figura = (largura: number): Bloco => ({ tipo: "figura", imagem: "", titulo: t(COMPRIDO), fonte: [], largura });
    const recuo = async (regras: Record<string, string>, b: Bloco = tabela()) => paragrafos((await word(doc([b]), abnt(regras))).documento).find((p) => /^(Tabela|Figura) 1/.test(textoDe(p)))!.match(/<w:ind [^>]*\/>/)?.[0];
    expect((await recuo({})) ?? "").not.toContain("hanging");
    const inteira = (await recuo(SOB))!;
    const [esquerda, suspenso] = [/w:left="(\d+)"/, /w:hanging="(\d+)"/].map((r) => Number(inteira.match(r)![1]));
    expect(esquerda).toBe(suspenso);
    expect(suspenso).toBeGreaterThan(900);
    expect(suspenso).toBeLessThan(1400);
    // Metade da largura do texto (16 cm), no meio: 4 cm de cada lado, e o recuo do número por cima do da esquerda.
    const estreita = (await recuo(SOB, figura(50)))!;
    const numeros = ["left", "right", "hanging"].map((x) => Number(estreita.match(new RegExp(`w:${x}="(\\d+)"`))![1]));
    expect(Math.abs(numeros[1] - 2268)).toBeLessThan(2);
    expect(Math.abs(numeros[0] - 2268 - numeros[2])).toBeLessThan(2);
  });

  it("centralizada, não há lugar sob o título: as linhas ficam no meio, no PDF e no Word", async () => {
    const regras = { ...SOB, "Ilustrações › Tabela › alinhamento da identificação": "centralizado" };
    expect(documentoParaTypstComLista(doc([tabela()]), abnt(regras), { titulo: "T" })).not.toContain("let prefixo = [");
    expect((await word(doc([tabela()]), abnt(regras))).documento).not.toContain("w:hanging=");
  });

  it("com o título na linha de baixo do número, não há o que alinhar", () => {
    const d = doc([tabela()]);
    const apa = carregarNorma("apa.txt", SOB).modelo;
    expect(documentoParaTypstComLista(d, apa, { titulo: "T" })).not.toContain("let prefixo = [");
  });
});

describe("o título curto para a lista", () => {
  const curto = [{ texto: "Entrevistados, " }, { texto: "in loco", marcas: ["italico" as const] }, { texto: " e " }, { formula: "x^2" }];
  const TRABALHO = doc([{ tipo: "listaDeTabelas" }, tabela({ tituloCurto: curto }), tabela({ id: "il-bbbbbbbb", titulo: t("Segunda") })]);

  it("no PDF, a lista mostra o curto, e a legenda, o inteiro", async () => {
    const paginas = (await pdf(TRABALHO)).map((p) => p.map((l) => l.texto).join("\n"));
    expect(paginas[0]).toMatch(/Tabela 1 – ?Entrevistados, in loco e/);
    expect(paginas[0]).toMatch(/Tabela 2 – ?Segunda/);
    expect(paginas[0]).not.toContain("Distribuição");
    expect(paginas.slice(1).join("\n")).toContain("Distribuição dos entrevistados");
    expect(paginas.slice(1).join("\n")).not.toContain("in loco");
  });

  it("no Word, igual", async () => {
    const ps = paragrafos((await word(TRABALHO)).documento);
    const daLista = ps.filter((p) => /PAGEREF/.test(p)).map(textoDe);
    expect(daLista[0]).toContain("Entrevistados, in loco e ");
    expect(daLista[1]).toContain("Segunda");
    expect(ps.filter((p) => !/PAGEREF/.test(p)).map(textoDe).some((x) => x.includes(COMPRIDO))).toBe(true);
  });

  it("vai para o arquivo e volta, passa pelo editor, e um arquivo da versão 68 não o tem", () => {
    const d = doc([tabela({ tituloCurto: curto })]);
    const arquivo = escreverArquivo({ nome: "T", modelo: abnt(), ajustes: {}, criadoEm: "2027-01-01T00:00:00.000Z", modificadoEm: "2027-01-01T00:00:00.000Z", documento: d });
    const lido = lerArquivo(arquivo);
    expect(lido.ok && lido.trabalho.documento.blocos[0]).toMatchObject({ tituloCurto: curto });
    const estragado = JSON.parse(arquivo);
    estragado.documento.blocos[0].tituloCurto = [{ citacao: {} }];
    expect(lerArquivo(JSON.stringify(estragado)).ok).toBe(false);
    expect((blocosDoEditor(editorDosBlocos(d.blocos as Bloco[]))[0] as Tabela).tituloCurto).toEqual(curto);
    expect((blocosDoEditor(editorDosBlocos([tabela()]))[0] as Tabela)).not.toHaveProperty("tituloCurto");
  });

  it("o que se guarda não tem espaço nas pontas; vazio, some; e o estragado não se lê", () => {
    expect(tituloCurtoParaGuardar([{ texto: " Montagem " }])).toEqual([{ texto: "Montagem" }]);
    expect(tituloCurtoParaGuardar([{ texto: "  " }])).toBeUndefined();
    expect(tituloCurtoParaGuardar([{ formula: "x^2", legivel: "x²" }])).toEqual([{ formula: "x^2" }]);
    expect(lerTituloCurto(curto)).toEqual(curto);
    for (const ruim of [[], "x", [{}], [{ texto: "" }], [{ texto: "x", marcas: ["negrito"] }], [{ citacao: {} }], [null]]) expect(lerTituloCurto(ruim)).toBeUndefined();
  });
});
