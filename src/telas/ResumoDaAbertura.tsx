// O resumo na linha "Abertura" (R8g, linha 27): os nomes das peças, "capa, folha de rosto, errata…". Quando não cabem na
// largura que sobra, a linha diz quantas partes tem ("Abertura · 7 partes") em vez de cortar o nome no meio.

import { useLayoutEffect, useRef, useState } from "react";
import type { BlocoDaAbertura } from "../documento/modelo";
import { resumoDaAbertura } from "./abertura";

/** "1 parte", "7 partes". */
export const quantasPartes = (n: number) => (n === 1 ? "1 parte" : `${n} partes`);

export default function ResumoDaAbertura({ blocos }: { blocos: BlocoDaAbertura[] }) {
  const nomes = resumoDaAbertura(blocos);
  const caixa = useRef<HTMLSpanElement>(null);
  const gemeo = useRef<HTMLSpanElement>(null);
  const [cabe, setCabe] = useState(true);
  useLayoutEffect(() => {
    const c = caixa.current;
    const g = gemeo.current;
    if (!c || !g) return;
    // O gêmeo escondido tem os nomes inteiros, sem cortar: se ele é mais largo que a caixa, os nomes não cabem.
    const medir = () => setCabe(g.offsetWidth <= c.clientWidth);
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const olho = new ResizeObserver(medir);
    olho.observe(c);
    return () => olho.disconnect();
  }, [nomes]);
  const semPartes = blocos.length === 0;
  return (
    <span ref={caixa} className="ab-recolhida-nomes">
      {cabe || semPartes ? nomes : `· ${quantasPartes(blocos.length)}`}
      <span ref={gemeo} className="ab-recolhida-gemeo" aria-hidden="true">
        {nomes}
      </span>
    </span>
  );
}
