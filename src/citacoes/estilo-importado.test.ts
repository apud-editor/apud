// O estilo CSL importado de uma revista ou universidade (4a-3): ler, conferir,
// achar o pai de um dependente e aceitar o estilo de notas (14d-3), com estilos reais
// do Zotero (testes/estilos).

import { describe, expect, it, vi } from "vitest";

// Ler um estilo grande do Zotero (o Chicago tem 168 KB, a APA 86 KB) leva até meio segundo no
// citeproc-js, e mais numa máquina lenta do GitHub: estes testes leem vários.
vi.setConfig({ testTimeout: 60_000 });
import { estiloDoZotero, estilosDoApud } from "../../scripts/prova-lib";
import {
  ehEstiloDeNotas,
  ESTILOS_DO_APUD,
  estiloParaMontar,
  estilosNecessarios,
  fichaDoEstilo,
  importarEstilo,
  lerEstilosDoArquivo,
  nomeDoEstiloImportado,
} from "./estilo-importado";
import { FORMA_DOS_DADOS } from "./preparar";
import { LIGACOES_DOS_ESTILOS } from "./estilos";

const INDEPENDENTES = [
  "apa.csl",
  "nlm-citation-sequence.csl",
  "ieee.csl",
  "modern-language-association.csl",
  "chicago-author-date.csl",
  "associacao-brasileira-de-normas-tecnicas-ufrgs.csl",
  "elsevier-vancouver-author-date.csl",
];

describe("a ficha de um estilo", () => {
  it("lê o código, o nome, a classe e o tipo da citação dos estilos reais", () => {
    for (const arquivo of INDEPENDENTES) {
      const ficha = fichaDoEstilo(estiloDoZotero(arquivo));
      expect(typeof ficha, arquivo).toBe("object");
      expect(ficha).toMatchObject({ id: `http://www.zotero.org/styles/${arquivo.replace(/\.csl$/, "")}`, classe: "in-text" });
    }
    expect(fichaDoEstilo(estiloDoZotero("apa.csl"))).toMatchObject({ titulo: "APA Style 7th edition", formato: "author-date" });
    expect(fichaDoEstilo(estiloDoZotero("nlm-citation-sequence.csl"))).toMatchObject({ formato: "numeric" });
    expect(fichaDoEstilo(estiloDoZotero("associacao-brasileira-de-normas-tecnicas-note.csl"))).toMatchObject({ classe: "note" });
  });

  it("num dependente, lê o código do pai", () => {
    expect(fichaDoEstilo(estiloDoZotero("dependentes/revista-brasileira-de-ciencias-do-esporte.csl"))).toEqual({
      id: "http://www.zotero.org/styles/revista-brasileira-de-ciencias-do-esporte",
      titulo: "Revista Brasileira de Ciências do Esporte",
      pai: "http://www.zotero.org/styles/elsevier-vancouver-author-date",
      formato: "author-date",
    });
    expect(fichaDoEstilo(estiloDoZotero("dependentes/arquivos-brasileiros-de-cardiologia.csl"))).toMatchObject({ pai: "http://www.zotero.org/styles/nlm-citation-sequence", formato: "numeric" });
  });

  it("recusa, explicando, o que não é um estilo ou está incompleto", () => {
    expect(fichaDoEstilo("<html></html>")).toMatch(/não é um estilo CSL/);
    const apa = estiloDoZotero("apa.csl");
    expect(fichaDoEstilo(apa.replace(/<id>[^<]*<\/id>/, ""))).toMatch(/falta o código/);
    expect(fichaDoEstilo(apa.replace(/<bibliography[\s\S]*<\/bibliography>/, ""))).toMatch(/não monta lista de referências/);
    expect(fichaDoEstilo(apa.replace(/<citation[\s\S]*<\/citation>/, ""))).toMatch(/falta a forma da citação/);
    expect(fichaDoEstilo(apa.replace(/ class="in-text"/, ""))).toMatch(/não diz se a citação vai no texto ou em nota/);
  });
});

describe("importar um estilo", () => {
  it("um independente: o nome vem do código, e a APA do Zotero não se confunde com a do Apud", () => {
    const r = importarEstilo(estiloDoZotero("apa.csl"));
    expect(r.ok && r.estilo.nome).toBe("apa-importado.csl");
    expect(r.ok && r.estilo.estilos.map((e) => e.nome)).toEqual(["apa-importado.csl"]);
    const ieee = importarEstilo(estiloDoZotero("ieee.csl"));
    expect(ieee.ok && ieee.estilo.nome).toBe("ieee.csl");
  });

  it("um dependente vem com o pai; sem ele, ou com outro, é recusado", () => {
    const dependente = estiloDoZotero("dependentes/revista-brasileira-de-ciencias-do-esporte.csl");
    const pai = estiloDoZotero("elsevier-vancouver-author-date.csl");
    const r = importarEstilo(dependente, pai);
    expect(r.ok && r.estilo.estilos.map((e) => e.nome)).toEqual(["revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl"]);
    expect(importarEstilo(dependente)).toEqual({ ok: false, erro: expect.stringMatching(/depende de outro estilo .*elsevier-vancouver-author-date.*que precisa vir junto/) });
    expect(importarEstilo(dependente, estiloDoZotero("apa.csl"))).toEqual({ ok: false, erro: expect.stringMatching(/depende de .*elsevier-vancouver-author-date, e não de .*apa/) });
  });

  it("um estilo de notas entra (14d-3): o Chicago e a ABNT de notas, e o Apud sabe que eles são de notas", () => {
    for (const arquivo of ["chicago-notes-bibliography.csl", "associacao-brasileira-de-normas-tecnicas-note.csl"]) {
      const r = importarEstilo(estiloDoZotero(arquivo));
      if (!r.ok) throw new Error(r.erro);
      expect(r.estilo.ficha.classe).toBe("note");
      expect(ehEstiloDeNotas(r.estilo.estilos[0].conteudo)).toBe(true);
      expect(estiloParaMontar(r.estilo.nome, r.estilo.estilos, [])).toMatchObject({ nome: r.estilo.nome, importado: true });
    }
    expect(ehEstiloDeNotas(estiloDoZotero("ieee.csl"))).toBe(false);
    // Um comentário com class="note" não engana.
    expect(ehEstiloDeNotas('<?xml version="1.0"?><!-- <style class="note"> --><style xmlns="http://purl.org/net/xbiblio/csl" class="in-text">')).toBe(false);
  });

  it("o nome do arquivo sai sem acentos nem barras", () => {
    expect(nomeDoEstiloImportado({ id: "http://www.zotero.org/styles/revista-de-psicologia/" })).toBe("revista-de-psicologia.csl");
    expect(nomeDoEstiloImportado({ id: "urn:Revista Ação Política" })).toBe("urn-revista-acao-politica.csl");
    expect(nomeDoEstiloImportado({ id: "http://x.org/abnt" })).toBe("abnt-importado.csl");
  });
});

describe("o estilo que monta", () => {
  const doApud = estilosDoApud();

  it("os estilos do Apud vêm do programa, sem marcas a menos; um importado vem do modelo", () => {
    expect(ESTILOS_DO_APUD).toEqual(Object.keys(FORMA_DOS_DADOS));
    expect(ESTILOS_DO_APUD).toEqual(Object.keys(LIGACOES_DOS_ESTILOS));
    expect(estiloParaMontar("abnt.csl", [], doApud)).toMatchObject({ nome: "abnt.csl", importado: false });
    const ieee = { nome: "ieee.csl", conteudo: estiloDoZotero("ieee.csl") };
    expect(estiloParaMontar("ieee.csl", [ieee], doApud)).toEqual({ nome: "ieee.csl", conteudo: ieee.conteudo, importado: true });
    // Um estilo pronto (14a-2) vem no Apud: monta sem estar guardado no modelo.
    expect(estiloParaMontar("ieee.csl", [], doApud)).toEqual({ nome: "ieee.csl", conteudo: ieee.conteudo, importado: true });
    expect(estiloParaMontar("revista.csl", [], doApud)).toBe("o estilo revista.csl não está guardado no modelo");
  });

  it("num dependente, quem monta é o pai; sem o pai, o motivo", () => {
    const r = importarEstilo(estiloDoZotero("dependentes/arquivos-brasileiros-de-cardiologia.csl"), estiloDoZotero("nlm-citation-sequence.csl"));
    if (!r.ok) throw new Error(r.erro);
    const [dependente, pai] = r.estilo.estilos;
    expect(estiloParaMontar(dependente.nome, r.estilo.estilos, doApud)).toEqual({ nome: dependente.nome, conteudo: pai.conteudo, importado: true });
    // O pai do Vancouver vem no Apud (14a-2): sem a cópia no modelo, monta com o do programa.
    expect(estiloParaMontar(dependente.nome, [dependente], doApud)).toEqual({ nome: dependente.nome, conteudo: pai.conteudo, importado: true });
    // O pai que não vem no Apud tem de estar no modelo.
    const rbce = importarEstilo(estiloDoZotero("dependentes/revista-brasileira-de-ciencias-do-esporte.csl"), estiloDoZotero("elsevier-vancouver-author-date.csl"));
    if (!rbce.ok) throw new Error(rbce.erro);
    expect(estiloParaMontar(rbce.estilo.nome, rbce.estilo.estilos.slice(0, 1), doApud)).toMatch(/depende de outro .*elsevier-vancouver-author-date.*que não está guardado no modelo/);
  });

  it("só os estilos de que o modelo precisa; o de baixo vale por cima", () => {
    const ieee = { nome: "ieee.csl", conteudo: estiloDoZotero("ieee.csl") };
    const outroIeee = { nome: "ieee.csl", conteudo: ieee.conteudo + " " };
    const mla = { nome: "modern-language-association.csl", conteudo: estiloDoZotero("modern-language-association.csl") };
    expect(estilosNecessarios([ieee, mla, outroIeee], "ieee.csl")).toEqual([outroIeee]);
    expect(estilosNecessarios([ieee, mla], "abnt.csl")).toEqual([]);
    const r = importarEstilo(estiloDoZotero("dependentes/revista-brasileira-de-ciencias-do-esporte.csl"), estiloDoZotero("elsevier-vancouver-author-date.csl"));
    if (!r.ok) throw new Error(r.erro);
    expect(estilosNecessarios([mla, ...r.estilo.estilos], r.estilo.nome)).toEqual(r.estilo.estilos);
  });

  it("os estilos guardados num arquivo são conferidos", () => {
    const ieee = { nome: "ieee.csl", conteudo: estiloDoZotero("ieee.csl") };
    expect(lerEstilosDoArquivo([ieee])).toEqual([ieee]);
    expect(lerEstilosDoArquivo("x")).toBe("os estilos estão estragados");
    expect(lerEstilosDoArquivo([{ nome: "ieee.csl" }])).toBe("um dos estilos está estragado");
    expect(lerEstilosDoArquivo([{ ...ieee, nome: "ieee" }])).toBe("o nome do estilo “ieee” precisa terminar em .csl");
    expect(lerEstilosDoArquivo([{ ...ieee, nome: "apa.csl" }])).toBe("o estilo “apa.csl” tem o nome de um estilo que vem no programa");
    expect(lerEstilosDoArquivo([ieee, ieee])).toBe("o estilo “ieee.csl” aparece duas vezes");
    expect(lerEstilosDoArquivo([{ nome: "x.csl", conteudo: "<p/>" }])).toMatch(/o estilo “x.csl” está estragado: o arquivo não é um estilo CSL/);
  });
});
