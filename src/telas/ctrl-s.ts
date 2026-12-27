// O Ctrl+S do trabalho (R8b, linha 50). Nas outras telas não há o que salvar (tudo se grava sozinho), e a janela "Salvar como" do
// navegador embutido não abre: quem a segura é janela/teclas-do-navegador.ts. O Editor de modelo tem o dele (EditorDeModelo.tsx).

import { useEffect, useRef } from "react";
import { ehAtalhoDeSalvar } from "./atalhos";

/**
 * O Ctrl+S do trabalho: salva na hora (`salvar`) e não deixa a janela do navegador abrir. Segurar a tecla salva uma vez
 * só. Vale também com uma janela aberta na frente: salvar não mexe em nada da tela.
 */
export function useCtrlSDoTrabalho(ligado: boolean, salvar: () => void): void {
  const agora = useRef(salvar);
  agora.current = salvar;
  useEffect(() => {
    if (!ligado) return;
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDeSalvar(ev)) return;
      ev.preventDefault();
      if (!ev.repeat) agora.current();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [ligado]);
}
