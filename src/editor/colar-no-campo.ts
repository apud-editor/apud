// O colar nos campos pequenos (16f-2; pendência 4 do item 16): a janela da nota de rodapé e os campos de
// parágrafos da Abertura (a dedicatória, a epígrafe, os agradecimentos, o resumo). A equação em linha própria entra na frase (R27b; na nota e no resumo).
//
// O que vem do Word, do Google Docs e de uma página da web passa pela mesma porta de entrada do texto
// (src/trazer/texto), com o tradutor limitado ao que o campo aceita: o itálico, o negrito, o sublinhado, o sobrescrito e o subscrito. O resto
// entra como texto (o título, a lista, a citação longa e a tabela viram parágrafos ou uma linha) e a conferência
// diz; o que não tem como entrar (a figura, a nota dentro do campo) fica em "não veio", com o texto à vista. O
// Ctrl+Shift+V cola só o texto, como no texto principal.
//
// Na nota, que é um parágrafo só (e numa célula da errata), tudo entra numa linha. No resumo, cada parágrafo entra no seu,
// e as linhas em que um PDF parte o texto se juntam (R27o-8).

import { Extension, type Editor } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { lerHtml } from "../trazer/texto/html";
import { traduzir, type Conferencia } from "../trazer/texto/tradutor";
import type { Trecho } from "../documento/modelo";
import { colagemComPecas } from "./citar";
import { colarBlocos, linhaColada, paragrafosColados } from "./colar";
import { limitarAoCampo, type JeitoDoCampo } from "./limitar-ao-campo";

export type { JeitoDoCampo };

/** O que o colar do campo precisa de quem o usa. */
export interface OpcoesDoColarNoCampo {
  jeito: JeitoDoCampo;
  /** Quem mostra o aviso do que não veio (a janela da nota; no texto da Abertura, o aviso do editor). */
  aoColar?: () => ((c: Conferencia) => void) | null | undefined;
  /** O campo aceita menos que um texto da Abertura (um título, R27e-3): tira dos trechos o que não cabe. */
  limpar?: (trechos: readonly Trecho[]) => Trecho[];
}

/** Uma linha assim acaba a frase. */
const ACABA_A_FRASE = /[.!?…:;]["”’»)\]]*$/;
/** O nome de uma parte do resumo no começo da linha: "Métodos: …", "Métodos. …". */
const NOME_DA_PARTE = /^\p{Lu}[\p{L} ]{2,30}[:.]\s/u;

/**
 * Os parágrafos de um texto simples colado no resumo (R27o-8). O PDF dá uma quebra no fim de cada linha: ela não é um parágrafo quando a
 * palavra seguinte não caberia na linha. Só vale se alguma linha cheia para no meio da frase; fora disso, cada linha é um parágrafo.
 */
export function semAsLinhasDoPdf(texto: string): string[] {
  const grupos = texto.replace(/\r\n?/g, "\n").split(/\n[ \t\u00a0]*\n/).map(paragrafosColados).filter((g) => g.length);
  const maior = Math.max(0, ...grupos.flat().map((l) => l.length));
  const cheia = (l: string, seguinte: string) => l.length + 1 + seguinte.split(" ")[0].length > maior * 0.85;
  const noMeio = grupos.some((g) => g.some((l, k) => k + 1 < g.length && cheia(l, g[k + 1]) && !ACABA_A_FRASE.test(l)));
  if (!noMeio) return grupos.flat();
  return grupos.flatMap((g) =>
    g.reduce<string[]>((saida, l, k) => {
      if (k && cheia(g[k - 1], l) && !(ACABA_A_FRASE.test(g[k - 1]) && NOME_DA_PARTE.test(l))) saida[saida.length - 1] += ` ${l}`;
      else saida.push(l);
      return saida;
    }, []),
  );
}

/** Cola no campo. Devolve false só quando o próprio editor deve colar (o que veio do Apud com citações). */
export function colarNoCampo(editor: Editor, o: { html: string; texto: string; soTexto: boolean }, opcoes: OpcoesDoColarNoCampo): { tratado: boolean; pronto: Promise<void> } {
  const soTexto = () => {
    const partes = paragrafosColados(o.texto);
    if (!partes.length) return;
    const inteiros = opcoes.jeito === "resumo" ? semAsLinhasDoPdf(o.texto) : partes;
    const paragrafos = inteiros.length > 1 && (opcoes.jeito === "paragrafos" || opcoes.jeito === "resumo") ? inteiros : [linhaColada(o.texto, editor.state.selection)];
    const tr = colarBlocos(editor.state, paragrafos.map((p) => ({ tipo: "paragrafo", trechos: [{ texto: p }] })));
    if (tr) editor.view.dispatch(tr);
  };
  if (!o.soTexto && !opcoes.limpar && colagemComPecas(o.html)) return { tratado: false, pronto: Promise.resolve() };
  if (o.soTexto || !o.html.trim()) {
    soTexto();
    return { tratado: true, pronto: Promise.resolve() };
  }
  // As imagens não entram (o campo não tem figura): nem se leem.
  const pronto = traduzir(lerHtml(o.html), { prepararImagem: async () => null })
    .then((trazido) => {
      if (editor.isDestroyed) return;
      const r = limitarAoCampo(trazido.blocos, trazido.conferencia, opcoes.jeito, !!editor.schema.nodes.formula);
      if (!r.paragrafos.length) soTexto();
      else {
        const tr = colarBlocos(editor.state, r.paragrafos.map((trechos) => ({ tipo: "paragrafo", trechos: opcoes.limpar?.(trechos) ?? trechos })));
        if (tr) editor.view.dispatch(tr);
      }
      editor.commands.focus();
      opcoes.aoColar?.()?.(r.conferencia);
    })
    .catch(() => soTexto());
  return { tratado: true, pronto };
}

/** O Ctrl+Shift+V vale por um instante: o colar que chega logo depois é só o texto. */
const JANELA_DO_SO_TEXTO_MS = 1000;

/** O colar dos campos pequenos (Ctrl+V com o que o campo aceita, Ctrl+Shift+V só o texto). */
export function colarDoCampo(opcoes: OpcoesDoColarNoCampo) {
  return Extension.create({
    name: "colarDoCampo",
    priority: 1000,
    addProseMirrorPlugins() {
      const editor = this.editor;
      let soTextoAte = 0;
      return [
        new Plugin({
          key: new PluginKey("colarDoCampo"),
          props: {
            handleKeyDown: (_view, e) => {
              if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === "KeyV") soTextoAte = Date.now() + JANELA_DO_SO_TEXTO_MS;
              return false;
            },
            handlePaste: (_view, event) => {
              if (!event.clipboardData) return false;
              const soTexto = Date.now() < soTextoAte;
              soTextoAte = 0;
              const html = event.clipboardData.getData("text/html") ?? "";
              const texto = event.clipboardData.getData("text/plain") ?? "";
              return colarNoCampo(editor, { html, texto, soTexto }, opcoes).tratado;
            },
          },
        }),
      ];
    },
  });
}
