// "Mais contraste" (R25): as mesmas telas e as mesmas peças, com linhas e letras mais fortes, no claro e no escuro. Liga-se em
// Preferências › Aparência, nasce desligado e fica só neste computador, como o tema. Aplica-se pelo atributo
// `data-contraste="mais"` do <html>, que só o src/tema/mais-contraste.css lê (ele troca as cores do tema.css).
//
// O tema de contraste do Windows (`forced-colors`) manda mais que isto: lá as cores são as do sistema, o interruptor aparece
// ligado e parado, e a escolha guardada não muda (o estilo está em src/estilo/tema-do-windows.css).

import { useSyncExternalStore } from "react";

export const CHAVE_DO_CONTRASTE = "apud:contraste";

export interface ArmazemDoContraste {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): ArmazemDoContraste | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** A pessoa ligou? Sem escolha guardada (ou com algo que não faz sentido), não. */
export function lerMaisContraste(armazem: ArmazemDoContraste | null = armazemPadrao()): boolean {
  try {
    return armazem?.getItem(CHAVE_DO_CONTRASTE) === "mais";
  } catch {
    return false;
  }
}

/** Guarda a escolha. Devolve false se o computador recusou (a escolha vale até fechar o programa). */
export function gravarMaisContraste(ligado: boolean, armazem: ArmazemDoContraste | null = armazemPadrao()): boolean {
  try {
    if (!armazem) return false;
    armazem.setItem(CHAVE_DO_CONTRASTE, ligado ? "mais" : "normal");
    return true;
  } catch {
    return false;
  }
}

const raizDaPagina = () => (typeof document === "undefined" ? null : document.documentElement);

/** Desligado, a página fica sem o atributo: nada muda para quem não ligou. (A galeria das peças usa sem guardar nada.) */
export function aplicarContraste(ligado: boolean, raiz: HTMLElement): void {
  if (ligado) raiz.setAttribute("data-contraste", "mais");
  else raiz.removeAttribute("data-contraste");
}

const estaLigado = () => raizDaPagina()?.getAttribute("data-contraste") === "mais";

const ouvintes = new Set<() => void>();

/** Liga ou desliga: guarda e vale na hora. */
export function escolherMaisContraste(ligado: boolean): void {
  gravarMaisContraste(ligado);
  const raiz = raizDaPagina();
  if (raiz) aplicarContraste(ligado, raiz);
  ouvintes.forEach((f) => f());
}

/** Antes da primeira tela, como o tema; e de novo quando outra janela muda a escolha. */
export function aplicarContrasteInicial(): void {
  const raiz = raizDaPagina();
  if (raiz) aplicarContraste(lerMaisContraste(), raiz);
}

export function useMaisContraste(): boolean {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    estaLigado,
  );
}

/** A pergunta ao navegador: há um tema de contraste do Windows ligado? */
export const CONSULTA_CONTRASTE_DO_WINDOWS = "(forced-colors: active)";

function windowsComContraste(): boolean {
  try {
    return typeof matchMedia === "function" && matchMedia(CONSULTA_CONTRASTE_DO_WINDOWS).matches;
  } catch {
    return false;
  }
}

export function useContrasteDoWindows(): boolean {
  return useSyncExternalStore((f) => {
    if (typeof matchMedia !== "function") return () => {};
    const consulta = matchMedia(CONSULTA_CONTRASTE_DO_WINDOWS);
    consulta.addEventListener("change", f);
    return () => consulta.removeEventListener("change", f);
  }, windowsComContraste);
}
