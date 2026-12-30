// Etapa 3m-1 (escrever com fluidez): as peças do editor.
//
// - O Espaço entre blocos (decisão 20): um bloco visível, como a quebra de
//   página, com o tamanho em linhas ("Espaço · 2 linhas"), que se apaga com
//   Delete. Entra pelo menu Inserir, pela "/" e por Ctrl+Shift+Enter; com ele
//   selecionado, as teclas 1 a 5 mudam o tamanho. Desde a 3m-2, o clique no
//   bloco o seleciona e mostra os cinco tamanhos como botões, com as teclas
//   escritas ao lado (como o botão "Largura" da tabela).
// - A citação longa de vários parágrafos (uma lei, com o artigo e os
//   parágrafos) e o item de lista de vários parágrafos: Shift+Enter cria um
//   parágrafo novo no mesmo bloco, como no Notion (escolha do Francisco).
//   O Enter sai da citação, como antes.
//
// A conversão com o modelo do Apud fica em documento/tiptap.ts; a forma no PDF,
// em conversor/typst.ts; o que vai para o Word, na forma resolvida (forma/citacoes.ts).

import { canInsertNode, Extension, isNodeSelection, Node } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { espacoEmBranco, tamanhoDoValor } from "../modelos/valores";
import { oEnunciado } from "../documento/enunciados";
import { LINHAS_DO_ESPACO, MAIOR_ESPACO, mesmoTamanho, tamanhoDoEspacoValido, textoDoTamanho, type EspecieDeEnunciado, type TamanhoDoEspaco } from "../documento/modelo";
import { atributosDoTamanho, NO_DA_CITACAO_LONGA, NO_DA_PARTE, NO_DO_ESPACO, tamanhoDoNo } from "../documento/tiptap";
import { aoApertarEnter } from "./localizador-digitado";
import { enunciadoDoBloco, naMesmaCaixa } from "./enunciado";
import { folhasDoTexto, folhaVazia } from "./pagina-deitada";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    espaco: {
      /** Insere um Espaço de 1 linha onde está o cursor (o texto depois do cursor fica depois dele). */
      inserirEspaco: () => ReturnType;
    };
  }
}

/** "Espaço · 1 linha", "Espaço · 3 linhas", "Espaço · meia linha", "Espaço · 6 pt" (meia linha e pontos desde a 4a-1). */
export const rotuloDoEspaco = (t: TamanhoDoEspaco) => `Espaço · ${textoDoTamanho(t)}`;

/** A dica da linha vazia entre dois blocos: ela não sai no PDF, e o jeito de pôr espaço é o bloco Espaço. */
/** A dica do item de lista vazio: como sair da lista (o que muita gente não descobre sozinha). */
export const DICA_DA_ITEM_VAZIO = "Enter sai da lista. Alt+Enter vai ao parágrafo seguinte";
export const DICA_DA_LINHA_VAZIA = "Linha vazia não sai no PDF. Para espaço: Ctrl+Shift+Enter";

/** A dica da página deitada vazia e a da linha vazia no fim dela (R26a). */
export const DICA_DA_FOLHA_VAZIA = "Escreva ou insira uma tabela ou figura";
export const DICA_DO_FIM_DA_FOLHA = "Enter sai da página deitada";

/** O convite para escrever: depois de um título e num trabalho sem nada escrito. */
export const DICA_DO_CONVITE = "Escreva aqui. Digite / para escolher o tipo de bloco e @ para citar.";

/**
 * A dica do parágrafo vazio do cursor, pelo que vem antes dele (R20a): depois de um título (ou do divisor de um apêndice),
 * o convite para escrever; depois de outra linha vazia, o aviso de que ela não sai no PDF (quem vem do Word aperta Enter
 * duas vezes para "dar um espaço"); num trabalho sem nada escrito, o convite; nos outros lugares, nada ("").
 */
export function dicaDoParagrafoVazio(doc: NoPM, pos: number): string {
  const $pos = doc.resolve(pos);
  const i = $pos.depth === 0 ? $pos.index() : -1;
  const antes = i > 0 ? doc.child(i - 1) : null;
  // A página deitada (R26a): a folha vazia diz para que serve, e a linha vazia do fim dela, como sair.
  const folha = i >= 0 && doc.child(i).attrs.deitada ? folhasDoTexto(doc).find((f) => f.primeiro <= i && f.ultimo >= i) : undefined;
  if (folha && folhaVazia(doc, folha)) return DICA_DA_FOLHA_VAZIA;
  // O teorema (R27c): o texto dele, ainda vazio, e, na linha vazia do fim, como sair.
  const enunciado = i >= 0 ? enunciadoDoBloco(doc, i) : null;
  if (enunciado) {
    const qual = oEnunciado(doc.child(enunciado.rotulo).attrs.especie as EspecieDeEnunciado);
    if (enunciado.rotulo === i - 1) return qual ? `Escreva ${qual.artigo} ${qual.nome}` : "Escreva o texto";
    if (enunciado.ultimo === i) return qual ? `Enter sai d${qual.artigo} ${qual.nome}` : "Enter sai do destaque";
  }
  if (folha?.ultimo === i) return DICA_DO_FIM_DA_FOLHA;
  if (antes && (antes.type.name === "heading" || antes.type.name === NO_DA_PARTE)) return DICA_DO_CONVITE;
  if (antes && antes.type.name === "paragraph" && antes.content.size === 0) return DICA_DA_LINHA_VAZIA;
  return doc.textContent === "" ? DICA_DO_CONVITE : "";
}

/** A dica do Espaço (a que aparece ao passar o mouse): como mudar o tamanho e apagar. */
export const DICA_DO_ESPACO = "Espaço entre blocos. Clique num tamanho (½, 1 a 5 ou Outro…; ou aperte 1 a 5) para mudar; Delete apaga.";

/** Os tamanhos com botão: meia linha e as linhas de 1 a 5 (só estas têm tecla). */
export const BOTOES_DO_ESPACO = [0.5, ...LINHAS_DO_ESPACO] as const;

/** O que diz a dica do botão: "meia linha" ou "3 linhas · tecla 3". */
export const dicaDoBotaoDoEspaco = (linhas: number) => (linhas === 0.5 ? "Meia linha" : rotuloDoTamanhoDoEspaco(linhas));

/**
 * Lê o que a pessoa escreveu em "Outro…" (4b-5, decisão 18): "meia linha",
 * "1,5 linha", "2 linhas", "6 pt"… O número sozinho vale como linhas ("1,5").
 * É a mesma leitura do modelo (espacoEmBranco), então o Espaço do texto e o
 * espaço do modelo aceitam os mesmos tamanhos.
 */
export function lerTamanhoDoEspaco(texto: string): { ok: true; tamanho: TamanhoDoEspaco } | { ok: false; erro: string } {
  const t = texto.trim();
  const ERRO = `Escreva de meia linha a ${MAIOR_ESPACO.linhas} linhas (como “1,5 linha”) ou de 1 a ${MAIOR_ESPACO.pontos} pt (como “6 pt”).`;
  if (!t) return { ok: false, erro: ERRO };
  const solto = t.match(/^(\d+(?:[.,]\d+)?)$/);
  const completo = solto ? `${solto[1]} ${Number(solto[1].replace(",", ".")) < 2 ? "linha" : "linhas"}` : t;
  const lido = espacoEmBranco(MAIOR_ESPACO.linhas).ler(completo, "espaço");
  if (!lido.ok) return { ok: false, erro: ERRO };
  let tamanho: TamanhoDoEspaco;
  try {
    tamanho = tamanhoDoValor(lido.valor);
  } catch {
    return { ok: false, erro: ERRO };
  }
  const valido = tamanhoDoEspacoValido(tamanho);
  return valido ? { ok: true, tamanho: valido } : { ok: false, erro: ERRO };
}

/** O que diz o botão de cada tamanho: "3 linhas · tecla 3". */
export const rotuloDoTamanhoDoEspaco = (linhas: number) => `${linhas} ${linhas === 1 ? "linha" : "linhas"} · tecla ${linhas}`;

/** O botão (e a tecla) de um tamanho: só as linhas inteiras de 1 a 5 têm. */
const temTecla = (t: TamanhoDoEspaco) => "linhas" in t && (LINHAS_DO_ESPACO as readonly number[]).includes(t.linhas);

/**
 * A altura do Espaço na tela: 4 px a mais por linha a partir da segunda (como
 * as classes linhas-2 a linhas-5 do CSS). Os pontos contam como linhas de
 * 20 pt (a linha da ABNT tem 20,7 pt): é só para ver o tamanho de longe.
 */
const folgaNaTela = (t: TamanhoDoEspaco) => Math.max(0, ("pontos" in t ? t.pontos / 20 : t.linhas) - 1) * 4;

/** O Espaço selecionado (clique ou setas), se a seleção for um. */
export function espacoSelecionado(state: EditorState): { pos: number; tamanho: TamanhoDoEspaco } | null {
  const sel = state.selection;
  if (!isNodeSelection(sel) || (sel as NodeSelection).node.type.name !== NO_DO_ESPACO) return null;
  return { pos: sel.from, tamanho: tamanhoDoNo((sel as NodeSelection).node.attrs) };
}

/** Muda o tamanho do Espaço selecionado; null se não houver um selecionado ou o tamanho for o mesmo. */
export function mudarEspaco(state: EditorState, tamanho: TamanhoDoEspaco): Transaction | null {
  const e = espacoSelecionado(state);
  if (!e || mesmoTamanho(e.tamanho, tamanho) || !tamanhoDoEspacoValido(tamanho)) return null;
  const tr = state.tr.setNodeMarkup(e.pos, undefined, atributosDoTamanho(tamanho));
  return tr.setSelection(NodeSelection.create(tr.doc, e.pos));
}

export const EspacoEntreBlocos = Node.create({
  name: NO_DO_ESPACO,
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      linhas: {
        default: 1,
        parseHTML: (el) => (el.hasAttribute("data-pontos") ? null : Number(el.getAttribute("data-linhas")) || 1),
        renderHTML: (attrs) => (attrs.linhas === null ? {} : { "data-linhas": String(attrs.linhas) }),
      },
      // Desde a 4a-1: o tamanho em pontos (6 pt), como no Word. Quando há pontos, as linhas não valem.
      pontos: {
        default: null,
        parseHTML: (el) => (el.hasAttribute("data-pontos") ? Number(el.getAttribute("data-pontos")) || null : null),
        renderHTML: (attrs) => (attrs.pontos === null ? {} : { "data-pontos": String(attrs.pontos) }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-espaco]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const t = tamanhoDoNo(node.attrs);
    const classe = temTecla(t) ? `quebra espaco linhas-${(t as { linhas: number }).linhas}` : "quebra espaco";
    return ["div", { ...HTMLAttributes, "data-espaco": "", class: classe, contenteditable: "false", "data-dica": DICA_DO_ESPACO }, ["span", {}, rotuloDoEspaco(t)]];
  },
  // Na tela, o Espaço selecionado mostra os cinco tamanhos como botões (o CSS só os mostra com ele selecionado).
  addNodeView() {
    return ({ node, editor, getPos }) => {
      let atual = node;
      const dom = document.createElement("div");
      dom.setAttribute("data-espaco", "");
      dom.setAttribute("contenteditable", "false");
      dom.className = "quebra espaco";
      dom.setAttribute("data-dica", DICA_DO_ESPACO);
      const nome = document.createElement("span");
      const picker = document.createElement("div");
      picker.className = "espaco-tamanhos";
      picker.setAttribute("role", "group");
      picker.setAttribute("aria-label", "Tamanho do espaço");
      const botoes = (BOTOES_DO_ESPACO as readonly number[]).map((n) => {
        const b = document.createElement("button");
        b.type = "button";
        b.tabIndex = -1; // pelo teclado, as teclas 1 a 5 com o Espaço selecionado
        b.dataset.linhas = String(n);
        b.textContent = n === 0.5 ? "½" : String(n);
        b.setAttribute("data-dica", dicaDoBotaoDoEspaco(n));
        b.setAttribute("aria-label", dicaDoBotaoDoEspaco(n));
        picker.appendChild(b);
        return b;
      });
      // "Outro…": um campo para qualquer tamanho (1,5 linha, 6 pt…). Enter aplica, Esc fecha.
      const outro = document.createElement("button");
      outro.type = "button";
      outro.tabIndex = -1;
      outro.className = "espaco-outro";
      outro.textContent = "Outro…";
      outro.setAttribute("data-dica", "Escrever outro tamanho, como 1,5 linha ou 6 pt");
      outro.setAttribute("aria-expanded", "false");
      picker.appendChild(outro);
      const campo = document.createElement("form");
      campo.className = "espaco-outro-campo";
      campo.hidden = true;
      const entrada = document.createElement("input");
      entrada.type = "text";
      entrada.className = "espaco-outro-entrada";
      entrada.placeholder = "1,5 linha · 6 pt";
      entrada.spellcheck = false;
      entrada.autocomplete = "off";
      entrada.setAttribute("aria-label", "Outro tamanho do espaço: meia linha, linhas ou pontos");
      const aplicar = document.createElement("button");
      aplicar.type = "submit";
      aplicar.tabIndex = -1;
      aplicar.className = "espaco-outro-aplicar";
      aplicar.textContent = "Aplicar";
      const erro = document.createElement("span");
      erro.className = "espaco-outro-erro";
      erro.setAttribute("role", "alert");
      erro.hidden = true;
      campo.append(entrada, aplicar, erro);
      picker.appendChild(campo);
      const dica = document.createElement("span");
      dica.className = "espaco-teclas";
      dica.textContent = "Teclas 1 a 5";
      picker.appendChild(dica);
      dom.append(nome, picker);

      const abrirOutro = (abrir: boolean) => {
        campo.hidden = !abrir;
        outro.setAttribute("aria-expanded", String(abrir));
        erro.hidden = true;
        if (abrir) {
          const t = tamanhoDoNo(atual.attrs);
          entrada.value = temTecla(t) || ("linhas" in t && t.linhas === 0.5) ? "" : textoDoTamanho(t);
          entrada.focus();
          entrada.select();
        } else {
          editor.view.focus();
        }
      };
      outro.addEventListener("click", () => abrirOutro(campo.hidden));
      campo.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const lido = lerTamanhoDoEspaco(entrada.value);
        if (!lido.ok) {
          erro.textContent = lido.erro;
          erro.hidden = false;
          return;
        }
        const pos = getPos();
        if (pos === undefined) return;
        const tr = editor.state.tr.setNodeMarkup(pos, undefined, atributosDoTamanho(lido.tamanho));
        tr.setSelection(NodeSelection.create(tr.doc, pos));
        editor.view.dispatch(tr);
        abrirOutro(false);
      });
      entrada.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          abrirOutro(false);
        }
      });

      const pintar = () => {
        const t = tamanhoDoNo(atual.attrs);
        const linhas = "linhas" in t ? t.linhas : undefined;
        // classList, e não className: o ProseMirror põe e tira "ProseMirror-selectednode" nesta mesma lista.
        for (const n of LINHAS_DO_ESPACO) dom.classList.toggle(`linhas-${n}`, n === linhas);
        // Meia linha e pontos (4a-1) não têm classe: a altura vai direto no bloco.
        dom.style.padding = temTecla(t) ? "" : `${folgaNaTela(t)}px 0`;
        if (linhas === undefined) dom.removeAttribute("data-linhas");
        else dom.setAttribute("data-linhas", String(linhas));
        if ("pontos" in t) dom.setAttribute("data-pontos", String(t.pontos));
        else dom.removeAttribute("data-pontos");
        nome.textContent = rotuloDoEspaco(t);
        botoes.forEach((b, i) => {
          const ativo = BOTOES_DO_ESPACO[i] === linhas;
          b.classList.toggle("on", ativo);
          b.setAttribute("aria-pressed", String(ativo));
        });
        // "Outro…" acende quando o tamanho não é de nenhum botão (1,5 linha, 6 pt…).
        const dosBotoes = linhas !== undefined && (BOTOES_DO_ESPACO as readonly number[]).includes(linhas);
        outro.classList.toggle("on", !dosBotoes);
      };
      pintar();

      // mousedown sem foco: o editor não perde a seleção. O clique muda o tamanho e deixa o Espaço selecionado.
      // (Só o campo do "Outro…" recebe o foco: é nele que se escreve.)
      picker.addEventListener("mousedown", (ev) => {
        if ((ev.target as HTMLElement).closest(".espaco-outro-entrada")) return;
        ev.preventDefault();
      });
      picker.addEventListener("click", (ev) => {
        const b = (ev.target as HTMLElement).closest<HTMLButtonElement>("button[data-linhas]");
        const pos = getPos();
        if (!b || pos === undefined) return;
        const linhas = Number(b.dataset.linhas);
        const tr = editor.state.tr.setNodeMarkup(pos, undefined, atributosDoTamanho({ linhas }));
        tr.setSelection(NodeSelection.create(tr.doc, pos));
        editor.view.dispatch(tr);
        editor.view.focus();
      });

      return {
        dom,
        update(novo) {
          if (novo.type !== atual.type) return false;
          atual = novo;
          pintar();
          return true;
        },
        // Os cliques nos botões são dele, e não do ProseMirror (que selecionaria o bloco de novo).
        stopEvent: (ev) => !!(ev.target as HTMLElement | null)?.closest?.(".espaco-tamanhos"),
        ignoreMutation: () => true,
      };
    };
  },
  // Ao copiar para fora do Apud, o Espaço vira uma linha em branco.
  renderText() {
    return "\n";
  },
  addCommands() {
    return {
      inserirEspaco:
        () =>
        ({ chain, state }) => {
          if (!canInsertNode(state, state.schema.nodes[this.name])) return false;
          const { selection } = state;
          // No fim de um parágrafo (ou num vazio), o texto continua num parágrafo novo depois do Espaço,
          // e não no começo do bloco de baixo (um título, por exemplo).
          const noFim = !isNodeSelection(selection) && selection.empty && selection.$from.parent.isTextblock && selection.$from.parentOffset === selection.$from.parent.content.size;
          const conteudo = { type: this.name, attrs: { linhas: 1 } };
          const c = chain();
          if (isNodeSelection(selection)) c.insertContentAt(selection.$to.pos, conteudo);
          else c.insertContent(conteudo);
          return c
            .command(({ tr, dispatch }) => {
              if (!dispatch) return true;
              // O cursor vai para depois do Espaço; no fim do texto, um parágrafo novo para continuar.
              const { $to } = tr.selection;
              const vazioDepois = $to.nodeAfter?.type.name === "paragraph" && $to.nodeAfter.content.size === 0;
              if (noFim && !vazioDepois && $to.depth === 0) {
                tr.insert($to.pos, tr.doc.type.schema.nodes.paragraph.create());
                tr.setSelection(TextSelection.create(tr.doc, $to.pos + 1));
              } else if ($to.nodeAfter?.isTextblock) tr.setSelection(TextSelection.create(tr.doc, $to.pos + 1));
              else if ($to.nodeAfter?.isBlock) tr.setSelection(NodeSelection.create(tr.doc, $to.pos));
              else if (!$to.nodeAfter) {
                const fim = $to.end();
                tr.insert(fim, tr.doc.type.schema.nodes.paragraph.create());
                tr.setSelection(TextSelection.create(tr.doc, fim + 1));
              }
              tr.scrollIntoView();
              return true;
            })
            .run();
        },
    };
  },
  addKeyboardShortcuts() {
    const tamanho = (n: number) => () => {
      const tr = mudarEspaco(this.editor.state, { linhas: n });
      if (!tr) return !!espacoSelecionado(this.editor.state);
      this.editor.view.dispatch(tr);
      return true;
    };
    return {
      // Irmão do Ctrl+Enter da quebra de página.
      "Mod-Shift-Enter": () => this.editor.commands.inserirEspaco(),
      ...Object.fromEntries(LINHAS_DO_ESPACO.map((n) => [String(n), tamanho(n)])),
    };
  },
});

// ---------------------------------------------------------------------------
// Vários parágrafos na citação longa e no item de lista

/**
 * Shift+Enter dentro da citação longa ou de um item de lista: o parágrafo se
 * divide no cursor, e o resto vai para um parágrafo novo do mesmo bloco (como
 * no Notion). Null quando o cursor não está num deles.
 */
export function novoParagrafoNoMesmoBloco(state: EditorState): Transaction | null {
  const { $from, $to } = state.selection;
  if (!$from.sameParent($to) || $from.parent.type.name !== "paragraph" || $from.depth < 2) return null;
  const dono = $from.node($from.depth - 1).type.name;
  if (dono !== NO_DA_CITACAO_LONGA && dono !== "listItem") return null;
  const tr = state.tr.deleteSelection();
  const pos = tr.selection.from;
  tr.split(pos);
  return tr.setSelection(TextSelection.create(tr.doc, pos + 2));
}

/**
 * O Enter dentro da citação longa sai dela, como antes da 3m-1:
 *   - no fim do último parágrafo, um parágrafo de Texto depois da citação;
 *   - num último parágrafo vazio, ele sai da citação e vira o Texto de baixo
 *     (a citação só com ele vira Texto), como numa lista;
 *   - no começo do primeiro parágrafo, um parágrafo de Texto antes dela;
 *   - no meio, a citação se divide em duas, no cursor (as duas com o "só este").
 * Null quando o cursor não está numa citação longa.
 */
export function enterNaCitacao(state: EditorState): Transaction | null {
  const { $from, $to } = state.selection;
  if (!$from.sameParent($to) || $from.parent.type.name !== "paragraph" || $from.depth !== 2) return null;
  const citacao = $from.node(1);
  if (citacao.type.name !== NO_DA_CITACAO_LONGA) return null;
  const tr = state.tr.deleteSelection();
  // As posições daqui para a frente são as do texto depois de apagar a seleção.
  const daqui = tr.steps.length;
  const mapa = (pos: number) => tr.mapping.slice(daqui).map(pos);
  const $c = tr.doc.resolve(tr.selection.from);
  const cit = $c.node(1);
  const [inicio, fim] = [$c.before(1), $c.after(1)];
  const indice = $c.index(1);
  const ultimo = indice === cit.childCount - 1;
  const paragrafo = $c.parent;
  const novo = () => tr.doc.type.schema.nodes.paragraph.create();

  if (ultimo && paragrafo.content.size === 0) {
    if (cit.childCount === 1) {
      tr.replaceWith(inicio, fim, novo());
      return tr.setSelection(TextSelection.create(tr.doc, inicio + 1));
    }
    // Tira o parágrafo vazio do fim e põe um de Texto depois da citação
    // (ou, se já existe texto embaixo, só vai para o começo dele: sem linha vazia sobrando).
    tr.delete($c.before(2), $c.after(2));
    const depois = mapa(fim);
    const jaExiste = inicioDoTextoDeBaixo(tr.doc, depois);
    if (jaExiste !== null) return tr.setSelection(TextSelection.create(tr.doc, jaExiste));
    tr.insert(depois, novo());
    return tr.setSelection(TextSelection.create(tr.doc, depois + 1));
  }
  if (ultimo && $c.parentOffset === paragrafo.content.size) {
    tr.insert(fim, novo());
    return tr.setSelection(TextSelection.create(tr.doc, fim + 1));
  }
  if (indice === 0 && $c.parentOffset === 0) {
    tr.insert(inicio, novo());
    return tr.setSelection(TextSelection.create(tr.doc, mapa($c.pos)));
  }
  // No meio: duas citações. Entre dois parágrafos, a divisão fica entre eles.
  if ($c.parentOffset === paragrafo.content.size) tr.split($c.after(2));
  else if ($c.parentOffset === 0) tr.split($c.before(2));
  else tr.split($c.pos, 2);
  const segunda = inicio + tr.doc.nodeAt(inicio)!.nodeSize;
  return tr.setSelection(TextSelection.create(tr.doc, segunda + 2));
}

/**
 * Onde o cursor cai ao sair de um bloco para "o parágrafo de baixo", quando ele já existe:
 * o começo do parágrafo ou do título que vem logo depois da posição `fim` (o fim do bloco).
 * null quando embaixo não tem um bloco de texto (fim do trabalho, figura, Espaço, lista…): aí quem
 * chama cria um parágrafo novo, como sempre.
 */
export function inicioDoTextoDeBaixo(doc: EditorState["doc"], fim: number): number | null {
  const abaixo = doc.nodeAt(fim);
  // O texto que vem depois de uma página deitada ou de um enunciado não é o de baixo de quem está nele (R26a, R27c).
  return abaixo?.isTextblock && naMesmaCaixa(abaixo, doc.resolve(fim).nodeBefore) ? fim + 1 : null;
}

/** Os blocos onde o Alt+Enter entra, se estiverem logo embaixo (o resto ganha um parágrafo novo antes). */
const BLOCOS_ONDE_O_ALT_ENTER_ENTRA = new Set(["paragraph", "heading", "bulletList", "orderedList", NO_DA_CITACAO_LONGA]);

/**
 * Alt+Enter: sai do bloco onde o cursor está (lista, citação longa, título, tabela…) e vai
 * para o começo do bloco de baixo, sem tirar a mão do teclado. Se embaixo não houver um bloco de
 * escrever (é o fim do trabalho, ou vem uma figura ou um Espaço), cria um parágrafo novo ali.
 */
export function sairParaOProximo(state: EditorState): Transaction | null {
  const { $from } = state.selection;
  if ($from.depth < 1) return null;
  const fim = $from.after(1);
  const abaixo = state.doc.nodeAt(fim);
  // No fim de uma página deitada (R26a), o parágrafo novo ainda é dela; da linha vazia do fim, sai-se para o texto em pé.
  const bloco = $from.node(1);
  const continua = naMesmaCaixa(bloco, abaixo) || (bloco.type.name === "paragraph" && bloco.content.size === 0);
  if (abaixo && continua && BLOCOS_ONDE_O_ALT_ENTER_ENTRA.has(abaixo.type.name)) {
    const entrada = Selection.findFrom(state.doc.resolve(fim), 1, true);
    if (entrada && entrada.from < fim + abaixo.nodeSize) return state.tr.setSelection(entrada);
  }
  const tr = state.tr.insert(fim, state.schema.nodes.paragraph.create());
  return tr.setSelection(TextSelection.create(tr.doc, fim + 1));
}

/** O que a citação vazia diz (o mesmo de antes da 3m-1). */
export const DICA_DA_CITACAO_VAZIA = "Escreva ou cole a citação longa, sem aspas. A norma põe o recuo.";

/**
 * A dica da citação longa vazia, com o cursor nela. O Placeholder do TipTap só
 * olha os blocos de cima que são texto, e a citação agora tem parágrafos
 * dentro; a dica vai no parágrafo vazio dela, com a mesma classe (is-empty).
 */
export function dicaDaCitacaoVazia(state: EditorState): DecorationSet {
  const { $from } = state.selection;
  if ($from.depth < 2) return DecorationSet.empty;
  const citacao = $from.node(1);
  if (citacao.type.name !== NO_DA_CITACAO_LONGA || citacao.childCount !== 1 || citacao.firstChild!.content.size !== 0) return DecorationSet.empty;
  const pos = $from.before(1) + 1;
  return DecorationSet.create(state.doc, [Decoration.node(pos, pos + citacao.firstChild!.nodeSize, { class: "is-empty", "data-placeholder": DICA_DA_CITACAO_VAZIA })]);
}

/**
 * A dica do item de lista vazio, com o cursor nele ("Enter sai da lista…"). O Placeholder do TipTap
 * só olha os blocos de cima, então a dica vai no parágrafo vazio do item, com a mesma classe (is-empty).
 * Aparece em qualquer item vazio de um parágrafo só (o Enter num item vazio sai da lista).
 */
export function dicaDoItemVazio(state: EditorState): DecorationSet {
  const { $from, empty } = state.selection;
  if (!empty || $from.depth < 3 || $from.parent.type.name !== "paragraph" || $from.parent.content.size !== 0) return DecorationSet.empty;
  if ($from.node($from.depth - 1).type.name !== "listItem" || $from.node($from.depth - 1).childCount !== 1) return DecorationSet.empty;
  const pos = $from.before();
  return DecorationSet.create(state.doc, [Decoration.node(pos, pos + $from.parent.nodeSize, { class: "is-empty", "data-placeholder": DICA_DA_ITEM_VAZIO })]);
}

/**
 * O Enter da citação longa. Fica antes dos atalhos de fábrica (que criariam um
 * parágrafo dentro da citação) e depois dos outros do Apud: a barra "/", o "@"
 * e o localizador digitado (", 15" e Enter fecha o localizador antes).
 */
export const TecladoDaCitacao = Extension.create({
  name: "tecladoDaCitacao",
  addProseMirrorPlugins() {
    return [
      new Plugin({ key: new PluginKey("dicaDaCitacaoVazia"), props: { decorations: dicaDaCitacaoVazia } }),
      new Plugin({ key: new PluginKey("dicaDoItemVazio"), props: { decorations: dicaDoItemVazio } }),
    ];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        if (!enterNaCitacao(editor.state)) return false;
        aoApertarEnter(editor.view);
        const tr = enterNaCitacao(editor.state);
        if (!tr) return false;
        editor.view.dispatch(tr.scrollIntoView());
        return true;
      },
    };
  },
});
