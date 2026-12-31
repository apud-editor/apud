// R26b: a figura com partes no PDF, no Word e no Markdown. As imagens lado a lado, a letra e a legenda de cada uma, a referência
// a uma parte, a ordem das notas, e o que não pode mudar: a figura com uma imagem só.

import { strFromU8, unzipSync } from "fflate";
import { join } from "node:path";
import { readdirSync, readFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { layoutDocument } from "docx/layout";
import { linhas, lerPdf, linhaQueComeca, raiz, textoDa } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoVazio, FIM_DA_ABERTURA, imagensDaFigura, imagensUsadas, textosDosBlocos, type Bloco, type Documento, type Figura, type FiguraComPartes, type Imagem, type Trecho } from "../documento/modelo";
import { formaResolvida } from "../forma";
import { arranjoDasPartes } from "../forma/figura-com-partes";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { documentoDoWordComLista, documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

const t = (texto: string): Trecho[] => [{ texto }];
const p = (texto: string, ...x: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }, ...x] });
const nota = (texto: string): Trecho => ({ nota: { trechos: [{ texto }] } });
const ref = (alvo: string, resto: object = {}): Trecho => ({ referenciaCruzada: { alvo, ...resto } });

/** Um PNG cinza de verdade, do tamanho pedido. */
function img(id: string, largura = 40, altura = 30): Imagem {
  const pedaco = (tipo: string, dados: Buffer) => {
    const corpo = Buffer.concat([Buffer.from(tipo, "latin1"), dados]);
    const tamanho = Buffer.alloc(4);
    tamanho.writeUInt32BE(dados.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(corpo));
    return Buffer.concat([tamanho, corpo, crc]);
  };
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho[8] = 8;
  const pontos = Buffer.alloc((largura + 1) * altura, 160);
  for (let y = 0; y < altura; y++) pontos[y * (largura + 1)] = 0;
  const dados = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco("IHDR", cabecalho), pedaco("IDAT", deflateSync(pontos)), pedaco("IEND", Buffer.alloc(0))]);
  return { id, formato: "png", dados: dados.toString("base64"), nome: `${id}.png`, largura, altura };
}
const A = img("a");
const B = img("b", 120, 30);
const C = img("c", 30, 40);
const ALTA = img("alta", 30, 120);
const LEGENDAS = ["Fluxo do acolhimento", "Atendimentos por mês", undefined];
const TRES: FiguraComPartes["partes"] = [
  { imagem: "a", legenda: t(LEGENDAS[0]!) },
  { id: "il-b", imagem: "b", legenda: t(LEGENDAS[1]!) },
  { imagem: "c" },
];
const figura = (partes = TRES, resto: Partial<FiguraComPartes> & { deitada?: true } = {}): Bloco => ({ tipo: "figura", id: "il-f", partes, porLinha: 2, titulo: t("O acolhimento"), fonte: t("Dados do serviço"), ...resto }) as Bloco;

type Opcoes = { arquivo?: string; ajustes?: Record<string, string>; imagens?: Imagem[] };
function pedido(blocos: Bloco[], { arquivo = "abnt.txt", ajustes = {}, imagens = [A, B, C, ALTA] }: Opcoes = {}) {
  const n = carregarNorma(arquivo, ajustes);
  const doc: Documento = { ...documentoVazio(), blocos: [FIM_DA_ABERTURA, ...blocos], imagens };
  return { doc, modelo: n.modelo, csl: n.csl };
}
const pdf = async (blocos: Bloco[], o?: Opcoes) => {
  const { doc, modelo, csl } = pedido(blocos, o);
  return lerPdf({ doc, modelo, typst: documentoParaTypstComLista(doc, modelo, { titulo: "Teste", csl }) });
};
const word = async (blocos: Bloco[], o?: Opcoes) => {
  const { doc, modelo, csl } = pedido(blocos, o);
  const arquivos = unzipSync(await documentoParaWordComLista(doc, modelo, { csl }));
  return { xml: strFromU8(arquivos["word/document.xml"]), arquivos };
};
const markdown = (blocos: Bloco[], o?: Opcoes) => {
  const { doc, modelo, csl } = pedido(blocos, o);
  return documentoParaMarkdownComLista(doc, modelo, { csl });
};
const textoDoXml = (xml: string) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((x) => x[1]).join("");
/** A tabela das imagens, com o que há nela. */
const tabelaDas = (xml: string) => xml.slice(xml.indexOf("<w:tbl>"), xml.lastIndexOf("</w:tbl>"));
const EM_CIMA = { "Ilustrações › Figura › lugar da letra e da legenda": "em cima" };
const LETRA = (forma: string) => ({ "Ilustrações › Figura › letra das partes": forma });

describe("a figura com partes no PDF", () => {
  it("duas por linha: (a) e (b) na mesma linha, a (c) embaixo, à esquerda; um título e uma fonte", async () => {
    const [x] = await pdf([p("Antes."), figura(), p("Depois.")]);
    const a = linhaQueComeca(x, "(a)")!;
    const b = linhas(x).find((l) => l.texto.includes("(b) Atendimentos"))!;
    const c = linhaQueComeca(x, "(c)")!;
    expect(b.y).toBeCloseTo(a.y, 0);
    expect(c.y).toBeGreaterThan(a.y);
    expect(c.x).toBeLessThan(x.largura / 2);
    expect(textoDa(x).match(/O acolhimento/g)).toHaveLength(1);
    expect(textoDa(x).match(/Dados do serviço/g)).toHaveLength(1);
  });

  it("a letra e o lugar dela vêm do modelo, e a referência segue a maiúscula", async () => {
    const [x] = await pdf([p("Ver ", ref("il-b"), { texto: " e " }, ref("il-b", { soNumero: true })), figura()], { ajustes: { ...LETRA("A maiúscula"), ...EM_CIMA } });
    expect(textoDa(x)).toContain("Ver Figura 1B e 1B");
    expect(textoDa(x)).toMatch(/A Fluxo do acolhimento/);
    expect(textoDa(x)).not.toContain("(a)");
    const [y] = await pdf([p("Ver ", ref("il-b")), figura()], { ajustes: LETRA("a)") });
    expect(textoDa(y)).toMatch(/a\) Fluxo/);
    expect(textoDa(y)).toContain("Ver Figura 1b");
  });

  it("a espécie é da figura inteira, e a parte apagada diz que sumiu", async () => {
    const [x] = await pdf([p("Ver ", ref("il-b"), { texto: " e " }, ref("il-z")), figura(TRES, { especie: "Gráfico" })]);
    expect(textoDa(x)).toContain("Ver Gráfico 1b e [ilustração apagada]");
  });

  it("a figura não se parte: na folha que sobrou, vai inteira para a seguinte; alta demais, as imagens encolhem até caber numa página", async () => {
    const cheio = Array.from({ length: 24 }, () => p("Linha."));
    const paginas = await pdf([...cheio, figura()]);
    const com = paginas.filter((x) => /\([abc]\)/.test(textoDa(x)));
    expect(com).toHaveLength(1);
    expect(textoDa(com[0])).toContain("Dados do serviço");
    for (const o of [{}, { deitada: true as const }]) {
      const altas = await pdf([p("Antes."), figura([{ imagem: "alta" }, { imagem: "alta" }, { imagem: "alta" }], { porLinha: 1, ...o }), p("Depois.")]);
      const uma = altas.filter((x) => /\([abc]\)/.test(textoDa(x)));
      expect(uma).toHaveLength(1);
      for (const s of ["O acolhimento", "(a)", "(b)", "(c)", "Dados do serviço"]) expect(textoDa(uma[0])).toContain(s);
    }
  });

  it("em duas colunas, a figura cabe na coluna dela", async () => {
    const [x] = await pdf([p("Antes."), figura()], { ajustes: { "Página › colunas": "duas" } });
    for (const l of linhas(x).filter((l) => /^\([abc]\)/.test(l.texto))) expect(l.fim).toBeLessThan(x.largura / 2 + 5);
  });

  it("a imagem que falta no arquivo avisa só naquela parte", async () => {
    const [x] = await pdf([p("Antes."), figura()], { imagens: [A, C] });
    expect(textoDa(x).replace(/\s+/g, " ").match(/Imagem não/g)).toHaveLength(1);
    expect(textoDa(x)).toContain("(b) Atendimentos por mês");
  });

  it("na lista de figuras entra só a figura", async () => {
    const { doc, modelo, csl } = pedido([figura()]);
    const lista = { tipo: "listaDeIlustracoes" } as unknown as Bloco;
    const [x] = await lerPdf({ doc: { ...doc, blocos: [lista, ...doc.blocos] }, modelo, typst: documentoParaTypstComLista({ ...doc, blocos: [lista, ...doc.blocos] }, modelo, { titulo: "Teste", csl }) });
    expect(textoDa(x)).toContain("O acolhimento");
    expect(textoDa(x)).not.toMatch(/\([abc]\)|Fluxo/);
  });
});

describe("a figura com partes no Word", () => {
  it("uma tabela sem fio nenhum, que o Word não parte, com cada imagem uma vez e a letra em texto", async () => {
    const { xml } = await word([p("Antes."), figura(), p("Depois.")]);
    const tabela = tabelaDas(xml);
    expect(xml.match(/<w:tbl>/g)).toHaveLength(1);
    // Nenhum fio, nem o que a biblioteca põe quando não se diz nada.
    const fios = [...tabela.matchAll(/<w:(?:top|bottom|left|right|start|end|insideH|insideV) w:val="(\w+)"/g)].map((m) => m[1]);
    expect(fios.length).toBeGreaterThan(5);
    expect(new Set(fios)).toEqual(new Set(["none"]));
    const linhasDaTabela = tabela.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g)!;
    expect(linhasDaTabela.every((l) => l.includes("<w:cantSplit"))).toBe(true);
    // Cada parágrafo da tabela fica com o seguinte: nenhuma linha dela vai sozinha para outra página.
    for (const par of tabela.match(/<w:p>[\s\S]*?<\/w:p>/g)!) expect(par).toContain("<w:keepNext/>");
    expect(tabela.match(/<w:drawing>/g)).toHaveLength(3);
    expect(textoDoXml(tabela)).toBe("(a) Fluxo do acolhimento(b) Atendimentos por mês(c)");
  });

  it("o texto alternativo de cada imagem é a letra e a legenda dela", async () => {
    const { xml } = await word([figura()]);
    const alternativos = [...tabelaDas(xml).matchAll(/<wp:docPr [^>]*descr="([^"]*)"/g)].map((m) => m[1]);
    expect(alternativos).toHaveLength(3);
    LEGENDAS.forEach((l, i) => {
      expect(alternativos[i]).toContain("abc"[i]);
      if (l) expect(alternativos[i]).toContain(l);
      expect(alternativos[i]).not.toContain("O acolhimento");
    });
  });

  it("o número da referência é o campo de sempre, e a letra vem depois, em texto", async () => {
    const { xml } = await word([p("Ver ", ref("il-b"), { texto: "." }), figura()]);
    const paragrafo = xml.match(/<w:p>(?:(?!<\/w:p>)[\s\S])*Ver [\s\S]*?<\/w:p>/)![0];
    expect(textoDoXml(paragrafo)).toBe("Ver Figura 1b.");
    const campo = paragrafo.match(/<w:fldSimple w:instr="REF [^"]*"[\s\S]*?<\/w:fldSimple>/)![0];
    expect(textoDoXml(campo)).toBe("Figura 1");
    expect(textoDoXml(paragrafo.slice(paragrafo.indexOf(campo) + campo.length))).toBe("b.");
  });

  it("cabe numa página só, em pé e deitada, pela conta do paginador", () => {
    for (const o of [{}, { deitada: true as const }]) {
      const { doc, modelo, csl } = pedido([p("Antes."), figura([{ imagem: "alta" }, { imagem: "alta" }, { imagem: "alta" }], { porLinha: 1, ...o }), p("Depois.")]);
      expect(layoutDocument(documentoDoWordComLista(doc, modelo, { csl }), { guess: true }).pages.length).toBeLessThanOrEqual(3);
    }
  });

  it("a imagem que falta avisa só naquela parte, e a mesma imagem em duas partes sai nas duas", async () => {
    const falta = await word([figura()], { imagens: [A, C] });
    expect(tabelaDas(falta.xml).match(/<w:drawing>/g)).toHaveLength(2);
    expect(textoDoXml(tabelaDas(falta.xml)).match(/Imagem não encontrada/g)).toHaveLength(1);
    const repetida = await word([figura([{ imagem: "a" }, { imagem: "a" }])], { imagens: [A] });
    expect(tabelaDas(repetida.xml).match(/<w:drawing>/g)).toHaveLength(2);
    expect(Object.keys(repetida.arquivos).filter((n) => n.startsWith("word/media/"))).toHaveLength(1);
  });
});

describe("a figura com partes no Markdown", () => {
  it("as imagens em sequência, cada uma com a letra e a legenda", () => {
    const { texto } = markdown([p("Ver ", ref("il-b")), figura()]);
    expect(texto).toContain("Ver Figura 1b");
    expect([...texto.matchAll(/^!\[([^\]]*)\]/gm)]).toHaveLength(3);
    const [a, b, c] = ["(a\\) Fluxo do acolhimento", "(b\\) Atendimentos por mês", "(c\\)"].map((l) => texto.split("\n").indexOf(l));
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
  });

  it("o “)” da letra vai com a barra: sem ela, o Pandoc faria uma lista de cada legenda", () => {
    expect(markdown([figura()], { ajustes: LETRA("a)") }).texto).toMatch(/^a\\\) Fluxo do acolhimento$/m);
    expect(markdown([figura()], { ajustes: LETRA("A maiúscula") }).texto).toMatch(/^A Fluxo do acolhimento$/m);
  });

  it("em cima, a legenda vem antes da imagem dela", () => {
    const { texto } = markdown([figura()], { ajustes: EM_CIMA });
    expect(texto.indexOf("(a\\) Fluxo")).toBeLessThan(texto.indexOf("!["));
  });
});

describe("as notas, as palavras e as imagens de cada parte", () => {
  const comNotas = (): Bloco[] => [
    p("Um", nota("Primeira.")),
    figura([{ imagem: "a", legenda: [{ texto: "Fluxo" }, nota("Terceira.")] }, { imagem: "b", legenda: [{ texto: "Quadro" }, nota("Quarta.")] }], { titulo: [{ texto: "Título" }, nota("Segunda.")], fonte: [{ texto: "Fonte dela" }, nota("Quinta.")] }),
    p("Fim", nota("Sexta.")),
  ];
  const NA_ORDEM = ["Primeira.", "Segunda.", "Terceira.", "Quarta.", "Quinta.", "Sexta."];

  it("as notas das legendas entram na ordem em que se leem, uma vez só, no PDF, no Word e no Markdown", async () => {
    const paginas = (await pdf(comNotas())).map((x) => textoDa(x)).join("\n");
    const { arquivos } = await word(comNotas());
    const notas = textoDoXml(strFromU8(arquivos["word/footnotes.xml"]));
    const md = markdown(comNotas()).texto;
    for (const saida of [paginas, notas, md]) {
      const lugares = NA_ORDEM.map((n) => saida.indexOf(n));
      expect(lugares.every((l) => l >= 0)).toBe(true);
      expect(lugares).toEqual([...lugares].sort((a, b) => a - b));
      for (const n of NA_ORDEM) expect(saida.split(n)).toHaveLength(2);
    }
  });

  it("os textos dos blocos trazem as legendas entre o título e a fonte", () => {
    const textos = textosDosBlocos([figura()]).map((x) => x.map((y) => ("texto" in y ? y.texto : "")).join(""));
    expect(textos.filter((x) => x)).toEqual(["O acolhimento", LEGENDAS[0], LEGENDAS[1], "Dados do serviço"]);
  });

  it("a imagem de cada parte conta como usada (senão o arquivo a perderia ao salvar)", () => {
    const { doc } = pedido([figura([{ imagem: "a" }, { imagem: "a" }, { imagem: "c" }])]);
    expect([...imagensUsadas(doc.blocos)].sort()).toEqual(["a", "c"]);
  });
});

describe("o arranjo das partes", () => {
  const forma = formaResolvida(carregarNorma("abnt.txt").modelo);
  const arranjo = (n: number, porLinha: 1 | 2 | 3, imagem = A, largura?: number) => arranjoDasPartes(figura(Array.from({ length: n }, () => ({ imagem: "a" })), { porLinha, ...(largura ? { largura } : {}) }) as FiguraComPartes, Array.from({ length: n }, () => imagem), forma);

  it("as colunas são iguais e dividem a largura; duas imagens em três por linha a preenchem", () => {
    const tres = arranjo(3, 3);
    expect(tres.coluna * 3 + tres.vao * 2).toBeCloseTo(tres.largura, 5);
    expect(arranjo(2, 3).colunas).toBe(2);
    expect(arranjo(3, 3, A, 50).largura).toBeCloseTo(tres.largura / 2, 5);
  });

  it("de 2 a 12 imagens muito altas, em qualquer arrumação, a figura cabe na altura da página", () => {
    const { tamanho, margens } = forma.pagina.impressa;
    for (let n = 2; n <= 12; n++)
      for (const porLinha of [1, 2, 3] as const) {
        const r = arranjo(n, porLinha, ALTA);
        expect(r.imagem).toBeGreaterThan(0);
        expect(r.imagem * 4 * Math.ceil(n / r.colunas)).toBeLessThan(tamanho.altura - margens.superior - margens.inferior);
      }
  });
});

describe("ninguém mais conhece só `b.imagem`", () => {
  // Uma figura com partes não tem `imagem`: quem perguntasse só por ela perderia as imagens das partes ao salvar, copiar ou
  // exportar. Quem precisa das imagens usa `imagensDaFigura`. Os lugares daqui foram conferidos um a um.
  const CONHECEM_AS_PARTES = [
    "documento/modelo.ts",
    "documento/tiptap.ts",
    "arquivos/formato.ts",
    "conversor/typst.ts",
    "word/ilustracoes.ts",
    "markdown/markdown.ts",
    "exportar/pdfs-desenhados.ts",
    "editor/copia-do-apud.ts",
    "editor/nos.ts",
    "editor/parte-da-figura-na-tela.ts",
    "editor/partes-da-figura.ts",
  ];
  /** A imagem de outra coisa: a ficha catalográfica, a logo, a imagem de fundo, o ícone da imagem. */
  const DE_OUTRA_COISA = ["exportar/erro.ts", "forma/folha-em-faixas.ts", "modelos/da-pessoa.ts", "telas/abertura.ts", "telas/AberturaEmBlocos.tsx", "telas/FolhaEmFaixas.tsx", "telas/pecas.ts", "telas/troca-de-norma.ts", "trazer/texto/tradutor.ts", "word/abertura.ts", "word/estilos.ts", "word/faixas.ts"];
  const pasta = join(raiz, "src");
  const fontes = readdirSync(pasta, { recursive: true, encoding: "utf8" })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));

  it("todo arquivo que lê `.imagem` está numa das duas listas", () => {
    const leem = fontes.filter((f) => /\.imagem\b/.test(readFileSync(join(pasta, f), "utf8")));
    expect(leem.filter((f) => !CONHECEM_AS_PARTES.includes(f) && !DE_OUTRA_COISA.includes(f))).toEqual([]);
    for (const f of [...CONHECEM_AS_PARTES, ...DE_OUTRA_COISA]) expect(leem, f).toContain(f);
  });

  it("quem lê a imagem da figura também fala das partes", () => {
    for (const f of CONHECEM_AS_PARTES) expect(readFileSync(join(pasta, f), "utf8"), f).toMatch(/\bpartes\b|NO_DA_PARTE_DA_FIGURA/);
  });

  it("a figura comum e a com partes dizem as imagens pelo mesmo caminho", () => {
    expect(imagensDaFigura({ tipo: "figura", imagem: "a", titulo: [], fonte: [] } as Figura)).toEqual(["a"]);
    expect(imagensDaFigura(figura() as Figura)).toEqual(["a", "b", "c"]);
  });
});
