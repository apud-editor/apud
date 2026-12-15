// A biblioteca de referências da pessoa (etapa 5e; ideia 5 da decisão 37).
//
// As obras de todos os trabalhos num lugar só do computador
// (Documentos\Apud\Arquivos do Apud\Biblioteca.apudbiblioteca; escolha do Francisco, 02/12/2026).
// Cada trabalho continua levando a CÓPIA inteira das obras que usa (abre igual
// em outro computador, e o PDF não depende da biblioteca); a cópia fica ligada
// à obra da biblioteca pelo código dela (Referencia.biblioteca).
//
// As escolhas do Francisco (02/12/2026):
//   - mudar a obra num trabalho muda a biblioteca, e os outros trabalhos que a
//     usam perguntam ao abrir, como em "o modelo mudou" (atualizar ou manter a
//     deste trabalho), e lembram a resposta;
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

import type { Referencia } from "../documento/modelo";
import { buscarReferencias, ordenarParaGaveta } from "../referencias/lista";
import { chaveLivre, chavesLegiveis, comChave } from "../referencias/chave";
import { guardarIndice, indiceDe, type IndiceDasMarcas } from "./mesma-obra";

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
}

export const BIBLIOTECA_VAZIA: Biblioteca = { obras: [] };

/** O que a biblioteca precisa saber de um trabalho. */
export interface TrabalhoParaABiblioteca {
  /** `Trabalho.criadoEm`; vazio num arquivo muito antigo (aí só os dados idênticos ligam). */
  criadoEm: string;
  referencias: readonly Referencia[];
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
  const x = ordenado({ ...a, id: undefined, biblioteca: undefined }) as Record<string, unknown>;
  const y = ordenado({ ...b, id: undefined, biblioteca: undefined }) as Record<string, unknown>;
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).sort();
}

/** A obra como a biblioteca a guarda: o `id` é o código da biblioteca, e não há ligação. */
function paraABiblioteca(r: Referencia, codigo: string): Referencia {
  const { biblioteca: _ligacao, ...dados } = structuredClone(r);
  return { ...dados, id: codigo };
}

/** A obra da biblioteca como um trabalho a guarda: o `id` do trabalho e a ligação. */
export function paraOTrabalho(o: ObraDaBiblioteca, id: string): Referencia {
  return { ...structuredClone(o.obra), id, biblioteca: { codigo: o.codigo, revisao: o.revisao } };
}

export function obraDaBiblioteca(b: Biblioteca, codigo: string): ObraDaBiblioteca | undefined {
  return b.obras.find((o) => o.codigo === codigo);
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

/**
 * A obra da biblioteca com os mesmos dados, entre as que o trabalho ainda não usa. A obra sem
 * chave legível (cadastrada agora, ou de antes da 5f) é idêntica à da biblioteca que só difere
 * na chave: a chave é dada pela biblioteca (5f-1a). Desde a R0c-3, as candidatas são as que a
 * regra de "mesma obra" diz que são a mesma (mesma-obra.ts), achadas pelo índice das marcas:
 * dados iguais têm as mesmas marcas.
 */
function identica(b: Biblioteca, r: Referencia, jaUsadas: ReadonlySet<string>, indice: IndiceDasMarcas = indiceDe(b)): ObraDaBiblioteca | undefined {
  const dados = dadosDaObra(r);
  const semChave = (o: Referencia) => (r.chave === undefined && o.chave !== undefined ? { ...o, chave: undefined } : o);
  return indice.candidatasAIdentica(b.obras, r).find((o) => !jaUsadas.has(o.codigo) && dadosDaObra(semChave(o.obra)) === dados);
}

/**
 * A cópia do trabalho é a versão que ele decidiu manter (R0c-3, B-D2): quando a pessoa escolhe
 * "manter a versão deste trabalho", a biblioteca guarda, entre as origens da obra, a impressão dos
 * dados da cópia e a revisão que o trabalho viu. Enquanto a cópia e a biblioteca continuam assim,
 * a cópia não volta para a biblioteca (ao abrir nem ao gravar sem mudar) e o trabalho não pergunta.
 */
function mantidaPeloTrabalho(o: ObraDaBiblioteca, trabalho: string, r: Referencia): boolean {
  if (!trabalho || !r.biblioteca || r.biblioteca.revisao !== o.revisao || !o.origens?.length) return false;
  const dados = impressaoDosDados(r);
  return o.origens.some((x) => x.trabalho === trabalho && x.obra === r.id && x.dados === dados && x.revisao === o.revisao);
}

const codigosLigados = (referencias: readonly Referencia[], fora?: string): Set<string> =>
  new Set(referencias.filter((r) => r.id !== fora && r.biblioteca).map((r) => r.biblioteca!.codigo));

// ---------------------------------------------------------------------------
// Um trabalho grava uma obra

export interface OpcoesDeGravar {
  /** `Trabalho.criadoEm` do trabalho que grava (para a origem). */
  trabalho: string;
  /** As outras obras do trabalho, para a obra nova não se ligar a uma que ele já usa. */
  doTrabalho: readonly Referencia[];
  agora: string;
  sorteio?: () => number;
}

/** A cópia do trabalho passa para a biblioteca, com uma revisão acima das duas que se conhecem. */
function empurrar(b: Biblioteca, r: Referencia, atual: ObraDaBiblioteca, agora: string): { biblioteca: Biblioteca; obra: Referencia } {
  const revisao = Math.max(atual.revisao, r.biblioteca?.revisao ?? 0) + 1;
  const nova: ObraDaBiblioteca = { ...atual, revisao, modificadaEm: agora, obra: paraABiblioteca(r, atual.codigo) };
  return { biblioteca: trocar(b, nova), obra: { ...r, biblioteca: { codigo: atual.codigo, revisao } } };
}

/**
 * A obra sem ligação: a idêntica que o trabalho ainda não usa, ou uma obra nova na biblioteca.
 * Com `cadastro` (a pessoa cadastrou a obra agora, 5f-1a), a obra nova ganha a chave legível
 * (`silva2020`), que vai também para a cópia do trabalho. A obra de antes, que entra ao abrir
 * um trabalho, entra como está: ganhar a chave só na biblioteca faria os trabalhos perguntarem
 * "as obras mudaram".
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
      // A chave da biblioteca vem junto (5f-1a): sem ela, as duas cópias ficariam diferentes.
      obra: { ...r, ...(r.chave === undefined && igual.obra.chave !== undefined ? { chave: igual.obra.chave } : {}), biblioteca: { codigo: igual.codigo, revisao: igual.revisao } },
    };
  }
  const codigo = novoCodigoDaBiblioteca(
    b.obras.map((o) => o.codigo),
    sorteio,
  );
  const nova = cadastro ? comChave(r, todasAsObras(b)) : r;
  const { biblioteca, obra } = criar(b, nova, codigo, 1, agora, origemDe(trabalho, nova, 1));
  indice?.acrescentar(obra.obra);
  return { biblioteca, obra: { ...nova, biblioteca: { codigo: obra.codigo, revisao: obra.revisao } } };
}

/** As obras da biblioteca, na ordem do cadastro (a das chaves calculadas). */
const todasAsObras = (b: Biblioteca): Referencia[] => b.obras.map((o) => o.obra);

/**
 * A obra cadastrada ou mudada num trabalho vai para a biblioteca (escolha do
 * Francisco: mudar num trabalho muda a biblioteca). Devolve a biblioteca nova
 * e a obra do trabalho com a ligação (o `id` do trabalho não muda).
 *   - ligada a uma obra da biblioteca: com dados novos, a obra da biblioteca
 *     muda e sobe a revisão (os outros trabalhos vão perguntar); com os mesmos,
 *     nada muda. Se a obra não está na biblioteca (outro computador, ou a
 *     biblioteca foi refeita), volta para ela com o mesmo código;
 *   - sem ligação: liga-se à obra idêntica que o trabalho ainda não usa, ou
 *     entra como obra nova.
 */
export function gravarNaBiblioteca(b: Biblioteca, r: Referencia, opcoes: OpcoesDeGravar): { biblioteca: Biblioteca; obra: Referencia } {
  const { trabalho, doTrabalho, agora, sorteio } = opcoes;
  if (!r.biblioteca) return ligarOuCriar(b, r, trabalho, codigosLigados(doTrabalho, r.id), agora, sorteio, true);
  const atual = obraDaBiblioteca(b, r.biblioteca.codigo);
  if (!atual) {
    const { biblioteca, obra } = criar(b, r, r.biblioteca.codigo, r.biblioteca.revisao, agora, null);
    return { biblioteca, obra: { ...r, biblioteca: { codigo: obra.codigo, revisao: obra.revisao } } };
  }
  if (mesmosDados(atual.obra, r)) {
    return r.biblioteca.revisao === atual.revisao ? { biblioteca: b, obra: r } : { biblioteca: b, obra: { ...r, biblioteca: { codigo: atual.codigo, revisao: atual.revisao } } };
  }
  // A versão que o trabalho decidiu manter, gravada de novo sem mudar: não é uma mudança.
  if (mantidaPeloTrabalho(atual, trabalho, r)) return { biblioteca: b, obra: r };
  return empurrar(b, r, atual, agora);
}

// ---------------------------------------------------------------------------
// Um trabalho abre

/** Uma obra do trabalho que mudou na biblioteca desde a última vez que o trabalho a viu. */
export interface ObraQueMudou {
  /** O código da obra no trabalho. */
  obra: string;
  /** A obra como está na biblioteca agora. */
  naBiblioteca: ObraDaBiblioteca;
  /** Os campos que diferem da cópia do trabalho ("titulo", "paginas", "publicacao"...). */
  campos: string[];
}

/**
 * As obras do trabalho que mudaram na biblioteca: ligadas, com uma revisão mais
 * nova na biblioteca e outros dados. Uma revisão mais nova com os mesmos dados
 * não pergunta nada (ligarAoAbrir só sobe a revisão).
 */
export function oQueMudouNaBiblioteca(b: Biblioteca, referencias: readonly Referencia[]): ObraQueMudou[] {
  const saida: ObraQueMudou[] = [];
  for (const r of referencias) {
    if (!r.biblioteca) continue;
    const o = obraDaBiblioteca(b, r.biblioteca.codigo);
    if (!o || o.revisao <= r.biblioteca.revisao || mesmosDados(o.obra, r)) continue;
    saida.push({ obra: r.id, naBiblioteca: o, campos: camposDiferentes(r, o.obra) });
  }
  return saida;
}

/**
 * Ao abrir um trabalho, as obras dele se ligam à biblioteca (só na memória: a
 * ligação vai para o arquivo na próxima vez que o trabalho for salvo, e abrir
 * de novo antes disso liga do mesmo jeito):
 *   - a obra já ligada continua. Se não está na biblioteca, volta para ela com
 *     o mesmo código. Com os mesmos dados, a ligação acompanha a revisão da
 *     biblioteca. Com outros dados e a biblioteca mais nova, o trabalho vai
 *     perguntar; com outros dados e a cópia do trabalho mais nova (mudada
 *     noutro computador, ou quando a biblioteca não abriu), a cópia passa para
 *     a biblioteca, como qualquer mudança feita num trabalho;
 *   - a obra sem ligação se liga pela origem (o trabalho e o código dela, de
 *     quando a biblioteca a leu), com a revisão que o trabalho viu; depois, a
 *     uma obra idêntica que o trabalho ainda não usa; senão, entra na
 *     biblioteca como obra nova.
 * Devolve a biblioteca, as obras do trabalho (o mesmo objeto quando nada muda)
 * e as que mudaram na biblioteca, para o trabalho perguntar.
 */
export function ligarAoAbrir(
  b: Biblioteca,
  t: TrabalhoParaABiblioteca,
  agora: string,
  sorteio?: () => number,
): { biblioteca: Biblioteca; referencias: readonly Referencia[]; mudaram: ObraQueMudou[] } {
  let biblioteca = b;
  let mudouAlguma = false;
  const usadas = codigosLigados(t.referencias);
  // As marcas da biblioteca, montadas uma vez e acompanhando cada obra que entra ou muda (A-M1).
  const indice = indiceDe(b).copia();
  /** A obra ligada, conferida com a biblioteca (os casos do comentário acima). */
  const conferida = (r: Referencia & { biblioteca: NonNullable<Referencia["biblioteca"]> }): Referencia => {
    const o = obraDaBiblioteca(biblioteca, r.biblioteca.codigo);
    if (!o) {
      biblioteca = criar(biblioteca, r, r.biblioteca.codigo, r.biblioteca.revisao, agora, null).biblioteca;
      indice.acrescentar(r);
      return r;
    }
    if (mesmosDados(o.obra, r)) return o.revisao === r.biblioteca.revisao ? r : { ...r, biblioteca: { codigo: o.codigo, revisao: o.revisao } };
    if (o.revisao > r.biblioteca.revisao) return r; // a biblioteca é mais nova: o trabalho pergunta
    if (mantidaPeloTrabalho(o, t.criadoEm, r)) return r; // a pessoa manteve a versão deste trabalho (B-D2)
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
    if (r.biblioteca) {
      saida = conferida(r as Referencia & { biblioteca: NonNullable<Referencia["biblioteca"]> });
    } else {
      const veio = pelaOrigem(biblioteca, t.criadoEm, r);
      if (veio && !usadas.has(veio.obra.codigo)) {
        usadas.add(veio.obra.codigo);
        saida = conferida({ ...r, biblioteca: { codigo: veio.obra.codigo, revisao: Math.max(1, veio.origem.revisao) } });
      } else {
        const g = ligarOuCriar(biblioteca, r, t.criadoEm, usadas, agora, sorteio, false, indice);
        biblioteca = g.biblioteca;
        usadas.add(g.obra.biblioteca!.codigo);
        saida = g.obra;
      }
    }
    if (saida !== r) mudouAlguma = true;
    return saida;
  });
  const lista = mudouAlguma ? referencias : t.referencias;
  guardarIndice(biblioteca, indice);
  return { biblioteca, referencias: lista, mudaram: oQueMudouNaBiblioteca(biblioteca, lista) };
}

/**
 * A resposta da pessoa às obras que mudaram na biblioteca: as de `atualizar`
 * (pelo código do trabalho) passam a ter os dados da biblioteca; as outras
 * ficam como estão. Nas duas, a ligação sobe para a revisão de agora: o
 * trabalho não pergunta de novo até a obra mudar outra vez (como as recusadas
 * de "o modelo mudou"). Desde a R0c-3 (B-D2), a biblioteca guarda a versão que
 * o trabalho (`trabalho`, `Trabalho.criadoEm`) manteve, para ela não voltar
 * para a biblioteca na próxima vez que o trabalho abrir.
 */
export function decidirAsMudancas(
  b: Biblioteca,
  trabalho: string,
  referencias: readonly Referencia[],
  atualizar: ReadonlySet<string>,
): { biblioteca: Biblioteca; referencias: Referencia[] } {
  const mudaram = new Map(oQueMudouNaBiblioteca(b, referencias).map((m) => [m.obra, m.naBiblioteca]));
  let biblioteca = b;
  const saida = referencias.map((r) => {
    const o = mudaram.get(r.id);
    if (!o) return r;
    if (atualizar.has(r.id)) return paraOTrabalho(o, r.id);
    const mantida = { ...r, biblioteca: { codigo: o.codigo, revisao: o.revisao } };
    const atual = obraDaBiblioteca(biblioteca, o.codigo) ?? o;
    biblioteca = trocar(biblioteca, comOrigem(atual, origemDe(trabalho, mantida, o.revisao)));
    return mantida;
  });
  return { biblioteca, referencias: saida };
}

// ---------------------------------------------------------------------------
// A primeira abertura: as obras dos trabalhos que já existem

/**
 * As obras dos trabalhos que já existem entram na biblioteca (escolha do
 * Francisco: todas, na primeira abertura do Apud com a biblioteca). Os
 * trabalhos não mudam: cada obra guarda de onde veio (a origem), para se
 * ligar quando o trabalho abrir. As obras idênticas viram uma só; as parecidas
 * ficam duas. Uma obra já ligada (um trabalho de outro computador) entra com o
 * código e a revisão da ligação, se a biblioteca ainda não a tem.
 */
export function trazerOsTrabalhos(b: Biblioteca, trabalhos: readonly TrabalhoParaABiblioteca[], agora: string, sorteio?: () => number): Biblioteca {
  let biblioteca = b;
  // As marcas da biblioteca, montadas uma vez e acompanhando cada obra que entra (A-M1).
  const indice = indiceDe(b).copia();
  for (const t of trabalhos) {
    const usadas = codigosLigados(t.referencias);
    for (const r of t.referencias) {
      if (r.biblioteca) {
        if (!obraDaBiblioteca(biblioteca, r.biblioteca.codigo)) {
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

/** A obra da biblioteca a que uma obra do trabalho corresponde: pela ligação, pela origem ou pelos dados idênticos. */
export function codigoNaBiblioteca(b: Biblioteca, trabalho: string, r: Referencia): string | undefined {
  if (r.biblioteca) return r.biblioteca.codigo;
  const veio = pelaOrigem(b, trabalho, r);
  if (veio) return veio.obra.codigo;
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
  const tem = doTrabalho.find((r) => r.biblioteca?.codigo === o.codigo);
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
 * revisão (os trabalhos que a usam perguntam ao abrir, como quando a mudança
 * vem de outro trabalho); com os mesmos dados, nada muda.
 */
export function mudarNaBiblioteca(b: Biblioteca, codigo: string, r: Referencia, agora: string): Biblioteca {
  const atual = obraDaBiblioteca(b, codigo);
  if (!atual || mesmosDados(atual.obra, r)) return b;
  return trocar(b, { ...atual, revisao: atual.revisao + 1, modificadaEm: agora, obra: paraABiblioteca(r, codigo) });
}

/** A obra sai da biblioteca. Quem decide se pode (nenhum trabalho a usa) é a tela: um trabalho que ainda a tem a traz de volta ao abrir. */
export function apagarDaBiblioteca(b: Biblioteca, codigo: string): Biblioteca {
  return b.obras.some((o) => o.codigo === codigo) ? { ...b, obras: b.obras.filter((o) => o.codigo !== codigo) } : b;
}
