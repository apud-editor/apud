// O texto escrito à mão, como as telas da 5d-2 o escrevem e o leem (decisão 6):
// uma citação ou uma referência que a pessoa escreve por cima do que o Apud
// monta. Só conta, sem tela, para testar sem navegador.
//
// Na tela, o texto é um texto simples, com o itálico entre asteriscos, *assim*,
// como o Apud mostra o "automático" e como os gabaritos o escrevem (e como o
// iA Writer, o Bear e o Obsidian escrevem). No arquivo, é a lista de pedaços:
//   - na citação, só o itálico (`TrechoAMao`);
//   - na referência, o itálico, o negrito e o endereço que se clica
//     (`TrechoDaReferencia`). Para o negrito, **assim**. Um endereço escrito
//     (https://…) vira um pedaço que se clica sozinho.

import type { Citacao, CitacaoAMao, ReferenciaAMao, TrechoAMao, TrechoDaReferencia } from "../documento/modelo";

// ---------------------------------------------------------------------------
// A citação

/** O texto da tela, com o itálico entre asteriscos, em pedaços. Um asterisco sem par fica como foi escrito. */
export function trechosDaCitacao(texto: string): TrechoAMao[] {
  const saida: TrechoAMao[] = [];
  let resto = texto;
  while (resto) {
    const m = resto.match(/\*([^*\n]+)\*/);
    if (!m || m.index === undefined) {
      saida.push({ texto: resto });
      break;
    }
    if (m.index > 0) saida.push({ texto: resto.slice(0, m.index) });
    saida.push({ texto: m[1], italico: true });
    resto = resto.slice(m.index + m[0].length);
  }
  return juntarOsVizinhos(saida);
}

/** Os pedaços como o texto da tela (o contrário de `trechosDaCitacao`). */
export function textoDaCitacaoAMao(trechos: TrechoAMao[]): string {
  return trechos.map((t) => (t.italico ? `*${t.texto}*` : t.texto)).join("");
}

/** A citação escrita à mão: o texto da tela e o que o Apud escreveria agora (também com asteriscos). */
export function comACitacaoAMao(c: Citacao, texto: string, automatica: string): Citacao {
  if (c.tipo === "sem-referencia") return c;
  const aMao: CitacaoAMao = { texto: trechosDaCitacao(texto), automatica };
  return { ...c, aMao };
}

/** Volta ao automático: tira o texto escrito à mão. */
export function semACitacaoAMao(c: Citacao): Citacao {
  if (c.tipo === "sem-referencia" || !c.aMao) return c;
  const { aMao: _aMao, ...resto } = c;
  return resto as Citacao;
}

// ---------------------------------------------------------------------------
// A referência

const ENDERECO = /https?:\/\/[^\s<>"]+/g;

/** Um endereço no meio de uma frase não leva a pontuação que vem depois dele. */
function semAPontuacaoDoFim(url: string): { url: string; sobra: string } {
  const m = url.match(/^(.*?)([.,;:!?)\]]+)$/);
  return m ? { url: m[1], sobra: m[2] } : { url, sobra: "" };
}

/** Parte um texto simples em pedaços, com os endereços (https://…) como pedaços que se clicam. */
function comOsEnderecos(texto: string, marcas: Omit<TrechoDaReferencia, "texto" | "endereco">): TrechoDaReferencia[] {
  const saida: TrechoDaReferencia[] = [];
  let ate = 0;
  for (const m of texto.matchAll(ENDERECO)) {
    const { url, sobra } = semAPontuacaoDoFim(m[0]);
    if (!url) continue;
    if (m.index! > ate) saida.push({ texto: texto.slice(ate, m.index!), ...marcas });
    saida.push({ texto: url, ...marcas, endereco: url });
    ate = m.index! + url.length;
    // A pontuação que vinha colada ao endereço volta para o texto de depois.
    if (sobra) ate = m.index! + m[0].length - sobra.length;
  }
  if (ate < texto.length) saida.push({ texto: texto.slice(ate), ...marcas });
  return saida;
}

/** O texto da tela em pedaços: *itálico*, **negrito** e os endereços que se clicam. */
export function trechosDaReferencia(texto: string): TrechoDaReferencia[] {
  const saida: TrechoDaReferencia[] = [];
  let resto = texto;
  while (resto) {
    const m = resto.match(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/);
    if (!m || m.index === undefined) {
      saida.push(...comOsEnderecos(resto, {}));
      break;
    }
    if (m.index > 0) saida.push(...comOsEnderecos(resto.slice(0, m.index), {}));
    if (m[1] !== undefined) saida.push(...comOsEnderecos(m[1], { negrito: true }));
    else saida.push(...comOsEnderecos(m[2], { italico: true }));
    resto = resto.slice(m.index + m[0].length);
  }
  return juntarOsVizinhos(saida);
}

/** Os pedaços de uma referência como o texto da tela: o itálico e o negrito entre asteriscos; as outras marcas ficam só como texto. */
export function textoDaReferenciaAMao(pedacos: TrechoDaReferencia[]): string {
  return pedacos.map((p) => (p.negrito && !p.italico ? `**${p.texto}**` : p.italico ? `*${p.texto}*` : p.texto)).join("");
}

/** A referência escrita à mão: o texto da tela e o que o processador monta agora (sem as marcas). */
export function aReferenciaAMao(texto: string, automatica: string): ReferenciaAMao {
  return { texto: trechosDaReferencia(texto), automatica };
}

/** Os pedaços vizinhos com as mesmas marcas viram um só (a tela escreve e lê sem "emendas"). */
function juntarOsVizinhos<T extends { texto: string }>(pedacos: T[]): T[] {
  const saida: T[] = [];
  for (const p of pedacos) {
    if (!p.texto) continue;
    const ultimo = saida[saida.length - 1];
    const { texto: _t, ...marcas } = p;
    const { texto: _u, ...marcasDoUltimo } = (ultimo ?? {}) as T;
    if (ultimo && JSON.stringify(marcas) === JSON.stringify(marcasDoUltimo) && !("endereco" in marcas)) ultimo.texto += p.texto;
    else saida.push({ ...p });
  }
  return saida;
}
