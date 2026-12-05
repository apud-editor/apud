// Apagar um modelo que serve de base para outro (pedido do Francisco,
// 02/12/2026): o modelo de baixo fica independente e continua dando o mesmo
// modelo somado, o mesmo código Typst e o mesmo PDF.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { describe, expect, it, vi } from "vitest";
import { comoNaNorma, documentoDeProva, estiloDoZotero, estilosDoApud, imagemDoDisco, mapearImagens, PASTA_TESTES } from "../../scripts/prova-lib";
import { paraOGabarito } from "../../scripts/codigo-lib";
import { importarEstilo } from "../citacoes/estilo-importado";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { comCitacoesDe, comDadosDaInstituicao, comEstiloImportado, escreverArquivoDeModelo, lerArquivoDeModelo, modeloAPartirDe } from "./arquivo-de-modelo";
import { regraDeCitacao } from "./citacoes";
import { conferirModelos, type Arquivo } from "./conferir";
import { atalho, propriedade } from "./elementos";
import { normaDoTrabalho } from "./norma";
import { diferencaNoResultado, planoDeApagar, type PlanoDeApagar } from "./soltar";
import type { Modelo, ModeloResolvido, ValorNoModelo, ValoresPorElemento } from "./tipos";

vi.setConfig({ testTimeout: 60_000 });

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const doApudPeloNome = (nome: string) => conferirModelos(doApud).find((r) => r.resolvido?.identificacao.nome === nome)!.resolvido!;
const emBranco = doApudPeloNome("Em branco");
const abnt = doApudPeloNome("ABNT");
const apa = doApudPeloNome("APA");

/** Valores escritos como na tela: elemento, propriedade (ou regra de citação) e o texto. */
function valores(nome: string, linhas: Array<[string, string, string]>): ValoresPorElemento {
  const saida: ValoresPorElemento = new Map();
  for (const [el, p, texto] of linhas) {
    const tipo = propriedade(el, p)?.tipo ?? regraDeCitacao(p)!.tipo;
    const lido = tipo.ler(texto, p);
    if (!lido.ok) throw new Error(lido.erro);
    if (!saida.has(el)) saida.set(el, new Map());
    saida.get(el)!.set(p, { valor: lido.valor, texto: lido.texto, origem: `Normas de ${nome}`, situacao: { tipo: "confirmada" }, de: nome });
  }
  return saida;
}

/** Um atalho ("fonte e tamanho: Arial 11 pt"): o registro dele e os valores que ele escreve. */
function comAtalho(m: Modelo, el: string, nome: string, texto: string): Modelo {
  const def = atalho(el, nome)!;
  const lido = def.tipo.ler(texto, nome);
  if (!lido.ok) throw new Error(lido.erro);
  const de = m.identificacao.nome;
  const base = { origem: `Normas de ${de}`, situacao: { tipo: "confirmada" } as const, de };
  const atalhos = new Map(m.atalhos);
  atalhos.set(el, new Map([...(atalhos.get(el) ?? []), [nome, { valor: lido.valor, texto: lido.texto, ...base }]]));
  const diferencas = new Map([...m.diferencas].map(([e, p]) => [e, new Map(p)]));
  if (!diferencas.has(el)) diferencas.set(el, new Map());
  for (const [p, t] of def.expandir(lido.valor, lido.texto)) {
    const lidoP = propriedade(el, p)!.tipo.ler(t, p);
    if (!lidoP.ok) throw new Error(lidoP.erro);
    diferencas.get(el)!.set(p, { valor: lidoP.valor, texto: lidoP.texto, ...base, atalho: nome } satisfies ValorNoModelo);
  }
  return { ...m, atalhos, diferencas };
}

/** Um modelo da pessoa somado (como a galeria o vê), a partir dos arquivos da pasta. */
const somados = (pasta: Arquivo[]) => conferirModelos(doApud, pasta).filter((r) => r.daPessoa);
const somado = (pasta: Arquivo[], arquivo: string): ModeloResolvido => {
  const r = somados(pasta).find((x) => x.arquivo === arquivo)!;
  if (!r.resolvido) throw new Error(`${arquivo}: ${r.mensagens.map((m) => m.texto).join("; ")}`);
  return r.resolvido;
};
const arquivoDe = (m: Modelo): Arquivo => ({ nome: `${m.identificacao.nome}.apudmodelo`, conteudo: escreverArquivoDeModelo(m) });

/** A pasta depois do plano: sem o apagado e com os de baixo soltos. */
function depoisDo(pasta: Arquivo[], plano: PlanoDeApagar | string): Arquivo[] {
  if (typeof plano === "string") throw new Error(plano);
  const novos = new Map(plano.soltar.map((s) => [s.arquivo, s.texto]));
  return pasta.filter((a) => a.nome !== plano.apagar).map((a) => ({ nome: a.nome, conteudo: novos.get(a.nome) ?? a.conteudo }));
}
const lido = (pasta: Arquivo[], arquivo: string) => {
  const r = lerArquivoDeModelo(pasta.find((a) => a.nome === arquivo)!.conteudo);
  if (!r.ok) throw new Error(r.erro);
  return r.modelo;
};

/** O código Typst do documento de prova com o modelo (sem a primeira linha, que diz o nome e a revisão). */
function codigo(m: ModeloResolvido): string {
  const n = normaDoTrabalho(m, estilosDoApud(), {});
  return paraOGabarito(documentoParaTypstComLista(comoNaNorma(documentoDeProva().documento, n.modelo), n.modelo, { titulo: "Documento de prova", csl: n.csl }));
}

// Os modelos da pessoa dos testes.
const logo = imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "logo-universidade.png"), "logo-universidade.png");
const revista = comDadosDaInstituicao(
  comAtalho(
    modeloAPartirDe(apa, "Revista X", {
      codigo: "m-aaaaaaaaaaaa",
      data: "01/12/2026",
      diferencas: valores("Revista X", [
        ["pagina", "margem superior", "3 cm"],
        ["citacoes", "citação, dois autores entre parênteses", "e"],
        ["titulos.nivel1", "alinhamento", "centralizado"],
      ]),
    }),
    "texto",
    "fonte e tamanho",
    "Arial 11 pt",
  ),
  { instituicao: "Universidade Y", logo },
);
const revistaComNota: Modelo = { ...revista, notasDosElementos: new Map([["pagina", "A revista pede 3 cm no alto."]]) };

describe("apagar um modelo de que outro vem: o de baixo fica independente", () => {
  const somadaX = () => somado([arquivoDe(revistaComNota)], "Revista X.apudmodelo");
  const minha = () =>
    modeloAPartirDe(somadaX(), "Minha revista", {
      codigo: "m-bbbbbbbbbbbb",
      data: "02/12/2026",
      diferencas: valores("Minha revista", [
        ["pagina", "margem superior", "2,54 cm"],
        ["texto", "entrelinha", "1,5"],
      ]),
    });

  it("o de baixo passa a vir do modelo de onde o apagado vinha, com tudo o que herdava dele, e dá o mesmo modelo somado", () => {
    const pasta = [arquivoDe(revistaComNota), arquivoDe(minha())];
    const antes = somado(pasta, "Minha revista.apudmodelo");
    const plano = planoDeApagar(doApud, pasta, "Revista X.apudmodelo");
    expect(typeof plano === "string" ? plano : plano.soltar.map((s) => s.nome)).toEqual(["Minha revista"]);
    const depois = depoisDo(pasta, plano);
    expect(depois.map((a) => a.nome)).toEqual(["Minha revista.apudmodelo"]);

    const solto = lido(depois, "Minha revista.apudmodelo");
    // De onde vem: a APA (a revisão de agora), e a revisão do próprio modelo não sobe.
    expect(solto.identificacao).toMatchObject({ id: "m-bbbbbbbbbbbb", nome: "Minha revista", revisao: 1, herdaDe: { id: "apa", nome: "APA", revisao: apa.identificacao.revisao } });
    expect(solto.identificacao.citacoesDe).toBeUndefined();
    // O que vinha da Revista X é dele agora: o atalho, a regra de citação, o título, a logo, o comentário.
    expect(solto.atalhos.get("texto")?.get("fonte e tamanho")?.texto).toBe("Arial 11 pt");
    expect(solto.diferencas.get("citacoes")?.get("citação, dois autores entre parênteses")?.texto).toBe("e");
    expect(solto.diferencas.get("titulos.nivel1")?.get("alinhamento")?.texto).toBe("centralizado");
    expect(solto.diferencas.get("pagina")?.get("margem superior")?.texto).toBe("2,54 cm");
    expect(solto.dadosDaInstituicao).toEqual({ instituicao: "Universidade Y", logo });
    expect(solto.notasDosElementos.get("pagina")).toBe("A revista pede 3 cm no alto.");
    // O que a APA já dá igual não é repetido.
    expect(solto.diferencas.get("pagina")?.has("margem inferior")).toBe(false);

    const agora = somado(depois, "Minha revista.apudmodelo");
    expect(diferencaNoResultado(antes, agora)).toBeUndefined();
    expect(agora.cadeia.map((c) => c.nome)).toEqual(["Em branco", "APA", "Minha revista"]);
    // O atalho das margens da APA continua desfeito (a Revista X mudou a margem de cima).
    expect(agora.atalhos.get("pagina")?.has("margens")).toBe(false);
    // O que vinha da Revista X diz que vem do próprio modelo.
    expect(agora.valores.get("texto")?.get("fonte")).toMatchObject({ texto: "Arial", de: "Minha revista", atalho: "fonte e tamanho" });
    expect(codigo(agora)).toBe(codigo(antes));
  });

  it("o PDF do modelo de baixo sai igual, byte a byte, antes e depois de apagar o de cima", () => {
    const pasta = [arquivoDe(revistaComNota), arquivoDe(minha())];
    const antes = somado(pasta, "Minha revista.apudmodelo");
    const agora = somado(depoisDo(pasta, planoDeApagar(doApud, pasta, "Revista X.apudmodelo")), "Minha revista.apudmodelo");
    const compilador = NodeCompiler.create({ workspace: raiz, fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });
    const pdf = (m: ModeloResolvido) => {
      const n = normaDoTrabalho(m, estilosDoApud(), {});
      const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
      mapearImagens(compilador, doc, raiz, n.modelo);
      const typst = documentoParaTypstComLista(doc, n.modelo, { titulo: "Documento de prova", csl: n.csl });
      // A primeira linha é um comentário com o nome e a revisão do modelo: a mesma nos dois.
      const r = compilador.compile({ mainFileContent: typst.replace(/^\/\/ Gerado pelo Apud .*\n/, "") });
      if (!r.result) throw new Error("o Typst não compilou");
      // A mesma hora nos dois PDFs: sem ela, o Typst põe a hora da compilação no arquivo, e dois PDFs feitos
      // um depois do outro saíam diferentes quando o relógio virava o segundo entre eles (o teste falhava às vezes).
      return Buffer.from(compilador.pdf(r.result, { creationTimestamp: 1_764_892_800 }));
    };
    const a = pdf(antes);
    const b = pdf(agora);
    expect(a.length).toBeGreaterThan(10_000);
    expect(b.equals(a)).toBe(true);
  });

  it("com a peça das citações no apagado (ABNT com as citações da APA), o de baixo fica com ela", () => {
    const p = comCitacoesDe(
      modeloAPartirDe(abnt, "ABNT com APA", { codigo: "m-cccccccccccc", data: "01/12/2026", diferencas: valores("ABNT com APA", [["referencias", "título", "BIBLIOGRAFIA"]]) }),
      apa,
    );
    const c = modeloAPartirDe(somado([arquivoDe(p)], "ABNT com APA.apudmodelo"), "Meu TCC", { codigo: "m-dddddddddddd", data: "01/12/2026", diferencas: valores("Meu TCC", [["texto", "recuo da primeira linha", "1,5 cm"]]) });
    const pasta = [arquivoDe(p), arquivoDe(c)];
    const antes = somado(pasta, "Meu TCC.apudmodelo");
    const depois = depoisDo(pasta, planoDeApagar(doApud, pasta, "ABNT com APA.apudmodelo"));
    const solto = lido(depois, "Meu TCC.apudmodelo");
    expect(solto.identificacao.herdaDe).toMatchObject({ id: "abnt" });
    expect(solto.identificacao.citacoesDe).toMatchObject({ id: "apa" });
    const agora = somado(depois, "Meu TCC.apudmodelo");
    expect(diferencaNoResultado(antes, agora)).toBeUndefined();
    expect(agora.valores.get("citacoes")?.get("estilo csl")?.texto).toBe("apa.csl");
    expect(codigo(agora)).toBe(codigo(antes));
  });

  it("quando o de baixo só tirava as citações do apagado, passa a tirá-las de onde o apagado as tirava", () => {
    const p = modeloAPartirDe(apa, "Citações da revista", {
      codigo: "m-eeeeeeeeeeee",
      data: "01/12/2026",
      diferencas: valores("Citações da revista", [
        ["citacoes", "citação, dois autores entre parênteses", "e"],
        ["referencias", "espaço entre as referências", "1 linha"],
        ["texto", "alinhamento", "justificado"],
      ]),
    });
    const c = comCitacoesDe(
      modeloAPartirDe(abnt, "ABNT com as citações da revista", { codigo: "m-ffffffffffff", data: "01/12/2026" }),
      somado([arquivoDe(p)], "Citações da revista.apudmodelo"),
    );
    const pasta = [arquivoDe(p), arquivoDe(c)];
    const antes = somado(pasta, "ABNT com as citações da revista.apudmodelo");
    const depois = depoisDo(pasta, planoDeApagar(doApud, pasta, "Citações da revista.apudmodelo"));
    const solto = lido(depois, "ABNT com as citações da revista.apudmodelo");
    expect(solto.identificacao.herdaDe).toMatchObject({ id: "abnt" });
    expect(solto.identificacao.citacoesDe).toMatchObject({ id: "apa" });
    // A regra e a forma da lista vêm com a peça; o alinhamento do texto do apagado não era da peça e não vem.
    expect(solto.diferencas.get("citacoes")?.get("citação, dois autores entre parênteses")?.texto).toBe("e");
    expect(solto.diferencas.get("texto")?.has("alinhamento") ?? false).toBe(false);
    const agora = somado(depois, "ABNT com as citações da revista.apudmodelo");
    expect(diferencaNoResultado(antes, agora)).toBeUndefined();
    expect(codigo(agora)).toBe(codigo(antes));
  });

  it("numa cadeia (A › B › C): apagar o do meio solta o de baixo; apagar o de cima solta o do meio, e o de baixo não muda", () => {
    const a = modeloAPartirDe(abnt, "A", { codigo: "m-a1a1a1a1a1a1", data: "01/12/2026", diferencas: valores("A", [["texto", "fonte", "Arial"]]) });
    const b = modeloAPartirDe(somado([arquivoDe(a)], "A.apudmodelo"), "B", { codigo: "m-b2b2b2b2b2b2", data: "01/12/2026", diferencas: valores("B", [["texto", "tamanho", "11 pt"]]) });
    const pastaAB = [arquivoDe(a), arquivoDe(b)];
    const c = modeloAPartirDe(somado(pastaAB, "B.apudmodelo"), "C", { codigo: "m-c3c3c3c3c3c3", data: "01/12/2026", diferencas: valores("C", [["texto", "entrelinha", "2"]]) });
    const pasta = [...pastaAB, arquivoDe(c)];
    const antesB = somado(pasta, "B.apudmodelo");
    const antesC = somado(pasta, "C.apudmodelo");

    // O do meio.
    const semB = depoisDo(pasta, planoDeApagar(doApud, pasta, "B.apudmodelo"));
    expect(lido(semB, "C.apudmodelo").identificacao.herdaDe).toMatchObject({ id: "m-a1a1a1a1a1a1" });
    expect(lido(semB, "C.apudmodelo").diferencas.get("texto")?.get("tamanho")?.texto).toBe("11 pt");
    expect(lido(semB, "C.apudmodelo").diferencas.get("texto")?.has("fonte")).toBe(false);
    expect(diferencaNoResultado(antesC, somado(semB, "C.apudmodelo"))).toBeUndefined();
    expect(somado(semB, "C.apudmodelo").cadeia.map((x) => x.nome)).toEqual(["Em branco", "ABNT", "A", "C"]);

    // O de cima: só o do meio muda; o de baixo continua vindo dele, igual.
    const plano = planoDeApagar(doApud, pasta, "A.apudmodelo");
    expect(typeof plano === "string" ? plano : plano.soltar.map((s) => s.nome)).toEqual(["B"]);
    const semA = depoisDo(pasta, plano);
    expect(semA.find((x) => x.nome === "C.apudmodelo")!.conteudo).toBe(arquivoDe(c).conteudo);
    expect(lido(semA, "B.apudmodelo").identificacao.herdaDe).toMatchObject({ id: "abnt" });
    expect(diferencaNoResultado(antesB, somado(semA, "B.apudmodelo"))).toBeUndefined();
    expect(diferencaNoResultado(antesC, somado(semA, "C.apudmodelo"))).toBeUndefined();
    // Nenhum aviso de revisão: o do meio continua na mesma revisão.
    expect(somados(semA).flatMap((r) => r.mensagens)).toEqual([]);
  });

  it("um modelo feito do Em branco com o estilo de uma revista: o de baixo leva o estilo", () => {
    const importado = importarEstilo(estiloDoZotero("ieee.csl"));
    if (!importado.ok) throw new Error(importado.erro);
    const p = comEstiloImportado(modeloAPartirDe(emBranco, "IEEE da revista", { codigo: "m-1e1e1e1e1e1e", data: "01/12/2026" }), importado.estilo);
    const c = modeloAPartirDe(somado([arquivoDe(p)], "IEEE da revista.apudmodelo"), "Meu artigo IEEE", { codigo: "m-2e2e2e2e2e2e", data: "01/12/2026" });
    const pasta = [arquivoDe(p), arquivoDe(c)];
    const antes = somado(pasta, "Meu artigo IEEE.apudmodelo");
    const depois = depoisDo(pasta, planoDeApagar(doApud, pasta, "IEEE da revista.apudmodelo"));
    const solto = lido(depois, "Meu artigo IEEE.apudmodelo");
    expect(solto.identificacao.herdaDe).toMatchObject({ id: "em-branco", nome: "Em branco" });
    expect(solto.estilos?.map((e) => e.nome)).toEqual(importado.estilo.estilos.map((e) => e.nome));
    const agora = somado(depois, "Meu artigo IEEE.apudmodelo");
    expect(diferencaNoResultado(antes, agora)).toBeUndefined();
    expect(codigo(agora)).toBe(codigo(antes));
  });

  it("vários de baixo: cada um é solto", () => {
    const um = modeloAPartirDe(somado([arquivoDe(revista)], "Revista X.apudmodelo"), "Um", { codigo: "m-0a0a0a0a0a0a", data: "01/12/2026" });
    const outro = comCitacoesDe(modeloAPartirDe(abnt, "Outro", { codigo: "m-0b0b0b0b0b0b", data: "01/12/2026" }), somado([arquivoDe(revista)], "Revista X.apudmodelo"));
    const pasta = [arquivoDe(revista), arquivoDe(um), arquivoDe(outro)];
    const plano = planoDeApagar(doApud, pasta, "Revista X.apudmodelo");
    expect(typeof plano === "string" ? plano : plano.soltar.map((s) => s.nome)).toEqual(["Um", "Outro"]);
    const depois = depoisDo(pasta, plano);
    for (const nome of ["Um.apudmodelo", "Outro.apudmodelo"]) expect(diferencaNoResultado(somado(pasta, nome), somado(depois, nome))).toBeUndefined();
  });

  it("sem ninguém de baixo, só apaga; um de baixo com problema impede, explicando, e nada é feito", () => {
    expect(planoDeApagar(doApud, [arquivoDe(revista)], "Revista X.apudmodelo")).toEqual({ apagar: "Revista X.apudmodelo", soltar: [] });
    const quebrado = modeloAPartirDe(somado([arquivoDe(revista)], "Revista X.apudmodelo"), "Quebrado", {
      codigo: "m-0c0c0c0c0c0c",
      data: "01/12/2026",
      diferencas: valores("Quebrado", [["citacoes", "estilo csl", "nao-existe.csl"]]),
    });
    const plano = planoDeApagar(doApud, [arquivoDe(revista), arquivoDe(quebrado)], "Revista X.apudmodelo");
    expect(plano).toMatch(/^o modelo “Quebrado”, que vem dele, tem um problema/);
  });
});
