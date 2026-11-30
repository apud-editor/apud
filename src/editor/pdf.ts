// O tamanho da primeira página de um PDF (etapa 3h-2), para a ficha catalográfica
// que a biblioteca manda em PDF: o conversor (typst.ts, ehPaginaInteira) olha a
// proporção da imagem e, se ela é a de uma A4 em pé, põe a ficha na página
// inteira. Para um PDF a "imagem" não tem pixels; guardamos o MediaBox, em
// pontos (1 ponto = 1/72 de polegada), arredondado (o arquivo pede inteiros).
//
// Só o necessário, sem biblioteca: acha a árvore de páginas, desce até a
// primeira página e lê o /MediaBox (dela ou herdado), com o /Rotate. Os PDFs
// mais novos guardam os objetos dentro de fluxos comprimidos (/ObjStm); estes
// são abertos com o DecompressionStream do navegador (e do Node). PDF
// protegido por senha, estragado ou fora do comum: devolve null, e a ficha
// entra com o tamanho de uma ficha comum (12,5 cm, no pé da página).

/** O tamanho da página, em pontos. */
export interface TamanhoDaPagina {
  largura: number;
  altura: number;
}

const latin1 = (bytes: Uint8Array) => new TextDecoder("latin1").decode(bytes);

/** O arquivo parece um PDF: começa com "%PDF-" (o cabeçalho pode vir depois de alguns bytes). */
export function pareceUmPdf(bytes: Uint8Array): boolean {
  return latin1(bytes.subarray(0, 1024)).includes("%PDF-");
}

async function inflar(dados: Uint8Array): Promise<Uint8Array | null> {
  try {
    const fluxo = new Blob([dados as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
    return new Uint8Array(await new Response(fluxo).arrayBuffer());
  } catch {
    return null;
  }
}

/** Os objetos do PDF: o número e o texto do dicionário (o corpo do objeto, sem o fluxo). */
async function objetosDoPdf(bytes: Uint8Array): Promise<Map<number, string>> {
  const texto = latin1(bytes);
  const objetos = new Map<number, string>();
  const achados: Array<{ numero: number; corpo: string; inicioDoFluxo: number; fimDoFluxo: number }> = [];
  const inicio = /(?:^|[\s>\]])(\d+)\s+\d+\s+obj\b/g;
  for (let m = inicio.exec(texto); m; m = inicio.exec(texto)) {
    const depois = m.index + m[0].length;
    const fim = texto.indexOf("endobj", depois);
    if (fim < 0) break;
    const corpoTodo = texto.slice(depois, fim);
    const fluxo = corpoTodo.search(/\bstream\r?\n?/);
    const numero = Number(m[1]);
    if (fluxo < 0) {
      achados.push({ numero, corpo: corpoTodo, inicioDoFluxo: -1, fimDoFluxo: -1 });
    } else {
      const marca = /\bstream(\r\n|\n|\r)?/.exec(corpoTodo.slice(fluxo))!;
      const comeco = depois + fluxo + marca[0].length;
      const fimDoFluxo = texto.lastIndexOf("endstream", fim);
      achados.push({ numero, corpo: corpoTodo.slice(0, fluxo), inicioDoFluxo: comeco, fimDoFluxo: fimDoFluxo >= comeco ? fimDoFluxo : fim });
    }
    inicio.lastIndex = fim + 6;
  }
  for (const a of achados) {
    if (!/\/Type\s*\/ObjStm\b/.test(a.corpo)) {
      objetos.set(a.numero, a.corpo);
      continue;
    }
    // Um fluxo de objetos: a lista "número posição ..." e, depois, os objetos.
    const n = Number(/\/N\s+(\d+)/.exec(a.corpo)?.[1]);
    const primeiro = Number(/\/First\s+(\d+)/.exec(a.corpo)?.[1]);
    if (!(n > 0) || !(primeiro >= 0)) continue;
    let dados = bytes.subarray(a.inicioDoFluxo, a.fimDoFluxo);
    // O fim de linha antes de "endstream" não faz parte dos dados.
    const comprimento = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(a.corpo)?.[1];
    if (comprimento && Number(comprimento) <= dados.length) dados = dados.subarray(0, Number(comprimento));
    else while (dados.length && (dados[dados.length - 1] === 0x0a || dados[dados.length - 1] === 0x0d)) dados = dados.subarray(0, dados.length - 1);
    const descomprimido = /\/FlateDecode/.test(a.corpo) ? await inflar(dados) : dados;
    if (!descomprimido) continue;
    const conteudo = latin1(descomprimido);
    const cabecalho = conteudo
      .slice(0, primeiro)
      .trim()
      .split(/\s+/)
      .map(Number);
    for (let i = 0; i < n; i++) {
      const numero = cabecalho[i * 2];
      const posicao = cabecalho[i * 2 + 1];
      if (!Number.isFinite(numero) || !Number.isFinite(posicao)) break;
      const fim = i + 1 < n ? cabecalho[(i + 1) * 2 + 1] : conteudo.length - primeiro;
      objetos.set(numero, conteudo.slice(primeiro + posicao, primeiro + fim));
    }
  }
  return objetos;
}

const NUMERO = String.raw`-?\d+(?:\.\d+)?`;
const REGEX_DA_CAIXA = new RegExp(String.raw`/MediaBox\s*\[\s*(${NUMERO})\s+(${NUMERO})\s+(${NUMERO})\s+(${NUMERO})\s*\]`);

interface Herdado {
  caixa?: [number, number, number, number];
  giro?: number;
}

/** A caixa e o giro que o dicionário diz (ou, se não diz, os herdados). */
function leitura(dicionario: string, herdado: Herdado): Herdado {
  const c = REGEX_DA_CAIXA.exec(dicionario);
  const g = /\/Rotate\s+(-?\d+)/.exec(dicionario);
  return {
    caixa: c ? [Number(c[1]), Number(c[2]), Number(c[3]), Number(c[4])] : herdado.caixa,
    giro: g ? Number(g[1]) : herdado.giro,
  };
}

const eNo = (d: string) => /\/Kids\s*\[/.test(d) || /\/Type\s*\/Pages\b/.test(d);
const ePagina = (d: string) => /\/Type\s*\/Page\b/.test(d);

/** Desce a árvore de páginas até a primeira página, levando o que ela herda dos nós de cima. */
function primeiraPagina(objetos: Map<number, string>, no: number, herdado: Herdado, visitados = new Set<number>()): Herdado | null {
  if (visitados.has(no)) return null;
  visitados.add(no);
  const d = objetos.get(no);
  if (d === undefined) return null;
  const atual = leitura(d, herdado);
  if (!eNo(d)) return ePagina(d) ? atual : null;
  const filhos = /\/Kids\s*\[([^\]]*)\]/.exec(d)?.[1] ?? "";
  for (const m of filhos.matchAll(/(\d+)\s+\d+\s+R/g)) {
    const r = primeiraPagina(objetos, Number(m[1]), atual, visitados);
    if (r) return r;
  }
  return null;
}

function tamanhoDe(h: Herdado | null): TamanhoDaPagina | null {
  if (!h?.caixa) return null;
  let largura = Math.abs(h.caixa[2] - h.caixa[0]);
  let altura = Math.abs(h.caixa[3] - h.caixa[1]);
  // Página girada em 90° ou 270°: o que se vê tem os lados trocados.
  if ((((h.giro ?? 0) % 180) + 180) % 180 === 90) [largura, altura] = [altura, largura];
  largura = Math.round(largura);
  altura = Math.round(altura);
  return largura > 0 && altura > 0 ? { largura, altura } : null;
}

/** O tamanho da primeira página do PDF, em pontos; null se não der para ler. */
export async function tamanhoDaPrimeiraPagina(bytes: Uint8Array): Promise<TamanhoDaPagina | null> {
  if (!pareceUmPdf(bytes)) return null;
  try {
    const objetos = await objetosDoPdf(bytes);
    // Pelo catálogo (/Root): a ordem certa das páginas.
    for (const [, d] of objetos) {
      if (!/\/Type\s*\/Catalog\b/.test(d)) continue;
      const raiz = /\/Pages\s+(\d+)\s+\d+\s+R/.exec(d)?.[1];
      const t = raiz ? tamanhoDe(primeiraPagina(objetos, Number(raiz), {})) : null;
      if (t) return t;
    }
    // Sem catálogo legível: a primeira página que aparece.
    for (const [, d] of objetos) if (ePagina(d) && !eNo(d)) {
      const t = tamanhoDe(leitura(d, {}));
      if (t) return t;
    }
  } catch {
    // PDF estragado ou fora do comum: sem tamanho.
  }
  return null;
}
