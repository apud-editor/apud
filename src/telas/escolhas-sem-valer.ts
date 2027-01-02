// As escolhas que o trabalho guarda e que não valem (R27o-4), para "O que mudou". São duas:
//   - recusada: o modelo não a aceita (a regra não existe, o valor não serve). As outras valem;
//   - parada: o trabalho vem de um Apud até a R27o-3, em que uma recusada derrubava todas. Elas continuam sem valer, para o
//     PDF não mudar sozinho, até a pessoa decidir. Ficam guardadas à parte (nomeDasParadas, em src/modelos/ajustes.ts).

import type { AjustesDoTrabalho } from "../arquivos/formato";
import { camadaDosAjustes, nomeDasParadas } from "../modelos/ajustes";
import type { ModeloResolvido } from "../modelos/tipos";

export interface EscolhaSemValer {
  /** Como está guardada: "Títulos › Nível 1 › tamanho". */
  chave: string;
  valor: string;
  /** Por que o modelo não a aceita; sem ele, ela valeria. */
  motivo?: string;
}

export interface EscolhasSemValer {
  recusadas: EscolhaSemValer[];
  paradas: EscolhaSemValer[];
}

function comMotivo(modelo: ModeloResolvido, escolhas: Readonly<Record<string, string>>): EscolhaSemValer[] {
  return Object.entries(escolhas).map(([chave, valor]) => {
    const erro = camadaDosAjustes(modelo, { [chave]: valor }).mensagens.find((m) => m.gravidade === "erro")?.texto.replace(`“${chave}”: `, "");
    return { chave, valor, ...(erro ? { motivo: erro.charAt(0).toUpperCase() + erro.slice(1) } : {}) };
  });
}

/** As escolhas do trabalho que não valem no modelo dele (a cópia, sem as escolhas). */
export function escolhasSemValer(modelo: ModeloResolvido, ajustes: AjustesDoTrabalho): EscolhasSemValer {
  const nome = modelo.identificacao.nome;
  return { recusadas: comMotivo(modelo, ajustes[nome] ?? {}).filter((e) => e.motivo), paradas: comMotivo(modelo, ajustes[nomeDasParadas(nome)] ?? {}) };
}

/** Um grupo de escolhas com outro conteúdo; vazio, o grupo sai do arquivo. */
function comGrupo(ajustes: AjustesDoTrabalho, nome: string, escolhas: Record<string, string>): AjustesDoTrabalho {
  const novos = { ...ajustes };
  if (Object.keys(escolhas).length) novos[nome] = escolhas;
  else delete novos[nome];
  return novos;
}

/** Tira uma escolha que não vale. */
export function semAEscolha(ajustes: AjustesDoTrabalho, modelo: string, qual: "recusadas" | "paradas", chave: string): AjustesDoTrabalho {
  const nome = qual === "paradas" ? nomeDasParadas(modelo) : modelo;
  return comGrupo(ajustes, nome, Object.fromEntries(Object.entries(ajustes[nome] ?? {}).filter(([k]) => k !== chave)));
}

/** As paradas passam a valer. Onde a pessoa já escolheu outra coisa depois, fica o que ela escolheu. */
export function comAsParadas(ajustes: AjustesDoTrabalho, modelo: string): AjustesDoTrabalho {
  return comGrupo({ ...ajustes, [modelo]: { ...ajustes[nomeDasParadas(modelo)], ...ajustes[modelo] } }, nomeDasParadas(modelo), {});
}
