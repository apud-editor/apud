// O rascunho da obra pela metade: fechar o formulário com algo escrito e ainda não salvo não perde o que foi escrito.
// Começou na janela "Nova obra" e "Editar obra" da Biblioteca (R7u-3); desde a R8b, vale também na coluna Referências
// de um trabalho (fechar a coluna, abrir outro painel no lugar dela, sair do trabalho).
//
// O rascunho vale enquanto o Apud está aberto: mora na memória e não vai para arquivo nenhum. Cada lugar tem os seus
// (R8b): o começado num trabalho não aparece na Biblioteca nem em outro trabalho. Em cada lugar, "Nova obra" tem um
// rascunho, e cada obra editada tem o seu, pelo código dela.

import type { Referencia } from "../../documento/modelo";
import type { Formulario } from "../../referencias/formulario";
import type { OrigemDaBuscaNaTela } from "../BuscaDeObra";

export interface RascunhoDaObra {
  /** O que estava escrito no formulário. */
  formulario: Formulario;
  /** O código da obra que se editava (num rascunho de "Editar obra"). */
  codigo?: string;
  /**
   * A obra achada pela busca (DOI, ISBN, endereço ou título), ainda não salva: com ela o formulário volta com a faixa
   * "de onde vieram os dados" e os avisos do que conferir (R8b, pendência 43b).
   */
  achada?: { referencia: Referencia; origem?: OrigemDaBuscaNaTela };
  /** O título de um formulário que começou preenchido, na coluna ("Novo capítulo deste livro"). */
  titulo?: string;
  /** Começou com o rascunho de "Nova obra" ainda guardado: tem o seu próprio, para não tomar o lugar dele (R17d). */
  aParte?: true;
}

/** O lugar dos rascunhos da janela da obra da Biblioteca. */
export const LUGAR_DA_BIBLIOTECA = "biblioteca";

/**
 * O lugar dos rascunhos da coluna Referências de um trabalho: a data em que ele foi criado e o arquivo (dois .apud
 * copiados um do outro têm a mesma data; um arquivo muito antigo não tem data). Trocar o nome do arquivo leva os
 * rascunhos junto (`moverOsRascunhos`).
 */
export const lugarDoTrabalho = (criadoEm: string, arquivo: string): string => `trabalho:${criadoEm}:${arquivo}`;

/** A chave do rascunho: o lugar e "nova" (ou "nova-a-parte"), ou "editar:<código>" para a obra que se edita. */
export const chaveDoRascunho = (lugar: string, codigo?: string, aParte = false): string => `${lugar}|${codigo ? `editar:${codigo}` : aParte ? "nova-a-parte" : "nova"}`;

const rascunhos = new Map<string, RascunhoDaObra>();
/** O formulário que estava aberto, com algo escrito, quando a pessoa saiu do trabalho: a chave, por lugar. */
const abertosAoSair = new Map<string, string>();

export const rascunhoDaObra = (chave: string): RascunhoDaObra | undefined => rascunhos.get(chave);
export const guardarORascunho = (chave: string, rascunho: RascunhoDaObra): void => void rascunhos.set(chave, rascunho);
export const descartarORascunho = (chave: string): void => void rascunhos.delete(chave);

/** Alguma obra começada e não salva, em qualquer lugar? Ela só mora na memória: a atualização do programa espera (R12c). */
export const haObraPelaMetade = (): boolean => rascunhos.size > 0;

/** Saiu do trabalho com uma obra pela metade na coluna: o rascunho espera a volta, e a volta avisa. */
export const lembrarAoSair = (lugar: string, chave: string): void => void abertosAoSair.set(lugar, chave);
/** A obra pela metade que ficou quando a pessoa saiu deste trabalho, se o rascunho ainda existe. */
export const obraQueFicouAoSair = (lugar: string): string | undefined => {
  const chave = abertosAoSair.get(lugar);
  return chave && rascunhos.has(chave) ? chave : undefined;
};
/** O aviso da volta já foi visto (ou a pessoa continuou): não aparece de novo. */
export const esquecerAoSair = (lugar: string): void => void abertosAoSair.delete(lugar);

/** O arquivo do trabalho mudou de nome (ou de pasta): os rascunhos dele vão junto. */
export function moverOsRascunhos(de: string, para: string): void {
  if (de === para) return;
  for (const [chave, r] of [...rascunhos]) {
    if (!chave.startsWith(`${de}|`)) continue;
    rascunhos.delete(chave);
    rascunhos.set(`${para}${chave.slice(de.length)}`, r);
  }
  const aberto = abertosAoSair.get(de);
  if (aberto) {
    abertosAoSair.delete(de);
    abertosAoSair.set(para, `${para}${aberto.slice(de.length)}`);
  }
}

/** Para os testes: o programa começa sem rascunho nenhum. */
export const esquecerOsRascunhosDasObras = (): void => {
  rascunhos.clear();
  abertosAoSair.clear();
};
