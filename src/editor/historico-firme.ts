// O histórico do ProseMirror com dois acertos, para os dois editores (as páginas de anotações, R15c, e o trabalho, R17b):
//
// 1. **O que o editor acerta depois de um Ctrl+Z.** Um desfazer pode trazer de volta um comentário vazio, que o editor tira na
//    mesma mudança (`codigos.ts`), ou um título do trabalho de antes, que ele troca pelo de agora (`titulo-do-comeco.ts`). O
//    histórico do ProseMirror guarda esse acerto só do lado do refazer: os passos que ainda faltam desfazer continuam contando
//    o que já saiu, e o seguinte cai duas letras adiante, às vezes fora do texto. Aqui os dois lados ficam sabendo.
// 2. **Um passo que não dá mais para desfazer** é pulado, e o Ctrl+Z vai ao anterior. Um erro no meio dele não pode prender os
//    que vêm antes.

import { history, redo, redoNoScroll, undo, undoNoScroll } from "@tiptap/pm/history";
import { Plugin, type EditorState, type Transaction } from "@tiptap/pm/state";
import { StepResult, type StepMap, type Transform } from "@tiptap/pm/transform";

/** O que o histórico guarda. O ProseMirror não dá nome a isto do lado de fora; um teste avisa se mudar. */
interface Item {
  readonly map: StepMap;
  readonly selection?: unknown;
}
interface Itens {
  readonly length: number;
  get(i: number): Item;
  slice(de: number, ate?: number): Itens;
}
interface Ramo {
  readonly items: Itens;
  readonly eventCount: number;
  addMaps(mapas: readonly StepMap[]): Ramo;
}
interface Historico {
  readonly done: Ramo;
  readonly undone: Ramo;
}
type Marca = { redo: boolean; historyState: Historico };

const CHAVE = (history() as unknown as { key: string }).key;
/** Se esta mudança é um Ctrl+Z ou um refazer, e qual dos dois. */
export const doHistorico = (tr: Transaction): "desfazer" | "refazer" | null => {
  const m = tr.getMeta(CHAVE) as Marca | undefined;
  return m ? (m.redo ? "refazer" : "desfazer") : null;
};
const historicoDe = (estado: EditorState) => (estado as unknown as Record<string, Historico>)[CHAVE];
const trocar = (h: Historico, lado: "done" | "undone", ramo: Ramo): Historico => Object.assign(Object.create(Object.getPrototypeOf(h)), h, { [lado]: ramo });

/** O ramo sem o último passo. O que ele tinha feito continua no texto, e os de antes ficam sabendo disso. */
function semOUltimo(ramo: Ramo): Ramo {
  let de = ramo.items.length - 1;
  while (de > 0 && !ramo.items.get(de).selection) de--;
  const mapas: StepMap[] = [];
  for (let i = de; i < ramo.items.length; i++) mapas.push(ramo.items.get(i).map);
  const Classe = ramo.constructor as new (itens: Itens, eventos: number) => Ramo;
  return new Classe(ramo.items.slice(0, de), ramo.eventCount - 1).addMaps(mapas);
}

/** O estado de agora com este histórico. Um pedaço do passo que não cabe mais no texto falha sozinho, sem derrubar os outros. */
function comEsteHistorico(estado: EditorState, h: Historico): EditorState {
  return Object.create(estado, {
    [CHAVE]: { value: h },
    tr: {
      get: () => {
        const tr = estado.tr;
        const tentar = tr.maybeStep.bind(tr) as Transform["maybeStep"];
        tr.maybeStep = (passo) => {
          try {
            return tentar(passo);
          } catch (e) {
            return StepResult.fail(String(e));
          }
        };
        return tr;
      },
    },
  }) as EditorState;
}

/** A mudança do próximo Ctrl+Z (ou refazer) que muda alguma coisa, ou nulo se não há o que desfazer. `semRolar`: a tela não vai até ela. */
export function voltar(estado: EditorState, qual: "desfazer" | "refazer", semRolar = false): Transaction | null {
  const fazer = qual === "refazer" ? (semRolar ? redoNoScroll : redo) : semRolar ? undoNoScroll : undo;
  const lado = qual === "refazer" ? "undone" : "done";
  let h = historicoDe(estado);
  if (!h?.[lado].eventCount) return null;
  while (h[lado].eventCount) {
    let tr: Transaction | null = null;
    try {
      fazer(comEsteHistorico(estado, h), (t) => void (tr = t));
    } catch {
      tr = null;
    }
    const feita = tr as Transaction | null;
    if (feita?.docChanged) return feita;
    h = feita ? (feita.getMeta(CHAVE) as Marca).historyState : trocar(h, lado, semOUltimo(h[lado]));
  }
  // Nenhum dava mais para desfazer: saem todos, e o texto fica como está.
  return estado.tr.setMeta(CHAVE, { redo: qual === "refazer", historyState: h } satisfies Marca);
}

/** O histórico, com os dois lados sabendo do que o editor acerta depois de um Ctrl+Z. */
export function historicoFirme(opcoes: Parameters<typeof history>[0], props: Plugin["props"] = {}): Plugin {
  const { spec } = history(opcoes);
  const aplicar = spec.state!.apply;
  return new Plugin({
    ...spec,
    state: {
      ...spec.state!,
      apply(tr, antes: Historico, de, para) {
        const depois = aplicar.call(this as never, tr, antes, de, para) as Historico;
        const voltou = tr.docChanged && !tr.getMeta(CHAVE) && ((tr.getMeta("appendedTransaction") as Transaction | undefined)?.getMeta(CHAVE) as Marca | undefined);
        if (!voltou) return depois;
        const lado = voltou.redo ? "undone" : "done";
        return trocar(depois, lado, antes[lado].addMaps(tr.mapping.maps));
      },
    },
    props: { ...spec.props, ...props },
  });
}
