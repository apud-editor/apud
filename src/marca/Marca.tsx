import { useEffect, useRef, type CSSProperties } from "react";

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

/** Quanto mais rápido a abelha acaba a página quando a espera termina (0d-4). */
export const ACELERAR_AO_TERMINAR = 5;
/** A página virando colmeia, e o instante em que a colmeia fica à vista antes de sumir (ms). */
export const VIRAR_COLMEIA = 450;
export const COLMEIA_A_VISTA = 200;

/** O mínimo do desenho que `terminarAEscrita` usa (dá para testar sem navegador). */
export interface DesenhoAnimado {
  getAnimations?: (opcoes?: { subtree?: boolean }) => Animation[];
  querySelectorAll(seletor: string): ArrayLike<{ animate(quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation }>;
}

/**
 * A espera acabou: a abelha acaba a página depressa (as animações da escrita
 * andam ACELERAR_AO_TERMINAR vezes mais rápido), para de respirar, e a página
 * vira colmeia: as linhas voltam à forma do favo, todas juntas, e a abelha vai
 * do fim da página para o ponto final. A colmeia fica à vista um instante e
 * então `pronto()`. Sem animação (quem pediu menos movimento, ou um navegador
 * sem `getAnimations`), chama `pronto()` na hora.
 */
export function terminarAEscrita(desenho: DesenhoAnimado, semMovimento: boolean, pronto: () => void): () => void {
  let cancelado = false;
  if (semMovimento || typeof desenho.getAnimations !== "function") {
    pronto();
    return () => {};
  }
  const todas = desenho.getAnimations({ subtree: true });
  const respira = (a: Animation) => (a as CSSAnimation).animationName === "mk-respira";
  const escrita = todas.filter((a) => !respira(a));
  escrita.forEach((a) => a.updatePlaybackRate(ACELERAR_AO_TERMINAR));
  void Promise.all(escrita.map((a) => a.finished.catch(() => undefined))).then(async () => {
    if (cancelado) return;
    todas.filter(respira).forEach((a) => a.cancel());
    const jeito: KeyframeAnimationOptions = { duration: VIRAR_COLMEIA, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" };
    const linhas = Array.from(desenho.querySelectorAll(".mk-e-linha"));
    const viradas = linhas.map((linha, i) =>
      linha.animate([{ d: `path("${LINHAS_DA_PAGINA[i]}")` }, { d: `path("${LINHAS_DO_FAVO[i]}")` }] as Keyframe[], jeito),
    );
    const abelha = desenho.querySelectorAll(".mk-e-abelha")[0];
    const passo = (ABELHA_NA_PAGINA.cx - ABELHA.cx).toFixed(1);
    if (abelha) viradas.push(abelha.animate([{ translate: `${passo}px 0` }, { translate: "0 0" }] as Keyframe[], jeito));
    await Promise.all(viradas.map((a) => a.finished.catch(() => undefined)));
    if (cancelado) return;
    setTimeout(() => {
      if (!cancelado) pronto();
    }, COLMEIA_A_VISTA);
  });
  return () => {
    cancelado = true;
  };
}

/**
 * O carregando (0d-2; desde a 0d-4, "a abelha monta a página e ela vira
 * colmeia", ideia do Francisco): para as esperas de verdade (a Prévia montando
 * as páginas, o PDF sendo montado). Enquanto espera, a abelha escreve as cinco
 * linhas como uma página, da esquerda para a direita, uma por vez, e fica no fim
 * dela respirando devagar (abelha.css). Quando `pronto` fica verdadeiro (a espera
 * acabou), a página vira colmeia (`terminarAEscrita`) e o desenho avisa
 * `aoTerminar`: só então quem espera mostra o resultado (as páginas da Prévia).
 * Parado e pronto (o favo) para quem pediu menos movimento. É só enfeite: o texto
 * ao lado diz o que acontece. Cores: favo e abelha na cor de destaque; dentro de
 * um botão, na cor do texto.
 */
export function Escrevendo({ altura, pronto = false, aoTerminar }: { altura: number; pronto?: boolean; aoTerminar?: () => void }) {
  const c = CAIXA_DO_FAVO;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  const desenho = useRef<SVGSVGElement>(null);
  const aviso = useRef(aoTerminar);
  aviso.current = aoTerminar;
  useEffect(() => {
    if (!pronto || !desenho.current) return;
    const semMovimento = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    return terminarAEscrita(desenho.current, semMovimento, () => aviso.current?.());
  }, [pronto]);
  return (
    <svg ref={desenho} className="mk-escrevendo" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} aria-hidden="true" focusable="false">
      {LINHAS_DO_FAVO.map((d, i) => (
        <path key={i} className="mk-e-linha" d={d} style={{ ["--i" as string]: i, ["--mk-pagina" as string]: `path("${LINHAS_DA_PAGINA[i]}")` }} />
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
