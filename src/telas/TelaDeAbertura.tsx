// A tela de abertura (25/12/2026, escolha do Francisco, no lugar da barra de baixo da tela de início): o logo se monta no meio e o
// crédito do citeproc-js fica embaixo.
//
// A licença do citeproc-js (CPAL-1.0, seção 14) pede o crédito cada vez que o programa abre, em destaque e por tempo bastante
// para ser notado, e aceita uma tela de abertura. Por isso ela não se pula, e o tempo não encolhe quando o programa abre
// depressa. O programa carrega por baixo dela: o tempo da abertura não se soma ao dele.

import { useEffect, useState } from "react";
import { LogoSeAbrindo } from "../marca/Marca";
import { CREDITO_DO_CITEPROC } from "./Sobre";

/** Quanto a tela de abertura fica, em ms, contando de quando a janela aparece. */
export const TEMPO_DA_ABERTURA = 3000;
/** Quanto ela leva para sair (sobre.css: `sb-abertura-sai`). */
export const SAIDA_DA_ABERTURA = 200;

/** `aVista`: a janela do programa já apareceu; é aí que o logo começa e o tempo conta. */
export function TelaDeAbertura({ aVista, tempo = TEMPO_DA_ABERTURA }: { aVista: boolean; tempo?: number }) {
  const [fase, setFase] = useState<"aberta" | "saindo" | "fora">("aberta");
  useEffect(() => {
    if (!aVista) return;
    const sair = setTimeout(() => setFase("saindo"), tempo);
    const acabar = setTimeout(() => setFase("fora"), tempo + SAIDA_DA_ABERTURA);
    return () => {
      clearTimeout(sair);
      clearTimeout(acabar);
    };
  }, [aVista, tempo]);
  if (fase === "fora") return null;
  return (
    <div className="sb-abertura" data-saindo={fase === "saindo" ? "" : undefined} data-tauri-drag-region>
      <div className="sb-abertura__logo">{aVista ? <LogoSeAbrindo altura={64} /> : null}</div>
      <p className="sb-abertura__credito">Referências: {CREDITO_DO_CITEPROC}</p>
    </div>
  );
}
