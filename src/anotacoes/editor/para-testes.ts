// Só para os testes (R15c): páginas de anotações com o editor de verdade e a loja de verdade, gravando num disco de faz de conta.

import { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { GuardaDasAnotacoes } from "../../arquivos/armazenamento";
import { criarLojaDasAnotacoes, type LojaDasAnotacoes } from "../guardada";
import type { BlocoDaAnotacao, BlocoProprio, DonoDaPagina, ObraDaAnotacao } from "../modelo";
import { blocosDeCima } from "./codigos";
import { opcoesDoEditor, type OpcoesDoEditor } from "./criar";
import { blocosDoDoc } from "./conversao";
import { ligarALoja } from "./ligacao";

export const obraDe = (codigo: string): ObraDaAnotacao => ({ codigo, nome: { autores: codigo.toUpperCase(), ano: "2024", titulo: `O título de ${codigo}` } });
export const daObra = (codigo: string): DonoDaPagina => ({ tipo: "obra", obra: obraDe(codigo) });
export const doTrabalho = (nome: string): DonoDaPagina => ({ tipo: "trabalho", criadoEm: `2026-12-01T00:00:00.${String(nome.length).padStart(3, "0")}Z`, arquivo: `${nome}.apud`, nome });
export const texto = (codigo: string, t: string, tipo: "texto" | "titulo" | "item" = "texto"): BlocoProprio => ({ codigo, tipo, texto: t ? [{ texto: t }] : [] });
export const citacao = (codigo: string, t: string, comentario?: string): BlocoProprio => ({ codigo, tipo: "citacao", trecho: t ? [{ texto: t }] : [], ...(comentario ? { comentario: [{ texto: comentario }] } : {}) });

/** Um disco na memória: o que se grava é o texto do arquivo, e abrir de novo lê esse texto. */
export function disco() {
  const arquivos = new Map<string, string>();
  const guarda: GuardaDasAnotacoes = {
    ler: async () => [...arquivos].sort().map(([arquivo, conteudo]) => ({ arquivo, conteudo })),
    gravar: async ({ gravar, tirar }) => {
      for (const g of gravar) arquivos.set(g.arquivo, g.conteudo);
      for (const a of tirar) arquivos.delete(a);
    },
    mandarParaALixeira: async (a) => void arquivos.delete(a),
  };
  const abrir = async (): Promise<LojaDasAnotacoes> => {
    const loja = criarLojaDasAnotacoes(guarda);
    await loja.carregar();
    return loja;
  };
  return { arquivos, abrir };
}

/** O que um bloco diz: "→" para a anotação que mora na obra. */
export function diz(b: BlocoDaAnotacao): string {
  if (b.tipo === "divisoria") return "---";
  const c = b.tipo === "aparece" ? b.copia : b;
  const letras = (t: { texto: string }[]) => t.map((x) => x.texto).join("");
  const t = c.tipo === "citacao" ? `“${letras(c.trecho)}”${c.comentario ? ` (${letras(c.comentario)})` : ""}` : letras(c.texto);
  const tipo = { texto: "", titulo: "# ", subtitulo: "## ", item: "- ", "item-numerado": "1. ", tarefa: c.tipo === "tarefa" && c.feita ? "[x] " : "[ ] ", citacao: "" }[c.tipo];
  return (b.tipo === "aparece" ? "→ " : "") + tipo + t;
}
export const dizem = (loja: LojaDasAnotacoes, pagina: string | undefined) => (pagina ? loja.atual()?.get(pagina)?.blocos.map(diz) : undefined);
export const paginaDe = (loja: LojaDasAnotacoes, obra: string) => [...loja.atual()!.values()].find((p) => p.dono.tipo === "obra" && p.dono.obra.codigo === obra);

export class Mesa {
  readonly editor: Editor;
  pagina: string | undefined;
  readonly fechar: () => void;
  /** A página nasceu por fora (o pop-up "Anotar lendo"), como as telas fazem ao vê-la. */
  readonly adotar: (pagina: string) => void;

  constructor(
    readonly loja: LojaDasAnotacoes,
    readonly dono: DonoDaPagina,
    pagina?: string,
    mais: Partial<OpcoesDoEditor> = {},
  ) {
    this.pagina = pagina;
    const element = document.createElement("div");
    document.body.append(element);
    this.editor = new Editor({ element, ...opcoesDoEditor({ loja, dono, blocos: pagina ? loja.atual()!.get(pagina)!.blocos : [], ...mais }) });
    const { desligar, adotar } = ligarALoja(this.editor, loja, { pagina: pagina ?? null, dono, aoNascer: (c) => void (this.pagina = c) });
    this.adotar = (c) => {
      this.pagina = c;
      adotar(c);
    };
    this.fechar = () => {
      desligar();
      this.editor.destroy();
      element.remove();
    };
  }

  get view() {
    return this.editor.view;
  }
  /** Os blocos da tela, com o código. */
  get blocos() {
    return blocosDoDoc(this.editor.state.doc);
  }
  get codigos() {
    return blocosDeCima(this.editor.state.doc).map((b) => b.no.attrs.codigo as string);
  }
  get diz() {
    return this.blocos.map(diz);
  }
  get naLoja() {
    return dizem(this.loja, this.pagina);
  }

  /** Põe o cursor no bloco `i`, `letras` depois do começo (negativo: do fim), no trecho ou no comentário. */
  cursor(i: number, letras = -1, onde: "trecho" | "comentario" = "trecho"): this {
    const { no, pos } = blocosDeCima(this.editor.state.doc)[i];
    const inicio = no.type.name !== "citacao" ? pos + 1 : onde === "trecho" ? pos + 2 : pos + 2 + no.child(0).nodeSize;
    const tamanho = no.type.name !== "citacao" ? no.content.size : no.child(onde === "trecho" ? 0 : 1).content.size;
    const p = inicio + (letras < 0 ? tamanho + 1 + letras : letras);
    this.view.dispatch(this.editor.state.tr.setSelection(TextSelection.create(this.editor.state.doc, p)));
    return this;
  }
  /** Seleciona do bloco `i` ao `j`, inteiros. */
  selecionar(i: number, j = i): this {
    const b = blocosDeCima(this.editor.state.doc);
    const { doc, tr } = this.editor.state;
    if (i === j && b[i].no.isAtom) this.view.dispatch(tr.setSelection(NodeSelection.create(doc, b[i].pos)));
    else this.view.dispatch(tr.setSelection(TextSelection.between(doc.resolve(b[i].pos + 1), doc.resolve(b[j].pos + b[j].no.nodeSize - 1))));
    return this;
  }
  /** Letra por letra, como o teclado. */
  escrever(t: string): this {
    for (const letra of t) {
      const { from, to } = this.editor.state.selection;
      const feito = this.view.someProp("handleTextInput", (f) => f(this.view, from, to, letra, () => this.editor.state.tr.insertText(letra, from, to)));
      if (!feito) this.view.dispatch(this.editor.state.tr.insertText(letra));
    }
    return this;
  }
  tecla(key: string, com: KeyboardEventInit = {}): this {
    this.view.dom.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...com }));
    return this;
  }
  desfazer(): this {
    this.editor.commands.undo();
    return this;
  }
  refazer(): this {
    this.editor.commands.redo();
    return this;
  }

  private transferir(tipo: "copy" | "cut" | "paste", dados: Record<string, string>) {
    const e = new Event(tipo, { bubbles: true, cancelable: true });
    Object.defineProperty(e, "clipboardData", { value: { getData: (t: string) => dados[t] ?? "", setData: (t: string, v: string) => void (dados[t] = v), clearData: () => {}, files: [], items: [], types: Object.keys(dados) } });
    this.view.dom.dispatchEvent(e);
    return dados;
  }
  copiar = () => this.transferir("copy", {});
  recortar = () => this.transferir("cut", {});
  colar(dados: Record<string, string> | string): this {
    this.transferir("paste", typeof dados === "string" ? { "text/plain": dados } : { ...dados });
    return this;
  }
}
