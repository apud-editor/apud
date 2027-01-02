// @vitest-environment jsdom
// 17d-1: a janela "Configurações do trabalho": os assuntos, as linhas comuns, o ponto, a busca e o que ela grava.

import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarModelo, carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type BlocoDaAbertura } from "../documento/modelo";
import { escreverTodos, type Escrita } from "../editor/janelinha";
import { aplicarAjustes } from "../modelos/ajustes";
import type { ModeloResolvido } from "../modelos/tipos";
import { escolhasDoTrabalho } from "../referencias/como-citar";
import { abrirALista, escolherNaLista, linhasDaLista } from "../editor/teste-de-lista";
import Configuracoes from "./Configuracoes";
import { pecasDoTrabalho } from "./alvo-da-abertura";
import { mudancasDoTrabalho, mudancasPorAssunto } from "./o-que-mudou";
import {
  ASSUNTOS,
  buscar,
  caminhoAteOGrupo,
  contarLinhas,
  entradasDaBusca,
  entradasDasPecas,
  entradasDaTabela,
  escolhasComuns,
  escolhasDoResto,
  ligadasNoTrabalho,
  linhasDoResto,
  linhasDosAssuntos,
  paraBuscar,
  type AssuntoDasConfiguracoes,
} from "./configuracoes-assuntos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const emBranco = carregarModelo("em-branco.txt");
const comAjustes = (base: ModeloResolvido, ajustes: Record<string, string>) => (Object.keys(ajustes).length ? aplicarAjustes(base, ajustes).modelo! : base);

describe("as linhas de cada assunto (a seção 5.4 da revisão)", () => {
  it("lê as linhas do painel nos três modelos que vêm no Apud, sem erro", () => {
    for (const m of [abnt, apa, emBranco]) {
      const lido = linhasDosAssuntos(m, m, { paginaDeTitulo: true });
      const rotulos = (a: keyof typeof lido) => lido[a].flatMap((g) => g.linhas.map((l) => l.rotulo));
      expect(rotulos("pagina-e-texto")).toEqual(
        expect.arrayContaining(["Fonte", "Tamanho", "Entrelinha", "Alinhamento", "Recuo da primeira linha", "Margem superior", "Margem inferior", "Margem esquerda", "Margem direita", "Papel", "Impressão", "Posição"]),
      );
      expect(lido.titulos.map((g) => g.titulo)).toEqual(["Nível 1", "Nível 2", "Nível 3", "Nível 4", "Nível 5"]);
      for (const g of lido.titulos) expect(g.linhas.map((l) => l.rotulo)).toEqual(["Destaque", "Posição", "Tamanho", "Página nova"]);
      expect(rotulos("citacoes")).toEqual(["Tamanho", "Recuo à esquerda"]);
      // R6k-4: o tamanho da "Fonte:", o da nota e o do número da página ficam à vista (não estão no menu da barra).
      expect(rotulos("ilustracoes")).toEqual(["Numeração", "Lugar na página", "Lugar no trabalho", "Letra das partes", "Lugar da letra e da legenda", "Lugar no trabalho", "Tabela curta", "Destaque do código", "Fim dos blocos", "Tamanho"]);
      expect(lido.ilustracoes.map((g) => g.titulo)).toEqual(["Figura", "Tabela", "Código", "Algoritmo", "Fonte e nota"]);
      expect(rotulos("notas")).toEqual(["Tamanho", "Lugar das notas", "Numeração das notas"]);
      expect(lido["pagina-e-texto"].find((g) => g.titulo === "Número da página")!.linhas.map((l) => l.rotulo)).toEqual(["Posição", "Tamanho"]);
      // R27o-5: da forma das referências, as três mais usadas.
      expect(rotulos("referencias")).toEqual(["Título", "Listas", "Título do artigo e do capítulo", "Ano", "Volume, número e páginas"]);
      expect(rotulos("abertura")).toEqual(["Níveis", "Modo quando o trabalho é artigo"]);
    }
  });

  it("uma folha que o trabalho não usa não aparece (a página de título)", () => {
    const sem = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
    expect(sem.abertura.flatMap((g) => g.linhas.map((l) => l.rotulo))).toEqual(["Níveis"]);
  });

  it("a linha é a do painel: com o valor e de onde vem", () => {
    const lido = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
    const fonte = lido["pagina-e-texto"][0].linhas[0];
    expect(fonte).toMatchObject({ propriedade: "fonte", valor: "Times New Roman", todosEm: "texto", origem: "modelo" });
    expect(fonte.daNorma?.norma).toBe("ABNT");
    // O espaço antes dos títulos é de Títulos, não de cada nível; a janela escreve onde a linha diz.
    const nivel2 = lido.titulos[1].linhas.find((l) => l.propriedade === "tamanho")!;
    expect(nivel2.todosEm).toBe("titulos.nivel2");
  });
});

describe("o número: quantas mudanças cada assunto tem", () => {
  const contar = (ajustes: Record<string, string>) => {
    const modelo = comAjustes(abnt, ajustes);
    const lido = linhasDosAssuntos(abnt, modelo, { paginaDeTitulo: false });
    const doResto = linhasDoResto(abnt, modelo, ligadasNoTrabalho([]));
    return mudancasPorAssunto(mudancasDoTrabalho(abnt, modelo, ajustes, lido, escolhasDoTrabalho(abnt, ajustes), doResto));
  };
  const escrever = (elemento: string, escrita: Escrita) => {
    const r = escreverTodos(abnt, {}, elemento, escrita);
    if (!r.ok) throw new Error(r.erro);
    return r.ajustes;
  };

  it("sem escolha nenhuma, nenhum assunto tem número", () => {
    expect([...contar({})]).toEqual([]);
  });

  it("mudar a fonte e o tamanho do texto: duas mudanças em Página e texto, e só nele", () => {
    expect([...contar(escrever("texto", [["fonte", "Arial"], ["tamanho", "11 pt"]]))]).toEqual([["pagina-e-texto", 2]]);
  });

  // R18c: a Figura, a Tabela e o Quadro herdam a mesma escolha; antes dava "Ilustrações 3".
  it("a numeração das ilustrações conta uma vez só", () => {
    expect([...contar({ "Ilustrações › numeração": "por capítulo" })]).toEqual([["ilustracoes", 1]]);
  });

  it("uma Escolha do autor conta no assunto dela (os prenomes, em Referências; o autor na chamada, em Citações)", () => {
    expect([...contar({ "estilo, prenomes": "iniciais" })]).toEqual([["referencias", 1]]);
    expect([...contar({ "citação, autor na chamada": "maiúsculas" })]).toEqual([["citacoes", 1]]);
  });
});

describe("a busca", () => {
  const lido = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
  const entradas = entradasDaBusca(lido, escolhasDoTrabalho(abnt, {}), true);

  it("acha sem ligar para acento nem maiúscula, e mostra o caminho até a linha", () => {
    expect(paraBuscar("  Numeração  ")).toBe("numeracao");
    const achou = buscar("NUMERACAO", entradas).map((r) => r.caminho.join(" › "));
    expect(achou).toEqual(expect.arrayContaining(["Ilustrações › Figura › Numeração", "Notas › Numeração das notas"]));
  });

  it("o caminho de uma linha de título traz o nível: “Títulos › Nível 2 › Posição”", () => {
    const r = buscar("posição", entradas).find((x) => x.caminho.join(" › ") === "Títulos › Nível 2 › Posição");
    expect(r).toBeDefined();
    expect(caminhoAteOGrupo(r!)).toBe("Títulos › Nível 2");
  });

  it("todas as palavras precisam estar lá, e o valor de hoje também conta (“arial”)", () => {
    expect(buscar("margem superior", entradas).map((r) => r.caminho.at(-1))).toEqual(["Margem superior"]);
    expect(buscar("margem xyz", entradas)).toEqual([]);
    const r = escreverTodos(abnt, {}, "texto", [["fonte", "Arial"]]);
    if (!r.ok) throw new Error(r.erro);
    const trocado = entradasDaBusca(linhasDosAssuntos(abnt, comAjustes(abnt, r.ajustes), { paginaDeTitulo: false }), [], false);
    expect(buscar("arial", trocado).map((x) => x.caminho.join(" › "))).toEqual(["Página e texto › Texto › Fonte"]);
  });

  it("uma palavra de uma ou duas letras (“2”) só vale no caminho: não acha “12 pt” em toda parte", () => {
    const achou = buscar("nivel 2", entradas).map((r) => r.caminho.slice(0, 2).join(" › "));
    expect(achou.length).toBeGreaterThan(0);
    expect(new Set(achou)).toEqual(new Set(["Títulos › Nível 2"]));
  });

  it("acha também o que é só do trabalho (o idioma) e as Escolhas do autor", () => {
    expect(buscar("idioma", entradas).map((r) => r.caminho.join(" › "))).toEqual(["Trabalho › Idioma do trabalho"]);
    expect(buscar("prenomes", entradas).map((r) => r.tipo)).toEqual(["escolha"]);
  });

  it("busca vazia não acha nada", () => {
    expect(buscar("   ", entradas)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// "Mostrar todas" e as folhas da Abertura (17d-2)

const rotulosDe = (grupos: ReadonlyArray<{ linhas: ReadonlyArray<{ rotulo: string }> }>) => grupos.flatMap((g) => g.linhas.map((l) => l.rotulo));
const capaEResumos: BlocoDaAbertura[] = [{ tipo: "capa" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }, { tipo: "resumo", idioma: "en", paragrafos: [], palavrasChave: [] }, { tipo: "sumario" }];

describe("o resto de cada assunto (“Mostrar todas”)", () => {
  const sem = ligadasNoTrabalho([]);

  it("é o que não está nas mais usadas, com o nome de cada elemento como título", () => {
    for (const m of [abnt, apa, emBranco]) {
      const { resto } = linhasDoResto(m, m, sem);
      const comuns = linhasDosAssuntos(m, m, { paginaDeTitulo: false });
      // Página e texto: o Texto, o Parágrafo, a Página (com o número, as duas partes e o cabeçalho) e as Listas.
      expect(resto["pagina-e-texto"].map((g) => g.titulo)).toEqual(expect.arrayContaining(["Texto", "Parágrafo", "Página", "Número da página", "Antes do texto", "No texto", "Cabeçalho", "Listas"]));
      expect(rotulosDe(resto["pagina-e-texto"])).toEqual(expect.arrayContaining(["Hifenização", "Margens, inverter no verso", "Contar desde", "Marcador em sequência"]));
      // Nada se repete: o que as mais usadas já mostram não volta no resto.
      for (const assunto of Object.keys(resto) as Array<keyof typeof resto>) {
        const dosDois = [...(comuns[assunto] ?? []), ...resto[assunto]].flatMap((g) => g.linhas.map((l) => `${g.secao.elemento}/${l.propriedade}`));
        expect(new Set(dosDois).size, `${m.identificacao.nome}: ${assunto}`).toBe(dosDois.length);
      }
      expect(rotulosDe(resto["pagina-e-texto"])).not.toContain("Margem superior");
      expect(rotulosDe(resto["pagina-e-texto"].filter((g) => g.titulo === "Texto"))).not.toContain("Fonte");
      expect(resto.titulos.map((g) => g.titulo)).toEqual(["Nível 1", "Nível 2", "Nível 3", "Nível 4", "Nível 5", "Títulos sem número"]);
      expect(rotulosDe(resto.titulos.filter((g) => g.titulo === "Títulos sem número"))).toEqual(["Fonte"]);
      expect(rotulosDe(resto.titulos.filter((g) => g.titulo === "Nível 2"))).toContain("Espaço antes");
      expect(rotulosDe(resto.titulos.filter((g) => g.titulo === "Nível 2"))).not.toContain("Posição");
    }
  });

  it("a identificação e a fonte das ilustrações aparecem uma vez só (valem para a figura, a tabela e o quadro)", () => {
    const { resto } = linhasDoResto(abnt, abnt, sem);
    expect(resto.ilustracoes.map((g) => g.titulo)).toEqual(["Figura", "Identificação", "Fonte e nota", "Tabela", "Quadro", "Código", "Algoritmo"]);
    expect(rotulosDe(resto.notas)).toEqual(expect.arrayContaining(["Entrelinha"]));
    expect(rotulosDe(resto.notas)).not.toContain("Tamanho");
    expect(rotulosDe(resto.referencias)).toEqual(expect.arrayContaining(["Ordem", "Recuo das linhas seguintes"]));
    // A Citação longa mora em Citações: o resto dela, sem o tamanho e o recuo à esquerda.
    expect(resto.citacoes.map((g) => g.titulo)).toEqual(["Citação no texto", "Citação longa"]);
    expect(rotulosDe(resto.citacoes)).not.toContain("Tamanho");
  });

  it("as Escolhas do autor de expressão ficam para o resto, as outras ficam nas mais usadas", () => {
    const escolhas = escolhasDoTrabalho(abnt, {});
    const doResto = escolhasDoResto(escolhas).map((e) => e.chave);
    expect(doResto.length).toBeGreaterThan(0);
    expect(doResto).not.toContain("como citar");
    expect(doResto).not.toContain("estilo, prenomes");
  });

  // R27o-6 (item 52): a forma do número ("[1]", "(1)") só estava em "Todas as configurações de citações".
  it("com o numérico, a forma do número da citação vem logo abaixo de “Como citar”; sem ele, não aparece", () => {
    const comuns = (ajustes: Record<string, string>) => escolhasComuns(escolhasDoTrabalho(abnt, ajustes)).map((e) => e.chave);
    expect(comuns({ "sistema de chamada": "numérico" }).slice(0, 2)).toEqual(["como citar", "citação, forma do número"]);
    expect(comuns({})).not.toContain("citação, forma do número");
  });

  it("conta as linhas que a tela mostra", () => {
    const { resto } = linhasDoResto(abnt, abnt, sem);
    expect(contarLinhas(resto.notas)).toBe(resto.notas.flatMap((g) => g.linhas).length);
    expect(contarLinhas(resto.notas)).toBeGreaterThan(0);
  });
});

describe("a Abertura: as folhas ligadas, e só elas", () => {
  it("uma folha por elemento (os resumos de vários idiomas são uma só), na ordem em que estão; as partes depois do texto que o trabalho usa", () => {
    const ligadas = ligadasNoTrabalho([...capaEResumos, { tipo: "paginaEmBranco" }], ["paragrafo", "glossario", "anexo", "titulo"]);
    expect(ligadas.folhas).toEqual(["abertura.capa", "abertura.resumo", "abertura.sumario", "abertura.paginaEmBranco"]);
    expect(ligadas.depois).toEqual(["depois.glossario", "depois.anexo"]);
    expect(ligadasNoTrabalho([]).folhas).toEqual([]);
  });

  it("cada folha traz todas as linhas dela, as mais usadas primeiro; a página em branco, sem linhas, não vai para a lista", () => {
    const { folhas } = linhasDoResto(abnt, abnt, ligadasNoTrabalho([...capaEResumos, { tipo: "paginaEmBranco" }]));
    expect(folhas.map((f) => `${f.id} ${f.nome}`)).toEqual(["folha:abertura.capa Capa", "folha:abertura.resumo Resumo", "folha:abertura.sumario Sumário"]);
    const sumario = folhas.find((f) => f.nome === "Sumário")!;
    expect(rotulosDe(sumario.grupos)[0]).toBe("Níveis");
    expect(rotulosDe(sumario.grupos).length).toBeGreaterThan(5);
    // O resumo tem as palavras-chave como uma parte dele.
    expect(folhas.find((f) => f.nome === "Resumo")!.grupos.map((g) => g.titulo)).toEqual(["Resumo", "Palavras-chave"]);
  });

  it("em “Mostrar todas” da Abertura, o resto das folhas ligadas e das partes depois do texto, sem o que as mais usadas já têm", () => {
    const { resto } = linhasDoResto(abnt, abnt, ligadasNoTrabalho(capaEResumos, ["glossario"]));
    expect(resto.abertura.map((g) => g.titulo)).toEqual(expect.arrayContaining(["Capa", "Resumo", "Palavras-chave", "Sumário", "Glossário"]));
    expect(rotulosDe(resto.abertura.filter((g) => g.titulo === "Sumário"))).not.toContain("Níveis");
    // Uma folha desligada não aparece.
    expect(resto.abertura.map((g) => g.titulo)).not.toContain("Errata");
    expect(linhasDoResto(abnt, abnt, ligadasNoTrabalho([])).resto.abertura).toEqual([]);
  });
});

describe("o número olha todas as linhas do assunto (decisão 4 da 17d-1)", () => {
  const mudancas = (ajustes: Record<string, string>, blocos: BlocoDaAbertura[] = []) => {
    const modelo = comAjustes(abnt, ajustes);
    const lido = linhasDosAssuntos(abnt, modelo, { paginaDeTitulo: false });
    return mudancasDoTrabalho(abnt, modelo, ajustes, lido, escolhasDoTrabalho(abnt, ajustes), linhasDoResto(abnt, modelo, ligadasNoTrabalho(blocos)));
  };

  it("uma linha do resto (a hifenização) conta em Página e texto", () => {
    const r = escreverTodos(abnt, {}, "texto", [["hifenização", "não"]]);
    if (!r.ok) throw new Error(r.erro);
    expect([...mudancasPorAssunto(mudancas(r.ajustes))]).toEqual([["pagina-e-texto", 1]]);
    expect(mudancas(r.ajustes)[0]).toMatchObject({ noResto: true, pedido: "sim", valor: "não" });
  });

  it("uma Escolha do autor do resto (a de expressão) conta em Citações", () => {
    const resto = escolhasDoResto(escolhasDoTrabalho(abnt, {}))[0];
    const outra = resto.opcoes.find((o) => o !== resto.padrao)!;
    expect([...mudancasPorAssunto(mudancas({ [resto.chave]: outra }))]).toEqual([["citacoes", 1]]);
  });

  it("na APA, a fonte e o tamanho são uma mudança cada um, sem contar de novo quem herda do Texto (R22b)", () => {
    const na = (elemento: string, linhas: Escrita) => {
      const r = escreverTodos(apa, {}, elemento, linhas);
      if (!r.ok) throw new Error(r.erro);
      const modelo = comAjustes(apa, r.ajustes);
      const lido = linhasDosAssuntos(apa, modelo, { paginaDeTitulo: true });
      return mudancasDoTrabalho(apa, modelo, r.ajustes, lido, escolhasDoTrabalho(apa, r.ajustes), linhasDoResto(apa, modelo, ligadasNoTrabalho(capaEResumos))).map((m) => m.chave);
    };
    expect(na("texto", [["fonte", "Arial"]])).toEqual(["texto/fonte"]);
    expect(na("texto", [["tamanho", "11 pt"]])).toEqual(["texto/tamanho"]);
    expect(na("texto", [["recuo da primeira linha", "2 cm"]])).toEqual(["texto/recuo da primeira linha"]);
  });

  it("uma linha da folha conta nela e na Abertura", () => {
    const r = escreverTodos(abnt, {}, "abertura.sumario", [["níveis", "2 níveis"]]);
    if (!r.ok) throw new Error(r.erro);
    expect([...mudancasPorAssunto(mudancas(r.ajustes, capaEResumos))].sort()).toEqual([
      ["abertura", 1],
      ["folha:abertura.sumario", 1],
    ]);
  });
});

describe("a busca nos assuntos inteiros", () => {
  const ligadas = ligadasNoTrabalho(capaEResumos);
  const lido = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
  const doResto = linhasDoResto(abnt, abnt, ligadas);
  const entradas = entradasDaBusca(lido, escolhasDoTrabalho(abnt, {}), false, doResto);
  const caminho = (r: { caminho: string[] }) => r.caminho.join(" › ");

  it("acha as linhas do resto, com o caminho: “Títulos › Nível 2 › Espaço antes”", () => {
    expect(buscar("espaco antes", entradas).map(caminho)).toEqual(expect.arrayContaining(["Títulos › Nível 2 › Espaço antes", "Página e texto › Parágrafo › Espaço antes"]));
    // A hifenização é do Texto: o Parágrafo a mostra, mas a casa dela é uma só.
    expect(buscar("hifenizacao", entradas).map(caminho)).toEqual(["Página e texto › Texto › Hifenização"]);
    expect(buscar("margens inverter", entradas).map(caminho)).toEqual(["Página e texto › Página › Margens, inverter no verso"]);
  });

  it("acha as linhas das folhas ligadas: “Abertura › Sumário › Título”; cada linha tem um lugar só", () => {
    const achou = buscar("sumario titulo", entradas).filter((r) => caminho(r) === "Abertura › Sumário › Título");
    expect(achou).toHaveLength(1);
    expect(achou[0].assunto).toBe("folha:abertura.sumario");
    // A linha que já está nas mais usadas (os níveis do sumário) não se repete na folha.
    expect(buscar("sumario niveis", entradas).map(caminho)).toEqual(["Abertura › Sumário › Níveis"]);
    expect(buscar("sumario niveis", entradas)[0].assunto).toBe("abertura");
    // Uma parte da folha acrescenta o nome dela ao caminho.
    expect(buscar("palavras-chave rotulo", entradas).map(caminho)[0]).toMatch(/^Abertura › Resumo › Palavras-chave › Rótulo/);
  });

  it("uma folha que o trabalho não liga não entra na busca", () => {
    expect(buscar("errata", entradas)).toEqual([]);
  });

  // R27s: a conferência de 02/01/2027 não achou nenhuma destas palavras.
  it("acha o que vem depois do texto, as peças das folhas, “seções” e as linhas do cabeçalho da tabela", () => {
    const comTudo = entradasDaBusca(lido, [], false, linhasDoResto(abnt, abnt, ligadasNoTrabalho(capaEResumos, ["apendice", "anexo"])));
    expect(buscar("apendice", comTudo).map(caminho)).toContain("Abertura › Apêndice › Numerar as seções");
    expect(buscar("anexo", comTudo).map(caminho)).toContain("Abertura › Anexo › Folha que separa");
    expect(buscar("seções", entradas).map(caminho)).toContain("Títulos");
    // Cada linha continua num lugar só, e o que o trabalho não tem continua de fora.
    const todos = comTudo.map(caminho);
    expect(todos.filter((c) => c.startsWith("Abertura › Sumário › Título"))).toHaveLength(1);
    expect(buscar("glossario", comTudo)).toEqual([]);

    const logo = { tipo: "logo" as const, imagem: "x" };
    const blocos = [{ tipo: "capa", faixas: { topo: [logo], meio: [], pe: [] } }, { tipo: "folhaDeRosto", faixas: { topo: [logo], meio: [], pe: [] } }, { tipo: "folhaDeAprovacao" }] as unknown as BlocoDaAbertura[];
    const pecas = entradasDasPecas(abnt, abnt, pecasDoTrabalho({ ...aberturaVazia(), blocos }, abnt, dadosVazios()));
    expect(buscar("logo largura", pecas).map(caminho).filter((c) => c === "Abertura › Logo › Largura")).toHaveLength(1);
    expect(buscar("destaque do nome", pecas)).toMatchObject([{ naAbertura: 2, caminho: ["Abertura", expect.any(String), "Destaque do nome"] }]);

    expect(buscar("linhas do cabeçalho", entradasDaTabela(4))).toMatchObject([{ noTexto: 4 }]);
    expect(entradasDaTabela(-1)).toEqual([]);
  });

  it("acha todas as Escolhas do autor, as de expressão também", () => {
    const todas = escolhasDoTrabalho(abnt, {});
    const achou = buscar("grifo", entradasDaBusca(lido, todas, false, doResto));
    expect(achou.length).toBeGreaterThan(0);
    expect(achou.every((r) => r.tipo === "escolha")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// A janela viva

let raiz: Root;
let div: HTMLDivElement;
beforeEach(() => {
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
});

type ForaLido = ReturnType<NonNullable<Parameters<typeof Configuracoes>[0]["lerForaDaNorma"]>>;

const escrita = (elemento: string, linhas: Escrita) => {
  const r = escreverTodos(abnt, {}, elemento, linhas);
  if (!r.ok) throw new Error(r.erro);
  return r.ajustes;
};

/** A janela com o estado que a tela do trabalho guarda: as escolhas do trabalho (ajustes) e o assunto aberto. */
function abrir(
  opcoes: {
    assunto?: AssuntoDasConfiguracoes;
    focarNaBusca?: boolean;
    norma?: "abnt" | "apa";
    aoFechar?: () => void;
    erroAoMudar?: string;
    blocos?: BlocoDaAbertura[];
    tiposNoTexto?: string[];
    aoEditarNaAbertura?: (bloco?: number) => void;
    modelos?: Array<{ id: string; nome: string; grupo: "apud" | "pessoa" }>;
    aoTrocarNorma?: (id: string) => void;
    lerForaDaNorma?: () => ForaLido;
    ajustes?: Record<string, string>;
    aoTirarExcecaoDoBloco?: () => void;
  } = {},
) {
  const base = opcoes.norma === "apa" ? apa : abnt;
  const perfil = carregarPerfil(opcoes.norma === "apa" ? "apa.txt" : "abnt.txt");
  const gravacoes: Array<[string, Escrita]> = [];
  const aoFechar = opcoes.aoFechar ?? vi.fn();
  function Tela() {
    const [ajustes, setAjustes] = useState<Record<string, string>>(opcoes.ajustes ?? {});
    const [assunto, setAssunto] = useState<AssuntoDasConfiguracoes>(opcoes.assunto ?? "mais-usadas");
    const modelo = comAjustes(base, ajustes);
    return createElement(Configuracoes, {
      assunto,
      focarNaBusca: opcoes.focarNaBusca,
      aoTrocarAssunto: setAssunto,
      dados: { ...dadosVazios(), titulo: "Meu trabalho" },
      abertura: { ...aberturaVazia(), blocos: opcoes.blocos ?? [] },
      tiposNoTexto: opcoes.tiposNoTexto,
      aoEditarNaAbertura: opcoes.aoEditarNaAbertura,
      nomeDaNorma: base.identificacao.nome,
      modelo: base,
      lerModelo: () => modelo,
      ajustes,
      lerForaDaNorma: opcoes.lerForaDaNorma,
      aoIrAoBloco: () => {},
      aoTirarExcecaoDoBloco: opcoes.aoTirarExcecaoDoBloco,
      modelos: opcoes.modelos ?? [{ id: "abnt", nome: "ABNT", grupo: "apud" as const }],
      escolhas: escolhasDoTrabalho(perfil.modelo, ajustes),
      aoMudarDados: () => {},
      aoMudarAbertura: () => {},
      aoTrocarNorma: opcoes.aoTrocarNorma ?? (() => {}),
      aoEscolher: () => {},
      aoMudarTodos: (elemento: string, escrita: Escrita) => {
        gravacoes.push([elemento, escrita]);
        if (opcoes.erroAoMudar) return { ok: false as const, erro: opcoes.erroAoMudar };
        const r = escreverTodos(base, ajustes, elemento, escrita);
        if (!r.ok) return r;
        setAjustes(r.ajustes);
        return { ok: true as const, avisos: r.avisos };
      },
      aoFechar,
    });
  }
  act(() => raiz.render(createElement(Tela)));
  return { gravacoes, aoFechar };
}

const aba = (id: string) => document.getElementById(`cfg-aba-${id}`) as HTMLButtonElement;
const digitar = (campo: HTMLInputElement, texto: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, texto);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
const apertar = (tecla: string, alvo: EventTarget = document.body) => act(() => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key: tecla, bubbles: true, cancelable: true })));

describe("a janela aberta", () => {
  it("abre em Geral, com a lista de assuntos e o assunto aberto marcado", () => {
    abrir();
    expect(Array.from(document.body.querySelectorAll('[role="tablist"] [role="tab"]')).map((b) => b.querySelector("span")?.textContent)).toEqual(ASSUNTOS.map((a) => a.naLista ?? a.nome));
    expect(aba("mais-usadas").getAttribute("aria-selected")).toBe("true");
    expect(document.body.querySelector('[role="tabpanel"]')?.getAttribute("aria-label")).toBe("Geral");
    // “Geral” vem primeiro; cada assunto leva o ícone dele (as folhas da Abertura, não).
    expect(ASSUNTOS[0].id).toBe("mais-usadas");
    expect(document.body.querySelectorAll('[role="tablist"] [role="tab"] .ap-icone')).toHaveLength(ASSUNTOS.length);
  });

  it("com focarNaBusca, o cursor começa na busca; sem ele, no assunto aberto", () => {
    abrir({ focarNaBusca: true });
    expect(document.activeElement).toBe(document.body.querySelector(".cfg-busca input"));
    act(() => raiz.unmount());
    raiz = createRoot(div);
    abrir({ assunto: "titulos" });
    expect(document.activeElement).toBe(aba("titulos"));
  });

  it("mudar a fonte em Mais usadas grava como o “Todos os iguais” (no Texto), nunca “só este”", () => {
    const { gravacoes } = abrir();
    const fonte = document.body.querySelector<HTMLInputElement>("input#pc-texto-fonte")!;
    expect(fonte.value).toBe("Times New Roman");
    escolherNaLista(fonte, "Arial");
    expect(gravacoes).toEqual([["texto", [["fonte", "Arial"]]]]);
    // A linha mostra o que vale agora, com “na ABNT: …” (sem repetir “Deste trabalho”) e o “Voltar ao modelo”.
    expect(document.body.querySelector<HTMLInputElement>("input#pc-texto-fonte")!.value).toBe("Arial");
    const linha = document.body.querySelector('.pc-linha[data-propriedade="fonte"]')!;
    expect(linha.textContent).toContain("na ABNT: Times New Roman");
    expect(linha.textContent).not.toContain("Deste trabalho");
    expect(linha.textContent).toContain("Voltar ao modelo");
    // O número de linhas diferentes aparece em Página e texto (e só nele), em cinza; o ponto azul não existe mais.
    expect(aba("pagina-e-texto").querySelector(".cfg-numero")?.textContent).toBe("1");
    expect(aba("pagina-e-texto").querySelector(".cfg-ponto")).toBeNull();
    expect(aba("titulos").querySelector(".cfg-numero")).toBeNull();
  });

  it("as linhas ficam em cartões; o alinhamento é uma escolha com ícones e os outros valores aceitam o que se escreve (R6k)", () => {
    const { gravacoes } = abrir();
    expect(document.body.querySelector(".cfg-cartao .pc-linha")).not.toBeNull();
    expect(document.body.querySelector("select:not([hidden])")).toBeNull();
    // As opções curtas cabem lado a lado: o alinhamento vira botões com ícone, como no Word. O do Texto (o trabalho
    // todo) só tem "À esquerda" e "Justificado" (R6k-4).
    const alinhamento = document.body.querySelector('.pc-linha[data-propriedade="alinhamento"] [role="radiogroup"]');
    expect(alinhamento).not.toBeNull();
    expect(Array.from(alinhamento!.querySelectorAll('[role="radio"]')).map((r) => r.getAttribute("aria-label") ?? r.textContent)).toHaveLength(2);
    for (const propriedade of ["entrelinha", "margem superior", "margem esquerda"]) {
      const lista = document.body.querySelector<HTMLInputElement>(`.pc-linha[data-propriedade="${propriedade}"] .ap-campo--lista input[data-escrevivel]`);
      expect(lista, propriedade).not.toBeNull();
      expect(lista!.readOnly, propriedade).toBe(false);
    }
    const margem = document.body.querySelector<HTMLInputElement>('.pc-linha[data-propriedade="margem superior"] input')!;
    expect(margem.value).toBe("3 cm");
    // Sem “Personalizar…”: o valor se escreve no próprio campo; a lista mostra o que se escreveu como a primeira linha.
    digitar(margem, "2,2 cm");
    abrirALista(margem);
    expect(linhasDaLista()).not.toContain("Personalizar…");
    expect(linhasDaLista()[0]).toContain("Usar “2,2 cm”");
    act(() => margem.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    act(() => margem.blur());
    expect(gravacoes.at(-1)?.[1]).toEqual([["margem superior", "2,2 cm"]]);
  });

  it("nenhuma linha tem cadeado; o que ele dizia vai na dica do nome da linha (a norma fixa, mas dá para mudar)", () => {
    abrir();
    expect(document.body.querySelector(".pc-cadeado")).toBeNull();
    const nome = document.body.querySelector<HTMLElement>('.pc-linha[data-propriedade="tamanho"] .pc-rotulo')!;
    expect(nome.getAttribute("data-dica")).toContain("Você pode mudar");
  });

  it("o Modelo é uma lista só, que cresce com os modelos novos: os do Apud, “Seus modelos” e a escolha troca o modelo (M-40)", () => {
    const trocas: string[] = [];
    abrir({
      assunto: "trabalho",
      modelos: [
        { id: "abnt", nome: "ABNT", grupo: "apud" },
        { id: "apa", nome: "APA", grupo: "apud" },
        { id: "vancouver", nome: "Vancouver", grupo: "apud" },
        { id: "revista-x", nome: "Revista X", grupo: "pessoa" },
      ],
      aoTrocarNorma: (id) => trocas.push(id),
    });
    expect(document.body.querySelector('[role="radio"]')).toBeNull();
    const campo = document.body.querySelector<HTMLInputElement>("input#cfg-modelo")!;
    expect(campo.value).toBe("ABNT");
    abrirALista(campo);
    expect(linhasDaLista()).toEqual(expect.arrayContaining(["ABNT", "APA", "Vancouver", "Revista X"]));
    expect(document.body.textContent).toContain("Seus modelos");
    escolherNaLista(campo, "Vancouver");
    expect(trocas).toEqual(["vancouver"]);
  });

  it("o valor do modelo não leva “Do modelo ABNT” nem “padrão” embaixo; o nome da norma fica na lista; mudar traz só “na ABNT: …”", () => {
    abrir();
    expect(document.body.textContent).not.toContain("Do modelo ABNT");
    expect(document.body.querySelector(".pc-origem")).toBeNull();
    expect(document.body.querySelector(".pc-padrao")).toBeNull();
    const fonte = () => document.body.querySelector<HTMLInputElement>("input#pc-texto-fonte")!;
    abrirALista(fonte());
    expect(linhasDaLista()).toContain("Times New RomanABNT");
    act(() => fonte().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    escolherNaLista(fonte(), "Arial");
    const linha = () => document.body.querySelector('.pc-linha[data-propriedade="fonte"]')!;
    expect(linha().querySelector(".pc-origem")).toBeNull();
    // “Diferente da norma” (M-38): a linha e o campo ficam marcados, e as palavras dizem o que a norma pede.
    expect(linha().hasAttribute("data-diferente")).toBe(true);
    expect(fonte().hasAttribute("data-diferente")).toBe(true);
    expect(linha().querySelector(".pc-fora-na-norma")?.textContent).toBe("na ABNT: Times New Roman");
  });

  it("o aviso de fora da norma aparece uma vez só: na linha (“na ABNT: 12 pt”, com a frase na dica), sem a faixa repetida embaixo", () => {
    abrir();
    escolherNaLista(document.body.querySelector<HTMLInputElement>("input#pc-texto-tamanho")!, "14 pt");
    const linha = document.body.querySelector("#pc-texto-tamanho")!.closest(".pc-linha")!;
    expect(linha.querySelector(".pc-fora-na-norma")?.textContent).toBe("na ABNT: 12 pt");
    expect(linha.querySelector(".pc-fora-na-norma")?.getAttribute("data-dica")).toContain("sai da norma");
    expect(document.body.textContent!.split("sai da norma").length - 1).toBe(0);
    expect(document.body.querySelector(".pc-aviso")).toBeNull();
  });

  it("“Tipos sem número” (R27c): o campo diz os que valem, o menu marca e desmarca sem fechar, e nenhum também vale", () => {
    const { gravacoes } = abrir({ assunto: "enunciados" });
    const campo = () => document.body.querySelector<HTMLTextAreaElement>('.pc-linha[data-propriedade="tipos sem número"] .pc-controle :is(input, textarea)')!;
    expect(campo().value).toBe("Observação, demonstração");
    act(() => void campo().dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })));
    const tipo = (nome: string) => Array.from(document.body.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')).find((b) => b.textContent === nome)!;
    expect(tipo("Observação").getAttribute("aria-checked")).toBe("true");
    act(() => tipo("Exemplo").click());
    expect(gravacoes.at(-1)).toEqual(["enunciados", [["tipos sem número", "Exemplo, Observação, Demonstração"]]]);
    expect(campo().value).toBe("Exemplo, observação, demonstração");
    for (const nome of ["Exemplo", "Observação", "Demonstração"]) act(() => tipo(nome).click());
    expect(gravacoes.at(-1)).toEqual(["enunciados", [["tipos sem número", "nenhuma"]]]);
    expect(campo().value).toBe("Nenhum");
  });

  it("“Voltar ao modelo” grava o valor do modelo e o ponto some", () => {
    const { gravacoes } = abrir();
    escolherNaLista(document.body.querySelector<HTMLInputElement>("input#pc-texto-fonte")!, "Arial");
    const voltar = document.body.querySelector<HTMLButtonElement>('.pc-linha[data-propriedade="fonte"] [data-voltar]')!;
    act(() => voltar.click());
    expect(gravacoes.at(-1)).toEqual(["texto", [["fonte", "Times New Roman"]]]);
    expect(document.body.querySelector<HTMLInputElement>("input#pc-texto-fonte")!.value).toBe("Times New Roman");
  });

  it("um valor que o modelo recusa mostra o erro junto da linha", () => {
    abrir({ erroAoMudar: "O modelo não aceita essa fonte." });
    escolherNaLista(document.body.querySelector<HTMLInputElement>("input#pc-texto-fonte")!, "Arial");
    expect(document.body.querySelector('[role="alert"]')?.textContent).toBe("O modelo não aceita essa fonte.");
    // A linha continua com o valor de antes.
    expect(document.body.querySelector<HTMLInputElement>("input#pc-texto-fonte")!.value).toBe("Times New Roman");
  });

  it("escolher outro assunto na lista mostra as linhas dele, com o título", () => {
    abrir();
    act(() => aba("titulos").click());
    expect(aba("titulos").getAttribute("aria-selected")).toBe("true");
    expect(document.body.querySelector(".cfg-assunto-titulo")?.textContent).toBe("Títulos");
    expect(document.body.querySelectorAll('.pc-linha[data-propriedade="posição"]')).toHaveLength(5);
  });

  it("as setas andam pela lista de assuntos", () => {
    abrir({ assunto: "trabalho" });
    apertar("ArrowUp", aba("trabalho"));
    expect(aba("mais-usadas").getAttribute("aria-selected")).toBe("true");
    apertar("ArrowUp", aba("mais-usadas"));
    // Dá a volta: de Geral, para cima, vai ao último.
    expect(aba("fora-da-norma").getAttribute("aria-selected")).toBe("true");
    apertar("ArrowDown", aba("fora-da-norma"));
    expect(aba("mais-usadas").getAttribute("aria-selected")).toBe("true");
  });

  it("a linha da distância diz quando o número da página saiu de outro lugar, e só então (R27o-2)", () => {
    const avisoCom = (ajustes: Record<string, string>) => {
      abrir({ ajustes });
      digitar(document.body.querySelector<HTMLInputElement>(".cfg-busca input")!, "distância vertical");
      const texto = document.body.querySelector('.pc-linha[data-propriedade="distância vertical"] .pc-rotulo-linha')?.textContent;
      act(() => raiz.unmount());
      raiz = createRoot(div);
      return texto;
    };
    expect(avisoCom({ "Página › margem superior": "2 cm" })).toContain("O número sai a 1,41 cm, para caber na margem superior de 2 cm.");
    expect(avisoCom({})).toBe("Distância vertical");
  });

  it("a busca procura em todos os assuntos e mostra o caminho; clicar nele abre o assunto", () => {
    abrir();
    digitar(document.body.querySelector<HTMLInputElement>(".cfg-busca input")!, "xyzzy");
    expect(document.body.querySelector(".cfg-contagem")?.textContent).toMatch(/Nada encontrado/);
    digitar(document.body.querySelector<HTMLInputElement>(".cfg-busca input")!, "tamanho");
    const caminhos = Array.from(document.body.querySelectorAll(".cfg-caminho")).map((b) => b.textContent);
    expect(caminhos).toEqual(expect.arrayContaining(["Página e texto › Texto", "Títulos › Nível 2", "Citações › Citação longa"]));
    // Cada resultado é a linha de verdade: dá para mudar ali.
    expect(document.body.querySelector('.pc-linha[data-propriedade="tamanho"]')).not.toBeNull();
    const nivel2 = Array.from(document.body.querySelectorAll<HTMLButtonElement>(".cfg-caminho")).find((b) => b.textContent === "Títulos › Nível 2")!;
    act(() => nivel2.click());
    expect(aba("titulos").getAttribute("aria-selected")).toBe("true");
    expect(document.body.querySelector<HTMLInputElement>(".cfg-busca input")!.value).toBe("");
  });

  it("o caminho de uma peça leva à Abertura, na folha dela; o do apêndice abre o lugar dele na janela (R27s)", () => {
    const aoEditarNaAbertura = vi.fn();
    abrir({ blocos: [{ tipo: "sumario" }, { tipo: "folhaDeAprovacao" }], aoEditarNaAbertura, tiposNoTexto: ["apendice"] });
    const procurar = (t: string) => digitar(document.body.querySelector<HTMLInputElement>(".cfg-busca input")!, t);
    procurar("destaque do nome");
    act(() => document.body.querySelector<HTMLButtonElement>(".cfg-caminho")!.click());
    expect(aoEditarNaAbertura).toHaveBeenCalledWith(1);
    procurar("numerar as seções");
    act(() => document.body.querySelector<HTMLButtonElement>(".cfg-caminho")!.click());
    expect(aba("abertura").getAttribute("aria-selected")).toBe("true");
    expect(Array.from(document.body.querySelectorAll(".cfg-resto-linhas .cfg-grupo-titulo")).map((h) => h.textContent)).toContain("Apêndice");
  });

  it("os resultados do mesmo lugar dividem um caminho só (as linhas do Nível 2)", () => {
    abrir();
    digitar(document.body.querySelector<HTMLInputElement>(".cfg-busca input")!, "nivel 2");
    const caminhos = Array.from(document.body.querySelectorAll(".cfg-caminho")).map((b) => b.textContent);
    expect(caminhos).toEqual(["Títulos › Nível 2"]);
    // As quatro mais usadas e as outras do nível (o resto também se acha, mesmo com "Mostrar todas" fechado).
    expect(document.body.querySelectorAll(".pc-linha").length).toBeGreaterThan(4);
    expect(Array.from(document.body.querySelectorAll<HTMLElement>(".pc-linha")).map((l) => l.dataset.propriedade)).toEqual(expect.arrayContaining(["destaque", "posição", "tamanho", "página nova", "espaço antes"]));
  });

  it("Esc limpa a busca quando há texto nela; sem texto, fecha a janela", () => {
    const { aoFechar } = abrir({ focarNaBusca: true });
    const campo = document.body.querySelector<HTMLInputElement>(".cfg-busca input")!;
    digitar(campo, "fonte");
    apertar("Escape", campo);
    expect(campo.value).toBe("");
    expect(aoFechar).not.toHaveBeenCalled();
    apertar("Escape", campo);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("o menu suspenso (a 1000 px) tem os mesmos assuntos e troca de assunto", () => {
    abrir();
    const menu = document.body.querySelector<HTMLInputElement>('.cfg-menu input[aria-label="Assunto"]')!;
    expect(menu.value).toBe("Geral");
    abrirALista(menu);
    expect(linhasDaLista()).toEqual(ASSUNTOS.map((a) => a.nome));
    act(() => document.body.querySelector<HTMLElement>('[role="option"][id$="-notas"]')!.click());
    expect(aba("notas").getAttribute("aria-selected")).toBe("true");
  });

  const comBloco = (): ForaLido =>
    ({
    fora: {
      escolhas: [],
      blocos: [{ lugar: { parte: "texto", bloco: 0 }, elemento: "paragrafo", itens: [{ elemento: "paragrafo", propriedade: "entrelinha", valor: "simples", norma: "ABNT", pedido: "1,5", daNorma: "1,5", origem: "NBR", veioDe: "só este", aviso: "" }] }],
    },
    documento: { blocos: [{ tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] }], abertura: aberturaVazia(), dados: dadosVazios(), referencias: [], imagens: [] },
    }) as unknown as ForaLido;

  it("O que mudou: o número é a soma dos dois grupos, também no menu suspenso", () => {
    abrir({ ajustes: escrita("texto", [["tamanho", "14 pt"]]), lerForaDaNorma: comBloco });
    expect(aba("fora-da-norma").querySelector(".cfg-numero")?.textContent).toBe("2");
    expect(aba("pagina-e-texto").querySelector(".cfg-numero")?.textContent).toBe("1");
    abrirALista(document.body.querySelector<HTMLInputElement>('.cfg-menu input[aria-label="Assunto"]')!);
    expect(linhasDaLista()).toContain("O que mudou (2)");
  });

  it("O que mudou: “Voltar ao modelo” numa linha do trabalho todo escreve o valor do modelo; numa de bloco, tira a exceção; e a lista é lida de novo", () => {
    let leituras = 0;
    const aoTirarExcecaoDoBloco = vi.fn();
    const { gravacoes } = abrir({
      assunto: "fora-da-norma",
      ajustes: escrita("texto", [["tamanho", "14 pt"]]),
      lerForaDaNorma: () => (leituras++, comBloco()),
      aoTirarExcecaoDoBloco,
    });
    const botoes = () => Array.from(document.body.querySelectorAll<HTMLButtonElement>("[data-voltar]"));
    expect(botoes()).toHaveLength(2);
    const antes = leituras;
    act(() => botoes()[1].click());
    expect(aoTirarExcecaoDoBloco).toHaveBeenCalledWith({ parte: "texto", bloco: 0 }, "entrelinha");
    expect(leituras).toBeGreaterThan(antes);
    act(() => botoes()[0].click());
    expect(gravacoes).toEqual([["texto", [["tamanho", "12 pt"]]]]);
    expect(document.body.querySelector(".fora-da-norma-lista")?.textContent).not.toContain("Em todo o trabalho");
  });

  it("o lugar da figura e o da tabela dizem de quem são: cada um volta ao modelo sozinho (R27o-7)", () => {
    abrir({ assunto: "fora-da-norma", ajustes: { ...escrita("ilustracoes.figura", [["lugar no trabalho", "no fim do trabalho"]]), ...escrita("ilustracoes.tabela", [["lugar no trabalho", "no fim do trabalho"]]) }, lerForaDaNorma: comBloco, aoTirarExcecaoDoBloco: vi.fn() });
    const rotulos = Array.from(document.body.querySelectorAll("[data-voltar]")).map((b) => b.getAttribute("aria-label")).slice(0, 2);
    expect(rotulos).toEqual(["Voltar ao modelo: Figura · Lugar no trabalho, Ilustrações", "Voltar ao modelo: Tabela · Lugar no trabalho, Ilustrações"]);
  });

  const irAConfiguracao = () => act(() => Array.from(document.body.querySelectorAll("button")).find((x) => x.textContent === "Ir à configuração")!.click());

  it("“Ir à configuração” abre a página do assunto e põe o foco na linha mudada, sem a tirar do lugar", () => {
    abrir({ assunto: "fora-da-norma", ajustes: escrita("texto", [["tamanho", "14 pt"]]), lerForaDaNorma: comBloco });
    irAConfiguracao();
    expect(aba("pagina-e-texto").getAttribute("aria-selected")).toBe("true");
    const linha = document.activeElement!.closest<HTMLElement>(".pc-linha")!;
    expect(linha.dataset.propriedade).toBe("tamanho");
    expect(linha.dataset.diferente).toBeDefined();
  });

  it("“Ir à configuração” abre a parte recolhida quando a linha está lá, e o título dela conta as mudadas", () => {
    abrir({ assunto: "fora-da-norma", ajustes: escrita("texto", [["hifenização", "não"]]), lerForaDaNorma: comBloco });
    irAConfiguracao();
    const cabeca = document.body.querySelector(".cfg-resto .ap-linha-que-abre__cabeca")!;
    expect(cabeca.getAttribute("aria-expanded")).toBe("true");
    expect(cabeca.querySelector(".cfg-mudadas")?.textContent).toBe("1 mudada");
    expect(document.activeElement!.closest<HTMLElement>(".pc-linha")!.dataset.propriedade).toBe("hifenização");
  });

  it("“Ir à configuração” de uma folha da Abertura abre a folha", () => {
    abrir({ assunto: "fora-da-norma", blocos: capaEResumos, ajustes: escrita("abertura.sumario", [["níveis", "2 níveis"]]), lerForaDaNorma: comBloco });
    irAConfiguracao();
    expect(document.querySelector('[role="tab"][aria-selected="true"]')!.id).toContain("abertura");
    expect(document.activeElement!.closest<HTMLElement>(".pc-linha")!.dataset.propriedade).toBe("níveis");
  });
});

describe("a janela aberta: “Mostrar todas” e as folhas da Abertura (17d-2)", () => {
  // R6m-1, polimento: “Mostrar todas (N)” virou a linha que abre “Todas as configurações de … (N)”, no fim do cartão.
  const botaoTodas = () => document.body.querySelector<HTMLButtonElement>(".cfg-resto .ap-linha-que-abre__cabeca");
  const propriedades = () => Array.from(document.body.querySelectorAll<HTMLElement>(".pc-linha")).map((l) => l.dataset.propriedade);

  it("Mais usadas não tem “Mostrar todas”; cada assunto tem, no fim, com o número de linhas", () => {
    abrir();
    expect(botaoTodas()).toBeNull();
    act(() => aba("notas").click());
    const n = contarLinhas(linhasDoResto(abnt, abnt, ligadasNoTrabalho([])).resto.notas);
    expect(botaoTodas()?.textContent).toBe(`Todas as configurações de notas (${n})`);
    expect(botaoTodas()?.getAttribute("aria-expanded")).toBe("false");
    expect(propriedades()).toEqual(["tamanho", "lugar das notas", "numeração das notas"]);
  });

  it("abre o resto ali mesmo, com o nome de cada elemento como título pequeno, e fecha de novo", () => {
    abrir({ assunto: "notas" });
    act(() => botaoTodas()!.click());
    expect(botaoTodas()?.textContent).toMatch(/^Todas as configurações de notas/);
    expect(botaoTodas()?.getAttribute("aria-expanded")).toBe("true");
    expect(propriedades()).toEqual(expect.arrayContaining(["lugar das notas", "numeração das notas", "tamanho", "entrelinha"]));
    expect(Array.from(document.body.querySelectorAll(".cfg-resto-linhas .cfg-grupo-titulo")).map((h) => h.textContent)).toEqual(["Nota de rodapé"]);
    act(() => botaoTodas()!.click());
    expect(propriedades()).toEqual(["tamanho", "lugar das notas", "numeração das notas"]);
  });

  it("o resto grava como as outras linhas: “Todos os iguais”, no elemento dela, nunca “só este”", () => {
    const { gravacoes } = abrir({ assunto: "pagina-e-texto" });
    act(() => botaoTodas()!.click());
    const hifen = document.body.querySelector<HTMLButtonElement>('.pc-linha[data-propriedade="hifenização"] [role="switch"]')!;
    act(() => hifen.click());
    expect(gravacoes).toEqual([["texto", [["hifenização", "não"]]]]);
    expect(aba("pagina-e-texto").querySelector(".cfg-numero")).not.toBeNull();
  });

  it("Citações: o resto traz as Escolhas do autor de expressão e a Citação longa", () => {
    abrir({ assunto: "citacoes" });
    const antes = document.body.querySelectorAll(".ed-linha").length;
    act(() => botaoTodas()!.click());
    expect(document.body.querySelectorAll(".ed-linha").length).toBeGreaterThan(antes);
    expect(Array.from(document.body.querySelectorAll(".cfg-resto-linhas .cfg-grupo-titulo")).map((h) => h.textContent)).toEqual(["Escolhas do autor", "Citação no texto", "Citação longa"]);
  });

  it("o caminho de um resultado do resto abre o assunto já com “Mostrar todas” aberto", () => {
    abrir();
    digitar(document.body.querySelector<HTMLInputElement>(".cfg-busca input")!, "hifenizacao");
    act(() => document.body.querySelector<HTMLButtonElement>(".cfg-caminho")!.click());
    expect(aba("pagina-e-texto").getAttribute("aria-selected")).toBe("true");
    expect(botaoTodas()?.getAttribute("aria-expanded")).toBe("true");
    expect(propriedades()).toContain("hifenização");
  });

  it("a Abertura mostra, recuadas embaixo dela, as folhas ligadas; as desligadas não aparecem", () => {
    abrir({ blocos: capaEResumos });
    // Fora da Abertura, a lista é a de sempre.
    expect(document.body.querySelector(".cfg-folha")).toBeNull();
    act(() => aba("abertura").click());
    const folhas = Array.from(document.body.querySelectorAll(".cfg-folha")).map((b) => b.textContent);
    expect(folhas).toEqual(["Capa", "Resumo", "Sumário"]);
    // Elas ficam logo embaixo da Abertura.
    const ordem = Array.from(document.body.querySelectorAll('[role="tablist"] [role="tab"]')).map((b) => b.id);
    expect(ordem.slice(ordem.indexOf("cfg-aba-abertura"), ordem.indexOf("cfg-aba-abertura") + 4)).toEqual(["cfg-aba-abertura", "cfg-aba-folha:abertura.capa", "cfg-aba-folha:abertura.resumo", "cfg-aba-folha:abertura.sumario"]);
    expect(aba("abertura").getAttribute("aria-expanded")).toBe("true");
    // Outro assunto: as folhas se recolhem.
    act(() => aba("titulos").click());
    expect(document.body.querySelector(".cfg-folha")).toBeNull();
  });

  it("clicar numa folha abre as escolhas dela; “Editar na Abertura” leva ao bloco dela", () => {
    const aoEditarNaAbertura = vi.fn();
    abrir({ blocos: capaEResumos, assunto: "abertura", aoEditarNaAbertura });
    act(() => aba("folha:abertura.sumario").click());
    expect(aba("folha:abertura.sumario").getAttribute("aria-selected")).toBe("true");
    expect(document.body.querySelector(".cfg-assunto-titulo")?.textContent).toBe("Sumário");
    expect(propriedades()[0]).toBe("níveis");
    expect(propriedades().length).toBeGreaterThan(5);
    expect(botaoTodas()).toBeNull();
    act(() => Array.from(document.body.querySelectorAll<HTMLButtonElement>(".cfg-assunto-cabeca .ap-botao")).find((b) => b.textContent === "Editar na Abertura")!.click());
    expect(aoEditarNaAbertura).toHaveBeenCalledWith(3);
  });

  it("a página da Abertura traz “Editar na Abertura” (no primeiro bloco) e, em “Mostrar todas”, o resto das folhas ligadas", () => {
    const aoEditarNaAbertura = vi.fn();
    abrir({ blocos: capaEResumos, assunto: "abertura", aoEditarNaAbertura, tiposNoTexto: ["glossario"] });
    act(() => document.body.querySelector<HTMLButtonElement>(".cfg-abertura .ap-botao")!.click());
    expect(aoEditarNaAbertura).toHaveBeenCalledWith();
    act(() => botaoTodas()!.click());
    expect(Array.from(document.body.querySelectorAll(".cfg-resto-linhas .cfg-grupo-titulo")).map((h) => h.textContent)).toEqual(expect.arrayContaining(["Capa", "Resumo", "Palavras-chave", "Sumário", "Glossário"]));
  });

  it("a folha com linha diferente do modelo leva o ponto, e a Abertura também", () => {
    abrir({ blocos: capaEResumos, assunto: "folha:abertura.sumario" });
    expect(aba("folha:abertura.sumario").querySelector(".cfg-numero")).toBeNull();
    // R19b: os níveis são uma lista, sem escrever.
    act(() => document.body.querySelector<HTMLButtonElement>('.pc-linha[data-propriedade="níveis"] .ap-campo--lista button')!.click());
    act(() => Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]')).find((o) => o.textContent?.startsWith("2 níveis"))!.click());
    expect(aba("folha:abertura.sumario").querySelector(".cfg-numero")).not.toBeNull();
    expect(aba("abertura").querySelector(".cfg-numero")).not.toBeNull();
    expect(aba("folha:abertura.capa").querySelector(".cfg-numero")).toBeNull();
  });

  it("uma folha que já não está ligada volta para a Abertura", () => {
    abrir({ assunto: "folha:abertura.errata", blocos: capaEResumos });
    expect(document.body.querySelector('[role="tabpanel"]')?.getAttribute("aria-label")).toBe("Abertura");
  });

  it("as setas andam também pelas folhas, e o menu suspenso (1000 px) as traz recuadas", () => {
    abrir({ blocos: capaEResumos, assunto: "abertura" });
    apertar("ArrowDown", aba("abertura"));
    expect(aba("folha:abertura.capa").getAttribute("aria-selected")).toBe("true");
    abrirALista(document.body.querySelector<HTMLInputElement>('.cfg-menu input[aria-label="Assunto"]')!);
    const opcoes = Array.from(document.body.querySelectorAll('[role="option"] .ap-menu__rotulo')).map((o) => o.textContent);
    expect(opcoes).toEqual(expect.arrayContaining(["\u00A0\u00A0\u00A0Capa", "\u00A0\u00A0\u00A0Sumário"]));
  });
});
