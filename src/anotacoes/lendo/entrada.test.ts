// @vitest-environment jsdom
// A segunda janela do programa (R15e) tem uma entrada própria e leve. Se ela trouxesse o programa inteiro, abriria a Biblioteca e as
// anotações outra vez (duas janelas gravando apagam uma o que a outra salvou), vigiaria o fechar e ouviria o duplo clique num .apud.

import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { acompanharAOutraJanela, aplicarAparenciaInicial } from "../../tema/entre-janelas";
import { CHAVE_DO_MOVIMENTO } from "../../tema/movimento";
import { CHAVE_DO_TEMA } from "../../tema/tema";

const raiz = resolve(import.meta.dirname, "../..");
const arquivo = (de: string, para: string) => [para, `${para}.ts`, `${para}.tsx`, `${para}/index.ts`, `${para}/index.tsx`].map((x) => resolve(dirname(de), x)).find((x) => existsSync(x) && statSync(x).isFile());

/** Todos os arquivos que uma entrada carrega (sem os `import type`, que não existem no programa montado). */
function carrega(entrada: string): string[] {
  const vistos = new Set<string>();
  const ir = (nome: string) => {
    if (vistos.has(nome) || !/\.tsx?$/.test(nome)) return;
    vistos.add(nome);
    const texto = readFileSync(nome, "utf8");
    for (const [tudo, , de, solto] of texto.matchAll(/(?:^|\n)(?:import|export)\s+([^;"]*?)from\s+"(\.[^"]+)"|import\(\s*"(\.[^"]+)"\s*\)/g)) {
      if (/^\s*(import|export) type/.test(tudo)) continue;
      const achado = arquivo(nome, de ?? solto);
      if (achado) ir(achado);
    }
  };
  ir(resolve(raiz, entrada));
  return [...vistos].map((x) => relative(raiz, x).replaceAll("\\", "/"));
}

const PROIBIDOS = /^(App|main)\.tsx$|^anotacoes\/(guardada|mudancas|arquivo)\.ts$|^anotacoes\/lendo\/(principal|quem-atende)\.ts$|^arquivos\/armazenamento|^biblioteca\/guardada|^atualizacao\/|sair|pedido-de-abrir|^telas\/|^typst|^conversor\/|^citacoes\/(leve|motor|montagem)\.ts$/;

describe("a entrada do pop-up", () => {
  it("não traz o que abre, grava, vigia o fechar, atualiza ou ouve o duplo clique", () => {
    const tudo = carrega("anotar-lendo.tsx");
    expect(tudo).toContain("anotacoes/lendo/PopUp.tsx");
    expect(tudo.filter((x) => PROIBIDOS.test(x))).toEqual([]);
    // A mesma procura acha tudo isso no programa inteiro: o teste enxerga.
    expect(carrega("main.tsx").filter((x) => PROIBIDOS.test(x)).length).toBeGreaterThan(20);
  });
});

describe("a aparência acompanha a janela principal", () => {
  afterEach(() => localStorage.clear());
  it("o tema e “Reduzir o movimento” mudam na hora em que mudam lá", () => {
    const raizDaTela = document.documentElement;
    localStorage.setItem(CHAVE_DO_TEMA, "claro");
    aplicarAparenciaInicial();
    const parar = acompanharAOutraJanela();
    expect([raizDaTela.dataset.tema, raizDaTela.dataset.movimento]).toEqual(["claro", "normal"]);
    const lá = (chave: string, valor: string) => {
      localStorage.setItem(chave, valor);
      window.dispatchEvent(new StorageEvent("storage", { key: chave, newValue: valor }));
    };
    lá(CHAVE_DO_TEMA, "escuro");
    lá(CHAVE_DO_MOVIMENTO, "reduzido");
    expect([raizDaTela.dataset.tema, raizDaTela.dataset.movimento]).toEqual(["escuro", "reduzido"]);
    parar();
    lá(CHAVE_DO_TEMA, "claro");
    expect(raizDaTela.dataset.tema).toBe("escuro");
  });
});
