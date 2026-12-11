// @vitest-environment jsdom
// Trazer pela gaveta a obra que já está na biblioteca (R0c-3, A-D2 = B-D6): ela vem marcada como "usar a que
// já está" e entra no trabalho ligada à da biblioteca, sem duplicar; "Trazer como obra nova" continua, como
// escolha explícita, e a linha diz o que vai acontecer (A-10 = B-10). Vale para o JSON, o RIS e o BibTeX
// (todos chegam a esta lista, depois de lidos).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import { trazerParaALoja } from "../trazer/biblioteca";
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

const linhas = () => Array.from(lugar.querySelectorAll("li.fonte")) as HTMLElement[];
const botao = (dentro: Element, texto: string) => Array.from(dentro.querySelectorAll("button")).find((b) => b.textContent === texto) as HTMLButtonElement;

async function abrir(l: ReturnType<typeof loja>, doTrabalho: Referencia[], noTrabalho: Referencia[][]) {
  const obras = [livro("a", "Silva", "Já tenho"), livro("b", "Costa", "Nova")].map((referencia) => ({ referencia, perdas: [] }));
  await act(async () =>
    raiz.render(
      <ObrasParaTrazer
        obras={obras}
        introducao=""
        existentes={[]}
        biblioteca={l.atual()}
        tambemNoTrabalho
        doTrabalho={doTrabalho}
        aoTrazer={(escolhidas, tambem) => {
          const r = trazerParaALoja(l, escolhidas, tambem, doTrabalho)!;
          noTrabalho.push(r.noTrabalho);
          return { entraram: r.entraram, ligadas: r.ligadas, jaEstavam: r.jaEstavam };
        }}
        aoFechar={() => {}}
      />,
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
    expect((repetida.querySelector("input") as HTMLInputElement).checked).toBe(true);
    expect(repetida.textContent).toContain("já está na biblioteca");
    expect(repetida.textContent).toContain("Usar a que já está: entra neste trabalho, sem repetir na biblioteca.");
    await act(async () => botao(lugar, "Trazer 2 obras").click());
    expect(l.atual().obras).toHaveLength(2);
    expect(noTrabalho[0].map((r) => [r.titulo, r.biblioteca?.codigo])).toEqual([
      ["Já tenho", obra.codigo],
      ["Nova", l.atual().obras[1].codigo],
    ]);
    expect(lugar.textContent).toContain("1 obra entrou na biblioteca e neste trabalho. 1 obra que já estava na biblioteca entrou neste trabalho.");
  });

  it("“Trazer como obra nova” continua: a linha diz, e a obra entra de novo na biblioteca", async () => {
    const { biblioteca } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Já tenho"), "2026-12-11T10:00:00Z");
    const l = loja(biblioteca);
    await abrir(l, [], []);
    const [repetida] = linhas();
    await act(async () => botao(repetida, "Trazer como obra nova").click());
    expect(linhas()[0].textContent).toContain("Trazer como obra nova: entra de novo na biblioteca, como outra obra.");
    expect(botao(linhas()[0], "Usar a que já está")).toBeDefined();
    await act(async () => botao(lugar, "Trazer 2 obras").click());
    expect(l.atual().obras).toHaveLength(3);
    expect(lugar.textContent).toContain("2 obras entraram na biblioteca e neste trabalho.");
  });

  it("desmarcada, a linha diz que fica de fora; a que o trabalho já tem vem desmarcada e diz que já está nele", async () => {
    const { biblioteca, obra } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Já tenho"), "2026-12-11T10:00:00Z");
    const l = loja(biblioteca);
    await abrir(l, [{ ...obra.obra, id: "s", biblioteca: { codigo: obra.codigo, revisao: 1 } }], []);
    const [repetida] = linhas();
    expect((repetida.querySelector("input") as HTMLInputElement).checked).toBe(false);
    expect(repetida.textContent).toContain("já está neste trabalho");
    expect(repetida.textContent).toContain("Fica de fora.");
    expect(botao(repetida, "Trazer como obra nova")).toBeUndefined();
  });

  it("a frase do fim, com e sem trabalho", () => {
    expect(fraseDoQueEntrou({ entraram: 0, ligadas: 3, jaEstavam: 0 }, true)).toBe("3 obras que já estavam na biblioteca entraram neste trabalho.");
    expect(fraseDoQueEntrou({ entraram: 0, jaEstavam: 2 }, false)).toBe("Nenhuma obra entrou. 2 já estavam na biblioteca e ficaram de fora.");
    expect(fraseDoQueEntrou({ entraram: 1, jaEstavam: 1 }, false)).toBe("1 obra entrou na biblioteca. 1 já estava na biblioteca e ficou de fora.");
  });
});
