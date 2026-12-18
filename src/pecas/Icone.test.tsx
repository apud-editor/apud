// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import Icone from "./Icone";
import { FUNCOES, NOMES_DE_ICONE } from "./funcoes";
import { TRACOS } from "./tracos";
import { montagem } from "./montar-no-teste";

describe("o Icone", () => {
  const m = montagem();

  it("desenha o traço de 1,5 na grade de 24, com a cor do texto em volta, sem preenchimento", async () => {
    await m.desenhar(<Icone nome="estrutura" />);
    const svg = m.div.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("stroke")).toBe("currentColor");
    expect(svg.getAttribute("stroke-width")).toBe("1.5");
    expect(svg.getAttribute("stroke-linecap")).toBe("round");
    expect(svg.getAttribute("fill")).toBe("none");
    expect(svg.querySelectorAll("path").length).toBeGreaterThan(0);
  });

  it("tem 20 px na tela, 18 px se pedirem e 15 px no cadeado da linha da obra", async () => {
    await m.desenhar(
      <>
        <Icone nome="travado" />
        <Icone nome="travado" tamanho={18} />
        <Icone nome="obra-travada" />
      </>,
    );
    const lados = Array.from(m.div.querySelectorAll("svg")).map((s) => s.getAttribute("width"));
    expect(lados).toEqual(["20", "18", "15"]);
  });

  it("sozinho e com título vira uma imagem com nome; sem título é só enfeite e o leitor de tela o ignora", async () => {
    await m.desenhar(
      <>
        <Icone nome="apagar" titulo="Apagar" />
        <Icone nome="apagar" />
      </>,
    );
    const [com, sem] = Array.from(m.div.querySelectorAll("svg"));
    expect(com.getAttribute("role")).toBe("img");
    expect(com.getAttribute("aria-label")).toBe("Apagar");
    expect(com.getAttribute("aria-hidden")).toBeNull();
    expect(sem.getAttribute("aria-hidden")).toBe("true");
    expect(sem.getAttribute("role")).toBeNull();
  });

  it("todo nome tem traço, e o desenho de cada um tem pelo menos um elemento", async () => {
    for (const nome of NOMES_DE_ICONE) {
      expect(TRACOS[FUNCOES[nome].traco], nome).toBeDefined();
      expect(TRACOS[FUNCOES[nome].traco].length, nome).toBeGreaterThan(0);
    }
  });

  it("desenha os círculos e o retângulo dos desenhados (Preferências, Juntar células)", async () => {
    await m.desenhar(
      <>
        <Icone nome="preferencias" />
        <Icone nome="juntar-celulas" />
      </>,
    );
    const [pref, juntar] = Array.from(m.div.querySelectorAll("svg"));
    expect(pref.querySelectorAll("circle").length).toBe(3);
    expect(juntar.querySelectorAll("rect").length).toBe(1);
  });

  it("a paleta de Aparência (R6h-2) tem cinco pontos cheios, que se veem a 20 px (os de traço da Iconoir sumiam)", async () => {
    await m.desenhar(<Icone nome="aparencia" />);
    const pontos = Array.from(m.div.querySelectorAll("svg circle"));
    expect(pontos.length).toBe(5);
    // Cheios e com o traço de 1,5 em volta: o ponto inteiro tem 2,7 de largura numa grade de 24 (a Iconoir tinha 1,5).
    for (const c of pontos) {
      expect(c.getAttribute("fill")).toBe("currentColor");
      expect(Number(c.getAttribute("r")) * 2 + 1.5).toBeGreaterThan(2.5);
    }
  });
});
