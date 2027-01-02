// A banca examinadora na tela (etapa 3j-2), em funções puras: os membros como a
// folha de aprovação e as Configurações › Dados os mostram, e o que cada botão
// faz com os dados ("+ Membro", "+ Orientador", subir, descer, tirar).
//
// A banca é um dado do trabalho (decisão do Francisco, 30/11/2026): escrever na
// peça da folha de aprovação ou em Configurações › Dados é escrever no mesmo
// lugar. O membro marcado como orientador não guarda o nome: ele é o do campo
// Orientador (um dado só), então editar o nome dele muda o Orientador.

import { nomeDoMembro, type DadosDoTrabalho, type MembroDaBanca } from "../documento/modelo";

/** Os campos de texto de um membro, na ordem em que a tela os mostra. */
export const PARTES_DO_MEMBRO = ["nome", "titulacao", "instituicao", "funcao"] as const;
export type ParteDoMembro = (typeof PARTES_DO_MEMBRO)[number];

/** O rótulo e a dica de cada campo do membro. */
export const ROTULO_DA_PARTE: Record<ParteDoMembro, { rotulo: string; exemplo: string }> = {
  nome: { rotulo: "Nome", exemplo: "Nome completo" },
  titulacao: { rotulo: "Titulação", exemplo: "Prof. Dr." },
  instituicao: { rotulo: "Instituição", exemplo: "Universidade" },
  funcao: { rotulo: "Função", exemplo: "Membro externo" },
};

/** Um membro como a tela o mostra: o orientador já com o nome do campo Orientador. */
export interface MembroNaTela {
  orientador: boolean;
  /** R27o-4: qual dos coorientadores (1, 2…); 0 quando não é. */
  coorientador: number;
  nome: string;
  titulacao: string;
  instituicao: string;
  funcao: string;
}

/** Os membros da banca, na ordem em que saem, para a tela escrever neles. */
export function membrosNaTela(d: DadosDoTrabalho): MembroNaTela[] {
  return (d.banca ?? []).map((m) => ({
    orientador: !!m.orientador,
    coorientador: m.coorientador ?? 0,
    nome: nomeDoMembro(d, m) ?? "",
    titulacao: m.titulacao ?? "",
    instituicao: m.instituicao ?? "",
    funcao: m.funcao ?? "",
  }));
}

/** Já há um membro que é o orientador (só pode haver um: o nome é o do campo Orientador). */
export const haOrientadorNaBanca = (d: DadosDoTrabalho) => (d.banca ?? []).some((m) => m.orientador);

/** Os dados com a banca nova; sem nenhum membro, o campo sai. */
function comBanca(d: DadosDoTrabalho, banca: MembroDaBanca[]): DadosDoTrabalho {
  const novo = { ...d };
  if (banca.length) novo.banca = banca;
  else delete novo.banca;
  return novo;
}

/** "+ Membro": um membro em branco no fim da banca. */
export function comMembroNovo(d: DadosDoTrabalho): DadosDoTrabalho {
  return comBanca(d, [...(d.banca ?? []), {}]);
}

/**
 * "+ Orientador": o membro que usa o nome do campo Orientador, no alto da
 * banca. Só um (o nome é um dado só); se já há, nada muda.
 */
export function comOrientadorNaBanca(d: DadosDoTrabalho): DadosDoTrabalho {
  if (haOrientadorNaBanca(d)) return d;
  return comBanca(d, [{ orientador: true }, ...(d.banca ?? [])]);
}

/** Os coorientadores que ainda não estão na banca (1, 2…), só os que têm nome. */
export const coorientadoresForaDaBanca = (d: DadosDoTrabalho): number[] =>
  (d.coorientadores ?? []).flatMap((c, i) => (c.trim() && !(d.banca ?? []).some((m) => m.coorientador === i + 1) ? [i + 1] : []));

/** "+ Coorientador": o membro que usa o nome do primeiro coorientador que falta, logo depois do orientador e dos outros coorientadores do alto. */
export function comCoorientadorNaBanca(d: DadosDoTrabalho): DadosDoTrabalho {
  const [qual] = coorientadoresForaDaBanca(d);
  if (!qual) return d;
  const banca = [...(d.banca ?? [])];
  const onde = banca.findIndex((m) => !m.orientador && !m.coorientador);
  banca.splice(onde < 0 ? banca.length : onde, 0, { coorientador: qual });
  return comBanca(d, banca);
}

/**
 * Tira o membro `indice` da banca. Do orientador, tira só a linha da banca: o
 * nome continua no campo Orientador, que é um dado do trabalho (a lista de
 * autores e o resto não mudam).
 */
export function semMembro(d: DadosDoTrabalho, indice: number): DadosDoTrabalho {
  const banca = d.banca ?? [];
  if (indice < 0 || indice >= banca.length) return d;
  return comBanca(
    d,
    banca.filter((_, i) => i !== indice),
  );
}

/** Sobe ou desce um membro um lugar (o último não desce, o primeiro não sobe). */
export function moverMembro(d: DadosDoTrabalho, indice: number, sentido: "cima" | "baixo"): DadosDoTrabalho {
  const banca = [...(d.banca ?? [])];
  const para = sentido === "cima" ? indice - 1 : indice + 1;
  if (indice < 0 || indice >= banca.length || para < 0 || para >= banca.length) return d;
  [banca[indice], banca[para]] = [banca[para], banca[indice]];
  return comBanca(d, banca);
}

/**
 * Escreve um campo de um membro (o texto fica como a pessoa digita; quem limpa
 * é `limparDados`, ao guardar). O nome do orientador é o do campo Orientador:
 * escrever ali muda o Orientador do trabalho.
 */
export function comParteDoMembro(d: DadosDoTrabalho, indice: number, parte: ParteDoMembro, escrito: string): DadosDoTrabalho {
  const banca = d.banca ?? [];
  const membro = banca[indice];
  if (!membro) return d;
  if (parte === "nome" && membro.orientador) {
    const novo = { ...d };
    if (escrito.trim()) novo.orientador = escrito;
    else delete novo.orientador;
    return novo;
  }
  if (parte === "nome" && membro.coorientador) {
    return { ...d, coorientadores: (d.coorientadores ?? []).map((c, i) => (i === membro.coorientador! - 1 ? escrito : c)) };
  }
  const novoMembro: MembroDaBanca = { ...membro };
  if (escrito) novoMembro[parte] = escrito;
  else delete novoMembro[parte];
  return comBanca(
    d,
    banca.map((m, i) => (i === indice ? novoMembro : m)),
  );
}

/** Um membro sem nada escrito (e que não é o orientador nem um coorientador): a banca já tem uma linha em branco esperando. */
export const membroEmBranco = (m: MembroNaTela) => !m.orientador && !m.coorientador && !m.nome.trim() && !m.titulacao.trim() && !m.instituicao.trim() && !m.funcao.trim();
