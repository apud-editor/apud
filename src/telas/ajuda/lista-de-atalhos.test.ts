// A lista da janela "Atalhos do teclado" (R8f, linha 71) vem do código. Este teste procura no código os atalhos que
// existem (as constantes de src/telas/atalhos.ts, os tipos do bloco, a lista de inserir, os itens de menu e as teclas
// dos editores) e avisa quando um deles não está na lista. Atalho novo: ponha-o em lista-de-atalhos.ts.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as atalhos from "../atalhos";
import { ATALHO_DO_TIPO } from "../../editor/atalhos-do-tipo";
import { ATALHO_DA_ESTRUTURA } from "../../editor/estrutura-recolhida";
import { ITENS_DE_INSERIR } from "../../editor/lista-de-inserir";
import { buscarAtalhos, GRUPOS_DE_ATALHOS, teclasNaTela } from "./lista-de-atalhos";

/** As teclas escritas de um jeito só: "Shift-Mod-z" e "Ctrl+Shift+Z" viram "Ctrl+Shift+Z"; "Alt-ArrowUp" vira "Alt+↑". */
function normal(teclas: string): string {
  const partes = teclas.length > 1 && teclas.includes("-") && !teclas.includes("+") ? teclas.split("-") : teclas.split(/\+(?=.)/);
  const mods = new Set<string>();
  let tecla = "";
  for (const p of partes) {
    if (p === "Mod" || p === "Ctrl") mods.add("Ctrl");
    else if (p === "Alt" || p === "Shift") mods.add(p);
    else tecla = p;
  }
  const nomes: Record<string, string> = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Escape: "Esc" };
  tecla = nomes[tecla] ?? (tecla.length === 1 ? tecla.toUpperCase() : tecla);
  return [...["Ctrl", "Alt", "Shift"].filter((m) => mods.has(m)), tecla].join("+");
}

/** Os arquivos do código (sem os testes e sem a galeria das peças, que só mostra exemplos). */
function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return nome === "galeria" ? [] : arquivos(caminho);
    return /\.tsx?$/.test(nome) && !/\.test\.tsx?$/.test(nome) && !nome.includes("no-teste") ? [caminho] : [];
  });
}

/** As teclas que só andam, confirmam ou apagam, sozinhas ou com o Ctrl (a palavra): todo mundo conhece, e a lista não as repete. */
const BASICAS = new Set(["Enter", "Esc", "Tab", "Backspace", "Space", "Ctrl+Backspace", "Ctrl+Delete"]);

/** Os atalhos que o código tem, de onde cada um veio. */
function atalhosDoCodigo(): Map<string, string> {
  const achados = new Map<string, string>();
  const por = (teclas: string, deOnde: string) => {
    const n = normal(teclas);
    if (!BASICAS.has(n) && !achados.has(n)) achados.set(n, deOnde);
  };
  // As constantes de src/telas/atalhos.ts: { codigo, texto }, os grupos dos painéis e do colar.
  const textos = (v: unknown, nome: string): void => {
    if (typeof v === "string") return void (/^(Ctrl|Alt|Shift|F\d)/.test(v) && por(v, nome));
    if (v && typeof v === "object") for (const [k, w] of Object.entries(v)) if (k !== "codigo") textos(w, `${nome}.${k}`);
  };
  for (const [nome, v] of Object.entries(atalhos)) if (/^ATALHO/.test(nome)) textos(v, `atalhos.ts ${nome}`);
  for (const [tipo, t] of Object.entries(ATALHO_DO_TIPO)) por(t, `ATALHO_DO_TIPO.${tipo}`);
  por(ATALHO_DA_ESTRUTURA.texto, "ATALHO_DA_ESTRUTURA");
  for (const i of ITENS_DE_INSERIR) if (i.atalho) por(i.atalho, `lista de inserir: ${i.id}`);
  for (const arquivo of arquivos("src")) {
    const texto = readFileSync(arquivo, "utf8");
    // Os itens de menu e os botões que dizem a tecla.
    for (const m of texto.matchAll(/(?:atalho: |aria-keyshortcuts=)"([^"]+)"/g)) if (/^(Ctrl|Alt|Shift|F\d|Delete)/.test(m[1])) por(m[1], arquivo);
    // As teclas dos editores (o TipTap: "Mod-z", "Alt-ArrowUp"); os apelidos de outros teclados ("Mod-я") ficam de fora.
    if (/addKeyboardShortcuts/.test(texto))
      for (const m of texto.matchAll(/"((?:(?:Mod|Alt|Shift|Ctrl)-)+[A-Za-z0-9.,]+)"/g)) por(m[1], arquivo);
    // As teclas de função ouvidas à mão (o F6 da moldura, o Shift+F10 do menu ⋯).
    for (const m of texto.matchAll(/\.key === "(F\d{1,2})"( && \w+\.shiftKey)?/g)) por(m[2] ? `Shift+${m[1]}` : m[1], arquivo);
  }
  return achados;
}

describe("a lista de atalhos (R8f, linha 71)", () => {
  const naLista = new Set(GRUPOS_DE_ATALHOS.flatMap((g) => g.atalhos.flatMap((a) => a.teclas.map(normal))));

  it("tem todo atalho que existe no código", () => {
    const faltam = [...atalhosDoCodigo()].filter(([t]) => !naLista.has(t)).map(([t, deOnde]) => `${t} (${deOnde})`);
    expect(faltam, "Atalho no código que a janela “Atalhos do teclado” não mostra: ponha-o em lista-de-atalhos.ts").toEqual([]);
  });

  it("o teste acha os atalhos de verdade (e não passa por não achar nada)", () => {
    const achados = atalhosDoCodigo();
    for (const t of ["Ctrl+Z", "Ctrl+Shift+Z", "Alt+↑", "Alt+Enter", "Ctrl+Shift+Enter", "Alt+N", "Alt+T", "Ctrl+S", "Ctrl+N", "F1", "F6", "F2", "Ctrl+Shift+3", "Ctrl+O", "Ctrl+P", "F3", "Alt+,"]) expect(achados.has(t), t).toBe(true);
  });

  it("tem os de agora da etapa 8 (Alt+N, Alt+T, Ctrl+S) e os cinco grupos, na ordem", () => {
    expect(GRUPOS_DE_ATALHOS.map((g) => g.nome)).toEqual(["Escrever", "Inserir", "Citar", "Ver", "O programa"]);
    for (const t of ["Alt+N", "Alt+T", "Ctrl+S", "Ctrl+N", "F1"]) expect(naLista.has(t), t).toBe(true);
  });

  it("R24: o Parágrafo mostra as duas teclas, e os dois atalhos do bloco ficam um ao lado do outro, para não se confundirem", () => {
    const escrever = GRUPOS_DE_ATALHOS[0].atalhos;
    expect(escrever.find((a) => a.acao === "Parágrafo")!.teclas).toEqual(["Ctrl+Shift+P", "Ctrl+Shift+N"]);
    const i = escrever.findIndex((a) => a.teclas.includes("Alt+F"));
    expect(escrever[i + 1].teclas).toEqual(["Alt+O"]);
  });

  it("nenhuma tecla aparece em dois atalhos", () => {
    const todas = GRUPOS_DE_ATALHOS.flatMap((g) => g.atalhos.flatMap((a) => a.teclas.map(normal)));
    expect(todas.filter((t, i) => todas.indexOf(t) !== i)).toEqual([]);
  });

  it("a busca acha pelo que faz, pela tecla e pelas palavras a mais, sem acento", () => {
    const acoes = (c: string) => buscarAtalhos(c).flatMap((g) => g.atalhos.map((a) => a.acao));
    expect(acoes("nota")).toContain("Nota de rodapé");
    expect(acoes("alt+n")).toContain("Nota de rodapé");
    expect(acoes("indice")).toContain("Marcar no índice");
    expect(acoes("destaque")).toEqual(["Negrito, itálico e sublinhado"]);
    expect(acoes("titulo 1")).toContain("Título 1 a 5");
    expect(acoes("zzz")).toEqual([]);
    expect(buscarAtalhos("  ")).toHaveLength(GRUPOS_DE_ATALHOS.length);
  });

  it("as teclas se mostram juntas com “e”, ou como o atalho pede", () => {
    expect(teclasNaTela({ acao: "x", teclas: ["Ctrl+F", "Ctrl+H"] })).toBe("Ctrl+F e Ctrl+H");
    expect(teclasNaTela({ acao: "x", teclas: ["Ctrl+Shift+1"], comoSeMostra: "Ctrl+Shift+1 a 5" })).toBe("Ctrl+Shift+1 a 5");
  });
});

describe("a Lixeira de que se fala é a do Windows (R9d, W28)", () => {
  it("o Delete das listas diz para onde o trabalho vai", () => {
    const [grupo] = buscarAtalhos("lixeira");
    expect(grupo.atalhos.map((a) => a.acao)).toContain("Apagar o que está escolhido (nas listas; o trabalho vai para a Lixeira do Windows)");
  });
});
