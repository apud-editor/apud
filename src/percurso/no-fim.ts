// As figuras e as tabelas no fim do trabalho (R27o-7): quais saem do lugar delas no texto e onde entram. Uma conta só para o PDF e o
// Word; na tela e no Markdown, nada muda de lugar.
//
//   - Elas entram depois da lista de referências e antes do que vem em seguida (o glossário, os apêndices, os anexos, o índice).
//     Sem lista de referências, no fim do texto.
//   - Primeiro as tabelas, com os quadros feitos como tabela; depois as figuras, com os quadros feitos como imagem.
//   - As de um apêndice ou de um anexo são dele, e ficam onde estão. O código e o algoritmo também ficam no texto.
//   - O número de cada uma e a ordem das obras citadas nela continuam os do lugar dela no texto: quem escreve o documento passa por
//     ela ali, na vez dela, guarda o que saiu e o põe no fim.

import type { Bloco, Figura, Tabela } from "../documento/modelo";
import { lugarNoTrabalho } from "../forma/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";

export interface NoFimDoTrabalho {
  /** As que saem do texto, na ordem em que aparecem no fim: as tabelas e depois as figuras. */
  tabelas: (Tabela & Bloco)[];
  figuras: (Figura & Bloco)[];
  /** Das figuras, só as legendas, numa lista: as imagens não saem. */
  soAsLegendas: boolean;
  /** Todas, para quem passa pelo texto. */
  todas: ReadonlySet<Bloco>;
  /** Elas entram antes do bloco desta posição; o tamanho da lista, quando é depois de tudo. */
  lugar: number;
}

const ehParte = (b: Bloco) => b.tipo === "apendice" || b.tipo === "anexo";
/** O que vem depois das referências. */
const ehDepoisDelas = (b: Bloco) => ehParte(b) || b.tipo === "glossario" || b.tipo === "indice";

/** As figuras e as tabelas que vão para o fim; null quando não há nenhuma. */
export function noFimDoTrabalho(blocos: readonly Bloco[], modelo: ModeloResolvido): NoFimDoTrabalho | null {
  const { figuras: dasFiguras, tabelas: dasTabelas } = lugarNoTrabalho(modelo);
  const [comFiguras, comTabelas, soAsLegendas] = [dasFiguras !== "texto", dasTabelas === "fim", dasFiguras === "legendas"];
  if (!comFiguras && !comTabelas) return null;
  const tabelas: NoFimDoTrabalho["tabelas"] = [];
  const figuras: NoFimDoTrabalho["figuras"] = [];
  let ultima = -1;
  let naParte = false;
  blocos.forEach((b, i) => {
    if (ehParte(b)) naParte = true;
    else if (b.tipo === "glossario" || b.tipo === "indice" || b.tipo === "referencias") naParte = false;
    if (naParte) return;
    if (comTabelas && b.tipo === "tabela") tabelas.push(b);
    else if (comFiguras && b.tipo === "figura") figuras.push(b);
    else return;
    ultima = i;
  });
  if (ultima < 0) return null;
  // A última lista de referências antes do primeiro apêndice; se ela só vem depois dele, a última de todas.
  const primeira = blocos.findIndex(ehDepoisDelas);
  const ultimaLista = (ate: number) => blocos.reduce((achada, b, i) => (i < ate && b.tipo === "referencias" ? i : achada), -1);
  const antes = primeira < 0 ? -1 : ultimaLista(primeira);
  const depoisDe = Math.max(ultima, antes >= 0 ? antes : ultimaLista(blocos.length));
  const lugar = blocos.findIndex((b, i) => i > depoisDe && ehDepoisDelas(b));
  return { tabelas, figuras, soAsLegendas, todas: new Set<Bloco>([...tabelas, ...figuras]), lugar: lugar < 0 ? blocos.length : lugar };
}
