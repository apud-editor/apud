// As listas que abrem no texto (R15c): a "/", com os tipos de bloco, e o "@", na página de um trabalho, com as anotações das
// obras e as obras de onde se pode trazer um trecho novo. O cursor continua no texto; as setas andam, o Enter escolhe e o Esc fecha.

import type { Editor } from "@tiptap/core";
import { EditorState, Selection, type Transaction } from "@tiptap/pm/state";
import { useEffect, useMemo, useReducer, useRef, useState, type RefObject } from "react";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import type { NomeDeIcone } from "../../pecas/funcoes";
import { ordenarParaGaveta, simplificar } from "../../referencias/lista";
import { porBlocos, porCitacaoDaObra, porOTipo, PASSO_INTEIRO, type TipoDoBloco } from "../editor/comandos";
import { blocosDeCima } from "../editor/codigos";
import { calarALista, desenhoDe, type Gatilho } from "../editor/desenho";
import { SINAIS } from "../editor/teclado";
import type { PaginaDeAnotacoes } from "../modelo";
import { blocoQueAparece } from "../mudancas";
import type { DadosDasAnotacoes } from "./dados";
import { acha, anotacoesParaTrazer, obraDaAnotacao, obrasAnotadasDoTrabalho } from "./lista";

export const TIPOS: readonly { tipo: TipoDoBloco; nome: string; icone?: NomeDeIcone }[] = [
  { tipo: "texto", nome: "Texto" },
  { tipo: "titulo", nome: "Título" },
  { tipo: "subtitulo", nome: "Subtítulo" },
  { tipo: "item", nome: "Lista", icone: "lista" },
  { tipo: "item-numerado", nome: "Lista em sequência", icone: "lista-em-sequencia" },
  { tipo: "tarefa", nome: "Tarefa", icone: "tarefa" },
  { tipo: "citacao", nome: "Citação", icone: "citacao-longa" },
  { tipo: "divisoria", nome: "Divisória", icone: "divisoria" },
];

export const itensDosTipos = (aoEscolher: (tipo: TipoDoBloco) => void, tipos = TIPOS): ItemDoMenu[] =>
  tipos.map(({ tipo, nome, icone }) => ({ tipo: "item", id: tipo, rotulo: nome, ...(icone ? { icone } : {}), ...(SINAIS[tipo] ? { atalho: SINAIS[tipo] } : {}), aoEscolher: () => aoEscolher(tipo) }));

/** O que foi digitado sai e o bloco entra, num passo só do Ctrl+Z. */
export function noLugarDoGatilho(estado: EditorState, { de, ate }: Pick<Gatilho, "de" | "ate">, f: (estado: EditorState) => Transaction | null): Transaction {
  const tr = estado.tr.delete(de, ate);
  const depois = f(EditorState.create({ doc: tr.doc, selection: tr.selection }));
  if (!depois) return tr;
  for (const passo of depois.steps) tr.step(passo);
  tr.setSelection(Selection.fromJSON(tr.doc, depois.selection.toJSON() as object));
  if (depois.getMeta(PASSO_INTEIRO)) tr.setMeta(PASSO_INTEIRO, true);
  return tr.scrollIntoView();
}

/** Quantas linhas de cada grupo do "@": escrever filtra. */
const MAIS_QUE_BASTA = 40;

interface Props {
  editor: Editor;
  dados: DadosDasAnotacoes;
  /** A página do trabalho, se já nasceu, e o arquivo dele. */
  pagina: PaginaDeAnotacoes | null;
  arquivo: string | null;
  /** Quem trata as teclas enquanto a lista está aberta: devolve se tratou. */
  teclas: RefObject<((e: KeyboardEvent) => boolean) | null>;
}

export function ListaNoTexto({ editor, dados, pagina, arquivo, teclas }: Props) {
  const [, refazer] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    editor.on("transaction", refazer);
    return () => void editor.off("transaction", refazer);
  }, [editor]);
  const g = desenhoDe(editor.state)?.gatilho ?? null;
  const chave = g ? `${g.tipo} ${g.de} ${g.busca}` : "";
  const [escolha, setEscolha] = useState({ chave: "", i: 0 });
  const indice = escolha.chave === chave ? escolha.i : 0;

  const naTela = g?.tipo === "@" ? blocosDeCima(editor.state.doc).flatMap(({ no }) => (no.attrs.anotacao ? [no.attrs.anotacao as string] : [])).join(" ") : "";
  const itens = useMemo((): ItemDoMenu[] => {
    if (!g) return [];
    const por = (f: (e: EditorState) => Transaction | null) => {
      const agora = desenhoDe(editor.state)?.gatilho;
      if (agora) editor.view.dispatch(noLugarDoGatilho(editor.state, agora, f));
      editor.view.focus();
    };
    if (g.tipo === "/") {
      const busca = simplificar(g.busca);
      return itensDosTipos((tipo) => por((e) => porOTipo(e, e.selection.$from.before(1), tipo)), TIPOS.filter((t) => simplificar(t.nome).split(" ").some((_, i, todas) => todas.slice(i).join(" ").startsWith(busca))));
    }
    const anotacoes = anotacoesParaTrazer(dados, pagina, arquivo, new Set(naTela.split(" "))).filter((a) => acha(a.busca, g.busca));
    const deQuem = pagina ?? arquivo;
    const dele = new Set(deQuem ? obrasAnotadasDoTrabalho(dados, deQuem).map((o) => o.obra.codigo) : []);
    if (arquivo) for (const [obra, usos] of dados.uso ?? []) if (usos.some((u) => u.arquivo === arquivo)) dele.add(obra);
    const porCodigo = new Map((dados.biblioteca?.obras ?? []).map((o) => [o.codigo, o]));
    const obras = ordenarParaGaveta([...porCodigo.values()].map((o) => o.obra))
      .map((r) => ({ o: porCodigo.get(r.id)!, n: dados.chamar(obraDaAnotacao(porCodigo.get(r.id)!)) }))
      .filter(({ n }) => acha(`${n.nome} ${n.ano} ${n.titulo}`, g.busca))
      .sort((x, y) => Number(dele.has(y.o.codigo)) - Number(dele.has(x.o.codigo)));
    return [
      ...(anotacoes.length ? [{ tipo: "grupo" as const, id: "g-anotacoes", rotulo: "Anotações" }] : []),
      ...anotacoes.slice(0, MAIS_QUE_BASTA).map(
        (a): ItemDoMenu => ({
          tipo: "item",
          id: `a-${a.codigo}`,
          rotulo: a.texto.length > 160 ? `${a.texto.slice(0, 160)}…` : a.texto,
          detalhe: a.deOnde,
          aoEscolher: () =>
            por((e) => {
              const bloco = blocoQueAparece(dados.loja.atual() ?? new Map(), a.codigo);
              return bloco ? porBlocos(e, [bloco]) : null;
            }),
        }),
      ),
      ...(obras.length ? [{ tipo: "grupo" as const, id: "g-obras", rotulo: "Trecho novo de" }] : []),
      ...obras.slice(0, MAIS_QUE_BASTA).map(({ o, n }): ItemDoMenu => ({ tipo: "item", id: `o-${o.codigo}`, forte: n.nome, rotulo: `(${n.ano})`, detalhe: n.embaixo, aoEscolher: () => por((e) => porCitacaoDaObra(e, obraDaAnotacao(o))) })),
    ];
    // `chave` diz tudo o que `g` diz, e `naTela`, as que já estão na página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, dados, pagina, arquivo, naTela, editor]);

  const linhas = itens.filter((i): i is Extract<ItemDoMenu, { tipo: "item" }> => i.tipo === "item");
  const marcada = linhas[Math.min(indice, linhas.length - 1)];
  // Nada combina: o que se escreveu é só texto.
  const aberta = !!g && !!marcada && editor.view.hasFocus();

  teclas.current = !aberta
    ? null
    : (e) => {
        if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return false;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          setEscolha({ chave, i: (Math.min(indice, linhas.length - 1) + (e.key === "ArrowDown" ? 1 : -1) + linhas.length) % linhas.length });
          return true;
        }
        if ((e.key === "Enter" && !e.shiftKey) || e.key === "Tab") {
          marcada.aoEscolher();
          return true;
        }
        if (e.key === "Escape") {
          calarALista(editor.view);
          return true;
        }
        return false;
      };
  const daLista = teclas;
  useEffect(() => () => void (daLista.current = null), [daLista]);

  // A lista fica presa ao sinal, e não ao cursor: ela não anda enquanto se escreve.
  const de = g?.de ?? 0;
  const lugar = useRef<{ chave: string; ancora: { left: number; top: number; right: number; bottom: number } } | null>(null);
  if (!aberta) {
    lugar.current = null;
    return null;
  }
  const c = editor.view.coordsAtPos(de);
  const daqui = `${Math.round(c.left)} ${Math.round(c.top)}`;
  if (lugar.current?.chave !== daqui) lugar.current = { chave: daqui, ancora: { left: c.left, right: c.left, top: c.top, bottom: c.bottom } };
  return (
    <Menu
      papel="lista"
      escolhaNoTexto
      rotulo={g.tipo === "/" ? "Pôr um bloco" : "Trazer uma anotação"}
      itens={itens.map((i) => (i.tipo === "item" ? { ...i, naSeta: i === marcada } : i))}
      ancora={lugar.current.ancora}
      largura={g.tipo === "@" ? Math.min(540, Math.max(320, editor.view.dom.clientWidth || 540)) : 224}
      alturaMaxima={g.tipo === "@" ? 332 : undefined}
      aoFechar={() => !editor.isDestroyed && desenhoDe(editor.state)?.gatilho && calarALista(editor.view)}
    />
  );
}
