// O que a tela do trabalho mostra (17c): a Estrutura, o "Ver elementos" e o modo foco. Um lugar só para o menu
// Exibir, os botões e o Editor lerem e mudarem as mesmas escolhas (o molde é o do corretor, tema/corretor.ts).
//
// - A Estrutura escondida fica guardada neste computador (editor/estrutura-recolhida.ts), como sempre.
// - O "Ver elementos" e o modo foco valem só para o trabalho aberto: ao fechá-lo, voltam ao padrão (`restaurarExibicao`).
//   O modo foco não é gravado e não entra no arquivo nem no PDF.

import { useSyncExternalStore } from "react";
import { gravarEstruturaRecolhida, lerEstruturaRecolhida } from "../editor/estrutura-recolhida";

export interface Exibicao {
  /** A Estrutura (barra da esquerda) está escondida pela escolha da pessoa. No modo foco ela some de qualquer jeito, sem mudar esta escolha. */
  estruturaRecolhida: boolean;
  /** A etiqueta do tipo na margem de todos os blocos. */
  verElementos: boolean;
  /** Esconde a Estrutura e a coluna da direita e esmaece os outros blocos. */
  modoFoco: boolean;
}

let estado: Exibicao | null = null;
const ouvintes = new Set<() => void>();

export const lerExibicao = (): Exibicao => (estado ??= { estruturaRecolhida: lerEstruturaRecolhida(), verElementos: false, modoFoco: false });

function mudar(parte: Partial<Exibicao>) {
  const antes = lerExibicao();
  const depois = { ...antes, ...parte };
  if (depois.estruturaRecolhida === antes.estruturaRecolhida && depois.verElementos === antes.verElementos && depois.modoFoco === antes.modoFoco) return;
  estado = depois;
  ouvintes.forEach((f) => f());
}

const ouvir = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};

export const useExibicao = (): Exibicao => useSyncExternalStore(ouvir, lerExibicao, lerExibicao);

/**
 * Esconde ou mostra a Estrutura. No modo foco ela já está escondida: pedir a Estrutura (menu, Alt+E ou o botão) tira
 * do foco e a mostra, em vez de parecer que nada aconteceu.
 */
export function alternarEstrutura() {
  const { modoFoco, estruturaRecolhida } = lerExibicao();
  const nova = modoFoco ? false : !estruturaRecolhida;
  if (nova !== estruturaRecolhida) gravarEstruturaRecolhida(nova);
  mudar({ estruturaRecolhida: nova, modoFoco: false });
}

export const alternarVerElementos = () => mudar({ verElementos: !lerExibicao().verElementos });
export const alternarModoFoco = () => mudar({ modoFoco: !lerExibicao().modoFoco });
export const sairDoModoFoco = () => mudar({ modoFoco: false });

/** Há uma janela, janelinha, menu ou lista aberta na frente? Então o Esc é dela, não do modo foco. O editor (ProseMirror)
 *  marca todo Esc como "usado" (`defaultPrevented`), então esse sinal não serve para saber; olha-se o que está aberto. */
export const haAlgoAbertoNaFrente = (doc: Document = document): boolean =>
  doc.querySelector('[aria-modal="true"], [role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"]') !== null;

/** Ao fechar o trabalho: o "Ver elementos" e o modo foco voltam a desligados. A Estrutura escondida fica como a pessoa deixou. */
export const restaurarExibicao = () => mudar({ verElementos: false, modoFoco: false });

/** Só para os testes: volta ao zero, relendo a Estrutura do armazém. */
export function zerarExibicao() {
  estado = null;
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
