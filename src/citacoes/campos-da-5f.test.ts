// A parte 5f-1a por dentro: os campos e os papéis novos das obras (ideias 29,
// 30 e 34 da decisão 37), o autor do livro no capítulo e a marca "fora da
// lista" (as duas pendências da 5e-4), no CSL-JSON, nos estilos do Apud, no
// motor das citações, no arquivo e na biblioteca.

import { describe, expect, it, vi } from "vitest";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { doProcessador } from "../conversor/com-lista";
import { documentoParaTypst } from "../conversor/typst";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia } from "../documento/modelo";
import { formularioParaReferencia, referenciaParaFormulario } from "../referencias/formulario";
import { chaveLivre, chaveSemLetra, chavesLegiveis, comChave } from "../referencias/chave";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca, gravarNaBiblioteca, ligarAoAbrir, mesmosDados } from "../biblioteca/biblioteca";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "../biblioteca/arquivo";
import { planoDasListas } from "./dados-da-lista";
import { paraCslJson } from "./csl-json";
import { textoDaReferencia, type ListasProntas } from "./lista";
import { pedacosComoTexto } from "./motor";
import { montarTodas } from "./todas";
import { readFileSync } from "node:fs";

vi.setConfig({ testTimeout: 60_000 });

const p = (sobrenome: string, prenomes: string) => ({ sobrenome, prenomes });
const abnt = carregarNorma("abnt.txt");
const apa = carregarNorma("apa.txt");

const freud: Referencia = {
  id: "freud",
  tipo: "livro",
  autores: [p("Freud", "Sigmund")],
  titulo: "O mal-estar na civilização",
  cidade: "São Paulo",
  editora: "Penguin",
  data: { ano: 2011 },
  papeis: { tradutor: [p("Souza", "Paulo César de")] },
  original: { titulo: "Das Unbehagen in der Kultur", data: { ano: 1930 } },
};
const candido: Referencia = {
  id: "candido",
  tipo: "capitulo",
  autores: [p("Candido", "Antonio")],
  titulo: "O significado de Raízes do Brasil",
  publicacao: { titulo: "Raízes do Brasil", autores: [p("Holanda", "Sérgio Buarque de")] },
  edicao: "26",
  cidade: "São Paulo",
  editora: "Companhia das Letras",
  data: { ano: 1995 },
  paginas: "9-21",
};
const lane: Referencia = {
  id: "lane",
  tipo: "livro",
  autores: [p("Lane", "Silvia T. M.")],
  titulo: "O que é psicologia social",
  cidade: "São Paulo",
  editora: "Brasiliense",
  data: { ano: 2006 },
  volume: "2",
  numeroDePaginas: "88",
  serie: "Primeiros Passos",
  numeroNaSerie: "39",
  isbn: "978-85-11-01039-3",
};
const albergaria: Referencia = {
  id: "albergaria",
  tipo: "livro",
  autores: [p("Albergaria", "Lino de")],
  titulo: "Cinco anos sem chover",
  edicao: "12",
  cidade: "São Paulo",
  editora: "FTD",
  data: { ano: 1994 },
  papeis: { ilustrador: [p("Lyra", "Paulo")], tradutor: [p("Nunes", "Maria Antonia Simões"), p("Colombini", "Duílio")] },
};

const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } as Citacao })) });
const narrativa = (referencia: string): Bloco => ({ tipo: "paragrafo", trechos: [{ citacao: { tipo: "narrativa", obra: { referencia } } }] });
const lista: Bloco = { tipo: "referencias" };
const doc = (referencias: Referencia[], blocos: Bloco[], extra: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), referencias, blocos, ...extra });
const textos = (d: Documento, n = abnt) => montarTodas(d, n.perfil).map((c) => pedacosComoTexto(c.pedacos));
const daLista = (d: Documento, n = abnt) => (doProcessador(d, n.modelo, n.csl).listas?.porBloco ?? []).flatMap((l) => l.lista.referencias.map(textoDaReferencia));

describe("os campos e os papéis novos nos estilos do Apud", () => {
  const d = doc([freud, candido, lane, albergaria], [cita("freud", "candido", "lane", "albergaria"), lista]);

  it("ABNT: o tradutor e o ilustrador depois do título; o livro de autores sem (org.); o volume, as páginas e a coleção depois do ano", () => {
    expect(daLista(d)).toEqual([
      "ALBERGARIA, Lino de. Cinco anos sem chover. Tradução: Maria Antonia Simões Nunes; Duílio Colombini. Ilustrações: Paulo Lyra. 12. ed. São Paulo: FTD, 1994.",
      "CANDIDO, Antonio. O significado de Raízes do Brasil. In: HOLANDA, Sérgio Buarque de. Raízes do Brasil. 26. ed. São Paulo: Companhia das Letras, 1995. p. 9-21.",
      "FREUD, Sigmund. O mal-estar na civilização. Tradução: Paulo César de Souza. São Paulo: Penguin, 2011.",
      "LANE, Silvia T. M. O que é psicologia social. São Paulo: Brasiliense, 2006. v. 2. 88 p. (Primeiros Passos, 39).",
    ]);
    // A data original não vai na chamada da ABNT.
    expect(textos(d)).toEqual(["(Freud, 2011)", "(Candido, 1995)", "(Lane, 2006)", "(Albergaria, 1994)"]);
  });

  it("APA: o tradutor entre parênteses, a obra original no fim e as duas datas na chamada (APA 7, 8.15, 9.39 e 9.40)", () => {
    expect(daLista(d, apa)).toEqual([
      "Albergaria, L. de. (1994). Cinco anos sem chover (P. Lyra, Il.; M. A. S. Nunes & D. Colombini, Trads.; 12ª ed.). FTD.",
      "Candido, A. (1995). O significado de Raízes do Brasil. Em S. B. de Holanda, Raízes do Brasil (26ª ed., pp. 9–21). Companhia das Letras.",
      "Freud, S. (2011). O mal-estar na civilização (P. C. de Souza, Trad.). Penguin. (Trabalho original publicado em 1930)",
      "Lane, S. T. M. (2006). O que é psicologia social (Vol. 2). Brasiliense.",
    ]);
    expect(textos(doc([freud], [cita("freud"), narrativa("freud")]), apa)).toEqual(["(Freud, 1930/2011)", "Freud (1930/2011)"]);
    // R27o-8 (item 64): antes do ano, entre colchetes, em qualquer modelo; com a página.
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const n = carregarNorma(arquivo, { "citação, data da obra original": "antes do ano, entre colchetes" });
      const comPagina: Bloco = { tipo: "paragrafo", trechos: [{ citacao: { tipo: "narrativa", obra: { referencia: "freud", localizador: { tipo: "pagina", valor: "29" } } } }] };
      expect(textos(doc([freud], [cita("freud"), narrativa("freud"), comPagina]), n)).toEqual(["(Freud, [1930] 2011)", "Freud ([1930] 2011)", "Freud ([1930] 2011, p. 29)"]);
    }
  });

  it("o capítulo de um livro organizado continua com (org.), e o de autores leva os nomes", () => {
    const organizado = { ...candido, publicacao: { titulo: "Raízes do Brasil", organizadores: [p("Holanda", "Sérgio Buarque de")] } };
    expect(daLista(doc([organizado], [cita("candido"), lista]))[0]).toContain("In: HOLANDA, Sérgio Buarque de (org.). Raízes do Brasil.");
    expect(daLista(doc([organizado], [cita("candido"), lista]), apa)[0]).toContain("Em S. B. de Holanda (Org.), Raízes do Brasil");
  });

  it("o volume do livro no capítulo: v. 2, p. 9-30 na ABNT; (Vol. 2, pp. 9–21) na APA", () => {
    const comVolume = { ...candido, volume: "2" };
    expect(daLista(doc([comVolume], [cita("candido"), lista]))[0]).toContain("1995. v. 2, p. 9-21.");
    expect(daLista(doc([comVolume], [cita("candido"), lista]), apa)[0]).toContain("(26ª ed., Vol. 2, pp. 9–21)");
  });

  it("o que a norma não pede (ISBN, idioma, resumo, chave) não muda a referência", () => {
    const semNada = doc([{ ...lane, isbn: undefined }], [cita("lane"), lista]);
    const comTudo = doc([{ ...lane, idioma: "pt-BR", resumo: "Um livro.", chave: "lane2006", issn: "1234-5678", semForma: { "call-number": "X" } }], [cita("lane"), lista]);
    for (const n of [abnt, apa]) expect(daLista(comTudo, n)).toEqual(daLista(semNada, n));
  });
});

describe("o CSL-JSON (para levar e trazer, 5f-2)", () => {
  it("cada campo novo vai para a variável dele", () => {
    const item = paraCslJson({ ...freud, isbn: "978-85-63560-00-0", idioma: "pt-BR", resumo: "Ensaio.", chave: "freud2011", volume: "1", numeroDeVolumes: "3", numeroDePaginas: "200" });
    expect(item).toMatchObject({
      translator: [{ family: "Souza", given: "Paulo César", "dropping-particle": "de" }],
      "original-title": "Das Unbehagen in der Kultur",
      "original-date": { "date-parts": [[1930]] },
      ISBN: "978-85-63560-00-0",
      language: "pt-BR",
      abstract: "Ensaio.",
      "citation-key": "freud2011",
      volume: "1",
      "number-of-volumes": "3",
      "number-of-pages": "200",
    });
    expect(paraCslJson(candido)).toMatchObject({ "container-author": [{ family: "Holanda", given: "Sérgio Buarque", "dropping-particle": "de" }] });
    expect(paraCslJson(candido).editor).toBeUndefined();
  });

  it("a coleção do livro vai em collection-number; o número do relatório continua em number", () => {
    expect(paraCslJson(lane)).toMatchObject({ "collection-title": "Primeiros Passos", "collection-number": "39" });
    expect(paraCslJson(lane).number).toBeUndefined();
    const nota: Referencia = { id: "n", tipo: "relatorio", autores: [], titulo: "Nota", serie: "Nota Técnica", numeroNaSerie: "103" };
    expect(paraCslJson(nota)).toMatchObject({ "collection-title": "Nota Técnica", number: "103" });
    expect(paraCslJson(nota)["collection-number"]).toBeUndefined();
  });

  it("o que veio de fora sem lugar volta como chegou, sem passar por cima de um campo do Apud", () => {
    const item = paraCslJson({ ...lane, semForma: { medium: "Impresso", publisher: "Outra", id: "x", type: "y" } });
    expect(item).toMatchObject({ medium: "Impresso", publisher: "Brasiliense", id: "lane", type: "book" });
  });

  it("na lei, a ementa vale sobre o resumo", () => {
    expect(paraCslJson({ id: "l", tipo: "lei", autores: [], titulo: "Lei", ementa: "Dispõe.", resumo: "Outro." }).abstract).toBe("Dispõe.");
  });
});

describe("a chave legível (ideia 34)", () => {
  it("do sobrenome do primeiro autor e do ano, sem acentos; da instituição ou do título quando não há pessoa", () => {
    expect(chaveSemLetra(freud)).toBe("freud2011");
    expect(chaveSemLetra({ ...freud, autores: [p("Ávila Gonçalves", "Ana")] })).toBe("avilagoncalves2011");
    expect(chaveSemLetra({ ...freud, autores: [{ instituicao: "Brasil. Ministério da Saúde" }] })).toBe("brasil2011");
    expect(chaveSemLetra({ ...freud, autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística", sigla: "IBGE" }] })).toBe("ibge2011");
    expect(chaveSemLetra({ ...freud, autores: [], titulo: "O guia da escrita" })).toBe("guia2011");
    expect(chaveSemLetra({ ...freud, data: undefined, dataIncerta: "[2019?]" })).toBe("freud2019");
    expect(chaveSemLetra({ ...freud, data: undefined })).toBe("freudsd");
  });

  it("com a, b quando repete; a escrita vale primeiro, e uma escrita repetida ganha outra", () => {
    expect(chaveLivre(freud, new Set(["freud2011", "freud2011a"]))).toBe("freud2011b");
    const outra = { ...freud, id: "freud2" };
    const terceira = { ...freud, id: "freud3", chave: "freud2011" };
    expect(chavesLegiveis([freud, outra, terceira])).toEqual({ freud3: "freud2011", freud: "freud2011a", freud2: "freud2011b" });
    expect(chavesLegiveis([{ ...freud, chave: "minha" }, { ...outra, chave: "minha" }])).toEqual({ freud: "minha", freud2: "freud2011" });
    expect(comChave({ ...freud, chave: "minha" }, [])).toEqual({ ...freud, chave: "minha" });
    expect(comChave(freud, [{ ...outra, chave: "freud2011" }]).chave).toBe("freud2011a");
  });
});

describe("“fora da lista” (pendência da 5e-4)", () => {
  const livro = (id: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [p("Silva", "Ana")], titulo, cidade: "São Paulo", editora: "Editora", data: { ano: 2020 } });
  const refs = [livro("a", "Primeira obra"), livro("b", "Segunda obra")];

  it("a obra citada sai da lista e da conta das letras; a citação continua no texto, sem letra", () => {
    const todas = doc(refs, [cita("a"), cita("b"), lista]);
    expect(textos(todas)).toEqual(["(Silva, 2020a)", "(Silva, 2020b)"]);
    const comFora = { ...todas, foraDaLista: ["b"] };
    expect(textos(comFora)).toEqual(["(Silva, 2020)", "(Silva, 2020)"]);
    expect(daLista(comFora)).toEqual(["SILVA, Ana. Primeira obra. São Paulo: Editora, 2020."]);
  });

  it("vale sobre as marcas “nas referências” e “consultada”, na lista por capítulo e num estilo importado", () => {
    const marcada = doc(refs, [cita("a"), lista], { obrasSemCitacao: { b: "nas referências" }, foraDaLista: ["b"] });
    expect(daLista(marcada)).toHaveLength(1);
    const porCapitulo = carregarNorma("abnt.txt", { "Lista de referências › listas": "ao fim de cada capítulo" });
    const capitulos = doc(refs, [cita("a"), lista, cita("b"), lista], { foraDaLista: ["a"] });
    expect(planoDasListas(capitulos, porCapitulo.modelo).listas.map((l) => l.itens.map((i) => i.id))).toEqual([[], ["b"]]);
    const n = normaComEstiloDoZotero("abnt.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl");
    const importado = doProcessador(doc(refs, [cita("a"), cita("b"), lista], { foraDaLista: ["b"] }), n.modelo, n.csl);
    expect(importado.listas?.porBloco[0].lista.referencias.map((r) => r.id)).toEqual(["a"]);
    expect(importado.citacoes?.map((c) => pedacosComoTexto(c.pedacos))).toHaveLength(2);
  });

  it("uma obra apagada na marca não estraga nada; o PDF tem a citação e não a obra", () => {
    const d = doc(refs, [cita("a", "b"), lista], { foraDaLista: ["b", "apagada"] });
    const codigo = documentoParaTypst(d, abnt.modelo, { listas: doProcessador(d, abnt.modelo, abnt.csl).listas as ListasProntas });
    expect(codigo).toContain("Primeira obra");
    expect(codigo).not.toContain("Segunda obra");
  });
});

describe("o arquivo .apud desde a versão 30 e a biblioteca desde a versão 2", () => {
  const trabalho = (): Trabalho => {
    const r = lerArquivo(readFileSync(new URL("../../testes/artigos/univali-abnt/aqui-na-rua-nao-abnt.apud", import.meta.url), "utf8"));
    if (!r.ok) throw new Error(r.erro);
    return r.trabalho;
  };

  it("um trabalho da versão 29 abre; a cópia ganha a regra da data original no valor neutro", () => {
    const t = trabalho();
    expect(VERSAO_DO_ARQUIVO).toBeGreaterThanOrEqual(30);
    expect(t.modelo.valores.get("citacoes")?.get("citação, data da obra original")?.texto).toBe("não mostrar");
  });

  it("os campos novos e a marca “fora da lista” vão e voltam; um papel estragado estraga a obra", () => {
    const t = trabalho();
    const [primeira, ...resto] = t.documento.referencias;
    const novos = { ...primeira, papeis: freud.papeis, original: freud.original, isbn: "1", chave: "x2020", publicacao: { titulo: "Livro", autores: [p("Holanda", "S.")] }, semForma: { medium: "CD" } };
    const ida = { ...t, documento: { ...t.documento, referencias: [novos, ...resto], foraDaLista: [primeira.id] } };
    const volta = lerArquivo(escreverArquivo(ida));
    if (!volta.ok) throw new Error(volta.erro);
    expect(volta.trabalho.documento.referencias[0]).toEqual(novos);
    expect(volta.trabalho.documento.foraDaLista).toEqual([primeira.id]);
    const estragada = JSON.parse(escreverArquivo(ida));
    estragada.documento.referencias[0].papeis = { revisor: [p("X", "Y")] };
    expect(lerArquivo(JSON.stringify(estragada))).toMatchObject({ ok: false });
    estragada.documento.referencias[0].papeis = undefined;
    estragada.documento.foraDaLista = "a";
    expect(lerArquivo(JSON.stringify(estragada))).toMatchObject({ ok: false, erro: "as obras fora da lista estão estragadas" });
  });

  it("a biblioteca da versão 1 abre como está; a de agora grava na versão atual", () => {
    const { biblioteca } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, freud, "2026-12-05T12:00:00.000Z");
    const texto = escreverBiblioteca(biblioteca);
    expect(JSON.parse(texto).versao).toBe(VERSAO_DA_BIBLIOTECA);
    const antiga = JSON.parse(texto);
    antiga.versao = 1;
    expect(lerBiblioteca(JSON.stringify(antiga))).toMatchObject({ ok: true });
  });

  it("a obra cadastrada ganha a chave; a igual de outro trabalho se liga a ela e leva a chave, sem perguntar ao abrir", () => {
    const A = "2026-11-20T18:40:00.000Z";
    const B = "2026-11-21T18:40:00.000Z";
    const agora = "2026-12-05T12:00:00.000Z";
    const um = gravarNaBiblioteca(BIBLIOTECA_VAZIA, freud, { trabalho: A, doTrabalho: [], agora });
    expect(um.obra.chave).toBe("freud2011");
    const dois = gravarNaBiblioteca(um.biblioteca, freud, { trabalho: B, doTrabalho: [], agora });
    expect(dois.biblioteca.obras).toHaveLength(1);
    expect(mesmosDados(dois.obra, um.obra)).toBe(true);
    const aberto = ligarAoAbrir(dois.biblioteca, { criadoEm: B, referencias: [dois.obra] }, agora);
    expect([aberto.atualizadas, aberto.travadas]).toEqual([[], []]);
  });
});

describe("o formulário guarda o que não mostra (a 5f-4a mostra quase tudo)", () => {
  it("os autores do livro de um capítulo, a coleção de um livro e os campos novos ficam ao editar", () => {
    const capitulo = formularioParaReferencia(referenciaParaFormulario(candido), { existentes: [], base: candido });
    expect(capitulo).toMatchObject({ ok: true, referencia: { publicacao: { titulo: "Raízes do Brasil", autores: candido.publicacao!.autores } } });
    const livro = formularioParaReferencia(referenciaParaFormulario({ ...lane, papeis: freud.papeis }), { existentes: [], base: { ...lane, papeis: freud.papeis } });
    expect(livro).toMatchObject({ ok: true, referencia: { serie: "Primeiros Passos", numeroNaSerie: "39", volume: "2", isbn: lane.isbn, papeis: freud.papeis } });
  });

  it("trocar o tipo deixa de fora o que é só do outro tipo, como antes", () => {
    const livroComPerfil = { ...lane, tipoDaPostagem: "Vídeo" };
    const f = { ...referenciaParaFormulario(livroComPerfil), tipo: "site" as const };
    const r = formularioParaReferencia(f, { existentes: [], base: livroComPerfil });
    expect(r.ok && r.referencia.tipoDaPostagem).toBeFalsy();
  });

  it("os dados de descrição (coleção, ISBN…) são de todos os tipos desde a 5f-4a: ficam, e a tela os mostra preenchidos", () => {
    // Antes da 5f-4a a tela não os mostrava e a troca de tipo os deixava de fora; agora o que a tela mostra é o que vai.
    const f = { ...referenciaParaFormulario(lane), tipo: "site" as const };
    const r = formularioParaReferencia(f, { existentes: [], base: lane });
    expect(r.ok && r.referencia.serie).toBe("Primeiros Passos");
    expect(r.ok && r.referencia.isbn).toBe(lane.isbn);
  });
});
