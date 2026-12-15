// A lista de referências por dentro (parte 5d-1b): as obras que entram sem
// citação ("nas referências" e as consultadas, ideia 32 da decisão 37), a
// lista ao fim de cada capítulo (ideia 24), as referências escritas à mão e as
// movidas (decisões 6 e 15), no arquivo, no editor e no PDF.

import { describe, expect, it, vi } from "vitest";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { doProcessador } from "../conversor/com-lista";
import { documentoParaTypst } from "../conversor/typst";
import { escreverArquivo, lerArquivo } from "../arquivos/formato";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { documentoVazio, type Bloco, type Citacao, type Documento, type ListaDeReferencias, type ObraSemCitacao, type Referencia } from "../documento/modelo";
import { planoDasListas } from "./dados-da-lista";
import { textoDaReferencia, type ListasProntas, type ReferenciaPronta } from "./lista";
import { comAsMudancas } from "./lista-a-mao";
import { criarMotor, pedacosComoTexto } from "./motor";
import { avisosDoTexto, montarTodas } from "./todas";

vi.setConfig({ testTimeout: 60_000 });

const livro = (id: string, sobrenome: string, ano: number, titulo: string): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes: "Ana" }],
  titulo,
  cidade: "São Paulo",
  editora: "Editora",
  data: { ano },
});

const REFERENCIAS: Referencia[] = [
  livro("alves", "Alves", 2019, "Obra de Alves"),
  livro("braga", "Braga", 2020, "Obra de Braga"),
  livro("costa", "Costa", 2021, "Obra de Costa"),
  livro("dias", "Dias", 2022, "Obra de Dias"),
  livro("braga2", "Braga", 2020, "Outra obra de Braga"),
];

const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } as Citacao })) });
const capitulo = (titulo: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto: titulo }] });
const lista = (extra: Partial<ListaDeReferencias> = {}): Bloco => ({ tipo: "referencias", ...extra });
const doc = (blocos: Bloco[], obrasSemCitacao?: Record<string, ObraSemCitacao>): Documento => ({ ...documentoVazio(), referencias: REFERENCIAS, blocos, ...(obrasSemCitacao ? { obrasSemCitacao } : {}) });

const abnt = carregarNorma("abnt.txt");
const porCapitulo = carregarNorma("abnt.txt", { "Lista de referências › listas": "ao fim de cada capítulo" });
const ids = (listas: ListasProntas | undefined) => ({ porBloco: listas?.porBloco.map((l) => [l.bloco, l.lista.referencias.map((r) => r.id)]), consultadas: listas?.consultadas?.referencias.map((r) => r.id) });

describe("as obras que entram sem citação", () => {
  it("“nas referências”: na própria lista, depois das citadas, e conta nas letras 2020a e 2020b", () => {
    const d = doc([cita("braga"), lista()], { braga2: "nas referências", alves: "nas referências" });
    expect(criarMotor(d, abnt.perfil).citadas).toEqual(["braga", "alves", "braga2"]);
    // "Obra de Braga" vem antes de "Outra obra de Braga" (a ABNT ordena as letras pelo título).
    expect(textos(montarTodas(d, abnt.perfil))).toEqual(["(Braga, 2020a)"]);
    expect(ids(doProcessador(d, abnt.modelo, abnt.csl).listas)).toEqual({ porBloco: [[1, ["alves", "braga", "braga2"]]], consultadas: undefined });
  });

  it("“consultada”: numa lista separada (ABNT e APA), sem mexer nas letras das citadas; a citada e marcada fica só na lista", () => {
    const d = doc([cita("braga", "costa"), lista()], { braga2: "consultada", dias: "consultada", costa: "consultada" });
    for (const n of [abnt, carregarNorma("apa.txt")]) {
      expect(textos(montarTodas(d, n.perfil))).toEqual(["(Braga, 2020)", "(Costa, 2021)"]);
      expect(ids(doProcessador(d, n.modelo, n.csl).listas)).toEqual({ porBloco: [[1, ["braga", "costa"]]], consultadas: ["braga2", "dias"] });
    }
  });

  it("“junto das referências” (escolha): as consultadas vão na lista, na ordem do estilo", () => {
    const junto = carregarNorma("abnt.txt", { "referências, obras consultadas": "junto das referências" });
    const d = doc([cita("costa"), lista()], { dias: "consultada", alves: "consultada" });
    expect(ids(doProcessador(d, junto.modelo, junto.csl).listas)).toEqual({ porBloco: [[1, ["alves", "costa", "dias"]]], consultadas: undefined });
  });

  it("só obras sem citação, nenhuma citada: a lista e as consultadas saem mesmo assim", () => {
    const d = doc([{ tipo: "paragrafo", trechos: [{ texto: "Sem citações." }] }, lista()], { alves: "nas referências", dias: "consultada" });
    expect(ids(doProcessador(d, abnt.modelo, abnt.csl).listas)).toEqual({ porBloco: [[1, ["alves"]]], consultadas: ["dias"] });
    const typst = documentoParaTypst(d, abnt.modelo, { listas: doProcessador(d, abnt.modelo, abnt.csl).listas });
    expect(typst).toContain("[REFERÊNCIAS]");
    expect(typst).toContain("[Obras consultadas]");
    expect(typst).toContain("ALVES, Ana");
    expect(typst).toContain("DIAS, Ana");
  });

  it("uma marca de obra apagada não estraga nada", () => {
    const d = doc([cita("alves"), lista()], { apagada: "nas referências" });
    expect(ids(doProcessador(d, abnt.modelo, abnt.csl).listas)).toEqual({ porBloco: [[1, ["alves"]]], consultadas: undefined });
  });

  it("num estilo importado: “nas referências” na lista do processador (como não citada), e as consultadas à parte", () => {
    const n = normaComEstiloDoZotero("abnt.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl");
    const d = doc([cita("costa"), lista()], { alves: "nas referências", dias: "consultada" });
    const pronto = doProcessador(d, n.modelo, n.csl);
    expect(textos(pronto.citacoes!)).toEqual(["(Costa, 2021)"]);
    expect(ids(pronto.listas)).toEqual({ porBloco: [[1, ["alves", "costa"]]], consultadas: ["dias"] });
  });
});

describe("a lista ao fim de cada capítulo", () => {
  const texto = (semCitacao?: Record<string, ObraSemCitacao>) =>
    doc([cita("alves"), capitulo("Um"), cita("braga", "alves"), lista(), capitulo("Dois"), cita("costa"), cita("braga"), lista(), { tipo: "apendice", trechos: [{ texto: "A" }] }, cita("dias")], semCitacao);

  it("cada bloco lista as obras citadas desde o de antes; o último leva o que vem depois e as “nas referências”; as consultadas, depois do último", () => {
    expect(planoDasListas(texto(), porCapitulo.modelo).listas.map((l) => [l.bloco, l.itens.map((i) => i.id)])).toEqual([
      [3, ["alves", "braga"]],
      [7, ["costa", "braga", "dias"]],
    ]);
    const comMarcas = texto({ braga2: "nas referências", alves: "consultada" });
    expect(ids(doProcessador(comMarcas, porCapitulo.modelo, porCapitulo.csl).listas)).toEqual({
      porBloco: [
        [3, ["alves", "braga"]],
        [7, ["braga", "braga2", "costa", "dias"]],
      ],
      consultadas: undefined,
    });
  });

  it("as letras são as do trabalho inteiro, as mesmas das citações", () => {
    const d = doc([capitulo("Um"), cita("braga"), lista(), capitulo("Dois"), cita("braga2"), lista()]);
    const listas = doProcessador(d, porCapitulo.modelo, porCapitulo.csl).listas!;
    expect(listas.porBloco.map((l) => l.lista.referencias.map(textoDaReferencia))).toEqual([
      ["BRAGA, Ana. Obra de Braga. São Paulo: Editora, 2020a."],
      ["BRAGA, Ana. Outra obra de Braga. São Paulo: Editora, 2020b."],
    ]);
  });

  it("no PDF: cada lista no fim do capítulo, sem página nova e fora do sumário; no fim do trabalho, como antes", () => {
    const d = texto({ dias: "consultada" });
    const codigo = documentoParaTypst(d, porCapitulo.modelo, { listas: doProcessador(d, porCapitulo.modelo, porCapitulo.csl).listas });
    expect(codigo.match(/heading\(level: 1, numbering: none, outlined: false\)\[REFERÊNCIAS\]/g)).toHaveLength(2);
    expect(codigo).not.toMatch(/pagebreak[^\n]*\n[^\n]*REFERÊNCIAS/);
    const noFim = documentoParaTypst(d, abnt.modelo, { listas: doProcessador(d, abnt.modelo, abnt.csl).listas });
    expect(noFim.match(/outlined: true\)\[REFERÊNCIAS\]/g)).toHaveLength(1);
  });

  it("os avisos: no fim do trabalho, a lista repetida; por capítulo, o capítulo com citações e sem a lista", () => {
    const blocos = [capitulo("Um"), cita("alves"), lista(), capitulo("Dois"), cita("braga"), capitulo("Três"), cita("costa"), lista()];
    expect(avisosDoTexto(blocos).map((a) => a.tipo)).toEqual(["lista-repetida"]);
    expect(avisosDoTexto(blocos, { porCapitulo: true }).map((a) => a.mensagem)).toEqual([expect.stringContaining("O capítulo “Dois” tem citações")]);
    expect(avisosDoTexto([{ tipo: "paragrafo", trechos: [] }], { semCitacao: true }).map((a) => a.tipo)).toEqual(["sem-lista"]);
  });
});

describe("a referência escrita à mão e a movida (só nesta lista)", () => {
  const pronta = (id: string, texto: string): ReferenciaPronta => ({ id, pedacos: [{ texto }] });
  const tres = [pronta("a", "A."), pronta("b", "B."), pronta("c", "C.")];
  // Desde a 5d-3, só a escrita à mão se move: as três estão escritas à mão, com o texto do Apud.
  const todasAMao = Object.fromEntries(tres.map((r) => [r.id, { texto: r.pedacos, automatica: textoDaReferencia(r) }]));
  const ordem = (bloco: Partial<ListaDeReferencias>) => comAsMudancas(tres, { aMao: todasAMao, ...bloco }).referencias.map((r) => r.id);

  it("mover: logo depois de outra, ou para o começo; em ordem; a de referência que saiu da lista é ignorada; a automática não se move", () => {
    expect(ordem({ movidas: [{ referencia: "c", depoisDe: null }] })).toEqual(["c", "a", "b"]);
    expect(ordem({ movidas: [{ referencia: "a", depoisDe: "c" }] })).toEqual(["b", "c", "a"]);
    expect(ordem({ movidas: [{ referencia: "a", depoisDe: "c" }, { referencia: "b", depoisDe: "a" }] })).toEqual(["c", "a", "b"]);
    expect(ordem({ movidas: [{ referencia: "a", depoisDe: "saiu" }, { referencia: "saiu", depoisDe: null }] })).toEqual(["a", "b", "c"]);
    expect(comAsMudancas(tres, { aMao: todasAMao, movidas: [{ referencia: "c", depoisDe: null }] }).referencias[0].movida).toBe(true);
    expect(comAsMudancas(tres, { movidas: [{ referencia: "c", depoisDe: null }] }).referencias.map((r) => r.id)).toEqual(["a", "b", "c"]);
  });

  it("à mão: o texto da pessoa, com as marcas; o aviso quando o montado muda; um texto vazio não vale", () => {
    const r = comAsMudancas(tres, { aMao: { b: { texto: [{ texto: "B à mão, " }, { texto: "obra", italico: true }], automatica: "B." }, c: { texto: [{ texto: "C à mão." }], automatica: "C antigo." }, a: { texto: [{ texto: " " }], automatica: "x" } } });
    expect(r.referencias.map((x) => x.pedacos)).toEqual([[{ texto: "A." }], [{ texto: "B à mão, " }, { texto: "obra", italico: true }], [{ texto: "C à mão." }]]);
    expect(r.referencias[2].automatica).toEqual([{ texto: "C." }]);
    expect(r.avisos).toEqual([{ tipo: "a-mao-mudou", referencia: "c", mensagem: expect.stringContaining("“C.”") }]);
  });

  it("no PDF: a referência à mão e movida para o começo; a movida automática (das consultadas) não vale mais (5d-3)", () => {
    const bloco = lista({
      aMao: { costa: { texto: [{ texto: "COSTA, Ana. " }, { texto: "Escrita à mão", negrito: true }, { texto: "." }], automatica: "COSTA, Ana. Obra de Costa. São Paulo: Editora, 2021." } },
      movidas: [{ referencia: "costa", depoisDe: null }, { referencia: "dias", depoisDe: null }],
    });
    const d = doc([cita("alves", "costa"), bloco], { dias: "consultada", braga: "consultada" });
    const codigo = documentoParaTypst(d, abnt.modelo, { listas: doProcessador(d, abnt.modelo, abnt.csl).listas });
    const linhas = codigo.split("\n").filter((l) => l.includes("block(par["));
    expect(linhas.map((l) => l.match(/#"([A-Z]+), Ana/)?.[1])).toEqual(["COSTA", "ALVES", "BRAGA", "DIAS"]);
    expect(codigo).toContain('#strong[#"Escrita à mão"]');
  });
});

describe("no arquivo e no editor: nada se perde", () => {
  const bloco: ListaDeReferencias = {
    tipo: "referencias",
    excecoes: { "página nova": "não" },
    aMao: { costa: { texto: [{ texto: "COSTA. " }, { texto: "Obra", italico: true }, { texto: " em ", endereco: "https://x.org" }], automatica: "COSTA. Obra." } },
    movidas: [{ referencia: "costa", depoisDe: null }],
  };
  const d = doc([cita("costa"), bloco], { dias: "consultada", alves: "nas referências" });

  it("o arquivo guarda e lê de volta (versão 27); recusa o que está estragado", () => {
    const lido = lerArquivo(escreverArquivo({ nome: "t", modelo: abnt.modelo, ajustes: {}, criadoEm: "", modificadoEm: "", documento: d }));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento.blocos[1]).toEqual(bloco);
    expect(lido.trabalho.documento.obrasSemCitacao).toEqual({ dias: "consultada", alves: "nas referências" });
    const erro = (mudar: (documento: Record<string, unknown>) => void) => {
      const j = JSON.parse(escreverArquivo({ nome: "t", modelo: abnt.modelo, ajustes: {}, criadoEm: "", modificadoEm: "", documento: d }));
      mudar(j.documento);
      const r = lerArquivo(JSON.stringify(j));
      return r.ok ? "" : r.erro;
    };
    expect(erro((x) => (x.obrasSemCitacao = { dias: "lida" }))).toMatch(/as obras sem citação estão estragadas/);
    expect(erro((x) => ((x.blocos as Record<string, unknown>[])[1].movidas = [{ referencia: "costa" }]))).toMatch(/movidas na lista estão estragadas/);
    expect(erro((x) => ((x.blocos as Record<string, unknown>[])[1].aMao = { costa: { texto: [{ texto: "x", italico: "sim" }], automatica: "" } }))).toMatch(/escritas à mão na lista estão estragadas/);
  });

  it("o editor leva e traz o bloco com as mudanças", () => {
    expect(blocosDoEditor(editorDosBlocos([bloco]))).toEqual([bloco]);
    expect(blocosDoEditor(editorDosBlocos([lista()]))).toEqual([lista()]);
  });

  it("um trabalho da versão 26 abre com as regras novas no valor de hoje, e o mesmo PDF", () => {
    const escrito = JSON.parse(escreverArquivo({ nome: "t", modelo: abnt.modelo, ajustes: {}, criadoEm: "", modificadoEm: "", documento: doc([cita("costa"), lista()]) }));
    escrito.versao = 26;
    escrito.documento.versao = 26;
    // Até a 48 a Abertura ficava à parte do texto (R3g-1: a 49 põe tudo numa lista só).
    escrito.documento.abertura = { blocos: [], guardados: [], semIdentificacao: false };
    delete escrito.modelo.valores.referencias.listas;
    delete escrito.modelo.valores.referencias["título das obras consultadas"];
    delete escrito.modelo.valores.citacoes["referências, obras consultadas"];
    const lido = lerArquivo(JSON.stringify(escrito));
    if (!lido.ok) throw new Error(lido.erro);
    const v = (el: string, p: string) => lido.trabalho.modelo.valores.get(el)?.get(p)?.texto;
    expect([v("referencias", "listas"), v("referencias", "título das obras consultadas"), v("citacoes", "referências, obras consultadas")]).toEqual(["no fim do trabalho", "Obras consultadas", "numa lista separada"]);
  });
});

function textos(montadas: { pedacos: Parameters<typeof pedacosComoTexto>[0] }[]) {
  return montadas.map((m) => pedacosComoTexto(m.pedacos));
}
