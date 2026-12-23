import { useEffect, useRef, type CSSProperties } from "react";

import { semMovimento } from "../tema/movimento";
import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LETRAS_DE_EDITOR, LETRAS_DO_NOME, LINHAS_DA_PAGINA, LINHAS_DO_FAVO, LOGO_HORIZONTAL, PE_DE_EDITOR, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";

/**
 * Marca do Apud (kit v4, "a colmeia que pinga", R16) em SVG "de verdade" (não
 * imagem): as cores vêm do tema e cada linha do favo é uma peça separada, para a
 * animação "a colmeia vira página" (marca.css, classes `mk-*`): enquanto o mouse
 * está em cima, as linhas se alinham num parágrafo (`LINHAS_DA_PAGINA`), o pingo
 * se recolhe e a abelha vai, menor, para o fim da última; ao sair, tudo volta a
 * ser colmeia.
 *
 * - `Logo`: a versão horizontal, o favo e o nome "apud" (o alto da tela de
 *   início e a janela "Sobre o Apud Editor"). O nome é desenho, nunca texto
 *   digitado, e não leva ponto: o ponto mora no favo (é a abelha). Com
 *   `comEditor` (R12b), a palavra "editor" entra embaixo do nome, à direita: só
 *   nas versões grandes do logo (hoje, o "Sobre"), nunca no alto do programa.
 * - `Simbolo`: só o favo (cabeçalho do editor).
 *
 * Cores (etapa 10, o kit "tinta e mel"): favo em mel (`--mel`); nome e
 * abelha, junto do favo, na cor da logo (tinta; branco no escuro); a palavra
 * "editor", na cor do texto de apoio (`--texto-2`).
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

/** Quanto a abelha anda do lugar dela no favo até o fim da página (um `translate` do CSS). */
export const PASSO_DA_ABELHA = `${(ABELHA_NA_PAGINA.cx - ABELHA.cx).toFixed(1)}px ${(ABELHA_NA_PAGINA.cy - ABELHA.cy).toFixed(1)}px`;

/** As linhas e a abelha. Cada linha leva a sua forma de página numa variável do CSS. */
function Favo() {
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
        style={{ ["--mk-passo" as string]: PASSO_DA_ABELHA, ["--mk-escala" as string]: ABELHA_NA_PAGINA.escala }}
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

/** `altura` é a do favo e do nome: com a palavra "editor", o desenho ganha embaixo o espaço dela. */
export function Logo({ altura, comEditor = false, titulo = comEditor ? "Apud Editor" : "apud" }: PropsDaMarca & { comEditor?: boolean }) {
  const c = LOGO_HORIZONTAL.caixa;
  const alturaDaCaixa = comEditor ? PE_DE_EDITOR - c.y : c.altura;
  const escala = altura / c.altura;
  const estilo: CSSProperties = { height: alturaDaCaixa * escala, width: c.largura * escala };
  return (
    <svg className="mk-logo" viewBox={`${c.x} ${c.y} ${c.largura} ${alturaDaCaixa}`} style={estilo} {...propsDeAcessibilidade(titulo)}>
      <g className="mk-favo" transform={LOGO_HORIZONTAL.favo}>
        <Favo />
      </g>
      <path className="mk-nome" transform={LOGO_HORIZONTAL.nome} fill="currentColor" fillRule="evenodd" d={LETRAS_DO_NOME} />
      {comEditor && <path className="mk-editor" d={LETRAS_DE_EDITOR} />}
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

/**
 * O encaixe da colmeia (0d-5, escolhas do Francisco vendo GIFs: "um click mesmo
 * sem som, como se tudo estivesse no lugar"; ímã com batida + onda nas linhas +
 * a abelha carrega, mais sutil, com uma pausa antes). Em ms, depois que a página
 * está pronta:
 * - PAUSA_ANTES: a página fica parada; nos últimos CARGA.duracao, a abelha se
 *   encolhe de leve (até CARGA.ate), como quem toma fôlego;
 * - ATRACAO: as linhas são puxadas para a forma do favo sem o pingo, cada vez mais rápido;
 * - a batida corre as linhas de baixo para cima (ONDA ms de uma para a outra):
 *   cada uma volta um fio (RECUO do caminho, para o lado da página) em TRANCO e
 *   assenta em ASSENTAR;
 * - na batida, a abelha solta: cresce e balança até parar (MOLA_DA_ABELHA);
 * - quando a onda da segunda linha acaba, o mel desce (PINGO; R16): passa um fio do ponto e assenta;
 * - depois, a colmeia fica à vista COLMEIA_A_VISTA antes de quem espera mostrar o resultado.
 * Só a largura das linhas muda, nunca a altura (a exceção é o pingo da segunda, que
 * desce); nada treme nem gira.
 */
export const PAUSA_ANTES = 500;
export const CARGA = { ate: 0.85, duracao: 350 };
export const ATRACAO = 150;
export const ONDA = 30;
export const TRANCO = 60;
export const ASSENTAR = 90;
export const RECUO = 0.07;
/** O tamanho da abelha depois da batida: [ms desde a batida, escala]. */
export const MOLA_DA_ABELHA: [number, number][] = [
  [0, 0.85],
  [30, 1.28],
  [140, 0.95],
  [230, 1.03],
  [310, 1],
];
/** O mel que desce no fim: em quanto tempo (ms), quanto passa do ponto (uma parte do pingo) e em quanto assenta. */
export const PINGO = { descer: 300, passar: 0.07, assentar: 120 };
export const COLMEIA_A_VISTA = 200;

/**
 * O final curto (correção de 02/12/2026, o Francisco: "a animação do exportar PDF
 * muito devagar"): no botão, o PDF já estava pronto e o botão ainda esperava 1,3 s
 * a colmeia se encaixar num desenho de 14 px. No final curto, a abelha acaba a
 * página bem mais depressa, sem a pausa antes do encaixe, e a colmeia fica à vista
 * só um instante: uns 0,4 s ao todo. O pingo (R16) desce em menos tempo ali, para
 * exportar não demorar mais do que antes dele.
 */
export const FINAL_CURTO = { acelerar: 15, pausaAntes: 0, colmeiaAVista: 60, ritmoDoEncaixe: 2, pingo: { descer: 110, assentar: 45 } };

const ACELERA = "cubic-bezier(0.5, 0, 0.75, 0)";
const FREIA = "cubic-bezier(0.33, 1, 0.68, 1)";
const SUAVE = "cubic-bezier(0.65, 0, 0.35, 1)";

/** Um caminho entre dois de mesma forma (mesmos comandos, mesmos números na mesma ordem): t = 0 é `de`, t = 1 é `para`; t pode passar de 1. */
export function misturarCaminhos(de: string, para: string, t: number): string {
  const numeros = para.match(/-?\d+(?:\.\d+)?/g) ?? [];
  let i = 0;
  return de.replace(/-?\d+(?:\.\d+)?/g, (n) => {
    const v = Number(n) + (Number(numeros[i++]) - Number(n)) * t;
    return String(Math.round(v * 10) / 10);
  });
}

/** A segunda linha do favo é a que pinga. */
const LINHA_QUE_PINGA = 1;

/** A segunda linha com uma parte do pingo: 0 é recolhido, 1 é inteiro, e pode passar um fio de 1. */
export const linhaComPingo = (quanto: number) => misturarCaminhos(SEGUNDA_LINHA_SEM_PINGO, LINHAS_DO_FAVO[LINHA_QUE_PINGA], quanto);

/**
 * Os momentos de uma peça no encaixe (sem contar a pausa): a página; a batida no
 * favo (fim da atração); o favo parado até a onda chegar (`espera` ms); o tranco
 * (um fio de volta); o favo. Devolve os quadros (com a propriedade `nome`) e a duração.
 */
export function quadrosDoEncaixe(nome: string, pagina: string, favo: string, recuo: string, espera: number): { quadros: Keyframe[]; duracao: number } {
  const duracao = ATRACAO + espera + TRANCO + ASSENTAR;
  const momentos: [number, string, string | undefined][] = [
    [0, pagina, ACELERA],
    [ATRACAO, favo, "linear"],
    [ATRACAO + espera, favo, FREIA],
    [ATRACAO + espera + TRANCO, recuo, SUAVE],
    [duracao, favo, undefined],
  ];
  const quadros = momentos
    // Sem espera, a batida e o começo do tranco são o mesmo instante: fica só o segundo (que freia).
    .filter((_, k) => k !== 1 || espera > 0)
    .map(([ms, v, jeito]) => ({ offset: ms / duracao, ...(jeito ? { easing: jeito } : {}), [nome]: v }));
  return { quadros: quadros as Keyframe[], duracao };
}

/** O mínimo do desenho que `terminarAEscrita` usa (dá para testar sem navegador). */
export interface DesenhoAnimado {
  getAnimations?: (opcoes?: { subtree?: boolean }) => Animation[];
  querySelectorAll(seletor: string): ArrayLike<{ animate(quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation }>;
}

/**
 * A espera acabou: a abelha acaba a página depressa (as animações da escrita
 * andam ACELERAR_AO_TERMINAR vezes mais rápido), para de respirar, e a página
 * se encaixa na colmeia (ver PAUSA_ANTES): a pausa com a abelha carregando, as
 * linhas puxadas todas juntas, a batida em onda de baixo para cima, a abelha,
 * do fim da página ao lugar dela, soltando na batida, e o mel que desce. A colmeia
 * fica à vista um instante e então `pronto()`. Sem animação (quem pediu menos movimento, ou
 * um navegador sem `getAnimations`), chama `pronto()` na hora.
 */
export function terminarAEscrita(desenho: DesenhoAnimado, semMovimento: boolean, pronto: () => void, curto = false): () => void {
  let cancelado = false;
  const acelerar = curto ? FINAL_CURTO.acelerar : ACELERAR_AO_TERMINAR;
  const pausa = curto ? FINAL_CURTO.pausaAntes : PAUSA_ANTES;
  const aVista = curto ? FINAL_CURTO.colmeiaAVista : COLMEIA_A_VISTA;
  if (semMovimento || typeof desenho.getAnimations !== "function") {
    pronto();
    return () => {};
  }
  const todas = desenho.getAnimations({ subtree: true });
  const respira = (a: Animation) => (a as CSSAnimation).animationName === "mk-respira";
  const escrita = todas.filter((a) => !respira(a));
  escrita.forEach((a) => a.updatePlaybackRate(acelerar));
  void Promise.all(escrita.map((a) => a.finished.catch(() => undefined))).then(async () => {
    if (cancelado) return;
    todas.filter(respira).forEach((a) => a.cancel());
    const viradas: Animation[] = [];
    const linhas = Array.from(desenho.querySelectorAll(".mk-e-linha"));
    linhas.forEach((linha, i) => {
      const pagina = LINHAS_DA_PAGINA[i];
      const pinga = i === LINHA_QUE_PINGA;
      // A página se encaixa no favo sem o pingo; o mel só desce depois.
      const favo = pinga ? SEGUNDA_LINHA_SEM_PINGO : LINHAS_DO_FAVO[i];
      // A onda começa embaixo (a última linha) e sobe.
      const espera = (linhas.length - 1 - i) * ONDA;
      const { quadros, duracao } = quadrosDoEncaixe("d", `path("${pagina}")`, `path("${favo}")`, `path("${misturarCaminhos(pagina, favo, 1 - RECUO)}")`, espera);
      viradas.push(linha.animate(quadros, { duration: duracao, delay: pausa, fill: "both" }));
      if (!pinga) return;
      const { descer, assentar } = curto ? FINAL_CURTO.pingo : PINGO;
      viradas.push(
        linha.animate(
          [
            { d: `path("${SEGUNDA_LINHA_SEM_PINGO}")`, easing: SUAVE },
            { d: `path("${linhaComPingo(1 + PINGO.passar)}")`, offset: descer / (descer + assentar), easing: SUAVE },
            { d: `path("${LINHAS_DO_FAVO[i]}")` },
          ] as Keyframe[],
          { duration: descer + assentar, delay: pausa + duracao, fill: "forwards" },
        ),
      );
    });
    const abelha = desenho.querySelectorAll(".mk-e-abelha")[0];
    if (abelha) {
      const dx = ABELHA_NA_PAGINA.cx - ABELHA.cx;
      const dy = ABELHA_NA_PAGINA.cy - ABELHA.cy;
      const naPagina = ABELHA_NA_PAGINA.escala;
      // A abelha anda com a última linha (a primeira da onda).
      const anda = quadrosDoEncaixe("translate", PASSO_DA_ABELHA, "0px 0px", `${(dx * RECUO).toFixed(2)}px ${(dy * RECUO).toFixed(2)}px`, 0);
      viradas.push(abelha.animate(anda.quadros, { duration: anda.duracao, delay: pausa, fill: "both" }));
      // A abelha toma fôlego na pausa (no final curto, não há pausa nem fôlego).
      const comFolego = pausa >= CARGA.duracao;
      const encolhida = comFolego ? naPagina * CARGA.ate : naPagina;
      if (comFolego)
        viradas.push(
          abelha.animate([{ scale: naPagina, easing: SUAVE }, { scale: encolhida }] as Keyframe[], {
            duration: CARGA.duracao,
            delay: pausa - CARGA.duracao,
            fill: "forwards",
          }),
        );
      // Do tamanho de ponto final ao tamanho dela no favo, que solta na batida.
      const [[, naBatida]] = MOLA_DA_ABELHA;
      viradas.push(abelha.animate([{ scale: encolhida, easing: ACELERA }, { scale: naBatida }] as Keyframe[], { duration: ATRACAO, delay: pausa, fill: "forwards" }));
      const fim = MOLA_DA_ABELHA[MOLA_DA_ABELHA.length - 1][0];
      viradas.push(
        abelha.animate(MOLA_DA_ABELHA.map(([ms, escala]) => ({ offset: ms / fim, easing: SUAVE, scale: escala })) as Keyframe[], {
          duration: fim,
          delay: pausa + ATRACAO,
          fill: "forwards",
        }),
      );
    }
    // No final curto, o encaixe corre duas vezes mais rápido (a mesma batida, em metade do tempo).
    if (curto) viradas.forEach((a) => a.updatePlaybackRate?.(FINAL_CURTO.ritmoDoEncaixe));
    await Promise.all(viradas.map((a) => a.finished.catch(() => undefined)));
    if (cancelado) return;
    setTimeout(() => {
      if (!cancelado) pronto();
    }, aVista);
  });
  return () => {
    cancelado = true;
  };
}

/**
 * O carregando (0d-2; desde a 0d-4, "a abelha monta a página e ela vira
 * colmeia", ideia do Francisco): só na primeira montagem da Prévia e no botão de
 * exportar (R16). As outras esperas com espaço usam o `MelPingando`, e as pequenas,
 * a `AbelhaDaEspera`. Enquanto espera, a abelha escreve as
 * linhas como uma página, da esquerda para a direita, uma por vez, e fica no fim
 * dela respirando devagar (abelha.css). Quando `pronto` fica verdadeiro (a espera
 * acabou), a página se encaixa na colmeia (`terminarAEscrita`) e o desenho avisa
 * `aoTerminar`: só então quem espera mostra o resultado (as páginas da Prévia).
 * Parado e pronto (o favo) para quem pediu menos movimento. É só enfeite: o texto
 * ao lado diz o que acontece. Cores: favo em mel e a abelha, junto dele, em
 * tinta (`--logo`); dentro de um botão, tudo na cor da letra do botão.
 */
export function Escrevendo({ altura, pronto = false, aoTerminar, curto = false }: { altura: number; pronto?: boolean; aoTerminar?: () => void; curto?: boolean }) {
  const c = CAIXA_DO_FAVO;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  const desenho = useRef<SVGSVGElement>(null);
  const aviso = useRef(aoTerminar);
  aviso.current = aoTerminar;
  useEffect(() => {
    if (!pronto || !desenho.current) return;
    return terminarAEscrita(desenho.current, semMovimento(), () => aviso.current?.(), curto);
  }, [pronto, curto]);
  return (
    <svg ref={desenho} className="mk-escrevendo" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} aria-hidden="true" focusable="false">
      {LINHAS_DO_FAVO.map((d, i) => (
        <path key={i} className="mk-e-linha" d={d} style={{ ["--i" as string]: i, ["--mk-pagina" as string]: `path("${LINHAS_DA_PAGINA[i]}")` }} />
      ))}
      <circle className="mk-e-abelha" cx={ABELHA.cx} cy={ABELHA.cy} r={ABELHA.r} style={{ ["--mk-escala" as string]: ABELHA_NA_PAGINA.escala }} />
    </svg>
  );
}

/**
 * O ciclo do mel pingando (R16), em partes do ciclo (abelha.css, `mk-m-pingo` e
 * `mk-m-abelha`): o pingo cresce até CHEIO e volta ao mínimo em VAZIO; a gota nasce
 * em NASCE e chega ao lugar da abelha em CHEGA.
 */
export const MEL = { ciclo: 1800, minimo: 0.12, cheio: 0.4, vazio: 0.56, nasce: 0.38, chega: 0.61 };
/** O fim do mel pingando: a gota acaba de cair em até `gota` ms, o pingo desce em até `pingo` ms, e a abelha dá um pulso. */
export const FIM_DO_MEL = { gota: 300, pingo: 300, pulso: 300, ate: 1.16 };

/** Quanto do pingo está à vista num momento do ciclo (0 a 1), sem contar a suavidade: serve para a descida final não demorar à toa. */
export function pingoNoCiclo(momento: number): number {
  if (momento < MEL.cheio) return MEL.minimo + (1 - MEL.minimo) * (momento / MEL.cheio);
  if (momento < MEL.vazio) return 1 - (1 - MEL.minimo) * ((momento - MEL.cheio) / (MEL.vazio - MEL.cheio));
  return MEL.minimo;
}

/**
 * A espera acabou: tudo para onde está; a gota que estiver caindo termina de cair,
 * o pingo desce inteiro e fica, a abelha dá um pulso só (de onde e do tamanho em que
 * está) e então `pronto()`. Cada animação sai do ponto em que a outra parou: o primeiro
 * quadro fica por conta do navegador. Sem animação, `pronto()` na hora.
 */
export function terminarOMel(desenho: DesenhoAnimado, semMovimento: boolean, pronto: () => void): () => void {
  let cancelado = false;
  const parar = () => {
    cancelado = true;
  };
  const doCiclo = semMovimento || typeof desenho.getAnimations !== "function" ? [] : desenho.getAnimations({ subtree: true });
  const linha = desenho.querySelectorAll(".mk-m-pingo")[0];
  const abelha = desenho.querySelectorAll(".mk-m-abelha")[0];
  if (!doCiclo.length || !linha || !abelha) {
    pronto();
    return parar;
  }
  doCiclo.forEach((a) => a.pause());
  const momento = doCiclo[0].effect?.getComputedTiming().progress ?? 0;
  const acabar = (a: Animation) => a.finished.catch(() => undefined);
  void (async () => {
    if (momento >= MEL.nasce && momento < MEL.chega) {
      const falta = Math.min(FIM_DO_MEL.gota, (MEL.chega - momento) * MEL.ciclo);
      await acabar(abelha.animate([{ translate: "0px 0px", scale: "1 1", fill: "var(--logo)" }] as Keyframe[], { duration: falta, easing: "cubic-bezier(0.4, 0.2, 0.9, 0.7)", fill: "forwards" }));
    }
    if (cancelado) return;
    const descida = Math.max(FIM_DO_MEL.pingo / 3, FIM_DO_MEL.pingo * (1 - pingoNoCiclo(momento)));
    await acabar(linha.animate([{ d: `path("${LINHAS_DO_FAVO[LINHA_QUE_PINGA]}")` }] as Keyframe[], { duration: descida, easing: SUAVE, fill: "forwards" }));
    if (cancelado) return;
    await acabar(
      abelha.animate([{ scale: `${FIM_DO_MEL.ate} ${FIM_DO_MEL.ate}`, offset: 0.4, easing: SUAVE }, { scale: "1 1" }] as Keyframe[], { duration: FIM_DO_MEL.pulso, easing: "ease-out", fill: "forwards" }),
    );
    if (!cancelado) pronto();
  })();
  return parar;
}

/**
 * O mel pingando (R16, escolha do Francisco): as esperas com espaço que não montam
 * páginas (a troca da pasta dos trabalhos e as duas janelas "Importar obras"). O pingo
 * da segunda linha cresce, solta uma gota de mel, e a gota cai no lugar da abelha e
 * vira a abelha (abelha.css). Quando `pronto` fica verdadeiro, `terminarOMel` e
 * `aoTerminar`. Use com `useEspera`, como o `Escrevendo`. Parado e pronto (a colmeia)
 * para quem pediu menos movimento. É só enfeite: o texto embaixo diz o que acontece.
 */
export function MelPingando({ altura, pronto = false, aoTerminar }: { altura: number; pronto?: boolean; aoTerminar?: () => void }) {
  const c = CAIXA_DO_FAVO;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  const desenho = useRef<SVGSVGElement>(null);
  const aviso = useRef(aoTerminar);
  aviso.current = aoTerminar;
  useEffect(() => {
    if (!pronto || !desenho.current) return;
    return terminarOMel(desenho.current, semMovimento(), () => aviso.current?.());
  }, [pronto]);
  return (
    <svg ref={desenho} className="mk-mel" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} aria-hidden="true" focusable="false">
      {LINHAS_DO_FAVO.map((d, i) =>
        i === LINHA_QUE_PINGA ? (
          <path key={i} className="mk-m-linha mk-m-pingo" d={d} style={{ ["--mk-pingo-minimo" as string]: `path("${linhaComPingo(MEL.minimo)}")`, ["--mk-pingo-cheio" as string]: `path("${d}")` }} />
        ) : (
          <path key={i} className="mk-m-linha" d={d} />
        ),
      )}
      <circle className="mk-m-abelha" cx={ABELHA.cx} cy={ABELHA.cy} r={ABELHA.r} />
    </svg>
  );
}

/** O pulso da abelha das esperas pequenas quando a espera acaba (0d-6). */
export const PULSO_DAS_PALAVRAS = { ate: 1.7, duracao: 350 };

/**
 * A espera pequena acabou: as palavrinhas e a abelha param onde estão (as
 * animações pausam), a abelha dá um pulso e então `pronto()`. Sem animação,
 * `pronto()` na hora.
 */
export function terminarAsPalavras(desenho: DesenhoAnimado, semMovimento: boolean, pronto: () => void): () => void {
  let cancelado = false;
  if (semMovimento || typeof desenho.getAnimations !== "function") {
    pronto();
    return () => {};
  }
  desenho.getAnimations({ subtree: true }).forEach((a) => a.pause());
  const abelha = desenho.querySelectorAll(".mk-palavras-abelha")[0];
  if (!abelha) {
    pronto();
    return () => {};
  }
  const pulso = abelha.animate(
    [{ scale: 1 }, { scale: PULSO_DAS_PALAVRAS.ate, offset: 0.35 }, { scale: 1 }] as Keyframe[],
    { duration: PULSO_DAS_PALAVRAS.duracao, easing: "ease-out", fill: "forwards" },
  );
  void pulso.finished
    .catch(() => undefined)
    .then(() => {
      if (!cancelado) pronto();
    });
  return () => {
    cancelado = true;
  };
}

/**
 * A abelha das esperas pequenas (0d-6, escolha do Francisco: "palavras"): antes
 * do texto da espera, a abelha escreve três palavrinhas e volta voando para o
 * começo (abelha.css). Quando `pronto` fica verdadeiro, para onde está, dá um
 * pulso e avisa `aoTerminar`. Use com `useEspera`, como o `Escrevendo`:
 * `{espera.visivel && <AbelhaDaEspera …/>}Buscando no Crossref{espera.visivel ? "" : "…"}`.
 */
export function AbelhaDaEspera({ pronto = false, aoTerminar }: { pronto?: boolean; aoTerminar?: () => void }) {
  const desenho = useRef<HTMLSpanElement>(null);
  const aviso = useRef(aoTerminar);
  aviso.current = aoTerminar;
  useEffect(() => {
    if (!pronto || !desenho.current) return;
    return terminarAsPalavras(desenho.current as unknown as DesenhoAnimado, semMovimento(), () => aviso.current?.());
  }, [pronto]);
  return (
    <span ref={desenho} className="mk-palavras" aria-hidden="true">
      <span className="mk-palavra mk-palavra-0" />
      <span className="mk-palavra mk-palavra-1" />
      <span className="mk-palavra mk-palavra-2" />
      <span className="mk-palavras-abelha" />
    </span>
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
