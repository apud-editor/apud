// @vitest-environment jsdom
// A colmeia do pop-up "Anotar lendo" (R15e; os movimentos, R15i). A abelha só sai de casa com o cartão aberto e vazio, e no voo de
// salvar. As regras da marca valem aqui também: ela nunca encosta no pingo, só há uma por vez, e o mel nunca desce direto da linha.

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { montagem } from "../pecas/montar-no-teste";
import { LINHAS_DO_FAVO, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";
import { ABELHA_PEQUENA, CAIXA, CAMINHO_DA_VOLTA, forcaDoPontinho, LARGURA, lugarNoCaminho, MarcaDoPopUp, noMeio, quadrosDeSalvar, quadrosDoVoo, RASTRO, VOLTA, VOO_DE_FORA } from "./MarcaDoPopUp";
import { bordas, distancia, type Ponto } from "./medir-no-teste";
import { melChegando, melRecolhendo } from "./mel";

const escala = LARGURA / CAIXA.largura;
/** Do lugar em px, a partir do canto da colmeia, para o desenho. */
const noDesenho = ([x, y]: Ponto): Ponto => [x / escala + CAIXA.x, y / escala + CAIXA.y];
const folga = (p: Ponto, linhas: readonly string[], r: number) => Math.min(...linhas.map((d) => distancia(noDesenho(p), d))) * escala - r;
/** De quanto ela andou, a partir da casa, para onde ela está. */
const daCasa = ([x, y]: readonly [number, number]): Ponto => [ABELHA_PEQUENA.cx + x, ABELHA_PEQUENA.cy + y];
const andou = (q: Keyframe) => String(q.translate).match(/-?[\d.]+/g)!.map(Number) as Ponto;

const MOMENTOS = ["casa", "fora", "salvando", "salva"] as const;
const desenho = (momento: (typeof MOMENTOS)[number]) => renderToStaticMarkup(<MarcaDoPopUp momento={momento} />);

describe("a colmeia do pop-up", () => {
  it("é mais um lugar da abelha, e só do pop-up: nenhuma outra tela a usa, e ele não usa as esperas", () => {
    const fontes = import.meta.glob<string>("/src/**/*.tsx", { query: "?raw", import: "default", eager: true });
    const usa = (x: RegExp) => Object.keys(fontes).filter((f) => !f.includes(".test.") && x.test(fontes[f]));
    expect(usa(/<MarcaDoPopUp/)).toEqual(["/src/anotacoes/lendo/PopUp.tsx"]);
    expect(usa(/<(MelPingando|Escrevendo|AbelhaDaEspera)/).filter((f) => f.includes("/lendo/"))).toEqual([]);
  });
  it("há sempre uma abelha, e uma só; ela só está fora quando pedem, e só então os pontinhos aparecem", () => {
    for (const m of MOMENTOS) {
      expect(desenho(m).match(/r="2\.1"/g), m).toHaveLength(1);
      expect(desenho(m).includes("data-fora"), m).toBe(m === "fora");
      const forcas = [...desenho(m).matchAll(/r="0\.85" opacity="([\d.]+)"/g)].map((x) => Number(x[1]));
      expect(forcas, m).toEqual(m === "fora" ? RASTRO.map((p) => p.opacidade) : RASTRO.map(() => 0));
    }
  });
  it("a colmeia tem sempre o pingo; só enquanto salva a linha fica reta", () => {
    for (const m of MOMENTOS) expect([desenho(m).includes(LINHAS_DO_FAVO[1]), desenho(m).includes(SEGUNDA_LINHA_SEM_PINGO)], m).toEqual([m !== "salvando", m === "salvando"]);
  });
  it("na ida e na volta do vazio, ela não encosta em nada, em nenhum ponto do caminho", () => {
    for (let p = 0; p <= 1; p += 0.01) expect(folga(daCasa(lugarNoCaminho(p)), LINHAS_DO_FAVO, ABELHA_PEQUENA.r), p.toFixed(2)).toBeGreaterThan(0.3);
    expect(folga(daCasa(lugarNoCaminho(1)), LINHAS_DO_FAVO, ABELHA_PEQUENA.r)).toBeGreaterThan(2);
  });
  it("os pontinhos ficam no caminho dela, cada vez mais fortes, e só aparecem depois que ela passa", () => {
    for (const [i, { parte, x, y }] of RASTRO.entries()) {
      expect(lugarNoCaminho(parte).map((v) => v.toFixed(3))).toEqual([x, y].map((v) => v.toFixed(3)));
      expect(folga(daCasa([x, y]), LINHAS_DO_FAVO, 0.85)).toBeGreaterThan(0.3);
      expect([forcaDoPontinho(i, parte), forcaDoPontinho(i, 1)]).toEqual([0, RASTRO[i].opacidade]);
    }
    expect(RASTRO.map((p) => p.opacidade)).toEqual([0.4, 0.5, 0.6, 0.7, 0.8]);
  });
  it("interrompida, ela parte de onde está, com a cor que tinha", () => {
    const meio = noMeio({ p: 0, longe: [0, 0], mel: 0 }, 1, 0.5);
    const volta = quadrosDoVoo(meio, 0);
    expect(andou(volta[0]).map((v) => v.toFixed(1))).toEqual(lugarNoCaminho(0.5).map((v) => v.toFixed(1)));
    expect(andou(volta.at(-1)!)).toEqual([0, 0]);
    // Do meio do voo de salvar, longe do caminho.
    const longe = quadrosDoVoo({ p: 0, longe: [60, -12], mel: 1 }, 0);
    expect([andou(longe[0]), longe[0].fill, andou(longe.at(-1)!)]).toEqual([[60, -12], expect.stringContaining("100%"), [0, 0]]);
    expect(andou(quadrosDeSalvar(100, [21.57, -10.75])[0])).toEqual([21.57, -10.75]);
  });

  /** Onde a abelha está, a cada 5 ms, com a curva de cada trecho. */
  const curva = (t: number, [x1, y1, x2, y2] = [0.4, 0.05, 0.3, 1]) => {
    const b = (u: number, p1: number, p2: number) => 3 * u * (1 - u) ** 2 * p1 + 3 * u * u * (1 - u) * p2 + u ** 3;
    let [de, ate] = [0, 1];
    for (let i = 0; i < 40; i++) {
      const meio = (de + ate) / 2;
      if (b(meio, x1, x2) < t) de = meio;
      else ate = meio;
    }
    return b(de, y1, y2);
  };
  it.each([Infinity, 126, 99, 74])("ao salvar, com %s px de espaço, ela não encosta no pingo nem nas linhas, na ida e na volta", (espaco) => {
    const passos = quadrosDeSalvar(espaco).map((q) => ({ t: q.offset as number, p: andou(q) }));
    expect([passos[0].p, passos.at(-1)!.p]).toEqual([[0, 0], [0, 0]]);
    // Nunca por cima de "Desfazer".
    if (espaco !== Infinity) for (const { p } of passos) expect(ABELHA_PEQUENA.cx + p[0] + ABELHA_PEQUENA.r).toBeLessThanOrEqual(espaco - 3.9);
    for (let ms = 0; ms <= VOLTA.melSai + VOLTA.melCorre; ms += 5) {
      const t = Math.min(1, ms / VOLTA.pousa);
      const i = Math.max(1, passos.findIndex((q) => q.t >= t));
      const [de, para] = [passos[i - 1], passos[i]];
      const u = curva((t - de.t) / (para.t - de.t), i === 1 ? [0.35, 0, 0.35, 1] : undefined);
      const p = daCasa([0, 1].map((e) => de.p[e] + (para.p[e] - de.p[e]) * u) as Ponto);
      const linha = ms < VOLTA.recolheu ? melRecolhendo(ms / VOLTA.recolheu) : ms < VOLTA.melSai ? SEGUNDA_LINHA_SEM_PINGO : melChegando((ms - VOLTA.melSai) / VOLTA.melCorre);
      const linhas = LINHAS_DO_FAVO.map((d, k) => (k === 1 ? linha : d));
      expect(folga(p, linhas, ABELHA_PEQUENA.r), `${ms} ms`).toBeGreaterThan(0.3);
    }
  });
  it("os tempos: ela sai, dá a volta, o mel corre quando ela está pousando, e só depois do pouso vêm as palavras", () => {
    expect(VOLTA).toEqual({ sai: 250, pousa: 1200, recolheu: 300, melSai: 1100, melCorre: 500, palavras: 1250 });
    expect(VOO_DE_FORA).toMatchObject({ vai: 420, espera: 90, volta: 300 });
    expect(CAMINHO_DA_VOLTA.map(([t]) => t)).toEqual([0, 0.3, 0.42, 0.52, 0.6, 0.7, 0.85, 1]);
    expect(bordas(melRecolhendo(1)).pe).toBeCloseTo(bordas(SEGUNDA_LINHA_SEM_PINGO).pe, 0);
    expect(bordas(melChegando(1)).pe).toBeCloseTo(bordas(LINHAS_DO_FAVO[1]).pe, 0);
  });
});

describe("o movimento", () => {
  const m = montagem();
  globalThis.DOMRect ??= class { constructor(public left = 0, public top = 0, public width = 0, public height = 0) {} } as never;
  afterEach(() => {
    delete document.documentElement.dataset.movimento;
    delete (Element.prototype as { animate?: unknown }).animate;
  });
  /** O que se mexe: a peça, os quadros e o tempo. */
  const espiar = () => {
    const feitas: { peca: string; quadros: Keyframe[]; tempo: KeyframeAnimationOptions }[] = [];
    Element.prototype.animate = function (this: Element, quadros, tempo) {
      feitas.push({ peca: this.getAttribute("class") ?? this.tagName, quadros: quadros as Keyframe[], tempo: tempo as KeyframeAnimationOptions });
      return { cancel() {}, playState: "finished" } as unknown as Animation;
    };
    return feitas;
  };
  const pecas = (feitas: ReturnType<typeof espiar>) => feitas.splice(0).map((f) => f.peca);
  it("em casa, nada anda; ao ir e ao voltar do vazio, só ela e os pontinhos", async () => {
    const feitas = espiar();
    await m.desenhar(<MarcaDoPopUp momento="casa" />);
    expect(pecas(feitas)).toEqual([]);
    await m.desenhar(<MarcaDoPopUp momento="fora" />);
    expect(pecas(feitas)).toEqual(["mk-volta__abelha", ...RASTRO.map(() => "mk-volta__pontinho")]);
    await m.desenhar(<MarcaDoPopUp momento="casa" />);
    expect(pecas(feitas)).toEqual(["mk-volta__abelha", ...RASTRO.map(() => "mk-volta__pontinho")]);
  });
  it("o mel só corre com a anotação no disco", async () => {
    const feitas = espiar();
    await m.desenhar(<MarcaDoPopUp momento="casa" />);
    await m.desenhar(<MarcaDoPopUp momento="salvando" qual="a" />);
    const linhas = () => feitas.splice(0).filter((f) => f.peca === "path");
    expect(linhas().map((f) => f.tempo.duration)).toEqual([VOLTA.recolheu]);
    await m.desenhar(<MarcaDoPopUp momento="salva" qual="a" />);
    const chega = linhas().find((f) => f.tempo.duration === VOLTA.melCorre)!;
    expect(chega.tempo.delay).toBeGreaterThan(VOLTA.melSai - 300);
  });
  it("a volta começa antes do “Desfazer”: a abelha não passa por cima das letras", async () => {
    const feitas = espiar();
    const medir = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return new DOMRect(this.matches(".desfazer") ? 110 : 10, 0, 40, 20);
    });
    const naPastilha = (momento: "casa" | "salvando") => (
      <div data-pega="">
        <MarcaDoPopUp momento={momento} ate=".desfazer" />
        <span className="desfazer">Desfazer</span>
      </div>
    );
    await m.desenhar(naPastilha("casa"));
    await m.desenhar(naPastilha("salvando"));
    medir.mockRestore();
    expect(feitas.filter((f) => f.quadros[0].translate).map((f) => f.quadros)).toEqual([quadrosDeSalvar(100)]);
  });
  it("com “Reduzir o movimento”, nada anda: ela já está onde tem de estar", async () => {
    document.documentElement.dataset.movimento = "reduzido";
    const feitas = espiar();
    for (const momento of ["casa", "fora", "salvando", "salva"] as const) await m.desenhar(<MarcaDoPopUp momento={momento} />);
    expect(feitas).toEqual([]);
    expect(m.div.querySelectorAll(".mk-volta__abelha")).toHaveLength(1);
  });
});
