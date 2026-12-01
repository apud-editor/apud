// A ponte para as citações: o motor de citações, o aviso de citação longa, as
// escolhas do autor e o estilo CSL leem as regras do elemento "Citações e
// referências" na forma dos perfis da versão 1 (um nome e um valor). Esta
// ponte monta essa forma a partir do modelo.
//
// Desde a etapa 5a-3, as regras de citação são uma lista só, para todas as
// normas (modelos/citacoes.ts), com um tipo só cada uma: a ponte não escolhe
// mais um esquema pela "norma do modelo" (o primeiro da cadeia depois do Em
// branco) nem relê os valores pelo tipo dela.

import { normalizar } from "../perfis/texto";
import type { PerfilResolvido, Regra } from "../perfis/tipos";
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
  };
}
