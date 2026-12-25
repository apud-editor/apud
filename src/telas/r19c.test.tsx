// @vitest-environment jsdom
// R19c: o alto da coluna Referências em duas linhas, e a dica do bloco vazio dentro do bloco.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { NOME_DA_ORDEM_DA_GAVETA, NOME_NO_BOTAO_DA_ORDEM } from "../referencias/lista";
import { montagem } from "../pecas/montar-no-teste";
import Gaveta from "./Gaveta";

const livro = (id: string, sobrenome: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo: `Obra de ${sobrenome}`, data: { ano: 2019 } }) as Referencia;
const nada = () => {};

describe("o alto da coluna Referências (R19c)", () => {
  const m = montagem();
  const gaveta = (citar: boolean) => (
    <Gaveta referencias={[livro("a", "Silva"), livro("b", "Souza")]} escolhas={[]} nomeDaNorma="ABNT" lerBlocos={() => []} mudancas={new EventTarget()} aoSalvar={nada} aoApagar={nada} aoAbrirEscolhas={nada} aoFechar={nada} {...(citar ? { aoCitar: nada } : {})} />
  );
  const selecionar = () => document.querySelector<HTMLButtonElement>('button[aria-label="Selecionar obras"]');

  it("o Selecionar (só o ícone, com nome e dica) fica ao lado da busca, e a ordem na linha de “Nova obra”", async () => {
    await m.desenhar(gaveta(true));
    const botao = selecionar()!;
    expect(botao.closest(".doi-linha--junto")).not.toBeNull();
    expect(botao.dataset.dica).toBe("Selecionar");
    expect(botao.textContent).toBe("");
    expect(document.querySelector('.ob-g-acoes [aria-label="Ordem das obras"], .ob-g-acoes .ob-g-ordem button')).not.toBeNull();
    expect(botao.getAttribute("aria-pressed")).toBe("false");
    await m.clicar(botao);
    expect(selecionar()!.getAttribute("aria-pressed")).toBe("true");
    expect(document.querySelectorAll('[role="checkbox"]')).toHaveLength(2);
    await m.clicar(selecionar()!);
    expect(document.querySelectorAll('[role="checkbox"]')).toHaveLength(0);
  });

  // Achado da revisão: o modo não pode sobreviver à lista (antes morria com ela), senão a obra salva não reabre.
  it("abrir o formulário encerra o Selecionar", async () => {
    await m.desenhar(gaveta(true));
    await m.clicar(selecionar()!);
    await m.clicar(document.querySelector<HTMLElement>("[data-nova-obra]")!);
    await m.clicar(Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Cancelar")!);
    expect(selecionar()!.getAttribute("aria-pressed")).toBe("false");
    expect(document.querySelectorAll('[role="checkbox"]')).toHaveLength(0);
  });

  it("sem “Citar” (o documento de exemplo), não há Selecionar", async () => {
    await m.desenhar(gaveta(false));
    expect(selecionar()).toBeNull();
  });
});

// O jsdom não mede alturas: aqui, as três regras sem as quais a dica quebrada em duas linhas passa por cima do bloco de baixo
// (conferido num Chrome a 1000 px).
describe("a dica do bloco vazio (R19c)", () => {
  it("conta na altura do bloco, e não ocupa largura (o cursor continua no começo)", () => {
    const css = readFileSync("src/estilo/texto-do-editor.css", "utf8");
    const regra = /\.texto \.is-empty::before \{([^}]*)\}/.exec(css)![1];
    expect(regra).not.toMatch(/(^|\s)height:\s*0/);
    expect(regra).toMatch(/margin-right:\s*-100%/);
    expect(css).toMatch(/\.texto \.is-empty \{\s*display: flow-root;/);
  });
});

// A 1000 px a fileira de "Nova obra" quebrava em duas com a ordem de nome comprido (achado no Chrome).
describe("o botão da ordem (R19c)", () => {
  it("diz o nome curto, e o menu o inteiro", () => {
    expect(Object.values(NOME_NO_BOTAO_DA_ORDEM).every((n) => n.length <= NOME_DA_ORDEM_DA_GAVETA.autor.length)).toBe(true);
    expect(NOME_DA_ORDEM_DA_GAVETA.cadastro).toBe("Cadastro (últimas)");
  });
});

// Na coluna sobrava o lugar de duas barras de rolagem à direita: o da coluna, vazio, e o da lista, longe da borda.
describe("a barra de rolagem da coluna Referências (R19c)", () => {
  const css = readFileSync("src/estilo/obras.css", "utf8");
  const regra = (seletor: string) => css.slice(css.indexOf(`\n${seletor} {`)).split("}")[0];
  it("só a lista reserva o lugar da barra, e ela fica na borda", () => {
    expect(regra(".md-gaveta .gaveta.gaveta-referencias[data-lista]")).toMatch(/scrollbar-gutter:\s*auto/);
    const lista = regra(".gaveta-referencias[data-lista] :is(.obras-da-gaveta__rolagem, .bib-gaveta__rolagem, .ob-g-rolagem)");
    expect(lista).toMatch(/margin:\s*0 calc\(var\(--esp-24\) \* -1\) 0 calc\(var\(--esp-4\) \* -1\);/);
    expect(lista).toMatch(/padding:\s*0 var\(--esp-12\) var\(--esp-24\) var\(--esp-4\);/);
  });
  it("no formulário, o conteúdo fica a 24 px das duas bordas", () => {
    expect(regra(".md-gaveta .gaveta.gaveta-referencias:not([data-lista])")).toMatch(/padding-right:\s*var\(--esp-12\)/);
  });
});
