// Uma lista de referências em cada bloco, e as obras citadas só em tabelas e figuras depois das do texto (R27o-8, itens 62 e 63).

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it, vi } from "vitest";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { doProcessador, documentoParaTypstComLista } from "../conversor/com-lista";
import { textoDe } from "../documento/lista";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import type { NormaDoTrabalho } from "../modelos/norma";
import { documentoParaWordComLista } from "../word/com-lista";
import { planoDasListas } from "./dados-da-lista";
import { textoDaReferencia } from "./lista";
import { listasDoEditor } from "./lista-no-editor";
import { pedacosComoTexto } from "./motor";
import { avisosDoTexto, montarTodas } from "./todas";

vi.setConfig({ testTimeout: 60_000 });

const LISTAS = { "Lista de referências › listas": "uma em cada bloco de lista" };
const DEPOIS = { "Lista de referências › obras só em tabelas e figuras": "depois das do texto" };
const NUMERICO = { "sistema de chamada": "numérico", "citação, forma do número": "entre colchetes" };

const REFERENCIAS: Referencia[] = ["a", "b", "c", "d", "e", "f", "g"].map((id, i) => ({
  id,
  tipo: "livro",
  // Do fim do alfabeto para o começo: a ordem alfabética e a das citações nunca são a mesma.
  autores: [{ sobrenome: `${"ZYXWVUT"[i]}ago`, prenomes: "Ana" }],
  titulo: `Obra ${id}`,
  cidade: "São Paulo",
  editora: "Editora",
  data: { ano: 2010 + i },
}));
const citacao = (...ids: string[]) => ({ citacao: { tipo: "parenteses", obras: ids.map((referencia) => ({ referencia })) } as Citacao });
const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: "Texto " }, citacao(...ids), { texto: "." }] });
const titulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });
const lista: Bloco = { tipo: "referencias" };
/** Cada bloco é um objeto só dele, como no editor. */
const semRepetir = (blocos: Bloco[]) => blocos.map((b) => ({ ...b }));
const tabela = (...ids: string[]): Bloco => ({ tipo: "tabela", titulo: [{ texto: "Medidas" }], cabecalho: 0, linhas: ids.map((id) => [[citacao(id)]]), fonte: [{ texto: "Autora." }] }) as unknown as Bloco;
const doc = (blocos: Bloco[], extra: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), referencias: REFERENCIAS, blocos: semRepetir(blocos), ...extra });

const VANCOUVER = (ajustes: Record<string, string>) => normaComEstiloDoZotero("abnt.txt", "nlm-citation-sequence.csl", undefined, {}, ajustes);
const IEEE = (ajustes: Record<string, string>) => normaComEstiloDoZotero("abnt.txt", "ieee.csl", undefined, {}, ajustes);
const DO_APUD = (ajustes: Record<string, string>) => carregarNorma("abnt.txt", { ...NUMERICO, ...ajustes });

/** As citações, na ordem do texto, e as obras de cada lista com o número que a frente da referência traz. */
function sai(d: Documento, n: NormaDoTrabalho) {
  const pronto = doProcessador(d, n.modelo, n.csl);
  return {
    citacoes: (pronto.citacoes ?? montarTodas(d, n.perfil)).map((m) => pedacosComoTexto(m.pedacos, false)),
    listas: pronto.listas?.porBloco.map((l) => l.lista.referencias.map((r) => `${/\d+/.exec(textoDaReferencia(r))?.[0]}${r.id}`)),
    consultadas: pronto.listas?.consultadas?.referencias.map((r) => r.id),
  };
}
const obras = (d: Documento, n: NormaDoTrabalho) => doProcessador(d, n.modelo, n.csl).listas!.porBloco.map((l) => l.lista.referencias.map((r) => r.id));

describe("uma lista em cada bloco", () => {
  const artigo = doc([titulo("Introdução"), cita("c", "a"), cita("b"), lista, titulo("Métodos"), cita("a"), cita("e", "d"), lista]);

  it.each([
    ["a numeração do Apud", DO_APUD],
    ["o Vancouver", VANCOUVER],
    ["o IEEE", IEEE],
  ])("%s: nenhuma obra se repete, e o número continua", (_nome, norma) => {
    const r = sai(artigo, norma(LISTAS));
    expect(r.listas).toEqual([
      ["1c", "2a", "3b"],
      ["4e", "5d"],
    ]);
    expect(r.citacoes.map((c) => c.match(/\d+/g)!.join())).toEqual(["1,2", "3", "2", "4,5"]);
  });

  it("no autor e data, cada lista na ordem de sempre", () => {
    expect(obras(artigo, carregarNorma("abnt.txt", LISTAS))).toEqual([["c", "b", "a"], ["e", "d"]]);
    expect(obras(artigo, carregarNorma("apa.txt", LISTAS))).toEqual([["c", "b", "a"], ["e", "d"]]);
    expect(obras(artigo, normaComEstiloDoZotero("abnt.txt", "chicago-author-date.csl", undefined, {}, LISTAS))).toEqual([["c", "b", "a"], ["e", "d"]]);
  });

  it("mudar um parágrafo de lugar não deixa uma obra fora das duas nem nas duas", () => {
    const blocos = artigo.blocos.filter((b) => b.tipo === "paragrafo");
    for (const norma of [DO_APUD(LISTAS), VANCOUVER(LISTAS), carregarNorma("apa.txt", LISTAS)])
      for (let corte = 0; corte <= blocos.length; corte++) {
        const d = doc([...blocos.slice(0, corte), lista, ...blocos.slice(corte), lista]);
        expect(obras(d, norma).flat().sort()).toEqual(["a", "b", "c", "d", "e"]);
      }
  });

  it("o citado depois do último bloco entra nele, e as obras sem citação saem uma vez só, no fim", () => {
    const d = doc([cita("c"), lista, cita("a"), lista, cita("b")], { obrasSemCitacao: { f: "nas referências", g: "consultada", c: "nas referências" } });
    for (const norma of [DO_APUD(LISTAS), VANCOUVER(LISTAS)]) expect(sai(d, norma)).toMatchObject({ listas: [["1c"], ["2a", "3b", "4f"]], consultadas: ["g"] });
    const junto = DO_APUD({ ...LISTAS, "referências, obras consultadas": "junto das referências" });
    expect(sai(d, junto)).toMatchObject({ listas: [["1c"], ["2a", "3b", "4f", "5g"]], consultadas: undefined });
  });

  it("o bloco sem obra nova fica vazio, e a lista seguinte continua", () => {
    expect(obras(doc([cita("c"), lista, cita("c"), lista, cita("a"), lista]), DO_APUD(LISTAS))).toEqual([["c"], [], ["a"]]);
  });

  it("a obra original de um apud, quando vai para a lista, sai na lista do apud, com o número dele", () => {
    const apud: Bloco = { tipo: "paragrafo", trechos: [{ citacao: { tipo: "apud", original: "", referenciaOriginal: "g", obra: { referencia: "b" } } as Citacao }] };
    const d = doc([cita("c"), apud, lista, cita("g", "a"), lista]);
    const naLista = { ...LISTAS, "citação de citação, nas referências": "também a obra original" };
    for (const norma of [DO_APUD(naLista), VANCOUVER(naLista)]) expect(sai(d, norma).listas).toEqual([["1c", "2g", "3b"], ["4a"]]);
    // Fora da lista no apud, ela é da lista em que foi citada de verdade.
    const so = { ...LISTAS, "citação de citação, nas referências": "só a obra consultada" };
    for (const norma of [DO_APUD(so), VANCOUVER(so)]) expect(sai(d, norma).listas).toEqual([["1c", "2b"], ["3g", "4a"]]);
  });

  it("as letras do ano são as das citações, também num estilo importado", () => {
    const irmas = REFERENCIAS.map((r) => (r.id === "a" || r.id === "b" ? { ...r, autores: REFERENCIAS[0].autores, data: { ano: 2015 } } : r));
    const d = { ...doc([cita("b"), lista, cita("a"), lista]), referencias: irmas };
    for (const n of [carregarNorma("abnt.txt", LISTAS), carregarNorma("apa.txt", LISTAS), normaComEstiloDoZotero("abnt.txt", "apa.csl", undefined, {}, LISTAS)]) {
      const pronto = doProcessador(d, n.modelo, n.csl);
      const letras = (pronto.citacoes ?? montarTodas(d, n.perfil)).map((m) => /2015[ab]/.exec(pedacosComoTexto(m.pedacos, false))?.[0]);
      expect(letras.every(Boolean)).toBe(true);
      expect(pronto.listas!.porBloco.map((l) => /2015[ab]/.exec(textoDaReferencia(l.lista.referencias[0]))?.[0])).toEqual(letras);
    }
  });

  it("no PDF, no Word e no Markdown: as duas listas, cada uma no lugar dela", async () => {
    for (const n of [DO_APUD(LISTAS), VANCOUVER(LISTAS), carregarNorma("apa.txt", LISTAS)]) {
      const ordem = (texto: string, de: RegExp) => [...texto.matchAll(de)].map((m) => m[0].toLowerCase());
      const esperada = (texto: string) => {
        const achadas = ordem(texto, /introdução|métodos|referências|references|obra [a-g]/gi);
        const [um, dois] = doProcessador(artigo, n.modelo, n.csl).listas!.porBloco.map((l) => l.lista.referencias.map((r) => `obra ${r.id}`));
        expect(achadas).toEqual(["introdução", "referências", ...um, "métodos", "referências", ...dois]);
      };
      const typst = documentoParaTypstComLista(artigo, n.modelo, { csl: n.csl });
      esperada(typst.slice(typst.search(/introdução/i)));
      const word = strFromU8(unzipSync(await documentoParaWordComLista(artigo, n.modelo, { csl: n.csl }))["word/document.xml"]).replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, "").replace(/<[^>]+>/g, " ");
      esperada(word.slice(word.search(/introdução/i)));
      const md = documentoParaMarkdownComLista(artigo, n.modelo, { csl: n.csl }).texto;
      esperada(md.slice(md.search(/introdução/i)));
    }
  });

  it("desligada, o segundo bloco fica vazio e há um aviso; ligada, não", () => {
    const n = carregarNorma("abnt.txt");
    expect(listasDoEditor(artigo, doProcessador(artigo, n.modelo, n.csl).listas).blocos.map((b) => b.estilo.length)).toEqual([5, 0]);
    expect(avisosDoTexto(textoDe(artigo)).map((a) => a.tipo)).toEqual(["lista-repetida"]);
    expect(avisosDoTexto(textoDe(artigo), { umaPorBloco: true })).toEqual([]);
    const ligada = carregarNorma("abnt.txt", LISTAS);
    expect(listasDoEditor(artigo, doProcessador(artigo, ligada.modelo, ligada.csl).listas)).toMatchObject({ umaPorBloco: true, porCapitulo: false });
  });
});

describe("as obras citadas só em tabelas e figuras", () => {
  const figura: Bloco = { tipo: "figura", titulo: [{ texto: "Mapa " }, citacao("f")], fonte: [{ texto: "Autora." }], imagem: null } as unknown as Bloco;
  const artigo = doc([cita("a"), tabela("d", "b"), figura, cita("c", "b"), cita("e"), lista]);

  it.each([
    ["a numeração do Apud", DO_APUD],
    ["o Vancouver", VANCOUVER],
    ["o IEEE", IEEE],
  ])("%s: depois das do texto, e a que o texto também cita conta como do texto", (_nome, norma) => {
    expect(sai(artigo, norma({})).listas).toEqual([["1a", "2d", "3b", "4f", "5c", "6e"]]);
    const r = sai(artigo, norma(DEPOIS));
    expect(r.listas).toEqual([["1a", "2c", "3b", "4e", "5d", "6f"]]);
    expect(r.citacoes.map((c) => c.match(/\d+/g)!.join())).toEqual(["1", "5", "3", "6", "2,3", "4"]);
  });

  it("as sem citação continuam no fim, e o intervalo só junta números seguidos", () => {
    const d = doc([cita("a"), tabela("g"), cita("b", "c", "g"), cita("a", "d", "e"), tabela("f"), cita("c", "d", "e"), lista], { obrasSemCitacao: { f: "nas referências" } });
    for (const norma of [DO_APUD(DEPOIS), VANCOUVER(DEPOIS)]) {
      const r = sai(d, norma);
      expect(r.listas).toEqual([["1a", "2b", "3c", "4g", "5d", "6e", "7f"]]);
      expect(r.citacoes.map((c) => c.replace(/[^\d,–-]/g, "").replace("–", "-"))).toEqual(["1", "4", "2-4", "1,5,6", "7", "3,5,6"]);
    }
    const so = doc([cita("a"), tabela("g"), cita("b"), lista], { obrasSemCitacao: { f: "nas referências" } });
    for (const norma of [DO_APUD(DEPOIS), VANCOUVER(DEPOIS)]) expect(sai(so, norma).listas).toEqual([["1a", "2b", "3g", "4f"]]);
  });

  it("com uma lista em cada bloco, a conta é de cada lista", () => {
    const d = doc([cita("a"), tabela("d", "e"), cita("b"), lista, cita("c"), tabela("f"), cita("e", "g"), lista]);
    for (const norma of [DO_APUD({ ...LISTAS, ...DEPOIS }), VANCOUVER({ ...LISTAS, ...DEPOIS })]) {
      expect(sai(d, norma).listas).toEqual([
        ["1a", "2b", "3e", "4d"],
        ["5c", "6g", "7f"],
      ]);
    }
  });

  it("as tabelas no fim do trabalho não mudam a ordem", () => {
    const noFim = { ...DEPOIS, "Ilustrações › Tabela › lugar no trabalho": "no fim do trabalho" };
    for (const norma of [DO_APUD, VANCOUVER]) expect(sai(artigo, norma(noFim))).toEqual(sai(artigo, norma(DEPOIS)));
  });

  it("no autor e data e nas notas, nada muda", () => {
    for (const n of [(a: Record<string, string>) => carregarNorma("abnt.txt", a), (a: Record<string, string>) => carregarNorma("abnt.txt", { "sistema de chamada": "notas", ...a }), (a: Record<string, string>) => normaComEstiloDoZotero("abnt.txt", "chicago-author-date.csl", undefined, {}, a)]) {
      const [sem, com] = [n({}), n(DEPOIS)];
      expect(com.csl).toBe(sem.csl);
      expect(doProcessador(artigo, com.modelo, com.csl)).toEqual(doProcessador(artigo, sem.modelo, sem.csl));
      expect(planoDasListas(artigo, com.modelo)).toEqual(planoDasListas(artigo, sem.modelo));
    }
  });

  it("no PDF e no Word, os mesmos números", async () => {
    for (const n of [DO_APUD(DEPOIS), VANCOUVER(DEPOIS)]) {
      const typst = documentoParaTypstComLista(artigo, n.modelo, { csl: n.csl });
      const word = strFromU8(unzipSync(await documentoParaWordComLista(artigo, n.modelo, { csl: n.csl }))["word/document.xml"]).replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, "").replace(/<[^>]+>/g, "");
      for (const c of sai(artigo, n).citacoes) expect(word).toContain(c);
      expect(typst.search(/Obra d/)).toBeGreaterThan(typst.search(/Obra e/));
      expect(word.search(/Obra d/)).toBeGreaterThan(word.search(/Obra e/));
    }
  });

  it("escrever mais uma citação refaz só ela, com os números certos (o editor)", () => {
    const n = VANCOUVER(DEPOIS);
    const antes = doc([cita("a"), tabela("d"), cita("b"), lista]);
    const depois = doc([cita("a"), cita("b"), tabela("d"), cita("b"), lista]);
    sai(antes, n);
    expect(sai(depois, n).listas).toEqual([["1a", "2b", "3d"]]);
    expect(sai(antes, n).citacoes.map((c) => c.match(/\d+/)![0])).toEqual(["1", "3", "2"]);
  });
});
