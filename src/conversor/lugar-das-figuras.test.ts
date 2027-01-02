// R27o-4 (item 39): a figura que fica onde couber melhor, no PDF. Os testes leem o PDF que o Typst monta: em que página cada figura
// está, e se no alto, no pé ou no meio do texto.

import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lerPdf, linhas, raiz, textoDa, type PaginaDoPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma, imagemDoDisco } from "../../scripts/prova-lib";
import { documentoVazio, FIM_DA_ABERTURA, type Bloco, type Documento, type Figura, type Trecho } from "../documento/modelo";
import { avisosDoFormato } from "../exportar/formatos";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { comOsLugares, lugaresResolvidos, type LugaresMedidos } from "./lugar-das-figuras";

const imagem = { ...imagemDoDisco(join(raiz, "testes", "trabalho-de-teste", "logo-universidade.png"), "logo.png"), id: "img" };
const QUALQUER = "Uma frase qualquer que só ocupa o lugar de um texto de verdade na página do trabalho. ";
const p = (texto: string, vezes = 1, ref?: string, resto: object = {}): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: `${texto} ` }, ...(ref ? [{ texto: `cita${ref} ` }, { referenciaCruzada: { alvo: ref } } as Trecho, { texto: " " }] : []), { texto: QUALQUER.repeat(vezes) }], ...resto });
const h = (texto: string, nivel = 1): Bloco => ({ tipo: "titulo", nivel, trechos: [{ texto }] }) as Bloco;
const fig = (id: string, largura = 60, resto: object = {}): Bloco => ({ tipo: "figura", id, imagem: "img", largura, titulo: [{ texto: `Desenho${id}.` }], fonte: [{ texto: "Elaboração própria" }], ...resto }) as unknown as Figura & Bloco;
const AQUI = { excecoes: { "lugar na página": "onde está no texto" } };
const LUGAR = "Ilustrações › Figura › lugar na página";
const CABE = { [LUGAR]: "onde couber melhor" };

function montar(blocos: Bloco[], ajustes: Record<string, string> = CABE, arquivo = "abnt.txt") {
  const n = carregarNorma(arquivo, ajustes);
  const doc: Documento = { ...documentoVazio(), blocos: [FIM_DA_ABERTURA, ...blocos], imagens: [imagem] };
  return { doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Teste", csl: n.csl }) };
}
/** As páginas em linhas curtas: "T" o título de um capítulo, "." um pedaço de texto, e o número de cada figura. */
const desenho = (paginas: PaginaDoPdf[]) =>
  paginas.map((x) => linhas(x).flatMap((l) => (/^\d+$/.test(l.texto) || /^(Fonte|Figura \d+$)/.test(l.texto) ? [] : /Desenho\d/.test(l.texto) ? [l.texto.match(/Desenho(\d+)/)![1]] : /CAP/.test(l.texto) ? ["T"] : ["."])).join("").replace(/\.+/g, "."));
const ler = async (...a: Parameters<typeof montar>) => await lerPdf(montar(...a));

describe("a figura onde couber melhor, no PDF (R27o-4)", () => {
  it("no valor inicial, o código é o de sempre; “só esta” vale para uma só", () => {
    const corpo = [h("CAP1"), p("a", 2, "1"), fig("1"), fig("2")];
    expect(montar(corpo, {}).typst).not.toContain("apud-lugares");
    expect(montar(corpo, {}).typst).not.toContain("place.flush");
    const so = montar([h("CAP1"), fig("1"), fig("2", 60, { excecoes: { "lugar na página": "onde couber melhor" } })], {}).typst;
    expect(so).toContain(`#let apud-lugares = "a"`);
    expect(so.match(/#apud-flutua\(/g)).toHaveLength(1);
  });

  it("a que não cabe no fim da página vai para o alto da seguinte, e o texto de depois enche a página", async () => {
    const corpo = [h("CAP1"), p("a", 20, "1"), fig("1", 90), p("b", 30), p("c", 30)];
    expect(desenho(await ler(corpo, {}))).toEqual(["T.", "1.", ".", "."]);
    expect(desenho(await ler(corpo)).slice(0, 2)).toEqual(["T.", "1."]);
    // A primeira página acaba cheia, e não com um vão no lugar da figura.
    const ultima = (ps: PaginaDoPdf[]) => Math.max(...linhas(ps[0]).map((l) => l.y));
    expect(ultima(await ler(corpo))).toBeGreaterThan(ultima(await ler(corpo, {})) + 20);
  });

  it("nunca antes da página que a cita, nem quando a citação vem depois dela no texto", async () => {
    const paginas = await ler([h("CAP1"), p("a", 24), fig("1"), p("b", 14), p("c", 2, "1"), p("d", 20)]);
    const em = (x: string) => paginas.findIndex((pg) => textoDa(pg).includes(x));
    expect(em("cita1")).toBe(1);
    expect(em("Desenho1")).toBeGreaterThanOrEqual(1);
  });

  it("citada primeiro numa nota de fim, conta a página da chamada, e ela flutua como com a nota no pé", async () => {
    const nota = { tipo: "paragrafo", trechos: [{ texto: QUALQUER.repeat(20) }, { nota: { trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "1" } }] } }, { texto: " fim." }] } as unknown as Bloco;
    const corpo = [h("CAP1"), nota, fig("1", 90), p("b", 30), p("c", 30)];
    for (const lugar of ["no pé da página", "no fim de cada capítulo", "no fim do trabalho"]) {
      const notas = { "Nota de rodapé › lugar das notas": lugar };
      const fimDoTexto = (ps: PaginaDoPdf[]) => Math.max(...linhas(ps[0]).filter((l) => /frase/.test(l.texto)).map((l) => l.y));
      const paginas = await ler(corpo, { ...CABE, ...notas });
      expect(desenho(paginas).slice(0, 2), lugar).toEqual(["T.", "1."]);
      expect(fimDoTexto(paginas), lugar).toBeGreaterThan(fimDoTexto(await ler(corpo, notas)) + 20);
    }
  });

  it("não sobe acima do título do capítulo dela, nem desce para o capítulo seguinte na mesma página", async () => {
    expect(desenho(await ler([h("CAP1"), fig("1"), p("a", 5)]))).toEqual(["T.1"]);
    // Na APA o capítulo não começa página nova: a figura do primeiro fica em cima do título do segundo, e a do segundo, embaixo.
    const naApa = (await ler([h("CAP1"), p("a", 8, "1"), fig("1", 40), h("CAP2"), p("b", 3), fig("2", 40), p("c", 1)], CABE, "apa.txt")).map((x) => desenho([x])[0]).join("");
    expect(naApa.replace(/\./g, "")).toBe("T1T2");
  });

  it("a ordem dos números vale entre a que flutua e a que não", async () => {
    const um = (await ler([h("CAP1"), p("a", 18, "1"), fig("1", 90), fig("2", 60, AQUI), p("b", 30)])).map((x) => desenho([x])[0]).join("");
    expect(um.replace(/[.T]/g, "")).toBe("12");
    const dois = (await ler([h("CAP1"), p("a", 2), fig("1", 30, AQUI), fig("2", 30), p("b", 20)])).map((x) => desenho([x])[0]).join("");
    expect(dois.replace(/[.T]/g, "")).toBe("12");
  });

  it("numa página deitada, num teorema e por cima das duas colunas, a figura fica como sempre", () => {
    const quantas = (blocos: Bloco[], ajustes = {}) => montar(blocos, { ...CABE, ...ajustes }).typst.match(/#apud-flutua\(/g)?.length ?? 0;
    expect(quantas([p("a"), fig("1", 60, { deitada: true })])).toBe(0);
    expect(quantas([{ tipo: "enunciado", especie: "teorema", trechos: [] } as Bloco, p("a", 1, undefined, { noEnunciado: true }), fig("1", 60, { noEnunciado: true })])).toBe(0);
    expect(quantas([p("a"), fig("1", 60, { duasColunas: true })], { "Página › colunas": "duas" })).toBe(0);
    expect(quantas([p("a"), fig("1", 60, { duasColunas: true })])).toBe(1);
  });

  it("uma quebra, uma página deitada ou o começo do trabalho não ganham uma página em branco", async () => {
    const blocos = [h("CAP1"), p("a", 3, "1"), fig("1"), { tipo: "quebra" } as Bloco, h("CAP2"), p("b", 2), fig("2"), p("deitado", 1, undefined, { deitada: true }), h("CAP3"), p("c", 2), fig("3")];
    expect(desenho(await ler(blocos))).toEqual(["T.1", "T.2", ".", "T.3"]);
  });

  it("a página da lista de ilustrações é a de onde a figura saiu", async () => {
    const n = carregarNorma("abnt.txt", CABE);
    const doc: Documento = { ...documentoVazio(), blocos: [{ tipo: "listaDeIlustracoes" } as unknown as Bloco, FIM_DA_ABERTURA, h("CAP1"), p("a", 20, "1"), fig("1", 90), p("b", 30), p("c", 30)], imagens: [imagem] };
    const paginas = await lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Teste", csl: n.csl }) });
    const folha = paginas.findIndex((x, i) => i >= paginas.inicio && textoDa(x).includes("Desenho1."));
    const impresso = linhas(paginas[folha]).find((l) => /^\d+$/.test(l.texto))!.texto;
    expect(folha).toBe(paginas.inicio + 1);
    expect(linhas(paginas[0]).find((l) => l.texto.includes("Desenho1."))!.texto).toMatch(new RegExp(`\\b${impresso}$`));
  });

  it("a nota do título da figura sai no pé da página em que ela está", async () => {
    const paginas = await ler([h("CAP1"), p("a", 20, "1"), fig("1", 90, { titulo: [{ texto: "Desenho1." }, { nota: { trechos: [{ texto: "Nota da figura." }] } }] }), p("b", 30)]);
    const onde = paginas.findIndex((x) => textoDa(x).includes("Desenho1."));
    expect(textoDa(paginas[onde])).toContain("Nota da figura.");
  });

  it("no Word, a janela Exportar diz que a figura sai onde está no texto", () => {
    const aviso = "As figuras que ficam “onde couber melhor” na página saem onde estão no texto.";
    const com = montar([p("a"), fig("1")]);
    expect(avisosDoFormato("docx", com.doc, com.modelo)).toContain(aviso);
    expect(avisosDoFormato("pdf", com.doc, com.modelo)).not.toContain(aviso);
    const sem = montar([p("a"), fig("1")], {});
    expect(avisosDoFormato("docx", sem.doc, sem.modelo)).not.toContain(aviso);
  });
});

describe("os trabalhos sorteados (R27o-4)", () => {
  // Sempre os mesmos: a sorte sai de uma conta.
  let semente = 20270102;
  const sorte = () => (semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648;
  const entre = (a: number, b: number) => a + Math.floor(sorte() * (b - a + 1));

  it.each([["abnt.txt", false], ["apa.txt", false], ["abnt.txt", true], ["apa.txt", true]] as const)("%s, em duas colunas: %s: a ordem, o capítulo e a página da citação, e nenhuma página a mais", async (arquivo, duas) => {
    for (let vez = 0; vez < 6; vez++) {
      const blocos: Bloco[] = [];
      const figuras: { capitulo: number; flutua: boolean }[] = [];
      for (let capitulo = 1; capitulo <= 2; capitulo++) {
        blocos.push(h(`CAP${capitulo}`));
        for (let i = entre(1, 3); i; i--) {
          const id = String(figuras.length + 1);
          const flutua = sorte() > 0.25;
          const antes = sorte() > 0.4;
          figuras.push({ capitulo, flutua });
          for (let k = entre(0, 2); k; k--) blocos.push(p("x", entre(1, 14)));
          if (antes) blocos.push(p("x", entre(1, 9), id));
          blocos.push(fig(id, entre(20, 100), flutua ? {} : AQUI));
          if (!antes) blocos.push(p("x", entre(1, 9), id));
        }
      }
      const colunas: Record<string, string> = duas ? { "Página › colunas": "duas" } : {};
      const pdf = await ler(blocos, { ...CABE, ...colunas }, arquivo);
      const lugar = new Map<string, { pagina: number; ordem: number }>();
      pdf.forEach((x, pagina) => x.pedacos.forEach((q) => {
        for (const [achado] of q.texto.matchAll(/Desenho\d+|CAP\d+|cita\d+/g)) if (!lugar.has(achado)) lugar.set(achado, { pagina, ordem: pagina * 1e5 + (duas && q.x > x.largura / 2 ? 1e4 : 0) + q.y });
      }));
      figuras.forEach(({ capitulo, flutua }, i) => {
        const dela = lugar.get(`Desenho${i + 1}`)!;
        const quem = `trabalho ${vez}, figura ${i + 1}`;
        if (i) expect(dela.ordem, quem).toBeGreaterThan(lugar.get(`Desenho${i}`)!.ordem);
        expect(dela.ordem, quem).toBeGreaterThan(lugar.get(`CAP${capitulo}`)!.ordem);
        expect(dela.ordem, quem).toBeLessThan(lugar.get(`CAP${capitulo + 1}`)?.ordem ?? Infinity);
        if (flutua) expect(dela.pagina, quem).toBeGreaterThanOrEqual(lugar.get(`cita${i + 1}`)!.pagina);
      });
      expect(pdf.length).toBeLessThanOrEqual((await ler(blocos, colunas, arquivo)).length);
    }
  }, 60000);
});

describe("a conta dos lugares (R27o-4)", () => {
  const codigo = (jeitos: string) => `antes\n#let apud-lugares = "${jeitos}"\ndepois`;
  const medida = (figuras: [n: number, capitulo: number, qual: number, pagina: number, y: number][], capitulos: [number, number, number][] = [[1, 1, 0.1]], citadas: [number, number][] = []): LugaresMedidos => ({
    figuras: figuras.map(([n, c, q, pagina, y]) => [[n, c, q], pagina, 0.1, y]),
    capitulos: capitulos.map(([n, pagina, y]) => [n, pagina, 0.1, y]),
    citadas: citadas.map(([n, pagina]) => [n, pagina, 0.1, 0.5]),
  });

  it("sem figura que flutua, não monta nada", () => {
    expect(lugaresResolvidos("só texto").next()).toEqual({ done: true, value: "só texto" });
  });

  it("no lugar certo, uma montagem basta; o Typst que não montou devolve o código como está", () => {
    let vezes = 0;
    expect(comOsLugares(codigo("a"), () => (vezes++, medida([[0, 1, 0, 1, 0.8]])))).toBe(codigo("a"));
    expect(vezes).toBe(1);
    expect(comOsLugares(codigo("aa"), () => undefined)).toBe(codigo("aa"));
  });

  it("acima do capítulo dela ou antes da página da citação, ela desce; abaixo do capítulo seguinte, ela sobe", () => {
    const acima = comOsLugares(codigo("a"), (t) => medida([[0, 1, 0, 1, t.includes(`"a"`) ? 0.05 : 0.8]]));
    expect(acima).toBe(codigo("p"));
    const antes = comOsLugares(codigo("a"), (t) => medida([[0, 1, 0, t.includes(`"a"`) ? 1 : 2, 0.2]], undefined, [[0, 2]]));
    expect(antes).toBe(codigo("p"));
    const abaixo = comOsLugares(codigo("a"), (t) => medida([[0, 1, 0, 1, t.includes(`"a"`) ? 0.9 : 0.2]], [[1, 1, 0.1], [2, 1, 0.5]]));
    expect(abaixo).toBe(codigo("t"));
  });

  it("se nada resolve, cada figura acaba onde está no texto, e a conta acaba", () => {
    let vezes = 0;
    const pronto = comOsLugares(codigo("aaaaaaaaaaaa"), () => (vezes++, medida(Array.from({ length: 12 }, (_, i) => [i, 1, i, 1, 0.9 - i / 20]))));
    expect(pronto).toMatch(/"[aptx]x{11}"/);
    expect(vezes).toBeLessThan(40);
  });
});
