// Etapa 3g-2: a janelinha essencial das Referências, do glossário e das partes:
// só "Começar em página nova" (o resto fica no painel completo).

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { carregarModelo } from "../../scripts/prova-lib";
import { editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { blocoAjustavel, desteBloco, escreverSoEste, linhasDaJanelinha, nomeDoBloco, quadroDosValores } from "./janelinha";
import { nomeDoAlvo } from "./PainelDoCursor";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const no = (b: Bloco) => NoPM.fromJSON(esquema, editorDosBlocos([b])).firstChild!;
const t = (texto: string) => [{ texto }];

describe("a janelinha das partes de depois do texto", () => {
  it("as Referências, o glossário, o apêndice e o anexo têm janelinha, com o nome e o gênero certos", () => {
    const blocos = [no({ tipo: "referencias" }), no({ tipo: "glossario", termos: [] }), no({ tipo: "apendice", trechos: t("A") }), no({ tipo: "anexo", trechos: t("B") })].map(blocoAjustavel);
    expect(blocos.map((b) => b && b.elemento)).toEqual(["referencias", "depois.glossario", "depois.apendice", "depois.anexo"]);
    expect(blocos.map((b) => nomeDoBloco(b!))).toEqual(["Lista de referências", "Glossário", "Apêndice", "Anexo"]);
    expect(blocos.map((b) => desteBloco(b!))).toEqual(["desta lista de referências", "deste glossário", "deste apêndice", "deste anexo"]);
  });

  it("só tem a linha “Começar em página nova”; nas Referências, com o “menos em artigo” da ABNT", () => {
    const refs = blocoAjustavel(no({ tipo: "referencias" }))!;
    const linhas = linhasDaJanelinha(abnt, "tcc", refs, "este");
    expect(linhas.map((l) => l.rotulo)).toEqual(["Começar em página nova"]);
    expect(linhas[0].opcoes.map((o) => [o.rotulo, o.ativa])).toEqual([
      ["Sim", false],
      ["Não", false],
      ["Menos em artigo", true],
    ]);
    // Na APA, as Referências sempre em página nova.
    expect(linhasDaJanelinha(apa, "tcc", refs, "este")[0].opcoes.find((o) => o.ativa)!.rotulo).toBe("Sim");
    // O apêndice só tem sim e não.
    const ap = blocoAjustavel(no({ tipo: "apendice", trechos: t("A") }))!;
    expect(linhasDaJanelinha(abnt, "tcc", ap, "este")[0].opcoes.map((o) => o.rotulo)).toEqual(["Sim", "Não"]);
  });

  it("o apêndice e o anexo têm a chave “Folha que separa” (3n-4b), e as Referências e o glossário não", () => {
    const ap = blocoAjustavel(no({ tipo: "apendice", trechos: t("A") }))!;
    const an = blocoAjustavel(no({ tipo: "anexo", trechos: t("B") }))!;
    for (const [b, rotulo] of [[ap, "Folha que separa os apêndices"], [an, "Folha que separa os anexos"]] as const) {
      const linhas = linhasDaJanelinha(abnt, "tcc", b, "este");
      expect(linhas.map((l) => l.rotulo)).toEqual(["Começar em página nova", rotulo, b.tipo === "anexo" ? "Maiúsculas nos anexos" : "Maiúsculas nos apêndices"]);
      const chaveDaFolha = linhas[1];
      expect(chaveDaFolha.forma).toBe("chave");
      // Desligada de início; ligar escreve "sim" (e a chave mostra "ligada" depois).
      expect(chaveDaFolha.opcoes[0].ativa).toBe(false);
      expect(chaveDaFolha.opcoes[0].escrita).toEqual([["folha que separa", "sim"]]);
      // A regra não tem "só este": a escolha vai sempre para "todos os iguais", mesmo com "Aplicar a: este".
      expect(chaveDaFolha.opcoes[0].todosEm).toBe(b.elemento);
    }
    for (const b of [blocoAjustavel(no({ tipo: "referencias" }))!, blocoAjustavel(no({ tipo: "glossario", termos: [] }))!]) {
      expect(linhasDaJanelinha(abnt, "tcc", b, "este").map((l) => l.rotulo)).toEqual(["Começar em página nova"]);
    }
  });

  it("escolher “Não” grava o “só este” no bloco e o quadro da barra diz “sem página nova”", () => {
    const ap = blocoAjustavel(no({ tipo: "apendice", trechos: t("A") }))!;
    const r = escreverSoEste(abnt, ap, [["página nova", "não"]]);
    expect(r.ok && r.excecoes).toEqual({ "página nova": "não" });
    expect(quadroDosValores(abnt, "tcc", ap)).toBe("No PDF: Apêndice · página nova");
    expect(quadroDosValores(abnt, "tcc", { ...ap, excecoes: { "página nova": "não" } })).toBe("No PDF: Apêndice · sem página nova");
    expect(quadroDosValores(abnt, "tcc", blocoAjustavel(no({ tipo: "referencias" })))).toBe("No PDF: Lista de referências · página nova (menos em artigo)");
  });

  it("o painel completo dá nome a eles", () => {
    expect(nomeDoAlvo("depois.glossario")).toEqual({ nome: "Glossário", frase: "este glossário" });
    expect(nomeDoAlvo("depois.apendice").frase).toBe("este apêndice");
    expect(nomeDoAlvo("depois.anexo").nome).toBe("Anexo");
  });
});

describe("3n-4c: as maiúsculas do apêndice e do anexo no ⚙", () => {
  it("“No título todo” ou “Só no rótulo”: escreve em todos os iguais, qualquer que seja o “Aplicar a”", () => {
    for (const [tipo, rotulo] of [["apendice", "Maiúsculas nos apêndices"], ["anexo", "Maiúsculas nos anexos"]] as const) {
      const b = blocoAjustavel(no({ tipo, trechos: t("A") }))!;
      const l = linhasDaJanelinha(abnt, "tcc", b, "este").find((x) => x.rotulo === rotulo)!;
      expect(l.opcoes.map((o) => [o.rotulo, o.escrita, o.todosEm])).toEqual([
        ["No título todo", [["maiúsculas", "no título todo"]], b.elemento],
        ["Só no rótulo", [["maiúsculas", "só no rótulo"]], b.elemento],
      ]);
      // A ABNT escreve o título todo em maiúsculas (NBR 14724:2024, 4.2.3.3).
      expect(l.opcoes.filter((o) => o.ativa).map((o) => o.rotulo)).toEqual(["No título todo"]);
    }
  });

  it("as Referências e o glossário não têm a linha", () => {
    for (const bloco of [no({ tipo: "referencias" }), no({ tipo: "glossario", termos: [] })]) {
      expect(linhasDaJanelinha(abnt, "tcc", blocoAjustavel(bloco)!, "este").map((l) => l.rotulo)).toEqual(["Começar em página nova"]);
    }
  });
});


describe("a janelinha do índice remissivo (3n-4c-2)", () => {
  it("o índice tem janelinha, com o nome e o gênero certos (“este índice”)", () => {
    const b = blocoAjustavel(no({ tipo: "indice", lista: "todos" }))!;
    expect(b.elemento).toBe("depois.indice");
    expect(nomeDoBloco(b)).toBe("Índice remissivo");
    expect(desteBloco(b)).toBe("deste índice");
    expect(nomeDoAlvo("depois.indice")).toMatchObject({ nome: "Índice remissivo", frase: "este índice" });
  });

  it("só tem a linha “Começar em página nova” (sim | não); a lista e as remissivas ficam na barra do bloco", () => {
    const b = blocoAjustavel(no({ tipo: "indice", lista: "nomes" }))!;
    const linhas = linhasDaJanelinha(abnt, "tcc", b, "este");
    expect(linhas.map((l) => l.rotulo)).toEqual(["Começar em página nova"]);
    expect(linhas[0].opcoes.map((o) => o.rotulo)).toEqual(["Sim", "Não"]);
    // Com “Só este”, escreve só neste índice (a exceção “página nova” já era do formato).
    const r = escreverSoEste(abnt, b, [["página nova", "não"]]);
    expect(r.ok).toBe(true);
  });

  it("o quadro dos valores diz “No PDF: Índice remissivo · …”", () => {
    const b = blocoAjustavel(no({ tipo: "indice", lista: "todos" }))!;
    expect(quadroDosValores(abnt, "tcc", b)).toMatch(/^No PDF: Índice remissivo · /);
  });
});
