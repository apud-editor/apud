// "Como citar" (parte 14b-2, escolha do Francisco de 07/12/2026): uma lista só
// para o jeito de citar e de montar a lista de referências. Junta o que o
// modelo oferece (autor e data e, onde a norma permite, o numérico) com os
// estilos prontos do Apud (Vancouver, IEEE; `ESTILOS_PRONTOS`). A pessoa não
// precisa saber que, por dentro, são duas regras (`sistema de chamada` e
// `estilo csl`).
//
// Por dentro, o trabalho guarda a escolha como as outras (ajustes[modelo]): o
// sistema em "sistema de chamada" e o estilo pronto em "estilo csl"
// (modelos/ajustes.ts, `AJUSTE_DO_ESTILO`). Escolher o que o modelo já faz tira
// o ajuste, e o trabalho volta a ser, byte a byte, o que era: o PDF da ida e
// volta sai igual. Combinação que não muda nada (o Vancouver num modelo que já
// usa o Vancouver) não aparece.
//
// Só conta, sem tela: roda no Node e na tela.

import type { AjustesDoTrabalho } from "../arquivos/formato";
import { ehEstiloDoApud, ESTILOS_PRONTOS, estiloPronto, type EstiloDoModelo } from "../citacoes/estilo-importado";
import { AJUSTE_DO_ESTILO, estiloEscolhido } from "../modelos/ajustes";
import { comEstiloImportado } from "../modelos/arquivo-de-modelo";
import { SISTEMAS_DE_CHAMADA } from "../modelos/citacoes";
import { LUGARES_DAS_NOTAS, NUMERACOES_DAS_NOTAS } from "../modelos/elementos";
import { chaveDaEscolha } from "../modelos/excecoes";
import { notaDaNotaDeRodape } from "../modelos/notas-das-regras";
import { tituloDoEstiloImportado } from "../modelos/galeria";
import { valorEfetivo } from "../modelos/herdar";
import { perfilDeCitacoes } from "../modelos/ponte";
import type { ModeloResolvido } from "../modelos/tipos";
import { normalizar } from "../perfis/texto";
import { comEstiloDeCima, mudarUmValor, type MudancaNoModelo } from "../modelos/editar";
import type { Modelo } from "../modelos/tipos";
import { ajustesComEscolha, escolhasDoAutor, type EscolhaDoAutor } from "./escolhas";

/** A chave da escolha na tela das Escolhas do autor (não é uma regra do modelo). */
export const CHAVE_DO_COMO_CITAR = "como citar";

/** A regra do sistema, como o .apud a guarda. */
const REGRA_DO_SISTEMA = "sistema de chamada";

/** Uma forma de citar que a pessoa pode escolher. */
export interface OpcaoDeComoCitar {
  /** "sistema:autor-data", "sistema:numérico", "estilo:ieee.csl" ou "modelo" (o estilo do próprio modelo). */
  id: string;
  /** O que a pessoa lê: "Autor e data (ABNT)", "Numérico (ABNT)", "Vancouver". */
  rotulo: string;
  /** Sistema do Apud: o valor de "sistema de chamada". */
  sistema?: string;
  /** Estilo pronto: o nome do arquivo (o valor de "estilo csl"). */
  estilo?: string;
}

export interface ComoCitar {
  opcoes: OpcaoDeComoCitar[];
  /** A opção do próprio modelo (a que não grava nada no trabalho). */
  padrao: string;
  /** A opção que vale hoje neste trabalho. */
  atual: string;
}

const ROTULO_DO_SISTEMA: Record<string, string> = {
  [SISTEMAS_DE_CHAMADA.autorData]: "Autor e data",
  [SISTEMAS_DE_CHAMADA.numerico]: "Numérico",
  // 14d: "Notas (ABNT)" (escolha do Francisco, 07/12/2026: já aparece na 14d; o acabamento é da 14e).
  [SISTEMAS_DE_CHAMADA.notas]: "Notas",
};

/**
 * O nome da norma entre parênteses: "ABNT", "APA". Num modelo que vem de uma
 * norma (o de uma faculdade, "ABNT com Vancouver"), o da norma de onde vem; no
 * Em branco, o dele.
 */
function nomeDaNorma(modelo: ModeloResolvido): string {
  return [...modelo.cadeia].reverse().find((m) => m.versao)?.nome ?? modelo.identificacao.nome;
}

/** O sistema e o estilo do próprio modelo, sem as escolhas do trabalho. */
function doModelo(modelo: ModeloResolvido) {
  const sistema = valorEfetivo(modelo, "citacoes", REGRA_DO_SISTEMA);
  const estilo = valorEfetivo(modelo, "citacoes", "estilo csl")?.texto;
  return { sistema, estilo };
}

/**
 * As formas de citar de um modelo e a que vale no trabalho. Sem a regra do
 * estilo (um modelo que não monta), não há o que escolher: devolve undefined.
 */
export function comoCitar(modelo: ModeloResolvido, ajustes: Record<string, string> = {}): ComoCitar | undefined {
  const { sistema, estilo } = doModelo(modelo);
  if (!estilo) return undefined;
  const norma = nomeDaNorma(modelo);
  const opcoes: OpcaoDeComoCitar[] = [];
  let padrao: string;
  if (ehEstiloDoApud(estilo) && sistema) {
    // O sistema do modelo e, se a norma deixa escolher, o outro.
    const valores = sistema.situacao.tipo === "escolha" ? sistema.situacao.opcoes : [sistema.texto];
    for (const v of valores) opcoes.push({ id: `sistema:${v}`, rotulo: `${ROTULO_DO_SISTEMA[v] ?? v} (${norma})`, sistema: v });
    padrao = `sistema:${sistema.texto}`;
  } else {
    // Um estilo importado (uma revista, um estilo pronto que o modelo já usa): o estilo manda.
    const titulo = tituloDoEstiloImportado(modelo) ?? estilo;
    opcoes.push({ id: "modelo", rotulo: titulo });
    padrao = "modelo";
  }
  for (const pronto of ESTILOS_PRONTOS) if (pronto.nome !== estilo) opcoes.push({ id: `estilo:${pronto.nome}`, rotulo: pronto.titulo, estilo: pronto.nome });

  const dados = new Map(Object.entries(ajustes).map(([k, v]) => [normalizar(k), v]));
  const doEstilo = estiloEscolhido(ajustes);
  const doSistema = dados.get(normalizar(REGRA_DO_SISTEMA));
  const atual =
    (doEstilo !== undefined && opcoes.find((o) => o.estilo === doEstilo)?.id) ||
    (doSistema !== undefined && opcoes.find((o) => o.sistema === doSistema)?.id) ||
    padrao;
  return { opcoes, padrao, atual };
}

/** O sistema de chamada que vale no trabalho: o numérico do Apud (e não o de um estilo de revista). */
export function comoCitarEhNumericoDoApud(c: ComoCitar | undefined): boolean {
  return c?.opcoes.find((o) => o.id === c.atual)?.sistema === SISTEMAS_DE_CHAMADA.numerico;
}

/**
 * Os ajustes do trabalho depois de escolher uma forma de citar. Grava só o que
 * difere do modelo (as duas regras juntas) e solta a outra: a escolha é uma
 * só. As escolhas da forma do número ficam guardadas (voltar ao numérico as
 * encontra como estavam).
 */
export function ajustesComComoCitar(ajustes: AjustesDoTrabalho, norma: string, c: ComoCitar, id: string): AjustesDoTrabalho {
  const escolhida = c.opcoes.find((o) => o.id === id);
  if (!escolhida) return ajustes;
  const padrao = c.opcoes.find((o) => o.id === c.padrao);
  // O estilo pronto: "" quando a escolha não é um.
  const comEstilo = ajustesComEscolha(ajustes, norma, AJUSTE_DO_ESTILO, escolhida.estilo ?? "", "");
  // O sistema: o do modelo, quando a escolha é um estilo (o estilo manda) ou o próprio modelo.
  const sistemaDoModelo = padrao?.sistema ?? "";
  return ajustesComEscolha(comEstilo, norma, REGRA_DO_SISTEMA, escolhida.sistema ?? sistemaDoModelo, sistemaDoModelo);
}

/** As escolhas que só valem no numérico do Apud: a forma do número na chamada e na lista. */
const REGRAS_DO_NUMERO = ["citação, forma do número", "referências, forma do número"].map(normalizar);

/** As escolhas que só valem no sistema de notas do Apud (14d): a forma das notas seguintes e o autor na forma curta. */
export const REGRAS_DAS_NOTAS = ["notas, forma das seguintes", "notas, autor na forma curta", "expressões latinas", "expressões latinas, destaque"].map(normalizar);

/** O grupo "Notas" das Escolhas do autor e do Editor de modelo (14e). */
export const GRUPO_DAS_NOTAS = "Notas";

/**
 * As três propriedades da Nota de rodapé que o grupo "Notas" junta com as regras das notas (14e): a numeração, o
 * lugar e o título das notas de fim. O Painel da Nota de rodapé continua com as mesmas três: lêem e gravam a mesma coisa.
 */
const PROPRIEDADES_DAS_NOTAS = [
  { propriedade: "numeração das notas", nome: "Numeração das notas", explicacao: "Contínua no trabalho todo, como a NBR 10520:2023 pede, ou recomeçando a cada capítulo.", opcoes: Object.values(NUMERACOES_DAS_NOTAS) as string[] },
  { propriedade: "lugar das notas", nome: "Lugar das notas", explicacao: "No pé da página, no fim de cada capítulo ou no fim do trabalho (antes da lista de referências).", opcoes: Object.values(LUGARES_DAS_NOTAS) as string[] },
  { propriedade: "título das notas de fim", nome: "Título das notas de fim", explicacao: "O título do bloco de notas, quando elas saem no fim.", opcoes: [] as string[] },
];

/** O sistema de chamada que vale no trabalho é o de notas do Apud (14d). */
export function comoCitarEhNotasDoApud(c: ComoCitar | undefined): boolean {
  return c?.opcoes.find((o) => o.id === c.atual)?.sistema === SISTEMAS_DE_CHAMADA.notas;
}

/** A regra só vale num outro sistema: a do número fora do numérico, a das notas fora das notas. */
function foraDoSistema(chave: string, c: ComoCitar): boolean {
  return (!comoCitarEhNumericoDoApud(c) && REGRAS_DO_NUMERO.includes(chave)) || (!comoCitarEhNotasDoApud(c) && REGRAS_DAS_NOTAS.includes(chave));
}

/**
 * As Escolhas do autor de um trabalho (14b-2): "Como citar" em primeiro lugar
 * no lugar de "Sistema de chamada", e a forma do número (na chamada e na
 * lista) só quando o trabalho cita no numérico do Apud. Num estilo de revista,
 * o número é do estilo.
 */
export function escolhasDoTrabalho(modelo: ModeloResolvido, ajustes: Record<string, string> = {}): EscolhaDoAutor[] {
  const base = escolhasDoAutor(perfilDeCitacoes(modelo), ajustes);
  const c = comoCitar(modelo, ajustes);
  if (!c) return base;
  const resto = base.filter((e) => e.chave !== normalizar(REGRA_DO_SISTEMA) && !foraDoSistema(e.chave, c));
  const como: EscolhaDoAutor = {
    chave: CHAVE_DO_COMO_CITAR,
    nome: "Como citar",
    explicacao: "O jeito de citar no texto e de montar a lista de referências. No numérico, cada obra ganha um número na ordem em que aparece, e a lista segue essa ordem. Nas notas, a citação vira o número de uma nota de rodapé, com a referência na nota.",
    opcoes: c.opcoes.map((o) => o.id),
    padrao: c.padrao,
    atual: c.atual,
    rotulos: Object.fromEntries(c.opcoes.map((o) => [o.id, o.rotulo])),
  };
  const grupo = grupoDasNotas(modelo, ajustes, c, resto);
  const noGrupo = new Set(grupo.map((e) => e.chave));
  return [como, ...grupo, ...resto.filter((e) => !noGrupo.has(e.chave))];
}

/** O grupo "Notas" aparece com as notas do Apud (as regras e as três da Nota de rodapé) e num estilo de notas importado (só as três). */
export function temGrupoDeNotas(modelo: ModeloResolvido, c: ComoCitar): boolean {
  return comoCitarEhNotasDoApud(c) || ((c.atual === "modelo" || c.atual === ESTILO_PROPRIO) && !!perfilDeCitacoes(modelo).estiloDeNotas);
}

/** O grupo "Notas" das Escolhas do autor (14e): as regras do sistema de notas e as três propriedades da Nota de rodapé. */
function grupoDasNotas(modelo: ModeloResolvido, ajustes: Record<string, string>, c: ComoCitar, regras: EscolhaDoAutor[]): EscolhaDoAutor[] {
  if (!temGrupoDeNotas(modelo, c)) return [];
  const dados = new Map(Object.entries(ajustes).map(([k, v]) => [normalizar(k), v]));
  const dasRegras = regras.filter((e) => REGRAS_DAS_NOTAS.includes(e.chave)).map((e) => ({ ...e, grupo: GRUPO_DAS_NOTAS }));
  const daNota: EscolhaDoAutor[] = [];
  for (const p of PROPRIEDADES_DAS_NOTAS) {
    const padrao = valorEfetivo(modelo, "nota", p.propriedade)?.texto;
    if (padrao === undefined) continue;
    const chave = chaveDaEscolha("nota", p.propriedade);
    const ajustado = dados.get(normalizar(chave));
    const texto = p.opcoes.length === 0;
    const atual = ajustado !== undefined && (texto || p.opcoes.includes(ajustado)) ? ajustado : padrao;
    const lugar = daNota.find((e) => e.chave === chaveDaEscolha("nota", "lugar das notas"))?.atual;
    // O título só vale com as notas no fim.
    if (texto && lugar === LUGARES_DAS_NOTAS.pe) continue;
    const nota = notaDaNotaDeRodape(p.propriedade);
    daNota.push({ chave, nome: p.nome, explicacao: p.explicacao, opcoes: p.opcoes, padrao, atual, grupo: GRUPO_DAS_NOTAS, ...(texto ? { tipo: "texto" as const } : {}), ...(nota && !texto ? { nota } : {}) });
  }
  return [...dasRegras, ...daNota];
}

// ---------------------------------------------------------------------------
// No Editor de modelo (14b-2): a mesma lista, com o que o modelo escreve

/** A opção de um estilo que o modelo já escreve e não é um dos prontos (o de uma revista, importado). */
const ESTILO_PROPRIO = "estilo-proprio";

/**
 * "Como citar" no Editor de modelo: as formas do modelo de cima (o sistema dele
 * e os estilos prontos) e a que este modelo usa hoje. Um estilo de revista que
 * o modelo importou entra como mais uma opção, a que vale.
 */
export function comoCitarNoEditor(deCima: ModeloResolvido, modelo: ModeloResolvido): ComoCitar | undefined {
  const base = comoCitar(deCima);
  if (!base) return undefined;
  const estiloDeCima = valorEfetivo(deCima, "citacoes", "estilo csl")?.texto;
  const estiloAgora = valorEfetivo(modelo, "citacoes", "estilo csl")?.texto;
  if (!estiloAgora || estiloAgora === estiloDeCima) {
    const sistema = valorEfetivo(modelo, "citacoes", REGRA_DO_SISTEMA)?.texto;
    const id = `sistema:${sistema}`;
    return { ...base, atual: base.opcoes.some((o) => o.id === id) ? id : base.padrao };
  }
  const pronto = base.opcoes.find((o) => o.estilo === estiloAgora);
  if (pronto) return { ...base, atual: pronto.id };
  const titulo = tituloDoEstiloImportado(modelo) ?? estiloAgora;
  return { ...base, opcoes: [...base.opcoes, { id: ESTILO_PROPRIO, rotulo: titulo }], atual: ESTILO_PROPRIO };
}

/**
 * O modelo depois de escolher uma forma de citar no Editor de modelo: as duas
 * regras juntas, como no trabalho. Um estilo pronto entra como o de uma
 * revista (`comEstiloImportado`); o sistema ou o estilo do modelo de cima tira
 * o estilo que o modelo escrevia, e o sistema escolhido é escrito só se difere
 * do de cima (`mudarUmValor`).
 */
export function modeloComComoCitar(deCima: ModeloResolvido, atual: Modelo, c: ComoCitar, id: string, estilos: readonly EstiloDoModelo[]): MudancaNoModelo {
  const escolhida = c.opcoes.find((o) => o.id === id);
  if (!escolhida) return { ok: false, erro: "Essa forma de citar não existe neste modelo." };
  if (id === ESTILO_PROPRIO) return { ok: true, modelo: atual, avisos: [] };
  let m = atual;
  if (escolhida.estilo) {
    const pronto = estiloPronto(escolhida.estilo, estilos);
    if (typeof pronto === "string") return { ok: false, erro: pronto };
    m = comEstiloImportado(m, pronto);
  } else if (m.diferencas.get("citacoes")?.has("estilo csl")) m = comEstiloDeCima(m);
  const deCimaSistema = valorEfetivo(deCima, "citacoes", REGRA_DO_SISTEMA)?.texto ?? "";
  return mudarUmValor(deCima, m, "citacoes", REGRA_DO_SISTEMA, escolhida.sistema ?? deCimaSistema);
}

/**
 * As linhas do painel do Editor de modelo numa parte, com "Como citar" (14b-2): a regra "sistema de chamada" é a
 * escolha de "Como citar" (sai da lista), e a forma do número, na chamada e na lista, só aparece no numérico do
 * Apud. Nas outras partes, as linhas ficam como estão.
 */
export function linhasDaParte(id: string, linhas: readonly string[], c: ComoCitar | undefined): readonly string[] {
  if (!c) return linhas;
  // As regras das notas vão para o grupo "Notas" (`grupoDasNotasNoEditor`).
  if (id === "d-sistema") return linhas.filter((l) => l !== REGRA_DO_SISTEMA && !foraDoSistema(normalizar(l), c) && !REGRAS_DAS_NOTAS.includes(normalizar(l)));
  if (id === "g-lista") return linhas.filter((l) => !foraDoSistema(normalizar(l), c));
  return linhas;
}

/**
 * O grupo "Notas" da parte "Como citar" do Editor de modelo (14e): as regras do sistema de notas e as três da Nota
 * de rodapé, juntas. Num estilo de notas importado, só as três. Sem notas, undefined.
 */
export function grupoDasNotasNoEditor(modelo: ModeloResolvido, c: ComoCitar | undefined): { titulo: string; partes: { elemento: string; linhas: readonly string[] }[] } | undefined {
  if (!c || !temGrupoDeNotas(modelo, c)) return undefined;
  const regras = ["notas, forma das seguintes", "notas, autor na forma curta", "expressões latinas", "expressões latinas, destaque"];
  return {
    titulo: GRUPO_DAS_NOTAS,
    partes: [...(comoCitarEhNotasDoApud(c) ? [{ elemento: "citacoes", linhas: regras }] : []), { elemento: "nota", linhas: PROPRIEDADES_DAS_NOTAS.map((p) => p.propriedade) }],
  };
}
