// A abelha na interface (0d-2): o favo se escrevendo (Prévia, botão do PDF), o mel
// pingando (as outras esperas com espaço, R16; o movimento do kit v5, R16c), o ponto ao lado do "Salvo" e o favo apagado das telas vazias. Confere o desenho,
// os estados e as regras do kit (documentos/consulta/v2-marca-revisao.md): a abelha é
// sempre o ponto, de tinta junto do favo e de mel sozinha (etapa 10, o kit "tinta e
// mel"), sem pisca, tremor, giro nem linhas subindo e descendo, e parada para quem
// pediu menos movimento.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { ACELERAR_AO_TERMINAR, FINAL_CURTO, ASSENTAR, ATRACAO, CARGA, COLMEIA_A_VISTA, Escrevendo, FavoApagado, MOLA_DA_ABELHA, ONDA, PAUSA_ANTES, AbelhaDaEspera, MEL, MelPingando, PASSO_DA_ABELHA, CHEGADA_DO_MEL, FIM_DO_MEL, PASSOS_DO_MEL, PULSO_DAS_PALAVRAS, RECUO, TRANCO, misturarCaminhos, pingar, quadrosDaCor, quadrosDaGota, quadrosDoMel, quadrosDoPingo, terminarAEscrita, terminarAsPalavras, terminarOMel } from "./Marca";
import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LINHAS_DA_PAGINA, LINHAS_DO_FAVO, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";
import { bordas, distancia } from "./medir-no-teste";
import { melChegando } from "./mel";
import { Situacao } from "../telas/TelaDoTrabalho";
import { comMovimentoReduzido } from "../tema/movimento-css";

const css = readFileSync(new URL("./abelha.css", import.meta.url), "utf8");
const conta = (texto: string, parte: string) => texto.split(parte).length - 1;

/** Os pares "x y" de cada `translate:` do quadro-chave `mk-escreve-abelha`. */
function passosDaAbelha(): { x: number; y: number }[] {
  const i = css.indexOf("@keyframes mk-escreve-abelha");
  const bloco = css.slice(i, css.indexOf("@keyframes mk-respira"));
  return [...bloco.matchAll(/translate:\s*(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s*;/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
}

describe("o favo se escrevendo (carregando)", () => {
  const html = renderToStaticMarkup(createElement(Escrevendo, { altura: 48 }));

  it("tem as linhas do favo e uma abelha só, redonda e do tamanho do kit; é desenho, não texto", () => {
    expect(conta(html, 'class="mk-e-linha"')).toBe(LINHAS_DO_FAVO.length);
    expect(conta(html, "<circle")).toBe(1);
    expect(html).toContain(`r="${ABELHA.r}"`);
    expect(html).not.toContain("<text");
  });

  it("é só enfeite (o texto ao lado diz o que acontece) e respeita a proporção do favo", () => {
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("role=");
    const largura = Number(/width:([\d.]+)px/.exec(html)![1]);
    expect(largura).toBeCloseTo((48 * CAIXA_DO_FAVO.largura) / CAIXA_DO_FAVO.altura, 0);
  });

  it("a abelha monta a página: as linhas nascem uma por vez, de cima para baixo, em 0,34 s cada (1,6 s ao todo), na forma de página", () => {
    expect(css).toMatch(/\.mk-e-linha\s*\{\s*d:\s*var\(--mk-pagina\);\s*animation:\s*mk-escreve-linha 0\.34s linear both;\s*animation-delay:\s*calc\(var\(--i\) \* 420ms\)/);
    expect(css).toMatch(/mk-escreve-abelha 1\.6s linear both/);
    // As linhas só mudam de largura (clip-path da esquerda para a direita).
    expect(css).toMatch(/from\s*\{\s*clip-path:\s*inset\(0 100% 0 0\)/);
    expect(conta(html, "--mk-pagina:path(")).toBe(LINHAS_DA_PAGINA.length);
    LINHAS_DA_PAGINA.forEach((p) => expect(html).toContain(p));
    // O desenho em si é o favo: quem pediu menos movimento vê o favo pronto.
    LINHAS_DO_FAVO.forEach((d) => expect(html).toContain(`d="${d}"`));
  });

  it("a abelha anda junto com a escrita: chega ao começo de cada linha quando ela começa e ao fim quando ela termina", () => {
    const i = css.indexOf("@keyframes mk-escreve-abelha");
    const bloco = css.slice(i, css.indexOf("@keyframes mk-respira"));
    const tempos = [...bloco.matchAll(/([\d.]+)%\s*\{([^}]*)\}/g)]
      .filter((m) => m[2].includes("translate"))
      .map((m) => (Number(m[1]) / 100) * 1.6);
    const esperados = LINHAS_DA_PAGINA.flatMap((_, i) => [i * 0.42, i * 0.42 + 0.34]);
    expect(tempos.length).toBe(esperados.length);
    tempos.forEach((t, k) => expect(Math.abs(t - esperados[k])).toBeLessThan(0.005));
    // Na página, a abelha fica um ponto à frente da escrita (sem encostar nela)
    // e termina logo depois da última linha, onde fica a abelha da página.
    const xs = passosDaAbelha().map((p) => p.x);
    const vao = 67.1;
    expect(vao).toBeGreaterThan(ABELHA.r * ABELHA_NA_PAGINA.escala);
    expect(xs[0]).toBeCloseTo(bordas(LINHAS_DA_PAGINA[0]).esquerda + vao - ABELHA.cx, 0);
    expect(xs[1]).toBeCloseTo(bordas(LINHAS_DA_PAGINA[0]).direita + vao - ABELHA.cx, 0);
    expect(xs[2]).toBeCloseTo(bordas(LINHAS_DA_PAGINA[1]).esquerda + vao - ABELHA.cx, 0);
    expect(xs[xs.length - 1]).toBeCloseTo(ABELHA_NA_PAGINA.cx - ABELHA.cx, 0);
  });

  it("a abelha só desce de linha em linha (nunca sobe) e termina no ponto final da página", () => {
    const passos = passosDaAbelha();
    expect(passos.length).toBe(2 * LINHAS_DA_PAGINA.length);
    const ys = passos.map((p) => p.y);
    ys.forEach((y, k) => k > 0 && expect(y).toBeGreaterThanOrEqual(ys[k - 1]));
    expect(passos[passos.length - 1]).toEqual({ x: Number((ABELHA_NA_PAGINA.cx - ABELHA.cx).toFixed(1)), y: Number((ABELHA_NA_PAGINA.cy - ABELHA.cy).toFixed(1)) });
    // O começo é na primeira linha, bem acima do ponto final.
    expect(passos[0].y).toBeLessThan(-500);
  });

  it("as únicas repetições do arquivo são a abelha do carregando respirando e as palavrinhas das esperas pequenas", () => {
    // A respiração + as três palavrinhas e a abelha delas. (O mel pingando se repete por código: `pingar`.)
    expect(conta(css, "infinite")).toBe(5);
    expect(conta(css, "1.35s linear infinite")).toBe(4);
    expect(css).toMatch(/mk-respira 1\.9s ease-in-out 1\.68s infinite/);
    expect(css).toMatch(/@keyframes mk-respira\s*\{[^}]*\}[^}]*scale: calc\(var\(--mk-escala\) \* 1\.16\)/s);
  });
});

describe("a página vira colmeia quando a espera acaba (terminarAEscrita)", () => {
  /** Um desenho de mentira: as animações da escrita, a respiração e o que `animate` recebe. */
  function falso() {
    const feitas: { classe: string; quadros: Keyframe[]; opcoes: KeyframeAnimationOptions }[] = [];
    const animacao = (nome: string) => {
      const a = { animationName: nome, ritmo: 1, cancelada: false, finished: Promise.resolve(), updatePlaybackRate(r: number) { a.ritmo = r; }, cancel() { a.cancelada = true; } };
      return a;
    };
    const escrita = [animacao("mk-escreve-linha"), animacao("mk-escreve-abelha")];
    const respira = animacao("mk-respira");
    const peca = (classe: string) => ({
      animate(quadros: Keyframe[], opcoes: KeyframeAnimationOptions) {
        feitas.push({ classe, quadros, opcoes });
        return { finished: Promise.resolve() } as unknown as Animation;
      },
    });
    const desenho = {
      getAnimations: () => [...escrita, respira] as unknown as Animation[],
      querySelectorAll: (sel: string) => (sel === ".mk-e-linha" ? LINHAS_DO_FAVO.map((_, i) => peca(`linha ${i}`)) : [peca("abelha")]),
    };
    return { desenho, feitas, escrita, respira };
  }

  /** A forma em que cada linha se encaixa na batida: a do favo, com o pingo da segunda ainda recolhido. */
  const alvo = (i: number) => (i === 1 ? SEGUNDA_LINHA_SEM_PINGO : LINHAS_DO_FAVO[i]);

  it("misturarCaminhos: 0 é o primeiro, 1 é o segundo, e passa de 1 sem mudar a altura", () => {
    expect(misturarCaminhos("M0 10 L20 10Z", "M10 10 L10 10Z", 0)).toBe("M0 10 L20 10Z");
    expect(misturarCaminhos("M0 10 L20 10Z", "M10 10 L10 10Z", 1)).toBe("M10 10 L10 10Z");
    expect(misturarCaminhos("M0 10 L20 10Z", "M10 10 L10 10Z", 0.5)).toBe("M5 10 L15 10Z");
    // O alto e o pé da página e do favo são os mesmos: o recuo só muda a largura.
    // (A segunda se encaixa primeiro na forma sem o pingo.)
    LINHAS_DA_PAGINA.forEach((p, i) => {
      const [recuo, favo] = [bordas(misturarCaminhos(p, alvo(i), 1 - RECUO)), bordas(alvo(i))];
      expect(recuo.topo).toBeCloseTo(favo.topo, 1);
      expect(recuo.pe).toBeCloseTo(favo.pe, 1);
    });
  });

  it("a abelha acaba a página depressa, para de respirar, faz a pausa carregando, e a página se encaixa na colmeia com a batida em onda; depois avisa", async () => {
    vi.useFakeTimers();
    const { desenho, feitas, escrita, respira } = falso();
    let avisou = false;
    terminarAEscrita(desenho, false, () => (avisou = true));
    escrita.forEach((a) => expect(a.ritmo).toBe(ACELERAR_AO_TERMINAR));
    expect(respira.ritmo).toBe(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(respira.cancelada).toBe(true);
    expect(PAUSA_ANTES).toBe(500);
    const ultima = LINHAS_DO_FAVO.length - 1;
    const linhas = LINHAS_DO_FAVO.map((_, i) => feitas.find((f) => f.classe === `linha ${i}`)!);
    linhas.forEach((f, i) => {
      // Todas esperam a pausa e são puxadas juntas até a batida.
      expect(f.opcoes.delay).toBe(PAUSA_ANTES);
      expect(f.quadros[0].easing).toBe("cubic-bezier(0.5, 0, 0.75, 0)");
      const espera = (ultima - i) * ONDA;
      const total = ATRACAO + espera + TRANCO + ASSENTAR;
      expect(f.opcoes.duration).toBe(total);
      const pagina = `path("${LINHAS_DA_PAGINA[i]}")`;
      const favo = `path("${alvo(i)}")`;
      const recuo = `path("${misturarCaminhos(LINHAS_DA_PAGINA[i], alvo(i), 1 - RECUO)}")`;
      // A onda sobe: a última linha bate e volta primeiro; as de cima esperam no favo.
      if (espera > 0) {
        expect(f.quadros.map((q) => q.d)).toEqual([pagina, favo, favo, recuo, favo]);
        expect(f.quadros.map((q) => q.offset)).toEqual([0, ATRACAO / total, (ATRACAO + espera) / total, (ATRACAO + espera + TRANCO) / total, 1]);
      } else {
        expect(f.quadros.map((q) => q.d)).toEqual([pagina, favo, recuo, favo]);
      }
    });
    expect((linhas[0].opcoes.duration as number) - (linhas[ultima].opcoes.duration as number)).toBe(ultima * ONDA);
    // O mel só chega quando a onda da segunda linha acaba, e corre da esquerda para a direita (`melChegando`).
    const [, pingo] = feitas.filter((f) => f.classe === "linha 1");
    expect(pingo.opcoes.delay).toBe(PAUSA_ANTES + (linhas[1].opcoes.duration as number));
    expect((pingo.opcoes.delay as number) - PAUSA_ANTES - ATRACAO).toBe(210); // 0,2 s depois da batida
    expect(pingo.opcoes.duration).toBe(CHEGADA_DO_MEL);
    expect(CHEGADA_DO_MEL).toBe(950);
    expect(pingo.quadros).toEqual(quadrosDoMel(melChegando));
    expect(pingo.quadros).toHaveLength(PASSOS_DO_MEL + 1);
    expect(pingo.quadros.at(-1)!.d).toBe(`path("${LINHAS_DO_FAVO[1]}")`);
    expect(feitas.filter((f) => f.classe.startsWith("linha"))).toHaveLength(LINHAS_DO_FAVO.length + 1);
    const [anda, carga, cresce, mola] = feitas.filter((f) => f.classe === "abelha");
    expect(anda.quadros[0].translate).toBe(PASSO_DA_ABELHA);
    expect(anda.quadros.at(-1)!.translate).toBe("0px 0px");
    expect(anda.opcoes.delay).toBe(PAUSA_ANTES);
    // A abelha encolhe de leve no fim da pausa e solta na batida, balançando até parar.
    const naPagina = ABELHA_NA_PAGINA.escala;
    expect(carga.quadros.map((q) => q.scale)).toEqual([naPagina, naPagina * CARGA.ate]);
    // Na puxada, ela vai do tamanho de ponto final ao do favo, e chega junto com a batida.
    expect(cresce.quadros.map((q) => q.scale)).toEqual([naPagina * CARGA.ate, MOLA_DA_ABELHA[0][1]]);
    expect((cresce.opcoes.delay as number) + (cresce.opcoes.duration as number)).toBe(PAUSA_ANTES + ATRACAO);
    expect((carga.opcoes.delay as number) + (carga.opcoes.duration as number)).toBe(PAUSA_ANTES);
    expect(mola.opcoes.delay).toBe(PAUSA_ANTES + ATRACAO);
    expect(mola.quadros.map((q) => q.scale)).toEqual(MOLA_DA_ABELHA.map(([, e]) => e));
    expect(MOLA_DA_ABELHA.map(([, e]) => e)).toEqual([0.85, 1.2, 0.95, 1.03, 1]);
    // A colmeia fica à vista um instante antes do aviso.
    expect(avisou).toBe(false);
    await vi.advanceTimersByTimeAsync(COLMEIA_A_VISTA);
    expect(avisou).toBe(true);
    vi.useRealTimers();
  });

  it("no final curto (o botão do PDF, 02/12/2026), a abelha acaba depressa, sem pausa nem fôlego, e avisa logo", async () => {
    vi.useFakeTimers();
    const { desenho, feitas, escrita } = falso();
    let avisou = false;
    terminarAEscrita(desenho, false, () => (avisou = true), true);
    escrita.forEach((a) => expect(a.ritmo).toBe(FINAL_CURTO.acelerar));
    await vi.advanceTimersByTimeAsync(0);
    LINHAS_DO_FAVO.forEach((_, i) => expect(feitas.find((f) => f.classe === `linha ${i}`)!.opcoes.delay).toBe(0));
    const abelha = feitas.filter((f) => f.classe === "abelha");
    // Sem o fôlego da pausa: só o andar, o crescer e a mola.
    expect(abelha).toHaveLength(3);
    expect(abelha[1].quadros[0].scale).toBe(ABELHA_NA_PAGINA.escala);
    expect(abelha[2].opcoes.delay).toBe(ATRACAO);
    await vi.advanceTimersByTimeAsync(FINAL_CURTO.colmeiaAVista);
    expect(avisou).toBe(true);
    // O encaixe inteiro, depois da página acabada, cabe em meio segundo.
    const maior = Math.max(...feitas.map((f) => ((f.opcoes.delay as number) ?? 0) + (f.opcoes.duration as number)));
    expect(maior / FINAL_CURTO.ritmoDoEncaixe + FINAL_CURTO.colmeiaAVista).toBeLessThan(400);
    // O mel leva ali o mesmo tempo que o pingo levava antes (110 + 45 ms).
    expect(feitas.filter((f) => f.classe === "linha 1")[1].opcoes.duration).toBe(155);
    // Com a página acabada depressa, o final não passa do que era antes do pingo (2,02 s de escrita e 0,46 s de encaixe).
    const final = (escrita: number, encaixe: number) => escrita / FINAL_CURTO.acelerar + encaixe / FINAL_CURTO.ritmoDoEncaixe + FINAL_CURTO.colmeiaAVista;
    expect(final(1600, maior)).toBeLessThanOrEqual(final(2020, 460));
    vi.useRealTimers();
  });

  it("para quem pediu menos movimento, avisa na hora, sem mexer em nada", () => {
    const { desenho, feitas } = falso();
    let avisou = false;
    terminarAEscrita(desenho, true, () => (avisou = true));
    expect(avisou).toBe(true);
    expect(feitas).toHaveLength(0);
  });

  it("se a tela sai no meio, não avisa", async () => {
    vi.useFakeTimers();
    const { desenho } = falso();
    let avisou = false;
    const cancelar = terminarAEscrita(desenho, false, () => (avisou = true));
    cancelar();
    await vi.advanceTimersByTimeAsync(2000);
    expect(avisou).toBe(false);
    vi.useRealTimers();
  });
});

describe("o mel pingando (R16)", () => {
  const html = renderToStaticMarkup(createElement(MelPingando, { altura: 64 }));

  it("é a colmeia com uma abelha só (a gota é a própria abelha), só enfeite, na proporção do favo", () => {
    expect(conta(html, "<path")).toBe(LINHAS_DO_FAVO.length);
    expect(conta(html, "mk-m-pingo")).toBe(1);
    expect(conta(html, "<circle")).toBe(1);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("role=");
    LINHAS_DO_FAVO.forEach((d) => expect(html).toContain(`d="${d}"`));
    expect(Number(/width:([\d.]+)px/.exec(html)![1])).toBeCloseTo((64 * CAIXA_DO_FAVO.largura) / CAIXA_DO_FAVO.altura, 0);
  });

  /** O valor de um número dos quadros num momento da animação (0 a 1), como o navegador faz: mistura os dois quadros vizinhos. */
  const suave = (x: number) => {
    // cubic-bezier(0.42, 0, 0.58, 1), o ease-in-out do CSS.
    let [a, b] = [0, 1];
    for (let k = 0; k < 30; k++) {
      const s = (a + b) / 2;
      if (3 * (1 - s) ** 2 * s * 0.42 + 3 * (1 - s) * s ** 2 * 0.58 + s ** 3 < x) a = s;
      else b = s;
    }
    return 3 * (1 - a) * a ** 2 + a ** 3;
  };
  function quadroEm(quadros: Keyframe[], x: number): Record<string, string> {
    const com = quadros.map((q, k) => ({ ...q, offset: q.offset ?? k / (quadros.length - 1) }));
    const i = Math.max(1, com.findIndex((q, k) => k > 0 && q.offset! >= x && q.offset! > com[k - 1].offset!));
    const [de, ate] = [com[i - 1], com[i]];
    const parte = Math.max(0, Math.min(1, (x - de.offset!) / (ate.offset! - de.offset!)));
    const t = de.easing === "ease-in-out" ? suave(parte) : parte;
    return Object.fromEntries(Object.keys(ate).filter((n) => ["d", "translate", "scale"].includes(n)).map((n) => [n, misturarFino(String((de as Keyframe)[n]), String((ate as Keyframe)[n]), t)]));
  }
  /** Como `misturarCaminhos`, sem arredondar. */
  const misturarFino = (de: string, para: string, t: number) => {
    const ns = para.match(/-?\d+(?:\.\d+)?/g)!;
    let i = 0;
    return de.replace(/-?\d+(?:\.\d+)?/g, (n) => String(Number(n) + (Number(ns[i++]) - Number(n)) * t));
  };
  const semPath = (d: string) => d.slice(6, -2);
  /** A folga entre a abelha (ou a gota) e a linha que pinga: negativa quando estão juntas. Fica no centro, então basta a vertical. */
  const folga = (abelha: { translate: string; scale: string }, d: string) => {
    const [, y] = abelha.translate.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
    const [, sy] = abelha.scale.split(" ").map(Number);
    return ABELHA.cy + y - ABELHA.r * sy - bordas(d).pe;
  };

  it("uma volta de 2 s: o pingo entra até 1,03 s, recolhe inteiro até 1,32 s e a linha fica reta", () => {
    expect(MEL).toEqual({ ciclo: 2000, sumiu: 720, solta: 1010, entrou: 1030, recolheu: 1320, virou: 1980 });
    const q = quadrosDoPingo();
    q.forEach((x, k) => k && expect(x.offset!).toBeGreaterThanOrEqual(q[k - 1].offset!));
    const pe = (ms: number) => bordas(semPath(quadroEm(q, ms / 2000).d)).pe;
    expect(pe(0)).toBeCloseTo(476, 0);
    expect(pe(1030)).toBeCloseTo(665.1, 1);
    expect(q.find((x) => Math.abs(x.offset! - 0.515) < 1e-9)!.d).toBe(`path("${LINHAS_DO_FAVO[1]}")`);
    for (const ms of [1320, 1600, 2000]) expect(pe(ms), String(ms)).toBeCloseTo(476, 0);
  });

  it("a abelha encolhe até sumir em 0,72 s; a gota sai do pingo em 1,01 s, de mel, e em 1,98 s é a abelha", () => {
    const q = quadrosDaGota();
    q.forEach((x, k) => k && expect(x.offset!).toBeGreaterThanOrEqual(q[k - 1].offset!));
    expect(q[0]).toMatchObject({ offset: 0, translate: "0px 0.00px", scale: "1.0000 1.0000", easing: "ease-in-out" });
    expect(q[1]).toMatchObject({ offset: 0.36, scale: "0.0000 0.0000" });
    expect(q[3]).toMatchObject({ offset: 0.505, translate: "0px -192.40px", scale: "1.1950 1.1950" });
    expect(q.at(-2)).toMatchObject({ offset: 0.99, translate: "0px 0.00px", scale: "1.0000 1.0000" });
    const cor = quadrosDaCor();
    cor.forEach((x, k) => k && expect(x.offset!).toBeGreaterThanOrEqual(cor[k - 1].offset!));
    expect(cor.map((x) => x.fill)).toEqual(["var(--logo)", "var(--logo)", "var(--mel)", "var(--mel)", "var(--logo)", "var(--logo)"]);
    expect(cor[2].offset).toBeCloseTo(0.505, 6);
  });

  it("depois que se solta, a gota nunca mais encosta no pingo", () => {
    const [pingo, gota] = [quadrosDoPingo(), quadrosDaGota()];
    let solta = false;
    for (let ms = MEL.solta + 1; ms <= MEL.ciclo; ms += 5) {
      const f = folga(quadroEm(gota, ms / 2000) as never, semPath(quadroEm(pingo, ms / 2000).d));
      if (f > 0) solta = true;
      else expect(solta, String(ms)).toBe(false);
    }
    expect(solta).toBe(true);
  });

  /** Um desenho de mentira, parado em `momento` ms da terceira volta. */
  function falso(momento: number) {
    const feitas: { classe: string; quadros: Keyframe[]; ms: number; espera: number }[] = [];
    const doCiclo = [0, 1, 2].map(() => ({
      pausada: false,
      currentTime: 2 * MEL.ciclo + momento,
      ritmo: 1,
      tempo: {} as OptionalEffectTiming,
      finished: Promise.resolve(),
      effect: { getComputedTiming: () => ({ progress: momento / MEL.ciclo, currentIteration: 2 }), updateTiming: (t: OptionalEffectTiming) => void doCiclo.forEach((a) => (a.tempo = t)) },
      // Como no navegador: a pausa só vale no quadro seguinte (uns 16 ms depois), a não ser que se diga o instante.
      pause() { this.pausada = true; this.currentTime += 16; },
      updatePlaybackRate(r: number) { this.ritmo = r; },
    }));
    const desenho = {
      getAnimations: () => doCiclo as unknown as Animation[],
      querySelectorAll: (classe: string) => [
        { animate: (quadros: Keyframe[], o: KeyframeAnimationOptions) => (feitas.push({ classe, quadros, ms: o.duration as number, espera: (o.delay as number) ?? 0 }), { finished: Promise.resolve() } as unknown as Animation) },
      ],
    };
    return { desenho, feitas, doCiclo };
  }
  const acabar = async (momento: number) => {
    const f = falso(momento);
    await new Promise<void>((pronto) => terminarOMel(f.desenho, false, pronto));
    return f;
  };

  it("pingar: três animações sem fim, de 2 s, e parar cancela as três", () => {
    const feitas: KeyframeAnimationOptions[] = [];
    let canceladas = 0;
    const peca = { animate: (_: Keyframe[], o: KeyframeAnimationOptions) => (feitas.push(o), { cancel: () => canceladas++ } as unknown as Animation) };
    const parar = pingar({ querySelectorAll: () => [peca] });
    expect(feitas).toEqual(Array(3).fill({ duration: 2000, iterations: Infinity }));
    parar();
    expect(canceladas).toBe(3);
  });

  it("quando a espera acaba antes de a gota sair, o pingo segue de onde está até ficar pronto, a abelha volta a crescer, dá um pulso e avisa", async () => {
    for (const momento of [0, 300, 700, 900, 1000]) {
      const { feitas, doCiclo } = await acabar(momento);
      doCiclo.forEach((a) => expect(a.pausada).toBe(true));
      // Param no instante em que estavam: um quadro a mais, e a gota poderia nascer e ficar presa no alto.
      doCiclo.forEach((a) => expect(a.currentTime).toBe(2 * MEL.ciclo + momento));
      const [pingo, cresce, pulso] = feitas;
      expect(feitas.map((f) => f.classe)).toEqual([".mk-m-pingo", ".mk-m-abelha", ".mk-m-abelha"]);
      // Do mesmo desenho em que parou, sem pular.
      const parado = bordas(semPath(quadroEm(quadrosDoPingo(), momento / 2000).d)).pe;
      expect(Math.abs(bordas(semPath(String(pingo.quadros[0].d))).pe - parado), String(momento)).toBeLessThan(1);
      expect(pingo.quadros.at(-1)!.d).toBe(`path("${LINHAS_DO_FAVO[1]}")`);
      expect(pingo.ms).toBeLessThanOrEqual(FIM_DO_MEL.pingo);
      expect(FIM_DO_MEL.pingo).toBe(450);
      expect(cresce.quadros).toEqual([{ scale: "1 1" }]);
      expect(pulso.quadros.map((q) => q.scale)).toEqual(["1.16 1.16", "1 1"]);
      expect(pulso.ms).toBe(300);
    }
  });

  it("quando a gota já saiu, ela acaba de cair, o pingo acaba de recolher e entra de novo, sem encostar nela", async () => {
    for (let momento = MEL.solta + 1; momento < MEL.ciclo; momento += 15) {
      const { feitas, doCiclo } = await acabar(momento);
      expect(feitas.map((f) => f.classe)).toEqual([".mk-m-pingo", ".mk-m-abelha"]);
      const { ritmo, tempo, pausada } = doCiclo[0];
      expect(pausada).toBe(false);
      // A volta de agora é a última.
      expect(tempo).toEqual({ iterations: 3, fill: "forwards" });
      expect(ritmo).toBeGreaterThanOrEqual(1);
      expect(ritmo).toBeLessThan(1.15);
      const [entra] = feitas;
      expect(entra.ms).toBe(450);
      let solta = false;
      for (let ms = 0; ms <= 1000; ms += 20) {
        const noCiclo = Math.min(1, (momento + ms * ritmo) / 2000);
        const d = ms < entra.espera ? quadroEm(quadrosDoPingo(), noCiclo).d : quadroEm(entra.quadros, Math.min(1, (ms - entra.espera) / entra.ms)).d;
        const f = folga(quadroEm(quadrosDaGota(), noCiclo) as never, semPath(d));
        if (f > 0) solta = true;
        else expect(solta, `${momento} + ${ms}`).toBe(false);
      }
    }
  });

  it("o fim inteiro cabe em 1,2 s, em qualquer momento", async () => {
    for (let momento = 0; momento < MEL.ciclo; momento += 10) {
      const { feitas, doCiclo } = await acabar(momento);
      const pulso = feitas.pop()!;
      const volta = doCiclo[0].pausada ? 0 : (MEL.ciclo - momento) / doCiclo[0].ritmo;
      expect(Math.max(volta, ...feitas.map((f) => f.espera + f.ms)) + pulso.ms, String(momento)).toBeLessThanOrEqual(1200.001);
    }
  });

  it("no lugar, a abelha fica longe do pingo e das outras linhas", () => {
    for (const d of LINHAS_DO_FAVO) expect(distancia([ABELHA.cx, ABELHA.cy], d) - ABELHA.r).toBeGreaterThan(30);
  });

  it("para quem pediu menos movimento, avisa na hora; e se a tela sai no meio, não avisa", async () => {
    let avisou = 0;
    const { desenho, feitas } = falso(1000);
    terminarOMel(desenho, true, () => avisou++);
    expect(avisou).toBe(1);
    expect(feitas).toHaveLength(0);
    terminarOMel(falso(1000).desenho, false, () => avisou++)();
    await new Promise((r) => setTimeout(r, 0));
    expect(avisou).toBe(1);
  });
});

describe("o favo apagado (telas vazias)", () => {
  const html = renderToStaticMarkup(createElement(FavoApagado, { altura: 72 }));

  it("tem as linhas apagadas e a abelha firme, só enfeite, sem movimento nenhum", () => {
    expect(conta(html, 'class="mk-a-linha"')).toBe(LINHAS_DO_FAVO.length);
    expect(conta(html, 'class="mk-a-abelha"')).toBe(1);
    expect(html).toContain('aria-hidden="true"');
    expect(css).toMatch(/\.mk-a-abelha\s*\{\s*fill:\s*var\(--mel\)/);
    expect(css).toMatch(/\.mk-a-linha\s*\{[^}]*color-mix\(in srgb, var\(--mel\) 20%/);
    // Nada em .mk-a-* se mexe.
    const [, resto] = css.split("O favo apagado, das telas vazias");
    expect(resto).not.toMatch(/animation|transition|@keyframes/);
  });
});

describe("o ponto do Salvo", () => {
  const render = (s: Parameters<typeof Situacao>[0]["s"]) => renderToStaticMarkup(createElement(Situacao, { s }));

  it("fica sempre ao lado do texto: apagado ao salvar, firme ao salvar de verdade", () => {
    const salvando = render({ tipo: "salvando" });
    expect(salvando).toContain("Salvando…");
    expect(salvando).toContain('data-estado="salvando"');
    const salvo = render({ tipo: "salvo", quando: new Date(2026, 11, 1, 14, 32) });
    expect(salvo).toContain("Salvo às 14:32");
    expect(salvo).toContain('data-estado="salvo"');
    expect(render({ tipo: "salvo", quando: null })).toContain(">Salvo<");
  });

  it("no erro o ponto continua apagado (nunca em cor de aviso) e o texto é o de antes", () => {
    const erro = render({ tipo: "erro" } as never);
    expect(erro).toContain("Não salvo: tentando de novo");
    expect(erro).toContain('data-estado="salvando"');
    expect(css).not.toMatch(/--erro|--aviso|#[0-9a-f]{3,8}\b/i);
  });

  it("é só enfeite, e ao abrir um trabalho já salvo ele não pulsa", () => {
    const salvo = render({ tipo: "salvo", quando: null });
    expect(salvo).toContain('class="mk-ponto"');
    expect(salvo).toContain('aria-hidden="true"');
    expect(salvo).toContain('data-pulsa="nao"');
  });

  it("o pulso é um só, de 0,6 s, e acontece só depois de ter visto 'Salvando'", () => {
    expect(css).toMatch(/\.mk-ponto\[data-estado="salvo"\]\[data-pulsa="sim"\]\s*\{\s*animation:\s*mk-pulso 0\.6s ease-out 1;/);
    expect(css).toMatch(/@keyframes mk-pulso[^]*?40%\s*\{\s*scale:\s*1\.7/);
  });
});

describe("as regras do kit para a abelha na interface", () => {
  it("nada se mexe para quem pediu menos movimento", () => {
    const parado = comMovimentoReduzido(css);
    expect(parado).not.toMatch(/animation|transition|@keyframes/);
    // O favo se escrevendo e o ponto, parados, já aparecem prontos e visíveis.
    expect(parado).toMatch(/\.mk-ponto\[data-estado="salvo"\]\s*\{\s*opacity:\s*1/);
  });

  it("nada pisca, treme ou gira, e as linhas nunca mudam de altura nem sobem e descem (só o pingo da segunda)", () => {
    expect(css).not.toMatch(/scaleY|translateY|rotate|blink|shake|skew/);
    // Os únicos `scale` são os da abelha (o ponto e a respiração); as linhas só usam clip-path e `d`.
    expect(css).not.toMatch(/\.mk-[em]-linha[^}]*scale/);
    // No mel pingando, só a linha do pingo se mexe, e por código.
    expect(css).not.toMatch(/\.mk-m-(linha|pingo)[^}]*animation/);
  });

  it("as cores vêm do tema, nunca uma cor fixa nem outro amarelo (e nenhuma regra do botão .btn de antes da reforma)", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/yellow|amarel|gold|orange/i);
    expect(css).not.toMatch(/\.btn\b/);
    // Nunca a cor de um aviso (o que falta, o perigo, o Localizar) nem a cor que saiu na etapa 10.
    expect(css).not.toMatch(/var\(--(falta-|perigo|achado|destaque|citacao|mudou)/);
  });

  it("etapa 10: junto do favo, a abelha é de tinta (--logo); sozinha, é de mel; o favo é de mel", () => {
    const regra = (seletor: string) => css.match(new RegExp(`(?:^|\\n)${seletor.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";
    expect(regra(".mk-e-linha")).toMatch(/fill: var\(--mel\)/); // o carregando grande: o favo
    expect(regra(".mk-e-abelha")).toMatch(/fill: var\(--logo\)/); // e a abelha junto dele
    expect(regra(".mk-m-linha")).toMatch(/fill: var\(--mel\)/); // o mel pingando: o favo
    expect(regra(".mk-m-abelha")).toMatch(/fill: var\(--logo\)/); // e a abelha junto dele
    expect(regra(".mk-palavra")).toMatch(/background: var\(--icone\)/); // o carregando pequeno: as palavrinhas em tinta
    expect(regra(".mk-palavras-abelha")).toMatch(/background: var\(--mel\)/); // e a abelha sozinha
    expect(regra(".mk-ponto")).toMatch(/background: var\(--mel\)/); // o "Salvo"
    // Dentro de um botão, o carregando grande fica na cor da letra do botão.
    expect(css).toMatch(/\.ap-botao :is\(\.mk-e-linha, \.mk-e-abelha\) \{\s*fill: currentColor;/);
  });
});

describe("a abelha das esperas pequenas (0d-6, AbelhaDaEspera: as palavrinhas e o voo)", () => {
  const bloco = (nome: string) => {
    const i = css.indexOf(`@keyframes ${nome} {`);
    return css.slice(i, css.indexOf("\n}", i));
  };
  const quadros = (nome: string) => [...bloco(nome).matchAll(/([\d.]+)% \{([^}]*)\}/g)].map((m) => ({ pct: Number(m[1]), corpo: m[2] }));

  it("três palavrinhas iguais e uma abelha, escondidas dos leitores de tela", () => {
    const html = renderToStaticMarkup(createElement(AbelhaDaEspera));
    expect(conta(html, "mk-palavra mk-palavra-")).toBe(3);
    expect(conta(html, "mk-palavras-abelha")).toBe(1);
    expect(html).toContain('aria-hidden="true"');
    // Todas com 4 px, a 0, 7 e 14 px: 3 px entre elas.
    expect(css).toMatch(/\.mk-palavra \{[^}]*width: 4px;/);
    expect(css).toMatch(/\.mk-palavra-1 \{\s*left: 7px;/);
    expect(css).toMatch(/\.mk-palavra-2 \{\s*left: 14px;/);
  });

  it("parada (quem pediu menos movimento), mostra as palavrinhas e a abelha depois delas", () => {
    const fora = comMovimentoReduzido(css);
    expect(fora).toMatch(/\.mk-palavras-abelha \{[^}]*translate: 20px 0;/);
    expect(fora).not.toContain("animation");
  });

  it("a abelha escreve as palavrinhas da esquerda para a direita, volta voando por cima (o voo só sobe, num arco) e recomeça do mesmo lugar", () => {
    const q = quadros("mk-palavras-abelha").map((k) => {
      const [x, y] = k.corpo.match(/-?[\d.]+px/g)!.map((v) => parseFloat(v));
      return { pct: k.pct, x, y };
    });
    expect(q[0]).toMatchObject({ pct: 0, x: 2, y: 0 });
    expect(q.at(-1)).toMatchObject({ pct: 100, x: 2, y: 0 });
    // Escrevendo (até 2/3 do ciclo): só anda para a direita, até 20 px.
    const escrita = q.filter((k) => k.pct <= 66);
    escrita.forEach((k, i) => i > 0 && expect(k.x).toBeGreaterThanOrEqual(escrita[i - 1].x - 0.001));
    expect(Math.max(...q.map((k) => k.x))).toBeCloseTo(20, 1);
    // Nunca desce abaixo da linha; no voo, sobe até 8 px.
    q.forEach((k) => expect(k.y).toBeLessThanOrEqual(0.001));
    expect(Math.min(...q.map((k) => k.y))).toBeCloseTo(-8, 0);
  });

  it("as palavrinhas só mudam de largura (da esquerda para a direita) e se apagam juntas no voo", () => {
    for (const nome of ["mk-palavra-0", "mk-palavra-1", "mk-palavra-2"]) {
      const q = quadros(nome);
      expect(q[0].corpo).toContain("inset(0 100.0% 0 0)");
      q.forEach((k) => expect(k.corpo).toMatch(/clip-path: inset\(0 [\d.]+% 0 0\); opacity: [\d.]+;/));
    }
  });

  it("quando a espera acaba, tudo para onde está, a abelha dá um pulso e avisa", async () => {
    const feitas: Keyframe[][] = [];
    const animacoes = [0, 1, 2, 3].map(() => ({ pausada: false, pause() { this.pausada = true; } }));
    const desenho = {
      getAnimations: () => animacoes as unknown as Animation[],
      querySelectorAll: () => [{ animate: (q: Keyframe[]) => (feitas.push(q), { finished: Promise.resolve() } as unknown as Animation) }],
    };
    let avisou = false;
    terminarAsPalavras(desenho, false, () => (avisou = true));
    animacoes.forEach((a) => expect(a.pausada).toBe(true));
    expect(feitas[0].map((q) => q.scale)).toEqual([1, PULSO_DAS_PALAVRAS.ate, 1]);
    await Promise.resolve();
    await Promise.resolve();
    expect(avisou).toBe(true);
  });

  it("para quem pediu menos movimento, avisa na hora", () => {
    let avisou = false;
    terminarAsPalavras({ getAnimations: () => [], querySelectorAll: () => [] }, true, () => (avisou = true));
    expect(avisou).toBe(true);
  });
});

describe("o carregando em todas as esperas (0d-5; três, cada um no seu lugar, desde a R16)", () => {
  const tela = (nome: string) => readFileSync(new URL(`../telas/${nome}`, import.meta.url), "utf8");
  // A página que vira colmeia: só onde o programa monta páginas.
  const grandes: [string, string][] = [
    ["Previa.tsx", "Montando as páginas…"],
    // A janela Exportar (6e): o texto vem da lista de formatos ("Montando o PDF…", "Montando o PDF/A…").
    ["exportar/JanelaDeExportar.tsx", "descricaoDoFormato(formato).montando"],
  ];
  // O mel pingando: as outras esperas com espaço.
  const doMel: [string, string][] = [
    // R6h: trocar a pasta dos trabalhos (o arquivo da vez e quantos faltam).
    ["preferencias/JanelaDaTroca.tsx", "textoDoAndamento(andamento)"],
    ["TrazerObras.tsx", "Lendo o arquivo"],
    ["TrazerPdfs.tsx", "Lendo o PDF"],
    // R15f: as páginas de anotações de um .md ou de um .zip.
    ["../anotacoes/tela/JanelaDeImportarAnotacoes.tsx", "Lendo o arquivo"],
  ];
  // As pequenas, a abelha das palavrinhas antes do texto (no código o texto vem sem "…": as reticências voltam enquanto a abelha não aparece).
  const pequenas: [string, string][] = [
    ["Previa.tsx", "atualizando"],
    ["BuscaDeObra.tsx", "Buscando a obra"],
    ["JanelinhaDoColado.tsx", "Buscando a obra"],
    ["ListaDeReferenciasNoTexto.tsx", "Montando a lista"],
    ["ReferenciaDaObraNoTexto.tsx", "Montando a referência"],
    ["FolhaEmFaixas.tsx", "Lendo a imagem"],
    ["AberturaEmBlocos.tsx", "Lendo o arquivo"],
    // R6f: a tela Trabalhos (era o Painel) e a prévia da primeira página de cada trabalho, feita aos poucos (a abelha
    // fica no canto da folha em branco, sem palavras, porque o nome do trabalho já está na folha).
    ["trabalhos/TelaTrabalhos.tsx", "Procurando os trabalhos"],
    ["trabalhos/TelaTrabalhos.tsx", "function PreviaFazendo"],
    ["modelos/TelaModelos.tsx", "Procurando os modelos"],
    ["EscolhaDoEstilo.tsx", "Abrindo o catálogo de estilos"],
    ["EditorDeModelo.tsx", "Abrindo o modelo"],
    ["editor-de-modelo/ControlesDoModelo.tsx", "Lendo a imagem"],
    ["BibliotecaNaGaveta.tsx", "Lendo os trabalhos"],
    ["BibliotecaIndisponivel.tsx", "Refazendo a biblioteca"],
    ["obras/TelaBiblioteca.tsx", "Lendo os trabalhos"],
    // 16a: "Novo trabalho a partir de um arquivo".
    ["comecar/JanelaDeImportarArquivo.tsx", "Lendo o arquivo"],
    ["LevarObras.tsx", "Preparando o arquivo"],
    // R6h: "Exportar…" no ⋯ de um trabalho, enquanto o trabalho é lido.
    ["trabalhos/ExportarSemAbrir.tsx", "Abrindo o trabalho"],
    // 17b: a miniatura da primeira página do PDF da capa, da folha de rosto, da página em branco e da ficha.
    ["MiniaturaDoPdf.tsx", "Desenhando"],
    // R12c: a atualização do programa, na janela "Sobre", e o aviso de que ela está baixando (o texto dele vem de src/atualizacao/index.ts).
    ["SituacaoDaAtualizacao.tsx", "Procurando"],
    ["../pecas/Aviso.tsx", "Baixando a versão nova"],
  ];

  it("as esperas grandes têm o carregando completo, ligado à regra da espera", () => {
    for (const [arquivo, texto] of grandes) {
      const codigo = tela(arquivo);
      expect(codigo, `${arquivo}: ${texto}`).toContain(texto);
      expect(codigo, `${arquivo}: <Escrevendo`).toMatch(/<Escrevendo altura=\{\d+\} pronto=\{[^}]+\} aoTerminar=\{/);
    }
  });

  it("as esperas com espaço que não montam páginas têm o mel pingando, de 64 px, ligado à regra da espera", () => {
    for (const [arquivo, texto] of doMel) {
      const codigo = tela(arquivo);
      expect(codigo, `${arquivo}: ${texto}`).toContain(texto);
      expect(codigo, `${arquivo}: <MelPingando`).toMatch(/<MelPingando altura=\{64\} pronto=\{espera\.pronto\} aoTerminar=\{espera\.terminou\} \/>/);
      expect(codigo, arquivo).toMatch(/useEspera\(/);
      expect(codigo, arquivo).not.toMatch(/<(Escrevendo|AbelhaDaEspera)\b/);
    }
    for (const [arquivo] of [...grandes, ...pequenas]) expect(tela(arquivo), arquivo).not.toContain("<MelPingando");
  });

  it("as esperas pequenas têm a abelha das palavrinhas, ligada à regra da espera", () => {
    for (const [arquivo, texto] of pequenas) {
      const codigo = tela(arquivo);
      expect(codigo, `${arquivo}: ${texto}`).toContain(texto);
      expect(codigo, `${arquivo}: <AbelhaDaEspera`).toMatch(/<AbelhaDaEspera pronto=\{[^}]+\} aoTerminar=\{[^}]+\} \/>/);
    }
    // Só duas telas usam o carregando completo.
    for (const arquivo of ["preferencias/JanelaDaTroca.tsx", "MiniaturaDoPdf.tsx", "Gaveta.tsx", "TrazerObras.tsx", "TrazerPdfs.tsx", "LevarObras.tsx", "FolhaEmFaixas.tsx", "AberturaEmBlocos.tsx", "Painel.tsx", "trabalhos/TelaTrabalhos.tsx", "trabalhos/BarraDoAlto.tsx", "modelos/TelaModelos.tsx", "EscolhaDoEstilo.tsx", "preferencias/JanelaPreferencias.tsx", "modelos/JanelaDeImportarModelo.tsx"]) expect(tela(arquivo)).not.toContain("<Escrevendo");
  });

  it("uma abelha em movimento por vez (17b): a exportação tem a prioridade, e toda espera passa por useEspera, que impõe a regra", () => {
    expect(tela("exportar/JanelaDeExportar.tsx")).toContain("useEspera(exportando, PRIORIDADE_DA_EXPORTACAO)");
    // Nenhuma tela mostra a abelha por fora da regra: o `visivel` de cada <AbelhaDaEspera> vem de useEspera.
    for (const [arquivo] of pequenas) expect(tela(arquivo), arquivo).toMatch(/useEspera\(/);
    // O comportamento (a Prévia atualizando durante a exportação) está em uma-abelha.test.tsx.
  });

  it("na Prévia, o \"atualizando…\" do alto só vale depois da primeira entrega (na primeira montagem, só o carregando do meio)", () => {
    expect(tela("Previa.tsx")).toContain("useEspera(atualizando && entregue)");
  });
});
