// Quem sabe como cada citação do texto aparece na norma, e o que a janela da
// citação está fazendo. O editor só mostra: o texto vem do motor de citações,
// que monta todas as citações juntas, na ordem do texto, depois de uma pausa.

import type { Node as NoPM } from "@tiptap/pm/model";
import { blocosDoEditor } from "../documento/tiptap";
import type { Bloco, Citacao, Referencia } from "../documento/modelo";
import type { CitacaoMontada } from "../citacoes/motor";
import { avisosDoTexto, type AvisoDoTexto } from "../citacoes/todas";
import { citacoesDoEditor, type CitacaoNoEditor } from "./citar";
import type { IdDaSecao } from "../citacoes/secoes";

/** Quanto tempo esperar depois da última mudança para refazer as citações. */
export const PAUSA_DAS_CITACOES_MS = 300;

/**
 * O texto das citações: na hora (o motor do Apud) ou, num estilo importado
 * (4a-3b), quando o worker do processador responder.
 */
export type CalcularCitacoes = (blocos: Bloco[]) => CitacaoMontada[] | Promise<CitacaoMontada[]>;

/** Cada citação do editor (um nó, ou a citação de dentro de uma nota; 14c) com o texto montado dela, e os avisos do texto. */
export type Distribuicao = { pares: [CitacaoNoEditor, CitacaoMontada][]; avisos: AvisoDoTexto[] } | null;

/** Como casar as citações de um editor com as montadas. O padrão é distribuirCitacoes; a janela da nota tem o dela (14c). */
export type Distribuir = (doc: NoPM, calcular: CalcularCitacoes, opcoes: OpcoesDosAvisos) => Distribuicao | Promise<Distribuicao>;

/** Casa as citações do editor com as montadas: as duas listas seguem a ordem do texto. Se não baterem, null. */
export function casar(nos: CitacaoNoEditor[], montadas: CitacaoMontada[], avisos: () => AvisoDoTexto[]): Distribuicao {
  if (montadas.length !== nos.length) return null;
  return { pares: nos.map((c, i) => [c, montadas[i]]), avisos: avisos() };
}

/**
 * O que os avisos do texto precisam saber do trabalho (5d-2): se a lista sai ao
 * fim de cada capítulo (vários blocos são então o esperado) e se há obras que
 * entram na lista sem citação (a lista é necessária mesmo sem citações).
 */
export interface OpcoesDosAvisos {
  porCapitulo?: boolean;
  semCitacao?: boolean;
  /** O sistema numérico, num modelo que não aceita notas de rodapé com ele (14a). */
  numericoSemNotas?: boolean;
  /** O título do trabalho, por extenso (`tituloPorExtenso`; R14h). */
  titulo?: string;
}

/**
 * Casa cada citação do editor com o texto que o motor montou para ela. As
 * duas listas seguem a ordem do texto. Se não baterem (não deveria acontecer),
 * devolve null e o editor mostra a forma simples. Num estilo importado, a
 * resposta vem depois (uma promessa), para as peças do editor de quando foi pedida.
 */
export function distribuirCitacoes(doc: NoPM, calcular: CalcularCitacoes, opcoes: OpcoesDosAvisos = {}): Distribuicao | Promise<Distribuicao> {
  const blocos = blocosDoEditor(doc.toJSON());
  const nos = citacoesDoEditor(doc);
  const montadas = calcular(blocos);
  const avisos = () => avisosDoTexto(blocos, opcoes);
  return montadas instanceof Promise ? montadas.then((m) => casar(nos, m, avisos)) : casar(nos, montadas, avisos);
}

/** Quem não passa as obras do trabalho (os testes, um editor sem trabalho). */
const SEM_AS_OBRAS = (): Referencia[] => [];

/** As duas montagens dizem o mesmo (o texto, os avisos e a forma automática). */
const mesmaMontada = (a: CitacaoMontada, b: CitacaoMontada) => a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * Guarda o texto de cada citação na norma. Cada peça do editor (nó) tem o seu
 * texto; um nó que não mudou continua com o texto que tinha até a próxima
 * pausa, e um nó novo mostra a forma simples até lá.
 */
export class CitacoesNoTexto extends EventTarget {
  private montadas = new WeakMap<NoPM, CitacaoMontada>();
  /** As citações de dentro de cada nota de rodapé (14c), na ordem, pelo nó da nota. */
  private montadasDasNotas = new WeakMap<NoPM, CitacaoMontada[]>();
  private editor: { state: { doc: NoPM } } | null = null;
  private espera: ReturnType<typeof setTimeout> | undefined;
  /** Sobe a cada refeita: serve de "foto" para a tela se redesenhar. */
  versao = 0;
  avisosDoTexto: AvisoDoTexto[] = [];

  /** Sobe a cada pedido: uma resposta do worker que chega depois de um pedido mais novo é deixada de lado. */
  private pedido = 0;

  constructor(
    /** O texto das citações de um texto inteiro (também lido pela janela da nota, que monta com o mesmo motor; 14c). */
    readonly calcular: CalcularCitacoes,
    /** O que os avisos do texto precisam saber do trabalho (a lista por capítulo, as obras sem citação). */
    private opcoesDosAvisos: () => OpcoesDosAvisos = () => ({}),
    /** As obras do trabalho: o cartão ao passar o mouse na citação (5e-3) diz de que obra ela é. */
    readonly referencias: () => Referencia[] = SEM_AS_OBRAS,
    /** Como casar as citações do editor com as montadas. A janela da nota tem o dela (14c). */
    private distribuir: Distribuir = distribuirCitacoes,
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

  /**
   * Os códigos das obras do trabalho, para o colar (R0c-1): a citação colada de uma obra que não está nele entra
   * como texto. Sem as obras (um editor que não as recebeu), nada: o colar não confere as obras.
   */
  obrasDoTrabalho(): ReadonlySet<string> | undefined {
    return this.referencias === SEM_AS_OBRAS ? undefined : new Set(this.referencias().map((r) => r.id));
  }

  textoDe(no: NoPM): CitacaoMontada | undefined {
    return this.montadas.get(no);
  }

  /**
   * O que o motor montou para cada citação do texto, na ordem do texto (a de `citacoesDoEditor`, com as de dentro das
   * notas logo depois do número da nota). `undefined` onde a citação ainda não foi montada. `null`: sem editor. É daqui
   * que sai o texto das citações na contagem de palavras (17c), também num estilo importado.
   */
  montadasNaOrdem(): Array<CitacaoMontada | undefined> | null {
    if (!this.editor) return null;
    return citacoesDoEditor(this.editor.state.doc).map(({ no, naNota }) => (naNota === undefined ? this.montadas.get(no) : this.montadasDasNotas.get(no)?.[naNota]));
  }

  /** As citações de dentro da nota de rodapé que está no nó `no`, na ordem (14c). Vazio até a primeira montagem. */
  textosDaNota(no: NoPM): CitacaoMontada[] {
    return this.montadasDasNotas.get(no) ?? [];
  }

  /** Refaz as citações daqui a um tempo; pedidos seguidos viram um só. */
  agendar(ms = PAUSA_DAS_CITACOES_MS) {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.recalcular(), ms);
  }

  recalcular() {
    clearTimeout(this.espera);
    if (!this.editor) return;
    const vez = ++this.pedido;
    const aplicar = (feito: Distribuicao) => {
      if (feito) {
        // A citação que sai igual guarda o mesmo objeto: a peça do editor só se redesenha quando o texto muda (14a-2).
        const dasNotas = new Map<NoPM, CitacaoMontada[]>();
        for (const [{ no, naNota }, m] of feito.pares) {
          if (naNota !== undefined) {
            const lista = dasNotas.get(no) ?? [];
            lista[naNota] = m;
            dasNotas.set(no, lista);
            continue;
          }
          const antes = this.montadas.get(no);
          this.montadas.set(no, antes && mesmaMontada(antes, m) ? antes : m);
        }
        // A nota também: com as mesmas citações, a mesma lista (o número da nota só se redesenha quando muda).
        for (const [no, lista] of dasNotas) {
          const antes = this.montadasDasNotas.get(no);
          const igual = antes && antes.length === lista.length && antes.every((a, i) => mesmaMontada(a, lista[i]));
          this.montadasDasNotas.set(no, igual ? antes : lista);
        }
        this.avisosDoTexto = feito.avisos;
      }
      this.versao++;
      this.dispatchEvent(new Event("mudou"));
    };
    // Nunca derruba o editor: o texto continua, com as citações na forma simples.
    const falhou = (e: unknown) => console.warn("Não consegui montar as citações na norma:", e);
    try {
      const feito = this.distribuir(this.editor.state.doc, this.calcular, this.opcoesDosAvisos());
      if (!(feito instanceof Promise)) return aplicar(feito);
      // Num estilo importado, o editor espera o worker: até lá, cada citação fica com o texto que tinha.
      feito.then(
        (f) => {
          if (vez === this.pedido) aplicar(f);
        },
        (e) => {
          falhou(e);
          if (vez === this.pedido) aplicar(null);
        },
      );
    } catch (e) {
      falhou(e);
      aplicar(null);
    }
  }
}

// ---------------------------------------------------------------------------
// A janela da citação

export interface EstadoDaJanela {
  aberta: boolean;
  /** Sobe a cada abertura: a janela começa do zero toda vez. */
  chave: number;
  /** "inserir": citação nova. "editar": uma que já está no texto. */
  modo: "inserir" | "editar";
  /** De onde veio: o "@" (pode virar um @ comum), o botão ou o clique na citação. */
  origem: "arroba" | "botao" | "clique";
  /** Onde a citação nova entra (de == ate) ou onde está a que se edita (de). */
  de: number;
  ate: number;
  citacao: Citacao | null;
  /** Uma seção que a janela abre de saída (5d-2: "Escrever à mão", pelo ⋯ da janelinha). */
  secao?: IdDaSecao;
}

const FECHADA: EstadoDaJanela = { aberta: false, chave: 0, modo: "inserir", origem: "botao", de: 0, ate: 0, citacao: null };

export class ControleDaJanela {
  estado: EstadoDaJanela = FECHADA;
  private ouvintes = new Set<() => void>();

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaJanela) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  abrirParaInserir(origem: "arroba" | "botao", de: number, ate = de) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, modo: "inserir", origem, de, ate, citacao: null });
  }

  abrirParaEditar(pos: number, citacao: Citacao, secao?: IdDaSecao) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, modo: "editar", origem: "clique", de: pos, ate: pos + 1, citacao, ...(secao ? { secao } : {}) });
  }

  fechar() {
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }
}
