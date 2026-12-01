// Tipos de valor que só os modelos usam. Os tipos comuns (medida, opção,
// texto, lista, destaque...) são os mesmos dos perfis da versão 1
// (perfis/valores.ts), para cada valor ser lido e conferido do mesmo jeito.

import { textoDoTamanho, type TamanhoDoEspaco } from "../documento/modelo";
import type { Valor } from "../perfis/tipos";
import { listarComE, normalizar, semAcentos } from "../perfis/texto";
import { lerNumero, lista, medida, quantidade, type Leitura, type TipoValor } from "../perfis/valores";

const igual = (a: string, b: string) => semAcentos(normalizar(a)) === semAcentos(normalizar(b));

/** Aceita o primeiro tipo que conseguir ler o texto; o erro é o do primeiro. */
export function ou(descricao: string, ...tipos: TipoValor[]): TipoValor {
  return {
    descricao,
    permiteEscolha: tipos.every((t) => t.permiteEscolha),
    ler(texto, regra): Leitura {
      let primeiroErro: Leitura | undefined;
      for (const t of tipos) {
        const lido = t.ler(texto, regra);
        if (lido.ok) return lido;
        primeiroErro ??= lido;
      }
      return { ok: false, erro: `“${regra}” precisa ser ${descricao}.` };
    },
  };
}

/** Palavras que valem por um valor fixo: "nenhuma" vale 0 linha. */
function palavra(escritas: string[], leitura: Extract<Leitura, { ok: true }>): TipoValor {
  return {
    descricao: listarComE(escritas),
    permiteEscolha: true,
    ler(texto, regra) {
      return escritas.some((e) => igual(e, texto)) ? leitura : { ok: false, erro: `“${regra}” precisa ser ${listarComE(escritas)}.` };
    },
  };
}

/**
 * Meia linha e as linhas com meia ("0,5 linha", "1,5 linha", "2,5 linhas"),
 * com ou sem "em branco". As linhas inteiras ficam com `quantidade`, como antes.
 */
function meiasLinhas(maximo: number): TipoValor {
  return {
    descricao: "um número de linhas com meia, como “1,5 linha”, ou “meia linha”",
    permiteEscolha: true,
    ler(texto, regra) {
      const t = normalizar(texto).replace(/\s+em branco$/, "");
      const numero = t === "meia linha" ? 0.5 : (() => {
        const m = t.match(/^(\S+)\s+linhas?$/);
        return m ? lerNumero(m[1]) : undefined;
      })();
      if (numero === undefined || !Number.isInteger(numero * 2) || numero > maximo) {
        return { ok: false, erro: `“${regra}” precisa ser um número de linhas de meia em meia, até ${maximo}.` };
      }
      const tamanho: TamanhoDoEspaco = { linhas: numero };
      return { ok: true, valor: { tipo: "quantidade", numero, unidade: "linhas" }, texto: textoDoTamanho(tamanho) };
    },
  };
}

/** O maior espaço em pontos que um modelo aceita (uma polegada, como no Word). */
export const MAIOR_ESPACO_EM_PONTOS = 72;

/**
 * Um espaço do modelo (antes, depois, entre as referências, para a
 * assinatura): "1 linha", "2 linhas", "1 linha em branco", "nenhuma" (0) e,
 * desde a 4a-1 (decisão 18), "meia linha", "1,5 linha" e pontos, como o Word:
 * "6 pt". As linhas viram uma quantidade em "linhas"; os pontos, uma medida
 * em pt. Quem lê o valor usa tamanhoDoValor.
 */
export function espacoEmBranco(maximo = 5): TipoValor {
  return ou(
    `um número de linhas, como “1 linha” ou “meia linha”, pontos, como “6 pt”, ou “nenhuma”`,
    quantidade("linha", "linhas", 0, maximo),
    quantidade("linha em branco", "linhas em branco", 0, maximo),
    palavra(["nenhuma"], { ok: true, valor: { tipo: "quantidade", numero: 0, unidade: "linhas" }, texto: "nenhuma" }),
    meiasLinhas(maximo),
    medida("pt", 0, MAIOR_ESPACO_EM_PONTOS),
  );
}

/**
 * O tamanho de um espaço do modelo: as linhas (uma quantidade, também a meia
 * linha) ou os pontos (uma medida em pt). "nenhuma" é { linhas: 0 }.
 */
export function tamanhoDoValor(v: Valor, onde = "o espaço"): TamanhoDoEspaco {
  if (v.tipo === "quantidade") return { linhas: v.numero };
  if (v.tipo === "medida" && v.unidade === "pt") return { pontos: v.numero };
  throw new Error(`${onde} precisa ser em linhas ou em pontos`);
}

/** O espaço é zero (nenhuma linha, 0 pt). */
export const semEspaco = (t: TamanhoDoEspaco) => ("pontos" in t ? t.pontos : t.linhas) === 0;

/** A palavra que, num recuo, quer dizer "o mesmo recuo do texto". */
export const COMO_NO_TEXTO = "como no texto";

/**
 * Um recuo: uma medida em cm, "nenhum" (que é 0) ou "como no texto" (o mesmo
 * recuo de parágrafo do Texto, mesmo que ele mude depois).
 */
export function recuo(maximo = 5): TipoValor {
  return ou(
    `uma medida em cm, “nenhum” ou “${COMO_NO_TEXTO}”`,
    medida("cm", 0, maximo),
    palavra(["nenhum"], { ok: true, valor: { tipo: "medida", numero: 0, unidade: "cm" }, texto: "nenhum" }),
    palavra([COMO_NO_TEXTO], { ok: true, valor: { tipo: "opcao", valor: COMO_NO_TEXTO }, texto: COMO_NO_TEXTO }),
  );
}

/** A palavra que, na distância do número da página, quer dizer "alinhado à margem". */
export const NA_MARGEM = "na margem";

/** Distância da borda lateral: uma medida em cm ou "na margem" (alinhado à margem do texto). */
export function distanciaLateral(): TipoValor {
  return ou(
    `uma medida em cm ou “${NA_MARGEM}”`,
    medida("cm", 0, 6),
    palavra([NA_MARGEM], { ok: true, valor: { tipo: "opcao", valor: NA_MARGEM }, texto: NA_MARGEM }),
  );
}

/** Texto que também aceita "nenhuma" (por exemplo, nada a escrever quando a fonte é sua). */
export function textoOuNenhum(palavra: "nenhuma" | "nenhum" = "nenhuma"): TipoValor {
  return {
    descricao: `um texto ou “${palavra}”`,
    permiteEscolha: true,
    ler(valor, regra) {
      const t = valor.trim().replace(/\s+/g, " ");
      if (!t) return { ok: false, erro: `“${regra}” está sem valor. Escreva “${palavra}” se não houver texto.` };
      if (igual(t, palavra)) return { ok: true, valor: { tipo: "texto", valor: "" }, texto: palavra };
      return { ok: true, valor: { tipo: "texto", valor: t }, texto: t };
    },
  };
}

/** A palavra que, num limite, quer dizer "não há limite" (etapa 5a-3). */
export const SEM_LIMITE = "sem limite";

/** Um número de linhas ou de palavras, ou "sem limite" (o limite da citação curta). */
export function quantidadeOuSemLimite(singular: string, plural: string, minimo: number, maximo: number): TipoValor {
  return ou(
    `um número de ${plural}, como “3 ${plural}”, ou “${SEM_LIMITE}”`,
    quantidade(singular, plural, minimo, maximo),
    palavra([SEM_LIMITE], { ok: true, valor: { tipo: "opcao", valor: SEM_LIMITE }, texto: SEM_LIMITE }),
  );
}

/**
 * Uma lista de itens conhecidos que também pode ficar vazia ("nenhuma"): as
 * peças de uma faixa da capa (etapa 3c), em que o Meio pode não ter nada.
 */
export function listaOuNenhuma(vocabulario?: readonly string[]): TipoValor {
  return ou(
    vocabulario ? `uma lista separada por vírgulas (${listarComE(vocabulario)}) ou “nenhuma”` : "uma lista separada por vírgulas ou “nenhuma”",
    lista(vocabulario),
    palavra(["nenhuma"], { ok: true, valor: { tipo: "lista", itens: [] }, texto: "nenhuma" }),
  );
}
