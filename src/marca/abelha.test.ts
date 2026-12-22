// A abelha na interface (0d-2): o favo se escrevendo (Prévia, botão do PDF), o
// ponto ao lado do "Salvo" e o favo apagado das telas vazias. Confere o desenho,
// os estados e as regras do kit (documentos/consulta/v2-marca-revisao.md): a abelha é
// sempre o ponto, de tinta junto do favo e de mel sozinha (etapa 10, o kit "tinta e
// mel"), sem pisca, tremor, giro nem linhas subindo e descendo, e parada para quem
// pediu menos movimento.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { ACELERAR_AO_TERMINAR, FINAL_CURTO, ASSENTAR, ATRACAO, CARGA, COLMEIA_A_VISTA, Escrevendo, FavoApagado, MOLA_DA_ABELHA, ONDA, PAUSA_ANTES, AbelhaDaEspera, PULSO_DAS_PALAVRAS, RECUO, TRANCO, misturarCaminhos, terminarAEscrita, terminarAsPalavras } from "./Marca";
import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LINHAS_DA_PAGINA, LINHAS_DO_FAVO } from "./desenho";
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

  it("tem cinco linhas e uma abelha só, redonda e do tamanho do kit; é desenho, não texto", () => {
    expect(conta(html, 'class="mk-e-linha"')).toBe(5);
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

  it("a abelha monta a página: as linhas nascem uma por vez, de cima para baixo, em 0,34 s cada (2,02 s ao todo), na forma de página", () => {
    expect(css).toMatch(/\.mk-e-linha\s*\{\s*d:\s*var\(--mk-pagina\);\s*animation:\s*mk-escreve-linha 0\.34s linear both;\s*animation-delay:\s*calc\(var\(--i\) \* 420ms\)/);
    expect(css).toMatch(/mk-escreve-abelha 2\.02s linear both/);
    // As linhas só mudam de largura (clip-path da esquerda para a direita).
    expect(css).toMatch(/from\s*\{\s*clip-path:\s*inset\(0 100% 0 0\)/);
    expect(conta(html, "--mk-pagina:path(")).toBe(5);
    LINHAS_DA_PAGINA.forEach((p) => expect(html).toContain(p));
    // O desenho em si é o favo: quem pediu menos movimento vê o favo pronto.
    LINHAS_DO_FAVO.forEach((d) => expect(html).toContain(`d="${d}"`));
  });

  it("a abelha anda junto com a escrita: chega ao começo de cada linha quando ela começa e ao fim quando ela termina", () => {
    const i = css.indexOf("@keyframes mk-escreve-abelha");
    const bloco = css.slice(i, css.indexOf("@keyframes mk-respira"));
    const tempos = [...bloco.matchAll(/([\d.]+)%\s*\{([^}]*)\}/g)]
      .filter((m) => m[2].includes("translate"))
      .map((m) => (Number(m[1]) / 100) * 2.02);
    const esperados = [0, 0.34, 0.42, 0.76, 0.84, 1.18, 1.26, 1.6, 1.68, 2.02];
    expect(tempos.length).toBe(esperados.length);
    tempos.forEach((t, k) => expect(Math.abs(t - esperados[k])).toBeLessThan(0.005));
    // Na página, a abelha fica um ponto à frente da escrita (o mesmo vão do favo pronto)
    // e termina logo depois da última linha, onde fica a abelha da página.
    const xs = passosDaAbelha().map((p) => p.x);
    const vao = ABELHA_NA_PAGINA.cx - 520;
    expect(xs[1]).toBeCloseTo(834 + vao - ABELHA.cx, 0);
    expect(xs[2]).toBeCloseTo(190 + vao - ABELHA.cx, 0);
    expect(xs[9]).toBeCloseTo(ABELHA_NA_PAGINA.cx - ABELHA.cx, 0);
  });

  it("a abelha só desce de linha em linha (nunca sobe) e termina no ponto final da página", () => {
    const passos = passosDaAbelha();
    expect(passos.length).toBeGreaterThanOrEqual(9);
    const ys = passos.map((p) => p.y);
    ys.forEach((y, k) => k > 0 && expect(y).toBeGreaterThanOrEqual(ys[k - 1]));
    expect(passos[passos.length - 1]).toEqual({ x: Number((ABELHA_NA_PAGINA.cx - ABELHA.cx).toFixed(1)), y: 0 });
    // O começo é na primeira linha, bem acima do ponto final.
    expect(passos[0].y).toBeLessThan(-500);
  });

  it("as únicas repetições do arquivo são a abelha do carregando respirando e as palavrinhas das esperas pequenas", () => {
    // A respiração + as três palavrinhas + a abelha delas.
    expect(conta(css, "infinite")).toBe(5);
    expect(conta(css, "1.35s linear infinite")).toBe(4);
    expect(css).toMatch(/mk-respira 1\.9s ease-in-out 2\.1s infinite/);
    expect(css).toMatch(/@keyframes mk-respira\s*\{[^}]*\}[^}]*scale: 1\.16/s);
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
      querySelectorAll: (sel: string) => (sel === ".mk-e-linha" ? [0, 1, 2, 3, 4].map(() => peca("linha")) : [peca("abelha")]),
    };
    return { desenho, feitas, escrita, respira };
  }

  it("misturarCaminhos: 0 é o primeiro, 1 é o segundo, e passa de 1 sem mudar a altura", () => {
    expect(misturarCaminhos("M0 10 L20 10Z", "M10 10 L10 10Z", 0)).toBe("M0 10 L20 10Z");
    expect(misturarCaminhos("M0 10 L20 10Z", "M10 10 L10 10Z", 1)).toBe("M10 10 L10 10Z");
    expect(misturarCaminhos("M0 10 L20 10Z", "M10 10 L10 10Z", 0.5)).toBe("M5 10 L15 10Z");
    // As linhas da página e do favo têm os mesmos y: o recuo só muda a largura.
    LINHAS_DA_PAGINA.forEach((p, i) => {
      const ys = (c: string) => (c.match(/-?\d+(?:\.\d+)?/g) ?? []).filter((_, k) => k % 2 === 1).map(Number);
      ys(misturarCaminhos(p, LINHAS_DO_FAVO[i], 1 - RECUO)).forEach((y, k) => expect(y).toBeCloseTo(ys(LINHAS_DO_FAVO[i])[k], 1));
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
    const linhas = feitas.filter((f) => f.classe === "linha");
    expect(linhas).toHaveLength(5);
    linhas.forEach((f, i) => {
      // Todas esperam a pausa e são puxadas juntas até a batida.
      expect(f.opcoes.delay).toBe(PAUSA_ANTES);
      expect(f.quadros[0].easing).toBe("cubic-bezier(0.5, 0, 0.75, 0)");
      const espera = (4 - i) * ONDA;
      const total = ATRACAO + espera + TRANCO + ASSENTAR;
      expect(f.opcoes.duration).toBe(total);
      const pagina = `path("${LINHAS_DA_PAGINA[i]}")`;
      const favo = `path("${LINHAS_DO_FAVO[i]}")`;
      const recuo = `path("${misturarCaminhos(LINHAS_DA_PAGINA[i], LINHAS_DO_FAVO[i], 1 - RECUO)}")`;
      // A onda sobe: a última linha (i = 4) bate e volta primeiro; as de cima esperam no favo.
      if (espera > 0) {
        expect(f.quadros.map((q) => q.d)).toEqual([pagina, favo, favo, recuo, favo]);
        expect(f.quadros.map((q) => q.offset)).toEqual([0, ATRACAO / total, (ATRACAO + espera) / total, (ATRACAO + espera + TRANCO) / total, 1]);
      } else {
        expect(f.quadros.map((q) => q.d)).toEqual([pagina, favo, recuo, favo]);
      }
    });
    expect((linhas[0].opcoes.duration as number) - (linhas[4].opcoes.duration as number)).toBe(4 * ONDA);
    const [anda, carga, mola] = feitas.filter((f) => f.classe === "abelha");
    expect(anda.quadros.at(-1)!.translate).toBe("0 0");
    expect(anda.opcoes.delay).toBe(PAUSA_ANTES);
    // A abelha encolhe de leve no fim da pausa e solta na batida, balançando até parar.
    expect(carga.quadros.map((q) => q.scale)).toEqual([1, CARGA.ate]);
    expect((carga.opcoes.delay as number) + (carga.opcoes.duration as number)).toBe(PAUSA_ANTES);
    expect(mola.opcoes.delay).toBe(PAUSA_ANTES + ATRACAO);
    expect(mola.quadros.map((q) => q.scale)).toEqual(MOLA_DA_ABELHA.map(([, e]) => e));
    expect(mola.quadros[0].scale).toBe(CARGA.ate);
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
    feitas.filter((f) => f.classe === "linha").forEach((f) => expect(f.opcoes.delay).toBe(0));
    const abelha = feitas.filter((f) => f.classe === "abelha");
    // Sem o fôlego da pausa: só o andar e a mola.
    expect(abelha).toHaveLength(2);
    expect(abelha[1].opcoes.delay).toBe(ATRACAO);
    await vi.advanceTimersByTimeAsync(FINAL_CURTO.colmeiaAVista);
    expect(avisou).toBe(true);
    // O encaixe inteiro, depois da página acabada, cabe em meio segundo.
    const maior = Math.max(...feitas.map((f) => ((f.opcoes.delay as number) ?? 0) + (f.opcoes.duration as number)));
    expect(maior / FINAL_CURTO.ritmoDoEncaixe + FINAL_CURTO.colmeiaAVista).toBeLessThan(400);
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

describe("o favo apagado (telas vazias)", () => {
  const html = renderToStaticMarkup(createElement(FavoApagado, { altura: 72 }));

  it("tem cinco linhas apagadas e a abelha firme, só enfeite, sem movimento nenhum", () => {
    expect(conta(html, 'class="mk-a-linha"')).toBe(5);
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

  it("nada pisca, treme ou gira, e as linhas nunca mudam de altura nem sobem e descem", () => {
    expect(css).not.toMatch(/scaleY|translateY|rotate|blink|shake|skew/);
    // Os únicos `scale` são os da abelha (o ponto e a respiração); as linhas só usam clip-path e `d`.
    expect(css).not.toMatch(/\.mk-e-linha[^}]*scale/);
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

describe("o carregando em todas as esperas (0d-5; dois tamanhos desde a 0d-6)", () => {
  const tela = (nome: string) => readFileSync(new URL(`../telas/${nome}`, import.meta.url), "utf8");
  // As esperas grandes ganham a animação completa (a abelha monta a página e ela se encaixa na colmeia).
  const grandes: [string, string][] = [
    ["Previa.tsx", "Montando as páginas…"],
    // A janela Exportar (6e): o texto vem da lista de formatos ("Montando o PDF…", "Montando o PDF/A…").
    ["exportar/JanelaDeExportar.tsx", "descricaoDoFormato(formato).montando"],
    // R6h: trocar a pasta dos trabalhos (o arquivo da vez e quantos faltam).
    ["preferencias/JanelaDaTroca.tsx", "textoDoAndamento(andamento)"],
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
    ["TrazerObras.tsx", "Lendo o arquivo"],
    // 16a: "Novo trabalho a partir de um arquivo".
    ["comecar/JanelaDeImportarArquivo.tsx", "Lendo o arquivo"],
    ["TrazerPdfs.tsx", "Lendo o PDF"],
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

  it("as esperas pequenas têm a abelha das palavrinhas, ligada à regra da espera", () => {
    for (const [arquivo, texto] of pequenas) {
      const codigo = tela(arquivo);
      expect(codigo, `${arquivo}: ${texto}`).toContain(texto);
      expect(codigo, `${arquivo}: <AbelhaDaEspera`).toMatch(/<AbelhaDaEspera pronto=\{[^}]+\} aoTerminar=\{[^}]+\} \/>/);
    }
    // Só duas telas usam o carregando completo.
    for (const arquivo of ["MiniaturaDoPdf.tsx", "Gaveta.tsx", "TrazerObras.tsx", "TrazerPdfs.tsx", "LevarObras.tsx", "FolhaEmFaixas.tsx", "AberturaEmBlocos.tsx", "Painel.tsx", "trabalhos/TelaTrabalhos.tsx", "trabalhos/BarraDoAlto.tsx", "modelos/TelaModelos.tsx", "EscolhaDoEstilo.tsx", "preferencias/JanelaPreferencias.tsx", "modelos/JanelaDeImportarModelo.tsx"]) expect(tela(arquivo)).not.toContain("<Escrevendo");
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
