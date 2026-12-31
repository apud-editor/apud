// As notas no Word (6a-2b), conferidas pelo sentido: o filete, a forma da nota
// (sob a primeira letra ou corrida), o "só esta", as notas de fim no fim da
// seção, o reinício da numeração, o "ref." com o campo NOTEREF e as expressões
// latinas pela página que o paginador estima.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  carregarNorma,
  comoNaNorma,
  documentoDeProva,
} from "../../scripts/prova-lib";
import { depoisDaAbertura, pedidoDoCaso } from "../../scripts/word-lib";
import { aberturaDe } from "../documento/lista";
import type { Documento, Trecho } from "../documento/modelo";
import { documentoParaWordComLista } from "./com-lista";

/** As partes do .docx que as notas mexem. */
async function partes(
  doc: Documento,
  modelo: Parameters<typeof documentoParaWordComLista>[1],
  csl?: string,
) {
  const arquivos = unzipSync(
    await documentoParaWordComLista(doc, modelo, { csl }),
  );
  const ler = (nome: string) =>
    arquivos[nome] ? strFromU8(arquivos[nome]) : "";
  return {
    documento: depoisDaAbertura(ler("word/document.xml"), doc, modelo),
    estilos: ler("word/styles.xml"),
    rodape: ler("word/footnotes.xml"),
    fim: ler("word/endnotes.xml"),
    configuracoes: ler("word/settings.xml"),
  };
}

const doCaso = async (nome: string) => {
  const { doc, modelo, opcoes } = pedidoDoCaso(nome);
  return partes(doc, modelo, opcoes.csl);
};

/** As notas (de rodapé ou de fim) de verdade, sem as especiais: o id e o texto. */
function notas(xml: string): { id: number; texto: string; xml: string }[] {
  return [
    ...xml.matchAll(
      /<w:(?:footnote|endnote) w:id="(\d+)">([\s\S]*?)<\/w:(?:footnote|endnote)>/g,
    ),
  ].map(([, id, x]) => ({
    id: Number(id),
    texto: [...x.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
      .map((m) => m[1])
      .join(""),
    xml: x,
  }));
}

/** Os parágrafos do document.xml: o estilo, o texto e se fecham uma seção. */
function paragrafos(xml: string) {
  return (
    [...xml.matchAll(/<w:p>([\s\S]*?)<\/w:p>/g)]
      .map(([, p]) => ({
        estilo: p.match(/<w:pStyle w:val="([^"]+)"\/>/)?.[1],
        secao: p.match(/<w:sectPr>([\s\S]*?)<\/w:sectPr>/)?.[1],
        texto: [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
          .map((m) => m[1])
          .join(""),
        xml: p,
      }))
  );
}

const tx = (texto: string): Trecho[] => [{ texto }];
const citacao = (pagina: string): Trecho => ({
  citacao: {
    tipo: "parenteses",
    obras: [
      {
        referencia: "costa2021",
        localizador: { tipo: "pagina", valor: pagina },
      },
    ],
  },
});

describe("o filete e a forma das notas", () => {
  it("ABNT: o filete de 5 cm no separador (e na continuação), as linhas sob a primeira letra", async () => {
    const { rodape, estilos, configuracoes } = await doCaso("nota-automatica-abnt");
    // R27i: sem apontar para os separadores, o Word põe o traço padrão dele, 1,25 cm para dentro.
    expect(configuracoes).toContain('<w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr><w:compat>');
    expect(configuracoes).not.toContain("<w:endnotePr>");
    // A4, margens de 3 e 2 cm: 16 cm de texto; o filete de 5 cm deixa 11 cm de recuo direito (6236 twips).
    const separadores = [
      ...rodape.matchAll(
        /<w:footnote w:type="(separator|continuationSeparator)"[^>]*>([\s\S]*?)<\/w:footnote>/g,
      ),
    ];
    expect(separadores.map((s) => s[1])).toEqual([
      "separator",
      "continuationSeparator",
    ]);
    for (const [, , xml] of separadores) {
      expect(xml).toContain('<w:top w:val="single" w:sz="4"');
      expect(xml).toContain('w:right="6236"');
      // Sem o separador do Word, que desenharia a linha dele por cima.
      expect(xml).not.toContain("<w:separator/>");
    }
    // O número numa coluna própria: o recuo deslocado e a tabulação, e cada nota começa pela tabulação.
    expect(estilos).toMatch(
      /w:styleId="FootnoteText"[^]*?<w:tab w:val="left" w:pos="180"\/>[^]*?<w:ind w:left="180" w:hanging="180"\/>/,
    );
    for (const n of notas(rodape))
      expect(n.xml).toMatch(/<w:footnoteRef\/><\/w:r><w:r><w:tab\/><\/w:r>/);
  });

  it("APA: a nota corre, com um espaço depois do número", async () => {
    const n = carregarNorma("apa.txt");
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const { rodape, estilos } = await partes(doc, n.modelo, n.csl);
    expect(estilos).toMatch(
      /w:styleId="FootnoteText"[^]*?<w:ind w:firstLine="0"\/>/,
    );
    const lista = notas(rodape);
    expect(lista.length).toBeGreaterThan(0);
    for (const nota of lista)
      expect(nota.xml).toMatch(
        /<w:footnoteRef\/><\/w:r><w:r><w:t xml:space="preserve"> <\/w:t><\/w:r>/,
      );
  });

  it("a nota com “só esta” leva a letra dela como formatação direta", async () => {
    const { rodape } = await doCaso("nota-com-citacao-abnt");
    const propria = notas(rodape).find((n) =>
      n.texto.includes("As atividades descritas"),
    );
    // 9 pt = 18 meios pontos, no parágrafo e no texto da nota.
    expect(propria?.xml).toContain('<w:sz w:val="18"/>');
    expect(
      notas(rodape).filter((n) => n.xml.includes('<w:sz w:val="18"/>')),
    ).toHaveLength(1);
  });
});

describe("o sistema de notas", () => {
  it("a citação vira nota do Word; a obra original do apud é uma nota a mais", async () => {
    const automatica = await doCaso("nota-automatica-abnt");
    const lista = notas(automatica.rodape);
    expect(lista[0].texto).toContain("SILVA, João Pedro. Psicologia clínica");
    expect(
      automatica.documento.match(/<w:footnoteReference w:id="\d+"\/>/g),
    ).toHaveLength(lista.length);
    const original = await doCaso("original-do-apud-em-nota-abnt");
    expect(notas(original.rodape).map((n) => n.texto)).toContain(
      "FREUD, Sigmund. Os instintos e seus destinos. Rio de Janeiro: Imago, 1915.",
    );
  });

  it("num título, a nota sai no lugar, como texto", async () => {
    const n = carregarNorma("abnt.txt", { "sistema de chamada": "notas" });
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    doc.blocos = [
      ...aberturaDe(doc),
      {
        tipo: "titulo",
        nivel: 1,
        trechos: [...tx("Sobre a clínica "), citacao("3")],
      },
      {
        tipo: "paragrafo",
        trechos: [...tx("O texto"), citacao("5"), ...tx(".")],
      },
    ] as Documento["blocos"];
    const { documento, rodape } = await partes(doc, n.modelo, n.csl);
    const [titulo, paragrafo] = paragrafos(documento);
    expect(titulo.xml).not.toContain("footnoteReference");
    expect(titulo.texto).toContain("COSTA");
    expect(paragrafo.xml).toContain("footnoteReference");
    expect(notas(rodape)).toHaveLength(1);
  });
});

describe("as notas de fim", () => {
  it("no fim de cada capítulo: uma seção por capítulo, o título das notas no fim dela, as notas no fim da seção, em algarismos", async () => {
    const { documento, fim, rodape, configuracoes } = await doCaso(
      "notas-de-fim-capitulo-abnt",
    );
    expect(notas(rodape)).toHaveLength(0);
    expect(notas(fim).length).toBeGreaterThan(0);
    expect(configuracoes).toContain(
      '<w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr><w:endnotePr><w:pos w:val="sectEnd"/><w:numFmt w:val="decimal"/><w:endnote w:id="-1"/><w:endnote w:id="0"/></w:endnotePr>',
    );
    // O separador das notas de fim fica vazio (no PDF, elas não têm filete).
    expect(fim).not.toMatch(
      /<w:endnote w:type="separator"[^>]*>[^]*?(<w:pBdr>|<w:separator\/>)[^]*?<\/w:endnote>/,
    );
    const ps = paragrafos(documento);
    const secoes = ps.filter((p) => p.secao);
    expect(secoes.length).toBeGreaterThan(1);
    for (const s of secoes)
      expect(s.secao).toContain(
        '<w:pos w:val="sectEnd"/><w:numFmt w:val="decimal"/>',
      );
    // Cada seção com notas termina no título delas, fora do sumário; a seguinte começa num capítulo ou depois do texto.
    const comNotas = ps.filter((p) => p.secao && p.texto === "Notas");
    expect(comNotas.length).toBeGreaterThan(0);
    for (const p of comNotas) expect(p.estilo).toBe("TituloForaDoSumario");
    ps.forEach((p, k) => {
      if (p.secao && k + 1 < ps.length)
        expect(["Heading1", "TituloSemNumero"]).toContain(ps[k + 1].estilo);
    });
  });

  it("no fim do trabalho: uma seção para o texto, com o título das notas no sumário e a página nova", async () => {
    const { documento, fim } = await doCaso("notas-de-fim-trabalho-abnt");
    // A seção do texto termina no título das notas; a última (a do que vem depois do texto) é a do corpo.
    // Desde a 6b-1a, a página nova das referências é a quebra da seção dela ("próxima página").
    const secoes = paragrafos(documento).filter((p) => p.secao);
    expect(secoes).toHaveLength(1);
    expect(secoes[0].texto).toBe("Notas");
    expect(secoes[0].estilo).toBe("TituloSemNumero");
    expect(secoes[0].xml).toContain("<w:pageBreakBefore/>");
    expect(documento).toMatch(
      /<\/w:p><w:sectPr>(?:(?!<\/w:sectPr>)[^])*<w:type w:val="nextPage"\/>[^]*<\/w:sectPr><\/w:body>/,
    );
    // O título das referências deixa o pageBreakBefore para a seção.
    const referencias = paragrafos(documento).find(
      (p) => p.texto === "REFERÊNCIAS" || p.texto === "Referências",
    );
    expect(referencias?.xml).not.toContain("<w:pageBreakBefore/>");
    expect(notas(fim).length).toBeGreaterThan(0);
  });
});

describe("o reinício da numeração", () => {
  it("a cada página: a numeração do Word que recomeça na página", async () => {
    const { documento } = await doCaso("notas-por-pagina");
    expect(documento).toContain(
      '<w:footnotePr><w:numRestart w:val="eachPage"/></w:footnotePr>',
    );
  });

  it("a cada capítulo: uma seção contínua antes de cada título de nível 1, e a numeração que recomeça na seção", async () => {
    const { documento } = await doCaso("notas-por-capitulo-abnt");
    const ps = paragrafos(documento);
    const secoes = ps.filter((p) => p.secao);
    expect(secoes.length).toBeGreaterThan(1);
    for (const s of secoes)
      expect(s.secao).toContain('<w:numRestart w:val="eachSect"/>');
    ps.forEach((p, k) => {
      if (p.secao && k + 1 < ps.length)
        expect(ps[k + 1].estilo).toBe("Heading1");
    });
  });

  it("o “ref.” de uma nota de antes: o número dela no capítulo, num campo NOTEREF para a chamada dela", async () => {
    const n = carregarNorma("abnt.txt", {
      "sistema de chamada": "notas",
      "Nota de rodapé › numeração das notas": "recomeça a cada capítulo",
      "notas, forma das seguintes": "ref. e o número da nota",
    });
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    doc.blocos = [
      ...aberturaDe(doc),
      { tipo: "titulo", nivel: 1, trechos: tx("Primeiro") },
      {
        tipo: "paragrafo",
        trechos: [
          ...tx("Um"),
          {
            citacao: {
              tipo: "parenteses",
              obras: [{ referencia: "silva2019" }],
            },
          },
          ...tx(" e dois"),
          citacao("3"),
          ...tx("."),
        ],
      },
      { tipo: "titulo", nivel: 1, trechos: tx("Segundo") },
      // No capítulo novo, a primeira nota da obra volta a ter a referência completa; a seguinte, o "ref." dela.
      {
        tipo: "paragrafo",
        trechos: [
          ...tx("Três"),
          citacao("4"),
          ...tx(" e quatro"),
          citacao("5"),
          ...tx("."),
        ],
      },
    ] as Documento["blocos"];
    const { documento, rodape } = await partes(doc, n.modelo, n.csl);
    // A chamada da nota 3 do motor (a 1.ª do segundo capítulo) leva o marcador.
    expect(documento).toMatch(
      /<w:bookmarkStart w:name="_apud_nota_3" w:id="\d+"\/><w:r><w:rPr><w:rStyle w:val="FootnoteReference"\/><\/w:rPr><w:footnoteReference w:id="3"\/><\/w:r><w:bookmarkEnd/,
    );
    const ultima = notas(rodape).at(-1)!;
    expect(ultima.xml).toContain(
      '<w:fldSimple w:instr="NOTEREF _apud_nota_3 \\h"><w:r><w:t xml:space="preserve">1</w:t></w:r></w:fldSimple>',
    );
    expect(ultima.texto).toContain("ref. 1");
  });
});

describe("o “ref.” na numeração a cada página", () => {
  it("o número que a nota tem na página dela, pelo paginador", async () => {
    const n = carregarNorma("abnt.txt", {
      "sistema de chamada": "notas",
      "Nota de rodapé › numeração das notas": "recomeça a cada página",
      "notas, forma das seguintes": "ref. e o número da nota",
    });
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const longo =
      "O acolhimento é a porta de entrada do serviço, e a escuta qualificada orienta o cuidado de quem chega. ".repeat(
        8,
      );
    const silva = (pagina: string): Trecho => ({
      citacao: {
        tipo: "parenteses",
        obras: [
          {
            referencia: "silva2019",
            localizador: { tipo: "pagina", valor: pagina },
          },
        ],
      },
    });
    doc.blocos = [
      ...aberturaDe(doc),
      {
        tipo: "paragrafo",
        trechos: [...tx("Na primeira página"), citacao("3"), ...tx(".")],
      },
      ...Array.from({ length: 12 }, () => ({
        tipo: "paragrafo",
        trechos: tx(longo),
      })),
      // Na outra página: a nota 2 do motor é a 1.ª da página; a 3 é o "ref." dela.
      {
        tipo: "paragrafo",
        trechos: [
          ...tx("Na outra"),
          silva("10"),
          ...tx(" e de novo"),
          silva("11"),
          ...tx("."),
        ],
      },
    ] as Documento["blocos"];
    const { rodape } = await partes(doc, n.modelo, n.csl);
    const ultima = notas(rodape).at(-1)!;
    expect(ultima.xml).toContain(
      '<w:fldSimple w:instr="NOTEREF _apud_nota_2 \\h"><w:r><w:t xml:space="preserve">1</w:t></w:r></w:fldSimple>',
    );
  });
});

describe("as expressões latinas pela página", () => {
  /** Duas citações da mesma obra, com `entre` parágrafos longos no meio. */
  async function segundaNota(entre: number): Promise<string> {
    const n = carregarNorma("abnt.txt", {
      "sistema de chamada": "notas",
      "expressões latinas": "só em notas de referência",
    });
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const longo =
      "O acolhimento é a porta de entrada do serviço, e a escuta qualificada orienta o cuidado de quem chega. ".repeat(
        8,
      );
    doc.blocos = [
      ...aberturaDe(doc),
      {
        tipo: "paragrafo",
        trechos: [...tx("Primeira"), citacao("5"), ...tx(".")],
      },
      ...Array.from({ length: entre }, () => ({
        tipo: "paragrafo",
        trechos: tx(longo),
      })),
      {
        tipo: "paragrafo",
        trechos: [...tx("Segunda"), citacao("6"), ...tx(".")],
      },
    ] as Documento["blocos"];
    const { rodape } = await partes(doc, n.modelo, n.csl);
    const lista = notas(rodape);
    expect(lista).toHaveLength(2);
    return lista[1].texto;
  }

  it("na mesma página, a latina; com a nota de que ela depende na página de antes, a forma de sempre", async () => {
    expect(await segundaNota(0)).toMatch(/^\s*Ibid\., p\. 6\.$/);
    const longe = await segundaNota(12);
    expect(longe).not.toContain("Ibid.");
    expect(longe).toContain("COSTA");
  });
});
