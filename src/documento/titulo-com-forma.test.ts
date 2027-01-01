import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lerArquivo, escreverArquivo, VERSAO_DO_ARQUIVO } from "../arquivos/formato";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "../biblioteca/arquivo";
import { camposDiferentes, gravarNaBiblioteca, impressaoDosDados, juntarNaBiblioteca, ligarAoAbrir, oQueMudouNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import { mesmaObra } from "../biblioteca/mesma-obra";
import { destravarObras } from "../biblioteca/trava";
import { comAMudanca } from "./atalhos";
import type { DadosDoTrabalho, Referencia, TrechoDoTitulo } from "./modelo";
import { comOTitulo, comoTitulo, semFormaVelha, tituloPorExtensoEmTrechos, trechosDoTitulo } from "./titulo-com-forma";
import { tituloPorExtenso } from "./titulo-do-comeco";
import { buscarReferencias } from "../referencias/lista";

const dados: DadosDoTrabalho = { tipo: "tcc", idioma: "pt-BR", titulo: "", autores: ["Ana Souza"] };
const RAIZ = "\\sqrt{s_{NN}} = 5{,}02";

describe("a aparência do título (R27e-3)", () => {
  it("o texto legível fica no título, e a forma ao lado, só quando existe", () => {
    const d = comOTitulo(dados, "titulo", [{ texto: "Correlações a " }, { formula: RAIZ }, { texto: " TeV" }]);
    expect(d.titulo).toBe("Correlações a √(s_NN) = 5,02 TeV");
    expect(d.formaDoTitulo).toEqual([{ texto: "Correlações a " }, { formula: RAIZ, legivel: "√(s_NN) = 5,02" }, { texto: " TeV" }]);
    expect(comOTitulo(d, "titulo", [{ texto: "Só texto" }])).toEqual({ ...dados, titulo: "Só texto" });
    expect(comOTitulo(dados, "subtitulo", [])).toEqual(dados);
  });

  it("quem muda só o texto não leva a aparência que não combina mais", () => {
    const d = comOTitulo(dados, "titulo", [{ texto: "Aspectos de " }, { texto: "Homo sapiens", marcas: ["italico"] }]);
    const mudado = { ...d, titulo: "Outro título" };
    expect(trechosDoTitulo(mudado)).toEqual([{ texto: "Outro título" }]);
    expect(semFormaVelha(mudado)).toEqual({ ...dados, titulo: "Outro título" });
    expect(semFormaVelha(d)).toBe(d);
  });

  it("um texto colado entra numa linha só, com o que o título aceita: sem negrito, nota nem citação", () => {
    const { texto, forma } = comoTitulo([{ texto: "Linha um\nlinha ", marcas: ["negrito"] }, { texto: "dois", marcas: ["negrito", "italico"] }, { nota: { trechos: [{ texto: "x" }] } }, { citacao: { obras: [] } as never }, { formula: " " }]);
    expect(texto).toBe("Linha um linha dois");
    expect(forma).toEqual([{ texto: "Linha um linha " }, { texto: "dois", marcas: ["italico"] }]);
  });

  it("o título por extenso em trechos diz o mesmo que o texto", () => {
    let d = comOTitulo({ ...dados }, "titulo", [{ texto: " " }, { formula: "x^2" }, { texto: " em jogo " }]);
    d = comOTitulo(d, "subtitulo", [{ texto: "H" }, { texto: "2", marcas: ["subscrito"] }, { texto: "O" }]);
    const trechos = tituloPorExtensoEmTrechos(d);
    expect(comoTitulo(trechos).texto).toBe(tituloPorExtenso(d));
    expect(trechos).toEqual([{ formula: "x^2", legivel: "x²" }, { texto: " em jogo: H" }, { texto: "2", marcas: ["subscrito"] }, { texto: "O" }]);
  });

  it("um atalho que passa a valer outra coisa muda a fórmula do título e o texto dela", () => {
    const d = comOTitulo(dados, "titulo", [{ texto: "Em " }, { formula: "\\R", vale: "x^2" }]);
    expect(d.titulo).toBe("Em x²");
    const novo = comAMudanca(d, null, [{ nome: "R", valor: "x^3" }]);
    expect(novo.titulo).toBe("Em x³");
    expect(trechosDoTitulo(novo)[1]).toMatchObject({ formula: "\\R", vale: "x^3", legivel: "x³" });
  });
});

const exemplo = (nome: string) => readFileSync(new URL(`../arquivos/exemplos/${nome}`, import.meta.url), "utf8");

describe("a forma dos títulos no arquivo (.apud 67)", () => {
  const com = (versao: number, mudar: (j: { documento: { dados: Record<string, unknown>; referencias: Array<Record<string, unknown>> } }) => void) => {
    const j = JSON.parse(exemplo("trabalho-de-teste-versao-66.apud"));
    j.versao = j.documento.versao = versao;
    mudar(j);
    return lerArquivo(JSON.stringify(j));
  };
  const forma: TrechoDoTitulo[] = [{ texto: "Trabalho de " }, { formula: "x^2", legivel: "x²" }];
  const daObra: TrechoDoTitulo[] = [{ texto: "CO" }, { texto: "2", marcas: ["subscrito"] }];
  const comTudo = (j: Parameters<Parameters<typeof com>[1]>[0]) => {
    Object.assign(j.documento.dados, { titulo: "Trabalho de x²", formaDoTitulo: forma });
    Object.assign(j.documento.referencias[0], { titulo: "CO2", formaDoTitulo: daObra, publicacao: { titulo: "CO2", formaDoTitulo: daObra } });
  };

  it("vai e volta igual; dito da 66, o arquivo está estragado", () => {
    const r = com(67, comTudo);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.dados.formaDoTitulo).toEqual(forma);
    expect(r.trabalho.documento.referencias[0]).toMatchObject({ formaDoTitulo: daObra, publicacao: { formaDoTitulo: daObra } });
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    expect(com(66, comTudo).ok).toBe(false);
    expect(com(66, () => {}).ok).toBe(true);
  });

  it("a forma que não diz o mesmo que o texto não se lê nem se grava; a torta estraga", () => {
    const r = com(67, (j) => Object.assign(j.documento.dados, { titulo: "Outro", formaDoTitulo: forma }));
    if (!r.ok) throw new Error(r.erro);
    expect("formaDoTitulo" in r.trabalho.documento.dados).toBe(false);
    r.trabalho.documento.dados.formaDoTitulo = forma;
    r.trabalho.documento.referencias[0].formaDoTitulo = forma;
    expect(escreverArquivo(r.trabalho)).not.toContain("formaDoTitulo");
    for (const torta of ["x", [], [{}], [{ formula: "x" }], [{ texto: "Outro", marcas: ["negrito"] }], [{ nota: {} }]]) expect(com(67, (j) => Object.assign(j.documento.dados, { titulo: "Outro", formaDoTitulo: torta })).ok, JSON.stringify(torta)).toBe(false);
  });

  it("os atalhos do trabalho valem na fórmula do título, e o que ela vale não vai para o arquivo", () => {
    const r = com(67, (j) => {
      Object.assign(j.documento, { atalhos: [{ nome: "R", valor: "x^2" }] });
      Object.assign(j.documento.dados, { titulo: "Em x²", formaDoTitulo: [{ texto: "Em " }, { formula: "\\R", legivel: "x²" }] });
    });
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.dados.formaDoTitulo?.[1]).toEqual({ formula: "\\R", vale: "x^2", legivel: "x²" });
    expect(escreverArquivo(r.trabalho)).not.toContain('"vale"');
  });
});

describe("a biblioteca da versão 7 e a forma do título de uma obra", () => {
  const AGORA = "2026-12-31T15:00:00.000Z";
  const texto = exemplo("biblioteca-versao-7.apudbiblioteca");
  const lida = lerBiblioteca(texto);
  if (!lida.ok) throw new Error(lida.erro);

  it("abre como está, e a gravação seguinte só muda o número da versão", () => {
    expect([lida.versaoDoArquivo, VERSAO_DA_BIBLIOTECA, VERSAO_DO_ARQUIVO]).toEqual([7, 8, 68]);
    expect(JSON.parse(escreverBiblioteca(lida.biblioteca))).toEqual({ ...JSON.parse(texto), versao: 8 });
  });

  it("nenhuma obra parece mudada ao abrir um trabalho da versão 66 ligado a ela", () => {
    const t = lerArquivo(exemplo("trabalho-de-teste-versao-66.apud"));
    if (!t.ok) throw new Error(t.erro);
    expect(t.trabalho.documento.referencias.every((r) => r.biblioteca?.dados)).toBe(true);
    const l = ligarAoAbrir(lida.biblioteca, { criadoEm: t.trabalho.criadoEm, referencias: t.trabalho.documento.referencias }, AGORA);
    // Só a que ganhou o "ignorar" depois de o trabalho fechar recebe a marca, como antes.
    expect(l.atualizadas).toHaveLength(1);
    expect(l.travadas).toEqual([]);
    expect(oQueMudouNaBiblioteca(l.biblioteca, l.referencias)).toEqual([]);
  });

  const comForma = (r: Referencia): Referencia => ({ ...r, formaDoTitulo: [{ texto: "Captura de CO" }, { texto: "2", marcas: ["subscrito"] }] });
  const obra: Referencia = { id: "a1", tipo: "artigo", autores: [{ sobrenome: "Lima" }], titulo: "Captura de CO2", data: { ano: 2020 } };
  const opcoes = (doTrabalho: Referencia[], trabalho: string) => ({ trabalho, doTrabalho, agora: AGORA });

  it("dita da 7, a forma a estraga; na 8, vai e volta", () => {
    const j = JSON.parse(texto);
    j.obras[0].obra = { ...comForma(obra), id: j.obras[0].codigo };
    expect(lerBiblioteca(JSON.stringify(j)).ok).toBe(false);
    const r = lerBiblioteca(JSON.stringify({ ...j, versao: 8 }));
    if (!r.ok) throw new Error(r.erro);
    expect(r.biblioteca.obras[0].obra.formaDoTitulo).toEqual(comForma(obra).formaDoTitulo);
    expect(lerBiblioteca(escreverBiblioteca(r.biblioteca))).toEqual(r);
  });

  it("a obra que só ganhou a forma não “mudou”: a diferença segue para o trabalho, e as janelas não a mostram", () => {
    const vazia: Biblioteca = { obras: [] };
    const a = gravarNaBiblioteca(vazia, obra, opcoes([], "A"));
    const mudada = gravarNaBiblioteca(a.biblioteca, comForma(a.obra), opcoes([a.obra], "A"));
    expect(camposDiferentes(obra, comForma(obra))).toEqual([]);
    expect(oQueMudouNaBiblioteca(mudada.biblioteca, [a.obra])).toEqual([]);
    const l = ligarAoAbrir(mudada.biblioteca, { criadoEm: "A", referencias: [a.obra] }, AGORA);
    expect(l.referencias[0].formaDoTitulo).toEqual(comForma(obra).formaDoTitulo);
    expect(l.travadas).toEqual([]);
  });

  it("a mesma obra cadastrada sem a forma recebe a da biblioteca, em vez de a tirar de lá", () => {
    const a = gravarNaBiblioteca({ obras: [] }, comForma(obra), opcoes([], "A"));
    const b = gravarNaBiblioteca(a.biblioteca, { ...obra, id: "outra" }, opcoes([], "B"));
    expect(b.biblioteca.obras).toHaveLength(1);
    expect(b.obra.formaDoTitulo).toEqual(comForma(obra).formaDoTitulo);
    const l = ligarAoAbrir(b.biblioteca, { criadoEm: "B", referencias: [b.obra] }, AGORA);
    expect(l.biblioteca.obras[0].obra.formaDoTitulo).toEqual(comForma(obra).formaDoTitulo);
    // Travada sem a forma, e destravada: também não a tira.
    const travada = { ...obra, biblioteca: { ...b.obra.biblioteca!, travada: true as const } };
    expect(destravarObras(b.biblioteca, [travada], {})[0].formaDoTitulo).toEqual(comForma(obra).formaDoTitulo);
  });

  it("juntar duas obras com o mesmo título fica com a forma da que a tem", () => {
    const a = gravarNaBiblioteca({ obras: [] }, { ...obra, paginas: "1-2" }, opcoes([], "A"));
    const b = gravarNaBiblioteca(a.biblioteca, { ...comForma(obra), id: "b1", paginas: "3" }, opcoes([], "B"));
    const [fica, sai] = b.biblioteca.obras.map((o) => o.codigo);
    expect(juntarNaBiblioteca(b.biblioteca, sai, fica, AGORA).obras[0].obra).toMatchObject({ paginas: "1-2", formaDoTitulo: comForma(obra).formaDoTitulo });
  });

  it("“CO₂” com o sinal, com o subscrito e sem nada são a mesma obra; a busca acha os três", () => {
    const comSinal = { ...obra, id: "a2", titulo: "Captura de CO₂" };
    expect(mesmaObra(comSinal, comForma(obra))).toBe(true);
    expect(mesmaObra(comSinal, { ...obra, titulo: "Captura de CO3" })).toBe(false);
    // O "™" não é um índice: continua sem contar.
    expect(mesmaObra({ ...obra, titulo: "Ensaio com Prozac™" }, { ...obra, titulo: "Ensaio com Prozac" })).toBe(true);
    const comFormula = comOTitulo({ ...obra, titulo: "" }, "titulo", [{ texto: "Jatos a " }, { formula: RAIZ }, { texto: " TeV" }]);
    expect(mesmaObra(comFormula, { ...obra, titulo: "Jatos a √s_NN = 5,02 TeV" })).toBe(true);
    expect(buscarReferencias([comSinal, comForma(obra)], "co2")).toHaveLength(2);
    expect(buscarReferencias([comSinal, comForma(obra)], "CO₂")).toHaveLength(2);
  });

  it("a impressão das obras de antes é a de antes", () => {
    for (const o of lida.biblioteca.obras) for (const origem of o.origens ?? []) if (!o.obra.ignorados) expect(impressaoDosDados(o.obra)).toBe(origem.dados);
  });
});
