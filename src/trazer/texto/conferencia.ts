// As frases da conferência do que veio de fora (16a): o aviso curto do colar e os números da janela de
// "Novo trabalho a partir de um arquivo". Funções puras, testadas sem tela.

import type { Conferencia, LinhaDaConferencia, Reconhecido } from "./tradutor";

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
const total = (linhas: LinhaDaConferencia[]) => linhas.reduce((n, l) => n + l.ocorrencias.length, 0);

const NOMES: Array<[keyof Reconhecido, string, string]> = [
  ["titulos", "título", "títulos"],
  ["paragrafos", "parágrafo", "parágrafos"],
  ["citacoesLongas", "citação longa", "citações longas"],
  ["listas", "lista", "listas"],
  ["notas", "nota", "notas"],
  ["tabelas", "tabela", "tabelas"],
  ["figuras", "figura", "figuras"],
  ["citacoes", "citação ligada a uma obra", "citações ligadas às obras"],
  ["listasDeReferencias", "lista de referências", "listas de referências"],
  ["textosDaAbertura", "texto da Abertura", "textos da Abertura"],
];

/** O que foi reconhecido, em números ("3 títulos", "12 parágrafos"), só o que apareceu. */
export function numerosDoReconhecido(r: Reconhecido): string[] {
  return NOMES.filter(([k]) => (r[k] ?? 0) > 0).map(([k, um, varios]) => plural(r[k] ?? 0, um, varios));
}

/** A frase do aviso do colar; nula quando tudo veio (aí não há aviso). */
export function fraseDoColar(c: Conferencia): string | null {
  const naoVeio = total(c.naoVeio);
  const simples = total(c.simples);
  if (!naoVeio && !simples) return null;
  const partes = [
    naoVeio ? plural(naoVeio, "coisa não veio", "coisas não vieram") : "",
    simples ? plural(simples, "coisa ficou como texto simples", "coisas ficaram como texto simples") : "",
  ].filter(Boolean);
  return `Colado. ${partes.join(", e ")}.`;
}

/** Onde estava: "em “começo do parágrafo…”" ou, quando o leitor já disse, "depois de “…”". */
export function ondeEstava(perto: string): string {
  return /^depois de /.test(perto) ? perto : `em “${perto}”`;
}

/** Uma ocorrência da conferência numa linha: o detalhe e onde estava. */
export function textoDaOcorrencia(o: { detalhe?: string; perto?: string }): string {
  const onde = o.perto ? ondeEstava(o.perto) : "";
  if (o.detalhe && onde) return `“${o.detalhe}”, ${onde}`;
  return o.detalhe ? `“${o.detalhe}”` : onde;
}
