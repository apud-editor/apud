// Os ícones dos 24 tipos de fonte (5f-4a), no estilo Tabler (MIT, traço 1,75), o mesmo dos ícones do editor
// (src/editor/icones.tsx). O desenho de cada um foi mostrado ao Francisco na maquete do seletor de tipos.

import type { ReactNode } from "react";
import type { TipoDeReferencia } from "../documento/modelo";

const p = (d: string) => <path key={d} d={d} />;
const traços = (...ds: string[]): ReactNode => ds.map(p);

const LIVRO = traços("M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0", "M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0", "M3 6v13", "M12 6v13", "M21 6v13");
const DOCUMENTO = traços("M14 3v4a1 1 0 0 0 1 1h4", "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z");

const CAMINHOS: Record<TipoDeReferencia, ReactNode> = {
  livro: LIVRO,
  capitulo: traços("M19 4v16h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12z", "M19 16h-12a2 2 0 0 0 -2 2", "M9 8h6"),
  artigo: traços("M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z", "M7 8h10", "M7 12h10", "M7 16h10"),
  tese: traços("M22 9l-10 -4l-10 4l10 4l10 -4v6", "M6 10.6v5.4a6 3 0 0 0 12 0v-5.4"),
  site: traços("M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0", "M3.6 9h16.8", "M3.6 15h16.8", "M11.5 3a17 17 0 0 0 0 18", "M12.5 3a17 17 0 0 1 0 18"),
  evento: traços("M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z", "M16 3v4", "M8 3v4", "M4 11h16"),
  relatorio: (
    <>
      {DOCUMENTO}
      {traços("M9 13h6", "M9 17h6")}
    </>
  ),
  lei: traços("M12 3v18", "M9 21h6", "M5 7l-2 6a3 3 0 0 0 6 0l-2 -6", "M19 7l-2 6a3 3 0 0 0 6 0l-2 -6", "M3 7h18"),
  noticia: traços("M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1 -4 0v-13a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1v12a3 3 0 0 0 3 3h11", "M8 8h4", "M8 12h4", "M8 16h4"),
  "rede-social": traços("M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0", "M16 12v1.5a2.5 2.5 0 0 0 5 0v-1.5a9 9 0 1 0 -5.5 8.28"),
  jurisprudencia: traços(
    "M13 10l7.383 7.418c.823 .82 .823 2.148 0 2.967a2.11 2.11 0 0 1 -2.976 0l-7.407 -7.385",
    "M6 9l4 4",
    "M13 10l-4 -4",
    "M3 21h7",
    "M6.793 15.793l-3.586 -3.586a1 1 0 0 1 0 -1.414l2.293 -2.293l.5 .5l3 -3l-.5 -.5l2.293 -2.293a1 1 0 0 1 1.414 0l3.586 3.586a1 1 0 0 1 0 1.414l-2.293 2.293l-.5 -.5l-3 3l.5 .5l-2.293 2.293a1 1 0 0 1 -1.414 0z",
  ),
  "norma-tecnica": traços("M12 15m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0", "M10 7h4", "M10 18v4l2 -1l2 1v-4", "M10 19h-2a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-2"),
  patente: traços("M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7", "M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3", "M9.7 17h4.6"),
  verbete: (
    <>
      {LIVRO}
      {traços("M7 10h2", "M15 10h2")}
    </>
  ),
  "documento-de-arquivo": traços("M3 4m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z", "M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10", "M10 12h4"),
  generica: traços("M5 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0", "M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0", "M17 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"),
  "filme-e-video": traços("M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z", "M8 4v16", "M16 4v16", "M4 8h4", "M4 16h4", "M4 12h16", "M16 8h4", "M16 16h4"),
  "documento-sonoro": traços("M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0", "M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0", "M9 17v-13h10v13", "M9 8h10"),
  "entrevista-e-correspondencia": traços("M9 5a3 3 0 0 1 3 -3h0a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3h0a3 3 0 0 1 -3 -3z", "M5 10a7 7 0 0 0 14 0", "M8 21h8", "M12 17v4"),
  "software-e-dados": traços("M7 8l-4 4l4 4", "M17 8l4 4l-4 4", "M14 4l-4 16"),
  "pre-impressao": (
    <>
      {DOCUMENTO}
      {traços("M9 9h1", "M9 13h6", "M9 17h6")}
    </>
  ),
  imagem: traços("M15 8h.01", "M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3z", "M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5", "M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3"),
  mapa: traços("M3 7l6 -3l6 3l6 -3v13l-6 3l-6 -3l-6 3z", "M9 4v13", "M15 7v13"),
  apresentacao: traços("M3 4h18", "M4 4v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-10", "M12 16v4", "M9 20h6", "M8 12l3 -3l2 2l3 -3"),
};

/** O ícone de um tipo de fonte. É só enfeite: o botão que o usa tem o nome do tipo escrito. */
export function IconeDoTipo({ tipo, tamanho = 16 }: { tipo: TipoDeReferencia; tamanho?: number }) {
  return (
    <svg className="ic" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {CAMINHOS[tipo]}
    </svg>
  );
}
