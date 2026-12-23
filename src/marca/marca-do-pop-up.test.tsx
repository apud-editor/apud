// @vitest-environment jsdom
// A colmeia do pop-up "Anotar lendo" (R15e): a abelha sai para buscar um trecho e volta com ele. As regras da marca valem aqui também:
// ela nunca encosta no pingo, só há uma por vez, e o mel nunca desce direto da linha.

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { montagem } from "../pecas/montar-no-teste";
import { LINHAS_DO_FAVO, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";
import { ABELHA_FORA, ABELHA_PEQUENA, CAIXA, CAMINHO_DA_VOLTA, LARGURA, MarcaDoPopUp, quadrosDaVolta, RASTRO, VOLTA } from "./MarcaDoPopUp";
import { bordas, distancia, type Ponto } from "./medir-no-teste";
import { melChegando, melRecolhendo } from "./mel";

const escala = LARGURA / CAIXA.largura;
/** Do lugar em px, a partir do canto da colmeia, para o desenho. */
const noDesenho = ([x, y]: Ponto): Ponto => [x / escala + CAIXA.x, y / escala + CAIXA.y];
const folga = (p: Ponto, linhas: readonly string[], r: number) => Math.min(...linhas.map((d) => distancia(noDesenho(p), d))) * escala - r;

const NOMES = ["recolhido", "vazio", "escrito", "volta"] as const;
const desenho = (momento: (typeof NOMES)[number]) => renderToStaticMarkup(<MarcaDoPopUp momento={momento} />);

describe("a colmeia do pop-up", () => {
  it("é mais um lugar da abelha, e só do pop-up: nenhuma outra tela a usa, e ele não usa as esperas", () => {
    const fontes = import.meta.glob<string>("/src/**/*.tsx", { query: "?raw", import: "default", eager: true });
    const usa = (x: RegExp) => Object.keys(fontes).filter((f) => !f.includes(".test.") && x.test(fontes[f]));
    expect(usa(/<MarcaDoPopUp/)).toEqual(["/src/anotacoes/lendo/PopUp.tsx"]);
    expect(usa(/<(MelPingando|Escrevendo|AbelhaDaEspera)/).filter((f) => f.includes("/lendo/"))).toEqual([]);
  });
  it("a colmeia tem sempre o pingo; a abelha é uma só, em casa ou fora, e com algo escrito ela não está", () => {
    const abelhas = (s: string) => (s.match(/r="2\.1"/g) ?? []).length;
    expect(NOMES.map((m) => abelhas(desenho(m)))).toEqual([1, 1, 0, 1]);
    for (const m of NOMES) for (const d of LINHAS_DO_FAVO) expect(desenho(m)).toContain(d);
    expect((desenho("vazio").match(/<circle/g) ?? []).length).toBe(6);
  });
  it("parada, em casa ou fora, ela não encosta em nada; os pontinhos saem do lugar dela, cada vez mais fortes", () => {
    const [casa, fora]: Ponto[] = [[ABELHA_PEQUENA.cx, ABELHA_PEQUENA.cy], [ABELHA_FORA.cx, ABELHA_FORA.cy]];
    expect(folga(casa, LINHAS_DO_FAVO, ABELHA_PEQUENA.r)).toBeGreaterThan(0.3);
    expect(folga(fora, LINHAS_DO_FAVO, ABELHA_FORA.r)).toBeGreaterThan(2);
    for (const p of RASTRO) expect(folga([p.cx, p.cy], LINHAS_DO_FAVO, 0.85)).toBeGreaterThan(0.3);
    expect(RASTRO.map((p) => p.opacidade)).toEqual([...RASTRO.map((p) => p.opacidade)].sort());
  });

  /** Onde a abelha está, a cada 5 ms, com a curva de cada trecho. */
  const curva = (t: number) => {
    const b = (u: number, p1: number, p2: number) => 3 * u * (1 - u) ** 2 * p1 + 3 * u * u * (1 - u) * p2 + u ** 3;
    let [de, ate] = [0, 1];
    for (let i = 0; i < 40; i++) {
      const meio = (de + ate) / 2;
      if (b(meio, 0.4, 0.3) < t) de = meio;
      else ate = meio;
    }
    return b(de, 0.05, 1);
  };
  it.each([Infinity, 95, 70])("na volta, com %s px de espaço, ela não encosta no pingo nem nas linhas, e pousa antes de o mel chegar nela", (espaco) => {
    const passos = quadrosDaVolta(espaco).map((q) => ({ t: q.offset as number, p: String(q.translate).match(/-?[\d.]+/g)!.map(Number) as Ponto }));
    expect(passos.at(-1)!.p).toEqual([0, 0]);
    if (espaco !== Infinity) for (const { p } of passos) expect(ABELHA_PEQUENA.cx + p[0] + ABELHA_PEQUENA.r).toBeLessThanOrEqual(espaco + 0.1);
    for (let ms = 0; ms <= VOLTA.fim; ms += 5) {
      const t = Math.min(1, ms / VOLTA.pousa);
      const i = Math.max(1, passos.findIndex((q) => q.t >= t));
      const [de, para] = [passos[i - 1], passos[i]];
      const u = curva((t - de.t) / (para.t - de.t));
      const p: Ponto = [0, 1].map((e) => [ABELHA_PEQUENA.cx, ABELHA_PEQUENA.cy][e] + de.p[e] + (para.p[e] - de.p[e]) * u) as Ponto;
      const linha = ms < VOLTA.recolheu ? melRecolhendo(ms / VOLTA.recolheu) : ms < VOLTA.melSai ? SEGUNDA_LINHA_SEM_PINGO : melChegando((ms - VOLTA.melSai) / (VOLTA.fim - VOLTA.melSai));
      const linhas = LINHAS_DO_FAVO.map((d, k) => (k === 1 ? linha : d));
      expect(folga(p, linhas, ABELHA_PEQUENA.r), `${ms} ms`).toBeGreaterThan(0.3);
    }
  });
  it("os tempos: o pingo se recolhe, ela pousa, o mel corre e só depois vêm as palavras; tudo em 1,35 s", () => {
    expect(VOLTA).toEqual({ pousa: 950, recolheu: 300, melSai: 850, fim: 1350, palavras: 1000, palavrasProntas: 1100 });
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
  const contar = async () => {
    const feitas: string[] = [];
    Element.prototype.animate = function (this: Element) {
      feitas.push(this.tagName);
      return { cancel() {} } as Animation;
    };
    await m.desenhar(<MarcaDoPopUp momento="volta" />);
    return feitas;
  };
  it("só a segunda linha e a abelha andam, e só ao salvar", async () => {
    expect(await contar()).toEqual(["path", "path", "path", "circle", "circle"]);
  });
  it("a volta começa antes do “Desfazer”: a abelha não passa por cima das letras", async () => {
    const quadros: Keyframe[][] = [];
    Element.prototype.animate = function (q) {
      if ((q as Keyframe[])[0].translate) quadros.push(q as Keyframe[]);
      return { cancel() {} } as Animation;
    };
    const medir = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return new DOMRect(this.matches(".desfazer") ? 110 : 10, 0, 40, 20);
    });
    await m.desenhar(
      <div data-pega="">
        <MarcaDoPopUp momento="volta" ate=".desfazer" />
        <span className="desfazer">Desfazer</span>
      </div>,
    );
    medir.mockRestore();
    expect(quadros).toEqual([quadrosDaVolta(100)]);
    expect(ABELHA_PEQUENA.cx + parseFloat(String(quadros[0][0].translate)) + ABELHA_PEQUENA.r).toBeCloseTo(100, 0);
  });
  it("com “Reduzir o movimento”, nada anda: ela já está em casa", async () => {
    document.documentElement.dataset.movimento = "reduzido";
    expect(await contar()).toEqual([]);
    expect(m.div.querySelectorAll("circle")).toHaveLength(1);
  });
});
