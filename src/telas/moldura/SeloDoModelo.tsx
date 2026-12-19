// O selo do modelo, no cabeçalho (R6a): a etiqueta redonda com o nome do modelo, que abre a escolha do modelo (os do
// Apud, os da pessoa e "Salvar como modelo…") na peça `Menu`. Aberto, fica aceso.

import { useRef, useState } from "react";
import Icone from "../../pecas/Icone";
import { Menu } from "../../pecas/Menu";
import { itensNaPeca, type ItemDeMenu } from "../menus";

interface Props {
  nome: string;
  /** O nome inteiro, para o mouse ("ABNT (NBR 14724) · trocar o modelo"). */
  dica: string;
  itens: () => ItemDeMenu[];
}

export default function SeloDoModelo({ nome, dica, itens }: Props) {
  const [lista, setLista] = useState<ItemDeMenu[] | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={botao}
        type="button"
        className="md-selo"
        data-dica={dica}
        aria-label={`Modelo do trabalho: ${nome}`}
        aria-haspopup="menu"
        aria-expanded={lista !== null}
        data-aceso={lista ? "" : undefined}
        onClick={() => setLista(lista ? null : itens())}
        onKeyDown={(ev) => {
          if (ev.key === "ArrowDown" && !lista) {
            ev.preventDefault();
            setLista(itens());
          }
        }}
      >
        <span className="md-selo__nome">{nome}</span>
        <Icone nome="abrir-lista" tamanho={18} />
      </button>
      {lista ? <Menu rotulo="Modelo do trabalho" itens={itensNaPeca(lista)} ancora={botao} aoFechar={() => setLista(null)} /> : null}
    </>
  );
}
