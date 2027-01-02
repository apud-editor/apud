// A fórmula na frase e a equação em linha própria no editor: os nós (R27a-1) e como eles aparecem no texto (R27a-2). Fechada, a
// fórmula é só um desenho; um clique a abre no lugar (equacao-aberta.ts). Enquanto a peça que desenha não se carregou, ou com um
// código que não se entende, aparece a fórmula em texto ("E = mc²") ou o próprio código.
//
// - Copiado para outro programa, vai o código, como a pessoa o escreveu. O HTML da cópia leva o código também dentro da etiqueta:
//   onde o nó não existe (a dedicatória, por exemplo), ele entra como texto, e nada some.
// - Numa nota e no resumo não cabe uma equação em linha própria: a colada ali vira a fórmula na frase.

import { Node, type NodeViewRendererProps } from "@tiptap/core";
import { Fragment, Slice, type Node as NoPM, type ResolvedPos } from "@tiptap/pm/model";
import type { Decoration, EditorView, NodeView } from "@tiptap/pm/view";
import type { Equacao, NumeracaoDaEquacao } from "../documento/modelo";
import { NUMERACOES_DA_EQUACAO } from "../documento/modelo";
import { linhasDaEquacaoDoNo, NO_DA_EPIGRAFE, NO_DA_EQUACAO, NO_DA_FORMULA } from "../documento/tiptap";
import { aoCarregarAPeca, carregarAPeca, desenhoDaFormula, pecaPronta } from "../equacoes/peca";
import { codigoInteiro, type FormulaEscrita } from "../equacoes/ler";
import { formulaComoPalavra, formulaEmTexto } from "../equacoes/texto";
import { zoomDe } from "../pecas/zoom";
import { AtalhosNoTexto, formulaColada } from "./atalhos-no-texto";
import { atributoNaCopia, idNaCopia } from "./copia-do-apud";
import { abrirAFormula, type OndeAbrir, type SessaoDaEquacao, type VistaDaFormula } from "./equacao-aberta";
import { montarAsFerramentas } from "./FerramentasDaEquacao";
import { ehLarga } from "./equacoes-largas";
import { numeroDasMarcas, type NumeroNaTela } from "./numeros-das-equacoes";

/** O código da fórmula de um nó, da frase ou em linha própria. */
export const codigoDaFormula = (no: { attrs: Record<string, unknown> }): string => (typeof no.attrs.formula === "string" ? no.attrs.formula : "");

/** A fórmula de um nó com o que ela vale: o que se pede para a ler, a desenhar ou a dizer em texto. */
export const formulaDoNo = (no: { attrs: Record<string, unknown> }): FormulaEscrita => ({ formula: codigoDaFormula(no), ...(typeof no.attrs.vale === "string" ? { vale: no.attrs.vale } : {}) });

/** O texto de um pedaço do editor, com cada fórmula na frase como uma palavra (para contar palavras). */
export const textoComAsFormulas = (no: NoPM): string => no.textBetween(0, no.content.size, undefined, (f) => (f.type.name === NO_DA_FORMULA ? formulaComoPalavra(formulaDoNo(f)) : ""));

/** A fórmula de uma etiqueta que se cola, com os atalhos dela conferidos com os daqui. */
const daCopia = (el: HTMLElement, etiqueta: string): FormulaEscrita => {
  const vale = el.getAttribute("data-vale");
  return formulaColada({ formula: el.getAttribute(etiqueta) ?? "", ...(vale === null ? {} : { vale }) });
};

const atributoDaFormula = (etiqueta: string) => ({
  default: "",
  parseHTML: (el: HTMLElement) => daCopia(el, etiqueta).formula,
  renderHTML: (a: Record<string, unknown>) => ({ [etiqueta]: String(a.formula ?? "") }),
});

/** O que os atalhos da fórmula valem aqui (atalhos.ts). Quem o põe é `atalhos-no-texto.ts`; na cópia, ele diz ao outro trabalho o que a fórmula quer dizer. */
const atributoDoVale = {
  default: null,
  parseHTML: (el: HTMLElement) => daCopia(el, el.hasAttribute(NA_FRASE) ? NA_FRASE : EM_LINHA_PROPRIA).vale ?? null,
  renderHTML: (a: Record<string, unknown>) => (typeof a.vale === "string" ? { "data-vale": a.vale } : {}),
};

const NA_FRASE = "data-formula";
const EM_LINHA_PROPRIA = "data-equacao";

/** O que um nó mostra sem o desenho: a fórmula em texto. Um código sem nada legível mostra ele mesmo. */
const naTela = (no: NoPM) => formulaEmTexto(formulaDoNo(no)) || codigoDaFormula(no);

/** A equação que não cabe na linha da página: a frase embaixo dela e a explicação, ao passar o mouse. */
const MARCA_DA_LARGA = "Sai menor no PDF";
const DICA_DA_LARGA = "Mais larga que a linha da página. No PDF ela diminui até caber; no Word, pode continuar na linha de baixo. Com um Enter dentro dela, você a divide.";

const vistas = new WeakMap<globalThis.Node, VistaDoNo>();

/** Abre a fórmula que está nesta posição do texto, com o cursor onde se diz. */
export function abrirAFormulaEm(view: EditorView, pos: number, onde: OndeAbrir, nasceu: number | null = null): boolean {
  const dom = view.nodeDOM(pos);
  const vista = dom ? vistas.get(dom) : undefined;
  return !!vista && !!abrirAFormula(vista, onde, nasceu);
}

const el = (etiqueta: string, classe: string) => {
  const e = document.createElement(etiqueta);
  e.className = classe;
  return e;
};

/** A fórmula no texto: a da frase e a em linha própria. */
class VistaDoNo implements VistaDaFormula, NodeView {
  readonly dom: HTMLElement;
  /** O que rola quando a fórmula é larga: o desenho e, aberta, o campo. */
  readonly lugar: HTMLElement;
  readonly naFrase: boolean;
  private readonly desenho: HTMLElement;
  private readonly numeros: HTMLElement | null = null;
  private sessao: SessaoDaEquacao | null = null;
  private numero: NumeroNaTela;
  /** Não cabe na linha da página: a frase embaixo dela diz como ela sai (R27o-6). */
  private larga: boolean;
  private readonly marca: HTMLElement | null = null;
  private desenhado: string | null = null;
  private pararDeEsperar: (() => void) | null = null;
  private medidor: ResizeObserver | null = null;

  constructor(
    private atual: NoPM,
    readonly view: EditorView,
    private readonly getPos: () => number | undefined,
    marcas: readonly Decoration[],
  ) {
    this.naFrase = atual.isInline;
    this.numero = numeroDasMarcas(marcas);
    this.larga = ehLarga(marcas);
    this.dom = el(this.naFrase ? "span" : "div", this.naFrase ? "formula" : "equacao");
    this.dom.contentEditable = "false";
    this.desenho = el("span", "eq-desenho");
    if (this.naFrase) {
      this.lugar = this.dom;
      this.dom.append(this.desenho);
    } else {
      const linha = el("div", "eq-linha");
      this.lugar = el("div", "eq-formula");
      this.lugar.append(this.desenho);
      this.numeros = el("div", "eq-numeros");
      linha.append(this.lugar, this.numeros);
      this.dom.append(linha);
      this.marca = el("span", "eq-larga");
      this.marca.textContent = MARCA_DA_LARGA;
      this.marca.setAttribute("data-dica", DICA_DA_LARGA);
      // As linhas mudam de lugar quando as letras se carregam, a coluna muda de largura ou o texto, de tamanho.
      if (typeof ResizeObserver !== "undefined") (this.medidor = new ResizeObserver(() => this.porOsNumerosNasLinhas())).observe(this.lugar);
    }
    this.dom.addEventListener("mousedown", this.aoApertar);
    vistas.set(this.dom, this);
    this.desenhar();
  }

  no = () => this.atual;
  pos = () => {
    try {
      return this.getPos();
    } catch {
      return undefined;
    }
  };

  update(novo: NoPM, marcas: readonly Decoration[]) {
    if (novo.type !== this.atual.type) return false;
    const mudou = !novo.eq(this.atual);
    this.atual = novo;
    const numero = numeroDasMarcas(marcas);
    const numeroMudou = JSON.stringify(numero) !== JSON.stringify(this.numero);
    this.numero = numero;
    const larga = ehLarga(marcas);
    const largaMudou = larga !== this.larga;
    this.larga = larga;
    if (mudou && this.sessao) this.sessao.aoAtualizar();
    if (mudou || numeroMudou || largaMudou) this.desenhar();
    return true;
  }

  desenhar() {
    const codigo = codigoDaFormula(this.atual);
    const aberta = this.dom.classList.contains("aberta");
    const comCampo = aberta && !!this.sessao?.campo && !this.sessao.ler().soPeloCodigo;
    this.dom.toggleAttribute("data-com-campo", comCampo);
    this.dom.toggleAttribute("data-vazia", !codigo.trim());
    if (!comCampo) {
      // Com o código pela metade, o desenho fica como estava.
      const html = desenhoDaFormula(formulaDoNo(this.atual), this.naFrase ? "frase" : "linha");
      if (html !== null && html !== this.desenhado) this.desenho.innerHTML = html;
      else if (html === null && !(aberta && this.desenhado)) this.desenho.textContent = naTela(this.atual);
      if (html !== null || !aberta) this.desenhado = html;
      if (this.naFrase) medirALargura(this.dom);
      this.desenho.toggleAttribute("data-em-texto", this.desenhado === null);
      if (html === null && codigo.trim() && !pecaPronta() && !this.pararDeEsperar) {
        this.pararDeEsperar = aoCarregarAPeca(() => {
          this.pararDeEsperar?.();
          this.pararDeEsperar = null;
          this.desenhar();
        });
        void carregarAPeca();
      }
    }
    const nome = naTela(this.atual).trim();
    if (this.marca && this.larga !== this.marca.isConnected) {
      if (!this.larga) this.marca.remove();
      else {
        this.dom.querySelector(".eq-linha")?.after(this.marca);
        // Ela chega com a equação já aberta, que cresce: no fim da tela, a linha de ferramentas a cortava (R27s).
        if (aberta) this.marca.scrollIntoView?.({ block: "nearest" });
      }
    }
    this.dom.setAttribute("aria-label", nome ? `${this.naFrase ? "Fórmula" : "Equação"}: ${nome}${this.larga ? `. ${DICA_DA_LARGA}` : ""}` : this.naFrase ? "Fórmula vazia" : "Equação vazia");
    this.dom.setAttribute("role", aberta ? "group" : "img");
    this.desenharOsNumeros(aberta);
  }

  private desenharOsNumeros(aberta: boolean) {
    const { numeros, numero } = this;
    if (!numeros) return;
    this.dom.toggleAttribute("data-numero-na-esquerda", !!numero.naEsquerda);
    this.dom.toggleAttribute("data-na-margem", !!numero.aEsquerda);
    const { linhas } = numero;
    const itens = linhas ? linhas.map((texto, linha) => ({ texto, linha: linha as number | null })) : [{ texto: numero.numero ?? null, linha: null as number | null }];
    const comFoco = document.activeElement instanceof HTMLElement && numeros.contains(document.activeElement) ? document.activeElement.dataset.linha : null;
    numeros.replaceChildren(
      ...itens.flatMap(({ texto, linha }) => {
        // Vazia, ela ainda não conta: o número vem com a primeira letra.
        if (texto === null && (!aberta || (this.dom.hasAttribute("data-vazia") && this.atual.attrs.numeracao !== "nenhuma"))) return [];
        const e = el(aberta ? "button" : "span", "eq-numero");
        if (linha !== null) e.dataset.linha = String(linha);
        e.textContent = texto ?? "sem nº";
        e.toggleAttribute("data-sem-numero", texto === null);
        if (aberta) {
          (e as HTMLButtonElement).type = "button";
          const nome = texto === null ? (linha === null ? "Equação sem número" : `Linha ${linha + 1}, sem número`) : `Número da ${linha === null ? "equação" : `linha ${linha + 1}`}: ${texto}`;
          e.setAttribute("aria-label", nome);
          e.setAttribute("aria-haspopup", "menu");
          e.setAttribute("data-dica", texto === null && linha !== null ? "Pôr o número de volta" : "Número");
          e.addEventListener("mousedown", (ev) => ev.preventDefault());
          e.addEventListener("click", () => this.sessao && this.aoClicarNoNumero(this.sessao, linha, texto === null));
        }
        return [e];
      }),
    );
    if (comFoco !== null) numeros.querySelector<HTMLElement>(comFoco === undefined ? ".eq-numero" : `[data-linha="${comFoco}"]`)?.focus();
    numeros.toggleAttribute("data-nas-linhas", !!linhas);
    this.porOsNumerosNasLinhas();
  }

  private aoClicarNoNumero(sessao: SessaoDaEquacao, linha: number | null, semNumero: boolean) {
    // O "sem nº" de uma linha devolve o número dela, sem menu.
    if (semNumero && linha !== null) return sessao.numeroNaLinha(linha, true);
    const aberto = sessao.ler().menu;
    sessao.abrirMenu(aberto && typeof aberto === "object" && aberto.numeroDaLinha === linha ? null : { numeroDaLinha: linha });
  }

  /** Cada número na altura da linha dele. Sem achar as linhas (o desenho mudou), eles ficam um embaixo do outro. */
  private porOsNumerosNasLinhas() {
    const { numeros } = this;
    if (!numeros?.hasAttribute("data-nas-linhas")) return;
    const raiz = this.sessao?.campo && this.dom.hasAttribute("data-com-campo") ? this.sessao.campo.campo.shadowRoot : this.desenho;
    const alturas = raiz ? linhasDoDesenho(raiz) : [];
    const itens = [...numeros.querySelectorAll<HTMLElement>("[data-linha]")];
    const casam = alturas.length > 0 && itens.every((i) => Number(i.dataset.linha) < alturas.length);
    numeros.toggleAttribute("data-medidos", casam);
    if (!casam) return void itens.forEach((i) => i.style.removeProperty("top"));
    const topo = numeros.getBoundingClientRect().top;
    const zoom = zoomDe(numeros);
    for (const i of itens) i.style.top = `${(alturas[Number(i.dataset.linha)] - topo) / zoom}px`;
  }

  montarAsFerramentas(sessao: SessaoDaEquacao) {
    this.sessao = sessao;
    this.desenhar();
    const desmontar = montarAsFerramentas(this, sessao);
    return () => {
      this.sessao = null;
      desmontar();
    };
  }

  private aoApertar = (ev: MouseEvent) => {
    if (this.sessao || ev.button !== 0 || ev.shiftKey || ev.ctrlKey || ev.metaKey || !this.view.editable) return;
    ev.preventDefault();
    ev.stopPropagation();
    abrirAFormula(this, { x: ev.clientX, y: ev.clientY });
  };

  // Sem o arrastar que o ProseMirror liga em quem está escolhido: ele tomaria o lugar de selecionar a fórmula com o mouse.
  selectNode = () => this.dom.classList.add("ProseMirror-selectednode");
  deselectNode = () => this.dom.classList.remove("ProseMirror-selectednode");
  stopEvent = (ev: Event) => !!this.sessao || (ev.type === "mousedown" && (ev as MouseEvent).button === 0 && !(ev as MouseEvent).shiftKey);
  ignoreMutation = () => true;
  destroy() {
    this.sessao?.oNoSaiu();
    this.pararDeEsperar?.();
    this.medidor?.disconnect();
  }
}

/** A fórmula da frase mais larga que a coluna rola de lado. As medidas se fazem todas de uma vez: um trabalho abre com muitas. */
const aMedir = new Set<HTMLElement>();
function medirALargura(dom: HTMLElement) {
  if (typeof requestAnimationFrame === "undefined") return;
  if (!aMedir.size) {
    requestAnimationFrame(() => {
      // Com um sinal colado nela, a fórmula é texto corrido, sem largura máxima: para medir, volta a ser uma caixa.
      for (const e of aMedir) e.classList.add("medindo");
      const largas = [...aMedir].map((e) => [e, e.isConnected && (e.firstElementChild?.getBoundingClientRect().width ?? 0) > e.getBoundingClientRect().width + 1] as const);
      for (const e of aMedir) e.classList.remove("medindo");
      aMedir.clear();
      for (const [e, larga] of largas) e.toggleAttribute("data-larga", larga);
    });
  }
  aMedir.add(dom);
}

/** A linha de base de cada linha da conta, na tela: a do primeiro ambiente de várias linhas do desenho. */
function linhasDoDesenho(raiz: ParentNode): number[] {
  const coluna = raiz.querySelector(".ML__mtable .ML__vlist");
  if (!coluna) return [];
  return [...coluna.children].flatMap((linha) => {
    const base = linha.querySelector(".ML__pstrut")?.getBoundingClientRect().bottom;
    return base === undefined ? [] : [base];
  });
}

const vista = () => ({ node, view, getPos, decorations }: NodeViewRendererProps) => new VistaDoNo(node, view, getPos as () => number | undefined, decorations as readonly Decoration[]);

/** A fórmula na frase. `soNaFrase`: num campo sem a equação em linha própria, a colada entra como fórmula na frase. */
export const formulaNoEditor = ({ soNaFrase = false } = {}) =>
  Node.create({
    name: NO_DA_FORMULA,
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    addExtensions() {
      return [AtalhosNoTexto.configure({ comHistoricoProprio: soNaFrase })];
    },
    addAttributes() {
      return { formula: atributoDaFormula(NA_FRASE), vale: atributoDoVale };
    },
    parseHTML() {
      const comCodigo = (etiqueta: string) => (el: HTMLElement) => (el.getAttribute(etiqueta)?.trim() ? { ...daCopia(el, etiqueta) } : false);
      return [{ tag: `span[${NA_FRASE}]`, getAttrs: comCodigo(NA_FRASE) }, ...(soNaFrase ? [{ tag: `div[${EM_LINHA_PROPRIA}]`, getAttrs: comCodigo(EM_LINHA_PROPRIA) }] : [])];
    },
    renderHTML({ node, HTMLAttributes }) {
      return ["span", { ...HTMLAttributes, class: "formula" }, codigoInteiro(formulaDoNo(node))];
    },
    renderText: ({ node }) => codigoInteiro(formulaDoNo(node)),
    addNodeView: vista,
  });

/** A equação em linha própria. */
export const EquacaoNoEditor = Node.create({
  name: NO_DA_EQUACAO,
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      id: idNaCopia,
      formula: atributoDaFormula(EM_LINHA_PROPRIA),
      vale: atributoDoVale,
      numeracao: atributoNaCopia<NumeracaoDaEquacao | null>("numeracao", null, (v) => NUMERACOES_DA_EQUACAO.find((n) => n === v)),
      linhas: atributoNaCopia<Equacao["linhas"] | null>("linhas", null, (v) => {
        const linhas = linhasDaEquacaoDoNo(v);
        return linhas.length ? linhas : undefined;
      }),
    };
  },
  parseHTML() {
    return [{ tag: `div[${EM_LINHA_PROPRIA}]` }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, class: "equacao" }, codigoInteiro(formulaDoNo(node))];
  },
  renderText: ({ node }) => codigoInteiro(formulaDoNo(node)),
  addNodeView: vista,
});

/** Se o lugar do cursor não aceita fórmula: o termo do glossário e a epígrafe, que são só texto. */
export function semFormulaAqui($de: ResolvedPos): boolean {
  if (!$de.parent.type.contentMatch.matchType($de.doc.type.schema.nodes[NO_DA_FORMULA])) return true;
  for (let d = $de.depth; d > 0; d--) if ($de.node(d).type.name === NO_DA_EPIGRAFE) return true;
  return false;
}

/** O que se cola onde fórmula não cabe: cada uma vira o código dela, em texto, em vez de sumir calada. */
export function comFormulasEmTexto(slice: Slice): Slice {
  const { nodes, text } = slice.content.firstChild?.type.schema ?? {};
  if (!nodes || !text) return slice;
  let mudou = false;
  const trocar = (pedaco: Fragment): Fragment => {
    const nos: NoPM[] = [];
    pedaco.forEach((no) => {
      const codigo = no.type.name === NO_DA_FORMULA || no.type.name === NO_DA_EQUACAO ? codigoInteiro(formulaDoNo(no)) : null;
      if (codigo === null) return void nos.push(no.isLeaf ? no : no.copy(trocar(no.content)));
      mudou = true;
      const texto = codigo.trim() ? slice.content.firstChild!.type.schema.text(codigo.replace(/\s+/g, " ")) : null;
      if (no.isBlock) nos.push(nodes.paragraph.create(null, texto));
      else if (texto) nos.push(texto);
    });
    return Fragment.from(nos);
  };
  const content = trocar(slice.content);
  return mudou ? new Slice(content, slice.openStart, slice.openEnd) : slice;
}

/** Onde só cabe uma linha (a célula, a legenda), a equação em linha própria que se cola vira a fórmula na frase. */
export function comEquacoesNaFrase(slice: Slice): Slice {
  if (!slice.content.content.some((no) => no.type.name === NO_DA_EQUACAO)) return slice;
  const { nodes } = slice.content.firstChild!.type.schema;
  return new Slice(Fragment.from(slice.content.content.map((no) => (no.type.name === NO_DA_EQUACAO ? nodes.paragraph.create(null, codigoDaFormula(no).trim() ? nodes[NO_DA_FORMULA].create(formulaDoNo(no)) : null) : no))), slice.openStart, slice.openEnd);
}
