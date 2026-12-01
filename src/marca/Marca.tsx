import type { CSSProperties } from "react";

import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LETRAS_DO_NOME, LINHAS_DA_PAGINA, LINHAS_DO_FAVO, LOGO_HORIZONTAL } from "./desenho";

/**
 * Marca do Apud (kit v2, 01/12/2026) em SVG "de verdade" (não imagem): as
 * cores vêm do tema e cada linha do favo é uma peça separada, para a animação
 * "o favo vira página" (marca.css, classes `mk-*`): enquanto o mouse está em
 * cima, as linhas se alinham num parágrafo (`LINHAS_DA_PAGINA`) e a abelha vai
 * para o fim da última; ao sair, tudo volta a ser favo.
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

/** As cinco linhas e a abelha. Cada linha leva a sua forma de página numa variável do CSS. */
function Favo() {
  const passo = ABELHA_NA_PAGINA.cx - ABELHA.cx;
  return (
    <>
      {LINHAS_DO_FAVO.map((d, i) => (
        <path
          key={i}
          className={`mk-linha mk-linha-${i + 1}`}
          d={d}
          style={{ ["--mk-pagina" as string]: `path("${LINHAS_DA_PAGINA[i]}")` }}
        />
      ))}
      <circle
        className="mk-abelha"
        cx={ABELHA.cx}
        cy={ABELHA.cy}
        r={ABELHA.r}
        style={{ ["--mk-passo" as string]: `${passo.toFixed(1)}px` }}
      />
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

/**
 * O favo se escrevendo (0d-2): para as esperas de verdade (a Prévia montando as
 * páginas, o PDF sendo montado). As linhas nascem da esquerda para a direita,
 * uma por vez, com a abelha na ponta; ao terminar, o favo fica pronto e só a
 * abelha respira devagar até a espera acabar (abelha.css). Parado e pronto para
 * quem pediu menos movimento. É só enfeite: o texto ao lado diz o que acontece.
 * Cores: favo e abelha na cor de destaque; dentro de um botão, na cor do texto.
 * `rapida`: a escrita em 0,87 s, para as esperas curtas da Prévia e do PDF
 * (a de 2,5 s é para a primeira montagem da Prévia, que leva alguns segundos).
 */
export function Escrevendo({ altura, rapida = false }: { altura: number; rapida?: boolean }) {
  const c = CAIXA_DO_FAVO;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  return (
    <svg className={rapida ? "mk-escrevendo mk-rapida" : "mk-escrevendo"} viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} aria-hidden="true" focusable="false">
      {LINHAS_DO_FAVO.map((d, i) => (
        <path key={i} className="mk-e-linha" d={d} style={{ ["--i" as string]: i }} />
      ))}
      <circle className="mk-e-abelha" cx={ABELHA.cx} cy={ABELHA.cy} r={ABELHA.r} />
    </svg>
  );
}

/**
 * O favo apagado com a abelha esperando (0d-2): as telas vazias (Seus trabalhos
 * sem nenhum trabalho, a gaveta de fontes sem nenhuma fonte). Parado, sem
 * movimento nenhum. As linhas ficam num tom bem claro do destaque; a abelha, firme.
 */
export function FavoApagado({ altura }: { altura: number }) {
  const c = CAIXA_DO_FAVO;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  return (
    <svg className="mk-apagado" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} aria-hidden="true" focusable="false">
      {LINHAS_DO_FAVO.map((d, i) => (
        <path key={i} className="mk-a-linha" d={d} />
      ))}
      <circle className="mk-a-abelha" cx={ABELHA.cx} cy={ABELHA.cy} r={ABELHA.r} />
    </svg>
  );
}
