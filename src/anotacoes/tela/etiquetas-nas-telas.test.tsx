// @vitest-environment jsdom
// As etiquetas nas telas (R15g): o que se põe na Biblioteca aparece na página, e o contrário; o menu (criar, pôr, tirar,
// renomear, apagar e desfazer); o filtro das duas telas e a linha "obras sem anotações".

import { act } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { resumoDoTrabalho } from "../../arquivos/lista-dos-trabalhos";
import { escreverArquivo, lerArquivo } from "../../arquivos/formato";
import { escreverBiblioteca } from "../../biblioteca/arquivo";
import { criarLojaDaBiblioteca } from "../../biblioteca/guardada";
import { LugarDosAvisos, limparOsAvisos } from "../../pecas/Aviso";
import { montagem } from "../../pecas/montar-no-teste";
import { TelaBiblioteca } from "../../telas/obras/TelaBiblioteca";
import { arquivoDaPagina, escreverPagina } from "../arquivo";
import { disco } from "../editor/para-testes";
import type { LojaDasAnotacoes } from "../guardada";
import { etiquetar } from "../etiquetas";
import { exemploDeProva, type Exemplo } from "./exemplo-de-prova";
import { esquecerAUltimaPagina, TelaAnotacoes } from "./TelaAnotacoes";
import type { Fontes } from "./dados";

const m = montagem();
const medidas = { rolar: Element.prototype.scrollIntoView, caixas: Range.prototype.getClientRects, caixa: Range.prototype.getBoundingClientRect };
beforeAll(() => {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
  return () => {
    Range.prototype.getClientRects = medidas.caixas;
    Range.prototype.getBoundingClientRect = medidas.caixa;
  };
});
beforeEach(() => {
  localStorage.clear();
  esquecerAUltimaPagina();
});
afterEach(() => {
  limparOsAvisos();
  vi.restoreAllMocks();
});

const calma = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));
const todos = <T extends Element = HTMLElement>(s: string) => Array.from(document.body.querySelectorAll<T>(s));
const rotulado = (nome: string) => document.body.querySelector<HTMLButtonElement>(`button[aria-label="${nome}"]`)!;
const botao = (texto: string) => todos<HTMLButtonElement>("button").find((b) => b.textContent?.trim() === texto)!;
const linhasDoMenu = () => todos('[role^="menuitem"], [role="option"]');
const linhaDoMenu = (texto: string | RegExp) => linhasDoMenu().find((l) => (typeof texto === "string" ? l.textContent === texto : texto.test(l.textContent ?? "")))!;
const escolher = async (texto: string | RegExp) => {
  if (!linhaDoMenu(texto)) throw new Error(`não há “${texto}” em: ${linhasDoMenu().map((x) => x.textContent).join(" | ")}`);
  await m.clicar(linhaDoMenu(texto));
  await calma();
};
const escrever = (el: HTMLInputElement, texto: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, texto);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
const chips = (onde: string) => todos(`${onde} .et-linha .ap-etiqueta`).map((e) => e.textContent);

async function montar(etiquetadas: Array<[string, string[]]> = []) {
  const e: Exemplo = exemploDeProva();
  const d = disco();
  for (const p of e.paginas) d.arquivos.set(arquivoDaPagina(p.codigo), escreverPagina(p));
  const loja: LojaDasAnotacoes = await d.abrir();
  for (const [nome, obras] of etiquetadas) loja.mudarEtiquetas((x) => etiquetar(x, obras.map((o) => e.obra(o).codigo), nome));
  let daBiblioteca = escreverBiblioteca(e.biblioteca);
  const biblioteca = criarLojaDaBiblioteca({ ler: async () => daBiblioteca, salvar: async (t) => void (daBiblioteca = t), guardarEstragada: async () => "copia" } as Parameters<typeof criarLojaDaBiblioteca>[0]);
  const textos = new Map(Object.values(e.trabalhos).map((t) => [t.arquivo, escreverArquivo(t.trabalho)]));
  const lerTrabalhos = async (): Promise<LinhaDoPainel[]> => [...textos].map(([arquivo, t], i) => ({ arquivo, modificado: 100 - i, trabalho: resumoDoTrabalho((lerArquivo(t) as unknown as { trabalho: never }).trabalho ?? (lerArquivo(t) as never)) }));
  const fontes: Fontes = { loja, biblioteca, lerTrabalhos };
  const aoVerAEtiqueta = vi.fn();
  const anotacoes = async () => {
    m.desmontar();
    await m.desenhar(
      <>
        <TelaAnotacoes fontes={fontes} aoAbrirTrabalho={() => {}} aoVerNaBiblioteca={() => {}} aoVerAEtiqueta={aoVerAEtiqueta} />
        <LugarDosAvisos />
      </>,
    );
    await calma();
  };
  const tela = async (extra: Partial<React.ComponentProps<typeof TelaBiblioteca>> = {}) => {
    m.desmontar();
    await m.desenhar(
      <>
        <TelaBiblioteca loja={biblioteca} anotacoes={loja} lerTrabalhos={async () => []} aoAbrirTrabalho={() => {}} {...extra} />
        <LugarDosAvisos />
      </>,
    );
    await calma();
  };
  const titulos = () => todos(".ob-titulo-texto").map((t) => t.textContent);
  const abrirObra = async (parte: string) => {
    await m.clicar(todos(".ob-item").find((i) => i.textContent!.includes(parte))!);
    await calma();
  };
  return { e, loja, anotacoes, tela, titulos, abrirObra, aoVerAEtiqueta };
}

describe("as etiquetas (R15g)", () => {
  it("sem nenhuma, o menu sugere três; a etiqueta posta na Biblioteca aparece na página da obra, e sai dos dois lados", async () => {
    const t = await montar();
    await t.tela();
    await t.abrirObra("Quem passa e quem fica");
    await m.clicar(botao("Etiqueta"));
    expect(linhasDoMenu().map((l) => l.textContent)).toEqual(["para ler", "lendo", "lida"]);
    await escolher("para ler");
    // O menu continua aberto, com o ✓.
    expect(linhaDoMenu("para ler").getAttribute("aria-checked")).toBe("true");
    expect(chips(".ob-painel")).toEqual(["para ler"]);

    await t.anotacoes();
    await m.clicar(todos(".an-item").find((i) => i.querySelector("b")!.textContent === "Nunes")!);
    expect(chips(".an-dados")).toEqual(["para ler"]);
    await m.clicar(botao("Etiqueta"));
    await escolher("para ler");
    expect(chips(".an-dados")).toEqual([]);
    await t.tela();
    expect(todos(".ob-col-etiquetas .ap-etiqueta")).toHaveLength(0);
  });

  it("um nome novo vira “Criar”, o Enter cria e põe", async () => {
    const t = await montar([["método", ["ieu"]]]);
    await t.tela();
    await t.abrirObra("A rua e a casa");
    await m.clicar(botao("Etiqueta"));
    const busca = document.querySelector<HTMLInputElement>('.ap-menu input')!;
    await escrever(busca, "direito à cidade");
    expect(linhaDoMenu("Criar “direito à cidade”")).toBeTruthy();
    await m.tecla(busca, "Enter");
    await calma();
    expect(chips(".ob-painel")).toEqual(["direito à cidade"]);
    expect(busca.value).toBe("");
  });

  it("F2 renomeia; Delete apaga, diz de quantas obras saiu, e o “Desfazer” devolve a mesma etiqueta", async () => {
    const t = await montar([["método", ["ieu", "castro"]]]);
    await t.tela();
    await t.abrirObra("A rua e a casa");
    await m.clicar(botao("Etiqueta"));
    await m.tecla(linhaDoMenu("método"), "F2");
    const campo = document.querySelector<HTMLInputElement>(".ap-menu__renomear input")!;
    await escrever(campo, "métodos");
    await m.tecla(campo, "Enter");
    await calma();
    expect(chips(".ob-painel")).toEqual(["métodos"]);
    const antes = t.loja.etiquetas();
    await m.tecla(linhaDoMenu("métodos"), "Delete");
    await calma();
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("“métodos” saiu de 2 obras.");
    expect(chips(".ob-painel")).toEqual([]);
    await m.clicar(botao("Desfazer"));
    await calma();
    expect(chips(".ob-painel")).toEqual(["métodos"]);
    const depois = t.loja.etiquetas();
    expect(depois?.tipo === "pronta" && depois.etiquetas).toEqual(antes?.tipo === "pronta" && antes.etiquetas);
  });

  it("no “Selecionar”, o traço marca a que só algumas têm; um clique põe em todas, e o “Desfazer” volta só isso", async () => {
    const t = await montar([["para ler", ["castro"]]]);
    await t.tela();
    await m.clicar(rotulado("Mais opções da Biblioteca"));
    await escolher("Selecionar");
    await t.abrirObra("A rua e a casa");
    await t.abrirObra("Escutar a cidade");
    await t.abrirObra("Mapas de sombra");
    await m.clicar(botao("Etiquetas"));
    expect(linhaDoMenu("para ler").getAttribute("aria-checked")).toBe("mixed");
    await escolher("para ler");
    expect(linhaDoMenu("para ler").getAttribute("aria-checked")).toBe("true");
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("“para ler” entrou em 2 obras.");
    await m.clicar(botao("Desfazer"));
    await calma();
    const estado = t.loja.etiquetas();
    expect(estado?.tipo === "pronta" && Object.keys(estado.etiquetas.obras)).toEqual([t.e.obra("castro").codigo]);
  });

  it("a Biblioteca filtra e busca pela etiqueta, e vem filtrada quando se chega das Anotações", async () => {
    const t = await montar([["para ler", ["castro", "vieira"]]]);
    await t.tela();
    await m.clicar(rotulado("Filtrar"));
    await escolher(/^para ler/);
    expect(t.titulos()).toEqual(["A rua e a casa", "Mapas de sombra"]);
    await m.clicar(document.querySelector(".ob-filtro")!);
    await escrever(document.querySelector<HTMLInputElement>('input[aria-label="Buscar obra ou DOI"]')!, "para ler");
    expect(t.titulos()).toEqual(["A rua e a casa", "Mapas de sombra"]);
    const estado = t.loja.etiquetas();
    await t.tela({ etiquetaPedida: estado?.tipo === "pronta" ? estado.etiquetas.lista[0].codigo : "" });
    expect(document.querySelector(".ob-filtro")?.textContent).toBe("para ler");
    expect(t.titulos()).toHaveLength(2);
  });

  it("nas Anotações, o filtro da etiqueta mostra as páginas dela e conta as obras sem anotações", async () => {
    // Vieira e Teles não têm página no exemplo.
    const t = await montar([["para ler", ["castro", "vieira", "teles"]]]);
    await t.anotacoes();
    await m.clicar(rotulado("Filtrar"));
    await escolher(/^para ler/);
    expect(todos(".an-item b").map((b) => b.textContent)).toEqual(["Castro"]);
    await m.clicar(botao("2 obras sem anotações"));
    const estado = t.loja.etiquetas();
    expect(t.aoVerAEtiqueta).toHaveBeenCalledWith(estado?.tipo === "pronta" && estado.etiquetas.lista[0].codigo);
  });

  it("sem nenhuma página e nenhuma obra por anotar, diz que não há página com a etiqueta; só sem página, mostra a linha", async () => {
    const t = await montar([["lendo", ["vieira"]]]);
    await t.anotacoes();
    await m.clicar(rotulado("Filtrar"));
    await escolher(/^lendo/);
    expect(botao("1 obra sem anotações")).toBeTruthy();
    expect(document.querySelector(".an-lista__nada")).toBeNull();
  });
});
