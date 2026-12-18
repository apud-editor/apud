// @vitest-environment jsdom
// O movimento do programa (R6h-2): quem decide é a preferência "Reduzir o movimento", que começa como o Windows; um lugar só
// no código (`semMovimento()`) e um atributo só no estilo (`data-movimento` no <html>).

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COM_MOVIMENTO, SEM_MOVIMENTO } from "./movimento-css";
import { CHAVE_DO_MOVIMENTO, aplicarMovimento, gravarEscolhaDeMovimento, lerEscolhaDeMovimento, movimentoReduzido, type ArmazemDoMovimento } from "./movimento";

function armazem(inicial: Record<string, string> = {}): ArmazemDoMovimento & { dados: Record<string, string> } {
  const dados = { ...inicial };
  return { dados, getItem: (c) => dados[c] ?? null, setItem: (c, v) => void (dados[c] = v) };
}

describe("quem decide se há movimento", () => {
  it("sem escolha da pessoa, vale o que o Windows pede", () => {
    expect(movimentoReduzido(null, true)).toBe(true);
    expect(movimentoReduzido(null, false)).toBe(false);
  });

  it("a escolha da pessoa ganha do Windows, nos dois sentidos", () => {
    expect(movimentoReduzido("normal", true)).toBe(false);
    expect(movimentoReduzido("reduzido", false)).toBe(true);
  });

  it("a escolha fica guardada; o que não faz sentido (ou nada) é “nunca mexeu”", () => {
    const a = armazem();
    expect(lerEscolhaDeMovimento(a)).toBeNull();
    expect(gravarEscolhaDeMovimento("reduzido", a)).toBe(true);
    expect(a.dados[CHAVE_DO_MOVIMENTO]).toBe("reduzido");
    expect(lerEscolhaDeMovimento(a)).toBe("reduzido");
    expect(lerEscolhaDeMovimento(armazem({ [CHAVE_DO_MOVIMENTO]: "talvez" }))).toBeNull();
    expect(lerEscolhaDeMovimento(null)).toBeNull();
    const recusa = { getItem: () => { throw new Error("recusou"); }, setItem: () => { throw new Error("recusou"); } };
    expect(lerEscolhaDeMovimento(recusa)).toBeNull();
    expect(gravarEscolhaDeMovimento("normal", recusa)).toBe(false);
  });

  it("o movimento vai para o atributo data-movimento da página", () => {
    const atributos: Record<string, string> = {};
    aplicarMovimento(true, { setAttribute: (n, v) => (atributos[n] = v) });
    expect(atributos["data-movimento"]).toBe("reduzido");
    aplicarMovimento(false, { setAttribute: (n, v) => (atributos[n] = v) });
    expect(atributos["data-movimento"]).toBe("normal");
  });
});

/** O Windows de mentira: diz o que pede e avisa quem ouve quando muda. */
function windowsDeMentira(pedeMenos: boolean) {
  const estado = { pede: pedeMenos, ouvintes: [] as (() => void)[] };
  vi.stubGlobal("matchMedia", (q: string) => ({
    get matches() {
      return q.includes("reduce") && estado.pede;
    },
    addEventListener: (_: string, f: () => void) => estado.ouvintes.push(f),
  }));
  return {
    mudar(pede: boolean) {
      estado.pede = pede;
      estado.ouvintes.forEach((f) => f());
    },
  };
}

describe("o atributo da página, antes da primeira tela e depois", () => {
  const atributo = () => document.documentElement.getAttribute("data-movimento");
  // O módulo guarda o que ouve do Windows: cada teste começa com um novo.
  const carregar = async () => {
    vi.resetModules();
    return import("./movimento");
  };

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-movimento");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("na primeira vez começa como o Windows está", async () => {
    windowsDeMentira(true);
    const m = await carregar();
    m.aplicarMovimentoInicial();
    expect(atributo()).toBe("reduzido");
    expect(m.semMovimento()).toBe(true);
    expect(m.comportamentoDaRolagem()).toBe("auto");
  });

  it("com o Windows sem pedir, anima: as rolagens são suaves", async () => {
    windowsDeMentira(false);
    const m = await carregar();
    m.aplicarMovimentoInicial();
    expect(atributo()).toBe("normal");
    expect(m.semMovimento()).toBe(false);
    expect(m.comportamentoDaRolagem()).toBe("smooth");
  });

  it("a escolha guardada ganha do Windows ao abrir, nos dois sentidos", async () => {
    windowsDeMentira(true);
    localStorage.setItem(CHAVE_DO_MOVIMENTO, "normal");
    let m = await carregar();
    m.aplicarMovimentoInicial();
    expect(atributo()).toBe("normal");
    windowsDeMentira(false);
    localStorage.setItem(CHAVE_DO_MOVIMENTO, "reduzido");
    m = await carregar();
    m.aplicarMovimentoInicial();
    expect(atributo()).toBe("reduzido");
  });

  it("enquanto a pessoa não mexe, uma mudança no Windows com o Apud aberto vale na hora", async () => {
    const windows = windowsDeMentira(false);
    const m = await carregar();
    m.aplicarMovimentoInicial();
    windows.mudar(true);
    expect(atributo()).toBe("reduzido");
    expect(m.semMovimento()).toBe(true);
    windows.mudar(false);
    expect(atributo()).toBe("normal");
    expect(m.semMovimento()).toBe(false);
  });

  it("o interruptor liga e desliga o atributo na hora, guarda a escolha e o Apud deixa de olhar o Windows", async () => {
    const windows = windowsDeMentira(false);
    const m = await carregar();
    m.aplicarMovimentoInicial();
    m.escolherMovimento(true);
    expect(atributo()).toBe("reduzido");
    expect(localStorage.getItem(CHAVE_DO_MOVIMENTO)).toBe("reduzido");
    m.escolherMovimento(false);
    expect(atributo()).toBe("normal");
    expect(localStorage.getItem(CHAVE_DO_MOVIMENTO)).toBe("normal");
    // A pessoa escolheu "anima": o Windows passar a pedir menos movimento não muda nada.
    windows.mudar(true);
    expect(atributo()).toBe("normal");
    // E ao contrário: escolheu "reduzido", o Windows deixar de pedir não muda nada.
    m.escolherMovimento(true);
    windows.mudar(false);
    expect(atributo()).toBe("reduzido");
  });

  it("sem o armazenamento do computador, a escolha vale até fechar o programa (e o Windows não a desfaz)", async () => {
    const windows = windowsDeMentira(false);
    const m = await carregar();
    m.aplicarMovimentoInicial();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("recusou");
    });
    m.escolherMovimento(true);
    windows.mudar(false);
    expect(atributo()).toBe("reduzido");
    vi.restoreAllMocks();
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Um lugar só: nenhum arquivo, fora do `movimento.ts`, pergunta pelo movimento reduzido ou rola com `behavior: "smooth"` à mão.

function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivosDe(caminho);
    return /\.(ts|tsx|css|html)$/.test(nome) ? [caminho] : [];
  });
}
const doPrograma = [...arquivosDe("src"), "index.html"].filter((c) => !/\.test\.tsx?$/.test(c) && !c.endsWith("src/tema/movimento.ts") && !c.endsWith("src/tema/movimento-css.ts"));

describe("um lugar só decide se há movimento", () => {
  it("o teste achou os arquivos (e não zero)", () => {
    expect(doPrograma.length).toBeGreaterThan(150);
    expect(doPrograma.some((c) => c.endsWith("moldura.css"))).toBe(true);
  });

  it("nenhum estilo nem código pergunta pelo `prefers-reduced-motion` direto: só o `movimento.ts`", () => {
    const quem = doPrograma.filter((c) => /prefers-reduced-motion|reduced-motion/.test(readFileSync(c, "utf-8")));
    expect(quem).toEqual([]);
  });

  it("nenhum código rola com `behavior: \"smooth\"` escrito à mão: usa `comportamentoDaRolagem()`", () => {
    const quem = doPrograma.filter((c) => /behavior\s*:\s*["']smooth["']|scroll-behavior\s*:\s*smooth/.test(readFileSync(c, "utf-8")));
    expect(quem).toEqual([]);
  });

  it("o movimento.ts é quem pergunta ao navegador, e só ele", () => {
    expect(readFileSync("src/tema/movimento.ts", "utf-8")).toContain("prefers-reduced-motion: reduce");
  });

  it("as regras de estilo usam o atributo dentro de `:where()`, que não pesa nada", () => {
    expect(COM_MOVIMENTO).toBe(':where(html:not([data-movimento="reduzido"]))');
    expect(SEM_MOVIMENTO).toBe(':where(html[data-movimento="reduzido"])');
    // Nenhum seletor escreve o atributo fora do :where (ele pesaria mais que a regra de antes).
    for (const c of doPrograma.filter((x) => x.endsWith(".css"))) {
      const texto = readFileSync(c, "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
      const soltos = texto.replace(/:where\(html(:not\()?\[data-movimento="reduzido"\]\)?\)/g, "").match(/data-movimento/g);
      expect(soltos, c).toBeNull();
    }
  });

  it("as três janelinhas que entram deslizando param no movimento reduzido (a regra vem por último, porque pesa o mesmo)", () => {
    const css = readFileSync("src/estilo/janela-de-citar.css", "utf-8");
    const regra = css.indexOf(`${SEM_MOVIMENTO} .menu-arroba,`);
    expect(regra).toBeGreaterThan(-1);
    const bloco = css.slice(regra, css.indexOf("}", regra));
    for (const seletor of [".menu-arroba", ".janelinha-citacao", ".janelinha-termo"]) expect(bloco).toContain(`${SEM_MOVIMENTO} ${seletor}`);
    expect(bloco).toContain("animation: none");
    // Nenhuma regra com `animation: entra-popover` vem depois: ela passaria por cima.
    expect(css.lastIndexOf("animation: entra-popover")).toBeLessThan(regra);
  });
});
