// A forma resolvida das citações (etapa 6a-1): a citação longa (ABNT) ou em
// bloco (APA), com o "só esta" de uma citação; a expressão do destaque seu
// (APA: "[ênfase adicionada]"); e os parágrafos da citação longa como vão
// para o Word (etapa 3m-1; até a 6a-1, em conversor/fluidez.ts).

import { ehTexto, type CitacaoLonga, type Excecoes, type TamanhoDoEspaco, type Trecho } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { Leitor, LeitorDoBloco } from "./leitor";
import { emCm, type Medida } from "./medidas";

/** A forma da citação longa. */
export interface FormaDaCitacaoLonga {
  /** O recuo à esquerda do bloco. */
  recuo: Medida;
  tamanho: Medida;
  /** A entrelinha dentro da citação (1 = simples). */
  entrelinha: number;
  espacoAntes: TamanhoDoEspaco;
  espacoDepois: TamanhoDoEspaco;
  /** O ponto final do último parágrafo: antes ou depois da chamada; `undefined`, como a pessoa escreveu. */
  ponto: "antes" | "depois" | undefined;
  /** Etapa 3m-1: o recuo da primeira linha do segundo parágrafo em diante (zero: nenhum). */
  recuoDosSeguintes: Medida;
  /**
   * O alinhamento, só quando é da citação ("só esta" com alinhamento, ou a
   * Citação longa mudada para todas, etapa 3d); senão, segue o do texto.
   * Pelo nome do modelo ("justificado", "à esquerda", "centralizado", "à direita").
   */
  alinhamento?: string;
}

/** A forma da citação longa nas regras gerais ou, com as exceções de uma citação, a dela. */
export function formaDaCitacaoLonga(modelo: ModeloResolvido, excecoes?: Excecoes): FormaDaCitacaoLonga {
  const r = excecoes ? new LeitorDoBloco(modelo, "citacaoLonga", excecoes) : new Leitor(modelo);
  const ponto = r.texto("citacaoLonga", "ponto final");
  const proprio = r.texto("citacaoLonga", "alinhamento");
  const alinhamento = (excecoes && Object.keys(excecoes).includes("alinhamento")) || proprio !== r.texto("texto", "alinhamento") ? proprio : undefined;
  return {
    recuo: r.medida("citacaoLonga", "recuo à esquerda"),
    tamanho: r.medida("citacaoLonga", "tamanho"),
    entrelinha: r.numero("citacaoLonga", "entrelinha"),
    espacoAntes: r.espaco("citacaoLonga", "espaço antes"),
    espacoDepois: r.espaco("citacaoLonga", "espaço depois"),
    ponto: ponto === "antes da chamada" ? "antes" : ponto === "depois da chamada" ? "depois" : undefined,
    recuoDosSeguintes: r.medida("citacaoLonga", "recuo dos parágrafos seguintes"),
    ...(alinhamento ? { alinhamento } : {}),
  };
}

/** Na APA, o destaque seu vai dentro da citação, depois do trecho em itálico: a expressão, já entre colchetes ("[ênfase adicionada]"). */
export function enfaseDepoisDoDestaque(modelo: ModeloResolvido): string | undefined {
  const r = new Leitor(modelo);
  if (r.citacao("citação, destaque seu, onde") !== "entre colchetes, depois do trecho destacado") return undefined;
  return `[${r.citacao("citação, destaque seu")}]`;
}

/** Um parágrafo da citação longa como vai para o Word: o texto e o recuo da primeira linha, em cm. */
export interface ParagrafoDaCitacaoNoWord {
  trechos: Trecho[];
  /** O recuo da primeira linha, em cm, além do recuo à esquerda da citação (0 no primeiro). */
  primeiraLinha: number;
}

const temTexto = (p: Trecho[]) => p.some((t) => !ehTexto(t) || t.texto.trim() !== "");

/**
 * Os parágrafos da citação longa no Word: cada um vira um parágrafo do Word
 * com o mesmo estilo da citação; o primeiro sem recuo e os seguintes com o
 * "recuo dos parágrafos seguintes" (APA: 1,27 cm). Os vazios não saem, como no PDF.
 */
export function paragrafosDaCitacaoNoWord(b: CitacaoLonga, modelo: ModeloResolvido): ParagrafoDaCitacaoNoWord[] {
  const recuo = new LeitorDoBloco(modelo, "citacaoLonga", b.excecoes).medida("citacaoLonga", "recuo dos parágrafos seguintes");
  if (recuo.unidade !== "cm" && recuo.numero !== 0) throw new Error("o recuo dos parágrafos seguintes da citação longa precisa ser em cm");
  return b.paragrafos.filter(temTexto).map((trechos, i) => ({ trechos, primeiraLinha: i === 0 ? 0 : emCm(recuo) }));
}
