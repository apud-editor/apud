// Um lugar só para as regras que valem entre as peças que flutuam (R5e-2):
// 1. "Uma peça leve por vez": abrir um menu, uma janelinha, uma dica ou o "?" fecha a anterior. Abrir uma janela também a
//    fecha (R9a, W7), salvo a janela aberta de dentro da própria peça (ela sabe disso por `DentroDeUmaPecaLeve`).
// 2. "O Esc fecha só a peça da frente": quem está aberto se registra, e o Esc de fora (foco no corpo da página, por
//    exemplo) vai só para o último que abriu. Quando o foco está dentro de uma peça, ela mesma trata o Esc e o
//    esconde das outras (stopPropagation), como o campo com lista faz.

import { createContext } from "react";

type Leve = { fechar: () => void };

/** Verdadeiro no que a janelinha desenha dentro dela: uma janela aberta ali (a confirmação de um "Remover…") não a fecha. */
export const DentroDeUmaPecaLeve = createContext(false);

let leveAberta: Leve | null = null;

/** A peça leve (menu, janelinha, dica, "?") se registra ao abrir. Fecha a que estava aberta antes. Devolve a função que
 * a peça chama ao fechar (e ao ser desmontada). */
export function abrirPecaLeve(fechar: () => void): () => void {
  const esta: Leve = { fechar };
  const anterior = leveAberta;
  leveAberta = esta;
  if (anterior && anterior.fechar !== fechar) anterior.fechar();
  return () => {
    if (leveAberta === esta) leveAberta = null;
  };
}

/** Fecha a peça leve aberta, se há uma (W7: uma janela abriu na frente dela). */
export function fecharAPecaLeve() {
  const aberta = leveAberta;
  leveAberta = null;
  aberta?.fechar();
}

/** Só para os testes: quem é a peça leve aberta agora. */
export function haPecaLeveAberta(): boolean {
  return leveAberta !== null;
}

// O Esc: uma pilha. A peça da frente é a última que se registrou.
const pilhaDeEsc: { fechar: () => void }[] = [];
let ouvindo = false;

function aoApertarEsc(ev: KeyboardEvent) {
  if (ev.key !== "Escape" || ev.defaultPrevented) return;
  const frente = pilhaDeEsc[pilhaDeEsc.length - 1];
  if (!frente) return;
  ev.preventDefault();
  frente.fechar();
}

/** A peça aberta se põe na pilha do Esc. Devolve a função que a tira (ao fechar e ao desmontar). */
export function registrarEsc(fechar: () => void): () => void {
  const entrada = { fechar };
  pilhaDeEsc.push(entrada);
  if (!ouvindo) {
    document.addEventListener("keydown", aoApertarEsc);
    ouvindo = true;
  }
  return () => {
    const i = pilhaDeEsc.indexOf(entrada);
    if (i >= 0) pilhaDeEsc.splice(i, 1);
    if (!pilhaDeEsc.length && ouvindo) {
      document.removeEventListener("keydown", aoApertarEsc);
      ouvindo = false;
    }
  };
}
