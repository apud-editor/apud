// @vitest-environment jsdom
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { montagem } from "../montar-no-teste";
import GaleriaDasPecas from "./GaleriaDasPecas";

// A galeria é só de quem desenvolve: abre no `npm run dev`, não está em nenhum menu e não entra no programa montado.

function arquivos(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivos(join(pasta, e.name)) : [join(pasta, e.name)]));
}

describe("a galeria das peças", () => {
  const m = montagem();

  it("mostra todos os grupos de peças e todos os ícones, sem erro", async () => {
    await m.desenhar(<GaleriaDasPecas />);
    for (const g of ["icones", "botoes", "campos", "escolhas", "etiquetas", "vazio", "menus", "janelinhas", "janelas", "avisos", "r5a"]) expect(m.div.querySelector(`[data-grupo="${g}"]`), g).not.toBeNull();
    expect(m.div.querySelectorAll(".ap-galeria__icone").length).toBeGreaterThan(60);
    // os estados forçados: o mouse, o foco e o apertado aparecem em fotos paradas
    for (const f of ["hover", "foco", "apertado"]) expect(m.div.querySelector(`[data-forcar="${f}"]`), f).not.toBeNull();
  });

  it("as peças que flutuam aparecem paradas no palco e sem erro: as seis da R5a, com a busca, as larguras e os dados de exemplo", async () => {
    await m.desenhar(<GaleriaDasPecas />);
    const r5a = m.div.querySelector('[data-grupo="r5a"]')!;
    expect(r5a.querySelectorAll(".ap-galeria__linha").length).toBeGreaterThanOrEqual(7);
    expect(r5a.textContent).toContain("Juntar obras");
    expect(r5a.textContent).toContain("Destravar as obras");
    expect(r5a.textContent).toContain("O modelo APA mudou");
    expect(r5a.textContent).toContain("Um PDF feito para ser guardado por muitos anos");
    expect(r5a.querySelector('[role="menu"][aria-label="Inserir"]')).not.toBeNull();
    // nenhuma peça de verdade fica aberta ao carregar a galeria: só as paradas no palco
    expect(document.body.querySelectorAll(":scope > .ap-menu, :scope > .ap-janela-veu, :scope > .ap-janelinha").length).toBe(0);
  });

  it("o seletor de tema troca o tema da página", async () => {
    await m.desenhar(<GaleriaDasPecas />);
    const escuro = Array.from(m.div.querySelectorAll<HTMLButtonElement>('[role="radio"]')).find((b) => b.textContent === "Escuro")!;
    await m.clicar(escuro);
    expect(document.documentElement.getAttribute("data-tema")).toBe("escuro");
  });

  it("o seletor de contraste liga o “Mais contraste” na página (R25)", async () => {
    await m.desenhar(<GaleriaDasPecas />);
    const botao = (nome: string) => Array.from(m.div.querySelectorAll<HTMLButtonElement>('[role="radio"]')).find((b) => b.textContent === nome)!;
    await m.clicar(botao("Mais contraste"));
    expect(document.documentElement.getAttribute("data-contraste")).toBe("mais");
    await m.clicar(botao("Comum"));
    expect(document.documentElement.hasAttribute("data-contraste")).toBe(false);
  });

  it("só abre no npm run dev: o main.tsx guarda a galeria com import.meta.env.DEV, e nenhum outro arquivo a importa", () => {
    const main = readFileSync("src/main.tsx", "utf-8");
    expect(main).toMatch(/import\.meta\.env\.DEV\s*&&[^)]*galeria-das-pecas/);
    expect(main).toContain('import("./pecas/galeria/GaleriaDasPecas")');
    expect(main).not.toMatch(/^import .*GaleriaDasPecas/m); // nada de import fixo: o pacote do instalador não a leva
    const quemImporta = arquivos("src").filter((a) => /\.tsx?$/.test(a) && !a.includes("/galeria/") && !a.endsWith("galeria.test.tsx") && /GaleriaDasPecas|galeria-das-pecas/.test(readFileSync(a, "utf-8")));
    expect(quemImporta).toEqual(["src/main.tsx"]);
  });

  it("não está em nenhum menu nem janela do programa", () => {
    const telas = arquivos("src/telas").concat(arquivos("src/editor")).filter((a) => /\.tsx$/.test(a) && !a.endsWith(".test.tsx"));
    for (const a of telas) expect(readFileSync(a, "utf-8"), a).not.toMatch(/galeria-das-pecas|GaleriaDasPecas/);
  });
});
