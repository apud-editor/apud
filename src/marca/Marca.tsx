import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { semMovimento } from "../tema/movimento";
import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LETRAS_DE_EDITOR, LETRAS_DO_NOME, LINHAS_DA_PAGINA, LINHAS_DO_FAVO, LOGO_HORIZONTAL, PE_DE_EDITOR, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";
import { gota, GOTA_CHEGA, melChegando, melEntrando, melRecolhendo } from "./mel";

/**
 * Marca do Apud (kit v5, "a colmeia que pinga" no desenho do Francisco, R16c) em SVG "de verdade" (não
 * imagem): as cores vêm do tema e cada linha do favo é uma peça separada, para a
 * animação "a colmeia vira página" (marca.css, classes `mk-*`): enquanto o mouse
 * está em cima, as linhas se alinham num parágrafo (`LINHAS_DA_PAGINA`), o pingo
 * se recolhe e a abelha vai, menor, para o fim da última; ao sair, tudo volta a
 * ser colmeia, e o mel entra por último, da esquerda para a direita (a segunda
 * linha se mexe por código: `seguirOGatilho`).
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
 * "editor", na cor dela (`--logo-2`).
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

const ACELERA = "cubic-bezier(0.5, 0, 0.75, 0)";
const FREIA = "cubic-bezier(0.33, 1, 0.68, 1)";
const SUAVE = "cubic-bezier(0.65, 0, 0.35, 1)";

/** A segunda linha do favo é a que pinga. */
const LINHA_QUE_PINGA = 1;

/** Em quantos passos de tempo igual o movimento do mel é desenhado; entre dois passos, o navegador mistura os números. */
export const PASSOS_DO_MEL = 30;

const caminho = (d: string) => `path("${d}")`;

/** Os quadros do mel: a forma `mel(t)` em passos de tempo igual, de t = `de` a t = `ate` (1 é o fim do movimento). */
export function quadrosDoMel(mel: (t: number) => string, de = 0, ate = 1): Keyframe[] {
  return Array.from({ length: PASSOS_DO_MEL + 1 }, (_, k) => ({ d: caminho(mel(k === PASSOS_DO_MEL ? ate : de + ((ate - de) * k) / PASSOS_DO_MEL)) })) as Keyframe[];
}

/**
 * Os tempos (ms) da segunda linha quando o mouse entra e sai do logo. Os da ida e da volta são os das outras
 * linhas (marca.css); na volta, ela fecha reta, e só então o mel entra.
 */
export const LINHA_NO_GATILHO = { duracao: 450, atrasoDaVolta: 90, mel: 630 };

/** O mínimo da segunda linha que `moverALinha` usa (dá para testar sem navegador). */
export interface LinhaQueSeMove {
  animate(quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation;
}

/**
 * Leva a segunda linha, de onde ela está (`agora`), para a página ou de volta para a colmeia. As animações de antes
 * (`antes`) só param depois de a nova saber de onde sair: nada pula, mesmo se o mouse entrar e sair no meio do caminho.
 */
export function moverALinha(linha: LinhaQueSeMove, paraPagina: boolean, agora: string, antes: Animation[] = []): Animation[] {
  antes.forEach((a) => a.cancel());
  const { duracao, atrasoDaVolta, mel } = LINHA_NO_GATILHO;
  if (paraPagina) return [linha.animate([{ d: agora }, { d: caminho(LINHAS_DA_PAGINA[LINHA_QUE_PINGA]) }] as Keyframe[], { duration: duracao, easing: "ease-in-out", fill: "both" })];
  return [
    linha.animate([{ d: agora }, { d: caminho(SEGUNDA_LINHA_SEM_PINGO) }] as Keyframe[], { duration: duracao, delay: atrasoDaVolta, easing: "ease-in-out", fill: "both" }),
    linha.animate(quadrosDoMel(melEntrando), { duration: mel, delay: atrasoDaVolta + duracao, fill: "forwards" }),
  ];
}

/**
 * A segunda linha acompanha as outras por código, porque o caminho do mel tem passos demais para o CSS. O sinal é o
 * começo da transição da primeira linha (marca.css): assim as duas mudam pelo mesmo motivo (o mouse ou o teclado), e
 * quem pediu menos movimento, que não tem transição nenhuma, não tem movimento aqui também.
 */
function seguirOGatilho(linha: SVGPathElement): () => void {
  const gatilho = linha.closest(".mk-gatilho");
  const desenho = linha.ownerSVGElement;
  if (!gatilho || !desenho || typeof linha.animate !== "function") return () => {};
  let feitas: Animation[] = [];
  const ligado = () => gatilho.matches(":hover, :focus-visible");
  let naPagina = false;
  const mover = (agora: string) => {
    naPagina = ligado();
    const novas = moverALinha(linha, naPagina, agora, feitas);
    feitas = novas;
    if (naPagina) return;
    // O mel chegou: o desenho parado é o mesmo do último quadro.
    void novas[novas.length - 1].finished.then(() => novas.forEach((a) => a.cancel())).catch(() => undefined);
  };
  const aoMudar = (e: Event) => {
    const { propertyName, target } = e as TransitionEvent;
    if (propertyName !== "d" || !(target as Element).classList.contains("mk-linha-1") || ligado() === naPagina) return;
    mover(getComputedStyle(linha).getPropertyValue("d"));
  };
  // O desenho nasceu com o mouse já em cima: as outras linhas nascem página, sem transição, e a segunda também.
  if (ligado() && !semMovimento()) mover(caminho(LINHAS_DA_PAGINA[LINHA_QUE_PINGA]));
  // `transitioncancel`: o mouse saiu antes de a primeira linha chegar a se mexer, e não há transição de volta.
  desenho.addEventListener("transitionrun", aoMudar);
  desenho.addEventListener("transitioncancel", aoMudar);
  return () => {
    desenho.removeEventListener("transitionrun", aoMudar);
    desenho.removeEventListener("transitioncancel", aoMudar);
    feitas.forEach((a) => a.cancel());
  };
}

/** As linhas e a abelha. Cada linha leva a sua forma de página numa variável do CSS. */
function Favo() {
  const pinga = useRef<SVGPathElement>(null);
  useLayoutEffect(() => (pinga.current ? seguirOGatilho(pinga.current) : undefined), []);
  return (
    <>
      {LINHAS_DO_FAVO.map((d, i) => (
        <path
          key={i}
          ref={i === LINHA_QUE_PINGA ? pinga : undefined}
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
 * - quando a onda da segunda linha acaba, o mel chega (CHEGADA_DO_MEL; R16c): corre pela linha, da esquerda
 *   para a direita, e para em cima da abelha (`melChegando`, mel.ts);
 * - depois, a colmeia fica à vista COLMEIA_A_VISTA antes de quem espera mostrar o resultado.
 * Só a largura das linhas muda, nunca a altura (a exceção é o pingo da
 * segunda); nada treme nem gira.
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
  [30, 1.2],
  [140, 0.95],
  [230, 1.03],
  [310, 1],
];
/** Em quanto tempo (ms) o mel chega, no fim. */
export const CHEGADA_DO_MEL = 950;
export const COLMEIA_A_VISTA = 200;

/**
 * O final curto (correção de 02/12/2026, o Francisco: "a animação do exportar PDF
 * muito devagar"): no botão, o PDF já estava pronto e o botão ainda esperava 1,3 s
 * a colmeia se encaixar num desenho de 14 px. No final curto, a abelha acaba a
 * página bem mais depressa, sem a pausa antes do encaixe, e a colmeia fica à vista
 * só um instante: uns 0,4 s ao todo. O mel chega em menos tempo ali, para
 * exportar não demorar mais do que antes dele.
 */
export const FINAL_CURTO = { acelerar: 15, pausaAntes: 0, colmeiaAVista: 60, ritmoDoEncaixe: 2, chegadaDoMel: 155 };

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
 * linhas puxadas todas juntas, a batida em onda de baixo para cima, a abelha,
 * do fim da página ao lugar dela, soltando na batida, e o mel que chega. A colmeia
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
      // A página se encaixa no favo sem o pingo; o mel só chega depois.
      const favo = pinga ? SEGUNDA_LINHA_SEM_PINGO : LINHAS_DO_FAVO[i];
      // A onda começa embaixo (a última linha) e sobe.
      const espera = (linhas.length - 1 - i) * ONDA;
      const { quadros, duracao } = quadrosDoEncaixe("d", `path("${pagina}")`, `path("${favo}")`, `path("${misturarCaminhos(pagina, favo, 1 - RECUO)}")`, espera);
      viradas.push(linha.animate(quadros, { duration: duracao, delay: pausa, fill: "both" }));
      if (!pinga) return;
      viradas.push(linha.animate(quadrosDoMel(melChegando), { duration: curto ? FINAL_CURTO.chegadaDoMel : CHEGADA_DO_MEL, delay: pausa + duracao, fill: "forwards" }));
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
 * A abertura do logo (kit v5, "Abertura do logo"), em ms desde o começo: cada linha se escreve em `linha`, a seguinte `entreLinhas`
 * depois; o mel entra de `melDe` a `melAte`; a gota sai em `solta` e está parada, já abelha, em `virou`; cada letra do nome
 * sobe `sobe` (no espaço do desenho) em `letra`, a primeira em `nome` e a seguinte `entreLetras` depois.
 */
export const ABERTURA_DO_LOGO = { linha: 440, entreLinhas: 110, melDe: 264, melAte: 1232, solta: 1188, virou: 1980, nome: 1254, letra: 484, entreLetras: 77, sobe: 110 };
/** Em que parte da queda e do assentar (0 a 1) a gota da abertura acaba de virar da cor da abelha: começa ao chegar. */
const COR_DA_ABERTURA = 0.548;

/** As letras de "apud", uma a uma: "a", "p" e "d" têm o contorno e o buraco. */
export const LETRAS_SEPARADAS: readonly string[] = (() => {
  const partes = LETRAS_DO_NOME.split(/(?=M)/);
  return [partes.slice(0, 2), partes.slice(2, 4), partes.slice(4, 5), partes.slice(5)].map((p) => p.join(""));
})();

/** Põe a abertura do logo para andar, uma vez só. O fim de cada peça é o desenho parado. Devolve como parar (a tela saiu). */
export function abrirOLogo(desenho: DesenhoAnimado): () => void {
  const T = ABERTURA_DO_LOGO;
  const pecas = (seletor: string) => Array.from(desenho.querySelectorAll(seletor));
  const [abelha] = pecas(".mk-abre-abelha");
  const linhas = pecas(".mk-abre-linha");
  const queda = { duration: T.virou - T.solta, delay: T.solta, fill: "backwards" } as const;
  const feitas = [
    ...linhas.map((l, i) =>
      l.animate([{ clipPath: "inset(-1px 100% -1px -1px)" }, { clipPath: "inset(-1px -1% -1px -1px)" }], { duration: T.linha, delay: i * T.entreLinhas, easing: FREIA, fill: "backwards" }),
    ),
    linhas[LINHA_QUE_PINGA].animate(quadrosDoMel(melEntrando), { duration: T.melAte - T.melDe, delay: T.melDe, fill: "backwards" }),
    // Antes de a gota sair do pingo, não há abelha.
    abelha.animate([{ opacity: 0 }, { opacity: 0 }], { duration: T.solta }),
    abelha.animate(
      Array.from({ length: PASSOS_DO_MEL + 1 }, (_, k) => {
        const { dy, sx, sy } = gota(k / PASSOS_DO_MEL);
        return { translate: `0px ${dy.toFixed(2)}px`, scale: `${sx.toFixed(4)} ${sy.toFixed(4)}` };
      }) as Keyframe[],
      queda,
    ),
    abelha.animate(
      [
        { offset: 0, fill: "var(--mel)" },
        { offset: GOTA_CHEGA, fill: "var(--mel)" },
        { offset: COR_DA_ABERTURA, fill: "var(--logo)" },
        { offset: 1, fill: "var(--logo)" },
      ] as Keyframe[],
      queda,
    ),
    ...pecas(".mk-abre-letra").map((l, i) =>
      l.animate([{ translate: `0px ${T.sobe}px`, opacity: 0 }, { translate: "0px 0px", opacity: 1 }] as Keyframe[], { duration: T.letra, delay: T.nome + i * T.entreLetras, easing: FREIA, fill: "backwards" }),
    ),
  ];
  return () => feitas.forEach((a) => a.cancel());
}

/**
 * O logo que se abre na tela de abertura (25/12/2026, escolha do Francisco: a "Abertura do logo" do sistema de design): as
 * linhas se escrevem, o mel chega, a gota cai e vira a abelha, e as letras do nome sobem uma a uma. Uns 2 s, uma vez só; o
 * último quadro é o do `Logo` parado, que é o que vê, desde o começo, quem pediu menos movimento.
 */
export function LogoSeAbrindo({ altura }: { altura: number }) {
  const c = LOGO_HORIZONTAL.caixa;
  const desenho = useRef<SVGSVGElement>(null);
  // Antes de a tela aparecer: a primeira imagem já é a do começo, e não o logo pronto.
  useLayoutEffect(() => {
    if (!desenho.current || semMovimento() || typeof desenho.current.animate !== "function") return;
    return abrirOLogo(desenho.current);
  }, []);
  return (
    <svg ref={desenho} className="mk-abrindo" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={{ height: altura, width: (altura * c.largura) / c.altura }} {...propsDeAcessibilidade("apud")}>
      <g transform={LOGO_HORIZONTAL.favo}>
        {LINHAS_DO_FAVO.map((d, i) => (
          <path key={i} className="mk-abre-linha" d={d} />
        ))}
        <circle className="mk-abre-abelha" cx={ABELHA.cx} cy={ABELHA.cy} r={ABELHA.r} />
      </g>
      <g transform={LOGO_HORIZONTAL.nome}>
        {LETRAS_SEPARADAS.map((d, i) => (
          <path key={i} className="mk-abre-letra" fillRule="evenodd" d={d} />
        ))}
      </g>
    </svg>
  );
}

/**
 * O ciclo do mel pingando (R16c), em ms desde o começo da volta: o pingo entra até `entrou` e recolhe até `recolheu`; a
 * abelha encolhe até `sumiu`; a gota sai do pingo em `solta` e vira a abelha em `virou`.
 */
export const MEL = { ciclo: 2000, sumiu: 720, solta: 1010, entrou: 1030, recolheu: 1320, virou: 1980 };

/** O pingo numa volta inteira: entra, recolhe e a linha fica reta até a volta seguinte. */
export function quadrosDoPingo(): Keyframe[] {
  const trecho = (mel: (t: number) => string, de: number, ate: number) =>
    quadrosDoMel(mel).map((q, k) => ({ ...q, offset: (de + ((ate - de) * k) / PASSOS_DO_MEL) / MEL.ciclo }));
  const recolhe = trecho(melRecolhendo, MEL.entrou, MEL.recolheu);
  // O fim de um trecho e o começo do outro são o mesmo desenho: fica um só.
  return [...trecho(melEntrando, 0, MEL.entrou), ...recolhe.slice(1), { ...recolhe[PASSOS_DO_MEL], offset: 1 }];
}

/** A abelha numa volta inteira: encolhe até sumir; a gota sai do pingo, cai, muda de cor e vira a abelha (o mesmo círculo). */
export function quadrosDaGota(): Keyframe[] {
  const quadro = (ms: number, x: { dy: number; sx: number; sy: number }) => ({ offset: ms / MEL.ciclo, translate: `0px ${x.dy.toFixed(2)}px`, scale: `${x.sx.toFixed(4)} ${x.sy.toFixed(4)}` });
  const parada = { dy: 0, sx: 1, sy: 1 };
  const sumida = { dy: 0, sx: 0, sy: 0 };
  const queda = MEL.virou - MEL.solta;
  return [
    { ...quadro(0, parada), easing: "ease-in-out" },
    quadro(MEL.sumiu, sumida),
    quadro(MEL.solta, sumida),
    ...Array.from({ length: PASSOS_DO_MEL + 1 }, (_, k) => quadro(MEL.solta + (queda * k) / PASSOS_DO_MEL, gota(k / PASSOS_DO_MEL))),
    quadro(MEL.ciclo, parada),
  ];
}

/** A cor na volta inteira: a gota sai de mel e, a partir de pouco mais da metade da queda, passa para a cor da abelha (o `cor` de `gota`). */
export function quadrosDaCor(): Keyframe[] {
  const naQueda = (parte: number) => (MEL.solta + (MEL.virou - MEL.solta) * GOTA_CHEGA * parte) / MEL.ciclo;
  const [mel, abelha] = ["var(--mel)", "var(--logo)"];
  return [
    { offset: 0, fill: abelha },
    { offset: naQueda(0), fill: abelha },
    { offset: naQueda(0), fill: mel },
    { offset: naQueda(0.55), fill: mel },
    { offset: naQueda(1), fill: abelha },
    { offset: 1, fill: abelha },
  ];
}

/** Põe o mel para pingar, sem parar. Devolve como parar (a tela saiu). */
export function pingar(desenho: DesenhoAnimado): () => void {
  const linha = desenho.querySelectorAll(".mk-m-pingo")[0];
  const abelha = desenho.querySelectorAll(".mk-m-abelha")[0];
  const sempre = { duration: MEL.ciclo, iterations: Infinity };
  const voltas = [linha.animate(quadrosDoPingo(), sempre), abelha.animate(quadrosDaGota(), sempre), abelha.animate(quadrosDaCor(), sempre)];
  return () => voltas.forEach((a) => a.cancel());
}

/**
 * O fim do mel pingando, em ms: o pingo fica pronto em até `pingo`; a abelha volta ao tamanho dela em `abelha`; a gota
 * que já saiu acaba de cair em até `gota`; e a abelha dá um pulso.
 */
export const FIM_DO_MEL = { pingo: 450, abelha: 300, gota: 870, pulso: 300, ate: 1.16 };

/**
 * A espera acabou, e tudo segue de onde está, sem pular:
 * - se a gota ainda não saiu, o pingo acaba de entrar e fica, e a abelha volta a crescer no lugar dela;
 * - se já saiu, ela acaba de cair, e o pingo acaba de recolher (senão ela passaria por cima dele) e entra de novo.
 * Depois a abelha dá um pulso só e então `pronto()`. Sem animação, `pronto()` na hora.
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
  const tempo = doCiclo[0].effect?.getComputedTiming();
  const momento = (tempo?.progress ?? 0) * MEL.ciclo;
  const acabar = (a: Animation) => a.finished.catch(() => undefined);
  const fim: Animation[] = [];
  if (momento < MEL.solta) {
    // A pausa sozinha só valeria no quadro seguinte, e a gota poderia nascer nele: o instante vai dito.
    doCiclo.forEach((a) => {
      const agora = a.currentTime;
      a.pause();
      a.currentTime = agora;
    });
    fim.push(linha.animate(quadrosDoMel(melEntrando, momento / MEL.entrou), { duration: Math.min(FIM_DO_MEL.pingo, MEL.entrou - momento), fill: "forwards" }));
    fim.push(abelha.animate([{ scale: "1 1" }] as Keyframe[], { duration: FIM_DO_MEL.abelha, easing: "ease-in-out", fill: "forwards" }));
  } else {
    // A volta de agora vai até o fim, um fio mais depressa se for preciso, e é a última: o fim dela é a abelha no lugar e a linha reta.
    const ritmo = Math.max(1, (MEL.ciclo - momento) / FIM_DO_MEL.gota);
    doCiclo.forEach((a) => {
      a.effect?.updateTiming({ iterations: (tempo?.currentIteration ?? 0) + 1, fill: "forwards" });
      a.updatePlaybackRate(ritmo);
    });
    fim.push(...doCiclo);
    fim.push(linha.animate(quadrosDoMel(melEntrando), { duration: FIM_DO_MEL.pingo, delay: Math.max(0, MEL.recolheu - momento) / ritmo, fill: "forwards" }));
  }
  void (async () => {
    await Promise.all(fim.map(acabar));
    if (cancelado) return;
    await acabar(
      abelha.animate([{ scale: `${FIM_DO_MEL.ate} ${FIM_DO_MEL.ate}`, offset: 0.4, easing: SUAVE }, { scale: "1 1" }] as Keyframe[], { duration: FIM_DO_MEL.pulso, easing: "ease-out", fill: "forwards" }),
    );
    if (!cancelado) pronto();
  })();
  return parar;
}

/**
 * O mel pingando (R16, escolha do Francisco; o movimento do kit v5 desde a R16c): as esperas com espaço que não montam
 * páginas (a troca da pasta dos trabalhos e as duas janelas "Importar obras"). O pingo
 * nasce no meio da segunda linha, desliza para a direita enquanto cresce, solta uma gota de mel e recolhe; a gota cai
 * no lugar da abelha e vira a abelha (`pingar`). Quando `pronto` fica verdadeiro, `terminarOMel` leva
 * o desenho até a colmeia parada e avisa `aoTerminar`. Use com `useEspera`, como o `Escrevendo`. Parado e pronto (a colmeia)
 * para quem pediu menos movimento. É só enfeite: o texto embaixo diz o que acontece.
 */
export function MelPingando({ altura, pronto = false, aoTerminar }: { altura: number; pronto?: boolean; aoTerminar?: () => void }) {
  const c = CAIXA_DO_FAVO;
  const estilo: CSSProperties = { height: altura, width: (altura * c.largura) / c.altura };
  const desenho = useRef<SVGSVGElement>(null);
  const aviso = useRef(aoTerminar);
  aviso.current = aoTerminar;
  // Antes de a tela aparecer: a primeira imagem já é a do começo da volta, e não a colmeia pronta.
  useLayoutEffect(() => {
    if (!desenho.current || semMovimento() || typeof desenho.current.animate !== "function") return;
    return pingar(desenho.current);
  }, []);
  useEffect(() => {
    if (!pronto || !desenho.current) return;
    return terminarOMel(desenho.current, semMovimento(), () => aviso.current?.());
  }, [pronto]);
  return (
    <svg ref={desenho} className="mk-mel" viewBox={`${c.x} ${c.y} ${c.largura} ${c.altura}`} style={estilo} aria-hidden="true" focusable="false">
      {LINHAS_DO_FAVO.map((d, i) => (
        <path key={i} className={i === LINHA_QUE_PINGA ? "mk-m-linha mk-m-pingo" : "mk-m-linha"} d={d} />
      ))}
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
