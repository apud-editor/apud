// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Botao } from "./Botao";
import { montagem } from "./montar-no-teste";
import { Vazio } from "./Vazio";
import { LINHAS_DO_FAVO } from "../marca/desenho";

describe("o Vazio", () => {
  const m = montagem();

  it("mostra o título como título de seção e os botões, e os dois desenhos (um por tema) ficam fora do leitor de tela", async () => {
    await m.desenhar(
      <Vazio titulo="Nenhum trabalho ainda">
        <Botao variante="principal" altura={36}>
          Novo trabalho
        </Botao>
      </Vazio>,
    );
    expect(m.div.querySelector("h2")?.textContent).toBe("Nenhum trabalho ainda");
    expect(m.div.querySelectorAll(".ap-vazio__acoes button").length).toBe(1);
    const desenhos = Array.from(m.div.querySelectorAll(".ap-vazio__desenho"));
    expect(desenhos.length).toBe(2);
    expect(desenhos.every((d) => d.getAttribute("aria-hidden") === "true" && d.querySelector("svg"))).toBe(true);
  });

  it("96 px nas telas inteiras (o padrão) e 64 px em colunas; sem botões, não desenha a faixa deles", async () => {
    await m.desenhar(
      <>
        <Vazio titulo="Inteira" />
        <Vazio titulo="Coluna" tamanho={64} nivel={3} />
      </>,
    );
    const [a, b] = Array.from(m.div.querySelectorAll<HTMLElement>(".ap-vazio"));
    expect(a.dataset.tamanho).toBe("96");
    expect(b.dataset.tamanho).toBe("64");
    expect(m.div.querySelector(".ap-vazio__acoes")).toBeNull();
    expect(b.querySelector("h3")).not.toBeNull();
  });

  it("os dois desenhos são os arquivos da marca (as cópias em src/pecas/vazio/ não saem diferentes dos de documentos/)", () => {
    for (const nome of ["vazio-claro.svg", "vazio-escuro.svg"]) {
      const original = readFileSync(`documentos/consulta/reforma-visual/${nome}`, "utf-8");
      const copia = readFileSync(`src/pecas/vazio/${nome}`, "utf-8");
      expect(copia, nome).toBe(original);
    }
  });

  it("o favo do vazio é o da marca, com o anel de 16 pontos no lugar da abelha e o voo sem encostar nele (R16)", () => {
    for (const nome of ["vazio-claro.svg", "vazio-escuro.svg"]) {
      const svg = readFileSync(`src/pecas/vazio/${nome}`, "utf-8");
      expect([...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]), nome).toEqual([...LINHAS_DO_FAVO]);
      const circulos = [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
      const doCentro = circulos.map(([x, y]) => Math.hypot(x - 65.15, y - 73.16));
      doCentro.slice(0, 16).forEach((d) => expect(d).toBeCloseTo(10.74, 1));
      doCentro.slice(16).forEach((d) => expect(d).toBeGreaterThan(10.74 + 1.9));
      expect(circulos.at(-1)).toEqual([141.42, 48.05, 9.6]);
    }
  });
});
