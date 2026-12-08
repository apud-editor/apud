// A forma resolvida (6a-1b): as citações, as notas, as listas, as figuras e
// tabelas, a lista de referências e o que vem depois do texto, nos três
// modelos (ABNT, APA, Em branco), com o "só este" e no idioma do trabalho,
// sem passar pelo Typst. São os valores que o conversor do Typst escreve no
// PDF e que o do Word vai ler.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypst } from "../conversor/typst";
import { documentoVazio, type CitacaoLonga, type Documento, type Figura, type Tabela } from "../documento/modelo";
import { formaResolvida } from ".";
import { paragrafosDaCitacaoNoWord } from "./citacoes";
import { letraDaAlinea } from "./listas";

const norma = (arquivo: string, ajustes: Record<string, string> = {}) => carregarNorma(arquivo, ajustes).modelo;
const abnt = formaResolvida(norma("abnt.txt"));
const apa = formaResolvida(norma("apa.txt"));
const branco = formaResolvida(carregarModelo("em-branco.txt"));
const cm = (numero: number) => ({ numero, unidade: "cm" });
const pt = (numero: number) => ({ numero, unidade: "pt" });
const t = (texto: string) => [{ texto }];

describe("a citação longa", () => {
  it("ABNT: recuo de 4 cm, 10 pt, simples, uma linha antes e depois, o ponto depois da chamada", () => {
    expect(abnt.citacoes.longa).toEqual({
      recuo: cm(4),
      tamanho: pt(10),
      entrelinha: 1,
      espacoAntes: { linhas: 1 },
      espacoDepois: { linhas: 1 },
      ponto: "depois",
      recuoDosSeguintes: cm(0),
    });
  });

  it("APA: em bloco, recuo de 1,27 cm, 12 pt, dupla, o ponto antes da chamada e os parágrafos seguintes recuados", () => {
    expect(apa.citacoes.longa).toMatchObject({ recuo: cm(1.27), tamanho: pt(12), entrelinha: 2, ponto: "antes", recuoDosSeguintes: cm(1.27) });
    expect(apa.citacoes.longa.alinhamento).toBeUndefined();
  });

  it("Em branco: recuo de 4 cm, no tamanho do texto, sem espaço, o ponto como a pessoa escreveu", () => {
    expect(branco.citacoes.longa).toMatchObject({ recuo: cm(4), tamanho: pt(12), entrelinha: 1, espacoAntes: { linhas: 0 }, ponto: undefined });
  });

  it("só esta: o recuo de 3 cm e o alinhamento centralizado valem para a citação; o resto fica", () => {
    const propria = abnt.citacoes.daCitacao({ "recuo à esquerda": "3 cm", alinhamento: "centralizado" });
    expect(propria).toMatchObject({ recuo: cm(3), alinhamento: "centralizado", tamanho: pt(10) });
    // O alinhamento igual ao do texto, mas escolhido "só esta", também é da citação.
    expect(abnt.citacoes.daCitacao({ alinhamento: "justificado" }).alinhamento).toBe("justificado");
  });

  it("o destaque seu: na APA, “[ênfase adicionada]” depois do trecho; na ABNT e no Em branco, em outro lugar", () => {
    expect(apa.citacoes.enfase).toBe("[ênfase adicionada]");
    expect(abnt.citacoes.enfase).toBeUndefined();
    expect(branco.citacoes.enfase).toBeUndefined();
  });

  it("para o Word: os parágrafos da citação, o primeiro sem recuo e os seguintes com o recuo dos seguintes (os vazios não saem)", () => {
    const b: CitacaoLonga = { tipo: "citacaoLonga", paragrafos: [t("Um."), t(" "), t("Dois.")] };
    expect(paragrafosDaCitacaoNoWord(b, apa.modelo).map((p) => p.primeiraLinha)).toEqual([0, 1.27]);
    expect(paragrafosDaCitacaoNoWord({ ...b, excecoes: { "recuo dos parágrafos seguintes": "2 cm" } }, apa.modelo).map((p) => p.primeiraLinha)).toEqual([0, 2]);
  });
});

describe("as notas", () => {
  it("nos três modelos: 10 pt, simples, filete de 5 cm, no pé da página, numeração contínua", () => {
    for (const f of [abnt, apa, branco]) {
      expect(f.notas).toMatchObject({ tamanho: pt(10), entrelinha: 1, filete: cm(5), lugar: "pe", numeracao: "continua", latinas: false, etiquetas: false });
    }
  });

  it("as linhas seguintes sob a primeira letra só na ABNT", () => {
    expect([abnt.notas.sobAPrimeiraLetra, apa.notas.sobAPrimeiraLetra, branco.notas.sobAPrimeiraLetra]).toEqual([true, false, false]);
  });

  it("só esta: a nota em 9 pt e espaço 1,5; as outras ficam", () => {
    expect(abnt.notas.daNota({ tamanho: "9 pt", entrelinha: "1,5" })).toEqual({ tamanho: pt(9), entrelinha: 1.5 });
    expect(abnt.notas.daNota({})).toEqual({ tamanho: pt(10), entrelinha: 1 });
  });

  it("no sistema de notas, com as latinas e as notas no fim do trabalho: a numeração contínua e as marcas para as latinas", () => {
    const f = formaResolvida(norma("abnt.txt", { "sistema de chamada": "notas", "expressões latinas": "só em notas de referência", "Nota de rodapé › lugar das notas": "no fim do trabalho" }));
    expect(f.notas).toMatchObject({ lugar: "trabalho", numeracao: "continua", latinas: true, etiquetas: true });
  });
});

describe("as listas", () => {
  it("ABNT: alíneas a), b), sub-alínea com travessão, recuo de 1,25 cm, como o texto", () => {
    const l = abnt.listas;
    expect([l.marcador(true, 0, 0), l.marcador(false, 0, 1), l.marcador(true, 1, 0)]).toEqual(["a)", "b)", "—"]);
    expect(l).toMatchObject({ recuo: cm(1.25), recuoSub: cm(1.25), sobOTexto: false, alinhamento: "justificado", entrelinha: 1.5 });
  });

  it("APA: 1. em sequência e • sem sequência, recuo de 1,27 cm, dupla, à esquerda", () => {
    const l = apa.listas;
    expect([l.marcador(true, 0, 2), l.marcador(false, 0, 0), l.marcador(true, 1, 0)]).toEqual(["3.", "•", "1."]);
    expect(l).toMatchObject({ recuo: cm(1.27), alinhamento: "à esquerda", entrelinha: 2 });
  });

  it("Em branco: 1. e •, recuo de 1,25 cm, simples", () => {
    expect([branco.listas.marcador(true, 0, 0), branco.listas.marcador(false, 0, 0)]).toEqual(["1.", "•"]);
    expect(branco.listas).toMatchObject({ recuo: cm(1.25), entrelinha: 1 });
  });

  it("só esta: outro recuo e a sub-lista sob o texto da alínea (sem a medida a mais)", () => {
    const l = abnt.listas.daLista({ "recuo à esquerda": "2 cm", "recuo a mais da sub-lista": "sob o texto da alínea" });
    expect(l).toMatchObject({ recuo: cm(2), sobOTexto: true, recuoSub: pt(0) });
  });

  it("as letras das alíneas seguem depois do z: aa, ab", () => {
    expect([0, 1, 25, 26, 27].map(letraDaAlinea)).toEqual(["a", "b", "z", "aa", "ab"]);
  });
});

describe("as figuras e tabelas", () => {
  it("ABNT: “Figura 1 – Título” em cima, a fonte em 10 pt simples, na largura da ilustração; a tabela do IBGE, que continua com “(continua)”", () => {
    const il = abnt.ilustracoes;
    expect(il).toMatchObject({ separador: " – ", tituloNaLinhaDeBaixo: false, rotuloDaFonte: "Fonte:", tamanhoDoRodape: pt(10), entrelinhaDoRodape: 1, naLarguraDaIlustracao: true, centralizada: true });
    expect(il.legenda).toEqual({ identificacaoEmbaixo: false, alinhamentoDaIdentificacao: "à esquerda", alinhamentoDaFonte: "à esquerda" });
    expect(il.tabela).toMatchObject({ fiosDoIBGE: true, alinharCelulas: true, naLarguraDoConteudo: true, entrelinha: 1 });
    expect(il.tabela.continuidade).toEqual({ continua: "(continua)", continuacao: "(continuação)", conclusao: "(conclusão)", direita: true });
  });

  it("APA: “Figura 1” em negrito e o título em itálico na linha de baixo, a fonte dentro da nota, dupla, na largura do texto", () => {
    const il = apa.ilustracoes;
    expect(il).toMatchObject({ destaqueDoNumero: { negrito: true }, destaqueDoTitulo: { italico: true }, tituloNaLinhaDeBaixo: true, fonteDentroDaNota: true, entrelinhaDaIdentificacao: 2, naLarguraDaIlustracao: false });
    expect(il.tabela).toMatchObject({ fiosDoIBGE: true, naLarguraDoConteudo: false, entrelinha: 2, continuidade: null });
  });

  it("Em branco: a tabela com todos os fios, na largura do texto", () => {
    expect(branco.ilustracoes.tabela).toMatchObject({ fiosDoIBGE: false, alinharCelulas: false, naLarguraDoConteudo: false, continuidade: null });
  });

  it("só esta: a figura à esquerda; a tabela com todos os fios e em 10 pt; o quadro lê o elemento dele", () => {
    const figura: Figura = { tipo: "figura", imagem: "foto", titulo: t("Uma"), fonte: [], excecoes: { posição: "à esquerda" } };
    expect(abnt.ilustracoes.doBloco(figura)).toMatchObject({ centralizada: false });
    expect(abnt.ilustracoes.doBloco(figura).tabela).toBeUndefined();
    const tabela: Tabela = { tipo: "tabela", titulo: t("Uma"), fonte: [], cabecalho: 1, linhas: [[t("a")]], excecoes: { fios: "todos os fios", tamanho: "10 pt" } };
    expect(abnt.ilustracoes.doBloco(tabela).tabela).toMatchObject({ fiosDoIBGE: false, tamanho: pt(10), naLarguraDoConteudo: true });
    // O quadro (3l-1) é fechado nas laterais: todos os fios, sem a continuidade da Tabela.
    expect(abnt.ilustracoes.doBloco({ ...tabela, especie: "quadro", excecoes: undefined }).tabela).toMatchObject({ fiosDoIBGE: false });
  });

  it("a largura do texto, para a figura sem largura: o papel menos as margens (A4 com as da ABNT, 16 cm; APA, 15,92 cm)", () => {
    expect(abnt.ilustracoes.larguraDoTexto).toBe(16);
    expect(apa.ilustracoes.larguraDoTexto).toBeCloseTo(15.92, 6);
  });

  // Erro achado na 6a-1: a largura do texto era contada com o papel A4 (21 cm) também no Carta (21,59 cm).
  it("no papel Carta, a largura do texto é a do Carta (21,59 − 3 − 2 = 16,59 cm), e a figura sem largura sai por ela", () => {
    const carta = norma("abnt.txt", { "Página › papel": "Carta" });
    expect(formaResolvida(carta).ilustracoes.larguraDoTexto).toBeCloseTo(16.59, 6);
    // Uma imagem de 302 px (8 cm, a 96 pontos por polegada): 49,9% de 16 cm, 48,2% de 16,59 cm.
    const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DAwPAfAAcAAf9+CLHQAAAAAElFTkSuQmCC";
    const doc: Documento = {
      ...documentoVazio(),
      imagens: [{ id: "foto", formato: "png", dados: PNG, largura: 302 }],
      blocos: [{ tipo: "figura", imagem: "foto", titulo: t("Uma figura"), fonte: t("O autor") }],
    };
    expect(documentoParaTypst(doc, carta)).toContain("block(width: 48.2%)");
    expect(documentoParaTypst(doc, norma("abnt.txt"))).toContain("block(width: 49.9%)");
  });
});

describe("a lista de referências", () => {
  it("ABNT: REFERÊNCIAS, simples, uma linha entre elas, à esquerda, sem recuo", () => {
    expect(abnt.referencias).toMatchObject({ titulo: "REFERÊNCIAS", entrelinha: 1, espacoEntre: { linhas: 1 }, alinhamento: "à esquerda", fonte: "Times New Roman", tamanho: pt(12) });
    expect(abnt.referencias.recuoEmCm(false)).toBe(0);
  });

  it("APA: Referências, dupla, sem linha entre elas, as linhas seguintes recuadas 1,27 cm", () => {
    expect(apa.referencias).toMatchObject({ titulo: "Referências", entrelinha: 2, espacoEntre: { linhas: 0 } });
    expect(apa.referencias.recuoEmCm(false)).toBe(1.27);
  });

  it("Em branco: Referências, simples, sem recuo; o título das obras consultadas", () => {
    expect(branco.referencias).toMatchObject({ titulo: "Referências", tituloDasConsultadas: "Obras consultadas", entrelinha: 1 });
    expect(branco.referencias.recuoEmCm(true)).toBe(0);
  });
});

describe("depois do texto", () => {
  it("ABNT: APÊNDICE A — Título, com a letra mesmo quando há um só; o glossário com o termo em negrito", () => {
    expect(abnt.depois.apendice).toEqual({ rotulo: "APÊNDICE", letraQuandoHaUmSo: true, tituloNaLinhaDeBaixo: false, separador: " — ", soNoRotulo: false, folhaQueSepara: null });
    expect(abnt.depois.anexo.rotulo).toBe("ANEXO");
    expect(abnt.depois.glossario).toMatchObject({ titulo: "GLOSSÁRIO", destaqueDoTermo: { negrito: true }, separador: ": " });
  });

  it("APA: “Apêndice” e o título na linha de baixo; com um só, sem a letra", () => {
    expect(apa.depois.apendice).toMatchObject({ rotulo: "Apêndice", letraQuandoHaUmSo: false, tituloNaLinhaDeBaixo: true });
  });

  it("o índice (NBR 6034): os títulos, os subtítulos, o recuo do subcabeçalho e as páginas seguidas juntas", () => {
    for (const f of [abnt, apa, branco]) {
      expect(f.depois.indice).toMatchObject({ subtituloDosAssuntos: "Assuntos", subtituloDosNomes: "Nomes", recuoDoSubcabecalho: cm(0.5), destaqueDasRemissivas: { italico: true }, paginasSeguidasJuntas: true });
    }
    expect(abnt.depois.indice.titulos).toEqual({ todos: "ÍNDICE DE ASSUNTOS E NOMES", assuntos: "ÍNDICE DE ASSUNTOS", nomes: "ÍNDICE ONOMÁSTICO" });
  });

  it("a folha que separa os apêndices, com o número escondido", () => {
    const f = formaResolvida(norma("abnt.txt", { "Depois do texto › Apêndice › folha que separa": "sim", "Depois do texto › Apêndice › folha que separa, número": "não aparece" }));
    expect(f.depois.apendice.folhaQueSepara).toEqual({ texto: "APÊNDICES", numeroAparece: false });
    expect(f.depois.anexo.folhaQueSepara).toBeNull();
  });

  it("a página nova: na ABNT, a lista de referências “menos em artigo”; na APA, sempre; o “só este” de um apêndice", () => {
    const ref = { tipo: "referencias" } as const;
    expect([abnt.depois.comecaEmPaginaNova(ref, "tcc"), abnt.depois.comecaEmPaginaNova(ref, "artigo")]).toEqual([true, false]);
    expect(apa.depois.comecaEmPaginaNova(ref, "artigo")).toBe(true);
    expect(abnt.depois.comecaEmPaginaNova({ tipo: "apendice" }, "tcc")).toBe(true);
    expect(abnt.depois.comecaEmPaginaNova({ tipo: "apendice", excecoes: { "página nova": "não" } }, "tcc")).toBe(false);
    expect(abnt.depois.comecaEmPaginaNova({ tipo: "paragrafo" }, "tcc")).toBe(false);
  });
});

describe("no idioma do trabalho", () => {
  const ingles = formaResolvida(norma("abnt.txt"), "en");
  it("as palavras do modelo saem traduzidas: “Source:”, “REFERENCES”, “APPENDIX”; na APA, “[emphasis added]”", () => {
    expect(ingles.ilustracoes.rotuloDaFonte).toBe("Source:");
    expect(ingles.referencias.titulo).toBe("REFERENCES");
    expect(ingles.depois.apendice.rotulo).toBe("APPENDIX");
    expect(formaResolvida(norma("apa.txt"), "en").citacoes.enfase).toBe("[emphasis added]");
  });

  it("o título das notas de fim: “Notes”", () => {
    const fim = formaResolvida(norma("abnt.txt", { "Nota de rodapé › lugar das notas": "no fim do trabalho" }), "en");
    expect(fim.notas).toMatchObject({ lugar: "trabalho", titulo: "Notes" });
    expect(abnt.notas.titulo).toBe("Notas");
  });
});
