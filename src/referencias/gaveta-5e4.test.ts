// A 5e-4 (a gaveta e o formulário): a ordem da gaveta, o "2020a", o "Novo
// capítulo deste livro", o "Passar para minúsculas", as mais citadas primeiro
// no "@" e o nome curto da revista vindo do Crossref.

import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { anosComLetra } from "../citacoes/dados-da-lista";
import { obrasDoArroba } from "../citacoes/rapida";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia } from "../documento/modelo";
import { converterCrossref } from "./crossref";
import { capituloDoLivro, formularioParaReferencia } from "./formulario";
import { contarCitacoes, ordenarParaGaveta, vezesDasObras } from "./lista";
import { paraMinusculas, pedeMinusculas, todoEmMaiusculas } from "./minusculas";
import { CHAVE_DA_ORDEM_DA_GAVETA, gravarOrdemDaGaveta, lerOrdemDaGaveta } from "../telas/ordem-da-gaveta";

const livro = (id: string, sobrenome: string, data: Referencia["data"], titulo: string, extra: Partial<Referencia> = {}): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes: "Ana" }],
  titulo,
  cidade: "São Paulo",
  editora: "Editora",
  data,
  ...extra,
});

// Na ordem do cadastro, como Documento.referencias.
const OBRAS: Referencia[] = [
  livro("costa", "Costa", { ano: 2019 }, "Obra de Costa"),
  livro("alves", "Alves", { ano: 2022 }, "Obra de Alves"),
  livro("semano", "Braga", undefined, "Sem ano", { dataIncerta: "[201-]" }),
  livro("silva-b", "Silva", { ano: 2020, mes: 10 }, "Bem depois"),
  livro("silva-a", "Silva", { ano: 2020, mes: 3 }, "Antes"),
];
const ids = (rs: Referencia[]) => rs.map((r) => r.id);

describe("a ordem da gaveta", () => {
  it("pelo autor (a de sempre), pelo ano (as mais novas primeiro, sem ano no fim) e pelo cadastro (as últimas primeiro)", () => {
    expect(ids(ordenarParaGaveta(OBRAS))).toEqual(["alves", "semano", "costa", "silva-a", "silva-b"]);
    expect(ids(ordenarParaGaveta(OBRAS, "ano"))).toEqual(["alves", "silva-a", "silva-b", "costa", "semano"]);
    expect(ids(ordenarParaGaveta(OBRAS, "cadastro"))).toEqual(["silva-a", "silva-b", "semano", "alves", "costa"]);
  });

  it("não mexe na lista de antes", () => {
    const copia = [...OBRAS];
    ordenarParaGaveta(OBRAS, "cadastro");
    ordenarParaGaveta(OBRAS, "ano");
    expect(OBRAS).toEqual(copia);
  });

  it("fica lembrada neste computador; um valor estranho volta ao autor", () => {
    const guardado = new Map<string, string>();
    const armazem = { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v) };
    expect(lerOrdemDaGaveta(armazem)).toBe("autor");
    gravarOrdemDaGaveta("ano", armazem);
    expect(lerOrdemDaGaveta(armazem)).toBe("ano");
    guardado.set(CHAVE_DA_ORDEM_DA_GAVETA, "outra");
    expect(lerOrdemDaGaveta(armazem)).toBe("autor");
    expect(lerOrdemDaGaveta(null)).toBe("autor");
  });
});

const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } as Citacao })) });
const doc = (blocos: Bloco[]): Documento => ({ ...documentoVazio(), referencias: OBRAS, blocos });

describe("o 2020a na gaveta", () => {
  it("as obras do mesmo autor e ano levam as letras das citações (na ABNT, pela data)", () => {
    const d = doc([cita("silva-b", "silva-a", "costa"), { tipo: "referencias" }]);
    expect(anosComLetra(d, carregarNorma("abnt.txt").modelo)).toEqual({ "silva-a": "2020a", "silva-b": "2020b" });
  });

  it("sem citação das duas, nenhuma letra", () => {
    expect(anosComLetra(doc([cita("silva-a", "costa")]), carregarNorma("abnt.txt").modelo)).toEqual({});
  });
});

describe("as mais citadas primeiro no @", () => {
  it("pela contagem do trabalho; o empate fica na ordem da gaveta", () => {
    const vezes = contarCitacoes([cita("costa", "silva-b"), cita("costa"), cita("silva-b", "costa")]);
    expect(vezes.get("costa")).toBe(3);
    expect(ids(obrasDoArroba(OBRAS, "", vezes))).toEqual(["costa", "silva-b", "alves", "semano", "silva-a"]);
    // A busca continua valendo.
    expect(ids(obrasDoArroba(OBRAS, "silva", vezes))).toEqual(["silva-b", "silva-a"]);
    // Sem contagem, a ordem de antes.
    expect(ids(obrasDoArroba(OBRAS, ""))).toEqual(ids(ordenarParaGaveta(OBRAS)));
  });

  it("a obra original cadastrada de um apud também conta", () => {
    const c = { tipo: "apud", obra: { referencia: "costa" }, original: "Freud", referenciaOriginal: "alves" } as unknown as Citacao;
    expect(vezesDasObras([c]).get("alves")).toBe(1);
  });
});

describe("Novo capítulo deste livro", () => {
  it("um livro organizado: os organizadores, o título do livro, a edição, a cidade, a editora e a data; os autores do capítulo por escrever", () => {
    const org = livro("org", "Spink", { ano: 2011, mes: 4 }, "Práticas discursivas", {
      subtitulo: "aproximações teóricas",
      edicao: "2",
      autoresOrganizadores: true,
      url: "https://exemplo.org/livro",
      doi: "10.1/livro",
      acesso: { ano: 2024, mes: 1, dia: 2 },
      notas: "Do livro.",
    });
    const f = capituloDoLivro(org);
    expect(f.tipo).toBe("capitulo");
    expect(f.texto["publicacao.titulo"]).toBe("Práticas discursivas");
    expect(f.texto["publicacao.subtitulo"]).toBe("aproximações teóricas");
    expect([f.texto.edicao, f.texto.cidade, f.texto.editora]).toEqual(["2", "São Paulo", "Editora"]);
    expect(f.data).toEqual({ ano: "2011", mes: "4", dia: "" });
    expect(f.organizadores).toEqual([{ tipo: "pessoa", sobrenome: "Spink", prenomes: "Ana" }]);
    expect(f.autores).toEqual([{ tipo: "pessoa", sobrenome: "", prenomes: "" }]);
    // O que é do livro não vai.
    expect([f.texto.url, f.texto.titulo, f.texto.notas, f.acesso.ano]).toEqual(["", "", "", ""]);
  });

  it("um livro de autores: os nomes não vêm (nem como autores do capítulo, nem como organizadores); salvo, é uma obra nova", () => {
    const f = capituloDoLivro(livro("dele", "Freire", { ano: 1987 }, "Pedagogia do oprimido"));
    expect(f.autores).toEqual([{ tipo: "pessoa", sobrenome: "", prenomes: "" }]);
    expect(f.organizadores).toEqual([]);
    f.autores = [{ tipo: "pessoa", sobrenome: "Freire", prenomes: "Paulo" }];
    f.texto.titulo = "Justificativa da pedagogia do oprimido";
    f.texto.paginas = "31-50";
    const r = formularioParaReferencia(f, { existentes: ["dele"] });
    if (!r.ok) throw new Error(JSON.stringify(r.erros));
    expect(r.referencia.id).not.toBe("dele");
    expect(r.referencia).toMatchObject({ tipo: "capitulo", titulo: "Justificativa da pedagogia do oprimido", publicacao: { titulo: "Pedagogia do oprimido" }, paginas: "31-50", data: { ano: 1987 } });
  });
});

describe("Passar para minúsculas", () => {
  it("só oferece quando o título tem maiúsculas a mais", () => {
    expect(pedeMinusculas("PEDAGOGIA DO OPRIMIDO")).toBe(true);
    expect(pedeMinusculas("Psicologia Da Saúde Mental No Brasil")).toBe(true);
    expect(pedeMinusculas("Freud e a clínica do SUS")).toBe(false);
    expect(pedeMinusculas("Psicologia clínica")).toBe(false);
    expect(pedeMinusculas("")).toBe(false);
    expect(todoEmMaiusculas("SUS")).toBe(false);
  });

  it("maiúscula só na primeira letra, com as siglas e as maiúsculas no meio como estão", () => {
    expect(paraMinusculas("Psicologia Da Saúde Mental No SUS")).toBe("Psicologia da saúde mental no SUS");
    expect(paraMinusculas("O Uso Do iPhone Por McDonald")).toBe("O uso do iPhone por McDonald");
    expect(paraMinusculas("Saúde-Mental Em Tempos De COVID-19")).toBe("Saúde-mental em tempos de COVID-19");
  });

  it("tudo em maiúsculas: tudo vira minúscula (não dá para separar as siglas)", () => {
    expect(paraMinusculas("PEDAGOGIA DO OPRIMIDO")).toBe("Pedagogia do oprimido");
    expect(paraMinusculas("“O EU E O ISSO”: ESTUDO")).toBe("“O eu e o isso”: estudo");
  });

  it("o subtítulo guarda a primeira letra como veio", () => {
    expect(paraMinusculas("Uma Introdução Crítica", "como estava")).toBe("Uma introdução crítica");
    expect(paraMinusculas("uma Introdução Crítica", "como estava")).toBe("uma introdução crítica");
  });
});

describe("o nome curto da revista vindo do Crossref", () => {
  const ficha = (message: Record<string, unknown>) => ({
    status: "ok",
    "message-type": "work",
    message: { DOI: "10.1234/teste", type: "journal-article", title: ["Um título"], "container-title": ["Psicologia & Sociedade"], ...message },
  });
  const converter = (r: unknown) => {
    const c = converterCrossref(r, { existentes: [], sorteio: () => 0.5 });
    if (!c.ok) throw new Error("devia converter");
    return c.referencia;
  };

  it("entra no campo do nome abreviado", () => {
    expect(converter(ficha({ "short-container-title": ["Psicol. Soc."] })).publicacao).toEqual({ titulo: "Psicologia & Sociedade", tituloAbreviado: "Psicol. Soc." });
  });

  it("igual ao nome inteiro, ou sem ele, não entra", () => {
    expect(converter(ficha({ "short-container-title": ["psicologia & sociedade"] })).publicacao).toEqual({ titulo: "Psicologia & Sociedade" });
    expect(converter(ficha({})).publicacao).toEqual({ titulo: "Psicologia & Sociedade" });
  });
});
