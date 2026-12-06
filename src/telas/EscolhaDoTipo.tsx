import { useEffect, useId, useRef, useState } from "react";
import { Icone } from "../editor/icones";
import type { TipoDeReferencia } from "../documento/modelo";
import { GRUPOS_DE_TIPOS, NOME_DO_TIPO_NA_TELA, TIPOS_EM_BOTOES } from "../referencias/formulario";
import { IconeDoTipo } from "./IconeDoTipo";

/**
 * Os botões do alto do formulário (5f-4a, escolha do Francisco): os seis tipos mais usados em botões, o último
 * tipo cadastrado junto deles, e "Mais tipos…" que abre os 24 por grupos. O jeito do "Novo item" do Zotero:
 * o que se usa por último no alto, tudo num menu.
 */
export function EscolhaDoTipo(p: {
  tipo: TipoDeReferencia;
  aoEscolher: (tipo: TipoDeReferencia) => void;
  /** O último tipo cadastrado (guardado neste computador): entra nos botões se não estiver entre os seis. */
  ultimo?: TipoDeReferencia | null;
  /** Só para os testes: o menu já aberto. */
  abertoDeInicio?: boolean;
}) {
  const [aberto, setAberto] = useState(!!p.abertoDeInicio);
  const raiz = useRef<HTMLDivElement>(null);
  const botaoDoMenu = useRef<HTMLButtonElement>(null);
  const idDoMenu = useId();

  // Fecha ao apertar Esc (o foco volta ao botão) ou ao clicar fora.
  useEffect(() => {
    if (!aberto) return;
    const tecla = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      setAberto(false);
      botaoDoMenu.current?.focus();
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

  const botoes: TipoDeReferencia[] = [...TIPOS_EM_BOTOES];
  // O tipo escolhido e o último usado, quando não estão entre os seis, entram no fim dos botões.
  for (const extra of [p.ultimo, p.tipo]) if (extra && !botoes.includes(extra)) botoes.push(extra);
  const escolher = (t: TipoDeReferencia) => {
    setAberto(false);
    p.aoEscolher(t);
  };

  return (
    <div className="escolha-do-tipo" ref={raiz} role="group" aria-label="Tipo de fonte">
      <span className="janela-rotulo">Tipo de fonte</span>
      <div className="tipos-em-botoes">
        {botoes.map((t) => (
          <button key={t} type="button" className={`tipo-botao ${t === p.tipo ? "sel" : ""}`} aria-pressed={t === p.tipo} onClick={() => escolher(t)}>
            <IconeDoTipo tipo={t} />
            {NOME_DO_TIPO_NA_TELA[t]}
          </button>
        ))}
        <button
          ref={botaoDoMenu}
          type="button"
          className="tipo-botao mais"
          aria-expanded={aberto}
          aria-controls={idDoMenu}
          onClick={() => setAberto((a) => !a)}
        >
          <Icone nome={aberto ? "cima" : "mais"} tamanho={15} />
          Mais tipos…
        </button>
      </div>
      {aberto && (
        <div className="menu-dos-tipos" id={idDoMenu}>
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
