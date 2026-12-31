// Travar e destravar as obras de um trabalho, e "Pôr na biblioteca" (R6j; pendências 12 e 13 da etapa 6).
//
// A trava mora no arquivo desde a R3g-2 (`travada` na ligação da obra; `obrasTravadasEm` no trabalho), e a
// biblioteca já a respeita ao abrir e ao gravar (ligarAoAbrir, gravarNaBiblioteca). Aqui ficam as contas das
// telas: travar não tem perda (não pergunta, e tem "Desfazer"); destravar é sempre pedido pela pessoa, e só aí
// ela vê o que mudou na Biblioteca, obra por obra, e escolhe "Atualizar" ou "Continuar travada".
// Só conta: nada é lido nem gravado, e o que se recebe não muda.

import type { LigacaoComABiblioteca, Referencia } from "../documento/modelo";
import { obraComAFormaDe } from "../documento/titulo-com-forma";
import { destinoDoCodigo, impressaoDosDados, mesmaObra, novoCodigoDaBiblioteca, obraDaBiblioteca, oQueMudouNaBiblioteca, type Biblioteca, type ObraDaBiblioteca, type ObraQueMudou } from "./biblioteca";

/** A obra está travada neste trabalho: ela, ou o trabalho inteiro. */
export const obraTravada = (r: Referencia, trabalhoTravado: boolean): boolean => !!r.biblioteca && !r.biblioteca.soNesteTrabalho && (trabalhoTravado || !!r.biblioteca.travada);

/** A obra pode ser travada: está ligada a uma obra da biblioteca (a obra só neste trabalho já não recebe correções). */
export const podeTravar = (r: Referencia): boolean => !!r.biblioteca && !r.biblioteca.soNesteTrabalho;

/** A obra travada: fica com a cópia deste trabalho. Sem ligação, ou só neste trabalho, a mesma obra. */
export function travarObra(r: Referencia): Referencia {
  if (!podeTravar(r) || r.biblioteca!.travada) return r;
  return { ...r, biblioteca: { ...r.biblioteca!, travada: true } };
}

/** A escolha da pessoa, na janela "Destravar", para uma obra que mudou na Biblioteca. */
export type EscolhaAoDestravar = "atualizar" | "continuar travada";

/**
 * As obras que a janela "Destravar" mostra: as que vão ser destravadas (`quais`; todas, sem ele) e que estão
 * diferentes na Biblioteca. Nenhuma obra que mudou passa sem a pessoa ver: as outras destravam sem pergunta.
 */
export function oQueMostrarAoDestravar(b: Biblioteca, referencias: readonly Referencia[], quais?: ReadonlySet<string>): ObraQueMudou[] {
  return oQueMudouNaBiblioteca(b, quais ? referencias.filter((r) => quais.has(r.id)) : referencias);
}

/**
 * As obras destravadas (`quais`; todas, sem ele), com as escolhas da janela:
 *   - "atualizar": a obra recebe os dados da Biblioteca (a ligação continua com o código que tinha: se ele foi
 *     juntado a outro, a próxima ligação cuida da troca);
 *   - "continuar travada": a obra fica travada, e a base da ligação (`dados`) passa a ser a obra da Biblioteca de
 *     agora (pendência 12): a pessoa já viu esta versão e escolheu a dela;
 *   - sem escolha (a obra está igual à da Biblioteca): só sai a trava, com a base posta de novo.
 * A obra só neste trabalho, e a sem ligação, ficam como estão. Quem chama tira também `obrasTravadasEm`, quando
 * destrava o trabalho inteiro, e liga as obras de novo (ligarAoAbrir: as juntadas que esperavam a trava sair).
 */
export function destravarObras(b: Biblioteca, referencias: readonly Referencia[], escolhas: Readonly<Record<string, EscolhaAoDestravar>>, quais?: ReadonlySet<string>): Referencia[] {
  return referencias.map((r) => {
    if (quais && !quais.has(r.id)) return r;
    const l = r.biblioteca;
    if (!l || l.soNesteTrabalho) return r;
    const destino = destinoDoCodigo(b, l.codigo);
    if (destino.tipo !== "obra") return l.travada ? { ...r, biblioteca: semTrava(l) } : r;
    const o = destino.obra;
    const escolha = escolhas[r.id];
    if (escolha === "continuar travada") return { ...r, biblioteca: { ...l, travada: true, dados: impressaoDosDados(o.obra) } };
    // Só os dados ignorados diferentes (R11b) não é "outros dados": a cópia fica, e a marca sobe ao abrir, como uma mudança.
    if (escolha === "atualizar" || !mesmaObra(o.obra, r)) {
      // Sem escolha e com dados diferentes não acontece pela tela (a janela mostra essas); por garantia, a Biblioteca manda.
      const { biblioteca: _l, id: _id, ...dados } = structuredClone(o.obra);
      return { ...dados, id: r.id, biblioteca: { ...semTrava(l), revisao: o.revisao, dados: impressaoDosDados(o.obra) } } as Referencia;
    }
    return { ...obraComAFormaDe(r, o.obra), biblioteca: { ...semTrava(l), revisao: o.revisao, dados: impressaoDosDados(o.obra) } };
  });
}

const semTrava = (l: LigacaoComABiblioteca): LigacaoComABiblioteca => {
  const { travada: _t, ...resto } = l;
  return resto;
};

/**
 * "Pôr na biblioteca" (pendência 13; decisão do Claude no Projeto, 16/12/2026): a obra só neste trabalho volta
 * para a biblioteca **com o código de antes**, e o código sai da lista das apagadas, com as origens que ela lembrava
 * (R8b), e das juntadas (se a obra tinha ficado só neste trabalho por uma juntada de antes da R6j). Assim as citações continuam ligadas, sem mudar
 * nada no texto. Se a biblioteca já tem uma obra com esse código (outro trabalho a pôs de volta antes): com os
 * mesmos dados, a obra se liga a ela; com outros, entra com um código novo. Devolve a biblioteca e a obra ligada;
 * a obra que não é só deste trabalho volta como está.
 */
export function porNaBiblioteca(b: Biblioteca, r: Referencia, agora: string, sorteio?: () => number): { biblioteca: Biblioteca; obra: Referencia } {
  const l = r.biblioteca;
  if (!l?.soNesteTrabalho) return { biblioteca: b, obra: r };
  const existente = obraDaBiblioteca(b, l.codigo);
  if (existente && mesmaObra(existente.obra, r)) return { biblioteca: b, obra: { ...obraComAFormaDe(r, existente.obra), biblioteca: ligacaoCom(existente) } };
  const codigo = existente ? novoCodigoDaBiblioteca(b.obras.map((o) => o.codigo), sorteio) : l.codigo;
  const { biblioteca: _l, ...dados } = structuredClone(r);
  const obra: ObraDaBiblioteca = { codigo, revisao: (existente ? 0 : l.revisao) + 1, cadastradaEm: agora, modificadaEm: agora, obra: { ...dados, id: codigo } };
  const apagadas = (b.apagadas ?? []).filter((c) => c !== l.codigo);
  const juntadas = Object.fromEntries(Object.entries(b.juntadas ?? {}).filter(([de]) => de !== l.codigo));
  // As origens que a biblioteca lembrava da obra apagada (R8b) saem junto com o código.
  const origensApagadas = Object.fromEntries(Object.entries(b.origensApagadas ?? {}).filter(([de]) => de !== l.codigo));
  const biblioteca: Biblioteca = {
    ...b,
    obras: [...b.obras, obra],
    ...(b.apagadas ? { apagadas } : {}),
    ...(b.juntadas ? { juntadas } : {}),
    ...(b.origensApagadas ? { origensApagadas } : {}),
  };
  if (biblioteca.apagadas && !biblioteca.apagadas.length) delete biblioteca.apagadas;
  if (biblioteca.juntadas && !Object.keys(biblioteca.juntadas).length) delete biblioteca.juntadas;
  if (biblioteca.origensApagadas && !Object.keys(biblioteca.origensApagadas).length) delete biblioteca.origensApagadas;
  return { biblioteca, obra: { ...r, biblioteca: ligacaoCom(obra) } };
}

const ligacaoCom = (o: ObraDaBiblioteca): LigacaoComABiblioteca => ({ codigo: o.codigo, revisao: o.revisao, dados: impressaoDosDados(o.obra) });
