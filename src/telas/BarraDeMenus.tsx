// Os menus do cabeçalho (R6a; M-18): Arquivo, Editar, Exibir, Inserir, Modelo e Referências, cada um com a peça `Menu`.
// É uma parada só do Tab (reforma-decisoes-ux.md, seção 3.1); ← e → andam entre os menus, ↓, Enter e Espaço abrem; com
// um menu aberto, ← e → abrem o vizinho e o mouse por cima de outro nome o abre. Esc fecha e devolve o foco ao nome.

import { useRef, useState, type KeyboardEvent } from "react";
import { Menu as MenuDaPeca } from "../pecas/Menu";
import { itensNaPeca, menuVizinho, type Menu } from "./menus";

interface Props {
  menus: Menu[];
}

export default function BarraDeMenus({ menus }: Props) {
  const [aberto, setAberto] = useState<number | null>(null);
  /** O nome que está no Tab (o último usado). */
  const [naBarra, setNaBarra] = useState(0);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  /** O nome do menu aberto: de onde o cartão abre e para onde o foco volta. */
  const ancora = useRef<HTMLButtonElement | null>(null);
  ancora.current = aberto === null ? null : (botoes.current[aberto] ?? null);

  const abrir = (i: number) => {
    setNaBarra(i);
    setAberto(i);
  };

  const aoApertarNaBarra = (ev: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
      ev.preventDefault();
      const j = menuVizinho(menus.length, i, ev.key === "ArrowRight" ? 1 : -1);
      setNaBarra(j);
      botoes.current[j]?.focus();
    } else if (ev.key === "Home" || ev.key === "End") {
      ev.preventDefault();
      const j = ev.key === "Home" ? 0 : menus.length - 1;
      setNaBarra(j);
      botoes.current[j]?.focus();
    } else if (ev.key === "ArrowDown" || ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      abrir(i);
    }
  };

  // Com o menu aberto, ← e → (que o Menu não usa) passam para o vizinho. O evento sobe do cartão até aqui pela árvore.
  const aoApertarNoMenu = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (aberto === null || (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft")) return;
    if ((ev.target as HTMLElement).tagName === "INPUT") return;
    ev.preventDefault();
    abrir(menuVizinho(menus.length, aberto, ev.key === "ArrowRight" ? 1 : -1));
  };

  return (
    <div className="md-menus" role="menubar" aria-label="Menus do trabalho" onKeyDown={aoApertarNoMenu}>
      {menus.map((m, i) => (
        <button
          key={m.id}
          type="button"
          ref={(e) => {
            botoes.current[i] = e;
          }}
          id={`mn-${m.id}`}
          role="menuitem"
          className="md-menus__nome"
          data-aceso={aberto === i ? "" : undefined}
          aria-haspopup="menu"
          aria-expanded={aberto === i}
          tabIndex={naBarra === i ? 0 : -1}
          onClick={() => (aberto === i ? setAberto(null) : abrir(i))}
          onMouseEnter={() => aberto !== null && aberto !== i && abrir(i)}
          onKeyDown={(ev) => aoApertarNaBarra(ev, i)}
        >
          {m.rotulo}
        </button>
      ))}
      {aberto !== null && menus[aberto] ? (
        <MenuDaPeca
          key={menus[aberto].id}
          rotulo={menus[aberto].rotulo}
          itens={itensNaPeca(menus[aberto].itens)}
          busca={menus[aberto].busca}
          ancora={ancora}
          devolverFoco={ancora}
          aoFechar={() => setAberto(null)}
        />
      ) : null}
    </div>
  );
}
