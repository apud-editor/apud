// O que a pessoa muda à mão numa lista de referências (parte 5d-1b): a
// referência escrita à mão (decisão 6) e a referência movida (decisão 15),
// por cima do que o processador monta. Só conta, sem tela: o conversor (o PDF
// e, na etapa 6, o Word) e o editor (5d-2) usam a mesma função, para a lista
// do editor ser a do PDF.
//
// As mudanças ficam no bloco da lista ("só esta"), pelo código de cada obra,
// que o processador devolve com cada referência (ReferenciaPronta.id):
//   - a escrita à mão troca o texto da referência; o Apud guarda também o
//     texto que o processador montava quando a pessoa escreveu e avisa quando
//     ele muda (a obra mudou, o modelo mudou): o texto à mão não acompanha;
//   - a movida vai logo depois de outra referência (ou para o começo), na ordem
//     em que a pessoa as moveu. Se a de referência saiu da lista, a movida fica
//     no lugar que o estilo dá.

import type { ListaDeReferencias, ReferenciaAMao, TrechoDaReferencia } from "../documento/modelo";
import { textoDaReferencia, type PedacoDaLista, type ReferenciaPronta } from "./lista";

/** Um aviso sobre uma referência da lista. O PDF sai mesmo assim. */
export interface AvisoDaLista {
  tipo: "a-mao-mudou";
  referencia: string;
  mensagem: string;
}

/** Uma referência da lista depois das mudanças da pessoa. */
export interface ReferenciaNaLista extends ReferenciaPronta {
  /** Escrita à mão: o que o processador monta agora (a tela mostra "Automático: …"). */
  automatica?: PedacoDaLista[];
  /** A pessoa a moveu de lugar. */
  movida?: true;
}

export interface ListaComAsMudancas {
  referencias: ReferenciaNaLista[];
  avisos: AvisoDaLista[];
}

/** O texto escrito à mão como pedaços da lista (as mesmas marcas). */
const comoPedacos = (texto: TrechoDaReferencia[]): PedacoDaLista[] => texto.map((t) => ({ ...t }));

/** Um texto à mão vale quando tem alguma letra. */
const escrito = (a: ReferenciaAMao | undefined): a is ReferenciaAMao => !!a && a.texto.some((t) => t.texto.trim());

/**
 * A lista com o que a pessoa mudou à mão no bloco: as referências escritas à
 * mão (com o aviso quando o montado mudou) e as movidas.
 */
export function comAsMudancas(referencias: ReferenciaPronta[], bloco: Pick<ListaDeReferencias, "aMao" | "movidas">): ListaComAsMudancas {
  const avisos: AvisoDaLista[] = [];
  let lista: ReferenciaNaLista[] = referencias.map((r) => {
    const aMao = bloco.aMao?.[r.id];
    if (!escrito(aMao)) return r;
    const agora = textoDaReferencia(r);
    if (agora !== aMao.automatica) {
      avisos.push({
        tipo: "a-mao-mudou",
        referencia: r.id,
        mensagem: `esta referência está escrita à mão e não acompanha as mudanças: o Apud escreveria agora “${agora}”. Para voltar ao automático, abra a referência na lista.`,
      });
    }
    return { id: r.id, pedacos: comoPedacos(aMao.texto), automatica: r.pedacos };
  });
  for (const m of bloco.movidas ?? []) {
    const de = lista.findIndex((r) => r.id === m.referencia);
    if (de < 0) continue;
    const depois = m.depoisDe === null ? -1 : lista.findIndex((r) => r.id === m.depoisDe);
    if (m.depoisDe !== null && (depois < 0 || m.depoisDe === m.referencia)) continue;
    const movida = { ...lista[de], movida: true as const };
    const sem = lista.filter((_, i) => i !== de);
    const lugar = m.depoisDe === null ? 0 : sem.findIndex((r) => r.id === m.depoisDe) + 1;
    lista = [...sem.slice(0, lugar), movida, ...sem.slice(lugar)];
  }
  return { referencias: lista, avisos };
}
