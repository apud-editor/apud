// Cadastrar pelo endereço (5f-5b): a conversão da página em obra e a busca inteira, com as páginas de exemplo
// (src/referencias/paginas-exemplo) e respostas de exemplo do Crossref e da BrasilAPI. Nenhuma rede de verdade.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import type { Consultador, RespostaDaConsulta } from "./buscaDoi";
import { buscarObra, identificadorNoTexto, resolverIdentificador } from "./buscaDeObra";
import { deOndeVieram, fraseDaOrigem, tituloDaConferencia } from "./buscaDeObra";
import { enderecoDaBrasilApi, oQueFoiColado } from "./buscaIsbn";
import { buscarPorEndereco, converterPagina, MENSAGEM_DE_PAGINA_SEM_DADOS, MENSAGEM_DO_ENDERECO_INVALIDO, MENSAGEM_DO_PDF_NO_ENDERECO, MENSAGENS_DA_PAGINA, tipoDaPagina } from "./buscaPorEndereco";
import { lerDadosDaPagina } from "./pagina";
import type { ErroDaPagina, RespostaDaPagina } from "./rede";

const pasta = import.meta.dirname;
const pagina = (nome: string) => readFileSync(join(pasta, "paginas-exemplo", `${nome}.html`), "utf8");
const crossref = (nome: string): unknown => JSON.parse(readFileSync(join(pasta, "crossref-exemplos", `${nome}.json`), "utf8"));
const sinal = () => new AbortController().signal;
const HOJE = { ano: 2026, mes: 12, dia: 6 };
let n = 0;
const sorteio = () => (n++ % 997) / 997;

const html = (texto: string, endereco = "https://exemplo.test/x", tipo = "text/html"): RespostaDaPagina => ({ ok: true, status: 200, tipo, endereco, texto });
const lendo = (r: RespostaDaPagina) => vi.fn(async (_e: string, _s: AbortSignal) => r);
const respondendo = (json: unknown): Consultador => vi.fn(async () => ({ ok: true, json }) as RespostaDaConsulta);
const falhando = (erro: "nao-existe" | "servico"): Consultador => vi.fn(async () => ({ ok: false, erro }) as RespostaDaConsulta);
const opcoes = { sorteio, hoje: () => HOJE };
const converter = (nome: string, endereco = "https://exemplo.test/x") => converterPagina(lerDadosDaPagina(pagina(nome)), endereco, { existentes: [], sorteio, hoje: () => HOJE });

describe("o tipo da obra", () => {
  const tipo = (nome: string) => tipoDaPagina(lerDadosDaPagina(pagina(nome)));
  it("com o nome de uma revista, artigo; notícia, notícia; tese, pré-print e livro, quando a página diz; o resto, site", () => {
    expect(tipo("scielo")).toBe("artigo");
    expect(tipo("ojs")).toBe("artigo");
    expect(tipo("jornal")).toBe("noticia");
    expect(tipo("tese")).toBe("tese");
    expect(tipo("preprint")).toBe("pre-impressao");
    expect(tipo("com-isbn")).toBe("livro");
    expect(tipo("blog")).toBe("site");
    expect(tipo("pobre")).toBe("site");
  });
  it("os casos de fronteira: “artigo” sem nome de revista é site; og:type article sozinho é site; um relatório e um evento pelas marcas", () => {
    expect(tipoDaPagina(lerDadosDaPagina(`<meta name="DC.Type" content="Article"><meta name="citation_title" content="X">`))).toBe("site");
    expect(tipoDaPagina(lerDadosDaPagina(`<meta property="og:type" content="article"><meta property="og:title" content="X">`))).toBe("site");
    expect(tipoDaPagina(lerDadosDaPagina(`<meta name="citation_technical_report_institution" content="Instituto X"><meta name="citation_title" content="R">`))).toBe("relatorio");
    expect(tipoDaPagina(lerDadosDaPagina(`<meta name="citation_conference_title" content="Anais do Encontro"><meta name="citation_title" content="T">`))).toBe("evento");
    expect(tipoDaPagina(lerDadosDaPagina(`<script type="application/ld+json">{"@type":"BlogPosting","headline":"Post"}</script>`))).toBe("site");
  });
});

describe("converterPagina", () => {
  it("um artigo da SciELO: revista, volume, número, páginas, DOI, ISSN, idioma, endereço e acesso", () => {
    const { referencia: r, avisos } = converter("scielo", "https://exemplo.scielo.test/j/rev/a/AbCdEf/?lang=pt");
    expect(r).toMatchObject({
      tipo: "artigo",
      titulo: "Letramento digital e formação docente: um estudo de caso",
      data: { ano: 2020 },
      publicacao: { titulo: "Revista Exemplo de Educação", volume: "45", numero: "2" },
      paginas: "101-125",
      doi: "10.1590/prova-0000-00000000",
      issn: "0000-0000",
      idioma: "pt",
      url: "https://exemplo.scielo.test/j/rev/a/AbCdEf/?lang=pt",
      acesso: HOJE,
    });
    expect(r.autores).toEqual([{ sobrenome: "Souza", prenomes: "Maria Aparecida de" }, { sobrenome: "Lima", prenomes: "João Carlos" }]);
    expect(avisos).toEqual([expect.stringContaining("Os nomes dos autores vieram em maiúsculas")]); // "LIMA, João Carlos"
  });

  it("um artigo de OJS: a data inteira e o resumo", () => {
    const { referencia: r, avisos } = converter("ojs");
    expect(r).toMatchObject({ tipo: "artigo", data: { ano: 2021, mes: 6, dia: 30 }, doi: "10.5555/rev.v12i1.1234", publicacao: { titulo: "Revista de Estudos de Exemplo", volume: "12", numero: "1" } });
    expect(r.resumo).toContain("práticas de leitura");
    expect(r.paginas).toBeUndefined();
    expect(avisos).toEqual([]);
  });

  it("uma notícia: o jornal, a data e os autores, sem aviso", () => {
    const { referencia: r, avisos } = converter("jornal", "https://www.jornalexemplo.test/educacao/2026/12/calendario-escolar-2027");
    expect(r).toMatchObject({ tipo: "noticia", titulo: "Prefeitura anuncia novo calendário escolar para 2027", data: { ano: 2026, mes: 12, dia: 3 }, publicacao: { titulo: "Jornal da Cidade Exemplo" }, idioma: "pt-BR" });
    expect(r.autores).toEqual([{ sobrenome: "Mendes", prenomes: "Carla" }, { sobrenome: "Duarte", prenomes: "Rafael Pinto" }]);
    expect(avisos).toEqual([]);
  });

  it("a página pobre entra só com o título, e o aviso diz isso", () => {
    const { referencia: r, avisos } = converter("pobre");
    expect(r).toMatchObject({ tipo: "site", titulo: "Página inicial", autores: [], url: "https://exemplo.test/x", acesso: HOJE });
    expect(r.data).toBeUndefined();
    expect(avisos).toEqual(["A página só traz o título. Confira e preencha o resto."]);
  });

  it("um blog: o site vira a editora, e o aviso diz só o que falta", () => {
    const { referencia: r, avisos } = converter("blog");
    expect(r).toMatchObject({ tipo: "site", titulo: "Como organizar um fichamento", editora: "Blog do Estudante Exemplo", data: { ano: 2025, mes: 5, dia: 20 } });
    expect(avisos).toEqual([]);
    const semData = converterPagina(lerDadosDaPagina(`<meta property="og:title" content="Um texto"><meta property="og:site_name" content="Site X">`), "https://x.test/a", { existentes: [], sorteio, hoje: () => HOJE });
    expect(semData.avisos).toEqual(["A página não traz o autor e a data de publicação. Preencha o que souber."]);
  });

  it("uma tese, um pré-print e um livro", () => {
    expect(converter("tese").referencia).toMatchObject({ tipo: "tese", editora: "Universidade de Exemplo", tipoDoTrabalho: "Tese", data: { ano: 2019 } });
    expect(converter("preprint").referencia).toMatchObject({ tipo: "pre-impressao", editora: "Preprints Exemplo", doi: "10.1234/preprints.exemplo.99" });
    expect(converter("com-isbn").referencia).toMatchObject({ tipo: "livro", isbn: "9788535914849" });
  });

  it("o número eletrônico de um artigo sem páginas", () => {
    const d = lerDadosDaPagina(`<meta name="citation_journal_title" content="Rev. X"><meta name="citation_title" content="T"><meta name="citation_firstpage" content="e2024017">`);
    expect(converterPagina(d, "https://x.test/a", { existentes: [], hoje: () => HOJE }).referencia).toMatchObject({ numeroEletronico: "e2024017" });
  });

  it("o título todo em maiúsculas avisa", () => {
    const d = lerDadosDaPagina(`<meta property="og:title" content="AS ESCOLAS E OS DESAFIOS DO ENSINO"><meta property="og:site_name" content="Site">`);
    expect(converterPagina(d, "https://x.test/a", { existentes: [], hoje: () => HOJE }).avisos.join(" ")).toContain("O título veio todo em maiúsculas");
  });

  it("o código da obra não repete os que existem", () => {
    const { referencia } = converterPagina(lerDadosDaPagina(pagina("blog")), "https://x.test/a", { existentes: ["rabcdef"], sorteio: () => 0.5, hoje: () => HOJE });
    expect(referencia.id).toMatch(/^r[0-9a-z]{6}$/);
    expect(referencia.id).not.toBe("rabcdef");
  });
});

describe("buscarPorEndereco", () => {
  it("o endereço que não é endereço, o PDF e o que não é página recebem uma frase em português", async () => {
    expect(await buscarPorEndereco("silva 2020", [], sinal(), { ...opcoes, lerPagina: lendo(html("")) })).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_ENDERECO_INVALIDO });
    const pdf = await buscarPorEndereco("https://exemplo.test/a.pdf", [], sinal(), { ...opcoes, lerPagina: lendo(html("%PDF-1.4", "https://exemplo.test/a.pdf", "application/pdf")) });
    expect(pdf).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_PDF_NO_ENDERECO });
    expect(MENSAGEM_DO_PDF_NO_ENDERECO).toContain("arraste");
    const octeto = await buscarPorEndereco("https://exemplo.test/a.pdf?x=1", [], sinal(), { ...opcoes, lerPagina: lendo(html("%PDF", "https://exemplo.test/a.pdf?x=1", "application/octet-stream")) });
    expect(octeto).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_PDF_NO_ENDERECO });
    const zip = await buscarPorEndereco("https://exemplo.test/a.zip", [], sinal(), { ...opcoes, lerPagina: lendo(html("PK", "https://exemplo.test/a.zip", "application/zip")) });
    expect(zip.tipo === "erro" && zip.mensagem).toContain("não leva a uma página");
  });

  it("cada erro da leitura vira uma frase", async () => {
    for (const erro of ["invalido", "rede-local", "sem-internet", "nao-existe", "servico", "demorou", "fora-do-esperado", "grande-demais", "redirecionamentos", "bloqueada"] as ErroDaPagina[]) {
      const r = await buscarPorEndereco("https://exemplo.test/x", [], sinal(), { ...opcoes, lerPagina: lendo({ ok: false, erro }) });
      expect(r, erro).toEqual({ tipo: "erro", mensagem: MENSAGENS_DA_PAGINA[erro] });
      expect(MENSAGENS_DA_PAGINA[erro].length).toBeGreaterThan(20);
    }
    expect(await buscarPorEndereco("https://exemplo.test/x", [], sinal(), { ...opcoes, lerPagina: lendo({ ok: false, erro: "cancelada" }) })).toEqual({ tipo: "cancelada" });
  });

  it("pede o endereço limpo, sem o rastreamento e o #", async () => {
    const ler = lendo(html(pagina("pobre")));
    await buscarPorEndereco("https://exemplo.test/x?utm_source=a&id=3#topo", [], sinal(), { ...opcoes, lerPagina: ler });
    expect(ler).toHaveBeenCalledWith("https://exemplo.test/x?id=3", expect.anything());
  });

  it("uma página com DOI: os dados vêm do Crossref pelo DOI, e a obra leva o endereço colado e a data de acesso", async () => {
    const consultar = respondendo(crossref("artigo"));
    const lerPagina = lendo(html(pagina("scielo"), "https://exemplo.scielo.test/j/rev/a/AbCdEf/?lang=pt"));
    const r = await buscarPorEndereco("https://exemplo.scielo.test/j/rev/a/AbCdEf/?lang=pt&utm_campaign=x", [], sinal(), { ...opcoes, lerPagina, consultar });
    expect(r.tipo).toBe("achou");
    if (r.tipo !== "achou") return;
    expect(r.origem).toBe("Crossref");
    expect(r.via).toBe("doi");
    expect(r.referencia.url).toBe("https://exemplo.scielo.test/j/rev/a/AbCdEf/?lang=pt");
    expect(r.referencia.acesso).toEqual(HOJE);
    expect(r.referencia.doi).toBeTruthy();
    expect(consultar).toHaveBeenCalledWith("10.1590/prova-0000-00000000", expect.anything());
  });

  it("o Crossref não achou o DOI da página: usa os dados da página e avisa", async () => {
    const r = await buscarPorEndereco("https://exemplo.test/x", [], sinal(), { ...opcoes, lerPagina: lendo(html(pagina("ojs"))), consultar: falhando("nao-existe") });
    expect(r.tipo).toBe("achou");
    if (r.tipo !== "achou") return;
    expect(r.origem).toBe("página");
    expect(r.via).toBe("pagina");
    expect(r.avisos[0]).toContain("O Crossref não deu os dados do DOI 10.5555/rev.v12i1.1234");
    expect(r.referencia.titulo).toBe("Práticas de leitura na escola pública");
  });

  it("uma notícia: os dados são os da página, sem consultar ninguém", async () => {
    const consultar = vi.fn();
    const r = await buscarPorEndereco("https://www.jornalexemplo.test/educacao/2026/12/calendario-escolar-2027?utm_source=newsletter", [], sinal(), { ...opcoes, lerPagina: lendo(html(pagina("jornal"))), consultar });
    expect(consultar).not.toHaveBeenCalled();
    expect(r).toMatchObject({ tipo: "achou", origem: "página", via: "pagina", avisos: [] });
    if (r.tipo === "achou") expect(r.referencia).toMatchObject({ tipo: "noticia", url: "https://www.jornalexemplo.test/educacao/2026/12/calendario-escolar-2027", acesso: HOJE });
  });

  it("uma página com ISBN e sem DOI: a busca pelo ISBN, com o endereço colado", async () => {
    const pedir = vi.fn(async (e: string) => (e === enderecoDaBrasilApi("9788535914849") ? ({ ok: true, json: { isbn: "9788535914849", title: "O cortiço", authors: ["ALUÍSIO AZEVEDO"], publisher: "Companhia das Letras", year: 2009 } } as const) : ({ ok: false, erro: "nao-existe" } as const)));
    const r = await buscarPorEndereco("https://livraria.test/p/1", [], sinal(), { ...opcoes, lerPagina: lendo(html(pagina("com-isbn"))), pedir });
    expect(r).toMatchObject({ tipo: "achou", origem: "BrasilAPI", via: "isbn" });
    if (r.tipo === "achou") expect(r.referencia).toMatchObject({ url: "https://livraria.test/p/1", acesso: HOJE });
  });

  it("um ISBN que ninguém conhece: usa os dados da página e avisa", async () => {
    const pedir = vi.fn(async () => ({ ok: false, erro: "nao-existe" }) as const);
    const r = await buscarPorEndereco("https://livraria.test/p/1", [], sinal(), { ...opcoes, lerPagina: lendo(html(pagina("com-isbn"))), pedir });
    expect(r).toMatchObject({ tipo: "achou", origem: "página", via: "pagina" });
    if (r.tipo === "achou") expect(r.avisos[0]).toContain("Não achei o livro do ISBN 9788535914849");
  });

  it("uma página sem dado nenhum recebe a mensagem", async () => {
    const r = await buscarPorEndereco("https://exemplo.test/x", [], sinal(), { ...opcoes, lerPagina: lendo(html("<html><body>Entre para ver</body></html>")) });
    expect(r).toEqual({ tipo: "erro", mensagem: MENSAGEM_DE_PAGINA_SEM_DADOS });
  });

  it("a obra do trabalho com o mesmo endereço (de qualquer forma) é a repetida, sem ler a página", async () => {
    const existente = { id: "a", tipo: "site", autores: [], titulo: "Já tenho", url: "http://www.exemplo.test/x/" } as Referencia;
    const ler = lendo(html(pagina("pobre")));
    const r = await buscarPorEndereco("https://exemplo.test/x?utm_source=a", [existente], sinal(), { ...opcoes, lerPagina: ler });
    expect(r).toEqual({ tipo: "repetida", existente });
    expect(ler).not.toHaveBeenCalled();
  });

  it("depois dos redirecionamentos, o endereço final também conta", async () => {
    const existente = { id: "a", tipo: "site", autores: [], titulo: "Já tenho", url: "https://exemplo.test/final" } as Referencia;
    const r = await buscarPorEndereco("https://curto.test/abc", [existente], sinal(), { ...opcoes, lerPagina: lendo(html(pagina("pobre"), "https://exemplo.test/final")) });
    expect(r).toEqual({ tipo: "repetida", existente });
  });

  it("a página com o mesmo DOI de uma obra do trabalho é a repetida", async () => {
    const existente = { id: "a", tipo: "artigo", autores: [], titulo: "Outra", doi: "10.1590/prova-0000-00000000" } as Referencia;
    const consultar = vi.fn();
    const r = await buscarPorEndereco("https://exemplo.test/x", [existente], sinal(), { ...opcoes, lerPagina: lendo(html(pagina("scielo"))), consultar });
    expect(r).toEqual({ tipo: "repetida", existente });
    expect(consultar).not.toHaveBeenCalled();
  });

  it("cancelado no meio da leitura", async () => {
    const controle = new AbortController();
    const ler = vi.fn(async () => {
      controle.abort();
      return html(pagina("pobre"));
    });
    expect(await buscarPorEndereco("https://exemplo.test/x", [], controle.signal, { ...opcoes, lerPagina: ler })).toEqual({ tipo: "cancelada" });
  });
});

describe("o campo único e o “@” aceitam o endereço", () => {
  it("oQueFoiColado: o doi.org continua sendo DOI; um endereço é endereço; um texto com espaços é título", () => {
    expect(oQueFoiColado("https://doi.org/10.1590/abc.123")).toEqual({ tipo: "doi", doi: "10.1590/abc.123" });
    expect(oQueFoiColado("https://www.scielo.br/j/x/a/abc/?utm_source=z")).toEqual({ tipo: "endereco", endereco: "https://www.scielo.br/j/x/a/abc/" });
    expect(oQueFoiColado("www.exemplo.com.br/a")).toEqual({ tipo: "endereco", endereco: "https://www.exemplo.com.br/a" });
    expect(oQueFoiColado("Pedagogia da autonomia")).toEqual({ tipo: "texto", texto: "Pedagogia da autonomia" });
    expect(oQueFoiColado("veja https://exemplo.com/a")).toMatchObject({ tipo: "texto" });
    expect(oQueFoiColado("9788535914849")).toEqual({ tipo: "isbn", isbn: "9788535914849" });
  });

  it("identificadorNoTexto (a linha “Cadastrar e citar…” do @) vale para o endereço, e só para ele inteiro", () => {
    expect(identificadorNoTexto("https://www.jornalexemplo.test/a/b")).toEqual({ tipo: "endereco", endereco: "https://www.jornalexemplo.test/a/b" });
    expect(identificadorNoTexto("https://exemplo.com/a,b")).toMatchObject({ tipo: "endereco" });
    expect(identificadorNoTexto("silva, p. 15")).toBeNull();
    expect(identificadorNoTexto("silva https://exemplo.com")).toBeNull();
  });

  it("buscarObra manda o endereço para a leitura da página", async () => {
    const r = await buscarObra("https://www.jornalexemplo.test/a/b", [], sinal(), { ...opcoes, lerPagina: lendo(html(pagina("jornal"))) });
    expect(r).toMatchObject({ tipo: "achou", via: "pagina" });
  });

  it("resolverIdentificador: o trabalho, a biblioteca ou o que veio de fora", async () => {
    const colado = { tipo: "endereco", endereco: "https://www.jornalexemplo.test/a/b" } as const;
    const noTrabalho = { id: "a", tipo: "noticia", autores: [], titulo: "X", url: "https://jornalexemplo.test/a/b" } as Referencia;
    expect(await resolverIdentificador(colado, [noTrabalho], null, sinal())).toEqual({ tipo: "no-trabalho", obra: noTrabalho });
    const r = await resolverIdentificador(colado, [], null, sinal(), { ...opcoes, lerPagina: lendo(html(pagina("jornal"))) });
    expect(r).toMatchObject({ tipo: "achou", origem: "página", via: "pagina" });
  });
});

describe("o que o formulário diz da origem", () => {
  it("da própria página; do Crossref pelo DOI da página; da BrasilAPI pelo ISBN da página", () => {
    expect(deOndeVieram("página")).toBe("Estes dados vieram da própria página.");
    expect(deOndeVieram("Crossref", undefined, "doi")).toBe("Estes dados vieram do Crossref, pelo DOI da página.");
    expect(deOndeVieram("BrasilAPI", undefined, "isbn")).toBe("Estes dados vieram da BrasilAPI, pelo ISBN da página.");
    expect(deOndeVieram("Crossref")).toBe("Estes dados vieram do Crossref.");
    expect(fraseDaOrigem("página")).toContain("Estes dados vieram da própria página. Confira cada campo");
  });
  it("o título do formulário", () => {
    expect(tituloDaConferencia("pagina")).toBe("Conferir a obra da página");
    expect(tituloDaConferencia("doi", undefined, true)).toBe("Conferir a obra da página");
    expect(tituloDaConferencia("doi")).toBe("Conferir a fonte do DOI");
  });
});
