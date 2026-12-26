// A norma de um trabalho (versão 2, etapa 1c): o modelo com as escolhas do
// trabalho por cima, as regras de citação para o motor e o estilo CSL.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { aplicarAjustes } from "./ajustes";
import { modeloEmbutido, normaEmbutida, normasEmbutidas, perfilEmbutido } from "./embutidos";
import { valorEfetivo } from "./herdar";
import { nomeDoModelo } from "./norma";

const texto = (m: ReturnType<typeof carregarModelo>, el: string, prop: string) => valorEfetivo(m, el, prop)?.texto;

describe("escolhas do trabalho por cima do modelo", () => {
  const abnt = carregarModelo("abnt.txt");
  const apa = carregarModelo("apa.txt");

  it("uma regra ajustável muda só neste trabalho, com a mesma situação", () => {
    const { modelo, mensagens } = aplicarAjustes(abnt, { "Texto › fonte": "Arial", "Títulos › Nível 2 › destaque": "negrito, sublinhado" });
    expect(mensagens).toEqual([]);
    expect(valorEfetivo(modelo!, "paragrafo", "fonte")).toMatchObject({ texto: "Arial", origem: "configurações do trabalho", de: "este trabalho", situacao: { tipo: "ajustavel" } });
    expect(texto(modelo!, "titulos.nivel2", "destaque")).toBe("negrito, sublinhado");
    // O modelo de entrada não muda.
    expect(texto(abnt, "paragrafo", "fonte")).toBe("Times New Roman");
  });

  it("uma escolha de citação vai para Citações e referências, e a ponte a entrega ao motor", () => {
    const norma = carregarNorma("abnt.txt", { "estilo, prenomes": "iniciais" });
    expect(norma.perfil.regras.get("estilo, prenomes")?.texto).toBe("iniciais");
    expect(norma.csl).not.toBe(carregarNorma("abnt.txt").csl);
  });

  it("na APA, a fonte é escolhida em par (fonte e tamanho)", () => {
    const { modelo } = aplicarAjustes(apa, { "Texto › fonte e tamanho": "Arial 11 pt" });
    expect(texto(modelo!, "texto", "fonte")).toBe("Arial");
    expect(texto(modelo!, "pagina.numero", "tamanho")).toBe("11 pt");
    expect(modelo!.atalhos.get("texto")?.get("fonte e tamanho")?.texto).toBe("Arial 11 pt");
    // Um par fora das opções da APA (etapa 3b) é aceito, com aviso de que o trabalho sai da norma.
    const fora = aplicarAjustes(apa, { "Texto › fonte e tamanho": "Arial 12 pt" });
    expect(texto(fora.modelo!, "texto", "tamanho")).toBe("12 pt");
    expect(fora.mensagens.map((m) => [m.gravidade, m.texto])).toEqual([
      ["aviso", "“Texto › fonte e tamanho”: A APA oferece “Times New Roman 12 pt”, “Arial 11 pt”, “Calibri 11 pt”, “Georgia 11 pt”, “Aptos 12 pt” e “Latin Modern 10 pt”. Com “Arial 12 pt”, o trabalho sai da norma neste ponto."],
    ]);
  });

  it("recusa regra fixa, regra que não existe e valor fora do tipo, e aí não aplica nada", () => {
    const r = aplicarAjustes(abnt, { "Texto › fonte menor": "11 pt", "regra inventada": "x", "Texto › recuo da primeira linha": "muito", "Elemento › inventado": "x", "Texto › fonte": "Arial" });
    expect(r.modelo).toBeUndefined();
    expect(r.mensagens.map((m) => m.texto)).toEqual([
      "“Texto › fonte menor”: essa regra é fixa na norma e não pode ser trocada nas configurações do trabalho.",
      "“regra inventada”: essa regra não existe no modelo.",
      expect.stringMatching(/^“Texto › recuo da primeira linha”: .*precisa ser/),
      "“Elemento › inventado”: essa regra não existe no modelo.",
    ]);
  });

  it("a aparência fixa na norma muda com aviso (o trabalho sai da norma); a escolha vale", () => {
    const r = aplicarAjustes(abnt, { "Texto › entrelinha": "duplo", "Parágrafo › alinhamento": "centralizado" });
    expect(r.mensagens).toEqual([
      {
        gravidade: "aviso",
        texto: "“Texto › entrelinha”: A ABNT pede “1,5” (NBR 14724:2024). Com “duplo”, o trabalho sai da norma neste ponto.",
      },
    ]);
    expect(texto(r.modelo!, "paragrafo", "entrelinha")).toBe("duplo");
    // O Parágrafo segue o alinhamento do Texto, que é ajustável na ABNT: muda sem aviso.
    expect(valorEfetivo(r.modelo!, "paragrafo", "alinhamento")).toMatchObject({ texto: "centralizado", de: "este trabalho", situacao: { tipo: "ajustavel" } });
    expect(texto(r.modelo!, "texto", "alinhamento")).toBe("justificado");
    const norma = carregarNorma("abnt.txt", { "Texto › entrelinha": "duplo" });
    expect(norma.problemas).toEqual([]);
    expect(norma.avisos).toHaveLength(1);
  });

  it("na APA, a fonte sozinha não se troca: só o par fonte e tamanho", () => {
    expect(aplicarAjustes(apa, { "Texto › fonte": "Arial" }).mensagens.map((m) => m.texto)).toEqual([
      "“Texto › fonte”: essa regra é fixa na norma e não pode ser trocada nas configurações do trabalho.",
    ]);
  });
});

describe("modelos que vêm no programa", () => {
  it("as normas são ABNT e APA (o Em branco ainda não aparece)", () => {
    expect(normasEmbutidas().sort()).toEqual(["ABNT", "APA"]);
  });

  it("a norma embutida tem o modelo, as regras de citação e o CSL; escolhas com erro voltam como problemas", () => {
    const n = normaEmbutida("ABNT", { "estilo, prenomes": "iniciais" });
    expect(n.problemas).toEqual([]);
    expect(nomeDoModelo(n.modelo)).toBe(`ABNT, revisão ${modeloEmbutido("ABNT").identificacao.revisao}`);
    expect(n.perfil.identificacao).toMatchObject({ perfil: "ABNT", versao: "2025", revisao: modeloEmbutido("ABNT").identificacao.revisao });
    expect(n.csl).toContain("<style");
    const errada = normaEmbutida("APA", { "estilo, prenomes": "talvez" });
    expect(errada.problemas).toHaveLength(1);
    expect(errada.perfil.regras.get("estilo, prenomes")?.texto).toBe("iniciais");
    expect(perfilEmbutido("APA").regras.get("citação, rótulo de várias páginas")?.texto).toBe("pp.");
    expect(() => modeloEmbutido("Vancouver")).toThrow("o programa não tem o modelo Vancouver");
  });
});
