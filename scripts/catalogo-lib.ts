// A conta do catálogo de estilos do Zotero (parte 4b-4): lê os arquivos .csl,
// monta o índice de busca e o pacote em blocos compactados (brotli). Pura (sem
// ler pasta nenhuma), para os testes; o gerador de verdade é catalogo-do-zotero.ts.

import { brotliCompressSync, constants } from "node:zlib";
import type { EstiloNoIndice, IndiceDoCatalogo } from "../src/citacoes/catalogo";

/** Um arquivo .csl do repositório de estilos. */
export interface ArquivoDeEstilo {
  /** O nome do arquivo ("apa.csl"). */
  nome: string;
  dependente: boolean;
  conteudo: string;
}

/** Quantos estilos vão em cada bloco: os dependentes são pequenos e quase iguais, e cabem muitos. */
export const POR_BLOCO = { independente: 64, dependente: 256 } as const;

const desfazerEntidades = (t: string) =>
  t
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const atributo = (etiqueta: string, nome: string) => etiqueta.match(new RegExp(`\\s${nome}="([^"]*)"`))?.[1];
const texto = (info: string, tag: string) => {
  const t = info.match(new RegExp(`<${tag}>\\s*([^<]*?)\\s*</${tag}>`))?.[1];
  return t === undefined ? undefined : desfazerEntidades(t);
};

/** A linha do índice de um estilo (sem o lugar no pacote). */
export function linhaDoIndice(arquivo: ArquivoDeEstilo): Omit<EstiloNoIndice, "b" | "o" | "n"> {
  const xml = arquivo.conteudo.replace(/<!--[\s\S]*?-->/g, "");
  const info = xml.match(/<info>([\s\S]*?)<\/info>/)?.[1] ?? "";
  const a = arquivo.nome.replace(/\.csl$/i, "");
  const linha: Omit<EstiloNoIndice, "b" | "o" | "n"> = { a, t: texto(info, "title") || a };
  const curto = texto(info, "title-short");
  if (curto) linha.c = curto;
  const ligacaoAoPai = [...info.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).find((l) => atributo(l, "rel") === "independent-parent");
  const pai = ligacaoAoPai && atributo(ligacaoAoPai, "href");
  if (pai) linha.p = desfazerEntidades(pai).replace(/[/#?]+$/, "").split(/[/#?]/).pop();
  const formato = info.match(/<category\b[^>]*\bcitation-format="([^"]*)"/)?.[1];
  if (formato) linha.f = formato;
  const issn = [...info.matchAll(/<e?issn>\s*([^<]*?)\s*<\/e?issn>/g)].map((m) => m[1]);
  if (issn.length) linha.i = issn;
  const idioma = xml.match(/<style\b[^>]*>/)?.[0].match(/\sdefault-locale="([^"]*)"/)?.[1];
  if (idioma) linha.l = idioma;
  return linha;
}

/**
 * O índice e o pacote. Os independentes vêm primeiro (pelo nome), depois os
 * dependentes (juntos pelo pai, que é o que mais os parece), cada grupo em
 * blocos. Nada é perdido na ida: o texto de cada estilo volta byte a byte.
 */
export function montarCatalogo(
  arquivos: ArquivoDeEstilo[],
  fonte: IndiceDoCatalogo["fonte"],
  opcoes: { qualidade?: number } = {},
): { indice: IndiceDoCatalogo; pacote: Buffer; semPai: string[] } {
  const comLinha = arquivos.map((a) => ({ a, linha: linhaDoIndice(a) }));
  const independentes = comLinha.filter((x) => !x.a.dependente).sort((x, y) => (x.linha.a < y.linha.a ? -1 : x.linha.a > y.linha.a ? 1 : 0));
  const dependentes = comLinha
    .filter((x) => x.a.dependente)
    .sort((x, y) => (x.linha.p ?? "").localeCompare(y.linha.p ?? "") || (x.linha.a < y.linha.a ? -1 : x.linha.a > y.linha.a ? 1 : 0));

  const qualidade = opcoes.qualidade ?? 11;
  const estilos: EstiloNoIndice[] = [];
  const blocos: IndiceDoCatalogo["blocos"] = [];
  const partes: Buffer[] = [];
  let ate = 0;
  for (const [grupo, tamanho] of [
    [independentes, POR_BLOCO.independente],
    [dependentes, POR_BLOCO.dependente],
  ] as const) {
    for (let i = 0; i < grupo.length; i += tamanho) {
      const lote = grupo.slice(i, i + tamanho);
      const textos = lote.map((x) => Buffer.from(x.a.conteudo, "utf8"));
      let o = 0;
      lote.forEach((x, k) => {
        estilos.push({ ...x.linha, b: blocos.length, o, n: textos[k].length });
        o += textos[k].length;
      });
      const bruto = Buffer.concat(textos);
      const comprimido = brotliCompressSync(bruto, {
        params: { [constants.BROTLI_PARAM_QUALITY]: qualidade, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: bruto.length },
      });
      blocos.push([ate, comprimido.length, bruto.length]);
      partes.push(comprimido);
      ate += comprimido.length;
    }
  }
  const nomes = new Set(estilos.filter((e) => !e.p).map((e) => e.a));
  return {
    indice: { versao: 1, fonte, blocos, estilos },
    pacote: Buffer.concat(partes),
    semPai: estilos.filter((e) => e.p && !nomes.has(e.p)).map((e) => e.a),
  };
}
