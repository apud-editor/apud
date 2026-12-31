// A Abertura no Word (6b-1b), conferida pelo sentido, no XML do .docx: as
// folhas em faixas e a logo, as afiliações (no sobrescrito e na nota com a
// marca própria), a ficha, a dedicatória e a epígrafe na posição, a banca, os
// resumos, a errata e as listas de siglas. O lugar na página (o espaço que
// sobra, a pendência 18, a página em branco) é do paginador (pagina.test.ts).

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { comPdfsDeVerdade, pedidoDoCaso } from "../../scripts/word-lib";
import { comOsPdfsDesenhados } from "../exportar/pdfs-desenhados";
import { desenhistaDoNode } from "../pdf/desenho-no-node";
import { aberturaDe, comAbertura, pecasDe } from "../documento/lista";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaWordComLista } from "./com-lista";
import { comAsChamadasProprias, comAsMarcasNasNotas, idsDasNotasDasAfiliacoes } from "./pos";

async function partes(doc: Documento, modelo: ModeloResolvido, csl?: string) {
  const arquivos = unzipSync(await documentoParaWordComLista(doc, modelo, { csl }));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : "");
  return { documento: ler("word/document.xml"), rodape: ler("word/footnotes.xml"), arquivos };
}

const doCaso = (nome: string) => {
  const { doc, modelo, opcoes } = pedidoDoCaso(nome);
  return partes(doc, modelo, opcoes.csl);
};

/** As seções do document.xml: o XML do corpo de cada uma e o fim dela (o w:sectPr). */
function secoes(xml: string) {
  const corpo = xml.slice(xml.indexOf("<w:body>") + 8);
  const pedacos: { corpo: string; sectPr: string }[] = [];
  let resto = corpo;
  for (;;) {
    const fim = resto.indexOf("</w:sectPr>");
    if (fim < 0) break;
    const ate = resto.indexOf("</w:p>", fim);
    const corte = ate < 0 ? resto.length : ate + 6;
    const pedaco = resto.slice(0, corte);
    pedacos.push({ corpo: pedaco, sectPr: pedaco.match(/<w:sectPr>[\s\S]*<\/w:sectPr>/)?.[0] ?? "" });
    resto = resto.slice(corte);
  }
  return pedacos;
}

/** O texto de um pedaço de XML. */
const texto = (xml: string) => [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");

/** O documento de prova num modelo com ajustes. */
function daProva(arquivo: string, ajustes: Record<string, string> = {}, mudar?: (d: Documento) => Documento) {
  const n = carregarNorma(arquivo, ajustes);
  const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
  return partes(mudar ? mudar(doc) : doc, n.modelo, n.csl);
}

describe("as folhas em faixas", () => {
  it("a capa: cada trecho num parágrafo centralizado, as linhas com quebra, o Pé por último; a logo em linha, na largura do modelo", async () => {
    const { documento } = await doCaso("capa-com-logo-abnt");
    const capa = secoes(documento)[0].corpo;
    expect(capa).toContain("<wp:inline");
    expect(capa).not.toContain("<wp:anchor");
    // 2,5 cm de largura (900 000 EMU, em pixels inteiros), a altura pela proporção da imagem.
    const cx = Number(capa.match(/<wp:extent cx="(\d+)" cy="\d+"\/>/)![1]);
    expect(Math.abs(cx - 900000)).toBeLessThan(10000);
    expect(texto(capa)).toMatch(/UNIVERSIDADE DO VALE DO ITAJAÍ.*Itajaí2026$/);
    expect(capa).toContain('<w:jc w:val="center"/>');
    expect(capa).toContain("<w:br/>");
  });

  it("o espaço que sobra: o primeiro parágrafo de cada grupo de baixo ganha o espaço antes (a medição)", async () => {
    const { documento } = await doCaso("prova-abnt");
    const capa = secoes(documento)[0].corpo;
    const antes = [...capa.matchAll(/<w:spacing w:before="(\d+)"/g)].map((m) => Number(m[1]));
    // Três grupos depois do primeiro (os autores, o título, o Pé), cada um afastado por uma parte do espaço que sobra.
    expect(antes.filter((x) => x > 1000).length).toBeGreaterThanOrEqual(3);
  });

  it("a folha de aprovação: a banca com o espaço para a assinatura num parágrafo à parte e a linha como a borda de cima do nome", async () => {
    const { documento } = await doCaso("folha-de-aprovacao-abnt");
    const aprovacao = secoes(documento).find((s) => texto(s.corpo).includes("Banca examinadora"))!.corpo;
    const nomes = [...aprovacao.matchAll(/<w:p>((?:(?!<\/w:p>)[\s\S])*<w:pBdr><w:top[^>]*\/><\/w:pBdr>(?:(?!<\/w:p>)[\s\S])*)<\/w:p>/g)];
    expect(nomes).toHaveLength(3);
    // O Word junta as bordas de parágrafos iguais seguidos: entre dois membros, o parágrafo vazio do espaço (1 pt, exato).
    expect(aprovacao.match(/<w:spacing w:after="0" w:before="\d+" w:line="20" w:lineRule="exact"\/>/g)).toHaveLength(3);
    expect(texto(nomes[0][1])).toContain("Profa. Dra. Marta Ribeiro");
  });

  it("a folha de aprovação da Univali: a frase da faculdade, a área de concentração, a cidade antes da data e o subtítulo na linha de baixo", async () => {
    const { documento } = await doCaso("folha-de-aprovacao-univali-abnt");
    const aprovacao = texto(secoes(documento).find((s) => texto(s.corpo).includes("Banca examinadora"))!.corpo);
    expect(aprovacao).toContain("Este Trabalho foi julgado adequado");
    expect(aprovacao).toContain("Área de concentração");
    expect(aprovacao).toContain("Itajaí, 10 de dezembro de 2026");
  });
});

describe("as afiliações", () => {
  it("na lista com números (APA): as marcas em sobrescrito depois dos nomes", async () => {
    const { documento, rodape } = await doCaso("afiliacoes-apa-profissional");
    const titulo = secoes(documento)[0].corpo;
    expect(titulo).toMatch(/<w:vertAlign w:val="superscript"\/>\s*<\/w:rPr>\s*<w:t[^>]*>1,2<\/w:t>|<w:vertAlign w:val="superscript"\/><\/w:rPr><w:t xml:space="preserve">1,2<\/w:t>/);
    expect(titulo).not.toContain("footnoteReference");
    expect(rodape).not.toContain("Curso de Psicologia");
  });

  it("na nota de rodapé (ABNT): a nota do Word com a marca própria, a chamada repetida por NOTEREF, e as notas do texto começando em 1", async () => {
    const { documento, rodape } = await doCaso("afiliacoes-em-nota-abnt");
    // As duas chamadas novas, com a marca escrita depois da referência; a de Carlos Eduardo Lima repete a primeira.
    expect(documento.match(/<w:footnoteReference w:customMarkFollows="1" w:id="(\d+)"\/><w:t xml:space="preserve">([^<]*)<\/w:t>/g)).toEqual([
      '<w:footnoteReference w:customMarkFollows="1" w:id="1"/><w:t xml:space="preserve">*</w:t>',
      '<w:footnoteReference w:customMarkFollows="1" w:id="2"/><w:t xml:space="preserve">†</w:t>',
    ]);
    // R0d-1 (84): a chamada repetida é um campo completo, para o sobrescrito sobreviver à atualização (F9): com
    // \* CHARFORMAT, o Word dá ao resultado a forma do primeiro caractere da instrução, que está em sobrescrito.
    // R27j: o espaço no fim da instrução; sem ele, o Word em português põe um erro no lugar da marca.
    const campo = documento.match(/<w:r>(?:(?!<w:r>)[\s\S])*?<w:fldChar w:fldCharType="begin"\/>[\s\S]*?<w:fldChar w:fldCharType="end"\/><\/w:r>/g)!
      .find((c) => c.includes("NOTEREF _apud_afiliacao_"))!;
    expect(campo).toMatch(/<w:vertAlign w:val="superscript"\/><\/w:rPr><w:instrText xml:space="preserve"> NOTEREF _apud_afiliacao_\w+_1 \\f \\h \\\* CHARFORMAT <\/w:instrText>/);
    expect(campo).toMatch(/<w:fldChar w:fldCharType="separate"\/>[\s\S]*?<w:vertAlign w:val="superscript"\/><\/w:rPr><w:t xml:space="preserve">\*<\/w:t>[\s\S]*?<w:fldChar w:fldCharType="end"\/>/);
    expect(documento).not.toContain('<w:fldSimple w:instr="NOTEREF _apud_afiliacao_');
    // Dentro da nota, a marca no lugar do número automático; a nota do texto segue com o número do Word.
    const nota = (id: string) => rodape.match(new RegExp(`<w:footnote w:id="${id}">([\\s\\S]*?)</w:footnote>`))![1];
    expect(nota("1")).not.toContain("<w:footnoteRef/>");
    expect(texto(nota("1"))).toBe("*Curso de Psicologia, Universidade do Vale do Itajaí");
    expect(texto(nota("2"))).toMatch(/^†Departamento de Psicologia/);
    expect(nota("3")).toContain("<w:footnoteRef/>");
    // A nota do texto não tem marca própria: o Word a numera, e as de marca própria não contam (começa em 1).
    expect(documento).toMatch(/<w:footnoteReference w:id="3"\/>/);
  });

  it("sem identificação, as afiliações não saem", async () => {
    const { documento, rodape } = await doCaso("artigo-apa-sem-identificacao");
    expect(documento).not.toContain("_apud_afiliacao_");
    expect(rodape).not.toContain("Universidade do Vale do Itajaí");
  });

  it("a marca própria no pós: só as chamadas das afiliações, pela ordem, e a nota do texto fica como estava", () => {
    const chamada = (n: string, id: string) =>
      `<w:bookmarkStart w:name="_apud_afiliacao_capa_${n}" w:id="9"/><w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteReference w:id="${id}"/></w:r>`;
    const xml = `${chamada("1", "1")}<w:r><w:footnoteReference w:id="2"/></w:r>${chamada("2", "3")}`;
    const ids = idsDasNotasDasAfiliacoes(xml, 2);
    expect(ids).toEqual(["1", "3"]);
    const novo = comAsChamadasProprias(xml, ids, ["*", "&"]);
    expect(novo).toContain('<w:footnoteReference w:customMarkFollows="1" w:id="1"/><w:t xml:space="preserve">*</w:t>');
    expect(novo).toContain('<w:footnoteReference w:id="2"/>');
    expect(novo).toContain('<w:footnoteReference w:customMarkFollows="1" w:id="3"/><w:t xml:space="preserve">&amp;</w:t>');
    const notas = `<w:footnote w:id="1"><w:p><w:r><w:footnoteRef/></w:r></w:p></w:footnote><w:footnote w:id="2"><w:p><w:r><w:footnoteRef/></w:r></w:p></w:footnote>`;
    expect(comAsMarcasNasNotas(notas, ["1"], ["*"])).toBe(
      `<w:footnote w:id="1"><w:p><w:r><w:t xml:space="preserve">*</w:t></w:r></w:p></w:footnote><w:footnote w:id="2"><w:p><w:r><w:footnoteRef/></w:r></w:p></w:footnote>`,
    );
  });
});

describe("a ficha catalográfica", () => {
  it("numa página A4 inteira: uma imagem presa à página, atrás do texto, inteira no papel e centralizada", async () => {
    const { documento } = await doCaso("ficha-pagina-inteira-abnt");
    const ficha = secoes(documento).find((s) => s.corpo.includes("Ficha catalográfica"))!.corpo;
    expect(ficha).toContain('behindDoc="1"');
    expect(ficha).toMatch(/<wp:positionH relativeFrom="page"><wp:posOffset>\d+<\/wp:posOffset>/);
    expect(ficha).toMatch(/<wp:positionV relativeFrom="page"><wp:posOffset>\d+<\/wp:posOffset>/);
    // Do tamanho do papel no lado que manda (21 cm = 7 560 000 EMU, ou 29,7 cm = 10 692 000 EMU).
    const [, cx, cy] = ficha.match(/<wp:extent cx="(\d+)" cy="(\d+)"\/>/)!.map(Number);
    expect(Math.abs(cx - 7560000) < 20000 || Math.abs(cy - 10692000) < 20000).toBe(true);
  });

  it("menor que a página: em linha, centralizada, e a seção alinhada embaixo (no pé da página, ABNT)", async () => {
    const n = carregarNorma("abnt.txt", {});
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const { doc: comFicha } = pedidoDoCaso("ficha-pagina-inteira-abnt");
    const ficha = comFicha.imagens.find((i) => pecasDe(comFicha).some((b) => b.tipo === "fichaCatalografica" && b.imagem === i.id))!;
    const menor = { ...ficha, id: "ficha-menor", largura: 1200, altura: 800 };
    const comMenor: Documento = {
      ...comAbertura(doc, aberturaDe(comFicha).map((b) => (b.tipo === "fichaCatalografica" ? { ...b, imagem: menor.id } : b))),
      imagens: [...doc.imagens, menor],
    };
    const { documento: xml } = await partes(comMenor, n.modelo, n.csl);
    const secao = secoes(xml).find((s) => s.corpo.includes("Ficha catalográfica"))!;
    expect(secao.corpo).toContain("<wp:inline");
    expect(secao.sectPr).toContain('<w:vAlign w:val="bottom"/>');
  });
});

describe("as folhas prontas (3n-1b, ideia 2)", () => {
  it("a capa pronta numa imagem: na página inteira, como a ficha; num PDF (6b-1c), desenhada numa imagem, do mesmo jeito", async () => {
    const n = carregarNorma("abnt.txt", {});
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const { doc: comFicha } = pedidoDoCaso("ficha-pagina-inteira-abnt");
    const ficha = comFicha.imagens.find((i) => pecasDe(comFicha).some((b) => b.tipo === "fichaCatalografica" && b.imagem === i.id))!;
    const comCapa = (imagem: typeof ficha): Documento => ({
      ...comAbertura(doc, aberturaDe(doc).map((b) => (b.tipo === "capa" ? { ...b, pdf: imagem.id } : b))),
      imagens: [...doc.imagens, imagem],
    });
    const capa = async (d: Documento) => secoes((await partes(d, n.modelo, n.csl)).documento)[0].corpo;
    const naImagem = await capa(comCapa(ficha));
    expect(naImagem).toContain('behindDoc="1"');
    expect(texto(naImagem)).toBe("");
    // Um PDF de verdade: a primeira página desenhada (como no worker do Word); um que não abre fica em branco.
    const emPdf = comPdfsDeVerdade({ doc: comCapa({ ...ficha, id: "capa-em-pdf", formato: "pdf" }), modelo: n.modelo, opcoes: {} });
    const desenhado = await comOsPdfsDesenhados(emPdf.doc, n.modelo, desenhistaDoNode);
    const capaDesenhada = await capa(desenhado.doc);
    expect(capaDesenhada).toContain('behindDoc="1"');
    expect(capaDesenhada).toContain('<wp:extent cx="7553325" cy="10687050"/>');
    expect(texto(capaDesenhada)).toBe("");
    const quebrado = await comOsPdfsDesenhados(comCapa({ ...ficha, id: "capa-quebrada", formato: "pdf", dados: "JVBERi0xLjcK", nome: "capa-quebrada.pdf" }), n.modelo, desenhistaDoNode);
    expect(quebrado.naoDesenhadas).toEqual(["capa-quebrada.pdf"]);
    expect(await capa(quebrado.doc)).not.toContain("<w:drawing>");
  });
});

describe("a dedicatória e a epígrafe", () => {
  it("ABNT: no pé da página, recuadas do meio para a direita", async () => {
    const { documento } = await doCaso("prova-abnt");
    const dedicatoria = secoes(documento).find((s) => texto(s.corpo).startsWith("Às equipes"))!;
    expect(dedicatoria.sectPr).toContain('<w:vAlign w:val="bottom"/>');
    expect(dedicatoria.corpo).toMatch(/<w:ind w:left="\d{4}" w:firstLine="0"\/>/);
    const epigrafe = secoes(documento).find((s) => texto(s.corpo).startsWith("Ninguém escapa"))!;
    expect(epigrafe.corpo).toMatch(/<w:jc w:val="right"\/>[\s\S]*Rubem Alves/);
  });

  it("a dedicatória no meio e a epígrafe em cima: o alinhamento vertical da seção, sem o recuo", async () => {
    const { documento } = await doCaso("posicao-da-dedicatoria-abnt");
    const dedicatoria = secoes(documento).find((s) => texto(s.corpo).startsWith("Às equipes"))!;
    expect(dedicatoria.sectPr).toContain('<w:vAlign w:val="center"/>');
    expect(dedicatoria.corpo).not.toMatch(/<w:ind w:left="\d{4}"/);
    const epigrafe = secoes(documento).find((s) => texto(s.corpo).startsWith("Ninguém escapa"))!;
    expect(epigrafe.sectPr).toContain('<w:vAlign w:val="top"/>');
  });
});

describe("os agradecimentos e os resumos", () => {
  it("os agradecimentos: o rótulo como título fora do sumário, em maiúsculas (ABNT)", async () => {
    const { documento } = await doCaso("prova-abnt");
    const agradecimentos = secoes(documento).find((s) => texto(s.corpo).startsWith("AGRADECIMENTOS"))!.corpo;
    expect(agradecimentos).toContain('<w:pStyle w:val="TituloForaDoSumario"/>');
  });

  it("o resumo em outro idioma: o título dele, o rótulo, o texto no idioma do resumo e as palavras-chave com o rótulo destacado", async () => {
    const { documento } = await doCaso("prova-abnt");
    const abstract = secoes(documento).find((s) => texto(s.corpo).includes("ABSTRACT"))!.corpo;
    expect(texto(abstract)).toMatch(/^Welcoming in mental health: an internship experience reportABSTRACTThis paper/);
    expect(abstract).toContain('<w:lang w:val="en');
    expect(abstract).toMatch(/<w:b\/>[\s\S]*?Keywords:/);
  });

  it("o resumo num idioma que o Apud não conhece: os rótulos escritos pela pessoa", async () => {
    const { documento } = await doCaso("resumo-em-outro-idioma-apa");
    const resumo = texto(secoes(documento).find((s) => texto(s.corpo).includes("Резюме"))!.corpo);
    expect(resumo).toMatch(/^Резюме.*Отчёт о стажировке.*Ключевые слова: психология, стажировка/);
  });
});

describe("a errata e as listas de siglas", () => {
  it("a errata: o rótulo, a referência e a tabela com o cabeçalho repetido", async () => {
    const { documento } = await doCaso("errata-abnt");
    const errata = secoes(documento).find((s) => texto(s.corpo).startsWith("ERRATA"))!.corpo;
    expect(errata).toContain("<w:tbl>");
    expect(errata).toContain("<w:tblHeader/>");
    expect(texto(errata)).toMatch(/FolhaLinhaOnde se lêLeia-se/);
    expect(errata).toContain('<w:tblLayout w:type="fixed"/>');
  });

  it("as siglas e os símbolos: uma tabela sem fios de duas colunas cada uma", async () => {
    const { documento } = await doCaso("listas-de-siglas-e-simbolos-abnt");
    const tabelas = documento.match(/<w:tbl>[\s\S]*?<\/w:tbl>/g)!;
    expect(tabelas.length).toBeGreaterThanOrEqual(2);
    for (const t of tabelas.slice(0, 2)) {
      expect(t).toContain('<w:tblLayout w:type="autofit"/>');
      expect(t).not.toMatch(/<w:top w:val="single"/);
    }
  });
});

describe("sem uma folha vazia a mais", () => {
  it("o sumário (6b-1c) numa seção só para ele, com o rótulo e o campo; nenhuma folha da Abertura vazia", async () => {
    const { documento } = await daProva("abnt.txt");
    const sumario = secoes(documento).filter((s) => s.corpo.includes(">TOC "));
    expect(sumario).toHaveLength(1);
    expect(texto(sumario[0].corpo)).toMatch(/^SUMÁRIO1Introdução/);
    const vazias = secoes(documento).filter((s) => !texto(s.corpo) && !s.corpo.includes("<w:drawing>"));
    expect(vazias).toHaveLength(0);
  });
});

describe("o título repetido no começo do texto (APA, decisão 19)", () => {
  // 6c: o PDF repetia o título do trabalho no alto do texto (typst.ts), e o Word não.
  const paragrafosDoTitulo = async (arquivo: string) => {
    const n = carregarNorma(arquivo);
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const { documento } = await partes(doc, n.modelo, n.csl);
    const titulo = doc.dados.subtitulo ? `${doc.dados.titulo}: ${doc.dados.subtitulo}` : doc.dados.titulo;
    const paragrafos = [...documento.matchAll(/<w:p(?: [^>]*)?>([\s\S]*?)<\/w:p>/g)].map((m) => m[1]);
    return { paragrafos, i: paragrafos.findIndex((p) => p.includes('<w:pStyle w:val="Heading1"/>') && texto(p) === titulo) };
  };

  it("APA: sai antes do primeiro título do texto, no estilo do título de nível 1, sem número e fora do sumário", async () => {
    const { paragrafos, i } = await paragrafosDoTitulo("apa.txt");
    expect(i).toBeGreaterThan(-1);
    expect(paragrafos[i]).toContain('<w:outlineLvl w:val="9"/>');
    expect(paragrafos[i]).toContain('<w:numId w:val="0"/>');
    // O primeiro título do texto (Introdução) vem depois dele.
    expect(texto(paragrafos.slice(i + 1).find((p) => p.includes('<w:pStyle w:val="Heading1"/>')) ?? "")).toBe("Introdução");
  });

  it("ABNT: não sai, porque a norma não pede a repetição", async () => {
    expect((await paragrafosDoTitulo("abnt.txt")).i).toBe(-1);
  });
});
