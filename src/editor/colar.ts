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
//
// O reconhecimento (16f-2): o que foi colado passa pelo mesmo reconhecimento de abrir um arquivo, do jeito do
// colar (sem a capa, a Abertura e os dados, que são do trabalho todo). O que é palpite (o título feito à mão, a
// legenda num parágrafo, a citação escrita "(Silva, 2019)") entra como veio e vira sugestão no aviso ("2
// sugestões para conferir"). A pessoa marca as que quer na janela, e o trecho colado é refeito com elas, numa
// transação só (um Ctrl+Z desfaz), se ele não mudou desde o colar.

import type { EditorView } from "@tiptap/pm/view";
import { Extension, type Editor } from "@tiptap/core";
import { Fragment, Slice, type Node as NoPM } from "@tiptap/pm/model";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, Plugin, PluginKey, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Bloco, Imagem, Referencia } from "../documento/modelo";
import { aplicarSugestoes, reconhecer, type ContextoDoReconhecimento, type SugestaoDaConferencia } from "../trazer/texto/reconhecer";
import { editorDosBlocos, NO_DA_FIGURA } from "../documento/tiptap";
import { ehDePlanilha, lerHtml } from "../trazer/texto/html";
import { traduzir, type TextoTrazido } from "../trazer/texto/tradutor";
import { formatoPelosBytes, type ImagemDeFora } from "../trazer/texto/forma";
import { armazenamento } from "../arquivos/armazenamento";
import type { Conferencia } from "../trazer/texto/tradutor";
import type { BlocoDeFora, DocumentoDeFora, PedacoDeFora } from "../trazer/texto/forma";
import { colagemComPecas, colagemDoApud } from "./citar";
import { EscritorDaCopia, guardarImagensDaCopia, semOQueEDoOutroTrabalho, trazerImagensDaCopia } from "./copia-do-apud";
import { obrasNoHtmlColado, trocarObrasNoHtml } from "./copiar-e-colar";
import { semControles } from "../documento/texto-limpo";
import { linguagemDeFora } from "../codigo/linguagens";
import { codigoDeFora, semAQuebraDoFim } from "../documento/codigo";
import { algoritmoDoCursor, ehLinhaDoAlgoritmo, linhasDoPedaco, linhasDoTexto, porLinhas, type LinhaQueChega } from "./algoritmo-no-texto";
import { blocoDeCodigoNovo, codigoDoCursor, ehTextoDoCodigo, inserirCodigo } from "./codigo-no-texto";
import { MARCA_DE_CODIGO } from "./marca-de-codigo";
import { colarNaGrade, cursorNaGrade, planilhaColada, tabelaDaPlanilha } from "./ilustracoes";
import { parteSelecionada } from "./partes-da-figura";
import { acertarACopia, colarACopia } from "./pedacos-da-copia";
import { seguirOTrecho } from "./lugar-que-segue";
import { limitarAoCampo } from "./limitar-ao-campo";
import { lerFiguraDoArquivo } from "./figura-em-pdf";
import { tipoDoFormato, type ImagensNoEditor } from "./imagens";

export type JeitoDeColar = "apud" | "planilha" | "texto" | "estrutura";

/** Como colar o que está na área de transferência. */
export function jeitoDeColar(o: { html: string; texto: string; soTexto: boolean; naGrade: boolean }): JeitoDeColar {
  if (o.soTexto) return "texto";
  // Na célula da tabela, só o que tem uma peça do programa: os parágrafos copiados entram como texto, numa linha.
  if (o.naGrade ? colagemComPecas(o.html) : colagemDoApud(o.html)) return "apud";
  if (o.naGrade) return planilhaColada(o.texto, o.html) ? "planilha" : "texto";
  if (!o.html.trim()) return "texto";
  if (ehDePlanilha(o.html) && planilhaColada(o.texto, o.html)) return "planilha";
  return "estrutura";
}

/**
 * A imagem colada, pronta para o trabalho: a foto grande é reduzida ao tamanho de impressão, como ao
 * inserir uma figura (imagens.ts). Se o navegador não conseguir abri-la (estragada), nulo: a figura vai
 * para "não veio". O PDF de um Markdown entra na página que ele diz, ou na primeira.
 */
export function prepararImagemColada(i: ImagemDeFora): Promise<Imagem | null> {
  const nome = i.nome ?? `imagem.${i.formato}`;
  return lerFiguraDoArquivo(new File([i.bytes as BlobPart], nome, { type: tipoDoFormato(i.formato) }), { pagina: i.pagina }).catch(() => null);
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
  return colarBlocosNa(state.tr, blocos);
}

/**
 * O lugar onde se colou, quando o que entra só fica pronto depois (a foto grande, R17b): segue o texto que a pessoa continua
 * escrevendo. `ler` dá a seleção de lá no texto de agora e se o cursor saiu dela.
 */
function lugarDoColar(editor: Editor) {
  const sel = editor.state.selection;
  const lugar = seguirOTrecho(editor, sel.from, sel.to);
  return {
    parar: lugar.parar,
    ler(): { selecao: Selection; cursorSaiu: boolean } {
      const { doc, selection } = editor.state;
      const { de, ate } = lugar.ler();
      if (selection.from === de && selection.to === ate) return { selecao: selection, cursorSaiu: false };
      const no = de < ate && sel instanceof NodeSelection ? doc.nodeAt(de) : null;
      if (no && NodeSelection.isSelectable(no) && de + no.nodeSize === ate) return { selecao: NodeSelection.create(doc, de), cursorSaiu: true };
      return { selecao: TextSelection.between(doc.resolve(de), doc.resolve(ate)), cursorSaiu: true };
    },
  };
}

/** Põe o cursor no lugar do colar, se ele saiu de lá, para o texto simples entrar ali. */
function irAoLugar(editor: Editor, lugar: ReturnType<typeof lugarDoColar>) {
  const { selecao, cursorSaiu } = lugar.ler();
  if (cursorSaiu) editor.view.dispatch(editor.state.tr.setSelection(selecao).setMeta("addToHistory", false));
}

/** O mesmo, numa transação que já começou (o trecho colado refeito com as sugestões, 16f-2). */
function colarBlocosNa(tr: Transaction, blocos: Bloco[]): Transaction | null {
  if (!blocos.length) return null;
  const schema = tr.doc.type.schema;
  const nos = (editorDosBlocos(blocos).content ?? []).map((json) => schema.nodeFromJSON(json));
  const { $from } = tr.selection;
  // No parágrafo vazio, os blocos entram no lugar dele (não sobra uma linha vazia depois).
  if (noParagrafoVazio(tr.selection)) {
    tr.replaceWith($from.before(), $from.after(), nos);
    const fim = $from.before() + nos.reduce((n, no) => n + no.nodeSize, 0);
    return depoisDaEquacao(tr.setSelection(Selection.near(tr.doc.resolve(fim), -1))).scrollIntoView();
  }
  const aberto = (i: number) => (nos[i].type.name === "paragraph" ? 1 : 0);
  const slice = new Slice(Fragment.from(nos), aberto(0), aberto(nos.length - 1));
  tr.replaceSelection(slice);
  return depoisDaEquacao(tr).scrollIntoView();
}

/**
 * O cursor depois do que se colou. Se a última coisa é uma equação, ela fica selecionada, e a primeira letra que se escrevesse a
 * apagaria: o cursor vai para o texto de depois dela, num parágrafo novo se não há outro (R27b).
 */
function depoisDaEquacao(tr: Transaction): Transaction {
  const { selection } = tr;
  if (!(selection instanceof NodeSelection) || selection.node.type.name !== "equacao") return tr;
  const { $to, to } = selection;
  const seguinte: NoPM | null = tr.doc.nodeAt(to);
  if (!seguinte?.isTextblock) {
    const paragrafo = tr.doc.type.schema.nodes.paragraph;
    if (!$to.parent.canReplaceWith($to.indexAfter(), $to.indexAfter(), paragrafo)) return tr;
    tr.insert(to, paragrafo.create());
  }
  return tr.setSelection(TextSelection.create(tr.doc, to + 1));
}

const noParagrafoVazio = (sel: Selection) => sel.empty && sel.$from.parent.type.name === "paragraph" && sel.$from.parent.content.size === 0 && sel.$from.depth > 0;

/**
 * Os blocos colados que se juntam ao texto de antes ou de depois do cursor (o primeiro e o último parágrafo,
 * no meio de um parágrafo com texto): neles não cabe a sugestão de título nem a de legenda (16f-2).
 */
function blocosQueSeJuntam(sel: Selection, blocos: readonly Bloco[]): Set<number> {
  const juntos = new Set<number>();
  if (!blocos.length || noParagrafoVazio(sel)) return juntos;
  if (blocos[0].tipo === "paragrafo" && sel.$from.parent.isTextblock && sel.$from.parentOffset > 0) juntos.add(0);
  const ultimo = blocos.length - 1;
  if (blocos[ultimo].tipo === "paragrafo" && sel.$to.parent.isTextblock && sel.$to.parentOffset < sel.$to.parent.content.size) juntos.add(ultimo);
  return juntos;
}

// ---------------------------------------------------------------------------
// O trecho colado e as sugestões (16f-2)

/** Onde está o último trecho colado: do começo do primeiro bloco que ele tocou ao fim do último (no texto de agora). */
interface RegiaoDoColado {
  id: number;
  de: number;
  ate: number;
}

const CHAVE_DO_COLADO = new PluginKey<RegiaoDoColado | null>("trechoColado");

/** O plugin que acompanha o lugar do último trecho colado enquanto o texto muda em volta dele. */
function plugueDoColado() {
  return new Plugin<RegiaoDoColado | null>({
    key: CHAVE_DO_COLADO,
    state: {
      init: () => null,
      apply: (tr, atual) => {
        const nova = tr.getMeta(CHAVE_DO_COLADO) as RegiaoDoColado | null | undefined;
        if (nova !== undefined) return nova;
        if (!atual || !tr.docChanged) return atual;
        const de = tr.mapping.map(atual.de, 1);
        const ate = tr.mapping.map(atual.ate, -1);
        return ate >= de ? { ...atual, de, ate } : null;
      },
    },
  });
}

/** O trecho colado que tem sugestões: o texto reconhecido e o que estava no lugar, para refazer o colar com elas. */
export interface ColagemComSugestoes {
  id: number;
  /** O que foi colado, já reconhecido: os blocos que entraram e as sugestões (os números de bloco são os destes blocos). */
  trazido: TextoTrazido;
  /** O que havia no lugar antes do colar (os blocos inteiros que ele tocou) e a seleção de então, contada a partir do começo deles. */
  antes: Fragment;
  selecao: ReturnType<Selection["toJSON"]>;
  /** O trecho logo depois do colar (e do acerto dos números dos títulos): se ele mudou, as sugestões não valem mais. */
  depois?: Fragment;
}

let ultimoId = 0;

/** Os blocos inteiros que a seleção toca, no nível de cima do texto. */
function regiaoDaSelecao(sel: Selection): { de: number; ate: number } {
  return { de: sel.$from.depth >= 1 ? sel.$from.before(1) : sel.from, ate: sel.$to.depth >= 1 ? sel.$to.after(1) : sel.to };
}

const deslocar = (json: ReturnType<Selection["toJSON"]>, n: number) => {
  const j = { ...json } as Record<string, unknown>;
  for (const k of ["anchor", "head"]) if (typeof j[k] === "number") j[k] = (j[k] as number) + n;
  return j as ReturnType<Selection["toJSON"]>;
};

/** O trecho colado ainda está como ficou logo depois do colar (a pessoa não mexeu nele nem desfez). */
export function coladoSemMudanca(state: EditorState, c: ColagemComSugestoes): boolean {
  const r = CHAVE_DO_COLADO.getState(state);
  return !!r && r.id === c.id && !!c.depois && state.doc.slice(r.de, r.ate).content.eq(c.depois);
}

/**
 * Refaz o trecho colado com as sugestões marcadas (16f-2): volta o que havia no lugar e cola de novo os blocos
 * com as sugestões, numa transação só. Devolve as obras que as citações confirmadas usam (as da biblioteca entram
 * no trabalho por quem chamou), ou nulo se o trecho mudou desde o colar.
 */
export function aplicarNoColado(
  editor: Editor,
  c: ColagemComSugestoes,
  escolhidas: readonly SugestaoDaConferencia[],
  antesDeAplicar?: (referencias: Referencia[]) => void,
): { referencias: Referencia[] } | null {
  const state = editor.state;
  const r = CHAVE_DO_COLADO.getState(state);
  if (!r || !coladoSemMudanca(state, c)) return null;
  const novo = aplicarSugestoes(c.trazido, escolhidas, true);
  if (!novo.blocos.length) return null;
  antesDeAplicar?.(novo.referencias);
  const tr = state.tr.replaceWith(r.de, r.ate, c.antes);
  tr.setSelection(Selection.fromJSON(tr.doc, deslocar(c.selecao, r.de)));
  if (!colarBlocosNa(tr, novo.blocos)) return null;
  tr.setMeta(CHAVE_DO_COLADO, null);
  // Um passo próprio no Ctrl+Z, mesmo logo depois do colar: o primeiro Ctrl+Z volta o trecho como foi colado.
  editor.view.dispatch(closeHistory(tr));
  editor.commands.focus();
  return { referencias: novo.referencias };
}

/**
 * O reconhecimento do que foi colado (16f-2), do jeito do colar. Sem as sugestões que não cabem: o título e a
 * legenda num parágrafo que se junta ao texto de antes ou de depois do cursor.
 */
export function reconhecerNoColado(t: TextoTrazido, sel: Selection, ctx: ContextoDoReconhecimento): TextoTrazido {
  const r = reconhecer(t, ctx, true);
  const juntos = blocosQueSeJuntam(sel, r.blocos);
  const cabe = (s: SugestaoDaConferencia) => (s.tipo !== "titulo" && s.tipo !== "legenda") || (!juntos.has(s.bloco) && !(s.tipo === "legenda" && s.outro !== undefined && juntos.has(s.outro)));
  return { ...r, pistas: undefined, conferencia: { ...r.conferencia, sugestoes: r.conferencia.sugestoes.filter(cabe) } };
}

/**
 * Divide o texto colado em parágrafos: cada quebra de linha é um parágrafo novo, também a quebra manual do
 * Word (`\v`). Os outros caracteres de controle somem (R0c-1).
 */
export function paragrafosColados(texto: string): string[] {
  return linhasColadas(texto).map((l) => l.trim());
}

/** As linhas com texto, com um espaço no lugar de vários (também nas pontas). */
function linhasColadas(texto: string): string[] {
  return semControles(texto.replace(/\r\n?/g, "\n"), "\n")
    .split("\n")
    .map((l) => l.replace(/[\t\u00a0 ]+/g, " "))
    .filter((l) => l.trim());
}

/**
 * O texto colado que entra numa linha só, no lugar da seleção. Quando o que se copiou já era uma linha, o espaço do começo e o
 * do fim ficam (R18a: "palavra " colada entre duas palavras as juntava), um de cada lado: não no começo de um bloco, nem ao
 * lado de um espaço que já está lá.
 */
export function linhaColada(texto: string, sel: Selection): string {
  const linhas = linhasColadas(texto);
  const limpa = linhas.map((l) => l.trim()).join(" ");
  if (linhas.length !== 1) return limpa;
  const { $from, $to } = sel;
  const antes = $from.parent.textBetween(0, $from.parentOffset, null, "\ufffc");
  const depois = $to.parent.textBetween($to.parentOffset, $to.parent.content.size, null, "\ufffc");
  const noComeco = /^\s/.test(linhas[0]) && antes !== "" && !/\s$/.test(antes);
  const noFim = /\s$/.test(linhas[0]) && !/^\s/.test(depois);
  return `${noComeco ? " " : ""}${limpa}${noFim ? " " : ""}`;
}

/** O HTML copiado tem uma equação: a do Word (escondida), a de uma página em MathML ou a do MathJax. */
const TEM_FORMULA = /\[if gte msEquation|<(?:\w+:)?math[\s>]|["']math\/tex|mwe-math/i;

/** Onde só cabe uma linha de texto: a célula da tabela, o título e a fonte da figura e os campos parecidos. */
function soUmaLinha(state: EditorState): boolean {
  const pai = state.selection.$from.parent;
  // Entre dois blocos, ou com um bloco selecionado (uma equação, uma figura), cabe o que cabe no texto (R27b).
  if (pai.type.name === "doc") return false;
  return cursorNaGrade(state) || (pai.type.name !== "paragraph" && pai.type.name !== "heading");
}

/**
 * O texto simples sem as marcas das notas (R0d-2, item 16 do roteiro). No texto simples que o Word põe na área de
 * transferência, o número da nota de rodapé vira um caractere que parece um espaço: "uma nota¹. Linha" chegava como
 * "uma nota . Linha". O HTML que vem junto diz onde estão as notas (o mesmo leitor do colar com estrutura): em cada
 * uma, o texto de antes e o de depois. O caractere que sobrou entre os dois sai, e só ali: o espaço de verdade entre
 * duas palavras fica (a marca entre "nota" e " e" sai, e o espaço de " e" fica), e o resto do texto não muda.
 */
export function semMarcasDasNotas(texto: string, html: string): string {
  if (!/href\s*=\s*["']?#/i.test(html)) return texto; // sem link para dentro da página, não há nota
  let documento: DocumentoDeFora;
  try {
    documento = lerHtml(html);
  } catch {
    return texto;
  }
  let resultado = texto;
  let desde = 0;
  for (const { antes, depois } of lugaresDasNotas(documento.blocos)) {
    // O fim do texto de antes (até 20 letras; o espaço vale por qualquer espaço) e o primeiro caractere de depois.
    const fim = antes.replace(/\s+/g, " ").trimStart().slice(-20);
    if (!fim.trim()) continue;
    const padraoDoFim = fim.split(" ").map(escaparRegex).join("\\s+");
    const seguinte = depois.replace(/^\s+/, " ").charAt(0);
    const padraoDoSeguinte = !seguinte ? "(?=[\\r\\n\\v]|$)" : seguinte === " " ? "(?=\\s)" : `(?=${escaparRegex(seguinte)})`;
    const achar = new RegExp(`(${padraoDoFim})${MARCA_DA_NOTA}${padraoDoSeguinte}`, "gu");
    achar.lastIndex = desde;
    const m = achar.exec(resultado);
    if (!m) continue;
    resultado = resultado.slice(0, m.index) + m[1] + resultado.slice(m.index + m[0].length);
    desde = m.index + m[1].length;
  }
  return resultado;
}

/**
 * O que o Word (e outro programa) pode pôr no lugar do número da nota: um ou dois espaços de qualquer tipo, caracteres
 * de controle ou o de objeto. Nunca um fim de linha (nem o `\v`, a quebra manual do Word).
 */
const MARCA_DA_NOTA = "(?:[^\\S\\r\\n\\v]|[\\u0000-\\u0008\\u000e-\\u001f\\u007f-\\u009f\\u200b-\\u200d\\u2060\\ufffc]){1,2}";

const escaparRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** As notas do texto lido, na ordem: o texto do mesmo bloco antes e depois de cada uma. */
function lugaresDasNotas(blocos: readonly BlocoDeFora[]): { antes: string; depois: string }[] {
  const lugares: { antes: string; depois: string }[] = [];
  const textoDe = (p: PedacoDeFora) => (p.tipo === "texto" ? p.texto : p.tipo === "citacao" ? p.textoOriginal : p.tipo === "quebra" ? "\n" : "");
  const pedacos = (lista: PedacoDeFora[]) =>
    lista.forEach((p, i) => {
      if (p.tipo !== "nota") return;
      lugares.push({ antes: lista.slice(0, i).map(textoDe).join("").split("\n").pop() ?? "", depois: lista.slice(i + 1).map(textoDe).join("") });
    });
  // Os pedaços estão em vários lugares (o parágrafo, o item da lista, a célula): todo vetor de pedaços conta.
  const visitar = (v: unknown): void => {
    if (Array.isArray(v)) {
      if (v.some((p) => p && typeof p === "object" && (p as PedacoDeFora).tipo === "nota")) pedacos(v as PedacoDeFora[]);
      else v.forEach(visitar);
    } else if (v && typeof v === "object" && !(v instanceof Uint8Array)) Object.values(v).forEach(visitar);
  };
  visitar(blocos);
  return lugares;
}

/** Cola o texto simples: cada linha um parágrafo; onde só cabe uma linha, tudo numa linha. */
function colarTexto(editor: Editor, texto: string, html = "") {
  const limpo = semMarcasDasNotas(texto, html);
  const partes = paragrafosColados(limpo);
  if (partes.length === 0) return; // sem texto (uma imagem, por exemplo): ignora
  const conteudo =
    partes.length === 1 || soUmaLinha(editor.state)
      ? { type: "text", text: linhaColada(limpo, editor.state.selection) }
      : partes.map((p) => ({ type: "paragraph", content: [{ type: "text", text: p }] }));
  // A tela vai até o fim do colado (R18c): o `focus` não rola quando o cursor já está no texto.
  editor.chain().focus().insertContent(conteudo).scrollIntoView().run();
}

/** A figura em cima da qual o mouse está, ou null. */
function figuraEmbaixo(view: EditorView, alvo: EventTarget | null): number | null {
  const figura = alvo instanceof globalThis.Node ? (alvo instanceof Element ? alvo : alvo.parentElement)?.closest("figure.figura") : null;
  if (!figura || !view.dom.contains(figura)) return null;
  let pos: number | null = null;
  view.state.doc.forEach((_no, p) => void (view.nodeDOM(p) === figura && (pos = p)));
  return pos;
}

/** Marca a figura que receberia o arquivo que passa por cima dela. */
function marcarFigura(view: EditorView, pos: number | null) {
  const figura = pos === null ? null : (view.nodeDOM(pos) as Element | null);
  view.dom.querySelectorAll("figure.figura.recebe-imagem").forEach((e) => e !== figura && e.classList.remove("recebe-imagem"));
  figura?.classList.add("recebe-imagem");
}

/** O que o colar precisa da tela do trabalho. */
export interface OpcoesDoColar {
  /** Onde guardar as imagens das figuras coladas. Sem isto (nos testes), as figuras entram sem guardar a imagem. */
  imagens?: () => ImagensNoEditor | undefined;
  /** Quem mostra o aviso do que não veio e (16f-2) as sugestões do trecho colado. */
  aoColar?: () => ((c: Conferencia, colagem?: ColagemComSugestoes) => void) | null | undefined;
  /** As obras do trabalho e as da biblioteca, para as citações escritas à mão virarem sugestão (16f-2). */
  contexto?: () => ContextoDoReconhecimento | null | undefined;
  /** O idioma das palavras-chave do algoritmo (R27d-2). Sem isto, o português. */
  idioma?: () => string;
  /** Para os testes, que não têm como abrir imagem. */
  prepararImagem?: (i: ImagemDeFora) => Promise<Imagem | null>;
  /**
   * Lê o HTML da área de transferência (R0d-2): o Ctrl+Shift+V do navegador só entrega o texto simples, e o HTML diz
   * onde estavam as notas do Word. Sem isto, o texto entra como veio.
   */
  lerHtml?: () => Promise<string>;
  /**
   * Quem recebe as obras que a citação colada de outro trabalho leva (R6j, M-17): elas entram no trabalho antes de o
   * editor ler as citações, e os códigos que mudaram são trocados. Sem isto, a citação cuja obra não está no trabalho
   * entra como o texto que mostrava (R0c-1).
   */
  levarObras?: () => ((obras: Referencia[]) => Record<string, string>) | null | undefined;
  /** Quem recebe os arquivos de imagem soltos no texto (R26b). Sem isto, eles são recusados. */
  soltarImagens?: () => ((arquivos: File[], onde: { figura: number } | { ponto: number }) => void) | null | undefined;
}

// ---------------------------------------------------------------------------
// O código de programação (R27d-1)

/** O que se copiou de um editor de programas: o programa e a linguagem dele, se ele a diz. */
export interface CodigoColado {
  codigo: string;
  linguagem?: string;
}

/** O que o VS Code (e os editores feitos dele) põe na área de transferência ao lado do texto. */
export const DADOS_DO_VS_CODE = "vscode-editor-data";

/** Os arquivos de texto corrido, abertos num editor de programas: o que se copia deles é texto. */
const DE_TEXTO_CORRIDO = new Set(["plaintext", "markdown", "quarto", "rmd", "restructuredtext", "log", "prompt", "scminput", "git-commit"]);

/**
 * O que se cola veio de um editor de programas? O VS Code diz a linguagem (`mode`). Pelo menu Editar › Colar, esse dado não
 * chega, mas o HTML dele se reconhece: uma caixa só, com letra de máquina de escrever e `white-space: pre`.
 */
export function codigoColado(o: { html: string; texto: string; doVsCode?: string }): CodigoColado | null {
  if (!o.texto.trim()) return null;
  if (o.doVsCode) {
    try {
      const { mode } = JSON.parse(o.doVsCode) as { mode?: unknown };
      if (typeof mode === "string") {
        if (DE_TEXTO_CORRIDO.has(mode.toLowerCase())) return null;
        const linguagem = linguagemDeFora(mode);
        return { codigo: o.texto, ...(linguagem ? { linguagem } : {}) };
      }
    } catch {
      // Um dado estragado: vale o que o HTML diz.
    }
  }
  const caixa = /^\s*(?:<html>\s*<body>\s*)?(?:<!--StartFragment-->\s*)?(?:<meta[^>]*>\s*)?(?:<!--StartFragment-->\s*)?<div style=(?:"([^"]*)"|'([^']*)')/i.exec(o.html);
  const estilo = caixa?.[1] ?? caixa?.[2] ?? "";
  return /white-space:\s*pre\b/i.test(estilo) && /font-family:[^;]*mono/i.test(estilo) ? { codigo: o.texto } : null;
}

/** Cola um programa. Com o cursor no meio de uma frase, uma linha só entra nela, com a letra de código. */
export function colarCodigo(state: EditorState, { codigo, linguagem }: CodigoColado): Transaction | null {
  const { selection } = state;
  const { $from } = selection;
  const limpo = codigoDeFora(codigo);
  if (!limpo.trim()) return null;
  const vazio = noParagrafoVazio(selection);
  if (!vazio && $from.parent.inlineContent && !semAQuebraDoFim(limpo).includes("\n")) {
    const texto = limpo.trim();
    const tr = state.tr;
    if (!selection.empty) tr.deleteSelection();
    return tr.replaceSelectionWith(state.schema.text(texto, [...tr.selection.$from.marks().filter((m) => m.type.name !== MARCA_DE_CODIGO), state.schema.marks[MARCA_DE_CODIGO].create()]), false).scrollIntoView();
  }
  const bloco = blocoDeCodigoNovo(limpo, linguagem);
  // Num item de lista ou numa citação longa não cabe um bloco: o código entra depois, e o que estava selecionado sai.
  return vazio || $from.depth !== 1 ? inserirCodigo(state, bloco, selection.empty ? undefined : state.tr.deleteSelection()) : colarBlocos(state, [bloco]);
}

/** A seleção só tem texto: nada nela se perde quando ela vira letras soltas. */
export function soTexto({ doc, selection }: EditorState): boolean {
  if (selection instanceof NodeSelection) return false;
  let so = true;
  doc.nodesBetween(selection.from, selection.to, (no) => {
    if (no.type.name === "table" || (no.isLeaf && !no.isText && no.type.name !== "hardBreak")) so = false;
    return so;
  });
  return so;
}

/** Dentro de um programa entra o texto como está, com os espaços e as linhas em branco, e mais nada. */
function colarNoPrograma(editor: Editor, texto: string): void {
  const limpo = codigoDeFora(texto);
  if (limpo) editor.view.dispatch(editor.state.tr.insertText(limpo).setMeta("paste", true).setMeta("uiEvent", "paste").scrollIntoView());
}

/** Põe linhas no algoritmo do cursor, como um colar ou como um soltar. */
function porNoAlgoritmo(editor: Editor, linhas: readonly LinhaQueChega[], idioma: string, tr = editor.state.tr, evento: "paste" | "drop" = "paste"): void {
  const nova = porLinhas(tr, linhas, idioma);
  // Um passo só do Ctrl+Z, mesmo logo depois de escrever.
  if (nova) editor.view.dispatch(closeHistory(evento === "paste" ? nova.setMeta("paste", true) : nova).setMeta("uiEvent", evento));
}

/**
 * Várias linhas de fora coladas num algoritmo (R27d-2): cada uma vira um passo, com o nível contado dos espaços do começo dela. As fórmulas
 * de uma página ou do Word entram como fórmulas. Nulo com uma linha só: ela entra na linha do cursor, como numa célula.
 */
function colarNoAlgoritmo(editor: Editor, o: { html: string; texto: string; soTexto: boolean }, opcoes: OpcoesDoColar): Promise<void> | null {
  const idioma = opcoes.idioma?.() ?? "pt-BR";
  const porTexto = () => porNoAlgoritmo(editor, linhasDoTexto(codigoDeFora(semMarcasDasNotas(o.texto, o.html)), editor.state), idioma);
  if (linhasDoTexto(codigoDeFora(o.texto), editor.state).length < 2) return null;
  if (o.soTexto || !TEM_FORMULA.test(o.html)) {
    porTexto();
    return Promise.resolve();
  }
  const lugar = lugarDoColar(editor);
  return traduzirColado(o.html, async () => null)
    .then((lido) => {
      if (editor.isDestroyed) return;
      const { paragrafos, conferencia } = limitarAoCampo(lido.blocos, lido.conferencia, "paragrafos", true);
      irAoLugar(editor, lugar);
      const linhas = paragrafos.length ? linhasDoPedaco(editor.schema.nodeFromJSON(editorDosBlocos(paragrafos.map((trechos) => ({ tipo: "paragrafo", trechos })))).content) : null;
      if (!linhas) return porTexto();
      porNoAlgoritmo(editor, linhas, idioma);
      opcoes.aoColar?.()?.(conferencia);
    })
    .catch(() => !editor.isDestroyed && porTexto())
    .then(lugar.parar);
}

/** Várias linhas arrastadas para um algoritmo (R27d-2). Falso: quem cuida é o soltar de sempre. */
function soltarNoAlgoritmo(editor: Editor, evento: DragEvent, pos: number, solto: Slice, daqui: boolean, idioma: string): boolean {
  const { state } = editor;
  const { from, to } = state.selection;
  const linhas = daqui ? (solto.content.childCount && !solto.content.firstChild!.isInline ? linhasDoPedaco(solto.content) : null) : linhasDoTexto(codigoDeFora(evento.dataTransfer?.getData("text/plain") ?? ""), state);
  // Com algo que não cabe entre os parágrafos (uma tabela, uma figura), nada sai de onde está. Um bloco sozinho cai fora do algoritmo.
  if (!linhas) return daqui && solto.content.childCount > 1;
  if (linhas.length < 2) return false;
  if (daqui && pos >= from && pos <= to) return true;
  const tr = state.tr;
  if (daqui) tr.deleteSelection();
  const onde = tr.mapping.map(pos);
  if (!ehLinhaDoAlgoritmo(tr.doc.resolve(onde).parent)) return true;
  porNoAlgoritmo(editor, linhas, idioma, tr.setSelection(TextSelection.create(tr.doc, onde)), "drop");
  editor.view.focus();
  return true;
}

/** Um espaço (de qualquer tipo, ou a marca de uma nota) entre uma letra e a pontuação: pode ser o lugar de uma nota. */
const ESPACO_ANTES_DA_PONTUACAO = /\S(?:[^\S\r\n\v]|[\u200b-\u200d\u2060\ufffc])+[.,;:!?…)\]]/u;

/**
 * Cola o que veio da área de transferência no editor. Devolve false só quando o próprio editor deve colar
 * (o que veio do Apud). O colar com estrutura termina depois (as imagens são lidas antes de entrar): a
 * promessa devolvida diz quando.
 */
export function colarNoEditor(
  editor: Editor,
  o: { html: string; texto: string; soTexto: boolean; doVsCode?: string },
  opcoes: OpcoesDoColar = {},
): { tratado: boolean; pronto: Promise<void> } {
  const estado = editor.state;
  if (codigoDoCursor(estado)) {
    colarNoPrograma(editor, o.texto);
    return { tratado: true, pronto: Promise.resolve() };
  }
  const naGrade = cursorNaGrade(estado);
  const jeito = jeitoDeColar({ ...o, naGrade });
  if (algoritmoDoCursor(estado)) {
    if (jeito === "apud") return { tratado: false, pronto: Promise.resolve() };
    const pronto = colarNoAlgoritmo(editor, o, opcoes);
    if (pronto) return { tratado: true, pronto };
  }
  if (jeito !== "apud" && !o.soTexto && !soUmaLinha(estado)) {
    const codigo = codigoColado(o);
    const tr = codigo && colarCodigo(estado, codigo);
    if (tr) {
      editor.view.dispatch(tr.setMeta("paste", true).setMeta("uiEvent", "paste"));
      return { tratado: true, pronto: Promise.resolve() };
    }
  }
  // Numa linha só (o título de uma figura, um termo do glossário), blocos inteiros não cabem: entra o texto.
  // Com uma imagem de uma figura selecionada, a figura colada entra ao lado dela (partes-da-figura.ts).
  if (jeito === "apud" && (colagemComPecas(o.html) || !soUmaLinha(estado) || parteSelecionada(estado))) return { tratado: false, pronto: Promise.resolve() };
  if (jeito === "planilha") {
    const planilha = planilhaColada(o.texto, o.html);
    const tr = planilha && (naGrade ? colarNaGrade(estado, planilha) : tabelaDaPlanilha(estado, planilha));
    if (tr) {
      editor.view.dispatch(tr);
      return { tratado: true, pronto: Promise.resolve() };
    }
    colarTexto(editor, o.texto, o.html);
    return { tratado: true, pronto: Promise.resolve() };
  }
  if (!o.soTexto && soUmaLinha(estado) && TEM_FORMULA.test(o.html) && estado.selection.$from.parent.type.contentMatch.matchType(estado.schema.nodes.formula)) {
    // Numa célula ou numa legenda, a fórmula entra na frase: no texto simples, ela viria escrita de outro jeito, ou duas vezes (R27b).
    const lugar = lugarDoColar(editor);
    const pronto = traduzirColado(o.html, async () => null)
      .then((lido) => {
        if (editor.isDestroyed) return;
        const { paragrafos, conferencia } = limitarAoCampo(lido.blocos, lido.conferencia, "unico", true);
        irAoLugar(editor, lugar);
        const linha = editorDosBlocos(paragrafos.map((trechos) => ({ tipo: "paragrafo", trechos }))).content?.[0]?.content;
        if (!linha) return colarTexto(editor, o.texto, o.html);
        editor.chain().focus().insertContent(linha).scrollIntoView().run();
        opcoes.aoColar?.()?.(conferencia);
      })
      .catch(() => !editor.isDestroyed && colarTexto(editor, o.texto, o.html))
      .then(lugar.parar);
    return { tratado: true, pronto };
  }
  if (jeito === "texto" || soUmaLinha(estado)) {
    // O Ctrl+Shift+V traz só o texto: se ele pode ter a marca de uma nota do Word, o HTML diz onde (R0d-2).
    if (!o.html.trim() && opcoes.lerHtml && ESPACO_ANTES_DA_PONTUACAO.test(o.texto)) {
      const lugar = lugarDoColar(editor);
      const pronto = opcoes
        .lerHtml()
        .catch(() => "")
        .then((html) => {
          if (editor.isDestroyed) return;
          irAoLugar(editor, lugar);
          colarTexto(editor, o.texto, html);
        })
        .finally(lugar.parar);
      return { tratado: true, pronto };
    }
    colarTexto(editor, o.texto, o.html);
    return { tratado: true, pronto: Promise.resolve() };
  }
  const lugar = lugarDoColar(editor);
  const pronto = traduzirColado(o.html, opcoes.prepararImagem)
    .then((lido) => {
      if (editor.isDestroyed) return;
      let colagem: ColagemComSugestoes | undefined;
      let trazido = lido;
      if (!lido.blocos.length) {
        // O HTML não trouxe texto (uma imagem que não veio, por exemplo): fica o texto simples, se houver.
        irAoLugar(editor, lugar);
        colarTexto(editor, o.texto, o.html);
      } else {
        const { selecao: sel, cursorSaiu } = lugar.ler();
        const cursor = editor.state.selection;
        trazido = reconhecerNoColado(lido, sel, opcoes.contexto?.() ?? {});
        const guardar = opcoes.imagens?.();
        for (const i of trazido.imagens) guardar?.adicionar(i);
        const { de, ate } = regiaoDaSelecao(sel);
        const antes = editor.state.doc.slice(de, ate).content;
        const tr = colarBlocosNa(editor.state.tr.setSelection(sel), trazido.blocos);
        if (tr) {
          // Quem já escreve noutro ponto continua lá.
          if (cursorSaiu) tr.setSelection(cursor.map(tr.doc, tr.mapping));
          if (trazido.conferencia.sugestoes.length) {
            colagem = { id: ++ultimoId, trazido, antes, selecao: deslocar(sel.toJSON(), -de) };
            tr.setMeta(CHAVE_DO_COLADO, { id: colagem.id, de: tr.mapping.map(de, -1), ate: tr.mapping.map(ate, 1) });
          } else tr.setMeta(CHAVE_DO_COLADO, null);
          editor.view.dispatch(tr);
        }
        editor.commands.focus();
      }
      opcoes.aoColar?.()?.(trazido.conferencia, colagem);
      // O trecho como ficou (depois de a tela acertar os números dos títulos): é ele que as sugestões refazem.
      const r = colagem && CHAVE_DO_COLADO.getState(editor.state);
      if (colagem && r?.id === colagem.id) colagem.depois = editor.state.doc.slice(r.de, r.ate).content;
    })
    .catch(() => {
      if (editor.isDestroyed) return;
      irAoLugar(editor, lugar);
      colarTexto(editor, o.texto, o.html);
    })
    .finally(lugar.parar);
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

/**
 * O Editar › Colar e o Colar só o texto do menu (R0d-2, item 90 do roteiro): o mesmo que o Ctrl+V e o Ctrl+Shift+V,
 * com o que `lerAreaDeTransferencia` leu. O que veio do próprio Apud (com citação, nota ou termo do índice) passa
 * pelo colar do editor do mesmo jeito que no Ctrl+V: um evento de colar com o HTML e o texto lidos, e não o
 * `pasteHTML`, que não leva o texto simples nem passa pelos que vigiam o colar.
 *
 * Devolve falso quando nada entrou (o Windows não deixou ler, o colar deu erro ou o texto ficou como estava): a
 * tela mostra o aviso "Use Ctrl+V". Nunca um colar que não faz nada sem dizer.
 */
export function colarPeloMenu(editor: Editor, dados: { html: string; texto: string } | null, soTexto: boolean, opcoes: OpcoesDoColar = {}): boolean {
  if (!dados) return false;
  try {
    if (colarNoEditor(editor, { ...dados, soTexto }, opcoes).tratado) return true;
    const antes = editor.state.doc;
    editor.view.dom.dispatchEvent(eventoDeColar(dados));
    return editor.state.doc !== antes;
  } catch {
    return false;
  }
}

/** Um evento de colar com os dados lidos, como o do Ctrl+V (o ProseMirror e o Tiptap só leem o `getData`). */
function eventoDeColar(dados: { html: string; texto: string }): ClipboardEvent {
  const evento = new Event("paste", { bubbles: true, cancelable: true });
  const porTipo: Record<string, string> = { "text/html": dados.html, "text/plain": dados.texto };
  Object.defineProperty(evento, "clipboardData", { value: { getData: (tipo: string) => porTipo[tipo] ?? "", types: Object.keys(porTipo).filter((t) => porTipo[t]) } });
  return evento as ClipboardEvent;
}

/** O HTML da área de transferência, lido como no menu (vazio se o navegador não deixar). */
const lerHtmlCopiado = () => lerAreaDeTransferencia().then((d) => d?.html ?? "");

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
      // O código deste editor na cópia: diz se o que se cola saiu deste mesmo trabalho.
      const daqui = Math.random().toString(36).slice(2);
      return [
        plugueDoColado(),
        new Plugin({
          key: new PluginKey("colarDoApud"),
          props: {
            handleKeyDown: (_view, e) => {
              if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === "KeyV") soTextoAte = Date.now() + JANELA_DO_SO_TEXTO_MS;
              return false;
            },
            handlePaste: (view, event, slice) => {
              // Sem os dados (um `pasteHTML` de fora): o editor cola como está. O menu manda os dados (colarPeloMenu).
              if (!event.clipboardData) return false;
              const soTexto = Date.now() < soTextoAte;
              soTextoAte = 0;
              const html = event.clipboardData?.getData("text/html") ?? "";
              const texto = event.clipboardData?.getData("text/plain") ?? "";
              const doVsCode = event.clipboardData?.getData(DADOS_DO_VS_CODE) ?? "";
              // Um arquivo de imagem copiado no Explorador (um gráfico em PDF, R27e-2) ou um recorte da tela: na figura em que
              // o cursor está, como ao soltar em cima dela, ou numa figura nova. Quando o texto vem junto (o Word, uma página), vale ele.
              const arquivos = Array.from(event.clipboardData.files ?? []);
              const receber = arquivos.length && !html.trim() && !texto.trim() ? opcoes.soltarImagens?.() : null;
              if (receber) {
                const { $from, from } = view.state.selection;
                const figura = Array.from({ length: $from.depth }, (_, k) => k + 1).find((nivel) => $from.node(nivel).type.name === NO_DA_FIGURA);
                receber(arquivos, figura ? { figura: $from.before(figura) } : { ponto: from });
                return true;
              }
              if (colarNoEditor(editor, { html, texto, soTexto, doVsCode }, { lerHtml: lerHtmlCopiado, ...opcoes }).tratado) return true;
              // O que veio do próprio programa: o colar do editor, menos onde ele estragaria o lugar.
              const tr = colarACopia(view.state, slice, soUmaLinha(view.state), opcoes.idioma?.());
              if (tr === "texto") colarTexto(editor, texto, html);
              else if (tr) view.dispatch(tr.setMeta("paste", true).setMeta("uiEvent", "paste"));
              return tr !== null;
            },
            // O colar do próprio Apud (o ProseMirror lê o HTML): antes de ler, as obras que as citações levam entram
            // neste trabalho (R6j, M-17), e os códigos que mudaram são trocados. O Ctrl+Shift+V não passa por aqui.
            transformPastedHTML: (html) => {
              if (Date.now() < soTextoAte) return html;
              const nosso = semOQueEDoOutroTrabalho(html, daqui);
              const receber = opcoes.levarObras?.();
              const levadas = receber ? obrasNoHtmlColado(nosso) : [];
              return levadas.length ? trocarObrasNoHtml(nosso, receber!(levadas)) : nosso;
            },
            // A cópia leva a marca do programa, e a figura copiada, a imagem dela (R17b, copia-do-apud.ts).
            clipboardSerializer: new EscritorDaCopia(editor.schema, daqui),
            transformCopied: (slice) => {
              const certo = acertarACopia(slice);
              guardarImagensDaCopia(certo, opcoes.imagens?.());
              return certo;
            },
            transformPasted: (slice) => {
              trazerImagensDaCopia(slice, opcoes.imagens?.());
              return slice;
            },
            handleDOMEvents: {
              // Aceita o arquivo de imagem enquanto ele passa por cima do texto (a janela recusa o que ninguém aceita:
              // janela/arrastar-arquivos.ts), e marca a figura que o receberia.
              dragover: (view, event) => {
                const { dataTransfer } = event;
                if (!dataTransfer || !Array.from(dataTransfer.types).includes("Files") || !opcoes.soltarImagens?.()) return false;
                event.preventDefault();
                dataTransfer.dropEffect = "copy";
                marcarFigura(view, figuraEmbaixo(view, event.target));
                return true;
              },
              dragleave: (view) => (marcarFigura(view, null), false),
              drop: (view) => (marcarFigura(view, null), false),
            },
            // Texto arrastado de fora entra sem formatação.
            // Ele cai onde a pessoa solta, e entra como texto: um "<" escrito é um "<" (R17b).
            handleDrop: (view, event, slice, moved) => {
              const alvo = view.posAtCoords({ left: event.clientX, top: event.clientY });
              // Dentro de um programa (R27d-1) cai só o texto, com as linhas dele.
              if (alvo && !event.dataTransfer?.files.length && ehTextoDoCodigo(view.state.doc.resolve(alvo.pos).parent)) {
                const solto = codigoDeFora(event.dataTransfer?.getData("text/plain") ?? "");
                const { from, to } = view.state.selection;
                if (!solto || (moved && alvo.pos >= from && alvo.pos <= to)) return true;
                // O que não é texto (uma citação, uma nota, uma fórmula, uma figura) não cabe num programa: em vez de sumir, fica onde está.
                if (moved && !soTexto(view.state)) return true;
                const tr = view.state.tr;
                if (moved) tr.deleteSelection();
                const onde = tr.mapping.map(alvo.pos);
                if (ehTextoDoCodigo(tr.doc.resolve(onde).parent)) {
                  tr.insertText(solto, onde);
                  view.dispatch(tr.setSelection(TextSelection.create(tr.doc, onde, onde + solto.length)).setMeta("uiEvent", "drop").scrollIntoView());
                  view.focus();
                }
                return true;
              }
              if (alvo && !event.dataTransfer?.files.length && ehLinhaDoAlgoritmo(view.state.doc.resolve(alvo.pos).parent) && soltarNoAlgoritmo(editor, event, alvo.pos, slice, moved, opcoes.idioma?.() ?? "pt-BR")) return true;
              if (moved) return false;
              // R26b: arquivos de imagem. Em cima de uma figura, entram nela; fora, viram figuras novas ali.
              const arquivos = Array.from(event.dataTransfer?.files ?? []);
              const receber = arquivos.length ? opcoes.soltarImagens?.() : null;
              if (receber) {
                const figura = figuraEmbaixo(view, event.target);
                const ponto = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.doc.content.size;
                receber(arquivos, figura === null ? { ponto } : { figura });
                return true;
              }
              const texto = event.dataTransfer?.getData("text/plain") ?? "";
              if (paragrafosColados(texto).length === 0) return false;
              const onde = view.posAtCoords({ left: event.clientX, top: event.clientY });
              if (!onde) return true;
              const tr = view.state.tr;
              const $onde = tr.doc.resolve(onde.pos);
              const la = Selection.findFrom($onde, 1, true) ?? Selection.findFrom($onde, -1, true);
              if (!la) return true;
              tr.setSelection(la);
              view.dispatch(tr.replaceSelectionWith(view.state.schema.text(linhaColada(texto, la)), true).scrollIntoView());
              view.focus();
              return true;
            },
          },
        }),
      ];
    },
  });
}
