// A aparência numa janela que não é a principal (R15e): o tema, "Mais contraste", "Reduzir o movimento" e o corretor vêm do que a principal guardou
// neste computador, e mudam aqui na hora em que mudam lá. O navegador avisa as outras janelas do que uma guardou.

import { aplicarCorretor, CHAVE_DO_CORRETOR, lerCorretor } from "./corretor";
import { aplicarContrasteInicial, CHAVE_DO_CONTRASTE } from "./mais-contraste";
import { aplicarMovimentoInicial, CHAVE_DO_MOVIMENTO } from "./movimento";
import { aplicarTemaInicial, CHAVE_DO_TEMA, CONSULTA_ESCURO } from "./tema";

export function aplicarAparenciaInicial(): void {
  aplicarTemaInicial();
  aplicarContrasteInicial();
  aplicarMovimentoInicial();
  aplicarCorretor(lerCorretor());
}

/** Devolve como parar. */
export function acompanharAOutraJanela(): () => void {
  const guardou = (e: StorageEvent) => {
    // Sem chave: apagaram tudo.
    if (e.key === null || e.key === CHAVE_DO_TEMA || e.key === CHAVE_DO_CONTRASTE || e.key === CHAVE_DO_MOVIMENTO || e.key === CHAVE_DO_CORRETOR) aplicarAparenciaInicial();
  };
  window.addEventListener("storage", guardou);
  // O tema "Sistema" muda junto com o do Windows.
  const windows = typeof matchMedia === "function" ? matchMedia(CONSULTA_ESCURO) : null;
  windows?.addEventListener("change", aplicarTemaInicial);
  return () => {
    window.removeEventListener("storage", guardou);
    windows?.removeEventListener("change", aplicarTemaInicial);
  };
}
