// A biblioteca (5e) não muda o PDF: todo .apud de verdade que abre, ligado à
// biblioteca e salvo na versão 29, sai com o mesmo código Typst de antes.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { estilosEmbutidos } from "../modelos/embutidos";
import { normaDoTrabalho } from "../modelos/norma";
import { BIBLIOTECA_VAZIA, ligarAoAbrir, trazerOsTrabalhos } from "./biblioteca";

const raiz = join(import.meta.dirname, "..", "..");
const ARQUIVOS = [
  ...readdirSync(join(raiz, "src", "arquivos", "exemplos")).map((a) => join(raiz, "src", "arquivos", "exemplos", a)),
  join(raiz, "testes", "artigos", "univali-abnt", "aqui-na-rua-nao-abnt.apud"),
  join(raiz, "testes", "artigos", "revista-apa", "aqui-na-rua-nao-apa.apud"),
].filter((a) => a.endsWith(".apud"));

const codigoTypst = (t: Trabalho) => {
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
  return documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
};

describe("os .apud de verdade com a biblioteca", () => {
  const abertos = ARQUIVOS.flatMap((arquivo) => {
    const r = lerArquivo(readFileSync(arquivo, "utf8"));
    return r.ok ? [{ arquivo, trabalho: r.trabalho }] : [];
  });

  it("os que abriam continuam abrindo (só o da versão 3 é recusado)", () => {
    expect(abertos.length).toBe(ARQUIVOS.length - 1);
  });

  it("todos entram na biblioteca, abrem ligados sem pergunta e, salvos na versão 29, saem com o mesmo código Typst", () => {
    const biblioteca = trazerOsTrabalhos(
      BIBLIOTECA_VAZIA,
      abertos.map((a) => ({ criadoEm: a.trabalho.criadoEm, referencias: a.trabalho.documento.referencias })),
      "2026-12-02T12:00:00.000Z",
    );
    for (const { arquivo, trabalho } of abertos) {
      const l = ligarAoAbrir(biblioteca, { criadoEm: trabalho.criadoEm, referencias: trabalho.documento.referencias }, "2026-12-02T12:00:00.000Z");
      expect([l.atualizadas, l.travadas], arquivo).toEqual([[], []]);
      expect(l.biblioteca.obras.length, arquivo).toBe(biblioteca.obras.length);
      const ligado: Trabalho = { ...trabalho, documento: { ...trabalho.documento, referencias: [...l.referencias] } };
      expect(ligado.documento.referencias.every((r) => r.biblioteca), arquivo).toBe(true);
      const salvo = lerArquivo(escreverArquivo(ligado));
      if (!salvo.ok) throw new Error(`${arquivo}: ${salvo.erro}`);
      expect(salvo.trabalho.documento.referencias, arquivo).toEqual(ligado.documento.referencias);
      expect(codigoTypst(salvo.trabalho), arquivo).toBe(codigoTypst(trabalho));
    }
  }, 120_000);
});
