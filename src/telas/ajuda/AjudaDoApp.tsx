// A ajuda do programa (R8f, linha 71): a janela "Atalhos do teclado" e a "Sobre o Apud", abertas pelo menu Ajuda do
// trabalho ou pelo F1, em todas as telas (o trabalho, Trabalhos, Biblioteca e Modelos). Um lugar só, perto da raiz
// (App.tsx), como os avisos: quem pede ajuda chama `pedirAjuda`, e o F1 é ouvido aqui.

import { useEffect, useState } from "react";
import { JanelaSobre } from "../Sobre";
import { ehAtalhoDosAtalhos } from "../atalhos";
import { JanelaDeAtalhos } from "./JanelaDeAtalhos";

export type PedidoDeAjuda = "atalhos" | "sobre";

const EVENTO = "apud:ajuda";

/** Abre a janela de ajuda pedida (o menu Ajuda). */
export function pedirAjuda(pedido: PedidoDeAjuda): void {
  window.dispatchEvent(new CustomEvent<PedidoDeAjuda>(EVENTO, { detail: pedido }));
}

/**
 * O F1 abre os atalhos de qualquer tela, menos com outra janela aberta na frente (ela tem o foco e as teclas dela). O F1
 * nunca abre a ajuda do navegador embutido.
 */
export function ligarOF1(abrir: () => void, alvo: Window = window): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (!ehAtalhoDosAtalhos(ev)) return;
    ev.preventDefault();
    if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
    abrir();
  };
  alvo.addEventListener("keydown", aoApertar);
  return () => alvo.removeEventListener("keydown", aoApertar);
}

export function AjudaDoApp() {
  const [aberta, setAberta] = useState<PedidoDeAjuda | null>(null);
  useEffect(() => {
    const aoPedir = (ev: Event) => setAberta((ev as CustomEvent<PedidoDeAjuda>).detail);
    window.addEventListener(EVENTO, aoPedir);
    const desligar = ligarOF1(() => setAberta("atalhos"));
    return () => {
      window.removeEventListener(EVENTO, aoPedir);
      desligar();
    };
  }, []);
  if (aberta === "atalhos") return <JanelaDeAtalhos aoFechar={() => setAberta(null)} />;
  if (aberta === "sobre") return <JanelaSobre aoFechar={() => setAberta(null)} />;
  return null;
}
