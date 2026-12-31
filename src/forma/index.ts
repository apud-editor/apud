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
// Um grupo por arquivo: pagina.ts, texto.ts, titulos.ts, citacoes.ts,
// notas.ts, listas.ts, ilustracoes.ts (com tabelas.ts), referencias.ts,
// depois.ts e folhas.ts (a Abertura; o que sai nela e o texto das peças ficam
// em abertura.ts, pecas.ts e afiliacoes.ts). O "só este" de um bloco é uma
// função do grupo (doNivel, daCitacao, daNota, daLista, doBloco, daPeca).

import type { Excecoes } from "../documento/modelo";
import { modeloNoIdioma } from "../modelos/idiomas";
import type { ModeloResolvido } from "../modelos/tipos";
import { enfaseDepoisDoDestaque, formaDaCitacaoLonga, type FormaDaCitacaoLonga } from "./citacoes";
import { formaDoDepois, type FormaDoDepois } from "./depois";
import { formaDaAbertura, type FormaDaAbertura } from "./folhas";
import { formaDasIlustracoes, type FormaDasIlustracoes } from "./ilustracoes";
import { formaDaLista, type FormaDaLista } from "./listas";
import { formaDasNotas, type FormaDasNotas } from "./notas";
import { formaDaPagina, type FormaDaPagina } from "./pagina";
import { preguicoso } from "./preguicoso";
import { formaDasReferencias, type FormaDasReferencias } from "./referencias";
import { formaDoTexto, type FormaDoTexto } from "./texto";
import { formaDosTitulos, type FormaDosTitulos } from "./titulos";

/** A citação longa e o destaque seu. */
export interface FormaDasCitacoes {
  /** A citação longa nas regras gerais. */
  longa: FormaDaCitacaoLonga;
  /** A citação longa com as exceções "só esta" de uma citação. */
  daCitacao(excecoes: Excecoes): FormaDaCitacaoLonga;
  /** A expressão do destaque seu depois do trecho destacado (APA: "[ênfase adicionada]"); `undefined` quando vai em outro lugar. */
  enfase: string | undefined;
}

/** As listas nas regras gerais e, com as exceções "só esta", a de uma lista. */
export interface FormaDasListas extends FormaDaLista {
  daLista(excecoes: Excecoes): FormaDaLista;
}

export interface FormaResolvida {
  /** O modelo no idioma do trabalho (para o que ainda se lê fora da forma resolvida). */
  readonly modelo: ModeloResolvido;
  readonly pagina: FormaDaPagina;
  readonly texto: FormaDoTexto;
  readonly titulos: FormaDosTitulos;
  readonly citacoes: FormaDasCitacoes;
  readonly notas: FormaDasNotas;
  readonly listas: FormaDasListas;
  readonly ilustracoes: FormaDasIlustracoes;
  readonly referencias: FormaDasReferencias;
  readonly depois: FormaDoDepois;
  readonly abertura: FormaDaAbertura;
}

/** A forma resolvida do modelo do trabalho, no idioma dele (o código do idioma, como em `DadosDoTrabalho.idioma`). */
export function formaResolvida(modeloDoTrabalho: ModeloResolvido, idioma?: string): FormaResolvida {
  const modelo = modeloNoIdioma(modeloDoTrabalho, idioma);
  const forma = { modelo } as FormaResolvida;
  preguicoso(forma, "pagina", () => formaDaPagina(modelo));
  preguicoso(forma, "texto", () => formaDoTexto(modelo));
  preguicoso(forma, "titulos", () => formaDosTitulos(modelo));
  preguicoso(forma, "citacoes", () => ({
    longa: formaDaCitacaoLonga(modelo),
    daCitacao: (excecoes: Excecoes) => formaDaCitacaoLonga(modelo, excecoes),
    enfase: enfaseDepoisDoDestaque(modelo),
  }));
  preguicoso(forma, "notas", () => formaDasNotas(modelo));
  preguicoso(forma, "listas", () => ({ ...formaDaLista(modelo), daLista: (excecoes: Excecoes) => formaDaLista(modelo, excecoes) }));
  preguicoso(forma, "ilustracoes", () => formaDasIlustracoes(modelo));
  preguicoso(forma, "referencias", () => formaDasReferencias(modelo));
  preguicoso(forma, "depois", () => formaDoDepois(modelo));
  preguicoso(forma, "abertura", () => formaDaAbertura(modelo));
  return forma;
}

export type { AvisoDoConversor } from "./blocos";
export type { Destaque, Medida, TamanhoDoEspaco } from "./medidas";
export { emCm, emPontos, LINHA_SIMPLES, mesmaMedida, PONTOS_POR_CM, SEM_RECUO } from "./medidas";
