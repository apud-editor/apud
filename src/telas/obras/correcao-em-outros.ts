// "Salvar" fica no formulário: a correção de uma obra vai para todos os trabalhos que a usam, e o aviso diz para quais
// (R3c, M-49). Na tela do trabalho, os outros trabalhos recebem a correção quando abrem (R3g-2: nada se grava num .apud
// fechado); o aviso diz quais são, depois de ler a pasta.

import type { Biblioteca } from "../../biblioteca/biblioteca";
import { usadaEm } from "../../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import type { Referencia } from "../../documento/modelo";
import { nomeEntreAspas } from "../../percurso/aspas";

/** A correção mudou a obra da biblioteca? (A ligação subiu de revisão; a travada e a "só neste trabalho" não mudam.) */
export function corrigiuNaBiblioteca(antes: Referencia | undefined, depois: Referencia): boolean {
  const a = antes?.biblioteca;
  const d = depois.biblioteca;
  if (!a || !d || d.soNesteTrabalho || d.travada) return false;
  return a.codigo === d.codigo && d.revisao !== a.revisao;
}

/** Os outros trabalhos da pasta que usam a obra (sem o aberto), em ordem de nome. */
export function outrosQueUsam(b: Biblioteca, trabalhos: readonly TrabalhoDaPasta[], codigo: string, arquivoAberto: string): string[] {
  return usadaEm(b, trabalhos.filter((t) => t.arquivo !== arquivoAberto)).get(codigo) ?? [];
}

/** "A correção vale também para “Artigo”, quando ele abrir." / "… para “A” e “B”, …" / "… para 4 outros trabalhos, …". Nada sem outros. */
export function fraseDaCorrecao(nomes: readonly string[]): string | null {
  if (nomes.length === 0) return null;
  if (nomes.length > 3) return `A correção vale também para ${nomes.length} outros trabalhos, quando eles abrirem.`;
  const lista = nomes.map((n) => nomeEntreAspas(n));
  const juntos = lista.length === 1 ? lista[0] : `${lista.slice(0, -1).join(", ")} e ${lista[lista.length - 1]}`;
  return `A correção vale também para ${juntos}, quando ${lista.length === 1 ? "ele abrir" : "eles abrirem"}.`;
}
