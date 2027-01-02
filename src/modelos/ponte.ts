// A ponte para as citações: o motor de citações, o aviso de citação longa, as
// escolhas do autor e o estilo CSL leem as regras do elemento "Citações e
// referências" na forma dos perfis da versão 1 (um nome e um valor). Esta
// ponte monta essa forma a partir do modelo.
//
// Desde a etapa 5a-3, as regras de citação são uma lista só, para todas as
// normas (modelos/citacoes.ts), com um tipo só cada uma: a ponte não escolhe
// mais um esquema pela "norma do modelo" (o primeiro da cadeia depois do Em
// branco) nem relê os valores pelo tipo dela.

import { ehEstiloDeNotas, ehEstiloDoApud, estiloParaMontar } from "../citacoes/estilo-importado";
import { estiloNumerado } from "../citacoes/numerico";
import { normalizar } from "../perfis/texto";
import type { PerfilResolvido, Regra } from "../perfis/tipos";
import { SISTEMAS_DE_CHAMADA } from "./citacoes";
import { LUGAR_DAS_LISTAS, LUGARES_DAS_NOTAS, NUMERACOES_DAS_NOTAS, OBRAS_SO_EM_TABELAS_E_FIGURAS } from "./elementos";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido } from "./tipos";

/** As regras de citações e referências do modelo, na forma que o motor e o CSL leem. */
export function perfilDeCitacoes(modelo: ModeloResolvido): PerfilResolvido {
  const id = modelo.identificacao;
  const regras = new Map<string, Regra>();
  for (const [chave, v] of modelo.valores.get("citacoes") ?? []) {
    regras.set(normalizar(chave), {
      chave: normalizar(chave),
      valor: v.valor,
      texto: v.texto,
      origem: v.origem,
      situacao: v.situacao,
      arquivo: v.arquivo ?? "",
      linha: v.linha ?? 0,
    });
  }
  const numeros = ordemDosNumeros(modelo);
  const herdaDe = modelo.cadeia.length > 2 ? modelo.cadeia[modelo.cadeia.length - 2] : undefined;
  return {
    identificacao: {
      perfil: id.nome,
      versao: id.versao ?? modelo.cadeia[1]?.versao ?? "",
      revisao: id.revisao,
      dataDaRevisao: id.dataDaRevisao,
      notaDaRevisao: id.notaDaRevisao,
      ...(herdaDe ? { herdaDe: { perfil: herdaDe.nome, versao: herdaDe.versao ?? "", revisao: herdaDe.revisao } } : {}),
    },
    regras,
    ...(numeracaoPorCapitulo(modelo) ? { notasPorCapitulo: true as const } : {}),
    ...(numeros ? { ordemDosNumeros: numeros } : {}),
    ...(modelo.traducao ? { palavra: modelo.traducao.palavra } : {}),
    ...(estiloDeNotasDoModelo(modelo, regras.get("estilo csl")?.texto) ? { estiloDeNotas: true as const } : {}),
  };
}

/** O último estilo conferido: o perfil é refeito a cada mudança, e o estilo quase nunca muda. */
let ultimoConferido: { conteudo: string; deNotas: boolean; numerado: boolean } | undefined;

/** O que o Apud precisa saber do estilo importado que o modelo escolheu; undefined quando ele é do Apud. */
function estiloConferido(modelo: ModeloResolvido, nome: string | undefined): { deNotas: boolean; numerado: boolean } | undefined {
  if (!nome || !modelo.estilos?.length) return undefined;
  const estilo = estiloParaMontar(nome, modelo.estilos, []);
  if (typeof estilo === "string" || !estilo.importado) return undefined;
  if (ultimoConferido?.conteudo !== estilo.conteudo) ultimoConferido = { conteudo: estilo.conteudo, deNotas: ehEstiloDeNotas(estilo.conteudo), numerado: estiloNumerado(estilo.conteudo) };
  return ultimoConferido;
}

/** O trabalho sai numerado: pelo Apud, com a regra, ou pelo estilo importado. */
export function saiNumerado(modelo: ModeloResolvido): boolean {
  const regra = (nome: string) => valorEfetivo(modelo, "citacoes", nome)?.texto;
  const nome = regra("estilo csl");
  return nome && ehEstiloDoApud(nome) ? regra("sistema de chamada") === SISTEMAS_DE_CHAMADA.numerico : !!estiloConferido(modelo, nome)?.numerado;
}

/** A ordem dos números, quando o modelo pede mais do que a da primeira citação e o trabalho sai numerado (R27o-8). */
function ordemDosNumeros(modelo: ModeloResolvido): PerfilResolvido["ordemDosNumeros"] {
  const ilustracoesDepois = valorEfetivo(modelo, "referencias", "obras só em tabelas e figuras")?.texto === OBRAS_SO_EM_TABELAS_E_FIGURAS[1];
  const listas = valorEfetivo(modelo, "referencias", "listas")?.texto;
  if (!ilustracoesDepois && listas !== LUGAR_DAS_LISTAS[2]) return undefined;
  return saiNumerado(modelo) ? { ilustracoesDepois, porLista: listas !== LUGAR_DAS_LISTAS[0] } : undefined;
}

/**
 * O estilo importado que o modelo escolheu é de notas (14d-3): a citação vai
 * numa nota de rodapé, seja qual for a regra "sistema de chamada" (o estilo
 * manda). Os estilos do Apud não são de notas: neles, quem decide é a regra.
 */
function estiloDeNotasDoModelo(modelo: ModeloResolvido, nome: string | undefined): boolean {
  return estiloConferido(modelo, nome)?.deNotas ?? false;
}

/**
 * A numeração das notas que recomeça a cada capítulo (14d-2). Com as notas no
 * fim do trabalho, ela vale como contínua: as notas saem num bloco só, e o
 * número não se repetiria nele.
 */
/**
 * O texto do trabalho sai em duas colunas (3n-1a, regra "colunas" da Página). É o que o editor lê para oferecer, na
 * figura e na tabela, o "Ocupar as duas colunas" (3n-4b): com uma coluna, o dado do bloco não muda nada.
 */
export function textoEmDuasColunas(modelo: ModeloResolvido): boolean {
  return valorEfetivo(modelo, "pagina", "colunas")?.texto === "duas";
}

/**
 * A impressão é só de frente (regra "impressão" da Página). Na página em branco do texto, "não contar" só vale assim:
 * em frente e verso, toda folha conta (3n-1b). O editor lê isto para só oferecer a escolha quando ela vale (3n-4b).
 */
export function impressaoSoDeFrente(modelo: ModeloResolvido): boolean {
  return valorEfetivo(modelo, "pagina", "impressão")?.texto !== "frente e verso";
}

export function numeracaoPorCapitulo(modelo: ModeloResolvido): boolean {
  return (
    valorEfetivo(modelo, "nota", "numeração das notas")?.texto === NUMERACOES_DAS_NOTAS.capitulo &&
    valorEfetivo(modelo, "nota", "lugar das notas")?.texto !== LUGARES_DAS_NOTAS.trabalho
  );
}
