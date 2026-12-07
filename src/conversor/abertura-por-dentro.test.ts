// 3n-1b: a Abertura por dentro. A posição da dedicatória e da epígrafe, a
// epígrafe no texto, a página em branco (no texto e na Abertura) e a capa e a
// folha de rosto em PDF. Os testes leem o PDF que o Typst
// monta (scripts/pdf-de-teste.ts): o texto e o lugar de cada pedaço.

import { describe, expect, it } from "vitest";
import { CM, compilador, inicioDoTexto, LARGURA_A4, lerPdf, linhaQueComeca, linhas, montar, textoDa, type PaginaDoPdf, type Pdf } from "../../scripts/pdf-de-teste";
import type { Bloco, BlocoDaAbertura, Documento, Imagem } from "../documento/modelo";

/** A altura da folha A4, em pontos. */
const ALTURA_A4 = 841.89;

/** A página do PDF em que um texto aparece. */
const paginaCom = (pdf: Pdf, texto: string) => pdf.findIndex((p) => textoDa(p).includes(texto));

/** O número da página, no alto à direita (ABNT), ou undefined. */
const numeroDaPagina = (p: PaginaDoPdf) => {
  const n = p.pedacos.find((x) => /^\d+$/.test(x.texto.trim()) && x.y < 3 * CM && x.x > LARGURA_A4 - 3 * CM);
  return n ? Number(n.texto) : undefined;
};

/** O documento com um bloco a mais logo depois do primeiro parágrafo do texto. */
const comBlocoDepoisDoPrimeiroParagrafo = (bloco: Bloco) => (d: Documento) => {
  const i = d.blocos.findIndex((b) => b.tipo === "paragrafo");
  return { ...d, blocos: [...d.blocos.slice(0, i + 1), bloco, ...d.blocos.slice(i + 1)] };
};

describe("a posição da dedicatória e da epígrafe (3n-1b, ideia 17)", () => {
  const DEDICATORIA = "Às equipes dos serviços de saúde mental";

  it("embaixo e recuada à direita (o valor de todos os modelos): o código de sempre, no pé da folha, do meio para a direita", async () => {
    const { typst } = montar("abnt.txt");
    expect(typst).toContain("align(bottom, pad(left: 50%, {");
    const pdf = await lerPdf(montar("abnt.txt"));
    const linha = linhaQueComeca(pdf[paginaCom(pdf, DEDICATORIA)], DEDICATORIA)!;
    expect(linha.y).toBeGreaterThan(ALTURA_A4 / 2);
    expect(linha.x).toBeGreaterThan(LARGURA_A4 / 2 - CM);
  });

  it("em cima, no meio e embaixo: sem o recuo, na margem esquerda, na altura pedida", async () => {
    const altura = async (posicao: string) => {
      const pdf = await lerPdf(montar("abnt.txt", { "Abertura › Dedicatória › posição": posicao }));
      return linhaQueComeca(pdf[paginaCom(pdf, DEDICATORIA)], DEDICATORIA)!;
    };
    const [cima, meio, baixo] = [await altura("em cima"), await altura("no meio"), await altura("embaixo")];
    for (const l of [cima, meio, baixo]) expect(l.x).toBeCloseTo(3 * CM, 0);
    expect(cima.y).toBeLessThan(5 * CM);
    expect(Math.abs(meio.y - ALTURA_A4 / 2)).toBeLessThan(3 * CM);
    expect(baixo.y).toBeGreaterThan(ALTURA_A4 - 6 * CM);
  });

  it("a epígrafe tem a regra dela, separada da dedicatória", () => {
    const { typst } = montar("abnt.txt", { "Abertura › Epígrafe › posição": "em cima" });
    expect(typst).toContain("align(top, {");
    expect(typst).toContain("align(bottom, pad(left: 50%, {");
  });
});

describe("a epígrafe no começo de um capítulo (3n-1b, decisão 38 item 8)", () => {
  const epigrafe: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: "A clínica começa pela escuta." }]], autoria: "Autora Fictícia" };

  it("sai na ordem do texto, recuada do meio, com a autoria à direita, na mesma página do capítulo", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo(epigrafe)));
    const i = paginaCom(pdf, "A clínica começa pela escuta.");
    expect(i).toBeGreaterThanOrEqual(inicioDoTexto(pdf));
    const frase = linhaQueComeca(pdf[i], "A clínica começa")!;
    const autoria = linhaQueComeca(pdf[i], "Autora Fictícia")!;
    expect(frase.x).toBeGreaterThan(LARGURA_A4 / 2 - CM);
    expect(autoria.fim).toBeCloseTo(LARGURA_A4 - 2 * CM, 0);
    expect(autoria.y).toBeGreaterThan(frase.y);
  });

  it("vazia, não sai; sem o bloco, o código não muda", () => {
    const vazia = montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo({ tipo: "epigrafe", paragrafos: [[]], autoria: " " })).typst;
    expect(vazia).toBe(montar("abnt.txt").typst);
  });

  it("sem a autoria no modelo, a autoria não sai; com a posição sem recuo, fica na largura do texto", async () => {
    const pdf = await lerPdf(montar("abnt.txt", { "Abertura › Epígrafe › autoria": "não", "Abertura › Epígrafe › posição": "em cima" }, comBlocoDepoisDoPrimeiroParagrafo(epigrafe)));
    const i = paginaCom(pdf, "A clínica começa pela escuta.");
    expect(textoDa(pdf[i])).not.toContain("Autora Fictícia");
    expect(linhaQueComeca(pdf[i], "A clínica começa")!.x).toBeCloseTo(3 * CM, 0);
  });
});

describe("a página em branco no texto (3n-1b, ideia 22)", () => {
  /** A página em branco do PDF (sem nenhum texto, depois do começo do texto) e as vizinhas. */
  const emBranco = (pdf: Pdf) => {
    const i = pdf.findIndex((p, k) => k > inicioDoTexto(pdf) && linhas(p).length === 0);
    return { i, antes: numeroDaPagina(pdf[i - 1]), depois: numeroDaPagina(pdf[i + 1]) };
  };

  it("uma página vazia de verdade, sem o número, que conta: a seguinte pula um número", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo({ tipo: "paginaEmBranco" })));
    // Uma página vazia só (o texto de depois começa na seguinte, e o resto do texto pode ocupar uma página a mais).
    expect(pdf.filter((p, k) => k > inicioDoTexto(pdf) && linhas(p).length === 0)).toHaveLength(1);
    const { i, antes, depois } = emBranco(pdf);
    expect(i).toBeGreaterThan(0);
    expect(pdf[i].pedacos).toEqual([]);
    expect(depois).toBe(antes! + 2);
  });

  it("“mostrar o número”: a página em branco leva o número dela", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo({ tipo: "paginaEmBranco", mostrarNumero: true })));
    const i = pdf.findIndex((p, k) => k > inicioDoTexto(pdf) && linhas(p).length === 1 && numeroDaPagina(p) !== undefined);
    expect(numeroDaPagina(pdf[i])).toBe(numeroDaPagina(pdf[i - 1])! + 1);
  });

  it("“não contar”: só de frente, a seguinte continua a contagem; em frente e verso, toda folha conta", async () => {
    const naoConta: Bloco = { tipo: "paginaEmBranco", contar: false };
    const soDeFrente = emBranco(await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo(naoConta))));
    expect(soDeFrente.depois).toBe(soDeFrente.antes! + 1);
    const { typst } = montar("abnt.txt", { "Página › impressão": "frente e verso" }, comBlocoDepoisDoPrimeiroParagrafo(naoConta));
    expect(typst).not.toContain("n => n - 1");
  });
});

/** O documento com um bloco a mais na Abertura, logo depois do bloco do tipo dado. */
const comNaAberturaDepoisDe = (tipo: string, bloco: BlocoDaAbertura) => (d: Documento) => {
  const i = d.abertura.blocos.findIndex((b) => b.tipo === tipo);
  return { ...d, abertura: { ...d.abertura, blocos: [...d.abertura.blocos.slice(0, i + 1), bloco, ...d.abertura.blocos.slice(i + 1)] } };
};

/** Um PDF de uma página do tamanho A4, feito pelo próprio Typst, com um texto no meio. */
function pdfPronto(id: string, texto: string): Imagem {
  const r = compilador.compile({ mainFileContent: `#set page(paper: "a4")\n#align(center + horizon)[${texto}]` });
  return { id, formato: "pdf", dados: Buffer.from(compilador.pdf(r.result!)).toString("base64"), nome: `${id}.pdf`, largura: 595, altura: 842 };
}

const comImagens = (...imagens: Imagem[]) => (d: Documento) => ({ ...d, imagens: [...d.imagens, ...imagens] });
const em = (...mudancas: ((d: Documento) => Documento)[]) => (d: Documento) => mudancas.reduce((x, f) => f(x), d);

describe("a página em branco da Abertura, um bloco solto (3n-1b, ideia 22)", () => {
  const ROSTO = "Trabalho apresentado à disciplina";

  it("entre a capa e a folha de rosto: uma página vazia, que não conta (como a capa), também em frente e verso", async () => {
    for (const ajustes of [{}, { "Página › impressão": "frente e verso" }] as Record<string, string>[]) {
      const sem = await lerPdf(montar("abnt.txt", ajustes));
      const pdf = await lerPdf(montar("abnt.txt", ajustes, comNaAberturaDepoisDe("capa", { tipo: "paginaEmBranco" })));
      expect(pdf.length).toBe(sem.length + (Object.keys(ajustes).length ? 2 : 1));
      expect(linhas(pdf[1])).toHaveLength(0);
      expect(textoDa(pdf[Object.keys(ajustes).length ? 4 : 2])).toContain(ROSTO);
      // O texto começa com o mesmo número: a página em branco ficou fora da contagem.
      expect(numeroDaPagina(pdf[inicioDoTexto(pdf)])).toBe(numeroDaPagina(sem[inicioDoTexto(sem)]));
    }
  });

  it("depois da folha de rosto, conta: o texto começa um número adiante; a página não mostra o número", async () => {
    const sem = await lerPdf(montar("abnt.txt", { "Página › Número da página › mostrar desde": "primeira página contada" }));
    const pdf = await lerPdf(montar("abnt.txt", { "Página › Número da página › mostrar desde": "primeira página contada" }, comNaAberturaDepoisDe("dedicatoria", { tipo: "paginaEmBranco" })));
    expect(numeroDaPagina(pdf[inicioDoTexto(pdf)])).toBe(numeroDaPagina(sem[inicioDoTexto(sem)])! + 1);
    const i = paginaCom(pdf, "Às equipes dos serviços de saúde mental") + 1;
    expect(pdf[i].pedacos).toEqual([]);
    expect(numeroDaPagina(pdf[i + 1])).toBe(numeroDaPagina(pdf[i - 1])! + 2);
  });

  it("com um PDF pronto, a página mostra o PDF, na página inteira", async () => {
    const pronto = pdfPronto("folha-pronta", "Folha que a pessoa trouxe pronta");
    const pdf = await lerPdf(montar("abnt.txt", {}, em(comImagens(pronto), comNaAberturaDepoisDe("capa", { tipo: "paginaEmBranco", pdf: pronto.id }))));
    expect(textoDa(pdf[1])).toContain("Folha que a pessoa trouxe pronta");
    const linha = linhaQueComeca(pdf[1], "Folha que a pessoa")!;
    expect(Math.abs(linha.y - ALTURA_A4 / 2)).toBeLessThan(CM);
  });
});

describe("a capa e a folha de rosto em PDF (3n-1b, ideia 2)", () => {
  it("o PDF sai no lugar da folha montada, na página inteira; a contagem e o resto não mudam", async () => {
    const capa = pdfPronto("capa-pronta", "Capa feita no Canva");
    const rosto = pdfPronto("rosto-pronto", "Folha de rosto feita no Word");
    const comPdf = (tipo: string, id: string) => (d: Documento) => ({
      ...d,
      abertura: { ...d.abertura, blocos: d.abertura.blocos.map((b) => (b.tipo === tipo ? { ...b, pdf: id } : b)) },
    });
    const sem = await lerPdf(montar("abnt.txt"));
    const pdf = await lerPdf(montar("abnt.txt", {}, em(comImagens(capa, rosto), comPdf("capa", capa.id), comPdf("folhaDeRosto", rosto.id))));
    expect(pdf.length).toBe(sem.length);
    expect(textoDa(pdf[0])).toContain("Capa feita no Canva");
    expect(textoDa(pdf[0])).not.toContain(textoDa(sem[0]).slice(0, 20));
    expect(textoDa(pdf[1])).toContain("Folha de rosto feita no Word");
    expect(numeroDaPagina(pdf[inicioDoTexto(pdf)])).toBe(numeroDaPagina(sem[inicioDoTexto(sem)]));
  });

  it("um PDF que sumiu do arquivo: a folha montada volta", () => {
    const comSumido = (d: Documento) => ({ ...d, abertura: { ...d.abertura, blocos: d.abertura.blocos.map((b) => (b.tipo === "capa" ? { ...b, pdf: "sumiu" } : b)) } });
    expect(montar("abnt.txt", {}, comSumido).typst).toBe(montar("abnt.txt").typst);
  });
});

describe("a folha que separa os apêndices e os anexos (3n-1b, ideia 22; reabre a decisão 22)", () => {
  const comPartes = (d: Documento): Documento => ({
    ...d,
    blocos: [
      ...d.blocos,
      { tipo: "apendice", trechos: [{ texto: "Roteiro da entrevista" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Primeira pergunta do roteiro." }] },
      { tipo: "apendice", trechos: [{ texto: "Termo de consentimento" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Texto do termo." }] },
      { tipo: "anexo", trechos: [{ texto: "Parecer do comitê" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Texto do parecer." }] },
    ],
  });
  const LIGADA = { "Depois do texto › Apêndice › folha que separa": "sim", "Depois do texto › Anexo › folha que separa": "sim" };

  it("desligada em todos os modelos: o código de sempre", () => {
    expect(montar("abnt.txt", {}, comPartes).typst).not.toContain("APÊNDICES");
  });

  it("ligada: uma folha só com a palavra, no meio, antes do primeiro apêndice e do primeiro anexo; conta e fica fora do sumário", async () => {
    const sem = await lerPdf(montar("abnt.txt", {}, comPartes));
    const pdf = await lerPdf(montar("abnt.txt", LIGADA, comPartes));
    expect(pdf.length).toBe(sem.length + 2);
    for (const [palavra, seguinte] of [["APÊNDICES", "APÊNDICE A"], ["ANEXOS", "ANEXO A"]]) {
      const i = pdf.findIndex((p) => linhas(p).some((l) => l.texto === palavra));
      expect(i, palavra).toBeGreaterThan(0);
      const linha = linhaQueComeca(pdf[i], palavra)!;
      expect(Math.abs(linha.y - ALTURA_A4 / 2)).toBeLessThan(2 * CM);
      expect(Math.abs((linha.x + linha.fim) / 2 - (3 * CM + (LARGURA_A4 - 2 * CM)) / 2)).toBeLessThan(CM);
      // Conta: o número da folha é o seguinte ao da página de antes, e a parte começa na página seguinte.
      expect(numeroDaPagina(pdf[i])).toBe(numeroDaPagina(pdf[i - 1])! + 1);
      expect(textoDa(pdf[i + 1])).toContain(seguinte);
    }
    // Fora do sumário: o sumário não ganha linha nova.
    const sumario = (x: Pdf) => linhas(x[paginaCom(x, "SUMÁRIO")]).length;
    expect(sumario(pdf)).toBe(sumario(sem));
  });

  it("“número: não aparece”: a folha conta, mas não mostra o número; só um segundo apêndice não ganha outra folha", async () => {
    const pdf = await lerPdf(montar("abnt.txt", { ...LIGADA, "Depois do texto › Apêndice › folha que separa, número": "não aparece" }, comPartes));
    const i = paginaCom(pdf, "APÊNDICES");
    expect(numeroDaPagina(pdf[i])).toBeUndefined();
    expect(numeroDaPagina(pdf[i + 1])).toBe(numeroDaPagina(pdf[i - 1])! + 2);
    expect(pdf.filter((p) => textoDa(p).includes("APÊNDICES"))).toHaveLength(1);
  });
});

describe("a folha de aprovação da faculdade (3n-1b, decisão 38, itens 2, 3 e 6)", () => {
  const FRASE = "Este Trabalho foi julgado adequado e aprovado pelo Curso de Psicologia";
  const comFolhaDaUnivali = (d: Documento): Documento => {
    const i = d.abertura.blocos.findIndex((b) => b.tipo === "folhaDeRosto");
    const folha: BlocoDaAbertura = {
      tipo: "folhaDeAprovacao",
      faixas: {
        topo: [{ tipo: "dado", campo: "autores" }],
        meio: [
          { tipo: "dado", campo: "titulo" },
          { tipo: "dado", campo: "subtitulo" },
          { tipo: "dado", campo: "natureza" },
          { tipo: "dado", campo: "areaDeConcentracao" },
          { tipo: "dado", campo: "dataDeAprovacao" },
        ],
        pe: [{ tipo: "dado", campo: "banca" }],
      },
    };
    return {
      ...d,
      dados: {
        ...d.dados,
        textoDaFolhaDeAprovacao: `${FRASE}, da Universidade do Vale do Itajaí.`,
        areaDeConcentracao: "Psicologia Clínica",
        dataDeAprovacao: { ano: 2026, mes: 12, dia: 10 },
        banca: [{ orientador: true, titulacao: "Profa. Dra.", instituicao: "UNIVALI" }],
      },
      abertura: { ...d.abertura, blocos: [...d.abertura.blocos.slice(0, i + 1), folha, ...d.abertura.blocos.slice(i + 1)] },
    };
  };
  const UNIVALI = {
    "Abertura › Peças › Título › subtítulo": "na linha de baixo",
    "Abertura › Peças › Data de aprovação › cidade antes da data": "sim",
    "Abertura › Peças › Banca › função": "na linha de baixo",
    "Abertura › Peças › Banca › instituição": "na linha do nome",
  };

  it("as regras de hoje: a folha mostra a frase da faculdade no lugar da natureza; o resto como antes", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comFolhaDaUnivali));
    const folha = pdf[paginaCom(pdf, FRASE)];
    expect(textoDa(folha)).not.toContain("Trabalho apresentado à disciplina");
    expect(textoDa(folha)).toContain("Área de concentração: Psicologia Clínica");
    expect(textoDa(folha)).toContain("Aprovado em: 10 de dezembro de 2026");
    expect(linhaQueComeca(folha, "Profa. Dra. Marta Ribeiro")!.texto).toBe("Profa. Dra. Marta Ribeiro – Orientador(a)");
    expect(textoDa(folha)).toContain("UNIVALI");
    // A folha de rosto continua com a natureza.
    expect(paginaCom(pdf, "Trabalho apresentado à disciplina")).toBeGreaterThanOrEqual(0);
  });

  it("como a Univali: o subtítulo embaixo, a cidade antes da data e a instituição na linha do nome, com a função embaixo", async () => {
    const pdf = await lerPdf(montar("abnt.txt", UNIVALI, comFolhaDaUnivali));
    const folha = pdf[paginaCom(pdf, FRASE)];
    const ls = linhas(folha).map((l) => l.texto);
    const titulo = ls.findIndex((l) => /acolhimento em saúde mental ?:$/i.test(l));
    expect(titulo, ls.join(" | ")).toBeGreaterThanOrEqual(0);
    expect(ls[titulo + 1]).toMatch(/^relato de uma experiência de estágio$/i);
    expect(textoDa(folha)).toContain("Aprovado em: Itajaí, 10 de dezembro de 2026");
    const nome = ls.indexOf("Profa. Dra. Marta Ribeiro – UNIVALI");
    expect(nome, ls.join(" | ")).toBeGreaterThanOrEqual(0);
    expect(ls[nome + 1]).toBe("Orientador(a)");
  });
});

describe("o artigo em ABNT (3n-1b, NBR 6022; decisão 38, item 9)", () => {
  const comoArtigo = (d: Documento): Documento => ({
    ...d,
    dados: {
      ...d.dados,
      tipo: "artigo",
      dataDeSubmissao: { ano: 2026, mes: 9, dia: 1 },
      dataDeAprovacao: { ano: 2026, mes: 11, dia: 20 },
      identificacaoEDisponibilidade: "Disponível em: https://revista.exemplo.org/artigo/42",
    },
    abertura: {
      ...d.abertura,
      blocos: [
        {
          tipo: "paginaDeTitulo",
          faixas: {
            topo: [
              { tipo: "dado", campo: "titulo" },
              { tipo: "dado", campo: "subtitulo" },
              { tipo: "dado", campo: "tituloEmOutroIdioma" },
              { tipo: "dado", campo: "autores" },
              { tipo: "dado", campo: "datasDeSubmissaoEAprovacao" },
              { tipo: "dado", campo: "identificacaoEDisponibilidade" },
            ],
            meio: [],
            pe: [],
          },
        },
        ...d.abertura.blocos.filter((b) => b.tipo === "resumo").map((b) => ({ ...b, excecoes: { "página nova": "não" } }) as BlocoDaAbertura),
      ],
    },
  });
  const AJUSTES = { "Abertura › Página de título › ocupa uma página própria": "não" };
  const TITULO_EN = "Welcoming in mental health: an internship experience report";

  it("o texto começa logo depois do resumo, na mesma página (a regra “menos em artigo” da ABNT)", async () => {
    const pdf = await lerPdf(montar("abnt.txt", AJUSTES, comoArtigo, true));
    const resumo = paginaCom(pdf, "ABSTRACT");
    expect(resumo).toBeGreaterThanOrEqual(0);
    expect(inicioDoTexto(pdf)).toBe(resumo);
    // No Em branco (e num trabalho que não é artigo), o texto continua numa página nova.
    const tcc = await lerPdf(montar("abnt.txt", AJUSTES, (d) => ({ ...comoArtigo(d), dados: { ...comoArtigo(d).dados, tipo: "tcc" } }), true));
    expect(inicioDoTexto(tcc)).toBe(paginaCom(tcc, "ABSTRACT") + 1);
    const naoNoModelo = await lerPdf(montar("abnt.txt", { ...AJUSTES, "Abertura › texto em página nova": "sim" }, comoArtigo, true));
    expect(inicioDoTexto(naoNoModelo)).toBe(paginaCom(naoNoModelo, "ABSTRACT") + 1);
  });

  it("o título em outro idioma logo abaixo do título (e o resumo não o repete), as datas e a identificação", async () => {
    const pdf = await lerPdf(montar("abnt.txt", AJUSTES, comoArtigo, true));
    const primeira = textoDa(pdf[0]);
    expect(primeira).toContain(TITULO_EN);
    expect(primeira).toContain("Data de submissão: 1 de setembro de 2026");
    expect(primeira).toContain("Data de aprovação: 20 de novembro de 2026");
    expect(primeira).toContain("Disponível em: https://revista.exemplo.org/artigo/42");
    expect(pdf.filter((p) => textoDa(p).includes(TITULO_EN))).toHaveLength(1);
    // Sem a peça, o resumo em inglês mostra o título, como antes.
    const semPeca = (d: Documento) => {
      const a = comoArtigo(d);
      const [titulo, ...resto] = a.abertura.blocos;
      if (titulo.tipo !== "paginaDeTitulo" || !titulo.faixas) throw new Error("sem página de título");
      return { ...a, abertura: { ...a.abertura, blocos: [{ ...titulo, faixas: { ...titulo.faixas, topo: titulo.faixas.topo.filter((p) => p.tipo !== "dado" || p.campo !== "tituloEmOutroIdioma") } }, ...resto] } };
    };
    const comResumo = await lerPdf(montar("abnt.txt", AJUSTES, semPeca, true));
    expect(textoDa(comResumo[paginaCom(comResumo, "ABSTRACT")])).toContain(TITULO_EN);
  });
});
