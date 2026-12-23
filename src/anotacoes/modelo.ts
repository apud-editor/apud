// As anotações da pessoa (etapa 15, R15b): uma página por obra da Biblioteca e uma por trabalho, feitas de blocos, e as
// etiquetas das obras. Aqui ficam as formas; o arquivo está em arquivo.ts, o que muda nelas em mudancas.ts, e a loja que as
// guarda na memória e as grava, em guardada.ts. O guia é documentos/consulta/anotacoes.md.

import type { Localizador } from "../documento/referencias";

// ---- o texto ---------------------------------------------------------------------------------------------------------

export const MARCAS = ["negrito", "italico", "sublinhado", "riscado"] as const;
export type MarcaDaAnotacao = (typeof MARCAS)[number];
export const CORES_DO_MARCA_TEXTO = ["mel", "verde", "rosa"] as const;
export type CorDoMarcaTexto = (typeof CORES_DO_MARCA_TEXTO)[number];

export interface TrechoDaAnotacao {
  texto: string;
  marcas?: MarcaDaAnotacao[];
  marcaTexto?: CorDoMarcaTexto;
}
export type TextoDaAnotacao = TrechoDaAnotacao[];

// ---- as obras --------------------------------------------------------------------------------------------------------

/** Como a obra se chamava, para a página e a citação continuarem com nome se ela sumir. */
export interface NomeDaObra {
  autores: string;
  ano: string;
  titulo: string;
}

/** Uma obra da Biblioteca: o código dela e como se chamava. */
export interface ObraDaAnotacao {
  codigo: string;
  nome: NomeDaObra;
}

// ---- os blocos -------------------------------------------------------------------------------------------------------

export const TIPOS_DE_TEXTO = ["texto", "titulo", "subtitulo", "item", "item-numerado"] as const;
export type TipoDeTexto = (typeof TIPOS_DE_TEXTO)[number];

/** O trecho de uma obra, com o comentário da pessoa. */
export interface CitacaoAnotada {
  tipo: "citacao";
  trecho: TextoDaAnotacao;
  localizador?: Localizador;
  comentario?: TextoDaAnotacao;
  /**
   * A obra original, só quando o trecho que se leu ali é de outra (um relatório que transcreve uma resolução): o autor e o ano
   * em texto e, se ela estiver na Biblioteca, o código dela. São os dois dados da citação `apud` (documento/referencias.ts).
   */
  original?: string;
  referenciaOriginal?: string;
}

/** O que se escreve num bloco. É também a cópia que a página de um trabalho leva da anotação de uma obra. */
export type ConteudoDoBloco = { tipo: TipoDeTexto; texto: TextoDaAnotacao } | { tipo: "tarefa"; feita: boolean; texto: TextoDaAnotacao } | CitacaoAnotada;

/** Um bloco da própria página. */
export type BlocoProprio = ConteudoDoBloco & {
  codigo: string;
  /** Na página de um trabalho: a obra de onde a citação veio, se a pessoa disse. */
  obra?: ObraDaAnotacao;
  /**
   * Era a anotação de uma obra (o código dela) e foi apagada lá: agora é só desta página. Se o mesmo bloco voltar à página da
   * obra (um "Desfazer", ou recortar e colar), os dois se ligam de novo, enquanto disserem o mesmo.
   */
  soltaDe?: string;
};

export interface Divisoria {
  codigo: string;
  tipo: "divisoria";
}

/**
 * Na página de um trabalho: a anotação `anotacao`, que mora na página da obra. A página da obra manda; a `copia` diz o mesmo e
 * serve para quando ela falta.
 */
export interface AnotacaoQueAparece {
  codigo: string;
  tipo: "aparece";
  anotacao: string;
  obra: ObraDaAnotacao;
  copia: ConteudoDoBloco;
}

export type BlocoDaAnotacao = BlocoProprio | Divisoria | AnotacaoQueAparece;

// ---- a página --------------------------------------------------------------------------------------------------------

/** De quem é a página. A ligação fica guardada mesmo quando a obra ou o trabalho some: se ele voltar, ela volta. */
export type DonoDaPagina =
  | { tipo: "obra"; obra: ObraDaAnotacao }
  | { tipo: "trabalho"; criadoEm: string; arquivo: string; nome: string }
  /** Para quem anota antes de cadastrar a obra. */
  | { tipo: "ninguem"; titulo: string };

export interface PaginaDeAnotacoes {
  /** O nome do arquivo, sem a extensão. Não se repete. */
  codigo: string;
  dono: DonoDaPagina;
  criadaEm: string;
  mudadaEm: string;
  blocos: BlocoDaAnotacao[];
}

/** As páginas que estão à vista, pelo código. */
export type Anotacoes = ReadonlyMap<string, PaginaDeAnotacoes>;

// ---- as etiquetas ----------------------------------------------------------------------------------------------------

export interface Etiqueta {
  codigo: string;
  nome: string;
}

/** As etiquetas são da obra, e não da página: uma obra sem anotações também pode ter. */
export interface Etiquetas {
  lista: Etiqueta[];
  /** Os códigos das etiquetas de cada obra, pelo código dela na Biblioteca. */
  obras: Record<string, string[]>;
}

export const SEM_ETIQUETAS: Etiquetas = { lista: [], obras: {} };

// ---- os códigos ------------------------------------------------------------------------------------------------------

/** Um código novo: a letra diz de quê ("p" página, "a" bloco, "e" etiqueta), e 16 letras minúsculas ou números o fazem único. */
export function novoCodigo(letra: "p" | "a" | "e", sorteio: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return letra + Array.from(sorteio(16), (b) => (b % 36).toString(36)).join("");
}
