// A frase de quem vem de um modelo apagado. (A janela do nome que morava aqui saiu na R6l: o Editor de modelo e
// "Salvar como modelo…" usam a da tela Trabalhos, feita com as peças.) A conta fica em modelos/galeria.ts.

import { listarComE } from "../perfis/texto";
import { nomeEntreAspas } from "../percurso/aspas";

/** O que acontece com os modelos que vêm do apagado, numa frase (ou nada, se nenhum vem dele). */
export function fraseDeQuemVemDele(nome: string, vemDele: string[]): string | undefined {
  if (!vemDele.length) return undefined;
  return vemDele.length === 1
    ? `O modelo ${listarComE(vemDele)} vem dele e passa a valer sozinho, com tudo o que tirava de ${nomeEntreAspas(nome)}.`
    : `Os modelos ${listarComE(vemDele)} vêm dele e passam a valer sozinhos, com tudo o que tiravam de ${nomeEntreAspas(nome)}.`;
}
