// O algoritmo no editor (R27d-2): o que ele guarda e as teclas de quem escreve nele. É uma ilustração como o código: o título, as linhas,
// a fonte e a nota. As palavras em negrito estão em algoritmo-palavras.ts, e os números, os traços e o "fim", em algoritmo-desenho.ts.
//
// Cada passo é uma linha com o nível dela num atributo, sem listas dentro de listas. As contas dos níveis são as de algoritmo/linhas.ts,
// as mesmas do PDF e do Word: aqui elas só viram mudanças no documento.

import { Extension, Node } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Fragment } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState, type Selection, type Transaction } from "@tiptap/pm/state";
import { andarComALinha, comALinhaNoNivel, comOTab, fimDoQueEstaDentro, linhaQueElaContinua, niveisQueValem, NIVEL_MAXIMO } from "../algoritmo/linhas";
import { abreBloco, estaEmNegrito, palavrasDaLinha, papelDaLinha, type PapelDaLinha, type Peca } from "../algoritmo/palavras";
import { NO_DA_FONTE_DA_ILUSTRACAO, NO_DA_FORMULA, NO_DA_LINHA_DO_ALGORITMO, NO_DA_NOTA_DA_ILUSTRACAO, NO_DO_ALGORITMO, NO_DO_TITULO_DA_ILUSTRACAO } from "../documento/tiptap";
import { idiomaDoModelo } from "../modelos/enunciados";
import { desenhoDosAlgoritmos } from "./algoritmo-desenho";
import { faltamNaLinha, palavrasDoAlgoritmo, PRONTO, TERMINOU, type AsQueFaltam } from "./algoritmo-palavras";
import { atributoNaCopia, idNaCopia, simNaoNaCopia, tituloCurtoNaCopia } from "./copia-do-apud";
import { marcasDaCaixa } from "./enunciado";
import { codigoInteiro } from "../equacoes/ler";
import { formulaDoNo } from "./equacoes-no-texto";
import { sairParaOProximo } from "./fluidez";
import { andouNoHistorico } from "./historico-unico";
import { MARCA_DE_CODIGO } from "./marca-de-codigo";
import { novoIdDeIlustracao } from "./partes";
import type { TitulosDoTrabalho } from "./titulos";

// ---------------------------------------------------------------------------
// O que o bloco guarda

const BlocoDoAlgoritmo = Node.create({
  name: NO_DO_ALGORITMO,
  group: "block",
  content: `${NO_DO_TITULO_DA_ILUSTRACAO} ${NO_DA_LINHA_DO_ALGORITMO}+ ${NO_DA_FONTE_DA_ILUSTRACAO} ${NO_DA_NOTA_DA_ILUSTRACAO}`,
  isolating: true,
  defining: true,
  addAttributes() {
    return { id: idNaCopia, numerarLinhas: simNaoNaCopia("numerarLinhas", true), duasColunas: simNaoNaCopia("duasColunas"), fontePropria: simNaoNaCopia("fontePropria"), tituloCurto: tituloCurtoNaCopia };
  },
  parseHTML() {
    return [{ tag: "div[data-algoritmo]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, "data-algoritmo": "", class: "algoritmo" }, 0];
  },
});

const LinhaDoAlgoritmo = Node.create({
  name: NO_DA_LINHA_DO_ALGORITMO,
  content: "inline*",
  defining: true,
  addAttributes() {
    return { nivel: atributoNaCopia<number>("nivel", 0, (v) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= NIVEL_MAXIMO ? (v as number) : undefined)), id: idNaCopia };
  },
  parseHTML() {
    return [{ tag: "div[data-linha-do-algoritmo]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, "data-linha-do-algoritmo": "", class: "algoritmo-linha" }, 0];
  },
});

// ---------------------------------------------------------------------------
// A linha como as regras a leem

export const ehLinhaDoAlgoritmo = (no: NoPM | null | undefined): no is NoPM => no?.type.name === NO_DA_LINHA_DO_ALGORITMO;

/** Os pedaços de uma linha, com os tamanhos do editor. */
export function pecasDoNo(linha: NoPM): Peca[] {
  return linha.children.map((f) =>
    f.isText
      ? { texto: f.text!, tamanho: f.nodeSize, negrito: f.marks.some((m) => m.type.name === "bold"), codigo: f.marks.some((m) => m.type.name === MARCA_DE_CODIGO) }
      : f.type.name === NO_DA_FORMULA
        ? { tamanho: f.nodeSize, formula: codigoInteiro(formulaDoNo(f)) }
        : f.type.name === "hardBreak"
          ? { texto: " ", tamanho: 1 }
          : { tamanho: f.nodeSize },
  );
}

/** Sem nada que apareça: não sai e não conta. */
export const semNadaEscrito = (linha: NoPM): boolean => linha.children.every((f) => (f.isText && !f.text!.trim()) || f.type.name === "hardBreak");

export interface LinhaNoEditor {
  no: NoPM;
  pos: number;
}

/** As linhas de um algoritmo, com a posição de cada uma. */
export function linhasDoBloco(no: NoPM, pos: number): LinhaNoEditor[] {
  const saida: LinhaNoEditor[] = [];
  no.forEach((f, desvio) => void (ehLinhaDoAlgoritmo(f) && saida.push({ no: f, pos: pos + 1 + desvio })));
  return saida;
}

export const niveisDas = (linhas: readonly LinhaNoEditor[]): number[] => linhas.map((l) => l.no.attrs.nivel as number);
export const papeisDas = (linhas: readonly LinhaNoEditor[], idioma: string): PapelDaLinha[] => linhas.map((l) => papelDaLinha(pecasDoNo(l.no), idioma));

export interface AlgoritmoDoCursor {
  pos: number;
  no: NoPM;
  linhas: LinhaNoEditor[];
  /** A primeira e a última linha da seleção, e o lugar dela em cada uma. */
  i: number;
  j: number;
  de: number;
  ate: number;
}

/** O algoritmo em que a seleção está, com as duas pontas nas linhas dele, ou null. `comPeca`: vale também uma peça da linha (uma fórmula) selecionada. */
export function algoritmoDoCursor({ selection }: { selection: Selection }, comPeca = false): AlgoritmoDoCursor | null {
  const { $from, $to } = selection;
  if (!(selection instanceof TextSelection || (comPeca && selection instanceof NodeSelection)) || !ehLinhaDoAlgoritmo($from.parent) || !ehLinhaDoAlgoritmo($to.parent)) return null;
  const d = $from.depth - 1;
  if ($to.depth !== $from.depth || $from.before(d) !== $to.before(d)) return null;
  const no = $from.node(d);
  const pos = $from.before(d);
  const linhas = linhasDoBloco(no, pos);
  const qual = (onde: number) => linhas.findIndex((l) => l.pos === onde);
  return { pos, no, linhas, i: qual($from.before()), j: qual($to.before()), de: $from.parentOffset, ate: $to.parentOffset };
}

/** O que a primeira linha de um algoritmo vazio diz. */
export const DICA_DO_ALGORITMO_VAZIO = "Escreva o primeiro passo. Tab entra um nível, e Ctrl+Enter sai";

// ---------------------------------------------------------------------------
// Pôr

/**
 * O algoritmo vazio entra depois do bloco do cursor, ou no lugar do parágrafo vazio, e o cursor vai para a primeira linha: é ali que a
 * pessoa escreve primeiro, como no código.
 */
export function inserirAlgoritmo(estado: EditorState): Transaction {
  const { tr } = estado;
  const { $from, to } = tr.selection;
  const { nodes } = estado.schema;
  const topo = $from.depth ? $from.node(1) : null;
  const vazio = topo?.type.name === "paragraph" && !topo.content.size;
  const de = topo ? (vazio ? $from.before(1) : $from.after(1)) : to;
  const titulo = nodes[NO_DO_TITULO_DA_ILUSTRACAO].create();
  const no = nodes[NO_DO_ALGORITMO].create({ id: novoIdDeIlustracao(), ...marcasDaCaixa(topo) }, [titulo, nodes[NO_DA_LINHA_DO_ALGORITMO].create(), nodes[NO_DA_FONTE_DA_ILUSTRACAO].create(), nodes[NO_DA_NOTA_DA_ILUSTRACAO].create()]);
  tr.replaceWith(de, vazio ? $from.after(1) : de, no);
  const fim = de + no.nodeSize;
  if (!tr.doc.resolve(fim).nodeAfter) tr.insert(fim, nodes.paragraph.create());
  return tr.setSelection(TextSelection.create(tr.doc, de + 1 + titulo.nodeSize + 1)).scrollIntoView();
}

// ---------------------------------------------------------------------------
// As teclas

/** Muda só o nível das linhas em que ele é outro. (Trocar um atributo não muda as posições.) */
export function porNiveis(tr: Transaction, linhas: readonly LinhaNoEditor[], niveis: readonly number[]): Transaction {
  linhas.forEach((l, k) => void (l.no.attrs.nivel !== niveis[k] && tr.setNodeAttribute(l.pos, "nivel", niveis[k])));
  return tr;
}

const cursorEm = (tr: Transaction, pos: number) => tr.setSelection(TextSelection.create(tr.doc, pos)).scrollIntoView();

/**
 * O Enter: a linha seguinte, no mesmo nível, ou um nível para dentro depois da que abre um bloco. Num passo vazio, sai um nível; no nível
 * de fora, sai do algoritmo. `faltam` são as palavras que só agora acabaram ("senão" e Enter): contam para o nível.
 */
export function enterNoAlgoritmo(estado: EditorState, idioma: string): Transaction | null {
  const antes = algoritmoDoCursor(estado);
  if (!antes) return null;
  const tr = estado.tr;
  if (!estado.selection.empty) tr.deleteSelection();
  const a = algoritmoDoCursor(tr);
  if (!a) return tr.scrollIntoView();
  const { i, linhas } = a;
  const { no, pos } = linhas[i];
  const niveis = niveisDas(linhas);
  const nova = (nivel: number) => no.type.create({ nivel: Math.min(nivel, NIVEL_MAXIMO) });
  if (semNadaEscrito(no) && estado.selection.empty) {
    if (niveis[i] > 0) return porNiveis(tr, linhas, comALinhaNoNivel(niveis, i, niveis[i] - 1)).scrollIntoView();
    // O passo vazio some, a não ser que o algoritmo só tenha ele.
    const saida = sairParaOProximo(estado);
    if (!saida || linhas.length === 1) return saida?.scrollIntoView() ?? tr;
    return saida.delete(pos, pos + no.nodeSize).scrollIntoView();
  }
  // No começo da linha, a que nasce é a de cima: a escrita desce com o código dela, e quem a aponta continua certo.
  if (a.de === 0) return tr.insert(pos, nova(niveis[i])).scrollIntoView();
  const faltam = estado.selection.empty ? faltamNaLinha(antes, idioma) : null;
  const nivel = faltam?.nivel ?? niveis[i];
  if (faltam?.nivel !== undefined) porNiveis(tr, linhas, comALinhaNoNivel(niveis, i, faltam.nivel));
  const dentro = fimDoQueEstaDentro(niveis, i) > i + 1 || abre(no.cut(0, a.de), idioma, faltam);
  tr.split(tr.selection.from, 1, [{ type: no.type, attrs: { nivel: Math.min(nivel + (dentro ? 1 : 0), NIVEL_MAXIMO), id: null } }]);
  return tr.setMeta(TERMINOU, true).scrollIntoView();
}

/** A linha abre um bloco, contando as palavras em negrito e as que o Enter acabou de completar. */
function abre(linha: NoPM, idioma: string, faltam: AsQueFaltam | null): boolean {
  const pecas = pecasDoNo(linha);
  if (papelDaLinha(pecas, idioma).abre) return true;
  if (!faltam?.novas.length) return false;
  const nova = (p: { de: number; ate: number }) => faltam.novas.some((n) => n.de === p.de && n.ate === p.ate);
  return abreBloco(pecas, palavrasDaLinha(pecas, idioma).filter((p) => nova(p) || estaEmNegrito(pecas, p)));
}

/** O Tab e o Shift+Tab: o nível das linhas da seleção, com o que há dentro delas. Sem lugar para onde ir, nada muda, mas a tecla é dele. */
export function tabNoAlgoritmo(estado: EditorState, passo: 1 | -1): Transaction | null {
  const a = algoritmoDoCursor(estado, true);
  if (!a) return null;
  // A seleção que acaba no começo de uma linha não a toca.
  const ate = a.j > a.i && a.ate === 0 ? a.j - 1 : a.j;
  const niveis = comOTab(niveisDas(a.linhas), a.i, ate, passo);
  return niveis ? porNiveis(estado.tr, a.linhas, niveis).scrollIntoView() : estado.tr;
}

/** O que há num algoritmo sem nada escrito, nem no título: some, e fica uma linha do texto. */
const todoVazio = (no: NoPM) => no.children.every((f) => !f.content.size) && no.children.filter(ehLinhaDoAlgoritmo).length === 1;

/** Junta a linha `k` com a de baixo. Se só uma das duas é apontada por uma referência, o código dela fica; a que está vazia some. */
function juntarComADeBaixo(tr: Transaction, linhas: readonly LinhaNoEditor[], k: number): Transaction {
  const [cima, baixo] = [linhas[k], linhas[k + 1]];
  if (!cima.no.content.size) return cursorEm(tr.delete(cima.pos, cima.pos + cima.no.nodeSize), cima.pos + 1);
  const emenda = baixo.pos - 1;
  tr.join(baixo.pos);
  if (!cima.no.attrs.id && baixo.no.attrs.id) tr.setNodeAttribute(cima.pos, "id", baixo.no.attrs.id);
  return cursorEm(tr, emenda);
}

/** O Backspace no começo de uma linha: sai um nível; no nível de fora, junta com a de cima. */
export function backspaceNoAlgoritmo(estado: EditorState): Transaction | null {
  const a = algoritmoDoCursor(estado);
  if (!a || !estado.selection.empty || a.de) return null;
  const niveis = niveisDas(a.linhas);
  if (niveis[a.i] > 0) return porNiveis(estado.tr, a.linhas, comALinhaNoNivel(niveis, a.i, niveis[a.i] - 1)).scrollIntoView();
  if (a.i > 0) return juntarComADeBaixo(estado.tr, a.linhas, a.i - 1);
  if (!todoVazio(a.no)) return estado.tr;
  return cursorEm(estado.tr.replaceWith(a.pos, a.pos + a.no.nodeSize, estado.schema.nodes.paragraph.create(marcasDaCaixa(a.no))), a.pos + 1);
}

/** O Delete no fim de uma linha junta a de baixo com ela; no fim da última, não puxa a fonte. */
export function deleteNoAlgoritmo(estado: EditorState): Transaction | null {
  const a = algoritmoDoCursor(estado);
  if (!a || !estado.selection.empty || a.de < a.linhas[a.i].no.content.size) return null;
  return a.i < a.linhas.length - 1 ? juntarComADeBaixo(estado.tr, a.linhas, a.i) : estado.tr;
}

/** Alt+↑ e Alt+↓: a linha anda uma casa, com o que há dentro dela. Nas pontas, fica onde está. */
export function moverALinha(estado: EditorState, paraCima: boolean, idioma: string): Transaction | null {
  const a = algoritmoDoCursor(estado, true);
  if (!a) return null;
  const niveis = niveisDas(a.linhas);
  const mudanca = andarComALinha(niveis, papeisDas(a.linhas, idioma), a.i, paraCima);
  // Com linhas de mais de um bloco na seleção, não há uma que ande.
  if (!mudanca || a.j >= mudanca.ate) return estado.tr;
  const { de, ate, para, nivel } = mudanca;
  const desvio = nivel - niveis[de];
  const andam = a.linhas.slice(de, ate).map(({ no }) => no.type.create({ ...no.attrs, nivel: no.attrs.nivel + desvio }, no.content, no.marks));
  const outras = a.linhas.map((l) => l.no);
  const novas = [...outras.slice(0, Math.min(para, de)), ...(para < de ? [...andam, ...outras.slice(para, de)] : para > ate ? [...outras.slice(ate, para), ...andam] : andam), ...outras.slice(Math.max(para, ate))];
  const [primeira, ultima] = [Math.min(para, de), Math.max(para, ate) - 1];
  const inicio = a.linhas[primeira].pos;
  const tr = estado.tr.replaceWith(inicio, a.linhas[ultima].pos + a.linhas[ultima].no.nodeSize, novas.slice(primeira, ultima + 1));
  const antesDela = para < de ? 0 : novas.slice(primeira, novas.indexOf(andam[0])).reduce((s, n) => s + n.nodeSize, 0);
  const anda = inicio + antesDela - a.linhas[de].pos;
  const { anchor, head } = estado.selection;
  const naPeca = estado.selection instanceof NodeSelection;
  return tr.setSelection(naPeca ? NodeSelection.create(tr.doc, estado.selection.from + anda) : TextSelection.create(tr.doc, anchor + anda, head + anda)).scrollIntoView();
}

/** O Tab no título de um algoritmo vai para a primeira linha. */
export function doTituloAoAlgoritmo(estado: EditorState): Transaction | null {
  const { $from } = estado.selection;
  if ($from.parent.type.name !== NO_DO_TITULO_DA_ILUSTRACAO || $from.depth < 2 || $from.node(-1).type.name !== NO_DO_ALGORITMO) return null;
  return cursorEm(estado.tr, $from.after() + 1);
}

/** Uma linha vazia do texto logo depois do algoritmo do cursor, com o cursor nela: o lugar do que não cabe dentro dele. */
export function linhaDepoisDoAlgoritmo(estado: EditorState): Transaction | null {
  const a = algoritmoDoCursor(estado);
  if (!a) return null;
  const fim = a.pos + a.no.nodeSize;
  return cursorEm(estado.tr.insert(fim, estado.schema.nodes.paragraph.create(marcasDaCaixa(a.no))), fim + 1);
}

/** Leva o cursor para o fim da primeira linha de um algoritmo. */
export function irAoAlgoritmo(estado: EditorState, pos: number): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  const linha = no?.type.name === NO_DO_ALGORITMO ? linhasDoBloco(no, pos)[0] : undefined;
  return linha ? cursorEm(estado.tr, linha.pos + 1 + linha.no.content.size) : null;
}

// ---------------------------------------------------------------------------
// O que se cola e se solta

/** Uma linha que chega, com o nível contado de onde ela veio. */
export interface LinhaQueChega {
  nivel: number;
  conteudo: Fragment;
  /** O código por que uma referência a acha: a linha recortada daqui continua citada onde for colada. (Dois iguais: `identificadoresUnicos`.) */
  id?: string | null;
}

/**
 * As linhas entram no lugar da seleção: a primeira continua a do cursor, a última leva o que havia depois dele, e as outras são linhas
 * novas. O nível delas conta a partir do nível de onde se cola. Null fora de um algoritmo.
 */
export function porLinhas(tr: Transaction, chegam: readonly LinhaQueChega[], idioma: string): Transaction | null {
  if (!chegam.length || !algoritmoDoCursor(tr)) return null;
  if (!tr.selection.empty) tr.deleteSelection();
  const a = algoritmoDoCursor(tr);
  if (!a) return null;
  const { no, pos } = a.linhas[a.i];
  const [antes, depois] = [no.content.cut(0, a.de), no.content.cut(a.de)];
  const niveis = niveisQueValem(chegam.map((l) => l.nivel));
  const ultima = chegam.length - 1;
  // As palavras-chave da linha em que se cola: a que deixar de ser uma, com o que chegou em volta dela, perde o negrito.
  const pecas = pecasDoNo(no);
  const eram = palavrasDaLinha(pecas, idioma).filter((p) => estaEmNegrito(pecas, p));
  const novas = chegam.map((l, k) => {
    let conteudo = k === 0 ? antes.append(l.conteudo) : l.conteudo;
    const emenda = conteudo.size - a.de;
    if (k === ultima) conteudo = conteudo.append(depois);
    const faixas = [
      ...(k === 0 ? eram.map((p) => ({ de: p.de, ate: Math.min(p.ate, a.de) })) : []),
      ...(k === ultima ? eram.map((p) => ({ de: Math.max(p.de, a.de) + emenda, ate: p.ate + emenda })) : []),
    ].filter((f) => f.ate > f.de);
    const id = k ? l.id : a.de || depois.size ? (no.attrs.id ?? l.id) : (l.id ?? no.attrs.id);
    const linha = no.type.create({ nivel: Math.min((no.attrs.nivel as number) + niveis[k], NIVEL_MAXIMO), id: id ?? null }, conteudo);
    return comNegrito(semNegrito(linha, faixas), idioma);
  });
  tr.replaceWith(pos, pos + no.nodeSize, novas);
  const fim = pos + novas.reduce((s, n) => s + n.nodeSize, 0) - 1 - depois.size;
  return cursorEm(tr, fim).setMeta(PRONTO, true);
}

/** A linha com as palavras-chave dela em negrito. */
const comNegrito = (linha: NoPM, idioma: string): NoPM => marcar(linha, palavrasDaLinha(pecasDoNo(linha), idioma), true);
const semNegrito = (linha: NoPM, faixas: readonly Faixa[]): NoPM => marcar(linha, faixas, false);

interface Faixa {
  de: number;
  ate: number;
}
function marcar(linha: NoPM, faixas: readonly Faixa[], por: boolean): NoPM {
  const negrito = linha.type.schema.marks.bold.create();
  let { content } = linha;
  for (const { de, ate } of faixas) {
    const meio: NoPM[] = [];
    content.cut(de, ate).forEach((f) => void meio.push(f.isText ? f.mark(por ? negrito.addToSet(f.marks) : negrito.removeFromSet(f.marks)) : f));
    content = content.cut(0, de).append(Fragment.from(meio)).append(content.cut(ate));
  }
  return linha.copy(content);
}

/** As linhas de um texto simples: o nível vem dos espaços do começo de cada uma. */
export function linhasDoTexto(texto: string, estado: EditorState): LinhaQueChega[] {
  return texto
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => {
      const recuo = /^\s*/u.exec(l)![0];
      return { nivel: recuo.replace(/\t/g, "    ").length, conteudo: Fragment.from(estado.schema.text(l.trim().replace(/\s+/gu, " "))) };
    });
}

/**
 * As linhas de um pedaço do documento: as de um algoritmo com os níveis delas, os itens de uma lista com o recuo, e os parágrafos. Null se
 * há nele algo que não é texto (uma tabela, uma figura, uma equação em linha própria), ou um algoritmo com título, fonte ou nota, que
 * sumiriam: ele não cabe.
 */
export function linhasDoPedaco(pedaco: Fragment): LinhaQueChega[] | null {
  const saida: LinhaQueChega[] = [];
  let cabe = true;
  const ler = (no: NoPM, nivel: number): void => {
    const { name } = no.type;
    if (name === NO_DA_LINHA_DO_ALGORITMO) return void saida.push({ nivel: no.attrs.nivel, conteudo: no.content, id: no.attrs.id });
    if (name === NO_DO_ALGORITMO)
      return no.forEach((f) => {
        if (f.type.name === NO_DA_LINHA_DO_ALGORITMO) ler(f, 0);
        else if (f.content.size) cabe = false;
      });
    if (no.isTextblock && !no.type.spec.code) return void (no.content.size && saida.push({ nivel, conteudo: no.content }));
    if (!["bulletList", "orderedList", "listItem", "blockquote", "citacaoLonga"].includes(name)) return void (cabe = false);
    no.forEach((f) => ler(f, nivel + (name === "listItem" && f.type.name !== "paragraph" ? 1 : 0)));
  };
  pedaco.forEach((no) => ler(no, 0));
  return cabe && saida.length ? saida : null;
}

// ---------------------------------------------------------------------------

/** Os níveis depois de uma mudança que tirou ou juntou linhas: nenhuma fica mais de um nível depois da de cima. */
export function acertarOsNiveis(trs: readonly Transaction[], depois: EditorState): Transaction | null {
  if (!trs.some((t) => t.docChanged) || trs.some(andouNoHistorico)) return null;
  const tr = depois.tr;
  depois.doc.forEach((no, pos) => {
    if (no.type.name !== NO_DO_ALGORITMO) return;
    const linhas = linhasDoBloco(no, pos);
    porNiveis(tr, linhas, niveisQueValem(niveisDas(linhas)));
  });
  return tr.docChanged ? tr : null;
}

/** O nível para onde vai a linha que começa por "senão", "senão se" ou "até": o do bloco que ela continua. */
export function nivelDeQuemContinua(linhas: readonly LinhaNoEditor[], i: number, papel: PapelDaLinha["papel"], idioma: string): number | undefined {
  if (papel !== "senao" && papel !== "senaoSe" && papel !== "ate") return undefined;
  const niveis = niveisDas(linhas);
  const alvo = linhaQueElaContinua(niveis, papeisDas(linhas, idioma), i, papel);
  return alvo === undefined || niveis[alvo] === niveis[i] ? undefined : niveis[alvo];
}

const TeclasDoAlgoritmo = (idioma: () => string) =>
  Extension.create({
    name: "teclasDoAlgoritmo",
    // Antes de todos os que usam o Enter, o Tab e o Alt com as setas: dentro do algoritmo, eles são dele.
    priority: 1300,
    addKeyboardShortcuts() {
      const fazer = (conta: (e: EditorState) => Transaction | null) => () => {
        const tr = conta(this.editor.state);
        if (!tr) return false;
        if (tr.docChanged || tr.selectionSet) this.editor.view.dispatch(tr);
        return true;
      };
      const entrar = fazer((e) => enterNoAlgoritmo(e, idioma()));
      const sair = fazer((e) => (algoritmoDoCursor(e, true) ? sairParaOProximo(e)?.scrollIntoView() ?? null : null));
      const apagar = fazer(backspaceNoAlgoritmo);
      const adiante = fazer(deleteNoAlgoritmo);
      return {
        Enter: entrar,
        "Shift-Enter": entrar,
        "Mod-Enter": sair,
        "Alt-Enter": sair,
        Tab: () => fazer((e) => tabNoAlgoritmo(e, 1))() || fazer(doTituloAoAlgoritmo)(),
        "Shift-Tab": fazer((e) => tabNoAlgoritmo(e, -1)),
        Backspace: apagar,
        "Mod-Backspace": apagar,
        Delete: adiante,
        "Mod-Delete": adiante,
        "Alt-ArrowUp": fazer((e) => moverALinha(e, true, idioma())),
        "Alt-ArrowDown": fazer((e) => moverALinha(e, false, idioma())),
      };
    },
    addProseMirrorPlugins: () => [new Plugin({ key: new PluginKey("niveisDoAlgoritmo"), appendTransaction: (trs, _antes, depois) => acertarOsNiveis(trs, depois) }), ...palavrasDoAlgoritmo(idioma)],
  });

/** O idioma em que as palavras-chave se reconhecem: o do trabalho. */
export const idiomaDasPalavras = (titulos: Pick<TitulosDoTrabalho, "modelo">): string => (titulos.modelo ? idiomaDoModelo(titulos.modelo) : "pt-BR");

export const algoritmoNoEditor = (titulos: TitulosDoTrabalho) => [
  BlocoDoAlgoritmo,
  LinhaDoAlgoritmo,
  TeclasDoAlgoritmo(() => idiomaDasPalavras(titulos)),
  Extension.create({ name: "desenhoDoAlgoritmo", addProseMirrorPlugins: () => [desenhoDosAlgoritmos(titulos)] }),
];
