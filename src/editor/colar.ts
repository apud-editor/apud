// O colar no editor (16a; escolha 1 do Francisco, 09/12/2026): o Ctrl+V traz a estrutura, e o
// Ctrl+Shift+V cola só o texto, como no Google Docs. Troca a decisão da versão 1 ("colar sem formatação").
//
// O que vem do Word, do Google Docs, do LibreOffice e de uma página da web chega como HTML na área de
// transferência e passa pela porta de entrada (src/trazer/texto): o mesmo leitor e o mesmo tradutor do
// "Novo trabalho a partir de um arquivo". Vem a estrutura (o itálico, o negrito, os títulos, as listas, as
// notas, as tabelas); a aparência continua vindo do modelo.
//
// As duas exceções de antes continuam: o que vem do próprio Apud com citações (o editor cola como está) e
// a planilha (Excel, Calc, Google Planilhas: preenche a grade, ou vira uma tabela num parágrafo vazio).
// Dentro de uma célula de tabela, o colar é o de antes (PR #105): a planilha preenche a grade, e o resto
// entra como texto na célula.
//
// O colar não abre janela (decisão do Claude): quando alguma coisa não veio, a tela mostra um aviso curto
// com "Ver o que não veio" (Editor.tsx).

import { Extension, type Editor } from "@tiptap/core";
import { Fragment, Slice } from "@tiptap/pm/model";
import { Plugin, PluginKey, Selection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Bloco, Imagem } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { ehDePlanilha, lerHtml } from "../trazer/texto/html";
import { traduzir, type TextoTrazido } from "../trazer/texto/tradutor";
import { formatoPelosBytes, type ImagemDeFora } from "../trazer/texto/forma";
import { armazenamento } from "../arquivos/armazenamento";
import type { Conferencia } from "../trazer/texto/tradutor";
import { colagemDoApud } from "./citar";
import { colarNaGrade, cursorNaGrade, planilhaColada, tabelaDaPlanilha } from "./ilustracoes";
import { lerImagemDoArquivo, tipoDoFormato, type ImagensNoEditor } from "./imagens";

export type JeitoDeColar = "apud" | "planilha" | "texto" | "estrutura";

/** Como colar o que está na área de transferência. */
export function jeitoDeColar(o: { html: string; texto: string; soTexto: boolean; naGrade: boolean }): JeitoDeColar {
  if (o.soTexto) return "texto";
  if (colagemDoApud(o.html)) return "apud";
  if (o.naGrade) return planilhaColada(o.texto, o.html) ? "planilha" : "texto";
  if (!o.html.trim()) return "texto";
  if (ehDePlanilha(o.html) && planilhaColada(o.texto, o.html)) return "planilha";
  return "estrutura";
}

/**
 * A imagem colada, pronta para o trabalho: a foto grande é reduzida ao tamanho de impressão, como ao
 * inserir uma figura (imagens.ts). Se o navegador não conseguir abri-la (estragada), nulo: a figura vai
 * para "não veio".
 */
export function prepararImagemColada(i: ImagemDeFora): Promise<Imagem | null> {
  const nome = i.nome ?? `imagem.${i.formato}`;
  return lerImagemDoArquivo(new File([i.bytes as BlobPart], nome, { type: tipoDoFormato(i.formato) })).catch(() => null);
}

/**
 * A imagem que o Word deixou num arquivo temporário ao copiar (16b; pendência 2 do item 16): a área de
 * transferência traz só o caminho dela (`file:///…/clip_image002.png`), e só o programa instalado a lê.
 * Na prévia no navegador, nula: a figura vai para "não veio".
 */
export async function lerImagemDoComputador(caminho: string, ler = armazenamento.lerImagemColada): Promise<ImagemDeFora | null> {
  if (!ler) return null;
  const bytes = await ler(caminho).catch(() => null);
  const formato = bytes?.length ? formatoPelosBytes(bytes) : null;
  if (!bytes || !formato) return null;
  return { bytes, formato, nome: caminho.split(/[\\/]/).pop() || `imagem.${formato}` };
}

/** Lê e traduz o HTML colado. */
export function traduzirColado(
  html: string,
  prepararImagem: (i: ImagemDeFora) => Promise<Imagem | null> = prepararImagemColada,
  lerCaminho: (caminho: string) => Promise<ImagemDeFora | null> = lerImagemDoComputador,
): Promise<TextoTrazido> {
  return traduzir(lerHtml(html), { prepararImagem, lerCaminho });
}

/**
 * Põe os blocos colados no lugar da seleção, numa transação só (um Ctrl+Z desfaz). Um parágrafo só entra
 * no meio da frase, como texto; vários blocos partem o parágrafo do cursor: o primeiro e o último
 * parágrafo colados se juntam ao texto de antes e ao de depois, como no Word; num parágrafo vazio, os
 * blocos entram no lugar dele. Nulo se não há o que colar.
 */
export function colarBlocos(state: EditorState, blocos: Bloco[]): Transaction | null {
  if (!blocos.length) return null;
  const nos = (editorDosBlocos(blocos).content ?? []).map((json) => state.schema.nodeFromJSON(json));
  const { $from, empty } = state.selection;
  // No parágrafo vazio, os blocos entram no lugar dele (não sobra uma linha vazia depois).
  if (empty && $from.parent.type.name === "paragraph" && $from.parent.content.size === 0 && $from.depth > 0) {
    const tr = state.tr.replaceWith($from.before(), $from.after(), nos);
    const fim = $from.before() + nos.reduce((n, no) => n + no.nodeSize, 0);
    return tr.setSelection(Selection.near(tr.doc.resolve(fim), -1)).scrollIntoView();
  }
  const aberto = (i: number) => (nos[i].type.name === "paragraph" ? 1 : 0);
  const slice = new Slice(Fragment.from(nos), aberto(0), aberto(nos.length - 1));
  return state.tr.replaceSelection(slice).scrollIntoView();
}

/** Divide o texto colado em parágrafos: cada quebra de linha é um parágrafo novo. */
export function paragrafosColados(texto: string): string[] {
  return texto
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[\t\u00a0 ]+/g, " ").replace(/ {2,}/g, " ").trim())
    .filter(Boolean);
}

/** Onde só cabe uma linha de texto: a célula da tabela, o título e a fonte da figura e os campos parecidos. */
function soUmaLinha(state: EditorState): boolean {
  const pai = state.selection.$from.parent;
  return cursorNaGrade(state) || (pai.type.name !== "paragraph" && pai.type.name !== "heading");
}

/** Cola o texto simples: cada linha um parágrafo; onde só cabe uma linha, tudo numa linha. */
function colarTexto(editor: Editor, texto: string) {
  const partes = paragrafosColados(texto);
  if (partes.length === 0) return; // sem texto (uma imagem, por exemplo): ignora
  const conteudo =
    partes.length === 1 || soUmaLinha(editor.state)
      ? { type: "text", text: partes.join(" ") }
      : partes.map((p) => ({ type: "paragraph", content: [{ type: "text", text: p }] }));
  editor.chain().focus().insertContent(conteudo).run();
}

/** O que o colar precisa da tela do trabalho. */
export interface OpcoesDoColar {
  /** Onde guardar as imagens das figuras coladas. Sem isto (nos testes), as figuras entram sem guardar a imagem. */
  imagens?: () => ImagensNoEditor | undefined;
  /** Quem mostra o aviso do que não veio. */
  aoColar?: () => ((c: Conferencia) => void) | null | undefined;
  /** Para os testes, que não têm como abrir imagem. */
  prepararImagem?: (i: ImagemDeFora) => Promise<Imagem | null>;
}

/**
 * Cola o que veio da área de transferência no editor. Devolve false só quando o próprio editor deve colar
 * (o que veio do Apud). O colar com estrutura termina depois (as imagens são lidas antes de entrar): a
 * promessa devolvida diz quando.
 */
export function colarNoEditor(
  editor: Editor,
  o: { html: string; texto: string; soTexto: boolean },
  opcoes: OpcoesDoColar = {},
): { tratado: boolean; pronto: Promise<void> } {
  const estado = editor.state;
  const naGrade = cursorNaGrade(estado);
  const jeito = jeitoDeColar({ ...o, naGrade });
  if (jeito === "apud") return { tratado: false, pronto: Promise.resolve() };
  if (jeito === "planilha") {
    const planilha = planilhaColada(o.texto, o.html);
    const tr = planilha && (naGrade ? colarNaGrade(estado, planilha) : tabelaDaPlanilha(estado, planilha));
    if (tr) {
      editor.view.dispatch(tr);
      return { tratado: true, pronto: Promise.resolve() };
    }
    colarTexto(editor, o.texto);
    return { tratado: true, pronto: Promise.resolve() };
  }
  if (jeito === "texto" || soUmaLinha(estado)) {
    colarTexto(editor, o.texto);
    return { tratado: true, pronto: Promise.resolve() };
  }
  const pronto = traduzirColado(o.html, opcoes.prepararImagem)
    .then((trazido) => {
      if (editor.isDestroyed) return;
      if (!trazido.blocos.length) {
        // O HTML não trouxe texto (uma imagem que não veio, por exemplo): fica o texto simples, se houver.
        colarTexto(editor, o.texto);
      } else {
        const guardar = opcoes.imagens?.();
        for (const i of trazido.imagens) guardar?.adicionar(i);
        const tr = colarBlocos(editor.state, trazido.blocos);
        if (tr) editor.view.dispatch(tr);
        editor.commands.focus();
      }
      opcoes.aoColar?.()?.(trazido.conferencia);
    })
    .catch(() => colarTexto(editor, o.texto));
  return { tratado: true, pronto };
}

/**
 * Lê a área de transferência para o menu Editar › Colar (o Ctrl+V não passa por aqui: ele traz os dados no
 * próprio colar). O HTML vem sem a limpeza do navegador, que tiraria as notas do Word. Nulo se o
 * navegador não deixar ler.
 */
export async function lerAreaDeTransferencia(): Promise<{ html: string; texto: string } | null> {
  const area = typeof navigator === "undefined" ? undefined : navigator.clipboard;
  if (!area) return null;
  try {
    // O "unsanitized" é do Chromium (e do WebView2 do Windows); os outros navegadores ignoram.
    const ler = area.read as (opcoes?: { unsanitized: string[] }) => Promise<ClipboardItems>;
    const itens = await ler.call(area, { unsanitized: ["text/html"] });
    let html = "";
    let texto = "";
    for (const item of itens) {
      if (!html && item.types.includes("text/html")) html = await (await item.getType("text/html")).text();
      if (!texto && item.types.includes("text/plain")) texto = await (await item.getType("text/plain")).text();
    }
    return { html, texto };
  } catch {
    try {
      return { html: "", texto: await area.readText() };
    } catch {
      return null;
    }
  }
}

/** O Ctrl+Shift+V vale por um instante: o colar que chega logo depois é só o texto. */
const JANELA_DO_SO_TEXTO_MS = 1000;

/** O colar do editor (Ctrl+V com estrutura, Ctrl+Shift+V só o texto) e o arrastar de fora (só o texto). */
export function colarDoApud(opcoes: OpcoesDoColar = {}) {
  return Extension.create({
    name: "colarDoApud",
    // Antes do colar da tabela (prosemirror-tables), que também quer a colagem
    // quando o cursor está numa tabela: a planilha tem de passar por aqui primeiro.
    priority: 1000,
    addProseMirrorPlugins() {
      const editor = this.editor;
      let soTextoAte = 0;
      return [
        new Plugin({
          key: new PluginKey("colarDoApud"),
          props: {
            handleKeyDown: (_view, e) => {
              if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === "KeyV") soTextoAte = Date.now() + JANELA_DO_SO_TEXTO_MS;
              return false;
            },
            handlePaste: (_view, event) => {
              // Sem os dados (o colar do menu, que já tratou o resto): o editor cola como está.
              if (!event.clipboardData) return false;
              const soTexto = Date.now() < soTextoAte;
              soTextoAte = 0;
              const html = event.clipboardData?.getData("text/html") ?? "";
              const texto = event.clipboardData?.getData("text/plain") ?? "";
              return colarNoEditor(editor, { html, texto, soTexto }, opcoes).tratado;
            },
            // Texto arrastado de fora entra sem formatação.
            handleDrop: (_view, event, _slice, moved) => {
              if (moved) return false;
              const partes = paragrafosColados(event.dataTransfer?.getData("text/plain") ?? "");
              if (partes.length === 0) return false;
              editor.chain().focus().insertContent(partes.join(" ")).run();
              return true;
            },
          },
        }),
      ];
    },
  });
}
