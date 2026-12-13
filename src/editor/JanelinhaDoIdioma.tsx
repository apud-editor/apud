// A janelinha do idioma de um trecho (3n-4d), embaixo do trecho, no jeito da janelinha do termo do índice: escolher um
// dos seis idiomas marca o trecho na hora; "Tirar a marca" desmarca; Esc ou um clique fora fecham sem mudar nada.

import { useEffect, useLayoutEffect, useRef } from "react";
import { IDIOMAS_DO_APUD } from "../modelos/palavras-dos-idiomas";
import type { EstadoDaMarcaDoIndice } from "./edicao-do-termo";
import type { TrechoDoIdioma } from "./idioma-na-tela";
import { ondeFica } from "./posicao";
import { MARGEM_DA_TELA, topoLivre, useSeguirAAncora } from "./seguir";
import { Teclas } from "./Teclas";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";

interface Props {
  estado: EstadoDaMarcaDoIndice<TrechoDoIdioma>;
  /** O trecho no texto: a janelinha anda com ele quando a tela rola. */
  ancora?: () => Element | null;
  aoEscolher: (codigo: string) => void;
  aoTirar: () => void;
  /** Fecha sem mudar nada. */
  aoFechar: () => void;
}

export default function JanelinhaDoIdioma({ estado, ancora, aoEscolher, aoTirar, aoFechar }: Props) {
  const trecho = estado.trecho!;
  const caixa = useRef<HTMLDivElement>(null);
  useUmaJanelinhaPorVez(aoFechar);
  const posicao = useSeguirAAncora(estado.posicao, ancora, caixa, aoFechar);

  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || !posicao) return;
    const TOPO_LIVRE = topoLivre();
    el.style.maxHeight = "";
    const r = el.getBoundingClientRect();
    const { x } = ondeFica(posicao, r.width, r.height, window.innerWidth, window.innerHeight);
    const embaixo = window.innerHeight - posicao.y - MARGEM_DA_TELA;
    const emCima = posicao.acima - TOPO_LIVRE;
    let y = posicao.y;
    if (r.height > embaixo) {
      if (r.height <= emCima) y = posicao.acima - r.height;
      else if (embaixo >= emCima) el.style.maxHeight = `${Math.max(embaixo, 160)}px`;
      else {
        y = TOPO_LIVRE;
        el.style.maxHeight = `${Math.max(emCima, 160)}px`;
      }
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }, [posicao]);

  // O foco começa no idioma que o trecho já tem; sem marca, no primeiro da lista.
  useEffect(() => {
    const botoes = caixa.current?.querySelectorAll<HTMLButtonElement>(".ji-idioma");
    (botoes && (botoes[Math.max(0, IDIOMAS_DO_APUD.findIndex((i) => i.codigo === trecho.idioma))] ?? botoes[0]))?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const aoApertar = (ev: MouseEvent) => {
      if (!caixa.current || caixa.current.contains(ev.target as Node)) return;
      aoFechar();
    };
    document.addEventListener("mousedown", aoApertar);
    return () => document.removeEventListener("mousedown", aoApertar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoApertarNaCaixa = (ev: React.KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      aoFechar();
      return;
    }
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    const botoes = Array.from(caixa.current?.querySelectorAll<HTMLButtonElement>(".ji-idioma") ?? []);
    const i = botoes.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    ev.preventDefault();
    botoes[(i + (ev.key === "ArrowDown" ? 1 : botoes.length - 1)) % botoes.length].focus();
  };

  return (
    <div ref={caixa} className="janelinha-termo janelinha-idioma" role="dialog" aria-label="Idioma do trecho" onKeyDown={aoApertarNaCaixa} style={posicao ? undefined : { visibility: "hidden" }}>
      <p className="jt-termo">
        <span className="jt-rotulo">Trecho</span> “{trecho.texto.length > 60 ? `${trecho.texto.slice(0, 60)}…` : trecho.texto}”
      </p>
      <div className="janelinha-seg janelinha-grade ji-lista" role="radiogroup" aria-label="Idioma do trecho">
        {IDIOMAS_DO_APUD.map((i) => (
          <button key={i.codigo} type="button" role="radio" aria-checked={trecho.idioma === i.codigo} className={`ji-idioma${trecho.idioma === i.codigo ? " on" : ""}`} onClick={() => aoEscolher(i.codigo)}>
            {i.nome}
          </button>
        ))}
      </div>
      {trecho.idioma && (
        <div className="jc-acoes">
          <button type="button" className="mini" onClick={aoTirar}>
            Tirar a marca
          </button>
        </div>
      )}
      <Teclas className="jc-rodape" dicas={[["↑ ↓", "escolhe"], ["Enter", "marca"], ["Esc", "fecha"]]} />
    </div>
  );
}
