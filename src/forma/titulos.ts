// A forma resolvida dos títulos (etapa 6a-1): o destaque, as maiúsculas, a
// posição e o tamanho de cada nível (com o "só este" de um título), os
// espaços antes e depois, os níveis que continuam na mesma linha do texto
// (APA, 4 e 5) e o título sem número (RESUMO, SUMÁRIO, REFERÊNCIAS).
//
// O número, a página nova e as maiúsculas de cada título do texto, na ordem,
// são a mesma conta do editor (modelos/titulos.ts, formaDosTitulos).

import type { Excecoes, NivelDeTitulo, TamanhoDoEspaco } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { numeraSozinho, semNumeroEmMaiusculas, vaiEmMaiusculas } from "../modelos/titulos";
import { Leitor, LeitorDoBloco } from "./leitor";
import type { Destaque, Medida } from "./medidas";

export const NIVEIS: readonly NivelDeTitulo[] = [1, 2, 3, 4, 5];

/** A forma de um nível de título (ou de um título com "só este"). */
export interface FormaDoNivel {
  /** Negrito, itálico e sublinhado (as maiúsculas do destaque valem só com `maiusculas`). */
  destaque: Destaque;
  /** Se as letras vão em maiúsculas: o destaque pede e o Apud pode mexer nelas ("maiúsculas sozinho"). */
  maiusculas: boolean;
  /** "à esquerda", "centralizado" ou "com recuo" (o recuo de parágrafo do Texto). */
  posicao: string;
  tamanho: Medida;
  /** A letra (R27o-3): a do Texto, se o modelo não diz outra. */
  fonte: string;
  /** Se o Apud numera o título (senão, vale o número que a pessoa escreveu). */
  numeraSozinho: boolean;
  /** Se o texto continua na mesma linha do título (APA, níveis 4 e 5). */
  naMesmaLinha: boolean;
}

/** A forma dos títulos. */
export interface FormaDosTitulos {
  /** O tamanho dos Títulos (o do Texto, se o modelo não diz outro). */
  tamanho: Medida;
  espacoAntes: TamanhoDoEspaco;
  espacoDepois: TamanhoDoEspaco;
  /** O que fecha um título na mesma linha ("." na APA; "" quando nada). */
  finalNaMesmaLinha: string;
  /** Cada nível nas regras gerais (índice 0 é o nível 1). */
  niveis: FormaDoNivel[];
  /** Um nível com as exceções "só este" de um título. */
  doNivel(nivel: NivelDeTitulo, excecoes?: Excecoes): FormaDoNivel;
  /** O título sem número: o destaque e a letra dele, se os rótulos do Apud vão em maiúsculas (como `maiusculas` de um nível) e se é centralizado. */
  semNumero: { destaque: Destaque; maiusculas: boolean; centralizado: boolean; fonte: string };
}

function formaDoNivel(modelo: ModeloResolvido, nivel: NivelDeTitulo, excecoes?: Excecoes): FormaDoNivel {
  const el = `titulos.nivel${nivel}`;
  const r = new LeitorDoBloco(modelo, el, excecoes);
  return {
    destaque: r.destaque(el, "destaque"),
    maiusculas: vaiEmMaiusculas(modelo, nivel, excecoes),
    posicao: r.texto(el, "posição"),
    tamanho: r.medida(el, "tamanho"),
    fonte: r.texto(el, "fonte"),
    numeraSozinho: numeraSozinho(modelo, nivel, excecoes),
    naMesmaLinha: r.texto(el, "texto depois") === "na mesma linha",
  };
}

/** A forma dos títulos, lida do modelo. */
export function formaDosTitulos(modelo: ModeloResolvido): FormaDosTitulos {
  const r = new Leitor(modelo);
  return {
    tamanho: r.medida("titulos", "tamanho"),
    espacoAntes: r.espaco("titulos", "espaço antes"),
    espacoDepois: r.espaco("titulos", "espaço depois"),
    finalNaMesmaLinha: r.texto("titulos", "final na mesma linha") === "ponto" ? "." : "",
    niveis: NIVEIS.map((n) => formaDoNivel(modelo, n)),
    doNivel: (nivel, excecoes) => formaDoNivel(modelo, nivel, excecoes),
    semNumero: { destaque: r.destaque("titulos.semNumero", "destaque"), maiusculas: semNumeroEmMaiusculas(modelo), centralizado: r.texto("titulos.semNumero", "alinhamento") === "centralizado", fonte: r.texto("titulos.semNumero", "fonte") },
  };
}
