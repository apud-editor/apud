// @vitest-environment jsdom
// 17d-1: a janela "Configurações do trabalho": os assuntos, as linhas comuns, o ponto, a busca e o que ela grava.

import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarModelo, carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type BlocoDaAbertura } from "../documento/modelo";
import { escreverTodos, type Escrita } from "../editor/janelinha";
import { aplicarAjustes } from "../modelos/ajustes";
import type { ModeloResolvido } from "../modelos/tipos";
import { escolhasDoTrabalho } from "../referencias/como-citar";
import Configuracoes from "./Configuracoes";
import {
  ASSUNTOS,
  assuntosComMudanca,
  buscar,
  caminhoAteOGrupo,
  contarLinhas,
  entradasDaBusca,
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
      expect(rotulos("ilustracoes")).toEqual(["Numeração"]);
      expect(rotulos("notas")).toEqual(["Lugar das notas", "Numeração das notas"]);
      expect(rotulos("referencias")).toEqual(["Título", "Listas"]);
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

describe("o ponto: o assunto tem alguma linha diferente do modelo", () => {
  it("sem escolha nenhuma, nenhum assunto tem ponto", () => {
    const lido = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
    expect([...assuntosComMudanca(lido, escolhasDoTrabalho(abnt, {}))]).toEqual([]);
  });

  it("mudar a fonte (linha do painel) põe o ponto em Página e texto, e só nele", () => {
    const r = escreverTodos(abnt, {}, "texto", [["fonte", "Arial"]]);
    if (!r.ok) throw new Error(r.erro);
    const lido = linhasDosAssuntos(abnt, comAjustes(abnt, r.ajustes), { paginaDeTitulo: false });
    expect([...assuntosComMudanca(lido, escolhasDoTrabalho(abnt, r.ajustes))]).toEqual(["pagina-e-texto"]);
    expect(lido["pagina-e-texto"][0].linhas[0]).toMatchObject({ valor: "Arial", origem: "este trabalho" });
  });

  it("uma Escolha do autor diferente do padrão põe o ponto em Citações", () => {
    const escolhas = escolhasDoTrabalho(abnt, { "estilo, prenomes": "iniciais" });
    const prenomes = escolhas.find((e) => e.chave === "estilo, prenomes")!;
    expect(prenomes.atual).not.toBe(prenomes.padrao);
    const lido = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
    expect([...assuntosComMudanca(lido, escolhas)]).toEqual(["citacoes"]);
  });
});

describe("a busca", () => {
  const lido = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
  const entradas = entradasDaBusca(lido, escolhasDoTrabalho(abnt, {}), true);

  it("acha sem ligar para acento nem maiúscula, e mostra o caminho até a linha", () => {
    expect(paraBuscar("  Numeração  ")).toBe("numeracao");
    const achou = buscar("NUMERACAO", entradas).map((r) => r.caminho.join(" › "));
    expect(achou).toEqual(expect.arrayContaining(["Ilustrações › Numeração", "Notas › Numeração das notas"]));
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
const capaEResumos: BlocoDaAbertura[] = [{ tipo: "capa" }, { tipo: "resumo", idioma: "pt-BR", trechos: [], palavrasChave: [] }, { tipo: "resumo", idioma: "en", trechos: [], palavrasChave: [] }, { tipo: "sumario" }];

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
      expect(resto.titulos.map((g) => g.titulo)).toEqual(["Nível 1", "Nível 2", "Nível 3", "Nível 4", "Nível 5", "Título repetido no começo"]);
      expect(rotulosDe(resto.titulos.filter((g) => g.titulo === "Nível 2"))).toContain("Espaço antes");
      expect(rotulosDe(resto.titulos.filter((g) => g.titulo === "Nível 2"))).not.toContain("Posição");
    }
  });

  it("a identificação e a fonte das ilustrações aparecem uma vez só (valem para a figura, a tabela e o quadro)", () => {
    const { resto } = linhasDoResto(abnt, abnt, sem);
    expect(resto.ilustracoes.map((g) => g.titulo)).toEqual(["Figura", "Identificação", "Fonte e nota", "Tabela", "Quadro"]);
    expect(rotulosDe(resto.notas)).toEqual(expect.arrayContaining(["Tamanho", "Entrelinha"]));
    expect(rotulosDe(resto.referencias)).toEqual(expect.arrayContaining(["Ordem", "Recuo das linhas seguintes"]));
    // A Citação longa mora em Citações: o resto dela, sem o tamanho e o recuo à esquerda.
    expect(resto.citacoes.map((g) => g.titulo)).toEqual(["Citação longa"]);
    expect(rotulosDe(resto.citacoes)).not.toContain("Tamanho");
  });

  it("as Escolhas do autor de expressão ficam para o resto, as outras ficam nas mais usadas", () => {
    const escolhas = escolhasDoTrabalho(abnt, {});
    const doResto = escolhasDoResto(escolhas).map((e) => e.chave);
    expect(doResto.length).toBeGreaterThan(0);
    expect(doResto).not.toContain("como citar");
    expect(doResto).not.toContain("estilo, prenomes");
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

describe("o ponto olha todas as linhas do assunto (decisão 4 da 17d-1)", () => {
  it("uma linha do resto (a hifenização) põe o ponto em Página e texto", () => {
    const r = escreverTodos(abnt, {}, "texto", [["hifenização", "sim"]]);
    if (!r.ok) throw new Error(r.erro);
    const modelo = comAjustes(abnt, r.ajustes);
    const ligadas = ligadasNoTrabalho([]);
    const lido = linhasDosAssuntos(abnt, modelo, { paginaDeTitulo: false });
    // Só com as comuns, o ponto não via a mudança; com o resto, vê.
    expect([...assuntosComMudanca(lido, escolhasDoTrabalho(abnt, r.ajustes))]).toEqual([]);
    expect([...assuntosComMudanca(lido, escolhasDoTrabalho(abnt, r.ajustes), linhasDoResto(abnt, modelo, ligadas))]).toEqual(["pagina-e-texto"]);
  });

  it("uma Escolha do autor do resto (a de expressão) põe o ponto em Citações", () => {
    const resto = escolhasDoResto(escolhasDoTrabalho(abnt, {}))[0];
    const outra = resto.opcoes.find((o) => o !== resto.padrao)!;
    const escolhas = escolhasDoTrabalho(abnt, { [resto.chave]: outra });
    const lido = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false });
    expect([...assuntosComMudanca(lido, escolhas, linhasDoResto(abnt, abnt, ligadasNoTrabalho([])))]).toEqual(["citacoes"]);
  });

  it("uma linha da folha põe o ponto nela e na Abertura", () => {
    const r = escreverTodos(abnt, {}, "abertura.sumario", [["níveis", "2 níveis"]]);
    if (!r.ok) throw new Error(r.erro);
    const modelo = comAjustes(abnt, r.ajustes);
    const lido = linhasDosAssuntos(abnt, modelo, { paginaDeTitulo: false });
    const doResto = linhasDoResto(abnt, modelo, ligadasNoTrabalho(capaEResumos));
    const com = assuntosComMudanca(lido, escolhasDoTrabalho(abnt, r.ajustes), doResto);
    expect([...com].sort()).toEqual(["abertura", "folha:abertura.sumario"]);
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
  } = {},
) {
  const base = opcoes.norma === "apa" ? apa : abnt;
  const perfil = carregarPerfil(opcoes.norma === "apa" ? "apa.txt" : "abnt.txt");
  const gravacoes: Array<[string, Escrita]> = [];
  const aoFechar = opcoes.aoFechar ?? vi.fn();
  function Tela() {
    const [ajustes, setAjustes] = useState<Record<string, string>>({});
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
      modelos: [{ id: "abnt", nome: "ABNT", grupo: "apud" as const }],
      escolhas: escolhasDoTrabalho(perfil.modelo, ajustes),
      aoMudarDados: () => {},
      aoMudarAbertura: () => {},
      aoTrocarNorma: () => {},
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
const mudarSelect = (select: HTMLSelectElement, valor: string) =>
  act(() => {
    // O React escuta o evento de mudança; o jsdom só o dispara se o valor for posto pelo setter nativo.
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(select, valor);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
const digitar = (campo: HTMLInputElement, texto: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, texto);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
const apertar = (tecla: string, alvo: EventTarget = document.body) => act(() => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key: tecla, bubbles: true, cancelable: true })));

describe("a janela aberta", () => {
  it("abre em Mais usadas, com a lista de assuntos e o assunto aberto marcado", () => {
    abrir();
    expect(Array.from(div.querySelectorAll('[role="tablist"] [role="tab"]')).map((b) => b.querySelector("span")?.textContent)).toEqual(ASSUNTOS.map((a) => a.nome));
    expect(aba("mais-usadas").getAttribute("aria-selected")).toBe("true");
    expect(div.querySelector('[role="tabpanel"]')?.getAttribute("aria-label")).toBe("Mais usadas");
  });

  it("com focarNaBusca, o cursor começa na busca; sem ele, no assunto aberto", () => {
    abrir({ focarNaBusca: true });
    expect(document.activeElement).toBe(div.querySelector(".cfg-busca"));
    act(() => raiz.unmount());
    raiz = createRoot(div);
    abrir({ assunto: "titulos" });
    expect(document.activeElement).toBe(aba("titulos"));
  });

  it("mudar a fonte em Mais usadas grava como o “Todos os iguais” (no Texto), nunca “só este”", () => {
    const { gravacoes } = abrir();
    const fonte = div.querySelector<HTMLSelectElement>("select#pc-texto-fonte")!;
    expect(fonte.value).toBe("Times New Roman");
    mudarSelect(fonte, "Arial");
    expect(gravacoes).toEqual([["texto", [["fonte", "Arial"]]]]);
    // A linha mostra o que vale agora, com o selo do trabalho e o “Voltar ao do modelo”.
    expect(div.querySelector<HTMLSelectElement>("select#pc-texto-fonte")!.value).toBe("Arial");
    const linha = div.querySelector('.pc-linha[data-propriedade="fonte"]')!;
    expect(linha.textContent).toContain("Deste trabalho (Texto)");
    expect(linha.textContent).toContain("Voltar ao do modelo");
    // O ponto aparece em Página e texto (e só nele).
    expect(aba("pagina-e-texto").querySelector(".cfg-ponto")).not.toBeNull();
    expect(aba("titulos").querySelector(".cfg-ponto")).toBeNull();
  });

  it("os valores são listas com “Personalizar…”, como no Word: a entrelinha, o alinhamento, o papel e as margens", () => {
    const { gravacoes } = abrir();
    expect(div.querySelector(".pc-botoes")).toBeNull();
    for (const propriedade of ["entrelinha", "alinhamento", "papel", "margem superior", "margem esquerda"]) {
      const lista = div.querySelector<HTMLSelectElement>(`.pc-linha[data-propriedade="${propriedade}"] select`);
      expect(lista, propriedade).not.toBeNull();
    }
    const margem = div.querySelector<HTMLSelectElement>('.pc-linha[data-propriedade="margem superior"] select')!;
    expect(margem.value).toBe("3 cm");
    expect(Array.from(margem.options).map((o) => o.value)).toContain("__personalizar__");
    // Escolher “Personalizar…” abre o campo; escrever 2,2 grava “2,2 cm”.
    mudarSelect(margem, "__personalizar__");
    const campo = div.querySelector<HTMLInputElement>('.pc-linha[data-propriedade="margem superior"] input.pc-campo')!;
    digitar(campo, "2,2");
    act(() => campo.blur());
    expect(gravacoes.at(-1)?.[1]).toEqual([["margem superior", "2,2 cm"]]);
  });

  it("nenhuma linha tem cadeado; o que ele dizia vai na dica do nome da linha (a norma fixa, mas dá para mudar)", () => {
    abrir();
    expect(div.querySelector(".pc-cadeado")).toBeNull();
    const nome = div.querySelector<HTMLElement>('.pc-linha[data-propriedade="tamanho"] .pc-rotulo')!;
    expect(nome.getAttribute("title")).toContain("Você pode mudar");
  });

  it("o valor do modelo não leva “Do modelo ABNT” embaixo: leva “padrão” em cinza claro ao lado; mudar traz “Deste trabalho”", () => {
    abrir();
    expect(div.textContent).not.toContain("Do modelo ABNT");
    expect(div.querySelector(".pc-origem")).toBeNull();
    const fonte = () => div.querySelector<HTMLSelectElement>("select#pc-texto-fonte")!;
    const padrao = () => fonte().closest(".pc-select-caixa")!.querySelector(".pc-padrao");
    expect(padrao()?.textContent).toBe("padrão");
    expect(Array.from(fonte().options).some((o) => o.textContent?.includes("· padrão"))).toBe(false);
    mudarSelect(fonte(), "Arial");
    expect(div.querySelector('.pc-linha[data-propriedade="fonte"] .pc-origem')?.textContent).toBe("Deste trabalho (Texto)");
    expect(padrao()).toBeNull();
    expect(Array.from(fonte().options).find((o) => o.value === "Times New Roman")?.textContent).toBe("Times New Roman · padrão");
  });

  it("o aviso de fora da norma aparece uma vez só: na linha, sem a faixa repetida embaixo", () => {
    abrir();
    mudarSelect(div.querySelector<HTMLSelectElement>("select#pc-texto-tamanho")!, "14 pt");
    expect(div.querySelector("#pc-texto-tamanho")!.closest(".pc-linha")!.querySelector(".pc-fora")?.textContent).toContain("sai da norma");
    expect(div.querySelector(".pc-aviso")).toBeNull();
  });

  it("“Voltar ao do modelo” grava o valor do modelo e o ponto some", () => {
    const { gravacoes } = abrir();
    mudarSelect(div.querySelector<HTMLSelectElement>("select#pc-texto-fonte")!, "Arial");
    const voltar = div.querySelector<HTMLButtonElement>('.pc-linha[data-propriedade="fonte"] .pc-voltar')!;
    act(() => voltar.click());
    expect(gravacoes.at(-1)).toEqual(["texto", [["fonte", "Times New Roman"]]]);
    expect(div.querySelector<HTMLSelectElement>("select#pc-texto-fonte")!.value).toBe("Times New Roman");
  });

  it("um valor que o modelo recusa mostra o erro junto da linha", () => {
    abrir({ erroAoMudar: "O modelo não aceita essa fonte." });
    mudarSelect(div.querySelector<HTMLSelectElement>("select#pc-texto-fonte")!, "Arial");
    expect(div.querySelector('[role="alert"]')?.textContent).toBe("O modelo não aceita essa fonte.");
    // A linha continua com o valor de antes.
    expect(div.querySelector<HTMLSelectElement>("select#pc-texto-fonte")!.value).toBe("Times New Roman");
  });

  it("escolher outro assunto na lista mostra as linhas dele, com o título", () => {
    abrir();
    act(() => aba("titulos").click());
    expect(aba("titulos").getAttribute("aria-selected")).toBe("true");
    expect(div.querySelector(".cfg-assunto-titulo")?.textContent).toBe("Títulos");
    expect(div.querySelectorAll('.pc-linha[data-propriedade="posição"]')).toHaveLength(5);
  });

  it("as setas andam pela lista de assuntos", () => {
    abrir({ assunto: "trabalho" });
    apertar("ArrowDown", aba("trabalho"));
    expect(aba("mais-usadas").getAttribute("aria-selected")).toBe("true");
    apertar("ArrowUp", aba("mais-usadas"));
    apertar("ArrowUp", aba("trabalho"));
    // Dá a volta: de Trabalho, para cima, vai ao último.
    expect(aba("dados").getAttribute("aria-selected")).toBe("true");
  });

  it("a busca procura em todos os assuntos e mostra o caminho; clicar nele abre o assunto", () => {
    abrir();
    digitar(div.querySelector<HTMLInputElement>(".cfg-busca")!, "xyzzy");
    expect(div.querySelector(".cfg-contagem")?.textContent).toMatch(/Nada encontrado/);
    digitar(div.querySelector<HTMLInputElement>(".cfg-busca")!, "tamanho");
    const caminhos = Array.from(div.querySelectorAll(".cfg-caminho")).map((b) => b.textContent);
    expect(caminhos).toEqual(expect.arrayContaining(["Página e texto › Texto", "Títulos › Nível 2", "Citações › Citação longa"]));
    // Cada resultado é a linha de verdade: dá para mudar ali.
    expect(div.querySelector('.pc-linha[data-propriedade="tamanho"]')).not.toBeNull();
    const nivel2 = Array.from(div.querySelectorAll<HTMLButtonElement>(".cfg-caminho")).find((b) => b.textContent === "Títulos › Nível 2")!;
    act(() => nivel2.click());
    expect(aba("titulos").getAttribute("aria-selected")).toBe("true");
    expect(div.querySelector<HTMLInputElement>(".cfg-busca")!.value).toBe("");
  });

  it("os resultados do mesmo lugar dividem um caminho só (as linhas do Nível 2)", () => {
    abrir();
    digitar(div.querySelector<HTMLInputElement>(".cfg-busca")!, "nivel 2");
    const caminhos = Array.from(div.querySelectorAll(".cfg-caminho")).map((b) => b.textContent);
    expect(caminhos).toEqual(["Títulos › Nível 2"]);
    // As quatro mais usadas e as outras do nível (o resto também se acha, mesmo com "Mostrar todas" fechado).
    expect(div.querySelectorAll(".pc-linha").length).toBeGreaterThan(4);
    expect(Array.from(div.querySelectorAll<HTMLElement>(".pc-linha")).map((l) => l.dataset.propriedade)).toEqual(expect.arrayContaining(["destaque", "posição", "tamanho", "página nova", "espaço antes"]));
  });

  it("Esc limpa a busca quando há texto nela; sem texto, fecha a janela", () => {
    const { aoFechar } = abrir({ focarNaBusca: true });
    const campo = div.querySelector<HTMLInputElement>(".cfg-busca")!;
    digitar(campo, "fonte");
    apertar("Escape", campo);
    expect(campo.value).toBe("");
    expect(aoFechar).not.toHaveBeenCalled();
    apertar("Escape", campo);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("o menu suspenso (a 1000 px) tem os mesmos assuntos e troca de assunto", () => {
    abrir();
    const menu = div.querySelector<HTMLSelectElement>("select.cfg-menu")!;
    expect(Array.from(menu.options).map((o) => o.value)).toEqual(ASSUNTOS.map((a) => a.id));
    mudarSelect(menu, "notas");
    expect(aba("notas").getAttribute("aria-selected")).toBe("true");
  });

  it("Fora da norma: o número aparece ao lado do assunto quando há o que mostrar", () => {
    const lerForaDaNorma = () => ({
      fora: { escolhas: [{ elemento: "texto", propriedade: "fonte", valor: "Arial", norma: "ABNT", pedido: "Times New Roman", origem: "NBR" }], blocos: [] },
      documento: { blocos: [], abertura: aberturaVazia(), dados: dadosVazios(), referencias: [], imagens: [] },
    });
    const base = abnt;
    act(() =>
      raiz.render(
        createElement(Configuracoes, {
          assunto: "mais-usadas",
          aoTrocarAssunto: () => {},
          dados: dadosVazios(),
          abertura: aberturaVazia(),
          nomeDaNorma: "ABNT",
          modelo: base,
          lerModelo: () => base,
          modelos: [],
          escolhas: [],
          aoMudarDados: () => {},
          aoMudarAbertura: () => {},
          aoTrocarNorma: () => {},
          aoEscolher: () => {},
          aoMudarTodos: () => ({ ok: true as const, avisos: [] }),
          lerForaDaNorma: lerForaDaNorma as never,
          aoIrAoBloco: () => {},
          aoFechar: () => {},
        }),
      ),
    );
    expect(aba("fora-da-norma").querySelector(".cfg-numero")?.textContent).toBe("1");
    expect(div.querySelector<HTMLOptionElement>('select.cfg-menu option[value="fora-da-norma"]')?.textContent).toBe("Fora da norma (1)");
  });
});

describe("a janela aberta: “Mostrar todas” e as folhas da Abertura (17d-2)", () => {
  const botaoTodas = () => div.querySelector<HTMLButtonElement>(".cfg-mostrar-todas");
  const propriedades = () => Array.from(div.querySelectorAll<HTMLElement>(".pc-linha")).map((l) => l.dataset.propriedade);

  it("Mais usadas não tem “Mostrar todas”; cada assunto tem, no fim, com o número de linhas", () => {
    abrir();
    expect(botaoTodas()).toBeNull();
    act(() => aba("notas").click());
    const n = contarLinhas(linhasDoResto(abnt, abnt, ligadasNoTrabalho([])).resto.notas);
    expect(botaoTodas()?.textContent).toBe(`Mostrar todas (${n})`);
    expect(botaoTodas()?.getAttribute("aria-expanded")).toBe("false");
    expect(propriedades()).toEqual(["lugar das notas", "numeração das notas"]);
  });

  it("abre o resto ali mesmo, com o nome de cada elemento como título pequeno, e fecha de novo", () => {
    abrir({ assunto: "notas" });
    act(() => botaoTodas()!.click());
    expect(botaoTodas()?.textContent).toBe("Mostrar só as mais usadas");
    expect(botaoTodas()?.getAttribute("aria-expanded")).toBe("true");
    expect(propriedades()).toEqual(expect.arrayContaining(["lugar das notas", "numeração das notas", "tamanho", "entrelinha"]));
    expect(Array.from(div.querySelectorAll(".cfg-resto-linhas .pc-secao-nome")).map((h) => h.textContent)).toEqual(["Nota de rodapé"]);
    act(() => botaoTodas()!.click());
    expect(propriedades()).toEqual(["lugar das notas", "numeração das notas"]);
  });

  it("o resto grava como as outras linhas: “Todos os iguais”, no elemento dela, nunca “só este”", () => {
    const { gravacoes } = abrir({ assunto: "pagina-e-texto" });
    act(() => botaoTodas()!.click());
    const hifen = div.querySelector<HTMLButtonElement>('.pc-linha[data-propriedade="hifenização"] [role="switch"]')!;
    act(() => hifen.click());
    expect(gravacoes).toEqual([["texto", [["hifenização", "sim"]]]]);
    expect(aba("pagina-e-texto").querySelector(".cfg-ponto")).not.toBeNull();
  });

  it("Citações: o resto traz as Escolhas do autor de expressão e a Citação longa", () => {
    abrir({ assunto: "citacoes" });
    const antes = div.querySelectorAll("fieldset.escolha").length;
    act(() => botaoTodas()!.click());
    expect(div.querySelectorAll("fieldset.escolha").length).toBeGreaterThan(antes);
    expect(Array.from(div.querySelectorAll(".cfg-resto-linhas .pc-secao-nome")).map((h) => h.textContent)).toEqual(["Escolhas do autor", "Citação longa"]);
  });

  it("o caminho de um resultado do resto abre o assunto já com “Mostrar todas” aberto", () => {
    abrir();
    digitar(div.querySelector<HTMLInputElement>(".cfg-busca")!, "hifenizacao");
    act(() => div.querySelector<HTMLButtonElement>(".cfg-caminho")!.click());
    expect(aba("pagina-e-texto").getAttribute("aria-selected")).toBe("true");
    expect(botaoTodas()?.getAttribute("aria-expanded")).toBe("true");
    expect(propriedades()).toContain("hifenização");
  });

  it("a Abertura mostra, recuadas embaixo dela, as folhas ligadas; as desligadas não aparecem", () => {
    abrir({ blocos: capaEResumos });
    // Fora da Abertura, a lista é a de sempre.
    expect(div.querySelector(".cfg-folha")).toBeNull();
    act(() => aba("abertura").click());
    const folhas = Array.from(div.querySelectorAll(".cfg-folha")).map((b) => b.textContent);
    expect(folhas).toEqual(["Capa", "Resumo", "Sumário"]);
    // Elas ficam logo embaixo da Abertura.
    const ordem = Array.from(div.querySelectorAll('[role="tablist"] [role="tab"]')).map((b) => b.id);
    expect(ordem.slice(ordem.indexOf("cfg-aba-abertura"), ordem.indexOf("cfg-aba-abertura") + 4)).toEqual(["cfg-aba-abertura", "cfg-aba-folha:abertura.capa", "cfg-aba-folha:abertura.resumo", "cfg-aba-folha:abertura.sumario"]);
    expect(aba("abertura").getAttribute("aria-expanded")).toBe("true");
    // Outro assunto: as folhas se recolhem.
    act(() => aba("titulos").click());
    expect(div.querySelector(".cfg-folha")).toBeNull();
  });

  it("clicar numa folha abre as escolhas dela; “Editar na Abertura” leva ao bloco dela", () => {
    const aoEditarNaAbertura = vi.fn();
    abrir({ blocos: capaEResumos, assunto: "abertura", aoEditarNaAbertura });
    act(() => aba("folha:abertura.sumario").click());
    expect(aba("folha:abertura.sumario").getAttribute("aria-selected")).toBe("true");
    expect(div.querySelector(".cfg-assunto-titulo")?.textContent).toBe("Sumário");
    expect(propriedades()[0]).toBe("níveis");
    expect(propriedades().length).toBeGreaterThan(5);
    expect(botaoTodas()).toBeNull();
    act(() => Array.from(div.querySelectorAll<HTMLButtonElement>(".cfg-assunto-cabeca .btn")).find((b) => b.textContent === "Editar na Abertura")!.click());
    expect(aoEditarNaAbertura).toHaveBeenCalledWith(3);
  });

  it("a página da Abertura traz “Editar na Abertura” (no primeiro bloco) e, em “Mostrar todas”, o resto das folhas ligadas", () => {
    const aoEditarNaAbertura = vi.fn();
    abrir({ blocos: capaEResumos, assunto: "abertura", aoEditarNaAbertura, tiposNoTexto: ["glossario"] });
    act(() => div.querySelector<HTMLButtonElement>(".cfg-abertura .btn")!.click());
    expect(aoEditarNaAbertura).toHaveBeenCalledWith();
    act(() => botaoTodas()!.click());
    expect(Array.from(div.querySelectorAll(".cfg-resto-linhas .pc-secao-nome")).map((h) => h.textContent)).toEqual(expect.arrayContaining(["Capa", "Resumo", "Palavras-chave", "Sumário", "Glossário"]));
  });

  it("a folha com linha diferente do modelo leva o ponto, e a Abertura também", () => {
    abrir({ blocos: capaEResumos, assunto: "folha:abertura.sumario" });
    expect(aba("folha:abertura.sumario").querySelector(".cfg-ponto")).toBeNull();
    const campo = div.querySelector<HTMLInputElement>('.pc-linha[data-propriedade="níveis"] input.pc-campo')!;
    act(() => campo.focus());
    digitar(campo, "2");
    act(() => campo.blur());
    expect(aba("folha:abertura.sumario").querySelector(".cfg-ponto")).not.toBeNull();
    expect(aba("abertura").querySelector(".cfg-ponto")).not.toBeNull();
    expect(aba("folha:abertura.capa").querySelector(".cfg-ponto")).toBeNull();
  });

  it("uma folha que já não está ligada volta para a Abertura", () => {
    abrir({ assunto: "folha:abertura.errata", blocos: capaEResumos });
    expect(div.querySelector('[role="tabpanel"]')?.getAttribute("aria-label")).toBe("Abertura");
  });

  it("as setas andam também pelas folhas, e o menu suspenso (1000 px) as traz recuadas", () => {
    abrir({ blocos: capaEResumos, assunto: "abertura" });
    apertar("ArrowDown", aba("abertura"));
    expect(aba("folha:abertura.capa").getAttribute("aria-selected")).toBe("true");
    const opcoes = Array.from(div.querySelectorAll<HTMLOptionElement>(".cfg-menu option")).map((o) => o.textContent);
    expect(opcoes).toEqual(expect.arrayContaining(["\u00A0\u00A0\u00A0Capa", "\u00A0\u00A0\u00A0Sumário"]));
  });
});
