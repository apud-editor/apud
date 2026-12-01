// Quando mostrar o favo se escrevendo numa espera curta (0d-2, ajuste).
//
// A espera da Prévia e do PDF costuma durar só alguns centésimos de segundo:
// mostrar o favo nela seria um piscar. A regra (escolha do Francisco, 01/12/2026):
// - a espera só aparece depois de ATRASO ms (nas esperas mais curtas, nada aparece);
// - depois de aparecer, fica pelo menos MINIMO ms, o tempo de o favo se escrever
//   inteiro (a versão rápida, `.mk-rapida` em abelha.css), mesmo que a espera acabe.
import { useEffect, useRef, useState } from "react";

export const ATRASO_DA_ESPERA = 300;
/** O tempo da escrita rápida do favo (4 × 0,18 s + 0,15 s = 0,87 s); ver abelha.css. */
export const MINIMO_DA_ESPERA = 870;

export interface Espera {
  /** Diz se a espera está acontecendo agora. */
  definir(ativa: boolean): void;
  /** Para tudo (a tela saiu). */
  parar(): void;
}

export function criarEspera(aoMudar: (visivel: boolean) => void, atraso = ATRASO_DA_ESPERA, minimo = MINIMO_DA_ESPERA): Espera {
  let ativa = false;
  let visivel = false;
  let desde = 0;
  let relogio: ReturnType<typeof setTimeout> | undefined;

  const limpar = () => {
    if (relogio !== undefined) clearTimeout(relogio);
    relogio = undefined;
  };
  const mostrar = (v: boolean) => {
    if (visivel === v) return;
    visivel = v;
    aoMudar(v);
  };

  return {
    definir(nova) {
      if (nova === ativa) return;
      ativa = nova;
      limpar();
      if (nova) {
        // Voltou a esperar enquanto ainda estava aparecendo: continua aparecendo.
        if (!visivel) {
          relogio = setTimeout(() => {
            relogio = undefined;
            desde = Date.now();
            mostrar(true);
          }, atraso);
        }
      } else if (visivel) {
        const falta = minimo - (Date.now() - desde);
        if (falta <= 0) mostrar(false);
        else
          relogio = setTimeout(() => {
            relogio = undefined;
            mostrar(false);
          }, falta);
      }
    },
    parar: limpar,
  };
}

/** `true` só quando a espera já passou do atraso (e até o favo terminar de se escrever). */
export function useEsperaVisivel(ativa: boolean): boolean {
  const [visivel, setVisivel] = useState(false);
  const espera = useRef<Espera | null>(null);
  if (!espera.current) espera.current = criarEspera(setVisivel);
  useEffect(() => {
    espera.current!.definir(ativa);
  }, [ativa]);
  useEffect(() => () => espera.current?.parar(), []);
  return visivel;
}
