// Colar levando a obra (R6j; M-17, R3c): a citação copiada de um trabalho leva junto as obras que cita. No
// trabalho em que ela é colada, cada obra levada:
//   - é a mesma de uma obra que ele já tem (o mesmo código e os mesmos dados, a mesma obra da biblioteca, ou os
//     mesmos dados): a citação passa a apontar para essa;
//   - está na biblioteca: entra no trabalho, ligada a ela, como "Usar neste trabalho";
//   - não está em lugar nenhum: entra no trabalho e na biblioteca, como uma obra cadastrada agora.
// Sem pergunta: quem chama conta o que entrou num aviso, com "Desfazer" (tirarAsObrasColadas).

import type { Referencia } from "../documento/modelo";
import { resumoDaReferencia } from "../referencias/lista";
import { destinoDoCodigo, gravarNaBiblioteca, mesmosDados, trazerParaOTrabalho, type Biblioteca } from "./biblioteca";

export interface ObrasRecebidas {
  /** A biblioteca com as obras que entraram nela (a mesma, se nada entrou; nula, se ela não estava pronta). */
  biblioteca: Biblioteca | null;
  /** As obras que entram no trabalho, na ordem em que vieram. */
  novas: Referencia[];
  /** O código de cada obra levada que mudou de código neste trabalho (a citação colada passa a usar o novo). */
  trocas: Record<string, string>;
  /** Os códigos das obras que entraram na biblioteca agora (o "Desfazer" as tira de lá). */
  criadasNaBiblioteca: string[];
}

export interface OpcoesDeReceber {
  /** `Trabalho.criadoEm` do trabalho que recebe (a origem da obra que entra na biblioteca). */
  trabalho: string;
  agora: string;
  novoId: (existentes: string[]) => string;
  sorteio?: () => number;
}

/** O código da biblioteca a que a obra está ligada hoje (o da obra que ficou, se ela foi juntada a outra). */
function codigoDeHoje(b: Biblioteca | null, r: Referencia): string | undefined {
  const l = r.biblioteca;
  if (!l || l.soNesteTrabalho) return undefined;
  if (!b) return l.codigo;
  const d = destinoDoCodigo(b, l.codigo);
  return d.tipo === "obra" ? d.obra.codigo : d.tipo === "desconhecida" ? l.codigo : undefined;
}

/** As obras levadas pela citação colada entram no trabalho (veja o começo do arquivo). */
export function receberObrasColadas(b: Biblioteca | null, levadas: readonly Referencia[], doTrabalho: readonly Referencia[], o: OpcoesDeReceber): ObrasRecebidas {
  let biblioteca = b;
  const novas: Referencia[] = [];
  const trocas: Record<string, string> = {};
  const criadasNaBiblioteca: string[] = [];
  const vistas = new Set<string>();
  const todas = () => [...doTrabalho, ...novas];
  const apontar = (de: string, para: string) => {
    if (de !== para) trocas[de] = para;
  };
  for (const r of levadas) {
    if (vistas.has(r.id)) continue;
    vistas.add(r.id);
    const aqui = todas();
    // 1. A mesma obra, com o mesmo código: colar no mesmo trabalho (ou num que a trouxe do mesmo lugar).
    const mesmoId = aqui.find((x) => x.id === r.id);
    const codigo = codigoDeHoje(biblioteca, r);
    if (mesmoId && (mesmosDados(mesmoId, r) || (codigo && codigoDeHoje(biblioteca, mesmoId) === codigo))) continue;
    // 2. A mesma obra da biblioteca, com outro código neste trabalho.
    const ligada = codigo ? aqui.find((x) => codigoDeHoje(biblioteca, x) === codigo) : undefined;
    if (ligada) {
      apontar(r.id, ligada.id);
      continue;
    }
    // 3. Os mesmos dados (uma obra que não está na biblioteca, ou que se ligou a outra).
    const igual = aqui.find((x) => mesmosDados(x, r));
    if (igual) {
      apontar(r.id, igual.id);
      continue;
    }
    const ids = aqui.map((x) => x.id);
    // 4. Está na biblioteca: entra ligada a ela.
    const naBiblioteca = biblioteca && codigo ? destinoDoCodigo(biblioteca, codigo) : undefined;
    if (naBiblioteca?.tipo === "obra") {
      const { obra } = trazerParaOTrabalho(naBiblioteca.obra, aqui, o.novoId);
      novas.push(obra);
      apontar(r.id, obra.id);
      continue;
    }
    // 5. Não está em lugar nenhum: entra no trabalho e na biblioteca, como cadastrada agora.
    const { biblioteca: _ligacao, ...dados } = r;
    const id = ids.includes(r.id) ? o.novoId(ids) : r.id;
    let obra: Referencia = { ...dados, id };
    if (biblioteca) {
      const antes = new Set(biblioteca.obras.map((x) => x.codigo));
      const g = gravarNaBiblioteca(biblioteca, obra, { trabalho: o.trabalho, doTrabalho: aqui, agora: o.agora, sorteio: o.sorteio });
      biblioteca = g.biblioteca;
      obra = g.obra;
      const c = obra.biblioteca?.codigo;
      if (c && !antes.has(c)) criadasNaBiblioteca.push(c);
    }
    novas.push(obra);
    apontar(r.id, obra.id);
  }
  return { biblioteca, novas, trocas, criadasNaBiblioteca };
}

/**
 * O "Desfazer" do aviso: as obras que entraram na biblioteca pelo colar saem dela, sem ir para as apagadas (elas
 * nunca existiram para os outros trabalhos).
 */
export function tirarAsObrasColadas(b: Biblioteca, codigos: readonly string[]): Biblioteca {
  if (!codigos.length) return b;
  const sai = new Set(codigos);
  const obras = b.obras.filter((x) => !sai.has(x.codigo));
  return obras.length === b.obras.length ? b : { ...b, obras };
}

/**
 * O aviso do colar (R6j): o que entrou. Uma obra é dita pelo autor e o ano ("Silva (2019)"); várias, pela conta.
 * Nulo se nenhuma obra entrou (colar no mesmo trabalho, ou as obras já estavam nele).
 */
export function avisoDasObrasColadas(novas: readonly Referencia[], criadasNaBiblioteca: readonly string[]): string | null {
  if (!novas.length) return null;
  const onde = criadasNaBiblioteca.length ? " neste trabalho e na Biblioteca" : " neste trabalho";
  if (novas.length === 1) {
    const r = resumoDaReferencia(novas[0]);
    return `A obra ${r.autores} (${r.ano}) entrou${onde}.`;
  }
  return `${novas.length} obras entraram${onde}.`;
}
