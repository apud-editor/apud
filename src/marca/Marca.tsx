import { useEffect, useRef, type CSSProperties } from "react";

import { semMovimento } from "../tema/movimento";
import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LETRAS_DE_EDITOR, LETRAS_DO_NOME, LINHAS_DA_PAGINA, LINHAS_DO_FAVO, LOGO_HORIZONTAL, PE_DE_EDITOR } from "./desenho";

/**
 * Marca do Apud (kit v2, 01/12/2026) em SVG "de verdade" (não imagem): as
 * cores vêm do tema e cada linha do favo é uma peça separada, para a animação
 * "o favo vira página" (marca.css, classes `mk-*`): enquanto o mouse está em
 * cima, as linhas se alinham num parágrafo (`LINHAS_DA_PAGINA`) e a abelha vai
 * para o fim da última; ao sair, tudo volta a ser favo.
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
 * - ATRACAO: as linhas são puxadas para a forma do favo, cada vez mais rápido;
 * - a batida corre as linhas de baixo para cima (ONDA ms de uma para a outra):
 *   cada uma volta um fio (RECUO do caminho, para o lado da página) em TRANCO e
 *   assenta em ASSENTAR;
 * - na batida, a abelha solta: cresce e balança até parar (MOLA_DA_ABELHA);
 * - depois, a colmeia fica à vista COLMEIA_A_VISTA antes de quem espera mostrar o resultado.
 * Só a largura das linhas muda, nunca a altura; nada treme nem gira.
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
  [30, 1.5],
  [140, 0.93],
  [230, 1.04],
  [310, 1],
];
export const COLMEIA_A_VISTA = 200;

/**
 * O final curto (correção de 02/12/2026, o Francisco: "a animação do exportar PDF
 * muito devagar"): no botão, o PDF já estava pronto e o botão ainda esperava 1,3 s
 * a colmeia se encaixar num desenho de 14 px. No final curto, a abelha acaba a
 * página bem mais depressa, sem a pausa antes do encaixe, e a colmeia fica à vista
 * só um instante: uns 0,4 s ao todo.
 */
export const FINAL_CURTO = { acelerar: 15, pausaAntes: 0, colmeiaAVista: 60, ritmoDoEncaixe: 2 };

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
 * linhas puxadas todas juntas, a batida em onda de baixo para cima e a abelha,
 * do fim da página ao ponto final, soltando na batida. A colmeia fica à vista
 * um instante e então `pronto()`. Sem animação (quem pediu menos movimento, ou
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
      const favo = LINHAS_DO_FAVO[i];
      // A onda começa embaixo (a última linha, i = 4) e sobe.
      const { quadros, duracao } = quadrosDoEncaixe("d", `path("${pagina}")`, `path("${favo}")`, `path("${misturarCaminhos(pagina, favo, 1 - RECUO)}")`, (4 - i) * ONDA);
      viradas.push(linha.animate(quadros, { duration: duracao, delay: pausa, fill: "both" }));
    });
    const abelha = desenho.querySelectorAll(".mk-e-abelha")[0];
    if (abelha) {
      const passo = ABELHA_NA_PAGINA.cx - ABELHA.cx;
      // A abelha anda com a última linha (a primeira da onda).
      const anda = quadrosDoEncaixe("translate", `${passo.toFixed(1)}px 0`, "0 0", `${(passo * RECUO).toFixed(2)}px 0`, 0);
      viradas.push(abelha.animate(anda.quadros, { duration: anda.duracao, delay: pausa, fill: "both" }));
      // A abelha toma fôlego na pausa (no final curto, não há pausa nem fôlego).
      if (pausa >= CARGA.duracao)
        viradas.push(
          abelha.animate([{ scale: 1, easing: SUAVE }, { scale: CARGA.ate }] as Keyframe[], {
            duration: CARGA.duracao,
            delay: pausa - CARGA.duracao,
            fill: "forwards",
          }),
        );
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
 * colmeia", ideia do Francisco): só para as esperas grandes (a primeira
 * montagem da Prévia e o PDF sendo montado; 0d-6). As pequenas usam a
 * `AbelhaDaEspera`. Enquanto espera, a abelha escreve as cinco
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
      <circle className="mk-e-abelha" cx={ABELHA.cx} cy={ABELHA.cy} r={ABELHA.r} />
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
