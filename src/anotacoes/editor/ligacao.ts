// O editor e a loja das anotações (R15c). A cada mudança, os blocos vão para a loja na hora, e o que ela fez com eles volta
// para o editor: uma citação nova que entrou na página da obra, a anotação que passou a ser só desta página, o que mudou em
// outra página. O que volta não entra no Ctrl+Z e não tira o cursor do lugar.
//
// Sem esta volta, a próxima tecla entregaria o bloco como ele era, e a loja criaria a mesma citação outra vez na obra.

import type { Editor } from "@tiptap/core";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { ComoMudou, LojaDasAnotacoes } from "../guardada";
import { novoCodigo, type BlocoDaAnotacao, type DonoDaPagina, type ObraDaAnotacao } from "../modelo";
import { conteudoDo } from "../mudancas";
import { blocosDeCima } from "./codigos";
import { porOQueALojaDiz } from "./comandos";
import { blocosDoDoc, linhaVazia, noDoBloco } from "./conversao";

/** O que a loja devolve. As outras partes do editor não respondem a isto como a algo que a pessoa fez. */
export const DA_LOJA = "daLoja";
/** As anotações recortadas da página de uma obra que esta mudança cola aqui. */
export const RECORTADAS = "recortadas";

const semNada = (b: BlocoDaAnotacao): boolean => {
  if (b.tipo === "divisoria") return true;
  const c = b.tipo === "aparece" ? b.copia : b;
  return c.tipo === "citacao" ? ![...c.trecho, ...(c.comentario ?? [])].some((t) => t.texto.trim()) : !c.texto.some((t) => t.texto.trim());
};
/** Nada escrito: só linhas vazias, divisórias e citações sem trecho. */
export const nadaEscrito = (blocos: readonly BlocoDaAnotacao[]) => blocos.every(semNada);

const chaves = new WeakMap<BlocoDaAnotacao, string>();
/** Tudo o que um bloco diz e a que se liga, para comparar. */
const chave = (b: BlocoDaAnotacao): string => {
  let c = chaves.get(b);
  if (c === undefined) {
    const nome = b.tipo === "divisoria" ? undefined : b.obra?.nome;
    c = JSON.stringify(
      b.tipo === "divisoria"
        ? [b.codigo]
        : [b.codigo, b.tipo === "aparece" ? ["aparece", b.anotacao, conteudoDo(b.copia)] : [b.soltaDe ?? null, conteudoDo(b)], b.obra?.codigo, nome?.autores, nome?.ano, nome?.titulo],
    );
    chaves.set(b, c);
  }
  return c;
};
const mesmoBloco = (a: BlocoDaAnotacao, b: BlocoDaAnotacao) => a === b || chave(a) === chave(b);

/** A mudança que leva o texto do editor ao que a loja diz, ou nulo se já é igual. */
export function doQueALojaDiz(estado: EditorState, blocos: readonly BlocoDaAnotacao[]): Transaction | null {
  const daLoja = new Map(blocos.map((b) => [b.codigo, b]));
  const naTela = blocosDoDoc(estado.doc, (c) => daLoja.has(c));
  const { schema } = estado;
  // Cada bloco como o editor o escreveria: um texto guardado em mais pedaços do que precisa não é uma diferença.
  const certos = blocos.map((b, i) => {
    const agora = naTela[i];
    if (agora && mesmoBloco(agora, b)) return null;
    return noDoBloco(schema, b);
  });
  if (naTela.length === blocos.length && certos.every((c, i) => !c || mesmoBloco(naTela[i], blocosDoDoc(schema.topNodeType.create(null, c), () => true)[0]))) return null;
  const tr = estado.tr.setMeta("addToHistory", false).setMeta(DA_LOJA, true);
  // Os que ganharam outro código, no mesmo lugar.
  if (naTela.length === blocos.length) {
    const codigosDaTela = new Set(naTela.map((b) => b.codigo));
    blocosDeCima(estado.doc).slice(0, naTela.length).forEach(({ no, pos }, i) => {
      if (no.attrs.codigo !== blocos[i].codigo && !daLoja.has(no.attrs.codigo as string) && !codigosDaTela.has(blocos[i].codigo)) tr.setNodeAttribute(pos, "codigo", blocos[i].codigo);
    });
  }
  // O que saiu.
  for (const { no, pos } of blocosDeCima(tr.doc).slice(0, naTela.length).reverse()) if (!daLoja.has(no.attrs.codigo as string)) tr.delete(pos, pos + no.nodeSize);
  // O que entrou, mudou de lugar ou de conteúdo.
  let pos = 0;
  blocos.forEach((b) => {
    let agora = tr.doc.nodeAt(pos);
    if (agora?.attrs.codigo !== b.codigo) {
      const la = blocosDeCima(tr.doc).find((x) => x.pos > pos && x.no.attrs.codigo === b.codigo);
      if (la) tr.delete(la.pos, la.pos + la.no.nodeSize);
      tr.insert(pos, la?.no ?? noDoBloco(schema, b));
      agora = tr.doc.nodeAt(pos)!;
    }
    porOQueALojaDiz(tr, pos, noDoBloco(schema, b));
    pos += tr.doc.nodeAt(pos)!.nodeSize;
  });
  if (!tr.doc.childCount) tr.insert(0, linhaVazia(schema, novoCodigo("a")));
  return tr.docChanged ? tr : null;
}

export interface OpcoesDaLigacao {
  /** A página, ou nulo enquanto ela só está na tela: ela nasce com a primeira letra. */
  pagina: string | null;
  dono: DonoDaPagina;
  aoNascer?: (pagina: string) => void;
  /** Uma citação escrita aqui, na página de um trabalho, entrou agora na página da obra dela. */
  aoIrParaAObra?: (obra: ObraDaAnotacao) => void;
}

export interface Ligacao {
  desligar(): void;
  /** A página nasceu por fora do texto (o título de uma página sem obra): o que se escrever vai para ela. */
  adotar(pagina: string): void;
}

/** Liga um editor a uma página da loja. */
export function ligarALoja(editor: Editor, loja: LojaDasAnotacoes, { pagina, dono, aoNascer, aoIrParaAObra }: OpcoesDaLigacao): Ligacao {
  let codigo = pagina;
  let entregue = editor.state.doc;
  let entregando = false;
  let nasceuAqui = false;
  /** As que já se avisou que foram para a obra: um Ctrl+Z e um refazer não avisam de novo. */
  const avisadas = new Set<string>();

  /** No meio de um acento ou de uma letra que ainda se monta (o "´" antes do "é"), mexer no texto a repetiria. Espera acabar. */
  const montandoALetra = () => !editor.isDestroyed && editor.view.composing;

  const receber = () => {
    if (!codigo || editor.isDestroyed || montandoALetra()) return;
    const daLoja = loja.atual()?.get(codigo);
    // A página não está mais lá: foi apagada, ou só tinha uma citação que saiu num Ctrl+Z da página do trabalho. O que se
    // escrever aqui agora faz nascer outra.
    if (!daLoja) codigo = null;
    const tr = doQueALojaDiz(editor.state, daLoja?.blocos ?? []);
    if (tr) editor.view.dispatch(tr);
    entregue = editor.state.doc;
  };

  /** `aoSair`: a pessoa trocou de página no meio de uma letra, e não há mais o que esperar. */
  const entregar = (transacoes: readonly Transaction[], aoSair = false) => {
    const doc = editor.state.doc;
    if (doc === entregue || entregando || (montandoALetra() && !aoSair) || transacoes.some((t) => t.getMeta(DA_LOJA))) return;
    entregando = true;
    entregue = doc;
    try {
      if (!codigo) {
        const blocos = blocosDoDoc(doc);
        if (nadaEscrito(blocos)) return;
        codigo = loja.criarPagina(dono, blocos)?.codigo ?? null;
        if (!codigo) return;
        nasceuAqui = true;
        if (!aoSair) aoNascer?.(codigo);
      } else {
        const guardados = new Set(loja.atual()?.get(codigo)?.blocos.map((b) => b.codigo));
        const como: ComoMudou = {};
        for (const t of transacoes) {
          const recortadas = t.getMeta(RECORTADAS) as ReadonlySet<string> | undefined;
          if (recortadas?.size) como.recortadas = recortadas;
          // O Ctrl+Z (e não o de refazer), como o plugin do histórico o marca.
          const historico = t.getMeta("history$") as { redo?: boolean } | undefined;
          if (historico && !historico.redo) como.desfazendo = true;
        }
        loja.mudarBlocos(codigo, blocosDoDoc(doc, (c) => guardados.has(c)), como);
      }
    } finally {
      entregando = false;
    }
    if (aoSair) return;
    if (aoIrParaAObra && dono.tipo === "trabalho") {
      const eram = new Set(blocosDeCima(doc).flatMap(({ no }) => (no.type.name === "citacao" && no.attrs.obra && !no.attrs.anotacao ? [no.attrs.codigo as string] : [])));
      const foram = eram.size ? (loja.atual()?.get(codigo)?.blocos ?? []).filter((b) => b.tipo === "aparece" && eram.has(b.codigo) && !avisadas.has(b.codigo)) : [];
      for (const b of foram) avisadas.add(b.codigo);
      const primeira = foram[0];
      if (primeira?.tipo === "aparece") aoIrParaAObra(primeira.obra);
    }
    receber();
  };

  const aoMudar = ({ transaction, appendedTransactions = [] }: { transaction: Transaction; appendedTransactions?: Transaction[] }) => entregar([transaction, ...appendedTransactions]);
  editor.on("transaction", aoMudar);
  const parar = loja.ouvir(() => {
    if (!entregando) receber();
  });
  receber();
  // O que esperou a letra: o que se escreveu e o que mudou em outra página.
  const dom = editor.view.dom;
  let espera: ReturnType<typeof setTimeout> | undefined;
  const aoMontar = () => {
    clearTimeout(espera);
    // O editor acerta o texto dele logo depois de a letra ficar pronta.
    espera = setTimeout(() => {
      if (editor.isDestroyed || montandoALetra()) return;
      entregar([]);
      receber();
    }, 30);
  };
  dom.addEventListener("compositionend", aoMontar);
  const desligar = () => {
    clearTimeout(espera);
    dom.removeEventListener("compositionend", aoMontar);
    editor.off("transaction", aoMudar);
    entregar([], true);
    parar();
    // A página que nasceu nesta visita e ficou sem nada não fica.
    const c = codigo;
    const ficou = c ? loja.atual()?.get(c) : undefined;
    if (nasceuAqui && c && ficou && nadaEscrito(ficou.blocos) && !(ficou.dono.tipo === "ninguem" && ficou.dono.titulo.trim())) {
      loja.mudar((a) => {
        const semEla = new Map(a);
        semEla.delete(c);
        return { anotacoes: semEla, valor: null };
      });
    } else void loja.gravando();
  };
  return {
    desligar,
    adotar(nova) {
      if (codigo) return;
      codigo = nova;
      nasceuAqui = true;
      receber();
    },
  };
}
