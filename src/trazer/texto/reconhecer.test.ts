// @vitest-environment jsdom
// O reconhecimento da porta de entrada (16f), peça por peça: os títulos feitos à mão e o nível, as legendas e as
// fontes escritas num parágrafo comum, o sumário escrito, o resumo com rótulo, as citações escritas à mão e o que
// o colar não tem. O trabalho inteiro escrito à mão está em escrito-a-mao.test.ts.

import { describe, expect, it } from "vitest";
import type { Bloco, Referencia, Trecho } from "../../documento/modelo";
import type { BlocoDeFora, MarcaDeFora, PedacoDeFora } from "./forma";
import { traduzir } from "./tradutor";
import { aplicarSugestoes, reconhecer, trocarNosTrechos, AVISO_DO_SUMARIO_ESCRITO, type ContextoDoReconhecimento, type SugestaoDaConferencia } from "./reconhecer";

const t = (texto: string, o: { marcas?: MarcaDeFora[]; tamanho?: number } = {}): PedacoDeFora => ({ tipo: "texto", texto, ...o });
const p = (texto: string, o: { marcas?: MarcaDeFora[]; tamanho?: number } = {}): BlocoDeFora => ({ tipo: "paragrafo", conteudo: [t(texto, o)] });
const negrito = (texto: string, tamanho = 12) => p(texto, { marcas: ["negrito"], tamanho });
const corpo = (texto: string) => p(texto, { tamanho: 12 });
const tabela: BlocoDeFora = { tipo: "tabela", linhas: [[{ conteudo: [[t("A")]] }, { conteudo: [[t("B")]] }], [{ conteudo: [[t("1")]] }, { conteudo: [[t("2")]] }]], cabecalho: 1 };
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4o6QERwzEcQDE4xEBYJBBnwAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
const figura: BlocoDeFora = { tipo: "figura", imagem: { bytes: PNG, formato: "png", largura: 4, altura: 4 } };
const LONGO = "Este é um parágrafo comum do texto, com uma frase inteira que termina num ponto.";

async function reconhecido(blocos: BlocoDeFora[], ctx: ContextoDoReconhecimento = {}, colar = false) {
  return reconhecer(await traduzir({ blocos, avisos: [] }), ctx, colar);
}
const doTipo = <T extends SugestaoDaConferencia["tipo"]>(s: readonly SugestaoDaConferencia[], tipo: T) => s.filter((x): x is Extract<SugestaoDaConferencia, { tipo: T }> => x.tipo === tipo);
const textoDe = (b: Bloco) => ("trechos" in b ? b.trechos.map((x) => ("texto" in x ? x.texto : "citacao" in x ? "[citação]" : "[nota]")).join("") : b.tipo);

describe("os títulos feitos à mão", () => {
  it("pela letra maior: a maior é o nível 1, e o negrito do tamanho do corpo vem depois", async () => {
    const r = await reconhecido([p("Capítulo de abertura", { tamanho: 16 }), corpo(LONGO), p("Uma seção do capítulo", { tamanho: 14 }), corpo(LONGO), negrito("Uma parte da seção"), corpo(LONGO), corpo(LONGO)]);
    expect(doTipo(r.conferencia.sugestoes, "titulo").map((s) => [s.nivel, s.texto])).toEqual([
      [1, "Capítulo de abertura"],
      [2, "Uma seção do capítulo"],
      [3, "Uma parte da seção"],
    ]);
  });

  it("pelo número escrito: “2.1” é nível 2, e o mesmo jeito sem número fica no mesmo nível", async () => {
    const r = await reconhecido([negrito("1 INTRODUÇÃO"), corpo(LONGO), negrito("1.1 Os objetivos"), corpo(LONGO), negrito("Os limites"), corpo(LONGO), p("1.1.1 Um detalhe", { marcas: ["italico"], tamanho: 12 }), corpo(LONGO)]);
    expect(doTipo(r.conferencia.sugestoes, "titulo").map((s) => [s.nivel, s.texto])).toEqual([
      [1, "1 INTRODUÇÃO"],
      [2, "1.1 Os objetivos"],
      [2, "Os limites"],
      [3, "1.1.1 Um detalhe"],
    ]);
  });

  it("não sugere o que é frase: comprida, com ponto no fim, começando em minúscula, a legenda, a fonte e as palavras-chave", async () => {
    const r = await reconhecido([
      negrito(LONGO),
      negrito("Uma frase curta em negrito."),
      negrito("em minúscula"),
      negrito("Tabela 3 – Uma legenda solta"),
      negrito("Fonte: o IBGE"),
      negrito("Palavras-chave: uma; duas"),
      corpo(LONGO),
    ]);
    expect(doTipo(r.conferencia.sugestoes, "titulo")).toEqual([]);
  });

  it("confirmado, o título perde o negrito (o destaque vem do modelo), e o resto fica como veio", async () => {
    const r = await reconhecido([negrito("1 Introdução"), corpo(LONGO)]);
    const feito = aplicarSugestoes(r, r.conferencia.sugestoes);
    expect(feito.blocos).toEqual([
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "1 Introdução" }] },
      { tipo: "paragrafo", trechos: [{ texto: LONGO }] },
    ]);
  });
});

describe("as legendas e as fontes num parágrafo comum", () => {
  it("a legenda da figura embaixo dela (o jeito do Word) e a fonte depois da legenda; “Gráfico” vira a espécie", async () => {
    const r = await reconhecido([corpo(LONGO), figura, corpo("Gráfico 1 – As vendas do ano"), corpo("Fonte: Os autores (2024)."), corpo(LONGO)]);
    const feito = aplicarSugestoes(r, r.conferencia.sugestoes);
    expect(feito.blocos.map((b) => b.tipo)).toEqual(["paragrafo", "figura", "paragrafo"]);
    expect(feito.blocos[1]).toMatchObject({ titulo: [{ texto: "As vendas do ano" }], fonte: [{ texto: "Os autores (2024)." }], especie: "Gráfico" });
  });

  it("a legenda em duas linhas da APA (o rótulo e o título) e a nota depois da tabela; “Quadro” vira quadro", async () => {
    const r = await reconhecido([corpo(LONGO), p("Quadro 2", { marcas: ["negrito"], tamanho: 12 }), p("Os grupos da pesquisa", { marcas: ["italico"], tamanho: 12 }), tabela, corpo("Nota. Dados de 2024."), corpo(LONGO)]);
    expect(doTipo(r.conferencia.sugestoes, "legenda").map((s) => [s.parte, s.texto])).toEqual([
      ["titulo", "Os grupos da pesquisa"],
      ["fonte", "Nota. Dados de 2024."],
    ]);
    const feito = aplicarSugestoes(r, r.conferencia.sugestoes);
    expect(feito.blocos.map((b) => b.tipo)).toEqual(["paragrafo", "tabela", "paragrafo"]);
    expect(feito.blocos[1]).toMatchObject({ titulo: [{ texto: "Os grupos da pesquisa", marcas: ["italico"] }], fonte: [{ texto: "Nota. Dados de 2024." }], especie: "quadro" });
  });

  it("a tabela que já tem a legenda (pelo estilo do Word) não ganha outra", async () => {
    const r = await reconhecido([corpo("Tabela 1 – Outra coisa"), { ...tabela, titulo: [t("A legenda do estilo")] } as BlocoDeFora, corpo(LONGO)]);
    expect(doTipo(r.conferencia.sugestoes, "legenda")).toEqual([]);
  });
});

describe("o que é claro, sem perguntar", () => {
  it("o sumário escrito sai (com tabulação, pontos ou números romanos), e a conferência diz", async () => {
    const r = await reconhecido([negrito("SUMÁRIO"), corpo("1 Introdução 3"), corpo("2 Método ......... 7"), corpo("Apresentação ix"), negrito("1 Introdução"), corpo(LONGO)]);
    expect(r.blocos.map(textoDe)).toEqual(["1 Introdução", LONGO]);
    expect(r.conferencia.naoVeio).toEqual([{ rotulo: AVISO_DO_SUMARIO_ESCRITO, ocorrencias: [{ detalhe: "SUMÁRIO: 3 linhas" }] }]);
  });

  it("no que vai para a Abertura, a nota e a citação ligada ficam como texto, e não somem (R17c)", async () => {
    const nota: PedacoDeFora = { tipo: "nota", conteudo: [t(" (dados de 2024)")] };
    const citacao: PedacoDeFora = { tipo: "citacao", forma: "parenteses", obras: [{ chave: "silva" }], textoOriginal: "(Silva, 2020)" };
    const obra = { id: "r1", tipo: "livro", autores: [{ sobrenome: "Silva", prenome: "Ana" }], titulo: "A escuta", ano: "2020" } as unknown as Referencia;
    const comPecas = (texto: string): BlocoDeFora => ({ tipo: "paragrafo", conteudo: [t(texto, { tamanho: 12 }), citacao, nota, t(".", { tamanho: 12 })] });
    const lido = await traduzir({ blocos: [negrito("RESUMO"), comPecas("A escuta importa "), corpo("Palavras-chave: escuta."), negrito("AGRADECIMENTOS"), comPecas("A todos "), negrito("1 Introdução"), corpo(LONGO)], abertura: [], avisos: [], obras: [{ chave: "silva", referencia: obra }] });
    const r = reconhecer(lido, {});
    expect(r.abertura).toEqual([{ tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "A escuta importa (Silva, 2020) (dados de 2024)." }]], palavrasChave: ["escuta"] }]);
    const [s] = doTipo(r.conferencia.sugestoes, "abertura");
    expect(s.bloco.tipo === "agradecimentos" && s.bloco.paragrafos.map((x) => x.map((y) => y.texto).join(""))).toEqual(["A todos (Silva, 2020) (dados de 2024)."]);
    expect(r.conferencia.simples.map((l) => l.rotulo)).toContain("Citação num texto da Abertura (ficou como texto)");
  });

  it("a nota na linha da autoria da epígrafe vai para a epígrafe, e não para o nome do autor (R17c)", async () => {
    const epigrafe: BlocoDeFora = { tipo: "citacaoLonga", paragrafos: [[t("Tudo no mundo começou com um sim.")], [t("— Clarice Lispector"), { tipo: "nota", conteudo: [t("Em A hora da estrela.")] }]] };
    const r = await reconhecido([epigrafe, negrito("1 Introdução"), corpo(LONGO)]);
    const [s] = doTipo(r.conferencia.sugestoes, "abertura");
    expect(s.bloco).toEqual({ tipo: "epigrafe", autoria: "Clarice Lispector", paragrafos: [[{ texto: "Tudo no mundo começou com um sim." }, { texto: " " }, { texto: "Em A hora da estrela." }]] });
  });

  it("o título “Sumário” sem as linhas das páginas fica (pode ser uma seção do texto)", async () => {
    const r = await reconhecido([negrito("Sumário"), corpo(LONGO)]);
    expect(r.blocos.map(textoDe)).toEqual(["Sumário", LONGO]);
  });

  it("o resumo com o rótulo na mesma linha vai para a Abertura; sem as palavras-chave, fica no texto", async () => {
    const r = await reconhecido([corpo("Resumo: este estudo trata da escuta."), corpo("Palavras-chave: escuta; clínica."), negrito("ABSTRACT"), corpo("This study is about listening."), negrito("1 Introdução"), corpo(LONGO)]);
    expect(r.abertura).toEqual([{ tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "este estudo trata da escuta." }]], palavrasChave: ["escuta", "clínica"] }]);
    expect(r.blocos.map(textoDe)).toEqual(["ABSTRACT", "This study is about listening.", "1 Introdução", LONGO]);
    expect(r.conferencia.reconhecido.textosDaAbertura).toBe(1);
  });
});

describe("as citações escritas à mão", () => {
  const silva: Referencia = { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Alfa", data: { ano: 2019 }, editora: "V", cidade: "P" };
  const costa: Referencia = { id: "costa", tipo: "livro", autores: [{ sobrenome: "Costa", prenomes: "Rui" }], titulo: "Beta", data: { ano: 2020 }, editora: "V", cidade: "P" };

  it("com a obra do arquivo: a sugestão por obra, também dentro da nota e da lista; confirmada, vira a citação, e a lista do Apud entra no fim", async () => {
    const nota: PedacoDeFora = { tipo: "nota", conteudo: [t("Ver Silva (2019, p. 4).")] };
    const r = await reconhecido(
      [
        { tipo: "paragrafo", conteudo: [t("Como diz "), t("a autora", { marcas: ["italico"] }), t(" (Silva, 2019), a escuta importa"), nota, t(".")] },
        { tipo: "lista", numerada: false, itens: [{ paragrafos: [[t("Um item (Costa, 2020).")]] }] },
      ],
      { obras: [silva, costa] },
    );
    const citacoes = doTipo(r.conferencia.sugestoes, "citacoes");
    expect(citacoes.map((s) => [s.referencias.map((x) => x.id), s.daBiblioteca, s.ocorrencias.map((o) => o.escrito)])).toEqual([
      [["silva"], false, ["(Silva, 2019)", "Silva (2019, p. 4)"]],
      [["costa"], false, ["(Costa, 2020)"]],
    ]);
    const feito = aplicarSugestoes(r, citacoes);
    const paragrafo = feito.blocos[0] as Extract<Bloco, { tipo: "paragrafo" }>;
    expect(paragrafo.trechos).toEqual([
      { texto: "Como diz " },
      { texto: "a autora", marcas: ["italico"] },
      { texto: " " },
      { citacao: { tipo: "parenteses", obras: [{ referencia: "silva" }] } },
      { texto: ", a escuta importa" },
      { nota: { trechos: [{ texto: "Ver " }, { citacao: { tipo: "narrativa", obra: { referencia: "silva", localizador: { tipo: "pagina", valor: "4" } } } }, { texto: "." }] } },
      { texto: "." },
    ]);
    expect(feito.blocos.at(-1)).toEqual({ tipo: "referencias" });
    expect(feito.referencias.map((x) => x.id)).toEqual(["silva", "costa"]);
  });

  it("a obra da biblioteca vem com a ligação; a que também veio no arquivo é a do arquivo", async () => {
    const naBiblioteca = (r: Referencia) => ({ codigo: `b-${r.id}`, revisao: 1, cadastradaEm: "", modificadaEm: "", obra: { ...r, id: `b-${r.id}` } });
    const r = await reconhecido([corpo("Primeiro (Silva, 2019) e depois (Costa, 2020).")], { obras: [silva], biblioteca: [naBiblioteca(silva), naBiblioteca(costa)] });
    const citacoes = doTipo(r.conferencia.sugestoes, "citacoes");
    expect(citacoes.map((s) => [s.referencias.map((x) => [x.id, x.biblioteca?.codigo]), s.daBiblioteca])).toEqual([
      [[["silva", undefined]], false],
      [[["b-costa", "b-costa"]], true],
    ]);
  });

  it("a que não acha a obra fica como texto e entra na conferência", async () => {
    const r = await reconhecido([corpo("Como dizem Souza e Lima (2018), e também (Freud, 1915, p. 3).")], { obras: [silva] });
    expect(doTipo(r.conferencia.sugestoes, "citacoes")).toEqual([]);
    expect(r.conferencia.simples.flatMap((l) => l.ocorrencias.map((o) => o.detalhe))).toEqual(["Souza e Lima (2018)", "(Freud, 1915, p. 3)"]);
  });
});

describe("o colar (16f-2) e a troca nos trechos", () => {
  it("com `colar`, nada da capa, da Abertura nem dos dados; o sumário escrito sai do mesmo jeito", async () => {
    const r = await reconhecido([negrito("UNIVERSIDADE"), corpo("Autora: Ana"), negrito("RESUMO"), corpo("Um resumo."), corpo("Palavras-chave: um."), negrito("SUMÁRIO"), corpo("1 Introdução 3"), negrito("1 Introdução"), corpo(LONGO)], {}, true);
    expect(r.conferencia.sugestoes.map((s) => s.tipo)).toEqual(["titulo", "titulo", "titulo"]);
    expect(r.abertura).toEqual([]);
    expect(r.dados).toBeUndefined();
    expect(r.blocos.map(textoDe)).not.toContain("SUMÁRIO");
  });

  it("trocarNosTrechos troca o pedaço no meio das marcas e guarda as peças de fora", () => {
    const trechos: Trecho[] = [{ texto: "ab" }, { texto: "cd", marcas: ["negrito"] }, { nota: { trechos: [{ texto: "n" }] } }, { texto: "ef" }];
    const novo: Trecho = { citacao: { tipo: "sem-referencia", texto: "x" } };
    expect(trocarNosTrechos(trechos, [{ de: 1, ate: 3, novo }])).toEqual([{ texto: "a" }, novo, { texto: "d", marcas: ["negrito"] }, { nota: { trechos: [{ texto: "n" }] } }, { texto: "ef" }]);
    expect(trocarNosTrechos(trechos, [{ de: 5, ate: 7, novo }])).toEqual([{ texto: "ab" }, { texto: "cd", marcas: ["negrito"] }, { nota: { trechos: [{ texto: "n" }] } }, novo]);
  });
});
