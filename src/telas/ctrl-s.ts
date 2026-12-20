// O Ctrl+S fora do trabalho (R8b, linha 50): na tela Trabalhos, na Biblioteca e em Modelos não há o que salvar (tudo se
// grava sozinho), e o atalho não pode abrir a janela "Salvar como" do navegador embutido. O trabalho e o Editor de
// modelo atendem o Ctrl+S antes (TelaDoTrabalho.tsx, EditorDeModelo.tsx); aqui só a janela do navegador fica de fora.

import { useEffect, useRef } from "react";
import { ATALHO_DE_NOVO_TRABALHO, ehAtalhoDeSalvar } from "./atalhos";

/** Liga, uma vez para o programa todo, o Ctrl+S que não faz nada fora do trabalho. Devolve o que desliga. */
export function ligarOCtrlSDoPrograma(alvo: Window = window): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (ehAtalhoDeSalvar(ev)) ev.preventDefault();
  };
  alvo.addEventListener("keydown", aoApertar);
  return () => alvo.removeEventListener("keydown", aoApertar);
}

/**
 * O Ctrl+N (e o Ctrl+Shift+N) nunca abre outra janela do navegador embutido (R8f, linha 72), em nenhuma tela. Quem
 * atende o Ctrl+N (a tela Trabalhos e o trabalho aberto: "Novo trabalho…") ouve à parte; aqui só a janela fica de fora.
 */
export function ligarOCtrlNDoPrograma(alvo: Window = window): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.code === ATALHO_DE_NOVO_TRABALHO.codigo) ev.preventDefault();
  };
  alvo.addEventListener("keydown", aoApertar);
  return () => alvo.removeEventListener("keydown", aoApertar);
}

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
