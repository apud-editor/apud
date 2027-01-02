// A lista de referências como texto no editor (parte 5d-2): quem guarda o que o
// processador montou para cada bloco "Lista de referências" do texto, e a
// janelinha de uma referência da lista. O editor só mostra: as referências
// vêm da mesma conta do PDF (citacoes/lista-no-worker.ts), montada depois de
// uma pausa e refeita quando o texto, as obras ou a norma mudam.
//
// A tela está em telas/ListaDeReferenciasNoTexto.tsx; as contas de mover e de
// escrever à mão, em citacoes/lista-na-tela.ts.

import type { Node as NoPM } from "@tiptap/pm/model";
import { blocosDoEditor, NO_DA_LISTA_DE_REFERENCIAS } from "../documento/tiptap";
import type { Bloco, ListaDeReferencias } from "../documento/modelo";
import { blocosParaMontar, type ListasDoEditor } from "../citacoes/lista-no-editor";
import type { PedacoDaLista } from "../citacoes/lista";
import type { Posicao } from "./posicao";
import { citacoesDoEditor } from "./citar";

/** Quanto tempo esperar, depois das citações, para refazer as listas. */
export const PAUSA_DAS_LISTAS_MS = 150;

/** Uma lista montada para os blocos do texto. Quem calcula sabe o modelo e o estilo; `null`: o texto não tem bloco de lista. */
export type CalcularListas = (blocos: Bloco[]) => Promise<ListasDoEditor | null>;

/** Um bloco "Lista de referências" no editor: o lugar na tela e o nó (que guarda o que a pessoa mudou). */
export interface VistaDoBloco {
  dom: HTMLElement;
  /** Onde o bloco está agora no texto e o nó dele, ou null se já saiu. */
  ler(): { pos: number; no: NoPM } | null;
}

/** Quantos blocos "Lista de referências" vêm antes de `pos` no texto (o lugar do bloco na lista de listas). */
export function ordemDoBloco(doc: NoPM, pos: number): number {
  let n = 0;
  doc.forEach((no, deslocamento) => {
    if (deslocamento < pos && no.type.name === NO_DA_LISTA_DE_REFERENCIAS) n++;
  });
  return n;
}

export class ListasNoTexto extends EventTarget {
  /** O que o processador montou, ou null quando ainda não chegou (ou o texto não tem blocos). */
  pronta: ListasDoEditor | null = null;
  /** Está esperando o processador responder (a tela mostra a abelhinha, depois de uma pausa). */
  esperando = false;
  /** Sobe a cada mudança: serve de "foto" para a tela se redesenhar. */
  versao = 0;
  /** O texto mudou depois do último pedido (a lista na tela pode estar um passo atrás). */
  private editor: { state: { doc: NoPM } } | null = null;
  private espera: ReturnType<typeof setTimeout> | undefined;
  private pedido = 0;
  private vistas = new Set<VistaDoBloco>();
  private vistasDaObra = new Set<VistaDoBloco>();

  /**
   * `montaNotas`: o Apud monta as notas de rodapé das citações (14d). Aí o processador também
   * é chamado sem bloco de lista, para o editor mostrar a nota completa (14e).
   */
  constructor(
    private calcular: CalcularListas,
    private montaNotas: () => boolean = () => false,
  ) {
    super();
  }

  ligar(editor: { state: { doc: NoPM } } | null) {
    this.editor = editor;
    if (!editor) clearTimeout(this.espera);
  }

  ouvir = (f: () => void) => {
    this.addEventListener("mudou", f);
    return () => this.removeEventListener("mudou", f);
  };
  ler = () => this.versao;

  private avisar() {
    this.versao++;
    this.dispatchEvent(new Event("mudou"));
  }

  /** Os blocos que estão no texto agora (a tela os desenha por cima). */
  blocos(): VistaDoBloco[] {
    return [...this.vistas];
  }

  /** O nó do bloco avisa que está na tela (o React desenha a lista dentro dele). */
  registrar(vista: VistaDoBloco): () => void {
    this.vistas.add(vista);
    this.avisar();
    return () => {
      this.vistas.delete(vista);
      this.avisar();
    };
  }

  /** Os blocos "Referência da obra" que estão no texto agora (5f-3b). */
  blocosDaObra(): VistaDoBloco[] {
    return [...this.vistasDaObra];
  }

  /** O nó do bloco "Referência da obra" avisa que está na tela (o React desenha a referência dentro dele). */
  registrarObra(vista: VistaDoBloco): () => void {
    this.vistasDaObra.add(vista);
    this.avisar();
    return () => {
      this.vistasDaObra.delete(vista);
      this.avisar();
    };
  }

  /** O bloco mudou (o que a pessoa escreveu à mão ou moveu): a tela refaz a lista. */
  blocoMudou() {
    this.avisar();
  }

  /** A referência completa de uma obra para as notas do Apud (14d), quando o processador já a montou. */
  referenciaDaNota = (id: string): PedacoDaLista[] | undefined => this.pronta?.dasNotas[id];

  /** O que o processador montou para o bloco que está em `pos`. */
  daPosicao(pos: number) {
    if (!this.editor || !this.pronta) return undefined;
    return this.pronta.blocos[ordemDoBloco(this.editor.state.doc, pos)];
  }

  /** O que o processador montou para o bloco que é o nó `no` (o copiar só tem o nó; R0c-1). */
  doNo(no: NoPM) {
    if (!this.editor || !this.pronta) return undefined;
    let n = -1;
    let achado = -1;
    this.editor.state.doc.forEach((filho) => {
      if (filho.type.name === NO_DA_LISTA_DE_REFERENCIAS) n++;
      if (filho === no) achado = n;
    });
    return achado < 0 ? undefined : this.pronta.blocos[achado];
  }

  /**
   * O que cada bloco "Lista de referências" do texto guarda, com uma lista em cada bloco (R27o-8): ali a referência escrita à mão vai
   * com a obra, esteja no bloco que for. Nos outros jeitos, undefined: cada bloco só usa o dele.
   */
  mudancasDeTodos(): Pick<ListaDeReferencias, "aMao">[] | undefined {
    if (!this.editor || !this.pronta?.umaPorBloco) return undefined;
    const todos: Pick<ListaDeReferencias, "aMao">[] = [];
    this.editor.state.doc.forEach((no) => {
      if (no.type.name === NO_DA_LISTA_DE_REFERENCIAS) todos.push(no.attrs.aMao ? { aMao: no.attrs.aMao } : {});
    });
    return todos;
  }

  /** Refaz as listas daqui a um tempo; pedidos seguidos viram um só. */
  agendar(ms = PAUSA_DAS_LISTAS_MS) {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.recalcular(), ms);
  }

  recalcular() {
    clearTimeout(this.espera);
    if (!this.editor) return;
    const vez = ++this.pedido;
    const blocos = blocosDoEditor(this.editor.state.doc.toJSON());
    // Sem nenhum bloco de lista nem de referência da obra, só há o que montar para as notas do Apud (com citações).
    if (!blocosParaMontar(blocos) && !(this.montaNotas() && citacoesDoEditor(this.editor.state.doc).length > 0)) {
      this.pronta = null;
      this.esperando = false;
      return this.avisar();
    }
    this.esperando = true;
    this.avisar();
    // Nunca derruba o editor: sem a lista montada, o bloco mostra só o aviso de sempre.
    this.calcular(blocos).then(
      (pronta) => {
        if (vez !== this.pedido) return;
        this.pronta = pronta;
        this.esperando = false;
        this.avisar();
      },
      (e) => {
        console.warn("Não consegui montar a lista de referências no texto:", e);
        if (vez !== this.pedido) return;
        this.esperando = false;
        this.avisar();
      },
    );
  }
}

// ---------------------------------------------------------------------------
// A janelinha de uma referência da lista

export interface EstadoDaReferenciaNaLista {
  aberta: boolean;
  /** Sobe a cada abertura: a janelinha começa do zero toda vez. */
  chave: number;
  /** Onde o bloco da lista está no texto. */
  pos: number;
  /** O código da obra. */
  referencia: string;
  posicao: Posicao | null;
  /** O "Continuar" do aviso "Referência não salva" (R8e): a escrita à mão como estava. */
  rascunho?: string;
}

const FECHADA: EstadoDaReferenciaNaLista = { aberta: false, chave: 0, pos: 0, referencia: "", posicao: null };

export class ControleDaReferenciaNaLista {
  estado: EstadoDaReferenciaNaLista = FECHADA;
  private ouvintes = new Set<() => void>();

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaReferenciaNaLista) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  abrir(pos: number, referencia: string, posicao: Posicao, rascunho?: string) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, pos, referencia, posicao, ...(rascunho !== undefined ? { rascunho } : {}) });
  }

  fechar() {
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }
}

// ---------------------------------------------------------------------------
// A janelinha do bloco "Referência da obra" (5f-3b)

export interface EstadoDaObraNoBloco {
  aberta: boolean;
  /** Sobe a cada abertura: a janelinha começa do zero toda vez. */
  chave: number;
  /** "inserir": escolher a obra de um bloco novo (pos é onde ele entra); "bloco": o bloco que já está no texto (pos é onde ele está). */
  modo: "inserir" | "bloco";
  pos: number;
  posicao: Posicao | null;
  /** O "Continuar" do aviso "Referência não salva" (R8e): a escrita à mão como estava. */
  rascunho?: string;
}

const FECHADA_DA_OBRA: EstadoDaObraNoBloco = { aberta: false, chave: 0, modo: "bloco", pos: 0, posicao: null };

export class ControleDaObraNoBloco {
  estado: EstadoDaObraNoBloco = FECHADA_DA_OBRA;
  private ouvintes = new Set<() => void>();

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaObraNoBloco) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  abrir(modo: EstadoDaObraNoBloco["modo"], pos: number, posicao: Posicao, rascunho?: string) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, modo, pos, posicao, ...(rascunho !== undefined ? { rascunho } : {}) });
  }

  fechar() {
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }
}
