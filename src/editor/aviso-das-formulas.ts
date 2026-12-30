import { useEffect, useRef, useSyncExternalStore } from "react";
import type { CitacoesNoTexto } from "./citacoes";
import { equacaoAberta, ouvirAEquacaoAberta } from "./equacao-aberta";

/**
 * O aviso das fórmulas do texto (a caixa vazia, o que não se entende). Com uma equação aberta ele não muda: a caixa que
 * falta preencher está à vista. Ao fechar, os avisos se refazem, já com o que a pessoa escreveu.
 */
export function useAvisoDasFormulas(citacoes: Pick<CitacoesNoTexto, "ouvir" | "ler" | "avisosDoTexto" | "agendar">): string {
  const versao = useSyncExternalStore(citacoes.ouvir, citacoes.ler);
  const aviso = useRef("");
  const lida = useRef(-1);
  if (versao !== lida.current && !equacaoAberta())
    aviso.current = citacoes.avisosDoTexto
      .filter((a) => a.tipo === "formula-com-erro")
      .map((a) => a.mensagem)
      .join(" ");
  lida.current = versao;
  useEffect(() => ouvirAEquacaoAberta(() => void (equacaoAberta() || citacoes.agendar())), [citacoes]);
  return aviso.current;
}
