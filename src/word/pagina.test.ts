// A página no Word (6b-1a), conferida pelo sentido: as seções (a Abertura com
// as folhas vazias, o texto), a numeração das páginas pelo paginador da `docx`
// (o mesmo que acertou o Word na prova), o frente e verso, o cabeçalho com o
// título curto e o título da seção, a numeração das linhas, a imagem de fundo
// e as duas colunas.

import { strFromU8, unzipSync } from "fflate";
import { layoutDocument } from "docx/layout";
import { describe, expect, it } from "vitest";
import {
  carregarNorma,
  comoNaNorma,
  documentoDeProva,
  modeloComImagemDeFundo,
  normaDoModeloDaPessoa,
} from "../../scripts/prova-lib";
import { comOFundoEmPdf, pedidoDoApud, pedidoDoCaso } from "../../scripts/word-lib";
import { comOsPdfsDesenhados } from "../exportar/pdfs-desenhados";
import { desenhistaDoNode } from "../pdf/desenho-no-node";
import { aberturaDe, comAbertura, comTexto, ehFimDaAbertura, textoDe } from "../documento/lista";
import type { Bloco, BlocoNaAbertura, Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import {
  documentoDoWordComLista,
  documentoParaWordComLista,
} from "./com-lista";
import { comAsMargensEspelhadas, comNotasDeFimAdiante } from "./pos";

interface Pedido {
  doc: Documento;
  modelo: ModeloResolvido;
  csl?: string;
}

const doCaso = (nome: string): Pedido => {
  const { doc, modelo, opcoes } = pedidoDoCaso(nome);
  return { doc, modelo, csl: opcoes.csl };
};

/** O documento de prova num modelo com ajustes. */
const daProva = (
  arquivo: string,
  ajustes: Record<string, string>,
  mudar?: (d: Documento) => Documento,
): Pedido => {
  const n = carregarNorma(arquivo, ajustes);
  const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
  return { doc: mudar ? mudar(doc) : doc, modelo: n.modelo, csl: n.csl };
};

/** As partes do .docx. */
async function partes(p: Pedido) {
  const arquivos = unzipSync(
    await documentoParaWordComLista(p.doc, p.modelo, { csl: p.csl }),
  );
  const ler = (nome: string) =>
    arquivos[nome] ? strFromU8(arquivos[nome]) : "";
  const cabecalhos = Object.keys(arquivos)
    .filter((n) => /^word\/header\d+\.xml$/.test(n))
    .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))
    .map(ler);
  return {
    documento: ler("word/document.xml"),
    configuracoes: ler("word/settings.xml"),
    cabecalhos,
    rels: ler("word/_rels/document.xml.rels"),
    arquivos,
  };
}

/** As seções do document.xml, na ordem: a quebra, a numeração, os cabeçalhos e o resto. */
function secoes(documento: string) {
  return [...documento.matchAll(/<w:sectPr>([\s\S]*?)<\/w:sectPr>/g)].map(
    ([, s]) => ({
      tipo: s.match(/<w:type w:val="(\w+)"\/>/)?.[1],
      formato: s.match(/<w:pgNumType[^>]*w:fmt="(\w+)"/)?.[1],
      inicio: s.match(/<w:pgNumType[^>]*w:start="(\d+)"/)?.[1],
      cabecalhos: [
        ...s.matchAll(/<w:headerReference w:type="(\w+)" r:id="(\w+)"\/>/g),
      ].map((m) => m[1]),
      xml: s,
    }),
  );
}

/** Os números das páginas que o paginador estima, com a seção de cada uma. */
function paginas(p: Pedido) {
  const layout = layoutDocument(
    documentoDoWordComLista(p.doc, p.modelo, { csl: p.csl }),
    { guess: true },
  );
  return layout.pages.map((x) => ({
    secao: x.section,
    numero: x.pageNumber,
    cabecalho: x.header,
    texto: textoDaPagina(x),
  }));
}

/** O texto do corpo de uma página (o começo das linhas). */
function textoDaPagina(p: { body: readonly unknown[] }): string {
  return (
    JSON.stringify(p.body)
      .match(/"text":"([^"]*)"/g)
      ?.map((m) => m.slice(8, -1))
      .join("") ?? ""
  );
}

/** O texto de um cabeçalho: os textos e os campos. */
const lerCabecalho = (xml: string) => ({
  texto: [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
    .map((m) => m[1])
    .join(""),
  numero: xml.includes("PAGE"),
  campo: xml.match(/<w:instrText[^>]*> (STYLEREF [^<]*) <\/w:instrText>/)?.[1],
  fundo: xml.includes("<wp:anchor"),
  alinhamento: xml.match(/<w:jc w:val="(\w+)"\/>/)?.[1],
});

describe("as seções e a numeração das páginas", () => {
  it("ABNT só de frente: uma seção por folha da Abertura (vazia), sem número; o texto continua a contagem desde a folha de rosto", async () => {
    const p = doCaso("prova-abnt");
    const { documento, cabecalhos } = await partes(p);
    const s = secoes(documento);
    const folhas = s.length - 1;
    // A capa, depois a folha de rosto com a contagem em 1 (a capa não conta, NBR 14724).
    expect(s[0].tipo).toBeUndefined();
    expect(s[1]).toMatchObject({ tipo: "nextPage", inicio: "1" });
    // O texto na página seguinte, continuando a contagem, com o número à direita.
    expect(s[folhas]).toMatchObject({
      tipo: "nextPage",
      formato: "decimal",
      inicio: undefined,
    });
    expect(s[0].cabecalhos).toEqual(["default"]);
    expect(lerCabecalho(cabecalhos[0])).toMatchObject({
      numero: false,
      texto: "",
    });
    expect(lerCabecalho(cabecalhos[1])).toMatchObject({
      numero: true,
      alinhamento: "right",
    });
    // As seções do meio da Abertura usam o cabeçalho da de cima (sem número), o texto escreve o dele.
    expect(s.slice(1, folhas).every((x) => !x.cabecalhos.length)).toBe(true);
    expect(s[folhas].cabecalhos).toEqual(["default"]);
    // O paginador: a capa é a 1 (não aparece), a folha de rosto volta à 1 e o texto começa no número da folha dele.
    const pp = paginas(p);
    expect(pp[0].numero).toBe("1");
    expect(pp[1].numero).toBe("1");
    const primeira = pp.findIndex((x) => x.secao === folhas);
    expect(pp[primeira].numero).toBe(String(folhas));
  });

  it("a numeração em partes: romanos minúsculos antes do texto (o número aparecendo desde a folha de rosto) e o texto recomeçando em 1", async () => {
    const p = doCaso("numeracao-em-partes-abnt");
    const { documento, cabecalhos } = await partes(p);
    const s = secoes(documento);
    const texto = s.length - 1;
    expect(s.slice(0, texto).every((x) => x.formato === "lowerRoman")).toBe(
      true,
    );
    expect(s[texto]).toMatchObject({ formato: "decimal", inicio: "1" });
    // A capa sem número; a folha de rosto em diante, com ele.
    expect(lerCabecalho(cabecalhos[0]).numero).toBe(false);
    expect(lerCabecalho(cabecalhos[1]).numero).toBe(true);
    const pp = paginas(p);
    // A ficha (a terceira página) não conta, como no PDF: a dedicatória repete o número dela.
    expect(pp.filter((x) => x.secao < texto).map((x) => x.numero)).toEqual([
      "i",
      "i",
      "ii",
      "ii",
      "iii",
      "iv",
      "v",
      "vi",
      "vii",
      "viii",
      "ix",
      "x",
    ]);
    expect(lerCabecalho(cabecalhos[2]).numero).toBe(false);
    expect(s[3]).toMatchObject({ inicio: "2", cabecalhos: ["default"] });
    expect(
      pp
        .filter((x) => x.secao === texto)
        .map((x) => x.numero)
        .slice(0, 3),
    ).toEqual(["1", "2", "3"]);
  });

  it("APA: a capa (página de título) conta e mostra o número, com o título curto no modo profissional", async () => {
    const p = doCaso("apa-profissional");
    const { documento, cabecalhos } = await partes(p);
    const s = secoes(documento);
    expect(s[0].inicio).toBeUndefined();
    expect(lerCabecalho(cabecalhos[0])).toMatchObject({
      numero: true,
      texto: "Acolhimento em saúde mental",
    });
    // O título curto à esquerda e o número à direita, por uma tabulação na largura do texto (A4 com 2,54 cm: 15,92 cm).
    expect(cabecalhos[0]).toContain('<w:tab w:val="right" w:pos="9026"/>');
    expect(paginas(p)[0].numero).toBe("1");
  });

  it("MLA: o sobrenome antes do número", async () => {
    const { cabecalhos } = await partes(doCaso("marcas-do-mla-apa"));
    expect(lerCabecalho(cabecalhos.at(-1)!)).toMatchObject({
      texto: "Souza ",
      numero: true,
      alinhamento: "right",
    });
  });

  it("sem Abertura: uma seção só, a contagem desde a página 1", async () => {
    const p = daProva("abnt.txt", {}, (d) => comAbertura(d, aberturaDe(d).filter(ehFimDaAbertura)));
    const s = secoes((await partes(p)).documento);
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({
      tipo: undefined,
      inicio: undefined,
      formato: "decimal",
    });
    expect(paginas(p)[0].numero).toBe("1");
  });
});

describe("o frente e verso", () => {
  it("as margens espelhadas, o cabeçalho par à esquerda e cada seção primária na página ímpar", async () => {
    const p = doCaso("frente-e-verso-abnt");
    const { documento, configuracoes, cabecalhos } = await partes(p);
    expect(configuracoes).toContain("<w:mirrorMargins/>");
    expect(configuracoes).toMatch(
      /<w:evenAndOddHeaders\/>|<w:evenAndOddHeaders w:val="true"\/>/,
    );
    const s = secoes(documento);
    // A ficha fica no verso da folha de rosto (página nova, e não ímpar); os outros elementos e os capítulos, na ímpar.
    expect(s[2].tipo).toBe("nextPage");
    expect(s.slice(3).every((x) => x.tipo === "oddPage")).toBe(true);
    // O cabeçalho do texto: o número à direita na frente e à esquerda no verso.
    const doTexto = s.find((x, k) => k > 0 && x.cabecalhos.length)!;
    expect(doTexto.cabecalhos).toEqual(["default", "even"]);
    const [frente, verso] = cabecalhos.slice(-2).map(lerCabecalho);
    expect(frente).toMatchObject({ numero: true, alinhamento: "right" });
    expect(verso).toMatchObject({ numero: true, alinhamento: "left" });
    // O paginador: cada seção do texto e da Abertura começa numa página ímpar (a contagem do papel).
    const pp = paginas(p);
    const comecos = s.map((_, k) => pp.findIndex((x) => x.secao === k));
    for (const k of comecos.filter((_, i) => s[i].tipo === "oddPage"))
      expect(k % 2).toBe(0);
  });

  it("as margens espelhadas entram uma vez, depois de displayBackgroundShape", () => {
    const xml =
      '<w:settings><w:displayBackgroundShape/><w:defaultTabStop w:val="708"/></w:settings>';
    expect(comAsMargensEspelhadas(xml)).toBe(
      '<w:settings><w:displayBackgroundShape/><w:mirrorMargins/><w:defaultTabStop w:val="708"/></w:settings>',
    );
    expect(comAsMargensEspelhadas(comAsMargensEspelhadas(xml))).toBe(
      comAsMargensEspelhadas(xml),
    );
  });

  it("o frente e verso com as notas de fim no fim do trabalho: as seções do texto passam as notas adiante, e o título Notas fica numa página ímpar", async () => {
    const p = daProva("abnt.txt", {
      "Página › impressão": "frente e verso",
      "Nota de rodapé › lugar das notas": "no fim do trabalho",
    });
    const { documento } = await partes(p);
    const s = secoes(documento);
    // As seções do texto antes do título "Notas" (cortadas nos capítulos, que começam na página ímpar) passam as
    // notas adiante; a do título "Notas" começa na página ímpar e as recebe todas.
    const adiante = s.map((x) => x.xml.includes("<w:noEndnote/>"));
    const ultima = adiante.lastIndexOf(true);
    expect(adiante.filter(Boolean).length).toBeGreaterThan(1);
    expect(s[ultima + 1]).toMatchObject({ tipo: "oddPage" });
    expect(adiante.slice(ultima + 1).some(Boolean)).toBe(false);
    // O título "Notas" é o último parágrafo da seção que recebe as notas.
    const paragrafos = [...documento.matchAll(/<w:p>([\s\S]*?)<\/w:p>/g)].map(
      (m) => m[1],
    );
    // O último: o primeiro "Notas" é a entrada do sumário (6b-1c).
    const titulo = paragrafos.length - 1 - [...paragrafos].reverse().findIndex((x) =>
      /<w:t[^>]*>Notas<\/w:t>/.test(x),
    );
    expect(paragrafos[titulo]).toContain("<w:sectPr>");
    expect(paragrafos[titulo]).not.toContain("<w:noEndnote/>");
  });

  it("o noEndnote entra nas seções pedidas, antes do docGrid", () => {
    const xml =
      "<w:body><w:p><w:pPr><w:sectPr><w:pgSz/><w:docGrid/></w:sectPr></w:pPr></w:p><w:sectPr><w:pgSz/><w:docGrid/></w:sectPr></w:body>";
    expect(comNotasDeFimAdiante(xml, [0])).toBe(
      "<w:body><w:p><w:pPr><w:sectPr><w:pgSz/><w:noEndnote/><w:docGrid/></w:sectPr></w:pPr></w:p><w:sectPr><w:pgSz/><w:docGrid/></w:sectPr></w:body>",
    );
  });
});

describe("o cabeçalho com o título da seção", () => {
  it("APA: o campo STYLEREF do Título 1 depois do título curto; antes do primeiro capítulo, só o título curto; nas referências, o título delas", async () => {
    const base = doCaso("titulo-da-secao-no-cabecalho-apa");
    // Um parágrafo antes do primeiro capítulo (depois do título do trabalho, que não é um), para ver o cabeçalho sem o campo.
    const [doTrabalho, ...resto] = textoDe(base.doc);
    expect(doTrabalho).toMatchObject({ tipo: "titulo", doTrabalho: true });
    const doc: Documento = comTexto(base.doc, [
      doTrabalho,
      {
        tipo: "paragrafo",
        trechos: [{ texto: "Um parágrafo antes do primeiro capítulo." }],
      },
      ...resto,
    ]);
    const { documento, cabecalhos } = await partes({ ...base, doc });
    const lidos = cabecalhos.map(lerCabecalho);
    const comCampo = lidos.filter((c) => c.campo);
    expect(comCampo).toHaveLength(1);
    expect(comCampo[0].campo).toBe("STYLEREF 1 \\l \\* MERGEFORMAT");
    expect(comCampo[0].texto).toBe(
      "O acolhimento em saúde mental – Introdução",
    );
    // Antes do capítulo: o título curto só (a seção do texto antes do primeiro título).
    expect(
      lidos.some(
        (c) =>
          c.texto === "O acolhimento em saúde mental" && c.numero && !c.campo,
      ),
    ).toBe(true);
    // As referências: o título delas, escrito.
    expect(
      lidos.some(
        (c) => c.texto === "O acolhimento em saúde mental – Referências",
      ),
    ).toBe(true);
    // A ordem das seções: o texto antes do capítulo, o capítulo (campo), as referências.
    // As seções do texto: antes do capítulo (só o título curto), do capítulo em diante (o campo) e as referências.
    expect(
      secoes(documento).filter((x) => x.cabecalhos.length).length,
    ).toBeGreaterThanOrEqual(4);
  });

  it("o capítulo logo abaixo do título do trabalho: a página começa numa seção que já tem o campo, como no PDF (R27h)", async () => {
    const base = doCaso("titulo-da-secao-no-cabecalho-apa");
    const [doTrabalho, ...resto] = textoDe(base.doc);
    const semOCampo = async (blocos: Bloco[]) => {
      const { cabecalhos } = await partes({ ...base, doc: comTexto(base.doc, blocos) });
      const lidos = cabecalhos.map(lerCabecalho);
      expect(lidos.filter((c) => c.campo)).toHaveLength(1);
      // As seções da Abertura também levam só o título curto: conta-se quantos cabeçalhos assim há.
      return lidos.filter((c) => c.texto === "O acolhimento em saúde mental" && !c.campo).length;
    };
    const junto = await semOCampo([doTrabalho, ...resto]);
    const vazio: Bloco = { tipo: "paragrafo", trechos: [] };
    expect(await semOCampo([doTrabalho, vazio, ...resto])).toBe(junto);
    // Com uma quebra de página no meio, a página do título não tem capítulo: só o título curto.
    expect(await semOCampo([doTrabalho, { tipo: "quebra" }, ...resto])).toBe(junto + 1);
    // O mesmo com o título do trabalho sozinho numa folha deitada.
    expect(await semOCampo([{ ...doTrabalho, deitada: true } as Bloco, ...resto])).toBeGreaterThan(junto);
  });

  it("o texto que segue a Abertura na mesma página: as páginas dela não ganham o campo, que mostraria o título do trabalho (R27h)", async () => {
    const p = daProva("apa.txt", { "Página › Cabeçalho › título curto": "sempre", "Página › Cabeçalho › título da seção": "sim", "Abertura › texto em página nova": "não" });
    const { documento } = await partes(p);
    // O texto, sem o campo, e o capítulo, que abre a seção com ele: duas quebras contínuas.
    expect(secoes(documento).filter((x) => x.xml.includes('<w:type w:val="continuous"/>'))).toHaveLength(2);
  });

  it("sem o título da seção, nenhum campo e nenhuma seção a mais", async () => {
    const { cabecalhos } = await partes(doCaso("prova-apa"));
    expect(cabecalhos.map(lerCabecalho).some((c) => c.campo)).toBe(false);
  });
});

describe("a numeração das linhas", () => {
  it("só nas seções do texto, a cada página; a Abertura sem números", async () => {
    const { documento } = await partes(doCaso("numeracao-das-linhas-abnt"));
    const s = secoes(documento);
    const comLinhas = s.map((x) => x.xml.match(/<w:lnNumType[^>]*>/)?.[0]);
    expect(comLinhas.at(-1)).toBe(
      '<w:lnNumType w:countBy="1" w:restart="newPage"/>',
    );
    expect(comLinhas.slice(0, -1).every((x) => !x)).toBe(true);
  });

  it("contínua: a contagem segue de uma seção do texto para a outra", async () => {
    const p = daProva("abnt.txt", {
      "Página › numeração das linhas": "sim",
      "Página › numeração das linhas, contagem": "contínua",
      "Nota de rodapé › numeração das notas": "recomeça a cada capítulo",
    });
    const s = secoes((await partes(p)).documento).filter((x) =>
      x.xml.includes("lnNumType"),
    );
    expect(s.length).toBeGreaterThan(1);
    expect(s.every((x) => x.xml.includes('w:restart="continuous"'))).toBe(true);
  });
});

describe("a imagem de fundo", () => {
  it("em todas as páginas: atrás do texto, no cabeçalho de todas as seções, do tamanho do papel", async () => {
    const { cabecalhos, arquivos } = await partes(
      doCaso("imagem-de-fundo-abnt"),
    );
    expect(cabecalhos.length).toBeGreaterThan(0);
    for (const c of cabecalhos) {
      expect(c).toContain('behindDoc="1"');
      expect(c).toContain("<wp:wrapNone/>");
    }
    // A imagem quadrada no A4 (21 × 29,7 cm): 21 cm de largura (794 pixels), centralizada na altura ((29,7 − 21) / 2 = 4,35 cm).
    expect(cabecalhos[0]).toContain('cx="7562850"');
    expect(cabecalhos[0]).toMatch(
      /<wp:positionV relativeFrom="page">\s*<wp:posOffset>1566000<\/wp:posOffset>/,
    );
    // A imagem de fundo uma vez só, para todas as seções; a outra é a da figura (6b-2a).
    expect(
      Object.keys(arquivos).filter((n) => n.startsWith("word/media/")),
    ).toHaveLength(2);
  });

  it("só na capa, dentro das margens, em frente e verso: só o cabeçalho da capa tem a imagem, e o do verso com as margens trocadas", async () => {
    const { cabecalhos } = await partes(
      doCaso("imagem-de-fundo-so-na-capa-abnt"),
    );
    const lidos = cabecalhos.map(lerCabecalho);
    expect(lidos.slice(0, 2).every((c) => c.fundo)).toBe(true);
    expect(lidos.slice(2).every((c) => !c.fundo)).toBe(true);
    // A largura entre as margens: 21 − 3 − 2 = 16 cm; na frente começa na margem interna (3 cm), no verso na externa (2 cm).
    expect(cabecalhos[0]).toMatch(
      /<wp:positionH relativeFrom="page">\s*<wp:posOffset>1080000<\/wp:posOffset>/,
    );
    expect(cabecalhos[1]).toMatch(
      /<wp:positionH relativeFrom="page">\s*<wp:posOffset>720000<\/wp:posOffset>/,
    );
  });

  it("só nas páginas do texto: a Abertura sem a imagem", async () => {
    const n = normaDoModeloDaPessoa(modeloComImagemDeFundo(), {
      "Página › imagem de fundo": "só as páginas do texto",
    });
    const { cabecalhos } = await partes({
      doc: comoNaNorma(documentoDeProva().documento, n.modelo),
      modelo: n.modelo,
      csl: n.csl,
    });
    const lidos = cabecalhos.map(lerCabecalho);
    expect(lidos[0].fundo).toBe(false);
    expect(lidos.at(-1)!.fundo).toBe(true);
  });

  it("uma imagem de fundo em PDF (6b-1c): desenhada numa imagem, atrás do texto, na página inteira; sem o desenho, não sai, e o resto sai", async () => {
    const p = comOFundoEmPdf(pedidoDoCaso("imagem-de-fundo-abnt"));
    const semDesenho = await partes({ doc: p.doc, modelo: p.modelo, csl: p.opcoes.csl });
    expect(semDesenho.cabecalhos.some((c) => c.includes("<wp:anchor"))).toBe(false);
    const d = await comOsPdfsDesenhados(p.doc, p.modelo, desenhistaDoNode);
    expect(d.naoDesenhadas).toEqual([]);
    const { cabecalhos } = await partes({ doc: d.doc, modelo: d.modelo, csl: p.opcoes.csl });
    expect(cabecalhos[0]).toContain('behindDoc="1"');
    // O A4 desenhado a 300 ppp (2479 × 3508 pontos): 21 cm × 29,7 cm, com o arredondamento do ponto.
    expect(cabecalhos[0]).toContain('<wp:extent cx="7553325" cy="10696575"/>');
  });
});

describe("as duas colunas", () => {
  it("o artigo: a Abertura no alto da primeira página numa coluna, e o texto em duas colunas logo abaixo, numa seção contínua", async () => {
    const p = doCaso("duas-colunas-artigo-abnt");
    const s = secoes((await partes(p)).documento);
    // 6b-2a: a figura e a tabela que ocupam as duas colunas, cada uma numa seção contínua de uma coluna.
    expect(s.map((x) => (/<w:cols[^>]*w:num="2"/.test(x.xml) ? 2 : 1))).toEqual([1, 2, 1, 2, 1, 2]);
    expect(s.slice(1).every((x) => x.tipo === "continuous")).toBe(true);
    // 0,8 cm entre as colunas (454 twips).
    expect(s[1].xml).toMatch(
      /<w:cols[^>]*w:space="454"[^>]*w:num="2"|<w:cols[^>]*w:num="2"[^>]*w:space="454"/,
    );
    // O paginador: o texto começa na primeira página, logo abaixo da Abertura (a página 2 já começa no texto, ou depois
    // dele: desde a R8f, a página de título da ABNT tem só as peças da NBR 6022, e cabe mais texto na primeira).
    const pp = paginas(p);
    expect(pp[0].numero).toBe("1");
    expect(pp[1].secao).toBeGreaterThanOrEqual(1);
    // A página em que o texto começa mostra o número, como no PDF, mesmo começando na seção da Abertura:
    // o Word mostra nela o cabeçalho da seção em que ela começa, e a do texto herda o mesmo.
    expect(pp[0].secao).toBe(0);
    const { cabecalhos } = await partes(p);
    expect(s[0].cabecalhos).toEqual(["default"]);
    expect(cabecalhos).toHaveLength(1);
    expect(lerCabecalho(cabecalhos[0])).toMatchObject({
      numero: true,
      alinhamento: "right",
    });
    expect(s.slice(1).every((x) => !x.cabecalhos.length)).toBe(true);
  });
});

describe("as seções das notas continuam (pendência 17)", () => {
  it("a numeração por capítulo em frente e verso: os capítulos na página ímpar recomeçam as notas, e as referências continuam a conta (6b-2b)", async () => {
    const p = daProva("abnt.txt", {
      "Página › impressão": "frente e verso",
      "Nota de rodapé › numeração das notas": "recomeça a cada capítulo",
    });
    const { documento } = await partes(p);
    // O conteúdo de cada seção vai até o fim do parágrafo que leva o sectPr dela.
    const conteudos = documento.split(/<w:sectPr>[\s\S]*?<\/w:sectPr>[\s\S]*?(?:<\/w:p>|$)/);
    const s = secoes(documento).map((x, k) => ({ ...x, capitulo: conteudos[k].includes('<w:pStyle w:val="Heading1"/>') }));
    // Do primeiro capítulo em diante (antes dele, na Abertura, não há notas para contar).
    const doTexto = s
      .slice(s.findIndex((x) => x.capitulo))
      .filter((x) => x.formato === "decimal" && x.xml.includes("<w:footnotePr>"));
    expect(doTexto.length).toBeGreaterThan(2);
    const capitulos = doTexto.filter((x) => x.capitulo);
    const outras = doTexto.filter((x) => !x.capitulo);
    expect(capitulos.length).toBeGreaterThan(1);
    expect(capitulos.every((x) => x.xml.includes('<w:numRestart w:val="eachSect"/>'))).toBe(true);
    // A seção das referências (na página ímpar) não é um capítulo: a conta continua, como no PDF.
    expect(outras.length).toBeGreaterThan(0);
    expect(outras.every((x) => x.xml.includes('<w:numRestart w:val="continuous"/>'))).toBe(true);
  });

  it("as notas de fim no fim de cada capítulo: o capítulo começa na página nova da seção (e não do parágrafo)", async () => {
    const { documento } = await partes(doCaso("notas-de-fim-capitulo-abnt"));
    const s = secoes(documento);
    expect(s.filter((x) => x.tipo === "nextPage").length).toBeGreaterThan(1);
    expect(documento).not.toContain("<w:pageBreakBefore/>");
  });
});

/** O cabeçalho que uma seção escreve (pelo tipo: default, first, even). */
function cabecalhoDaSecao(secao: string, tipo: string, cabecalhos: string[], rels: string): string {
  const id = secao.match(new RegExp(`<w:headerReference w:type="${tipo}" r:id="(\\w+)"/>`))?.[1];
  if (!id) return "";
  const rel = [...rels.matchAll(/<Relationship [^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${id}"`));
  const arquivo = rel?.match(/Target="header(\d+)\.xml"/)?.[1];
  return arquivo ? cabecalhos[Number(arquivo) - 1] : "";
}

// 6b-1b: a Abertura com o conteúdo, pelo paginador.
describe("a Abertura no papel (6b-1b)", () => {
  /** As linhas do corpo de uma página: o alto e o pé de cada uma, em pixels. */
  const linhas = (p: Pedido) =>
    layoutDocument(documentoDoWordComLista(p.doc, p.modelo, { csl: p.csl }), { guess: true }).pages.map((x) => ({
      secao: x.section,
      altura: x.height,
      linhas: x.body.flatMap((b) => (b.type === "paragraph" ? b.lines.map((l) => ({ texto: l.text, y: l.y, fim: l.y + l.height })) : [])),
    }));

  it("a capa e a folha de rosto: o Pé (a cidade e o ano) no fim da área do texto, sem passar para a página seguinte", () => {
    const pp = linhas(doCaso("prova-abnt"));
    // A margem de baixo da ABNT: 2 cm (75,6 px). Meia linha de folga (12 pt × 1,15 / 2 ≈ 9 px).
    const fimDaArea = pp[0].altura - 2 * (96 / 2.54);
    for (const k of [0, 1]) {
      expect(pp[k].secao).toBe(k);
      const ultima = pp[k].linhas[pp[k].linhas.length - 1];
      expect(ultima.texto).toBe("2026");
      expect(ultima.fim).toBeLessThanOrEqual(fimDaArea);
      expect(ultima.fim).toBeGreaterThan(fimDaArea - 20);
    }
    // O Meio (o título, na capa) entre o Topo e o Pé, como na grade do PDF.
    const titulo = pp[0].linhas.find((l) => l.texto.startsWith("O acolhimento"))!;
    expect(titulo.y).toBeGreaterThan(400);
    expect(titulo.y).toBeLessThan(800);
  });

  it("o artigo com a Abertura de duas páginas (pendência 18): a página 1 sem o número e a página em que o texto começa com ele, como no PDF", async () => {
    const p = doCaso("artigo-abnt-6022");
    const longo = (b: BlocoNaAbertura) =>
      b.tipo === "resumo" ? { ...b, paragrafos: [Array.from({ length: 8 }, () => b.paragrafos.flat()).flat()] } : b;
    p.doc = comAbertura(p.doc, aberturaDe(p.doc).map(longo));
    const pp = paginas(p);
    // A Abertura toma a página 1 inteira e o texto começa na 2, ainda na seção da Abertura.
    expect(pp[0].secao).toBe(0);
    expect(pp[1].secao).toBe(0);
    expect(pp[0].cabecalho).toBe("first");
    expect(pp[1].cabecalho).toBe("default");
    expect(pp[1].numero).toBe("2");
    const { documento, cabecalhos, rels } = await partes(p);
    const s = secoes(documento);
    expect(s[0].xml).toContain("<w:titlePg/>");
    expect(lerCabecalho(cabecalhoDaSecao(s[0].xml, "first", cabecalhos, rels)).numero).toBe(false);
    expect(lerCabecalho(cabecalhoDaSecao(s[0].xml, "default", cabecalhos, rels)).numero).toBe(true);
  });

  it("o artigo com a Abertura que enche a página 1 e empurra o texto para a 2 (6c): a página 1 sem o número, como no PDF", async () => {
    // O artigo da Univali: o título, os autores, o resumo e o abstract enchem a página 1; o título "1 INTRODUÇÃO" e as
    // duas primeiras linhas dele não cabem no fim dela. Sem a sonda do começo do texto, a página 1 mostrava o "1".
    const { doc, modelo, opcoes } = pedidoDoApud("univali-abnt");
    const p: Pedido = { doc, modelo, csl: opcoes.csl };
    const pp = paginas(p);
    expect(pp[0].texto).not.toContain("INTRODUÇÃO");
    expect(pp[1].texto.startsWith("1 INTRODUÇÃO")).toBe(true);
    expect(pp[0].cabecalho).toBe("first");
    expect(pp[1].numero).toBe("2");
    const { documento, cabecalhos, rels } = await partes(p);
    const s = secoes(documento);
    expect(s[0].xml).toContain("<w:titlePg/>");
    expect(lerCabecalho(cabecalhoDaSecao(s[0].xml, "first", cabecalhos, rels)).numero).toBe(false);
    // Um artigo de 27 páginas, montado e paginado duas vezes: na máquina do GitHub, passa dos 5 s de sempre.
  }, 60_000);

  it("o artigo com a Abertura de uma página: sem a primeira página diferente", async () => {
    const s = secoes((await partes(doCaso("artigo-abnt-6022"))).documento);
    expect(s[0].xml).not.toContain("<w:titlePg/>");
  });
});

describe("a página em branco no texto (6b-1b)", () => {
  it("contada sem o número, contada com o número e a que não conta: os números das páginas como no PDF", async () => {
    const p = doCaso("pagina-em-branco-abnt");
    const pp = paginas(p);
    const introducao = pp.findIndex((x) => x.texto.startsWith("1 INTRODUÇÃO"));
    // As três vazias depois do primeiro parágrafo, e o texto seguindo no número da que não conta (como no PDF: 8, 9, 10, –, 11).
    expect(pp.slice(introducao, introducao + 5).map((x) => [x.numero, x.texto === ""])).toEqual([
      ["8", false],
      ["9", true],
      ["10", true],
      ["11", true],
      ["11", false],
    ]);
    // A sem o número e a que não conta: seções sem o número; a com o número, um parágrafo vazio entre duas quebras.
    const { documento, cabecalhos, rels } = await partes(p);
    const s = secoes(documento);
    const daPagina = (k: number) => s[pp[introducao + k].secao];
    const numeroNoCabecalho = (k: number) => lerCabecalho(cabecalhoDaSecao(daPagina(k).xml, "default", cabecalhos, rels)).numero;
    expect(daPagina(1).tipo).toBe("nextPage");
    expect([1, 3].map(numeroNoCabecalho)).toEqual([false, false]);
    expect([2, 4].map(numeroNoCabecalho)).toEqual([true, true]);
    expect(daPagina(4).inicio).toBe("11");
  });
});

describe("o espaço antes no alto da página (pendência 16, 6c)", () => {
  // O Word dá o espaço antes ao primeiro parágrafo de uma seção, mesmo no alto da página; o PDF não dá espaço a
  // nenhum bloco no alto da página. Cada título da Abertura e o primeiro do texto começam uma seção.
  it("o título que começa uma seção em página nova fica no alto da página, como no PDF", () => {
    const p = daProva("abnt.txt", {});
    const layout = layoutDocument(documentoDoWordComLista(p.doc, p.modelo, { csl: p.csl }), { guess: true });
    const topo = (3 * 72) / 2.54; // a margem de cima da ABNT, 3 cm, em pontos
    const altos = layout.pages
      .map((x) => (x.body as unknown as readonly { type: string; lines?: { y: number; text: string }[] }[]).find((b) => b.type === "paragraph" && b.lines?.length))
      .filter((b) => b && /^(RESUMO|ABSTRACT|SUMÁRIO|1 INTRODUÇÃO)/.test(b.lines![0].text))
      .map((b) => [b!.lines![0].text.trim(), Math.round(b!.lines![0].y * 0.75)]);
    expect(altos.map(([t]) => t)).toEqual(expect.arrayContaining(["RESUMO", "SUMÁRIO", "1 INTRODUÇÃO"]));
    for (const [, y] of altos) expect(y).toBe(Math.round(topo));
  });
});
