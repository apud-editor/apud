// Citar dentro da nota de rodapé (14c): o que a janela da nota precisa para
// mostrar a citação como no PDF e para as teclas serem as do texto. Funções
// puras sobre o estado do editor (ProseMirror), testadas sem navegador.
//
// O texto de uma citação depende do trabalho todo (a numeração, as letras
// 2020a, a "primeira vez" da APA). Por isso a janela não monta a nota sozinha:
// ela põe a nota em rascunho no lugar dela no texto principal, monta o texto
// todo com o mesmo motor e fica com as citações da nota.

import type { Node as NoPM } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import { blocosDoEditor } from "../documento/tiptap";
import type { CitacaoMontada } from "../citacoes/motor";
import { casar, type CalcularCitacoes, type Distribuicao, type Distribuir } from "./citacoes";
import { citacaoSelecionada, citacoesDoEditor } from "./citar";
import { campoParaNota, inserirNota, trocarNota, type EstadoDaJanelaDaNota } from "./notas";
import { referenciaSelecionada } from "./referencia-cruzada";

/** Onde está a nota que a janela escreve: a nova entra em de..ate; a que se edita está em de. */
export type LugarDaNota = Pick<EstadoDaJanelaDaNota, "modo" | "de" | "ate">;

/** O texto principal com a nota do campo (o rascunho) no lugar dela. Uma nota vazia entra vazia: as outras citações não mudam de lugar. */
export function textoComORascunho(principal: EditorState, lugar: LugarDaNota, campo: NoPM): NoPM {
  const nota = campoParaNota(campo.toJSON()) ?? { trechos: [] };
  const tr = lugar.modo === "editar" ? trocarNota(principal, lugar.de, nota) : inserirNota(principal, lugar.de, lugar.ate, nota);
  return tr ? tr.doc : principal.doc;
}

/**
 * Casa as citações do campo da nota com as do texto todo: as da nota são as que
 * vêm logo depois das citações de antes do número dela. Se as contagens não
 * baterem, null (a janela mostra a forma simples, como o texto).
 */
export function fatiaDaNota(texto: NoPM, lugar: LugarDaNota, campo: NoPM, montadas: CitacaoMontada[]): Distribuicao {
  const todas = citacoesDoEditor(texto);
  if (montadas.length !== todas.length) return null;
  const antes = todas.filter((c) => c.pos < lugar.de).length;
  const daNota = citacoesDoEditor(campo);
  return casar(daNota, montadas.slice(antes, antes + daNota.length), () => []);
}

/** O jeito de casar da janela da nota, para o guardador das citações dela (CitacoesNoTexto). */
export function distribuirNaNota(principal: () => EditorState | null, lugar: LugarDaNota): Distribuir {
  return (campo: NoPM, calcular: CalcularCitacoes) => {
    const estado = principal();
    if (!estado) return null;
    const texto = textoComORascunho(estado, lugar, campo);
    const montadas = calcular(blocosDoEditor(texto.toJSON()));
    return montadas instanceof Promise ? montadas.then((m) => fatiaDaNota(texto, lugar, campo, m)) : fatiaDaNota(texto, lugar, campo, montadas);
  };
}

// ---------------------------------------------------------------------------
// As teclas da janela da nota, como no texto

/** O que está aberto por cima do campo da nota: a lista do "@" (ou do ";"), a do "#" e o aviso "Tab transforma em citação". */
export interface ListasDoCampo {
  arroba: boolean;
  referencia: boolean;
  reconhecimento: boolean;
}

/**
 * O Tab: com o foco no campo e uma lista ou o aviso do reconhecimento na tela,
 * ele é do campo (escolhe o item, ou transforma o trecho em citação). Fora
 * disso, anda entre os campos da janela. Com o foco fora da janela (a janela da
 * citação está por cima), a janela da nota não mexe nele.
 */
export function tabDaJanelaDaNota(focoNaJanela: boolean, focoNoCampo: boolean, abertas: ListasDoCampo): "do-campo" | "andar" | "de-fora" {
  if (!focoNaJanela) return "de-fora";
  if (focoNoCampo && (abertas.arroba || abertas.referencia || abertas.reconhecimento)) return "do-campo";
  return "andar";
}

/**
 * O Enter no campo confirma a nota, a não ser que seja de outra coisa, como no
 * texto: escolher o item da lista do "@" ou do "#", ou abrir a janelinha da
 * citação (ou a lista da referência) selecionada.
 */
export function enterConfirmaANota(estado: EditorState, abertas: Pick<ListasDoCampo, "arroba" | "referencia">): boolean {
  if (abertas.arroba || abertas.referencia) return false;
  return !citacaoSelecionada(estado) && !referenciaSelecionada(estado);
}

/**
 * O Esc fecha a nota só com o foco nela e nada aberto por cima do campo: com a lista do "@" ou do "#", ou com o
 * aviso do Tab, o Esc é deles (fecha a lista, deixa o trecho como texto). Não dá para perguntar ao evento se alguém
 * já o tratou: o editor (ProseMirror) marca todo Esc como tratado.
 */
export const escFechaANota = (abertas: ListasDoCampo, focoNaJanela: boolean) => focoNaJanela && !abertas.arroba && !abertas.referencia && !abertas.reconhecimento;
