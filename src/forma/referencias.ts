// A forma resolvida da lista de referências (etapa 6a-1): o título (e o das
// obras consultadas, 5d-1b), a entrelinha da própria lista (4a-2), o espaço
// entre as referências, o alinhamento, a fonte e o tamanho (5c) e o recuo das
// linhas seguintes (4a-3; até a 6a-1, em conversor/fluidez.ts). A mesma forma
// vale para o bloco "Referência da obra" (5f-3).

import type { TamanhoDoEspaco } from "../documento/modelo";
import { valorEfetivo } from "../modelos/herdar";
import { palavraNoIdioma } from "../modelos/idiomas";
import type { ModeloResolvido } from "../modelos/tipos";
import { ehComoNoEstilo, RECUO_DO_ESTILO_EM_CM } from "../modelos/valores";
import { Leitor } from "./leitor";
import type { Medida } from "./medidas";

/** A forma da lista de referências. */
export interface FormaDasReferencias {
  /** O título da lista, no idioma do trabalho. */
  titulo: string;
  /** O título da lista das obras consultadas (5d-1b), no idioma do trabalho. */
  tituloDasConsultadas: string;
  /** A entrelinha da própria lista (1 = simples). */
  entrelinha: number;
  espacoEntre: TamanhoDoEspaco;
  /** Pelo nome do modelo ("justificado", "à esquerda", "centralizado", "à direita"). */
  alinhamento: string;
  fonte: string;
  tamanho: Medida;
  /** O recuo das linhas seguintes, em cm; com "como no estilo", pelo que o estilo CSL pede. */
  recuoEmCm(recuoDoEstilo: boolean): number;
}

/**
 * O recuo das linhas seguintes da lista de referências, em cm, para o PDF e
 * para o Word (4a-3). "como no estilo" (o estilo importado de uma revista)
 * segue o estilo CSL: 1,27 cm quando ele pede o recuo (hanging-indent), nenhum
 * quando não pede (escolha do Francisco, 01/12/2026). O que o estilo pede vem
 * da lista pronta (`ListaPronta.recuoDoEstilo`, citacoes/lista.ts).
 */
export function recuoDaListaEmCm(modelo: ModeloResolvido, recuoDoEstilo: boolean): number {
  const v = valorEfetivo(modelo, "referencias", "recuo das linhas seguintes")?.valor;
  if (!v) throw new Error(`o modelo ${modelo.identificacao.nome} não dá valor ao recuo das linhas seguintes da lista de referências`);
  if (ehComoNoEstilo(v)) return recuoDoEstilo ? RECUO_DO_ESTILO_EM_CM : 0;
  if (v.tipo !== "medida" || v.unidade !== "cm") throw new Error("o recuo das linhas seguintes da lista de referências precisa ser em cm ou “como no estilo”");
  return v.numero;
}

/** A forma da lista de referências do modelo. */
export function formaDasReferencias(modelo: ModeloResolvido): FormaDasReferencias {
  const r = new Leitor(modelo);
  return {
    titulo: r.texto("referencias", "título"),
    tituloDasConsultadas: r.texto("referencias", "título das obras consultadas") || palavraNoIdioma(modelo, "Obras consultadas"),
    entrelinha: r.numero("referencias", "entrelinha"),
    espacoEntre: r.espaco("referencias", "espaço entre as referências"),
    alinhamento: r.texto("referencias", "alinhamento"),
    fonte: r.texto("referencias", "fonte"),
    tamanho: r.medida("referencias", "tamanho"),
    recuoEmCm: (recuoDoEstilo) => recuoDaListaEmCm(modelo, recuoDoEstilo),
  };
}
