// Anotar uma obra que está "só neste trabalho" (R15b, para a coluna do editor da R15d): ela não tem código na Biblioteca, e a
// página precisa de um. A obra entra na Biblioteca, a página nasce, e uma volta só desfaz as duas coisas.

import { obraDaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import { porNaBiblioteca } from "../biblioteca/trava";
import type { Referencia } from "../documento/referencias";
import type { LojaDasAnotacoes } from "./guardada";
import { codigoDeHoje } from "./contas";
import type { PaginaDeAnotacoes } from "./modelo";
import { nomeDaObra, paginaDaObra } from "./mudancas";

export interface ObraComPagina {
  /** A obra do trabalho, ligada à Biblioteca: quem chama a põe no lugar da de antes. */
  obra: Referencia;
  pagina: PaginaDeAnotacoes;
  /** Tira a página, se ela nasceu aqui (com uma cópia, se já tinha algo), e a obra da Biblioteca, se entrou agora. */
  voltar(): void;
}

/** Nulo se a Biblioteca ou as anotações não abriram, se a página da obra tem um problema, ou se a obra não tem como se ligar. */
export function porNaBibliotecaComPagina(biblioteca: LojaDaBiblioteca, anotacoes: LojaDasAnotacoes, r: Referencia, agora = new Date().toISOString()): ObraComPagina | null {
  const antes = biblioteca.atual();
  if (!antes || !anotacoes.atual()) return null;
  // Primeiro a conta, sem mudar nada: se não der para ter a página, a obra também não entra.
  const conta = porNaBiblioteca(antes, r, agora);
  const ligacao = conta.obra.biblioteca;
  if (!ligacao || ligacao.soNesteTrabalho) return null;
  const { codigo } = ligacao;
  const { daObra, semAbrir } = anotacoes.mudar((a, ao) => ({ anotacoes: a, valor: { daObra: paginaDaObra(a, codigo, ao.deHoje), semAbrir: ao.semAbrir(codigo) } }))!.valor;
  if (semAbrir && !daObra) return null;

  biblioteca.mudar(() => ({ biblioteca: conta.biblioteca, valor: undefined }));
  const pagina = daObra ?? anotacoes.criarPagina({ tipo: "obra", obra: { codigo: codigoDeHoje(conta.biblioteca)(codigo), nome: nomeDaObra(conta.obra) } })!;
  return {
    obra: conta.obra,
    pagina,
    voltar: () => {
      if (!daObra) {
        anotacoes.mudar((a) => {
          const sem = new Map(a);
          sem.delete(pagina.codigo);
          return { anotacoes: sem, valor: undefined };
        });
      }
      if (conta.biblioteca !== antes) biblioteca.mudar((b) => ({ biblioteca: semAObraPosta(b, antes, codigo, r.biblioteca?.codigo ?? codigo), valor: undefined }));
    },
  };
}

/** A Biblioteca de agora sem a obra que entrou, e com o que ela lembrava do código antigo (apagada, juntada, as origens). */
function semAObraPosta(b: Biblioteca, antes: Biblioteca, codigo: string, codigoAntigo: string): Biblioteca {
  if (!obraDaBiblioteca(b, codigo)) return b;
  const saida: Biblioteca = { ...b, obras: b.obras.filter((o) => o.codigo !== codigo) };
  if (antes.apagadas?.includes(codigoAntigo) && !saida.apagadas?.includes(codigoAntigo)) saida.apagadas = [...(saida.apagadas ?? []), codigoAntigo];
  const juntada = antes.juntadas?.[codigoAntigo];
  if (juntada) saida.juntadas = { ...saida.juntadas, [codigoAntigo]: juntada };
  const origens = antes.origensApagadas?.[codigoAntigo];
  if (origens) saida.origensApagadas = { ...saida.origensApagadas, [codigoAntigo]: origens };
  return saida;
}
