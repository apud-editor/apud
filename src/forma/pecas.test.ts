import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoVazio, type PecaDaFolha } from "../documento/modelo";
import { propriedadesComExcecao } from "../modelos/excecoes";
import { elementoDaPeca, faixasDaFolha, faixasDoModelo, textoDaPeca, valorDaPeca } from "./pecas";

const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const dados = {
  ...documentoVazio().dados,
  tipo: "disciplina" as const,
  titulo: "O acolhimento",
  autores: [" Ana Souza ", "", "Bruno Lima"],
  orientador: "Profa. Marta",
  curso: "Psicologia",
  ano: 2026,
};

describe("as peças da capa e da folha de rosto (3c)", () => {
  it("as faixas vêm do modelo: na ABNT, a capa e a folha de rosto da NBR 14724", () => {
    const nomes = (f: ReturnType<typeof faixasDoModelo>) => [f.topo, f.meio, f.pe].map((x) => x.map((p) => (p.tipo === "dado" ? p.campo : p.tipo)).join(", "));
    expect(nomes(faixasDoModelo(abnt, "capa"))).toEqual(["instituicao, curso, autores", "titulo, subtitulo", "cidade, ano"]);
    expect(nomes(faixasDoModelo(abnt, "folhaDeRosto"))).toEqual(["autores", "titulo, subtitulo, natureza, orientador", "cidade, ano"]);
    // A APA herda as faixas do Em branco (a capa dela não sai, mas as faixas existem).
    expect(nomes(faixasDoModelo(apa, "capa"))).toEqual(["instituicao, curso, autores", "titulo, subtitulo", "cidade, ano"]);
    // Arrumadas pela pessoa, valem as dela.
    const arrumadas = { topo: [], meio: [{ tipo: "texto" as const, texto: "x" }], pe: [] };
    expect(faixasDaFolha(abnt, "capa", arrumadas)).toBe(arrumadas);
  });

  it("cada peça tem um elemento, e a forma dela vem dele até a pessoa mudar só nesta peça", () => {
    const natureza: PecaDaFolha = { tipo: "dado", campo: "natureza" };
    expect(elementoDaPeca(natureza)).toBe("abertura.pecas.natureza");
    expect(elementoDaPeca({ tipo: "dado", campo: "autores" })).toBe("abertura.pecas.autor");
    expect(elementoDaPeca({ tipo: "logo", imagem: "x" })).toBe("abertura.pecas.logo");
    expect(valorDaPeca(abnt, natureza, "posição")?.texto).toBe("do meio para a direita");
    expect(valorDaPeca(abnt, natureza, "entrelinha")?.texto).toBe("simples");
    expect(valorDaPeca(abnt, { tipo: "dado", campo: "cidade" }, "posição")?.texto).toBe("centralizada");
    expect(valorDaPeca(abnt, { tipo: "dado", campo: "titulo" }, "destaque")?.texto).toBe("negrito");
    expect(valorDaPeca(abnt, { tipo: "dado", campo: "cidade", excecoes: { posição: "à direita" } }, "posição")?.texto).toBe("à direita");
    expect(propriedadesComExcecao("abertura.pecas.autor")).toEqual(["posição", "afastar", "espaço antes", "destaque", "tamanho"]);
    expect(propriedadesComExcecao("abertura.pecas.logo")).toEqual(["posição", "afastar", "espaço antes", "largura", "largura da segunda logo"]);
  });

  it("o texto da peça: o dado do trabalho, o escrito só aqui, e o escondido na versão sem identificação", () => {
    expect(textoDaPeca({ tipo: "dado", campo: "autores" }, dados, abnt, false)).toEqual({ linhas: ["Ana Souza", "Bruno Lima"], escondida: false, soAqui: false });
    // Em trabalho de disciplina, o rótulo é o do professor.
    expect(textoDaPeca({ tipo: "dado", campo: "orientador" }, dados, abnt, false).linhas).toEqual(["Professor(a): Profa. Marta"]);
    expect(textoDaPeca({ tipo: "dado", campo: "natureza" }, dados, abnt, false).linhas[0]).toContain("Trabalho apresentado ao curso de Psicologia");
    expect(textoDaPeca({ tipo: "dado", campo: "cidade" }, dados, abnt, false).linhas).toEqual([]);
    expect(textoDaPeca({ tipo: "dado", campo: "curso", texto: "\nCURSO DE PSICOLOGIA\nNoturno\n" }, dados, abnt, false)).toEqual({
      linhas: ["CURSO DE PSICOLOGIA", "Noturno"],
      escondida: false,
      soAqui: true,
    });
    expect(textoDaPeca({ tipo: "dado", campo: "autores", texto: "Ana" }, dados, abnt, true)).toEqual({ linhas: [], escondida: true, soAqui: true });
    expect(textoDaPeca({ tipo: "texto", texto: "Volume 1" }, dados, abnt, true).linhas).toEqual(["Volume 1"]);
  });
});
