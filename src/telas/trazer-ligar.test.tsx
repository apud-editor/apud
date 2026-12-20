// @vitest-environment jsdom
// Trazer pela gaveta a obra que já está na biblioteca (R0c-3, A-D2 = B-D6): ela vem marcada como "usar a que
// já está" e entra no trabalho ligada à da biblioteca, sem duplicar; "Importar como obra nova" continua, como
// escolha explícita, num botão ao lado da etiqueta (A-10 = B-10). Vale para o JSON, o RIS e o BibTeX
// (todos chegam a esta lista, depois de lidos). Desde a R6m-2 a lista é a janela "Importar obras": ela fecha ao importar e o
// resultado vem num aviso; a caixa "Usar neste trabalho" (marcada) manda as obras também para o trabalho.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import { trazerParaALoja } from "../trazer/biblioteca";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import { fraseDoQueEntrou, ObrasParaTrazer } from "./TrazerObras";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } });

let raiz: Root;
let lugar: HTMLDivElement;
beforeEach(() => {
  lugar = document.createElement("div");
  document.body.appendChild(lugar);
  raiz = createRoot(lugar);
});
afterEach(() => {
  act(() => raiz.unmount());
  lugar.remove();
  limparOsAvisos();
});

function loja(inicial: Biblioteca) {
  let atual = inicial;
  return {
    mudar<T>(f: (b: Biblioteca) => { biblioteca: Biblioteca; valor: T }) {
      const r = f(atual);
      atual = r.biblioteca;
      return { valor: r.valor };
    },
    atual: () => atual,
  };
}

// A janela vai num portal em document.body.
const linhas = () => Array.from(document.querySelectorAll("li.ob-imp__linha")) as HTMLElement[];
const botao = (dentro: Element | Document, texto: string) => Array.from(dentro.querySelectorAll("button")).find((b) => b.textContent === texto) as HTMLButtonElement;
const marcada = (linha: Element) => linha.querySelector('[role="checkbox"]')?.getAttribute("aria-checked") === "true";
const usarNoTrabalho = () => document.querySelector('[role="checkbox"][aria-label="Usar neste trabalho"]') as HTMLElement;

async function abrir(l: ReturnType<typeof loja>, doTrabalho: Referencia[], noTrabalho: Referencia[][], aoFechar: () => void = () => {}) {
  const obras = [livro("a", "Silva", "Já tenho"), livro("b", "Costa", "Nova")].map((referencia) => ({ referencia, perdas: [] }));
  await act(async () =>
    raiz.render(
      <>
      <LugarDosAvisos />
      <ObrasParaTrazer
        obras={obras}
        introducao=""
        existentes={[]}
        biblioteca={l.atual()}
        tambemNoTrabalho
        doTrabalho={doTrabalho}
        aoTrazer={(escolhidas, tambem, noTrab) => {
          const r = trazerParaALoja(l, escolhidas, tambem, noTrab ? doTrabalho : undefined)!;
          noTrabalho.push(r.noTrabalho);
          return { entraram: r.entraram, ligadas: r.ligadas, jaEstavam: r.jaEstavam };
        }}
        aoFechar={aoFechar}
      />
      </>,
    ),
  );
}

describe("trazer pela gaveta a obra que já está na biblioteca", () => {
  it("vem marcada como “usar a que já está”: entra no trabalho ligada à da biblioteca, e a biblioteca não cresce", async () => {
    const { biblioteca, obra } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Já tenho"), "2026-12-11T10:00:00Z");
    const l = loja(biblioteca);
    const noTrabalho: Referencia[][] = [];
    await abrir(l, [], noTrabalho);
    const [repetida] = linhas();
    expect(marcada(repetida)).toBe(true);
    expect(repetida.textContent).toContain("já está na biblioteca");
    // W22 (R9b): a etiqueta diz o que o marcado faz.
    expect(repetida.querySelector(".ap-etiqueta")?.textContent).toBe("já está na biblioteca: usa a mesma");
    expect(botao(repetida, "Importar como obra nova")).toBeDefined();
    await act(async () => botao(document, "Importar 2 obras").click());
    expect(l.atual().obras).toHaveLength(2);
    expect(noTrabalho[0].map((r) => [r.titulo, r.biblioteca?.codigo])).toEqual([
      ["Já tenho", obra.codigo],
      ["Nova", l.atual().obras[1].codigo],
    ]);
    expect(document.body.textContent).toContain("1 obra entrou na biblioteca e neste trabalho. 1 obra que já estava na biblioteca entrou neste trabalho.");
  });

  it("“Importar como obra nova” continua: o botão vira “Usar a que já está”, e a obra entra de novo na biblioteca", async () => {
    const { biblioteca } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Já tenho"), "2026-12-11T10:00:00Z");
    const l = loja(biblioteca);
    await abrir(l, [], []);
    const [repetida] = linhas();
    await act(async () => botao(repetida, "Importar como obra nova").click());
    expect(botao(linhas()[0], "Usar a que já está")).toBeDefined();
    expect(linhas()[0].querySelector(".ap-etiqueta")?.textContent).toBe("já está na biblioteca: entra como nova");
    await act(async () => botao(document, "Importar 2 obras").click());
    expect(l.atual().obras).toHaveLength(3);
    expect(document.body.textContent).toContain("2 obras entraram na biblioteca e neste trabalho.");
  });

  it("a que o trabalho já tem vem desmarcada, diz que já está nele e não tem o botão", async () => {
    const { biblioteca, obra } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Já tenho"), "2026-12-11T10:00:00Z");
    const l = loja(biblioteca);
    await abrir(l, [{ ...obra.obra, id: "s", biblioteca: { codigo: obra.codigo, revisao: 1 } }], []);
    const [repetida] = linhas();
    expect(marcada(repetida)).toBe(false);
    expect(repetida.textContent).toContain("já está neste trabalho");
    expect(botao(repetida, "Importar como obra nova")).toBeUndefined();
  });

  it("a janela fecha ao importar e o resultado vem num aviso, sem segunda janela", async () => {
    const l = loja(BIBLIOTECA_VAZIA);
    let fechou = 0;
    await abrir(l, [], [], () => fechou++);
    await act(async () => botao(document, "Importar 2 obras").click());
    expect(fechou).toBe(1);
    expect(document.querySelector('[role="status"]')?.textContent).toContain("2 obras entraram na biblioteca e neste trabalho.");
  });

  it("desmarcar “Usar neste trabalho” importa só para a biblioteca, e a repetida da biblioteca fica desmarcada", async () => {
    const { biblioteca } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Já tenho"), "2026-12-11T10:00:00Z");
    const l = loja(biblioteca);
    const noTrabalho: Referencia[][] = [];
    await abrir(l, [], noTrabalho);
    expect(usarNoTrabalho().getAttribute("aria-checked")).toBe("true");
    await act(async () => usarNoTrabalho().click());
    expect(usarNoTrabalho().getAttribute("aria-checked")).toBe("false");
    expect(marcada(linhas()[0])).toBe(false);
    await act(async () => botao(document, "Importar 1 obra").click());
    expect(l.atual().obras).toHaveLength(2);
    expect(noTrabalho[0]).toEqual([]);
    expect(document.querySelector('[role="status"]')?.textContent).toBe("1 obra entrou na biblioteca.");
  });

  it("se a biblioteca não está aberta, um aviso de erro diz que nenhuma obra entrou e a janela continua", async () => {
    let fechou = 0;
    await act(async () =>
      raiz.render(
        <>
          <LugarDosAvisos />
          <ObrasParaTrazer
            obras={[{ referencia: livro("a", "Silva", "Já tenho"), perdas: [] }]}
            introducao=""
            existentes={[]}
            biblioteca={null}
            tambemNoTrabalho
            doTrabalho={[]}
            aoTrazer={() => null}
            aoFechar={() => fechou++}
          />
        </>,
      ),
    );
    await act(async () => botao(document, "Importar 1 obra").click());
    expect(fechou).toBe(0);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain("nenhuma obra entrou");
  });

  it("a frase do fim, com e sem trabalho", () => {
    expect(fraseDoQueEntrou({ entraram: 0, ligadas: 3, jaEstavam: 0 }, true)).toBe("3 obras que já estavam na biblioteca entraram neste trabalho.");
    expect(fraseDoQueEntrou({ entraram: 0, jaEstavam: 2 }, false)).toBe("Nenhuma obra entrou. 2 já estavam na biblioteca e ficaram de fora.");
    expect(fraseDoQueEntrou({ entraram: 1, jaEstavam: 1 }, false)).toBe("1 obra entrou na biblioteca. 1 já estava na biblioteca e ficou de fora.");
  });
});
