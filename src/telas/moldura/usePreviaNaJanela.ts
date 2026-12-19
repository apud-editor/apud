// A Prévia na janela (R6e; R8d). Duas coisas que a tela do trabalho guarda enquanto a Prévia está aberta:
//
// - "Ampliar" (de 1200 px para cima): a página no tamanho real, por cima do texto. A Prévia sempre abre sem ampliar, mesmo que
//   tenha sido ampliada antes (pendência 7): o Apud não lembra a ampliação. Fechar a Prévia, ou abrir outro painel no lugar
//   dela, desfaz o "Ampliar"; estreitar a janela para menos de 1200 px também.
// - A troca "Texto | Prévia" (abaixo de 1200 px; escolha do Francisco, 19/12/2026): a Prévia ocupa o lugar do texto. Abrir a
//   Prévia mostra a Prévia; "Texto" volta ao texto, com o cursor e a rolagem onde estavam (o texto nunca sai de onde está: a
//   Prévia só fica por cima dele). Estreitar a janela com a Prévia aberta mostra o que tinha o foco: a Prévia, se o foco estava
//   nela; o texto, se não (o cursor não fica escrevendo às cegas debaixo da Prévia).

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ampliacaoDaPrevia, previaNoLugarDoTexto, type Ampliacao, type VistaDaPrevia } from "./lugar-do-texto";

export interface PreviaNaJanela {
  /** Como a página está ampliada agora ("real"), ou null. */
  ampliacao: Ampliacao | null;
  /** O botão "Ampliar" / "Reduzir". */
  alternar: () => void;
  reduzir: () => void;
  /** Abaixo de 1200 px, com a Prévia aberta: o que a área mostra. Senão, null (a Prévia fica ao lado do texto, ou está fechada). */
  vista: VistaDaPrevia | null;
  /** A troca "Texto | Prévia". */
  mostrar: (vista: VistaDaPrevia) => void;
}

/** O foco está dentro da Prévia (a pessoa estava olhando as páginas). */
const focoNaPrevia = () => !!document.activeElement?.closest?.(".previa");

/** `previaAberta`: a Prévia é o painel aberto agora. `janela`: a largura da janela. */
export function usePreviaNaJanela(previaAberta: boolean, janela: number): PreviaNaJanela {
  const [ampliada, setAmpliada] = useState(false);
  const [vista, setVista] = useState<VistaDaPrevia>("previa");
  const noLugar = previaNoLugarDoTexto(janela);
  const noLugarAntes = useRef(noLugar);

  // Fechou: na próxima vez, ela abre sem ampliar e mostrando a Prévia.
  useLayoutEffect(() => {
    if (previaAberta) return;
    setAmpliada(false);
    setVista("previa");
  }, [previaAberta]);

  // A janela estreitou para menos de 1200 px com a Prévia aberta: o "Ampliar" sai, e a área mostra o que tinha o foco.
  useLayoutEffect(() => {
    const entrou = noLugar && !noLugarAntes.current;
    noLugarAntes.current = noLugar;
    if (!entrou) return;
    setAmpliada(false);
    if (previaAberta) setVista(focoNaPrevia() ? "previa" : "texto");
  }, [noLugar, previaAberta]);

  const alternar = useCallback(() => setAmpliada((a) => !a), []);
  const reduzir = useCallback(() => setAmpliada(false), []);
  const mostrar = useCallback((v: VistaDaPrevia) => setVista(v), []);
  return { ampliacao: ampliacaoDaPrevia(janela, previaAberta && ampliada), alternar, reduzir, vista: previaAberta && noLugar ? vista : null, mostrar };
}

/**
 * Para onde vai o foco quando a troca "Texto | Prévia" muda (R8d): mostrando a Prévia, para a troca (o texto, escondido, não
 * pode receber o que se digita); voltando ao texto, ou alargando a janela com a Prévia à mostra (a troca some com o foco
 * nela), o cursor volta ao texto onde estava. null: o foco fica onde está.
 */
export function focoNaTroca(antes: VistaDaPrevia | null, agora: VistaDaPrevia | null, naPrevia: boolean, noCorpo: boolean): "troca" | "texto" | null {
  if (agora === antes) return null;
  if (agora === "previa") return naPrevia ? null : "troca";
  if (antes === "previa" && (agora === "texto" ? naPrevia || noCorpo : noCorpo)) return "texto";
  return null;
}
