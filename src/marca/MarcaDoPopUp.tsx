// A marca no pop-up "Anotar lendo" (R15e; os movimentos, R15i): a abelha só sai de casa quando ele está aberto e vazio, à espera de um
// trecho, e no voo de salvar. Em todos os outros momentos ela está embaixo do pingo, na cor do logo. A colmeia tem 22 px de largura.
//
// - casa: a colmeia inteira, com a abelha embaixo do pingo;
// - fora: ela voou por um caminho que é sempre o mesmo, e deixou cinco pontinhos em mel;
// - salvando: o pingo se recolhe, e ela sai, dá a volta e pousa; a linha fica reta até a anotação estar no disco;
// - salva: o mel corre pela linha e para em cima dela.
//
// A abelha é uma só, a mesma o tempo todo: o que muda no meio do caminho sai de onde ela está. Ela nunca encosta no pingo, e o mel nunca
// desce direto da linha. Os desenhos e as curvas do mel são os do kit (desenho.ts, mel.ts); aqui só há os caminhos dela e os tempos.

import { useEffect, useLayoutEffect, useRef } from "react";
import { semMovimento } from "../tema/movimento";
import { LINHAS_DO_FAVO, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";
import { quadrosDoMel } from "./Marca";
import { melChegando, melRecolhendo } from "./mel";

export type MomentoDaMarca = "casa" | "fora" | "salvando" | "salva";
type Par = readonly [number, number];

/** Em px, a partir do canto da colmeia. */
export const CAIXA = { x: 165, y: 174, largura: 694, altura: 676 } as const;
export const LARGURA = 22;
export const ABELHA_PEQUENA = { cx: 17.03, cy: 19.15, r: 2.1 } as const;

/** O caminho até o lugar em que ela espera, a partir da casa: [parte do caminho, x, y]. Os do meio são os pontinhos. */
export const CAMINHO_DE_FORA: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [0.1, 3.92, 1.13],
  [0.22, 8.34, 0.97],
  [0.41, 12.5, -0.56],
  [0.6, 16.11, -3.12],
  [0.79, 19.06, -6.43],
  [1, 21.57, -10.75],
];
export const RASTRO = CAMINHO_DE_FORA.slice(1, -1).map(([parte, x, y], i) => ({ parte, x, y, opacidade: (4 + i) / 10 }));
/** O nome da obra desliza no mesmo tempo e na mesma curva (src/anotacoes/lendo/movimentos.ts): a abelha nunca encosta nele. */
export const VOO_DE_FORA = { vai: 420, espera: 90, volta: 300, curva: "cubic-bezier(.65, 0, .35, 1)" } as const;

/** A volta do voo de salvar, a partir da casa: [parte do tempo, x, y]. */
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

/** Os tempos de salvar, em ms desde o clique. O mel e as palavras só vêm com a anotação no disco. */
export const VOLTA = { sai: 250, pousa: 1200, recolheu: 300, melSai: 1100, melCorre: 500, palavras: 1250 } as const;

/** Onde ela está nesta parte do caminho: uma curva lisa que passa por todos os pontos. */
export function lugarNoCaminho(p: number): Par {
  const c = CAMINHO_DE_FORA;
  let i = 0;
  while (i < c.length - 2 && p > c[i + 1][0]) i++;
  const u = (p - c[i][0]) / (c[i + 1][0] - c[i][0]);
  const ponto = (k: number) => c[Math.max(0, Math.min(c.length - 1, k))];
  const eixo = (j: 1 | 2) => {
    const [a, b, d, e] = [ponto(i - 1)[j], ponto(i)[j], ponto(i + 1)[j], ponto(i + 2)[j]];
    return 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u);
  };
  return [eixo(1), eixo(2)];
}

const entre = (x: number) => Math.max(0, Math.min(1, x));
const px = (n: number) => `${Math.round(n * 100) / 100}px`;
/** 0, a cor do logo; 1, a do mel. */
const cor = (mel: number) => `color-mix(in srgb, var(--mel) ${Math.round(mel * 100)}%, var(--logo))`;
/** Cada pontinho aparece quando ela passa por ele, e se apaga quando ela volta por ele. */
export const forcaDoPontinho = (i: number, p: number) => RASTRO[i].opacidade * entre((p - RASTRO[i].parte - 0.03) / 0.1);

/** Onde ela está agora: a parte do caminho, o que ela ainda está longe dele e quanto tem de mel. */
export interface Onde {
  p: number;
  longe: Par;
  mel: number;
}
const parada = (p: 0 | 1): Onde => ({ p, longe: [0, 0], mel: p });
const lugarDe = ({ p, longe }: Onde): Par => {
  const [x, y] = lugarNoCaminho(p);
  return [x + longe[0], y + longe[1]];
};
/** Com que cara ela está depois desta parte (`q`) da ida de `de` até `ate`. */
export function noMeio(de: Onde, ate: 0 | 1, q: number): Onde {
  const p = de.p + (ate - de.p) * q;
  // A cor muda no primeiro terço do caminho; de longe, aos poucos, a partir da que ela tinha.
  const doCaminho = entre(p / 0.3);
  const mel = de.longe[0] || de.longe[1] ? (ate ? de.mel + (1 - de.mel) * q : de.mel * entre((1 - q) / 0.3)) : doCaminho;
  return { p, longe: [de.longe[0] * (1 - q), de.longe[1] * (1 - q)], mel };
}
const PASSOS = 30;
export const quadrosDoVoo = (de: Onde, ate: 0 | 1): Keyframe[] =>
  Array.from({ length: PASSOS + 1 }, (_, k) => {
    const onde = noMeio(de, ate, k / PASSOS);
    const [x, y] = lugarDe(onde);
    return { translate: `${px(x)} ${px(y)}`, fill: cor(onde.mel) };
  });

/** O que sobra entre a abelha, no ponto mais longe da volta, e o "Desfazer", em px. */
const FOLGA = 4;

/** Salvar: ela sai de onde está até o começo da volta, e volta. `espaco`: até onde ela pode ir, em px, a partir do canto da colmeia; o
 * caminho encurta para caber, e ela não passa por cima das letras. */
export function quadrosDeSalvar(espaco = Infinity, de: Par = [0, 0]): Keyframe[] {
  const cabe = Math.min(1, Math.max(0.3, (espaco - FOLGA - ABELHA_PEQUENA.cx - ABELHA_PEQUENA.r) / CAMINHO_DA_VOLTA[0][1]));
  const saiu = VOLTA.sai / VOLTA.pousa;
  return [
    { offset: 0, translate: `${px(de[0])} ${px(de[1])}`, easing: "cubic-bezier(.35, 0, .35, 1)" },
    ...CAMINHO_DA_VOLTA.map(([parte, x, y]) => ({ offset: saiu + (1 - saiu) * parte, translate: `${px(x * cabe)} ${y}px`, easing: "cubic-bezier(.4, .05, .3, 1)" })),
  ];
}
/** A cor dela no voo de salvar: [parte do tempo, mel]. */
const COR_DE_SALVAR: readonly Par[] = [
  [0, 0],
  [0.1, 1],
  [0.88, 1],
  [1, 0],
];
const melDeSalvar = (t: number) => {
  const i = Math.max(1, COR_DE_SALVAR.findIndex(([parte]) => parte >= t));
  const [[t0, a], [t1, b]] = [COR_DE_SALVAR[i - 1], COR_DE_SALVAR[i]];
  return a + ((b - a) * (t - t0)) / (t1 - t0);
};

const andando = (a: Animation | null | undefined): a is Animation => !!a && a.playState !== "finished" && a.playState !== "idle";
const parteDe = (a: Animation) => a.effect?.getComputedTiming().progress ?? 0;

interface Desenho {
  linha: SVGPathElement;
  abelha: SVGCircleElement;
  pontinhos: SVGCircleElement[];
}

/** Quem move a abelha e o mel. O desenho parado de cada momento é o do React; isto só anima, por cima, de onde tudo está até ele. */
class QuemMove {
  private readonly d: Desenho;
  private onde: Onde;
  private fora: { voo: Animation; de: Onde; ate: 0 | 1 } | null = null;
  private salvar: Animation | null = null;
  private dosPontinhos: Animation[] = [];
  /** O pingo que se recolhe, ou que volta: de quanto a quanto. */
  private pingo: { a: Animation; de: number; ate: number } | null = null;
  private chega: { a: Animation; espera: number } | null = null;
  private reta = false;
  private comecou = 0;

  constructor(d: Desenho, fora: boolean) {
    this.d = d;
    this.onde = parada(fora ? 1 : 0);
  }

  private agora(): Onde {
    if (andando(this.salvar)) {
      const [x = 0, y = 0] = (getComputedStyle(this.d.abelha).translate || "").split(" ").map((v) => parseFloat(v) || 0);
      return { p: 0, longe: [x, y], mel: melDeSalvar(parteDe(this.salvar)) };
    }
    return this.fora && andando(this.fora.voo) ? noMeio(this.fora.de, this.fora.ate, parteDe(this.fora.voo)) : this.onde;
  }
  private pararAAbelha() {
    [this.fora?.voo, this.salvar, ...this.dosPontinhos].forEach((a) => a?.cancel());
    [this.fora, this.salvar, this.dosPontinhos] = [null, null, []];
  }

  voar(ate: 0 | 1) {
    const de = this.agora();
    this.pararAAbelha();
    this.onde = parada(ate);
    if (de.p === ate && !de.longe[0] && !de.longe[1]) return;
    const tempo: KeyframeAnimationOptions = { duration: ate ? VOO_DE_FORA.vai : VOO_DE_FORA.volta, delay: ate ? VOO_DE_FORA.espera : 0, easing: VOO_DE_FORA.curva, fill: "backwards" };
    this.fora = { voo: this.d.abelha.animate(quadrosDoVoo(de, ate), tempo), de, ate };
    this.dosPontinhos = this.d.pontinhos.map((c, i) => c.animate(Array.from({ length: PASSOS + 1 }, (_, k) => ({ opacity: forcaDoPontinho(i, noMeio(de, ate, k / PASSOS).p) })), tempo));
  }

  vooDeSalvar(espaco: number | undefined) {
    const de = this.agora();
    this.pararAAbelha();
    this.onde = parada(0);
    this.comecou = performance.now();
    this.salvar = this.d.abelha.animate(quadrosDeSalvar(espaco, lugarDe(de)), { duration: VOLTA.pousa });
    this.dosPontinhos = [this.d.abelha.animate(COR_DE_SALVAR.map(([offset, mel], i) => ({ offset, fill: cor(i ? mel : de.mel) })), { duration: VOLTA.pousa })];
    if (de.p) this.dosPontinhos.push(...this.d.pontinhos.map((c, i) => c.animate([{ opacity: forcaDoPontinho(i, de.p) }, { opacity: 0 }], VOLTA.sai)));
  }

  /** Quanto do pingo está recolhido: 0, inteiro; 1, a linha reta. Nulo: ele está chegando, e termina sozinho. */
  private recolhido(): number | null {
    if (this.pingo && andando(this.pingo.a)) return this.pingo.de + (this.pingo.ate - this.pingo.de) * parteDe(this.pingo.a);
    if (this.chega && andando(this.chega.a)) return Number(this.chega.a.currentTime) > this.chega.espera ? null : 1;
    return this.reta ? 1 : 0;
  }
  private moverOPingo(de: number, ate: number) {
    this.pingo?.a.cancel();
    this.pingo = de === ate ? null : { a: this.d.linha.animate(quadrosDoMel(melRecolhendo, de, ate), { duration: VOLTA.recolheu * Math.abs(ate - de) }), de, ate };
    this.reta = ate === 1;
  }
  recolherOPingo() {
    const de = this.recolhido() ?? 0;
    this.chega?.a.cancel();
    this.chega = null;
    this.moverOPingo(de, 1);
  }
  /** Abriu ou falhou no meio: o pingo volta de onde está. */
  devolverOPingo() {
    const de = this.recolhido();
    if (!de) return;
    this.chega?.a.cancel();
    this.chega = null;
    this.moverOPingo(de, 0);
  }
  /** Está no disco: o mel corre pela linha, nunca antes de a abelha estar quase pousando. */
  melCorre() {
    const espera = Math.max(0, this.comecou + VOLTA.melSai - performance.now());
    this.chega = { a: this.d.linha.animate(quadrosDoMel(melChegando), { duration: VOLTA.melCorre, delay: espera, fill: "backwards" }), espera };
    this.reta = false;
    // Enquanto espera, ela segura a linha reta; o pingo que ainda se recolhe precisa ficar por cima dela, e quem vem depois ganha.
    if (!this.pingo || !andando(this.pingo.a)) return;
    const { a, de, ate } = this.pingo;
    const passou = a.currentTime;
    this.moverOPingo(de, ate);
    if (this.pingo) this.pingo.a.currentTime = passou;
    this.reta = false;
  }

  parar() {
    this.pararAAbelha();
    this.pingo?.a.cancel();
    this.chega?.a.cancel();
    [this.pingo, this.chega, this.reta] = [null, null, false];
  }
  /** Sem movimento: o desenho do React já é o certo. */
  soTrocar(fora: boolean, reta: boolean) {
    this.parar();
    this.onde = parada(fora ? 1 : 0);
    this.reta = reta;
  }
}

const noAr = (m: MomentoDaMarca) => m === "salvando" || m === "salva";

/** A colmeia e a abelha. `qual`: a anotação que se salva; outra é outro voo. `ate`: o que vem depois do lugar por onde ela volta
 * ("Desfazer"), na mesma pastilha. É um seletor, e não um `ref`: o de quem vem depois dela na página ainda está vazio. */
export function MarcaDoPopUp({ momento, qual, ate }: { momento: MomentoDaMarca; qual?: string; ate?: string }) {
  const raiz = useRef<HTMLSpanElement>(null);
  const quem = useRef<QuemMove | null>(null);
  const era = useRef<{ momento: MomentoDaMarca; qual?: string }>({ momento: "casa" });
  useLayoutEffect(() => {
    const [linha, abelha] = [raiz.current!.querySelectorAll("path")[1], raiz.current!.querySelector<SVGCircleElement>(".mk-volta__abelha")!];
    const primeira = !quem.current;
    quem.current ??= new QuemMove({ linha, abelha, pontinhos: Array.from(raiz.current!.querySelectorAll<SVGCircleElement>(".mk-volta__pontinho")) }, momento === "fora");
    const [q, antes] = [quem.current, era.current];
    era.current = { momento, qual };
    if (!primeira && antes.momento === momento && antes.qual === qual) return;
    if (semMovimento() || typeof abelha.animate !== "function") return q.soTrocar(momento === "fora", momento === "salvando");
    if (noAr(momento)) {
      if (!noAr(antes.momento) || antes.qual !== qual) {
        const fim = ate && abelha.closest("[data-pega]")?.querySelector(ate);
        q.vooDeSalvar(fim ? fim.getBoundingClientRect().left - raiz.current!.getBoundingClientRect().left || undefined : undefined);
        q.recolherOPingo();
      }
      if (momento === "salva") q.melCorre();
      return;
    }
    q.devolverOPingo();
    if (!primeira) q.voar(momento === "fora" ? 1 : 0);
  }, [momento, qual, ate]);
  useEffect(() => () => quem.current?.parar(), []);

  const fora = momento === "fora";
  const [x, y] = lugarNoCaminho(1);
  return (
    <span ref={raiz} className="mk-volta" aria-hidden="true" data-momento={momento}>
      <svg className="mk-volta__colmeia" viewBox={`${CAIXA.x} ${CAIXA.y} ${CAIXA.largura} ${CAIXA.altura}`} focusable="false">
        {LINHAS_DO_FAVO.map((d, i) => (
          <path key={i} d={i === 1 && momento === "salvando" ? SEGUNDA_LINHA_SEM_PINGO : d} />
        ))}
      </svg>
      <svg className="mk-volta__voo" viewBox="0 0 42 22" focusable="false">
        {RASTRO.map((r, i) => (
          <circle key={r.parte} className="mk-volta__pontinho" cx={ABELHA_PEQUENA.cx + r.x} cy={ABELHA_PEQUENA.cy + r.y} r={0.85} opacity={forcaDoPontinho(i, fora ? 1 : 0)} />
        ))}
        <circle className="mk-volta__abelha" data-fora={fora ? "" : undefined} cx={ABELHA_PEQUENA.cx} cy={ABELHA_PEQUENA.cy} r={ABELHA_PEQUENA.r} style={fora ? { translate: `${px(x)} ${px(y)}` } : undefined} />
      </svg>
    </span>
  );
}
