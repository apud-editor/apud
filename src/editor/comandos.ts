// O que a tela do trabalho pode pedir ao editor (os menus do cabeçalho usam isto).
// O editor preenche este "controle remoto" quando fica pronto.

import type { ItemDeInserir, OpcaoDeInserir } from "./lista-de-inserir";
import type { OpcoesDoBloco } from "./opcoes-do-bloco";

/** O que a lista de inserir pede ao editor (R6b: a mesma para a "/", o "Inserir ▾" e o menu Inserir). */
export type PedidoDeInsercao = OpcaoDeInserir;

export interface ComandosDoEditor {
  desfazer: () => void;
  refazer: () => void;
  /** Cola o que está na área de transferência (16a): com a estrutura ou só o texto. */
  colar: (soTexto: boolean) => void;
  /** Abre o Localizar: a barrinha (Ctrl+F) ou o cartão com o Substituir (Ctrl+H), R6d. */
  localizar: (modo: "barra" | "cartao") => void;
  inserir: (o: PedidoDeInsercao) => void;
  /** "Citar" na gaveta Referências (R6i): a citação das obras entra onde está o cursor; com várias, uma citação só. */
  citarObras: (ids: string[]) => void;
  /** O que, entre os itens únicos da lista de inserir, já existe no trabalho (para mostrar "ir até"). */
  jaExistem: () => ReadonlySet<NonNullable<ItemDeInserir["unico"]>>;
  /** Sem referências cadastráveis a tela não tem "Citar @". */
  podeCitar: boolean;
  /** Leva o cursor ao bloco número `indice` do texto e o põe no meio da tela. */
  irParaBloco: (indice: number) => void;
  /** Devolve o cursor ao texto, onde estava (fechar uma janela: o Esc das Configurações, 17d-1). */
  devolverOCursor: () => void;
  /** O bloco do cursor para as opções avançadas (R6k): o alvo e a amostra da página. Null quando o bloco não tem opções. */
  opcoesDoCursor: () => OpcoesDoBloco | null;
  /** Troca o código das obras no texto (R6j: a juntada que esperava o destravar), sem entrar no Ctrl+Z. */
  trocarObras: (trocas: Record<string, string>) => void;
}

/** O que a tela do trabalho devolve quando uma citação colada leva obras (R6j, M-17). */
export interface ObrasDoColar {
  /** O código de cada obra levada que mudou neste trabalho. */
  trocas: Record<string, string>;
  /** O aviso do que entrou; sem ele, nada entrou. */
  aviso?: string | null;
  /** Tira as obras que entraram (o "Desfazer" do aviso; o editor desfaz o colar antes). */
  desfazer?: () => void;
}
