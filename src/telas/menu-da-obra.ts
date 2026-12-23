// O "⋯" de cada obra da gaveta e da Biblioteca (17e-B, item 14 da revisão de usabilidade): à vista fica só o
// "Editar"; o resto mora aqui, e "Apagar" vem por último, separado. Só a lista, sem tela: a tela é o `Menu` (peça).

import type { ObraSemCitacao } from "../documento/modelo";
import { NOME_DA_MARCA } from "../referencias/marcas";
import type { ItemDeMenu } from "./menus";

export interface OpcoesDoMenuDaObra {
  /** "Novo capítulo", só no livro. */
  aoNovoCapitulo?: () => void;
  /** A obra que o texto não cita: pôr "nas referências" ou "consultada", ou tirar a marca que já tem. */
  marca?: { atual: ObraSemCitacao | null | undefined; aoMarcar: (m: ObraSemCitacao | null) => void };
  /** A obra que o texto cita: tirar da lista de referências, ou pôr de volta. */
  foraDaLista?: { fora: boolean; aoMudar: (fora: boolean) => void };
  /** "Anotações" (R15d): abre a página da obra na coluna. */
  aoAbrirAnotacoes?: () => void;
  /** "Pôr na biblioteca" (R6j): a obra "só neste trabalho" volta a ela, com o código de antes. */
  aoPorNaBiblioteca?: () => void;
  /** "Ignorar os dados que faltam" (R11b): só na obra com a etiqueta "faltam dados". */
  aoIgnorarOQueFalta?: () => void;
  aoApagar: () => void;
  /** O nome do apagar (R6j, R3c): "Tirar deste trabalho…" na gaveta, "Apagar da biblioteca…" na Biblioteca. */
  rotuloDeApagar?: string;
  /** Por que a obra não se pode apagar (a Biblioteca: ela ainda é usada por um trabalho). */
  motivoDeNaoApagar?: string | null;
}

/** Os itens do "⋯" da obra, na ordem: o que se faz com a obra, e por último, separado, o Apagar. */
export function itensDoMenuDaObra(o: OpcoesDoMenuDaObra): ItemDeMenu[] {
  const itens: ItemDeMenu[] = [];
  if (o.aoAbrirAnotacoes) itens.push({ tipo: "acao", id: "anotacoes", rotulo: "Anotações", aoEscolher: o.aoAbrirAnotacoes });
  if (o.aoNovoCapitulo) itens.push({ tipo: "acao", id: "capitulo", rotulo: "Novo capítulo deste livro", aoEscolher: o.aoNovoCapitulo });
  if (o.marca) {
    const { atual, aoMarcar } = o.marca;
    if (atual) itens.push({ tipo: "acao", id: "tirar-marca", rotulo: `Tirar a marca “${NOME_DA_MARCA[atual]}”`, aoEscolher: () => aoMarcar(null) });
    else {
      itens.push({ tipo: "acao", id: "nas-referencias", rotulo: "Adicionar nas referências", aoEscolher: () => aoMarcar("nas referências") });
      itens.push({ tipo: "acao", id: "consultada", rotulo: "Marcar como consultada", aoEscolher: () => aoMarcar("consultada") });
    }
  }
  if (o.foraDaLista) {
    const { fora, aoMudar } = o.foraDaLista;
    itens.push({ tipo: "acao", id: "fora-da-lista", rotulo: fora ? "Pôr de volta na lista de referências" : "Tirar da lista de referências", aoEscolher: () => aoMudar(!fora) });
  }
  if (o.aoPorNaBiblioteca) itens.push({ tipo: "acao", id: "por-na-biblioteca", rotulo: "Pôr na biblioteca", aoEscolher: o.aoPorNaBiblioteca });
  if (o.aoIgnorarOQueFalta) itens.push({ tipo: "acao", id: "ignorar-o-que-falta", rotulo: "Ignorar os dados que faltam", aoEscolher: o.aoIgnorarOQueFalta });
  if (itens.length > 0) itens.push({ tipo: "separador", id: "antes-de-apagar" });
  itens.push({ tipo: "acao", id: "apagar", rotulo: o.rotuloDeApagar ?? "Apagar…", perigo: true, desativado: !!o.motivoDeNaoApagar, ...(o.motivoDeNaoApagar ? { dica: o.motivoDeNaoApagar } : {}), aoEscolher: o.aoApagar });
  return itens;
}
