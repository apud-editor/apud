// Etapa 3m-2: mudar o tipo do bloco no jeito do Notion (decisão 25), as peças do editor.
//
// - Ctrl+Shift+0 a 8, pelo `transformarBloco`.
// - A digitação no começo da linha: "# " a "##### ", "- ", "1. " e aspas com
//   espaço. Ela apaga o que foi digitado e muda o tipo na mesma jogada, pela
//   mesma função (assim as exceções "só este" que não valem no tipo novo saem
//   avisadas, e o Ctrl+Z volta). Backspace logo depois desfaz a regra, como
//   em qualquer regra de digitação do TipTap.
// - O Ctrl+Alt+0 a 5 e o Ctrl+Shift+7 e 8 de fábrica do TipTap (StarterKit)
//   são desligados: o Ctrl+Alt é o AltGr do teclado brasileiro, e os dois
//   atalhos das listas estavam ao contrário da decisão 25 (7 é a lista com
//   marcadores, 8 a numerada). A regra "# " de fábrica dos títulos também sai,
//   porque a daqui a substitui.
//
// A conta (qual tecla, qual texto) está em atalhos-do-tipo.ts; a mudança em si,
// em transformar.ts.

import { Extension, InputRule, wrappingInputRule } from "@tiptap/core";
import { Heading } from "@tiptap/extension-heading";
import { BulletList, OrderedList } from "@tiptap/extension-list";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { COMECO_DA_LINHA, tipoDaDigitacao, tipoDoAtalho } from "./atalhos-do-tipo";
import { idNaCopia } from "./copia-do-apud";
import { transformar } from "./transformar";

/** O Parágrafo, os Títulos e as duas listas do TipTap, sem os atalhos de fábrica (e sem o "# " do título). */
export const ParagrafoDoApud = Paragraph.extend({ addKeyboardShortcuts: () => ({}) });
export const TituloDoApud = Heading.extend({
  addKeyboardShortcuts: () => ({}),
  addInputRules: () => [],
  addAttributes() {
    return {
      ...this.parent?.(),
      // A marca do título do trabalho no começo do texto (R14h; titulo-do-comeco.ts). Não aparece na tela. Ela fica nas duas
      // partes de um título dividido: com o Enter no começo dele, o título inteiro é a parte de baixo.
      doTrabalho: {
        default: false,
        parseHTML: (el: HTMLElement) => el.hasAttribute("data-do-trabalho"),
        renderHTML: (attrs: Record<string, unknown>) => (attrs.doTrabalho ? { "data-do-trabalho": "" } : {}),
      },
      // O código que a referência cruzada aponta (R23). O título dividido fica com ele nas duas partes, e
      // `identificadoresUnicos` (partes.ts) escolhe qual das duas é a de sempre.
      id: idNaCopia,
    };
  },
});
// Só "- " e "1. " começam uma lista, também dentro de um item ou da citação longa (R24). As regras de fábrica aceitavam qualquer número
// ("1985. " no começo de um parágrafo virava lista, e o ano não era gravado) e também "+ " e "* ".
export const ListaDoApud = BulletList.extend({
  addKeyboardShortcuts: () => ({}),
  addInputRules() {
    return [wrappingInputRule({ find: /^-\s$/, type: this.type })];
  },
});
export const ListaEmSequenciaDoApud = OrderedList.extend({
  addKeyboardShortcuts: () => ({}),
  addInputRules() {
    return [wrappingInputRule({ find: /^1\.\s$/, type: this.type })];
  },
});

/**
 * Os atalhos e a digitação que mudam o tipo do bloco. A prioridade é maior que
 * a dos atalhos e regras de fábrica que sobraram (a lista dentro de um item de
 * lista, por exemplo, continua como antes: só os blocos de cima mudam aqui).
 */
export const TipoDoBlocoRapido = Extension.create({
  name: "tipoDoBlocoRapido",
  priority: 1100,

  addProseMirrorPlugins() {
    const editor = this.editor;
    // As teclas (pelo código) cujo "apertar" o editor já viu. O Windows pode engolir o "apertar" de
    // algumas combinações (o Ctrl+Shift+0 no teclado de alguns computadores) e deixar chegar só o "soltar".
    const apertadas = new Set<string>();
    return [
      new Plugin({
        key: new PluginKey("tipoDoBlocoRapido"),
        props: {
          handleKeyDown: (_view, ev) => {
            apertadas.add(ev.code);
            const tipo = tipoDoAtalho(ev);
            if (!tipo) return false;
            // Num bloco que não muda de tipo (figura, tabela, Espaço), a tecla não faz nada, mas também não vaza.
            editor.commands.transformarBloco(tipo);
            return true;
          },
          handleDOMEvents: {
            blur: () => {
              apertadas.clear();
              return false;
            },
            keyup: (_view, ev) => {
              const viuOApertar = apertadas.delete(ev.code);
              // Só vale quando o "apertar" não chegou (senão o atalho agiria duas vezes).
              const tipo = viuOApertar ? null : tipoDoAtalho({ code: ev.code, ctrlKey: ev.ctrlKey, shiftKey: ev.shiftKey, altKey: ev.altKey, metaKey: ev.metaKey });
              if (!tipo) return false;
              editor.commands.transformarBloco(tipo);
              return true;
            },
          },
        },
      }),
    ];
  },

  addInputRules() {
    return [
      new InputRule({
        find: COMECO_DA_LINHA,
        handler: ({ state, range, match }) => {
          const para = tipoDaDigitacao(match[0]);
          if (!para) return null;
          // Só nos blocos de cima: o parágrafo (qualquer tipo) ou, para os títulos, também o título.
          // Dentro de um item de lista ou de uma citação, as regras de fábrica seguem como estavam.
          const $ = state.tr.doc.resolve(range.from);
          const dono = $.parent.type.name;
          if ($.depth !== 1 || (dono !== "paragraph" && !(dono === "heading" && para.startsWith("titulo")))) return null;
          const tr = state.tr;
          tr.delete(range.from, range.to);
          if (!transformar(state, para, tr)) return null;
        },
      }),
    ];
  },
});
