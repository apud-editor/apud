// O que a tela do trabalho mostra (17c): a Estrutura, o "Ver elementos" e o modo foco. Um lugar só para o menu
// Exibir, os botões e o Editor lerem e mudarem as mesmas escolhas (o molde é o do corretor, tema/corretor.ts).
//
// - A Estrutura escondida fica guardada neste computador (editor/estrutura-recolhida.ts), como sempre.
// - O "Ver elementos" e o modo foco valem só para o trabalho aberto: ao fechá-lo, voltam ao padrão (`restaurarExibicao`).
//   O modo foco não é gravado e não entra no arquivo nem no PDF.

import { useSyncExternalStore } from "react";
import { haAvisoDaCitacao } from "../editor/aviso-da-citacao";
import { CHAVE_DO_INDICE_RECOLHIDO, gravarEstruturaRecolhida, lerEstruturaRecolhida } from "../editor/estrutura-recolhida";

export interface Exibicao {
  /** A Estrutura (barra da esquerda) está escondida pela escolha da pessoa. No modo foco ela some de qualquer jeito, sem mudar esta escolha. */
  estruturaRecolhida: boolean;
  /** A etiqueta do tipo na margem de todos os blocos. */
  verElementos: boolean;
  /** Esconde a Estrutura e a coluna da direita e esmaece os outros blocos. */
  modoFoco: boolean;
  /** A Estrutura pedida com uma coluna aberta à direita, na janela estreita (ou com a Prévia): abre por cima do texto,
   *  como camada (R6a). Some quando a coluna fecha. Não é gravada. */
  estruturaPorCima: boolean;
}

let estado: Exibicao | null = null;
const ouvintes = new Set<() => void>();

/**
 * Quem é a gaveta da esquerda agora: a Estrutura (o trabalho) ou o índice das regras (o Editor de modelo). Cada um guarda a
 * sua escolha de esconder (R6m-1, pendência 39c): `estruturaRecolhida`, em `Exibicao`, é sempre a de quem está na esquerda.
 */
export type GavetaDaEsquerda = "estrutura" | "indice";
let esquerda: GavetaDaEsquerda = "estrutura";
const guardadas: Partial<Record<GavetaDaEsquerda, boolean>> = {};
const recolhidaDe = (qual: GavetaDaEsquerda): boolean => (guardadas[qual] ??= qual === "indice" ? lerEstruturaRecolhida(undefined, CHAVE_DO_INDICE_RECOLHIDO) : lerEstruturaRecolhida());

export const lerExibicao = (): Exibicao => (estado ??= { estruturaRecolhida: recolhidaDe(esquerda), verElementos: false, modoFoco: false, estruturaPorCima: false });

/** O Editor diz quem está na gaveta da esquerda; a escolha de esconder passa a ser a dele. */
export function definirGavetaDaEsquerda(qual: GavetaDaEsquerda) {
  if (qual === esquerda) return;
  esquerda = qual;
  mudar({ estruturaRecolhida: recolhidaDe(qual) });
}

function mudar(parte: Partial<Exibicao>) {
  const antes = lerExibicao();
  const depois = { ...antes, ...parte };
  if (depois.estruturaRecolhida === antes.estruturaRecolhida && depois.verElementos === antes.verElementos && depois.modoFoco === antes.modoFoco && depois.estruturaPorCima === antes.estruturaPorCima) return;
  estado = depois;
  ouvintes.forEach((f) => f());
}

export const ouvirExibicao = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};

export const useExibicao = (): Exibicao => useSyncExternalStore(ouvirExibicao, lerExibicao, lerExibicao);

/**
 * Esconde ou mostra a Estrutura. No modo foco ela já está escondida: pedir a Estrutura (menu, Alt+E ou o botão) tira
 * do foco e a mostra, em vez de parecer que nada aconteceu.
 */
export function alternarEstrutura() {
  const { modoFoco, estruturaRecolhida, estruturaPorCima } = lerExibicao();
  // Uma coluna à direita tirou a Estrutura do lado do texto (R6a): pedi-la a abre (ou fecha) por cima dele, sem mudar a
  // escolha guardada.
  if (estruturaTirada && !modoFoco) {
    mudar({ estruturaPorCima: !estruturaPorCima });
    return;
  }
  const nova = modoFoco ? false : !estruturaRecolhida;
  if (nova !== estruturaRecolhida) {
    if (esquerda === "indice") gravarEstruturaRecolhida(nova, undefined, CHAVE_DO_INDICE_RECOLHIDO);
    else gravarEstruturaRecolhida(nova);
    guardadas[esquerda] = nova;
  }
  mudar({ estruturaRecolhida: nova, modoFoco: false });
}

/** A tela diz se uma coluna à direita tirou a Estrutura do lado do texto (R6a). Sem ela, a camada de cima some. */
let estruturaTirada = false;
export function definirEstruturaTirada(tirada: boolean) {
  estruturaTirada = tirada;
  if (!tirada) mudar({ estruturaPorCima: false });
}
export const fecharEstruturaPorCima = () => mudar({ estruturaPorCima: false });

export const alternarVerElementos = () => mudar({ verElementos: !lerExibicao().verElementos });
export const alternarModoFoco = () => mudar({ modoFoco: !lerExibicao().modoFoco, estruturaPorCima: false });
export const sairDoModoFoco = () => mudar({ modoFoco: false });

/** Há uma janela, janelinha, menu, lista, citação ou fórmula aberta na frente? Então o Esc é dela, não do modo foco. O editor (ProseMirror)
 *  marca todo Esc como "usado" (`defaultPrevented`), então esse sinal não serve para saber; olha-se o que está aberto. */
export const haAlgoAbertoNaFrente = (doc: Document = document): boolean =>
  doc.querySelector('[aria-modal="true"], [role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"], :is(.equacao, .formula).aberta') !== null || haAvisoDaCitacao(doc);

/** Ao fechar o trabalho: o "Ver elementos" e o modo foco voltam a desligados. A Estrutura escondida fica como a pessoa deixou. */
export const restaurarExibicao = () => mudar({ verElementos: false, modoFoco: false, estruturaPorCima: false });

/** Só para os testes: volta ao zero, relendo a Estrutura do armazém. */
export function zerarExibicao() {
  estado = null;
  esquerda = "estrutura";
  delete guardadas.estrutura;
  delete guardadas.indice;
  estruturaTirada = false;
  ouvintes.forEach((f) => f());
}

/** O Esc que tira do modo foco. Fica na fase de captura, antes do editor (que trata todo Esc), e espera se há algo aberto
 *  na frente. Devolve a função que desliga o ouvinte. */
export function ligarOEscDoFoco(doc: Document = document): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape" || ev.defaultPrevented || !lerExibicao().modoFoco || haAlgoAbertoNaFrente(doc)) return;
    ev.preventDefault();
    sairDoModoFoco();
  };
  doc.addEventListener("keydown", aoApertar, true);
  return () => doc.removeEventListener("keydown", aoApertar, true);
}
