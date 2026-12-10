// Ícones de interface da barra de ferramentas e da coluna da direita.
// Traço fino, no estilo do protótipo da v2 (conjunto Tabler, licença MIT, copiado como
// caminhos de SVG: nada vem da internet). A cor vem do texto do botão (currentColor).

import type { ReactNode } from "react";

const CAMINHOS = {
  desfazer: (
    <>
      <path d="M9 14l-4-4 4-4" />
      <path d="M5 10h11a4 4 0 1 1 0 8h-1" />
    </>
  ),
  refazer: (
    <>
      <path d="M15 14l4-4-4-4" />
      <path d="M19 10H8a4 4 0 1 0 0 8h1" />
    </>
  ),
  negrito: (
    <>
      <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z" />
      <path d="M13 12h1a3.5 3.5 0 0 1 0 7H7v-7" />
    </>
  ),
  italico: (
    <>
      <path d="M11 5h6" />
      <path d="M7 19h6" />
      <path d="M14 5l-4 14" />
    </>
  ),
  sobrescrito: (
    <>
      <path d="M5 7l8 10" />
      <path d="M13 7l-8 10" />
      <path d="M16 6a2 2 0 1 1 3.6 1.2L16 11h5" />
    </>
  ),
  lista: (
    <>
      <path d="M9 6h11" />
      <path d="M9 12h11" />
      <path d="M9 18h11" />
      <path d="M5 6v.01" />
      <path d="M5 12v.01" />
      <path d="M5 18v.01" />
    </>
  ),
  listaEmSequencia: (
    <>
      <path d="M11 6h9" />
      <path d="M11 12h9" />
      <path d="M11 18h9" />
      <path d="M4 6h1v4" />
      <path d="M4 10h2" />
      <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
    </>
  ),
  quebraDePagina: (
    <>
      <path d="M6 9V4h12v5" />
      <path d="M6 15v5h12v-5" />
      <path d="M3 12h2" />
      <path d="M9 12h2" />
      <path d="M13 12h2" />
      <path d="M19 12h2" />
    </>
  ),
  citar: (
    <>
      <path d="M6 17h3l2-4V7H5v6h3" />
      <path d="M14 17h3l2-4V7h-6v6h3" />
    </>
  ),
  tabela: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 10h16" />
      <path d="M10 4v16" />
    </>
  ),
  figura: (
    <>
      <path d="M15 8h.01" />
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M4 15l4-4a3 5 0 0 1 3 0l5 5" />
      <path d="M14 14l1-1a3 5 0 0 1 3 0l2 2" />
    </>
  ),
  nota: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8.5 7.5h7" />
      <path d="M8.5 11h4" />
      <path d="M8.5 17h3" />
    </>
  ),
  engrenagem: (
    <>
      <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065" />
      <path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0-6 0" />
    </>
  ),
  arquivo: (
    <>
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21h-10a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
    </>
  ),
  mais: (
    <>
      <path d="M12 5l0 14" />
      <path d="M5 12l14 0" />
    </>
  ),
  fechar: (
    <>
      <path d="M18 6l-12 12" />
      <path d="M6 6l12 12" />
    </>
  ),
  alca: (
    <>
      <path d="M9 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M9 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M9 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M15 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M15 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M15 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
    </>
  ),
  chevronDireita: <path d="M9 6l6 6l-6 6" />,
  chevronBaixo: <path d="M6 9l6 6l6 -6" />,
  chevronEsquerda: <path d="M15 6l-6 6l6 6" />,
  // A busca de regra do Editor de modelo (4b-6a): a lupa do conjunto Tabler.
  lupa: (
    <>
      <path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" />
      <path d="M21 21l-6 -6" />
    </>
  ),
  // As pastas dos trabalhos (4b-2): a pasta do conjunto Tabler, e a mesma com um "+".
  pasta: <path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2" />,
  pastaMais: (
    <>
      <path d="M12 19h-7a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v3.5" />
      <path d="M16 19h6" />
      <path d="M19 16v6" />
    </>
  ),
  pontos: (
    <>
      <path d="M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
    </>
  ),
  cima: (
    <>
      <path d="M12 5v14" />
      <path d="M18 11l-6-6" />
      <path d="M6 11l6-6" />
    </>
  ),
  baixo: (
    <>
      <path d="M12 5v14" />
      <path d="M18 13l-6 6" />
      <path d="M6 13l6 6" />
    </>
  ),
  etiquetas: (
    <>
      <path d="M7.5 7.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
      <path d="M3 6v5.172a2 2 0 0 0 .586 1.414l7.71 7.71a2.41 2.41 0 0 0 3.408 0l5.592-5.592a2.41 2.41 0 0 0 0-3.408l-7.71-7.71a2 2 0 0 0-1.414-.586h-5.172a3 3 0 0 0-3 3z" />
    </>
  ),
  previa: (
    <>
      <path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0-4 0" />
      <path d="M21 12c-2.4 4-5.4 6-9 6s-6.6-2-9-6c2.4-4 5.4-6 9-6s6.6 2 9 6" />
    </>
  ),
  referencias: (
    <>
      <path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0" />
      <path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0" />
      <path d="M3 6v13" />
      <path d="M12 6v13" />
      <path d="M21 6v13" />
    </>
  ),
  cadeado: (
    <>
      <path d="M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2l0-6" />
      <path d="M11 16a1 1 0 1 0 2 0a1 1 0 0 0-2 0" />
      <path d="M8 11v-4a4 4 0 1 1 8 0v4" />
    </>
  ),
  ajustes: (
    <>
      <path d="M14 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0" />
      <path d="M4 6l8 0" />
      <path d="M16 6l4 0" />
      <path d="M8 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0" />
      <path d="M4 12l2 0" />
      <path d="M10 12l10 0" />
      <path d="M17 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0" />
      <path d="M4 18l11 0" />
      <path d="M19 18l1 0" />
    </>
  ),
  tabelaJuntar: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M12 5v3" />
      <path d="M12 16v3" />
      <path d="M6 12h4" />
      <path d="M8.5 9.5l2.5 2.5-2.5 2.5" />
      <path d="M18 12h-4" />
      <path d="M15.5 9.5l-2.5 2.5 2.5 2.5" />
    </>
  ),
  tabelaSeparar: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M12 5v14" />
      <path d="M10 12H6" />
      <path d="M7.5 9.5L5 12l2.5 2.5" />
      <path d="M14 12h4" />
      <path d="M16.5 9.5L19 12l-2.5 2.5" />
    </>
  ),
  alinharEsquerda: (
    <>
      <path d="M4 6h16" />
      <path d="M4 12h10" />
      <path d="M4 18h14" />
    </>
  ),
  alinharCentro: (
    <>
      <path d="M4 6h16" />
      <path d="M8 12h8" />
      <path d="M6 18h12" />
    </>
  ),
  alinharDireita: (
    <>
      <path d="M4 6h16" />
      <path d="M10 12h10" />
      <path d="M6 18h14" />
    </>
  ),
  barraRecolher: (
    <>
      <path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" />
      <path d="M9 4v16" />
      <path d="M15 10l-2 2l2 2" />
    </>
  ),
  barraMostrar: (
    <>
      <path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" />
      <path d="M9 4v16" />
      <path d="M14 10l2 2l-2 2" />
    </>
  ),
  // 17e-C: os botões de linha e de coluna da barra da tabela, só com o ícone numa barra estreita (Tabler, licença MIT).
  linhaMais: (
    <>
      <path d="M20 6v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1z" />
      <path d="M12 15v4" />
      <path d="M14 17h-4" />
    </>
  ),
  linhaMenos: (
    <>
      <path d="M20 6v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1z" />
      <path d="M10 16l4 4" />
      <path d="M10 20l4-4" />
    </>
  ),
  colunaMais: (
    <>
      <path d="M6 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
      <path d="M15 12h4" />
      <path d="M17 10v4" />
    </>
  ),
  colunaMenos: (
    <>
      <path d="M6 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
      <path d="M16 10l4 4" />
      <path d="M16 14l4-4" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type NomeDoIcone = keyof typeof CAMINHOS;

/** Um ícone de interface. É só enfeite: o botão que o usa precisa ter `aria-label`. */
export function Icone({
  nome,
  tamanho = 18,
  classe,
}: {
  nome: NomeDoIcone;
  tamanho?: number;
  /** Uma classe a mais, para o CSS esconder ou mostrar o ícone. */
  classe?: string;
}) {
  return (
    <svg
      className={classe ? `ic ${classe}` : "ic"}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {CAMINHOS[nome]}
    </svg>
  );
}
