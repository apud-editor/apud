// As obras trazidas de fora entram na biblioteca da pessoa (parte 5f-2a; ideia 5 da decisão 37).
//
// Escolha do Francisco (05/12/2026): a obra que já está na biblioteca não se duplica. A obra da
// biblioteca fica como está, e a tela diz "já está na biblioteca"; a pessoa ainda pode trazer a
// nova assim mesmo (`tambem`). Desde a R0c-3 (A-D2 = B-D6), com um trabalho aberto (a gaveta), a
// obra que já está entra no trabalho ligada à da biblioteca, sem duplicar ("usar a que já está",
// escolha do Claude). A regra de "mesma obra" é a de src/biblioteca/mesma-obra.ts (DOI; ISBN só da
// obra inteira; título, primeiro autor e ano com o mesmo tipo e volume). Duas obras iguais no mesmo
// arquivo também contam: a segunda é repetida.

import { novoIdDeReferencia, type Referencia } from "../documento/modelo";
import { cadastroEmLote, paraOTrabalho, trazerParaOTrabalho, type Biblioteca, type CadastroEmLote, type ObraDaBiblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";

export interface ObraRepetida {
  /** A posição da obra na lista trazida (a primeira é 0). */
  indice: number;
  obra: Referencia;
  /** A obra que já estava na biblioteca (ou que entrou antes, do mesmo arquivo). */
  naBiblioteca: ObraDaBiblioteca;
}

export interface ResultadoDeTrazer {
  biblioteca: Biblioteca;
  /** As obras que entraram, na ordem da lista trazida. */
  novas: ObraDaBiblioteca[];
  /** A posição de cada uma de `novas` na lista trazida. */
  indicesDasNovas: number[];
  repetidas: ObraRepetida[];
}

export interface OpcoesDeTrazerParaABiblioteca {
  /** As posições das repetidas que a pessoa quer trazer assim mesmo, como obras novas. */
  tambem?: ReadonlySet<number>;
  sorteio?: () => number;
}

/** A chave que veio de fora vale quando nenhuma outra obra da biblioteca a usa; senão, a obra ganha outra. */
const comAChaveLivre = (lote: CadastroEmLote, obra: Referencia): Referencia => (obra.chave && lote.temAChave(obra.chave) ? { ...obra, chave: undefined } : obra);

/**
 * As obras trazidas de fora entram na biblioteca: as novas ganham o código e a chave legível
 * (cadastrarNaBiblioteca); a chave que veio de fora vale quando nenhuma outra obra a usa. As que já
 * estão ficam de fora, com a obra da biblioteca ao lado, a menos que a pessoa as queira também.
 * As marcas, os códigos e as chaves da biblioteca são montados uma vez (`cadastroEmLote`, A-M1).
 */
export function trazerParaABiblioteca(b: Biblioteca, obras: readonly Referencia[], agora: string, opcoes: OpcoesDeTrazerParaABiblioteca = {}): ResultadoDeTrazer {
  const lote = cadastroEmLote(b, agora, opcoes.sorteio);
  const novas: ObraDaBiblioteca[] = [];
  const indicesDasNovas: number[] = [];
  const repetidas: ObraRepetida[] = [];
  obras.forEach((obra, indice) => {
    const igual = lote.mesma(obra);
    if (igual && !opcoes.tambem?.has(indice)) {
      repetidas.push({ indice, obra, naBiblioteca: igual });
      return;
    }
    novas.push(lote.cadastrar(comAChaveLivre(lote, obra)));
    indicesDasNovas.push(indice);
  });
  return { biblioteca: lote.biblioteca(), novas, indicesDasNovas, repetidas };
}

/**
 * As obras que acabaram de entrar na biblioteca e entram também no trabalho aberto (trazer pela gaveta,
 * escolha do Francisco, 06/12/2026): a cópia de cada uma, ligada à da biblioteca e com um código que não
 * repete o das outras do trabalho (nem o das que entram junto).
 */
export function paraOTrabalhoDasTrazidas(novas: readonly ObraDaBiblioteca[], doTrabalho: readonly Referencia[], novoId: (existentes: string[]) => string = novoIdDeReferencia): Referencia[] {
  const todas = [...doTrabalho];
  const entram: Referencia[] = [];
  for (const o of novas) {
    const { obra, nova } = trazerParaOTrabalho(o, todas, novoId);
    if (!nova) continue;
    todas.push(obra);
    entram.push(obra);
  }
  return entram;
}

/** O que a conta de trazer deixou: quantas obras entraram, quantas já estavam, e as cópias que entram no trabalho. */
export interface DepoisDeTrazer {
  /** As obras novas na biblioteca. */
  entraram: number;
  /** As que já estavam na biblioteca e entraram no trabalho aberto, ligadas a ela (sem duplicar). */
  ligadas: number;
  /** As que já estavam e ficaram de fora (no Painel; na gaveta, as que o trabalho já tinha). */
  jaEstavam: number;
  /** As obras que entram também no trabalho aberto, na ordem da lista (vazio no Painel, que só trabalha com a biblioteca). */
  noTrabalho: Referencia[];
}

/**
 * Faz as obras trazidas entrarem na biblioteca da pessoa (a conta de `trazerParaABiblioteca`, gravada pela loja)
 * e, quando há um trabalho aberto (`doTrabalho`), devolve as cópias que entram nele: as novas e, desde a R0c-3
 * (A-D2 = B-D6), as que já estavam na biblioteca ("usar a que já está"), ligadas à obra de lá, cada uma com um
 * código livre no trabalho (`trazerParaOTrabalho`). A que o trabalho já tem não entra de novo. Nulo quando a
 * biblioteca não está pronta (não abriu): nada entra.
 */
export function trazerParaALoja(
  loja: Pick<LojaDaBiblioteca, "mudar">,
  obras: readonly Referencia[],
  tambem: ReadonlySet<number>,
  doTrabalho?: readonly Referencia[],
  agora = new Date().toISOString(),
): DepoisDeTrazer | null {
  const feito = loja.mudar((b) => {
    const r = trazerParaABiblioteca(b, obras, agora, { tambem });
    return { biblioteca: r.biblioteca, valor: r };
  });
  if (!feito) return null;
  const { novas, indicesDasNovas, repetidas } = feito.valor;
  if (!doTrabalho) return { entraram: novas.length, ligadas: 0, jaEstavam: repetidas.length, noTrabalho: [] };
  const naOrdem = new Map<number, { obra: ObraDaBiblioteca; nova: boolean }>();
  novas.forEach((obra, k) => naOrdem.set(indicesDasNovas[k], { obra, nova: true }));
  for (const r of repetidas) naOrdem.set(r.indice, { obra: r.naBiblioteca, nova: false });
  const todas = [...doTrabalho];
  const noTrabalho: Referencia[] = [];
  let ligadas = 0;
  let jaEstavam = 0;
  for (const indice of [...naOrdem.keys()].sort((x, y) => x - y)) {
    const { obra, nova } = naOrdem.get(indice)!;
    const t = trazerParaOTrabalho(obra, todas, novoIdDeReferencia);
    if (!t.nova) {
      if (!nova) jaEstavam++;
      continue;
    }
    todas.push(t.obra);
    noTrabalho.push(t.obra);
    if (!nova) ligadas++;
  }
  return { entraram: novas.length, ligadas, jaEstavam, noTrabalho };
}

/**
 * As obras de um trabalho novo que veio de um arquivo (as citações do Pandoc ligadas ao .bib, 16c; as do Zotero e
 * do Mendeley num .docx ou .odt, 16b e 16e) entram na biblioteca da pessoa pelo mesmo caminho de trazer um .bib: a
 * obra que já está na biblioteca (a regra de mesma-obra.ts) não se repete. Nos dois casos, a cópia do trabalho fica
 * ligada à da biblioteca e continua com o código que as citações do trabalho usam. Nulo quando a biblioteca não está pronta.
 */
export function ligarAsObrasDoTrabalhoNovo(loja: Pick<LojaDaBiblioteca, "mudar">, obras: readonly Referencia[], agora = new Date().toISOString()): Referencia[] | null {
  const feito = loja.mudar((b) => {
    const lote = cadastroEmLote(b, agora);
    const saida = obras.map((obra) => paraOTrabalho(lote.mesma(obra) ?? lote.cadastrar(comAChaveLivre(lote, obra)), obra.id));
    return { biblioteca: lote.biblioteca(), valor: saida };
  });
  return feito?.valor ?? null;
}
