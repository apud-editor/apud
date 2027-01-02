// A norma de um trabalho (versão 2, etapa 1c): o modelo com as escolhas do
// trabalho por cima, as regras de citação para o motor e o estilo CSL.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { aplicarAjustes } from "./ajustes";
import { estilosEmbutidos, modeloEmbutido, normaEmbutida, normasEmbutidas, perfilEmbutido } from "./embutidos";
import { valorEfetivo } from "./herdar";
import { nomeDoModelo, normaDoTrabalho } from "./norma";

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

  it("“fonte e tamanho” é só um jeito de escrever: vira a letra e o tamanho, cada um por si (R22b)", () => {
    const { modelo, mensagens } = aplicarAjustes(apa, { "Texto › fonte e tamanho": "Arial 11 pt" });
    expect(mensagens).toEqual([]);
    expect(texto(modelo!, "texto", "fonte")).toBe("Arial");
    expect(texto(modelo!, "pagina.numero", "tamanho")).toBe("11 pt");
    expect(modelo!.atalhos.get("texto")?.get("fonte e tamanho")).toBeUndefined();
    expect(valorEfetivo(modelo!, "texto", "fonte")).toMatchObject({ de: "este trabalho", situacao: { tipo: "ajustavel" } });
  });

  it("uma escolha que não vale não derruba as outras: as boas valem, e cada ruim volta com o motivo (R27o-4)", () => {
    const r = aplicarAjustes(abnt, { "Citação › inventada": "x", "citação, separador entre autores": "um qualquer", "regra inventada": "x", "Texto › recuo da primeira linha": "muito", "Elemento › inventado": "x", "Texto › fonte": "Arial", "Texto › entrelinha": "duplo" });
    expect(r.recusadas).toEqual(["Citação › inventada", "citação, separador entre autores", "regra inventada", "Texto › recuo da primeira linha", "Elemento › inventado"]);
    expect(r.mensagens.filter((m) => m.gravidade === "erro").map((m) => m.texto)).toEqual([
      "“Citação › inventada”: essa regra não existe no modelo.",
      "“citação, separador entre autores”: essa regra é fixa na norma e não pode ser trocada nas configurações do trabalho.",
      "“regra inventada”: essa regra não existe no modelo.",
      expect.stringMatching(/^“Texto › recuo da primeira linha”: .*precisa ser/),
      "“Elemento › inventado”: essa regra não existe no modelo.",
    ]);
    expect([texto(r.modelo, "texto", "fonte"), texto(r.modelo, "texto", "entrelinha"), texto(r.modelo, "texto", "recuo da primeira linha")]).toEqual(["Arial", "duplo", texto(abnt, "texto", "recuo da primeira linha")]);
    const norma = normaDoTrabalho(abnt, estilosEmbutidos(), { "regra inventada": "x", "Texto › fonte": "Arial" });
    expect(norma.problemas.map((m) => m.texto)).toEqual(["“regra inventada”: essa regra não existe no modelo."]);
    expect(texto(norma.modelo, "texto", "fonte")).toBe("Arial");
  });

  it("a montagem fixa na norma muda como a aparência, com o mesmo aviso (R27o-4)", () => {
    const r = aplicarAjustes(abnt, { "Ilustrações › Identificação › separador": "ponto" });
    expect(r.recusadas).toEqual([]);
    expect(r.mensagens).toEqual([{ gravidade: "aviso", texto: expect.stringMatching(/^“Ilustrações › Identificação › separador”: A ABNT pede “meia-risca” \(.*\)\. Com “ponto”, o trabalho sai da norma neste ponto\.$/) }]);
    expect(texto(r.modelo, "ilustracoes.identificacao", "separador")).toBe("ponto");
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

  it("na APA, a letra e o tamanho se trocam cada um sozinho, sem aviso (R22b)", () => {
    const letra = aplicarAjustes(apa, { "Texto › fonte": "Arial" });
    expect(letra.mensagens).toEqual([]);
    expect([texto(letra.modelo!, "texto", "fonte"), texto(letra.modelo!, "texto", "tamanho")]).toEqual(["Arial", "12 pt"]);
    const tamanho = aplicarAjustes(apa, { "Texto › tamanho": "14 pt" });
    expect(tamanho.mensagens).toEqual([]);
    expect([texto(tamanho.modelo!, "texto", "fonte"), texto(tamanho.modelo!, "texto", "tamanho")]).toEqual(["Times New Roman", "14 pt"]);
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
