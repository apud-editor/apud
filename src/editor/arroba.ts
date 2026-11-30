// O "@" rápido (etapa 1.5): digitar "@sil" mostra, embaixo do cursor, as obras
// que combinam; Enter (ou clique) põe a citação no lugar e a pessoa continua
// escrevendo. Depois da vírgula vai o localizador: "@silva, p. 15".
//
// A janela completa continua existindo ("Mais opções…") para o que a lista
// não faz: citação de citação (apud), grifo, tradução, fala.
//
// Várias obras sem a janela (parte 3i): logo depois de uma citação entre
// parênteses, o ";" abre a mesma lista para escolher a próxima obra, que entra
// na mesma citação: (Silva, 2019; Costa, 2020). É o mesmo controle e a mesma
// tela, com outro sinal e outro destino (arrobaDoPontoEVirgula).
//
// Esta parte guarda o estado da lista (como a barra "/") e liga o "@" ao
// editor. A tela da lista está em CitarRapido.tsx; a lógica de consulta e de
// montar a citação, em citacoes/rapida.ts (sem editor, testada à parte).

import { Extension, type Editor, type Range } from "@tiptap/core";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import { PluginKey, Selection } from "@tiptap/pm/state";
import { ehInstituicao, niveisDaInstituicao, obrasDaCitacao, type Autor, type Citacao, type Localizador, type Referencia } from "../documento/modelo";
import { NO_DA_CITACAO } from "../documento/tiptap";
import { acrescentarObra } from "../citacoes/leve";
import { citacaoRapida, consultaRapida, obrasDoArroba, type ConsultaRapida } from "../citacoes/rapida";
import { buscarReferencias, ordenarParaGaveta, resumoDaReferencia, simplificar, type ResumoDaReferencia } from "../referencias/lista";
import type { ControleDaJanela } from "./citacoes";
import { inserirCitacao } from "./citar";
import type { Posicao } from "./posicao";

/** Quantas obras a lista mostra de uma vez; as outras aparecem ao digitar mais. */
export const MAXIMO_NA_LISTA = 6;

export type ItemDoArroba =
  | { tipo: "obra"; referencia: Referencia; resumo: ResumoDaReferencia }
  /** Só informa que há mais obras; não se escolhe. */
  | { tipo: "restantes"; quantas: number }
  /** Abre a janela completa. */
  | { tipo: "janela" }
  /** Abre a gaveta de referências para cadastrar uma obra. */
  | { tipo: "cadastrar" };

const escolhivel = (i: ItemDoArroba) => i.tipo !== "restantes";

/** O que vai da lista para o editor quando a pessoa escolhe. */
export interface EscolhaDoArroba {
  item: ItemDoArroba;
  /** Shift+Enter: o autor faz parte da frase, "Silva (2019)". */
  autorNoTexto: boolean;
  localizador?: Localizador;
}

/** As linhas da lista para o que foi digitado depois do "@". */
export function itensDoArroba(referencias: Referencia[], consulta: ConsultaRapida): ItemDoArroba[] {
  const obras = obrasDoArroba(referencias, consulta.busca);
  const itens: ItemDoArroba[] = obras.slice(0, MAXIMO_NA_LISTA).map((r) => ({ tipo: "obra", referencia: r, resumo: resumoDaReferencia(r) }));
  if (obras.length > MAXIMO_NA_LISTA) itens.push({ tipo: "restantes", quantas: obras.length - MAXIMO_NA_LISTA });
  itens.push({ tipo: "janela" }, { tipo: "cadastrar" });
  return itens;
}

/** Os nomes que identificam o autor numa busca: o sobrenome, ou a instituição e o primeiro nível dela. */
const nomesDoAutor = (a: Autor): string[] =>
  ehInstituicao(a) ? [simplificar(a.instituicao), simplificar(niveisDaInstituicao(a.instituicao)[0])] : [simplificar(a.sobrenome)];

/**
 * As obras do ";" (outra obra para a mesma citação). Mais exigente que o "@":
 * a busca precisa ser o começo do sobrenome do primeiro autor ("cos" acha
 * Costa). O ";" também é pontuação do texto, e uma busca solta ("a casa")
 * não pode abrir a lista no meio da frase. Sem busca, a lista não abre.
 */
export function obrasDoPontoEVirgula(referencias: Referencia[], busca: string, jaNaCitacao: ReadonlySet<string> = new Set()): Referencia[] {
  const palavra = simplificar(busca.trim().split(/\s+/)[0] ?? "");
  if (!palavra) return [];
  return ordenarParaGaveta(buscarReferencias(referencias, busca)).filter(
    (r) => !jaNaCitacao.has(r.id) && r.autores[0] !== undefined && nomesDoAutor(r.autores[0]).some((n) => n.startsWith(palavra)),
  );
}

export interface EstadoDoArroba {
  aberta: boolean;
  itens: ItemDoArroba[];
  /** -1: nenhuma escolhida (nenhuma obra combina); aí Enter e Tab seguem como sempre. */
  selecionado: number;
  posicao: Posicao | null;
  consulta: ConsultaRapida;
  /** Quantas obras o trabalho tem (0: ainda não cadastrou nenhuma). */
  totalDeObras: number;
  /** No ";": a citação a que a obra escolhida vai se juntar (para a lista mostrar como fica). No "@": null. */
  base: Citacao | null;
  /** A obra já foi escolhida e a citação espera a página (ou "art. 5", "3:20"): Enter de novo fecha tudo de uma vez. */
  etapaDaPagina: boolean;
}

const FECHADO: EstadoDoArroba = { aberta: false, itens: [], selecionado: -1, posicao: null, consulta: { busca: "" }, totalDeObras: 0, base: null, etapaDaPagina: false };

export class ControleDoArroba {
  estado: EstadoDoArroba = FECHADO;
  /** "arroba": a citação nasce da lista. "outra-obra": a lista acrescenta uma obra à citação de antes do cursor (o ";"). */
  constructor(readonly modo: "arroba" | "outra-obra" = "arroba") {}
  /** Ligado quando o editor tem obras para citar (sem isso, o "@" é só um @). */
  ativo = false;
  lerReferencias: () => Referencia[] = () => [];
  /** A lista pede para cadastrar uma obra: a tela abre a gaveta. */
  aoCadastrar: (() => void) | null = null;
  private ouvintes = new Set<() => void>();
  private comando: ((e: EscolhaDoArroba) => void) | null = null;

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDoArroba) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  /**
   * A obra escolhida que espera a página (a "etapa da página"): enquanto a
   * pessoa digita, a lista fica só com ela, e o Enter fecha a citação com o
   * que foi digitado (ou sem página, se nada foi). `de` é onde o "@" (ou o
   * ";") está, para saber que ainda é a mesma citação.
   */
  private etapa: { id: string; autorNoTexto: boolean; de: number } | null = null;
  private editor: Editor | null = null;
  private consultaBruta = "";
  private de = 0;

  abrir(p: SuggestionProps<ItemDoArroba, EscolhaDoArroba>) {
    this.comando = p.command;
    this.editor = p.editor;
    this.consultaBruta = p.query;
    this.de = p.range.from;
    if (this.etapa && this.etapa.de !== p.range.from) this.etapa = null;
    const r = p.clientRect?.();
    const consulta = consultaRapida(p.query);
    // No ";", a obra que já está na citação não se oferece de novo.
    const base = this.modo === "outra-obra" ? citacaoAntes(p.editor, p.range.from)?.citacao ?? null : null;
    const usadas = new Set(base ? obrasDaCitacao(base).map((o) => o.referencia) : []);
    let itens = p.items.filter((i) => i.tipo !== "obra" || !usadas.has(i.referencia.id));
    if (this.etapa) {
      const etapa = this.etapa;
      const so = itens.filter((i) => i.tipo === "obra" && i.referencia.id === etapa.id);
      // O Suggestion avisa duas vezes a cada letra: a primeira ainda sem as obras do texto novo (itens vazios). Aí a etapa só espera.
      if (so.length) itens = so;
      else if (itens.length > 0) this.etapa = null; // a obra escolhida deixou de combinar com o que foi digitado: volta a lista de sempre
      else itens = this.estado.itens.filter((i) => i.tipo === "obra" && i.referencia.id === etapa.id);
    }
    this.mudar({
      aberta: true,
      etapaDaPagina: this.etapa !== null,
      itens,
      selecionado: itens.some((i) => i.tipo === "obra") ? 0 : -1,
      posicao: r ? { x: r.left, y: r.bottom + 6, acima: r.top - 6 } : null,
      consulta,
      totalDeObras: this.lerReferencias().length,
      base,
    });
  }

  fechar() {
    this.comando = null;
    this.editor = null;
    this.etapa = null;
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false, etapaDaPagina: false });
  }

  confirmar(indice = this.estado.selecionado, autorNoTexto = false) {
    const item = this.estado.itens[indice];
    if (!item || !escolhivel(item) || !this.comando) return;
    const localizador = this.estado.consulta.localizador;
    // A obra sem página ainda: a citação fica aberta esperando a página (sem localizador digitado, e fora dos ramos "janela" e "cadastrar").
    if (item.tipo === "obra" && !localizador && !this.etapa && this.editor) {
      this.etapa = { id: item.referencia.id, autorNoTexto, de: this.de };
      // Um espaço depois do que foi digitado, para a página vir separada ("silva 15").
      if (!/\s$/.test(this.consultaBruta)) this.editor.view.dispatch(this.editor.state.tr.insertText(" "));
      else this.mudar({ ...this.estado, etapaDaPagina: true, itens: [item], selecionado: 0 });
      return;
    }
    this.comando({ item, autorNoTexto: autorNoTexto || (this.etapa?.autorNoTexto ?? false), localizador });
  }

  /** As setas andam entre as linhas que se escolhem; Enter e Tab escolhem. O Esc é do próprio editor. */
  tecla(e: KeyboardEvent): boolean {
    if (!this.estado.aberta) return false;
    const vias = this.estado.itens.map((i, k) => (escolhivel(i) ? k : -1)).filter((k) => k >= 0);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const atual = vias.indexOf(this.estado.selecionado);
      const passo = e.key === "ArrowDown" ? 1 : -1;
      const proximo = vias[(atual + passo + vias.length) % vias.length];
      this.mudar({ ...this.estado, selecionado: proximo });
      return true;
    }
    if ((e.key === "Enter" || e.key === "Tab") && !e.ctrlKey && !e.altKey && !e.metaKey) {
      // Nenhuma obra combina e a pessoa não escolheu nada: Enter continua sendo Enter.
      if (this.estado.selecionado < 0) return false;
      this.confirmar(this.estado.selecionado, e.shiftKey && e.key === "Enter");
      return true;
    }
    return false;
  }
}

/** A citação logo antes da posição (e onde ela está), se for uma. */
function citacaoAntes(editor: Editor, pos: number): { pos: number; citacao: Citacao } | null {
  const antes = editor.state.doc.resolve(pos).nodeBefore;
  if (antes?.type.name !== NO_DA_CITACAO || !antes.attrs.dados) return null;
  return { pos: pos - antes.nodeSize, citacao: antes.attrs.dados as Citacao };
}

/**
 * O "@" no começo do parágrafo ou depois de um espaço abre a lista (em
 * "ana@exemplo.org" ele é só um @). Esc fecha a lista e deixa o que foi
 * digitado como texto. Se o que vem depois do "@" deixa de combinar com
 * qualquer obra e já tem espaço, a lista some sozinha: a pessoa está escrevendo.
 */
export function arrobaRapido(controle: ControleDoArroba, janela: ControleDaJanela) {
  return Extension.create({
    name: "arrobaRapido",
    // Antes dos atalhos do editor (o Shift+Enter das listas fáceis, por exemplo).
    priority: 1100,
    addProseMirrorPlugins() {
      return [
        Suggestion<ItemDoArroba, EscolhaDoArroba>({
          editor: this.editor,
          pluginKey: new PluginKey("arrobaRapido"),
          char: "@",
          startOfLine: false,
          allowedPrefixes: [" "],
          // Com espaços, a busca pode ter mais de uma palavra ("silva 2019") e o localizador depois da vírgula.
          allowSpaces: true,
          allow: ({ state, range }) => {
            if (!controle.ativo) return false;
            const digitado = state.doc.textBetween(range.from + 1, range.to, undefined, "￼");
            if (/[\s,]/.test(digitado) && obrasDoArroba(controle.lerReferencias(), consultaRapida(digitado).busca).length === 0) return false;
            return true;
          },
          items: ({ query }) => itensDoArroba(controle.lerReferencias(), consultaRapida(query)),
          command: ({ editor, range, props }: { editor: Editor; range: Range; props: EscolhaDoArroba }) => {
            const { item, autorNoTexto, localizador } = props;
            if (item.tipo === "obra") {
              editor.view.dispatch(inserirCitacao(editor.state, range.from, range.to, citacaoRapida(item.referencia.id, localizador, autorNoTexto)));
              return;
            }
            // Os outros caminhos saem do que foi digitado: o "@silva" some e a janela (ou a gaveta) abre no lugar.
            editor.view.dispatch(editor.state.tr.delete(range.from, range.to));
            if (item.tipo === "janela") janela.abrirParaInserir("botao", range.from);
            else if (item.tipo === "cadastrar") controle.aoCadastrar?.();
          },
          render: () => ({
            onStart: (p) => controle.abrir(p),
            onUpdate: (p) => controle.abrir(p),
            onExit: () => controle.fechar(),
            onKeyDown: ({ event }) => controle.tecla(event),
          }),
        }),
      ];
    },
  });
}

/**
 * O ";" logo depois de uma citação entre parênteses abre a lista das obras
 * para acrescentar outra à mesma citação (parte 3i):
 *
 *   (Silva, 2019)  ;cos  →  Enter  →  (Silva, 2019; Costa, 2020)
 *
 * O ";" também é pontuação do texto, e quase sempre vem depois de uma citação
 * ("(Silva, 2019); outros estudos…"). Por isso a lista só abre quando o que
 * vem depois do ";" é o começo do sobrenome de uma obra que ainda não está na
 * citação; antes disso o ";" é só um ";". Esc fecha e deixa o que foi digitado
 * como texto. Enter acrescenta a obra e tira o que foi digitado; Ctrl+Z desfaz.
 */
export function arrobaDoPontoEVirgula(controle: ControleDoArroba, janela: ControleDaJanela) {
  return Extension.create({
    name: "arrobaDoPontoEVirgula",
    priority: 1100,
    addProseMirrorPlugins() {
      return [
        Suggestion<ItemDoArroba, EscolhaDoArroba>({
          editor: this.editor,
          pluginKey: new PluginKey("arrobaDoPontoEVirgula"),
          char: ";",
          startOfLine: false,
          allowedPrefixes: [" "],
          allowSpaces: true,
          allow: ({ editor, state, range }) => {
            if (!controle.ativo) return false;
            const antes = citacaoAntes(editor, range.from);
            // Só a citação entre parênteses aceita outra obra sem a janela.
            if (antes?.citacao.tipo !== "parenteses") return false;
            const digitado = state.doc.textBetween(range.from + 1, range.to, undefined, "￼");
            const usadas = new Set(obrasDaCitacao(antes.citacao).map((o) => o.referencia));
            return obrasDoPontoEVirgula(controle.lerReferencias(), consultaRapida(digitado).busca, usadas).length > 0;
          },
          items: ({ query }) => {
            const consulta = consultaRapida(query);
            const obras = obrasDoPontoEVirgula(controle.lerReferencias(), consulta.busca);
            const itens: ItemDoArroba[] = obras.slice(0, MAXIMO_NA_LISTA).map((r) => ({ tipo: "obra", referencia: r, resumo: resumoDaReferencia(r) }));
            if (obras.length > MAXIMO_NA_LISTA) itens.push({ tipo: "restantes", quantas: obras.length - MAXIMO_NA_LISTA });
            itens.push({ tipo: "janela" });
            return itens;
          },
          command: ({ editor, range, props }: { editor: Editor; range: Range; props: EscolhaDoArroba }) => {
            const { item, localizador } = props;
            const alvo = citacaoAntes(editor, range.from);
            if (!alvo) return;
            if (item.tipo === "obra") {
              const nova = acrescentarObra(alvo.citacao, item.referencia.id, localizador);
              if (!nova.ok) return;
              // Uma mudança só: tira o que foi digitado depois do ";" (e o ";") e acrescenta a obra. Ctrl+Z desfaz as duas coisas.
              const tr = editor.state.tr.delete(range.from, range.to).setNodeMarkup(alvo.pos, undefined, { dados: nova.citacao });
              editor.view.dispatch(tr.setSelection(Selection.near(tr.doc.resolve(alvo.pos + 1), 1)).scrollIntoView());
              return;
            }
            // "Mais opções…": tira o que foi digitado e abre a janela completa, na citação.
            editor.view.dispatch(editor.state.tr.delete(range.from, range.to));
            if (item.tipo === "janela") janela.abrirParaEditar(alvo.pos, alvo.citacao);
          },
          render: () => ({
            onStart: (p) => controle.abrir(p),
            onUpdate: (p) => controle.abrir(p),
            onExit: () => controle.fechar(),
            onKeyDown: ({ event }) => controle.tecla(event),
          }),
        }),
      ];
    },
  });
}
