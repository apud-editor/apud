// R23: a hifenização. Só o texto justificado se parte no fim da linha, no PDF e no Word; a ABNT nasce com ela, a APA e o
// Em branco sem; e o trabalho que já existe fica como estava, sem pergunta.

import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { lerPdf, linhas, type Pdf, type Pedaco } from "../../scripts/pdf-de-teste";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { trabalhoDeTeste } from "../../scripts/trabalho-de-teste";
import { documentoVazio, type Bloco, type Documento, type Trecho } from "../documento/modelo";
import { valorEfetivo } from "../modelos/herdar";
import { trabalhoNovo } from "../telas/trabalho";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

const DESLIGADA = { "Texto › hifenização": "não" };
const abnt = carregarNorma("abnt.txt");
const semHifen = carregarNorma("abnt.txt", DESLIGADA);

/** Uma palavra comprida para cada lugar, repetida até encher várias linhas: pelo pedaço dela no fim da linha se sabe quem se partiu. */
const LUGARES = {
  paragrafo: "institucionalizadamente",
  citacaoLonga: "desproporcionalidade",
  nota: "constitucionalidade",
  lista: "interdisciplinaridade",
  resumo: "contextualizadamente",
  titulo: "responsabilizadores",
  apendice: "transdisciplinarmente",
  legenda: "eletrodomesticamente",
  fonte: "superintendencialmente",
  celula: "extraordinariamente",
  epigrafe: "incomensuravelmente",
  dedicatoria: "agradecidamente",
  agradecimentos: "carinhosissimamente",
  esquerda: "microempreendedorismo",
} as const;
type Lugar = keyof typeof LUGARES;
const encher = (lugar: Lugar, vezes = 40): Trecho[] => [{ texto: `${Array.from({ length: vezes }, (_, i) => `${LUGARES[lugar]}${" e de um a".slice(0, (i % 4) * 2 + 1)}`).join(" ")}.` }];

const trabalho: Documento = {
  ...documentoVazio(),
  dados: { ...documentoVazio().dados, tipo: "tcc", titulo: "Um trabalho" },
  blocos: [
    { tipo: "dedicatoria", paragrafos: [encher("dedicatoria", 12)] },
    { tipo: "agradecimentos", paragrafos: [encher("agradecimentos")] },
    { tipo: "resumo", idioma: "pt-BR", paragrafos: [encher("resumo")], palavrasChave: ["Escola"] },
    { tipo: "sumario" },
    { tipo: "titulo", nivel: 1, trechos: encher("titulo", 12) },
    { tipo: "paragrafo", trechos: [...encher("paragrafo"), { nota: { trechos: encher("nota") } }] },
    { tipo: "citacaoLonga", paragrafos: [encher("citacaoLonga")] },
    { tipo: "lista", sequencia: false, itens: [{ trechos: encher("lista") }] },
    { tipo: "epigrafe", paragrafos: [encher("epigrafe", 12)], autoria: "" },
    { tipo: "tabela", linhas: [[encher("celula", 6), encher("celula", 6)]], cabecalho: 0, titulo: encher("legenda", 12), fonte: encher("fonte", 12) },
    { tipo: "paragrafo", trechos: encher("esquerda"), excecoes: { alinhamento: "à esquerda" } },
    { tipo: "apendice", trechos: encher("apendice", 12) },
  ] as Bloco[],
};

const typst = (doc: Documento, n = abnt) => documentoParaTypstComLista(doc, n.modelo, { csl: n.csl });
const pdf = (doc: Documento, n = abnt) => lerPdf({ doc, modelo: n.modelo, typst: typst(doc, n) });
/** Os lugares em que alguma palavra se partiu: no PDF fica só o começo dela na linha (o hífen vem à parte, ou não vem). */
const quemSePartiu = (paginas: Pdf): Lugar[] => {
  const palavras = paginas.flatMap((p) => p.pedacos.flatMap((x) => x.texto.toLowerCase().match(/\p{L}{3,}/gu) ?? []));
  return (Object.keys(LUGARES) as Lugar[]).filter((l) => palavras.some((p) => p !== LUGARES[l] && LUGARES[l].startsWith(p)));
};

describe("no PDF, só o texto justificado se parte", () => {
  it("o parágrafo, a citação longa, a nota, a lista e o resumo se partem; o resto fica inteiro", async () => {
    expect(quemSePartiu(await pdf(trabalho)).sort()).toEqual(["citacaoLonga", "lista", "nota", "paragrafo", "resumo"]);
  }, 60_000);

  it("desligada, ninguém se parte, e o código é o de antes da R23", async () => {
    expect(quemSePartiu(await pdf(trabalho, semHifen))).toEqual([]);
    // A conta das colunas das tabelas (R27r) parte a palavra que não cabe na coluna, com ou sem a hifenização.
    expect(typst(trabalho, semHifen).split("#let apud-cabe(")[0].match(/hyphenate/g)).toHaveLength(1);
    expect(typst(trabalho, semHifen)).not.toContain("hyphenate: auto");
  }, 60_000);

  it("com o texto à esquerda, ligar a hifenização não parte nada", async () => {
    const naEsquerda = carregarNorma("abnt.txt", { "Texto › alinhamento": "à esquerda", "Citação longa › alinhamento": "à esquerda" });
    expect(quemSePartiu(await pdf(trabalho, naEsquerda))).toEqual([]);
  }, 60_000);

  it("na APA, o título que corre no parágrafo fica inteiro, e o parágrafo dele se parte", async () => {
    const n = carregarNorma("apa.txt", { "Texto › hifenização": "sim", "Texto › alinhamento": "justificado" });
    const doc: Documento = { ...trabalho, blocos: [{ tipo: "titulo", nivel: 4, trechos: encher("titulo", 12) }, { tipo: "paragrafo", trechos: encher("paragrafo") }] };
    expect(quemSePartiu(await pdf(doc, n))).toEqual(["paragrafo"]);
  }, 60_000);

  it("uma sigla em maiúsculas não se parte, como no Word", async () => {
    const siglas: Trecho[] = [{ texto: Array.from({ length: 60 }, (_, i) => `A ${LUGARES.paragrafo.toUpperCase()}${" e de um a".slice(0, (i % 4) * 2 + 1)}`).join(" ") }];
    const doc: Documento = { ...trabalho, blocos: [{ tipo: "resumo", idioma: "pt-BR", paragrafos: [siglas], palavrasChave: [] }, { tipo: "sumario" }, { tipo: "paragrafo", trechos: siglas }] as Documento["blocos"] };
    expect(quemSePartiu(await pdf(doc))).toEqual([]);
  }, 60_000);

  it("a figura, a tabela e a epígrafe ficam no mesmo lugar da página, com e sem a hifenização", async () => {
    const curto = (x: string): Trecho[] => [{ texto: x }];
    const doc: Documento = {
      ...trabalho,
      blocos: [
        { tipo: "paragrafo", trechos: curto("Antes.") },
        { tipo: "tabela", linhas: [[curto("a"), curto("b")]], cabecalho: 0, titulo: curto("Dados"), fonte: curto("O autor.") },
        { tipo: "paragrafo", trechos: curto("Depois.") },
        { tipo: "epigrafe", paragrafos: [curto("Uma frase.")], autoria: "Alguém" } as Bloco,
        { tipo: "paragrafo", trechos: curto("Fim.") },
        { tipo: "tabela", linhas: [[curto("c"), curto("d")]], cabecalho: 0, titulo: curto("Mais"), fonte: curto("O autor.") },
        { tipo: "titulo", nivel: 1, trechos: curto("Outro") },
      ],
    };
    const lugares = (p: Pdf) => p.map((x) => x.pedacos);
    expect(lugares(await pdf(doc))).toEqual(lugares(await pdf(doc, semHifen)));
  }, 60_000);

  it("no trabalho de teste, nenhum título e nenhuma obra das Referências termina linha com hífen posto pelo programa", async () => {
    const { documento } = trabalhoDeTeste();
    // Uma folha de margens largas: as linhas curtas pedem muito mais hífen, e um título ou uma obra que se partisse apareceria.
    const estreita = { "Página › margem direita": "6 cm" };
    const linhasDele = async (n: typeof abnt) => (await pdf(documento, n)).flatMap(linhas);
    // As palavras inteiras são as do PDF sem a hifenização; a que termina uma linha e não está entre elas se partiu.
    const inteiras = new Set((await linhasDele(carregarNorma("abnt.txt", { ...DESLIGADA, ...estreita }))).flatMap((l) => l.texto.split(" ")));
    const todas = await linhasDele(carregarNorma("abnt.txt", estreita));
    const sePartiu = (l: Pedaco) => /\p{L} ?-$/u.test(l.texto) || !inteiras.has(l.texto.split(" ").at(-1)!);
    expect(todas.filter(sePartiu).length).toBeGreaterThan(5);
    const comeco = todas.map((l) => l.texto).lastIndexOf("REFERÊNCIAS");
    const depois = todas.slice(comeco);
    const fim = depois.findIndex((l) => /^(GLOSSÁRIO|APÊNDICE|ANEXO|ÍNDICE)/.test(l.texto));
    const dasReferencias = fim < 0 ? depois : depois.slice(0, fim);
    expect(dasReferencias.length).toBeGreaterThan(5);
    expect(dasReferencias.filter(sePartiu).map((l) => l.texto)).toEqual([]);
    // Os títulos: cada um está inteiro numa linha, ou suas linhas terminam em palavra inteira.
    const titulos = todas.filter((l) => /^(\d+(\.\d+)*|APÊNDICE \w|ANEXO \w) \p{Lu}/u.test(l.texto));
    expect(titulos.length).toBeGreaterThan(3);
    expect(titulos.filter(sePartiu).map((l) => l.texto)).toEqual([]);
  }, 60_000);
});

describe("no Word", () => {
  const word = async (doc: Documento, n = abnt) => {
    const partes = unzipSync(await documentoParaWordComLista(doc, n.modelo, { csl: n.csl, avisar: () => {} }));
    const ler = (nome: string) => strFromU8(partes[`word/${nome}.xml`]);
    return { documento: ler("document"), estilos: ler("styles"), notas: ler("footnotes"), ajustes: ler("settings") };
  };
  /** O Word parte este parágrafo? O que ele diz vale mais que o estilo dele. */
  const seParte = (xml: string, estilos: string, texto: string) => {
    const p = [...xml.matchAll(/<w:p>[\s\S]*?<\/w:p>/g)].map((m) => m[0]).find((x) => x.includes(texto) && !x.includes("PAGEREF"))!;
    const diz = (x: string): boolean | undefined => (/<w:suppressAutoHyphens\/>/.test(x) ? false : /<w:suppressAutoHyphens w:val="0"\/>/.test(x) ? true : undefined);
    const doEstilo = (id: string): boolean => {
      const e = estilos.match(new RegExp(`<w:style [^>]*w:styleId="${id}"[^>]*>[\\s\\S]*?</w:style>`))![0];
      const base = e.match(/<w:basedOn w:val="([^"]+)"/)?.[1];
      return diz(e) ?? (base ? doEstilo(base) : true);
    };
    return diz(p.match(/<w:pPr>[\s\S]*?<\/w:pPr>/)?.[0] ?? "") ?? doEstilo(p.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? "Normal");
  };
  const sePartem = async (n = abnt) => {
    const w = await word(trabalho, n);
    return (Object.keys(LUGARES) as Lugar[]).filter((l) => seParte(l === "nota" ? w.notas : w.documento, w.estilos, LUGARES[l]));
  };

  it("os mesmos lugares do PDF se partem, e as palavras em maiúsculas não", async () => {
    expect((await sePartem()).sort()).toEqual(["citacaoLonga", "lista", "nota", "paragrafo", "resumo"]);
    const { ajustes, documento } = await word(trabalho);
    expect(ajustes).toMatch(/<w:autoHyphenation\/>|<w:autoHyphenation w:val="(true|1)"\/>/);
    expect(ajustes).toContain("<w:doNotHyphenateCaps/>");
    // As opções emprestadas da biblioteca não ficam no arquivo.
    expect(documento).not.toMatch(/overflowPunct|wordWrap/);
  }, 60_000);

  it("com o texto à esquerda, só o que está justificado por si se parte", async () => {
    expect(await sePartem(carregarNorma("abnt.txt", { "Texto › alinhamento": "à esquerda", "Citação longa › alinhamento": "justificado" }))).toEqual(["citacaoLonga"]);
  }, 60_000);

  it("desligada, o arquivo não leva nada disto", async () => {
    const w = await word(trabalho, semHifen);
    for (const xml of Object.values(w)) expect(xml).not.toMatch(/suppressAutoHyphens|doNotHyphenateCaps/);
  }, 60_000);

  it("os títulos, o sumário e as Referências à esquerda dizem no estilo que não se partem", async () => {
    const { estilos } = await word(trabalho);
    for (const id of ["Heading1", "Heading5", "TituloSemNumero", "TOC1", "Bibliography", "LegendaDaTabela", "TextoDaTabela", "Header", "Epigrafe"])
      expect([id, estilos.match(new RegExp(`w:styleId="${id}"[\\s\\S]*?</w:style>`))![0].includes("<w:suppressAutoHyphens/>")]).toEqual([id, true]);
  }, 60_000);
});

describe("quem nasce com ela", () => {
  const daNorma = (arquivo: string) => {
    const t = trabalhoNovo({ dados: { ...documentoVazio().dados, tipo: "tcc", titulo: "Novo" } } as Parameters<typeof trabalhoNovo>[0], carregarModelo(arquivo), new Date("2026-12-26T12:00:00Z"));
    return valorEfetivo(t.modelo, "texto", "hifenização")?.texto;
  };
  it("um trabalho novo em ABNT, sim; em APA e no Em branco, não", () => {
    expect(["abnt.txt", "apa.txt", "em-branco.txt"].map(daNorma)).toEqual(["sim", "não", "não"]);
  });
});
