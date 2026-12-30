// O conversor do Word (6a-2a): o que o gabarito guarda, conferido pelo sentido.
// O gabarito (gabarito.test.ts) pega qualquer mudança; estes testes dizem o que
// cada parte do .docx precisa ter, para a mudança errada falhar com o motivo.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  carregarNorma,
  comoNaNorma,
  documentoDeProva,
} from "../../scripts/prova-lib";
import { depoisDaAbertura, pedidoDoCaso } from "../../scripts/word-lib";
import { citacoesDoTexto } from "../citacoes/motor";
import { montarTodas } from "../citacoes/todas";
import { aberturaDe, textoDe } from "../documento/lista";
import { textoSimples, type Documento, type Trecho } from "../documento/modelo";
import { formaResolvida } from "../forma";
import { tituloDoComecoDe, tituloPorExtenso } from "../documento/titulo-do-comeco";
import { modeloNoIdioma } from "../modelos/idiomas";
import { perfilDeCitacoes } from "../modelos/ponte";
import type { ModeloResolvido } from "../modelos/tipos";
import { citacoesDoTrabalho } from "../percurso/citacoes";
import { blocosDentroDeParte, formasDosTitulos } from "../percurso/titulos";
import { documentoParaWordComLista } from "./com-lista";

const tx = (texto: string): Trecho[] => [{ texto }];

/** As partes do .docx (o XML como a biblioteca escreve, sem formatar). */
async function partes(
  doc: Documento,
  modelo: ModeloResolvido,
  csl?: string,
  avisos: string[] = [],
) {
  const arquivos = unzipSync(
    await documentoParaWordComLista(doc, modelo, {
      csl,
      avisar: (a) => avisos.push(a.mensagem),
    }),
  );
  const ler = (nome: string) =>
    arquivos[nome] ? strFromU8(arquivos[nome]) : "";
  const documento = ler("word/document.xml");
  return {
    documento,
    texto: depoisDaAbertura(documento, doc, modelo),
    estilos: ler("word/styles.xml"),
    numeracao: ler("word/numbering.xml"),
  };
}

/** Os parágrafos do document.xml: o estilo, a numeração (numId e nível) e o texto. */
function paragrafos(xml: string) {
  return (
    [...xml.matchAll(/<w:p>([\s\S]*?)<\/w:p>/g)]
      .map(([, p]) => {
        const pPr = p.match(/<w:pPr>([\s\S]*?)<\/w:pPr>/)?.[1] ?? "";
        const numId = pPr.match(/<w:numId w:val="(\d+)"\/>/)?.[1];
        const nivel = pPr.match(/<w:ilvl w:val="(\d+)"\/>/)?.[1];
        return {
          estilo: pPr.match(/<w:pStyle w:val="([^"]+)"\/>/)?.[1],
          numId: numId === undefined ? undefined : Number(numId),
          nivel: nivel === undefined ? undefined : Number(nivel),
          escondida:
            /<w:rPr>[^]*<w:vanish\/>[^]*<w:specVanish\/>[^]*<\/w:rPr>/.test(
              pPr,
            ),
          texto: [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
            .map((m) => m[1])
            .join(""),
          xml: p,
        };
      })
  );
}

/** O número que o Word dá a cada título, contando como ele conta: os estilos numerados e o que o parágrafo muda. */
function numerosDoWord(
  xml: string,
  numerados: boolean[],
  formaDoNivel1: "arábicos" | "romanos" | "letras",
  pontoDepois: boolean,
  ehTitulo: (p: { estilo?: string; texto: string }) => boolean,
): (string | undefined)[] {
  const contas = [0, 0, 0, 0, 0];
  const romano = (n: number) =>
    ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n];
  const letra = (n: number) => String.fromCharCode(64 + n);
  return paragrafos(xml)
    .filter(ehTitulo)
    .map((p) => {
      const n = Number(p.estilo!.slice(7)) - 1;
      const conta =
        p.numId === 0 ? false : p.numId !== undefined ? true : numerados[n];
      if (!conta) return undefined;
      contas[n]++;
      for (let k = n + 1; k < 5; k++) contas[k] = 0;
      const primeiro =
        formaDoNivel1 === "romanos"
          ? romano(contas[0])
          : formaDoNivel1 === "letras"
            ? letra(contas[0])
            : String(contas[0]);
      return (
        [primeiro, ...contas.slice(1, n + 1).map(String)].join(".") +
        (pontoDepois ? "." : "")
      );
    });
}

/** A forma do número do nível 1 na lista dos títulos (a que tem o Heading1). */
function formaDoNivel1(numeracao: string): "arábicos" | "romanos" | "letras" {
  const formato = numeracao.match(
    /<w:numFmt w:val="(\w+)"\/><w:pStyle w:val="Heading1"\/>/,
  )?.[1];
  return formato === "upperRoman"
    ? "romanos"
    : formato === "upperLetter"
      ? "letras"
      : "arábicos";
}

describe("os títulos: a numeração automática do Word dá o mesmo número do Apud", () => {
  it.each([
    "prova-abnt",
    "excecoes-abnt",
    "titulos-romanos-e-figuras-por-capitulo-abnt",
    "numeracao-em-partes-abnt",
    "prova-apa",
  ])("%s", async (caso) => {
    const { doc, modelo, opcoes } = pedidoDoCaso(caso);
    const { documento, numeracao } = await partes(doc, modelo, opcoes.csl);
    const forma = formaResolvida(modelo, doc.dados.idioma);
    const doIdioma = modeloNoIdioma(modelo, doc.dados.idioma);
    const formas = formasDosTitulos(doc, doIdioma, blocosDentroDeParte(doc));
    const doComeco = tituloDoComecoDe(doc);
    // O número do Apud de cada título que sai (o que a pessoa escreveu à mão também conta: ele vai como texto).
    const doApud = textoDe(doc).flatMap((b) =>
      b.tipo === "titulo" && b !== doComeco && formas.has(b) ? [formas.get(b)!.numero] : [],
    );
    const pontoDepois = /<w:lvlText w:val="%1\."\/>/.test(numeracao);
    // O título do trabalho repetido no começo do texto (APA) tem o estilo do nível 1, mas não é um título do texto.
    const ehTitulo = (p: { estilo?: string; texto: string }) =>
      !!p.estilo?.startsWith("Heading") && !(doComeco && p.texto === textoSimples(doComeco.trechos));
    const doWord = numerosDoWord(
      documento,
      forma.titulos.niveis.map((n) => n.numeraSozinho),
      formaDoNivel1(numeracao),
      pontoDepois,
      ehTitulo,
    );
    // Onde o Word não numera, o número (se houver) está escrito no texto do título.
    const titulos = paragrafos(documento).filter(ehTitulo);
    const comoSai = doWord.map(
      (n, i) =>
        n ??
        (doApud[i] && titulos[i].texto.startsWith(`${doApud[i]} `)
          ? doApud[i]
          : undefined),
    );
    expect(comoSai).toEqual(doApud);
  });
});

describe("os títulos que correm no parágrafo (APA, níveis 4 e 5)", () => {
  it("o título tem a marca de fim escondida (separador de estilo) e o ponto vai para o parágrafo, fora do sumário", async () => {
    const n = carregarNorma("apa.txt");
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    doc.blocos = [
      ...aberturaDe(doc),
      tituloDoComecoDe(doc)!,
      { tipo: "titulo", nivel: 4, trechos: tx("Escuta inicial") },
      { tipo: "paragrafo", trechos: tx("O texto continua na linha.") },
      { tipo: "titulo", nivel: 5, trechos: tx("Com o ponto da pessoa.") },
      { tipo: "paragrafo", trechos: tx("Outro texto.") },
      { tipo: "titulo", nivel: 4, trechos: tx("Sozinho") },
    ];
    doc.referencias = [];
    const ps = paragrafos((await partes(doc, n.modelo, n.csl)).texto);
    expect(ps.map((p) => [p.estilo, p.escondida, p.texto])).toEqual([
      // O título do trabalho repetido no começo do texto (6c).
      ["Heading1", false, tituloPorExtenso(doc.dados)],
      ["Heading4", true, "Escuta inicial"],
      [undefined, false, ". O texto continua na linha."],
      ["Heading5", true, "Com o ponto da pessoa"],
      [undefined, false, ". Outro texto."],
      // Sem parágrafo depois, o título sai sozinho, com o ponto (como no PDF).
      ["Heading4", false, "Sozinho."],
    ]);
    // O ponto leva o destaque do título (negrito no nível 4).
    expect(ps[2].xml).toMatch(
      /<w:r><w:rPr><w:b\/><w:bCs\/><\/w:rPr><w:t xml:space="preserve">\.<\/w:t><\/w:r>/,
    );
  });
});

describe("as citações", () => {
  it.each([
    "prova-abnt",
    "prova-apa",
    "idioma-ingles-apa",
    "texto-livre-apud-cadastrado-e-a-mao-abnt",
  ])("o percurso monta as mesmas citações que montarTodas (%s)", (caso) => {
    const { doc, modelo } = pedidoDoCaso(caso);
    const doIdioma = modeloNoIdioma(modelo, doc.dados.idioma);
    const perfil = perfilDeCitacoes(doIdioma);
    const todas = montarTodas(doc, perfil);
    const percurso = citacoesDoTrabalho(doc, doIdioma);
    expect(citacoesDoTexto(textoDe(doc)).map((c) => percurso.montada(c))).toEqual(
      todas,
    );
  });

  it("na ABNT numérica sobrescrita, o número cola na palavra de antes", async () => {
    const n = carregarNorma("abnt.txt", {
      "sistema de chamada": "numérico",
      "citação, forma do número": "sobrescrito",
    });
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const { documento } = await partes(doc, n.modelo, n.csl);
    expect(documento).toContain(
      'saúde mental</w:t></w:r><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">1, p. 15</w:t>',
    );
  });
});

describe("as listas", () => {
  it("as alíneas usam a numeração do Word, uma por lista, com o marcador do modelo", async () => {
    const n = carregarNorma("abnt.txt");
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const { documento, numeracao } = await partes(doc, n.modelo, n.csl);
    const alineas = paragrafos(documento).filter((p) => p.estilo === "Alinea");
    expect(alineas.map((p) => [p.nivel, p.texto])).toEqual([
      [0, "a descrição do serviço e das atividades;"],
      [0, "a discussão sobre o acolhimento, que se divide em:"],
      [1, "escuta inicial;"],
      [1, "encaminhamento;"],
      [0, "as considerações finais."],
    ]);
    expect(new Set(alineas.map((p) => p.numId)).size).toBe(1);
    expect(numeracao).toMatch(
      /<w:numFmt w:val="lowerLetter"\/><w:suff w:val="tab"\/><w:lvlText w:val="%1\)"\/>/,
    );
  });
});

describe("as referências", () => {
  it("o estilo Bibliografia tem o recuo do modelo; o título da lista sai sem número", async () => {
    const n = carregarNorma("apa.txt");
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const { documento, estilos } = await partes(doc, n.modelo, n.csl);
    // APA: recuo deslocado de 1,27 cm (720 twips).
    expect(estilos).toMatch(
      /w:styleId="Bibliography"[^]*?<w:ind w:left="720" w:hanging="720"\/>/,
    );
    const ps = paragrafos(documento);
    const titulo = ps.findIndex((p) => p.texto === "Referências");
    expect(ps[titulo].estilo).toBe("TituloSemNumero");
    expect(ps[titulo + 1].estilo).toBe("Bibliography");
  });

  it("a lista ao fim de cada capítulo tem o título fora do sumário", async () => {
    const { doc, modelo, opcoes } = pedidoDoCaso("lista-por-capitulo-abnt");
    const ps = paragrafos((await partes(doc, modelo, opcoes.csl)).texto);
    expect(
      ps
        .filter((p) => p.texto === "REFERÊNCIAS" || p.texto === "Referências")
        .map((p) => p.estilo),
    ).toEqual([
      "TituloForaDoSumario",
      "TituloForaDoSumario",
      "TituloForaDoSumario",
    ]);
  });
});

describe("o idioma", () => {
  it("o idioma do trabalho vai nos estilos; o trecho em outro idioma, no trecho", async () => {
    const { doc, modelo, opcoes } = pedidoDoCaso("trecho-em-outro-idioma-abnt");
    const { documento, estilos } = await partes(doc, modelo, opcoes.csl);
    expect(estilos).toContain('<w:lang w:val="pt-BR"/>');
    expect(documento).toContain(
      '<w:lang w:val="fr-FR"/></w:rPr><w:t xml:space="preserve">«\u202Fle soin\u202F»</w:t>',
    );
    const ingles = pedidoDoCaso("idioma-ingles-abnt");
    expect(
      (await partes(ingles.doc, ingles.modelo, ingles.opcoes.csl)).estilos,
    ).toContain('<w:lang w:val="en-US"/>');
  });
});

describe("os blocos que o Word ainda não escreve", () => {
  it("um tipo de bloco novo sai com o aviso, e o resto do trabalho sai; desde a 6b-2b, todos os blocos de hoje saem", async () => {
    const n = carregarNorma("abnt.txt");
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    doc.blocos.push({ tipo: "glossario", termos: [] }, { tipo: "bloco-de-amanha" } as never);
    const avisos: string[] = [];
    const { documento } = await partes(doc, n.modelo, n.csl, avisos);
    expect(avisos).toEqual([`Um bloco do tipo “bloco-de-amanha” (o ${textoDe(doc).length}º do texto) não sai no Word: esta versão do programa ainda não sabe escrevê-lo.`]);
    expect(documento).toContain("GLOSSÁRIO");
    expect(documento).toContain("O estágio mostrou que o acolhimento");
    expect(documento).toContain("Fluxo do acolhimento no serviço");
  });
});

describe("o Espaço e a quebra de página", () => {
  it("o Espaço vira o espaço antes do bloco de baixo; a quebra, a página nova dele", async () => {
    const n = carregarNorma("abnt.txt");
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    doc.blocos = [
      ...aberturaDe(doc),
      { tipo: "paragrafo", trechos: tx("Um.") },
      { tipo: "espaco", pontos: 12 },
      { tipo: "paragrafo", trechos: tx("Dois.") },
      { tipo: "quebra" },
      { tipo: "paragrafo", trechos: tx("Três.") },
    ] as Documento["blocos"];
    doc.referencias = [];
    const ps = paragrafos((await partes(doc, n.modelo, n.csl)).texto);
    expect(ps[1].xml).toContain('<w:spacing w:before="240"/>');
    expect(ps[2].xml).toContain("<w:pageBreakBefore/>");
  });
});

describe("W29: a propriedade \"Autores\" do .docx", () => {
  async function autoresDoArquivo(autores: string[]) {
    const n = carregarNorma("abnt.txt");
    const base = comoNaNorma(documentoDeProva().documento, n.modelo);
    const doc: Documento = {
      ...base,
      dados: { ...base.dados, autores },
      blocos: [...aberturaDe(base), { tipo: "paragrafo", trechos: tx("Texto.") }],
      referencias: [],
    };
    const arquivos = unzipSync(await documentoParaWordComLista(doc, n.modelo, {}));
    const core = strFromU8(arquivos["docProps/core.xml"]);
    return {
      criador: core.match(/<dc:creator>([^<]*)<\/dc:creator>/)?.[1],
      salvoPor: core.match(/<cp:lastModifiedBy>([^<]*)<\/cp:lastModifiedBy>/)?.[1],
    };
  }

  it("diz os autores do trabalho, separados por ponto e vírgula, como o Word junta vários", async () => {
    const { criador } = await autoresDoArquivo(["Maria da Silva", " João Souza ", ""]);
    expect(criador).toBe("Maria da Silva; João Souza");
  });

  it("sem autor, continua dizendo Apud; o \"Salvo por\" não muda", async () => {
    const sem = await autoresDoArquivo([]);
    const com = await autoresDoArquivo(["Maria da Silva"]);
    expect(sem.criador).toBe("Apud Editor");
    expect(com.salvoPor).toBe(sem.salvoPor);
  });
});
