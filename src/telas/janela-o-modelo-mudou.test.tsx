// @vitest-environment jsdom
// "O modelo mudou" (R6k, M-67): a janelinha da marca do cabeçalho. Uma linha por mudança (o lugar, o antes e o depois), Manter e
// Atualizar em cada uma, Manter tudo e Atualizar tudo no pé; vale na hora. A conta das linhas e das escolhas é de o-modelo-mudou.ts.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, createRef, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import type { ModeloMudou } from "../modelos/mudou";
import { oQueMudou, trabalhoComModeloNovo } from "../modelos/mudou";
import JanelinhaDoModeloMudou from "./moldura/JanelinhaDoModeloMudou";
import { chavesAtualizadas, linhasDoModeloMudou, revisoesParaMostrar, todasDecididas } from "./o-modelo-mudou";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mudouRevisoes = (antes: number, agora: number): ModeloMudou => ({
  cadeia: [{ id: "abnt", nome: "ABNT", antes, agora, nota: "Nota nova. Revisão 39: Nota do meio. Revisão 38: Nota de antes." }],
  perguntar: [],
  sozinhas: 0,
  jaRecusadas: 0,
});

describe("as notas das revisões (17b) continuam saindo de o-modelo-mudou.ts", () => {
  it("pulou revisões: a nota de agora fica à vista e as do meio ficam à parte", () => {
    const [r] = revisoesParaMostrar(mudouRevisoes(38, 40));
    expect(r.nota).toBe("Nota nova.");
    expect(r.anteriores?.map((a) => a.nota)).toEqual(["Nota do meio."]);
  });

  it("de uma revisão para a seguinte, não tem anteriores", () => {
    expect(revisoesParaMostrar(mudouRevisoes(39, 40))[0].anteriores).toBeUndefined();
  });
});

/** O APA com a fonte e o tamanho do Texto mudados e uma revisão a mais, como se o Apud tivesse atualizado o modelo. */
function apaQueMudou() {
  const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(import.meta.dirname, "..", "..", "modelos", nome), "utf8") }));
  const novos = doApud.map((a) =>
    a.nome === "apa.txt" ? { ...a, conteudo: a.conteudo.replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) + 1}`).replace(/^fonte: Times New Roman( +\|)/m, "fonte: Arial$1").replace(/^tamanho: 12 pt( +\|)/m, "tamanho: 11 pt$1") } : a,
  );
  const atual = conferirModelos(novos).find((x) => x.resolvido?.identificacao.nome === "APA")!.resolvido!;
  return { copia: carregarModelo("apa.txt"), atual };
}

describe("as linhas e as escolhas", () => {
  it("uma linha por mudança, com o lugar, o antes e o depois", () => {
    const { copia, atual } = apaQueMudou();
    const mudou = oQueMudou(copia, atual);
    if (!mudou) throw new Error("o modelo não mudou");
    const linhas = linhasDoModeloMudou(mudou);
    expect(linhas.length).toBeGreaterThan(0);
    expect(linhas.some((l) => l.titulo.startsWith("Texto"))).toBe(true);
    expect(JSON.stringify(linhas)).toContain("Arial");
  });

  it("só as linhas em “Atualizar” entram; com todas decididas a pergunta acaba", () => {
    const { copia, atual } = apaQueMudou();
    const linhas = linhasDoModeloMudou(oQueMudou(copia, atual)!);
    expect(chavesAtualizadas(linhas, {})).toEqual([]);
    expect(chavesAtualizadas(linhas, { 0: "atualizar" })).toEqual(linhas[0].chaves);
    expect(chavesAtualizadas(linhas, { 0: "manter" })).toEqual([]);
    expect(todasDecididas(linhas, { 0: "manter" })).toBe(linhas.length === 1);
    expect(todasDecididas(linhas, Object.fromEntries(linhas.map((_, i) => [i, "manter"])))).toBe(true);
  });

  it("Atualizar entra no trabalho; Manter deixa como estava (a conta parte sempre da cópia de antes)", () => {
    const { copia, atual } = apaQueMudou();
    const mudou = oQueMudou(copia, atual)!;
    const chaves = linhasDoModeloMudou(mudou).flatMap((l) => l.chaves);
    const trabalho = { modelo: copia, ajustes: {} } as never;
    const atualizado = trabalhoComModeloNovo(trabalho, atual, chaves).trabalho.modelo;
    expect(atualizado.valores.get("texto")!.get("fonte")!.texto).toBe("Arial");
    const mantido = trabalhoComModeloNovo(trabalho, atual, []).trabalho.modelo;
    expect(mantido.valores.get("texto")!.get("fonte")!.texto).toBe(copia.valores.get("texto")!.get("fonte")!.texto);
    // Voltar atrás: de novo a partir da cópia de antes, com a linha em “Atualizar”, dá o mesmo que da primeira vez.
    expect(trabalhoComModeloNovo(trabalho, atual, chaves).trabalho.modelo.valores.get("texto")!.get("fonte")!.texto).toBe("Arial");
  });
});

describe("a janelinha", () => {
  let div: HTMLDivElement;
  let raiz: Root;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  function abrir(decisoes: Record<number, "manter" | "atualizar"> = {}) {
    const { copia, atual } = apaQueMudou();
    const mudou = oQueMudou(copia, atual)!;
    const aoDecidir = vi.fn();
    const aoDecidirTudo = vi.fn();
    const aoFechar = vi.fn();
    const ancora = createRef<HTMLElement>();
    const marca = document.createElement("button");
    document.body.appendChild(marca);
    (ancora as { current: HTMLElement | null }).current = marca;
    act(() => raiz.render(createElement(JanelinhaDoModeloMudou, { nomeDoModelo: "APA", mudou, decisoes, aoDecidir, aoDecidirTudo, ancora, aoFechar })));
    return { aoDecidir, aoDecidirTudo, aoFechar, n: linhasDoModeloMudou(mudou).length };
  }
  const botao = (nome: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(".ap-janelinha button")).find((b) => b.textContent?.trim() === nome)!;

  it("o título, o número de mudanças e uma linha por mudança, com o lugar e “antes → depois”", () => {
    const { n } = abrir();
    expect(document.querySelector(".ap-janelinha__titulo")?.textContent).toBe("O modelo APA mudou");
    expect(document.body.textContent).toContain(n === 1 ? "1 mudança" : `${n} mudanças`);
    expect(document.querySelectorAll(".mm-linha")).toHaveLength(n);
    const linha = document.querySelector(".mm-linha")!;
    expect(linha.querySelector(".mm-lugar")?.textContent).toContain("Texto · ");
    expect(linha.querySelector(".mm-lugar")?.textContent).not.toContain("›");
    expect(linha.querySelector(".mm-valor")?.textContent).toContain("→");
    expect(linha.querySelector(".mm-valor strong")?.textContent).toContain("Arial");
  });

  it("Manter e Atualizar valem na hora, uma linha de cada vez; o pé decide tudo; não há “OK”", () => {
    const { aoDecidir, aoDecidirTudo } = abrir();
    act(() => botao("Atualizar").click());
    expect(aoDecidir).toHaveBeenCalledWith(0, "atualizar");
    act(() => botao("Manter").click());
    expect(aoDecidir).toHaveBeenCalledWith(0, "manter");
    act(() => botao("Atualizar tudo").click());
    expect(aoDecidirTudo).toHaveBeenCalledWith("atualizar");
    act(() => botao("Manter tudo").click());
    expect(aoDecidirTudo).toHaveBeenCalledWith("manter");
    expect(document.body.textContent).not.toMatch(/\bOK\b/);
    // “Atualizar tudo” é o botão principal do pé.
    expect(botao("Atualizar tudo").getAttribute("data-variante")).toBe("principal");
  });

  it("a linha mostra o que já foi escolhido", () => {
    abrir({ 0: "atualizar" });
    const linha = document.querySelector(".mm-linha")!;
    expect(linha.querySelector('[data-escolhida]')?.textContent).toBe("Atualizar");
  });

  it("a janelinha tem 468 px e o ✕ a fecha", () => {
    const { aoFechar } = abrir();
    const caixa = document.querySelector<HTMLElement>(".ap-janelinha")!;
    expect(caixa.style.width).toBe("468px");
    act(() => document.querySelector<HTMLButtonElement>(".ap-janelinha__fechar button")!.click());
    expect(aoFechar).toHaveBeenCalled();
  });
});
