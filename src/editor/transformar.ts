// Etapa 3m-1: mudar o tipo do bloco sem perder nada (decisão 25).
//
// Uma função só, que o menu de estilo, o "Transformar em…" do ⚙, os atalhos
// Ctrl+Shift+número e a digitação no começo da linha (3m-2) usam. Ela muda
// os blocos de cima que a seleção toca (o parágrafo, o título, a citação
// longa ou a lista inteira, como o ⚙, que é de um bloco), e:
//   - o texto, as marcas, as citações, as notas e as referências cruzadas vão
//     junto, sem mudar;
//   - cada parágrafo vira um bloco do tipo novo (três parágrafos selecionados
//     viram três títulos), menos na citação longa e na lista, que juntam os
//     parágrafos num bloco só (três parágrafos viram uma citação de três
//     parágrafos, ou uma lista de três itens). A citação volta a ser três
//     parágrafos, e a lista, um parágrafo por item;
//   - entre dois tipos de lista, a lista só troca o marcador, com os subitens;
//   - as exceções "só este" que valem no tipo novo ficam; as que não valem
//     saem e são contadas: ficam na marca da transação (META_DO_TRANSFORMAR) e
//     em editor.storage.transformarBloco.saiu, e a tela avisa (3m-2). O Ctrl+Z
//     volta tudo, de uma vez.
// Os outros blocos (figura, tabela, quebra...) ficam como estão.

import { Extension } from "@tiptap/core";
import { Fragment, type Node as NoPM, type Schema } from "@tiptap/pm/model";
import { PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Excecoes, NivelDeTitulo } from "../documento/modelo";
import { elementoDoNoDoEditor, NO_DA_CITACAO_LONGA } from "../documento/tiptap";
import { excecoesQueValem } from "../modelos/excecoes";
import { marcasDaCaixa, naMesmaCaixa } from "./enunciado";

export type TipoDoTransformar = "texto" | `titulo${NivelDeTitulo}` | "citacao" | "lista" | "listaNumerada";

export const TIPOS_DO_TRANSFORMAR: readonly TipoDoTransformar[] = ["texto", "titulo1", "titulo2", "titulo3", "titulo4", "titulo5", "citacao", "lista", "listaNumerada"];

/** As exceções que saíram de um bloco ao mudar de tipo: o elemento de onde vieram e os nomes delas. */
export interface ExcecoesQueSairam {
  elemento: string;
  propriedades: string[];
}

export interface ResultadoDoTransformar {
  tr: Transaction;
  saiu: ExcecoesQueSairam[];
}

/** O que a transação do transformar leva na marca (`tr.getMeta`): o tipo novo e o que saiu, para a tela avisar (3m-2). */
export const META_DO_TRANSFORMAR = new PluginKey("transformarBloco");
export interface MarcaDoTransformar {
  para: TipoDoTransformar;
  saiu: ExcecoesQueSairam[];
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    transformarBloco: {
      /** Muda o tipo dos blocos da seleção (texto, títulos, citação longa, listas), sem perder o texto. */
      transformarBloco: (para: TipoDoTransformar) => ReturnType;
    };
  }
}

const TRANSFORMAVEIS = new Set(["paragraph", "heading", NO_DA_CITACAO_LONGA, "bulletList", "orderedList"]);

/** O bloco de cima muda de tipo (parágrafo, título, citação longa ou lista)? Figura, tabela, quebra e Espaço, não. */
export const ehTransformavel = (no: NoPM | null | undefined): boolean => !!no && TRANSFORMAVEIS.has(no.type.name);
const ehLista = (n: NoPM) => n.type.name === "bulletList" || n.type.name === "orderedList";

/** O "só esta" da lista ao trocar os marcadores pela numeração (ou o contrário): o marcador não serve na outra. */
export function excecoesAoTrocarDeLista(excecoes: Excecoes): Excecoes | undefined {
  const ficam = Object.entries(excecoes).filter(([k]) => k !== "marcador em sequência" && k !== "marcador sem sequência");
  return ficam.length ? Object.fromEntries(ficam) : undefined;
}

/** O elemento do modelo de cada tipo, para saber que exceções valem nele. */
function elementoDoTipo(para: TipoDoTransformar): string {
  if (para === "texto") return "paragrafo";
  if (para === "citacao") return "citacaoLonga";
  if (para === "lista" || para === "listaNumerada") return "listas";
  return `titulos.nivel${para.slice(6)}`;
}

/** Um parágrafo de um bloco de origem: o conteúdo e onde ele estava (para o cursor ficar no mesmo lugar). */
interface Linha {
  conteudo: Fragment;
  /** Onde começa o conteúdo no texto de antes. */
  inicio: number;
  /** De qual bloco veio (o índice na lista dos blocos mudados). */
  bloco: number;
}

/** Os parágrafos de um bloco, na ordem (a lista entrega todos os parágrafos dos itens e dos subitens). */
function linhasDoBloco(no: NoPM, pos: number, bloco: number, linhas: Linha[]) {
  if (no.isTextblock) {
    linhas.push({ conteudo: no.content, inicio: pos + 1, bloco });
    return;
  }
  no.forEach((filho, offset) => linhasDoBloco(filho, pos + 1 + offset, bloco, linhas));
}

/** O tipo de agora de um bloco, como os tipos do transformar (null nos que não mudam). */
export function tipoDoBloco(no: NoPM): TipoDoTransformar | null {
  switch (no.type.name) {
    case "paragraph":
      return "texto";
    case "heading":
      return `titulo${no.attrs.level as NivelDeTitulo}`;
    case NO_DA_CITACAO_LONGA:
      return "citacao";
    case "bulletList":
      return "lista";
    case "orderedList":
      return "listaNumerada";
    default:
      return null;
  }
}

/** O título que muda de nível continua com o código dele: as referências que o apontam não se perdem (R23). */
const codigoDaSecao = (no: NoPM) => (no.type.name === "heading" && no.attrs.id ? { id: no.attrs.id as string } : null);

const comoExcecoes = (no: NoPM) => (no.attrs.excecoes as Excecoes | null) ?? undefined;

/** Troca o tipo de uma lista e o dos subitens (que seguem a de fora), com o "só esta" sem o marcador. */
function trocarDeLista(lista: NoPM, schema: Schema, para: "bulletList" | "orderedList"): NoPM {
  const tipo = schema.nodes[para];
  const trocar = (n: NoPM): NoPM => {
    const filhos: NoPM[] = [];
    n.forEach((f) => filhos.push(trocar(f)));
    if (!ehLista(n)) return n.copy(Fragment.from(filhos));
    return tipo.create({ ...n.attrs, excecoes: null }, filhos, n.marks);
  };
  const nova = trocar(lista);
  const ex = comoExcecoes(lista);
  const levam = ex && lista.type.name !== para ? excecoesAoTrocarDeLista(ex) : ex;
  return nova.type.create({ ...nova.attrs, excecoes: levam ?? null }, nova.content, nova.marks);
}

/**
 * Muda o tipo dos blocos de cima que a seleção toca. Devolve null quando não
 * há o que mudar (nenhum bloco que muda de tipo, ou todos já são do tipo pedido).
 *
 * Com `base`, a mudança entra numa transação que já está andando (a digitação
 * "# " apaga o "# " e muda o tipo na mesma jogada): o texto e a seleção são os
 * dela, e o Ctrl+Z volta tudo junto.
 */
export function transformar(state: EditorState, para: TipoDoTransformar, base?: Transaction): ResultadoDoTransformar | null {
  const { schema } = state;
  const tr = base ?? state.tr;
  const doc = tr.doc;
  const { $from, $to } = tr.selection;
  const primeiro = $from.index(0);
  const ultimo = Math.max(primeiro, $to.pos > $from.pos && $to.parentOffset === 0 && $to.depth > 0 && $to.index(0) > primeiro ? $to.index(0) - 1 : $to.index(0));
  // Os blocos tocados que mudam de tipo, em sequências seguidas (uma figura no meio separa duas).
  const grupos: { pos: number; nos: NoPM[] }[] = [];
  let pos = 0;
  for (let i = 0; i < doc.childCount; i++) {
    const no = doc.child(i);
    if (i >= primeiro && i <= ultimo && TRANSFORMAVEIS.has(no.type.name)) {
      const ultimoGrupo = grupos[grupos.length - 1];
      // Um bloco deitado e um em pé, ou um de um teorema e um de fora, não se juntam na mesma citação nem na mesma lista (R26a, R27c).
      if (ultimoGrupo && naMesmaCaixa(ultimoGrupo.nos[0], no) && ultimoGrupo.pos + ultimoGrupo.nos.reduce((s, n) => s + n.nodeSize, 0) === pos) ultimoGrupo.nos.push(no);
      else grupos.push({ pos, nos: [no] });
    }
    pos += no.nodeSize;
  }
  if (!grupos.length || grupos.every((g) => g.nos.every((n) => tipoDoBloco(n) === para))) return null;

  const saiu: ExcecoesQueSairam[] = [];
  const elemento = elementoDoTipo(para);
  const paraLista = para === "lista" ? "bulletList" : para === "listaNumerada" ? "orderedList" : null;
  const novoParagrafo = (conteudo: Fragment, excecoes?: Excecoes) => schema.nodes.paragraph.create(excecoes ? { excecoes } : null, conteudo);
  const naCaixa = (nos: NoPM[], marcas: ReturnType<typeof marcasDaCaixa>) => (marcas ? nos.map((n) => n.type.create({ ...n.attrs, ...marcas }, n.content, n.marks)) : nos);
  // O cursor e o fim da seleção: em que linha estavam e a que distância do começo dela.
  const ondeEstava = (p: number, linhas: Linha[]) => {
    const k = linhas.findIndex((l) => p >= l.inicio && p <= l.inicio + l.conteudo.size);
    return k < 0 ? null : { k, desloc: p - linhas[k].inicio };
  };
  let novaSelecao: { de: number; ate: number } | null = null;

  // De trás para a frente: as posições dos grupos de antes não mudam.
  for (const g of [...grupos].reverse()) {
    const fimDoGrupo = g.pos + g.nos.reduce((s, n) => s + n.nodeSize, 0);
    // Excecões que ficam em algum bloco novo, por bloco de origem (o resto saiu).
    const ficaram = g.nos.map(() => new Set<string>());
    const doBloco = (i: number): Excecoes | undefined => {
      const ex = comoExcecoes(g.nos[i]);
      if (!ex) return undefined;
      const valem = excecoesQueValem(elemento, ex);
      if (valem) Object.keys(valem).forEach((k) => ficaram[i].add(k));
      return valem;
    };
    const novos: NoPM[] = [];
    // Onde começa o conteúdo de cada linha no grupo novo (relativo ao começo do grupo).
    const inicios: number[] = [];
    const linhas: Linha[] = [];
    g.nos.forEach((n, i) => {
      let p = g.pos;
      for (let j = 0; j < i; j++) p += g.nos[j].nodeSize;
      linhasDoBloco(n, p, i, linhas);
    });

    if (paraLista && g.nos.every(ehLista)) {
      // Lista para lista: só o marcador muda, com os subitens; o cursor fica onde estava.
      g.nos.forEach((n, i) => {
        const nova = trocarDeLista(n, schema, paraLista);
        const ex = comoExcecoes(nova);
        if (ex) Object.keys(ex).forEach((k) => ficaram[i].add(k));
        novos.push(nova);
      });
      // A troca tem o mesmo tamanho, então a seleção volta para as mesmas posições (sem isto, o cursor pulava para o fim da lista).
      const antes = { de: $from.pos, ate: $to.pos };
      tr.replaceWith(g.pos, fimDoGrupo, novos);
      if (antes.de >= g.pos && antes.ate <= fimDoGrupo) novaSelecao = antes;
      g.nos.forEach((n, i) => registrarSaidas(n, ficaram[i], saiu));
      continue;
    }

    let desloc = 0;
    if (para === "citacao" || paraLista) {
      // Um bloco só, com um parágrafo (ou um item) por linha; o "só este" vem do primeiro bloco que tiver.
      const i = g.nos.findIndex((n) => comoExcecoes(n));
      const ex = i >= 0 ? doBlocoParaJuntar(g.nos[i], elemento, para, ficaram[i]) : undefined;
      const filhos = linhas.map((l) => {
        const par = novoParagrafo(l.conteudo);
        return paraLista ? schema.nodes.listItem.create(null, par) : par;
      });
      if (!filhos.length) filhos.push(paraLista ? schema.nodes.listItem.create(null, novoParagrafo(Fragment.empty)) : novoParagrafo(Fragment.empty));
      const tipo = paraLista ? schema.nodes[paraLista] : schema.nodes[NO_DA_CITACAO_LONGA];
      novos.push(tipo.create(ex ? { excecoes: ex } : null, filhos));
      desloc = 1;
      for (const f of filhos) {
        inicios.push(desloc + (paraLista ? 2 : 1));
        desloc += f.nodeSize;
      }
    } else {
      // Um bloco novo por linha, cada um com o "só este" do bloco de onde veio.
      const nivel = para === "texto" ? null : Number(para.slice(6));
      for (const l of linhas) {
        const ex = doBloco(l.bloco);
        const no = nivel === null ? novoParagrafo(l.conteudo, ex) : schema.nodes.heading.create({ level: nivel, ...(g.nos[l.bloco].attrs.doTrabalho ? { doTrabalho: true } : {}), ...codigoDaSecao(g.nos[l.bloco]), ...(ex ? { excecoes: ex } : {}) }, l.conteudo);
        inicios.push(desloc + 1);
        desloc += no.nodeSize;
        novos.push(no);
      }
    }
    tr.replaceWith(g.pos, fimDoGrupo, naCaixa(novos, marcasDaCaixa(g.nos[0])));
    g.nos.forEach((n, i) => registrarSaidas(n, ficaram[i], saiu));
    const de = ondeEstava($from.pos, linhas);
    const ate = ondeEstava($to.pos, linhas);
    if (de || ate) {
      const posicao = (o: { k: number; desloc: number } | null, padrao: number) => (o ? g.pos + inicios[o.k] + Math.min(o.desloc, linhas[o.k].conteudo.size) : padrao);
      const de0 = posicao(de, g.pos + (inicios[0] ?? 1));
      novaSelecao = { de: de0, ate: posicao(ate, de0) };
    }
  }
  // A seleção está no primeiro grupo (o último a ser trocado), cujas posições não mudam depois.
  if (novaSelecao) tr.setSelection(TextSelection.create(tr.doc, novaSelecao.de, novaSelecao.ate));
  const marca: MarcaDoTransformar = { para, saiu };
  tr.setMeta(META_DO_TRANSFORMAR, marca);
  return { tr, saiu };
}

/** O "só este" do bloco que dá o seu à citação ou à lista nova (a lista que vira a outra perde o marcador). */
function doBlocoParaJuntar(no: NoPM, elemento: string, para: TipoDoTransformar, ficaram: Set<string>): Excecoes | undefined {
  let ex = comoExcecoes(no);
  if (ex && ehLista(no) && tipoDoBloco(no) !== para) ex = excecoesAoTrocarDeLista(ex);
  const valem = ex ? excecoesQueValem(elemento, ex) : undefined;
  if (valem) Object.keys(valem).forEach((k) => ficaram.add(k));
  return valem;
}

/** As exceções do bloco que não ficaram em nenhum bloco novo. */
function registrarSaidas(no: NoPM, ficaram: Set<string>, saiu: ExcecoesQueSairam[]) {
  const ex = comoExcecoes(no);
  const elemento = elementoDoNoDoEditor(no);
  if (!ex || !elemento) return;
  const fora = Object.keys(ex).filter((k) => !ficaram.has(k));
  if (fora.length) saiu.push({ elemento, propriedades: fora });
}

/**
 * O comando do editor. O que saiu da última vez fica guardado
 * (editor.storage.transformarBloco.saiu), para a tela avisar (3m-2).
 */
export const TransformarBloco = Extension.create<object, { saiu: ExcecoesQueSairam[] }>({
  name: "transformarBloco",
  addStorage() {
    return { saiu: [] };
  },
  addCommands() {
    return {
      transformarBloco:
        (para) =>
        ({ state, dispatch }) => {
          const r = transformar(state, para);
          if (!r) return false;
          if (dispatch) {
            this.storage.saiu = r.saiu;
            dispatch(r.tr.scrollIntoView());
          }
          return true;
        },
    };
  },
});
