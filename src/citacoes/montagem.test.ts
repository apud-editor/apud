// Uma montagem só (R0c-7, A-R10): o que o PDF, a Prévia e a lista do editor
// recebem do processador (montado no worker) é o mesmo que os testes, o Word e
// o Markdown recebem (montado no mesmo fio). Nos trabalhos de prova, nos
// artigos de teste e nos casos que passam por caminhos diferentes da montagem:
// a lista por capítulo, as consultadas, a referência da obra solta, um estilo
// importado numerado, um de notas e um trabalho sem obras.
//
// O Node não tem worker: aqui, um worker de mentira roda o próprio
// lista.worker.ts no mesmo processo, pela mesma troca de mensagens (com a
// cópia de cada mensagem, como no worker de verdade).

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { carregarNorma, documentoDeProva, documentoDoArtigo, normaComEstiloDoZotero, normaDoArtigo, PASTA_TESTES } from "../../scripts/prova-lib";
import { doProcessador } from "../conversor/com-lista";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia, type ReferenciaDaObra } from "../documento/modelo";
import type { NormaDoTrabalho } from "../modelos/norma";
import { textoDaReferencia } from "./lista";

vi.setConfig({ testTimeout: 120_000 });

/** O lado de dentro do worker: o `self` que o lista.worker.ts vê. */
const dentro: { onmessage: ((e: MessageEvent) => void) | null; postMessage: (r: unknown) => void } = { onmessage: null, postMessage: () => {} };

/** O lado de fora: o Worker que o lista-no-worker.ts abre. */
class WorkerDeMentira {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  constructor() {
    dentro.postMessage = (r) => {
      const copia = structuredClone(r);
      setTimeout(() => this.onmessage?.({ data: copia } as MessageEvent));
    };
  }
  postMessage(p: unknown) {
    // Como no worker de verdade, cada lado recebe uma cópia da mensagem.
    const copia = structuredClone(p);
    setTimeout(() => dentro.onmessage?.({ data: copia } as MessageEvent));
  }
}

let noWorker: typeof import("./lista-no-worker");

beforeAll(async () => {
  vi.stubGlobal("self", dentro);
  vi.stubGlobal("Worker", WorkerDeMentira);
  await import("./lista.worker");
  noWorker = await import("./lista-no-worker");
});

afterAll(() => vi.unstubAllGlobals());

async function asDuasIguais(doc: Documento, norma: NormaDoTrabalho) {
  const direto = doProcessador(doc, norma.modelo, norma.csl);
  const doWorker = await noWorker.doProcessadorNoWorker(doc, norma.modelo, norma.csl);
  expect(doWorker).toEqual(direto);
  // O editor pede só as citações (sem a lista): as mesmas.
  if (direto.citacoes) expect(await noWorker.citacoesDoEstiloNoWorker(doc, norma.modelo, norma.csl)).toEqual(direto.citacoes);
  return direto;
}

describe("a montagem no worker e a no mesmo fio dão o mesmo", () => {
  it("o documento de prova, na ABNT e na APA", async () => {
    const { documento } = documentoDeProva();
    for (const n of ["abnt.txt", "apa.txt"]) expect((await asDuasIguais(documento, carregarNorma(n))).listas?.porBloco.length).toBeGreaterThan(0);
  });

  const PASTA = join(PASTA_TESTES, "artigos");
  for (const pasta of readdirSync(PASTA, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "saida")) {
    it(`o artigo ${pasta.name}`, async () => {
      const dir = join(PASTA, pasta.name);
      const trabalho = JSON.parse(readFileSync(join(dir, "trabalho.json"), "utf8"));
      await asDuasIguais(documentoDoArtigo(dir).documento, normaDoArtigo(trabalho).norma);
    });
  }

  it("o documento de prova num estilo do Zotero de notas e num numerado", async () => {
    const { documento } = documentoDeProva();
    for (const estilo of ["chicago-notes-bibliography.csl", "ieee.csl"]) {
      const pronto = await asDuasIguais(documento, normaComEstiloDoZotero("abnt.txt", estilo));
      expect(pronto.citacoes?.length).toBeGreaterThan(0);
    }
  });

  // Os caminhos da montagem que os trabalhos de prova não pegam.
  const livro = (id: string, sobrenome: string, ano: number, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, cidade: "São Paulo", editora: "Editora", data: { ano } });
  const REFERENCIAS = [livro("alves", "Alves", 2019, "Obra de Alves"), livro("braga", "Braga", 2020, "Obra de Braga"), livro("costa", "Costa", 2021, "Obra de Costa"), livro("dias", "Dias", 2022, "Obra de Dias"), livro("braga2", "Braga", 2020, "Outra obra de Braga"), livro("eva", "Eva", 2018, "Obra de Eva")];
  // R0c-5: duas obras sem autor com a mesma chamada na ABNT ("Manual [...]"): as letras vêm do grupo guardado na obra.
  const semAutor = (id: string, titulo: string): Referencia => ({ ...livro(id, "", 2019, titulo), autores: [] });
  REFERENCIAS.push(semAutor("manual", "Manual de redação"), semAutor("estilo", "Manual de estilo"));
  const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } as Citacao })) });
  const capitulo = (titulo: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto: titulo }] });
  const daObra = (obra: string): ReferenciaDaObra => ({ tipo: "referenciaDaObra", obra });
  const porCapitulo = { "Lista de referências › listas": "ao fim de cada capítulo" };
  const doc: Documento = {
    ...documentoVazio(),
    referencias: REFERENCIAS,
    blocos: [capitulo("Um"), cita("braga", "alves"), daObra("eva"), { tipo: "referencias" }, capitulo("Dois"), cita("braga2"), cita("costa", "manual", "estilo"), daObra("alves"), { tipo: "referencias" }],
    obrasSemCitacao: { dias: "consultada" },
  };

  it("a lista por capítulo, as consultadas e a referência da obra, num modelo do Apud e em estilos importados", async () => {
    const normas = [carregarNorma("abnt.txt"), carregarNorma("abnt.txt", porCapitulo), carregarNorma("apa.txt", porCapitulo), normaComEstiloDoZotero("abnt.txt", "ieee.csl", undefined, {}, porCapitulo), normaComEstiloDoZotero("abnt.txt", "chicago-author-date.csl", undefined, {}, porCapitulo)];
    for (const n of normas) {
      const pronto = await asDuasIguais(doc, n);
      expect(pronto.listas?.daObra?.eva).toBeDefined();
    }
    // As letras das obras sem autor chegam à lista também pelo worker.
    const naLista = (await noWorker.doProcessadorNoWorker(doc, normas[0].modelo, normas[0].csl)).listas!.porBloco.flatMap((l) => l.lista.referencias.map(textoDaReferencia));
    expect(naLista.filter((t) => t.startsWith("MANUAL"))).toEqual([expect.stringContaining("2019a"), expect.stringContaining("2019b")]);
  });

  it("um trabalho sem obras (só a citação de uma obra apagada), num estilo importado", async () => {
    const vazio: Documento = { ...documentoVazio(), blocos: [{ tipo: "paragrafo", trechos: [{ texto: "Sem citações." }] }, cita("apagada"), { tipo: "referencias" }] };
    for (const n of [carregarNorma("abnt.txt"), normaComEstiloDoZotero("abnt.txt", "ieee.csl"), normaComEstiloDoZotero("abnt.txt", "chicago-notes-bibliography.csl")]) await asDuasIguais(vazio, n);
  });
});
