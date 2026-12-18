// O que distingue uma obra de outra na lista do "@" e na janelinha da citação (R6i, M-21): duas obras do mesmo
// sobrenome não se diferenciam pelo nome ("Pavan (2025)" duas vezes). Quando há duas, o autor ganha a inicial
// ("Pavan, J."), e, se o ano também é o mesmo, a linha de baixo ganha o que as separa: a revista e o volume, ou o
// dia. A letra do ano ("2025a") vem do motor (`anosComLetra`) e só é pedida a ele; aqui ela entra no ano.
// Só funções puras, sem tela.

import { ehInstituicao, type Autor, type Referencia } from "../documento/modelo";
import { autoresDoResumo, resumoDaReferencia, simplificar } from "./lista";

export interface ResumoComDistintivo {
  /** "Silva", ou "Pavan, J." quando outra obra tem o mesmo primeiro sobrenome. */
  autores: string;
  /** "2025", ou "2025a" quando o motor deu a letra. */
  ano: string;
  /** O título, sempre. */
  titulo: string;
  /** O que separa duas obras do mesmo autor e ano ("Revista Brasileira, v. 4"), ou vazio. */
  pista: string;
}

const sobrenomeDe = (a: Autor | undefined) => (a ? (ehInstituicao(a) ? a.instituicao : a.sobrenome) : "");

/** A primeira letra do primeiro prenome, com ponto ("Juliana Martins" vira "J."), ou vazio. */
function inicialDe(a: Autor | undefined): string {
  if (!a || ehInstituicao(a)) return "";
  const primeira = (a.prenomes ?? "").trim().charAt(0);
  return primeira ? `${primeira.toLocaleUpperCase("pt-BR")}.` : "";
}

/** A revista e o volume, o volume do livro (R6j) ou o dia da data, se a obra os tem. */
function pistaDaObra(r: Referencia): string {
  const partes: string[] = [];
  if (r.publicacao?.titulo) partes.push(r.publicacao.titulo);
  if (r.publicacao?.volume) partes.push(`v. ${r.publicacao.volume}`);
  // Os volumes de um livro (M-50): "História da sexualidade" v. 1 e v. 2, do mesmo ano.
  else if (r.volume) partes.push(`v. ${r.volume}`);
  else if (r.data?.dia && r.data.mes) partes.push(`${r.data.dia}/${String(r.data.mes).padStart(2, "0")}`);
  return partes.join(", ");
}

/**
 * O resumo de cada obra com o que a distingue das outras da mesma lista. `todas` é a lista inteira (as do trabalho
 * e as da biblioteca que aparecem junto): o mesmo sobrenome em qualquer uma delas pede a inicial.
 */
export function resumosComDistintivo(obras: readonly Referencia[], todas: readonly Referencia[] = obras, anosComLetra: Readonly<Record<string, string>> = {}): Map<string, ResumoComDistintivo> {
  const porSobrenome = new Map<string, Referencia[]>();
  for (const r of todas) {
    const chave = simplificar(sobrenomeDe(r.autores[0]));
    if (!chave) continue;
    porSobrenome.set(chave, [...(porSobrenome.get(chave) ?? []), r]);
  }
  const saida = new Map<string, ResumoComDistintivo>();
  for (const r of obras) {
    const base = resumoDaReferencia(r);
    const chave = simplificar(sobrenomeDe(r.autores[0]));
    const mesmos = chave ? (porSobrenome.get(chave) ?? []) : [];
    // Só a mesma pessoa com o mesmo sobrenome não precisa de inicial: duas cópias da mesma obra não contam.
    const outras = mesmos.filter((o) => o.id !== r.id);
    let autores = base.autores;
    if (outras.length > 0 && r.autores.length > 0) {
      const inicial = inicialDe(r.autores[0]);
      if (inicial && r.autores.length === 1) autores = `${sobrenomeDe(r.autores[0])}, ${inicial}`;
      else if (inicial) autores = `${autoresDoResumo(r.autores).replace(sobrenomeDe(r.autores[0]), `${sobrenomeDe(r.autores[0])}, ${inicial}`)}`;
    }
    const mesmoAno = outras.some((o) => resumoDaReferencia(o).ano === base.ano);
    saida.set(r.id, { autores, ano: anosComLetra[r.id] ?? base.ano, titulo: base.titulo, pista: mesmoAno ? pistaDaObra(r) : "" });
  }
  return saida;
}
