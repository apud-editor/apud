import { useState } from "react";
import { CampoComLista } from "../pecas/Campo";
import { Menu, type ItemDoMenu } from "../pecas/Menu";

/** Uma lista de valores com os itens que o Menu mostra (com a caixa, como as listas das outras linhas da janela). */
export default function ListaDaJanela({ id, rotulo, valor, itens }: { id: string; rotulo: string; valor: string; itens: ItemDoMenu[] }) {
  const [aberta, setAberta] = useState(false);
  return (
    <CampoComLista
      id={id}
      rotulo={rotulo}
      value={valor}
      readOnly
      onChange={() => {}}
      aberta={aberta}
      aoAlternar={setAberta}
      onMouseDown={(ev) => {
        ev.preventDefault();
        setAberta(!aberta);
      }}
      lista={(idDaLista, ancora) => <Menu papel="lista" id={idDaLista} rotulo={rotulo} ancora={ancora} aoFechar={() => setAberta(false)} itens={itens} />}
    />
  );
}
