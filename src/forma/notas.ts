// A forma resolvida das notas (etapa 6a-1): o tamanho, a entrelinha, o
// filete e as linhas seguintes das notas de rodapé, com o "só esta" de uma
// nota (etapa 3d); o lugar das notas (no pé da página, no fim do capítulo ou
// do trabalho), a numeração, o título das notas de fim e as expressões
// latinas (14d-2, ideia 23).

import type { Excecoes } from "../documento/modelo";
import { notasPeloApud } from "../citacoes/notas";
import { EXPRESSOES_LATINAS, FORMAS_DAS_NOTAS_SEGUINTES } from "../modelos/citacoes";
import { LUGARES_DAS_NOTAS, NUMERACOES_DAS_NOTAS } from "../modelos/elementos";
import { ELEMENTO_DA_NOTA } from "../modelos/excecoes";
import { palavraNoIdioma } from "../modelos/idiomas";
import { numeracaoPorCapitulo, perfilDeCitacoes } from "../modelos/ponte";
import type { ModeloResolvido } from "../modelos/tipos";
import { Leitor, LeitorDoBloco } from "./leitor";
import type { Medida } from "./medidas";

/** O tamanho da letra e a entrelinha de uma nota (as que o "só esta" muda). */
export interface FormaDaNota {
  tamanho: Medida;
  /** 1 = simples. */
  entrelinha: number;
}

/** A forma das notas. */
export interface FormaDasNotas extends FormaDaNota {
  /** O comprimento do filete em cima das notas de rodapé. */
  filete: Medida;
  /** As linhas seguintes sob a primeira letra da nota (ABNT: o número numa coluna própria); senão, a nota corre (APA). */
  sobAPrimeiraLetra: boolean;
  /**
   * A numeração: contínua, por capítulo ou a cada página. Nas notas de fim,
   * "a cada página" vale como contínua (a página não tem nota); no fim do
   * trabalho, "a cada capítulo" também, para o número não se repetir.
   */
  numeracao: "continua" | "capitulo" | "pagina";
  /** No pé da página, no fim de cada capítulo ou no fim do trabalho. */
  lugar: "pe" | "capitulo" | "trabalho";
  /** O título das notas de fim, no idioma do trabalho. */
  titulo: string;
  /** As expressões latinas no sistema de notas do Apud. */
  latinas: boolean;
  /** As notas levam uma marca com o número do motor: para as latinas e o "ref." que conta as notas (a numeração não contínua). */
  etiquetas: boolean;
  /** A nota seguinte de uma obra traz o número da primeira nota dela ("ref. 2"), no pé da página. */
  ref: boolean;
  /** A forma de uma nota com as exceções "só esta". */
  daNota(excecoes: Excecoes): FormaDaNota;
}

/** A forma das notas do modelo. */
export function formaDasNotas(modelo: ModeloResolvido): FormaDasNotas {
  const r = new Leitor(modelo);
  const n = r.texto("nota", "numeração das notas");
  const lugarDoModelo = r.texto("nota", "lugar das notas");
  const lugar = lugarDoModelo === LUGARES_DAS_NOTAS.capitulo ? "capitulo" : lugarDoModelo === LUGARES_DAS_NOTAS.trabalho ? "trabalho" : "pe";
  const numeracao = numeracaoPorCapitulo(modelo) ? "capitulo" : n === NUMERACOES_DAS_NOTAS.pagina && lugar === "pe" ? "pagina" : "continua";
  const emNotas = notasPeloApud(perfilDeCitacoes(modelo));
  const latinas = emNotas && r.citacao("expressões latinas") === EXPRESSOES_LATINAS.emNotas;
  const ref = emNotas && lugar === "pe" && r.citacao("notas, forma das seguintes") === FORMAS_DAS_NOTAS_SEGUINTES.ref;
  return {
    tamanho: r.medida("nota", "tamanho"),
    entrelinha: r.numero("nota", "entrelinha"),
    filete: r.medida("nota", "filete"),
    sobAPrimeiraLetra: r.texto("nota", "linhas seguintes") === "alinhadas sob a primeira letra",
    numeracao,
    lugar,
    titulo: r.texto("nota", "título das notas de fim") || palavraNoIdioma(modelo, "Notas"),
    latinas,
    etiquetas: latinas || (ref && numeracao !== "continua"),
    ref,
    daNota(excecoes) {
      const ln = new LeitorDoBloco(modelo, ELEMENTO_DA_NOTA, excecoes);
      return { tamanho: ln.medida(ELEMENTO_DA_NOTA, "tamanho"), entrelinha: ln.numero(ELEMENTO_DA_NOTA, "entrelinha") };
    },
  };
}
