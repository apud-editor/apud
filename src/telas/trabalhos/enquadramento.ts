// O enquadramento da miniatura em Trabalhos (R19b): a foto é a folha inteira; o cartão a aproxima um pouco e a centraliza pelo
// texto, com o mesmo branco dos dois lados, sem cortar nenhuma linha. A conta segue as margens do trabalho. Numa capa (R21),
// a foto sobe até sobrar em cima o mesmo branco dos lados, para o nome da faculdade e o título aparecerem juntos.

import type { ResumoDoTrabalho } from "../../arquivos/lista-dos-trabalhos";
import { paginaImpressa } from "../../forma/pagina";
import { aplicarAjustes } from "../../modelos/ajustes";

/** O branco de cada lado do texto, como parte da largura da foto (na maquete da ABNT: cerca de 7%). */
const BRANCO = 0.07;
/** Quanto a folha sobe, no máximo, como parte da largura da foto. */
const SOBE = 0.04;

export interface Enquadramento {
  /** A largura da folha, em % da largura da foto. */
  largura: number;
  /** A margem da esquerda (negativa: a folha passa da beirada), em % da largura da foto. */
  esquerda: number;
  /** A margem de cima (negativa: sobe), em % da largura da foto. */
  cima: number;
}

/** A folha inteira, sem aproximar (margens estreitas). */
const INTEIRA: Enquadramento = { largura: 100, esquerda: 0, cima: 0 };

/** As margens e o papel em cm. */
export interface Medidas {
  papel: number;
  esquerda: number;
  direita: number;
  superior: number;
  /** A primeira folha é uma capa montada pelo programa. */
  capa?: boolean;
}

export function enquadrar({ papel, esquerda, direita, superior, capa }: Medidas): Enquadramento {
  const texto = (papel - esquerda - direita) / papel;
  if (!(texto > 0)) return INTEIRA;
  const largura = (1 - 2 * BRANCO) / texto;
  if (largura <= 1) return INTEIRA;
  const porCm = largura / papel;
  const sobe = Math.min(capa ? Infinity : SOBE, Math.max(0, superior * porCm - BRANCO));
  return { largura: arredondar(largura * 100), esquerda: arredondar((BRANCO - esquerda * porCm) * 100), cima: arredondar(-sobe * 100) };
}

const arredondar = (n: number) => Math.round(n * 100) / 100 || 0;

type DoModelo = Pick<ResumoDoTrabalho, "modelo" | "ajustes" | "capa">;
const lidos = new WeakMap<DoModelo, Enquadramento>();

/** O enquadramento do trabalho, pelas margens que ele usa. Sem conseguir ler, a folha inteira. */
export function enquadramentoDoTrabalho(t: DoModelo): Enquadramento {
  let e = lidos.get(t);
  if (e) return e;
  try {
    const ajustes = t.ajustes[t.modelo.identificacao.nome] ?? {};
    const modelo = Object.keys(ajustes).length ? (aplicarAjustes(t.modelo, ajustes).modelo ?? t.modelo) : t.modelo;
    const p = paginaImpressa(modelo);
    e = enquadrar({ papel: p.tamanho.largura, esquerda: p.margens.esquerda, direita: p.margens.direita, superior: p.margens.superior, capa: t.capa });
  } catch {
    e = INTEIRA;
  }
  lidos.set(t, e);
  return e;
}
