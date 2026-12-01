import { useEffect, useRef, type ReactNode } from "react";
import { prenderTab } from "../editor/foco";

interface Props {
  /** O id do título (para o leitor de tela). */
  idDoTitulo: string;
  titulo: ReactNode;
  /** Esc, clicar fora ou o botão de cancelar. */
  aoFechar: () => void;
  /** Classe a mais na caixa (a largura de cada janela). */
  classe?: string;
  /** Onde o foco começa: o seletor de um elemento dentro da janela (o campo do nome, o botão principal). */
  focoInicial?: string;
  children: ReactNode;
}

/**
 * Uma janela por cima da tela, como as do Apud ("Sobre", a troca de norma):
 * o foco começa dentro, o Tab não sai dela, Esc e clicar fora fecham.
 */
export default function Janela({ idDoTitulo, titulo, aoFechar, classe, focoInicial = "button.primario", children }: Props) {
  const janela = useRef<HTMLDivElement>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;

  useEffect(() => {
    const el = janela.current?.querySelector<HTMLElement>(focoInicial);
    el?.focus();
    if (el instanceof HTMLInputElement) el.select();
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        fechar.current();
      }
      if (ev.key === "Tab" && !ev.altKey && !ev.ctrlKey && !ev.metaKey && janela.current && prenderTab(janela.current, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    document.addEventListener("keydown", aoApertar, true);
    return () => document.removeEventListener("keydown", aoApertar, true);
  }, [focoInicial]);

  return (
    <div className="janela-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div ref={janela} className={`janela-citacao ${classe ?? ""}`} role="dialog" aria-modal="true" aria-labelledby={idDoTitulo}>
        <h2 id={idDoTitulo}>{titulo}</h2>
        {children}
      </div>
    </div>
  );
}
