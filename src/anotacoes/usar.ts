// Uma anotação que entra no trabalho aberto (R15d): de que obra dele ela é, e o trecho como o editor o recebe. Contas puras. Como o
// trecho se escreve está em citacoes/trecho.ts, e onde ele entra, em editor/usar-trecho.ts.

import type { ResumoDoTrabalho } from "../arquivos/lista-dos-trabalhos";
import { codigoNaBiblioteca, destinoDoCodigo, type Biblioteca, type ObraDaBiblioteca } from "../biblioteca/biblioteca";
import type { Localizador, Referencia, TrechoDeTexto } from "../documento/modelo";
import { MAXIMO_DE_TRECHOS, type TrechoDoArroba } from "../editor/arroba";
import type { TrechoAnotado } from "../editor/usar-trecho";
import { codigoDeHoje } from "./contas";
import type { Anotacoes, CitacaoAnotada, MarcaDaAnotacao, PaginaDeAnotacoes, TextoDaAnotacao } from "./modelo";
import { nomeDaObra, paginaDaObra } from "./mudancas";
import { comPagina, nomesDasObras, paginaNaTela } from "./tela/lista";

/** O trabalho aberto, como está na tela: o do arquivo pode ainda não ter a obra que acabou de ser citada. */
export interface TrabalhoAberto {
  arquivo: string;
  nome: string;
  criadoEm: string;
  referencias: readonly Referencia[];
  /** A norma dele: o modelo e as escolhas. */
  modelo: ResumoDoTrabalho["modelo"];
  ajustes: ResumoDoTrabalho["ajustes"];
}

/** As obras que o trabalho pode citar agora, pelo código de uma anotação: a dele e, se ele não a tem, a da Biblioteca. */
export interface ObrasAoAlcance {
  noTrabalho: (codigo: string) => Referencia | undefined;
  naBiblioteca: (codigo: string) => ObraDaBiblioteca | undefined;
  /** O código de uma obra do trabalho nas anotações; nenhum se ela é só dele. */
  codigoDe: (r: Referencia) => string | undefined;
}

export function obrasAoAlcance(b: Biblioteca | null, { criadoEm, referencias }: Pick<TrabalhoAberto, "criadoEm" | "referencias">): ObrasAoAlcance {
  const deHoje = codigoDeHoje(b);
  const codigoDe = (r: Referencia) => (b ? codigoNaBiblioteca(b, criadoEm, r) : r.biblioteca && !r.biblioteca.soNesteTrabalho ? r.biblioteca.codigo : undefined);
  const porCodigo = new Map<string, Referencia>();
  for (const r of referencias) {
    // A que saiu da Biblioteca continua no trabalho, e as anotações dela, com o código de antes.
    const codigo = codigoDe(r) ?? r.biblioteca?.codigo;
    if (codigo && !porCodigo.has(codigo)) porCodigo.set(codigo, r);
  }
  return {
    noTrabalho: (codigo) => porCodigo.get(deHoje(codigo)) ?? porCodigo.get(codigo),
    naBiblioteca: (codigo) => {
      const d = b && destinoDoCodigo(b, codigo);
      return d?.tipo === "obra" ? d.obra : undefined;
    },
    codigoDe,
  };
}

const VAO_JUNTO: readonly MarcaDaAnotacao[] = ["negrito", "italico", "sublinhado"];
/** O texto da anotação no trabalho: o destaque da pessoa vai junto; o riscado e o marca-texto ficam. */
export const textoNoTrabalho = (texto: TextoDaAnotacao): TrechoDeTexto[] =>
  texto.map((t) => {
    const marcas = (t.marcas ?? []).filter((m) => VAO_JUNTO.includes(m)) as NonNullable<TrechoDeTexto["marcas"]>;
    return { texto: t.texto, ...(marcas.length ? { marcas } : {}) };
  });

/**
 * O trecho pronto para entrar, com `obra`, o código no trabalho da obra que se leu. A original, se o trecho é de outra, se liga à do
 * trabalho só se ele já a tem: usar um trecho nunca põe nele uma obra que a pessoa não leu.
 */
export function trechoParaUsar(c: CitacaoAnotada, obra: string, alcance: Pick<ObrasAoAlcance, "noTrabalho">): TrechoAnotado {
  const original = c.original?.trim();
  const dela = original && c.referenciaOriginal ? alcance.noTrabalho(c.referenciaOriginal)?.id : undefined;
  return { obra, texto: textoNoTrabalho(c.trecho), ...(c.localizador ? { localizador: c.localizador } : {}), ...(original ? { original, ...(dela ? { referenciaOriginal: dela } : {}) } : {}) };
}

/** O que está escrito no trecho. */
export const letrasDoTrecho = (c: CitacaoAnotada) => c.trecho.map((t) => t.texto).join("");

// ---- os trechos do "@" ---------------------------------------------------------------------------------------------------

export interface TrechoDaObra {
  /** O código da anotação. */
  codigo: string;
  citacao: CitacaoAnotada;
}

/** "31" está em "30-32"; "xii", só em "xii". */
function mesmaPagina(l: Localizador | undefined, procurada: Localizador): boolean {
  if (!l || l.tipo !== procurada.tipo) return false;
  const pontas = (v: string) => v.split(/\s*[-–—,;]\s*/).filter(Boolean);
  const [de, ate] = pontas(procurada.valor);
  if (!de) return false;
  const numeros = (v: string) => (/^\d+$/.test(v) ? Number(v) : NaN);
  return l.valor.split(/\s*[,;]\s*/).some((parte) => {
    const [a, b = a] = pontas(parte);
    if (a === de) return true;
    return numeros(a) <= numeros(ate ?? de) && numeros(de) <= numeros(b);
  });
}

/** Os trechos anotados de uma obra, na ordem da página dela; com um localizador, os daquela página vêm antes. */
export function trechosDaPagina(p: PaginaDeAnotacoes | undefined, localizador?: Localizador): TrechoDaObra[] {
  const todos = (p?.blocos ?? []).flatMap((b): TrechoDaObra[] => (b.tipo === "citacao" && letrasDoTrecho(b).trim() ? [{ codigo: b.codigo, citacao: b }] : []));
  if (!localizador) return todos;
  const daPagina = todos.filter((t) => mesmaPagina(t.citacao.localizador, localizador));
  return [...daPagina, ...todos.filter((t) => !daPagina.includes(t))];
}

export const trechosDaObra = (a: Anotacoes, b: Biblioteca | null, codigo: string, localizador?: Localizador): TrechoDaObra[] => trechosDaPagina(paginaDaObra(a, codigo, codigoDeHoje(b)), localizador);

/** Os trechos anotados de uma obra, como a lista do "@" os mostra. `daBiblioteca`: a obra ainda não está no trabalho. */
export function trechosNoArroba(a: Anotacoes, b: Biblioteca | null, trabalho: Pick<TrabalhoAberto, "criadoEm" | "referencias">, r: Referencia, daBiblioteca?: ObraDaBiblioteca, localizador?: Localizador): TrechoDoArroba[] {
  if (!a.size) return [];
  const alcance = obrasAoAlcance(b, trabalho);
  const codigo = daBiblioteca?.codigo ?? alcance.codigoDe(r) ?? r.biblioteca?.codigo;
  const trechos = codigo ? trechosDaObra(a, b, codigo, localizador).slice(0, MAXIMO_DE_TRECHOS) : [];
  if (!codigo || !trechos.length) return [];
  const obra = nomesDasObras(b)({ codigo, nome: nomeDaObra(r) });
  return trechos.map(({ codigo: anotacao, citacao: c }) => ({ codigo: anotacao, onde: comPagina(obra, paginaNaTela(c.localizador)), trecho: trechoParaUsar(c, r.id, alcance) }));
}
