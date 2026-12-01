// A norma de um trabalho: o modelo (com as escolhas do trabalho), as regras
// de citação na forma que o motor lê e o estilo CSL já ligado a elas. É o que
// o conversor e as telas precisam para montar o PDF e as citações.

import { aplicarRegrasNoCsl, ligacoesDoEstilo } from "../citacoes/estilos";
import type { PerfilResolvido } from "../perfis/tipos";
import { aplicarAjustes } from "./ajustes";
import { perfilDeCitacoes } from "./ponte";
import type { Mensagem, ModeloResolvido } from "./tipos";

export interface Estilo {
  /** Nome do arquivo, como "abnt.csl". */
  nome: string;
  conteudo: string;
}

export interface NormaDoTrabalho {
  /** O modelo, já com as escolhas do trabalho: o que o conversor lê. */
  modelo: ModeloResolvido;
  /** As regras de citações e referências, na forma que o motor de citações lê. */
  perfil: PerfilResolvido;
  /** O estilo CSL da lista de referências, já com as escolhas do modelo e do trabalho. */
  csl: string;
  /** Escolhas do trabalho que não puderam ser aplicadas (o modelo segue sem elas). */
  problemas: Mensagem[];
  /** Escolhas do trabalho aplicadas que tiram o trabalho da norma (valor fixo mudado com "Todos os iguais"). */
  avisos: Mensagem[];
}

/**
 * Monta a norma a partir de um modelo conferido. Escolhas com erro não são
 * aplicadas: o trabalho continua com os valores do modelo, e os problemas
 * voltam para a tela avisar.
 */
export function normaDoTrabalho(base: ModeloResolvido, estilos: Estilo[], ajustes: Record<string, string> = {}): NormaDoTrabalho {
  let modelo = base;
  let problemas: Mensagem[] = [];
  let avisos: Mensagem[] = [];
  if (Object.keys(ajustes).length) {
    const ajustado = aplicarAjustes(base, ajustes);
    if (ajustado.modelo) {
      modelo = ajustado.modelo;
      avisos = ajustado.mensagens;
    } else problemas = ajustado.mensagens;
  }
  const perfil = perfilDeCitacoes(modelo);
  const nomeDoCsl = perfil.regras.get("estilo csl")?.texto;
  const estilo = estilos.find((e) => e.nome === nomeDoCsl);
  if (!estilo) throw new Error(`não achei o estilo de citação ${nomeDoCsl ?? "(nenhum)"} do modelo ${modelo.identificacao.nome}`);
  // O que cada valor muda no estilo é do próprio estilo (citacoes/estilos.ts), e não da norma.
  return { modelo, perfil, csl: aplicarRegrasNoCsl(estilo.conteudo, perfil, ligacoesDoEstilo(estilo.nome)), problemas, avisos };
}

/** "ABNT 2025, revisão 10" ou "ABNT – Universidade X, revisão 2". */
export function nomeDoModelo(modelo: ModeloResolvido): string {
  const id = modelo.identificacao;
  return id.versao ? `${id.nome} ${id.versao}, revisão ${id.revisao}` : `${id.nome}, revisão ${id.revisao}`;
}
