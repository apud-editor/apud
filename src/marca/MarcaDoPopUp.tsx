// A marca no pop-up "Anotar lendo" (R15e): a abelha sai para buscar um trecho e volta com ele. São quatro momentos, com a colmeia de
// 22 px de largura:
//
// - recolhido: a colmeia inteira, com o pingo e a abelha embaixo dele;
// - vazio (aberto, à espera de um trecho): a abelha saiu; cinco pontinhos vão do lugar dela até onde ela está, em mel;
// - escrito: a colmeia com o pingo, sem a abelha;
// - volta (a anotação foi para o disco): o pingo se recolhe, a abelha volta voando e pousa, e o mel corre pela linha e para em cima dela.
//
// A abelha nunca encosta no pingo, só há uma por vez, e o mel nunca desce direto da linha. Os desenhos e as curvas são os do kit
// (desenho.ts, mel.ts); aqui só há o caminho da volta e os tempos.

import { useLayoutEffect, useRef } from "react";
import { semMovimento } from "../tema/movimento";
import { LINHAS_DO_FAVO, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";
import { quadrosDoMel } from "./Marca";
import { melChegando, melRecolhendo } from "./mel";

export type MomentoDaMarca = "recolhido" | "vazio" | "escrito" | "volta";

/** Em px, a partir do canto da colmeia. */
export const CAIXA = { x: 165, y: 174, largura: 694, altura: 676 } as const;
export const LARGURA = 22;
export const ABELHA_PEQUENA = { cx: 17.03, cy: 19.15, r: 2.1 } as const;

/** Os pontinhos do voo e a abelha no fim deles. */
export const RASTRO = [
  { cx: 20.95, cy: 20.28, opacidade: 0.4 },
  { cx: 25.37, cy: 20.12, opacidade: 0.5 },
  { cx: 29.53, cy: 18.59, opacidade: 0.6 },
  { cx: 33.14, cy: 16.03, opacidade: 0.7 },
  { cx: 36.09, cy: 12.72, opacidade: 0.8 },
] as const;
export const ABELHA_FORA = { cx: 38.6, cy: 8.4, r: 2.1 } as const;

/** A volta, a partir do lugar da abelha: [parte do tempo, x, y]. */
export const CAMINHO_DA_VOLTA: [number, number, number][] = [
  [0, 128, -8],
  [0.3, 84, -13],
  [0.42, 62, -9],
  [0.52, 50, -14],
  [0.6, 60, -18],
  [0.7, 50, -12],
  [0.85, 20, -9],
  [1, 0, 0],
];

/** Os tempos da volta, em ms desde que a anotação foi para o disco. "Salvo" aparece depois do pouso. */
export const VOLTA = { pousa: 950, recolheu: 300, melSai: 850, fim: 1350, palavras: 1000, palavrasProntas: 1100 };

/** Quem anda com a abelha na volta. `espaco`: até onde ela pode ir, em px, a partir do canto da colmeia; o caminho encurta para
 * caber, e ela não passa por cima das letras. */
export function quadrosDaVolta(espaco = Infinity): Keyframe[] {
  const cabe = Math.min(1, Math.max(0.3, (espaco - ABELHA_PEQUENA.cx - ABELHA_PEQUENA.r) / CAMINHO_DA_VOLTA[0][1]));
  return CAMINHO_DA_VOLTA.map(([offset, x, y]) => ({ offset, translate: `${Math.round(x * cabe * 10) / 10}px ${y}px`, easing: "cubic-bezier(.4,.05,.3,1)" }));
}

/** A colmeia e a abelha. `ate`: o que vem depois do lugar por onde a abelha volta ("Desfazer"), na mesma pastilha. É um seletor, e
 * não um `ref`: o de quem vem depois dela na página ainda está vazio quando ela começa a voltar. */
export function MarcaDoPopUp({ momento, ate }: { momento: MomentoDaMarca; ate?: string }) {
  const linha = useRef<SVGPathElement>(null);
  const abelha = useRef<SVGCircleElement>(null);
  useLayoutEffect(() => {
    if (momento !== "volta" || semMovimento()) return;
    const [l, a] = [linha.current, abelha.current];
    if (!l || !a || typeof l.animate !== "function") return;
    const fim = ate && a.closest("[data-pega]")?.querySelector(ate);
    const espaco = fim ? fim.getBoundingClientRect().left - a.ownerSVGElement!.getBoundingClientRect().left : undefined;
    const reta = `path("${SEGUNDA_LINHA_SEM_PINGO}")`;
    const andam = [
      l.animate(quadrosDoMel(melRecolhendo), { duration: VOLTA.recolheu, fill: "forwards" }),
      l.animate([{ d: reta }, { d: reta }] as Keyframe[], { delay: VOLTA.recolheu, duration: VOLTA.melSai - VOLTA.recolheu, fill: "forwards" }),
      l.animate(quadrosDoMel(melChegando), { delay: VOLTA.melSai, duration: VOLTA.fim - VOLTA.melSai, fill: "forwards" }),
      a.animate(quadrosDaVolta(espaco || undefined), { duration: VOLTA.pousa, fill: "both" }),
      a.animate(
        [
          { opacity: 0, fill: "var(--mel)" },
          { opacity: 1, offset: 0.08, fill: "var(--mel)" },
          { opacity: 1, offset: 0.85, fill: "var(--mel)" },
          { opacity: 1, fill: "var(--logo)" },
        ],
        { duration: VOLTA.pousa, fill: "both" },
      ),
    ];
    return () => andam.forEach((x) => x.cancel());
  }, [momento, ate]);
  const emCasa = momento === "recolhido" || momento === "volta";
  return (
    <span className="mk-volta" aria-hidden="true" data-momento={momento}>
      <svg className="mk-volta__colmeia" viewBox={`${CAIXA.x} ${CAIXA.y} ${CAIXA.largura} ${CAIXA.altura}`} focusable="false">
        {LINHAS_DO_FAVO.map((d, i) => (
          <path key={i} ref={i === 1 ? linha : undefined} d={d} />
        ))}
      </svg>
      <svg className="mk-volta__voo" viewBox="0 0 42 22" focusable="false">
        {emCasa ? <circle ref={abelha} className="mk-volta__abelha" cx={ABELHA_PEQUENA.cx} cy={ABELHA_PEQUENA.cy} r={ABELHA_PEQUENA.r} /> : null}
        {momento === "vazio" ? (
          <g className="mk-volta__fora">
            {RASTRO.map(({ cx, cy, opacidade }) => (
              <circle key={cx} cx={cx} cy={cy} r={0.85} opacity={opacidade} />
            ))}
            <circle cx={ABELHA_FORA.cx} cy={ABELHA_FORA.cy} r={ABELHA_FORA.r} />
          </g>
        ) : null}
      </svg>
    </span>
  );
}
