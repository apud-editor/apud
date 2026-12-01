import type { CSSProperties } from "react";

import { ABELHA, CAIXA_DO_FAVO, LETRAS_DO_NOME, LINHAS_DO_FAVO, LOGO_HORIZONTAL } from "./desenho";

/**
 * Marca do Apud (kit v2, 01/12/2026) em SVG "de verdade" (não imagem): as
 * cores vêm do tema e cada linha do favo é uma peça separada, para a animação
 * "o parágrafo se escreve" (marca.css, classes `mk-*`).
 *
 * - `Logo`: a versão horizontal, o favo e o nome "apud" (Painel, assistente,
 *   "Sobre o Apud"). O nome é desenho, nunca texto digitado, e não leva ponto:
 *   o ponto mora no favo (é a abelha).
 * - `Simbolo`: só o favo (cabeçalho do editor).
 *
 * Cores: favo na cor de destaque (cobalto; azul claro no escuro); nome e
 * abelha na cor da logo (grafite; branco no escuro).
 *
 * A animação acontece quando o elemento de fora com a classe `mk-gatilho`
 * recebe o mouse ou o foco do teclado, e não acontece para quem pediu menos
 * movimento no sistema (o favo fica parado e pronto).
 */

type PropsDaMarca = {
  /** Altura em pixels (a largura acompanha a proporção). */
  altura: number;
  /** Texto para leitores de tela; vazio = só enfeite. */
  titulo?: string;
};

/** As cinco linhas e a abelha. Cada linha tem um "rastro" (a linha apagada que aparece enquanto ela se escreve). */
function Favo() {
  return (
    <>
      {LINHAS_DO_FAVO.map((d, i) => (
        <g key={i} className={`mk-linha mk-linha-${i + 1}`}>
          <path className="mk-rastro" d={d} />
          <path className="mk-tinta" d={d} />
        </g>
      ))}
      <circle className="mk-abelha" cx={ABELHA.cx} cy={ABELHA.cy} r={ABELHA.r} />
    </>
  );
}

function propsDeAcessibilidade(titulo: string) {
  return {
    role: titulo ? ("img" as const) : undefined,
    "aria-label": titulo || undefined,
    "aria-hidden": titulo ? undefined : (true as const),
    focusable: "false" as const,
  };
}

export function Logo({ altura, titulo = "apud" }: PropsDaMarca) {
  const c = LOGO_HORIZONTAL.caixa;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  return (
    <svg className="mk-logo" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} {...propsDeAcessibilidade(titulo)}>
      <g className="mk-favo" transform={LOGO_HORIZONTAL.favo}>
        <Favo />
      </g>
      <path className="mk-nome" transform={LOGO_HORIZONTAL.nome} fill="currentColor" fillRule="evenodd" d={LETRAS_DO_NOME} />
    </svg>
  );
}

export function Simbolo({ altura, titulo = "apud" }: PropsDaMarca) {
  const c = CAIXA_DO_FAVO;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  return (
    <svg className="mk-simbolo" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} {...propsDeAcessibilidade(titulo)}>
      <g className="mk-favo">
        <Favo />
      </g>
    </svg>
  );
}
