// O ⚙ do bloco, a alça de arrastar, a janelinha de ajustes e o quadro de valores da barra (etapas 2c e 2d da v2).
// A conta do que mostrar e do que escrever está em janelinha.ts (testada); aqui só se desenha.
//
// - O ⚙ aparece na margem do bloco sob o mouse. Quem escreve tem a margem vazia (R14g): ao digitar, a alça e o ⚙ somem, e
//   voltam quando o mouse anda. Pelo teclado (Tab), eles aparecem no bloco do cursor quando recebem o foco. Clicar nele, clicar no
//   quadro da barra ou apertar Alt+F abre a janelinha.
// - A janelinha escolhe entre "Todos os iguais" (muda o elemento inteiro, nas escolhas do
//   trabalho) e "Só este" (uma exceção neste bloco). Vale no PDF; o editor não imita o PDF.
// - A alça (o ícone `mover`, o mesmo das peças da Abertura), ao lado do ⚙, arrasta o bloco para outro lugar (arrastar.ts). A janelinha tem
//   "Mover para cima / para baixo", a saída sem mouse. A conta do movimento está em mover.ts.
// - O "+" (R14g), na margem, no vão entre dois blocos: põe um parágrafo ali. A conta está em mais-entre-blocos.ts.

import { FORA_DA_COPIA } from "../tema/saida";
import type { Transaction } from "@tiptap/pm/state";
import { despacharComoPasso } from "./historico-unico";
import { useEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { ehAtalhoDosAjustes, ATALHO_DOS_AJUSTES } from "../telas/atalhos";
import { useArrastar } from "./arrastar";
import { destacar, blocosDaSelecao, destaqueAtual } from "./destaque";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import { useEdicaoDoModelo } from "./edicao-do-modelo";
import { JanelinhaDeAjustes, linhasDoEngrenagem } from "./JanelinhaDeAjustes";
import Icone from "../pecas/Icone";
import { adicionarParagrafo, LADO_DO_MAIS, vaoPerto, vaosDoTexto } from "./mais-entre-blocos";
import { ehRotulo, temEnunciado } from "./enunciado";
import { lacunaAoMover, MEIA_MARGEM, moverBloco, moverUmLugar, podeMover } from "./mover";
import { estaDeitado } from "./pagina-deitada";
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
} from "./janelinha";
import { modeloNoBloco } from "./por-equacao";
import type { TitulosDoTrabalho } from "./titulos";
import { COLUNAS_PARADAS } from "../telas/moldura/useColunasQueAndam";
import { aoMudarDeTamanho, zoomDe } from "../pecas/zoom";

/** Quem pede para abrir os ajustes de fora (o quadro da barra). */
export class ControleDosAjustes extends EventTarget {
  alternar() {
    this.dispatchEvent(new Event("alternar"));
  }
}

/** O resultado de mudar "todos os iguais", dado pela tela do trabalho (que guarda as escolhas). */
/** "Todos os iguais": a tela muda as escolhas do trabalho. `marca`: o passo do Ctrl+Z (R6k-2), para o "Desfazer" do aviso. */
/** `junto` escreve no texto, no mesmo passo do Ctrl+Z, o que muda nele (a nota que se salva com os "Iguais" dela; R8e). */
export type MudarTodos = (elemento: string, escrita: Escrita, junto?: (tr: Transaction) => void) => { ok: true; avisos: string[]; marca?: number | null } | { ok: false; erro: string };

// ---------------------------------------------------------------------------
// O ⚙ na margem e a janelinha, ligados ao editor

interface JanelaAberta {
  indice: number;
  aplicarA: AplicarA;
  avisos: string[];
  erro: string | null;
}

/**
 * A alça e o ⚙ ficam lado a lado na margem, colados ao bloco (R8c, linha 23): cada um com 24 px de largura (a área de clique de
 * 24 × 24 px, M-76), e os dois cabem na margem mínima de 50 px (`MARGEM_MINIMA`): 24 + 24 + a folga de 2 px até o bloco.
 */
const LARGURA_DA_ALCA_E_DO_ENGRENAGEM = 24;
const FOLGA_DA_MARGEM = 2;
/** Onde ficam a alça e o ⚙ (o `left` de cada um) para um bloco que começa em `esquerda`: lado a lado, sem um cobrir o outro, e dentro
 *  da margem mínima de 50 px (R8c, linha 23). */
export function lugaresDaAlcaEDoEngrenagem(esquerda: number): { alca: number; engrenagem: number } {
  const l = LARGURA_DA_ALCA_E_DO_ENGRENAGEM;
  return { alca: Math.max(0, esquerda - l * 2 - FOLGA_DA_MARGEM), engrenagem: Math.max(l, esquerda - l - FOLGA_DA_MARGEM) };
}

/** Meia linha do texto a 100%. */
const MEIA_LINHA = 15;
/** Quanto a alça, o ⚙ e a etiqueta descem com o zoom do texto (R20b): eles não crescem, e a primeira linha do bloco, sim. */
export const descidaPeloZoom = (zoom: number): number => MEIA_LINHA * (zoom - 1);

/** A posição de um bloco do topo do texto, dentro da folha que rola. */
function medirBloco(editor: EditorTipTap, folha: HTMLElement, indice: number): { top: number; left: number } | null {
  const doc = editor.state.doc;
  if (indice < 0 || indice >= doc.childCount) return null;
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
  const el = editor.view.nodeDOM(pos) as HTMLElement | null;
  if (!el?.getBoundingClientRect) return null;
  const r = el.getBoundingClientRect();
  const f = folha.getBoundingClientRect();
  // Numa página deitada, o bloco fica para dentro da folha: a alça e o ⚙ continuam na margem do texto (R26a).
  const esquerda = estaDeitado(doc.child(indice)) ? colunaDoTexto(editor).esquerda : r.left;
  return { top: r.top - f.top + folha.scrollTop + descidaPeloZoom(zoomDe(editor.view.dom)), left: esquerda - f.left + folha.scrollLeft };
}

/** Onde fica o "+" e a linha dele: à esquerda do texto, no lugar do ⚙, no meio do vão. Na medida da folha que rola. */
function medirVao(editor: EditorTipTap, folha: HTMLElement, indice: number): { meio: number; esquerda: number; largura: number } | null {
  const vao = vaosDoTexto(editor).find((v) => v.indice === indice);
  if (!vao) return null;
  const { esquerda, largura } = colunaDoTexto(editor);
  const f = folha.getBoundingClientRect();
  return { meio: (vao.de + vao.ate) / 2 - f.top + folha.scrollTop, esquerda: esquerda - f.left + folha.scrollLeft, largura };
}

/** A coluna do texto na tela, com os 8 px de folga que os blocos têm de cada lado (mais, com o zoom). */
function colunaDoTexto(editor: EditorTipTap): { esquerda: number; largura: number; texto: number } {
  const el = editor.view.dom as HTMLElement;
  const r = el.getBoundingClientRect();
  const estilo = getComputedStyle(el);
  const zoom = zoomDe(el);
  const folga = (v: string) => (parseFloat(v) || 0) * zoom;
  const texto = r.left + folga(estilo.paddingLeft);
  return { esquerda: texto - 8 * zoom, largura: r.width - folga(estilo.paddingLeft) - folga(estilo.paddingRight) + 16 * zoom, texto };
}

/** Algo aberto por cima do texto (uma janelinha, um menu, a lista do "@", uma janela): o "+" espera. */
const algoAberto = () => !!document.querySelector(`:is(.ap-janelinha, .ap-menu, [aria-modal="true"])${FORA_DA_COPIA}`);

/** Qual bloco do topo está na altura `y` (da tela): o primeiro cujo fim, mais meia margem, ainda passa de y. */
function blocoNaAltura(editor: EditorTipTap, y: number): number | null {
  const doc = editor.state.doc;
  const meia = MEIA_MARGEM * zoomDe(editor.view.dom);
  let pos = 0;
  for (let i = 0; i < doc.childCount; i++) {
    const el = editor.view.nodeDOM(pos) as HTMLElement | null;
    pos += doc.child(i).nodeSize;
    if (!el?.getBoundingClientRect) continue;
    const r = el.getBoundingClientRect();
    if (y < r.top - meia) return null;
    // O rótulo de um enunciado não tem alça nem ⚙: são os do primeiro bloco dele, que levam o enunciado todo (R27c).
    if (y < r.bottom + meia) return ehRotulo(doc.child(i)) ? i + 1 : i;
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
  /** O vão perto do mouse, com ele na margem: o "+" põe um parágrafo antes do bloco deste número. */
  const [vao, setVao] = useState<number | null>(null);
  const [noMais, setNoMais] = useState(false);
  const edicao = useEdicaoDoModelo();
  const engrenagem = useRef<HTMLButtonElement>(null);
  // Durante o arrastar, o bloco sob o mouse não vira o alvo (a alça fica no bloco que se arrasta).
  const { arrasto, iniciar, emCurso: emArrasto } = useArrastar(editor, folha);

  // Cada mudança no texto, no tamanho da janela ou no que vem acima do texto (a
  // Abertura, que cresce ao escrever ou ao pôr um bloco) mexe no lugar dos blocos.
  useEffect(() => {
    editor.on("transaction", refazer);
    window.addEventListener("resize", refazer);
    const area = folha.current;
    area?.addEventListener(COLUNAS_PARADAS, refazer);
    const pararDeOuvir = aoMudarDeTamanho(refazer);
    const tamanhos = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => refazer());
    if (tamanhos && folha.current) for (const filho of Array.from(folha.current.children)) tamanhos.observe(filho);
    return () => {
      editor.off("transaction", refazer);
      window.removeEventListener("resize", refazer);
      area?.removeEventListener(COLUNAS_PARADAS, refazer);
      pararDeOuvir();
      tamanhos?.disconnect();
    };
  }, [editor, folha]);

  // Com a janelinha aberta, o contorno também fica no bloco dela, e não segue o mouse (R14f).
  const indiceDaJanela = useRef<number | null>(null);
  indiceDaJanela.current = janela?.indice ?? null;
  useEffect(() => {
    if (!janela) return;
    destacar(editor.view, { sobre: janela.indice });
    return () => {
      if (!editor.isDestroyed) destacar(editor.view, { sobre: null });
    };
  }, [editor, janela]);

  // Ao escrever, a margem fica vazia até o mouse andar de verdade (R14g).
  const escrevendo = useRef(false);
  // R20a: a moldura do bloco também sai ao escrever (o estado, para redesenhar quando o mouse a traz de volta).
  const [escrito, setEscrito] = useState(false);
  const doMouse = useRef({ x: -1, y: -1 });
  useEffect(() => {
    const aoMudar = ({ transaction }: { transaction: Transaction }) => {
      if (!transaction.docChanged || emArrasto.current) return;
      escrevendo.current = true;
      // A moldura só sai com o que a pessoa escreve: não com o que o programa ajusta sozinho (fora do Ctrl+Z), com a janelinha
      // do ⚙ nem com a alça.
      if (transaction.getMeta("addToHistory") !== false && indiceDaJanela.current === null && !document.activeElement?.closest("[data-ajustes]")) setEscrito(true);
      setPassando(null);
      setVao(null);
      setNoMais(false);
    };
    editor.on("transaction", aoMudar);
    return () => void editor.off("transaction", aoMudar);
  }, [editor, emArrasto]);

  // O bloco sob o mouse. Pela altura, e não pelo alvo do mouse: o ⚙ fica na margem, fora do texto.
  useEffect(() => {
    const el = folha.current;
    if (!el) return;
    let quadro = 0;
    const mover = (ev: MouseEvent) => {
      // O texto que anda debaixo de um mouse parado também dispara este evento: enquanto se escreve, não conta.
      // Sem lugar ainda conhecido (o ponteiro já estava ali quando o trabalho abriu), o primeiro evento só o anota.
      const parado = doMouse.current.x < 0 || (ev.clientX === doMouse.current.x && ev.clientY === doMouse.current.y);
      doMouse.current = { x: ev.clientX, y: ev.clientY };
      if (emArrasto.current || (escrevendo.current && parado)) return;
      escrevendo.current = false;
      setEscrito(false);
      const alvoDoMouse = ev.target as Element | null;
      if (alvoDoMouse?.closest?.(".mais-entre-blocos")) return;
      const naAlcaOuNoEngrenagem = !!alvoDoMouse?.closest?.("[data-ajustes]");
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        if (editor.isDestroyed || emArrasto.current || escrevendo.current) return;
        const podeOMais = ev.buttons === 0 && editor.isEditable && ev.clientX < colunaDoTexto(editor).texto && !algoAberto();
        setVao(podeOMais ? (vaoPerto(vaosDoTexto(editor), ev.clientY)?.indice ?? null) : null);
        if (naAlcaOuNoEngrenagem) return;
        const indice = blocoNaAltura(editor, ev.clientY);
        setPassando(indice);
        // O contorno tracejado e a etiqueta do bloco sob o mouse (só desenho).
        if (indiceDaJanela.current === null) destacar(editor.view, { sobre: indice });
      });
    };
    const sair = () => {
      cancelAnimationFrame(quadro);
      if (emArrasto.current) return;
      setPassando(null);
      setVao(null);
      setNoMais(false);
      if (!editor.isDestroyed && indiceDaJanela.current === null) destacar(editor.view, { sobre: null });
    };
    el.addEventListener("mousemove", mover);
    el.addEventListener("mouseleave", sair);
    return () => {
      cancelAnimationFrame(quadro);
      el.removeEventListener("mousemove", mover);
      el.removeEventListener("mouseleave", sair);
    };
  }, [editor, folha, emArrasto]);

  const doCursor = () => {
    const i = editor.state.selection.$from.index(0);
    return ehRotulo(editor.state.doc.maybeChild(i)) ? i + 1 : i;
  };
  const abrirPara = (indice: number) => {
    const b = blocoAjustavel(editor.state.doc.maybeChild(indice));
    // O ⚙ muda só o bloco dele; no Editor de modelo não há "só este": tudo muda o modelo.
    if (b) setJanela({ indice, aplicarA: edicao ? "todos" : "este", avisos: [], erro: null });
  };
  const fechar = () => {
    setJanela(null);
    // Sem rolar (R14f): a janelinha também fecha porque a pessoa rolou a tela, e voltar ao cursor desfaria a rolagem.
    editor.commands.focus(null, { scrollIntoView: false });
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

  // Com a janelinha aberta, o bloco em destaque é o dela até ela fechar (R14f). O mouse que entra na janelinha sai da folha, e o
  // alvo passava a ser o bloco do cursor: o ⚙, em que a janelinha se prende, mudava de bloco, e ela pulava atrás dele.
  const alvo = arrasto?.de ?? janela?.indice ?? (passando !== null && podeMover(doc.maybeChild(passando)) ? passando : doCursor());
  const blocoDoAlvo = blocoAjustavel(doc.maybeChild(alvo));
  const lugarDoAlvo = folha.current && podeMover(doc.maybeChild(alvo)) ? medirBloco(editor, folha.current, alvo) : null;
  // O ⚙ de um bloco diferente do modelo (com um "só este") fica em `mudou` (mel escuro), sem fundo e sem ponto (R6b).
  const blocoDiferente = Object.keys((doc.maybeChild(alvo)?.attrs.excecoes as Record<string, string> | null | undefined) ?? {}).length > 0;
  const modelo = titulos.modelo;
  // Sem o mouse em nenhum bloco, a alça e o ⚙ ficam no bloco do cursor, invisíveis: é onde o Tab os acha.
  // R20a: com "Ver elementos" ou mais de um bloco selecionado, escrever não esconde nada.
  const sempreAVista = destaqueAtual(editor.state).verTudo || blocosDaSelecao(editor.state).length > 1;
  const semMoldura = escrito && !sempreAVista && !janela;
  const aVista = !!arrasto || !!janela || (passando !== null && alvo === passando && !noMais) || (escrito && sempreAVista);
  const lugarDoVao = vao !== null && !janela && !arrasto && folha.current ? medirVao(editor, folha.current, vao) : null;

  const jaSaiu = useRef(false);
  useEffect(() => {
    const el = folha.current;
    if (!el) return;
    if (semMoldura) {
      jaSaiu.current = true;
      el.dataset.moldura = "fora";
      return;
    }
    if (!jaSaiu.current) return;
    jaSaiu.current = false;
    el.dataset.moldura = "volta";
    const fim = window.setTimeout(() => delete el.dataset.moldura, 200);
    return () => window.clearTimeout(fim);
  }, [semMoldura, folha]);

  // "Só este" lê e escreve pelo que vale neste bloco (o parágrafo depois de uma equação pode não ter recuo).
  const doBloco = janela && modelo && janela.aplicarA === "este" ? modeloNoBloco(doc, janela.indice, modelo) : modelo;

  const escolher = (escrita: Escrita, todosEm?: string) => {
    if (!janela || !bloco || !doBloco) return;
    if (todosEm) {
      const r = aoMudarTodos(todosEm, escrita);
      return setJanela({ ...janela, erro: r.ok ? null : r.erro, avisos: r.ok ? r.avisos : [] });
    }
    if (janela.aplicarA === "este") {
      const r = escreverSoEste(doBloco, bloco, escrita);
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

  /** Sobe ou desce o bloco um lugar. */
  const moverUm = (indice: number, sentido: "cima" | "baixo") => {
    const lacuna = lacunaAoMover(indice, editor.state.doc.childCount, sentido);
    // Com enunciados no texto (R27c), o bloco passa por um enunciado inteiro de uma vez.
    const tr = temEnunciado(editor.state.doc) ? moverUmLugar(editor.state, indice, indice, sentido) : lacuna === null ? null : moverBloco(editor.state, indice, lacuna);
    if (!tr) return;
    editor.view.dispatch(tr);
    // O cursor foi para o bloco movido: ele passa a ser o alvo da alça (que está com o foco) e do ⚙.
    setPassando(null);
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
          data-escondida={aVista ? undefined : ""}
          style={{ top: lugarDoAlvo.top, left: lugaresDaAlcaEDoEngrenagem(lugarDoAlvo.left).alca }}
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
          <Icone nome="mover" tamanho={18} />
        </button>
      )}
      {lugarDoAlvo && blocoDoAlvo && !arrasto && (
        <button
          type="button"
          ref={engrenagem}
          className="engrenagem"
          data-ajustes=""
          data-escondida={aVista ? undefined : ""}
          data-diferente={blocoDiferente ? "" : undefined}
          style={{ top: lugarDoAlvo.top, left: lugaresDaAlcaEDoEngrenagem(lugarDoAlvo.left).engrenagem }}
          aria-label={`Ajustes: ${nomeDoBloco(blocoDoAlvo)} (${ATALHO_DOS_AJUSTES.texto})`}
          data-dica={`Ajustes ${desteBloco(blocoDoAlvo)} (${ATALHO_DOS_AJUSTES.texto})`}
          onMouseDown={(ev) => ev.preventDefault()}
          onClick={() => (janela?.indice === alvo ? fechar() : abrirPara(alvo))}
        >
          <Icone nome="configurar" tamanho={18} />
        </button>
      )}
      {lugarDoVao && (
        <button
          type="button"
          className="mais-entre-blocos"
          // Só com o mouse: pelo teclado, o Enter no fim do bloco faz o mesmo.
          tabIndex={-1}
          style={{ top: lugarDoVao.meio - LADO_DO_MAIS / 2, left: lugaresDaAlcaEDoEngrenagem(lugarDoVao.esquerda).engrenagem }}
          aria-label="Adicionar um parágrafo aqui"
          onMouseEnter={() => setNoMais(true)}
          onMouseLeave={() => setNoMais(false)}
          onMouseDown={(ev) => ev.preventDefault()}
          onClick={() => vao !== null && adicionarParagrafo(editor, vao)}
        >
          <Icone nome="novo" tamanho={18} />
        </button>
      )}
      {lugarDoVao && noMais && <div className="linha-do-mais" aria-hidden="true" style={{ top: lugarDoVao.meio - 1.5, left: lugarDoVao.esquerda, width: lugarDoVao.largura }} />}
      {arrasto?.linha && <div className="linha-de-soltura" aria-hidden="true" style={{ top: arrasto.linha.top, left: arrasto.linha.left, width: arrasto.linha.largura }} />}
      {janela && bloco && doBloco && (
        <JanelinhaDeAjustes
          nome={nomeDoBloco(bloco)}
          ancora={{
            get current() {
              // O ⚙ do bloco; se ele saiu da margem (o mouse foi para outro bloco), o próprio bloco.
              return engrenagem.current ?? (editor.view.nodeDOM(posDoBloco(editor.state.doc, janela.indice)) as Element | null);
            },
          }}
          devolverFoco={{ current: editor.view.dom as HTMLElement }}
          linhas={linhasDoEngrenagem(linhasDaJanelinha(doBloco, titulos.tipo, bloco, janela.aplicarA), bloco)}
          aoEscolher={escolher}
          excecoes={edicao ? [] : excecoesDoBloco(bloco)}
          soEste={!edicao && janela.aplicarA === "este"}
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
