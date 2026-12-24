// Os menus do cabeçalho (R6a; M-18): Arquivo, Editar, Exibir, Inserir, Modelo e Referências, cada um com a peça `Menu`.
// É uma parada só do Tab (reforma-decisoes-ux.md, seção 3.1); ← e → andam entre os menus, ↓, Enter e Espaço abrem; com
// um menu aberto, ← e → abrem o vizinho e o mouse por cima de outro nome o abre. Esc fecha e devolve o foco ao nome.
// Escolher um item devolve o foco ao lugar de onde a pessoa veio (R8a, linha 10): o texto, com o cursor onde estava, ou o
// controle de fora do texto em que ela estava. Sem isso, a próxima letra não entra no texto.

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Menu as MenuDaPeca } from "../pecas/Menu";
import { itensNaPeca, menuVizinho, type ItemDeMenu, type Menu } from "./menus";

interface Props {
  menus: Menu[];
  /** Põe o cursor no texto, onde estava (o Editor sabe: `comandos.devolverOCursor`). */
  devolverOCursor?: () => void;
}

/** O que a barra e o cartão do menu são: o foco que passa por eles não conta como "de onde a pessoa veio". */
const DENTRO_DOS_MENUS = ".md-menus, .ap-menu";

export default function BarraDeMenus({ menus, devolverOCursor }: Props) {
  const [aberto, setAberto] = useState<number | null>(null);
  /** O nome que está no Tab (o último usado). */
  const [naBarra, setNaBarra] = useState(0);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  /** O nome do menu aberto: de onde o cartão abre e para onde o foco volta. */
  const ancora = useRef<HTMLButtonElement | null>(null);
  ancora.current = aberto === null ? null : (botoes.current[aberto] ?? null);

  /** O último lugar com foco fora dos menus: para ele o foco volta depois de um item. */
  const foraDosMenus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const aoFocar = (ev: FocusEvent) => {
      const alvo = ev.target;
      if (alvo instanceof HTMLElement && alvo !== document.body && !alvo.closest(DENTRO_DOS_MENUS)) foraDosMenus.current = alvo;
    };
    document.addEventListener("focusin", aoFocar);
    return () => document.removeEventListener("focusin", aoFocar);
  }, []);
  const voltarAoLugar = () => {
    const antes = foraDosMenus.current;
    // O texto (ou nenhum lugar conhecido): o cursor volta onde estava. Outro controle: o foco volta a ele.
    if (antes && document.contains(antes) && !antes.closest(".ProseMirror")) antes.focus({ preventScroll: true });
    else devolverOCursor?.();
  };
  /** Cada item, ao ser escolhido, primeiro devolve o foco ao lugar e depois age: o que abre uma janela a vê fechar e voltar para lá. */
  const comVolta = (itens: ItemDeMenu[]): ItemDeMenu[] =>
    itens.map((it) => {
      if (it.tipo !== "acao" && it.tipo !== "opcao") return it;
      const aoEscolher = it.aoEscolher;
      return { ...it, aoEscolher: () => (voltarAoLugar(), aoEscolher()) };
    });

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
    // Na busca de "Inserir", com algo escrito, as setas andam no texto; vazia, passam ao vizinho como nos outros menus (R18a).
    if (ev.target instanceof HTMLInputElement && ev.target.value) return;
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
          itens={itensNaPeca(comVolta(menus[aberto].itens))}
          busca={menus[aberto].busca}
          alturaMaxima={menus[aberto].alturaMaxima}
          ancora={ancora}
          devolverFoco={ancora}
          aoFechar={() => setAberto(null)}
        />
      ) : null}
    </div>
  );
}
