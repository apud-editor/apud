// A forma resolvida (etapa 6a-1, decisão 33): o modelo do trabalho já lido,
// em medidas (cm, pt) e escolhas, sem nada de um formato de saída. O conversor
// do Typst (o PDF) e o do Word leem daqui, e uma regra nova vale para os dois
// de uma vez.
//
// As palavras do modelo já vêm no idioma do trabalho (3n-3a): a forma é lida
// do modelo traduzido (modeloNoIdioma). Cada grupo de regras é lido na
// primeira vez em que é pedido e guardado: quem converte lê só o que usa, e um
// valor que o trabalho não usa nunca é procurado.
//
// Um grupo por arquivo: pagina.ts, texto.ts, titulos.ts (e, nas próximas
// partes da 6a-1, as citações, as notas, as listas, as ilustrações, as
// referências, o que vem depois do texto e a Abertura).

import { modeloNoIdioma } from "../modelos/idiomas";
import type { ModeloResolvido } from "../modelos/tipos";
import { formaDaPagina, type FormaDaPagina } from "./pagina";
import { formaDoTexto, type FormaDoTexto } from "./texto";
import { formaDosTitulos, type FormaDosTitulos } from "./titulos";

export interface FormaResolvida {
  /** O modelo no idioma do trabalho (para o que ainda se lê fora da forma resolvida). */
  readonly modelo: ModeloResolvido;
  readonly pagina: FormaDaPagina;
  readonly texto: FormaDoTexto;
  readonly titulos: FormaDosTitulos;
}

/** Um grupo lido na primeira vez em que é pedido. */
function preguicoso<T extends object>(alvo: T, nome: keyof T & string, ler: () => unknown) {
  Object.defineProperty(alvo, nome, {
    enumerable: true,
    configurable: true,
    get() {
      const valor = ler();
      Object.defineProperty(alvo, nome, { value: valor, enumerable: true });
      return valor;
    },
  });
}

/** A forma resolvida do modelo do trabalho, no idioma dele (o código do idioma, como em `DadosDoTrabalho.idioma`). */
export function formaResolvida(modeloDoTrabalho: ModeloResolvido, idioma?: string): FormaResolvida {
  const modelo = modeloNoIdioma(modeloDoTrabalho, idioma);
  const forma = { modelo } as FormaResolvida;
  preguicoso(forma, "pagina", () => formaDaPagina(modelo));
  preguicoso(forma, "texto", () => formaDoTexto(modelo));
  preguicoso(forma, "titulos", () => formaDosTitulos(modelo));
  return forma;
}

export type { AvisoDoConversor } from "./blocos";
export type { Destaque, Medida, TamanhoDoEspaco } from "./medidas";
export { emCm, emPontos, LINHA_SIMPLES, mesmaMedida } from "./medidas";
