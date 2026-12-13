// A janelinha de marcar um termo do índice remissivo (3n-4c-2), embaixo do trecho marcado, no jeito da janelinha da
// citação: clicar fora aplica, Esc descarta, "Tirar do índice" desmarca. Os três campos: como o termo entra no índice
// (a forma, "Freud, Sigmund"), o subcabeçalho e se é um assunto ou um nome.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { EstadoDaMarcaDoIndice } from "./edicao-do-termo";
import { ondeFica } from "./posicao";
import { MARGEM_DA_TELA, topoLivre, useSeguirAAncora } from "./seguir";
import { Teclas } from "./Teclas";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import type { DadosDoTermo } from "./termo-do-indice";

interface Props {
  estado: EstadoDaMarcaDoIndice;
  /** O trecho no texto: a janelinha anda com ele quando a tela rola. */
  ancora?: () => Element | null;
  aoAplicar: (d: DadosDoTermo) => void;
  aoTirar: () => void;
  /** Fecha sem mudar nada. */
  aoFechar: () => void;
}

export default function JanelinhaDoTermo({ estado, ancora, aoAplicar, aoTirar, aoFechar }: Props) {
  const trecho = estado.trecho!;
  const caixa = useRef<HTMLDivElement>(null);
  const [dados, setDados] = useState<DadosDoTermo>(trecho.dados);
  const mudou = dados.forma.trim() !== trecho.dados.forma.trim() || dados.sub.trim() !== trecho.dados.sub.trim() || dados.tipo !== trecho.dados.tipo;
  // Mais recente de tudo, para o clique fora (que é ouvido de fora do React).
  const ultimo = useRef({ dados, mudou });
  ultimo.current = { dados, mudou };
  // Clicar fora grava só o que a pessoa mudou; marcar uma palavra sem mexer nos campos (o termo é o próprio texto) pede o OK.
  const aplicarOuFechar = () => {
    const { dados: d, mudou: m } = ultimo.current;
    if (m) aoAplicar(d);
    else aoFechar();
  };

  useUmaJanelinhaPorVez(aplicarOuFechar);
  const posicao = useSeguirAAncora(estado.posicao, ancora, caixa, aplicarOuFechar);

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

  // A forma já vem pronta para escrever.
  useEffect(() => {
    document.getElementById("jt-forma")?.focus();
  }, []);

  useEffect(() => {
    const aoApertar = (ev: MouseEvent) => {
      if (!caixa.current || caixa.current.contains(ev.target as Node)) return;
      aplicarOuFechar();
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
    } else if (ev.key === "Enter" && (ev.target as HTMLElement).tagName === "INPUT") {
      ev.preventDefault();
      aoAplicar(dados);
    }
  };

  return (
    <div ref={caixa} className="janelinha-termo" role="dialog" aria-label="Marcar no índice" onKeyDown={aoApertarNaCaixa} style={posicao ? undefined : { visibility: "hidden" }}>
      <p className="jt-termo">
        <span className="jt-rotulo">Termo</span> “{trecho.texto}”
      </p>
      <label className="jt-campo" htmlFor="jt-forma">
        Como entra no índice
        <input id="jt-forma" value={dados.forma} placeholder={trecho.texto} onChange={(ev) => setDados({ ...dados, forma: ev.target.value })} />
      </label>
      <label className="jt-campo" htmlFor="jt-sub">
        Subcabeçalho
        <input id="jt-sub" value={dados.sub} placeholder="Opcional" onChange={(ev) => setDados({ ...dados, sub: ev.target.value })} />
      </label>
      <div className="janelinha-seg" role="group" aria-label="Lista do índice">
        {(
          [
            ["assunto", "Assunto"],
            ["nome", "Nome"],
          ] as const
        ).map(([valor, rotulo]) => (
          <button key={valor} type="button" className={dados.tipo === valor ? "on" : ""} aria-pressed={dados.tipo === valor} onClick={() => setDados({ ...dados, tipo: valor })}>
            {rotulo}
          </button>
        ))}
      </div>
      <div className="jc-acoes">
        {trecho.jaMarcado && (
          <button type="button" className="mini" onClick={aoTirar}>
            Tirar do índice
          </button>
        )}
        <span style={{ flex: 1 }} />
        <button type="button" className="btn primario" onClick={() => aoAplicar(dados)}>
          OK
        </button>
      </div>
      <Teclas className="jc-rodape" dicas={[["Enter", "confirma"], ["Esc", "fecha sem mudar"]]} />
    </div>
  );
}
