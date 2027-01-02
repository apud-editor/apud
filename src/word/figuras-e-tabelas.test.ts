// R27o-7 no Word: a tabela curta presa linha a linha, as figuras e as tabelas no fim do trabalho, a legenda corrida e o número em
// romanos, conferidos no XML do .docx.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { artigoDeProva, citar, CURTA, fig, FIGURAS, h, lista, NO_FIM, nota, p, QUALQUER, ref, tab, TABELAS, trabalhoCom } from "../../scripts/figuras-e-tabelas-de-prova";
import type { Bloco, Trecho } from "../documento/modelo";
import { documentoParaWordComLista } from "./com-lista";

async function montar(...a: Parameters<typeof trabalhoCom>) {
  const { doc, modelo, csl } = trabalhoCom(...a);
  const arquivos = unzipSync(await documentoParaWordComLista(doc, modelo, { csl }));
  return { documento: strFromU8(arquivos["word/document.xml"]), estilos: strFromU8(arquivos["word/styles.xml"]), imagens: Object.keys(arquivos).filter((n) => n.startsWith("word/media/")) };
}
const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;
const paragrafos = (xml: string) => [...xml.matchAll(PARAGRAFO)].map((m) => m[0]);
const texto = (xml: string) => [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
const legendas = (xml: string) => paragrafos(xml).filter((x) => /<w:pStyle w:val="Legenda(?:DaIlustracao|DaTabela)"\/>/.test(x));
/** As páginas que o arquivo pede: cada seção ou parágrafo em página nova abre uma; de cada uma, os rótulos e as palavras procuradas. */
function paginas(xml: string) {
  // A seção se escreve dentro do último parágrafo dela: aqui, ela passa para depois dele.
  const corpo = xml.slice(xml.indexOf("<w:body>")).replace(/(<w:sectPr>(?:(?!<\/w:sectPr>)[\s\S])*<\/w:sectPr>)(<\/w:pPr>(?:(?!<\/w:p>)[\s\S])*<\/w:p>)/g, "$2$1");
  const secoes = corpo.split(/(?<=<\/w:sectPr>)/).filter((s) => s.includes("<w:sectPr"));
  const saida: { texto: string; deitada: boolean; colunas: number; secao: number }[] = [];
  secoes.forEach((s, secao) => {
    const deitada = /w:orient="landscape"/.test(s);
    const colunas = Number(s.match(/<w:cols [^>]*w:num="(\d)"/)?.[1] ?? 1);
    const continua = /<w:type w:val="continuous"\/>/.test(s);
    s.split(/(?=<w:p>(?:(?!<\/w:pPr>)[\s\S])*<w:pageBreakBefore\/>)/).forEach((pedaco, k) => {
      if (!texto(pedaco) && !pedaco.includes("<w:drawing>")) return;
      if (secao && !k && continua) saida[saida.length - 1].texto += texto(pedaco);
      else saida.push({ texto: texto(pedaco), deitada, colunas, secao });
    });
  });
  return saida;
}
const ordem = (xml: string) => paginas(xml).map((x) => [...x.texto.matchAll(/INTRO|METODO|fecha|REFERÊNCIAS|Referências|(?:Figura|Tabela) \d(?= – [A-Z])|ROTEIRO|noapendice/g)].map((a) => a[0]).join(", "));
const campos = (xml: string) => legendas(xml).map((l) => `${texto(l).split(" – ")[0]}: ${[...l.matchAll(/w:instr="([^"]*)"/g)].map((m) => m[1]).join(" ")}`);

describe("a tabela curta no Word (item 55)", () => {
  const celulas = (xml: string) => [...xml.matchAll(/<w:tr>[\s\S]*?<\/w:tr>|<w:tr [\s\S]*?<\/w:tr>/g)].map((m) => paragrafos(m[0]).every((x) => x.includes("<w:keepNext/>")));

  it("as linhas ficam presas umas às outras, com o título e a fonte; com “pode se partir”, nenhuma fica", async () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const t = tab("1", 5);
      const presas = celulas((await montar([p("a"), t, p("b")], {}, arquivo)).documento);
      expect(presas.length, arquivo).toBeGreaterThanOrEqual(6);
      // Na ABNT, a fonte é a última linha da tabela, e não se prende ao texto de baixo; na APA, ela vem depois da tabela.
      expect(presas, arquivo).toEqual(presas.map((_, i) => arquivo === "apa.txt" || i < presas.length - 1));
      const soltas = celulas((await montar([p("a"), t, p("b")], { [CURTA]: "pode se partir" }, arquivo)).documento);
      expect(soltas.filter(Boolean).length, arquivo).toBe(arquivo === "apa.txt" ? 1 : 0);
    }
  });

  it("a que não cabe numa página não se prende, por ter muitas linhas ou linhas altas", async () => {
    expect(celulas((await montar([tab("1", 60)])).documento).some(Boolean)).toBe(false);
    const alta = tab("1", 12);
    (alta as unknown as { linhas: Trecho[][][] }).linhas.forEach((l, i) => i && (l[1] = [{ texto: QUALQUER.repeat(8) }]));
    expect(celulas((await montar([alta])).documento).some(Boolean)).toBe(false);
    // As notas de rodapé dela também ocupam a página.
    const notas = Array.from({ length: 12 }, () => QUALQUER.repeat(5));
    expect(celulas((await montar([tab("1", 20)])).documento).some(Boolean)).toBe(true);
    expect(celulas((await montar([tab("1", 20, {}, notas)])).documento).some(Boolean)).toBe(false);
  });
});

describe("as figuras e as tabelas no fim, no Word (item 56)", () => {
  it("a mesma ordem do PDF, uma por página, a deitada numa folha deitada, e os números do texto", async () => {
    const { documento, imagens } = await montar(artigoDeProva(), NO_FIM);
    expect(ordem(documento)).toEqual(["INTRO, METODO, fecha, REFERÊNCIAS", "Tabela 1", "Tabela 2", "Figura 1", "Figura 2", "Figura 3", "ROTEIRO, noapendice, Figura 4"]);
    expect(paginas(documento).map((x) => x.deitada)).toEqual([false, false, true, false, true, false, false]);
    expect(imagens.length).toBeGreaterThan(0);
    expect(campos(documento)).toEqual(["Tabela 1: SEQ Tabela \\* ARABIC", "Tabela 2: SEQ Tabela \\* ARABIC", ...[1, 2, 3, 4].map((n) => `Figura ${n}: SEQ Figura \\* ARABIC`)]);
  });

  it("no texto, o arquivo é o de sempre", async () => {
    const { documento } = await montar(artigoDeProva());
    expect(legendas(documento).map((l) => texto(l).split(" – ")[0])).toEqual(["Figura 1", "Tabela 1", "Tabela 2", "Figura 2", "Figura 3", "Figura 4"]);
  });

  it("só as legendas: as imagens não vão no arquivo, e a lista fica numa página", async () => {
    const corpo = artigoDeProva().slice(0, 11);
    corpo.splice(9, 0, { tipo: "figura", id: "f5", partes: [{ id: "a", imagem: "img", legenda: [{ texto: "Parte um" }] }, { imagem: "img" }], titulo: [], fonte: [], nota: [{ texto: "Explicação5" }] } as unknown as Bloco);
    const { documento, imagens } = await montar(corpo, { [FIGURAS]: "só as legendas no fim" });
    expect(imagens).toEqual([]);
    expect(documento).not.toContain("<w:drawing>");
    const ultima = paginas(documento).slice(-1)[0];
    expect(ultima.texto).toBe("Figura 1 – PrimeiraFonte: Autoriaf1Figura 2 – SegundaFonte: Autoriaf2Figura 3 – TerceiraFonte: Autoriaf3Figura 4(a) Parte umExplicação5");
    expect(ultima.deitada).toBe(false);
  });

  it("em duas colunas, elas ficam numa coluna só, e o que vem depois volta às duas", async () => {
    const { documento } = await montar(artigoDeProva(), { ...NO_FIM, "Página › colunas": "duas" });
    expect(paginas(documento).map((x) => x.colunas)).toEqual([2, 1, 1, 1, 1, 1, 2]);
  });

  it("a que a conta do Word numeraria errado leva o número no campo: o quadro como tabela vai antes do quadro como imagem", async () => {
    const corpo = [h("Um"), fig("q1", { especie: "quadro" }), tab("q2", 2, { especie: "quadro" }), fig("q3", { especie: "quadro" }), lista];
    const { documento } = await montar(corpo, NO_FIM);
    expect(campos(documento)).toEqual(["Quadro 2: SEQ Quadro \\* ARABIC \\r 2", "Quadro 1: SEQ Quadro \\* ARABIC \\r 1", "Quadro 3: SEQ Quadro \\* ARABIC \\r 3"]);
  });

  it("por capítulo, o capítulo delas vai escrito, e as que ficam no texto continuam a conta certa", async () => {
    const corpo = [h("Um"), fig("f1"), tab("q1", 2, { especie: "quadro" }), fig("q2", { especie: "quadro" }), h("Dois"), fig("f2"), lista];
    const { documento } = await montar(corpo, { [TABELAS]: "no fim do trabalho", "Ilustrações › numeração": "por capítulo" });
    expect(campos(documento)).toEqual([
      "Figura 1.1: STYLEREF 1 \\s SEQ Figura \\* ARABIC \\s 1",
      "Quadro 1.2: STYLEREF 1 \\s SEQ Quadro \\* ARABIC \\r 2",
      "Figura 2.1: STYLEREF 1 \\s SEQ Figura \\* ARABIC \\s 1",
      "Quadro 1.1: SEQ Quadro \\* ARABIC \\r 1",
    ]);
  });

  it("a referência cruzada e a lista de ilustrações continuam a apontar para elas", async () => {
    const t = trabalhoCom(artigoDeProva(), NO_FIM);
    const { documento } = await montar([{ tipo: "listaDeIlustracoes" } as unknown as Bloco, ...artigoDeProva()], NO_FIM);
    expect(t.doc.blocos.length).toBeGreaterThan(0);
    for (const m of documento.matchAll(/ REF (_apud_ilustracao_\d+)/g)) expect(documento).toContain(`<w:bookmarkStart w:name="${m[1]}"`);
    expect([...documento.matchAll(/REF _apud_ilustracao_\d+/g)].length).toBe(4);
  });

  it("as citações se montam na ordem do texto: no sistema numérico, a da tabela que foi para o fim continua a primeira", async () => {
    const corpo = [h("Um"), tab("t1", 2, { fonte: [{ texto: "Dados " }, citar("silva2019")] }), p("depois", 1, citar("lima2018")), lista];
    const numeros = (xml: string) => [...texto(xml).matchAll(/(Dados |depois )\((\d)\)/g)].map((m) => m[0]).sort();
    const numerico = { "sistema de chamada": "numérico" };
    const no = numeros((await montar(corpo, numerico)).documento);
    expect(no).toEqual(["Dados (1)", "depois (2)"]);
    expect(numeros((await montar(corpo, { ...numerico, ...NO_FIM })).documento)).toEqual(no);
  });

  const comCitacao = (obra: string) => tab("t1", 2, { linhas: [[[{ texto: "Item" }]], [[{ texto: "Lin" }, citar(obra)]]] });
  /** As notas de rodapé na ordem do arquivo, que é a das páginas: as do texto primeiro, as das tabelas do fim depois. */
  const notasDe = async (corpo: Bloco[], ajustes: Record<string, string> = {}) => {
    const { doc, modelo, csl } = trabalhoCom(corpo, { ...ajustes, "sistema de chamada": "notas", "notas, forma das seguintes": "ref. e o número da nota", ...NO_FIM });
    const arquivos = unzipSync(await documentoParaWordComLista(doc, modelo, { csl }));
    const notas = new Map([...strFromU8(arquivos["word/footnotes.xml"]).matchAll(/<w:footnote [^>]*w:id="(\d+)"[^>]*>([\s\S]*?)<\/w:footnote>/g)].map((m) => [m[1], texto(m[2]).trim()]));
    return [...strFromU8(arquivos["word/document.xml"]).matchAll(/<w:footnoteReference [^>]*w:id="(\d+)"/g)].map((m) => notas.get(m[1])!);
  };

  it("no “ref.” das notas, o número é o que a nota mostra, também quando a primeira vez da obra foi para o fim", async () => {
    const naOrdem = await notasDe([h("Um"), p("a", 0, citar("silva2019")), comCitacao("lima2018"), p("b", 0, citar("lima2018"), { texto: " e " }, citar("silva2019")), lista]);
    expect(naOrdem).toHaveLength(4);
    expect(naOrdem[1]).toMatch(/^LIMA; COSTA; REIS, ref\. 4/);
    expect(naOrdem[2]).toMatch(/^SILVA, ref\. 1/);
    expect(naOrdem[3]).toMatch(/^LIMA, /);
    // O título que corre no parágrafo, com a tabela entre os dois: a primeira vez da obra continua a da tabela.
    const corrido = await notasDe([h("Um"), h("Corrido", 3), comCitacao("silva2019"), p("depois", 0, citar("silva2019")), lista], { "Títulos › nível 3 › texto depois": "na mesma linha" });
    expect(corrido[0]).toMatch(/^SILVA, ref\. 2/);
    expect(corrido[1]).toMatch(/^SILVA, João/);
  });

  it("as notas de rodapé e as de fim vão com elas, e nenhuma se perde", async () => {
    const corpo = [h("Um"), p("a", 1, nota("N1")), tab("t1", 2, {}, ["NT"]), p("b", 1, nota("N2")), lista];
    for (const lugar of ["no pé da página", "no fim de cada capítulo", "no fim do trabalho"]) {
      const { doc, modelo, csl } = trabalhoCom(corpo, { ...NO_FIM, "Nota de rodapé › lugar das notas": lugar });
      const arquivos = unzipSync(await documentoParaWordComLista(doc, modelo, { csl }));
      const notas = strFromU8(arquivos[lugar === "no pé da página" ? "word/footnotes.xml" : "word/endnotes.xml"]);
      for (const n of ["N1", "NT", "N2"]) expect(notas, `${lugar} ${n}`).toContain(n);
      const xml = strFromU8(arquivos["word/document.xml"]);
      expect(xml.match(/<w:(?:foot|end)noteReference /g), lugar).toHaveLength(3);
      // O título das notas de fim aparece onde elas saem: as do texto e, no fim, as da tabela.
      expect(paragrafos(xml).filter((x) => /^notas$/i.test(texto(x))).length, lugar).toBe(lugar === "no pé da página" ? 0 : 2);
    }
  });
});

describe("a legenda corrida no Word (item 57)", () => {
  const NA_LINHA = { "Ilustrações › Fonte e nota › lugar da nota": "na linha do título", "Ilustrações › Identificação › separador": "barra" };
  const comNota = { nota: [{ texto: "A explicação segue." }] };

  it("a nota continua a linha do título, depois do separador de estilo, e a legenda fica sem ela", async () => {
    for (const b of [fig("x", comNota), tab("x", 2, comNota)]) {
      const { documento, estilos } = await montar([b], NA_LINHA);
      const [daLegenda] = legendas(documento);
      expect(texto(daLegenda)).toMatch(/^(Figura|Tabela) 1 \| (Desenho|Dados)x$/);
      expect(daLegenda).toMatch(/<w:pPr>[^]*<w:vanish\/>[^]*<w:specVanish\/>[^]*<\/w:pPr>/);
      const ps = paragrafos(documento);
      const seguinte = ps[ps.indexOf(daLegenda) + 1];
      expect(texto(seguinte)).toBe(". A explicação segue.");
      expect(seguinte).toContain(`<w:pStyle w:val="NotaNaLinhaDoTitulo"/>`);
      expect(estilos).toContain(`w:styleId="NotaNaLinhaDoTitulo"`);
      expect(texto(documento)).toContain("Fonte: ");
      expect(texto(documento).match(/A explicação segue/g)).toHaveLength(1);
    }
  });

  it("o espaço que sobrou no fim do título não separa o ponto dele", async () => {
    const { documento } = await montar([fig("x", { ...comNota, titulo: [{ texto: "Visão geral " }] })], NA_LINHA);
    expect(paragrafos(documento).map(texto).join("")).toContain("Visão geral. A explicação segue.");
  });

  it("na APA, com o rótulo “nenhum”, a nota começa no texto dela, embaixo ou na linha do título", async () => {
    const SEM = { "Ilustrações › Fonte e nota › rótulo da nota": "nenhum" };
    const de = async (a: Record<string, string>) => paragrafos((await montar([fig("x", comNota)], a, "apa.txt")).documento).map(texto).filter(Boolean);
    expect(await de(SEM)).toEqual(expect.arrayContaining(["Figura 1Desenhox", "A explicação segue. Autoriax"]));
    expect(await de({ ...SEM, ...NA_LINHA })).toEqual(expect.arrayContaining(["Figura 1Desenhox", ". A explicação segue. Autoriax"]));
  });
});

describe("o número em romanos no Word (item 58)", () => {
  it("o campo pede a forma, e “Atualizar campos” não traz o arábico de volta; por capítulo, só o número da tabela muda", async () => {
    const corpo = [h("Um"), p("ver", 0, ref("t2")), tab("t1", 2), tab("t2", 2), fig("f1")];
    const ROMANOS = { "Ilustrações › Tabela › forma do número": "romanos" };
    expect(campos((await montar(corpo, ROMANOS)).documento)).toEqual(["Tabela I: SEQ Tabela \\* ROMAN", "Tabela II: SEQ Tabela \\* ROMAN", "Figura 1: SEQ Figura \\* ARABIC"]);
    const { documento } = await montar(corpo, { ...ROMANOS, "Ilustrações › numeração": "por capítulo" });
    expect(campos(documento)[1]).toBe("Tabela 1.II: STYLEREF 1 \\s SEQ Tabela \\* ROMAN \\s 1");
    expect(documento).toMatch(/ REF _apud_ilustracao_2 \\h[^]{0,200}Tabela 1\.II|REF _apud_ilustracao_2 \\h"[^]{0,200}Tabela 1\.II/);
    expect(campos((await montar(corpo, { "Ilustrações › Figura › forma do número": "letras" })).documento)[2]).toBe("Figura A: SEQ Figura \\* ALPHABETIC");
  });
});
