// @vitest-environment jsdom
// 17d-1: a janela "Configurações do trabalho": os assuntos, as linhas comuns, o ponto, a busca e o que ela grava.

import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarModelo, carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios } from "../documento/modelo";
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
  entradasDaBusca,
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
function abrir(opcoes: { assunto?: AssuntoDasConfiguracoes; focarNaBusca?: boolean; norma?: "abnt" | "apa"; aoFechar?: () => void; erroAoMudar?: string } = {}) {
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
      abertura: aberturaVazia(),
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

const aba = (id: string) => div.querySelector<HTMLButtonElement>(`#cfg-aba-${id}`)!;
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
    digitar(div.querySelector<HTMLInputElement>(".cfg-busca")!, "espaco");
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
    expect(div.querySelectorAll(".pc-linha")).toHaveLength(4);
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
