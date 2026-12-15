// Etapa 3j-2: as contas das telas da Abertura completa: a banca, a errata, as
// listas de siglas e de símbolos e o título repetido no alto do texto.

import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { dadosVazios, TITULO_REPETIDO, type DadosDoTrabalho, type Errata, type ListaDeSiglas, type TituloRepetido } from "../documento/modelo";
import { tituloRepetido } from "../forma/abertura";
import { haOrientadorNaBanca, comMembroNovo, comOrientadorNaBanca, comParteDoMembro, membroEmBranco, membrosNaTela, moverMembro, semMembro } from "./banca";
import {
  comCelulaDaErrata,
  comCelulaDoPar,
  comLinhaNaErrata,
  comParNaLista,
  comReferenciaDaErrata,
  dicaDaOrdemDaLista,
  linhaDaErrataEmBranco,
  parEmBranco,
  semLinhaNaErrata,
  semParNaLista,
} from "./tabelas-da-abertura";
import { HistoricoDoTituloRepetido, naoRepetirAqui, repetirAqui } from "./titulo-repetido";

const abnt = carregarPerfil("abnt.txt").modelo;
const apa = carregarPerfil("apa.txt").modelo;
const dados = (p: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({ ...dadosVazios(), titulo: "Meu trabalho", autores: ["Ana Souza"], ...p });
const t = (texto: string) => [{ texto }];

describe("a banca", () => {
  it("o orientador mostra o nome do campo Orientador; os outros, o nome deles", () => {
    const d = dados({ orientador: "Marta Ribeiro", banca: [{ orientador: true, titulacao: "Profa. Dra." }, { nome: "Caio Matos", instituicao: "USP", funcao: "Membro externo" }] });
    expect(membrosNaTela(d)).toEqual([
      { orientador: true, nome: "Marta Ribeiro", titulacao: "Profa. Dra.", instituicao: "", funcao: "" },
      { orientador: false, nome: "Caio Matos", titulacao: "", instituicao: "USP", funcao: "Membro externo" },
    ]);
  });

  it("“+ Membro” põe um em branco no fim; “+ Orientador” põe um só, no alto", () => {
    let d = comMembroNovo(dados({ banca: [{ nome: "Caio Matos" }] }));
    expect(d.banca).toEqual([{ nome: "Caio Matos" }, {}]);
    expect(haOrientadorNaBanca(d)).toBe(false);
    d = comOrientadorNaBanca(d);
    expect(d.banca).toEqual([{ orientador: true }, { nome: "Caio Matos" }, {}]);
    expect(haOrientadorNaBanca(d)).toBe(true);
    expect(comOrientadorNaBanca(d)).toBe(d);
    expect(membroEmBranco(membrosNaTela(d)[2])).toBe(true);
    expect(membroEmBranco(membrosNaTela(d)[0])).toBe(false);
  });

  it("editar o nome do orientador muda o campo Orientador (e a banca não guarda o nome)", () => {
    let d = dados({ orientador: "Marta Ribeiro", banca: [{ orientador: true }] });
    d = comParteDoMembro(d, 0, "nome", "Profa. Dra. Marta Ribeiro Lima");
    expect(d.orientador).toBe("Profa. Dra. Marta Ribeiro Lima");
    expect(d.banca).toEqual([{ orientador: true }]);
    d = comParteDoMembro(d, 0, "nome", "");
    expect(d.orientador).toBeUndefined();
    // Os outros campos do orientador são só da banca.
    d = comParteDoMembro(d, 0, "instituicao", "UFSC");
    expect(d.banca).toEqual([{ orientador: true, instituicao: "UFSC" }]);
  });

  it("escrever num membro comum muda só ele; apagar o texto tira o campo", () => {
    let d = dados({ banca: [{ nome: "A" }, { nome: "B", funcao: "Suplente" }] });
    d = comParteDoMembro(d, 1, "funcao", "");
    d = comParteDoMembro(d, 0, "titulacao", "Prof. Dr.");
    expect(d.banca).toEqual([{ nome: "A", titulacao: "Prof. Dr." }, { nome: "B" }]);
    expect(comParteDoMembro(d, 9, "nome", "x")).toBe(d);
  });

  it("tirar o orientador da banca não apaga o campo Orientador; tirar o último membro tira a banca dos dados", () => {
    let d = dados({ orientador: "Marta", banca: [{ orientador: true, instituicao: "UFSC" }, { nome: "Caio" }] });
    d = semMembro(d, 0);
    expect(d.orientador).toBe("Marta");
    expect(d.banca).toEqual([{ nome: "Caio" }]);
    d = semMembro(d, 0);
    expect(d.banca).toBeUndefined();
    expect(semMembro(d, 0)).toBe(d);
  });

  it("sobe e desce um membro; o primeiro não sobe e o último não desce", () => {
    const d = dados({ banca: [{ nome: "A" }, { nome: "B" }, { nome: "C" }] });
    expect(moverMembro(d, 2, "cima").banca!.map((m) => m.nome)).toEqual(["A", "C", "B"]);
    expect(moverMembro(d, 0, "baixo").banca!.map((m) => m.nome)).toEqual(["B", "A", "C"]);
    expect(moverMembro(d, 0, "cima")).toBe(d);
    expect(moverMembro(d, 2, "baixo")).toBe(d);
  });
});

describe("a errata", () => {
  const vazia: Errata = { tipo: "errata", referencia: [], linhas: [] };

  it("“+ Correção” põe uma linha em branco; escrever as células muda só a linha; tirar tira a linha", () => {
    let e = comLinhaNaErrata(comLinhaNaErrata(vazia));
    expect(e.linhas).toHaveLength(2);
    expect(linhaDaErrataEmBranco(e.linhas[0])).toBe(true);
    e = comCelulaDaErrata(e, 1, "folha", "16");
    e = comCelulaDaErrata(e, 1, "ondeSeLe", [{ texto: "erro", marcas: ["italico"] }]);
    e = comCelulaDaErrata(e, 1, "leiaSe", t("correto"));
    expect(e.linhas[0]).toEqual({ folha: "", linha: "", ondeSeLe: [], leiaSe: [] });
    expect(e.linhas[1]).toEqual({ folha: "16", linha: "", ondeSeLe: [{ texto: "erro", marcas: ["italico"] }], leiaSe: t("correto") });
    expect(linhaDaErrataEmBranco(e.linhas[1])).toBe(false);
    expect(semLinhaNaErrata(e, 0).linhas).toEqual([e.linhas[1]]);
    expect(comCelulaDaErrata(e, 7, "folha", "1")).toBe(e);
  });

  it("a referência do trabalho guarda o texto com as marcas", () => {
    const e = comReferenciaDaErrata(vazia, [{ texto: "SILVA, A. ", marcas: [] }, { texto: "Título", marcas: ["negrito"] }]);
    expect(e.referencia.map((x) => x.texto).join("")).toBe("SILVA, A. Título");
    expect(e.referencia[1].marcas).toEqual(["negrito"]);
  });
});

describe("as listas de siglas e de símbolos", () => {
  const siglas: ListaDeSiglas = { tipo: "listaDeSiglas", itens: [] };

  it("“+ Sigla” põe um par em branco; escrever muda só o par; tirar tira o par", () => {
    let l = comParNaLista(comParNaLista(siglas));
    expect(parEmBranco(l.itens[0])).toBe(true);
    l = comCelulaDoPar(l, 0, "termo", t("ABNT"));
    l = comCelulaDoPar(l, 0, "significado", t("Associação Brasileira de Normas Técnicas"));
    expect(l.itens[1]).toEqual({ termo: [], significado: [] });
    expect(parEmBranco(l.itens[0])).toBe(false);
    expect(semParNaLista(l, 0).itens).toHaveLength(1);
    expect(comCelulaDoPar(l, 5, "termo", t("x"))).toBe(l);
  });

  it("a dica diz em que ordem o PDF escreve: alfabética nas siglas da ABNT", () => {
    expect(dicaDaOrdemDaLista(abnt, "listaDeSiglas")).toContain("ordem alfabética");
    expect(dicaDaOrdemDaLista(abnt, "listaDeSimbolos")).toContain("ordem em que você escrever");
  });
});

describe("o título repetido no alto do texto", () => {
  // O "só este" fica no bloco do título repetido, que fecha a Abertura (R3g-1).
  const doc = (tituloRepetidoDoDoc?: { excecoes?: TituloRepetido["excecoes"] }) => ({
    dados: dados({ titulo: "Um título", subtitulo: "e o subtítulo" }),
    blocos: [{ ...TITULO_REPETIDO, ...(tituloRepetidoDoDoc ? { excecoes: tituloRepetidoDoDoc.excecoes } : {}) }, { tipo: "paragrafo" as const, trechos: t("Texto.") }],
  });

  it("a APA repete o título; a ABNT não tem linha", () => {
    expect(tituloRepetido(apa, doc())).toEqual({ texto: "Um título: e o subtítulo", sai: true });
    expect(tituloRepetido(abnt, doc())).toBeNull();
  });

  it("Delete grava o “só este: não repetir”; “Repetir aqui” tira a exceção e o arquivo fica como se nada tivesse mudado", () => {
    const sem = naoRepetirAqui(apa, undefined);
    expect(sem).toEqual({ excecoes: { "repetir no começo do texto": "não" } });
    expect(tituloRepetido(apa, doc(sem))).toEqual({ texto: "Um título: e o subtítulo", sai: false, motivo: "só este" });
    expect(repetirAqui(apa, sem)).toBeUndefined();
    expect(tituloRepetido(apa, doc(repetirAqui(apa, sem)))).toMatchObject({ sai: true });
  });

  it("o desfazer da linha: Ctrl+Z volta, Ctrl+Y refaz, e uma mudança nova limpa o refazer", () => {
    const h = new HistoricoDoTituloRepetido();
    expect(h.desfazer(undefined)).toBeNull();
    const sem = naoRepetirAqui(apa, undefined);
    h.guardar(undefined);
    expect(h.desfazer(sem)).toEqual({ valor: undefined });
    expect(h.refazer(undefined)).toEqual({ valor: sem });
    expect(h.desfazer(sem)).toEqual({ valor: undefined });
    h.guardar(undefined);
    expect(h.refazer(sem)).toBeNull();
  });
});
