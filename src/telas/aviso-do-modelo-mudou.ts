import { useEffect, useRef } from "react";

/**
 * O aviso "O modelo mudou" ao abrir o trabalho (4b-3). Ele vale uma vez por pergunta: desfazer uma decisão traz a pergunta
 * (e a marca) de volta sem avisar de novo.
 *
 * R8h, linha 79: na prévia do navegador o React roda cada efeito duas vezes (monta, desmonta, monta), e o guarda que
 * lembrava "já avisei" impedia a segunda rodada de pôr o aviso de volta: ele sumia. Quando a limpeza roda, o guarda é
 * solto para a rodada seguinte decidir; se ela for o desfazer de uma decisão (a pergunta sumiu), o guarda volta.
 */
export function useAvisoDoModeloMudou<P extends object>(pergunta: P | undefined, edicao: boolean, mostrar: (p: P) => () => void): void {
  const avisada = useRef<P | undefined>(undefined);
  /** A pergunta de que a limpeza acabou de tirar o aviso: a rodada seguinte, com a mesma, é a do React e põe o aviso de volta. */
  const tirada = useRef<P | undefined>(undefined);
  useEffect(() => {
    const retomada = tirada.current === pergunta;
    tirada.current = undefined;
    if (!pergunta || edicao || (avisada.current === pergunta && !retomada)) return;
    avisada.current = pergunta;
    const tirar = mostrar(pergunta);
    return () => {
      tirada.current = pergunta;
      tirar();
    };
    // Só uma vez, ao abrir (ou quando o modelo muda de novo).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pergunta]);
}
