// O .docx que o Word abre sem reparar (R0c-6): a tabela larga (A-D9), os
// caracteres de controle que tornam o XML inválido (a saída de A-D10 e B-D13)
// e as aspas retas que viram curvas em todo lugar, como no texto (A-D12).

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { pedidoDaProva, pedidoDoCaso, type Pedido } from "../../scripts/word-lib";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";
import { pecasDe } from "../documento/lista";
import type { Documento, Errata, Resumo, Tabela, TrechoDeNota, TrechoDeTexto } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaWordComLista } from "./com-lista";
import { semCaracteresInvalidos } from "./pos";
import { lerPdf, linhas, montar } from "../../scripts/pdf-de-teste";

async function arquivosDo(doc: Documento, modelo: ModeloResolvido, csl?: string) {
  const arquivos = unzipSync(await documentoParaWordComLista(doc, modelo, { csl }));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : "");
  return { arquivos, documento: ler("word/document.xml"), notas: ler("word/footnotes.xml") };
}
const doPedido = (p: Pedido) => arquivosDo(p.doc, p.modelo, p.opcoes.csl);

/** O texto de um pedaço do XML (os `w:t`). */
const texto = (xml: string) => [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");

/** Os caracteres que o XML 1.0 não aceita (fora o Tab, a quebra de linha e o retorno). */
const INVALIDOS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/;

/** As partes de texto do .docx (os .xml e os .rels) que têm um caractere que o XML não aceita. */
const partesInvalidas = (arquivos: Record<string, Uint8Array>) =>
  Object.entries(arquivos)
    .filter(([nome, bytes]) => /\.(xml|rels)$/.test(nome) && INVALIDOS.test(strFromU8(bytes)))
    .map(([nome]) => nome);

describe("a tabela larga no Word (A-D9)", () => {
  /** O documento de prova com a tabela trocada por uma de `colunas` colunas (o cabeçalho e duas linhas). */
  function comTabelaLarga(p: Pedido, colunas: number): Pedido {
    const tabela = p.doc.blocos.find((b): b is Tabela => b.tipo === "tabela")!;
    const linha = (rotulo: string) => Array.from({ length: colunas }, (_, k) => [{ texto: k === 0 ? rotulo : String(100 + k) }]);
    tabela.linhas = [Array.from({ length: colunas }, (_, k) => [{ texto: k === 0 ? "Indicador" : `M${k}` }]), linha("Atendimentos"), linha("Retornos")];
    tabela.cabecalho = 1;
    delete tabela.juncoes;
    delete tabela.alinhamentos;
    delete tabela.larguras;
    return p;
  }
  const grade = (documento: string) => {
    const tabela = [...documento.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((m) => m[0]).find((t) => t.includes("Indicador"))!;
    return [...tabela.match(/<w:tblGrid>[\s\S]*?<\/w:tblGrid>/)![0].matchAll(/<w:gridCol w:w="(-?\d+)"\/>/g)].map((m) => Number(m[1]));
  };

  for (const [arquivo, ajuste] of [
    ["apa.txt", "largura do texto"],
    ["abnt.txt", "largura do conteúdo"],
  ] as const) {
    for (const colunas of [14, 30]) {
      it(`${arquivo} (${ajuste}): ${colunas} colunas saem, nenhuma abaixo do mínimo`, async () => {
        const { documento } = await doPedido(comTabelaLarga(pedidoDaProva(arquivo, {}), colunas));
        const g = grade(documento);
        expect(g).toHaveLength(colunas);
        // O mínimo: o respiro dos dois lados da célula e uma letra (a letra de 10 a 12 pontos, em twips).
        for (const largura of g) expect(largura).toBeGreaterThanOrEqual(200);
      });
    }
  }

  it("na largura do texto, as colunas não passam da largura do texto quando cabem (14 colunas na APA)", async () => {
    const p = comTabelaLarga(pedidoDaProva("apa.txt", {}), 14);
    const g = grade((await doPedido(p)).documento);
    const apenasAte = 16.51 * 567; // 21,59 cm menos as margens de 2,54 cm, em twips
    expect(g.reduce((a, x) => a + x, 0)).toBeLessThanOrEqual(Math.ceil(apenasAte));
  });
});

describe("os caracteres de controle no .docx (a saída de A-D10 e B-D13)", () => {
  /** O texto com a quebra manual do Word (`\v`), um caractere de controle e o U+FFFE, que o XML não aceita. */
  const sujo = (s: string) => `${s}\u000Bcom quebra\u0001 e￾ fim`;
  const trechoSujo = (s: string): TrechoDeTexto[] => [{ texto: sujo(s) }];

  it("no texto, numa nota, no título da figura (e na lista de ilustrações), na capa e no resumo: o .docx sai sem nenhum", async () => {
    const p = pedidoDoCaso("listas-por-especie-abnt");
    const doc = p.doc;
    const paragrafo = doc.blocos.find((b) => b.tipo === "paragrafo")!;
    if (paragrafo.tipo !== "paragrafo") throw new Error("sem parágrafo");
    paragrafo.trechos.push({ texto: sujo(" Texto") }, { nota: { trechos: trechoSujo("Nota") } } satisfies TrechoDeNota);
    const figura = doc.blocos.find((b) => b.tipo === "figura")!;
    if (figura.tipo !== "figura") throw new Error("sem figura");
    figura.titulo = trechoSujo("Figura");
    doc.dados.titulo = sujo("Título");
    const { arquivos, documento } = await doPedido(p);
    expect(partesInvalidas(arquivos)).toEqual([]);
    // A quebra manual vira um espaço, como no PDF; os outros somem.
    expect(texto(documento)).toContain("Figura com quebra e fim");
  });

  it("na Abertura (o resumo e a errata) e na nota da afiliação", async () => {
    const n = carregarNorma("abnt.txt", {});
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    const resumo = pecasDe(doc).find((b): b is Resumo => b.tipo === "resumo")!;
    resumo.paragrafos = [trechoSujo("Resumo")];
    resumo.palavrasChave = [sujo("Palavra")];
    const errata: Errata = { tipo: "errata", referencia: trechoSujo("Referência"), linhas: [{ folha: sujo("1"), linha: "2", ondeSeLe: trechoSujo("onde"), leiaSe: trechoSujo("leia") }] };
    doc.blocos.splice(1, 0, { tipo: "quebra" }, errata);
    const { arquivos } = await arquivosDo(doc, n.modelo, n.csl);
    expect(partesInvalidas(arquivos)).toEqual([]);
  });

  it("o filtro: tira os caracteres inválidos, a quebra manual vira espaço, e o resto fica igual", () => {
    expect(semCaracteresInvalidos(`<w:t>a\u000Bb\u0001c￾d￿</w:t>`)).toBe("<w:t>a bcd</w:t>");
    const limpo = `<w:t xml:space="preserve">a\tb\nc\r“d”</w:t>`;
    expect(semCaracteresInvalidos(limpo)).toBe(limpo);
  });
});

describe("as aspas retas viram curvas no Word também fora do texto (A-D12)", () => {
  it("na capa, na folha de rosto, no título e nas palavras-chave do resumo, na epígrafe e na errata", async () => {
    const n = carregarNorma("abnt.txt", {});
    const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
    doc.dados.titulo = 'O "acolhimento" no SUS';
    const resumos = pecasDe(doc).filter((b): b is Resumo => b.tipo === "resumo");
    resumos[0].titulo = 'Um "título" do resumo';
    resumos[0].palavrasChave = ['"aspas"', "d'água"];
    const epigrafe = pecasDe(doc).find((b) => b.tipo === "epigrafe");
    if (epigrafe?.tipo === "epigrafe") epigrafe.autoria = 'Autor "Apelido"';
    const errata: Errata = { tipo: "errata", referencia: [{ texto: "Ref." }], linhas: [{ folha: '"12"', linha: "3", ondeSeLe: [{ texto: "a" }], leiaSe: [{ texto: "b" }] }] };
    doc.blocos.splice(1, 0, { tipo: "quebra" }, errata);
    const { documento } = await arquivosDo(doc, n.modelo, n.csl);
    const t = texto(documento);
    expect(t).toContain("O “acolhimento” no SUS");
    expect(t).toContain("Um “título” do resumo");
    expect(t).toContain("“aspas”");
    expect(t).toContain("d’água");
    expect(t).toContain("Autor “Apelido”");
    expect(t).toContain("“12”");
    // Nenhuma aspa reta sobra no texto do documento (o XML escreve a dupla como &quot;).
    expect(t).not.toMatch(/"|&quot;|'|&apos;/);
  });
});

describe("as aspas da lista de referências, iguais no PDF e no Word (A-D12)", () => {
  // O citeproc já curva as aspas dos campos da obra (o título, a editora). A referência escrita à mão (o tipo
  // "genérica", com o texto pronto) não passa por ele: no PDF, as aspas dela saíam retas; no Word, curvas.
  const comAspas = (d: DocumentoDeAntes) => {
    const lima = d.referencias.find((r) => r.id === "lima2018")!;
    Object.assign(lima, { tipo: "generica", textoPronto: [{ texto: `LIMA, Ana. Um "texto" escrito à mão d'água. 2018.` }] });
    return d;
  };

  it("no PDF, as aspas da lista ficam com o Typst, que as curva como no texto", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comAspas));
    const texto = pdf.flatMap((p) => linhas(p).map((l) => l.texto)).join("\n");
    expect(texto).toContain("Um “texto” escrito à mão d’água");
  });

  it("no Word, as mesmas aspas curvas", async () => {
    const n = carregarNorma("abnt.txt", {});
    const doc = comoNaNorma(comAspas(documentoDeProva().documento), n.modelo);
    const { documento } = await arquivosDo(doc, n.modelo, n.csl);
    expect(texto(documento)).toContain("Um “texto” escrito à mão d’água");
  });
});
