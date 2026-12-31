// 3n-2c: o texto por dentro. O tamanho dos títulos nível por nível (ideia 16),
// o espaço antes e depois do parágrafo (ideia 15) e a sub-lista sob o texto da
// alínea (decisão 38, item 7). Os três modelos do Apud ficam como estavam:
// quem muda é o modelo da faculdade. Os testes leem o PDF que o Typst monta
// (scripts/pdf-de-teste.ts).

import { describe, expect, it } from "vitest";
import { lerPdf, linhas, montar, montarNoModeloDaPessoa, type Pdf } from "../../scripts/pdf-de-teste";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";

/** A primeira linha do texto (da página do texto em diante) que começa com o texto dado. */
function linhaDoTexto(pdf: Pdf, comeco: string) {
  for (const p of pdf.slice(pdf.inicio)) {
    const l = linhas(p).find((x) => x.texto.startsWith(comeco) || x.texto.replace(/^[\d.]+ /, "").startsWith(comeco));
    if (l) return l;
  }
  throw new Error(`“${comeco}” não está no texto`);
}
const tamanho = (pdf: Pdf, comeco: string) => Math.round(linhaDoTexto(pdf, comeco).tamanho * 10) / 10;

/** O documento de prova com um "só este" num título. */
const comExcecaoNoTitulo =
  (titulo: string, excecoes: Record<string, string>) =>
  (d: DocumentoDeAntes): DocumentoDeAntes => ({
    ...d,
    blocos: d.blocos.map((b) => (b.tipo === "titulo" && b.trechos.some((t) => "texto" in t && t.texto.includes(titulo)) ? { ...b, excecoes: { ...b.excecoes, ...excecoes } } : b)),
  });

describe("o tamanho dos títulos nível por nível (3n-2c, ideia 16)", () => {
  it("ABNT: todos os níveis no tamanho do texto, como hoje", async () => {
    const pdf = await lerPdf(montar("abnt.txt"));
    for (const t of ["INTRODUÇÃO", "O SERVIÇO DE SAÚDE MENTAL", "Atividades realizadas", "Escuta inicial", "Primeiros contatos"]) expect(tamanho(pdf, t)).toBe(12);
  });

  it("um modelo com 14 pt no nível 1 e 13 pt no nível 2: cada nível no seu, o título sem número como o nível 1 e o sumário no tamanho do texto", async () => {
    const pdf = await lerPdf(
      montarNoModeloDaPessoa("abnt.txt", [
        ["titulos.nivel1", "tamanho", "14 pt"],
        ["titulos.nivel2", "tamanho", "13 pt"],
      ]),
    );
    expect(tamanho(pdf, "INTRODUÇÃO")).toBe(14);
    expect(tamanho(pdf, "O SERVIÇO DE SAÚDE MENTAL")).toBe(13);
    expect(tamanho(pdf, "Atividades realizadas")).toBe(12);
    expect(tamanho(pdf, "REFERÊNCIAS")).toBe(14);
    const sumario = pdf.find((p) => linhas(p).some((l) => l.texto === "SUMÁRIO"))!;
    expect(linhas(sumario).find((l) => l.texto.includes("INTRODUÇÃO"))!.tamanho).toBeCloseTo(12, 1);
  });

  it("R0d-1: com o título de letra maior, o espaço em cima e as linhas em branco são linhas do texto (como no Word), e não da letra do título", () => {
    const { typst } = montarNoModeloDaPessoa("abnt.txt", [
      ["titulos.nivel1", "tamanho", "14 pt"],
      ["titulos.nivel2", "tamanho", "13 pt"],
    ]);
    // Em cima: o que a linha do texto deixa abaixo dela (6,9 pt) e uma linha em branco (20,7 pt), na letra 12 do texto;
    // embaixo, o que a linha do próprio título deixa (em da letra dele) e a linha em branco do texto.
    expect(typst).toContain("block(width: 100%, above: 6.9pt + 1 * 20.7pt, below: 0.575em + 1 * 20.7pt, sticky: true");
    // Com os títulos na letra do texto, o código fica como antes.
    expect(montar("abnt.txt").typst).toContain("block(width: 100%, above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, sticky: true");
  });

  it("“só este”: o tamanho de um título só; os outros do mesmo nível ficam como o modelo", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["titulos.nivel2", "tamanho", "13 pt"]], comExcecaoNoTitulo("O serviço de saúde mental", { tamanho: "16 pt" })));
    expect(tamanho(pdf, "O SERVIÇO DE SAÚDE MENTAL")).toBe(16);
    expect(tamanho(pdf, "O ACOLHIMENTO COMO PRÁTICA CLÍNICA")).toBe(13);
  });

  it("APA: os níveis 4 e 5, que correm no parágrafo, ganham o tamanho do nível, e o texto do parágrafo fica no do texto", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("apa.txt", [["titulos.nivel5", "tamanho", "14 pt"]]));
    const pagina = pdf.find((p) => p.pedacos.some((x) => x.texto.startsWith("Primeiros contatos")))!;
    const titulo = pagina.pedacos.find((x) => x.texto.startsWith("Primeiros contatos"))!;
    expect(titulo.tamanho).toBeCloseTo(14, 1);
    // O parágrafo começa na mesma linha, no tamanho do texto.
    const doParagrafo = pagina.pedacos.filter((x) => Math.abs(x.y - titulo.y) < 3 && x !== titulo);
    expect(doParagrafo.map((x) => x.texto).join(" ")).toContain("Nos primeiros contatos");
    for (const x of doParagrafo) expect(x.tamanho).toBeCloseTo(12, 1);
    expect(pagina.pedacos.find((x) => x.texto.startsWith("Escuta inicial"))!.tamanho).toBeCloseTo(12, 1);
  });
});

/** O documento de prova com o texto trocado por um título e parágrafos de uma linha só. */
const soParagrafos =
  (...paragrafos: Array<string | [string, Record<string, string>]>) =>
  (d: DocumentoDeAntes): DocumentoDeAntes => ({
    ...d,
    blocos: [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      ...paragrafos.map((p) => (typeof p === "string" ? { tipo: "paragrafo" as const, trechos: [{ texto: p }] } : { tipo: "paragrafo" as const, trechos: [{ texto: p[0] }], excecoes: p[1] })),
    ],
  });
/** A altura de cada linha que começa com as palavras dadas. */
const alturas = (pdf: Pdf, ...comecos: string[]) => comecos.map((c) => linhaDoTexto(pdf, c).y);
const distancias = (ys: number[]) => ys.slice(1).map((y, i) => Math.round((y - ys[i]) * 100) / 100);

describe("o espaço antes e depois do parágrafo (3n-2c, ideia 15)", () => {
  const PARAGRAFOS = ["Alfa um.", "Beta dois.", "Gama três.", "Delta quatro."];

  it("na ABNT e na APA, sem espaço: o código dos parágrafos não leva bloco (sai como antes)", async () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const m = montar(arquivo, {}, soParagrafos(...PARAGRAFOS));
      expect(m.typst).not.toContain("#block(above: ");
    }
  });

  it("6 pt antes e 12 pt depois no Texto: entre dois parágrafos, a linha mais os dois somados (18 pt), como no Word", async () => {
    const sem = distancias(alturas(await lerPdf(montarNoModeloDaPessoa("abnt.txt", [], soParagrafos(...PARAGRAFOS))), "Alfa", "Beta", "Gama", "Delta"));
    const com = distancias(
      alturas(
        await lerPdf(
          montarNoModeloDaPessoa(
            "abnt.txt",
            [
              ["texto", "espaço antes", "6 pt"],
              ["texto", "espaço depois", "12 pt"],
            ],
            soParagrafos(...PARAGRAFOS),
          ),
        ),
        "Alfa",
        "Beta",
        "Gama",
        "Delta",
      ),
    );
    for (let i = 0; i < sem.length; i++) expect(com[i] - sem[i]).toBeCloseTo(18, 0);
  });

  it("“só este”: 2 linhas antes de um parágrafo só; os outros ficam como estavam", async () => {
    const ys = (pdf: Pdf) => distancias(alturas(pdf, "Alfa", "Beta", "Gama", "Delta"));
    const sem = ys(await lerPdf(montar("abnt.txt", {}, soParagrafos(...PARAGRAFOS))));
    const com = ys(await lerPdf(montar("abnt.txt", {}, soParagrafos("Alfa um.", "Beta dois.", ["Gama três.", { "espaço antes": "2 linhas" }], "Delta quatro."))));
    expect(com[0]).toBeCloseTo(sem[0], 1);
    // Duas linhas da ABNT (1,5): 2 × 1,5 × 12 pt × 1,15 (a altura da linha simples) ≈ 41 pt a mais.
    expect(com[1] - sem[1]).toBeGreaterThan(30);
    expect(com[2]).toBeCloseTo(sem[2], 1);
  });

  it("o espaço do Texto não vaza: a citação longa e as palavras-chave têm o espaço delas escrito, nos três modelos", async () => {
    const { carregarModelo } = await import("../../scripts/prova-lib");
    const { valorEfetivo, deOndeVem } = await import("../modelos/herdar");
    for (const arquivo of ["abnt.txt", "apa.txt", "em-branco.txt"]) {
      const modelo = carregarModelo(arquivo);
      for (const [el, p] of [
        ["citacaoLonga", "espaço antes"],
        ["citacaoLonga", "espaço depois"],
        ["abertura.resumo.palavrasChave", "espaço antes"],
      ]) {
        expect(deOndeVem(modelo, el, p)).not.toBe("texto");
        expect(valorEfetivo(modelo, el, p)).toBeDefined();
      }
    }
  });
});

describe("a sub-lista sob o texto da alínea (3n-2c, decisão 38, item 7)", () => {
  /** Onde começa o pedaço que começa com o texto dado (o primeiro, da página do texto em diante). */
  const xDe = (pdf: Pdf, comeco: string) => pdf.slice(pdf.inicio).flatMap((p) => p.pedacos).find((x) => x.texto.startsWith(comeco))!;
  /** O marcador da linha da sub-lista: o pedaço mais à esquerda na altura de "escuta inicial". */
  const marcadorDaSub = (pdf: Pdf) => {
    const p = pdf.slice(pdf.inicio).find((pg) => pg.pedacos.some((x) => x.texto.includes("escuta inicial;")))!;
    const y = p.pedacos.find((x) => x.texto.includes("escuta inicial;"))!.y;
    return p.pedacos.filter((x) => Math.abs(x.y - y) < 1.5).sort((a, b) => a.x - b.x)[0];
  };

  it("ABNT, com a medida: a sub-lista entra o recuo a mais, e o código fica plano, como antes", async () => {
    const m = montar("abnt.txt");
    expect(m.typst).not.toMatch(/#alinea\([^\n]*\n#alinea\(0pt/);
  });

  it("“sob o texto da alínea”: o marcador da sub-lista fica embaixo da primeira letra do texto da alínea de cima", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["listas", "recuo a mais da sub-lista", "sob o texto da alínea"]]));
    const texto = xDe(pdf, "a discussão sobre o acolhimento");
    expect(marcadorDaSub(pdf).x).toBeCloseTo(texto.x, 0);
    // A alínea seguinte da lista de cima volta para o lugar dela.
    expect(xDe(pdf, "c)").x).toBeCloseTo(xDe(pdf, "b)").x, 0);
  });

  it("com um marcador mais largo (“1.”), a sub-lista acompanha a largura dele", async () => {
    const pdf = await lerPdf(
      montarNoModeloDaPessoa("abnt.txt", [
        ["listas", "recuo a mais da sub-lista", "sob o texto da alínea"],
        ["listas", "marcador sem sequência", "(1)"],
      ]),
    );
    expect(marcadorDaSub(pdf).x).toBeCloseTo(xDe(pdf, "a discussão sobre o acolhimento").x, 0);
  });
});

describe("os arquivos de antes da 3n-2c: o espaço do Texto fica onde valia, e o PDF sai igual", () => {
  /** Um .apud da versão dada com a cópia da APA em que o Texto escreve 6 pt antes e a citação longa e as palavras-chave o herdam (como nas cópias de antes). */
  const apudDaApaCom6pt = async (versao: number) => {
    const { modeloEmbutido } = await import("../modelos/embutidos");
    const { escreverArquivo } = await import("../arquivos/formato");
    const { documentoVazio } = await import("../documento/modelo");
    const json = JSON.parse(escreverArquivo({ nome: "x", modelo: modeloEmbutido("APA"), ajustes: {}, criadoEm: "2026-12-08T10:00:00.000Z", modificadoEm: "2026-12-08T10:00:00.000Z", documento: documentoVazio() }));
    const valores = json.modelo.valores;
    delete valores.citacaoLonga["espaço antes"];
    delete valores.citacaoLonga["espaço depois"];
    delete valores["abertura.resumo.palavrasChave"]["espaço antes"];
    valores.texto["espaço antes"] = { ...valores.texto["espaço antes"], valor: "6 pt" };
    // Um arquivo de antes da R3g-1 guarda a Abertura à parte e o texto sozinho em "blocos".
    json.documento.abertura = { blocos: [], guardados: [], semIdentificacao: false };
    json.documento.blocos = json.documento.blocos.filter((b: { repetido?: boolean }) => !b.repetido);
    json.versao = versao;
    json.documento.versao = versao;
    return JSON.stringify(json);
  };

  it("na cópia de um .apud da 44, a citação longa e as palavras-chave ficam com o espaço que herdavam, e o parágrafo, sem espaço", async () => {
    const { lerArquivo } = await import("../arquivos/formato");
    const { valorEfetivo } = await import("../modelos/herdar");
    const r = lerArquivo(await apudDaApaCom6pt(44));
    if (!r.ok) throw new Error(r.erro);
    const m = r.trabalho.modelo;
    expect(valorEfetivo(m, "citacaoLonga", "espaço antes")?.texto).toBe("6 pt");
    expect(valorEfetivo(m, "abertura.resumo.palavrasChave", "espaço antes")?.texto).toBe("6 pt");
    expect(valorEfetivo(m, "paragrafo", "espaço antes")?.texto).toBe("nenhuma");
    // A citação longa só tinha o "antes" herdado do Texto com valor; o "depois" (nenhuma) também fica escrito.
    expect(valorEfetivo(m, "citacaoLonga", "espaço depois")?.texto).toBe("nenhuma");
    // Num .apud da 45, o mesmo arquivo dá o espaço aos parágrafos: é a regra nova.
    const novo = lerArquivo(await apudDaApaCom6pt(45));
    if (!novo.ok) throw new Error(novo.erro);
    expect(valorEfetivo(novo.trabalho.modelo, "paragrafo", "espaço antes")?.texto).toBe("6 pt");
  });

  it("o .apudmodelo da 16 que escreve o espaço do Texto: o parágrafo fica sem espaço; a citação longa fica com ele, se o modelo vem da APA ou do Em branco", async () => {
    const { modeloDaPessoaCom } = await import("../../scripts/prova-lib");
    const { escreverArquivoDeModelo, lerArquivoDeModelo } = await import("../modelos/arquivo-de-modelo");
    const ler = (base: string, versao: number) => {
      const escrito = JSON.parse(escreverArquivoDeModelo(modeloDaPessoaCom(base, "Revista", [["texto", "espaço antes", "6 pt"]])));
      const lido = lerArquivoDeModelo(JSON.stringify({ ...escrito, versao }));
      if (!lido.ok) throw new Error(lido.erro);
      const d = lido.modelo.diferencas;
      return [d.get("paragrafo")?.get("espaço antes")?.texto, d.get("citacaoLonga")?.get("espaço antes")?.texto, d.get("abertura.resumo.palavrasChave")?.get("espaço antes")?.texto];
    };
    expect(ler("apa.txt", 16)).toEqual(["nenhuma", "6 pt", "6 pt"]);
    // A ABNT escreve o espaço da citação longa e das palavras-chave: elas não herdavam o do Texto.
    expect(ler("abnt.txt", 16)).toEqual(["nenhuma", undefined, undefined]);
    expect(ler("apa.txt", 17)).toEqual([undefined, undefined, undefined]);
  });
});

describe("o texto justificado vai até a margem direita (R27k)", () => {
  // Só palavras que não se partem: a linha natural mais comprida fica bem antes da margem.
  const FRASE = `Alfa ${"MMMMMMMM ".repeat(20).trim()}.`;
  /** Onde acaba a primeira linha do parágrafo que começa com "Alfa". */
  const fimDaLinha = async (...m: Parameters<typeof montarNoModeloDaPessoa>) => linhaDoTexto(await lerPdf(montarNoModeloDaPessoa(...m)), "Alfa").fim;
  const citacao = (d: DocumentoDeAntes): DocumentoDeAntes => ({ ...d, blocos: [{ tipo: "citacaoLonga", paragrafos: [[{ texto: FRASE }]] } as never] });

  it("no parágrafo com espaço antes ou depois, no de letra própria e na citação longa, como no parágrafo comum", async () => {
    const comum = await fimDaLinha("abnt.txt", [], soParagrafos(FRASE));
    expect(await fimDaLinha("abnt.txt", [], soParagrafos([FRASE, { "espaço antes": "6 pt" }]))).toBeCloseTo(comum, 0);
    expect(await fimDaLinha("abnt.txt", [], soParagrafos([FRASE, { tamanho: "11 pt" }]))).toBeCloseTo(comum, 0);
    expect(await fimDaLinha("abnt.txt", [], citacao)).toBeCloseTo(comum, 0);
  });

  it("nas referências justificadas e nas notas de fim que continuam na margem", async () => {
    const maior = (pdf: Pdf, desde: string) => {
      const p = [...pdf].reverse().find((x) => linhas(x).some((l) => l.texto.startsWith(desde)))!;
      const todas = linhas(p);
      return Math.max(...todas.slice(todas.findIndex((l) => l.texto.startsWith(desde)) + 1).filter((l) => l.texto.length > 60).map((l) => l.fim));
    };
    const comum = await fimDaLinha("abnt.txt", [], soParagrafos(FRASE));
    expect(maior(await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["referencias", "alinhamento", "justificado"]])), "REFERÊNCIAS")).toBeCloseTo(comum, 0);
    expect(maior(await lerPdf(montar("abnt.txt", { "sistema de chamada": "notas", "Nota de rodapé › lugar das notas": "no fim do trabalho", "Nota de rodapé › linhas seguintes": "na margem" })), "NOTAS")).toBeCloseTo(comum, 0);
  });

  it("e o parágrafo centralizado ou à direita, com espaço antes, vai para o lugar dele", async () => {
    const lugar = async (excecoes: Record<string, string>) => Math.round(linhaDoTexto(await lerPdf(montarNoModeloDaPessoa("abnt.txt", [], soParagrafos(["Alfa um.", excecoes]))), "Alfa").x);
    for (const alinhamento of ["centralizado", "à direita"]) expect(await lugar({ alinhamento, "espaço antes": "6 pt" })).toBe(await lugar({ alinhamento }));
  });

  it("o recuo da primeira linha fica, com o espaço, a letra ou a entrelinha próprios, como no Word", async () => {
    const comeco = async (excecoes?: Record<string, string>) => linhaDoTexto(await lerPdf(montarNoModeloDaPessoa("abnt.txt", [], soParagrafos(excecoes ? [FRASE, excecoes] : FRASE))), "Alfa").x;
    const comum = await comeco();
    const casos: Record<string, string>[] = [{ "espaço antes": "6 pt" }, { "espaço depois": "6 pt" }, { tamanho: "11 pt" }, { tamanho: "14 pt" }, { entrelinha: "1" }, { "espaço antes": "6 pt", tamanho: "11 pt" }, { "espaço antes": "6 pt", tamanho: "14 pt" }, { "espaço antes": "6 pt", entrelinha: "1" }];
    for (const c of casos) expect([JSON.stringify(c), Math.round(await comeco(c))]).toEqual([JSON.stringify(c), Math.round(comum)]);
  });
});
