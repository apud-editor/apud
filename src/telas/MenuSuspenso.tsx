import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { abreParaCima, primeiroItem, proximoItem, ultimoItem, type ItemDeMenu } from "./menus";

interface Props {
  /** O que o botão mostra (o nome do modelo, os três pontos). */
  rotulo: ReactNode;
  /** O nome do botão para o leitor de tela, quando o rótulo é só um ícone. */
  rotuloAcessivel?: string;
  classeDoBotao?: string;
  /** Para que lado a lista abre: alinhada à esquerda ou à direita do botão. */
  lado?: "esquerda" | "direita";
  titulo?: string;
  /** Os itens, montados na hora de abrir (a lista pode mudar). */
  itens: () => ItemDeMenu[];
}

/**
 * Um menu que abre de um botão (4b-1: os três pontos dos cartões da galeria e
 * o seletor de modelo do cabeçalho), com o desenho e o teclado dos menus do
 * cabeçalho: Enter, Espaço ou Seta para baixo abrem; as Setas andam; Esc fecha
 * e devolve o foco ao botão; clicar fora fecha.
 */
export default function MenuSuspenso({ rotulo, rotuloAcessivel, classeDoBotao = "btn", lado = "esquerda", titulo, itens }: Props) {
  const [lista, setLista] = useState<ItemDeMenu[] | null>(null);
  const [item, setItem] = useState(-1);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const caixa = useRef<HTMLDivElement>(null);
  const [cima, setCima] = useState(false);

  // Perto do pé da área que rola (ou da janela), a lista abre para cima em vez de ficar cortada (R0d-4).
  useLayoutEffect(() => {
    if (!lista) {
      setCima(false);
      return;
    }
    const aberta = caixa.current;
    const b = botao.current;
    if (!aberta || !b) return;
    let topo = 0;
    let pe = window.innerHeight;
    for (let a = raiz.current?.parentElement ?? null; a; a = a.parentElement) {
      const o = getComputedStyle(a).overflowY;
      if (o === "visible") continue;
      const r = a.getBoundingClientRect();
      topo = Math.max(topo, r.top);
      pe = Math.min(pe, r.bottom);
    }
    setCima(abreParaCima(b.getBoundingClientRect(), aberta.getBoundingClientRect().height, { topo, pe }));
  }, [lista]);

  useEffect(() => {
    if (lista && item >= 0) botoes.current[item]?.focus();
  }, [lista, item]);

  useEffect(() => {
    if (!lista) return;
    const fora = (ev: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(ev.target as Node)) setLista(null);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [lista]);

  const abrir = (foco: "primeiro" | "ultimo" | "nenhum") => {
    const l = itens();
    setLista(l);
    setItem(foco === "primeiro" ? primeiroItem(l) : foco === "ultimo" ? ultimoItem(l) : -1);
  };
  const fechar = (devolver: boolean) => {
    setLista(null);
    setItem(-1);
    if (devolver) botao.current?.focus();
  };

  const aoApertar = (ev: React.KeyboardEvent) => {
    if (!lista) {
      if (ev.key === "ArrowDown" || ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        abrir("primeiro");
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        abrir("ultimo");
      }
      return;
    }
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      setItem(proximoItem(lista, item, ev.key === "ArrowDown" ? 1 : -1));
    } else if (ev.key === "Home") {
      ev.preventDefault();
      setItem(primeiroItem(lista));
    } else if (ev.key === "End") {
      ev.preventDefault();
      setItem(ultimoItem(lista));
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      fechar(true);
    } else if (ev.key === "Tab") {
      fechar(false);
    }
  };

  const escolher = (it: ItemDeMenu) => {
    if (it.tipo !== "acao" && it.tipo !== "opcao") return;
    if (it.tipo === "acao" && it.desativado) return;
    fechar(false);
    it.aoEscolher();
  };

  return (
    <div className="mn-menu ms-menu" ref={raiz} onKeyDown={aoApertar}>
      <button
        type="button"
        ref={botao}
        className={`${classeDoBotao} ${lista ? "on" : ""}`}
        aria-haspopup="menu"
        aria-expanded={!!lista}
        aria-label={rotuloAcessivel}
        data-dica={titulo}
        onClick={(e) => {
          // O clique dentro de um cartão não abre o cartão.
          e.stopPropagation();
          if (lista) fechar(false);
          else abrir("nenhum");
        }}
      >
        {rotulo}
      </button>
      {lista && (
        <div ref={caixa} className={`mn-lista ${lado === "direita" ? "ms-direita" : ""} ${cima ? "ms-cima" : ""}`} role="menu" aria-label={rotuloAcessivel}>
          {lista.map((it, k) => {
            if (it.tipo === "separador") return <div key={it.id} className="mn-separador" role="separator" />;
            if (it.tipo === "titulo")
              return (
                <div key={it.id} className="mn-titulo" role="presentation">
                  {it.rotulo}
                </div>
              );
            const desativado = it.tipo === "acao" && it.desativado;
            return (
              <button
                key={it.id}
                type="button"
                ref={(e) => {
                  botoes.current[k] = e;
                }}
                role={it.tipo === "opcao" ? (it.chave ? "menuitemcheckbox" : "menuitemradio") : "menuitem"}
                aria-checked={it.tipo === "opcao" ? it.marcado : undefined}
                aria-disabled={desativado || undefined}
                className={`mn-item ${desativado ? "off" : ""} ${it.tipo === "acao" && it.perigo ? "perigo" : ""}`}
                data-dica={it.dica}
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  escolher(it);
                }}
                onMouseEnter={() => !desativado && setItem(k)}
              >
                <span className="mn-marca" aria-hidden="true" />
                <span className="mn-rotulo">{it.rotulo}</span>
                {it.tipo === "acao" && it.atalho && <span className="mn-atalho">{it.atalho}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
