// A parte 5f-3a por dentro: o bloco "Referência da obra" (decisão 38, item 1),
// para a resenha e a ficha de leitura. A referência montada pelo mesmo
// processador da lista, na forma da lista; por padrão a obra fica só no bloco,
// fora da lista (escolha do Francisco, 05/12/2026), e uma marca a põe também na
// lista; a escrita à mão, como na lista; o arquivo .apud na versão 33.

import { describe, expect, it, vi } from "vitest";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { doProcessador } from "../conversor/com-lista";
import { documentoParaTypst } from "../conversor/typst";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia, type ReferenciaDaObra } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import { planoDasListas } from "./dados-da-lista";
import { semAMargem, textoDaReferencia, type ListasProntas } from "./lista";
import { referenciaDoBloco } from "./lista-a-mao";
import { aReferenciaAMao } from "./a-mao-na-tela";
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
};
const livro = (id: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [p("Silva", "Ana")], titulo, cidade: "São Paulo", editora: "Editora", data: { ano: 2020 } });
const silvaA = livro("a", "Primeira obra");
const silvaB = livro("b", "Segunda obra");

const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } as Citacao })) });
const texto = (t: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: t }] });
const bloco = (obra: string, extra: Partial<ReferenciaDaObra> = {}): ReferenciaDaObra => ({ tipo: "referenciaDaObra", obra, ...extra });
const lista: Bloco = { tipo: "referencias" };
const doc = (referencias: Referencia[], blocos: Bloco[], extra: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), referencias, blocos, ...extra });
const textos = (d: Documento, n = abnt) => montarTodas(d, n.perfil).map((c) => pedacosComoTexto(c.pedacos));
const daLista = (d: Documento, n = abnt) => (doProcessador(d, n.modelo, n.csl).listas?.porBloco ?? []).flatMap((l) => l.lista.referencias.map(textoDaReferencia));
const doBloco = (d: Documento, obra: string, n = abnt) => {
  const r = doProcessador(d, n.modelo, n.csl).listas?.daObra?.[obra]?.referencias[0];
  return r ? textoDaReferencia(r) : undefined;
};
const typst = (d: Documento, n = abnt) => documentoParaTypst(d, n.modelo, { listas: doProcessador(d, n.modelo, n.csl).listas as ListasProntas });

describe("a referência no bloco, montada pelo processador da lista", () => {
  it("ABNT e APA: a mesma referência da lista, mesmo sem o bloco da lista no trabalho (a ficha de leitura)", () => {
    const ficha = doc([freud], [bloco("freud"), texto("O autor parte da tese de que…")]);
    expect(planoDasListas(ficha, abnt.modelo).daObra.map((i) => i.id)).toEqual(["freud"]);
    expect(doBloco(ficha, "freud")).toBe("FREUD, Sigmund. O mal-estar na civilização. São Paulo: Penguin, 2011.");
    expect(doBloco(ficha, "freud", apa)).toBe("Freud, S. (2011). O mal-estar na civilização. Penguin.");
  });

  it("no PDF, um parágrafo na forma da lista (sem recuo da primeira linha, com o recuo das linhas seguintes da APA), no lugar do bloco", () => {
    const resenha = doc([freud], [bloco("freud"), texto("Primeiro parágrafo da resenha.")]);
    const codigo = typst(resenha);
    const onde = codigo.indexOf("O mal-estar na civiliza");
    expect(onde).toBeGreaterThan(0);
    expect(onde).toBeLessThan(codigo.indexOf("Primeiro parágrafo da resenha"));
    const trecho = codigo.slice(codigo.lastIndexOf("#{", onde), onde);
    expect(trecho).toContain("first-line-indent: 0pt, hanging-indent: 0pt");
    expect(trecho).not.toContain("heading(");
    const naApa = typst(resenha, apa);
    expect(naApa.slice(naApa.lastIndexOf("#{", naApa.indexOf("O mal-estar"))).split("\n").slice(0, 3).join("\n")).toContain("hanging-indent: 1.27cm");
  });

  it("um trabalho sem o bloco continua com o mesmo código", () => {
    const d = doc([freud], [cita("freud"), lista]);
    expect(planoDasListas(d, abnt.modelo).daObra).toEqual([]);
    expect(doProcessador(d, abnt.modelo, abnt.csl).listas?.daObra).toBeUndefined();
  });

  it("a obra apagada: o bloco não sai; com o texto à mão, sai o texto", () => {
    const sem = doc([], [bloco("apagada"), texto("Resenha.")]);
    expect(typst(sem)).not.toContain("hanging-indent");
    const aMao = aReferenciaAMao("SILVA, Ana. *Obra*. 2020.", "");
    const comTexto = doc([], [bloco("apagada", { aMao }), texto("Resenha.")]);
    expect(typst(comTexto)).toContain('#emph[#"Obra"]');
  });

  it("sem as listas prontas, o conversor avisa (como na lista)", () => {
    const d = doc([freud], [bloco("freud")]);
    expect(() => documentoParaTypst(d, abnt.modelo)).toThrow(/Referência da obra/);
  });
});

describe("fora da lista por padrão; a marca põe a obra também na lista", () => {
  it("por padrão, a obra citada no texto fica só no bloco: fora da lista e das letras do ano", () => {
    const resenha = doc([silvaA, silvaB], [bloco("a"), cita("a"), cita("b"), lista]);
    expect(daLista(resenha)).toEqual(["SILVA, Ana. Segunda obra. São Paulo: Editora, 2020."]);
    expect(textos(resenha)).toEqual(["(Silva, 2020)", "(Silva, 2020)"]);
    expect(doBloco(resenha, "a")).toBe("SILVA, Ana. Primeira obra. São Paulo: Editora, 2020.");
  });

  it("com “também na lista”, entra na lista (mesmo sem citação) e nas letras; o bloco mostra a letra", () => {
    const naLista = doc([silvaA, silvaB], [bloco("a", { naLista: true }), cita("b"), lista]);
    expect(daLista(naLista)).toEqual(["SILVA, Ana. Primeira obra. São Paulo: Editora, 2020a.", "SILVA, Ana. Segunda obra. São Paulo: Editora, 2020b."]);
    expect(doBloco(naLista, "a")).toBe("SILVA, Ana. Primeira obra. São Paulo: Editora, 2020a.");
    expect(textos(naLista)).toEqual(["(Silva, 2020b)"]);
  });

  it("dois blocos da mesma obra: basta um com a marca; a marca “fora da lista” do trabalho vale sobre o bloco", () => {
    const dois = doc([silvaA], [bloco("a"), bloco("a", { naLista: true }), lista]);
    expect(daLista(dois)).toHaveLength(1);
    expect(planoDasListas(dois, abnt.modelo).daObra.map((i) => i.id)).toEqual(["a"]);
    expect(daLista({ ...dois, foraDaLista: ["a"] })).toEqual([]);
  });

  it("vale sobre “nas referências” e “consultada” quando a obra fica só no bloco", () => {
    expect(daLista(doc([silvaA], [bloco("a"), lista], { obrasSemCitacao: { a: "nas referências" } }))).toEqual([]);
    expect(daLista(doc([silvaA], [bloco("a"), lista], { obrasSemCitacao: { a: "consultada" } }))).toEqual([]);
  });

  it("com a lista ao fim de cada capítulo, a obra do bloco com a marca vai para a lista do capítulo dele", () => {
    const porCapitulo = carregarNorma("abnt.txt", { "Lista de referências › listas": "ao fim de cada capítulo" });
    const d = doc([silvaA, silvaB], [cita("b"), lista, bloco("a", { naLista: true }), lista]);
    expect(planoDasListas(d, porCapitulo.modelo).listas.map((l) => l.itens.map((i) => i.id))).toEqual([["b"], ["a"]]);
  });

  it("num estilo importado: fora da lista, a referência montada sozinha; na lista, o mesmo texto da lista", () => {
    const n = normaComEstiloDoZotero("abnt.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl");
    const fora = doc([silvaA, silvaB], [bloco("a"), cita("a"), cita("b"), lista]);
    const pronto = doProcessador(fora, n.modelo, n.csl);
    expect(pronto.listas?.porBloco[0].lista.referencias.map((r) => r.id)).toEqual(["b"]);
    expect(textoDaReferencia(pronto.listas!.daObra!.a.referencias[0])).toContain("Primeira obra");
    const dentro = doc([silvaA, silvaB], [bloco("a", { naLista: true }), cita("b"), lista]);
    const pronto2 = doProcessador(dentro, n.modelo, n.csl);
    const naLista = pronto2.listas!.porBloco[0].lista.referencias.find((r) => r.id === "a")!;
    expect(pronto2.listas!.daObra!.a.referencias[0]).toEqual(naLista);
  });

  it("num estilo numérico, o bloco sai sem o número da lista", () => {
    const n = normaComEstiloDoZotero("abnt.txt", "ieee.csl");
    const d = doc([silvaA, silvaB], [cita("b"), bloco("a", { naLista: true }), lista]);
    const pronto = doProcessador(d, n.modelo, n.csl).listas!;
    const naLista = pronto.porBloco[0].lista.referencias.find((r) => r.id === "a")!;
    expect(textoDaReferencia(naLista)).toMatch(/^\[2\] /);
    expect(textoDaReferencia(pronto.daObra!.a.referencias[0])).toBe(textoDaReferencia(naLista).replace(/^\[2\] /, ""));
    expect(semAMargem({ id: "x", pedacos: [{ texto: "[1]" }, { texto: " " }, { texto: "A. Silva", italico: true }], margem: 4 }).pedacos).toEqual([{ texto: "A. Silva", italico: true }]);
  });
});

describe("a referência escrita à mão no bloco", () => {
  const montada = "SILVA, Ana. Primeira obra. São Paulo: Editora, 2020.";

  it("vale por cima da montada e avisa quando a montada muda", () => {
    const aMao = aReferenciaAMao("SILVA, Ana. *Primeira obra*: edição revista. São Paulo: Editora, 2020.", montada);
    const d = doc([silvaA], [bloco("a", { aMao })]);
    expect(typst(d)).toContain("edição revista");
    const pronta = doProcessador(d, abnt.modelo, abnt.csl).listas!.daObra!.a.referencias[0];
    expect(referenciaDoBloco(pronta, { obra: "a", aMao }).avisos).toEqual([]);
    const mudou = referenciaDoBloco({ ...pronta, pedacos: [{ texto: "outra" }] }, { obra: "a", aMao });
    expect(mudou.avisos.map((a) => a.tipo)).toEqual(["a-mao-mudou"]);
    expect(mudou.avisos[0].mensagem).toContain("abra o bloco");
    expect(mudou.referencia?.automatica).toEqual([{ texto: "outra" }]);
  });

  it("avisa quando a obra está na lista com a letra do ano e o texto à mão não a traz", () => {
    const aMao = aReferenciaAMao(montada, montada);
    const d = doc([silvaA, silvaB], [bloco("a", { naLista: true, aMao }), cita("b"), lista]);
    const listas = doProcessador(d, abnt.modelo, abnt.csl).listas!;
    expect(referenciaDoBloco(listas.daObra!.a.referencias[0], { obra: "a", aMao }, listas.ordem).avisos.map((a) => a.tipo)).toEqual(["a-mao-mudou", "letra-do-ano"]);
  });

  it("um texto à mão vazio não vale: fica a montada", () => {
    const d = doc([silvaA], [bloco("a", { aMao: { texto: [{ texto: "  " }], automatica: montada } })]);
    expect(typst(d)).toContain("Primeira obra");
  });
});

describe("o bloco no arquivo .apud (versão 33) e no editor", () => {
  const trabalho = (): Trabalho => {
    const r = lerArquivo(readFileSync(new URL("../../testes/artigos/univali-abnt/aqui-na-rua-nao-abnt.apud", import.meta.url), "utf8"));
    if (!r.ok) throw new Error(r.erro);
    return r.trabalho;
  };

  it("vai e volta; sem a obra, ou com o texto à mão estragado, o arquivo está estragado; a versão 32 não tem o bloco", () => {
    expect(VERSAO_DO_ARQUIVO).toBeGreaterThanOrEqual(33);
    const t = trabalho();
    const obra = t.documento.referencias[0].id;
    const aMao = aReferenciaAMao("Texto *à mão*.", "Montada.");
    const blocos: Bloco[] = [bloco(obra), bloco(obra, { naLista: true, aMao }), ...textoDe(t.documento)];
    const ida = { ...t, documento: { ...t.documento, blocos } };
    const volta = lerArquivo(escreverArquivo(ida));
    if (!volta.ok) throw new Error(volta.erro);
    expect(volta.trabalho.documento.blocos.slice(0, 2)).toEqual(blocos.slice(0, 2));
    const estragar = (mudar: (j: any) => void) => {
      const j = JSON.parse(escreverArquivo(ida));
      mudar(j);
      return lerArquivo(JSON.stringify(j));
    };
    expect(estragar((j) => (j.documento.blocos[0].obra = ""))).toMatchObject({ ok: false, erro: expect.stringContaining("não diz qual é a obra") });
    expect(estragar((j) => (j.documento.blocos[1].aMao = { texto: "x" }))).toMatchObject({ ok: false, erro: expect.stringContaining("escrita à mão") });
    expect(estragar((j) => (j.documento.blocos[1].naLista = "sim"))).toMatchObject({ ok: false });
    expect(estragar((j) => (j.versao = j.documento.versao = 32))).toMatchObject({ ok: false });
  });

  it("vai e volta do editor; sem a obra, não volta", () => {
    const aMao = aReferenciaAMao("Texto.", "Montada.");
    const blocos: Bloco[] = [bloco("freud"), bloco("freud", { naLista: true, aMao }), texto("Resenha.")];
    expect(blocosDoEditor(editorDosBlocos(blocos))).toEqual(blocos);
    expect(blocosDoEditor({ type: "doc", content: [{ type: "referenciaDaObra", attrs: { obra: null } }, { type: "paragraph" }] })).toEqual([{ tipo: "paragrafo", trechos: [] }]);
  });
});
