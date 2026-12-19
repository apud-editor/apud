// O ⚙ do bloco, a alça de arrastar, a janelinha de ajustes e o quadro de valores da barra (etapas 2c e 2d da v2).
// A conta do que mostrar e do que escrever está em janelinha.ts (testada); aqui só se desenha.
//
// - O ⚙ aparece na margem do bloco sob o mouse (ou do cursor). Clicar nele, clicar no
//   quadro da barra ou apertar Alt+F abre a janelinha.
// - A janelinha escolhe entre "Todos os iguais" (muda o elemento inteiro, nas escolhas do
//   trabalho) e "Só este" (uma exceção neste bloco). Vale no PDF; o editor não imita o PDF.
// - A alça ⋮⋮, ao lado do ⚙, arrasta o bloco para outro lugar (arrastar.ts). A janelinha tem
//   "Mover para cima / para baixo", a saída sem mouse. A conta do movimento está em mover.ts.

import { despacharComoPasso } from "./historico-unico";
import { Fragment, useEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { ehAtalhoDosAjustes, ATALHO_DOS_AJUSTES } from "../telas/atalhos";
import { useArrastar } from "./arrastar";
import { destacar } from "./destaque";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import { useEdicaoDoModelo } from "./edicao-do-modelo";
import { JanelinhaDeAjustes, linhasDoEngrenagem } from "./JanelinhaDeAjustes";
import { Icone } from "./icones";
import { indiceDepoisDeMover, lacunaAoMover, moverBloco, podeMover } from "./mover";
import {
  blocoAjustavel,
  desteBloco,
  ehFeminino,
  escreverSoEste,
  excecoesDoBloco,
  linhasDaJanelinha,
  nomeDoBloco,
  type AplicarA,
  type BlocoAjustavel,
  type Escrita,
  escritaDoPersonalizar,
  type LinhaDaJanelinha,
  type PersonalizarDaLinha,
} from "./janelinha";
import type { TitulosDoTrabalho } from "./titulos";

/** Quem pede para abrir os ajustes de fora (o quadro da barra). */
export class ControleDosAjustes extends EventTarget {
  alternar() {
    this.dispatchEvent(new Event("alternar"));
  }
}

/** O resultado de mudar "todos os iguais", dado pela tela do trabalho (que guarda as escolhas). */
/** "Todos os iguais": a tela muda as escolhas do trabalho. `marca`: o passo do Ctrl+Z (R6k-2), para o "Desfazer" do aviso. */
export type MudarTodos = (elemento: string, escrita: Escrita) => { ok: true; avisos: string[]; marca?: number | null } | { ok: false; erro: string };

// ---------------------------------------------------------------------------
// A janelinha em si (só desenho)

/** As linhas da janelinha (botões e chaves): a mesma lista serve à janelinha do ⚙ e à janela da nota. */
export function LinhasDaJanelinha({
  linhas,
  aplicarA,
  marca,
  aoEscolher,
}: {
  linhas: LinhaDaJanelinha[];
  aplicarA: AplicarA;
  marca: string;
  aoEscolher: (escrita: Escrita, todosEm?: string) => void;
}) {
  return (
    <>
      {linhas.map((l, i) => (
        <Fragment key={l.rotulo}>
          {/* 3n-4c: as linhas seguidas do mesmo grupo ficam sob um subtítulo ("Legenda"). */}
          {l.grupo && l.grupo !== linhas[i - 1]?.grupo && <p className="janelinha-secao janelinha-grupo">{l.grupo}</p>}
          {l.forma === "opcoes" ? (
            <div>
              <p className="janelinha-rotulo">
                {l.rotulo}
                {aplicarA === "este" && l.deExcecao && <span className="janelinha-so-este">{marca}</span>}
              </p>
              <div className={`janelinha-seg ${botoesEmGrade(l.opcoes) ? "janelinha-grade" : ""}`} role="group" aria-label={l.rotulo}>
                {l.opcoes.map((o) => (
                  <button key={o.rotulo} type="button" className={o.ativa ? "on" : ""} aria-pressed={o.ativa} onClick={() => aoEscolher(o.escrita, o.todosEm)}>
                    {o.rotulo}
                  </button>
                ))}
              </div>
              {l.personalizar && <Personalizar linha={l.rotulo} p={l.personalizar} aoEscrever={aoEscolher} />}
            </div>
          ) : (
            <button
              type="button"
              role="switch"
              aria-checked={l.opcoes[0].ativa}
              className={`janelinha-chave ${l.opcoes[0].ativa ? "on" : ""}`}
              onClick={() => aoEscolher(l.opcoes[0].escrita, l.opcoes[0].todosEm)}
            >
              <span>
                {l.rotulo}
                {aplicarA === "este" && l.deExcecao && <span className="janelinha-so-este">{marca}</span>}
              </span>
              <span className="janelinha-tg" aria-hidden="true" />
            </button>
          )}
        </Fragment>
      ))}
    </>
  );
}

/** O erro da janelinha: se caiu fora da tela (a janelinha é alta), rola até ele para a pessoa ver o que o modelo recusou. */
export function ErroDaJanelinha({ texto }: { texto: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [texto]);
  return (
    <p ref={ref} className="janelinha-erro" role="alert">
      {texto}
    </p>
  );
}

/**
 * O "Personalizar…" de uma linha de botões (4b-5, decisão 18): um botão pequeno
 * que abre um campo (ou dois, em "antes e depois") para escrever qualquer valor
 * que o modelo aceite. O botão mostra o valor da pessoa quando nenhum outro
 * acende. Enter escreve; Esc fecha só o campo.
 */
export function Personalizar({ linha, p, aoEscrever }: { linha: string; p: PersonalizarDaLinha; aoEscrever: (escrita: Escrita) => void }) {
  const [aberto, setAberto] = useState(false);
  const valores = p.campos.map((c) => c.valor).join("\u0000");
  const [escritos, setEscritos] = useState(() => p.campos.map((c) => c.valor));
  const [problema, setProblema] = useState<string | null>(null);
  // Depois de escrever, os campos mostram o valor que passou a valer.
  useEffect(() => setEscritos(p.campos.map((c) => c.valor)), [valores]); // eslint-disable-line react-hooks/exhaustive-deps
  const aplicar = () => {
    const r = escritaDoPersonalizar(p, escritos);
    if (!r.ok) return setProblema(r.erro);
    setProblema(null);
    aoEscrever(r.escrita);
  };
  return (
    <div className="janelinha-personalizar">
      <button
        type="button"
        className={`janelinha-personalizar-botao ${p.ativo ? "on" : ""}`}
        aria-expanded={aberto}
        aria-label={`Personalizar: ${linha}`}
        onClick={() => setAberto((a) => !a)}
      >
        Personalizar…
        {p.ativo && <span className="janelinha-personalizar-valor"> · {p.resumo}</span>}
      </button>
      {aberto && (
        <form
          className="janelinha-personalizar-campos"
          onSubmit={(ev) => {
            ev.preventDefault();
            aplicar();
          }}
          onKeyDown={(ev) => {
            if (ev.key === "Escape") {
              ev.preventDefault();
              ev.stopPropagation();
              setAberto(false);
            }
          }}
        >
          {p.campos.map((c, i) => (
            <label key={c.propriedade} className="janelinha-personalizar-campo">
              <span>{p.campos.length > 1 ? c.rotulo : "Valor"}</span>
              <input
                type="text"
                value={escritos[i] ?? ""}
                autoFocus={i === 0}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={problema ? true : undefined}
                onChange={(ev) => setEscritos((v) => v.map((x, k) => (k === i ? ev.target.value : x)))}
              />
            </label>
          ))}
          <p className="janelinha-personalizar-dica">Por exemplo: {p.exemplos}.</p>
          {problema && (
            <p className="janelinha-personalizar-erro" role="alert">
              {problema}
            </p>
          )}
          <button type="submit" className="btn primario janelinha-personalizar-aplicar">
            Aplicar
          </button>
        </form>
      )}
    </div>
  );
}

/**
 * Os botões de uma linha da janelinha vão em duas colunas quando não cabem lado a lado: um nome comprido, ou muitas letras
 * no total (os quatro alinhamentos do painel, "À esquerda", "Justificado", "Centralizado" e "À direita", passam de uma linha).
 */
export const botoesEmGrade = (opcoes: ReadonlyArray<{ rotulo: string }>) => opcoes.some((o) => o.rotulo.length > 12) || opcoes.reduce((n, o) => n + o.rotulo.length, 0) > 34;

// ---------------------------------------------------------------------------
// O ⚙ na margem e a janelinha, ligados ao editor

interface JanelaAberta {
  indice: number;
  aplicarA: AplicarA;
  avisos: string[];
  erro: string | null;
}

/** A posição de um bloco do topo do texto, dentro da folha que rola. */
function medirBloco(editor: EditorTipTap, folha: HTMLElement, indice: number): { top: number; left: number; altura: number } | null {
  const doc = editor.state.doc;
  if (indice < 0 || indice >= doc.childCount) return null;
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
  const el = editor.view.nodeDOM(pos) as HTMLElement | null;
  if (!el?.getBoundingClientRect) return null;
  const r = el.getBoundingClientRect();
  const f = folha.getBoundingClientRect();
  return { top: r.top - f.top + folha.scrollTop, left: r.left - f.left + folha.scrollLeft, altura: r.height };
}

/** Qual bloco do topo está na altura `y` (da tela): o primeiro cujo fim, mais meia margem, ainda passa de y. */
function blocoNaAltura(editor: EditorTipTap, y: number): number | null {
  const doc = editor.state.doc;
  let pos = 0;
  for (let i = 0; i < doc.childCount; i++) {
    const el = editor.view.nodeDOM(pos) as HTMLElement | null;
    pos += doc.child(i).nodeSize;
    if (!el?.getBoundingClientRect) continue;
    const r = el.getBoundingClientRect();
    if (y < r.top - 9) return null;
    if (y < r.bottom + 9) return i;
  }
  return null;
}

const posDoBloco = (doc: EditorTipTap["state"]["doc"], indice: number) => {
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
  return pos;
};

export function AjustesDoBloco({
  editor,
  folha,
  titulos,
  controle,
  aoMudarTodos,
  aoAbrirPainel,
}: {
  editor: EditorTipTap;
  folha: React.RefObject<HTMLElement | null>;
  titulos: TitulosDoTrabalho;
  controle: ControleDosAjustes;
  aoMudarTodos: MudarTodos;
  /** "Mais opções…" da janelinha: abre o painel completo no modo que estava aberto. */
  aoAbrirPainel?: (modo: AplicarA) => void;
}) {
  useSyncExternalStore(titulos.ouvir, () => titulos.versao);
  const [, refazer] = useReducer((n: number) => n + 1, 0);
  const [passando, setPassando] = useState<number | null>(null);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const edicao = useEdicaoDoModelo();
  const engrenagem = useRef<HTMLButtonElement>(null);
  // Durante o arrastar, o bloco sob o mouse não vira o alvo (a alça fica no bloco que se arrasta).
  const { arrasto, iniciar, emCurso: emArrasto } = useArrastar(editor, folha);

  // Cada mudança no texto, no tamanho da janela ou no que vem acima do texto (a
  // Abertura, que cresce ao escrever ou ao pôr um bloco) mexe no lugar dos blocos.
  useEffect(() => {
    editor.on("transaction", refazer);
    window.addEventListener("resize", refazer);
    const tamanhos = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => refazer());
    if (tamanhos && folha.current) for (const filho of Array.from(folha.current.children)) tamanhos.observe(filho);
    return () => {
      editor.off("transaction", refazer);
      window.removeEventListener("resize", refazer);
      tamanhos?.disconnect();
    };
  }, [editor, folha]);

  // O bloco sob o mouse. Pela altura, e não pelo alvo do mouse: o ⚙ fica na margem, fora do texto.
  useEffect(() => {
    const el = folha.current;
    if (!el) return;
    let quadro = 0;
    const mover = (ev: MouseEvent) => {
      if (emArrasto.current || (ev.target as Element | null)?.closest?.("[data-ajustes]")) return;
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        if (editor.isDestroyed || emArrasto.current) return;
        const indice = blocoNaAltura(editor, ev.clientY);
        setPassando(indice);
        // O contorno tracejado e a etiqueta do bloco sob o mouse (só desenho).
        destacar(editor.view, { sobre: indice });
      });
    };
    const sair = () => {
      cancelAnimationFrame(quadro);
      if (emArrasto.current) return;
      setPassando(null);
      if (!editor.isDestroyed) destacar(editor.view, { sobre: null });
    };
    el.addEventListener("mousemove", mover);
    el.addEventListener("mouseleave", sair);
    return () => {
      cancelAnimationFrame(quadro);
      el.removeEventListener("mousemove", mover);
      el.removeEventListener("mouseleave", sair);
    };
  }, [editor, folha, emArrasto]);

  const doCursor = () => editor.state.selection.$from.index(0);
  const abrirPara = (indice: number) => {
    const b = blocoAjustavel(editor.state.doc.maybeChild(indice));
    // O ⚙ muda só o bloco dele; no Editor de modelo não há "só este": tudo muda o modelo.
    if (b) setJanela({ indice, aplicarA: edicao ? "todos" : "este", avisos: [], erro: null });
  };
  const fechar = () => {
    setJanela(null);
    editor.commands.focus();
  };

  // Alt+F e o quadro da barra abrem (ou fecham) os ajustes do bloco do cursor.
  const alternarRef = useRef(() => {});
  alternarRef.current = () => (janela ? fechar() : abrirPara(doCursor()));
  // A janelinha (a peça) recebe o foco ao abrir, pelo Alt+F ou pelo mouse (M-39), e o devolve ao texto ao fechar.
  useEffect(() => {
    const alternar = () => alternarRef.current();
    controle.addEventListener("alternar", alternar);
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDosAjustes(ev) || document.querySelector('[aria-modal="true"]')) return;
      ev.preventDefault();
      alternar();
    };
    document.addEventListener("keydown", aoApertar);
    return () => {
      controle.removeEventListener("alternar", alternar);
      document.removeEventListener("keydown", aoApertar);
    };
  }, [controle]);

  // O clique fora e o Esc são da peça Janelinha. Uma janelinha por vez: abrir esta fecha a da citação, a do termo e as outras;
  // e abrir uma delas fecha esta.
  const aberta = janela !== null;
  useUmaJanelinhaPorVez(() => setJanela(null), aberta);

  const doc = editor.state.doc;
  const bloco: BlocoAjustavel | null = janela ? blocoAjustavel(doc.maybeChild(janela.indice)) : null;
  // O bloco da janela sumiu (apagado, ou virou outra coisa): a janelinha fecha.
  useEffect(() => {
    if (janela && !bloco) setJanela(null);
  }, [janela, bloco]);

  const alvo = arrasto?.de ?? (passando !== null && podeMover(doc.maybeChild(passando)) ? passando : doCursor());
  const blocoDoAlvo = blocoAjustavel(doc.maybeChild(alvo));
  const lugarDoAlvo = folha.current && podeMover(doc.maybeChild(alvo)) ? medirBloco(editor, folha.current, alvo) : null;
  // O ⚙ de um bloco diferente do modelo (com um "só este") fica em destaque, sem fundo e sem ponto (R6b).
  const blocoDiferente = Object.keys((doc.maybeChild(alvo)?.attrs.excecoes as Record<string, string> | null | undefined) ?? {}).length > 0;
  const modelo = titulos.modelo;

  const escolher = (escrita: Escrita, todosEm?: string) => {
    if (!janela || !bloco || !modelo) return;
    if (todosEm) {
      const r = aoMudarTodos(todosEm, escrita);
      return setJanela({ ...janela, erro: r.ok ? null : r.erro, avisos: r.ok ? r.avisos : [] });
    }
    if (janela.aplicarA === "este") {
      const r = escreverSoEste(modelo, bloco, escrita);
      if (!r.ok) return setJanela({ ...janela, erro: r.erro, avisos: [] });
      const no = editor.state.doc.child(janela.indice);
      // Um passo sozinho no Ctrl+Z (R6k-2), como as mudanças de "todos os iguais".
      despacharComoPasso(editor.view, editor.state.tr.setNodeMarkup(posDoBloco(editor.state.doc, janela.indice), undefined, { ...no.attrs, excecoes: r.excecoes ?? null }));
      setJanela({ ...janela, erro: null, avisos: r.avisos });
    } else {
      const r = aoMudarTodos(bloco.elemento, escrita);
      setJanela({ ...janela, erro: r.ok ? null : r.erro, avisos: r.ok ? r.avisos : [] });
    }
  };

  /** Sobe ou desce o bloco um lugar. Devolve onde ele ficou (ou nulo se não pôde andar). */
  const moverUm = (indice: number, sentido: "cima" | "baixo"): number | null => {
    const lacuna = lacunaAoMover(indice, editor.state.doc.childCount, sentido);
    const tr = lacuna === null ? null : moverBloco(editor.state, indice, lacuna);
    if (lacuna === null || !tr) return null;
    editor.view.dispatch(tr);
    // O cursor foi para o bloco movido: ele passa a ser o alvo da alça e do ⚙.
    setPassando(null);
    return indiceDepoisDeMover(indice, lacuna);
  };

  const voltar = () => {
    if (!janela || !bloco) return;
    const no = editor.state.doc.child(janela.indice);
    despacharComoPasso(editor.view, editor.state.tr.setNodeMarkup(posDoBloco(editor.state.doc, janela.indice), undefined, { ...no.attrs, excecoes: null }));
    setJanela({ ...janela, erro: null, avisos: [] });
  };

  return (
    <>
      {lugarDoAlvo && (
        <button
          type="button"
          className="alca"
          data-ajustes=""
          style={{ top: lugarDoAlvo.top, left: Math.max(4, lugarDoAlvo.left - 58) }}
          aria-label={`Arrastar ${blocoDoAlvo ? `${ehFeminino(blocoDoAlvo) ? "a" : "o"} ${nomeDoBloco(blocoDoAlvo).toLowerCase()}` : "o bloco"} para outro lugar`}
          data-dica="Arraste para mudar de lugar. Com a alça em foco, as setas ↑ e ↓ também movem."
          onMouseDown={(ev) => {
            setJanela(null);
            iniciar(alvo, ev);
          }}
          onKeyDown={(ev) => {
            if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
            ev.preventDefault();
            moverUm(alvo, ev.key === "ArrowUp" ? "cima" : "baixo");
          }}
        >
          <Icone nome="alca" tamanho={16} />
        </button>
      )}
      {lugarDoAlvo && blocoDoAlvo && !arrasto && (
        <button
          type="button"
          ref={engrenagem}
          className="engrenagem"
          data-ajustes=""
          data-diferente={blocoDiferente ? "" : undefined}
          style={{ top: lugarDoAlvo.top, left: Math.max(4, lugarDoAlvo.left - 34) }}
          aria-label={`Ajustes: ${nomeDoBloco(blocoDoAlvo)} (${ATALHO_DOS_AJUSTES.texto})`}
          data-dica={`Ajustes ${desteBloco(blocoDoAlvo)} (${ATALHO_DOS_AJUSTES.texto})`}
          onMouseDown={(ev) => ev.preventDefault()}
          onClick={() => (janela?.indice === alvo ? fechar() : abrirPara(alvo))}
        >
          <Icone nome="engrenagem" tamanho={16} />
        </button>
      )}
      {arrasto?.linha && <div className="linha-de-soltura" aria-hidden="true" style={{ top: arrasto.linha.top, left: arrasto.linha.left, width: arrasto.linha.largura }} />}
      {janela && bloco && modelo && (
        <JanelinhaDeAjustes
          nome={nomeDoBloco(bloco)}
          ancora={{
            get current() {
              // O ⚙ do bloco; se ele saiu da margem (o mouse foi para outro bloco), o próprio bloco.
              return engrenagem.current ?? (editor.view.nodeDOM(posDoBloco(editor.state.doc, janela.indice)) as Element | null);
            },
          }}
          devolverFoco={{ current: editor.view.dom as HTMLElement }}
          linhas={linhasDoEngrenagem(linhasDaJanelinha(modelo, titulos.tipo, bloco, janela.aplicarA), bloco)}
          aoEscolher={escolher}
          excecoes={edicao ? [] : excecoesDoBloco(bloco)}
          nomeDoQueVolta={edicao ? edicao.nomeDeCima : "modelo"}
          erro={janela.erro}
          aoVoltar={voltar}
          aoFechar={fechar}
          aoAvancadas={
            aoAbrirPainel
              ? () => {
                  // O painel segue o cursor: o cursor vai para o bloco da janelinha antes de abrir. No trabalho, as opções
                  // avançadas abrem numa janela (R6k), que pega o foco: o texto não pode pegá-lo de volta depois (o foco do
                  // TipTap chega um quadro mais tarde), senão o Esc não fecha a janela e as teclas vão para o texto atrás dela.
                  const cursor = posDoBloco(editor.state.doc, janela.indice) + 1;
                  if (edicao) editor.chain().focus().setTextSelection(cursor).run();
                  else editor.commands.setTextSelection(cursor);
                  aoAbrirPainel(janela.aplicarA);
                  setJanela(null);
                }
              : undefined
          }
        />
      )}
    </>
  );
}
