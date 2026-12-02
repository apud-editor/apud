// A ordem das referências na lista (parte 5d-3): a regra do modelo
// (Lista de referências › ordem) e as obras do mesmo autor e ano sempre na
// ordem das letras 2020a e 2020b das citações.

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { carregarModelo, carregarNorma, estilosDoApud } from "../../scripts/prova-lib";
import { normaDoTrabalho } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { doProcessador } from "../conversor/com-lista";
import { documentoParaTypst } from "../conversor/typst";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia } from "../documento/modelo";
import { ordemDasReferencias } from "./dados-da-lista";
import { textoDaReferencia, type ListaPronta, type ListasProntas } from "./lista";
import { criarMotor, pedacosComoTexto } from "./motor";
import { estiloOrdenaPeloAutor, naOrdemPedida, nasLetras } from "./ordem-da-lista";
import { perfilDeCitacoes } from "../modelos/ponte";

vi.setConfig({ testTimeout: 60_000 });

const livro = (id: string, sobrenome: string, data: Referencia["data"], titulo: string): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes: "Ana" }],
  titulo,
  cidade: "São Paulo",
  editora: "Editora",
  data,
});

const REFERENCIAS: Referencia[] = [
  livro("costa", "Costa", { ano: 2019 }, "Obra de Costa"),
  livro("alves", "Alves", { ano: 2022 }, "Obra de Alves"),
  livro("braga", "Braga", { ano: 2020 }, "Obra de Braga"),
  // Silva, 2025: o título "Zebra" sai em março; "Abelha", em outubro.
  livro("silva-zebra", "Silva", { ano: 2025, mes: 3 }, "Zebra"),
  livro("silva-abelha", "Silva", { ano: 2025, mes: 10 }, "Abelha"),
];

const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } as Citacao })) });
const doc = (): Documento => ({ ...documentoVazio(), referencias: REFERENCIAS, blocos: [cita("costa", "alves", "braga", "silva-zebra", "silva-abelha"), { tipo: "referencias" }] });
const nomes = (listas: ListasProntas | undefined) => listas!.porBloco[0].lista.referencias.map((r) => textoDaReferencia(r).match(/^([A-Za-zÀ-ú]+)/)![1].toUpperCase() + (/Zebra/.test(textoDaReferencia(r)) ? "-zebra" : /Abelha/.test(textoDaReferencia(r)) ? "-abelha" : ""));
const chamadas = (d: Documento, norma: ReturnType<typeof carregarNorma>) => {
  const motor = criarMotor(d, perfilDeCitacoes(norma.modelo));
  return ["silva-zebra", "silva-abelha"].map((id) => pedacosComoTexto(motor.montar({ tipo: "parenteses", obras: [{ referencia: id }] }).pedacos));
};

describe("o estilo ordena pelo autor?", () => {
  const estilo = (nome: string) => readFileSync(new URL(`../../${nome}`, import.meta.url), "utf8");
  it("os do Apud e os de autor e data, sim; os numéricos, não", () => {
    expect(estiloOrdenaPeloAutor(estilo("modelos/estilos/abnt.csl"))).toBe(true);
    expect(estiloOrdenaPeloAutor(estilo("modelos/estilos/apa.csl"))).toBe(true);
    expect(estiloOrdenaPeloAutor(estilo("testes/estilos/chicago-author-date.csl"))).toBe(true);
    expect(estiloOrdenaPeloAutor(estilo("testes/estilos/ieee.csl"))).toBe(false);
    expect(estiloOrdenaPeloAutor(estilo("testes/estilos/nlm-citation-sequence.csl"))).toBe(false);
  });
});

describe("a ordem pedida, por cima da do estilo", () => {
  const lista: ListaPronta = { recuoDoEstilo: false, referencias: ["b", "c", "a"].map((id) => ({ id, pedacos: [{ texto: `${id.toUpperCase()}.` }] })) };
  const itens = [
    { id: "a", type: "book", issued: { "date-parts": [[2021]] } },
    { id: "b", type: "book", issued: { "date-parts": [[2019]] } },
    { id: "c", type: "book" },
  ];
  const ids = (l: ListaPronta) => l.referencias.map((r) => r.id).join("");

  it("como o estilo manda: a mesma lista; alfabética: pelo texto; pelo ano: sem ano no fim", () => {
    expect(naOrdemPedida(lista, itens, { regra: "como o estilo manda", letras: {} })).toBe(lista);
    expect(ids(naOrdemPedida(lista, itens, { regra: "alfabética", letras: {} }))).toBe("abc");
    expect(ids(naOrdemPedida(lista, itens, { regra: "pelo ano, da mais antiga", letras: {} }))).toBe("bac");
    expect(ids(naOrdemPedida(lista, itens, { regra: "pelo ano, da mais nova", letras: {} }))).toBe("abc");
  });

  it("o mesmo autor e ano segue as letras, nos lugares que o grupo ocupa", () => {
    const letras = { x: { ano: "2020b", grupo: "g" }, y: { ano: "2020a", grupo: "g" } };
    expect(nasLetras([{ id: "x" }, { id: "m" }, { id: "y" }], letras).map((r) => r.id)).toEqual(["y", "m", "x"]);
    const certa = [{ id: "y" }, { id: "x" }];
    expect(nasLetras(certa, letras)).toBe(certa);
  });
});

describe("no trabalho, do modelo ao PDF", () => {
  it("sem a regra, a ordem do estilo; o Em branco, a ABNT e a APA dizem “como o estilo manda”", () => {
    expect(ordemDasReferencias(carregarNorma("abnt.txt").modelo)).toBe("como o estilo manda");
    expect(ordemDasReferencias(carregarNorma("apa.txt").modelo)).toBe("como o estilo manda");
    expect(ordemDasReferencias(carregarModelo("em-branco.txt"))).toBe("como o estilo manda");
    const semARegra = carregarModelo("abnt.txt");
    const semOrdem: ModeloResolvido = { ...semARegra, valores: new Map([...semARegra.valores].map(([el, p]) => [el, new Map([...p].filter(([n]) => !(el === "referencias" && n === "ordem")))])) };
    expect(ordemDasReferencias(semOrdem)).toBe("como o estilo manda");
  });

  it("ABNT: a do estilo (alfabética, o mesmo autor pelo título); pelo ano; e as letras batem com a lista em todas", () => {
    const d = doc();
    const doEstilo = carregarNorma("abnt.txt");
    expect(nomes(doProcessador(d, doEstilo.modelo, doEstilo.csl).listas)).toEqual(["ALVES", "BRAGA", "COSTA", "SILVA-abelha", "SILVA-zebra"]);
    expect(chamadas(d, doEstilo)).toEqual(["(Silva, 2025b)", "(Silva, 2025a)"]);

    const maisNova = carregarNorma("abnt.txt", { "Lista de referências › ordem": "pelo ano, da mais nova" });
    // Silva 2025 primeiro, com a 2025a antes da 2025b (as letras das citações), mesmo a "Zebra" sendo mais nova pela data.
    expect(nomes(doProcessador(d, maisNova.modelo, maisNova.csl).listas)).toEqual(["SILVA-abelha", "SILVA-zebra", "ALVES", "BRAGA", "COSTA"]);
    const maisAntiga = carregarNorma("abnt.txt", { "Lista de referências › ordem": "pelo ano, da mais antiga" });
    expect(nomes(doProcessador(d, maisAntiga.modelo, maisAntiga.csl).listas)).toEqual(["COSTA", "BRAGA", "ALVES", "SILVA-abelha", "SILVA-zebra"]);
  });

  it("ABNT com as letras pela data (um modelo da pessoa): a lista segue as letras (2025a, a de março)", () => {
    const d = doc();
    // A regra é fixa na ABNT; um modelo feito a partir dela pode mudá-la.
    const comRegras = (ajustes: Record<string, string>) => {
      const base = carregarModelo("abnt.txt");
      const valores = new Map([...base.valores].map(([el, p]) => [el, new Map(p)]));
      const ordem = valores.get("citacoes")!.get("citação, mesmo autor e ano, ordem das letras")!;
      valores.get("citacoes")!.set("citação, mesmo autor e ano, ordem das letras", { ...ordem, texto: "pela data" });
      const norma = normaDoTrabalho({ ...base, valores }, estilosDoApud(), ajustes);
      expect(norma.problemas).toEqual([]);
      return norma;
    };
    const pelaData = comRegras({});
    expect(chamadas(d, pelaData)).toEqual(["(Silva, 2025a)", "(Silva, 2025b)"]);
    expect(nomes(doProcessador(d, pelaData.modelo, pelaData.csl).listas)).toEqual(["ALVES", "BRAGA", "COSTA", "SILVA-zebra", "SILVA-abelha"]);
    const alfabetica = comRegras({ "Lista de referências › ordem": "alfabética" });
    // Alfabética pelo texto poria "Abelha" antes de "Zebra"; as letras mandam no mesmo autor e ano.
    expect(nomes(doProcessador(d, alfabetica.modelo, alfabetica.csl).listas)).toEqual(["ALVES", "BRAGA", "COSTA", "SILVA-zebra", "SILVA-abelha"]);
  });

  it("APA: a do estilo e a alfabética dão a mesma lista; a escrita à mão entra pelo próprio texto", () => {
    const d = doc();
    const apa = carregarNorma("apa.txt");
    const alfabetica = carregarNorma("apa.txt", { "Lista de referências › ordem": "alfabética" });
    const doEstilo = doProcessador(d, apa.modelo, apa.csl).listas;
    expect(nomes(doEstilo)).toEqual(["ALVES", "BRAGA", "COSTA", "SILVA-zebra", "SILVA-abelha"]);
    expect(nomes(doProcessador(d, alfabetica.modelo, alfabetica.csl).listas)).toEqual(nomes(doEstilo));
    expect(doEstilo!.ordem).toEqual({ peloTexto: true, letras: { "silva-zebra": "2025a", "silva-abelha": "2025b" } });

    const comAMao: Documento = { ...d, blocos: [d.blocos[0], { tipo: "referencias", aMao: { alves: { texto: [{ texto: "Dutra, A. (2022). Obra de Alves. Editora." }], automatica: "x" } } }] };
    const codigo = documentoParaTypst(comAMao, apa.modelo, { listas: doProcessador(comAMao, apa.modelo, apa.csl).listas });
    const linhas = codigo.split("\n").filter((l) => l.includes("block(par["));
    expect(linhas.map((l) => l.match(/#"([A-Z][a-z]+), /)?.[1])).toEqual(["Braga", "Costa", "Dutra", "Silva", "Silva"]);
  });
});
