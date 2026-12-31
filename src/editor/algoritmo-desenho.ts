// O que a tela desenha em volta das linhas do algoritmo (R27d-2): o número de cada uma, o traço dos blocos, o comentário em itálico e o
// "fim" que o programa escreve. São só desenho (decorações): nada disto entra no arquivo nem na cópia. Os números e o "fim" vêm da mesma
// conta do PDF e do Word (algoritmo/linhas.ts). O estilo: estilo/algoritmo-no-texto.css.

import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { linhasQueSaem } from "../algoritmo/linhas";
import { comecoDoComentario, papelDaLinha, textoDasPecas } from "../algoritmo/palavras";
import { NO_DO_ALGORITMO } from "../documento/tiptap";
import { fimDosBlocos } from "../modelos/algoritmo";
import { DICA_DO_ALGORITMO_VAZIO, idiomaDasPalavras, linhasDoBloco, pecasDoNo, semNadaEscrito } from "./algoritmo-no-texto";
import type { TitulosDoTrabalho } from "./titulos";

interface JeitoDoDesenho {
  idioma: string;
  /** O que se escreve no fim de cada bloco, se o modelo pede. */
  fim?: string;
}

const desenharOFim = (fim: string, nivel: number, numero: number | undefined, ultima: boolean) => () => {
  const linha = document.createElement("div");
  linha.className = `algoritmo-linha algoritmo-fim${ultima ? " algoritmo-ultima" : ""}`;
  linha.contentEditable = "false";
  linha.style.setProperty("--nivel", String(nivel));
  if (numero !== undefined) linha.dataset.numero = String(numero);
  linha.textContent = fim;
  return linha;
};

/** As decorações de um algoritmo que começa em `pos`. */
export function desenhoDoAlgoritmo(no: NoPM, pos: number, { idioma, fim }: JeitoDoDesenho): Decoration[] {
  const linhas = linhasDoBloco(no, pos);
  const pecas = linhas.map((l) => pecasDoNo(l.no));
  const saem = linhasQueSaem(
    linhas.map((l, i) => ({ nivel: l.no.attrs.nivel as number, papel: papelDaLinha(pecas[i], idioma), vazia: semNadaEscrito(l.no) })),
    fim !== undefined,
  );
  const numerar = no.attrs.numerarLinhas !== false;
  const numeros = new Map(saem.flatMap((s) => (s.indice === undefined ? [] : [[s.indice, s.numero] as const])));
  const maior = Math.max(1, ...saem.map((s) => s.numero ?? 0));
  const saida: Decoration[] = [];
  if (numerar) saida.push(Decoration.node(pos, pos + no.nodeSize, { "data-numeradas": "", style: `--algarismos: ${String(maior).length}` }));

  // O convite, com a classe das outras dicas do texto.
  if (linhas.length === 1 && !linhas[0].no.content.size) saida.push(Decoration.node(linhas[0].pos, linhas[0].pos + 2, { class: "is-empty", "data-placeholder": DICA_DO_ALGORITMO_VAZIO }));

  // O "fim" vem depois da última linha escrita do bloco e das vazias que ainda estão dentro dele: é ali que se continua a escrever.
  const fins: { onde: number; nivel: number; numero?: number }[] = [];
  let ultimaEscrita = -1;
  for (const s of saem) {
    if (s.indice !== undefined) {
      ultimaEscrita = s.indice;
      continue;
    }
    let depoisDe = fins.length && fins[fins.length - 1].onde > ultimaEscrita ? fins[fins.length - 1].onde : ultimaEscrita;
    while (depoisDe + 1 < linhas.length && semNadaEscrito(linhas[depoisDe + 1].no) && (linhas[depoisDe + 1].no.attrs.nivel as number) > s.nivel) depoisDe++;
    fins.push({ onde: depoisDe, nivel: s.nivel, numero: s.numero });
  }
  const fechaComFim = fins.length > 0 && fins[fins.length - 1].onde === linhas.length - 1;
  linhas.forEach((l, i) => {
    const numero = numeros.get(i);
    const comecoEFim = `${i === 0 ? " algoritmo-primeira" : ""}${i === linhas.length - 1 && !fechaComFim ? " algoritmo-ultima" : ""}`.trim();
    saida.push(Decoration.node(l.pos, l.pos + l.no.nodeSize, { style: `--nivel: ${l.no.attrs.nivel}`, ...(numerar && numero !== undefined ? { "data-numero": String(numero) } : {}), ...(comecoEFim ? { class: comecoEFim } : {}) }));
    const comentario = comecoDoComentario(textoDasPecas(pecas[i]));
    if (comentario !== undefined) saida.push(Decoration.inline(l.pos + 1 + comentario, l.pos + 1 + l.no.content.size, { class: "algoritmo-comentario" }));
  });
  fins.forEach((f, k) => {
    const numero = numerar ? f.numero : undefined;
    const ultima = fechaComFim && k === fins.length - 1;
    const { pos: de, no: linha } = linhas[f.onde];
    saida.push(Decoration.widget(de + linha.nodeSize, desenharOFim(fim!, f.nivel, numero, ultima), { side: k - fins.length, key: `fim-${f.nivel}-${numero ?? ""}-${fim}-${ultima}`, ignoreSelection: true }));
  });
  return saida;
}

const algoritmosDe = (doc: NoPM) => {
  const saida: { no: NoPM; pos: number }[] = [];
  doc.forEach((no, pos) => void (no.type.name === NO_DO_ALGORITMO && saida.push({ no, pos })));
  return saida;
};

interface EstadoDoDesenho {
  decoracoes: DecorationSet;
  algoritmos: { no: NoPM; pos: number }[];
  jeito: JeitoDoDesenho;
}

const CHAVE = new PluginKey<EstadoDoDesenho>("desenhoDoAlgoritmo");

export function desenhoDosAlgoritmos(titulos: TitulosDoTrabalho) {
  const deAgora = (): JeitoDoDesenho => ({ idioma: idiomaDasPalavras(titulos), fim: titulos.modelo ? fimDosBlocos(titulos.modelo) : undefined });
  const desenhar = (doc: NoPM, algoritmos: { no: NoPM; pos: number }[], jeito: JeitoDoDesenho): EstadoDoDesenho => ({
    decoracoes: algoritmos.length ? DecorationSet.create(doc, algoritmos.flatMap((a) => desenhoDoAlgoritmo(a.no, a.pos, jeito))) : DecorationSet.empty,
    algoritmos,
    jeito,
  });
  return new Plugin<EstadoDoDesenho>({
    key: CHAVE,
    state: {
      init: (_c, estado) => desenhar(estado.doc, algoritmosDe(estado.doc), deAgora()),
      apply(tr, antes) {
        const jeito = deAgora();
        const mudou = jeito.idioma !== antes.jeito.idioma || jeito.fim !== antes.jeito.fim;
        if (!tr.docChanged && !mudou) return antes;
        const algoritmos = algoritmosDe(tr.doc);
        const iguais = !mudou && algoritmos.length === antes.algoritmos.length && algoritmos.every((a, k) => a.no === antes.algoritmos[k].no);
        return iguais ? { decoracoes: antes.decoracoes.map(tr.mapping, tr.doc), algoritmos, jeito } : desenhar(tr.doc, algoritmos, jeito);
      },
    },
    props: { decorations: (estado) => CHAVE.getState(estado)?.decoracoes },
    view(view) {
      const parar = titulos.ouvir(() => {
        const s = CHAVE.getState(view.state);
        const jeito = deAgora();
        if (!view.isDestroyed && s?.algoritmos.length && (jeito.idioma !== s.jeito.idioma || jeito.fim !== s.jeito.fim)) view.dispatch(view.state.tr.setMeta(CHAVE, true).setMeta("addToHistory", false));
      });
      return { destroy: parar };
    },
  });
}
