import { useEffect, useId, useRef, useState, type KeyboardEvent as EventoDeTecla } from "react";
import type { TipoDeReferencia } from "../documento/modelo";
import Icone from "../pecas/Icone";
import { GRUPOS_DE_TIPOS, NOME_DO_TIPO_NA_TELA } from "../referencias/formulario";
import { IconeDoTipo } from "./IconeDoTipo";

/**
 * O tipo da obra numa lista (R6j, prévia aprovada pelo Francisco; o mesmo jeito do "Tipo" do "Novo trabalho", R6g): um
 * campo com o ícone e o nome do tipo e a setinha; aberto, os 24 tipos por grupos, logo embaixo, com o escolhido marcado.
 * As setas andam pela lista, Enter escolhe, Esc fecha e devolve o foco ao campo. Antes (5f-4a), os seis mais usados em
 * botões redondos e "Mais tipos…".
 */
export function EscolhaDoTipo(p: {
  tipo: TipoDeReferencia;
  aoEscolher: (tipo: TipoDeReferencia) => void;
  /** O último tipo cadastrado (guardado neste computador): entrava nos botões do alto até a R6j; a lista mostra os 24. */
  ultimo?: TipoDeReferencia | null;
  /** Só para os testes: o menu já aberto. */
  abertoDeInicio?: boolean;
}) {
  const [aberto, setAberto] = useState(!!p.abertoDeInicio);
  const raiz = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const idDaLista = useId();

  // Fecha ao apertar Esc (o foco volta ao campo) ou ao clicar fora.
  useEffect(() => {
    if (!aberto) return;
    const tecla = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      setAberto(false);
      campo.current?.focus();
    };
    const fora = (ev: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(ev.target as Node)) setAberto(false);
    };
    document.addEventListener("keydown", tecla, true);
    document.addEventListener("mousedown", fora);
    return () => {
      document.removeEventListener("keydown", tecla, true);
      document.removeEventListener("mousedown", fora);
    };
  }, [aberto]);

  const itens = () => Array.from(lista.current?.querySelectorAll<HTMLButtonElement>(".tipo-item") ?? []);
  const abrir = () => {
    setAberto(true);
    // O foco vai para o tipo escolhido, como numa lista do sistema.
    setTimeout(() => (itens().find((b) => b.getAttribute("aria-pressed") === "true") ?? itens()[0])?.focus());
  };
  const escolher = (t: TipoDeReferencia) => {
    setAberto(false);
    p.aoEscolher(t);
    campo.current?.focus();
  };
  const andar = (ev: EventoDeTecla<HTMLDivElement>) => {
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp" && ev.key !== "Home" && ev.key !== "End") return;
    ev.preventDefault();
    const todos = itens();
    const agora = todos.indexOf(document.activeElement as HTMLButtonElement);
    const proximo = ev.key === "Home" ? 0 : ev.key === "End" ? todos.length - 1 : Math.min(todos.length - 1, Math.max(0, agora + (ev.key === "ArrowDown" ? 1 : -1)));
    todos[proximo]?.focus();
  };

  return (
    <div className="escolha-do-tipo" ref={raiz} role="group" aria-label="Tipo de obra">
      <span className="janela-rotulo">Tipo de obra</span>
      <button
        ref={campo}
        type="button"
        className="tipo-lista"
        aria-expanded={aberto}
        aria-controls={idDaLista}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={(ev) => {
          if (!aberto && ev.key === "ArrowDown") {
            ev.preventDefault();
            abrir();
          }
        }}
      >
        <IconeDoTipo tipo={p.tipo} />
        <span className="tipo-lista__nome">{NOME_DO_TIPO_NA_TELA[p.tipo]}</span>
        <Icone nome="abrir-lista" tamanho={18} />
      </button>
      {aberto && (
        <div className="menu-dos-tipos" id={idDaLista} ref={lista} onKeyDown={andar}>
          {GRUPOS_DE_TIPOS.map((g) => (
            <div key={g.nome} className="menu-dos-tipos-grupo">
              <h4>{g.nome}</h4>
              {g.tipos.map((t) => (
                <button key={t} type="button" className={`tipo-item ${t === p.tipo ? "sel" : ""}`} aria-pressed={t === p.tipo} onClick={() => escolher(t)}>
                  <IconeDoTipo tipo={t} />
                  {NOME_DO_TIPO_NA_TELA[t]}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
