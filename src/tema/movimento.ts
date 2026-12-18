// O movimento do programa: o Apud anima as gavetas, o modo foco, a abelha e as janelinhas, ou só troca de uma tela para a outra.
//
// QUEM DECIDE é a preferência "Reduzir o movimento" (Preferências › Aparência). Na primeira vez, ela começa como o Windows
// está (ligada se o Windows pede menos movimento). Depois que a pessoa mexe no interruptor, vale a escolha dela, guardada
// só neste computador (como o tema), e o Apud deixa de olhar o Windows. Enquanto ela não mexer, uma mudança no Windows
// com o Apud aberto vale na hora.
//
// UM LUGAR SÓ (R6h-2). Este arquivo é o único que pergunta ao navegador pelo `prefers-reduced-motion`. O resto do código
// chama `semMovimento()` (e `comportamentoDaRolagem()` para rolar), e o estilo lê o atributo `data-movimento="reduzido"`
// do <html>: `:where(html[data-movimento="reduzido"]) .regra` para o que só vale sem movimento, e
// `:where(html:not([data-movimento="reduzido"])) .regra` para o que só anima com movimento. O `:where()` não pesa nada,
// então a regra tem o mesmo peso que teria sem ele. O teste de `movimento.test.ts` barra quem perguntar por outro caminho.

import { useSyncExternalStore } from "react";

export const CHAVE_DO_MOVIMENTO = "apud:movimento";

/** "reduzido": sem animação. "normal": com animação. Sem escolha guardada, vale o que o Windows pede. */
export type EscolhaDeMovimento = "reduzido" | "normal";

/** A pergunta ao navegador: o Windows pede menos movimento? (A única vez que o programa pergunta.) */
const CONSULTA_MENOS_MOVIMENTO = "(prefers-reduced-motion: reduce)";

export interface ArmazemDoMovimento {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): ArmazemDoMovimento | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** A escolha guardada da pessoa, ou null se ela nunca mexeu no interruptor. */
export function lerEscolhaDeMovimento(armazem: ArmazemDoMovimento | null = armazemPadrao()): EscolhaDeMovimento | null {
  try {
    const guardado = armazem?.getItem(CHAVE_DO_MOVIMENTO);
    return guardado === "reduzido" || guardado === "normal" ? guardado : null;
  } catch {
    return null;
  }
}

/** Guarda a escolha. Devolve false se o computador recusou (a escolha vale até fechar o programa). */
export function gravarEscolhaDeMovimento(escolha: EscolhaDeMovimento, armazem: ArmazemDoMovimento | null = armazemPadrao()): boolean {
  try {
    if (!armazem) return false;
    armazem.setItem(CHAVE_DO_MOVIMENTO, escolha);
    return true;
  } catch {
    return false;
  }
}

/** O Windows pede menos movimento? */
export function windowsPedeMenosMovimento(): boolean {
  try {
    return typeof matchMedia === "function" && matchMedia(CONSULTA_MENOS_MOVIMENTO).matches;
  } catch {
    return false;
  }
}

/** Há menos movimento? A escolha da pessoa ganha do Windows, nos dois sentidos. */
export function movimentoReduzido(escolha: EscolhaDeMovimento | null, windowsPede: boolean): boolean {
  return escolha === null ? windowsPede : escolha === "reduzido";
}

type Raiz = { setAttribute(nome: string, valor: string): void };

/** Põe o movimento na página: o estilo lê o atributo `data-movimento`. */
export function aplicarMovimento(reduzido: boolean, raiz: Raiz): void {
  raiz.setAttribute("data-movimento", reduzido ? "reduzido" : "normal");
}

const raizDaPagina = () => (typeof document === "undefined" ? null : document.documentElement);

/** O movimento está reduzido agora? É a pergunta que todo o código faz: lê o atributo da página, que é onde o estilo também lê. */
export function semMovimento(): boolean {
  return raizDaPagina()?.getAttribute("data-movimento") === "reduzido";
}

/** O `behavior` das rolagens (`scrollTo`, `scrollIntoView`): suave, ou direto para quem pediu menos movimento. */
export function comportamentoDaRolagem(): ScrollBehavior {
  return semMovimento() ? "auto" : "smooth";
}

const ouvintes = new Set<() => void>();
/** A escolha de agora, para o caso de o computador recusar guardá-la: ela vale até fechar o programa. */
let escolhaDaSessao: EscolhaDeMovimento | null = null;
const avisar = () => ouvintes.forEach((f) => f());

/** Liga ou desliga o movimento reduzido: guarda a escolha, vale na hora em todas as telas e deixa de olhar o Windows. */
export function escolherMovimento(reduzido: boolean): void {
  escolhaDaSessao = reduzido ? "reduzido" : "normal";
  gravarEscolhaDeMovimento(escolhaDaSessao);
  const raiz = raizDaPagina();
  if (raiz) aplicarMovimento(reduzido, raiz);
  avisar();
}

let ouvindoOWindows = false;

/** Antes da primeira tela (como o tema): o atributo já está na página quando nada ainda foi desenhado. Depois, enquanto a
 * pessoa não escolher, uma mudança no Windows vale na hora. */
export function aplicarMovimentoInicial(): void {
  const raiz = raizDaPagina();
  if (!raiz) return;
  aplicarMovimento(movimentoReduzido(lerEscolhaDeMovimento(), windowsPedeMenosMovimento()), raiz);
  if (ouvindoOWindows || typeof matchMedia !== "function") return;
  try {
    matchMedia(CONSULTA_MENOS_MOVIMENTO).addEventListener("change", () => {
      if ((lerEscolhaDeMovimento() ?? escolhaDaSessao) !== null) return;
      aplicarMovimento(windowsPedeMenosMovimento(), raiz);
      avisar();
    });
    ouvindoOWindows = true;
  } catch {
    // Sem como ouvir: vale o que o Windows pedia ao abrir.
  }
}

/** O interruptor "Reduzir o movimento" e quem mais precisa saber: muda quando a escolha ou o Windows mudam. */
export function useMovimentoReduzido(): boolean {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    semMovimento,
  );
}
