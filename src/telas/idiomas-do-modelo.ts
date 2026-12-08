// A tabela de Idiomas no Editor de modelo (3n-4d), em funções puras. Cada idioma (Inglês, Espanhol...) é um elemento do
// modelo (`idiomas.ingles`...) com uma propriedade para cada palavra em português, e a tradução como valor
// (src/modelos/palavras-dos-idiomas.ts, src/modelos/idiomas.ts). A tela (TabelaDoIdioma.tsx) mostra cada palavra ao
// lado da tradução, mais os dois moldes da data e os meses.
//
// "Sem tradução": o Apud lê um valor igual à palavra como "fica como está" (a palavra sai como no modelo). Por isso um
// campo vazio na tela quer dizer "sem tradução", e escrever vazio escreve a própria palavra (um valor de verdade nunca é
// vazio no arquivo do modelo).

import { normalizar } from "../perfis/texto";
import { GRUPOS_DE_PALAVRAS, IDIOMAS_DO_APUD } from "../modelos/palavras-dos-idiomas";
import type { ModeloResolvido } from "../modelos/tipos";

/** Os elementos de tabela de idioma, na ordem da lista (o português não tem: os modelos são escritos nele). */
export const ELEMENTOS_DOS_IDIOMAS: readonly string[] = IDIOMAS_DO_APUD.flatMap((i) => (i.elemento ? [i.elemento] : []));

export const ehTabelaDeIdioma = (elemento: string) => ELEMENTOS_DOS_IDIOMAS.includes(elemento);

export interface LinhaDoIdioma {
  /** A propriedade: a palavra em português, como o modelo a escreve ("Sumário"), ou o nome da data ("data por extenso"). */
  propriedade: string;
  /** O que a tela mostra à esquerda. */
  rotulo: string;
  /** O que vale no modelo (a tradução, ou a própria palavra quando não há). */
  valor: string;
  /** O que o campo mostra: vazio quando a palavra fica como está. */
  campo: string;
  /** O próprio modelo escreve este valor (e não o de cima). */
  alterado: boolean;
  /** O que valeria sem a escrita do modelo (para "Voltar"). */
  doDeCima: string | undefined;
}

export interface GrupoDoIdioma {
  titulo: string;
  linhas: LinhaDoIdioma[];
}

/** O título de um grupo sem a parte entre parênteses ("As ilustrações (as espécies da NBR…)" → "As ilustrações"). */
export const tituloDoGrupo = (t: string) => t.replace(/\s*\(.*$/su, "");

/** A tabela vale no próprio elemento, sem herança: uma palavra como "Fonte" não pode achar a fonte do Texto. */
const daTabela = (m: ModeloResolvido, elemento: string, propriedade: string) => m.valores.get(elemento)?.get(propriedade);

const maiuscula = (s: string) => s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1);

/** As datas e os meses: não são palavras, e o campo mostra sempre o valor. */
export const PROPRIEDADES_DAS_DATAS_NA_TELA = [
  { propriedade: "data por extenso", rotulo: "Data por extenso" },
  { propriedade: "mês e ano", rotulo: "Mês e ano" },
  { propriedade: "meses por extenso", rotulo: "Meses por extenso" },
] as const;

function linha(modelo: ModeloResolvido, deCima: ModeloResolvido, elemento: string, nomeDoModelo: string, propriedade: string, rotulo: string, ehData: boolean): LinhaDoIdioma {
  const v = daTabela(modelo, elemento, propriedade);
  const valor = v?.texto ?? "";
  const semTraducao = !ehData && normalizar(valor) === normalizar(propriedade);
  return {
    propriedade,
    rotulo,
    valor,
    campo: semTraducao ? "" : valor,
    alterado: !!v && v.de === nomeDoModelo,
    doDeCima: daTabela(deCima, elemento, propriedade)?.texto,
  };
}

/** Os grupos da tabela de um idioma: primeiro as datas, depois as palavras, no mesmo agrupamento do arquivo do modelo. */
export function gruposDoIdioma(modelo: ModeloResolvido, deCima: ModeloResolvido, elemento: string, nomeDoModelo: string): GrupoDoIdioma[] {
  return [
    { titulo: "Datas", linhas: PROPRIEDADES_DAS_DATAS_NA_TELA.map((d) => linha(modelo, deCima, elemento, nomeDoModelo, d.propriedade, d.rotulo, true)) },
    ...GRUPOS_DE_PALAVRAS.map((g) => ({ titulo: tituloDoGrupo(g.grupo), linhas: g.palavras.map((p) => linha(modelo, deCima, elemento, nomeDoModelo, p, p, false)) })),
  ];
}

/** O que se escreve no modelo quando a pessoa deixa o campo com `texto`: vazio quer dizer "sem tradução" (a própria palavra). */
export function escritaDoCampo(propriedade: string, texto: string, ehData: boolean): string {
  const t = texto.trim();
  return t || (ehData ? "" : propriedade);
}

/** Uma palavra ou data do idioma que a busca do Editor de modelo acha: pela palavra ou pela tradução. */
export interface PalavraDoIdioma {
  elemento: string;
  propriedade: string;
  rotulo: string;
  /** O que a busca olha: a palavra e a tradução. */
  texto: string;
}

export function palavrasDoIdioma(modelo: ModeloResolvido, elemento: string): PalavraDoIdioma[] {
  const saida: PalavraDoIdioma[] = [];
  const poe = (propriedade: string, rotulo: string) => saida.push({ elemento, propriedade, rotulo, texto: `${rotulo} ${daTabela(modelo, elemento, propriedade)?.texto ?? ""}` });
  for (const d of PROPRIEDADES_DAS_DATAS_NA_TELA) poe(d.propriedade, d.rotulo);
  for (const g of GRUPOS_DE_PALAVRAS) for (const p of g.palavras) poe(p, maiuscula(p));
  return saida;
}
