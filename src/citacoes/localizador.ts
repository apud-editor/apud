// O localizador de uma citação ("15", "4-5", "1:56", "cap. 3"), lido e escrito. Sozinho, para quem só precisa dele: o pop-up
// "Anotar lendo" (R15e) não pode trazer o motor de citações junto.

import type { Localizador } from "../documento/referencias";

/** O tempo de um vídeo ou áudio: 1:56, 0:04, 1:02:30, ou um trecho, 1:56-2:10. */
export const TEMPO = /^\d{1,2}(:[0-5]\d){1,2}(\s*[-–]\s*\d{1,2}(:[0-5]\d){1,2})?$/;

/** Lê o que veio depois da vírgula. Devolve null se não parecer um localizador. */
export function localizadorDoTexto(texto: string): Localizador | null {
  const t = texto.trim().replace(/[,;]+$/, "").trim();
  if (!t) return null;
  if (TEMPO.test(t)) return { tipo: "outro", rotulo: "", valor: t };
  const pagina = t.match(/^(?:pp?\.?\s*)?(\d+(?:\s*[-–]\s*\d+)?)$/i);
  if (pagina) return { tipo: "pagina", valor: pagina[1].replace(/\s*[-–]\s*/, "-") };
  const outro = t.match(/^(\p{L}+\.?|§)\s*(\d\S*)$/u);
  if (outro) {
    const rotulo = outro[1] === "§" || outro[1].endsWith(".") ? outro[1] : `${outro[1]}.`;
    return { tipo: "outro", rotulo, valor: outro[2] };
  }
  return null;
}

/** O localizador como a pessoa o escreveria no campo da janelinha ("" quando não há). */
export function textoDoLocalizador(l?: Localizador): string {
  if (!l) return "";
  if (l.tipo === "pagina") return l.valor;
  // O tempo do vídeo ou áudio é um localizador sem tipo.
  return l.rotulo.trim() ? `${l.rotulo} ${l.valor}` : l.valor;
}

export type LeituraDoLocalizador = { ok: true; localizador?: Localizador } | { ok: false; mensagem: string };

/** Lê o campo: vazio tira o localizador; o resto precisa ser uma página, um tempo ou "tipo número". */
export function lerLocalizador(texto: string): LeituraDoLocalizador {
  const t = texto.trim();
  if (!t) return { ok: true };
  const l = localizadorDoTexto(t);
  if (!l) return { ok: false, mensagem: `Não entendi “${t}”. Escreva a página (15 ou 4-5), o tempo (1:56) ou o tipo e o número (cap. 3).` };
  return { ok: true, localizador: l };
}
