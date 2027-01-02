import { useId, useState, type ReactNode } from "react";
import { Etiqueta, type TomDaEtiqueta } from "./Etiqueta";
import Icone from "./Icone";

type Props = {
  /** O nome da seção ("Folha de aprovação"). Em negrito, à esquerda. */
  titulo: ReactNode;
  /** Uma frase curta do que já está preenchido ("12/10/2026 · 3 membros na banca"): a pessoa decide sem abrir. */
  resumo?: ReactNode;
  /** Um aviso curto ao lado do resumo ("Desligado neste trabalho"): uma etiqueta cinza. */
  selo?: string;
  tomDoSelo?: TomDaEtiqueta;
  /** Abre de início (um trabalho que já usa a seção). */
  abertaDeInicio?: boolean;
  /** Controlada por quem usa: a seção abre quando a pessoa chega a um campo dela por outro caminho. */
  aberta?: boolean;
  aoAlternar?: (aberta: boolean) => void;
  children: ReactNode;
};

/**
 * A linha que abre e fecha (R6m-1, polimento; o Francisco aprovou em 18/12/2026): o nome da seção, um resumo do que
 * já está nela e a seta. Fechada, o conteúdo fica na tela com `hidden` (o que a pessoa escreveu não se perde e os
 * campos seguem achando o lugar deles); aberta, ele aparece embaixo, dentro do mesmo cartão. Cores, alturas e letra:
 * `src/estilo/pecas-linha-que-abre.css`.
 */
export function LinhaQueAbre({ titulo, resumo, selo, tomDoSelo = "cinza", abertaDeInicio = false, aberta, aoAlternar, children }: Props) {
  const idDoCorpo = useId();
  const [propria, setPropria] = useState(abertaDeInicio);
  const estaAberta = aberta ?? propria;
  const alternar = () => {
    const nova = !estaAberta;
    if (aberta === undefined) setPropria(nova);
    aoAlternar?.(nova);
  };
  return (
    <div className="ap-linha-que-abre" data-aberta={estaAberta ? "" : undefined}>
      <button type="button" className="ap-linha-que-abre__cabeca" data-parada="" aria-expanded={estaAberta} aria-controls={idDoCorpo} onClick={alternar}>
        <span className="ap-linha-que-abre__titulo" data-livre={resumo || selo ? undefined : ""}>
          {titulo}
        </span>
        {resumo ? <span className="ap-linha-que-abre__resumo">{resumo}</span> : selo ? <span className="ap-linha-que-abre__resumo" /> : null}
        {selo ? <Etiqueta tom={tomDoSelo}>{selo}</Etiqueta> : null}
        <Icone nome={estaAberta ? "abrir-lista" : "seta-direita"} tamanho={18} />
      </button>
      <div id={idDoCorpo} className="ap-linha-que-abre__corpo" hidden={!estaAberta}>
        {children}
      </div>
    </div>
  );
}
