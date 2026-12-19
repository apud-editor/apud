// O Ctrl+S fora do trabalho (R8b, linha 50): na tela Trabalhos, na Biblioteca e em Modelos não há o que salvar (tudo se
// grava sozinho), e o atalho não pode abrir a janela "Salvar como" do navegador embutido. O trabalho e o Editor de
// modelo atendem o Ctrl+S antes (TelaDoTrabalho.tsx, EditorDeModelo.tsx); aqui só a janela do navegador fica de fora.

import { ehAtalhoDeSalvar } from "./atalhos";

/** Liga, uma vez para o programa todo, o Ctrl+S que não faz nada fora do trabalho. Devolve o que desliga. */
export function ligarOCtrlSDoPrograma(alvo: Window = window): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (ehAtalhoDeSalvar(ev)) ev.preventDefault();
  };
  alvo.addEventListener("keydown", aoApertar);
  return () => alvo.removeEventListener("keydown", aoApertar);
}
