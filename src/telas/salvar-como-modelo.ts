// "Salvar como modelo" (parte 4b-1): as escolhas do trabalho viram um modelo
// da pessoa (modelos/da-pessoa.ts, modeloDoTrabalho), com os dados da
// instituição do trabalho (decisão 5). Depois, o trabalho pode passar a usar
// o modelo novo: as escolhas já estão nele, e o PDF sai igual.

import type { Trabalho } from "../arquivos/formato";
import type { Documento } from "../documento/modelo";
import { camadaDosAjustes, nomeDasParadas } from "../modelos/ajustes";
import { comDadosDaInstituicao } from "../modelos/arquivo-de-modelo";
import { dadosDaInstituicaoDoTrabalho, modeloDoTrabalho } from "../modelos/da-pessoa";
import type { Modelo, ModeloResolvido } from "../modelos/tipos";

/** O que os dados da instituição do trabalho levam ao modelo, em palavras, para a janela ("a instituição, o curso e a logo"). */
export function oQueOsDadosLevam(doc: Documento): string | undefined {
  const d = dadosDaInstituicaoDoTrabalho(doc);
  if (!d) return undefined;
  const partes = [d.instituicao && "a instituição", d.curso && "o curso", d.cidade && "a cidade", d.logo && "a logo da capa"].filter(Boolean) as string[];
  if (!partes.length) return undefined;
  return partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}`;
}

/**
 * O modelo novo: o modelo do trabalho com as escolhas dele por cima e, se a
 * pessoa quiser, os dados da instituição. Uma escolha que não vale no trabalho
 * não vai (trabalhoNoModeloNovo a deixa no trabalho).
 */
export function modeloParaSalvar(
  base: ModeloResolvido,
  ajustes: Record<string, string>,
  doc: Documento,
  nome: string,
  levarDados: boolean,
  estilos: ReadonlyArray<{ nome: string; conteudo: string }> = [],
): { modelo: Modelo } | { erro: string } {
  const r = modeloDoTrabalho(base, ajustes, nome, { estilos });
  if (!r.modelo) return { erro: r.mensagens.find((m) => m.gravidade === "erro")?.texto ?? "não consegui fazer o modelo com as escolhas deste trabalho" };
  return { modelo: levarDados ? comDadosDaInstituicao(r.modelo, { ...r.modelo.dadosDaInstituicao, ...dadosDaInstituicaoDoTrabalho(doc) }) : r.modelo };
}

/**
 * O trabalho no modelo novo: a cópia passa a ser a dele, e as escolhas que o
 * trabalho tinha no modelo de antes saem (estão no modelo novo). As escolhas
 * guardadas para outros modelos ficam, e as que não valiam também (R27o-4): no nome
 * do modelo novo, para o aviso delas continuar em "O que mudou".
 */
export function trabalhoNoModeloNovo(t: Pick<Trabalho, "modelo" | "ajustes">, novo: ModeloResolvido): { modelo: ModeloResolvido; ajustes: Trabalho["ajustes"] } {
  const ajustes = { ...t.ajustes };
  const [antes, agora] = [t.modelo.identificacao.nome, novo.identificacao.nome];
  const ficam = camadaDosAjustes(t.modelo, ajustes[antes] ?? {}).recusadas.map((k) => [k, ajustes[antes][k]] as const);
  const paradas = ajustes[nomeDasParadas(antes)];
  delete ajustes[antes];
  delete ajustes[nomeDasParadas(antes)];
  if (ficam.length) ajustes[agora] = Object.fromEntries(ficam);
  if (paradas) ajustes[nomeDasParadas(agora)] = paradas;
  return { modelo: novo, ajustes };
}
