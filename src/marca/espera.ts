// Quando mostrar o carregando numa espera (0d-2; regra nova na 0d-4).
//
// A espera da Prévia e do PDF costuma durar só alguns centésimos de segundo:
// mostrar o favo nela seria um piscar. As regras (escolhas do Francisco, 01/12/2026):
// - a espera só aparece depois de ATRASO ms (nas esperas mais curtas, nada aparece);
// - enquanto espera, a abelha escreve a página e fica esperando ao fim dela;
// - quando a espera acaba, a espera fica "terminando": a abelha acaba a página
//   depressa e a página vira colmeia (Marca.tsx, `terminarAEscrita`); só quando
//   o desenho avisa que terminou (`terminou`) a espera some. Se o aviso não vier
//   (o desenho saiu da tela, por exemplo), some sozinha depois de FOLGA ms.
import { useEffect, useRef, useState } from "react";

export const ATRASO_DA_ESPERA = 300;
/**
 * Uma vez à vista, a espera fica pelo menos isto (ms) antes de terminar
 * (correção de 02/12/2026, o Francisco: "a da prévia muito rápida"): uma espera
 * de 0,35 s mostrava a abelha e a tirava num piscar.
 */
export const MINIMO_A_VISTA = 600;
/** Quanto a espera fica "terminando", no máximo, se o desenho não avisar que terminou. */
export const FOLGA_PARA_TERMINAR = 3000;

export type EstadoDaEspera = "escondida" | "esperando" | "terminando";

export interface Espera {
  /** Diz se a espera está acontecendo agora. */
  definir(ativa: boolean): void;
  /** O desenho avisa que acabou de virar colmeia: a espera pode sumir. */
  terminou(): void;
  /** Para tudo (a tela saiu). */
  parar(): void;
}

export function criarEspera(aoMudar: (estado: EstadoDaEspera) => void, atraso = ATRASO_DA_ESPERA, folga = FOLGA_PARA_TERMINAR, minimo = MINIMO_A_VISTA): Espera {
  let ativa = false;
  let estado: EstadoDaEspera = "escondida";
  let relogio: ReturnType<typeof setTimeout> | undefined;
  /** Quando a espera ficou à vista (para o mínimo). */
  let desde = 0;

  const limpar = () => {
    if (relogio !== undefined) clearTimeout(relogio);
    relogio = undefined;
  };
  const mudar = (novo: EstadoDaEspera) => {
    if (estado === novo) return;
    estado = novo;
    aoMudar(novo);
  };
  const agendarAparecer = () => {
    limpar();
    relogio = setTimeout(() => {
      relogio = undefined;
      desde = Date.now();
      mudar("esperando");
    }, atraso);
  };
  const terminar = () => {
    mudar("terminando");
    limpar();
    relogio = setTimeout(() => {
      relogio = undefined;
      esconder();
    }, folga);
  };
  const esconder = () => {
    limpar();
    mudar("escondida");
    // Uma espera nova começou enquanto a outra terminava: ela tem o seu próprio atraso.
    if (ativa) agendarAparecer();
  };

  return {
    definir(nova) {
      if (nova === ativa) return;
      ativa = nova;
      if (estado === "escondida") {
        if (nova) agendarAparecer();
        else limpar();
      } else if (estado === "esperando" && !nova) {
        // Ficou à vista há pouco: espera o mínimo antes de terminar (a não ser que outra espera comece).
        const falta = minimo - (Date.now() - desde);
        limpar();
        if (falta <= 0) terminar();
        else
          relogio = setTimeout(() => {
            relogio = undefined;
            if (!ativa) terminar();
          }, falta);
      } else if (estado === "esperando" && nova) {
        // Voltou a esperar dentro do mínimo: continua à vista, sem terminar.
        limpar();
      }
      // "terminando": termina de virar colmeia; uma espera nova é vista em `esconder`.
    },
    terminou() {
      if (estado === "terminando") esconder();
    },
    parar() {
      // A tela saiu: a espera deixa de ser pedida. Assim, se a mesma tela for montada de novo
      // (o React faz isso duas vezes no modo de desenvolvimento), o "definir(true)" seguinte recomeça.
      ativa = false;
      limpar();
    },
  };
}

/** O carregando de uma espera: se aparece, se já pode virar colmeia (`pronto`) e o aviso de que terminou. */
export function useEspera(ativa: boolean): { visivel: boolean; pronto: boolean; terminou: () => void } {
  const [estado, setEstado] = useState<EstadoDaEspera>("escondida");
  const espera = useRef<Espera | null>(null);
  if (!espera.current) espera.current = criarEspera(setEstado);
  useEffect(() => {
    espera.current!.definir(ativa);
  }, [ativa]);
  useEffect(() => () => espera.current?.parar(), []);
  const terminou = useRef(() => espera.current?.terminou()).current;
  return { visivel: estado !== "escondida", pronto: estado === "terminando", terminou };
}
