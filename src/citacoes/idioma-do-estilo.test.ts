// A lista e as citações no idioma do trabalho (3n-3a; ideia 14 da decisão 37).
// Em português, a norma sai igual, letra por letra; em outro idioma, o
// citeproc-js monta com os termos do idioma, e as palavras do modelo e do Apud
// saem traduzidas pela tabela de Idiomas.

import { describe, expect, it } from "vitest";
import { carregarNorma, documentoDeProva } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import type { Referencia } from "../documento/modelo";
import { naListaDoTrabalho } from "../forma/abertura-na-lista";
import { estiloNoIdioma, idiomaDoEstilo } from "./idioma-do-estilo";
import { prepararReferencias } from "./preparar";

const tabela = new Map([
  ["versão", "Version"],
  ["in", "In"],
  ["p.", "p."],
]);
const naTabela = (p: string) => tabela.get(p.toLowerCase());

describe("o idioma dentro do estilo", () => {
  const csl = `<?xml version="1.0"?>
<style xmlns="http://purl.org/net/xbiblio/csl" default-locale="pt-BR">
  <info><title>X</title></info>
  <locale xml:lang="pt-BR">
    <terms>
      <term name="in">In</term>
      <term name="editor" form="short"><single>org.</single><multiple>org.</multiple></term>
      <term name="page" form="short"><single>p.</single><multiple>p.</multiple></term>
      <term name="page-range-delimiter">-</term>
    </terms>
  </locale>
  <macro name="v"><text value="Versão"/><text value="[S. l.]"/></macro>
</style>`;

  it("sem a marca, o estilo é do pt-BR (o de sempre)", () => {
    expect(idiomaDoEstilo(csl)).toBe("pt-BR");
  });

  it("a marca vai logo depois do <style>, e o motor a lê", () => {
    const noIdioma = estiloNoIdioma(csl, "en-US", naTabela);
    expect(idiomaDoEstilo(noIdioma)).toBe("en-US");
    expect(noIdioma).toMatch(/<style [^>]*>\n {2}<!-- idioma do trabalho: en-US -->/);
  });

  it("as palavras escritas no estilo se traduzem; as que a tabela não tem (o latim) ficam", () => {
    const noIdioma = estiloNoIdioma(csl, "en-US", naTabela);
    expect(noIdioma).toContain('<text value="Version"/>');
    expect(noIdioma).toContain('<text value="[S. l.]"/>');
  });

  it("os termos do bloco do pt-BR que a tabela conhece (e os sem letras) vão para um bloco do idioma; os outros ficam com os do idioma", () => {
    const noIdioma = estiloNoIdioma(csl, "en-US", naTabela);
    const bloco = noIdioma.match(/<locale xml:lang="en-US">([\s\S]*?)<\/locale>/)?.[1] ?? "";
    expect(bloco).toContain('<term name="in">In</term>');
    expect(bloco).toContain('<term name="page" form="short"><single>p.</single><multiple>p.</multiple></term>');
    expect(bloco).toContain('<term name="page-range-delimiter">-</term>');
    expect(bloco).not.toContain("org.");
    // O bloco do pt-BR continua lá, como estava.
    expect(noIdioma).toContain('<locale xml:lang="pt-BR">');
  });
});

describe("a norma do trabalho no idioma", () => {
  it("em português (e num código que o Apud não conhece), o estilo e as regras saem iguais aos de sempre", () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const sempre = carregarNorma(arquivo);
      for (const idioma of ["pt-BR", "ru", undefined]) {
        const n = carregarNorma(arquivo, {}, idioma);
        expect(n.csl).toBe(sempre.csl);
        expect(n.idioma).toBe("pt-BR");
        expect([...n.perfil.regras.values()].map((r) => r.texto)).toEqual([...sempre.perfil.regras.values()].map((r) => r.texto));
      }
    }
  });

  it("em inglês, as regras de citação saem traduzidas, e o estilo leva o idioma", () => {
    const n = carregarNorma("abnt.txt", {}, "en");
    expect(n.idioma).toBe("en-US");
    expect(idiomaDoEstilo(n.csl)).toBe("en-US");
    expect(n.perfil.regras.get("citação, destaque seu")?.texto).toBe("emphasis added");
    expect(n.perfil.regras.get("estilo, rótulo do endereço")?.texto).toBe("Available at:");
    // O modelo das telas fica em português.
    expect(n.modelo.traducao).toBeUndefined();
  });

  it("os rótulos que o Apud escreve nas referências: os papéis da ABNT e os colchetes da APA", () => {
    const filme = { id: "f", tipo: "filme-e-video", subtipo: "filme", autores: [], titulo: "Central do Brasil", data: { ano: 1998 }, papeis: { diretor: [{ sobrenome: "Salles", prenomes: "Walter" }] } } as unknown as Referencia;
    const abnt = (idioma?: string) => JSON.stringify(prepararReferencias([filme], carregarNorma("abnt.txt", {}, idioma).perfil));
    expect(abnt()).toContain("Direção: Walter Salles");
    expect(abnt("en")).toContain("Director: Walter Salles");
    expect(abnt("de")).toContain("Regie: Walter Salles");
    const apa = (idioma?: string) => prepararReferencias([filme], carregarNorma("apa.txt", {}, idioma).perfil).f.genre;
    expect(apa()).toBe("Filme");
    expect(apa("en")).toBe("Film");
  });
});

describe("o documento de prova em outro idioma", () => {
  const { documento } = documentoDeProva();
  const codigo = (arquivo: string, idioma: string) => {
    const n = carregarNorma(arquivo, {}, idioma);
    return documentoParaTypstComLista(naListaDoTrabalho({ ...documento, dados: { ...documento.dados, idioma } }, n.modelo), n.modelo, { titulo: "Prova", csl: n.csl });
  };

  it("ABNT em inglês: a lista com os termos do inglês, o “In” e o “p.” da ABNT, as citações com “and” e “emphasis added”", () => {
    const c = codigo("abnt.txt", "en");
    expect(c).toContain("[REFERENCES]");
    expect(c).toContain("[CONTENTS]");
    expect(c).toMatch(/Available at: /);
    expect(c).toMatch(/Accessed on: 3 July 2024/);
    expect(c).toMatch(/#emph\[#"In"\]#": MELO, Rui; NUNES, Sara \(eds\.\)/);
    expect(c).toMatch(/Artmed, 2021\. p\. 9-30\./);
    expect(c).toContain("emphasis added");
    expect(c).not.toMatch(/Disponível em|Acesso em|grifo nosso/);
  });

  it("APA em inglês: References, Table, Figure, “as cited in” e “n.d.”", () => {
    const c = codigo("apa.txt", "en");
    for (const p of ["References", "Table 1", "Figure 1", "as cited in", "n.d."]) expect(c).toContain(p);
    expect(c).not.toMatch(/Referências|Tabela 1|como citado em|s\.d\./);
  });

  it("ABNT em alemão: “S.” na página, os termos do alemão e o “Hervorhebung”", () => {
    const c = codigo("abnt.txt", "de");
    expect(c).toMatch(/S\. [0-9]/);
    expect(c).toContain("Verfügbar unter");
    expect(c).toContain("LITERATURVERZEICHNIS");
  });

  it("ABNT em francês: o espaço fixo antes dos dois-pontos", () => {
    const c = codigo("abnt.txt", "fr");
    expect(c).toContain("Source \\:");
    expect(c).toContain("Disponible sur :");
  });
});
