// A norma de um trabalho: o modelo (com as escolhas do trabalho), as regras
// de citação na forma que o motor lê e o estilo CSL já ligado a elas. É o que
// o conversor e as telas precisam para montar o PDF e as citações.

import { aplicarRegrasNoCsl, ligacoesDoEstilo } from "../citacoes/estilos";
import { comOsNumerosNaOrdemDasObras } from "../citacoes/numerico";
import { comAsDatasDoVancouver, estiloParaMontar, estiloPronto } from "../citacoes/estilo-importado";
import { estiloNoIdioma } from "../citacoes/idioma-do-estilo";
import { aplicarMudancasDoModelo } from "../citacoes/por-cima";
import type { PerfilResolvido } from "../perfis/tipos";
import { aplicarAjustes, estiloEscolhido } from "./ajustes";
import { modeloComEstiloEscolhido } from "./arquivo-de-modelo";
import { NO_LUGAR_DO_DESTAQUE, SO_NO_ESTILO_DA_ABNT } from "./arquivo";
import { regraDeCitacao } from "./citacoes";
import { idiomaDoApud, modeloNoIdioma } from "./idiomas";
import { perfilDeCitacoes } from "./ponte";
import type { Mensagem, ModeloResolvido } from "./tipos";
import { COMO_NO_ESTILO } from "./valores";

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
  /**
   * O estilo CSL da lista de referências, já com as escolhas do modelo e do
   * trabalho. Num estilo importado dependente (4a-3), é o pai, que é quem monta.
   */
  csl: string;
  /** O mesmo estilo, sem as mudanças que o modelo pede por cima: o que "como no estilo" quer dizer (R14f, citacoes/valor-do-estilo.ts). */
  cslDoEstilo: string;
  /** O idioma dos termos do CSL do trabalho ("pt-BR", "en-US"...; 3n-3a). */
  idioma: string;
  /** O estilo é importado de uma revista ou universidade (4a-3), e não um dos do Apud. */
  estiloImportado: boolean;
  /** Escolhas do trabalho que não puderam ser aplicadas (as outras valem). */
  problemas: Mensagem[];
  /** Escolhas do trabalho aplicadas que tiram o trabalho da norma (valor fixo mudado com "Todos os iguais"). */
  avisos: Mensagem[];
}

/**
 * O destaque do título que um modelo antigo pedia só valia no estilo da ABNT do Apud: com outro estilo (o que o trabalho
 * escolheu, ou o do modelo de cima), as duas opções que vieram dele ficam "como no estilo" (R27o-5).
 */
function semODestaqueDaAbnt(modelo: ModeloResolvido): ModeloResolvido {
  const citacoes = modelo.valores.get("citacoes");
  const antigas = NO_LUGAR_DO_DESTAQUE.filter((r) => citacoes?.get(r)?.origem.endsWith(SO_NO_ESTILO_DA_ABNT));
  if (!citacoes || !antigas.length || citacoes.get("estilo csl")?.texto === "abnt.csl") return modelo;
  const novas = new Map(citacoes);
  for (const r of antigas) {
    const lido = regraDeCitacao(r)!.tipo.ler(COMO_NO_ESTILO, r);
    if (lido.ok) novas.set(r, { ...citacoes.get(r)!, valor: lido.valor, texto: lido.texto });
  }
  return { ...modelo, valores: new Map(modelo.valores).set("citacoes", novas) };
}

/**
 * Monta a norma a partir de um modelo conferido. Uma escolha com erro não é
 * aplicada (as outras são), e o problema volta para a tela avisar.
 *
 * O idioma é o do trabalho (`dados.idioma`; 3n-3a): as regras de citação e o
 * estilo saem do modelo traduzido (modelos/idiomas.ts), e o `modelo`, que as
 * telas leem, fica em português (o conversor traduz o dele na entrada).
 */
export function normaDoTrabalho(base: ModeloResolvido, estilos: Estilo[], ajustes: Record<string, string> = {}, idioma?: string): NormaDoTrabalho {
  let modelo = base;
  let problemas: Mensagem[] = [];
  let avisos: Mensagem[] = [];
  if (Object.keys(ajustes).length) {
    const ajustado = aplicarAjustes(base, ajustes);
    modelo = ajustado.modelo;
    avisos = ajustado.mensagens.filter((m) => m.gravidade !== "erro");
    problemas = ajustado.mensagens.filter((m) => m.gravidade === "erro");
  }
  // "Como citar" (14b-2): o estilo pronto que o trabalho escolheu entra por cima, como num modelo "ABNT com Vancouver".
  // Vem depois das escolhas do trabalho: elas ficam guardadas (a volta ao estilo do modelo as encontra como estavam),
  // e as que o estilo manda ("como no estilo") deixam de valer enquanto ele estiver escolhido.
  const nomeDoPronto = estiloEscolhido(ajustes);
  if (nomeDoPronto && !modelo.estilos?.some((e) => e.nome === nomeDoPronto)) {
    const pronto = estiloPronto(nomeDoPronto, [...(modelo.estilos ?? []), ...estilos]);
    if (typeof pronto === "string") problemas = [...problemas, { gravidade: "erro", texto: `“estilo csl”: ${pronto}.` }];
    else modelo = modeloComEstiloEscolhido(modelo, pronto);
  }
  modelo = semODestaqueDaAbnt(modelo);
  const doIdioma = idiomaDoApud(idioma);
  const traduzido = modeloNoIdioma(modelo, doIdioma.codigo);
  const perfil = perfilDeCitacoes(traduzido);
  const nomeDoCsl = perfil.regras.get("estilo csl")?.texto;
  if (!nomeDoCsl) throw new Error(`o modelo ${modelo.identificacao.nome} não escolhe o estilo de citação (estilo csl)`);
  // Um estilo importado (4a-3) vem com o modelo; num dependente, quem monta é o pai.
  const estilo = estiloParaMontar(nomeDoCsl, modelo.estilos ?? [], estilos);
  if (typeof estilo === "string") throw new Error(`${estilo} (modelo ${modelo.identificacao.nome})`);
  // O que cada valor muda num estilo do Apud é do próprio estilo (citacoes/estilos.ts), e não da
  // norma; um estilo importado não tem marcas. Por cima, em qualquer estilo, as mudanças que o
  // modelo pede (citacoes/por-cima.ts; "como no estilo" não muda nada).
  const comAsRegras = estilo.importado ? comAsDatasDoVancouver(estilo.conteudo, doIdioma.csl) : aplicarRegrasNoCsl(estilo.conteudo, perfil, ligacoesDoEstilo(estilo.nome));
  // Em outro idioma (3n-3a), o estilo leva o idioma e os termos traduzidos antes das mudanças do
  // modelo, que valem por cima (as palavras pedidas vão para o bloco do idioma).
  const noIdioma = traduzido.traducao ? estiloNoIdioma(comAsRegras, doIdioma.csl, traduzido.traducao.naTabela, traduzido.traducao.dataCompleta) : comAsRegras;
  const comAsMudancas = aplicarMudancasDoModelo(noIdioma, perfil, doIdioma.csl);
  // Nos estilos do Apud, quem numera é o Apud (citacoes/numerico.ts).
  const csl = estilo.importado && perfil.ordemDosNumeros ? comOsNumerosNaOrdemDasObras(comAsMudancas) : comAsMudancas;
  return { modelo, perfil, csl, cslDoEstilo: noIdioma, idioma: doIdioma.csl, estiloImportado: estilo.importado, problemas, avisos };
}

/**
 * Trocar o modelo do trabalho, como a tela faz ("trocar o modelo",
 * TelaDoTrabalho.usarModelo): o trabalho passa a levar a cópia do modelo novo,
 * e as escolhas de cada modelo ficam guardadas pelo nome (voltar ao anterior as
 * encontra como estavam). O texto, as obras e as citações não mudam: só a norma
 * com que saem. Um modelo que não monta (sem o estilo das referências, por
 * exemplo) não entra: o erro sobe, e o trabalho continua como estava.
 *
 * A conferência ABNT ↔ APA (5g-1, src/citacoes/conferencia.test.ts) troca por
 * aqui, pelo mesmo caminho da tela.
 */
export function trocarOModelo<T extends { modelo: ModeloResolvido; ajustes: Record<string, Record<string, string>>; documento?: { dados: { idioma?: string } } }>(
  trabalho: T,
  novo: ModeloResolvido,
  estilos: Estilo[],
): { trabalho: T; norma: NormaDoTrabalho } {
  const norma = normaDoTrabalho(novo, estilos, trabalho.ajustes[novo.identificacao.nome] ?? {}, trabalho.documento?.dados.idioma);
  return { trabalho: { ...trabalho, modelo: novo }, norma };
}

/** "ABNT, revisão 10" ou "ABNT – Universidade X, revisão 2": o nome é o mesmo em toda parte (a versão da norma não entra, 17b). */
export function nomeDoModelo(modelo: ModeloResolvido): string {
  const id = modelo.identificacao;
  return `${id.nome}, revisão ${id.revisao}`;
}
