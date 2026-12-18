// Etapa 3k-2: as afiliações na tela (a lista em Configurações › Dados, os
// números ao lado de cada autor e a prévia), as frases de exemplo do painel e
// o que se salva e reabre.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { documentoVazio, moverAutor, tirarAutor, type Abertura, type DadosDoTrabalho } from "../documento/modelo";
import { exemploDaNumeracao, explicacaoDaLinha } from "../editor/exemplos-do-painel";
import { modeloEmbutido } from "../modelos/embutidos";
import { modeloDoArquivo, modeloParaArquivo } from "../modelos/arquivo";
import type { ModeloResolvido } from "../modelos/tipos";
import { painelDoElemento } from "../modelos/painel";
import { abrirAfiliacoes, alternarLigacao, comNovaAfiliacao, comTextoDaAfiliacao, formaDasAfiliacoes, ligado, moverAfiliacao, previaDasAfiliacoes, semAfiliacao, semLigacao } from "./afiliacoes";
import CamposDosDados from "./CamposDosDados";
import { avisoDeNinguem } from "./ListaDeAfiliacoes";
import { limparDados } from "./trabalho";

const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const dados = (mais: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({ ...documentoVazio().dados, ...mais });
const tres = dados({
  autores: ["Ana Souza", "Bruno Lima", "Carla Dias"],
  afiliacoes: [
    { texto: "Universidade A", autores: [0, 1] },
    { texto: "Universidade B", autores: [1, 2] },
  ],
});

describe("a lista das afiliações", () => {
  it("abre com a afiliação de hoje (curso e instituição) e uma em branco; sem nenhuma, a lista sai dos dados", () => {
    const d = abrirAfiliacoes(dados({ autores: ["Ana Souza"], curso: "Psicologia", instituicao: "Univali" }));
    expect(d.afiliacoes).toEqual([
      { texto: "Psicologia, Univali", autores: [] },
      { texto: "", autores: [] },
    ]);
    expect(abrirAfiliacoes(dados()).afiliacoes).toEqual([{ texto: "", autores: [] }]);
    const sem = semAfiliacao(semAfiliacao(d, 1), 0);
    expect("afiliacoes" in sem).toBe(false);
    // Ao gravar, a afiliação em branco sai (limparDados), e a escrita fica.
    expect(limparDados(d).afiliacoes).toEqual([{ texto: "Psicologia, Univali", autores: [] }]);
  });

  it("escreve, acrescenta, sobe e desce sem perder a ligação de cada uma", () => {
    let d = comNovaAfiliacao(tres);
    d = comTextoDaAfiliacao(d, 2, "Hospital C");
    expect(d.afiliacoes![2]).toEqual({ texto: "Hospital C", autores: [] });
    d = moverAfiliacao(d, 2, 0);
    expect(d.afiliacoes!.map((a) => a.texto)).toEqual(["Hospital C", "Universidade A", "Universidade B"]);
    expect(d.afiliacoes![1].autores).toEqual([0, 1]);
    expect(moverAfiliacao(d, 0, -1)).toBe(d);
  });

  it("sem ligação escrita, todos têm todas; desligar um número escreve a ligação dos outros", () => {
    const d = dados({ autores: ["Ana", "Bruno"], afiliacoes: [{ texto: "A", autores: [] }, { texto: "B", autores: [] }] });
    expect(semLigacao(d)).toBe(true);
    expect(ligado(d, 1, 1)).toBe(true);
    const e = alternarLigacao(d, 1, 1);
    expect(e.afiliacoes).toEqual([
      { texto: "A", autores: [0, 1] },
      { texto: "B", autores: [0] },
    ]);
    expect(ligado(e, 1, 1)).toBe(false);
    // Ligar de novo põe o autor em ordem.
    expect(alternarLigacao(e, 1, 1).afiliacoes![1].autores).toEqual([0, 1]);
  });

  it("os números acompanham o autor que muda de lugar ou sai", () => {
    const d = moverAutor(tres, 2, 0);
    expect(d.autores[0]).toBe("Carla Dias");
    expect(ligado(d, 0, 1)).toBe(true);
    expect(ligado(d, 0, 0)).toBe(false);
    const t = tirarAutor(tres, 0);
    expect(t.afiliacoes).toEqual([
      { texto: "Universidade A", autores: [0] },
      { texto: "Universidade B", autores: [0, 1] },
    ]);
  });
});

describe("a prévia da linha dos autores", () => {
  it("na APA, com números só quando as afiliações são diferentes", () => {
    const p = previaDasAfiliacoes(tres, "lista com números", "quando as afiliações dos autores são diferentes");
    expect(p.autores).toBe("Ana Souza¹, Bruno Lima¹˒² e Carla Dias²");
    expect(p.linhas).toEqual(["¹ Universidade A", "² Universidade B"]);
    expect(p.emNota).toBe(false);
    const iguais = dados({ autores: ["Ana", "Bruno"], afiliacoes: [{ texto: "A", autores: [] }, { texto: "B", autores: [] }] });
    expect(previaDasAfiliacoes(iguais, "lista com números", "quando as afiliações dos autores são diferentes")).toMatchObject({ autores: "Ana e Bruno", linhas: ["A", "B"] });
    expect(previaDasAfiliacoes(iguais, "lista com números", "sempre").autores).toBe("Ana¹˒² e Bruno¹˒²");
  });

  it("na ABNT, com * e † e as afiliações em nota", () => {
    const p = previaDasAfiliacoes(tres, "nota de rodapé", "quando as afiliações dos autores são diferentes");
    expect(p.autores).toBe("Ana Souza*, Bruno Lima*† e Carla Dias†");
    expect(p.linhas).toEqual(["* Universidade A", "† Universidade B"]);
    expect(p.emNota).toBe(true);
  });

  it("avisa a afiliação de ninguém (na nota ela não sai) e o autor sem afiliação", () => {
    const d = dados({
      autores: ["Ana", "Bruno", "Carla"],
      afiliacoes: [
        { texto: "A", autores: [0] },
        { texto: "Hospital", autores: [] },
      ],
    });
    const nota = previaDasAfiliacoes(d, "nota de rodapé", "quando as afiliações dos autores são diferentes");
    expect(nota.deNinguem).toEqual(["Hospital"]);
    expect(nota.linhas).toEqual(["* A"]);
    expect(nota.semAfiliacao).toEqual(["Bruno", "Carla"]);
    expect(avisoDeNinguem(nota.deNinguem, true)).toBe("“Hospital” não é de nenhum autor: na nota de rodapé, ela não sai, porque não teria chamada. Ligue-a a um autor pelos números.");
    expect(avisoDeNinguem(["H", "I"], false)).toBe("“H”, “I” não são de nenhum autor: elas saem no fim da lista, sem autor ligado.");
    // Sem ligação escrita (todos têm todas), não há aviso.
    expect(previaDasAfiliacoes(dados({ autores: ["Ana"], afiliacoes: [{ texto: "A", autores: [] }] }), "nota de rodapé", "sempre")).toMatchObject({ deNinguem: [], semAfiliacao: [] });
  });

  it("a forma vem do modelo: a da página de título, se ela está na abertura", () => {
    expect(formaDasAfiliacoes(abnt).forma).toBe("nota de rodapé");
    expect(formaDasAfiliacoes(apa).forma).toBe("lista com números");
    const comPagina: Abertura = { semIdentificacao: false, blocos: [{ tipo: "paginaDeTitulo" }] } as unknown as Abertura;
    expect(formaDasAfiliacoes(apa, comPagina).forma).toBe("lista com números");
    expect(formaDasAfiliacoes(apa, "paginaDeTitulo").forma).toBe("lista com números");
  });
});

describe("Configurações › Dados", () => {
  const tela = (d: DadosDoTrabalho, completo = true) =>
    renderToStaticMarkup(<CamposDosDados dados={d} aoMudar={() => {}} nomeDaNorma="APA" completo={completo} formaDasAfiliacoes={{ forma: "lista com números", numeros: "quando as afiliações dos autores são diferentes" }} />);

  it("o caso simples só ganha o caminho discreto “Várias afiliações…”", () => {
    const html = tela(dados({ autores: ["Ana Souza"], curso: "Psicologia", instituicao: "Univali" }));
    expect(html).toContain("Várias afiliações…");
    expect(html).not.toContain("marcas-do-autor");
    expect(html).not.toContain("lista-de-afiliacoes");
    // O assistente não mostra nada disso.
    expect(tela(dados({ autores: ["Ana Souza"] }), false)).not.toContain("Várias afiliações");
  });

  it("com a lista, cada autor mostra os números dele, e a prévia fica atrás de “Ver como sai”", () => {
    const html = tela(tres);
    expect(html).toContain('aria-label="Afiliações de Bruno Lima"');
    expect(html.match(/class="marca-do-autor on"/g)).toHaveLength(4);
    expect(html).toContain("+ Afiliação");
    expect(html).toContain("Ver como sai");
    expect(html).not.toContain("Várias afiliações…");
    // Fechada, a prévia não ocupa a tela (a Abertura, que não pede para recolher, a mostra sempre).
    expect(html).not.toContain("previa-das-afiliacoes");
  });
});

describe("as frases do painel (página e numeração)", () => {
  it("o Página e numeração mostra a página, o número, as duas partes e o cabeçalho", () => {
    expect(painelDoElemento(abnt, abnt, "pagina").secoes.map((s) => s.nome)).toEqual(["Página", "Número da página", "Antes do texto", "No texto", "Cabeçalho"]);
    // A hifenização, do documento inteiro, também aparece no parágrafo.
    const p = painelDoElemento(abnt, abnt, "paragrafo").secoes[0];
    expect(Object.values(p.abas).flat().find((l) => l.propriedade === "hifenização")).toMatchObject({ doTrabalho: true, todosEm: "texto" });
  });

  it("o exemplo da numeração em partes", () => {
    expect(exemploDaNumeracao(apa)).toBe("Exemplo, com três páginas antes do texto: 1, 2, 3… e depois 4, 5, 6…");
    expect(exemploDaNumeracao(abnt)).toBe("Exemplo, com três páginas antes do texto: elas contam, mas o número não aparece; o texto segue 4, 5, 6…");
    const romanos = carregarNorma("apa.txt", { "Página › Número da página › Antes do texto › algarismos": "romanos minúsculos", "Página › Número da página › No texto › contagem": "recomeça em 1" }).modelo;
    expect(exemploDaNumeracao(romanos)).toBe("Exemplo, com três páginas antes do texto: i, ii, iii… e depois 1, 2, 3…");
  });

  it("o número dos títulos, o sumário, a data, as ilustrações e o frente e verso", () => {
    const romanos = carregarNorma("abnt.txt", { "Títulos › forma do número": "romanos", "Títulos › ponto depois do número": "sim" }).modelo;
    expect(explicacaoDaLinha(romanos, "titulos.nivel1", "forma do número", "romanos")).toBe("Ex.: I. Introdução e I.1. Objetivos. Só o nível 1 muda de forma; os de baixo seguem em arábicos.");
    expect(explicacaoDaLinha(abnt, "abertura.sumario", "níveis", "3 níveis")).toBe("Entram no sumário os títulos até o nível 3 (até 1.1.1).");
    expect(explicacaoDaLinha(abnt, "abertura.capa", "formato da data", "numérico")).toBe("Ex.: 30/11/2026.");
    expect(explicacaoDaLinha(abnt, "ilustracoes.figura", "numeração", "por capítulo")).toContain("Figura 2.1");
    expect(explicacaoDaLinha(abnt, "pagina", "margens, inverter no verso", "sim")).toBe("Só vale quando a impressão é frente e verso.");
    const fv = carregarNorma("abnt.txt", { "Página › impressão": "frente e verso" }).modelo;
    expect(explicacaoDaLinha(fv, "pagina", "margens, inverter no verso", "sim")).toBeUndefined();
    expect(explicacaoDaLinha(abnt, "abertura.paginaDeTitulo", "ocupa uma página própria", "não")).toContain("alto da primeira página");
  });
});

function copiaNoArquivo(nome: string): ModeloResolvido {
  const m = modeloDoArquivo(JSON.parse(JSON.stringify(modeloParaArquivo(modeloEmbutido(nome)))));
  if (typeof m === "string") throw new Error(m);
  return m;
}

describe("salvar e reabrir (nenhum dado se perde)", () => {
  it("as afiliações mudadas na tela, com autores mudados de lugar e tirados, voltam iguais", () => {
    let d = abrirAfiliacoes(dados({ titulo: "T", autores: ["Ana", "Bruno", "Carla"], curso: "Psicologia", instituicao: "Univali" }));
    d = comTextoDaAfiliacao(d, 1, "Hospital B");
    d = alternarLigacao(d, 0, 1);
    d = comNovaAfiliacao(d);
    d = comTextoDaAfiliacao(d, 2, "Instituto C");
    d = alternarLigacao(d, 2, 2);
    d = moverAutor(d, 2, 0);
    d = tirarAutor(d, 1);
    d = moverAfiliacao(d, 2, 0);
    const t: Trabalho = {
      nome: "Teste",
      modelo: copiaNoArquivo("APA"),
      ajustes: { APA: { "Página › papel": "Carta", "Página › impressão": "frente e verso", "Abertura › Página de título › ocupa uma página própria": "não" } },
      criadoEm: "2026-11-30T18:00:00.000Z",
      modificadoEm: "2026-11-30T18:00:00.000Z",
      documento: { ...documentoVazio(), dados: limparDados(d) },
    };
    const r = lerArquivo(escreverArquivo(t));
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.dados.afiliacoes).toEqual(limparDados(d).afiliacoes);
    expect(r.trabalho.documento.dados.autores).toEqual(["Carla", "Bruno"]);
    expect(r.trabalho.ajustes).toEqual(t.ajustes);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
  });
});
