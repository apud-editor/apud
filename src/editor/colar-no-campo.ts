// O colar nos campos pequenos (16f-2; pendência 4 do item 16): a janela da nota de rodapé e os campos de
// parágrafos da Abertura (a dedicatória, a epígrafe, os agradecimentos, o resumo).
//
// O que vem do Word, do Google Docs e de uma página da web passa pela mesma porta de entrada do texto
// (src/trazer/texto), com o tradutor limitado ao que o campo aceita: o itálico, o negrito, o sublinhado, o sobrescrito e o subscrito. O resto
// entra como texto (o título, a lista, a citação longa e a tabela viram parágrafos ou uma linha) e a conferência
// diz; o que não tem como entrar (a figura, a nota dentro do campo) fica em "não veio", com o texto à vista. O
// Ctrl+Shift+V cola só o texto, como no texto principal.
//
// Na nota, que é um parágrafo só (e no resumo da ABNT, de parágrafo único), tudo entra numa linha.

import { Extension, type Editor } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { ehFormula, ehTexto, textoSimples, type Bloco, type ItemDeLista, type Trecho, type TrechoDeTexto } from "../documento/modelo";
import { lerHtml } from "../trazer/texto/html";
import { traduzir, type Conferencia, type LinhaDaConferencia } from "../trazer/texto/tradutor";
import { comecoDoTexto } from "../trazer/texto/forma";
import { colagemComPecas } from "./citar";
import { colarBlocos, linhaColada, paragrafosColados } from "./colar";

/** O campo: a nota (um parágrafo, com citações), um texto da Abertura com vários parágrafos ou com um só. */
export type JeitoDoCampo = "nota" | "paragrafos" | "unico";

const textoDe = (trechos: readonly Trecho[]) => textoSimples(trechos).replace(/\s+/g, " ").trim();

/**
 * O texto traduzido, limitado ao que o campo aceita: só parágrafos, com o itálico, o negrito, o sublinhado, o sobrescrito e o subscrito (e, na
 * nota, as citações). Na nota e no campo de um parágrafo só, um parágrafo. A conferência ganha o que mudou.
 */
export function limitarAoCampo(blocos: readonly Bloco[], conferencia: Conferencia, jeito: JeitoDoCampo): { paragrafos: Trecho[][]; conferencia: Conferencia } {
  const simples: LinhaDaConferencia[] = conferencia.simples.map((l) => ({ ...l, ocorrencias: [...l.ocorrencias] }));
  const naoVeio: LinhaDaConferencia[] = conferencia.naoVeio.map((l) => ({ ...l, ocorrencias: [...l.ocorrencias] }));
  const avisar = (linhas: LinhaDaConferencia[], rotulo: string, o: { detalhe?: string; perto?: string }) => {
    let l = linhas.find((x) => x.rotulo === rotulo);
    if (!l) linhas.push((l = { rotulo, ocorrencias: [] }));
    l.ocorrencias.push({ ...(o.detalhe ? { detalhe: o.detalhe } : {}), ...(o.perto ? { perto: o.perto } : {}) });
  };
  const paragrafos: Trecho[][] = [];
  /** Os trechos que cabem: o texto e, na nota, as citações e as referências cruzadas; a nota de dentro não cabe. */
  const cabem = (trechos: readonly Trecho[]): Trecho[] => {
    const saida: Trecho[] = [];
    for (const t of trechos) {
      if (ehTexto(t)) saida.push(t);
      else if ("nota" in t) avisar(naoVeio, "Nota de rodapé (aqui não cabe nota)", { detalhe: textoDe(t.nota.trechos as Trecho[]), perto: comecoDoTexto(textoDe(trechos)) });
      else if (jeito === "nota") saida.push(t);
      // Fora da nota, a fórmula entra como o código dela.
      else if (ehFormula(t)) saida.push({ texto: t.formula });
      else avisar(naoVeio, "Citação ligada a uma obra (aqui não cabe citação)", { perto: comecoDoTexto(textoDe(trechos)) });
    }
    return saida;
  };
  const itens = (is: readonly ItemDeLista[]): Trecho[][] => is.flatMap((i) => [i.trechos, ...(i.maisParagrafos ?? []), ...itens(i.subitens ?? [])]);
  for (const b of blocos) {
    switch (b.tipo) {
      case "paragrafo":
        paragrafos.push(cabem(b.trechos));
        break;
      case "titulo":
        avisar(simples, "Título (entrou como parágrafo)", { detalhe: textoDe(b.trechos) });
        paragrafos.push(cabem(b.trechos));
        break;
      case "citacaoLonga":
        avisar(simples, "Citação longa (entrou como parágrafo)", { perto: comecoDoTexto(b.paragrafos.map(textoDe).join(" ")) });
        for (const p of b.paragrafos) paragrafos.push(cabem(p));
        break;
      case "lista":
        avisar(simples, "Lista (os itens entraram como parágrafos)", { perto: comecoDoTexto(itens(b.itens).map(textoDe).join(" ")) });
        for (const p of itens(b.itens)) paragrafos.push(cabem(p));
        break;
      case "tabela":
        avisar(simples, "Tabela (cada linha entrou como um parágrafo)", { perto: comecoDoTexto(b.linhas.flat().map(textoDe).join(" ")) });
        for (const linha of b.linhas) paragrafos.push(linha.flatMap((c, k) => (k ? [{ texto: " " }, ...cabem(c)] : cabem(c))));
        break;
      case "figura":
        avisar(naoVeio, "Figura (aqui não cabe figura)", { detalhe: textoDe(b.titulo ?? []) || undefined });
        break;
      default:
        break;
    }
  }
  const comTexto = paragrafos.filter((p) => p.some((t) => !ehTexto(t) || t.texto.trim()));
  const uma = jeito !== "paragrafos" ? [comTexto.flatMap((p, k) => (k ? [{ texto: " " } as TrechoDeTexto, ...p] : p))].filter((p) => p.length) : comTexto;
  return { paragrafos: uma, conferencia: { ...conferencia, simples, naoVeio, sugestoes: [] } };
}

/** O que o colar do campo precisa de quem o usa. */
export interface OpcoesDoColarNoCampo {
  jeito: JeitoDoCampo;
  /** Quem mostra o aviso do que não veio (a janela da nota; no texto da Abertura, o aviso do editor). */
  aoColar?: () => ((c: Conferencia) => void) | null | undefined;
}

/** Cola no campo. Devolve false só quando o próprio editor deve colar (o que veio do Apud com citações). */
export function colarNoCampo(editor: Editor, o: { html: string; texto: string; soTexto: boolean }, opcoes: OpcoesDoColarNoCampo): { tratado: boolean; pronto: Promise<void> } {
  const soTexto = () => {
    const partes = paragrafosColados(o.texto);
    if (!partes.length) return;
    const paragrafos = partes.length > 1 && opcoes.jeito === "paragrafos" ? partes : [linhaColada(o.texto, editor.state.selection)];
    const tr = colarBlocos(editor.state, paragrafos.map((p) => ({ tipo: "paragrafo", trechos: [{ texto: p }] })));
    if (tr) editor.view.dispatch(tr);
  };
  if (!o.soTexto && colagemComPecas(o.html)) return { tratado: false, pronto: Promise.resolve() };
  if (o.soTexto || !o.html.trim()) {
    soTexto();
    return { tratado: true, pronto: Promise.resolve() };
  }
  // As imagens não entram (o campo não tem figura): nem se leem.
  const pronto = traduzir(lerHtml(o.html), { prepararImagem: async () => null })
    .then((trazido) => {
      if (editor.isDestroyed) return;
      const r = limitarAoCampo(trazido.blocos, trazido.conferencia, opcoes.jeito);
      if (!r.paragrafos.length) soTexto();
      else {
        const tr = colarBlocos(editor.state, r.paragrafos.map((trechos) => ({ tipo: "paragrafo", trechos })));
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
