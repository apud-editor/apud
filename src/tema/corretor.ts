// O corretor ortográfico (o sublinhado vermelho dos erros de ortografia), que a
// pessoa liga e desliga em Arquivo › Preferências (pedido do Francisco,
// 02/12/2026: "opção de ignorar sugestões do editor de texto").
//
// O corretor é o do Windows (o do navegador, na prévia): o Apud só diz se ele
// vale. A escolha fica só neste computador, como o tema, e vale para tudo o que
// a pessoa escreve (o texto, as notas e a Abertura): os campos herdam a escolha
// do documento inteiro (o atributo `spellcheck` no <html>), e os poucos que nunca
// corrigem (o DOI, a busca) continuam desligados por conta própria.

import { useSyncExternalStore } from "react";

export const CHAVE_DO_CORRETOR = "apud:corretor";

interface Armazem {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): Armazem | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Ligado, a não ser que a pessoa o tenha desligado. */
export function lerCorretor(armazem: Armazem | null = armazemPadrao()): boolean {
  try {
    return armazem?.getItem(CHAVE_DO_CORRETOR) !== "desligado";
  } catch {
    return true;
  }
}

export function gravarCorretor(ligado: boolean, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DO_CORRETOR, ligado ? "ligado" : "desligado");
  } catch {
    // O computador recusou: a escolha vale até fechar o programa.
  }
}

/** Diz ao documento inteiro se o corretor vale (os campos herdam). */
export function aplicarCorretor(ligado: boolean, raiz: { setAttribute(nome: string, valor: string): void } | null = typeof document === "undefined" ? null : document.documentElement): void {
  raiz?.setAttribute("spellcheck", ligado ? "true" : "false");
}

let ligadoAgora = lerCorretor();
let vezes = 1;
const ouvintes = new Set<() => void>();

/** Liga ou desliga, guarda e avisa as telas. */
export function escolherCorretor(ligado: boolean): void {
  if (ligado && !ligadoAgora) vezes++;
  ligadoAgora = ligado;
  gravarCorretor(ligado);
  aplicarCorretor(ligado);
  ouvintes.forEach((f) => f());
}

/** Em que vez o corretor foi ligado (0: está desligado). Religado, o texto precisa ser conferido de novo. */
export const vezEmQueOCorretorLigou = () => (ligadoAgora ? vezes : 0);

/** Na abertura do programa. */
export const aplicarCorretorInicial = () => aplicarCorretor(ligadoAgora);

export function useCorretor(): boolean {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => ligadoAgora,
  );
}
