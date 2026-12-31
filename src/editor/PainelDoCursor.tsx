// Liga o painel completo ao editor: o alvo é o bloco do topo onde está o cursor (ou a
// nota selecionada), e escrever uma exceção "só este" é gravar o atributo do bloco.

import { despacharComoPasso } from "./historico-unico";
import { useEffect, useSyncExternalStore } from "react";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import type { Excecoes, NotaDeRodape } from "../documento/modelo";
import { elementoDoNoDoEditor, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_NOTA } from "../documento/tiptap";
import { ELEMENTO_DA_NOTA, ELEMENTO_DO_QUADRO } from "../modelos/excecoes";
import type { ModeloResolvido } from "../modelos/tipos";
import type { MudarTodos } from "./Ajustes";
import PainelCompleto, { type AlvoDoPainel, type PedidoDoPainel } from "./PainelCompleto";
import type { TitulosDoTrabalho } from "./titulos";

/** O que o cursor aponta, em dados simples (o editor compara por igualdade). */
export interface SelecaoDoPainel {
  tipo: "bloco" | "nota";
  /** O bloco do topo onde está o cursor (bloco) ou a posição da nota (nota). */
  onde: number;
  elemento: string;
  nivel?: number;
  excecoes?: Excecoes;
}

/** "Parágrafo", "Título 2", "Lista": o nome do elemento para o título do painel, e a frase ("este parágrafo"). */
export function nomeDoAlvo(elemento: string, nivel?: number): { nome: string; frase: string } {
  if (elemento === "paragrafo") return { nome: "Parágrafo", frase: "este parágrafo" };
  if (elemento.startsWith("titulos.")) return { nome: `Título ${nivel ?? elemento.slice(-1)}`, frase: "este título" };
  if (elemento === "citacaoLonga") return { nome: "Citação longa", frase: "esta citação longa" };
  if (elemento === "listas") return { nome: "Lista", frase: "esta lista" };
  if (elemento === "ilustracoes.figura") return { nome: "Figura", frase: "esta figura" };
  if (elemento === "ilustracoes.tabela") return { nome: "Tabela", frase: "esta tabela" };
  if (elemento === "ilustracoes.codigo") return { nome: "Código", frase: "este código" };
  if (elemento === "ilustracoes.algoritmo") return { nome: "Algoritmo", frase: "este algoritmo" };
  if (elemento === ELEMENTO_DO_QUADRO) return { nome: "Quadro", frase: "este quadro" };
  if (elemento === ELEMENTO_DA_NOTA) return { nome: "Nota de rodapé", frase: "esta nota" };
  if (elemento === "referencias") return { nome: "Lista de referências", frase: "esta lista" };
  if (elemento === "depois.glossario") return { nome: "Glossário", frase: "este glossário" };
  if (elemento === "depois.indice") return { nome: "Índice remissivo", frase: "este índice" };
  if (elemento === "depois.apendice") return { nome: "Apêndice", frase: "este apêndice" };
  if (elemento === "depois.anexo") return { nome: "Anexo", frase: "este anexo" };
  return { nome: elemento, frase: "este bloco" };
}

/** O que o cursor aponta agora: a nota selecionada, ou o bloco do topo em que ele está. Null quando o bloco não tem painel. */
export function selecaoDoPainel(editor: EditorTipTap): SelecaoDoPainel | null {
  const estado = editor.state;
  const s = estado.selection;
  if (s instanceof NodeSelection && s.node.type.name === NO_DA_NOTA) {
    const dados = s.node.attrs.dados as NotaDeRodape | null;
    return { tipo: "nota", onde: s.from, elemento: ELEMENTO_DA_NOTA, excecoes: dados?.excecoes ?? undefined };
  }
  const indice = s.$from.index(0);
  const no = estado.doc.maybeChild(indice);
  if (!no) return null;
  const elemento = no.type.name === NO_DA_LISTA_DE_REFERENCIAS ? "referencias" : elementoDoNoDoEditor(no);
  if (!elemento) return null;
  const nivel = no.type.name === "heading" ? (no.attrs.level as number) : undefined;
  return { tipo: "bloco", onde: indice, elemento, ...(nivel ? { nivel } : {}), excecoes: (no.attrs.excecoes as Excecoes | null) ?? undefined };
}

/** Grava as exceções no bloco ou na nota. */
export function gravarExcecoes(editor: EditorTipTap, sel: SelecaoDoPainel, excecoes: Excecoes | undefined): void {
  const doc = editor.state.doc;
  if (sel.tipo === "nota") {
    const no = doc.nodeAt(sel.onde);
    if (no?.type.name !== NO_DA_NOTA) return;
    const { excecoes: _antigas, ...resto } = (no.attrs.dados as NotaDeRodape) ?? { trechos: [] };
    const dados: NotaDeRodape = excecoes ? { ...resto, excecoes } : resto;
    despacharComoPasso(editor.view, editor.state.tr.setNodeMarkup(sel.onde, undefined, { dados }));
    return;
  }
  const no = doc.maybeChild(sel.onde);
  if (!no) return;
  let pos = 0;
  for (let i = 0; i < sel.onde; i++) pos += doc.child(i).nodeSize;
  // Um passo sozinho no Ctrl+Z (R6k-2): na janela Configurações, o Ctrl+Z o acha pela marca.
  despacharComoPasso(editor.view, editor.state.tr.setNodeMarkup(pos, undefined, { ...no.attrs, excecoes: excecoes ?? null }));
}

export default function PainelDoCursor({
  editor,
  titulos,
  lerBase,
  aoMudarTodos,
  pedido,
  alvoDeFora,
  aoSoltarAlvoDeFora,
  aoFechar,
  aoAbrirPrevia,
  aoVerAlvo,
}: {
  editor: EditorTipTap | null;
  titulos: TitulosDoTrabalho;
  /** O modelo do trabalho sem as escolhas. */
  lerBase: () => ModeloResolvido;
  aoMudarTodos: MudarTodos;
  pedido?: PedidoDoPainel;
  /** Um alvo que não é do texto (uma peça ou um bloco da Abertura): o painel mostra ele em vez do bloco do cursor. */
  alvoDeFora?: AlvoDoPainel | null;
  /** A pessoa mexeu no cursor do texto: o painel volta a seguir o cursor. */
  aoSoltarAlvoDeFora?: () => void;
  aoFechar: () => void;
  aoAbrirPrevia: () => void;
  /** O elemento que o painel mostra agora (o índice do Editor de modelo o acende). */
  aoVerAlvo?: (elemento: string | null) => void;
}) {
  useSyncExternalStore(titulos.ouvir, () => titulos.versao);
  const sel = useEditorState({ editor, selector: ({ editor: e }) => (e ? selecaoDoPainel(e) : null) });
  const modelo = titulos.modelo;
  const temAlvoDeFora = !!alvoDeFora;
  const elementoVisto = alvoDeFora?.elemento ?? sel?.elemento ?? null;
  useEffect(() => {
    aoVerAlvo?.(elementoVisto);
  }, [elementoVisto, aoVerAlvo]);
  useEffect(() => {
    if (!editor || !temAlvoDeFora || !aoSoltarAlvoDeFora) return;
    editor.on("selectionUpdate", aoSoltarAlvoDeFora);
    return () => void editor.off("selectionUpdate", aoSoltarAlvoDeFora);
  }, [editor, temAlvoDeFora, aoSoltarAlvoDeFora]);
  if (!editor || !modelo) return null;
  if (alvoDeFora) {
    return <PainelCompleto alvo={alvoDeFora} base={lerBase()} modelo={modelo} aoMudarTodos={aoMudarTodos} pedido={pedido} aoFechar={aoFechar} aoAbrirPrevia={aoAbrirPrevia} />;
  }
  const alvo: AlvoDoPainel | null = sel
    ? {
        chave: `${sel.tipo}:${sel.onde}:${sel.elemento}`,
        elemento: sel.elemento,
        ...nomeDoAlvo(sel.elemento, sel.nivel),
        excecoes: sel.excecoes,
        escreverExcecoes: (ex) => gravarExcecoes(editor, sel, ex),
      }
    : null;
  return <PainelCompleto alvo={alvo} base={lerBase()} modelo={modelo} aoMudarTodos={aoMudarTodos} pedido={pedido} aoFechar={aoFechar} aoAbrirPrevia={aoAbrirPrevia} />;
}
