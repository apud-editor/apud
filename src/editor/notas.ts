// A nota de rodapé dentro do editor: o que a janela da nota está fazendo e
// como a nota entra, troca e sai do texto. Funções puras sobre o estado do
// editor (ProseMirror), para poderem ser testadas sem navegador.

import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { NO_DA_NOTA, blocosDoEditor, editorDosBlocos, normalizar } from "../documento/tiptap";
import { ehCitacao, ehFormula, ehNota, ehReferenciaCruzada, ehTexto, type Citacao, type Excecoes, type NotaDeRodape, type ReferenciaCruzada, type TrechoDaNota } from "../documento/modelo";
import { formulaEmTexto } from "../equacoes/texto";
import { lugarNaLegenda } from "./partes-da-figura";
import type { CitacaoMontada } from "../citacoes/motor";
import { chamadaColaNaPalavra, textoDoPedacoNoAviso } from "../citacoes/sobrescrito";
import { pedacosDaNota } from "../citacoes/notas";

export interface EstadoDaJanelaDaNota {
  aberta: boolean;
  /** Sobe a cada abertura: a janela começa do zero toda vez. */
  chave: number;
  /** "inserir": nota nova. "editar": uma que já está no texto. */
  modo: "inserir" | "editar";
  /** Onde a nota nova entra, ou onde está a que se edita. */
  de: number;
  ate: number;
  nota: NotaDeRodape | null;
  /** O "Continuar" do aviso "Nota não salva" (R8e): a janelinha volta como estava. */
  rascunho?: RascunhoDaNota;
}

/** O que a janelinha da nota tinha quando fechou sem gravar (R8e). */
export interface RascunhoDaNota {
  /** O campo, como o TipTap o descreve (o texto com as citações e as marcas). */
  conteudo: unknown;
  excecoes: Excecoes | undefined;
  mudouExcecoes: boolean;
  aplicarA: "este" | "todos";
  /** O que foi escolhido em "Iguais" e ainda não salvo. */
  todos: Array<[string, string]>;
}

const FECHADA: EstadoDaJanelaDaNota = { aberta: false, chave: 0, modo: "inserir", de: 0, ate: 0, nota: null };

export class ControleDaNota {
  estado: EstadoDaJanelaDaNota = FECHADA;
  private ouvintes = new Set<() => void>();

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaJanelaDaNota) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  abrirParaInserir(de: number, ate = de, rascunho?: RascunhoDaNota) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, modo: "inserir", de, ate, nota: null, ...(rascunho ? { rascunho } : {}) });
  }

  abrirParaEditar(pos: number, nota: NotaDeRodape, rascunho?: RascunhoDaNota) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, modo: "editar", de: pos, ate: pos + 1, nota, ...(rascunho ? { rascunho } : {}) });
  }

  fechar() {
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }
}

/** Coloca a nota no ponto de..ate e leva o cursor para depois dela. */
export function inserirNota(state: EditorState, de: number, ate: number, nota: NotaDeRodape): Transaction {
  const no = state.schema.nodes[NO_DA_NOTA].create({ dados: nota });
  const [la, fim] = lugarNaLegenda(state.doc, de, ate);
  const tr = state.tr.replaceWith(la, fim, no);
  return tr.setSelection(Selection.near(tr.doc.resolve(la + no.nodeSize), 1)).scrollIntoView();
}

/**
 * Troca o texto da nota que está em pos. Com null, apaga a nota. Devolve null
 * se pos não tem uma nota. As exceções "só esta" (etapa 3d) ficam como estavam,
 * a não ser que a nota nova diga as dela (o campo `excecoes`, mesmo vazio).
 */
export function trocarNota(state: EditorState, pos: number, nota: NotaDeRodape | null): Transaction | null {
  const no = state.doc.nodeAt(pos);
  if (no?.type.name !== NO_DA_NOTA) return null;
  if (nota === null) {
    const tr = state.tr.delete(pos, pos + no.nodeSize);
    return tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), -1)).scrollIntoView();
  }
  const antiga = no.attrs.dados as NotaDeRodape | null;
  const dados: NotaDeRodape = "excecoes" in nota || !antiga?.excecoes ? { ...nota } : { ...nota, excecoes: antiga.excecoes };
  if (dados.excecoes === undefined) delete dados.excecoes;
  return state.tr.setNodeMarkup(pos, undefined, { dados }).scrollIntoView();
}

/**
 * Põe na transação `tr` a nota que se salva (R8e): a nova entra em de..ate; a que se edita troca o texto. É o que vai
 * junto, no mesmo passo do Ctrl+Z, com os "Iguais" escolhidos na janelinha. Devolve false se a nota sumiu do lugar.
 */
export function notaNaTransacao(tr: Transaction, modo: "inserir" | "editar", de: number, ate: number, nota: NotaDeRodape): boolean {
  if (modo === "inserir") {
    const no = tr.doc.type.schema.nodes[NO_DA_NOTA].create({ dados: nota });
    const [la, fim] = lugarNaLegenda(tr.doc, de, ate);
    tr.replaceWith(la, fim, no);
    tr.setSelection(Selection.near(tr.doc.resolve(la + no.nodeSize), 1)).scrollIntoView();
    return true;
  }
  const no = tr.doc.nodeAt(de);
  if (no?.type.name !== NO_DA_NOTA) return false;
  const antiga = no.attrs.dados as NotaDeRodape | null;
  const dados: NotaDeRodape = "excecoes" in nota || !antiga?.excecoes ? { ...nota } : { ...nota, excecoes: antiga.excecoes };
  if (dados.excecoes === undefined) delete dados.excecoes;
  tr.setNodeMarkup(de, undefined, { dados }).scrollIntoView();
  return true;
}

/** Se a seleção é uma nota (depois de um clique ou de setas), onde ela está. */
export function notaSelecionada(state: EditorState): { pos: number; nota: NotaDeRodape } | null {
  const s = state.selection;
  if (!(s instanceof NodeSelection) || s.node.type.name !== NO_DA_NOTA || !s.node.attrs.dados) return null;
  return { pos: s.from, nota: s.node.attrs.dados as NotaDeRodape };
}

// ---------------------------------------------------------------------------
// O campo de texto da janela é um editorzinho de um parágrafo só. Estas duas
// funções levam a nota para ele e de volta, com a mesma conversão do editor
// grande (negrito, itálico, sublinhado, sobrescrito e subscrito e, desde a 14c, as citações e as
// referências cruzadas).

export function notaParaCampo(nota: NotaDeRodape | null) {
  return editorDosBlocos([{ tipo: "paragrafo", trechos: nota?.trechos ?? [] }]);
}

/**
 * Lê o que a pessoa escreveu no campo. Se ela colou mais de um parágrafo, eles
 * se juntam num só (a nota é um parágrafo). Devolve null se a nota ficou vazia.
 * A citação e a referência cruzada ficam (14c); uma nota dentro de outra, não.
 */
export function campoParaNota(json: Parameters<typeof blocosDoEditor>[0]): NotaDeRodape | null {
  const trechos: TrechoDaNota[] = [];
  for (const bloco of blocosDoEditor(json)) {
    if (bloco.tipo !== "paragrafo") continue;
    const daNota = bloco.trechos.filter((t): t is TrechoDaNota => !ehNota(t));
    if (!daNota.some((t) => !ehTexto(t) || t.texto.trim())) continue;
    if (trechos.length) trechos.push({ texto: " " });
    trechos.push(...daNota);
  }
  return trechos.length ? { trechos: normalizar(trechos) as TrechoDaNota[] } : null;
}

/**
 * O que o Esc faz na janela da nota (17e-B): com texto escrito, guarda a nota e fecha (como "Inserir nota" ou
 * "Salvar"; o Ctrl+Z, de volta no texto, tira a nota ou desfaz a mudança); sem texto, só fecha. Quem quer descartar o
 * que escreveu usa o botão "Cancelar". Numa nota que já existia e não mudou, também só fecha: não há o que guardar.
 */
export function oQueFazOEsc(escrita: NotaDeRodape | null, original: NotaDeRodape | null, mudouExcecoes: boolean): "guardar" | "fechar" {
  if (!escrita) return "fechar";
  if (original && !mudouExcecoes && JSON.stringify(original.trechos) === JSON.stringify(escrita.trechos)) return "fechar";
  return "guardar";
}

/**
 * O texto da nota como sai (14c), para a dica do número da nota no texto: a
 * citação como o motor a montou ("(Silva, 2020)", "¹") e a referência cruzada
 * como o Apud a escreve ("Tabela 2"). Até a primeira montagem, a citação sai
 * na forma simples (`descrever`).
 */
export function textoDaNota(
  nota: NotaDeRodape | null,
  montadas: readonly CitacaoMontada[] = [],
  referencia: (r: ReferenciaCruzada) => string = () => "",
  descrever: (c: Citacao) => string = () => "[citação]",
): string {
  if (!nota) return "";
  let k = 0;
  let texto = "";
  for (const t of nota.trechos) {
    if (ehCitacao(t)) {
      const m = montadas[k++];
      if (!m) texto += descrever(t.citacao);
      else {
        // A chamada que começa sobrescrita (o número) cola na palavra de antes, como no PDF.
        if (chamadaColaNaPalavra(m.pedacos, texto)) texto = texto.trimEnd();
        texto += m.pedacos.map(textoDoPedacoNoAviso).join("");
        // No sistema de notas (14d), a citação de dentro da nota sai na forma da nota, no lugar.
        if (m.nota && m.nota.numero === undefined) texto += pedacosDaNota(m.nota).map(textoDoPedacoNoAviso).join("");
      }
    } else if (ehReferenciaCruzada(t)) texto += referencia(t.referenciaCruzada);
    else if (ehFormula(t)) texto += formulaEmTexto(t.formula);
    else texto += t.texto;
  }
  return texto;
}

/** Um pedaço do texto da nota como a tela o mostra, para o Localizar (R8d): o texto de um trecho (com o índice dele, para a troca)
 *  ou uma citação, referência cruzada ou fórmula de dentro da nota (que não se trocam). A fórmula se acha pelo código. */
export type PedacoDaNotaNaBusca = { texto: string; trecho: number } | { texto: string; trecho: null; peca: "citacao" | "referencia" | "formula" };

/** O texto da nota em pedaços, na ordem, como `textoDaNota` o junta. */
export function pedacosDaNotaNaBusca(
  nota: NotaDeRodape | null,
  montadas: readonly CitacaoMontada[] = [],
  referencia: (r: ReferenciaCruzada) => string = () => "",
  descrever: (c: Citacao) => string = () => "[citação]",
): PedacoDaNotaNaBusca[] {
  if (!nota) return [];
  let k = 0;
  return nota.trechos.map((t, i): PedacoDaNotaNaBusca => {
    if (ehCitacao(t)) {
      const m = montadas[k++];
      if (!m) return { texto: descrever(t.citacao), trecho: null, peca: "citacao" };
      let texto = m.pedacos.map(textoDoPedacoNoAviso).join("");
      if (m.nota && m.nota.numero === undefined) texto += pedacosDaNota(m.nota).map(textoDoPedacoNoAviso).join("");
      return { texto, trecho: null, peca: "citacao" };
    }
    if (ehReferenciaCruzada(t)) return { texto: referencia(t.referenciaCruzada), trecho: null, peca: "referencia" };
    if (ehFormula(t)) return { texto: t.formula, trecho: null, peca: "formula" };
    return { texto: t.texto, trecho: i };
  });
}

/** A nota tem uma citação ou referência cruzada com aviso (14c): "grave" quando uma obra ou ilustração foi apagada. */
export function avisoDaNota(nota: NotaDeRodape | null, montadas: readonly CitacaoMontada[], apagada: (r: ReferenciaCruzada) => boolean): "grave" | "aviso" | null {
  if (!nota) return null;
  const avisos = montadas.flatMap((m) => m.avisos);
  if (avisos.some((a) => a.tipo === "referencia-apagada") || nota.trechos.some((t) => ehReferenciaCruzada(t) && apagada(t.referenciaCruzada))) return "grave";
  return avisos.length ? "aviso" : null;
}
