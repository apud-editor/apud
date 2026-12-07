// A prévia de uma citação nas janelas ("Na norma: (Silva, 2019, p. 15)") e os
// pedaços dela na tela.
//
// Nos estilos do Apud, a prévia vem na hora, do motor do Apud. Num estilo
// importado (4a-3b, decisão 17), quem monta a citação é o processador, no
// worker: a prévia chega depois, e a janela espera a resposta para mostrá-la
// (escolha do Francisco, 01/12/2026), com o que tinha antes enquanto isso.

import { useEffect, useMemo, useState } from "react";
import type { Bloco, Citacao } from "../documento/modelo";
import type { CitacaoMontada, Pedaco } from "../citacoes/motor";

/**
 * Como uma citação ficaria na norma: na hora, ou quando o worker responder.
 * Com `lugar` (14e), a citação é montada no lugar dela no texto; sem ele, no fim.
 */
export type PreviaDaCitacao = (c: Citacao, lugar?: { blocos: Bloco[]; indice: number }) => CitacaoMontada | null | Promise<CitacaoMontada | null>;

/**
 * O resultado de uma prévia que pode chegar depois. `chave` diz quando pedir
 * de novo (a citação mudou). Enquanto a resposta não chega, fica a anterior.
 */
export function usePrevia(calcular: () => CitacaoMontada | null | Promise<CitacaoMontada | null>, chave: string): CitacaoMontada | null {
  const pedido = useMemo(() => {
    try {
      return calcular();
    } catch {
      return null;
    }
    // A chave diz quando a citação mudou; `calcular` é refeita a cada desenho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  const [chegou, setChegou] = useState<CitacaoMontada | null>(null);
  useEffect(() => {
    if (!(pedido instanceof Promise)) return;
    let viva = true;
    pedido.then(
      (r) => viva && setChegou(r),
      () => viva && setChegou(null),
    );
    return () => {
      viva = false;
    };
  }, [pedido]);
  return pedido instanceof Promise ? chegou : pedido;
}

/** Um pedaço da citação com as marcas: o itálico (et al., apud) e, num estilo importado, o negrito, o sobrescrito e o versalete. */
function PedacoNaTela({ p }: { p: Pedaco }) {
  let e: React.ReactNode = p.texto;
  if (p.italico) e = <i>{e}</i>;
  if (p.versalete) e = <span style={{ fontVariant: "small-caps" }}>{e}</span>;
  if (p.negrito) e = <b>{e}</b>;
  if (p.sobrescrito) e = <sup>{e}</sup>;
  if (p.subscrito) e = <sub>{e}</sub>;
  return <>{e}</>;
}

/** Os pedaços de uma citação na tela. */
export function PedacosDaCitacao({ pedacos }: { pedacos: Pedaco[] }) {
  return (
    <>
      {pedacos.map((p, i) => (
        <PedacoNaTela key={i} p={p} />
      ))}
    </>
  );
}

/** Os pedaços de uma citação como elementos do editor (fora do React). */
export function pedacosNoDom(pedacos: Pedaco[]): (HTMLElement | Text)[] {
  return pedacos.map((p) => {
    let no: HTMLElement | Text = document.createTextNode(p.texto);
    const envolver = (etiqueta: string, estilo?: string) => {
      const e = document.createElement(etiqueta);
      if (estilo) e.style.fontVariant = estilo;
      e.append(no);
      no = e;
    };
    if (p.italico) envolver("i");
    if (p.versalete) envolver("span", "small-caps");
    if (p.negrito) envolver("b");
    if (p.sobrescrito) envolver("sup");
    if (p.subscrito) envolver("sub");
    return no;
  });
}
