// O idioma do trabalho (3n-3a; ideia 14 da decisão 37): o texto todo sai no
// idioma dos Dados. No Typst, a hifenização e as aspas; nas palavras, as
// tabelas de Idiomas do modelo (modelos/em-branco.txt), que traduzem a
// palavra que sai pela palavra em português.
//
//   - A tradução acontece só na saída: o Painel e o Editor de modelo continuam
//     com as palavras em português (é a língua em que os modelos são escritos).
//     O conversor e a norma do trabalho usam o modelo traduzido
//     (`modeloNoIdioma`); em português, o modelo passa como está, e o código
//     sai igual, byte a byte.
//   - A busca é pela palavra, e não pela regra: uma palavra que não está na
//     tabela fica como está, e assim o que a pessoa ou o modelo escreveu à mão
//     vale ("Contents", "Lista de quadros e tabelas"). A busca não olha as
//     maiúsculas e mantém a forma ("SUMÁRIO" → "CONTENTS", "Ver" → "See") e o
//     dois-pontos do fim ("Fonte:" → "Source:"; em francês, "Source :").
//   - Só as regras de palavras se traduzem (`REGRAS_QUE_SE_TRADUZEM`): uma
//     lista de peças ("título, subtítulo, natureza, data de aprovação") também
//     tem palavras da tabela, e trocar o nome de uma peça a quebraria. As
//     regras que já são de um idioma ("título em inglês", do resumo) ficam.
//   - As espécies das ilustrações se traduzem também, e a figura guardada
//     ("Fotografia") se acha pela tradução (`palavraNoIdioma`, em
//     ilustracoes.ts).

import { normalizar } from "../perfis/texto";
import { IDIOMAS_DO_APUD, PALAVRAS_DOS_IDIOMAS, type IdiomaDoApud } from "./palavras-dos-idiomas";
import type { ModeloResolvido, ValorNoModelo, ValoresPorElemento } from "./tipos";

export { IDIOMAS_DO_APUD, type IdiomaDoApud } from "./palavras-dos-idiomas";

/** O português do Brasil: o idioma de sempre, e o de um código que o Apud não conhece. */
export const PORTUGUES = IDIOMAS_DO_APUD[0];

const lingua = (codigo: string) => codigo.toLowerCase().split(/[-_]/)[0];

/** O idioma pelo código ("pt-BR", "en", "en-US"...). Um código que o Apud não conhece conta como português. */
export function idiomaDoApud(codigo: string | undefined): IdiomaDoApud {
  if (!codigo) return PORTUGUES;
  return IDIOMAS_DO_APUD.find((i) => i.codigo === codigo) ?? IDIOMAS_DO_APUD.find((i) => i.lang === lingua(codigo)) ?? PORTUGUES;
}

export const ehPortugues = (codigo: string | undefined) => idiomaDoApud(codigo) === PORTUGUES;

/**
 * O que o modelo traduzido leva para as palavras que o próprio Apud escreve
 * (o "e" entre os nomes, o "ver" do índice, a data por extenso, os rótulos das
 * referências). Só existe no modelo de um trabalho em outro idioma.
 */
export interface TraducaoDoModelo {
  idioma: IdiomaDoApud;
  /** A palavra no idioma, pelas regras da tabela; sem tradução, como está. */
  palavra: (palavra: string) => string;
  /** A palavra no idioma, ou undefined quando a tabela não a tem. */
  naTabela: (palavra: string) => string | undefined;
  /** Os doze meses por extenso, de janeiro a dezembro (vazio: sem a tabela). */
  meses: string[];
  /** "{mês} {dia}, {ano}" */
  dataCompleta?: string;
  /** "{mês} {ano}" */
  mesEAno?: string;
}

/** As regras de palavras: só elas se traduzem (o nome de uma peça, numa lista de peças, não). */
export const REGRAS_QUE_SE_TRADUZEM: ReadonlySet<string> = new Set([
  // Os títulos e os rótulos de toda a árvore (o "título em inglês" do resumo fica: já é de um idioma).
  "título",
  "rótulo",
  "rótulo do apêndice",
  "rótulo do orientador",
  "rótulo do coorientador",
  "rótulo do professor",
  "rótulo da submissão",
  "rótulo da aprovação",
  "função do orientador",
  "função do coorientador",
  "colunas",
  "folha que separa, texto",
  "título das notas de fim",
  "título das obras consultadas",
  "título dos assuntos",
  "título dos nomes",
  "título do índice geral",
  "subtítulo dos assuntos",
  "subtítulo dos nomes",
  // As ilustrações.
  "espécies",
  "indicações",
  "rótulo da fonte",
  "rótulo da nota",
  "fonte quando é sua",
  // As citações e o estilo da lista.
  "citação narrativa, antes do último autor",
  "citação, sem data, marcador",
  "citação, rótulo da página",
  "citação, rótulo de várias páginas",
  "citação, destaque seu",
  "citação, tradução sua",
  "citação de citação, expressão",
  "referências, em itálico",
  "estilo, rótulo do endereço",
  "estilo, rótulo do acesso",
  "estilo, in",
  "estilo, meses",
]);

const temLetra = (s: string) => /\p{L}/u.test(s);
const emMaiusculas = (s: string) => temLetra(s) && s === s.toLocaleUpperCase("pt-BR") && s !== s.toLocaleLowerCase("pt-BR");
const comecaComMaiuscula = (s: string) => {
  const c = [...s].find((x) => /\p{L}/u.test(x));
  return !!c && c === c.toLocaleUpperCase("pt-BR") && c !== c.toLocaleLowerCase("pt-BR");
};

/**
 * A palavra no idioma, pela tabela (as chaves já sem maiúsculas). Fica como
 * está quando a tabela não a tem. Mantém a forma: em maiúsculas, a tradução
 * em maiúsculas; com a primeira maiúscula, a tradução também; o dois-pontos
 * do fim fica (em francês, com o espaço fixo antes, como "Mots-clés :").
 */
export function traduzirPalavra(tabela: ReadonlyMap<string, string>, idioma: IdiomaDoApud, palavra: string): string {
  return palavraNaTabela(tabela, idioma, palavra) ?? palavra;
}

/** Como traduzirPalavra, mas undefined quando a tabela não tem a palavra. */
export function palavraNaTabela(tabela: ReadonlyMap<string, string>, idioma: IdiomaDoApud, palavra: string): string | undefined {
  const m = palavra.match(/^(\s*)(.*?)(\s*:)?(\s*)$/su);
  if (!m) return undefined;
  const [, antes, base, doisPontos, depois] = m;
  const traducao = tabela.get(normalizar(base));
  if (traducao === undefined) return undefined;
  let saida = traducao;
  if (emMaiusculas(base) && [...base].filter((c) => /\p{L}/u.test(c)).length > 1) saida = traducao.toLocaleUpperCase(idioma.csl);
  else if (comecaComMaiuscula(base) && !comecaComMaiuscula(traducao)) saida = traducao.replace(/\p{L}/u, (c) => c.toLocaleUpperCase(idioma.csl));
  const fim = doisPontos ? (idioma.lang === "fr" ? " :" : ":") : "";
  return `${antes}${saida}${fim}${depois}`;
}

/**
 * Um valor da tabela do idioma, no próprio elemento (sem herança: uma palavra
 * da tabela, como "Fonte", não pode achar a fonte do Texto).
 */
const daTabela = (modelo: ModeloResolvido, idioma: IdiomaDoApud, propriedade: string) =>
  idioma.elemento ? modelo.valores.get(idioma.elemento)?.get(propriedade)?.valor : undefined;

/** A tabela de um idioma, lida do modelo: a palavra (sem maiúsculas) e a tradução. */
function tabelaDoModelo(modelo: ModeloResolvido, idioma: IdiomaDoApud): Map<string, string> {
  const tabela = new Map<string, string>();
  for (const palavra of PALAVRAS_DOS_IDIOMAS) {
    const v = daTabela(modelo, idioma, palavra);
    if (v?.tipo === "texto") tabela.set(normalizar(palavra), v.valor);
  }
  return tabela;
}

function traducaoDoModelo(modelo: ModeloResolvido, idioma: IdiomaDoApud): TraducaoDoModelo {
  const tabela = tabelaDoModelo(modelo, idioma);
  const texto = (p: string) => {
    const v = daTabela(modelo, idioma, p);
    return v?.tipo === "texto" ? v.valor : undefined;
  };
  const meses = daTabela(modelo, idioma, "meses por extenso");
  return {
    idioma,
    palavra: (p) => traduzirPalavra(tabela, idioma, p),
    naTabela: (p) => palavraNaTabela(tabela, idioma, p),
    meses: meses?.tipo === "lista" && meses.itens.length === 12 ? meses.itens : [],
    dataCompleta: texto("data por extenso"),
    mesEAno: texto("mês e ano"),
  };
}

/** O valor com as palavras traduzidas (o texto, cada item de uma lista ou dos meses); os outros ficam. */
function valorTraduzido(v: ValorNoModelo, palavra: (p: string) => string): ValorNoModelo {
  const valor = v.valor;
  if (valor.tipo === "texto") {
    const t = palavra(valor.valor);
    return t === valor.valor ? v : { ...v, valor: { tipo: "texto", valor: t }, texto: t };
  }
  if (valor.tipo === "lista" || valor.tipo === "meses") {
    const itens = valor.itens.map(palavra);
    return itens.every((x, i) => x === valor.itens[i]) ? v : { ...v, valor: { tipo: valor.tipo, itens }, texto: itens.join(", ") };
  }
  return v;
}

const EM_MEMORIA = new WeakMap<ModeloResolvido, Map<string, ModeloResolvido>>();

/**
 * O modelo no idioma do trabalho: as regras de palavras traduzidas pela tabela
 * do idioma, e a tradução das palavras do Apud em `traducao`. Em português (e
 * num código que o Apud não conhece), o próprio modelo, sem mudança.
 */
export function modeloNoIdioma(modelo: ModeloResolvido, codigo: string | undefined): ModeloResolvido {
  const idioma = idiomaDoApud(codigo);
  if (idioma === PORTUGUES) return modeloOriginal(modelo);
  if (modelo.traducao) return modelo.traducao.idioma === idioma ? modelo : modeloNoIdioma(modeloOriginal(modelo), codigo);
  let porIdioma = EM_MEMORIA.get(modelo);
  if (!porIdioma) EM_MEMORIA.set(modelo, (porIdioma = new Map()));
  const guardado = porIdioma.get(idioma.codigo);
  if (guardado) return guardado;
  const traducao = traducaoDoModelo(modelo, idioma);
  const valores: ValoresPorElemento = new Map();
  for (const [elemento, props] of modelo.valores) {
    if (elemento === "idiomas" || elemento.startsWith("idiomas.")) {
      valores.set(elemento, props);
      continue;
    }
    const novas = new Map<string, ValorNoModelo>();
    for (const [nome, v] of props) novas.set(nome, REGRAS_QUE_SE_TRADUZEM.has(nome) ? valorTraduzido(v, traducao.palavra) : v);
    valores.set(elemento, novas);
  }
  const traduzido: ModeloResolvido = { ...modelo, valores, traducao, original: modelo };
  porIdioma.set(idioma.codigo, traduzido);
  return traduzido;
}

/** O modelo antes da tradução (o próprio, quando não foi traduzido). */
export const modeloOriginal = (modelo: ModeloResolvido): ModeloResolvido => modelo.original ?? modelo;

/** A palavra que o Apud escreve, no idioma do modelo (sem tradução, como está). */
export const palavraNoIdioma = (modelo: ModeloResolvido, palavra: string): string => modelo.traducao?.palavra(palavra) ?? palavra;
