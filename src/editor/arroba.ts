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
// tela, com outro sinal e outro destino (arrobaDoPontoEVirgula). Desde a R14g, a citação que acabou de entrar fica aberta
// (citacao-aberta.ts), e o ";" abre a lista na hora.
//
// Só o ano (5c-2, escolha do Francisco): "-@silva", com o traço antes do "@",
// como no Pandoc e no Obsidian, insere a citação com o autor no texto e só o
// ano: "(2019)". A pessoa escreve o nome na frase ("Segundo Silva -@silva").
//
// Esta parte guarda o estado da lista (como a barra "/") e liga o "@" ao
// editor. A tela da lista está em CitarRapido.tsx; a lógica de consulta e de
// montar a citação, em citacoes/rapida.ts (sem editor, testada à parte).

import { CLASSE_DO_SINAL_SEM_BUSCA } from "./sinal-da-busca";
import { Extension, type Editor, type Range } from "@tiptap/core";
import Suggestion, { exitSuggestion, type SuggestionProps } from "@tiptap/suggestion";
import { PluginKey, Selection, type EditorState } from "@tiptap/pm/state";
import type { Node as NoDoEditor } from "@tiptap/pm/model";
import { obrasDaCitacao, type Citacao, type Localizador, type NotaDeRodape, type Referencia } from "../documento/modelo";
import { formaDosNomesEscritos, nomesDoAutor, type FormaDoNomeCompleto } from "../citacoes/nome-completo";
import { NO_DA_CITACAO, NO_DA_NOTA } from "../documento/tiptap";
import { acrescentarObra } from "../citacoes/leve";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { acharPorDoi } from "../referencias/doi";
import { acharPorIsbn } from "../referencias/isbn";
import { mesmoEndereco } from "../referencias/pagina";
import { identificadorNoTexto, type IdentificadorColado } from "../referencias/buscaDeObra";
import { citacaoRapida, consultaRapida, obrasDoArroba, type ConsultaRapida } from "../citacoes/rapida";
import { buscarReferencias, ordenarParaGaveta, resumoDaReferencia, simplificar, vezesDasObras, type ResumoDaReferencia } from "../referencias/lista";
import type { ControleDaJanela } from "./citacoes";
import { abrirACitacao, citacaoAberta } from "./citacao-aberta";
import { citacoesDaNota, inserirCitacao } from "./citar";
import { cursorNoCodigo } from "./codigo-no-texto";
import type { Posicao } from "./posicao";
import type { TrechoAnotado } from "./usar-trecho";

/** Quantas obras a lista mostra de uma vez; as outras aparecem ao digitar mais. */
export const MAXIMO_NA_LISTA = 6;
/** Quantas obras da biblioteca (que o trabalho ainda não tem) a lista mostra, embaixo das do trabalho (R6i). */
export const MAXIMO_DA_BIBLIOTECA = 4;

/** Quantos trechos anotados da obra escolhida aparecem embaixo dela (R15d). */
export const MAXIMO_DE_TRECHOS = 5;

/** Um trecho anotado, como a lista o mostra e o usa. O `obra` dele é o código da obra no trabalho (ou na Biblioteca, se ela só está lá). */
export interface TrechoDoArroba {
  /** O código da anotação. */
  codigo: string;
  /** "IEU, 2024, p. 31". */
  onde: string;
  trecho: TrechoAnotado;
}

export type ItemDoArroba =
  | { tipo: "obra"; referencia: Referencia; resumo: ResumoDaReferencia; /** A obra só está na biblioteca: escolhê-la a traz para o trabalho (R6i). */ daBiblioteca?: ObraDaBiblioteca }
  /** Um trecho anotado da obra de cima (R15d): entra no texto pelo mesmo caminho do "Usar no texto". */
  | { tipo: "trecho"; anotado: TrechoDoArroba; daBiblioteca?: ObraDaBiblioteca }
  /** Só informa que há mais obras; não se escolhe. */
  | { tipo: "restantes"; quantas: number }
  /** Abre a janela completa. */
  | { tipo: "janela" }
  /** Abre a gaveta de referências para cadastrar uma obra. */
  | { tipo: "cadastrar" }
  /**
   * Um DOI ou ISBN colado (5f-4c, decisão 32): cadastra a obra e a cita sem sair do texto. Se o trabalho já
   * tem a obra, `existente` a cita na hora, sem buscar e sem duplicar.
   */
  | { tipo: "identificador"; colado: IdentificadorColado; existente?: Referencia };

export type { IdentificadorColado };

/** O que a lista pede ao editor quando se escolhe "Cadastrar e citar…": o trecho digitado fica até a pessoa decidir. */
export interface PedidoDeColar {
  colado: IdentificadorColado;
  /** O trecho "@…" digitado, e o texto dele para achá-lo de novo se o texto andar. */
  de: number;
  ate: number;
  texto: string;
  /** Shift+Enter: o autor faz parte da frase. */
  autorNoTexto: boolean;
}

/**
 * O que a lista pede ao editor quando se escolhe "Cadastrar uma obra…" (17e-B): o trecho "@…" fica no texto
 * até a pessoa salvar a obra (a citação entra no lugar dele) ou cancelar (ele continua como texto, sem citação).
 */
export interface PedidoDeCadastro {
  /** O trecho digitado (com o "-" do "-@silva"), e o texto dele para achá-lo de novo se o texto andar. */
  de: number;
  ate: number;
  texto: string;
  /** O que foi digitado para achar a obra: vai para o campo do sobrenome do formulário. */
  sobrenome: string;
  /** O título e o ano que a pessoa já escreveu no formulário curto, quando ela pede "Mais dados…" (R6i). */
  titulo?: string;
  ano?: string;
  autorNoTexto: boolean;
  soOAno: boolean;
  localizador?: Localizador;
  depois?: string;
}

/** O que o "@" pede à gaveta (17e-B): o formulário de obra nova com o sobrenome já escrito, e o que fazer ao salvar ou cancelar. */
export interface CadastroNaGaveta {
  sobrenome: string;
  titulo?: string;
  ano?: string;
  /** A obra foi salva: a citação entra no lugar do "@…" e o cursor volta ao texto. */
  aoSalvar: (obra: Referencia) => void;
  /** Cancelou: o cursor volta ao texto, sem citação. */
  aoCancelar: () => void;
}

const escolhivel = (i: ItemDoArroba) => i.tipo !== "restantes";

/** O que vai da lista para o editor quando a pessoa escolhe. */
export interface EscolhaDoArroba {
  item: ItemDoArroba;
  /** Shift+Enter: o autor faz parte da frase, "Silva (2019)". */
  autorNoTexto: boolean;
  localizador?: Localizador;
  /** O texto livre depois da obra: "@silva 15, grifos no original" (5d-2). */
  depois?: string;
  /** O que foi digitado para procurar a obra: com Shift+Enter, o nome completo digitado entra como foi escrito (5g-2). */
  busca?: string;
}

/**
 * Com Shift+Enter, a forma do nome que o que foi digitado pede (5g-2, escolhas
 * 1 e 3 do Francisco, 06/12/2026): igual ao nome conhecido da primeira pessoa
 * da obra, "Juliana Pavan (2025)"; igual ao nome do cadastro, "Juliana Martins
 * Pavan (2025)". O sobrenome, parte do nome, o título ou o ano: null, como sempre.
 */
export function formaDoNomeDigitado(referencia: Referencia, busca: string): FormaDoNomeCompleto | null {
  return formaDosNomesEscritos(referencia, [busca]);
}

/**
 * A citação da obra escolhida na lista do "@": Enter, entre parênteses; Shift+Enter, com o autor no
 * texto (e o nome completo digitado como foi escrito, 5g-2); "-@", só o ano.
 */
export function citacaoDaObraEscolhida(referencia: Referencia, e: Omit<EscolhaDoArroba, "item">, soOAno: boolean): Citacao {
  if (soOAno) return citacaoRapida(referencia.id, e.localizador, true, "só o ano", e.depois);
  const nome = e.autorNoTexto && e.busca ? (formaDoNomeDigitado(referencia, e.busca) ?? undefined) : undefined;
  return citacaoRapida(referencia.id, e.localizador, e.autorNoTexto, nome, e.depois);
}

/**
 * As citações do texto como estão no editor agora, também as das figuras e tabelas e (14c) as das
 * notas de rodapé, que ficam guardadas no nó da nota (para o "@" pôr as obras mais citadas primeiro;
 * 5e-4). Só percorre o documento: não o converte em blocos a cada tecla.
 */
export function citacoesDoEditor(doc: NoDoEditor): Citacao[] {
  const citacoes: Citacao[] = [];
  doc.descendants((no) => {
    if (no.type.name === NO_DA_CITACAO && no.attrs.dados) citacoes.push(no.attrs.dados as Citacao);
    else if (no.type.name === NO_DA_NOTA && no.attrs.dados) citacoes.push(...citacoesDaNota(no.attrs.dados as NotaDeRodape));
    return true;
  });
  return citacoes;
}

/** As linhas da lista para o que foi digitado depois do "@" (com `vezes`, as obras mais citadas primeiro). */
export function itensDoArroba(referencias: Referencia[], consulta: ConsultaRapida, vezes?: ReadonlyMap<string, number>, colado?: IdentificadorColado | null, biblioteca: readonly ObraDaBiblioteca[] = []): ItemDoArroba[] {
  // Um DOI ou ISBN colado: a linha de cadastrar e citar vem no alto, e a lista de obras não tem o que procurar.
  if (colado) {
    const existente = colado.tipo === "doi" ? acharPorDoi(referencias, colado.doi) : colado.tipo === "isbn" ? acharPorIsbn(referencias, colado.isbn) : referencias.find((r) => mesmoEndereco(r.url, colado.endereco));
    return [{ tipo: "identificador", colado, ...(existente ? { existente } : {}) }, { tipo: "cadastrar" }];
  }
  const obras = obrasDoArroba(referencias, consulta.busca, vezes);
  const itens: ItemDoArroba[] = obras.slice(0, MAXIMO_NA_LISTA).map((r) => ({ tipo: "obra", referencia: r, resumo: resumoDaReferencia(r) }));
  // Depois das do trabalho, as da biblioteca que o trabalho ainda não tem (R6i, M-23): a mesma busca.
  const daBiblioteca = obrasDaBibliotecaNoArroba(biblioteca, referencias, consulta.busca);
  itens.push(...daBiblioteca.slice(0, MAXIMO_DA_BIBLIOTECA).map((o): ItemDoArroba => ({ tipo: "obra", referencia: o.obra, resumo: resumoDaReferencia(o.obra), daBiblioteca: o })));
  const restantes = Math.max(0, obras.length - MAXIMO_NA_LISTA) + Math.max(0, daBiblioteca.length - MAXIMO_DA_BIBLIOTECA);
  if (restantes > 0) itens.push({ tipo: "restantes", quantas: restantes });
  itens.push({ tipo: "cadastrar" });
  return itens;
}

/**
 * As obras da biblioteca que combinam com a busca e que o trabalho ainda não tem (R6i, M-23). O trabalho "tem" a obra
 * quando uma das dele está ligada ao mesmo código da biblioteca (e não é "só neste trabalho"); a que só tem os mesmos
 * dados, sem a ligação, também conta como já tida. Na ordem da busca (R7u-4), e sem busca na da gaveta.
 */
export function obrasDaBibliotecaNoArroba(biblioteca: readonly ObraDaBiblioteca[], doTrabalho: readonly Referencia[], busca: string): ObraDaBiblioteca[] {
  if (biblioteca.length === 0) return [];
  const ligadas = new Set(doTrabalho.filter((r) => r.biblioteca && !r.biblioteca.soNesteTrabalho).map((r) => r.biblioteca!.codigo));
  const foraDoTrabalho = biblioteca.filter((o) => !ligadas.has(o.codigo) && !doTrabalho.some((r) => r.id === o.obra.id && !r.biblioteca));
  const porId = new Map(foraDoTrabalho.map((o) => [o.obra.id, o]));
  // A mesma ordem das obras do trabalho (R7u-4): o nome que começa pelo digitado, o título, o resto; sem contagem de citações.
  return obrasDoArroba(foraDoTrabalho.map((o) => o.obra), busca).flatMap((r) => porId.get(r.id) ?? []);
}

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

/**
 * As obras da biblioteca que o ";" oferece (R9b, W13): as que o trabalho ainda não tem, pela mesma regra exigente do ";"
 * (o começo do sobrenome do primeiro autor). Escolher uma a liga ao trabalho, como no "@".
 */
export function obrasDaBibliotecaNoPontoEVirgula(biblioteca: readonly ObraDaBiblioteca[], doTrabalho: readonly Referencia[], busca: string): ObraDaBiblioteca[] {
  if (!simplificar(busca.trim().split(/\s+/)[0] ?? "")) return [];
  const porId = new Map(obrasDaBibliotecaNoArroba(biblioteca, doTrabalho, busca).map((o) => [o.obra.id, o]));
  return obrasDoPontoEVirgula([...porId.values()].map((o) => o.obra), busca).flatMap((r) => porId.get(r.id) ?? []);
}

/** As linhas da lista do ";": as obras do trabalho e, embaixo, as da biblioteca (R9b, W13). */
export function itensDoPontoEVirgula(referencias: Referencia[], busca: string, biblioteca: readonly ObraDaBiblioteca[] = [], jaNaCitacao: ReadonlySet<string> = new Set()): ItemDoArroba[] {
  const obras = obrasDoPontoEVirgula(referencias, busca, jaNaCitacao);
  const itens: ItemDoArroba[] = obras.slice(0, MAXIMO_NA_LISTA).map((r) => ({ tipo: "obra", referencia: r, resumo: resumoDaReferencia(r) }));
  const daBiblioteca = obrasDaBibliotecaNoPontoEVirgula(biblioteca, referencias, busca);
  itens.push(...daBiblioteca.slice(0, MAXIMO_DA_BIBLIOTECA).map((o): ItemDoArroba => ({ tipo: "obra", referencia: o.obra, resumo: resumoDaReferencia(o.obra), daBiblioteca: o })));
  const restantes = Math.max(0, obras.length - MAXIMO_NA_LISTA) + Math.max(0, daBiblioteca.length - MAXIMO_DA_BIBLIOTECA);
  if (restantes > 0) itens.push({ tipo: "restantes", quantas: restantes });
  return itens;
}

/**
 * As linhas da lista do ";" com a citação aberta (R14g): as mesmas do "@", na mesma ordem, sem as que já estão na citação e
 * sem as linhas de cadastrar. Aqui o ";" só pode ser um pedido de outra obra: a lista abre sem busca e aceita uma palavra do
 * título.
 */
export function itensDaOutraObra(referencias: Referencia[], citacao: Citacao, digitado: string, vezes?: ReadonlyMap<string, number>, biblioteca: readonly ObraDaBiblioteca[] = []): ItemDoArroba[] {
  const usadas = new Set(obrasDaCitacao(citacao).map((o) => o.referencia));
  const livres = referencias.filter((r) => !usadas.has(r.id));
  // As da biblioteca se comparam com todas as do trabalho: a que já está na citação não volta por ela.
  const daBiblioteca = biblioteca.length ? new Set(obrasDaBibliotecaNoArroba(biblioteca, referencias, "").map((o) => o.codigo)) : null;
  const itens = itensDoArroba(livres, consultaRapida(digitado), vezes, null, daBiblioteca ? biblioteca.filter((o) => daBiblioteca.has(o.codigo)) : []);
  return itens.filter((i) => i.tipo !== "cadastrar");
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
  /** "-@silva" (5c-2): a citação entra com o autor no texto e só o ano, "(2019)". */
  soOAno: boolean;
}

const FECHADO: EstadoDoArroba = { aberta: false, itens: [], selecionado: -1, posicao: null, consulta: { busca: "" }, totalDeObras: 0, base: null, soOAno: false };

/**
 * O "-" logo antes do "@" pede só o ano ("-@silva"). Ele precisa estar no
 * começo do parágrafo ou depois de um espaço (ou de outra citação): em
 * "fim-@silva", é só texto.
 */
export function tracoDoSoOAno(state: EditorState, arroba: number): boolean {
  const $a = state.doc.resolve(arroba);
  const fim = $a.parentOffset;
  if (!$a.parent || !(fim >= 1)) return false;
  const antes = $a.parent.textBetween(Math.max(0, fim - 2), fim, undefined, "￼");
  if (!antes.endsWith("-")) return false;
  return antes.length < 2 || /[\s￼]/u.test(antes[0]);
}

export class ControleDoArroba {
  estado: EstadoDoArroba = FECHADO;
  /** "arroba": a citação nasce da lista. "outra-obra": a lista acrescenta uma obra à citação de antes do cursor (o ";"). */
  constructor(readonly modo: "arroba" | "outra-obra" = "arroba") {}
  /** Ligado quando o editor tem obras para citar (sem isso, o "@" é só um @). */
  ativo = false;
  lerReferencias: () => Referencia[] = () => [];
  /** As obras da biblioteca da pessoa (R6i, M-23): a lista as oferece embaixo das do trabalho. */
  lerBiblioteca: () => readonly ObraDaBiblioteca[] = () => [];
  /** Uma obra só da biblioteca foi escolhida: entra no trabalho e devolve a obra como ficou nele (R6i). Sem isto, ela não se oferece. */
  trazerDaBiblioteca: ((obra: ObraDaBiblioteca) => Referencia) | null = null;
  /** O ano com a letra das obras que a têm ("2025a"): a lista o mostra no lugar do ano (M-21). */
  lerAnosComLetra: () => Record<string, string> = () => ({});
  /** A lista pede para cadastrar uma obra: a tela abre a gaveta, no formulário de obra nova (17e-B). */
  aoCadastrar: ((pedido: PedidoDeCadastro) => void) | null = null;
  /** Um DOI ou ISBN foi escolhido na lista (5f-4c): a tela busca a obra e abre a janelinha. */
  aoColar: ((pedido: PedidoDeColar) => void) | null = null;
  /** Os trechos anotados de uma obra, os da página digitada antes (R15d). Sem isto, a lista só tem obras. */
  lerTrechos: ((obra: Referencia, daBiblioteca?: ObraDaBiblioteca, localizador?: Localizador) => TrechoDoArroba[]) | null = null;
  /** Põe o trecho escolhido no texto, no lugar do que foi digitado ("@cndh"). */
  usarTrecho: ((editor: Editor, trecho: TrechoAnotado, trocar: { de: number; ate: number }) => void) | null = null;
  /** O trecho entraria como citação longa? A lista diz antes. */
  entraComoLonga: (trecho: TrechoAnotado) => boolean = () => false;
  /** O texto do trabalho, para contar as obras mais citadas também de dentro da janela da nota (14c). Sem isto, o do editor da lista. */
  docDoTrabalho: (() => NoDoEditor) | null = null;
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
   * A linha escolhida e, embaixo da obra dela, os trechos anotados (R15d). Numa linha que não é de obra ("Nova obra", um trecho),
   * ficam os que já estavam: descer do último trecho não pode sumir com ele.
   */
  private comTrechos(e: EstadoDoArroba): EstadoDoArroba {
    const escolhida = e.itens[e.selecionado];
    if (escolhida?.tipo !== "obra" || !this.lerTrechos || e.base || e.soOAno) return e;
    const sem = e.itens.filter((i) => i.tipo !== "trecho");
    const selecionado = sem.indexOf(escolhida);
    const { referencia, daBiblioteca } = escolhida;
    const trechos = this.lerTrechos(referencia, daBiblioteca, e.consulta.localizador)
      .slice(0, MAXIMO_DE_TRECHOS)
      .map((anotado): ItemDoArroba => ({ tipo: "trecho", anotado, ...(daBiblioteca ? { daBiblioteca } : {}) }));
    return { ...e, itens: [...sem.slice(0, selecionado + 1), ...trechos, ...sem.slice(selecionado + 1)], selecionado };
  }

  abrir(p: SuggestionProps<ItemDoArroba, EscolhaDoArroba>) {
    // O TipTap avisa primeiro sem as obras, e logo depois com elas: aberta vazia, a lista escolhia o lado pelo tamanho errado, e perto
    // do pé da janela não cabia nenhuma obra (como a do "#", na R23).
    if (p.loading) return;
    this.comando = p.command;
    const r = p.clientRect?.();
    const consulta = consultaRapida(p.query);
    // No ";", a obra que já está na citação não se oferece de novo.
    const base = this.modo === "outra-obra" ? citacaoAntes(p.editor, p.range.from)?.citacao ?? null : null;
    const usadas = new Set(base ? obrasDaCitacao(base).map((o) => o.referencia) : []);
    const itens = p.items.filter((i) => i.tipo !== "obra" || !usadas.has(i.referencia.id));
    this.mudar(
      this.comTrechos({
        aberta: true,
        itens,
        selecionado: itens.some((i) => i.tipo === "obra" || i.tipo === "identificador") ? 0 : -1,
        posicao: r ? { x: r.left, y: r.bottom + 6, acima: r.top - 6 } : null,
        consulta,
        totalDeObras: this.lerReferencias().length,
        base,
        soOAno: this.modo === "arroba" && tracoDoSoOAno(p.editor.state, p.range.from),
      }),
    );
  }

  fechar() {
    this.comando = null;
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }

  confirmar(indice = this.estado.selecionado, autorNoTexto = false) {
    const item = this.estado.itens[indice];
    if (!item || !escolhivel(item) || !this.comando) return;
    this.comando({ item, autorNoTexto, localizador: this.estado.consulta.localizador, depois: this.estado.consulta.depois, busca: this.estado.consulta.busca });
  }

  /** As setas andam entre as linhas que se escolhem; Enter e Tab escolhem. O Esc é do próprio editor. */
  tecla(e: KeyboardEvent): boolean {
    if (!this.estado.aberta) return false;
    const vias = this.estado.itens.map((i, k) => (escolhivel(i) ? k : -1)).filter((k) => k >= 0);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const atual = vias.indexOf(this.estado.selecionado);
      const passo = e.key === "ArrowDown" ? 1 : -1;
      const proximo = vias[(atual + passo + vias.length) % vias.length];
      this.mudar(this.comTrechos({ ...this.estado, selecionado: proximo }));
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

/**
 * O trecho "@…" que ficou no texto enquanto a janelinha buscava a obra (5f-4c): onde estava, se ainda está
 * lá; senão, o mais perto de `perto` que tem o mesmo texto. Nulo se o texto sumiu.
 */
export function trechoDoColado(doc: NoDoEditor, pedido: Pick<PedidoDeColar, "de" | "ate" | "texto">): { de: number; ate: number } | null {
  const { de, ate, texto } = pedido;
  if (ate <= doc.content.size && de >= 0 && doc.textBetween(de, ate, undefined, "￼") === texto) return { de, ate };
  let melhor: { de: number; ate: number } | null = null;
  doc.descendants((no, pos) => {
    if (!no.isText || !no.text) return;
    let i = no.text.indexOf(texto);
    while (i >= 0) {
      const achado = { de: pos + i, ate: pos + i + texto.length };
      if (!melhor || Math.abs(achado.de - de) < Math.abs(melhor.de - de)) melhor = achado;
      i = no.text.indexOf(texto, i + 1);
    }
  });
  return melhor;
}

/** Fechar a janelinha do colado sem citar (R9a, W4): o trecho "@10…" sai junto, para não ficar órfão no texto (o Ctrl+Z o
 * devolve). Nulo se o trecho já sumiu. */
export function tirarOColado(state: EditorState, pedido: Pick<PedidoDeColar, "de" | "ate" | "texto">) {
  const trecho = trechoDoColado(state.doc, pedido);
  if (!trecho) return null;
  // O cursor segue o mapeamento: no fim do trecho, ele fica onde o trecho estava; num clique fora, fica onde a pessoa clicou.
  return state.tr.delete(trecho.de, trecho.ate);
}

/** A citação da obra que acabou de ser cadastrada pelo "@": como se ela tivesse sido escolhida na lista (17e-B). */
export function citacaoDoCadastro(obra: Referencia, pedido: PedidoDeCadastro): Citacao {
  return citacaoDaObraEscolhida(obra, { autorNoTexto: pedido.autorNoTexto, localizador: pedido.localizador, depois: pedido.depois, busca: pedido.sobrenome }, pedido.soOAno);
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
const CHAVE_DO_ARROBA = new PluginKey("arrobaRapido");

export function arrobaRapido(controle: ControleDoArroba, janela: ControleDaJanela) {
  return Extension.create({
    name: "arrobaRapido",
    // Antes dos atalhos do editor (o Shift+Enter das listas fáceis, por exemplo).
    priority: 1100,
    addProseMirrorPlugins() {
      return [
        Suggestion<ItemDoArroba, EscolhaDoArroba>({
          decorationEmptyClass: CLASSE_DO_SINAL_SEM_BUSCA,
          editor: this.editor,
          pluginKey: CHAVE_DO_ARROBA,
          char: "@",
          startOfLine: false,
          // O "-" é o "-@silva", só o ano (5c-2); o allow confere o que vem antes dele.
          allowedPrefixes: [" ", "-"],
          // Com espaços, a busca pode ter mais de uma palavra ("silva 2019") e o localizador depois da vírgula.
          allowSpaces: true,
          allow: ({ state, range }) => {
            if (!controle.ativo || cursorNoCodigo(state)) return false;
            if (range.from > 0 && state.doc.textBetween(range.from - 1, range.from, undefined, "￼") === "-" && !tracoDoSoOAno(state, range.from)) return false;
            const digitado = state.doc.textBetween(range.from + 1, range.to, undefined, "￼");
            if (/[\s,]/.test(digitado) && !identificadorNoTexto(digitado) && obrasDoArroba(controle.lerReferencias(), consultaRapida(digitado).busca).length === 0) return false;
            return true;
          },
          // As obras mais citadas no trabalho primeiro (decisão 32).
          // Na janela da nota (14c), as vezes são as do trabalho todo (docDoTrabalho), e não só as da nota.
          items: ({ query, editor }) =>
            itensDoArroba(
              controle.lerReferencias(),
              consultaRapida(query),
              vezesDasObras(citacoesDoEditor(controle.docDoTrabalho?.() ?? editor.state.doc)),
              identificadorNoTexto(query),
              controle.trazerDaBiblioteca ? controle.lerBiblioteca() : [],
            ),
          command: ({ editor, range, props }: { editor: Editor; range: Range; props: EscolhaDoArroba }) => {
            const { item, autorNoTexto, localizador, depois, busca } = props;
            if (item.tipo === "identificador") {
              // A obra que o trabalho já tem é citada na hora; senão, o texto fica onde está e a janelinha busca a obra.
              if (item.existente) {
                editor.view.dispatch(abrirACitacao(inserirCitacao(editor.state, range.from, range.to, citacaoRapida(item.existente.id, undefined, autorNoTexto)), range.from));
                return;
              }
              const texto = editor.state.doc.textBetween(range.from, range.to, undefined, "￼");
              exitSuggestion(editor.view, CHAVE_DO_ARROBA);
              controle.aoColar?.({ colado: item.colado, de: range.from, ate: range.to, texto, autorNoTexto });
              return;
            }
            if (item.tipo === "obra") {
              // "-@silva": o traço sai junto, e a citação entra com só o ano.
              const soOAno = tracoDoSoOAno(editor.state, range.from);
              const de = soOAno ? range.from - 1 : range.from;
              // Uma obra só da biblioteca entra no trabalho (ligada a ela, sem pergunta) antes de ser citada.
              const obra = item.daBiblioteca ? (controle.trazerDaBiblioteca?.(item.daBiblioteca) ?? item.referencia) : item.referencia;
              const citacao = citacaoDaObraEscolhida(obra, { autorNoTexto, localizador, depois, busca }, soOAno);
              editor.view.dispatch(abrirACitacao(inserirCitacao(editor.state, de, range.to, citacao), de));
              return;
            }
            if (item.tipo === "trecho") {
              // A obra que só está na Biblioteca entra no trabalho antes, como ao ser citada.
              const obra = item.daBiblioteca && controle.trazerDaBiblioteca?.(item.daBiblioteca).id;
              const { trecho } = item.anotado;
              controle.usarTrecho?.(editor, obra ? { ...trecho, obra } : trecho, { de: range.from, ate: range.to });
              return;
            }
            const soOAno = tracoDoSoOAno(editor.state, range.from);
            const de = soOAno ? range.from - 1 : range.from;
            if (item.tipo === "cadastrar") {
              // O "@silva" fica no texto: salvar a obra o troca pela citação; cancelar o deixa como texto (17e-B).
              const texto = editor.state.doc.textBetween(de, range.to, undefined, "￼");
              exitSuggestion(editor.view, CHAVE_DO_ARROBA);
              controle.aoCadastrar?.({ de, ate: range.to, texto, sobrenome: busca && !identificadorNoTexto(busca) ? busca.trim() : "", autorNoTexto, soOAno, localizador, depois });
              return;
            }
            // A "Mais opções…" sai do que foi digitado: o "@silva" (e o traço do "-@") some e a janela abre no lugar.
            editor.view.dispatch(editor.state.tr.delete(de, range.to));
            if (item.tipo === "janela") janela.abrirParaInserir("botao", de);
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
  // As obras da biblioteca só se oferecem quando dá para trazê-las ao trabalho.
  const bibliotecaDoPontoEVirgula = () => (controle.trazerDaBiblioteca ? controle.lerBiblioteca() : []);
  return Extension.create({
    name: "arrobaDoPontoEVirgula",
    priority: 1100,
    addProseMirrorPlugins() {
      return [
        Suggestion<ItemDoArroba, EscolhaDoArroba>({
          decorationEmptyClass: CLASSE_DO_SINAL_SEM_BUSCA,
          editor: this.editor,
          pluginKey: new PluginKey("arrobaDoPontoEVirgula"),
          char: ";",
          startOfLine: false,
          allowedPrefixes: [" "],
          allowSpaces: true,
          allow: ({ editor, state, range }) => {
            if (!controle.ativo || cursorNoCodigo(state)) return false;
            // Com a citação aberta (R14g), a lista abre com o ";" sozinho: citacao-aberta.ts já viu que há obra para juntar.
            const aberta = citacaoAberta(state);
            if (aberta) return aberta.pos + 1 === range.from;
            const antes = citacaoAntes(editor, range.from);
            // Só a citação entre parênteses aceita outra obra sem a janela.
            if (antes?.citacao.tipo !== "parenteses") return false;
            const digitado = state.doc.textBetween(range.from + 1, range.to, undefined, "￼");
            const usadas = new Set(obrasDaCitacao(antes.citacao).map((o) => o.referencia));
            // Também as obras da biblioteca que o trabalho ainda não tem (R9b, W13), pela mesma regra exigente.
            return itensDoPontoEVirgula(controle.lerReferencias(), consultaRapida(digitado).busca, bibliotecaDoPontoEVirgula(), usadas).some((i) => i.tipo === "obra");
          },
          items: ({ query, editor }) => {
            const aberta = citacaoAberta(editor.state);
            const citacao = aberta && (editor.state.doc.nodeAt(aberta.pos)?.attrs.dados as Citacao | undefined);
            if (!citacao) return itensDoPontoEVirgula(controle.lerReferencias(), consultaRapida(query).busca, bibliotecaDoPontoEVirgula());
            return itensDaOutraObra(controle.lerReferencias(), citacao, query, vezesDasObras(citacoesDoEditor(controle.docDoTrabalho?.() ?? editor.state.doc)), bibliotecaDoPontoEVirgula());
          },
          command: ({ editor, range, props }: { editor: Editor; range: Range; props: EscolhaDoArroba }) => {
            const { item, localizador, depois } = props;
            const alvo = citacaoAntes(editor, range.from);
            if (!alvo) return;
            if (item.tipo === "obra") {
              // Uma obra só da biblioteca entra no trabalho (ligada a ela) antes de ir para a citação (W13).
              const obra = item.daBiblioteca ? (controle.trazerDaBiblioteca?.(item.daBiblioteca) ?? item.referencia) : item.referencia;
              const nova = acrescentarObra(alvo.citacao, obra.id, localizador, depois);
              if (!nova.ok) return;
              // Uma mudança só: tira o que foi digitado depois do ";" (e o ";") e acrescenta a obra. Ctrl+Z desfaz as duas coisas.
              const tr = editor.state.tr.delete(range.from, range.to).setNodeMarkup(alvo.pos, undefined, { dados: nova.citacao });
              editor.view.dispatch(abrirACitacao(tr.setSelection(Selection.near(tr.doc.resolve(alvo.pos + 1), 1)).scrollIntoView(), alvo.pos));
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
