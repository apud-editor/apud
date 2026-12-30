// Tipos de valor que só os modelos usam. Os tipos comuns (medida, opção,
// texto, lista, destaque...) são os mesmos dos perfis da versão 1
// (perfis/valores.ts), para cada valor ser lido e conferido do mesmo jeito.

import { textoDoTamanho, type TamanhoDoEspaco } from "../documento/modelo";
import type { Valor } from "../perfis/tipos";
import { listarComE, normalizar, semAcentos } from "../perfis/texto";
import { destaque, lerNumero, lista, medida, meses, quantidade, texto, type Leitura, type TipoValor } from "../perfis/valores";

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

/**
 * O valor de uma propriedade como a tela o escreve (R8g, linha 35): o espaço sem nada é "nenhum" ("Espaço antes: nenhum"),
 * e não "nenhuma", como o texto do modelo guarda. Só muda a tela: o modelo e o arquivo continuam com "nenhuma".
 */
export function textoNaTela(propriedade: string, texto: string): string {
  return propriedade.startsWith("espaço") && texto === "nenhuma" ? "nenhum" : texto;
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
    `um número de linhas, como “1 linha” ou “meia linha”, pontos, como “6 pt”, ou “nenhum”`,
    quantidade("linha", "linhas", 0, maximo),
    quantidade("linha em branco", "linhas em branco", 0, maximo),
    // "nenhum" é como a tela diz (o espaço é masculino: "Espaço antes: nenhum", R8g, linha 35); "nenhuma" é como os modelos
    // sempre escreveram e continua valendo. O texto guardado é um só, "nenhuma", para o arquivo e o PDF não mudarem.
    palavra(["nenhuma", "nenhum"], { ok: true, valor: { tipo: "quantidade", numero: 0, unidade: "linhas" }, texto: "nenhuma" }),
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

/** A palavra que, num recuo (e, desde a R6k-3, no tamanho e na entrelinha), quer dizer "o mesmo do texto". */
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

/**
 * R6k-3: o tamanho ou a entrelinha de um elemento que segue o Texto ("como no texto"), ou o valor de sempre. Fora
 * do "como no texto", o erro é o do tipo de sempre (o limite do tamanho, por exemplo).
 */
export function ouComoNoTexto(tipo: TipoValor): TipoValor {
  return {
    descricao: `${tipo.descricao} ou “${COMO_NO_TEXTO}”`,
    permiteEscolha: tipo.permiteEscolha,
    ler(texto, regra) {
      if (igual(texto, COMO_NO_TEXTO)) return { ok: true, valor: { tipo: "opcao", valor: COMO_NO_TEXTO }, texto: COMO_NO_TEXTO };
      return tipo.ler(texto, regra);
    },
  };
}

/** O valor é "como no texto" (o elemento segue o Texto). */
export const ehComoNoTexto = (v: Valor) => v.tipo === "opcao" && v.valor === COMO_NO_TEXTO;

/** A palavra que, no destaque de um nível do sumário, quer dizer "o mesmo destaque do título no texto" (3n-2b). */
export const COMO_NO_TITULO = "como no título";

/**
 * O destaque de um nível do sumário (3n-2b, ideia 20): "como no título" (o
 * mesmo do texto, como a NBR 6027 pede) ou um destaque próprio ("negrito",
 * "maiúsculas", "normal").
 */
export function destaqueOuComoNoTitulo(): TipoValor {
  return ou(
    `um destaque (maiúsculas, negrito, itálico, sublinhado ou normal) ou “${COMO_NO_TITULO}”`,
    palavra([COMO_NO_TITULO], { ok: true, valor: { tipo: "opcao", valor: COMO_NO_TITULO }, texto: COMO_NO_TITULO }),
    destaque(),
  );
}

/** A palavra que, no recuo da sub-lista, quer dizer "o marcador da sub-lista embaixo do texto da alínea de cima" (3n-2c). */
export const SOB_O_TEXTO_DA_ALINEA = "sob o texto da alínea";

/**
 * O recuo a mais da sub-lista (3n-2c, decisão 38, item 7): uma medida em cm
 * (o de sempre) ou "sob o texto da alínea", em que o marcador da sub-lista
 * fica embaixo da primeira letra do texto da alínea de cima, seja qual for a
 * largura do marcador dela (o manual da Univali, 5.4).
 */
export function recuoDaSubLista(maximo = 5): TipoValor {
  return ou(
    `uma medida em cm ou “${SOB_O_TEXTO_DA_ALINEA}”`,
    medida("cm", 0, maximo),
    palavra([SOB_O_TEXTO_DA_ALINEA], { ok: true, valor: { tipo: "opcao", valor: SOB_O_TEXTO_DA_ALINEA }, texto: SOB_O_TEXTO_DA_ALINEA }),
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

/** Vários de um vocabulário fechado, ou nenhum (R27c): a mesma lista, que a tela mostra com um ✓ em cada um que vale. */
export const varios = (vocabulario: readonly string[]): TipoValor => ({ ...listaOuNenhuma(vocabulario), opcoes: vocabulario });

// ---------------------------------------------------------------------------
// O estilo importado (4a-3)

/**
 * A palavra que, nas mudanças por cima de um estilo e no recuo da lista, quer
 * dizer "deixar como o estilo faz" (decisões 10 e 17). É o valor do Em branco:
 * sem pedido do modelo, a lista de um estilo importado sai como no Zotero.
 */
export const COMO_NO_ESTILO = "como no estilo";

const comoNoEstilo = palavra([COMO_NO_ESTILO], { ok: true, valor: { tipo: "opcao", valor: COMO_NO_ESTILO }, texto: COMO_NO_ESTILO });

/** O valor é "como no estilo" (nada a mudar). */
export const ehComoNoEstilo = (v: Valor) => v.tipo === "opcao" && v.valor === COMO_NO_ESTILO;

/**
 * O recuo das linhas seguintes da lista de referências: uma medida em cm ou,
 * desde a 4a-3, "como no estilo" (1,27 cm se o estilo CSL pede o recuo,
 * nenhum se não pede; escolha do Francisco, 01/12/2026).
 */
export function recuoDaLista(maximo = 5): TipoValor {
  return ou(`uma medida em cm ou “${COMO_NO_ESTILO}”`, medida("cm", 0, maximo), comoNoEstilo);
}

/** O recuo das linhas seguintes que o estilo pede (hanging-indent): 1,27 cm, como a APA e o Word. */
export const RECUO_DO_ESTILO_EM_CM = 1.27;

/** Um texto, ou "como no estilo" (as palavras por cima do estilo: "Disponível em", "In"). */
export function textoOuComoNoEstilo(): TipoValor {
  return ou(`um texto ou “${COMO_NO_ESTILO}”`, comoNoEstilo, texto());
}

/** As abreviaturas dos 12 meses, ou "como no estilo". */
export function mesesOuComoNoEstilo(): TipoValor {
  return ou(`as abreviaturas dos 12 meses, separadas por vírgulas, ou “${COMO_NO_ESTILO}”`, comoNoEstilo, meses());
}

/** O et al. por cima do estilo, já entendido: "todos" os autores, ou a partir de quantos e quantos nomes antes. */
export type EtAlPorCima = "todos" | { aPartirDe: number; primeiros: number };

/** O maior número de autores para o et al. (o estilo da APA usa 100 para dizer "nunca"). */
const MAIOR_ET_AL = 99;

/**
 * Lê o texto do et al. por cima do estilo: "todos os autores", "a partir de 4
 * autores" (o primeiro e et al.) ou "a partir de 7 autores, os 6 primeiros"
 * (Vancouver). undefined quando o texto não é um desses (ou é "como no estilo").
 */
export function lerEtAl(t: string): EtAlPorCima | undefined {
  const n = normalizar(t);
  if (n === "todos os autores") return "todos";
  const m = n.match(/^a partir de (\d+) autores(?:,\s*(?:o primeiro|os (\d+) primeiros))?$/);
  if (!m) return undefined;
  const aPartirDe = Number(m[1]);
  const primeiros = m[2] ? Number(m[2]) : 1;
  if (aPartirDe < 2 || aPartirDe > MAIOR_ET_AL || primeiros < 1 || primeiros >= aPartirDe) return undefined;
  return { aPartirDe, primeiros };
}

/** O texto do et al. como o modelo escreve. */
export function textoDoEtAl(e: EtAlPorCima): string {
  if (e === "todos") return "todos os autores";
  return e.primeiros === 1 ? `a partir de ${e.aPartirDe} autores` : `a partir de ${e.aPartirDe} autores, os ${e.primeiros} primeiros`;
}

/** O et al. por cima de um estilo: "como no estilo", "todos os autores", "a partir de 4 autores" ou "a partir de 7 autores, os 6 primeiros". */
export function etAlPorCima(): TipoValor {
  const descricao = `“${COMO_NO_ESTILO}”, “todos os autores”, “a partir de 4 autores” ou “a partir de 7 autores, os 6 primeiros”`;
  return {
    descricao,
    permiteEscolha: true,
    ler(valor, regra): Leitura {
      if (igual(valor, COMO_NO_ESTILO)) return { ok: true, valor: { tipo: "opcao", valor: COMO_NO_ESTILO }, texto: COMO_NO_ESTILO };
      const lido = lerEtAl(valor);
      if (!lido) return { ok: false, erro: `“${regra}” precisa ser ${descricao} (o número de nomes antes do et al. é menor que o de autores).` };
      const t = textoDoEtAl(lido);
      return { ok: true, valor: { tipo: "opcao", valor: t }, texto: t };
    },
  };
}
