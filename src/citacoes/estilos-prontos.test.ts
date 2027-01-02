// Os estilos prontos (14a-2): o Vancouver e o IEEE vêm no Apud e servem a
// qualquer modelo. Contam como estilos importados: o processador monta a
// citação e a lista, e o modelo leva uma cópia. Aqui também o caminho do
// processador acertado num estilo numérico: a obra fora da lista numa chamada
// mista, a lista por capítulo com uma numeração só e a ordem pelos números.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { carregarNorma, estiloDoZotero, estilosDoApud, modeloComEstiloDoZotero, modeloComEstiloPronto } from "../../scripts/prova-lib";
import { documentoParaTypstComLista, doProcessador } from "../conversor/com-lista";
import { documentoVazio, type Autor, type Bloco, type Citacao, type Documento, type ObraCitada, type Referencia } from "../documento/modelo";
import { modeloParaArquivo } from "../modelos/arquivo";
import { normaDoTrabalho } from "../modelos/norma";
import { notaDoEstilo } from "../modelos/notas-das-regras";
import { ESTILOS_PRONTOS, estiloParaMontar, estiloPronto, fichaDoEstilo, nomeDoEstiloImportado } from "./estilo-importado";
import { semAMargem, textoDaReferencia, type ListasProntas } from "./lista";
import { comAsMudancas } from "./lista-a-mao";
import type { Pedaco } from "./motor";
import { estiloNumerado, numericoSemNotas, saiNumerico } from "./numerico";
import { montarTodas } from "./todas";

// O processador lê o estilo uma vez por teste novo: na máquina do GitHub, pode passar de 5 s.
vi.setConfig({ testTimeout: 60_000 });

const PASTA_DOS_ESTILOS = join(__dirname, "..", "..", "modelos", "estilos");
const doApud = estilosDoApud();

const pessoa = (nome: string): Autor => {
  const [sobrenome, prenomes] = nome.split(",").map((s) => s.trim());
  return prenomes ? { sobrenome, prenomes } : { sobrenome };
};
const livro = (id: string, autor: string, ano: number, titulo = `Obra ${id}`): Referencia => ({ id, tipo: "livro", autores: [pessoa(autor)], titulo, data: { ano }, editora: "Vozes", cidade: "Petrópolis" });
const REFS = [livro("silva", "Silva, Ana", 2019), livro("lima", "Lima, Bruno", 2018), livro("rudio", "Rudio, Franz", 2003), livro("garcia", "Garcia, Paula", 2015), livro("abreu", "Abreu, Caio", 2020)];
const obra = (referencia: string, extra: Partial<ObraCitada> = {}): ObraCitada => ({ referencia, ...extra });
const par = (...obras: ObraCitada[]): Citacao => ({ tipo: "parenteses", obras });
const paragrafo = (...citacoes: Citacao[]): Bloco => ({ tipo: "paragrafo", trechos: citacoes.flatMap((citacao) => [{ texto: "Texto " }, { citacao }]) });
const capitulo = (titulo: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto: titulo }] });
const documento = (blocos: Bloco[], extra: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), referencias: REFS, blocos, ...extra });
const comoTexto = (pedacos: Pedaco[]) => pedacos.map((p) => (p.sobrescrito ? `^{${p.texto}}` : p.texto)).join("");
const textosDaLista = (listas: ListasProntas | undefined, k = 0) => listas!.porBloco[k].lista.referencias.map(textoDaReferencia);

/** A ABNT com um estilo pronto, como a 14b vai fazer pela tela, e as escolhas do trabalho. */
function abntCom(estilo: string, ajustes: Record<string, string> = {}, regras: Record<string, string> = {}) {
  const { modelo } = modeloComEstiloPronto("abnt.txt", estilo, `ABNT com ${estilo}`, regras);
  return normaDoTrabalho(modelo, doApud, ajustes);
}

/** As citações de um trabalho montadas pelo processador, no texto. */
function citacoes(doc: Documento, n: ReturnType<typeof abntCom>) {
  return doProcessador(doc, n.modelo, n.csl).citacoes!.map((c) => comoTexto(c.pedacos));
}

describe("os arquivos dos estilos prontos", () => {
  it("cada um está em modelos/estilos, com o nome que ganharia ao ser importado do catálogo", () => {
    for (const pronto of ESTILOS_PRONTOS) {
      const conteudo = readFileSync(join(PASTA_DOS_ESTILOS, pronto.nome), "utf8");
      const ficha = fichaDoEstilo(conteudo);
      if (typeof ficha === "string") throw new Error(ficha);
      expect(nomeDoEstiloImportado(ficha)).toBe(pronto.nome);
      expect(ficha.formato).toBe("numeric");
      if (pronto.pai) {
        const pai = fichaDoEstilo(readFileSync(join(PASTA_DOS_ESTILOS, pronto.pai), "utf8"));
        if (typeof pai === "string") throw new Error(pai);
        expect(ficha.pai).toBe(pai.id);
        expect(nomeDoEstiloImportado(pai)).toBe(pronto.pai);
      } else expect(ficha.pai).toBeUndefined();
    }
  });

  it("são cópias sem mudança: as mesmas dos estilos de teste do Zotero (o mesmo commit)", () => {
    for (const nome of ["ieee.csl", "nlm-citation-sequence.csl"]) {
      expect(readFileSync(join(PASTA_DOS_ESTILOS, nome), "utf8"), nome).toBe(estiloDoZotero(nome));
    }
  });

  it("o Vancouver é o dependente das recomendações do ICMJE, com o pai NLM", () => {
    const pronto = estiloPronto("vancouver-nlm.csl", doApud);
    if (typeof pronto === "string") throw new Error(pronto);
    expect(pronto.ficha).toMatchObject({ id: "http://www.zotero.org/styles/vancouver-nlm", pai: "http://www.zotero.org/styles/nlm-citation-sequence" });
    expect(pronto.estilos.map((e) => e.nome)).toEqual(["vancouver-nlm.csl", "nlm-citation-sequence.csl"]);
    expect(estiloPronto("apa.csl", doApud)).toMatch(/não é um estilo pronto/);
  });
});

describe("o modelo com um estilo pronto", () => {
  it("leva a cópia do estilo e do pai, e o .apud também", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl");
    expect(modelo.estilos?.map((e) => e.nome)).toEqual(["vancouver-nlm.csl", "nlm-citation-sequence.csl"]);
    const copia = modeloParaArquivo(modelo) as { estilos: Array<{ nome: string }> };
    expect(copia.estilos.map((e) => e.nome)).toEqual(["vancouver-nlm.csl", "nlm-citation-sequence.csl"]);
  });

  it("a cópia do modelo vence a do programa: o trabalho sai igual se o Apud trocar o arquivo depois", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "ieee.csl");
    const outroIeee = doApud.map((e) => (e.nome === "ieee.csl" ? { ...e, conteudo: e.conteudo.replace("<title>IEEE", "<title>IEEE mudado") } : e));
    expect(normaDoTrabalho(modelo, outroIeee).csl).toBe(normaDoTrabalho(modelo, doApud).csl);
  });

  it("um modelo escrito à mão pode usar o estilo pronto sem a cópia: o do programa, com o pai", () => {
    const vancouver = doApud.find((e) => e.nome === "vancouver-nlm.csl")!;
    const pai = doApud.find((e) => e.nome === "nlm-citation-sequence.csl")!;
    expect(estiloParaMontar("vancouver-nlm.csl", [], doApud)).toEqual({ nome: "vancouver-nlm.csl", conteudo: pai.conteudo, importado: true });
    expect(estiloParaMontar("vancouver-nlm.csl", [vancouver], doApud)).toEqual({ nome: "vancouver-nlm.csl", conteudo: pai.conteudo, importado: true });
  });

  it("monta a citação e a lista pelo processador, com os números do estilo", () => {
    const n = abntCom("vancouver-nlm.csl");
    expect(n.estiloImportado).toBe(true);
    const d = documento([paragrafo(par(obra("silva"))), paragrafo(par(obra("lima"), obra("silva"))), { tipo: "referencias" }]);
    expect(citacoes(d, n)).toEqual(["(1)", "(1,2)"]);
    expect(textosDaLista(doProcessador(d, n.modelo, n.csl).listas).map((x) => x.slice(0, 10))).toEqual(["1. Silva A", "2. Lima B."]);
    expect(citacoes(d, abntCom("ieee.csl"))).toEqual(["[1]", "[1], [2]"]);
  });
});

describe("o sistema de chamada num estilo de revista: o estilo manda", () => {
  it("o Vancouver numera com a regra em autor-data; a regra “numérico” não muda nada", () => {
    const d = documento([paragrafo(par(obra("silva"))), paragrafo(par(obra("lima"))), { tipo: "referencias" }]);
    const autorData = abntCom("vancouver-nlm.csl");
    const numerica = abntCom("vancouver-nlm.csl", {}, { "sistema de chamada": "numérico" });
    expect(citacoes(d, autorData)).toEqual(["(1)", "(2)"]);
    expect(citacoes(d, numerica)).toEqual(citacoes(d, autorData));
    expect(saiNumerico(autorData.perfil, autorData.csl)).toBe(true);
  });

  it("um estilo de revista em autor e data continua em autor e data com a regra “numérico”", () => {
    const { modelo } = modeloComEstiloDoZotero("abnt.txt", "apa.csl", undefined, "Revista APA", { "sistema de chamada": "numérico" });
    const n = normaDoTrabalho(modelo, doApud);
    const d = documento([paragrafo(par(obra("silva"))), { tipo: "referencias" }]);
    expect(citacoes(d, n)).toEqual(["(Silva, 2019)"]);
    expect(saiNumerico(n.perfil, n.csl)).toBe(false);
    expect(estiloNumerado(n.csl)).toBe(false);
  });

  it("o aviso das notas de rodapé vale no numérico do estilo", () => {
    const vancouver = abntCom("vancouver-nlm.csl");
    expect(numericoSemNotas(vancouver.perfil, vancouver.csl)).toBe(true);
    // Sem o estilo, a regra decide: a ABNT em autor-data não avisa.
    expect(numericoSemNotas(carregarNorma("abnt.txt").perfil)).toBe(false);
  });

  it("os estilos do Apud não numeram por conta própria", () => {
    for (const e of doApud.filter((x) => x.nome === "abnt.csl" || x.nome === "apa.csl")) expect(estiloNumerado(e.conteudo), e.nome).toBe(false);
  });

  it("no Painel, a regra diz que neste estilo não muda nada", () => {
    expect(notaDoEstilo("sistema de chamada", "vancouver-nlm.csl")).toBe("Neste estilo, não muda nada: a chamada e a lista seguem o próprio estilo.");
    expect(notaDoEstilo("sistema de chamada", "abnt.csl")).toBeUndefined();
  });
});

describe("o caminho do processador num estilo numérico (14a-2)", () => {
  it("a obra com a data provável não ganha o aviso de obra sem data; a obra sem data, sim", () => {
    const { data: _, ...semAno } = livro("moura", "Moura, Lúcia", 0);
    const refs = [{ ...semAno, dataIncerta: "[201-?]" }, { ...semAno, id: "nunes" }];
    const d = documento([paragrafo(par(obra("moura")), par(obra("nunes"))), { tipo: "referencias" }], { referencias: refs });
    const avisos = montarTodas(d, abntCom("vancouver-nlm.csl").perfil).map((m) => m.avisos.map((a) => a.tipo));
    expect(avisos).toEqual([[], ["sem-data"]]);
  });

  it("a obra fora da lista numa chamada mista: no autor e data do Apud, dentro dos sinais do estilo", () => {
    const d = documento([paragrafo(par(obra("silva"), obra("garcia"))), paragrafo(par(obra("garcia"))), { tipo: "referencias" }], { foraDaLista: ["garcia"] });
    expect(citacoes(d, abntCom("vancouver-nlm.csl"))).toEqual(["(1; Garcia, 2015)", "(Garcia, 2015)"]);
    expect(citacoes(d, abntCom("ieee.csl"))).toEqual(["[1; Garcia, 2015]", "(Garcia, 2015)"]);
    // Com várias obras em colchetes separados (o IEEE), depois, entre parênteses.
    const varias = documento([paragrafo(par(obra("silva"), obra("lima"), obra("garcia"))), { tipo: "referencias" }], { foraDaLista: ["garcia"] });
    expect(citacoes(varias, abntCom("ieee.csl"))).toEqual(["[1], [2] (Garcia, 2015)"]);
  });

  it("num estilo sobrescrito, a obra fora da lista fica na linha, depois do número", () => {
    // O Vancouver com a citação sobrescrita, como pedem algumas revistas da saúde.
    const sobrescrito = estiloDoZotero("nlm-citation-sequence.csl").replace('<layout delimiter="," prefix="(" suffix=")">', '<layout delimiter="," vertical-align="sup">');
    expect(sobrescrito).not.toBe(estiloDoZotero("nlm-citation-sequence.csl"));
    const n = abntCom("vancouver-nlm.csl");
    const d = documento([paragrafo(par(obra("silva", { grifo: true }), obra("garcia"))), { tipo: "referencias" }], { foraDaLista: ["garcia"] });
    expect(doProcessador(d, n.modelo, sobrescrito).citacoes!.map((c) => comoTexto(c.pedacos))).toEqual(["^{1} (grifo nosso; Garcia, 2015)"]);
  });

  it("o texto antes de uma obra do meio não fica colado no número de antes", () => {
    const d = documento([paragrafo(par(obra("silva"), obra("lima", { antes: "ver também" }))), { tipo: "referencias" }]);
    expect(citacoes(d, abntCom("vancouver-nlm.csl"))).toEqual(["(1, ver também 2)"]);
    expect(citacoes(d, abntCom("ieee.csl"))).toEqual(["[1], ver também [2]"]);
  });

  it("a lista por capítulo: uma numeração só no trabalho; a obra repetida repete o número", () => {
    const n = abntCom("vancouver-nlm.csl", { "Lista de referências › listas": "ao fim de cada capítulo" });
    const d = documento([capitulo("Um"), paragrafo(par(obra("silva")), par(obra("lima"))), { tipo: "referencias" }, capitulo("Dois"), paragrafo(par(obra("rudio")), par(obra("silva"))), { tipo: "referencias" }]);
    const { listas, citacoes: feitas } = doProcessador(d, n.modelo, n.csl);
    expect(feitas!.map((c) => comoTexto(c.pedacos))).toEqual(["(1)", "(2)", "(3)", "(1)"]);
    expect(textosDaLista(listas, 0).map((x) => x.slice(0, 10))).toEqual(["1. Silva A", "2. Lima B."]);
    expect(textosDaLista(listas, 1).map((x) => x.slice(0, 10))).toEqual(["1. Silva A", "3. Rudio F"]);
  });

  it("a lista sai na ordem dos números, mesmo com a ordem alfabética pedida", () => {
    const n = abntCom("vancouver-nlm.csl", { "Lista de referências › ordem": "alfabética" });
    const d = documento([paragrafo(par(obra("silva")), par(obra("lima")), par(obra("abreu"))), { tipo: "referencias" }]);
    const { listas } = doProcessador(d, n.modelo, n.csl);
    expect(textosDaLista(listas).map((x) => x.slice(0, 10))).toEqual(["1. Silva A", "2. Lima B.", "3. Abreu C"]);
    expect(listas!.ordem).toMatchObject({ peloTexto: false });
  });

  it("arrastar o parágrafo: os números e a ordem da lista mudam juntos", () => {
    const n = abntCom("ieee.csl");
    const um = paragrafo(par(obra("silva")));
    const dois = paragrafo(par(obra("lima")));
    const antes = doProcessador(documento([um, dois, { tipo: "referencias" }]), n.modelo, n.csl);
    const depois = doProcessador(documento([dois, um, { tipo: "referencias" }]), n.modelo, n.csl);
    expect(antes.citacoes!.map((c) => comoTexto(c.pedacos))).toEqual(["[1]", "[2]"]);
    expect(depois.citacoes!.map((c) => comoTexto(c.pedacos))).toEqual(["[1]", "[2]"]);
    expect(textosDaLista(antes.listas).map((x) => x.slice(0, 12))).toEqual(["[1] A. Silva", "[2] B. Lima,"]);
    expect(textosDaLista(depois.listas).map((x) => x.slice(0, 12))).toEqual(["[1] B. Lima,", "[2] A. Silva"]);
  });
});

describe("a referência escrita à mão num estilo numérico de revista (14b-1)", () => {
  const ESTILOS = [
    { estilo: "vancouver-nlm.csl", um: "1. ", dois: "2. " },
    { estilo: "ieee.csl", um: "[1] ", dois: "[2] " },
  ];
  const aMao = (automatica: string) => ({ lima: { texto: [{ texto: "LIMA, Bruno. " }, { texto: "Texto meu", italico: true as const }, { texto: "." }], automatica } });

  for (const { estilo, um, dois } of ESTILOS) {
    it(`${estilo}: o número fica e o texto da pessoa vem depois; arrastar muda o número`, () => {
      const n = abntCom(estilo);
      const silva = paragrafo(par(obra("silva")));
      const lima = paragrafo(par(obra("lima")));
      const { listas } = doProcessador(documento([silva, lima, { tipo: "referencias" }]), n.modelo, n.csl);
      expect(listas!.ordem).toMatchObject({ numerica: true });
      const prontas = listas!.porBloco[0].lista.referencias;
      // A janelinha guarda o que o Apud escreveria, sem o número.
      const automatica = textoDaReferencia(semAMargem(prontas[1]));
      expect(automatica.startsWith("Lima") || automatica.startsWith("B. Lima")).toBe(true);
      const r = comAsMudancas(prontas, { aMao: aMao(automatica) }, listas!.ordem);
      expect(textoDaReferencia(r.referencias[1])).toBe(`${dois}LIMA, Bruno. Texto meu.`);
      expect(r.referencias[1].pedacos.find((p) => p.italico)?.texto).toBe("Texto meu");
      expect(r.referencias[1].margem).toBe(prontas[1].margem);
      expect(textoDaReferencia({ id: "lima", pedacos: r.referencias[1].automatica! })).toBe(automatica);
      expect(r.avisos).toEqual([]);
      // Arrastar o parágrafo de Lima para antes do de Silva: a referência à mão passa a ser a 1.
      const depois = doProcessador(documento([lima, silva, { tipo: "referencias" }]), n.modelo, n.csl);
      const r2 = comAsMudancas(depois.listas!.porBloco[0].lista.referencias, { aMao: aMao(automatica) }, depois.listas!.ordem);
      expect(textoDaReferencia(r2.referencias[0])).toBe(`${um}LIMA, Bruno. Texto meu.`);
      expect(r2.avisos).toEqual([]);
    });

    it(`${estilo}: no PDF, o número uma vez só, antes do texto da pessoa`, () => {
      const n = abntCom(estilo);
      const semLista = documento([paragrafo(par(obra("silva"))), paragrafo(par(obra("lima"))), { tipo: "referencias" }]);
      const automatica = textoDaReferencia(semAMargem(doProcessador(semLista, n.modelo, n.csl).listas!.porBloco[0].lista.referencias[1]));
      const d = documento([paragrafo(par(obra("silva"))), paragrafo(par(obra("lima"))), { tipo: "referencias", aMao: aMao(automatica) }]);
      const codigo = documentoParaTypstComLista(d, n.modelo, { csl: n.csl });
      expect(codigo).toContain(`block(par[#"${dois}"#"LIMA, Bruno. "#emph[#"Texto meu"]#"."])`);
    });
  }

  it("nos estilos do Apud em autor e data, a lista não é numérica", () => {
    const n = carregarNorma("abnt.txt");
    const { listas } = doProcessador(documento([paragrafo(par(obra("silva"))), { tipo: "referencias" }]), n.modelo, n.csl);
    expect(listas!.ordem?.numerica).toBeUndefined();
  });
});

describe("as datas do Vancouver na língua do trabalho (R27o-5, item 43)", () => {
  const artigo: Referencia = {
    id: "artigo", tipo: "artigo", autores: [pessoa("Lima, Bruno")], titulo: "O cuidado", publicacao: { titulo: "Revista X", volume: "47", numero: "4" }, paginas: "1-10",
    data: { ano: 2016, mes: 3, dia: 23 }, url: "https://exemplo.org/a", acesso: { ano: 2020, mes: 2, dia: 14 },
  };
  const pagina: Referencia = { id: "pagina", tipo: "site", autores: [pessoa("Silva, Ana")], titulo: "Uma página", url: "https://exemplo.org/b", data: { ano: 2016, mes: 5 }, acesso: { ano: 2020, mes: 2, dia: 14 } };
  const lista = (idioma: string) => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl", "ABNT com Vancouver", {});
    const n = normaDoTrabalho(modelo, doApud, {}, idioma);
    const doc = documento([paragrafo(par(obra("artigo")), par(obra("pagina"))), { tipo: "referencias" }], { referencias: [artigo, pagina] });
    return textosDaLista(doProcessador(doc, n.modelo, n.csl).listas);
  };

  it("em português e em espanhol: o ano, o mês abreviado sem ponto e o dia", () => {
    const pt = lista("pt");
    expect(pt[0]).toContain("[Internet]. 2016 mar 23 [citado 2020 fev 14];47(4):1");
    expect(pt[1]).toContain("2016 [citado 2020 fev 14]");
    const es = lista("es");
    expect(es[0]).toContain("2016 mar 23 [citado 2020 feb 14];47(4):1");
  });

  it("em inglês, como sempre saiu", () => {
    expect(lista("en")[0]).toContain("2016 Mar 23 [cited 2020 Feb 14];47(4):1");
  });
});
