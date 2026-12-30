// O número de cada equação no texto (R27a-2). A conta é a do PDF (modelos/equacoes.ts); aqui ela vira uma marca do ProseMirror em
// cada equação, e a equação desenha o número (equacoes-no-texto.ts). Escrever num parágrafo não refaz a conta: enquanto as
// equações e os títulos são os mesmos, vale a de antes.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Bloco, NumeracaoDaEquacao } from "../documento/modelo";
import { NO_DA_EQUACAO } from "../documento/tiptap";
import { formaDasEquacoes, numerarEquacoes, numeroNaEquacao } from "../modelos/equacoes";
import { blocoParaAConta } from "./alvos-no-editor";
import type { TitulosDoTrabalho } from "./titulos";

/** O que a equação mostra ao lado da fórmula. */
export interface NumeroNaTela {
  /** O número do conjunto, já com os parênteses: "(3)". */
  numero?: string;
  /** Com um em cada linha ou letras: o de cada uma; nulo na linha sem número. */
  linhas?: (string | null)[];
  /** À esquerda da fórmula, e a fórmula na margem: as escolhas do modelo. */
  naEsquerda?: true;
  aEsquerda?: true;
}

const CHAVE = new PluginKey<DecorationSet>("numerosDasEquacoes");
const ESPECIE = "numeroDaEquacao";

/** O número que veio nas marcas da equação. */
export function numeroDasMarcas(marcas: readonly Decoration[]): NumeroNaTela {
  for (const m of marcas) {
    const guardado = (m.spec as Record<string, unknown>)[ESPECIE];
    if (typeof guardado === "string") return JSON.parse(guardado) as NumeroNaTela;
  }
  return {};
}

function desenhar(doc: NoPM, titulos: TitulosDoTrabalho): DecorationSet {
  const { modelo } = titulos;
  if (!modelo) return DecorationSet.empty;
  const lugares: { pos: number; tamanho: number }[] = [];
  const blocos = doc.content.content.map(blocoParaAConta);
  doc.forEach((no, pos) => void lugares.push({ pos, tamanho: no.nodeSize }));
  if (!blocos.some((b) => b.tipo === "equacao")) return DecorationSet.empty;
  const forma = formaDasEquacoes(modelo);
  const lado = { ...(forma.numeroNaEsquerda ? { naEsquerda: true as const } : {}), ...(forma.aEsquerda ? { aEsquerda: true as const } : {}) };
  const numeros = new Map(numerarEquacoes(blocos, modelo).map((n) => [n.indice, n]));
  const marcas = blocos.flatMap((b, i) => {
    if (b.tipo !== "equacao") return [];
    const n = numeros.get(i);
    const naTela: NumeroNaTela = {
      ...lado,
      ...(n?.linhas ? { linhas: n.linhas.map((l) => (l.numero === undefined ? null : numeroNaEquacao(l.numero, forma))) } : n?.numero !== undefined ? { numero: numeroNaEquacao(n.numero, forma) } : {}),
    };
    return [Decoration.node(lugares[i].pos, lugares[i].pos + lugares[i].tamanho, {}, { [ESPECIE]: JSON.stringify(naTela) })];
  });
  return DecorationSet.create(doc, marcas);
}

/** Como ficaria o número da equação em `pos` com outra numeração: o menu do número mostra o de verdade ("Com letras: (3a), (3b)"). */
export function comoFicaria(view: EditorView, pos: number, numeracao: NumeracaoDaEquacao | undefined): NumeroNaTela {
  const modelo = modeloDoTexto(view);
  if (!modelo) return {};
  const { doc } = view.state;
  const qual = doc.resolve(pos).index(0);
  const blocos = doc.content.content.map(blocoParaAConta).map((b, i): Bloco => {
    if (i !== qual || b.tipo !== "equacao") return b;
    const { numeracao: _, linhas: __, ...resto } = b;
    return { ...resto, ...(numeracao ? { numeracao } : {}) };
  });
  const forma = formaDasEquacoes(modelo);
  const n = numerarEquacoes(blocos, modelo).find((x) => x.indice === qual);
  return n?.linhas ? { linhas: n.linhas.map((l) => (l.numero === undefined ? null : numeroNaEquacao(l.numero, forma))) } : n?.numero !== undefined ? { numero: numeroNaEquacao(n.numero, forma) } : {};
}

const doTrabalho = new WeakMap<EditorView, TitulosDoTrabalho>();
/** O modelo do trabalho deste editor. Só o do texto corrido o tem: a nota e o resumo não recebem equação em linha própria. */
export const modeloDoTexto = (view: EditorView) => doTrabalho.get(view)?.modelo ?? null;

export const numerosDasEquacoes = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "numerosDasEquacoes",
    addProseMirrorPlugins() {
      return [
        new Plugin<DecorationSet>({
          key: CHAVE,
          state: {
            init: (_, estado) => desenhar(estado.doc, titulos),
            apply(tr, antes, velho) {
              if (tr.getMeta(CHAVE)) return desenhar(tr.doc, titulos);
              if (!tr.docChanged) return antes;
              // Só o que conta: as equações, os títulos e os apêndices, na mesma ordem.
              const conta = (doc: NoPM) => doc.content.content.filter((no) => no.type.name === NO_DA_EQUACAO || no.type.name === "heading" || blocoParaAConta(no).tipo === "apendice" || blocoParaAConta(no).tipo === "anexo");
              const [a, b] = [conta(velho.doc), conta(tr.doc)];
              return a.length === b.length && a.every((no, i) => no === b[i]) ? antes.map(tr.mapping, tr.doc) : desenhar(tr.doc, titulos);
            },
          },
          props: { decorations: (estado) => CHAVE.getState(estado) },
          view(v) {
            doTrabalho.set(v, titulos);
            const parar = titulos.ouvir(() => v.dispatch(v.state.tr.setMeta(CHAVE, true).setMeta("addToHistory", false)));
            return { destroy: parar };
          },
        }),
      ];
    },
  });
