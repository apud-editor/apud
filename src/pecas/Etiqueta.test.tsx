// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { Etiqueta, MarcaDeEstado, TONS_DA_ETIQUETA } from "./Etiqueta";
import { montagem } from "./montar-no-teste";

describe("a Etiqueta", () => {
  const m = montagem();

  it("tem a cinza, a amarela e a da pasta nas seis cores", () => {
    expect(TONS_DA_ETIQUETA).toEqual(["cinza", "amarela", "pasta-azul", "pasta-verde", "pasta-ambar", "pasta-rosa", "pasta-violeta", "pasta-petroleo"]);
  });

  it("é só texto (não é botão, não tem foco) e o tom vira marca do estilo; cinza é o padrão", async () => {
    await m.desenhar(
      <>
        <Etiqueta>só neste trabalho</Etiqueta>
        <Etiqueta tom="amarela">faltam dados</Etiqueta>
        <Etiqueta tom="pasta-rosa">Mestrado</Etiqueta>
      </>,
    );
    const es = Array.from(m.div.querySelectorAll<HTMLElement>(".ap-etiqueta"));
    expect(es.map((e) => e.dataset.tom)).toEqual(["cinza", "amarela", "pasta-rosa"]);
    expect(es.map((e) => e.textContent)).toEqual(["só neste trabalho", "faltam dados", "Mestrado"]);
    expect(m.div.querySelector("button")).toBeNull();
  });
});

describe("a MarcaDeEstado", () => {
  const m = montagem();

  it("sem clique só informa (um texto); com clique é um botão que abre a janelinha dela", async () => {
    await m.desenhar(
      <>
        <MarcaDeEstado>Obras travadas</MarcaDeEstado>
        <MarcaDeEstado aoClicar={() => {}}>Modelo mudou</MarcaDeEstado>
      </>,
    );
    expect(m.div.querySelectorAll("button").length).toBe(1);
    const botao = m.div.querySelector("button")!;
    expect(botao.getAttribute("aria-haspopup")).toBe("dialog");
    expect(botao.getAttribute("aria-expanded")).toBe("false");
  });

  it("o clique chama a ação; aberta, o leitor de tela ouve que está expandida", async () => {
    const f = vi.fn();
    await m.desenhar(
      <MarcaDeEstado aoClicar={f} aberta>
        Modelo mudou
      </MarcaDeEstado>,
    );
    const b = m.div.querySelector("button")!;
    expect(b.getAttribute("aria-expanded")).toBe("true");
    await m.clicar(b);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("o nome para o leitor de tela pode dizer mais que o texto curto", async () => {
    await m.desenhar(
      <MarcaDeEstado aoClicar={() => {}} nome="O modelo APA mudou: ver o que mudou">
        Modelo mudou
      </MarcaDeEstado>,
    );
    expect(m.div.querySelector("button")!.getAttribute("aria-label")).toBe("O modelo APA mudou: ver o que mudou");
  });
});

describe("a área de clique da MarcaDeEstado (M-76)", () => {
  it("o desenho tem 22 px, e o estilo cresce a área de clique para 24 px (1 px em cima e embaixo)", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/pecas-etiqueta.css", "utf-8");
    expect(css).toMatch(/\.ap-marca-de-estado \{[^}]*height: 22px/);
    expect(css).toMatch(/button\.ap-marca-de-estado::after \{[^}]*inset: -1px 0/);
  });
});
