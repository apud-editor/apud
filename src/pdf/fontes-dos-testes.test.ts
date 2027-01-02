// Os testes do PDF e os gabaritos devem ler as letras que o Apud entrega
// (`public/fontes`), e não as do computador de quem roda (R8h, linha 77, R7b 6.4):
// com uma Gelasio de outra versão instalada, o negrito sumia dos gabaritos.
//
// O compilador dos testes (`NodeCompiler`) não tem como desligar as letras do
// computador, então aqui há duas guardas: (1) todo teste cria o compilador pelo
// mesmo lugar (`scripts/compilador-de-teste.ts`), onde a opção entra no dia em
// que existir; (2) se uma letra do computador tomar o lugar de uma do Apud, o
// teste diz qual, em vez de deixar o gabarito sair diferente sem explicação.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FONTES_DO_APUD } from "../conversor/motor";
import { LATIN_MODERN, LATIN_MODERN_DE_12, LATIN_MODERN_SANS } from "../forma/letras";
import { criarCompiladorDeTeste, PASTA_DAS_FONTES } from "../../scripts/compilador-de-teste";

const RAIZ = join(import.meta.dirname, "..", "..");

function arquivosTs(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = join(pasta, e.name);
    if (e.isDirectory()) return e.name === "node_modules" ? [] : arquivosTs(caminho);
    return /\.(ts|tsx|mjs)$/.test(e.name) ? [caminho] : [];
  });
}

/** O nome PostScript da letra (a entrada 6 da tabela `name`), para saber qual arquivo o Typst usou. */
function nomeDaLetra(ttf: Buffer): string {
  const tabelas = ttf.readUInt16BE(4);
  for (let i = 0; i < tabelas; i++) {
    const o = 12 + i * 16;
    if (ttf.toString("latin1", o, o + 4) !== "name") continue;
    const inicio = ttf.readUInt32BE(o + 8);
    const quantos = ttf.readUInt16BE(inicio + 2);
    const textos = inicio + ttf.readUInt16BE(inicio + 4);
    for (let n = 0; n < quantos; n++) {
      const r = inicio + 6 + n * 12;
      if (ttf.readUInt16BE(r + 6) !== 6) continue;
      const tamanho = ttf.readUInt16BE(r + 8);
      const de = textos + ttf.readUInt16BE(r + 10);
      const plataforma = ttf.readUInt16BE(r);
      return plataforma === 3 || plataforma === 0 ? Buffer.from(ttf.subarray(de, de + tamanho)).swap16().toString("utf16le") : ttf.toString("latin1", de, de + tamanho);
    }
  }
  throw new Error("a letra não tem nome");
}

describe("as letras dos testes do PDF (R8h, linha 77)", () => {
  it("todo teste e todo script criam o compilador pelo mesmo lugar", () => {
    const fora = [...arquivosTs(join(RAIZ, "src")), ...arquivosTs(join(RAIZ, "scripts"))]
      .filter((a) => !a.endsWith("compilador-de-teste.ts") && !a.endsWith("fontes-dos-testes.test.ts"))
      .filter((a) => /NodeCompiler\.create\(/.test(readFileSync(a, "utf8")))
      .map((a) => a.slice(RAIZ.length + 1));
    expect(fora).toEqual([]);
  });

  it("cada letra que o Apud entrega é a que o Typst usa, não uma do computador", () => {
    const compilador = criarCompiladorDeTeste();
    const trocadas: string[] = [];
    // As .ttf e as .otf (a Latin Modern, R22): uma letra nova com outro fim de nome não fica de fora sem avisar.
    const letras = readdirSync(PASTA_DAS_FONTES).filter((a) => /\.(ttf|otf|ttc|woff2?)$/i.test(a));
    expect(letras).toHaveLength(27);
    for (const arquivo of letras) {
      const partes = /^(.+?)-(Regular|Bold|Italic|BoldItalic|Oblique|BoldOblique)\.(ttf|otf)$/i.exec(arquivo);
      if (!partes) throw new Error(`não sei a família de ${arquivo}`);
      const [, familia, escrito] = partes;
      const estilo = escrito.toLowerCase();
      const nome = { lmroman10: LATIN_MODERN.noTypst, lmroman12: LATIN_MODERN_DE_12.noTypst, lmsans10: LATIN_MODERN_SANS.noTypst }[familia] ?? familia.replace(/(Serif|Sans)$/, " $1");
      const peso = estilo.startsWith("bold") ? "bold" : "regular";
      const italico = /italic|oblique/.test(estilo) ? "italic" : "normal";
      const r = compilador.compile({ mainFileContent: `#set text(font: "${nome}", weight: "${peso}", style: "${italico}")\nOlá, mundo` });
      const pdf = Buffer.from(compilador.pdf(r.result!)).toString("latin1");
      const usada = /\/BaseFont ?\/[A-Z]{6}\+([^\s/>]+)/.exec(pdf)?.[1].replace(/-Identity-H$/, "");
      const esperada = nomeDaLetra(readFileSync(join(PASTA_DAS_FONTES, arquivo)));
      if (usada !== esperada) trocadas.push(`${arquivo}: o PDF usou ${usada}, e o Apud entrega ${esperada}`);
    }
    expect(trocadas).toEqual([]);
  });

  it("o motor do programa carrega cada letra da pasta (R22)", () => {
    expect([...FONTES_DO_APUD].sort()).toEqual(readdirSync(PASTA_DAS_FONTES).filter((a) => /\.(ttf|otf)$/i.test(a)).sort());
  });
});
