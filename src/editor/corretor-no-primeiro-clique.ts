// O corretor marca também os erros que já estavam no texto (R18a).
//
// O navegador (o Chrome, desde a versão 143, e o WebView2, que é o do Apud no Windows) só confere um texto inteiro depois
// que a pessoa clica nele: um site não pode mais pôr o cursor num campo sozinho e descobrir, pelas marcas, que palavras
// ela pôs no dicionário (https://groups.google.com/a/chromium.org/g/blink-dev/c/SvEKV_Jhlqo). E o ProseMirror toma o
// clique para si: ele mesmo põe o foco e o cursor, e para o navegador ninguém clicou. Sobrava a marca do que se digita.
//
// Por isso o primeiro clique num trecho de texto fica com o navegador, que põe o foco como em qualquer campo (o
// ProseMirror já faz assim no toque). O cursor vai antes para o lugar do clique, como o ProseMirror faria. O texto, o
// Ctrl+Z e a data do trabalho não veem nada, e os cliques seguintes são todos do ProseMirror. Antes do primeiro clique
// não há marca, e não há um jeito seguro de haver.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { vezEmQueOCorretorLigou } from "../tema/corretor";
import { citacaoAberta } from "./citacao-aberta";

/** Onde cai um clique simples num trecho de texto. Nada (null) no que abre uma janelinha, arrasta ou estende uma seleção. */
function lugarNoTexto(view: EditorView, ev: MouseEvent): number | null {
  if (ev.button !== 0 || ev.detail > 1 || ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey || ev.defaultPrevented) return null;
  if (!view.editable || !view.state.selection.empty || citacaoAberta(view.state)) return null;
  const alvo = ev.target as HTMLElement | null;
  if (!alvo || alvo === view.dom || alvo.closest("[contenteditable]") !== view.dom || alvo.closest("a, input, textarea, select, button")) return null;
  const lugar = view.posAtCoords({ left: ev.clientX, top: ev.clientY });
  // Dentro de uma peça (uma citação, uma figura), o clique é dela.
  if (!lugar || (lugar.inside > -1 && view.state.doc.nodeAt(lugar.inside)?.isAtom)) return null;
  // Onde o cursor já está, o navegador não vê mudança, e não confere: fica para o próximo clique.
  if (lugar.pos === view.state.selection.from) return null;
  return view.state.doc.resolve(lugar.pos).parent.inlineContent ? lugar.pos : null;
}

export const CorretorNoPrimeiroClique = Extension.create({
  name: "corretorNoPrimeiroClique",
  // Depois dos outros: quem precisa do clique o vê antes.
  priority: 1,
  addProseMirrorPlugins() {
    let conferido = 0;
    return [
      new Plugin({
        key: new PluginKey("corretorNoPrimeiroClique"),
        props: {
          handleDOMEvents: {
            mousedown: (view, ev) => {
              const vez = vezEmQueOCorretorLigou();
              const lugar = !vez || conferido === vez ? null : lugarNoTexto(view, ev);
              if (lugar === null) return false;
              conferido = vez;
              // O foco que o programa pôs não vale para o navegador: ele sai, e o clique o põe de novo.
              view.dom.blur();
              // Só depois, sem o foco: assim quem põe o cursor na tela é o clique, e é isso que faz o navegador conferir.
              view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, lugar)).setMeta("pointer", true));
              // O duplo e o triplo clique que comecem por este continuam do ProseMirror (a palavra sem o espaço de depois, o
              // parágrafo inteiro mesmo com uma citação no meio): ele só precisa saber que este foi o primeiro.
              (view as unknown as { input: { lastClick: object } }).input.lastClick = { time: Date.now(), x: ev.clientX, y: ev.clientY, type: "singleClick", button: ev.button };
              return true;
            },
          },
        },
      }),
    ];
  },
});
