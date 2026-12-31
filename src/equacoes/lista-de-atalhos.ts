// A lista de atalhos do trabalho muda (R27e-1): cada mudança diz como fica a lista e o que ela pede às fórmulas do trabalho, na ida
// e na volta (o Ctrl+Z). Contas puras; quem as aplica no texto e na Abertura é a tela do trabalho.

import { comMaisCaixas, comOutroNome, semOAtalho, type Atalho } from "./atalhos";

/** Muda o código de uma fórmula. Devolve o mesmo código onde nada muda. */
export type Reescrita = (codigo: string) => string;

export interface MudancaDosAtalhos {
  atalhos: Atalho[];
  /** O que muda nas fórmulas do trabalho. Sem isto, nada: elas já dizem o nome do atalho, e ele passa a valer outra coisa. */
  ida?: Reescrita;
  /** Ao desfazer, o que muda nas fórmulas que têm o próprio histórico (as da Abertura). As do texto voltam pelo passo dele. */
  volta?: Reescrita;
}

/** A ida que se lembra do código que cada fórmula tinha: a volta o devolve. */
function comMemoria(ida: Reescrita): { ida: Reescrita; volta: Reescrita } {
  const eram = new Map<string, string>();
  return {
    ida: (codigo) => {
      const novo = ida(codigo);
      if (novo !== codigo) eram.set(novo, codigo);
      return novo;
    },
    volta: (codigo) => eram.get(codigo) ?? codigo,
  };
}

/** Os atalhos novos, no fim da lista. Um com o nome de outro o substitui no lugar dele. */
export function comNovos(atalhos: readonly Atalho[], novos: readonly Atalho[]): MudancaDosAtalhos {
  const porNome = new Map(novos.map((a) => [a.nome, a]));
  const lista = [...atalhos.map((a) => porNome.get(a.nome) ?? a), ...novos.filter((a) => !atalhos.some((x) => x.nome === a.nome))];
  const trocados = atalhos.filter((a) => porNome.has(a.nome));
  const comCaixas = comMemoria((codigo) => trocados.reduce((c, a) => comMaisCaixas(c, a, atalhos, porNome.get(a.nome)?.caixas ?? 0), codigo));
  const postos = novos.filter((a) => !atalhos.some((x) => x.nome === a.nome));
  return {
    atalhos: lista,
    ...(trocados.length ? { ida: comCaixas.ida } : {}),
    volta: (codigo) => postos.reduce((c, a) => semOAtalho(c, a, lista), comCaixas.volta(codigo)),
  };
}

/** Um atalho com outro nome, outro valor ou outras caixas. Os outros atalhos que o usam acompanham. */
export function comMudado(atalhos: readonly Atalho[], nome: string, novo: Atalho): MudancaDosAtalhos {
  const velho = atalhos.find((a) => a.nome === nome);
  if (!velho) return { atalhos: [...atalhos] };
  const { ida, volta } = comMemoria((codigo) => comOutroNome(comMaisCaixas(codigo, velho, atalhos, novo.caixas ?? 0), nome, novo.nome));
  const outroNome = nome !== novo.nome;
  return {
    atalhos: atalhos.map((a) => (a.nome === nome ? novo : comValor(a, ida(a.valor)))),
    // Uma fórmula escrita depois da mudança também volta ao nome de antes.
    ...(outroNome || (novo.caixas ?? 0) > (velho.caixas ?? 0) ? { ida, volta: (codigo: string) => (outroNome ? comOutroNome(volta(codigo), novo.nome, nome) : volta(codigo)) } : {}),
  };
}

/** Sem o atalho: onde ele estava, fica o que ele valia, também dentro dos outros. */
export function semEsse(atalhos: readonly Atalho[], nome: string): MudancaDosAtalhos {
  const fora = atalhos.find((a) => a.nome === nome);
  if (!fora) return { atalhos: [...atalhos] };
  return {
    atalhos: atalhos.filter((a) => a !== fora).map((a) => comValor(a, semOAtalho(a.valor, fora, atalhos))),
    ...comMemoria((codigo) => semOAtalho(codigo, fora, atalhos)),
  };
}

const comValor = (a: Atalho, valor: string): Atalho => (valor === a.valor ? a : { ...a, valor });

/** Quantas das fórmulas usam o atalho, também por dentro de outro. */
export function vezesQueSeUsa(nome: string, formulas: readonly string[], atalhos: readonly Atalho[]): number {
  const usam = new Set([nome]);
  for (let antes = 0; antes !== usam.size; ) {
    antes = usam.size;
    for (const a of atalhos) if (menciona(a.valor, usam)) usam.add(a.nome);
  }
  return formulas.filter((f) => menciona(f, usam)).length;
}
function menciona(codigo: string, nomes: ReadonlySet<string>): boolean {
  for (const m of codigo.matchAll(/\\(?:([a-zA-Z]+)|[^])/gu)) if (m[1] && nomes.has(m[1])) return true;
  return false;
}
