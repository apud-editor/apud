// Peças do conversor para os blocos da fase 3 que não dependem do Typst:
// o ponto final da citação longa, os arquivos das imagens e a largura
// padrão de uma figura. Ficam separadas para serem testadas sozinhas.

import {
  ehCitacao,
  ehTexto,
  imagensUsadas,
  type Documento,
  type Figura,
  type FormatoDeImagem,
  type Imagem,
  type Trecho,
  type TrechoDeTexto,
} from "../documento/modelo";
import type { FormaResolvida } from "../forma";
import { larguraDaArea } from "../forma/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";

/**
 * Uma abreviatura no fim do texto, com o ponto dela: as que costumam fechar uma frase ("etc.", "et al.", "Ltda.",
 * "Jr.", "op. cit.") e as de letras com ponto ("S.A.", "a.C.", "i.e."). Uma letra sozinha ("a vitamina C.") não
 * conta: no fim de uma citação, ela é mais o fim da frase que uma inicial.
 */
const ABREVIATURA_NO_FIM = /(?:(?:^|[^\p{L}])(?:etc|al|cit|ibid|ltda|cia|jr|sr|sra|dr|dra|prof|profa|coord|orgs?|eds?|trad|inc)|(?:\p{L}\.)+\p{L})\.$/iu;

/**
 * Onde fica o ponto final de uma citação longa que termina com a chamada:
 *   - "depois" (ABNT): ... semana seguinte (Silva, 2019, p. 15).
 *   - "antes" (APA):   ... semana seguinte. (Silva, 2019, p. 15)
 * A pessoa pode ter escrito de um jeito ou de outro: vale a norma (decisão de
 * 21/11/2026). Trocar de norma não pede para reescrever nada. Só o ponto
 * final simples muda de lugar; reticências, "?" e "!" ficam como estão, e
 * uma citação longa que não termina com a chamada fica igual. O ponto de uma
 * abreviatura no fim ("etc.", "et al.", "Ltda.", "a.C.") fica com ela; na ABNT,
 * o ponto final vai depois da chamada: "... revistas etc. (Silva, 2019)."
 * (R0c-11, B-S6). Na APA, o ponto da abreviatura já fecha a frase.
 */
export function pontoDaCitacaoLonga(trechos: Trecho[], onde: "antes" | "depois" | undefined): Trecho[] {
  if (!onde) return trechos;
  // A última chamada, com só pontuação ou espaço depois dela.
  let c = -1;
  for (let i = trechos.length - 1; i >= 0; i--) {
    const t = trechos[i];
    if (ehCitacao(t)) {
      c = i;
      break;
    }
    if (!ehTexto(t) || !/^[\s.]*$/.test(t.texto)) return trechos;
  }
  if (c <= 0) return trechos;
  const depois = trechos.slice(c + 1);
  const textoDepois = depois.map((t) => (ehTexto(t) ? t.texto : "")).join("").trim();
  // O último texto antes da chamada (com letras, não só espaço).
  const comLetras = (t: Trecho): t is TrechoDeTexto => ehTexto(t) && t.texto.trim() !== "";
  let a = c - 1;
  while (a >= 0 && !comLetras(trechos[a])) a--;
  // Entre ele e a chamada, só espaço (nada de outra citação ou nota).
  if (a < 0 || trechos.slice(a + 1, c).some((t) => !ehTexto(t))) return trechos;
  const anterior = trechos[a] as TrechoDeTexto;
  const semEspaco = anterior.texto.trimEnd();
  const espaco = anterior.texto.slice(semEspaco.length) + trechos.slice(a + 1, c).map((t) => (t as TrechoDeTexto).texto).join("");
  // O espaço fica todo no texto anterior; os trechos só de espaço saem.
  const saida: Trecho[] = [...trechos.slice(0, a), { ...anterior }, trechos[c]];
  const novoAnterior = saida[a] as TrechoDeTexto;
  novoAnterior.texto = semEspaco + espaco;

  if (onde === "depois") {
    // "seguinte. (Silva...)" → "seguinte (Silva...)." (e também "seguinte. (Silva...).")
    if ((textoDepois !== "" && textoDepois !== ".") || !/[^.]\.$/.test(semEspaco)) return trechos;
    novoAnterior.texto = (ABREVIATURA_NO_FIM.test(semEspaco) ? semEspaco : semEspaco.slice(0, -1)) + (espaco || " ");
    saida.push({ texto: "." });
    return saida;
  }
  // "seguinte (Silva...)." → "seguinte. (Silva...)"
  if (textoDepois !== ".") return trechos;
  if (!/[.?!…]$/.test(semEspaco)) novoAnterior.texto = `${semEspaco}.${espaco || " "}`;
  return saida;
}

const EXTENSOES: Record<FormatoDeImagem, string> = { png: "png", jpeg: "jpg", gif: "gif", webp: "webp", svg: "svg", pdf: "pdf" };

/** O nome da imagem dentro do Typst: a posição na lista, o código (sem sinais) e a extensão. */
export function caminhoDaImagem(imagem: Imagem, i: number): string {
  return `/imagens/${i}-${imagem.id.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 40)}.${EXTENSOES[imagem.formato]}`;
}

/**
 * As imagens do trabalho e, no fim, a logo que o modelo traz (4a-4, decisão 5),
 * se o trabalho ainda não tem a mesma imagem. A logo fica no modelo (e na
 * cópia dele no .apud), e não nas imagens do trabalho.
 */
export function imagensDoTrabalho(doc: Documento, modelo?: ModeloResolvido): Imagem[] {
  // 3n-1a: a imagem de fundo do modelo vem depois da logo (as posições de antes não mudam).
  const doModelo = [modelo?.dadosDaInstituicao?.logo, modelo?.dadosDaInstituicao?.imagemDeFundo];
  const saida = [...doc.imagens];
  for (const im of doModelo) if (im && !saida.some((x) => x.id === im.id)) saida.push(im);
  return saida.length === doc.imagens.length ? doc.imagens : saida;
}

/** Uma imagem com a proporção de uma página A4 em pé (a ficha que a biblioteca manda já montada na página; o PDF e o Word, 6b-1b). */
export function ehPaginaInteira(i: Imagem): boolean {
  if (!i.largura || !i.altura) return false;
  return Math.abs(i.altura / i.largura - 29.7 / 21) < 0.02;
}

/** Os caminhos das imagens, pelo código (com a logo do modelo). */
export function caminhosDasImagens(doc: Documento, modelo?: ModeloResolvido): Map<string, string> {
  return new Map(imagensDoTrabalho(doc, modelo).map((im, i) => [im.id, caminhoDaImagem(im, i)]));
}

/** Um PNG de 1 × 1 ponto, transparente: no PDF/A e no Word, no lugar de um PDF que não se desenhou. */
export const PNG_EM_BRANCO = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

/** Um arquivo que o motor Typst precisa receber junto com o código: as imagens das figuras. */
export interface ArquivoDoTypst {
  caminho: string;
  dados: Uint8Array;
}

/**
 * As imagens que as figuras usam, prontas para o motor Typst. Com o modelo,
 * vão também a logo que ele traz (4a-4), para a capa que a pede nas faixas, e
 * a imagem de fundo (3n-1a).
 */
export function arquivosDasImagens(doc: Documento, modelo?: ModeloResolvido): ArquivoDoTypst[] {
  const usadas = imagensUsadas(doc.blocos);
  for (const im of [modelo?.dadosDaInstituicao?.logo, modelo?.dadosDaInstituicao?.imagemDeFundo]) if (im) usadas.add(im.id);
  return imagensDoTrabalho(doc, modelo).flatMap((im, i) => (usadas.has(im.id) ? [{ caminho: caminhoDaImagem(im, i), dados: deBase64(im.dados) }] : []));
}

export function paraBase64(bytes: Uint8Array): string {
  let texto = "";
  const parte = 0x8000;
  for (let i = 0; i < bytes.length; i += parte) texto += String.fromCharCode(...bytes.subarray(i, i + parte));
  return btoa(texto);
}

export function deBase64(dados: string): Uint8Array {
  const binario = atob(dados);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

/**
 * A largura de uma figura sem largura escolhida, em porcentagem da largura do
 * texto: o tamanho natural da imagem (como no Word, a 96 pontos por
 * polegada; num PDF, o da página, que se conta em 72), sem passar da largura
 * do texto. Sem o tamanho, a largura toda.
 */
export function larguraPadrao(imagem: Imagem | undefined, larguraDoTextoCm: number): number {
  if (!imagem?.largura || larguraDoTextoCm <= 0) return 100;
  const cm = (imagem.largura / (imagem.formato === "pdf" ? 72 : 96)) * 2.54;
  return Math.max(10, Math.min(100, Math.round((cm / larguraDoTextoCm) * 1000) / 10));
}

/**
 * A largura com que uma figura sai, em porcentagem de onde ela fica: a escolhida ou a padrão. Na página deitada, que é baixa,
 * ela diminui até caber na altura (R26a).
 */
export function larguraDaFigura(b: Figura, imagem: Imagem | undefined, forma: Pick<FormaResolvida, "ilustracoes" | "pagina">): number {
  const area = larguraDaArea(b, forma);
  const largura = b.largura ?? larguraPadrao(imagem, area);
  const maxima = forma.ilustracoes.alturaDaFigura;
  if (!maxima || !imagem?.largura || !imagem.altura) return largura;
  return Math.min(largura, Math.floor(((maxima * imagem.largura) / imagem.altura / area) * 1000) / 10);
}
