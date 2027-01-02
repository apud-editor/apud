// R26a: a página deitada no Word. Os testes leem as seções do .docx (a orientação, a quebra, as colunas, as notas) e o paginador
// da `docx`, o mesmo que dá os números do sumário e das listas.

import { strFromU8, unzipSync } from "fflate";
import { layoutDocument } from "docx/layout";
import { describe, expect, it } from "vitest";
import { carregarNorma, imagemDoDisco } from "../../scripts/prova-lib";
import { documentoVazio, FIM_DA_ABERTURA, type Bloco, type Documento, type NaPaginaDeitada, type Tabela, type Trecho } from "../documento/modelo";
import { documentoDoWordComLista, documentoParaWordComLista } from "./com-lista";

const p = (texto: string, resto: object = {}): Bloco => ({ tipo: "paragrafo", trechos: texto ? [{ texto }] : [], ...resto }) as Bloco;
const h = (texto: string, resto: object = {}): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }], ...resto }) as Bloco;
const comNota = (texto: string, resto: object = {}): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }, { nota: { trechos: [{ texto: `Nota de ${texto}` }] } }] as Trecho[], ...resto }) as Bloco;
const tabela = (linhas = 3, colunas = 8, resto: Partial<Tabela> & NaPaginaDeitada = {}): Bloco => ({
  tipo: "tabela",
  id: "t1",
  titulo: [{ texto: "Estudos" }],
  fonte: [{ texto: "Elaboração própria" }],
  cabecalho: 1,
  linhas: Array.from({ length: linhas }, (_, l) => Array.from({ length: colunas }, (_, c) => [{ texto: l ? `L${l}C${c}` : `Coluna${c}` }])),
  ...resto,
});
const D = { deitada: true as const };
type Opcoes = { arquivo?: string; ajustes?: Record<string, string>; abertura?: Bloco[]; imagens?: Documento["imagens"] };

function pedido(blocos: Bloco[], { arquivo = "abnt.txt", ajustes = {}, abertura = [], imagens = [] }: Opcoes = {}) {
  const n = carregarNorma(arquivo, ajustes);
  const doc: Documento = { ...documentoVazio(), imagens, blocos: [...abertura, FIM_DA_ABERTURA, ...blocos] };
  return { doc, modelo: n.modelo, csl: n.csl };
}

async function partes(blocos: Bloco[], o?: Opcoes) {
  const { doc, modelo, csl } = pedido(blocos, o);
  const arquivos = unzipSync(await documentoParaWordComLista(doc, modelo, { csl }));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : "");
  return { documento: ler("word/document.xml"), notas: ler("word/footnotes.xml"), rels: ler("word/_rels/document.xml.rels"), ler };
}

/** As seções, na ordem, com o texto de cada uma. */
function secoes(xml: string) {
  let de = 0;
  return [...xml.matchAll(/<w:sectPr>([\s\S]*?)<\/w:sectPr>/g)].map((m) => {
    // As propriedades da seção ficam no último parágrafo dela, antes do texto dele.
    const fim = xml.indexOf("</w:p>", m.index);
    const ate = fim < 0 ? m.index : fim;
    const corpo = xml.slice(de, ate);
    de = ate;
    const s = m[1];
    const pg = s.match(/<w:pgSz ([^>]*)\/>/)![1];
    return {
      deitada: pg.includes('w:orient="landscape"'),
      largura: Number(pg.match(/w:w="(\d+)"/)![1]),
      altura: Number(pg.match(/w:h="(\d+)"/)![1]),
      margens: s.match(/<w:pgMar [^>]*\/>/)![0],
      tipo: s.match(/<w:type w:val="(\w+)"\/>/)?.[1],
      inicio: s.match(/<w:pgNumType[^>]*w:start="(\d+)"/)?.[1],
      colunas: Number(s.match(/<w:cols[^>]*w:num="(\d+)"/)?.[1] ?? 1),
      linhas: s.match(/<w:lnNumType [^>]*\/>/)?.[0],
      notasAdiante: s.includes("<w:noEndnote/>"),
      recomecaAsNotas: s.includes('<w:numRestart w:val="eachSect"/>'),
      cabecalho: s.match(/<w:headerReference w:type="default" r:id="(\w+)"\/>/)?.[1],
      texto: [...corpo.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((x) => x[1]).join(""),
      corpo,
    };
  });
}
/** Uma letra por seção: "D" deitada, "e" em pé. */
const desenho = (s: ReturnType<typeof secoes>) => s.map((x) => (x.deitada ? "D" : "e")).join("");
const ler = async (blocos: Bloco[], o?: Opcoes) => secoes((await partes(blocos, o)).documento);
/** Uma letra por página, pelo paginador da `docx`. */
function paginas(blocos: Bloco[], o?: Opcoes) {
  const { doc, modelo, csl } = pedido(blocos, o);
  return layoutDocument(documentoDoWordComLista(doc, modelo, { csl }), { guess: true }).pages;
}

describe("a página deitada no Word (R26a)", () => {
  it("uma seção em paisagem no meio de duas em pé, com as mesmas margens, e a numeração segue", async () => {
    const s = await ler([p("Antes."), tabela(3, 8, D), p("Embaixo da tabela.", D), p("Depois.")]);
    expect(desenho(s)).toBe("eDe");
    expect(s[1]).toMatchObject({ largura: 16838, altura: 11906, tipo: "nextPage" });
    expect(s[2]).toMatchObject({ largura: 11906, altura: 16838, tipo: "nextPage" });
    expect(s[1].margens).toBe(s[0].margens);
    expect(s.map((x) => x.inicio)).toEqual([undefined, undefined, undefined]);
    expect(s[1].texto).toContain("Embaixo da tabela.");
    expect(s[2].texto).toBe("Depois.");
  });

  it("a tabela em 100% ocupa a largura da página virada", async () => {
    const larguras = Array.from({ length: 8 }, () => 12.5);
    const s = await ler([p("Antes."), tabela(3, 8, { ...D, larguras }), tabela(3, 8, { id: "t2", larguras })]);
    const total = (corpo: string) => [...corpo.matchAll(/<w:gridCol w:w="(\d+)"/g)].reduce((soma, m) => soma + Number(m[1]), 0);
    expect(total(s[1].corpo) / 567).toBeCloseTo(24.7, 0);
    expect(total(s[2].corpo) / 567).toBeCloseTo(16, 0);
  });

  it("R27q: a figura que enche a folha cabe nela com a legenda de duas linhas (APA), sem o espaço antes; a que já cabia não muda", async () => {
    const imagem = { ...imagemDoDisco("testes/trabalho-de-teste/grafico-atendimentos.png", "g.png"), id: "g" };
    const figura = (largura: number) => ({ tipo: "figura", imagem: "g", largura, titulo: [{ texto: "Atendimentos da enfermaria, mês a mês" }], fonte: [{ texto: "o livro da enfermaria." }], ...D }) as unknown as Bloco;
    const medir = async (arquivo: string, largura: number) => {
      const s = (await ler([p("Antes."), figura(largura), p("Depois.")], { arquivo, imagens: [imagem] })).find((x) => x.deitada)!;
      const margens = [...s.margens.matchAll(/w:(?:top|bottom)="(\d+)"/g)].reduce((soma, m) => soma + Number(m[1]), 0);
      const primeiro = s.corpo.match(/<w:pStyle w:val="LegendaDaIlustracao"\/>[\s\S]*?<\/w:pPr>/)![0];
      return { imagem: Number(s.corpo.match(/<wp:extent[^>]*cy="(\d+)"/)![1]) / 12700, util: (s.altura - margens) / 20, antes: Number(primeiro.match(/w:before="(\d+)"/)?.[1] ?? 0) };
    };
    const apa = await medir("apa.txt", 100);
    // Sobra para duas linhas da legenda em espaço duplo (55 pt) e uma da nota (28 pt) embaixo.
    expect(apa.imagem).toBeLessThan(apa.util - 83);
    expect(apa.imagem).toBeGreaterThan(apa.util - 130);
    expect(apa.antes).toBe(0);
    const pequena = await medir("apa.txt", 40);
    expect(pequena.antes).toBeGreaterThan(0);
    const abnt = await medir("abnt.txt", 100);
    expect(abnt.imagem).toBeCloseTo((24.7 / 2.54) * 72 * (480 / 900), 0);
  });

  it("R27q: a imagem em pé com um título comprido (ABNT, a legenda na largura da imagem) diminui só o que falta, e nunca some", async () => {
    const medir = async (largura: number, titulo: string) => {
      const imagem = { ...imagemDoDisco("testes/trabalho-de-teste/grafico-atendimentos.png", "g.png"), id: "g", largura, altura: 900 };
      const figura = { tipo: "figura", imagem: "g", largura: 100, titulo: [{ texto: titulo }], fonte: [{ texto: "o livro." }], ...D } as unknown as Bloco;
      const s = (await ler([p("Antes."), figura, p("Depois.")], { imagens: [imagem] })).find((x) => x.deitada)!;
      return Number(s.corpo.match(/<wp:extent[^>]*cy="(\d+)"/)![1]) / 12700;
    };
    const titulo = (letras: number) => "atendimentos da enfermaria no ano ".repeat(20).slice(0, letras).trim();
    const inteira = await medir(480, "Curto");
    const comprido = await medir(480, titulo(120));
    expect(comprido).toBeLessThan(inteira - 20);
    expect(comprido).toBeGreaterThan(300);
    // Nenhuma largura serve: fica como estava.
    expect(await medir(300, titulo(400))).toBeCloseTo(inteira, 0);
  });

  it("a folha vazia, no começo, no meio ou no fim, não deixa página em branco", async () => {
    expect(desenho(await ler([p("Antes."), p("", D), p("Depois.")]))).toBe("e");
    expect(desenho(await ler([p("Antes."), p("", D)]))).toBe("e");
    expect(desenho(await ler([p("", D), p("Depois.")]))).toBe("e");
  });

  it("uma linha vazia em pé entre duas folhas as separa, como no PDF", () => {
    expect(paginas([p("Antes."), p("Uma.", D), p(""), p("Outra.", D), p("Depois.")])).toHaveLength(4);
    expect(paginas([p("Antes."), p("Uma.", D), p("Outra.", D), p("Depois.")])).toHaveLength(3);
  });

  it("um Espaço na beirada da folha não deixa página em branco", () => {
    const espaco = { tipo: "espaco", linhas: 2 } as Bloco;
    expect(paginas([p("Antes."), tabela(3, 8, D), espaco, h("Título")])).toHaveLength(3);
    expect(paginas([p("Antes."), tabela(3, 8, D), espaco])).toHaveLength(2);
    expect(paginas([p("Antes."), { ...espaco, ...D }, p("Depois.")])).toHaveLength(1);
  });

  it("a folha que separa os apêndices fica em pé depois de uma folha deitada", async () => {
    const o = { ajustes: { "Depois do texto › Apêndice › folha que separa": "sim" } };
    const apendice = { tipo: "apendice", trechos: [{ texto: "Roteiro" }] } as unknown as Bloco;
    expect(desenho(await ler([p("Antes."), p("Dentro.", D), apendice, p("Texto.")], o))).toBe("eDee");
    expect(desenho(await ler([p("Antes."), { ...apendice, ...D } as Bloco, p("Dentro.", D), p("Depois.")], o))).toBe("eeDe");
  });

  it("no começo do trabalho e como último bloco", async () => {
    const primeiro = await ler([tabela(3, 8, D), p("Depois.")]);
    expect(desenho(primeiro)).toBe("De");
    expect(primeiro[0].tipo).toBeUndefined();
    expect(desenho(await ler([p("Antes."), tabela(3, 8, D)]))).toBe("eD");
  });

  it("logo depois da Abertura", async () => {
    const abertura = [{ tipo: "folhaDeRosto" } as unknown as Bloco];
    const s = await ler([tabela(3, 8, D), p("Depois.")], { abertura });
    expect(desenho(s)).toMatch(/^e+De$/);
  });

  it("uma quebra de página ao lado da folha é a mesma quebra; dentro dela, faz outra página deitada", () => {
    const desenhoDas = (blocos: Bloco[]) => paginas(blocos).length;
    const quebra = { tipo: "quebra" } as Bloco;
    expect(desenhoDas([p("Antes."), quebra, p("Dentro.", D), p("Depois.")])).toBe(3);
    expect(desenhoDas([p("Antes."), { ...quebra, ...D }, p("Dentro.", D), p("Depois.")])).toBe(3);
    expect(desenhoDas([p("Antes."), p("Dentro.", D), quebra, p("Depois.")])).toBe(3);
    expect(desenhoDas([p("Antes."), p("Dentro.", D), { ...quebra, ...D }, p("Mais.", D), p("Depois.")])).toBe(4);
  });

  it("uma página em branco dentro da folha fica deitada, com e sem o número", async () => {
    const branca = (resto: object) => ({ tipo: "paginaEmBranco", ...resto, ...D }) as Bloco;
    expect(desenho(await ler([p("Antes."), p("Dentro.", D), branca({}), p("Mais.", D), p("Depois.")]))).toBe("eDDDe");
    expect(desenho(await ler([p("Antes."), branca({}), p("Depois.")]))).toBe("eDe");
    const comNumero = [p("Antes."), p("Dentro.", D), branca({ mostrarNumero: true }), p("Mais.", D), p("Depois.")];
    expect(desenho(await ler(comNumero))).toBe("eDDDe");
    expect(paginas(comNumero)).toHaveLength(5);
    // Encostada na beirada, de um lado ou do outro, ela também é uma página.
    expect(paginas([p("Antes."), p("Dentro.", D), branca({ mostrarNumero: true }), p("Depois.")])).toHaveLength(4);
    expect(paginas([p("Antes."), { tipo: "paginaEmBranco", mostrarNumero: true } as Bloco, p("Dentro.", D), p("Depois.")])).toHaveLength(4);
  });

  it("um Título 1 que começa a folha, no meio dela ou logo depois não deixa página em branco", () => {
    expect(paginas([h("Um"), p("Texto."), h("Dois", D), p("Dentro.", D), p("Depois.")])).toHaveLength(3);
    expect(paginas([h("Um"), p("Dentro.", D), h("Dois", D), p("Mais.", D), h("Três"), p("Depois.")])).toHaveLength(4);
  });

  it("em frente e verso, o capítulo da folha e o de depois dela começam em página ímpar", async () => {
    const o = { ajustes: { "Página › impressão": "frente e verso" } };
    const s = await ler([h("Um"), p("Texto."), h("Dois", D), p("Dentro.", D), h("Três"), p("Depois.")], o);
    expect(desenho(s)).toBe("eDe");
    expect(s.slice(1).map((x) => x.tipo)).toEqual(["oddPage", "oddPage"]);
  });

  it("em duas colunas, a folha tem uma só, e “ocupar as duas colunas” não abre outra seção nela", async () => {
    const s = await ler([p("Antes."), tabela(3, 8, { ...D, duasColunas: true }), p("Embaixo.", D), p("Depois.")], { ajustes: { "Página › colunas": "duas" } });
    expect(desenho(s)).toBe("eDe");
    expect(s.map((x) => x.colunas)).toEqual([2, 1, 2]);
  });

  it("a numeração das notas e das linhas continua, e só o capítulo recomeça a das notas", async () => {
    const o = { ajustes: { "Nota de rodapé › numeração das notas": "recomeça a cada capítulo", "Página › numeração das linhas": "sim" } };
    const s = await ler([h("Um"), comNota("a"), comNota("b", D), comNota("c")], o);
    expect(desenho(s.slice(-3))).toBe("eDe");
    expect(s.slice(-2).map((x) => x.recomecaAsNotas)).toEqual([false, false]);
    expect(s.every((x) => x.linhas === s[0].linhas && !!x.linhas)).toBe(true);
  });

  it("as notas de fim de capítulo passam pela folha e saem em pé, no fim do capítulo", async () => {
    const o = { ajustes: { "Nota de rodapé › lugar das notas": "no fim de cada capítulo" } };
    const s = await ler([h("Um"), comNota("a"), comNota("b", D), h("Dois"), p("Depois.")], o);
    const comAsNotas = s.filter((x) => !x.notasAdiante);
    expect(comAsNotas[0].deitada).toBe(false);
    expect(comAsNotas[0].texto).toMatch(/Notas$/i);
    // Uma linha vazia no começo da folha seguinte não leva as notas para lá.
    const v = await ler([h("Um"), comNota("a"), p("", D), h("Dois", D), p("Depois.")], o);
    expect(desenho(v)).toBe("eDe");
    expect(v[0].texto).toMatch(/Notas$/i);
    // O capítulo seguinte começa na folha: as notas do anterior saem antes dela, em pé.
    const t = await ler([h("Um"), comNota("a"), h("Dois", D), p("Dentro.", D)], o);
    expect(t.map((x) => [x.deitada, x.notasAdiante])).toEqual([
      [false, false],
      [true, false],
    ].slice(0, t.length));
  });

  it("o cabeçalho com título e número põe o número na margem da página virada", async () => {
    const x = await partes([h("Um"), p("Antes."), p("Dentro.", D), p("Depois.")], { ajustes: { "Página › Cabeçalho › título da seção": "sim" } });
    const s = secoes(x.documento);
    const tabulacoes = s
      .filter((y) => y.cabecalho)
      .map((y) => {
        const arquivo = x.rels.match(new RegExp(`Id="${y.cabecalho}"[^>]*Target="([^"]+)"`))?.[1] ?? x.rels.match(new RegExp(`Target="([^"]+)"[^>]*Id="${y.cabecalho}"`))![1];
        return { deitada: y.deitada, direita: Number(x.ler(`word/${arquivo}`).match(/<w:tab w:val="right" w:pos="(\d+)"/)?.[1] ?? 0) / 567 };
      })
      .filter((y) => y.direita);
    expect(tabulacoes.filter((y) => y.deitada).map((y) => Math.round(y.direita * 10) / 10)).toEqual([24.7]);
    expect(tabulacoes.filter((y) => !y.deitada).at(-1)!.direita).toBeCloseTo(16, 0);
  });

  it("o filete das notas tem o mesmo comprimento nas duas páginas; sem folha deitada, ele é o de sempre", async () => {
    const com = await partes([comNota("a"), comNota("b", D)]);
    expect(com.notas).toContain('<w:tab w:val="left" w:pos="2835"/>');
    expect(com.notas).not.toContain("<w:pBdr>");
    expect((await partes([comNota("a")])).notas).toContain("<w:pBdr>");
  });

  it("os números das páginas do sumário contam com a página virada, que é mais baixa", () => {
    // Trinta linhas cabem numa página em pé e pedem duas deitadas: o capítulo seguinte começa uma página depois.
    const capitulo = (resto: object) => paginas([h("Um"), p("Antes."), tabela(30, 8, resto), h("Dois"), p("Fim.")]).length;
    expect(capitulo({})).toBe(2);
    expect(capitulo(D)).toBe(4);
  });

  it("todo bloco do texto sai na folha, na ABNT e na APA", async () => {
    const blocos = [
      h("Título"),
      { tipo: "epigrafe", paragrafos: [[{ texto: "Epígrafe" }]], autoria: "Autoria" },
      p("Parágrafo"),
      { tipo: "lista", sequencia: true, itens: [{ trechos: [{ texto: "Item" }] }] },
      { tipo: "citacaoLonga", paragrafos: [[{ texto: "Citação" }]] },
      tabela(),
      { tipo: "apendice", trechos: [{ texto: "Roteiro" }] },
      { tipo: "glossario", termos: [{ termo: [{ texto: "Termo" }], definicao: [{ texto: "Definição" }] }] },
    ].map((b) => ({ ...b, ...D })) as unknown as Bloco[];
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const s = await ler([p("Antes."), ...blocos, p("Depois.")], { arquivo });
      expect(s.at(0)!.deitada, arquivo).toBe(false);
      expect(s.slice(1, -1).every((x) => x.deitada), arquivo).toBe(true);
      expect(s.at(-1)!.texto, arquivo).toBe("Depois.");
      const dentro = s.slice(1, -1).map((x) => x.texto).join(" ");
      for (const t of ["Título", "Epígrafe", "Parágrafo", "Item", "Citação", "Estudos", "Roteiro", "Termo"]) expect(dentro, `${arquivo}: ${t}`).toContain(t);
    }
  });
});
