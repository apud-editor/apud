// O que cada valor das regras de citação muda nos estilos CSL do Apud
// (modelos/estilos/abnt.csl e apa.csl).
//
// No arquivo .csl, uma marca como
//     <!-- apud: referências, sem local -->
// fica logo antes do elemento que a regra comanda. Antes de montar a lista, o
// Apud troca os atributos desse elemento conforme o valor da regra no modelo.
//
// Desde a etapa 5a-3, essas ligações são do estilo, e não da norma: a mesma
// regra ("referências, prenomes") liga atributos diferentes no abnt.csl e no
// apa.csl, e um modelo que herda da ABNT, ou que troque o estilo, continua
// certo. É o mesmo caminho da "forma dos dados" (FORMA_DOS_DADOS, em
// citacoes/preparar.ts). Um estilo que não é do Apud (importado de uma revista,
// 4a-3, citacoes/estilo-importado.ts) não tem marcas nem ligações: as regras
// não mudam nada nele. Nele, e também nos do Apud, valem as mudanças por cima
// do estilo (citacoes/por-cima.ts), que o Apud aplica por programa.
//
// Até a 5a-2, as ligações ficavam nos esquemas da versão 1 (um por norma), e o
// Apud escolhia o esquema pela "norma do modelo".

import type { PerfilResolvido } from "../perfis/tipos";
import { normalizar } from "../perfis/texto";
import { ehEstiloDoApud, type EstiloDoApud } from "./estilo-importado";

/** Como uma regra comanda o estilo CSL, no elemento logo depois da marca. */
export type LigacaoCsl =
  /** Troca o atributo value="..." do elemento pelo valor da regra. */
  | { tipo: "valor" }
  /**
   * Cada valor liga ou desliga atributos do elemento (null = remover). Um
   * atributo escrito "elemento@atributo" só vale para esse elemento, quando a
   * mesma regra tem marcas em elementos diferentes.
   */
  | { tipo: "atributos"; porValor: Record<string, Record<string, string | null>> }
  /** Troca as abreviaturas dos meses no bloco <terms>. */
  | { tipo: "meses" };

/** As ligações de cada estilo do Apud, pelo nome do arquivo. */
export const LIGACOES_DOS_ESTILOS: Readonly<Record<EstiloDoApud, Readonly<Record<string, LigacaoCsl>>>> = {
  "abnt.csl": {
    // Os prenomes, o sobrenome em maiúsculas, as palavras do endereço e do
    // acesso e os meses saíram daqui na 5c: valem pelas mudanças por cima do
    // estilo (citacoes/por-cima.ts), as mesmas em qualquer estilo. O sobrenome
    // em maiúsculas continua escrito pelo Apud nos estilos dele
    // (citacoes/preparar.ts), por causa da entidade subordinada.
    // O destaque do título saiu na R27o-5: vale em qualquer estilo (citacoes/forma-da-lista.ts).
    "referências, sem local": { tipo: "valor" },
    "referências, sem editora": { tipo: "valor" },
    "referências, sem local e editora": { tipo: "valor" },
    // A ordem do mesmo autor na lista, com as letras 2020a e 2020b (5c): pelo título ou pela data.
    "citação, mesmo autor e ano, ordem das letras": { tipo: "atributos", porValor: { "pelo título": { variable: "title" }, "pela data": { variable: "issued" } } },
    "autores, quatro ou mais": {
      tipo: "atributos",
      porValor: {
        todos: { "et-al-min": null, "et-al-use-first": null },
        "primeiro com et al.": { "et-al-min": "4", "et-al-use-first": "1" },
      },
    },
  },
  // Desde a 5c, os prenomes da APA valem pela mudança por cima (estilo, prenomes).
  "apa.csl": {},
};

/** As ligações do estilo com esse nome (nenhuma, num estilo que não é do Apud). */
export function ligacoesDoEstilo(nome: string): Readonly<Record<string, LigacaoCsl>> {
  return ehEstiloDoApud(nome) ? LIGACOES_DOS_ESTILOS[nome] : {};
}

const MARCA = /<!--\s*apud:\s*([^>]*?)\s*-->/g;

/** As regras marcadas no estilo, na ordem do arquivo. */
export function marcasDoEstilo(csl: string): string[] {
  return [...csl.matchAll(MARCA)].map((m) => normalizar(m[1]));
}

function escaparXml(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Troca, liga ou remove atributos de uma etiqueta de abertura XML. */
function ajustarAtributos(etiqueta: string, mudancas: Record<string, string | null>): string {
  const partes = etiqueta.match(/^<([\w:-]+)([\s\S]*?)(\/?)>$/);
  if (!partes) throw new Error(`não consegui ler a etiqueta ${etiqueta}`);
  const [, nome, corpo, fecha] = partes;
  const atributos: Array<[string, string]> = [...corpo.matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]);
  for (const [atributo, valor] of Object.entries(mudancas)) {
    const i = atributos.findIndex(([n]) => n === atributo);
    if (valor === null) {
      if (i >= 0) atributos.splice(i, 1);
    } else if (i >= 0) {
      atributos[i][1] = escaparXml(valor);
    } else {
      atributos.push([atributo, escaparXml(valor)]);
    }
  }
  const texto = atributos.map(([n, v]) => ` ${n}="${v}"`).join("");
  return `<${nome}${texto}${fecha}>`;
}

/**
 * O texto que entra no lugar de uma marca ("[S. l.]"); "nenhum" é vazio, e o processador não escreve nada. Com a cidade e a
 * editora faltando, a expressão junta as duas: se a pessoa tirou uma delas, fica só a outra (R27o-5).
 */
function textoDaMarca(chave: string, perfil: PerfilResolvido): string {
  const de = (nome: string) => {
    const r = perfil.regras.get(nome);
    return r?.valor.tipo === "texto" ? r.valor.valor : (r?.texto ?? "");
  };
  if (chave === "referências, sem local e editora") {
    const [local, editora] = [de("referências, sem local"), de("referências, sem editora")];
    if (!local || !editora) return local || editora;
  }
  return de(chave);
}

/**
 * Devolve uma cópia do estilo ajustada com os valores das regras do modelo,
 * pelas ligações do estilo. Lança um erro se uma marca não puder ser aplicada
 * (uma marca sem ligação, uma regra sem valor ou um valor sem ajuste).
 */
export function aplicarRegrasNoCsl(csl: string, perfil: PerfilResolvido, ligacoes: Readonly<Record<string, LigacaoCsl>>): string {
  let resultado = "";
  let cursor = 0;

  for (const marca of csl.matchAll(MARCA)) {
    const chave = normalizar(marca[1]);
    const fimDaMarca = marca.index! + marca[0].length;
    resultado += csl.slice(cursor, fimDaMarca);
    cursor = fimDaMarca;

    const ligacao = ligacoes[chave];
    const regra = perfil.regras.get(chave);
    if (!ligacao) throw new Error(`a marca “${marca[1]}” não tem ligação neste estilo`);
    if (!regra) throw new Error(`o modelo não dá valor a “${chave}”, que o estilo usa`);

    // A etiqueta logo depois da marca.
    const depois = csl.slice(cursor);
    const etiqueta = depois.match(/^(\s*)(<[\w:-]+[^>]*>)/);
    if (!etiqueta) throw new Error(`depois da marca “${marca[1]}” deveria vir um elemento do CSL`);
    const [, espaco, abertura] = etiqueta;

    if (ligacao.tipo === "valor") {
      resultado += espaco + ajustarAtributos(abertura, { value: textoDaMarca(chave, perfil) });
      cursor += etiqueta[0].length;
    } else if (ligacao.tipo === "atributos") {
      const todas = ligacao.porValor[regra.texto];
      if (!todas) throw new Error(`o valor “${regra.texto}” de “${chave}” não tem ajuste neste estilo`);
      // "citation@atributo" só vale na etiqueta <citation>.
      const elemento = abertura.match(/^<([\w:-]+)/)![1];
      const mudancas: Record<string, string | null> = {};
      for (const [nome, valor] of Object.entries(todas)) {
        const [alvo, atributo] = nome.includes("@") ? nome.split("@") : [elemento, nome];
        if (alvo === elemento) mudancas[atributo] = valor;
      }
      resultado += espaco + ajustarAtributos(abertura, mudancas);
      cursor += etiqueta[0].length;
    } else if (ligacao.tipo === "meses") {
      if (regra.valor.tipo !== "meses") throw new Error("a regra dos meses precisa ter 12 abreviaturas");
      const fim = depois.indexOf("</terms>");
      if (fim < 0) throw new Error("a marca dos meses precisa vir antes de um bloco <terms>");
      const itens = regra.valor.itens;
      const bloco = depois
        .slice(0, fim)
        .replace(
          /(<term name="month-(\d\d)" form="short">)[^<]*(<\/term>)/g,
          (_, abre: string, mes: string, fecha: string) => `${abre}${escaparXml(itens[Number(mes) - 1])}${fecha}`,
        );
      resultado += bloco;
      cursor += fim;
    }
  }
  return resultado + csl.slice(cursor);
}
