// Parte 4a-3: o modelo com um estilo CSL importado (decisões 9, 10 e 17). O
// modelo da pessoa guarda o estilo e, num dependente, o pai (.apudmodelo); o
// trabalho leva uma cópia dos dois (.apud versão 22); o recuo da lista segue o
// estilo; só valem as mudanças que o modelo pede; o estilo de notas entra (14d-3).

import { comOsResumosDeAntes } from "../arquivos/resumos-para-os-testes";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

// Ler um estilo grande do Zotero (o Chicago tem 168 KB, a APA 86 KB) leva até meio segundo no
// citeproc-js, e mais numa máquina lenta do GitHub: estes testes leem vários.
vi.setConfig({ testTimeout: 60_000 });
import { documentoDeProva, naLista, estiloDoZotero, estilosDoApud, modeloComEstiloDoZotero, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { importarEstilo } from "../citacoes/estilo-importado";
import { formaDosDados } from "../citacoes/preparar";
import { textoDaReferencia } from "../citacoes/lista";
import { listaDoTrabalho, documentoParaTypstComLista } from "../conversor/com-lista";
import { recuoDaListaEmCm } from "../forma/referencias";
import { comCitacoesDe, comEstiloImportado, escreverArquivoDeModelo, lerArquivoDeModelo, modeloAPartirDe, VERSAO_DO_ARQUIVO_DE_MODELO } from "./arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "./conferir";
import { conferirModelosDaPessoa } from "./da-pessoa";
import { valorEfetivo } from "./herdar";
import { normaDoTrabalho } from "./norma";
import type { ModeloResolvido } from "./tipos";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const resolvidos = conferirModelos(doApud);
const doApudPeloNome = (nome: string) => resolvidos.find((r) => r.resolvido?.identificacao.nome === nome)!.resolvido!;
const abnt = doApudPeloNome("ABNT");
const apa = doApudPeloNome("APA");
const estilos = estilosDoApud();

const RBCE = "dependentes/revista-brasileira-de-ciencias-do-esporte.csl";
const PAI_DA_RBCE = "elsevier-vancouver-author-date.csl";

/** Um trabalho com o documento de prova (as citações e a lista) e um modelo. */
const trabalhoCom = (modelo: ModeloResolvido): Trabalho => ({ nome: "Prova", modelo, ajustes: {}, criadoEm: "", modificadoEm: "", documento: naLista(documentoDeProva().documento, modelo) });

describe("o modelo da pessoa com um estilo importado (.apudmodelo versão 2)", () => {
  it("guarda o estilo e o pai, escreve a regra “estilo csl” e o recuo “como no estilo”", () => {
    const { arquivo, modelo } = modeloComEstiloDoZotero("apa.txt", RBCE, PAI_DA_RBCE);
    const json = JSON.parse(arquivo);
    expect(json.versao).toBe(VERSAO_DO_ARQUIVO_DE_MODELO);
    expect(json.versao).toBe(31);
    expect(json.modelo.estilos.map((e: { nome: string }) => e.nome)).toEqual(["revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl"]);
    expect(json.modelo.estilos[1].conteudo).toBe(estiloDoZotero(PAI_DA_RBCE));
    expect(json.modelo.valores.citacoes["estilo csl"]).toEqual({ valor: "revista-brasileira-de-ciencias-do-esporte.csl", origem: "estilo importado: Revista Brasileira de Ciências do Esporte" });
    expect(json.modelo.valores.referencias["recuo das linhas seguintes"]).toEqual({ valor: "como no estilo", origem: "estilo importado: Revista Brasileira de Ciências do Esporte", situacao: "ajustável" });
    // Somado: o estilo e o pai vêm junto; a forma da página continua a da APA.
    expect(modelo.estilos?.map((e) => e.nome)).toEqual(["revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl"]);
    expect(valorEfetivo(modelo, "texto", "entrelinha")?.texto).toBe(valorEfetivo(apa, "texto", "entrelinha")?.texto);
    // Lido de novo, igual.
    const lido = lerArquivoDeModelo(arquivo);
    expect(lido.ok && escreverArquivoDeModelo(lido.modelo)).toBe(arquivo);
  });

  it("um arquivo da versão 1 (4a-2) abre como está; o estilo estragado é recusado, sem mexer no arquivo", () => {
    const { arquivo } = modeloComEstiloDoZotero("apa.txt", "ieee.csl");
    const j = JSON.parse(arquivo);
    const ler = (mudar: (x: typeof j) => void) => {
      const x = structuredClone(j);
      mudar(x);
      return lerArquivoDeModelo(JSON.stringify(x));
    };
    expect(ler((x) => (x.versao = 1)).ok).toBe(true);
    expect(ler((x) => (x.modelo.estilos[0].conteudo = "<p/>"))).toEqual({ ok: false, erro: expect.stringMatching(/o modelo está estragado: o estilo “ieee.csl” está estragado/) });
    expect(ler((x) => (x.modelo.estilos[0].nome = "abnt.csl"))).toEqual({ ok: false, erro: "o modelo está estragado: o estilo “abnt.csl” tem o nome de um estilo que vem no programa" });
  });

  it("a conferência recusa o estilo que não está guardado, o dependente sem o pai; o estilo de notas entra (14d-3)", () => {
    const base = modeloAPartirDe(apa, "Revista Z", { codigo: "m-1a1a1a1a1a1a", data: "01/12/2026" });
    const conferir = (m: ReturnType<typeof modeloAPartirDe>) => conferirModelosDaPessoa(doApud, [{ nome: "z.apudmodelo", conteudo: escreverArquivoDeModelo(m) }])[0];
    const ieee = importarEstilo(estiloDoZotero("ieee.csl"));
    if (!ieee.ok) throw new Error(ieee.erro);
    const semOEstilo = { ...comEstiloImportado(base, ieee.estilo), estilos: [] };
    expect(conferir(semOEstilo).mensagens).toEqual([{ gravidade: "erro", texto: "o estilo ieee.csl não está guardado no modelo" }]);
    const rbce = importarEstilo(estiloDoZotero(RBCE), estiloDoZotero(PAI_DA_RBCE));
    if (!rbce.ok) throw new Error(rbce.erro);
    const semOPai = comEstiloImportado(base, { ...rbce.estilo, estilos: rbce.estilo.estilos.slice(0, 1) });
    expect(conferir(semOPai).mensagens[0].texto).toMatch(/depende de outro .*elsevier-vancouver-author-date.*não está guardado no modelo/);
    // O estilo de notas entra desde a 14d-3.
    const notas = { nome: "abnt-notas.csl", conteudo: estiloDoZotero("associacao-brasileira-de-normas-tecnicas-note.csl") };
    const deNotas = comEstiloImportado(base, { nome: notas.nome, ficha: { id: "x", titulo: "ABNT notas" }, estilos: [notas] });
    expect(conferir(deNotas).mensagens).toEqual([]);
    expect(conferir(comEstiloImportado(base, ieee.estilo)).resolvido).toBeDefined();
  });

  it("o modelo de baixo herda o estilo; a peça das citações traz o estilo do modelo de onde vem", () => {
    const { arquivo } = modeloComEstiloDoZotero("apa.txt", "ieee.csl", undefined, "Revista IEEE");
    const deBaixo = modeloAPartirDe({ ...apa, identificacao: { ...apa.identificacao, id: "m-0e0e0e0e0e0e", nome: "Revista IEEE", revisao: 1 } }, "Cópia da pessoa", { codigo: "m-2b2b2b2b2b2b", data: "01/12/2026" });
    const comPeca = comCitacoesDe(modeloAPartirDe(abnt, "ABNT com o IEEE", { codigo: "m-3c3c3c3c3c3c", data: "01/12/2026" }), { ...apa, identificacao: { ...apa.identificacao, id: "m-0e0e0e0e0e0e", nome: "Revista IEEE", revisao: 1 } });
    const r = conferirModelosDaPessoa(doApud, [
      { nome: "ieee.apudmodelo", conteudo: arquivo },
      { nome: "copia.apudmodelo", conteudo: escreverArquivoDeModelo(deBaixo) },
      { nome: "peca.apudmodelo", conteudo: escreverArquivoDeModelo(comPeca) },
    ]);
    for (const m of r) {
      expect(m.mensagens, m.arquivo).toEqual([]);
      expect(m.resolvido?.estilos?.map((e) => e.nome), m.arquivo).toEqual(["ieee.csl"]);
      expect(valorEfetivo(m.resolvido!, "citacoes", "estilo csl")?.texto).toBe("ieee.csl");
    }
    // Na peça, a forma da página continua a da ABNT.
    expect(valorEfetivo(r[2].resolvido!, "texto", "entrelinha")?.texto).toBe(valorEfetivo(abnt, "texto", "entrelinha")?.texto);
    // Voltar para um estilo do Apud tira o estilo importado do modelo somado.
    const deVolta = conferirModelosDaPessoa(doApud, [
      { nome: "ieee.apudmodelo", conteudo: arquivo },
      { nome: "volta.apudmodelo", conteudo: escreverArquivoDeModelo(comCitacoesDe(modeloAPartirDe({ ...apa, identificacao: { ...apa.identificacao, id: "m-0e0e0e0e0e0e", nome: "Revista IEEE", revisao: 1 } }, "Volta", { codigo: "m-4d4d4d4d4d4d", data: "01/12/2026" }), apa)) },
    ])[1];
    expect(deVolta.resolvido?.estilos).toBeUndefined();
    expect(valorEfetivo(deVolta.resolvido!, "citacoes", "estilo csl")?.texto).toBe("apa.csl");
  });
});

describe("a norma com um estilo importado", () => {
  it("num dependente, quem monta é o pai; os dados vão como o Zotero os daria", () => {
    const n = normaComEstiloDoZotero("apa.txt", RBCE, PAI_DA_RBCE);
    expect(n.estiloImportado).toBe(true);
    expect(n.csl).toBe(estiloDoZotero(PAI_DA_RBCE));
    expect(formaDosDados(n.perfil)).toBe("csl");
    expect(normaDoTrabalho(apa, estilos).estiloImportado).toBe(false);
  });

  it("só valem as mudanças que o modelo pede: sem pedido, a lista sai como no Zotero", () => {
    // A APA do Apud tem os prenomes "iniciais", e o modelo herda dela; num estilo importado, as regras da APA do Apud não mexem.
    const n = normaComEstiloDoZotero("apa.txt", "modern-language-association.csl");
    expect(n.csl).toBe(estiloDoZotero("modern-language-association.csl"));
    const pedido = normaComEstiloDoZotero("apa.txt", "modern-language-association.csl", undefined, { "estilo, prenomes": "iniciais", "estilo, sobrenome": "maiúsculas" });
    // As mudanças por cima são do modelo: o trabalho não as troca (são fixas no modelo, como as outras regras de citação).
    expect(normaDoTrabalho(n.modelo, estilos, { "estilo, prenomes": "iniciais" }).problemas[0].texto).toMatch(/fixa na norma/);
    expect(pedido.csl).not.toBe(n.csl);
    const doc = naLista(documentoDeProva().documento, n.modelo);
    const antes = listaDoTrabalho(doc, n.modelo, n.csl)!.referencias.map(textoDaReferencia);
    const depois = listaDoTrabalho(doc, pedido.modelo, pedido.csl)!.referencias.map(textoDaReferencia);
    expect(antes.find((t) => t.startsWith("Silva"))).toMatch(/^Silva, João/);
    expect(depois.find((t) => t.startsWith("SILVA"))).toMatch(/^SILVA, J\./);
  });

  it("o et al. por cima: o valor é conferido ao ler o modelo", () => {
    expect(() => modeloComEstiloDoZotero("apa.txt", "ieee.csl", undefined, "X", { "estilo, et al. na lista": "a partir de 3 autores, os 5 primeiros" })).toThrow(/não aceita/);
    const m = modeloComEstiloDoZotero("apa.txt", "ieee.csl", undefined, "X", { "estilo, et al. na lista": "a partir de 7 autores, os 6 primeiros" }).modelo;
    expect(valorEfetivo(m, "citacoes", "estilo, et al. na lista")?.texto).toBe("a partir de 7 autores, os 6 primeiros");
    expect(normaDoTrabalho(m, estilos).csl).toMatch(/<bibliography[^>]* et-al-min="7" et-al-use-first="6"/);
  });
});

describe("o recuo da lista segue o estilo (escolha do Francisco, 01/12/2026)", () => {
  it("1,27 cm se o estilo pede o recuo; nenhum se não pede; a pessoa pode trocar", () => {
    const doc = naLista(documentoDeProva().documento, abnt);
    const recuo = (n: ReturnType<typeof normaComEstiloDoZotero>) => {
      const lista = listaDoTrabalho(doc, n.modelo, n.csl)!;
      return { pede: lista.recuoDoEstilo, cm: recuoDaListaEmCm(n.modelo, lista.recuoDoEstilo), typst: documentoParaTypstComLista(doc, n.modelo, { csl: n.csl }).match(/first-line-indent: 0pt, hanging-indent: ([^,]+),/)?.[1] };
    };
    expect(recuo(normaComEstiloDoZotero("abnt.txt", "apa.csl"))).toEqual({ pede: true, cm: 1.27, typst: "1.27cm" });
    expect(recuo(normaComEstiloDoZotero("apa.txt", "nlm-citation-sequence.csl"))).toEqual({ pede: false, cm: 0, typst: "0pt" });
    expect(recuo(normaComEstiloDoZotero("apa.txt", "nlm-citation-sequence.csl", undefined, {}, { "Lista de referências › recuo das linhas seguintes": "0,5 cm" }))).toEqual({ pede: false, cm: 0.5, typst: "0.5cm" });
    // Os modelos do Apud continuam com o recuo deles.
    expect(recuoDaListaEmCm(apa, false)).toBe(1.27);
    expect(recuoDaListaEmCm(abnt, true)).toBe(0);
  });
});

describe("o trabalho leva uma cópia do estilo (.apud versão 22)", () => {
  it("abre igual mesmo sem o modelo, e o PDF sai igual", () => {
    const { modelo } = modeloComEstiloDoZotero("abnt.txt", RBCE, PAI_DA_RBCE);
    const trabalho = trabalhoCom(modelo);
    const escrito = escreverArquivo(trabalho);
    const json = JSON.parse(escrito);
    expect(json.versao).toBe(73);
    expect(json.modelo.estilos.map((e: { nome: string }) => e.nome)).toEqual(["revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl"]);
    // Sem nenhum modelo da pessoa por perto: só a cópia.
    const lido = lerArquivo(escrito, () => undefined);
    if (!lido.ok) throw new Error(lido.erro);
    // A cópia do modelo, com os estilos, volta igual (o documento de prova escreve as chaves das citações noutra ordem).
    expect(JSON.parse(escreverArquivo(lido.trabalho)).modelo).toEqual(json.modelo);
    const antes = normaDoTrabalho(modelo, estilos);
    const depois = normaDoTrabalho(lido.trabalho.modelo, estilos);
    expect(depois.csl).toBe(antes.csl);
    expect(documentoParaTypstComLista(lido.trabalho.documento, depois.modelo, { csl: depois.csl })).toBe(documentoParaTypstComLista(trabalho.documento, antes.modelo, { csl: antes.csl }));
  });

  it("um estilo estragado na cópia recusa o arquivo, sem mexer nele", () => {
    const json = JSON.parse(escreverArquivo(trabalhoCom(modeloComEstiloDoZotero("abnt.txt", "ieee.csl").modelo)));
    json.modelo.estilos[0].conteudo = "nada";
    expect(lerArquivo(JSON.stringify(json))).toEqual({ ok: false, erro: expect.stringMatching(/^a cópia do modelo está estragada: o estilo “ieee.csl” está estragado/) });
  });

  it("uma cópia da versão 21 (antes da 4a-3) ganha as mudanças por cima “como no estilo”, e o PDF sai igual", () => {
    const json = JSON.parse(escreverArquivo(trabalhoCom(abnt)));
    json.versao = 21;
    // Um arquivo da versão 21 tem o documento na forma de antes da R3g-1 (a Abertura à parte).
    json.documento = { ...comOsResumosDeAntes(JSON.parse(JSON.stringify(documentoDeProva().documento))), versao: 21 };
    for (const nome of Object.keys(json.modelo.valores.citacoes)) if (nome.startsWith("estilo, ")) delete json.modelo.valores.citacoes[nome];
    const lido = lerArquivo(JSON.stringify(json), (nome) => doApudPeloNome(nome));
    if (!lido.ok) throw new Error(lido.erro);
    expect(valorEfetivo(lido.trabalho.modelo, "citacoes", "estilo, et al. na lista")?.texto).toBe("como no estilo");
    const n = normaDoTrabalho(lido.trabalho.modelo, estilos);
    const doc = lido.trabalho.documento;
    expect(documentoParaTypstComLista(doc, n.modelo, { csl: n.csl })).toBe(documentoParaTypstComLista(doc, normaDoTrabalho(abnt, estilos).modelo, { csl: normaDoTrabalho(abnt, estilos).csl }));
  });
});
