// "Como citar" (14b-2): uma lista para o sistema de chamada e o estilo pronto.
// O que o trabalho guarda, o que sai no PDF e a volta ao modelo, igual a antes.

import { describe, expect, it, vi } from "vitest";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { carregarModelo, carregarNorma, estilosDoApud, modeloComEstiloPronto } from "../../scripts/prova-lib";
import { doProcessador, documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Bloco, type Citacao, type Documento, type ObraCitada, type Referencia } from "../documento/modelo";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { porCimaDe, valorEfetivo } from "../modelos/herdar";
import { normaDoTrabalho } from "../modelos/norma";
import { modeloParaSalvar } from "../telas/salvar-como-modelo";
import { comAsMudancas } from "../citacoes/lista-a-mao";
import { chamadaColaNaPalavra } from "../citacoes/sobrescrito";
import { montarTodas } from "../citacoes/todas";
import { ajustesComEscolha } from "./escolhas";
import { ajustesComComoCitar, comoCitar, comoCitarNoEditor, escolhasDoTrabalho, grupoDasNotasNoEditor, linhasDaParte, modeloComComoCitar } from "./como-citar";

vi.setConfig({ testTimeout: 60_000 });

const doApud = estilosDoApud();
const livro = (id: string, sobrenome: string, ano: number): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo: `Obra ${id}`, data: { ano }, editora: "Vozes", cidade: "Petrópolis" });
const obra = (referencia: string): ObraCitada => ({ referencia });
const par = (...obras: ObraCitada[]): Citacao => ({ tipo: "parenteses", obras });
const paragrafo = (...citacoes: Citacao[]): Bloco => ({ tipo: "paragrafo", trechos: citacoes.flatMap((citacao) => [{ texto: "Texto " }, { citacao }]) });
const doc = (): Documento => ({
  ...documentoVazio(),
  referencias: [livro("silva", "Silva", 2019), livro("lima", "Lima", 2018)],
  blocos: [paragrafo(par(obra("silva"))), paragrafo(par(obra("lima"), obra("silva"))), { tipo: "referencias" }],
});

/** O código Typst do trabalho com a norma que as escolhas dele dão (o caminho do PDF). */
function typst(modelo: ReturnType<typeof carregarModelo>, ajustes: Record<string, string>): string {
  const n = normaDoTrabalho(modelo, doApud, ajustes);
  expect(n.problemas).toEqual([]);
  return documentoParaTypstComLista(doc(), n.modelo, { csl: n.csl });
}

const rotulos = (m: ReturnType<typeof carregarModelo>, ajustes = {}) => comoCitar(m, ajustes)!.opcoes.map((o) => o.rotulo);

describe("as formas de citar de cada modelo", () => {
  it("na ABNT: autor e data, numérico e notas (a norma permite) e os estilos prontos", () => {
    expect(rotulos(carregarModelo("abnt.txt"))).toEqual(["Autor e data (ABNT)", "Numérico (ABNT)", "Notas (ABNT)", "Vancouver", "IEEE"]);
  });

  it("na APA: só o autor e data do modelo (a APA não numera), e os prontos", () => {
    expect(rotulos(carregarModelo("apa.txt"))).toEqual(["Autor e data (APA)", "Vancouver", "IEEE"]);
  });

  it("num modelo com um estilo pronto, o estilo é o do modelo, e ele não aparece de novo (não mudaria nada)", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl", "ABNT com Vancouver");
    const r = rotulos(modelo);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatch(/Vancouver|NLM|Medicine/i);
    expect(r[1]).toBe("IEEE");
    expect(comoCitar(modelo)!.atual).toBe("modelo");
  });

  it("o padrão é o do modelo; sem escolhas, é o que vale", () => {
    const c = comoCitar(carregarModelo("abnt.txt"))!;
    expect(c.padrao).toBe("sistema:autor-data");
    expect(c.atual).toBe("sistema:autor-data");
  });
});

describe("escolher uma forma de citar grava só o que difere do modelo", () => {
  const abnt = carregarModelo("abnt.txt");
  const c = () => comoCitar(abnt)!;

  it("o estilo pronto grava “estilo csl”", () => {
    expect(ajustesComComoCitar({}, "ABNT", c(), "estilo:vancouver-nlm.csl")).toEqual({ ABNT: { "estilo csl": "vancouver-nlm.csl" } });
  });

  it("o numérico grava “sistema de chamada”; o autor e data (o do modelo) não grava nada", () => {
    const numerico = ajustesComComoCitar({}, "ABNT", c(), "sistema:numérico");
    expect(numerico).toEqual({ ABNT: { "sistema de chamada": "numérico" } });
    expect(comoCitar(abnt, numerico.ABNT)!.atual).toBe("sistema:numérico");
    expect(ajustesComComoCitar(numerico, "ABNT", comoCitar(abnt, numerico.ABNT)!, "sistema:autor-data")).toEqual({});
  });

  it("a escolha é uma só: o estilo pronto solta o sistema, e o sistema solta o estilo; as outras normas ficam", () => {
    const outra = { APA: { "citação, forma do número": "sobrescrito" } };
    const numerico = ajustesComComoCitar(outra, "ABNT", c(), "sistema:numérico");
    const vancouver = ajustesComComoCitar(numerico, "ABNT", comoCitar(abnt, numerico.ABNT)!, "estilo:vancouver-nlm.csl");
    expect(vancouver).toEqual({ ...outra, ABNT: { "estilo csl": "vancouver-nlm.csl" } });
    expect(comoCitar(abnt, vancouver.ABNT)!.atual).toBe("estilo:vancouver-nlm.csl");
    const ieee = ajustesComComoCitar(vancouver, "ABNT", comoCitar(abnt, vancouver.ABNT)!, "estilo:ieee.csl");
    expect(ieee.ABNT).toEqual({ "estilo csl": "ieee.csl" });
  });

  it("a forma do número escolhida fica guardada quando a pessoa passa por um estilo e volta ao numérico", () => {
    let a = ajustesComComoCitar({}, "ABNT", c(), "sistema:numérico");
    a = { ABNT: { ...a.ABNT, "citação, forma do número": "sobrescrito" } };
    a = ajustesComComoCitar(a, "ABNT", comoCitar(abnt, a.ABNT)!, "estilo:ieee.csl");
    a = ajustesComComoCitar(a, "ABNT", comoCitar(abnt, a.ABNT)!, "sistema:numérico");
    expect(a.ABNT).toEqual({ "citação, forma do número": "sobrescrito", "sistema de chamada": "numérico" });
  });
});

describe("o PDF de cada escolha", () => {
  const abnt = carregarModelo("abnt.txt");

  it("ABNT › Vancouver › ABNT: o código do PDF volta idêntico, e os ajustes também", () => {
    const antes = typst(abnt, {});
    const vancouver = ajustesComComoCitar({}, "ABNT", comoCitar(abnt)!, "estilo:vancouver-nlm.csl");
    expect(typst(abnt, vancouver.ABNT)).not.toBe(antes);
    const volta = ajustesComComoCitar(vancouver, "ABNT", comoCitar(abnt, vancouver.ABNT)!, "sistema:autor-data");
    expect(volta).toEqual({});
    expect(typst(abnt, volta.ABNT ?? {})).toBe(antes);
  });

  it("ABNT › Vancouver › ABNT: o arquivo .apud do trabalho sai byte a byte igual, e o estilo escolhido abre de volta", () => {
    const trabalho = (ajustes: Record<string, Record<string, string>>): Trabalho => ({ nome: "T", modelo: abnt, ajustes, criadoEm: "2026-12-07T00:00:00.000Z", modificadoEm: "2026-12-07T00:00:00.000Z", documento: doc() });
    const antes = escreverArquivo(trabalho({}));
    const vancouver = ajustesComComoCitar({}, "ABNT", comoCitar(abnt)!, "estilo:vancouver-nlm.csl");
    const comEstilo = escreverArquivo(trabalho(vancouver));
    expect(comEstilo).not.toBe(antes);
    const aberto = lerArquivo(comEstilo);
    if (!aberto.ok) throw new Error(aberto.erro);
    expect(aberto.trabalho.ajustes).toEqual({ ABNT: { "estilo csl": "vancouver-nlm.csl" } });
    expect(normaDoTrabalho(aberto.trabalho.modelo, doApud, aberto.trabalho.ajustes.ABNT).csl).toBe(normaDoTrabalho(abnt, doApud, vancouver.ABNT).csl);
    const volta = ajustesComComoCitar(aberto.trabalho.ajustes, "ABNT", comoCitar(aberto.trabalho.modelo, aberto.trabalho.ajustes.ABNT)!, "sistema:autor-data");
    expect(escreverArquivo({ ...aberto.trabalho, ajustes: volta })).toBe(antes);
  });

  it("ABNT › IEEE › Numérico (ABNT) › ABNT: idem, com o número do próprio Apud no meio", () => {
    const antes = typst(abnt, {});
    let a = ajustesComComoCitar({}, "ABNT", comoCitar(abnt)!, "estilo:ieee.csl");
    a = ajustesComComoCitar(a, "ABNT", comoCitar(abnt, a.ABNT)!, "sistema:numérico");
    const numerico = typst(abnt, a.ABNT);
    expect(numerico).not.toBe(antes);
    a = ajustesComComoCitar(a, "ABNT", comoCitar(abnt, a.ABNT)!, "sistema:autor-data");
    expect(typst(abnt, a.ABNT ?? {})).toBe(antes);
  });

  for (const estilo of ["vancouver-nlm.csl", "ieee.csl"]) {
    it(`a ABNT com ${estilo} escolhido no trabalho sai igual à ABNT de um modelo feito com ele`, () => {
      const doTrabalho = typst(abnt, { "estilo csl": estilo });
      const { modelo } = modeloComEstiloPronto("abnt.txt", estilo, `ABNT com ${estilo}`);
      // (a primeira linha é só o comentário com o nome do modelo)
      const semNome = (codigo: string) => codigo.split("\n").slice(1).join("\n");
      expect(semNome(doTrabalho)).toBe(semNome(typst(modelo, {})));
      // e as citações e a lista que o processador monta também
      const n1 = normaDoTrabalho(abnt, doApud, { "estilo csl": estilo });
      const n2 = normaDoTrabalho(modelo, doApud, {});
      expect(n1.csl).toBe(n2.csl);
      expect(doProcessador(doc(), n1.modelo, n1.csl).citacoes).toEqual(doProcessador(doc(), n2.modelo, n2.csl).citacoes);
    });
  }

  it("as escolhas da lista do modelo (prenomes) ficam guardadas, mas o estilo manda enquanto ele está escolhido", () => {
    const ajustes = { "estilo, prenomes": "por extenso", "estilo csl": "vancouver-nlm.csl" };
    expect(carregarNorma("abnt.txt", { "estilo, prenomes": "por extenso" }).problemas).toEqual([]);
    const semPrenomes = { "estilo csl": "vancouver-nlm.csl" };
    expect(typst(abnt, ajustes)).toBe(typst(abnt, semPrenomes));
  });

  it("um estilo pronto que não existe volta como problema, e o trabalho segue com o modelo", () => {
    const n = normaDoTrabalho(abnt, doApud, { "estilo csl": "inventado.csl" });
    expect(n.problemas.length).toBeGreaterThan(0);
  });
});

describe("as Escolhas do autor com “Como citar”", () => {
  const abnt = carregarModelo("abnt.txt");
  const chaves = (ajustes = {}) => escolhasDoTrabalho(abnt, ajustes).map((e) => e.chave);

  it("“Como citar” vem em primeiro, no lugar do “Sistema de chamada”", () => {
    const e = escolhasDoTrabalho(abnt);
    expect(e[0]).toMatchObject({ chave: "como citar", nome: "Como citar", atual: "sistema:autor-data" });
    expect(e.map((x) => x.chave)).not.toContain("sistema de chamada");
  });

  it("o número da citação e o da lista só aparecem no numérico do Apud", () => {
    expect(chaves()).not.toContain("citação, forma do número");
    expect(chaves({ "sistema de chamada": "numérico" })).toContain("citação, forma do número");
    expect(chaves({ "estilo csl": "vancouver-nlm.csl" })).not.toContain("citação, forma do número");
  });

  it("com um estilo pronto, as regras que só o estilo do Apud lê dizem que não mudam nada", () => {
    const e = escolhasDoTrabalho(abnt, { "estilo csl": "vancouver-nlm.csl" });
    expect(e.filter((x) => x.nota).length).toBeGreaterThan(0);
  });
});

describe("Salvar como modelo com um estilo pronto escolhido (14b-2)", () => {
  it("o modelo novo leva o estilo e o pai, como um “ABNT com Vancouver”", () => {
    const abnt = carregarModelo("abnt.txt");
    const r = modeloParaSalvar(abnt, { "estilo csl": "vancouver-nlm.csl", "citação, forma do número": "sobrescrito" }, doc(), "ABNT com Vancouver", false, doApud);
    if (!("modelo" in r)) throw new Error(r.erro);
    expect(r.modelo.diferencas.get("citacoes")?.get("estilo csl")?.texto).toBe("vancouver-nlm.csl");
    expect(r.modelo.estilos?.map((e) => e.nome).sort()).toEqual(["nlm-citation-sequence.csl", "vancouver-nlm.csl"]);
  });

  it("sem os estilos do Apud, volta como erro, e nada é feito", () => {
    const r = modeloParaSalvar(carregarModelo("abnt.txt"), { "estilo csl": "ieee.csl" }, doc(), "ABNT com IEEE", false, []);
    expect("erro" in r).toBe(true);
  });

  it("um estilo pronto que não existe não vale", () => {
    const r = modeloParaSalvar(carregarModelo("abnt.txt"), { "estilo csl": "inventado.csl" }, doc(), "X", false, doApud);
    expect("erro" in r).toBe(true);
  });
});

describe("“Como citar” no Editor de modelo (14b-2)", () => {
  const abnt = carregarModelo("abnt.txt");
  const novo = () => modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d", data: "07/12/2026" });
  const escolher = (m: ReturnType<typeof novo>, id: string) => {
    const c = comoCitarNoEditor(abnt, porCimaDe(abnt, m))!;
    const r = modeloComComoCitar(abnt, m, c, id, doApud);
    if (!r.ok) throw new Error(r.erro);
    return r.modelo;
  };
  const atual = (m: ReturnType<typeof novo>) => comoCitarNoEditor(abnt, porCimaDe(abnt, m))!.atual;

  it("mostra as mesmas formas da ABNT, com o nome da norma, e o modelo novo segue a dela", () => {
    const c = comoCitarNoEditor(abnt, porCimaDe(abnt, novo()))!;
    expect(c.opcoes.map((o) => o.rotulo)).toEqual(["Autor e data (ABNT)", "Numérico (ABNT)", "Notas (ABNT)", "Vancouver", "IEEE"]);
    expect(c.atual).toBe("sistema:autor-data");
  });

  it("o numérico é escrito no modelo; voltar ao autor e data deixa o modelo como era", () => {
    const antes = novo();
    const numerico = escolher(antes, "sistema:numérico");
    expect(valorEfetivo(porCimaDe(abnt, numerico), "citacoes", "sistema de chamada")?.texto).toBe("numérico");
    expect(atual(numerico)).toBe("sistema:numérico");
    expect(escolher(numerico, "sistema:autor-data")).toEqual(antes);
  });

  it("o estilo pronto entra com o pai; voltar tira o estilo e o modelo fica como era", () => {
    const antes = novo();
    const vancouver = escolher(antes, "estilo:vancouver-nlm.csl");
    expect(vancouver.estilos?.map((e) => e.nome).sort()).toEqual(["nlm-citation-sequence.csl", "vancouver-nlm.csl"]);
    expect(atual(vancouver)).toBe("estilo:vancouver-nlm.csl");
    expect(escolher(vancouver, "sistema:autor-data")).toEqual(antes);
    // do Vancouver para o IEEE: um estilo só (o pai do Vancouver sai)
    expect(escolher(vancouver, "estilo:ieee.csl").estilos?.map((e) => e.nome)).toEqual(["ieee.csl"]);
  });

  it("o numérico depois de um estilo pronto: sai o estilo e entra o sistema", () => {
    const m = escolher(escolher(novo(), "estilo:ieee.csl"), "sistema:numérico");
    expect(m.estilos).toBeUndefined();
    expect(atual(m)).toBe("sistema:numérico");
  });

  it("o PDF de um modelo feito pela tela sai igual ao do trabalho que escolheu a mesma coisa", () => {
    const m = porCimaDe(abnt, escolher(novo(), "estilo:vancouver-nlm.csl"));
    const semNome = (codigo: string) => codigo.split("\n").slice(1).join("\n");
    expect(semNome(typst(m, {}))).toBe(semNome(typst(abnt, { "estilo csl": "vancouver-nlm.csl" })));
  });

  it("uma opção que não existe é recusada", () => {
    const c = comoCitarNoEditor(abnt, porCimaDe(abnt, novo()))!;
    expect(modeloComComoCitar(abnt, novo(), c, "estilo:inventado.csl", doApud).ok).toBe(false);
  });
});

describe("os avisos “o Apud escreveria agora” com o número sobrescrito (14b-2)", () => {
  const abnt = carregarModelo("abnt.txt");
  const sobrescrita = { "sistema de chamada": "numérico", "citação, forma do número": "sobrescrito" };

  it("na citação escrita à mão, o número aparece sobrescrito (¹), e não como texto simples", () => {
    const n = normaDoTrabalho(abnt, doApud, sobrescrita);
    const d = doc();
    const citacao: Citacao = { tipo: "parenteses", obras: [obra("silva")], aMao: { texto: [{ texto: "texto meu" }], automatica: "velho" } };
    d.blocos = [{ tipo: "paragrafo", trechos: [{ texto: "Texto" }, { citacao }] }, { tipo: "referencias" }];
    const [c] = montarTodas(d, n.perfil);
    expect(c.avisos.map((a) => a.tipo)).toEqual(["a-mao-mudou"]);
    expect(c.avisos[0].mensagem).toContain("“¹”");
  });

  it("na referência escrita à mão, o aviso mostra a referência com o sobrescrito dela", () => {
    const pedacos = [{ texto: "1 " }, { texto: "SILVA", versalete: true as const }, { texto: "2", sobrescrito: true as const }];
    const r = { id: "silva", pedacos, margem: 2 };
    const { avisos } = comAsMudancas([r], { aMao: { silva: { texto: [{ texto: "texto meu" }], automatica: "velho" } } });
    expect(avisos[0].mensagem).toContain("“1 SILVA²”");
  });
});

describe("a chamada sobrescrita cola na palavra, no editor (14b-2)", () => {
  const numero = [{ texto: "1", sobrescrito: true }];
  it("cola quando a chamada começa sobrescrita e a pessoa deixou um espaço antes dela", () => {
    expect(chamadaColaNaPalavra(numero, "como disse ")).toBe(true);
    expect(chamadaColaNaPalavra(numero, "como disse ")).toBe(true);
  });
  it("não cola sem espaço antes, sem texto antes (outra citação, o começo do parágrafo) e fora do sobrescrito", () => {
    expect(chamadaColaNaPalavra(numero, "como disse")).toBe(false);
    expect(chamadaColaNaPalavra(numero, undefined)).toBe(false);
    expect(chamadaColaNaPalavra([{ texto: "(1)" }], "como disse ")).toBe(false);
    expect(chamadaColaNaPalavra([{ texto: "Silva " }, { texto: "1", sobrescrito: true }], "ver ")).toBe(false);
    expect(chamadaColaNaPalavra(undefined, "ver ")).toBe(false);
  });
});

describe("as linhas do painel do Editor de modelo (14b-2)", () => {
  const abnt = carregarModelo("abnt.txt");
  const c = (ajustes = {}) => comoCitar(abnt, ajustes);
  const sistema = ["sistema de chamada", "citação, forma do número", "sistema numérico, com notas explicativas"];
  const lista = ["referências, forma do número", "referências, jurisdição do órgão"];

  it("em “Como citar”, a regra do sistema sai (é a escolha), e a forma do número só vale no numérico", () => {
    expect(linhasDaParte("d-sistema", sistema, c())).toEqual(["sistema numérico, com notas explicativas"]);
    expect(linhasDaParte("d-sistema", sistema, c({ "sistema de chamada": "numérico" }))).toEqual(["citação, forma do número", "sistema numérico, com notas explicativas"]);
  });

  it("na lista, o número na frente de cada referência só aparece no numérico do Apud", () => {
    expect(linhasDaParte("g-lista", lista, c())).toEqual(["referências, jurisdição do órgão"]);
    expect(linhasDaParte("g-lista", lista, c({ "estilo csl": "ieee.csl" }))).toEqual(["referências, jurisdição do órgão"]);
    expect(linhasDaParte("g-lista", lista, c({ "sistema de chamada": "numérico" }))).toEqual(lista);
  });

  it("as outras partes e um modelo sem estilo ficam como estão", () => {
    expect(linhasDaParte("d-autores", ["citação, autor na chamada"], c())).toEqual(["citação, autor na chamada"]);
    expect(linhasDaParte("d-sistema", sistema, undefined)).toEqual(sistema);
  });
});

describe("o grupo “Notas” das Escolhas do autor (14e)", () => {
  const abnt = carregarModelo("abnt.txt");
  const emNotas = { "sistema de chamada": "notas" };
  const doGrupo = (ajustes: Record<string, string>) => escolhasDoTrabalho(abnt, ajustes).filter((e) => e.grupo === "Notas");

  it("só com “Notas (ABNT)”, logo depois de “Como citar”: as quatro regras das notas e as três da Nota de rodapé", () => {
    expect(doGrupo({})).toEqual([]);
    expect(doGrupo({ "sistema de chamada": "numérico" })).toEqual([]);
    const todas = escolhasDoTrabalho(abnt, emNotas);
    expect(todas[0].chave).toBe("como citar");
    expect(doGrupo(emNotas).map((e) => e.nome)).toEqual([
      "Notas da mesma obra, depois da primeira",
      "Autor na nota curta",
      "Expressões latinas nas notas",
      "Destaque das expressões latinas",
      "Numeração das notas",
      "Lugar das notas",
    ]);
    expect(todas.slice(1, 7).every((e) => e.grupo === "Notas")).toBe(true);
    expect(doGrupo(emNotas).map((e) => e.chave).slice(-2)).toEqual(["Nota de rodapé › numeração das notas", "Nota de rodapé › lugar das notas"]);
  });

  it("o título das notas de fim só aparece com as notas no fim", () => {
    const chaves = (a: Record<string, string>) => doGrupo(a).map((e) => e.chave);
    expect(chaves(emNotas)).not.toContain("Nota de rodapé › título das notas de fim");
    const comLugar = { ...emNotas, "Nota de rodapé › lugar das notas": "no fim do trabalho" };
    const titulo = doGrupo(comLugar).find((e) => e.chave === "Nota de rodapé › título das notas de fim")!;
    expect(titulo).toMatchObject({ tipo: "texto", atual: "Notas", padrao: "Notas" });
  });

  it("o valor do trabalho vale; um valor que não é opção é ignorado", () => {
    const lugar = (a: Record<string, string>) => doGrupo(a).find((e) => e.nome === "Lugar das notas")!.atual;
    expect(lugar(emNotas)).toBe("no pé da página");
    expect(lugar({ ...emNotas, "Nota de rodapé › lugar das notas": "no fim de cada capítulo" })).toBe("no fim de cada capítulo");
    expect(lugar({ ...emNotas, "Nota de rodapé › lugar das notas": "inventado" })).toBe("no pé da página");
  });

  it("sem as quatro regras no resto da lista (elas estão no grupo)", () => {
    const resto = escolhasDoTrabalho(abnt, emNotas).filter((e) => e.grupo !== "Notas").map((e) => e.chave);
    expect(resto).not.toContain("notas, forma das seguintes");
    expect(resto).not.toContain("expressões latinas");
  });

  it("ida e volta de cada escolha do grupo: o PDF e o .apud voltam idênticos", () => {
    const trabalho = (ajustes: Record<string, Record<string, string>>): Trabalho => ({ nome: "T", modelo: abnt, ajustes, criadoEm: "2026-12-07T00:00:00.000Z", modificadoEm: "2026-12-07T00:00:00.000Z", documento: doc() });
    const comoNotas = ajustesComComoCitar({}, "ABNT", comoCitar(abnt)!, "sistema:notas");
    const antesTypst = typst(abnt, comoNotas.ABNT);
    const antesApud = escreverArquivo(trabalho(comoNotas));
    for (const e of doGrupo(comoNotas.ABNT)) {
      const outro = e.tipo === "texto" ? "Anotações" : e.opcoes.find((o) => o !== e.padrao)!;
      const ligado = ajustesComEscolha(comoNotas, "ABNT", e.chave, outro, e.padrao);
      expect(ligado.ABNT[e.chave]).toBe(outro);
      const volta = ajustesComEscolha(ligado, "ABNT", e.chave, e.padrao, e.padrao);
      expect(volta).toEqual(comoNotas);
      expect(typst(abnt, volta.ABNT)).toBe(antesTypst);
      expect(escreverArquivo(trabalho(volta))).toBe(antesApud);
    }
  });

  it("o grupo muda o PDF: o lugar no fim do trabalho põe o bloco de notas", () => {
    const fim = typst(abnt, { ...emNotas, "Nota de rodapé › lugar das notas": "no fim do trabalho" });
    expect(fim).not.toBe(typst(abnt, emNotas));
  });
});

describe("o grupo “Notas” no Editor de modelo (14e)", () => {
  const abnt = carregarModelo("abnt.txt");
  const novo = () => modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d", data: "07/12/2026" });
  const como = (m: ReturnType<typeof novo>) => comoCitarNoEditor(abnt, porCimaDe(abnt, m))!;

  it("só com “Notas (ABNT)”; as quatro regras saem do bloco de cima e vão para o grupo, com as três da Nota de rodapé", () => {
    expect(grupoDasNotasNoEditor(porCimaDe(abnt, novo()), como(novo()))).toBeUndefined();
    const r = modeloComComoCitar(abnt, novo(), como(novo()), "sistema:notas", doApud);
    if (!r.ok) throw new Error(r.erro);
    const modelo = porCimaDe(abnt, r.modelo);
    const c = como(r.modelo);
    const grupo = grupoDasNotasNoEditor(modelo, c)!;
    expect(grupo.titulo).toBe("Notas");
    expect(grupo.partes.map((p) => p.elemento)).toEqual(["citacoes", "nota"]);
    expect(grupo.partes[1].linhas).toEqual(["numeração das notas", "lugar das notas", "título das notas de fim"]);
    const sistema = ["sistema de chamada", "citação, forma do número", "notas, forma das seguintes", "notas, autor na forma curta", "expressões latinas", "expressões latinas, destaque", "sistema numérico, com notas explicativas"];
    expect(linhasDaParte("d-sistema", sistema, c)).toEqual(["sistema numérico, com notas explicativas"]);
  });

  it("escolher “Notas” e voltar ao autor e data deixa o modelo como era", () => {
    const antes = novo();
    const ligado = modeloComComoCitar(abnt, antes, como(antes), "sistema:notas", doApud);
    if (!ligado.ok) throw new Error(ligado.erro);
    expect(valorEfetivo(porCimaDe(abnt, ligado.modelo), "citacoes", "sistema de chamada")?.texto).toBe("notas");
    const volta = modeloComComoCitar(abnt, ligado.modelo, como(ligado.modelo), "sistema:autor-data", doApud);
    if (!volta.ok) throw new Error(volta.erro);
    expect(volta.modelo).toEqual(antes);
  });
});
