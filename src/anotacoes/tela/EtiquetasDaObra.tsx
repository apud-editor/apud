// As etiquetas de uma obra e o "+ Etiqueta" (R15g): no painel da Biblioteca e na página da obra, nas Anotações.

import { useRef, useState } from "react";
import { Botao } from "../../pecas/Botao";
import { Etiqueta } from "../../pecas/Etiqueta";
import { etiquetasDaObra } from "../etiquetas";
import { anotacoesDaPessoa, type LojaDasAnotacoes } from "../guardada";
import { MenuDeEtiquetas, useEtiquetas } from "./MenuDeEtiquetas";

interface Props {
  obra: string;
  existe?: (obra: string) => boolean;
  loja?: LojaDasAnotacoes;
  /** O menu abriu ou fechou (a Biblioteca espera fechar para esconder a obra que saiu do filtro). */
  aoAbrirOMenu?: (aberto: boolean) => void;
}

export function EtiquetasDaObra({ obra, existe, loja = anotacoesDaPessoa, aoAbrirOMenu }: Props) {
  const estado = useEtiquetas(loja);
  const botao = useRef<HTMLButtonElement>(null);
  const [aberto, setAberto] = useState(false);
  const abrir = (a: boolean) => {
    setAberto(a);
    aoAbrirOMenu?.(a);
  };
  const dela = estado?.tipo === "pronta" ? etiquetasDaObra(estado.etiquetas, obra) : [];
  return (
    <span className="et-linha">
      {dela.map((e) => (
        <Etiqueta key={e.codigo} tom="cinza">
          {e.nome}
        </Etiqueta>
      ))}
      <Botao ref={botao} variante="quieto" altura={28} icone="novo" aria-haspopup="menu" aria-expanded={aberto} onClick={() => abrir(!aberto)}>
        Etiqueta
      </Botao>
      {aberto ? <MenuDeEtiquetas ancora={botao} obras={[obra]} {...(existe ? { existe } : {})} loja={loja} aoFechar={() => abrir(false)} /> : null}
    </span>
  );
}
