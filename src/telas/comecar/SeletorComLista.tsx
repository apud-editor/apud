// Um campo que se escolhe numa lista (o tipo, o modelo e o idioma do Novo trabalho): o campo com lista (`CampoComLista`) só
// para ler, e o `Menu` como lista. ↓ abre; as setas andam; Enter escolhe; Esc fecha e o foco fica no campo. Enter com a
// lista fechada é de quem usa (no Novo trabalho, cria).

import { useState, type ReactNode, type RefObject } from "react";
import { CampoComLista } from "../../pecas/Campo";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";

interface Props {
  id: string;
  /** O nome do campo para o leitor de tela (a tela escreve o nome visível numa linha em cima). */
  rotulo: string;
  /** O que o campo mostra: o nome do que está escolhido. */
  valor: string;
  itens: ItemDoMenu[];
  /** Enter com a lista fechada. */
  aoConfirmar?: () => void;
  /** Só para os testes e a galeria: a lista já aberta. */
  abertaDeInicio?: boolean;
}

/** O nome que não coube no campo (termina em "…") aparece inteiro na dica; o que coube não tem dica (R20a). */
function dicaDoCortado(campo: HTMLInputElement, valor: string) {
  if (campo.scrollWidth > campo.clientWidth) campo.dataset.dica = valor;
  else delete campo.dataset.dica;
}

export function SeletorComLista({ id, rotulo, valor, itens, aoConfirmar, abertaDeInicio }: Props) {
  const [aberta, setAberta] = useState(!!abertaDeInicio);
  const lista = (idDaLista: string, ancora: RefObject<HTMLElement | null>): ReactNode => <Menu papel="lista" rotulo={rotulo} id={idDaLista} ancora={ancora} aoFechar={() => setAberta(false)} itens={itens} />;
  return (
    <CampoComLista
      id={id}
      rotulo={rotulo}
      value={valor}
      readOnly
      onChange={() => {}}
      aberta={aberta}
      aoAlternar={setAberta}
      aoConfirmar={() => (aberta ? setAberta(false) : aoConfirmar?.())}
      lista={lista}
      onMouseEnter={(e) => dicaDoCortado(e.currentTarget, valor)}
      onFocus={(e) => dicaDoCortado(e.currentTarget, valor)}
      onMouseDown={(e) => {
        // O clique no campo abre e fecha a lista (o campo é só para ler: não há texto para pôr o cursor).
        e.preventDefault();
        e.currentTarget.focus();
        setAberta(!aberta);
      }}
    />
  );
}
