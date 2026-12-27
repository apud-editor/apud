// R26a: a página deitada no PDF. Os testes leem o PDF que o Typst monta: que páginas estão deitadas, o que há em cada uma, o
// número, as margens, as notas e onde as quebras caem.

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { CM, lerPdf, linhaQueComeca, linhas, raiz, textoDa, type PaginaDoPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma, imagemDoDisco } from "../../scripts/prova-lib";
import { documentoVazio, FIM_DA_ABERTURA, type Bloco, type Documento, type Figura, type Imagem, type NaPaginaDeitada, type Tabela, type Trecho } from "../documento/modelo";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { larguraDaFigura } from "./elementos";
import { formaResolvida } from "../forma";
import { formaDeitada } from "../forma/pagina-deitada";

const p = (texto: string, resto: Partial<Bloco> = {}): Bloco => ({ tipo: "paragrafo", trechos: texto ? [{ texto }] : [], ...resto }) as Bloco;
const h = (texto: string, resto: object = {}): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }], ...resto }) as Bloco;
const nota = (texto: string): Trecho => ({ nota: { trechos: [{ texto }] } });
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

function montar(blocos: Bloco[], { arquivo = "abnt.txt", ajustes = {} as Record<string, string>, imagens = [] as Imagem[] } = {}) {
  const n = carregarNorma(arquivo, ajustes);
  // Um trabalho sem Abertura: só a marca do fim dela, e o texto.
  const doc: Documento = { ...documentoVazio(), blocos: [FIM_DA_ABERTURA, ...blocos], imagens };
  return { doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Teste", csl: n.csl }) };
}
const deitada = (x: PaginaDoPdf) => x.largura > x.altura;
/** Uma letra por página: "D" deitada, "e" em pé, "_" em branco e em pé, "-" em branco e deitada (o número não conta como texto). */
const desenho = (paginas: PaginaDoPdf[]) => paginas.map((x) => (linhas(x).some((l) => !/^\d+$/.test(l.texto)) ? (deitada(x) ? "D" : "e") : deitada(x) ? "-" : "_")).join("");
const ler = async (blocos: Bloco[], o?: Parameters<typeof montar>[1]) => await lerPdf(montar(blocos, o));

describe("a página deitada no PDF (R26a)", () => {
  it("só o que está deitado vira; o resto continua em pé, e a numeração segue", async () => {
    const paginas = await ler([p("Antes."), tabela(3, 8, D), p("Embaixo da tabela.", D), p("Depois.")]);
    expect(desenho(paginas)).toBe("eDe");
    expect(paginas.map((x) => Math.round(x.largura))).toEqual([595, 842, 595]);
    expect(textoDa(paginas[1])).toContain("Embaixo da tabela.");
    expect(textoDa(paginas[2])).toContain("Depois.");
    // O número no canto de cima, à direita, a 2 cm das bordas da página virada.
    paginas.forEach((x, i) => {
      const n = linhas(x).find((l) => l.texto === String(i + 1))!;
      expect(n.fim).toBeCloseTo(x.largura - 2 * CM, 0);
      expect(n.y).toBeLessThan(2.5 * CM);
    });
  });

  it("as margens continuam cada uma no seu lado, e a tabela ocupa a largura da página virada", async () => {
    const larguras = Array.from({ length: 8 }, () => 12.5);
    const [, x] = await ler([p("Antes."), p("palavra ".repeat(200), D), tabela(3, 8, { ...D, larguras }), p("Depois.")]);
    const texto = linhas(x).filter((l) => l.texto.startsWith("palavra"));
    expect(Math.min(...texto.map((l) => l.x))).toBeCloseTo(3 * CM, 0);
    expect(Math.max(...texto.map((l) => l.fim))).toBeGreaterThan(x.largura - 2 * CM - 40);
    expect(Math.max(...texto.map((l) => l.fim))).toBeLessThan(x.largura - 2 * CM + 1);
    expect(Math.min(...texto.map((l) => l.y))).toBeGreaterThan(3 * CM);
    const cabecalho = linhas(x).find((l) => l.texto.includes("Coluna7"))!;
    expect(cabecalho.fim).toBeGreaterThan(20 * CM);
  });

  it("uma tabela comprida passa de página deitada, com o cabeçalho repetido", async () => {
    const paginas = await ler([p("Antes."), tabela(60, 8, D), p("Depois.")]);
    expect(desenho(paginas)).toMatch(/^eDD+e$/);
    for (const x of paginas.filter(deitada)) expect(textoDa(x)).toContain("Coluna0");
  });

  it("duas folhas com texto entre elas são duas; vizinhas, uma só", async () => {
    expect(desenho(await ler([p("a", D), p("b"), p("c", D), p("d")]))).toBe("DeDe");
    expect(desenho(await ler([p("a"), p("b", D), p("c", D), p("d")]))).toBe("eDe");
    // A linha vazia em pé entre duas não sai no papel, como sempre: são duas páginas deitadas seguidas.
    expect(desenho(await ler([p("a"), p("b", D), p(""), p("c", D), p("d")]))).toBe("eDDe");
  });

  it("a folha vazia não deixa página em branco", async () => {
    expect(desenho(await ler([p("a"), p("", D), p("b")]))).toBe("e");
  });

  it("um Espaço na beirada da folha não deixa página em branco", async () => {
    const espaco = (resto: object = {}): Bloco => ({ tipo: "espaco", linhas: 2, ...resto }) as Bloco;
    const q: Bloco = { tipo: "quebra" };
    for (const [blocos, sai] of [
      [[p("a"), tabela(3, 8, D), espaco(), h("Título")], "eDe"],
      [[p("a"), tabela(3, 8, D), espaco(), q, espaco(), h("Título")], "eDe"],
      [[p("a"), tabela(3, 8, D), espaco(), { tipo: "apendice", trechos: [{ texto: "Roteiro" }] }], "eDe"],
      [[p("a"), tabela(3, 8, D), espaco()], "eD"],
      [[p("a"), espaco(D), p("b")], "e"],
      [[p("a"), espaco(D), h("Título", D), p("b")], "eDe"],
      [[p("a"), espaco(), tabela(3, 8, D), espaco(), p("b")], "eDe"],
    ] as [Bloco[], string][])
      expect(desenho(await ler(blocos)), blocos.map((b) => `${b.deitada ? "^" : ""}${b.tipo}`).join(" ")).toBe(sai);
    // Com um texto embaixo dele, o Espaço sai: o texto desce.
    const y = async (blocos: Bloco[]) => linhaQueComeca((await ler(blocos)).at(-1)!, "Texto")!.y;
    expect(await y([tabela(3, 8, D), espaco(), p("Texto")])).toBeGreaterThan((await y([tabela(3, 8, D), p("Texto")])) + 20);
  });

  it("no começo do trabalho e como último bloco", async () => {
    expect(desenho(await ler([p("a", D), p("b")]))).toBe("De");
    expect(desenho(await ler([p("a"), p("b", D), p("")]))).toBe("eD");
  });

  it("uma quebra de página dentro da folha faz outra página deitada; ao lado dela, não deixa página em branco", async () => {
    const quebra = (resto = {}): Bloco => ({ tipo: "quebra", ...resto }) as Bloco;
    expect(desenho(await ler([p("a"), p("b", D), quebra(D), p("c", D), p("d")]))).toBe("eDDe");
    expect(desenho(await ler([p("a"), quebra(), p("b", D), quebra(), p("d")]))).toBe("eDe");
    expect(desenho(await ler([p("a"), quebra(D), p("b", D), quebra(D), p("d")]))).toBe("eDe");
  });

  it("uma página em branco dentro da folha", async () => {
    const branca = { tipo: "paginaEmBranco", ...D } as Bloco;
    expect(desenho(await ler([p("a"), p("b", D), branca, p("c", D), p("d")]))).toBe("eD-De");
    expect(desenho(await ler([p("a"), branca, p("c", D), p("d")]))).toBe("e-De");
    expect(desenho(await ler([p("a"), p("b", D), branca, p("d")]))).toBe("eD-e");
  });

  it("um Título 1 que pede página nova, no começo dela, no meio e logo depois, não deixa página em branco", async () => {
    expect(desenho(await ler([h("Um"), p("a"), h("Dois", D), p("b", D), p("c")]))).toBe("eDe");
    expect(desenho(await ler([h("Um"), p("a"), p("b", D), h("Dois", D), p("c", D), p("d")]))).toBe("eDDe");
    expect(desenho(await ler([h("Um"), p("a"), p("b", D), h("Dois"), p("c")]))).toBe("eDe");
  });

  it("em frente e verso, o capítulo que começa na folha, ou logo depois dela, cai em página ímpar", async () => {
    const ajustes = { "Página › impressão": "frente e verso" };
    const naFolha = await ler([h("Um"), p("a"), h("Dois", D), p("b", D), p("c")], { ajustes });
    const k = naFolha.findIndex((x) => textoDa(x).includes("DOIS"));
    expect(deitada(naFolha[k])).toBe(true);
    expect(k % 2).toBe(0);
    expect(k).toBe(2);
    const depois = await ler([h("Um"), p("b", D), h("Dois"), p("c")], { ajustes });
    const j = depois.findIndex((x) => textoDa(x).includes("DOIS"));
    expect(j).toBe(2);
    expect(deitada(depois[j])).toBe(false);
  });

  it("em frente e verso, a margem de dentro e o lugar do número seguem a paridade também na folha", async () => {
    const ajustes = { "Página › impressão": "frente e verso" };
    const paginas = await ler([p("a"), p("palavra ".repeat(60), D), { tipo: "quebra", ...D } as Bloco, p("palavra ".repeat(60), D), p("d")], { ajustes });
    expect(desenho(paginas)).toBe("eDDe");
    const esquerda = (x: PaginaDoPdf) => Math.min(...linhas(x).filter((l) => l.texto.startsWith("palavra")).map((l) => l.x));
    // A página 2 é um verso: a margem de dentro (3 cm) fica à direita, e o número, à esquerda. A 3 é uma frente.
    expect(esquerda(paginas[1])).toBeCloseTo(2 * CM, 0);
    expect(esquerda(paginas[2])).toBeCloseTo(3 * CM, 0);
    expect(linhas(paginas[1]).find((l) => l.texto === "2")!.x).toBeLessThan(3 * CM);
    expect(linhas(paginas[2]).find((l) => l.texto === "3")!.fim).toBeGreaterThan(paginas[2].largura - 3 * CM);
  });

  it("as notas de rodapé ficam no pé da folha, e a contagem segue", async () => {
    const comNota = (t: string, n: string, resto = {}): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: t }, nota(n)], ...resto }) as Bloco;
    const paginas = await ler([comNota("a", "Primeira."), comNota("b", "Segunda.", D), comNota("c", "Terceira.")]);
    expect(desenho(paginas)).toBe("eDe");
    ["Primeira.", "Segunda.", "Terceira."].forEach((t, i) => {
      const linha = linhas(paginas[i]).find((l) => l.texto.includes(t))!;
      // O número da nota é um pedaço à parte, um pouco acima da linha.
      expect(paginas[i].pedacos.some((x) => x.texto.trim() === String(i + 1) && x.x < linha.x && Math.abs(x.y - linha.y) < 6)).toBe(true);
      expect(linha.y).toBeGreaterThan(paginas[i].altura - 3.5 * CM);
    });
  });

  it("as notas de fim de capítulo saem antes da folha em que o capítulo seguinte começa, e em pé", async () => {
    const ajustes = { "Nota de rodapé › lugar das notas": "no fim de cada capítulo" };
    const comNota = (t: string, n: string, resto = {}): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: t }, nota(n)], ...resto }) as Bloco;
    const paginas = await ler([h("Um"), comNota("a", "Do primeiro."), h("Dois", D), comNota("b", "Do segundo.", D), h("Três"), p("c")], { ajustes });
    expect(textoDa(paginas[0])).toContain("Do primeiro.");
    expect(deitada(paginas[1])).toBe(true);
    expect(textoDa(paginas[1])).not.toContain("Do primeiro.");
    const doSegundo = paginas.findIndex((x) => textoDa(x).includes("Do segundo."));
    const tres = paginas.findIndex((x) => textoDa(x).includes("TRÊS"));
    expect(doSegundo).toBeLessThan(tres);
    expect(deitada(paginas[tres])).toBe(false);
  });

  it("a numeração das linhas e o título da seção no cabeçalho continuam na folha", async () => {
    const ajustes = { "Página › numeração das linhas": "sim", "Página › Cabeçalho › título da seção": "sim" };
    const paginas = await ler([h("Um"), p("a"), p("palavra ".repeat(60), D), p("c")], { ajustes });
    expect(desenho(paginas)).toBe("eDe");
    for (const x of paginas) expect(linhas(x)[0].texto).toMatch(/^Um/i);
    // A contagem das linhas segue de uma página para a outra, sem recomeçar.
    const numeros = paginas.map((x) => x.pedacos.filter((k) => /^\d+$/.test(k.texto.trim()) && k.x < 3 * CM - 5).map((k) => Number(k.texto)));
    expect(numeros.flat()).toEqual(numeros.flat().map((_, i) => i + numeros[0][0]));
    expect(numeros[1].length).toBeGreaterThan(1);
  });

  it("com o texto em duas colunas, a folha tem uma só, e “ocupar as duas colunas” não atrapalha", async () => {
    const ajustes = { "Página › colunas": "duas" };
    const paginas = await ler([p("palavra ".repeat(300)), p("palavra ".repeat(60), D), tabela(3, 8, { ...D, duasColunas: true }), p("palavra ".repeat(300))], { ajustes });
    const folha = paginas.find(deitada)!;
    expect(textoDa(folha)).toContain("Coluna7");
    expect(Math.max(...linhas(folha).map((l) => l.fim - l.x))).toBeGreaterThan(20 * CM);
    // Depois dela, as duas colunas voltam.
    const depois = paginas[paginas.indexOf(folha) + 1];
    expect(depois.pedacos.some((x) => x.x > 10 * CM && x.x < 12.5 * CM)).toBe(true);
  });

  it("um título que corre na linha do parágrafo (APA) não junta o deitado com o que está em pé", async () => {
    const quatro = h("Quatro", { nivel: 4, ...D });
    const paginas = await ler([p("a"), p("b", D), quatro, p("depois")], { arquivo: "apa.txt" });
    expect(textoDa(paginas[1])).toContain("Quatro");
    expect(textoDa(paginas[1])).not.toContain("depois");
    expect(textoDa((await ler([p("a"), p("b", D), quatro, p("depois", D)], { arquivo: "apa.txt" }))[1])).toMatch(/Quatro\. ?depois/);
  });

  it("todo bloco do texto sai na folha, na ABNT e na APA", async () => {
    const blocos: Bloco[] = [
      h("Título"),
      { tipo: "lista", sequencia: true, itens: [{ trechos: [{ texto: "Item" }] }] } as Bloco,
      { tipo: "citacaoLonga", paragrafos: [[{ texto: "Citação longa." }]] } as unknown as Bloco,
      { tipo: "espaco", linhas: 2 },
      tabela(),
      { tipo: "apendice", trechos: [{ texto: "Apêndice" }] },
      p("Fim."),
    ];
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const paginas = await ler([p("a"), ...blocos.map((b) => ({ ...b, ...D }))], { arquivo });
      expect(paginas.length).toBeGreaterThan(1);
      for (const x of paginas.slice(1)) expect(deitada(x)).toBe(true);
    }
  });
});

describe("a figura na página deitada", () => {
  const imagem = imagemDoDisco(join(raiz, "testes", "trabalho-de-teste", "fluxo-acolhimento.png"), "fluxo-acolhimento.png");
  const figura = (resto = {}): Bloco => ({ tipo: "figura", id: "f1", imagem: imagem.id, titulo: [{ texto: "Fluxo" }], fonte: [{ texto: "Ana" }], ...resto });
  const forma = formaResolvida(carregarNorma("abnt.txt").modelo);
  const largura = (l: number, a: number, escolhida: number | undefined, f = formaDeitada(forma)) => larguraDaFigura(figura({ largura: escolhida }) as Figura, { ...imagem, largura: l, altura: a }, f);

  it("em 100%, ela tem a largura da página virada; alta demais, diminui até caber na altura", () => {
    // 24,7 cm de largura e, na altura, os 16 cm do texto menos a legenda.
    expect(largura(4000, 1000, 100)).toBe(100);
    expect(largura(1000, 1000, 100)).toBeCloseTo((13.5 / 24.7) * 100, 0);
    expect(largura(1000, 1000, 30)).toBe(30);
    // Em pé, nada muda.
    expect(largura(1000, 1000, 100, forma)).toBe(100);
    // Sem largura escolhida, o tamanho natural, medido na página virada (10 cm).
    expect(largura(378, 100, undefined)).toBeCloseTo((10 / 24.7) * 100, 0);
  });

  it("a figura e a legenda dela cabem numa página deitada só", async () => {
    const paginas = await ler([p("a"), figura({ largura: 100, ...D }), p("d")], { imagens: [{ ...imagem, largura: 1200, altura: 1200 }] });
    expect(desenho(paginas)).toBe("eDe");
    expect(linhaQueComeca(paginas[1], "Fonte:")!.y).toBeLessThan(paginas[1].altura - 2 * CM);
  });
});
