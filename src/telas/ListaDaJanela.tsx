import { useState } from "react";
import { CampoComLista } from "../pecas/Campo";
import { Menu, type ItemDoMenu } from "../pecas/Menu";

/** Uma lista de valores com os itens que o Menu mostra. Nas Configurações, sem a caixa (R19b), como as outras linhas. */
export default function ListaDaJanela({ id, rotulo, valor, itens, semCaixa }: { id: string; rotulo: string; valor: string; itens: ItemDoMenu[]; semCaixa?: boolean }) {
  const [aberta, setAberta] = useState(false);
  return (
    <CampoComLista
      id={id}
      rotulo={rotulo}
      value={valor}
      readOnly
      semCaixa={semCaixa}
      onChange={() => {}}
      aberta={aberta}
      aoAlternar={setAberta}
      onMouseDown={(ev) => {
        // O teclado vai para o campo: as setas andam na lista, e o Esc fecha só ela, e não a janela.
        ev.preventDefault();
        ev.currentTarget.focus();
        setAberta(!aberta);
      }}
      lista={(idDaLista, ancora) => <Menu papel="lista" id={idDaLista} rotulo={rotulo} ancora={ancora} aoFechar={() => setAberta(false)} itens={itens} />}
    />
  );
}
