// O sumário no Word (6b-1c), conferido no XML do .docx: o campo TOC com as
// entradas e os números de página do paginador, a coluna do número como no
// PDF, os estilos "Sumário 1" a "Sumário 5", sem o ponto dos títulos que correm
// no parágrafo (APA) e sem os títulos de dentro do apêndice.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { comOSumario, comAsListas, comTituloNoApendice, pedidoDaProva, pedidoDoCaso, type Pedido } from "../../scripts/word-lib";
import { textoDe } from "../documento/lista";
import { formaResolvida } from "../forma";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoParaWordComLista } from "./com-lista";
import { comOSumarioArrumado, larguraDoNumero } from "./sumario";

async function montar(p: Pedido) {
  const arquivos = unzipSync(await documentoParaWordComLista(p.doc, p.modelo, { csl: p.opcoes.csl }));
  return { documento: strFromU8(arquivos["word/document.xml"]), estilos: strFromU8(arquivos["word/styles.xml"]), configuracoes: strFromU8(arquivos["word/settings.xml"]) };
}

/** Onde o campo do sumário começa e acaba: do parágrafo que o abre ao parágrafo só com o fim dele. */
const lugarDoSumario = (xml: string): [number, number] => {
  const i = xml.search(/<w:instrText[^>]*>TOC \\h \\o /);
  expect(i).toBeGreaterThan(0);
  const FIM = `<w:p><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>`;
  return [xml.lastIndexOf("<w:p>", i), xml.indexOf(FIM, i) + FIM.length];
};
const sumarioDe = (xml: string) => xml.slice(...lugarDoSumario(xml));
const depoisDoSumario = (xml: string) => xml.slice(lugarDoSumario(xml)[1]);

/** As entradas do sumário: o estilo, o texto (com "→" no lugar de cada tab) e o número da página. */
function entradas(sumario: string) {
  return [...sumario.matchAll(/<w:p>([\s\S]*?)<\/w:p>/g)].flatMap(([, p]) => {
    const pagina = p.match(/PAGEREF _Toc\d+ \\h<\/w:instrText><w:fldChar w:fldCharType="separate"\/><w:t xml:space="preserve">([^<]*)</)?.[1];
    if (!pagina) return [];
    const corpo = p.slice(p.indexOf("</w:pPr>"), p.lastIndexOf(`<w:fldChar w:fldCharType="begin"/>`));
    const texto = [...corpo.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>|<w:tab\/>/g)].map((m) => m[1] ?? "→").join("");
    return [{ estilo: p.match(/<w:pStyle w:val="([^"]+)"/)?.[1], texto, pagina, xml: p }];
  });
}

describe("o sumário no Word", () => {
  it("nenhum controle (w:sdt) no documento: com um em volta do sumário, o Word fecha sozinho ao gerar o PDF pela segunda vez (R27j)", async () => {
    for (const pedido of [pedidoDoCaso("prova-abnt"), comAsListas(pedidoDaProva("abnt.txt", {})), pedidoDoCaso("indice-remissivo-abnt")]) expect((await montar(pedido)).documento).not.toContain("<w:sdt>");
    // O campo continua, inteiro.
    const { documento } = await montar(pedidoDoCaso("prova-abnt"));
    expect(sumarioDe(documento)).toMatch(/^<w:p>[^]*?fldCharType="begin"[^]*fldCharType="end"\/><\/w:r><\/w:p>$/);
  });

  it("o código no meio de um título fica fora das maiúsculas da entrada: o comando em maiúsculas é outro (R27d-1)", async () => {
    const pedido = pedidoDoCaso("prova-abnt");
    const titulo = textoDe(pedido.doc).find((b) => b.tipo === "titulo")!;
    Object.assign(titulo, { trechos: [{ texto: "O comando " }, { texto: "gitPush", marcas: ["codigo"] }, { texto: " <hoje>" }] });
    const { documento } = await montar(pedido);
    const entrada = entradas(sumarioDe(documento)).find((e) => e.texto.includes("gitPush"))!;
    expect(entrada.texto).toBe("1→O comando gitPush &lt;hoje&gt;→");
    const doCodigo = [...entrada.xml.matchAll(/<w:r>(?:(?!<\/w:r>)[\s\S])*<\/w:r>/g)].map((m) => m[0]).filter((r) => r.includes(`w:val="CodigoNoTexto"`));
    expect(doCodigo).toHaveLength(1);
    expect(doCodigo[0]).toContain(">gitPush<");
    expect(doCodigo[0]).toContain(`<w:caps w:val="0"/>`);
  });

  it("o campo TOC dos níveis do modelo, já com as entradas e as páginas que o paginador calculou, sem o Word pedir para atualizar", async () => {
    const { documento, configuracoes } = await montar(pedidoDoCaso("prova-abnt"));
    const sumario = sumarioDe(documento);
    expect(sumario).toContain(`TOC \\h \\o &quot;1-5&quot; \\t &quot;Título sem número,1&quot;`);
    expect(sumario).not.toContain("w:dirty");
    expect(configuracoes).not.toContain("updateFields");
    // Com a figura e a tabela (6b-2a), 2.2 cai na página 10, como no PDF; desde a 6c, a tabela na largura do título (como no PDF) põe as Considerações finais na 11, como no PDF.
    expect(entradas(sumario).map((e) => `${e.texto} ${e.pagina}`)).toEqual([
      "1→Introdução→ 8",
      "2→Desenvolvimento→ 9",
      "2.1→O serviço de saúde mental→ 9",
      "2.1.1→Atividades realizadas→ 9",
      "2.1.1.1→Escuta inicial→ 9",
      "2.1.1.1.1→Primeiros contatos→ 9",
      "2.1.1.2→Encaminhamento→ 9",
      "2.2→O acolhimento como prática clínica→ 10",
      "3→Considerações finais→ 11",
      "→REFERÊNCIAS→ 12",
    ]);
    // Cada título tem o marcador para onde a entrada leva.
    expect(documento.match(/<w:bookmarkStart w:name="_Toc\d+"/g)).toHaveLength(10);
  });

  it("o número numa coluna, como no PDF: o título depois do número mais largo e meia letra, as linhas seguintes sob a primeira letra", async () => {
    const { documento } = await montar(pedidoDoCaso("prova-abnt"));
    // "2.1.1.1.1" em Times New Roman 12: cinco algarismos de meia letra e quatro pontos de um quarto (42 pt), mais 6 pt.
    const coluna = 48 * 20;
    for (const e of entradas(sumarioDe(documento))) {
      expect(e.xml).toContain(`<w:tab w:val="left" w:pos="${coluna}"/><w:tab w:val="right" w:pos="9071" w:leader="dot"/>`);
      expect(e.xml).toContain(`<w:ind w:left="${coluna}" w:hanging="${coluna}"/>`);
    }
  });

  it("a ligação e o número da página sem o destaque do nível", async () => {
    const { documento } = await montar(pedidoDoCaso("prova-abnt"));
    const primeira = entradas(sumarioDe(documento))[0].xml;
    expect(primeira).toMatch(/<w:r><w:rPr><w:b w:val="0"\/>[^]*?<\/w:rPr><w:tab\/><\/w:r><w:r><w:rPr><w:b w:val="0"\/>[^]*?<\/w:rPr><w:fldChar w:fldCharType="begin"\/><w:instrText xml:space="preserve">PAGEREF/);
  });

  it("os estilos “toc 1” a “toc 5” com o destaque do nível; com o destaque próprio do sumário e as entradas recuadas, o do sumário e o recuo de cada nível", async () => {
    const estilo = (xml: string, n: number) => xml.match(new RegExp(`<w:style w:type="paragraph" w:styleId="TOC${n}">[\\s\\S]*?</w:style>`))![0];
    const abnt = (await montar(pedidoDoCaso("prova-abnt"))).estilos;
    expect(estilo(abnt, 1)).toContain(`<w:name w:val="toc 1"/>`);
    expect(estilo(abnt, 1)).toContain("<w:b/>");
    expect(estilo(abnt, 1)).toContain("<w:caps/>");
    expect(estilo(abnt, 2)).toContain("<w:caps/>");
    const { documento, estilos } = await montar(pedidoDoCaso("sumario-com-destaque-e-recuo-abnt"));
    expect(estilo(estilos, 2)).not.toContain("<w:b/>");
    expect(estilo(estilos, 2)).not.toContain("<w:caps/>");
    expect(estilo(estilos, 2)).toContain(`<w:ind w:left="567" w:firstLine="0"/>`);
    // 1 cm a mais a cada nível, e a coluna do número depois.
    const recuos = entradas(sumarioDe(documento)).map((e) => e.xml.match(/<w:ind w:left="(\d+)"/)![1]);
    expect(recuos.slice(0, 6)).toEqual(["960", "960", "1527", "2094", "2661", "3228"]);
  });

  it("a ligação “nenhuma” sem pontilhado, e o sumário até o nível 2 com os números romanos medidos", async () => {
    const tcc = sumarioDe((await montar(pedidoDoCaso("tcc-abnt-faculdade"))).documento);
    expect(tcc).toContain(`<w:tab w:val="right" w:pos="9071" w:leader="none"/>`);
    expect(tcc).not.toContain(`w:leader="dot"`);
    const romanos = sumarioDe((await montar(pedidoDoCaso("titulos-romanos-e-figuras-por-capitulo-abnt"))).documento);
    expect(romanos).toContain(`\\o &quot;1-2&quot;`);
    const lista = entradas(romanos);
    expect(lista.every((e) => e.estilo === "TOC1" || e.estilo === "TOC2")).toBe(true);
    expect(lista.some((e) => e.texto.startsWith("II.1.→"))).toBe(true);
  });

  it("APA: os títulos 4 e 5, que correm no parágrafo, sem o ponto do fim; o título 4 sozinho continua com o ponto no texto", async () => {
    const { documento } = await montar(comOSumario(pedidoDaProva("apa.txt", {})));
    const lista = entradas(sumarioDe(documento));
    const escuta = lista.find((e) => e.texto.startsWith("Escuta inicial"))!;
    expect(escuta.estilo).toBe("TOC4");
    expect(escuta.texto).toBe("Escuta inicial→");
    expect(lista.find((e) => e.texto.startsWith("Primeiros contatos"))!.texto).toBe("Primeiros contatos→");
    // A APA não numera os títulos: nenhuma coluna.
    expect(sumarioDe(documento)).not.toContain(`w:hanging`);
    const corpo = depoisDoSumario(documento);
    expect(corpo).toMatch(/Escuta inicial<\/w:t>[\s\S]{0,300}<w:t xml:space="preserve">\.<\/w:t>/);
  });

  it("(pendência 19) o título com destaque “só este” sai no sumário com o destaque dele, o número e o título; a ligação e a página, sem", async () => {
    const p = pedidoDaProva("abnt.txt", {});
    const introducao = textoDe(p.doc).find((b) => b.tipo === "titulo" && b.nivel === 1);
    if (introducao?.tipo !== "titulo") throw new Error("falta o título");
    introducao.excecoes = { destaque: "itálico" };
    const lista = entradas(sumarioDe((await montar(p)).documento));
    const primeira = lista[0].xml;
    const itálico = `<w:rPr><w:b w:val="false"/><w:bCs w:val="false"/><w:i/><w:iCs/><w:caps w:val="false"/><w:u w:val="none"/></w:rPr>`;
    expect(primeira).toContain(`<w:r>${itálico}<w:t xml:space="preserve">1</w:t></w:r><w:r><w:tab/></w:r>`);
    expect(primeira).toContain(`<w:r>${itálico}<w:t xml:space="preserve">Introdução</w:t></w:r>`);
    expect(primeira).toMatch(/<w:r><w:rPr><w:b w:val="0"\/>[^]*?<\/w:rPr><w:tab\/><\/w:r><w:r><w:rPr><w:b w:val="0"\/>/);
    // Os outros títulos ficam com o destaque do nível (o estilo).
    expect(lista[1].xml).not.toContain("<w:i/>");
  });

  it("(pendência 19) no nível a que o sumário dá um destaque próprio, o “só este” do título não entra no sumário (como no PDF)", async () => {
    const p = pedidoDoCaso("sumario-com-destaque-e-recuo-abnt");
    const secao = textoDe(p.doc).find((b) => b.tipo === "titulo" && b.nivel === 2);
    if (secao?.tipo !== "titulo") throw new Error("falta o título");
    secao.excecoes = { destaque: "itálico" };
    const { documento } = await montar(p);
    const lista = entradas(sumarioDe(documento));
    const doNivel2 = lista.find((e) => e.estilo === "TOC2")!;
    expect(doNivel2.xml).not.toContain("<w:i/>");
    // No texto, o título continua com o destaque dele.
    expect(depoisDoSumario(documento)).toMatch(/<w:pStyle w:val="Heading2"\/>(?:(?!<\/w:p>)[^])*?<w:i\/>/);
  });

  it("o título de dentro de um apêndice sai no texto e não no sumário", async () => {
    const { documento } = await montar(comTituloNoApendice(pedidoDaProva("abnt.txt", {})));
    expect(entradas(sumarioDe(documento)).some((e) => e.texto.includes("Perguntas iniciais"))).toBe(false);
    expect(depoisDoSumario(documento)).toContain("Perguntas iniciais");
  });
});

describe("o arranjo do sumário (sumario.ts)", () => {
  const forma = formaResolvida(carregarNorma("abnt.txt", {}).modelo, undefined);
  const campo = `<w:r><w:fldChar w:fldCharType="begin"/><w:instrText xml:space="preserve">TOC \\o</w:instrText><w:fldChar w:fldCharType="separate"/></w:r>`;
  const entrada = (n: number, numero: string, titulo: string, comCampo = false) =>
    `<w:p><w:pPr><w:pStyle w:val="TOC1"/><w:tabs><w:tab w:val="right" w:pos="9071" w:leader="dot"/></w:tabs></w:pPr>${comCampo ? campo : ""}` +
    `<w:hyperlink w:history="1" w:anchor="_Toc${n}">${numero ? `<w:r><w:t xml:space="preserve">${numero} </w:t></w:r>` : ""}<w:r><w:t xml:space="preserve">${titulo}</w:t></w:r><w:r><w:tab/></w:r>` +
    `<w:r><w:fldChar w:fldCharType="begin"/><w:instrText xml:space="preserve">PAGEREF _Toc${n} \\h</w:instrText><w:fldChar w:fldCharType="separate"/><w:t xml:space="preserve">5</w:t><w:fldChar w:fldCharType="end"/></w:r></w:hyperlink></w:p>`;
  const documento = (...corpo: string[]) =>
    `<w:body><w:sdt><w:sdtPr><w:docPartObj><w:docPartGallery w:val="Table of Contents"/></w:docPartObj></w:sdtPr><w:sdtContent>${corpo.join("")}<w:p><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:sdtContent></w:sdt>` +
    `<w:p><w:pPr><w:pStyle w:val="Heading2"/><w:outlineLvl w:val="9"/></w:pPr><w:bookmarkStart w:name="_Toc1" w:id="1"/><w:r><w:t>Dentro do apêndice</w:t></w:r><w:bookmarkEnd w:id="1"/></w:p></w:body>`;

  it("sem sumário, o documento volta igual", () => {
    const xml = "<w:body><w:p><w:r><w:t>Texto</w:t></w:r></w:p></w:body>";
    expect(comOSumarioArrumado(xml, forma)).toBe(xml);
  });

  it("a primeira entrada fora do sumário leva o começo do campo para a seguinte", () => {
    const xml = comOSumarioArrumado(documento(entrada(1, "A.1", "Dentro do apêndice", true), entrada(2, "1", "Introdução")), forma);
    expect(xml).not.toContain("w:anchor=\"_Toc1\"");
    expect(xml).toContain(`</w:pPr>${campo}<w:hyperlink w:history="1" w:anchor="_Toc2">`);
    expect(xml.match(/fldCharType="begin"\/><w:instrText xml:space="preserve">TOC/g)).toHaveLength(1);
  });

  it("sem nenhuma entrada que fique, o campo abre e fecha no último parágrafo", () => {
    const xml = comOSumarioArrumado(documento(entrada(1, "A.1", "Dentro do apêndice", true)), forma);
    expect(xml).toContain(`<w:body><w:p>${campo}<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p><w:p>`);
  });

  it("a largura do número: os algarismos, os pontos e as letras dos romanos, na fonte com serifa ou sem", () => {
    expect(larguraDoNumero("2.1.1", "Times New Roman", 12)).toBeCloseTo(24);
    expect(larguraDoNumero("2.1.1", "Arial", 12)).toBeCloseTo((3 * 0.556 + 2 * 0.278) * 12);
    expect(larguraDoNumero("IV", "Times New Roman", 10)).toBeCloseTo((0.389 + 0.722) * 10);
    // Na Latin Modern, o negrito é mais largo, e o título de nível 3 da ABNT é em negrito (R22).
    expect(larguraDoNumero("10.10.10", "Latin Modern", 12)).toBeCloseTo((6 * 0.575 + 2 * 0.319) * 12);
  });
});
