import { describe, expect, it } from "vitest";
import { modeloEmbutido } from "./embutidos";
import { valorEfetivo } from "./herdar";
import { IDIOMAS_DO_APUD, ehPortugues, idiomaDoApud, modeloNoIdioma, modeloOriginal, palavraNoIdioma, traduzirPalavra } from "./idiomas";
import { PALAVRAS_DOS_IDIOMAS, PROPRIEDADES_DAS_DATAS } from "./palavras-dos-idiomas";
import { normalizar } from "../perfis/texto";
import { tituloSemNumeroDoModelo } from "./titulos";
import type { ModeloResolvido } from "./tipos";

const texto = (m: ModeloResolvido, el: string, p: string) => valorEfetivo(m, el, p)?.texto;
const ingles = idiomaDoApud("en");
const frances = idiomaDoApud("fr");
const tabela = new Map([
  [normalizar("Sumário"), "Contents"],
  [normalizar("Fonte"), "Source"],
  [normalizar("ver"), "see"],
  [normalizar("p."), "S."],
]);

describe("o idioma pelo código", () => {
  it("acha os seis, também pela língua, e um código desconhecido conta como português", () => {
    expect(IDIOMAS_DO_APUD.map((i) => i.codigo)).toEqual(["pt-BR", "en", "es", "fr", "it", "de"]);
    expect(idiomaDoApud("en-US").codigo).toBe("en");
    expect(idiomaDoApud("pt").codigo).toBe("pt-BR");
    expect(ehPortugues("ru")).toBe(true);
    expect(ehPortugues(undefined)).toBe(true);
    expect(ehPortugues("de")).toBe(false);
  });
});

describe("a palavra pela tabela", () => {
  it("sem maiúsculas na busca, mantendo a forma da palavra de origem", () => {
    expect(traduzirPalavra(tabela, ingles, "Sumário")).toBe("Contents");
    expect(traduzirPalavra(tabela, ingles, "SUMÁRIO")).toBe("CONTENTS");
    expect(traduzirPalavra(tabela, ingles, "sumário")).toBe("Contents");
    expect(traduzirPalavra(tabela, ingles, "ver")).toBe("see");
    expect(traduzirPalavra(tabela, ingles, "Ver")).toBe("See");
    // A tradução com maiúscula fica com ela ("p." → "S." no alemão).
    expect(traduzirPalavra(tabela, ingles, "p.")).toBe("S.");
  });

  it("o dois-pontos do fim fica; em francês, com o espaço fixo antes", () => {
    expect(traduzirPalavra(tabela, ingles, "Fonte:")).toBe("Source:");
    expect(traduzirPalavra(tabela, ingles, "Fonte :")).toBe("Source:");
    expect(traduzirPalavra(tabela, frances, "Fonte:")).toBe("Source :");
  });

  it("uma palavra que a tabela não tem fica como está (o que foi escrito à mão vale)", () => {
    expect(traduzirPalavra(tabela, ingles, "Contents")).toBe("Contents");
    expect(traduzirPalavra(tabela, ingles, "Lista de quadros e tabelas")).toBe("Lista de quadros e tabelas");
    expect(traduzirPalavra(tabela, ingles, "Sumário geral")).toBe("Sumário geral");
  });
});

describe("as tabelas do Em branco", () => {
  const emBranco = modeloEmbutido("Em branco");

  it("toda palavra tem tradução nos cinco idiomas, e as datas também", () => {
    for (const i of IDIOMAS_DO_APUD.filter((x) => x.elemento)) {
      for (const p of [...PALAVRAS_DOS_IDIOMAS, ...PROPRIEDADES_DAS_DATAS]) expect(texto(emBranco, i.elemento!, p), `${i.nome}: ${p}`).toBeTruthy();
    }
  });

  it("as palavras não se repetem (sem maiúsculas)", () => {
    const n = PALAVRAS_DOS_IDIOMAS.map(normalizar);
    expect(n.filter((x, i) => n.indexOf(x) !== i)).toEqual([]);
  });
});

describe("o modelo no idioma", () => {
  const abnt = modeloEmbutido("ABNT");
  const apa = modeloEmbutido("APA");

  it("em português, é o próprio modelo", () => {
    expect(modeloNoIdioma(abnt, "pt-BR")).toBe(abnt);
    expect(modeloNoIdioma(abnt, undefined)).toBe(abnt);
    expect(modeloNoIdioma(abnt, "xx")).toBe(abnt);
  });

  it("na ABNT em inglês, as palavras saem traduzidas; as maiúsculas dos títulos são da opção (R27o-2)", () => {
    const m = modeloNoIdioma(abnt, "en");
    expect(texto(m, "abertura.sumario", "título")).toBe("Contents");
    expect(texto(m, "referencias", "título")).toBe("References");
    expect(tituloSemNumeroDoModelo(m, "abertura.sumario", "título")).toBe("CONTENTS");
    expect(tituloSemNumeroDoModelo(m, "referencias", "título")).toBe("REFERENCES");
    expect(texto(m, "ilustracoes.fonte", "rótulo da fonte")).toBe("Source:");
    expect(texto(m, "ilustracoes.tabela", "indicações")).toBe("(continued), (continued), (concluded)");
    expect(texto(m, "abertura.errata", "colunas")).toBe("Page, Line, For, Read");
    expect(texto(m, "citacoes", "citação, destaque seu")).toBe("emphasis added");
    expect(texto(m, "citacoes", "citação narrativa, antes do último autor")).toBe("and");
    expect(texto(m, "citacoes", "estilo, rótulo do endereço")).toBe("Available at:");
    expect(texto(m, "citacoes", "estilo, meses")).toBe("Jan., Feb., Mar., Apr., May, June, July, Aug., Sept., Oct., Nov., Dec.");
    expect(texto(m, "ilustracoes", "espécies")?.startsWith("Figure, Box, Graph, Drawing")).toBe(true);
  });

  it("as expressões latinas e as regras que já são de um idioma ficam", () => {
    const m = modeloNoIdioma(abnt, "en");
    expect(texto(m, "citacoes", "citação de citação, expressão")).toBe("apud");
    expect(texto(m, "citacoes", "referências, sem local")).toBe("[S. l.]");
    expect(texto(m, "abertura.resumo", "título em português")).toBe("Resumo");
    expect(texto(m, "abertura.resumo", "título em inglês")).toBe("Abstract");
  });

  it("uma lista de peças não se traduz, mesmo com uma palavra da tabela (“data de aprovação”)", () => {
    const m = modeloNoIdioma(abnt, "en");
    expect(texto(m, "abertura.folhaDeAprovacao", "peças do meio")).toBe(texto(abnt, "abertura.folhaDeAprovacao", "peças do meio"));
  });

  it("na APA 7 em inglês, as palavras da norma em inglês", () => {
    const m = modeloNoIdioma(apa, "en");
    expect(texto(m, "referencias", "título")).toBe("References");
    expect(texto(m, "ilustracoes.tabela", "rótulo")).toBe("Table");
    expect(texto(m, "ilustracoes.fonte", "rótulo da nota")).toBe("Note.");
    expect(texto(m, "citacoes", "citação de citação, expressão")).toBe("as cited in");
    expect(texto(m, "citacoes", "citação, destaque seu")).toBe("emphasis added");
    expect(texto(m, "citacoes", "citação, sem data, marcador")).toBe("n.d.");
    expect(texto(m, "citacoes", "citação, dois autores entre parênteses")).toBe("&");
  });

  it("no alemão, o “S.” das páginas e a data; no francês, o espaço antes do dois-pontos", () => {
    const de = modeloNoIdioma(abnt, "de");
    expect(texto(de, "citacoes", "citação, rótulo da página")).toBe("S.");
    expect(de.traducao?.dataCompleta).toBe("{dia}. {mês} {ano}");
    expect(de.traducao?.meses[2]).toBe("März");
    expect(texto(modeloNoIdioma(abnt, "fr"), "ilustracoes.fonte", "rótulo da fonte")).toBe("Source :");
  });

  it("o que o modelo da pessoa escreveu à mão fica, e a tabela do modelo vale sobre a do Em branco", () => {
    const valores = new Map(abnt.valores);
    valores.set("abertura.sumario", new Map([...(abnt.valores.get("abertura.sumario") ?? [])]).set("título", { ...abnt.valores.get("abertura.sumario")!.get("título")!, valor: { tipo: "texto", valor: "Índice geral" }, texto: "Índice geral" }));
    valores.set("idiomas.ingles", new Map([...(abnt.valores.get("idiomas.ingles") ?? [])]).set("Referências", { valor: { tipo: "texto", valor: "Bibliography" }, texto: "Bibliography", origem: "teste", situacao: { tipo: "confirmada" }, de: "teste" }));
    const m = modeloNoIdioma({ ...abnt, valores }, "en");
    expect(texto(m, "abertura.sumario", "título")).toBe("Índice geral");
    expect(tituloSemNumeroDoModelo(m, "referencias", "título")).toBe("BIBLIOGRAPHY");
  });

  it("as palavras do Apud pela tradução; o modelo de antes volta", () => {
    const m = modeloNoIdioma(abnt, "es");
    expect(palavraNoIdioma(m, "Ver também")).toBe("Véase también");
    expect(palavraNoIdioma(abnt, "Ver também")).toBe("Ver também");
    expect(modeloOriginal(m)).toBe(abnt);
    expect(modeloNoIdioma(m, "es")).toBe(m);
    expect(modeloNoIdioma(m, "en")).toBe(modeloNoIdioma(abnt, "en"));
    expect(modeloNoIdioma(abnt, "es")).toBe(m);
    expect(modeloNoIdioma(m, "pt-BR")).toBe(abnt);
  });
});

describe("as palavras que o próprio Apud escreve (3n-3a)", () => {
  it("a data por extenso, com os meses e o molde do idioma", async () => {
    const { dataDoModelo } = await import("../forma/abertura");
    const abnt = modeloEmbutido("ABNT");
    const d = { ano: 2026, mes: 12, dia: 8 };
    expect(dataDoModelo(d, abnt)).toBe("8 de dezembro de 2026");
    expect(dataDoModelo(d, modeloNoIdioma(abnt, "en"))).toBe("December 8, 2026");
    expect(dataDoModelo({ ano: 2026, mes: 3 }, modeloNoIdioma(abnt, "en"))).toBe("March 2026");
    expect(dataDoModelo(d, modeloNoIdioma(abnt, "de"))).toBe("8. Dezember 2026");
    expect(dataDoModelo(d, modeloNoIdioma(abnt, "es"))).toBe("8 de diciembre de 2026");
    expect(dataDoModelo({ ano: 2026 }, modeloNoIdioma(abnt, "fr"))).toBe("2026");
  });

  it("o “e” entre os nomes", async () => {
    const { juntarNomes } = await import("../forma/abertura");
    const apa = modeloNoIdioma(modeloEmbutido("APA"), "en");
    expect(juntarNomes(["Ana", "Bruno", "Carla"], palavraNoIdioma(apa, "e"))).toBe("Ana, Bruno and Carla");
    expect(juntarNomes(["Ana", "Bruno"], palavraNoIdioma(modeloEmbutido("APA"), "e"))).toBe("Ana e Bruno");
  });

  it("em outro idioma, a natureza é só a que a pessoa escreveu (o Apud não monta a frase)", async () => {
    const { naturezaDoTrabalho } = await import("../forma/abertura");
    const { dadosVazios } = await import("../documento/modelo");
    const d = { ...dadosVazios(), tipo: "tcc" as const, curso: "Psicologia", instituicao: "Universidade Exemplo" };
    expect(naturezaDoTrabalho(d)).toMatch(/^Trabalho de Conclusão de Curso/);
    expect(naturezaDoTrabalho({ ...d, idioma: "en" })).toBe("");
    expect(naturezaDoTrabalho({ ...d, idioma: "en", natureza: " Thesis presented. " })).toBe("Thesis presented.");
  });
});
