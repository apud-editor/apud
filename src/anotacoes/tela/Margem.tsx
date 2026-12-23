// O "+" e a alça ⋮⋮ à esquerda de um bloco, com os menus deles (R15c). A margem fica vazia enquanto se escreve, como no editor de
// trabalhos (R14g): os dois só aparecem com o mouse no bloco, com um menu deles aberto ou com o foco do teclado.

import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { useEffect, useReducer, useRef, useState, type RefObject } from "react";
import { useArrastar } from "../../editor/arrastar";
import { blocosDoArrasto } from "../../editor/mover";
import Icone from "../../pecas/Icone";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { blocosDeCima } from "../editor/codigos";
import { blocoDoCursor, duplicar, moverUmLugar, porOTipo, tirarOsBlocos, transformar } from "../editor/comandos";
import { ehLinhaVazia } from "../editor/conversao";
import { itensDosTipos, TIPOS } from "./ListaNoTexto";

/** Metade do espaço entre dois blocos: até ali o mouse ainda está no de cima. */
const MEIA_MARGEM = 5;

export interface OQueOBlocoTem {
  /** O começo do menu da alça que depende da página: "Também em…" ou "Ver na página de…". */
  itens: (codigo: string, trocar: (itens: ItemDoMenu[]) => void) => ItemDoMenu[];
  /** O bloco mora na página de uma obra: o texto dele não vira outra coisa daqui. */
  ligado: (codigo: string) => boolean;
  /** No lugar de "Apagar", numa anotação ligada. */
  aoTirar: (codigo: string) => void;
}

interface Props {
  editor: Editor;
  folha: RefObject<HTMLElement | null>;
  soCitacoes: boolean;
  daPagina: OQueOBlocoTem;
  /** Na coluna do editor de trabalhos: sem o "+", e a alça menor, na margem estreita. */
  soAAlca?: boolean;
}

type Aberto = { tipo: "mais" | "alca" | "outro"; indice: number; itens?: ItemDoMenu[]; nome?: string };

export function Margem({ editor, folha, soCitacoes, daPagina, soAAlca }: Props) {
  const [, refazer] = useReducer((n: number) => n + 1, 0);
  const [passando, setPassando] = useState<number | null>(null);
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const mais = useRef<HTMLButtonElement>(null);
  const alca = useRef<HTMLButtonElement>(null);
  const abrirAAlca = (indice: number) => setAberto((a) => (a?.tipo === "alca" && a.indice === indice ? null : { tipo: "alca", indice }));
  const { arrasto, iniciar, emCurso } = useArrastar(editor, folha, {
    aoClicar: abrirAAlca,
    meiaMargem: MEIA_MARGEM,
    ultimaLacuna: () => editor.state.doc.childCount - (ehLinhaVazia(editor.state.doc.lastChild) ? 1 : 0),
  });

  const escrevendo = useRef(false);
  useEffect(() => {
    const aoMudar = ({ transaction }: { transaction: Transaction }) => {
      refazer();
      if (!transaction.docChanged || emCurso.current || !editor.view.hasFocus()) return;
      escrevendo.current = true;
      setPassando(null);
    };
    editor.on("transaction", aoMudar);
    window.addEventListener("resize", refazer);
    const tamanhos = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => refazer());
    if (folha.current) tamanhos?.observe(folha.current);
    return () => {
      editor.off("transaction", aoMudar);
      window.removeEventListener("resize", refazer);
      tamanhos?.disconnect();
    };
  }, [editor, folha, emCurso]);

  // O bloco sob o mouse, pela altura: o "+" e a alça ficam fora do texto.
  const doMouse = useRef({ x: -1, y: -1 });
  useEffect(() => {
    const el = folha.current;
    if (!el) return;
    let quadro = 0;
    const mover = (ev: MouseEvent) => {
      // O texto que anda debaixo de um mouse parado também dispara isto: enquanto se escreve, não conta.
      const parado = ev.clientX === doMouse.current.x && ev.clientY === doMouse.current.y;
      doMouse.current = { x: ev.clientX, y: ev.clientY };
      if (emCurso.current || (escrevendo.current && parado)) return;
      escrevendo.current = false;
      if ((ev.target as Element).closest(".an-margem")) return;
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        if (editor.isDestroyed || emCurso.current || escrevendo.current) return;
        const i = blocosDeCima(editor.state.doc).findIndex(({ pos }) => {
          const r = (editor.view.nodeDOM(pos) as HTMLElement | null)?.getBoundingClientRect?.();
          return !!r && r.height > 0 && ev.clientY >= r.top - MEIA_MARGEM && ev.clientY < r.bottom + MEIA_MARGEM;
        });
        setPassando(i < 0 ? null : i);
      });
    };
    const sair = () => {
      cancelAnimationFrame(quadro);
      if (!emCurso.current) setPassando(null);
    };
    el.addEventListener("mousemove", mover);
    el.addEventListener("mouseleave", sair);
    return () => {
      cancelAnimationFrame(quadro);
      el.removeEventListener("mousemove", mover);
      el.removeEventListener("mouseleave", sair);
    };
  }, [editor, folha, emCurso]);

  const doc = editor.state.doc;
  const alvo = Math.min(arrasto?.de ?? aberto?.indice ?? passando ?? blocoDoCursor(editor.state)?.indice ?? 0, doc.childCount - 1);
  const bloco = blocosDeCima(doc)[alvo];
  const el = bloco && (editor.view.nodeDOM(bloco.pos) as HTMLElement | null);
  const pai = folha.current;
  if (!bloco || !el?.getBoundingClientRect || !pai) return null;
  const r = el.getBoundingClientRect();
  if (!r.height && !aberto && typeof ResizeObserver !== "undefined") return null;
  // No meio da primeira linha do texto do bloco.
  const primeiro = (bloco.no.type.name === "citacao" ? el.querySelector<HTMLElement>(".an-citacao__trecho") : bloco.no.type.name === "linha" ? el.querySelector<HTMLElement>(".an-linha__texto") : el) ?? el;
  const estilo = getComputedStyle(primeiro);
  const linha = bloco.no.type.name === "divisoria" ? r.height : parseFloat(estilo.lineHeight) || 27;
  const top = primeiro.getBoundingClientRect().top - pai.getBoundingClientRect().top + pai.scrollTop + (parseFloat(estilo.paddingTop) || 0) + linha / 2 - 14;
  const aVista = !!arrasto || !!aberto || (passando !== null && passando === alvo);
  const codigo = bloco.no.attrs.codigo as string;

  const fazer = (tr: Transaction | null) => {
    if (tr) editor.view.dispatch(tr);
    editor.view.focus();
  };
  const fechar = () => setAberto(null);
  const itensDaAlca = (): ItemDoMenu[] => {
    const { primeiro: de, ultimo: ate } = blocosDoArrasto(editor.state, alvo);
    const ligado = daPagina.ligado(codigo);
    const { no, pos } = bloco;
    const tipo = no.type.name === "linha" ? (no.attrs.tipo as string) : no.type.name;
    const vazio = no.type.name !== "divisoria" && !no.textContent.trim();
    const doTipo = TIPOS.filter((t) => t.tipo !== "divisoria" || vazio || tipo === "divisoria");
    const daVez = daPagina.itens(codigo, (itens) => setAberto({ tipo: "outro", indice: alvo, itens }));
    const subir = moverUmLugar(editor.state, de, ate, "cima");
    const descer = moverUmLugar(editor.state, de, ate, "baixo");
    return [
      ...(ligado
        ? []
        : ([
            {
              tipo: "item",
              id: "transformar",
              rotulo: "Transformar em…",
              icone: "titulos",
              aoEscolher: () =>
                setAberto({
                  tipo: "outro",
                  indice: alvo,
                  nome: "Transformar em",
                  itens: itensDosTipos((t) => fazer(transformar(editor.state, pos, t)), doTipo).map((i) => (i.tipo === "item" && i.id === tipo ? { ...i, atalho: undefined, marcado: true } : i)),
                }),
            },
            { tipo: "item", id: "duplicar", rotulo: "Duplicar", icone: "duplicar", aoEscolher: () => fazer(duplicar(editor.state, pos)) },
            { tipo: "separador", id: "s1" },
          ] satisfies ItemDoMenu[])),
      ...(daVez.length ? [...daVez, { tipo: "separador" as const, id: "s2" }] : []),
      { tipo: "item", id: "subir", rotulo: "Mover para cima", icone: "mover-para-cima", atalho: "Alt+↑", desativado: !subir || soCitacoes, aoEscolher: () => fazer(subir) },
      { tipo: "item", id: "descer", rotulo: "Mover para baixo", icone: "mover-para-baixo", atalho: "Alt+↓", desativado: !descer || soCitacoes, aoEscolher: () => fazer(descer) },
      { tipo: "separador", id: "s3" },
      ligado
        ? { tipo: "item", id: "tirar", rotulo: "Tirar deste trabalho", icone: "fechar", aoEscolher: () => daPagina.aoTirar(codigo) }
        : { tipo: "item", id: "apagar", rotulo: "Apagar", icone: "apagar", perigoso: true, aoEscolher: () => fazer(tirarOsBlocos(editor.state, de, ate)) },
    ];
  };

  return (
    <>
      {/* Escondidos, os dois continuam no lugar do bloco do cursor: é onde o Tab os acha. */}
      <div className="an-margem" data-escondida={aVista ? undefined : ""} style={{ top }}>
        {soCitacoes || soAAlca ? null : (
          <button
            ref={mais}
            type="button"
            className="an-margem__botao"
            aria-label="Pôr um bloco embaixo"
            data-dica="Pôr um bloco embaixo"
            aria-haspopup="menu"
            aria-expanded={aberto?.tipo === "mais"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setAberto((a) => (a?.tipo === "mais" ? null : { tipo: "mais", indice: alvo }))}
          >
            <Icone nome="novo" tamanho={18} />
          </button>
        )}
        <button
          ref={alca}
          type="button"
          className="an-margem__botao an-margem__alca"
          data-parada={soCitacoes ? "" : undefined}
          aria-label="Opções do bloco"
          data-dica={soCitacoes ? "Opções do bloco" : "Clique para abrir as opções, arraste para mover"}
          aria-haspopup="menu"
          aria-expanded={aberto?.tipo === "alca" || aberto?.tipo === "outro"}
          onMouseDown={(e) => (soCitacoes ? e.preventDefault() : iniciar(alvo, e))}
          // Com o mouse, quem abre é o arrastar que não saiu do lugar; aqui, o teclado.
          onClick={(e) => (soCitacoes || e.detail === 0) && abrirAAlca(alvo)}
        >
          <Icone nome="mover" tamanho={soAAlca ? 16 : 18} />
        </button>
      </div>
      {arrasto?.linha ? <div className="linha-de-soltura" style={{ top: arrasto.linha.top, left: arrasto.linha.left, width: arrasto.linha.largura }} aria-hidden="true" /> : null}
      {aberto ? (
        <Menu
          key={aberto.tipo}
          rotulo={aberto.tipo === "mais" ? "Pôr um bloco" : (aberto.nome ?? "Opções do bloco")}
          itens={aberto.tipo === "mais" ? itensDosTipos((t) => fazer(porOTipo(editor.state, bloco.pos, t))) : (aberto.itens ?? itensDaAlca())}
          ancora={aberto.tipo === "mais" ? mais : alca}
          largura={aberto.tipo === "mais" || aberto.nome ? 224 : 272}
          aoFechar={fechar}
        />
      ) : null}
    </>
  );
}
