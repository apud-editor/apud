// A equação aberta (R27a-2): uma por vez, no lugar dela. Junta os dois editores: o da fórmula (equacoes/campo.ts) e o do texto.
//
// - **Quem guarda a fórmula é o texto.** Cada letra vai na hora para o atributo do nó, como qualquer mudança: fechar a equação, clicar
//   fora ou fechar o programa não perde nada, porque não há nada à espera.
// - **O Ctrl+Z é um só,** o do texto. O campo não tem histórico: ele pede, o texto desfaz, e o nó mudado volta ao campo.
// - A linha de ferramentas (FerramentasDaEquacao.tsx) lê daqui o estado, e é por aqui que ela mexe na fórmula.

import type { Node as NoPM } from "@tiptap/pm/model";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, Selection, TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { comAFormula, comONumeroNaLinha } from "../documento/equacao";
import type { Equacao } from "../documento/modelo";
import { atributosDaEquacao, equacaoDosAtributos, NO_DA_EQUACAO } from "../documento/tiptap";
import { lerDefinicoes, problemaDoAtalho } from "../equacoes/atalhos";
import { CampoDaFormula, LUGAR_NENHUM, type LugarNaFormula, type PecaFechada } from "../equacoes/campo";
import { comLinhasEmbaixo } from "../equacoes/ida-e-volta";
import { comNovos } from "../equacoes/lista-de-atalhos";
import { codigoInteiro, lerFormula, semCifroes } from "../equacoes/ler";
import { carregarAPeca, pecaPronta, type Peca } from "../equacoes/peca";
import { comAsChavesEmOrdem, reacoes } from "../equacoes/quimica";
import { avisar } from "../pecas/Aviso";
import { atalhosDaqui, comValeDaqui, mudarOsAtalhosDaqui } from "./atalhos-no-texto";
import { marcasDaCaixa } from "./enunciado";
import { desfazer, desfazerOPasso, refazer } from "./historico-unico";

/** O que a sessão precisa da fórmula no texto (equacoes-no-texto.ts). */
export interface VistaDaFormula {
  view: EditorView;
  /** O elemento do nó. */
  dom: HTMLElement;
  /** Onde o campo entra. */
  lugar: HTMLElement;
  naFrase: boolean;
  no(): NoPM;
  pos(): number | undefined;
  /** Refaz o desenho: fechada, a fórmula; aberta, nada (o campo está no lugar). */
  desenhar(): void;
  /** Os elementos da linha de ferramentas: entram ao abrir e saem ao fechar. */
  montarAsFerramentas(sessao: SessaoDaEquacao): () => void;
}

/** O menu ou a busca que está aberta na linha de ferramentas. */
export type MenuDaEquacao = null | "parenteses" | "matriz" | "borda" | "mais" | "busca" | { numeroDaLinha: number | null };

export interface EstadoDaEquacao {
  lugar: LugarNaFormula;
  menu: MenuDaEquacao;
  /** A busca abriu com o `\` que a pessoa digitou. */
  buscaComBarra: boolean;
  /** Muda a cada `\` digitado: em `\alpha\beta`, a busca que fecha e a que abre são duas. */
  vezDaBusca: number;
  codigoAVista: boolean;
  /** O texto do painel do código. */
  escrito: string;
  /** O que falta no código ("Falta fechar uma chave }"). */
  erro: string | null;
  /** O que não entrou (o código colado que não se entende). */
  aviso: string | null;
  /** O campo está pronto para escrever. */
  pronta: boolean;
  /** A fórmula se muda pelo código: a peça não a devolveria igual. */
  soPeloCodigo: boolean;
  /** A linha da química: qual das reações da fórmula ela muda, e o que está escrito nela. */
  reacao: { qual: number; quantas: number; escrito: string; erro: string | null } | null;
  /** O atalho que se está criando com o pedaço escolhido. */
  atalhoNovo: { nome: string; valor: string; de: number; ate: number; erro: string | null } | null;
}

export type OndeAbrir = "comeco" | "fim" | { x: number; y: number };

let aberta: SessaoDaEquacao | null = null;
/** A equação aberta agora, se há uma. */
export const equacaoAberta = (): SessaoDaEquacao | null => aberta;

const quemOuve = new Set<() => void>();
function trocarAAberta(nova: SessaoDaEquacao | null) {
  aberta = nova;
  for (const f of quemOuve) f();
}
/** Chama `f` quando uma equação se abre ou se fecha. */
export function ouvirAEquacaoAberta(f: () => void): () => void {
  quemOuve.add(f);
  return () => void quemOuve.delete(f);
}

/** O que faz parte da equação aberta, mesmo fora do texto: o cartão das ferramentas, os menus e a dica do mouse. */
export const DA_EQUACAO = "data-da-equacao";
const PECAS_QUE_ELA_ABRE = `[${DA_EQUACAO}], .ap-menu, .ap-dica`;

/** Os atalhos do texto que não podem agir com o cursor na fórmula: Alt+N, T, I e L, Alt+= e o Alt com as setas. */
const DO_TEXTO = new Set(["KeyN", "KeyT", "KeyI", "KeyL", "Equal", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", "NumpadEnter"]);

export class SessaoDaEquacao {
  campo: CampoDaFormula | null = null;
  private estado: EstadoDaEquacao;
  private ouvintes = new Set<() => void>();
  private fechada = false;
  private desmontar: () => void;
  /** A última equação que se entendeu: com o código pela metade, é por ela que as linhas guardam as referências. */
  private boa: Equacao | null = null;
  private novoPassoNoProximo = true;
  private mudou = false;
  /** Um clique em andamento fora dela: ela fecha quando ele acaba, para o texto não andar debaixo do mouse. */
  private saindo = false;
  private espera: HTMLTextAreaElement | null = null;

  constructor(
    readonly vista: VistaDaFormula,
    onde: OndeAbrir,
    /** A marca do passo que a pôs no texto, se ela acabou de nascer. */
    private readonly nasceu: number | null = null,
  ) {
    const codigo = this.codigo();
    this.estado = { lugar: LUGAR_NENHUM, menu: null, buscaComBarra: false, vezDaBusca: 0, codigoAVista: false, escrito: comLinhasEmbaixo(codigo), erro: null, aviso: null, pronta: false, soPeloCodigo: false, reacao: null, atalhoNovo: null };
    this.guardarABoa();
    vista.dom.classList.add("aberta");
    this.selecionarNoTexto();
    vista.desenhar();
    this.desmontar = vista.montarAsFerramentas(this);
    document.addEventListener("pointerdown", this.aoApertarFora, true);
    document.addEventListener("focusin", this.aoFocarFora, true);
    vista.dom.addEventListener("keydown", this.aoTeclar);
    const peca = pecaPronta();
    if (peca) this.montar(peca, onde);
    else this.esperarAPeca(onde);
  }

  // ---- O estado, para a linha de ferramentas ----

  ler = (): EstadoDaEquacao => this.estado;
  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => void this.ouvintes.delete(f);
  };
  mudar(parcial: Partial<EstadoDaEquacao>) {
    if (this.fechada) return;
    this.estado = { ...this.estado, ...parcial };
    this.ouvintes.forEach((f) => f());
  }

  get naFrase() {
    return this.vista.naFrase;
  }

  codigo(): string {
    const { formula } = this.vista.no().attrs;
    return typeof formula === "string" ? formula : "";
  }

  // ---- Abrir ----

  private montar(peca: Peca, onde: OndeAbrir) {
    const { vista } = this;
    const digitado = this.espera?.value ?? "";
    this.espera?.remove();
    this.espera = null;
    const codigo = this.codigo();
    const legivel = !erroDoCodigo(codigo);
    try {
      this.campo = new CampoDaFormula(peca, vista.lugar, {
        codigo: legivel ? codigo : "",
        naFrase: vista.naFrase,
        aoMudar: (novo, passo) => {
          this.gravar(novo, passo);
          // O que se colou, ou se digitou em LaTeX, e a peça não sabe devolver igual: daqui em diante, pelo código.
          if (this.campo && !this.campo.fiel) this.mudar({ soPeloCodigo: true, menu: null, aviso: null, ...this.verOCodigo(novo) });
          else this.mudar({ escrito: comLinhasEmbaixo(novo), erro: erroDoCodigo(novo), aviso: null, atalhoNovo: null });
        },
        aoSair: (para) => this.sair(para),
        aoPassarPeloTab: (passo) => this.andarPeloTab(passo),
        aoDesfazer: () => this.andar("desfazer"),
        aoRefazer: () => this.andar("refazer"),
        aoPedirABusca: () => (this.darLugarAoMenu(), this.mudar({ menu: "busca", buscaComBarra: true, vezDaBusca: this.estado.vezDaBusca + 1, aviso: null })),
        aoMover: (lugar) => this.moveu(lugar),
        aoRecusar: (motivo) => this.mudar({ aviso: oQueFalta(motivo) }),
        atalhos: atalhosDaqui,
        aoAbrirAFechada: (f) => this.abrirAFechada(f),
        aoDefinir: (texto) => this.definirAtalhos(texto),
      });
    } catch {
      // Sem a peça, a fórmula se muda pelo código.
      this.campo = null;
    }
    vista.desenhar();
    const soPeloCodigo = !this.campo || !this.campo.fiel || !legivel;
    this.mudar({ pronta: true, soPeloCodigo, ...(soPeloCodigo ? this.verOCodigo(codigo) : {}) });
    if (!soPeloCodigo) {
      this.campo?.focar(onde);
      for (const parte of digitado.split(/(\n)/)) if (parte === "\n") this.campo?.linhaNova(); else if (parte) this.campo?.digitar(parte);
    }
    vista.dom.scrollIntoView?.({ block: "nearest" });
  }

  /** Enquanto a peça se carrega (na primeira fórmula), o que se digita fica guardado e entra nela quando ela chega. */
  private esperarAPeca(onde: OndeAbrir) {
    const e = (this.espera = document.createElement("textarea"));
    e.className = "ap-so-leitor";
    e.setAttribute("aria-label", "Fórmula");
    e.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      this.sair("depois");
    });
    this.vista.lugar.append(e);
    e.focus({ preventScroll: true });
    void carregarAPeca().then((peca) => {
      if (this.fechada) return;
      if (peca) return this.montar(peca, onde);
      this.espera?.remove();
      this.espera = null;
      this.mudar({ pronta: true, soPeloCodigo: true, ...this.verOCodigo(this.codigo()) });
    });
  }

  private verOCodigo = (codigo: string) => ({ codigoAVista: true, escrito: comLinhasEmbaixo(codigo), erro: erroDoCodigo(codigo) });

  /** Põe o cursor na fórmula. Sem o campo (ou com a fórmula que só se muda pelo código), no painel do código. */
  focar(onde?: OndeAbrir) {
    if (this.estado.soPeloCodigo || !this.campo) this.caixaDoCodigo()?.focus({ preventScroll: true });
    else this.campo.focar(onde);
  }

  /** Quem recebe o cursor quando um menu fecha: a fórmula. */
  readonly voltarA = Object.defineProperty({} as { readonly current: HTMLElement | null }, "current", { get: () => (this.estado.soPeloCodigo ? this.caixaDoCodigo() : (this.campo?.alvoDoFoco ?? null)) });

  /** O que se alcança com o Tab, na ordem: a fórmula, o número, as ferramentas (as setas andam dentro delas) e o código. */
  private paradas(): HTMLElement[] {
    const formula = this.estado.soPeloCodigo ? null : this.campo?.alvoDoFoco;
    const dentro = [this.vista.dom, ...document.querySelectorAll(`[${DA_EQUACAO}]`)].flatMap((e) => [...e.querySelectorAll<HTMLElement>(".eq-numero, .eq-ferramentas [tabindex='0'], .eq-linha-de-texto input, .eq-codigo textarea")]);
    return [...(formula ? [formula] : []), ...dentro];
  }

  private andarPeloTab(passo: 1 | -1, de: Element | null = this.campo?.alvoDoFoco ?? null) {
    const paradas = this.paradas();
    const agora = paradas.findIndex((p) => p === de);
    const proxima = paradas[agora + passo];
    if (!proxima) return this.sair(passo > 0 ? "depois" : "antes");
    if (proxima === this.campo?.alvoDoFoco) this.campo.focar();
    else proxima.focus({ preventScroll: true });
  }

  private caixaDoCodigo = () => document.querySelector<HTMLTextAreaElement>(`[${DA_EQUACAO}] .eq-codigo textarea, .equacao.aberta .eq-codigo textarea`);

  /** O que se digitou no texto com a equação escolhida: vai para dentro dela. */
  digitar(texto: string) {
    if (this.espera) this.espera.value += texto;
    else this.campo?.digitar(texto);
  }

  /** Um botão: faz e devolve o cursor à fórmula. */
  fazer(f: (campo: CampoDaFormula) => void) {
    this.mudar({ menu: null, aviso: null });
    if (!this.campo || this.estado.soPeloCodigo) return this.focar();
    this.campo.focar();
    f(this.campo);
  }

  abrirMenu(menu: MenuDaEquacao) {
    if (menu) this.darLugarAoMenu();
    this.mudar({ menu, buscaComBarra: false });
  }

  /** Sem lugar para o menu embaixo da equação nem em cima, o texto sobe um pouco: o menu nunca cobre a fórmula. */
  private darLugarAoMenu() {
    const { dom, view } = this.vista;
    const r = (this.vista.naFrase ? (document.querySelector(".eq-cartao") ?? dom) : dom).getBoundingClientRect();
    const falta = ALTURA_DE_UM_MENU - (window.innerHeight - r.bottom);
    if (falta <= 0 || dom.getBoundingClientRect().top >= ALTURA_DE_UM_MENU) return;
    const rola = (e: HTMLElement) => e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY);
    let e = view.dom.parentElement;
    while (e && !rola(e)) e = e.parentElement;
    if (e) e.scrollTop += falta;
  }

  private moveu(lugar: LugarNaFormula) {
    const a = this.estado.lugar;
    if ((Object.keys(lugar) as (keyof LugarNaFormula)[]).some((k) => a[k] !== lugar[k])) this.mudar({ lugar });
    // O número que não se entende: o aviso espera a pessoa sair da caixa dele.
    const { erro, codigoAVista, aviso, soPeloCodigo } = this.estado;
    if (erro && !lugar.medida && !codigoAVista && !soPeloCodigo && aviso !== erro) this.mudar({ aviso: erro });
    this.cursorAVista();
  }

  /** Numa fórmula larga, que rola, o cursor fica à vista. */
  private cursorAVista() {
    const rola = this.vista.lugar;
    if (this.vista.naFrase) {
      this.vista.dom.removeAttribute("data-larga");
      this.vista.dom.toggleAttribute("data-larga", rola.scrollWidth > rola.clientWidth + 1);
    }
    if (rola.scrollWidth <= rola.clientWidth + 1) return;
    const c = this.campo?.lugarDoCursor();
    if (!c) return;
    const r = rola.getBoundingClientRect();
    if (c.left < r.left + 16) rola.scrollLeft -= r.left + 16 - c.left;
    else if (c.right > r.right - 16) rola.scrollLeft += c.right - r.right + 16;
  }

  // ---- O texto ----

  /** No texto, a equação fica escolhida: o que o programa puser entra depois dela. Na frase, o cursor do texto fica depois dela. */
  private selecionarNoTexto() {
    const pos = this.vista.pos();
    if (pos === undefined) return;
    const { view, naFrase } = this.vista;
    const { doc } = view.state;
    const selecao = naFrase ? TextSelection.create(doc, pos + 1) : NodeSelection.create(doc, pos);
    if (!view.state.selection.eq(selecao)) view.dispatch(view.state.tr.setSelection(selecao).setMeta("addToHistory", false));
  }

  private guardarABoa() {
    if (this.vista.naFrase) return;
    const agora = equacaoDosAtributos(this.vista.no().attrs);
    if (!agora.formula.trim() || !lerFormula(agora).erro) this.boa = agora;
  }

  /** Grava o código no nó. `passo`: um Ctrl+Z só para esta mudança; sem ele, as letras seguidas se juntam, como no texto. */
  private gravar(codigo: string, passo: boolean) {
    const pos = this.vista.pos();
    const { view, naFrase } = this.vista;
    const no = this.vista.no();
    if (pos === undefined || this.codigo() === codigo) return;
    const nova = comValeDaqui({ formula: codigo });
    let attrs: Record<string, unknown> = { ...no.attrs, formula: codigo, vale: nova.vale ?? null };
    if (!naFrase) {
      const agora = equacaoDosAtributos(no.attrs);
      const { boa } = this;
      const base: Equacao = boa && lerFormula(agora).erro ? { ...agora, formula: boa.formula, vale: boa.vale, ...(boa.linhas ? { linhas: boa.linhas } : {}) } : agora;
      attrs = { ...no.attrs, ...atributosDaEquacao(comAFormula(base, nova)) };
    }
    let { tr } = view.state;
    tr.setNodeMarkup(pos, null, attrs, no.marks);
    tr.setSelection(naFrase ? TextSelection.create(tr.doc, pos + 1) : NodeSelection.create(tr.doc, pos));
    if (passo || this.novoPassoNoProximo) tr = closeHistory(tr);
    this.novoPassoNoProximo = passo;
    this.mudou = true;
    view.dispatch(tr);
    this.guardarABoa();
  }

  /** O painel do código mudou. Pela metade, a fórmula fica como estava, e o aviso diz o que falta; o que se escreveu está guardado. */
  escreverOCodigo(escrito: string) {
    const codigo = semCifroes(escrito);
    const erro = erroDoCodigo(codigo);
    this.gravar(codigo, false);
    this.mudar({ escrito, erro });
    if (!erro) this.campoComOCodigo(codigo);
  }

  // ---- A química e as peças que se mudam por fora do desenho ----

  /** A pessoa clicou numa reação, ou acabou de pôr uma: a linha dela se abre. As outras peças fechadas se mudam pelo código. */
  private abrirAFechada({ peca, antes, depois }: PecaFechada) {
    if (/^\\ce(?![a-zA-Z])/.test(peca)) {
      const qual = reacoes(antes).length;
      const codigo = antes + peca + depois;
      const onde = reacoes(codigo)[qual];
      if (!onde) return;
      // Uma reação com "&" se abre em duas células, e é uma delas que se muda: o código passa a dizer isso.
      this.partida = codigo === this.codigo() ? null : codigo;
      this.mudar({ menu: null, aviso: null, atalhoNovo: null, reacao: { qual, quantas: reacoes(codigo).length, escrito: codigo.slice(onde.de, onde.ate), erro: null } });
      return void setTimeout(() => {
        const linha = this.linhaDeTexto();
        linha?.focus({ preventScroll: true });
        linha?.setSelectionRange(linha.value.length, linha.value.length);
      });
    }
    this.mostrarOCodigo(true);
    setTimeout(() => {
      const caixa = this.caixaDoCodigo();
      // A mesma peça pode estar mais de uma vez na fórmula.
      const vez = antes.split(peca).length;
      const i = caixa ? caixa.value.split(peca).slice(0, vez).join(peca).length : -1;
      if (caixa && caixa.value.startsWith(peca, i)) caixa.setSelectionRange(i + peca.indexOf("{") + 1, i + peca.indexOf("{") + 1);
    });
  }
  private partida: string | null = null;
  private linhaDeTexto = () => document.querySelector<HTMLInputElement>(`[${DA_EQUACAO}] .eq-linha-de-texto input, .equacao.aberta .eq-linha-de-texto input`);

  /** A linha da química mudou. Pela metade, o desenho fica no último que deu certo; o que se escreveu está guardado. */
  escreverAReacao(escrito: string) {
    const { reacao } = this.estado;
    const base = this.partida ?? this.codigo();
    const onde = reacao && reacoes(base)[reacao.qual];
    if (!reacao || !onde) return;
    this.partida = null;
    const { codigo: dentro, falta } = comAsChavesEmOrdem(escrito.replace(/\n/g, " "));
    const codigo = base.slice(0, onde.de) + dentro + base.slice(onde.ate);
    const erro = falta ? oQueFalta("uma chave { não fecha") : erroDoCodigo(`\\ce{${dentro}}`);
    this.mudar({ reacao: { ...reacao, escrito, erro }, escrito: comLinhasEmbaixo(codigo), erro: erroDoCodigo(codigo), aviso: null });
    this.gravar(codigo, false);
    if (!erro) this.campoComOCodigo(codigo);
  }

  /** O desfazer mudou a reação: a linha acompanha. */
  private acertarAReacao(codigo: string) {
    const { reacao } = this.estado;
    if (!reacao || this.partida) return;
    const todas = reacoes(codigo);
    const onde = todas[reacao.qual];
    // Voltou a ser outra conta de reações (o "&" juntou duas numa): já não se sabe qual é a desta linha.
    if (!onde || todas.length !== reacao.quantas) return this.mudar({ reacao: null });
    const agora = codigo.slice(onde.de, onde.ate);
    if (agora !== comAsChavesEmOrdem(reacao.escrito).codigo) this.mudar({ reacao: { ...reacao, escrito: agora, erro: erroDoCodigo(`\\ce{${agora}}`) } });
  }

  /** A linha fecha. A reação em que nada se escreveu sai da fórmula. */
  fecharAReacao(voltar: boolean) {
    const { reacao } = this.estado;
    if (!reacao) return;
    this.partida = null;
    this.tirarAReacaoVazia();
    const codigo = this.codigo();
    this.mudar({ reacao: null });
    // O que ficou pela metade se vê como se guardou.
    if (reacao.erro && !erroDoCodigo(codigo)) this.campoComOCodigo(codigo);
    else if (reacao.erro) this.mudar({ soPeloCodigo: true, ...this.verOCodigo(codigo) });
    if (voltar) this.focar(this.estado.soPeloCodigo ? undefined : "fim");
  }
  /** O Enter na linha da reação. Na frase, ele fecha a fórmula, como o de uma medida; o que está pela metade se mostra antes. */
  acabarAReacao() {
    if (this.vista.naFrase && !this.estado.reacao?.erro) this.sair("depois");
    else this.fecharAReacao(true);
  }
  private tirarAReacaoVazia() {
    const { reacao } = this.estado;
    if (!reacao || reacao.escrito.trim()) return;
    const codigo = this.codigo();
    const onde = reacoes(codigo)[reacao.qual];
    if (!onde || codigo.slice(onde.de, onde.ate).trim()) return;
    const novo = codigo.slice(0, onde.de).replace(/\\ce\s*\{$/, "") + codigo.slice(onde.ate + 1);
    this.gravar(novo, false);
    this.campoComOCodigo(novo);
  }

  /** "Mudar a reação", no "⋯": a que está mais perto do cursor. */
  temReacao = (): boolean => !this.estado.soPeloCodigo && reacoes(this.codigo()).length > 0;
  mudarAReacao() {
    const f = this.campo?.fechadaDoCursor((peca) => /^\\ce(?![a-zA-Z])/.test(peca));
    this.mudar({ menu: null });
    if (f) this.abrirAFechada(f);
    else this.mostrarOCodigo(true);
  }

  // ---- Os atalhos da pessoa ----

  /** Colaram-se `\newcommand` numa fórmula: eles viram atalhos do trabalho. */
  private definirAtalhos(texto: string) {
    const { atalhos, recusados } = lerDefinicoes(texto, atalhosDaqui());
    if (atalhos.length && mudarOsAtalhosDaqui(comNovos(atalhosDaqui(), atalhos))) avisar({ texto: `${atalhos.length > 1 ? "Atalhos criados" : "Atalho criado"}: ${atalhos.map((a) => `\\${a.nome}`).join(", ")}.` });
    const [r] = recusados;
    this.mudar({ aviso: r ? `\\${r.nome}: ${r.motivo}` : null });
  }

  /** O pedaço escolhido, para "Criar um atalho…". */
  escolhido = () => (this.estado.soPeloCodigo ? null : (this.campo?.escolhido() ?? null));
  comecarOAtalho() {
    const escolhido = this.escolhido();
    if (!escolhido) return;
    this.mudar({ menu: null, aviso: null, reacao: null, atalhoNovo: { nome: "", valor: escolhido.codigo, de: escolhido.de, ate: escolhido.ate, erro: null } });
    setTimeout(() => this.linhaDeTexto()?.focus({ preventScroll: true }));
  }
  escreverONomeDoAtalho(nome: string) {
    const { atalhoNovo } = this.estado;
    if (atalhoNovo) this.mudar({ atalhoNovo: { ...atalhoNovo, nome: nome.replace(/^\\+/, ""), erro: null } });
  }
  /** O atalho entra na lista do trabalho, e o pedaço escolhido passa a ser ele. */
  criarOAtalho() {
    const { atalhoNovo } = this.estado;
    if (!atalhoNovo) return;
    const { nome, valor, de, ate } = atalhoNovo;
    const novo = { nome: nome.trim(), valor };
    const erro = problemaDoAtalho(novo, atalhosDaqui());
    if (erro) return this.mudar({ atalhoNovo: { ...atalhoNovo, erro } });
    this.mudar({ atalhoNovo: null });
    if (!mudarOsAtalhosDaqui(comNovos(atalhosDaqui(), [novo]))) return this.focar();
    this.novoPassoNoProximo = true;
    this.fazer((campo) => campo.trocar(de, ate, `\\${novo.nome}`));
  }
  desistirDoAtalho(voltar: boolean) {
    const { atalhoNovo } = this.estado;
    if (!atalhoNovo) return;
    this.mudar({ atalhoNovo: null });
    if (voltar) this.focar();
  }

  private campoComOCodigo(codigo: string) {
    this.campo?.por(codigo);
    if (this.campo) this.mudar(this.campo.fiel ? { soPeloCodigo: false } : { soPeloCodigo: true, ...this.verOCodigo(codigo) });
  }

  /** Muda o resto da equação (o número), num passo só. */
  mudarAEquacao(fazer: (b: Equacao) => Equacao) {
    const pos = this.vista.pos();
    if (pos === undefined || this.vista.naFrase) return;
    const no = this.vista.no();
    const tr = this.vista.view.state.tr.setNodeMarkup(pos, null, { ...no.attrs, ...atributosDaEquacao(fazer(equacaoDosAtributos(no.attrs))) });
    tr.setSelection(NodeSelection.create(tr.doc, pos));
    this.novoPassoNoProximo = true;
    this.vista.view.dispatch(closeHistory(tr));
    this.guardarABoa();
  }

  /** O nó mudou por fora: o desfazer. */
  aoAtualizar() {
    const codigo = this.codigo();
    this.guardarABoa();
    const lida = !erroDoCodigo(codigo);
    if (semCifroes(this.estado.escrito) === codigo && this.estado.soPeloCodigo) return;
    if (semCifroes(this.estado.escrito).replace(/\s+/g, "") !== codigo.replace(/\s+/g, "")) this.mudar({ escrito: comLinhasEmbaixo(codigo), erro: lida ? null : erroDoCodigo(codigo) });
    this.acertarAReacao(codigo);
    if (this.estado.reacao?.erro) return;
    if (this.campo && !this.estado.soPeloCodigo && this.campo.estaComo(codigo)) return;
    if (lida) this.campoComOCodigo(codigo);
  }

  andar(para: "desfazer" | "refazer") {
    const { view } = this.vista;
    const antes = this.vista.no();
    const { doc } = view.state;
    this.novoPassoNoProximo = true;
    (para === "desfazer" ? desfazer : refazer)(view);
    if (this.fechada) return void view.focus();
    // Desfez outra coisa, do texto: o cursor volta para lá, onde a mudança aconteceu.
    if (!view.state.doc.eq(doc) && this.vista.no().eq(antes)) {
      const { selection } = view.state;
      this.fechar();
      const pos = Math.min(selection.head, view.state.doc.content.size);
      view.dispatch(view.state.tr.setSelection(selection instanceof TextSelection && selection.head <= view.state.doc.content.size ? TextSelection.create(view.state.doc, pos) : Selection.near(view.state.doc.resolve(pos))).scrollIntoView());
      return void view.focus();
    }
    this.selecionarNoTexto();
  }

  // ---- Sair ----

  /** Sai pela ponta ou pelo Esc: o cursor volta para o texto, do lado certo. */
  sair(para: "antes" | "depois") {
    const { view, naFrase } = this.vista;
    const pos = this.vista.pos();
    this.fechar();
    if (view.isDestroyed) return;
    // A que saiu vazia já devolveu o texto e o cursor de antes.
    const no = pos === undefined ? null : view.state.doc.nodeAt(pos);
    if (pos !== undefined && no && no === this.vista.no()) {
      const { doc } = view.state;
      const tr = view.state.tr;
      if (naFrase) tr.setSelection(TextSelection.create(doc, para === "antes" ? pos : pos + no.nodeSize));
      else {
        const $lado = doc.resolve(para === "antes" ? pos : pos + no.nodeSize);
        const vizinho = para === "antes" ? $lado.nodeBefore : $lado.nodeAfter;
        // Entre duas equações não há texto: a vizinha fica escolhida, e a seta seguinte passa por ela.
        tr.setSelection(Selection.near($lado, para === "antes" ? -1 : 1));
        if (!vizinho) tr.setSelection(NodeSelection.create(doc, pos));
      }
      view.dispatch(tr.setMeta("addToHistory", false).scrollIntoView());
    }
    view.focus();
  }

  /** `foraDoTexto`: o nó já não está no texto, e nada mais se escreve nele. */
  fechar(foraDoTexto = false) {
    if (this.fechada) return;
    if (!foraDoTexto) this.guardarOQueFalta();
    this.fechada = true;
    if (aberta === this) trocarAAberta(null);
    document.removeEventListener("pointerdown", this.aoApertarFora, true);
    document.removeEventListener("focusin", this.aoFocarFora, true);
    this.vista.dom.removeEventListener("keydown", this.aoTeclar);
    this.espera?.remove();
    this.campo?.destruir();
    this.campo = null;
    this.desmontar();
    this.vista.dom.classList.remove("aberta");
    if (foraDoTexto) return;
    const { view } = this.vista;
    const pos = this.vista.pos();
    if (view.isDestroyed || pos === undefined || view.state.doc.nodeAt(pos) !== this.vista.no()) return;
    // O que se escreve no texto logo depois é outro passo: o Ctrl+Z dele não leva a fórmula junto.
    if (this.mudou) view.dispatch(closeHistory(view.state.tr));
    if (this.codigo().trim()) return this.vista.desenhar();
    // Nada escrito: ela some. Se acabou de nascer, como se nunca tivesse entrado.
    const { selection, doc } = view.state;
    // Quem clicou noutro lugar do texto já está lá: o cursor não volta para onde ela estava.
    const saiu = selection instanceof TextSelection && !(this.vista.naFrase && selection.empty && selection.from === pos + 1);
    if (this.nasceu !== null && desfazerOPasso(view, this.nasceu)) {
      if (!saiu) return;
      const agora = view.state;
      const anda = (p: number) => agora.doc.resolve(Math.max(0, Math.min(agora.doc.content.size, p > pos ? p + agora.doc.content.size - doc.content.size : p)));
      return view.dispatch(agora.tr.setSelection(TextSelection.between(anda(selection.anchor), anda(selection.head))).setMeta("addToHistory", false));
    }
    const tr = this.semEla(view, pos);
    if (tr) view.dispatch(saiu ? tr.setSelection(selection.map(tr.doc, tr.mapping)) : tr);
  }

  /** O que ainda não tinha entrado no texto: o LaTeX pela metade, e o que se digitou antes de a peça chegar. */
  private guardarOQueFalta() {
    this.tirarAReacaoVazia();
    this.campo?.terminar();
    const digitado = this.espera?.value.replace(/\n+/g, " ").trim();
    if (digitado) this.gravar(`${this.codigo()}${digitado}`, true);
  }

  /** O texto sem ela: no lugar da que está em linha própria fica um parágrafo vazio, com o cursor. */
  private semEla(view: EditorView, pos: number) {
    const no = view.state.doc.nodeAt(pos);
    if (!no) return null;
    const { tr } = view.state;
    if (no.type.name !== NO_DA_EQUACAO) return tr.delete(pos, pos + no.nodeSize);
    tr.replaceWith(pos, pos + no.nodeSize, view.state.schema.nodes.paragraph.create(marcasDaCaixa(no)));
    return tr.setSelection(TextSelection.create(tr.doc, pos + 1));
  }

  /** O nó saiu do texto (o desfazer, ou apagado por fora), e o lugar dele já é de outra coisa: só a tela se desfaz. */
  oNoSaiu() {
    this.fechar(true);
  }

  /** Tira o número de uma linha, ou o devolve. O `\\notag` que veio no código também sai. */
  numeroNaLinha(linha: number, sim: boolean) {
    this.mudarAEquacao((b) => {
      const linhas = lerFormula(b).formula?.linhas ?? [];
      if (!sim || !linhas[linha]?.semNumero) return comONumeroNaLinha(b, linha, sim);
      let faltam = linhas.slice(0, linha).filter((l) => l.semNumero).length;
      const formula = b.formula.replace(/\\(?:notag|nonumber)(?![a-zA-Z])\s*/g, (t) => (faltam-- === 0 ? "" : t));
      return comONumeroNaLinha(comValeDaqui({ ...b, formula }), linha, true);
    });
  }

  /** Copia o código, para colar em outro programa. */
  copiar() {
    this.mudar({ menu: null });
    void navigator.clipboard?.writeText(codigoInteiro(comValeDaqui({ formula: this.codigo() }))).then(() => avisar({ texto: "Código LaTeX copiado." }), () => avisar({ texto: "Não deu para copiar o código.", erro: true }));
  }

  mostrarOCodigo(sim: boolean) {
    this.mudar({ menu: null, codigoAVista: sim, escrito: comLinhasEmbaixo(this.codigo()) });
    if (sim) setTimeout(() => this.caixaDoCodigo()?.focus({ preventScroll: true }));
    else this.focar();
  }

  apagar() {
    const { view } = this.vista;
    const pos = this.vista.pos();
    const tr = pos === undefined ? null : this.semEla(view, pos);
    if (tr) view.dispatch(closeHistory(tr));
    view.focus();
  }

  /** A pessoa está saindo dela com um clique, e o que se clicou já vale. */
  get estaSaindo() {
    return this.saindo;
  }

  private ehDela = (alvo: EventTarget | null): boolean => alvo instanceof Element && (this.vista.dom.contains(alvo) || !!alvo.closest(PECAS_QUE_ELA_ABRE));

  private aoApertarFora = (ev: PointerEvent) => {
    if (this.ehDela(ev.target) || this.saindo) return;
    this.saindo = true;
    // Fora do texto (a barra, um menu): o que ele fizer entra depois da equação, e não no lugar dela.
    if (ev.target instanceof Node && !this.vista.view.dom.contains(ev.target)) this.soltarASelecao();
    const acabou = () => {
      document.removeEventListener("pointerup", acabou, true);
      document.removeEventListener("pointercancel", acabou, true);
      setTimeout(() => this.fechar());
    };
    document.addEventListener("pointerup", acabou, true);
    document.addEventListener("pointercancel", acabou, true);
  };

  private aoFocarFora = (ev: FocusEvent) => {
    if (this.ehDela(ev.target) || this.saindo) return;
    this.soltarASelecao();
    setTimeout(() => this.fechar());
  };

  private soltarASelecao() {
    const { view, naFrase } = this.vista;
    const pos = this.vista.pos();
    if (naFrase || pos === undefined || !(view.state.selection instanceof NodeSelection)) return;
    const { doc } = view.state;
    const depois = Selection.findFrom(doc.resolve(pos + this.vista.no().nodeSize), 1, true) ?? Selection.findFrom(doc.resolve(pos), -1, true);
    if (depois) view.dispatch(view.state.tr.setSelection(depois).setMeta("addToHistory", false));
  }

  /** As teclas no número, nas ferramentas e no código (as da fórmula são do campo). */
  aoTeclar = (ev: KeyboardEvent) => {
    if (ev.key === "Tab" && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      ev.preventDefault();
      ev.stopPropagation();
      return this.andarPeloTab(ev.shiftKey ? -1 : 1, ev.target as Element);
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      return this.estado.atalhoNovo ? this.desistirDoAtalho(true) : this.sair("depois");
    }
    if (!ev.altKey || ev.ctrlKey || ev.metaKey || !(DO_TEXTO.has(ev.code) || ev.key === "=")) return;
    ev.preventDefault();
    ev.stopPropagation();
  };
}

/** O motivo do nosso leitor, como um aviso: diz o que falta escrever. */
const oQueFalta = (motivo: string): string => {
  const aberto = /^(uma chave|um colchete|um cifrão) (.) não fecha$/.exec(motivo);
  if (!aberto) return motivo.charAt(0).toUpperCase() + motivo.slice(1);
  return `Falta fechar ${aberto[1]} ${{ "{": "}", "[": "]" }[aberto[2]] ?? aberto[2]}`;
};
const erroDoCodigo = (codigo: string): string | null => {
  const motivo = codigo.trim() ? lerFormula(comValeDaqui({ formula: codigo })).erro?.motivo : undefined;
  return motivo ? oQueFalta(motivo) : null;
};

/** O menos de altura que faz um menu valer a pena. */
export const ALTURA_DE_UM_MENU = 200;

let doTrabalho: (() => string[]) | null = null;
/** Quem sabe todas as fórmulas do trabalho (a tela dele), para "Usados neste trabalho". Devolve como deixar de saber. */
export function ligarAsFormulasDoTrabalho(ler: () => string[]): () => void {
  doTrabalho = ler;
  return () => {
    if (doTrabalho === ler) doTrabalho = null;
  };
}
/** As fórmulas do trabalho; sem a tela dele (nos testes), as do texto desta fórmula. */
export function formulasDaqui(view: EditorView): string[] {
  if (doTrabalho) return doTrabalho();
  const saida: string[] = [];
  view.state.doc.descendants((no) => {
    if (typeof no.attrs.formula === "string") saida.push(no.attrs.formula);
  });
  return saida;
}

/** Abre a fórmula, fechando a que estava aberta. */
export function abrirAFormula(vista: VistaDaFormula, onde: OndeAbrir, nasceu: number | null = null): SessaoDaEquacao | null {
  if (!vista.view.editable) return null;
  aberta?.fechar();
  if (vista.pos() === undefined) return null;
  trocarAAberta(new SessaoDaEquacao(vista, onde, nasceu));
  return aberta;
}
