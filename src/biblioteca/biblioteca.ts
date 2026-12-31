// A biblioteca de referências da pessoa (etapa 5e; ideia 5 da decisão 37).
//
// As obras de todos os trabalhos num lugar só do computador
// (Documentos\Apud\Arquivos do Apud\Biblioteca.apudbiblioteca; escolha do Francisco, 02/12/2026).
// Cada trabalho continua levando a CÓPIA inteira das obras que usa (abre igual
// em outro computador, e o PDF não depende da biblioteca); a cópia fica ligada
// à obra da biblioteca pelo código dela (Referencia.biblioteca).
//
// As escolhas do Francisco (02/12/2026; a primeira mudou em 13/12/2026, R3g-2):
//   - a biblioteca manda (escolha 5 de 13/12/2026, a opção D): mudar a obra num
//     trabalho, ou na Biblioteca, muda a biblioteca, e os outros trabalhos que a
//     usam recebem a correção na próxima vez que abrirem, sem pergunta. Travar
//     (a obra, ou o trabalho inteiro) é o jeito de um trabalho ficar com a cópia
//     dele. Até a R3g-2, o trabalho perguntava ("as obras mudaram") e lembrava a
//     resposta "manter a deste trabalho" na biblioteca (B-D2): essa resposta vira
//     a trava da obra, ao abrir (ligarAoAbrir);
//   - na primeira abertura do Apud com a biblioteca, as obras de todos os
//     trabalhos entram nela, sem mexer nos trabalhos; as idênticas viram uma
//     só, e as parecidas ficam duas (juntar repetidas ficou fora, Z6);
//   - a pessoa vê de onde a obra vem pelos trabalhos que a usam hoje ("usada em").
//
// Este arquivo é só conta: não lê nem grava nada (quem grava é guardada.ts) e
// nunca muda o objeto que recebe.
//
// Dois códigos, de propósito:
//   - o `id` da obra é do trabalho: as citações apontam para ele, e ele pode
//     se repetir entre trabalhos com dados diferentes (nos dois artigos de teste
//     "Aqui na rua, não", 21 das 23 obras de mesmo código estão um pouco
//     diferentes, nas aspas);
//   - o `codigo` da biblioteca não se repete: é o que liga as duas pontas.

import type { LigacaoComABiblioteca, Referencia } from "../documento/modelo";
import { obraComAFormaDe, obraSemForma } from "../documento/titulo-com-forma";
import { buscarReferencias, ordenarParaGaveta } from "../referencias/lista";
import { chaveLivre, chavesLegiveis, comChave } from "../referencias/chave";
import { guardarIndice, indiceDe, type IndiceDasMarcas } from "./mesma-obra";
import { chavesVazias, referenciaParaFormulario } from "../referencias/formulario";

/**
 * De que trabalho e de que obra dele uma obra da biblioteca veio, com os dados
 * que ela tinha lá e a revisão que esse trabalho viu.
 */
export interface OrigemDaObra {
  /** O trabalho, pela data em que foi criado (`Trabalho.criadoEm`): não muda ao renomear nem ao mover. */
  trabalho: string;
  /** O código da obra dentro daquele trabalho (`Referencia.id`). */
  obra: string;
  /**
   * A impressão digital dos dados da obra naquele trabalho (`impressaoDosDados`).
   * A data de criação não basta para saber qual é o trabalho: quem copia um
   * .apud no Windows para começar outra versão (o artigo em ABNT e o mesmo em
   * APA) tem dois trabalhos com a mesma data e os mesmos códigos, e obras um
   * pouco diferentes. A obra só se liga pela origem se ainda tem os mesmos dados.
   */
  dados: string;
  revisao: number;
}

/** Uma obra da biblioteca. */
export interface ObraDaBiblioteca {
  /** O código da obra na biblioteca, que não se repete. */
  codigo: string;
  /** Sobe a cada mudança dos dados (começa em 1). */
  revisao: number;
  cadastradaEm: string;
  modificadaEm: string;
  /** Os dados da obra, como um trabalho os guarda, com `id` igual ao código e sem a ligação. */
  obra: Referencia;
  /**
   * Os trabalhos de onde a obra veio sem a ligação gravada (os de antes da 5e,
   * lidos na primeira abertura, ou um aberto e ainda não salvo): assim, ao
   * abrir, a obra se liga a esta mesmo que ela tenha mudado entretanto.
   */
  origens?: OrigemDaObra[];
}

export interface Biblioteca {
  obras: ObraDaBiblioteca[];
  /** As obras dos trabalhos que já existiam entraram (a primeira abertura do Apud com a biblioteca). */
  trabalhosLidos?: true;
  /**
   * As obras juntadas (R3g-2): o código que saiu e o da obra que ficou. Um trabalho ligado ao
   * código que saiu passa, ao abrir, a usar a que ficou. Nunca em cadeia: juntar de novo a que
   * ficou reescreve as de antes (juntarNaBiblioteca).
   */
  juntadas?: Record<string, string>;
  /** Os códigos das obras apagadas (R3g-2): um trabalho ligado a um deles fica com a cópia, só neste trabalho. */
  apagadas?: string[];
  /**
   * As origens das obras apagadas, pelo código (R8b, linha 64 da lista final): um trabalho que ainda não tem a ligação
   * gravada (de antes da biblioteca, ou aberto e não salvo) acha a obra dele por aqui, e fica com a cópia, só nele, em vez
   * de pô-la de volta na biblioteca como obra nova. "Pôr na biblioteca" tira o código daqui (trava.ts).
   */
  origensApagadas?: Record<string, OrigemDaObra[]>;
}

export const BIBLIOTECA_VAZIA: Biblioteca = { obras: [] };

/** O que a biblioteca precisa saber de um trabalho. */
export interface TrabalhoParaABiblioteca {
  /** `Trabalho.criadoEm`; vazio num arquivo muito antigo (aí só os dados idênticos ligam). */
  criadoEm: string;
  referencias: readonly Referencia[];
  /** As obras do trabalho inteiro estão travadas (`Documento.obrasTravadasEm`, R3g-2). */
  travado?: boolean;
}

/** Um código novo para a biblioteca: "b" e 12 letras ou números, diferente dos que já existem. */
export function novoCodigoDaBiblioteca(existentes: Iterable<string>, sorteio: () => number = Math.random): string {
  const usados = existentes instanceof Set ? (existentes as ReadonlySet<string>) : new Set(existentes);
  for (;;) {
    let codigo = "b";
    for (let i = 0; i < 12; i++) codigo += Math.floor(sorteio() * 36).toString(36);
    if (!usados.has(codigo)) return codigo;
  }
}

// ---------------------------------------------------------------------------
// Os dados de uma obra

/** Os dados da obra, sem o código do trabalho e sem a ligação, numa forma que se compara (as chaves em ordem). */
export function dadosDaObra(r: Referencia): string {
  const { id: _id, biblioteca: _ligacao, ...dados } = r;
  return JSON.stringify(ordenado(dados));
}

function ordenado(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(ordenado);
  if (typeof v !== "object" || v === null) return v;
  return Object.fromEntries(
    Object.keys(v)
      .sort()
      .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
      .map((k) => [k, ordenado((v as Record<string, unknown>)[k])]),
  );
}

export const mesmosDados = (a: Referencia, b: Referencia): boolean => dadosDaObra(a) === dadosDaObra(b);

/**
 * Os dados ignorados (R11b) contam para "há algo a gravar ou a levar?" (`mesmosDados`, `dadosDaObra`): a marca passa
 * aos outros trabalhos como qualquer mudança. Para "é a mesma obra?" (`mesmaObra`), não contam: duas obras que só
 * diferem na marca são a mesma obra, e a diferença só na marca não aparece nas janelas de destravar e de juntar. A
 * aparência dos títulos (R27e-3) segue a mesma regra: o título com a fórmula e o que diz o mesmo só em texto são o mesmo.
 */
const semAMarca = (r: Referencia): Referencia => {
  const { ignorados: _ignorados, ...resto } = obraSemForma(r);
  return resto;
};
export const mesmaObra = (a: Referencia, b: Referencia): boolean => mesmosDados(semAMarca(a), semAMarca(b));

/** As marcas de "ignorado" de várias obras que continuam valendo em `r` (as dos dados ainda vazios nela), em ordem. */
export function marcasQueValem(r: Referencia, ...de: readonly Referencia[]): string[] {
  const vazias = chavesVazias(referenciaParaFormulario(r));
  return [...new Set(de.flatMap((o) => o.ignorados ?? []))].filter((k) => vazias.has(k)).sort();
}

/** Uma impressão digital curta dos dados da obra (o cyrb53, em base 36), para a origem não guardar a obra inteira de novo. */
export function impressaoDosDados(r: Referencia): string {
  const texto = dadosDaObra(r);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** A origem de uma obra de um trabalho. */
const origemDe = (trabalho: string, r: Referencia, revisao: number): OrigemDaObra => ({ trabalho, obra: r.id, dados: impressaoDosDados(r), revisao });

/** Os campos (de cima) em que duas obras diferem, em ordem: "titulo", "paginas", "publicacao"... */
export function camposDiferentes(a: Referencia, b: Referencia): string[] {
  // Os dados ignorados (R11b) e a aparência dos títulos (R27e-3) não são campos da obra: a diferença só neles não aparece.
  const x = ordenado({ ...semAMarca(a), id: undefined, biblioteca: undefined }) as Record<string, unknown>;
  const y = ordenado({ ...semAMarca(b), id: undefined, biblioteca: undefined }) as Record<string, unknown>;
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).sort();
}

/** A obra como a biblioteca a guarda: o `id` é o código da biblioteca, e não há ligação. */
function paraABiblioteca(r: Referencia, codigo: string): Referencia {
  const { biblioteca: _ligacao, ...dados } = structuredClone(r);
  return { ...dados, id: codigo };
}

/** A ligação de uma cópia que tem os mesmos dados da obra da biblioteca: a revisão e a impressão dos dados em comum (R3g-2). */
const ligacaoCom = (o: Pick<ObraDaBiblioteca, "codigo" | "revisao" | "obra">): LigacaoComABiblioteca => ({ codigo: o.codigo, revisao: o.revisao, dados: impressaoDosDados(o.obra) });

/** A obra da biblioteca como um trabalho a guarda: o `id` do trabalho e a ligação. */
export function paraOTrabalho(o: ObraDaBiblioteca, id: string): Referencia {
  return { ...structuredClone(o.obra), id, biblioteca: ligacaoCom(o) };
}

export function obraDaBiblioteca(b: Biblioteca, codigo: string): ObraDaBiblioteca | undefined {
  return b.obras.find((o) => o.codigo === codigo);
}

/**
 * Para onde um código de obra aponta hoje (R3g-2): a obra (a própria, ou a que ficou quando ela
 * foi juntada a outra), "apagada" (ela, ou a que ficou, saiu da biblioteca) ou "desconhecida"
 * (a biblioteca nunca a teve: um trabalho de outro computador, ou a biblioteca foi refeita).
 */
export type DestinoDoCodigo = { tipo: "obra"; obra: ObraDaBiblioteca } | { tipo: "apagada" } | { tipo: "desconhecida" };

export function destinoDoCodigo(b: Biblioteca, codigo: string): DestinoDoCodigo {
  let atual = codigo;
  // As juntadas nunca ficam em cadeia (juntarNaBiblioteca), mas um arquivo mexido à mão poderia ter uma volta.
  for (let passos = 0; passos <= (b.obras.length + Object.keys(b.juntadas ?? {}).length); passos++) {
    const o = obraDaBiblioteca(b, atual);
    if (o) return { tipo: "obra", obra: o };
    if (b.apagadas?.includes(atual)) return { tipo: "apagada" };
    const fica = b.juntadas?.[atual];
    if (!fica) return { tipo: atual === codigo ? "desconhecida" : "apagada" };
    atual = fica;
  }
  return { tipo: "apagada" };
}

function comOrigem(o: ObraDaBiblioteca, origem: OrigemDaObra | null): ObraDaBiblioteca {
  if (!origem || !origem.trabalho) return o;
  const outras = (o.origens ?? []).filter((x) => !(x.trabalho === origem.trabalho && x.obra === origem.obra && x.dados === origem.dados));
  return { ...o, origens: [...outras, origem] };
}

const trocar = (b: Biblioteca, nova: ObraDaBiblioteca): Biblioteca => ({ ...b, obras: b.obras.map((o) => (o.codigo === nova.codigo ? nova : o)) });

function criar(b: Biblioteca, r: Referencia, codigo: string, revisao: number, agora: string, origem: OrigemDaObra | null): { biblioteca: Biblioteca; obra: ObraDaBiblioteca } {
  const obra = comOrigem({ codigo, revisao, cadastradaEm: agora, modificadaEm: agora, obra: paraABiblioteca(r, codigo) }, origem && { ...origem, revisao });
  return { biblioteca: { ...b, obras: [...b.obras, obra] }, obra };
}

/** A obra da biblioteca de onde esta obra do trabalho veio, pela origem (o trabalho, o código e os mesmos dados). */
function pelaOrigem(b: Biblioteca, trabalho: string, r: Referencia): { obra: ObraDaBiblioteca; origem: OrigemDaObra } | undefined {
  if (!trabalho) return undefined;
  const dados = impressaoDosDados(r);
  for (const o of b.obras) {
    const origem = o.origens?.find((x) => x.trabalho === trabalho && x.obra === r.id && x.dados === dados);
    if (origem) return { obra: o, origem };
  }
  return undefined;
}

/** A obra apagada da biblioteca de onde esta obra do trabalho veio, pela origem (R8b): o código dela e a origem. */
function apagadaPelaOrigem(b: Biblioteca, trabalho: string, r: Referencia): { codigo: string; origem: OrigemDaObra } | undefined {
  if (!trabalho || !b.origensApagadas) return undefined;
  const dados = impressaoDosDados(r);
  for (const [codigo, origens] of Object.entries(b.origensApagadas)) {
    const origem = origens.find((x) => x.trabalho === trabalho && x.obra === r.id && x.dados === dados);
    if (origem) return { codigo, origem };
  }
  return undefined;
}

/**
 * A obra da biblioteca com os mesmos dados, entre as que o trabalho ainda não usa. A obra sem
 * chave legível (cadastrada agora, ou de antes da 5f) é idêntica à da biblioteca que só difere
 * na chave: a chave é dada pela biblioteca (5f-1a). Desde a R0c-3, as candidatas são as que a
 * regra de "mesma obra" diz que são a mesma (mesma-obra.ts), achadas pelo índice das marcas:
 * dados iguais têm as mesmas marcas.
 */
function identica(b: Biblioteca, r: Referencia, jaUsadas: ReadonlySet<string>, indice: IndiceDasMarcas = indiceDe(b)): ObraDaBiblioteca | undefined {
  // Os dados ignorados não contam (R11b): a obra que só difere na marca é a mesma.
  const dados = dadosDaObra(semAMarca(r));
  const semChave = (o: Referencia) => (r.chave === undefined && o.chave !== undefined ? { ...o, chave: undefined } : o);
  return indice.candidatasAIdentica(b.obras, r).find((o) => !jaUsadas.has(o.codigo) && dadosDaObra(semAMarca(semChave(o.obra))) === dados);
}

/**
 * A cópia do trabalho é a versão que ele decidiu manter (R0c-3, B-D2): quando a pessoa escolhia
 * "manter a versão deste trabalho" (até a R3g-2), a biblioteca guardava, entre as origens da obra, a
 * impressão dos dados da cópia e a revisão que o trabalho viu. Desde a R3g-2, o Apud não pergunta
 * mais: ao abrir, a obra de uma ligação de antes (sem `dados`) que ainda está assim vira travada
 * (ligarAoAbrir). É a conversão da resposta, que mora na biblioteca e não no .apud.
 */
function mantidaPeloTrabalho(o: ObraDaBiblioteca, trabalho: string, r: Referencia): boolean {
  if (!trabalho || !r.biblioteca || r.biblioteca.revisao !== o.revisao || !o.origens?.length) return false;
  const dados = impressaoDosDados(r);
  return o.origens.some((x) => x.trabalho === trabalho && x.obra === r.id && x.dados === dados && x.revisao === o.revisao);
}

const codigosLigados = (referencias: readonly Referencia[], fora?: string): Set<string> =>
  new Set(referencias.filter((r) => r.id !== fora && r.biblioteca && !r.biblioteca.soNesteTrabalho).map((r) => r.biblioteca!.codigo));

/** A obra fica com a cópia deste trabalho: travada, ou num trabalho travado (R3g-2). */
const ficaComACopia = (r: Referencia, travado: boolean | undefined): boolean => !!(r.biblioteca?.travada || travado);

// ---------------------------------------------------------------------------
// Um trabalho grava uma obra

export interface OpcoesDeGravar {
  /** `Trabalho.criadoEm` do trabalho que grava (para a origem). */
  trabalho: string;
  /** As outras obras do trabalho, para a obra nova não se ligar a uma que ele já usa. */
  doTrabalho: readonly Referencia[];
  agora: string;
  sorteio?: () => number;
  /** As obras do trabalho inteiro estão travadas (`Documento.obrasTravadasEm`, R3g-2): a mudança numa obra ligada fica nele. */
  travado?: boolean;
}

/** A cópia do trabalho passa para a biblioteca, com uma revisão acima das duas que se conhecem. */
function empurrar(b: Biblioteca, r: Referencia, atual: ObraDaBiblioteca, agora: string): { biblioteca: Biblioteca; obra: Referencia } {
  const revisao = Math.max(atual.revisao, r.biblioteca?.revisao ?? 0) + 1;
  const nova: ObraDaBiblioteca = { ...atual, revisao, modificadaEm: agora, obra: paraABiblioteca(r, atual.codigo) };
  return { biblioteca: trocar(b, nova), obra: { ...r, biblioteca: ligacaoCom(nova) } };
}

/**
 * A obra sem ligação: a idêntica que o trabalho ainda não usa, ou uma obra nova na biblioteca.
 * Com `cadastro` (a pessoa cadastrou a obra agora, 5f-1a), a obra nova ganha a chave legível
 * (`silva2020`), que vai também para a cópia do trabalho. A obra de antes, que entra ao abrir
 * um trabalho, entra como está: ganhar a chave só na biblioteca mudaria a obra nos outros
 * trabalhos que a usam (até a R3g-2, eles perguntavam "as obras mudaram").
 */
function ligarOuCriar(
  b: Biblioteca,
  r: Referencia,
  trabalho: string,
  jaUsadas: ReadonlySet<string>,
  agora: string,
  sorteio?: () => number,
  cadastro = false,
  indice?: IndiceDasMarcas,
): { biblioteca: Biblioteca; obra: Referencia } {
  const igual = identica(b, r, jaUsadas, indice);
  if (igual) {
    return {
      biblioteca: trocar(b, comOrigem(igual, origemDe(trabalho, r, igual.revisao))),
      // A chave da biblioteca vem junto (5f-1a): sem ela, as duas cópias ficariam diferentes. A aparência dos títulos também
      // (R27e-3): a cópia sem ela a tiraria da biblioteca, ao abrir de novo.
      obra: { ...obraComAFormaDe(r, igual.obra), ...(r.chave === undefined && igual.obra.chave !== undefined ? { chave: igual.obra.chave } : {}), biblioteca: ligacaoCom(igual) },
    };
  }
  const codigo = novoCodigoDaBiblioteca(
    b.obras.map((o) => o.codigo),
    sorteio,
  );
  const nova = cadastro ? comChave(r, todasAsObras(b)) : r;
  const { biblioteca, obra } = criar(b, nova, codigo, 1, agora, origemDe(trabalho, nova, 1));
  indice?.acrescentar(obra.obra);
  return { biblioteca, obra: { ...nova, biblioteca: ligacaoCom(obra) } };
}

/** As obras da biblioteca, na ordem do cadastro (a das chaves calculadas). */
const todasAsObras = (b: Biblioteca): Referencia[] => b.obras.map((o) => o.obra);

/** A obra com esta ligação: a mesma obra, quando a ligação não muda (assim, quem compara vê que nada mudou). */
function comLigacao(r: Referencia, l: LigacaoComABiblioteca): Referencia {
  const a = r.biblioteca;
  const igual = a && a.codigo === l.codigo && a.revisao === l.revisao && a.dados === l.dados && a.travada === l.travada && a.soNesteTrabalho === l.soNesteTrabalho;
  return igual ? r : { ...r, biblioteca: l };
}

/**
 * A obra cadastrada ou mudada num trabalho vai para a biblioteca (escolha do
 * Francisco: mudar num trabalho muda a biblioteca, e daí os outros trabalhos
 * que a usam, quando abrirem). Devolve a biblioteca nova e a obra do trabalho
 * com a ligação (o `id` do trabalho não muda).
 *   - ligada a uma obra da biblioteca: com dados novos, a obra da biblioteca
 *     muda e sobe a revisão; com os mesmos, nada muda. A obra que a biblioteca
 *     nunca teve (outro computador, ou a biblioteca refeita) entra com o mesmo
 *     código; a juntada a outra (R3g-2) passa a ser a que ficou; a apagada fica
 *     só neste trabalho;
 *   - travada, ou num trabalho travado, ou só neste trabalho (R3g-2): a
 *     mudança fica neste trabalho, e a biblioteca não muda;
 *   - sem ligação: liga-se à obra idêntica que o trabalho ainda não usa, ou
 *     entra como obra nova (também num trabalho travado: a trava segura as
 *     correções, e não o cadastro).
 */
export function gravarNaBiblioteca(b: Biblioteca, r: Referencia, opcoes: OpcoesDeGravar): { biblioteca: Biblioteca; obra: Referencia } {
  const { trabalho, doTrabalho, agora, sorteio, travado } = opcoes;
  if (!r.biblioteca) return ligarOuCriar(b, r, trabalho, codigosLigados(doTrabalho, r.id), agora, sorteio, true);
  const ligacao = r.biblioteca;
  if (ligacao.soNesteTrabalho || ficaComACopia(r, travado)) return { biblioteca: b, obra: r };
  const destino = destinoDoCodigo(b, ligacao.codigo);
  if (destino.tipo === "apagada") return { biblioteca: b, obra: { ...r, biblioteca: { ...ligacao, soNesteTrabalho: true } } };
  if (destino.tipo === "desconhecida") {
    const { biblioteca, obra } = criar(b, r, ligacao.codigo, ligacao.revisao, agora, null);
    return { biblioteca, obra: comLigacao(r, ligacaoCom(obra)) };
  }
  const atual = destino.obra;
  // A obra que ficou, numa juntada, já é usada por outra obra deste trabalho: esta fica com a cópia, só aqui.
  if (atual.codigo !== ligacao.codigo && codigosLigados(doTrabalho, r.id).has(atual.codigo)) return { biblioteca: b, obra: { ...r, biblioteca: { ...ligacao, soNesteTrabalho: true } } };
  if (mesmosDados(atual.obra, r)) return { biblioteca: b, obra: comLigacao(r, ligacaoCom(atual)) };
  return empurrar(b, r, atual, agora);
}

// ---------------------------------------------------------------------------
// Um trabalho abre

/** Uma obra do trabalho com outros dados que a obra da biblioteca: o que "Destravar…" (etapa 6) mostra, com o antes e o depois. */
export interface ObraQueMudou {
  /** O código da obra no trabalho. */
  obra: string;
  /** A obra como está na biblioteca agora (a que ficou, se ela foi juntada a outra). */
  naBiblioteca: ObraDaBiblioteca;
  /** Os campos que diferem da cópia do trabalho ("titulo", "paginas", "publicacao"...). */
  campos: string[];
}

/**
 * As obras do trabalho cuja cópia tem outros dados que a obra da biblioteca. Desde a R3g-2, a obra
 * sem trava recebe a correção ao abrir, e sobram aqui as travadas: é o que "Destravar…" (etapa 6)
 * mostra, obra por obra. A obra só neste trabalho, e a que a biblioteca não tem, ficam de fora.
 */
export function oQueMudouNaBiblioteca(b: Biblioteca, referencias: readonly Referencia[]): ObraQueMudou[] {
  const saida: ObraQueMudou[] = [];
  for (const r of referencias) {
    if (!r.biblioteca || r.biblioteca.soNesteTrabalho) continue;
    const destino = destinoDoCodigo(b, r.biblioteca.codigo);
    // A diferença só nos dados ignorados (R11b) não é mostrada: ao destravar, a marca segue como qualquer mudança.
    if (destino.tipo !== "obra" || mesmaObra(destino.obra.obra, r)) continue;
    saida.push({ obra: r.id, naBiblioteca: destino.obra, campos: camposDiferentes(r, destino.obra.obra) });
  }
  return saida;
}

/** O que aconteceu com as obras de um trabalho ao abrir. */
export interface LigadoAoAbrir {
  biblioteca: Biblioteca;
  /** As obras do trabalho (o mesmo objeto quando nada muda). */
  referencias: readonly Referencia[];
  /** As obras (pelo código no trabalho) que receberam agora a correção da biblioteca. */
  atualizadas: string[];
  /** As obras que passaram a ficar travadas agora: os dois lados mudaram, ou a pessoa tinha mantido a versão deste trabalho. */
  travadas: string[];
  /**
   * As obras juntadas na biblioteca que o trabalho usava as duas (R6j): o código da obra que sai (no trabalho) e o
   * da que fica no lugar dela. Quem abre o trabalho troca as citações (trocarObrasNoDocumento) e tira a que sai;
   * aqui ela continua entre as referências, como veio.
   */
  trocas: Record<string, string>;
}

/**
 * Ao abrir um trabalho, as obras dele se ligam à biblioteca (só na memória: a
 * ligação vai para o arquivo na próxima vez que o trabalho for salvo, e abrir
 * de novo antes disso liga do mesmo jeito). Desde a R3g-2, a biblioteca manda,
 * e nada é perguntado:
 *   - a obra só neste trabalho continua assim. A ligada a uma obra apagada da
 *     biblioteca passa a ser só deste trabalho (fica com a cópia); a ligada a
 *     uma obra juntada a outra passa a usar a que ficou (se o trabalho já usa
 *     a que ficou por outra obra, esta vai para `trocas`: as citações passam
 *     para a outra, R6j; num trabalho ou numa obra travada, fica como está até
 *     destravar); a ligada a uma
 *     obra que a biblioteca nunca teve entra nela com o mesmo código;
 *   - a obra travada, ou num trabalho travado, fica com a cópia;
 *   - com os mesmos dados, a ligação acompanha a revisão da biblioteca;
 *   - com outros dados, a impressão dos dados em comum (`dados`, na ligação)
 *     diz quem mudou: só a biblioteca, e a cópia passa a ter os dados dela;
 *     só a cópia (mudada noutro computador, ou com a biblioteca fechada), e a
 *     cópia passa para a biblioteca, como qualquer mudança feita no trabalho;
 *     os dois (a cópia mudou noutro computador, com outra biblioteca, e a obra
 *     também mudou aqui), e a obra chega travada: nada se perde;
 *   - a ligação de antes da R3g-2, sem a impressão, decide pela revisão: a
 *     versão que a pessoa tinha mantido (B-D2) vira travada; a biblioteca mais
 *     nova (ou a obra juntada) manda; a cópia mais nova sobe;
 *   - a obra sem ligação se liga pela origem (o trabalho e o código dela, de
 *     quando a biblioteca a leu), com a revisão que o trabalho viu, e segue as
 *     regras acima. Se a origem é de uma obra apagada (R8b), ela fica com a
 *     cópia, só neste trabalho, como a ligada a uma obra apagada; depois, a uma
 *     obra idêntica que o trabalho ainda não usa; senão, entra na biblioteca
 *     como obra nova.
 */
export function ligarAoAbrir(b: Biblioteca, t: TrabalhoParaABiblioteca, agora: string, sorteio?: () => number): LigadoAoAbrir {
  let biblioteca = b;
  let mudouAlguma = false;
  const usadas = codigosLigados(t.referencias);
  /** Qual obra do trabalho usa cada código da biblioteca (para a troca da obra juntada, R6j). */
  const quemUsa = new Map(t.referencias.filter((r) => r.biblioteca && !r.biblioteca.soNesteTrabalho).map((r) => [r.biblioteca!.codigo, r.id]));
  const porId = new Map(t.referencias.map((r) => [r.id, r]));
  const atualizadas: string[] = [];
  const travadas: string[] = [];
  const trocas: Record<string, string> = {};
  // As marcas da biblioteca, montadas uma vez e acompanhando cada obra que entra ou muda (A-M1).
  const indice = indiceDe(b).copia();
  /** A obra ligada, conferida com a biblioteca (os casos do comentário acima). */
  const conferida = (r: Referencia & { biblioteca: LigacaoComABiblioteca }): Referencia => {
    const ligacao = r.biblioteca;
    if (ligacao.soNesteTrabalho) return r;
    const destino = destinoDoCodigo(biblioteca, ligacao.codigo);
    if (destino.tipo === "apagada") return { ...r, biblioteca: { ...ligacao, soNesteTrabalho: true } };
    if (destino.tipo === "desconhecida") {
      const c = criar(biblioteca, r, ligacao.codigo, ligacao.revisao, agora, null);
      biblioteca = c.biblioteca;
      indice.acrescentar(r);
      return ficaComACopia(r, t.travado) ? r : comLigacao(r, ligacaoCom(c.obra));
    }
    const o = destino.obra;
    const juntada = o.codigo !== ligacao.codigo;
    if (juntada) {
      if (usadas.has(o.codigo)) {
        // O trabalho já usa a que ficou, por outra obra (R6j): as citações desta passam para aquela, e esta sai.
        // Num trabalho travado, ou com uma das duas travada, nada é trocado até destravar (caso b): fica como está.
        const outra = quemUsa.get(o.codigo);
        const travada = t.travado || !!ligacao.travada || !!(outra && porId.get(outra)?.biblioteca?.travada);
        if (outra && outra !== r.id && !travada) trocas[r.id] = outra;
        return r;
      }
      usadas.add(o.codigo);
      quemUsa.set(o.codigo, r.id);
    }
    if (ficaComACopia(r, t.travado)) return juntada ? { ...r, biblioteca: { ...ligacao, codigo: o.codigo } } : r;
    if (mesmosDados(o.obra, r)) return comLigacao(r, ligacaoCom(o));
    let mudou: "biblioteca" | "copia" | "os dois";
    if (ligacao.dados === undefined) {
      if (mantidaPeloTrabalho(o, t.criadoEm, r)) mudou = "os dois";
      else mudou = juntada || o.revisao > ligacao.revisao ? "biblioteca" : "copia";
    } else {
      const copiaMudou = impressaoDosDados(r) !== ligacao.dados;
      const bibliotecaMudou = impressaoDosDados(o.obra) !== ligacao.dados;
      mudou = !copiaMudou ? "biblioteca" : !bibliotecaMudou ? "copia" : "os dois";
    }
    if (mudou === "biblioteca") {
      atualizadas.push(r.id);
      return paraOTrabalho(o, r.id);
    }
    if (mudou === "os dois") {
      travadas.push(r.id);
      return { ...r, biblioteca: { ...ligacao, codigo: o.codigo, travada: true } };
    }
    const e = empurrar(biblioteca, r, o, agora);
    biblioteca = e.biblioteca;
    indice.trocar(
      biblioteca.obras.findIndex((x) => x.codigo === o.codigo),
      r,
    );
    return e.obra;
  };
  const referencias = t.referencias.map((r) => {
    let saida: Referencia;
    let apagada: ReturnType<typeof apagadaPelaOrigem>;
    if (r.biblioteca) {
      saida = conferida(r as Referencia & { biblioteca: LigacaoComABiblioteca });
    } else {
      const veio = pelaOrigem(biblioteca, t.criadoEm, r);
      if (veio && !usadas.has(veio.obra.codigo)) {
        usadas.add(veio.obra.codigo);
        quemUsa.set(veio.obra.codigo, r.id);
        // A revisão que o trabalho viu, sem a impressão: as regras da ligação de antes (a versão mantida vira travada).
        saida = conferida({ ...r, biblioteca: { codigo: veio.obra.codigo, revisao: Math.max(1, veio.origem.revisao) } });
      } else if ((apagada = apagadaPelaOrigem(biblioteca, t.criadoEm, r))) {
        // A obra de onde ela veio foi apagada da biblioteca (R8b): fica com a cópia, só neste trabalho, e não volta.
        saida = { ...r, biblioteca: { codigo: apagada.codigo, revisao: Math.max(1, apagada.origem.revisao), soNesteTrabalho: true } };
      } else {
        const g = ligarOuCriar(biblioteca, r, t.criadoEm, usadas, agora, sorteio, false, indice);
        biblioteca = g.biblioteca;
        usadas.add(g.obra.biblioteca!.codigo);
        quemUsa.set(g.obra.biblioteca!.codigo, r.id);
        saida = g.obra;
      }
    }
    if (saida !== r) mudouAlguma = true;
    return saida;
  });
  guardarIndice(biblioteca, indice);
  return { biblioteca, referencias: mudouAlguma ? referencias : t.referencias, atualizadas, travadas, trocas };
}

// ---------------------------------------------------------------------------
// A primeira abertura: as obras dos trabalhos que já existem

/**
 * As obras dos trabalhos que já existem entram na biblioteca (escolha do
 * Francisco: todas, na primeira abertura do Apud com a biblioteca). Os
 * trabalhos não mudam: cada obra guarda de onde veio (a origem), para se
 * ligar quando o trabalho abrir. As obras idênticas viram uma só; as parecidas
 * ficam duas. Uma obra já ligada (um trabalho de outro computador) entra com o
 * código e a revisão da ligação, se a biblioteca nunca a teve (a apagada, a
 * juntada a outra e a só neste trabalho não entram; R3g-2).
 */
export function trazerOsTrabalhos(b: Biblioteca, trabalhos: readonly TrabalhoParaABiblioteca[], agora: string, sorteio?: () => number): Biblioteca {
  let biblioteca = b;
  // As marcas da biblioteca, montadas uma vez e acompanhando cada obra que entra (A-M1).
  const indice = indiceDe(b).copia();
  for (const t of trabalhos) {
    const usadas = codigosLigados(t.referencias);
    for (const r of t.referencias) {
      if (r.biblioteca) {
        if (!r.biblioteca.soNesteTrabalho && destinoDoCodigo(biblioteca, r.biblioteca.codigo).tipo === "desconhecida") {
          biblioteca = criar(biblioteca, r, r.biblioteca.codigo, r.biblioteca.revisao, agora, null).biblioteca;
          indice.acrescentar(r);
        }
        continue;
      }
      const veio = pelaOrigem(biblioteca, t.criadoEm, r);
      if (veio) {
        usadas.add(veio.obra.codigo);
        continue;
      }
      // A obra de onde ela veio foi apagada (R8b): não volta para a biblioteca.
      if (apagadaPelaOrigem(biblioteca, t.criadoEm, r)) continue;
      const igual = identica(biblioteca, r, usadas, indice);
      if (igual) {
        biblioteca = trocar(biblioteca, comOrigem(igual, origemDe(t.criadoEm, r, igual.revisao)));
        usadas.add(igual.codigo);
        continue;
      }
      const codigo = novoCodigoDaBiblioteca(
        biblioteca.obras.map((o) => o.codigo),
        sorteio,
      );
      biblioteca = criar(biblioteca, r, codigo, 1, agora, origemDe(t.criadoEm, r, 1)).biblioteca;
      indice.acrescentar(r);
      usadas.add(codigo);
    }
  }
  const saida = { ...biblioteca, trabalhosLidos: true as const };
  guardarIndice(saida, indice);
  return saida;
}

// ---------------------------------------------------------------------------
// A gaveta e o "@"

/**
 * A obra da biblioteca a que uma obra do trabalho corresponde: pela ligação (a obra que ficou, se
 * a dela foi juntada a outra; nenhuma, se ela é só deste trabalho), pela origem ou pelos dados idênticos.
 */
export function codigoNaBiblioteca(b: Biblioteca, trabalho: string, r: Referencia): string | undefined {
  if (r.biblioteca) {
    if (r.biblioteca.soNesteTrabalho) return undefined;
    const destino = destinoDoCodigo(b, r.biblioteca.codigo);
    return destino.tipo === "obra" ? destino.obra.codigo : destino.tipo === "desconhecida" ? r.biblioteca.codigo : undefined;
  }
  const veio = pelaOrigem(b, trabalho, r);
  if (veio) return veio.obra.codigo;
  // A obra apagada (R8b) é só deste trabalho: não é a idêntica da biblioteca.
  if (apagadaPelaOrigem(b, trabalho, r)) return undefined;
  return identica(b, r, new Set())?.codigo;
}

/** As obras da biblioteca que o trabalho ainda não tem (para a gaveta e o "@" buscarem também nelas). */
export function obrasForaDoTrabalho(b: Biblioteca, t: TrabalhoParaABiblioteca): ObraDaBiblioteca[] {
  const tem = new Set(t.referencias.map((r) => codigoNaBiblioteca(b, t.criadoEm, r)).filter((c): c is string => !!c));
  return b.obras.filter((o) => !tem.has(o.codigo));
}

/** As obras da biblioteca de fora do trabalho que combinam com a busca, na ordem da gaveta. */
export function buscarNaBiblioteca(b: Biblioteca, t: TrabalhoParaABiblioteca, consulta: string): ObraDaBiblioteca[] {
  const fora = obrasForaDoTrabalho(b, t);
  const porCodigo = new Map(fora.map((o) => [o.codigo, o]));
  return ordenarParaGaveta(
    buscarReferencias(
      fora.map((o) => o.obra),
      consulta,
    ),
  ).map((r) => porCodigo.get(r.id)!);
}

/**
 * A obra da biblioteca que entra no trabalho (quando é citada ou marcada): a
 * cópia, com um código novo do trabalho e a ligação. Se o trabalho já tem a
 * obra, devolve a que ele tem.
 */
export function trazerParaOTrabalho(o: ObraDaBiblioteca, doTrabalho: readonly Referencia[], novoId: (existentes: string[]) => string): { obra: Referencia; nova: boolean } {
  const tem = doTrabalho.find((r) => r.biblioteca?.codigo === o.codigo && !r.biblioteca.soNesteTrabalho);
  if (tem) return { obra: tem, nova: false };
  const ids = doTrabalho.map((r) => r.id);
  // O código da biblioteca já é único; serve de código do trabalho quando está livre.
  const id = ids.includes(o.codigo) ? novoId(ids) : o.codigo;
  return { obra: paraOTrabalho(o, id), nova: true };
}

/** Um trabalho, para "usada em": o nome que a pessoa vê, a data de criação e as obras. */
export interface TrabalhoComNome extends TrabalhoParaABiblioteca {
  nome: string;
}

/**
 * "Usada em" (escolha do Francisco): para cada obra da biblioteca, os nomes dos
 * trabalhos que a usam hoje, lidos dos próprios trabalhos (pela ligação, pela
 * origem ou pelos dados idênticos), em ordem alfabética.
 */
export function usadaEm(b: Biblioteca, trabalhos: readonly TrabalhoComNome[]): Map<string, string[]> {
  const saida = new Map<string, Set<string>>();
  for (const t of trabalhos) {
    for (const r of t.referencias) {
      const codigo = codigoNaBiblioteca(b, t.criadoEm, r);
      if (!codigo || !obraDaBiblioteca(b, codigo)) continue;
      if (!saida.has(codigo)) saida.set(codigo, new Set());
      saida.get(codigo)!.add(t.nome);
    }
  }
  return new Map([...saida].map(([c, nomes]) => [c, [...nomes].sort((x, y) => x.localeCompare(y, "pt-BR"))]));
}

// ---------------------------------------------------------------------------
// A pessoa mexe na biblioteca pela tela inicial (5e-5), sem trabalho aberto

/** Uma obra cadastrada direto na biblioteca. Os trabalhos só a veem quando a trazem pela gaveta. */
export function cadastrarNaBiblioteca(b: Biblioteca, r: Referencia, agora: string, sorteio?: () => number): { biblioteca: Biblioteca; obra: ObraDaBiblioteca } {
  const lote = cadastroEmLote(b, agora, sorteio);
  const obra = lote.cadastrar(r);
  return { biblioteca: lote.biblioteca(), obra };
}

/** Várias obras cadastradas direto na biblioteca, uma depois da outra (trazer um arquivo, `cadastroEmLote`). */
export interface CadastroEmLote {
  /** A obra da biblioteca (ou cadastrada antes, neste lote) que é a mesma que `r` (mesma-obra.ts), se houver. */
  mesma(r: Referencia): ObraDaBiblioteca | undefined;
  /** Uma obra da biblioteca (ou cadastrada antes, neste lote) já tem esta chave escrita. */
  temAChave(chave: string): boolean;
  /** Cadastra a obra como `cadastrarNaBiblioteca`: o código novo e a chave legível, sem repetir as das outras. */
  cadastrar(r: Referencia): ObraDaBiblioteca;
  /** A biblioteca com as obras cadastradas (a mesma, se nenhuma entrou). Chame no fim. */
  biblioteca(): Biblioteca;
}

/**
 * Um cadastro de muitas obras de uma vez (A-M1): os códigos, as chaves e as marcas da biblioteca são
 * montados uma vez e acompanham cada obra que entra, em vez de percorrer a biblioteca inteira para
 * cada obra. Dá as mesmas obras, os mesmos códigos e as mesmas chaves que `cadastrarNaBiblioteca`
 * chamada uma vez para cada obra.
 */
export function cadastroEmLote(b: Biblioteca, agora: string, sorteio?: () => number): CadastroEmLote {
  const obras = [...b.obras];
  const indice = indiceDe(b).copia();
  const codigos = new Set(b.obras.map((o) => o.codigo));
  const escritas = new Set(b.obras.map((o) => o.obra.chave).filter((c): c is string => !!c));
  /** As chaves legíveis de todas as obras (as escritas e as calculadas das que não têm), como `chavesLegiveis`. */
  let legiveis: Set<string> | null = null;
  const asLegiveis = () => (legiveis ??= new Set(Object.values(chavesLegiveis(obras.map((o) => o.obra)))));
  return {
    mesma: (r) => indice.mesmas(obras, r)[0],
    temAChave: (chave) => escritas.has(chave),
    cadastrar(r) {
      const codigo = novoCodigoDaBiblioteca(codigos, sorteio);
      const escrita = r.chave?.trim();
      const nova = escrita ? r : { ...r, chave: chaveLivre(r, asLegiveis()) };
      // A chave escrita que já é de outra obra (a calculada de uma obra sem chave) muda as calculadas: elas se refazem.
      const refazer = !!escrita && asLegiveis().has(escrita);
      const obra: ObraDaBiblioteca = { codigo, revisao: 1, cadastradaEm: agora, modificadaEm: agora, obra: paraABiblioteca(nova, codigo) };
      obras.push(obra);
      codigos.add(codigo);
      indice.acrescentar(obra.obra);
      if (obra.obra.chave) escritas.add(obra.obra.chave);
      if (refazer) legiveis = null;
      else asLegiveis().add(nova.chave!.trim());
      return obra;
    },
    biblioteca() {
      if (obras.length === b.obras.length) return b;
      const saida = { ...b, obras };
      guardarIndice(saida, indice);
      return saida;
    },
  };
}

/**
 * A obra da biblioteca editada pela tela inicial: com dados novos, sobe a
 * revisão (os trabalhos que a usam recebem a correção ao abrir, menos os que a
 * travaram; R3g-2); com os mesmos dados, nada muda.
 */
export function mudarNaBiblioteca(b: Biblioteca, codigo: string, r: Referencia, agora: string): Biblioteca {
  const atual = obraDaBiblioteca(b, codigo);
  if (!atual || mesmosDados(atual.obra, r)) return b;
  return trocar(b, { ...atual, revisao: atual.revisao + 1, modificadaEm: agora, obra: paraABiblioteca(r, codigo) });
}

/**
 * A obra sai da biblioteca, e a biblioteca lembra o código (R3g-2) e as origens dela (R8b, linha 64): um trabalho
 * que ainda a tem, pela ligação ou só pela origem (o que ainda não foi aberto e salvo desde que a biblioteca o leu),
 * fica com a cópia, só neste trabalho, e ela não volta para a biblioteca ao abrir. A tela deixa apagar a obra em uso
 * (R6j): a janela diz quantos trabalhos ficam com a cópia.
 */
export function apagarDaBiblioteca(b: Biblioteca, codigo: string): Biblioteca {
  const obra = obraDaBiblioteca(b, codigo);
  if (!obra) return b;
  const saida: Biblioteca = { ...b, obras: b.obras.filter((o) => o.codigo !== codigo), apagadas: [...(b.apagadas ?? []).filter((c) => c !== codigo), codigo] };
  if (obra.origens?.length) saida.origensApagadas = { ...b.origensApagadas, [codigo]: obra.origens };
  return saida;
}

/**
 * Duas obras viram uma ("Juntar", etapa 6; por dentro desde a R3g-2): `sai` deixa a biblioteca, e
 * a biblioteca lembra que o código dela agora é o de `fica`. Os trabalhos ligados a `sai` passam,
 * ao abrir, a usar `fica` (ligarAoAbrir: a obra travada fica como está). Com `dados` (os campos que
 * a pessoa escolheu, das duas), `fica` passa a tê-los, e sobe a revisão se mudaram. As origens de
 * `sai` (os trabalhos de antes da biblioteca) passam para `fica`. As juntadas nunca ficam em
 * cadeia: as que iam para `sai` passam a ir para `fica`. Não tem volta. Sem as duas obras, ou com
 * a mesma nas duas pontas, nada muda.
 */
export function juntarNaBiblioteca(b: Biblioteca, sai: string, fica: string, agora: string, dados?: Referencia): Biblioteca {
  const daQueSai = obraDaBiblioteca(b, sai);
  const daQueFica = obraDaBiblioteca(b, fica);
  if (!daQueSai || !daQueFica || sai === fica) return b;
  let nova: ObraDaBiblioteca = daQueFica;
  // Os dados ignorados (R11b): ficam as marcas das duas obras dos dados que continuam vazios na obra que fica.
  const juntada = dados ?? daQueFica.obra;
  const marcas = marcasQueValem(juntada, daQueFica.obra, daQueSai.obra, juntada);
  const { ignorados: _antes, ...semMarcas } = obraComAFormaDe(juntada, daQueSai.obra);
  const comMarcas: Referencia = marcas.length ? { ...semMarcas, ignorados: marcas } : semMarcas;
  if (!mesmosDados(daQueFica.obra, comMarcas)) nova = { ...nova, revisao: nova.revisao + 1, modificadaEm: agora, obra: paraABiblioteca(comMarcas, fica) };
  for (const origem of daQueSai.origens ?? []) nova = comOrigem(nova, origem);
  const juntadas = Object.fromEntries(Object.entries(b.juntadas ?? {}).map(([de, para]) => [de, para === sai ? fica : para]));
  juntadas[sai] = fica;
  const saida: Biblioteca = { ...b, obras: b.obras.filter((o) => o.codigo !== sai).map((o) => (o.codigo === fica ? nova : o)), juntadas };
  return saida;
}
