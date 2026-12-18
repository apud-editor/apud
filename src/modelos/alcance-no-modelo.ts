// O menu da barra no Editor de modelo (R6k-4). As funções do alcance (`alcance.ts`) falam de um modelo de base e das
// escolhas por cima dele. No trabalho, a base é a cópia do modelo e as escolhas são as do trabalho. No Editor de
// modelo, a base é o modelo DE CIMA (a ABNT, a APA) e as escolhas são as diferenças do modelo editado em relação a ele:
// assim "Modelo todo" deixa a citação longa como o modelo de cima a tem (10 pt na ABNT), e o Parágrafo mudado em
// "Iguais" volta a seguir o texto. Usar o modelo editado como base fazia a citação ir a 12 e a 14 (o erro medido).
//
// Aqui se leem as diferenças como escolhas e se escrevem de volta: o que muda é escrito (`mudarUmValor`), o que deixa
// de ser diferente sai (`tirarUmValor`), e o que não mudou fica como estava, com a origem, a situação e o comentário.

import { normalizar } from "../perfis/texto";
import type { Escolhas } from "./alcance";
import { destinoDaEscolha } from "./ajustes";
import { mudarUmValor, tirarUmValor, type MudancaNoModelo } from "./editar";
import { atalho as definicaoDoAtalho } from "./elementos";
import { chaveDaEscolha } from "./excecoes";
import type { Modelo, ModeloResolvido } from "./tipos";

/** As propriedades que o menu da barra muda. */
export const PROPRIEDADES_DO_MENU = ["tamanho", "entrelinha", "alinhamento", "posição"] as const;

const doMenu = (propriedade: string) => PROPRIEDADES_DO_MENU.some((p) => normalizar(p) === normalizar(propriedade));

/** Um atalho que escreve uma propriedade do menu (o par "fonte e tamanho" da APA): as contas o usam como escolha. */
function atalhoDoMenu(elemento: string, nome: string, valor: unknown, texto: string): boolean {
  const def = definicaoDoAtalho(elemento, nome);
  return !!def && def.expandir(valor as never, texto).some(([p]) => doMenu(p));
}

/**
 * As diferenças do modelo editado nas propriedades do menu, como escolhas ("Texto › tamanho": "12 pt"). Um atalho do
 * modelo que escreve uma delas ("fonte e tamanho: Arial 11 pt") entra como ele é, como nas escolhas do trabalho.
 */
export function escolhasDoModelo(modelo: Modelo): Escolhas {
  const saida: Escolhas = {};
  for (const [elemento, props] of modelo.atalhos) for (const [nome, v] of props) if (atalhoDoMenu(elemento, nome, v.valor, v.texto)) saida[chaveDaEscolha(elemento, nome)] = v.texto;
  for (const [elemento, props] of modelo.diferencas)
    for (const [propriedade, v] of props) {
      const doAtalho = v.atalho && saida[chaveDaEscolha(elemento, v.atalho)] !== undefined;
      if (doMenu(propriedade) && !doAtalho) saida[chaveDaEscolha(elemento, propriedade)] = v.texto;
    }
  return saida;
}

/**
 * Escreve no modelo editado o que mudou entre as escolhas de antes e as de depois (as do menu). Devolve o modelo novo e
 * os avisos de norma, ou o erro. Só as chaves que mudaram mexem no modelo.
 */
export function modeloComAsEscolhas(deCima: ModeloResolvido, modelo: Modelo, antes: Escolhas, depois: Escolhas): MudancaNoModelo {
  let atual = modelo;
  const avisos: string[] = [];
  const chaves = new Set([...Object.keys(antes), ...Object.keys(depois)]);
  for (const chave of chaves) {
    if (antes[chave] === depois[chave]) continue;
    const d = destinoDaEscolha(chave);
    const ehAtalho = !!d && !!definicaoDoAtalho(d.elemento, d.propriedade);
    if (!d || (!doMenu(d.propriedade) && !ehAtalho)) return { ok: false, erro: `“${chave}” não é do menu da barra.` };
    if (depois[chave] === undefined) {
      atual = tirarUmValor(atual, d.elemento, d.propriedade, ehAtalho);
      continue;
    }
    const r = mudarUmValor(deCima, atual, d.elemento, d.propriedade, depois[chave]);
    if (!r.ok) return r;
    atual = r.modelo;
    avisos.push(...r.avisos);
  }
  return { ok: true, modelo: atual, avisos };
}
