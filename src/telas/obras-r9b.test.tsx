// @vitest-environment jsdom
// R9b (citar e obras): a obra sem autor pelo título na lista do "@" e na aba Biblioteca (W15); a busca da aba Biblioteca
// que acha uma obra que já está no trabalho (W17); a coluna que rola até a obra aberta caber (W23); e, no CSS, o botão do
// cartão que não encolhe (W20) e o "Selecionar" só com o ícone na aba estreita (W24).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import { montagem } from "../pecas/montar-no-teste";
import { ControleDoArroba } from "../editor/arroba";
import { ListaDoArroba } from "../editor/ListaDoArroba";
import { resumoDaReferencia } from "../referencias/lista";
import BibliotecaNaGaveta from "./BibliotecaNaGaveta";
import { rolarAteCaber } from "./ObrasDaGaveta";

const AGORA = "2026-12-20T12:00:00.000Z";
const livro = (id: string, autores: Referencia["autores"], titulo: string, ano: number): Referencia => ({ id, tipo: "livro", autores, titulo, data: { ano } }) as Referencia;
const manual = livro("manual", [], "Manual sobre o cuidado", 2015);
const silva = livro("silva", [{ sobrenome: "Silva", prenomes: "Ana" }], "Redução de danos", 2010);
const ferraz = livro("ferraz", [{ sobrenome: "Ferraz", prenomes: "Lia" }], "Grupos terapêuticos", 2024);

function biblioteca(obras: Referencia[]): Biblioteca {
  let b = BIBLIOTECA_VAZIA;
  const feitas: Referencia[] = [];
  let s = 0.1;
  for (const r of obras) {
    const g = gravarNaBiblioteca(b, r, { trabalho: "2026-11-01T10:00:00.000Z", doTrabalho: feitas, agora: AGORA, sorteio: () => (s = (s + 0.29) % 1) });
    b = g.biblioteca;
    feitas.push(g.obra);
  }
  return b;
}

describe("R9b", () => {
  const m = montagem();

  it("W15: na lista do “@”, a obra sem autor aparece pelo título, com “sem autor” embaixo", async () => {
    const controle = new ControleDoArroba();
    controle.lerReferencias = () => [manual, silva];
    controle.estado = {
      aberta: true,
      itens: [manual, silva].map((r) => ({ tipo: "obra" as const, referencia: r, resumo: resumoDaReferencia(r) })),
      selecionado: 0,
      posicao: { x: 100, y: 100, acima: 80 },
      consulta: { busca: "" },
      totalDeObras: 2,
      base: null,
      soOAno: false,
    };
    await m.desenhar(<ListaDoArroba controle={controle} />);
    const texto = document.body.querySelector('[role="listbox"]')?.textContent ?? "";
    expect(texto).not.toContain("(sem autor)");
    expect(texto).toContain("Manual sobre o cuidado (2015)sem autor");
  });

  const aba = (b: Biblioteca, noTrabalho: Referencia[]) => (
    <BibliotecaNaGaveta loja={{} as LojaDaBiblioteca} estado={{ tipo: "pronta", biblioteca: b }} biblioteca={b} aberto={{ arquivo: "T.apud", nome: "T", criadoEm: "2026-12-01T10:00:00.000Z", referencias: noTrabalho }} lerTrabalhos={async () => []} aoTrazer={() => {}} />
  );
  const buscar = async (texto: string) => {
    const campo = document.body.querySelector<HTMLInputElement>("#busca-na-biblioteca")!;
    await act(async () => {
      const valor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      valor.call(campo, texto);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };

  it("W15: na aba Biblioteca, a obra sem autor aparece pelo título, com “sem autor” embaixo", async () => {
    await m.desenhar(aba(biblioteca([manual, silva]), []));
    const nomes = Array.from(document.body.querySelectorAll(".bib-gaveta__obra")).map((l) => l.textContent);
    expect(nomes.some((t) => t?.includes("(sem autor)"))).toBe(false);
    expect(nomes).toContainEqual(expect.stringContaining("Manual sobre o cuidado (2015)sem autor"));
  });

  it("W17: buscar na aba Biblioteca uma obra que já está no trabalho mostra a obra com a marca, sem o “Usar”", async () => {
    await m.desenhar(aba(biblioteca([silva, ferraz]), [ferraz]));
    await buscar("ferraz");
    expect(document.body.textContent).not.toContain("Nenhuma obra com essa busca");
    const linha = document.body.querySelector(".bib-gaveta__obra[data-no-trabalho]");
    expect(linha?.textContent).toContain("Ferraz");
    expect(linha?.querySelector(".ap-etiqueta")?.textContent).toBe("já neste trabalho");
    expect(linha?.querySelector("button")).toBeNull();
    // Sem busca, a aba continua só com as que faltam no trabalho.
    await buscar("");
    expect(document.body.querySelector(".bib-gaveta__obra[data-no-trabalho]")).toBeNull();
    // A busca que não acha nada em lugar nenhum continua dizendo isso.
    await buscar("zzzz");
    expect(document.body.textContent).toContain("Nenhuma obra com essa busca");
  });

  it("W23: a coluna rola só o que falta para a obra aberta caber, e só a área que rola", () => {
    const area = document.createElement("div");
    area.style.overflowY = "auto";
    const obra = document.createElement("li");
    area.appendChild(obra);
    document.body.appendChild(area);
    const caixa = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 300, width: 300, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
    area.getBoundingClientRect = () => caixa(100, 700);
    // A obra aberta passa 120 px da borda de baixo: rola 120.
    obra.getBoundingClientRect = () => caixa(560, 820);
    rolarAteCaber(obra);
    expect(area.scrollTop).toBe(120);
    // Mais alta que a área: rola até o alto dela ficar à vista, e não mais.
    area.scrollTop = 0;
    obra.getBoundingClientRect = () => caixa(300, 1200);
    rolarAteCaber(obra);
    expect(area.scrollTop).toBe(200);
    // Já à vista: não rola.
    area.scrollTop = 0;
    obra.getBoundingClientRect = () => caixa(200, 400);
    rolarAteCaber(obra);
    expect(area.scrollTop).toBe(0);
    area.remove();
  });

  it("W20 e W24: o botão do cartão não encolhe, e a aba estreita deixa o “Selecionar” só com o ícone", () => {
    const pasta = join(import.meta.dirname, "..", "estilo");
    const citar = readFileSync(join(pasta, "citar.css"), "utf8");
    expect(citar).toMatch(/\.obras-da-gaveta__cartao > \.ap-botao \{\s*flex: none;/);
    expect(citar).toMatch(/\.obras-da-gaveta__quantas \{[^}]*min-width: 0;/);
    const obras = readFileSync(join(pasta, "obras.css"), "utf8");
    expect(obras).toMatch(/\.bib-gaveta \{[^}]*container-type: inline-size;/);
    expect(obras).toMatch(/@container \(max-width: 420px\) \{\s*\.bib-gaveta__busca \.ap-botao\[aria-pressed\] \.ap-botao__texto \{[^}]*clip-path: inset\(50%\);/);
  });
});
