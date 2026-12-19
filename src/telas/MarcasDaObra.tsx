// As marcas de uma obra que não é citada no texto (parte 5d-2, ideias 24 e 32):
// "adicionar nas referências" e "marcar como consultada". Aparecem só nas obras
// sem citação: numa obra citada, a marca não faz sentido (escolha do Francisco,
// 02/12/2026). Com a marca posta, vira um selo discreto com "tirar".

import { Botao } from "../pecas/Botao";
import { Etiqueta } from "../pecas/Etiqueta";
import type { ObraSemCitacao } from "../documento/modelo";
import { EXPLICACAO_DA_MARCA, NOME_DA_MARCA } from "../referencias/marcas";

export function MarcasDaObra({ marca, aoMarcar }: { marca: ObraSemCitacao | null | undefined; aoMarcar: (m: ObraSemCitacao | null) => void }) {
  if (marca) {
    return (
      <div className="marcas-da-obra">
        <span data-dica={EXPLICACAO_DA_MARCA[marca]}>
          <Etiqueta>{NOME_DA_MARCA[marca]}</Etiqueta>
        </span>
        <Botao variante="quieto" altura={24} onClick={() => aoMarcar(null)} aria-label={`Tirar a marca “${NOME_DA_MARCA[marca]}”`}>
          tirar
        </Botao>
      </div>
    );
  }
  return (
    <div className="marcas-da-obra">
      <Botao variante="quieto" altura={24} onClick={() => aoMarcar("nas referências")} data-dica={EXPLICACAO_DA_MARCA["nas referências"]}>
        adicionar nas referências
      </Botao>
      <Botao variante="quieto" altura={24} onClick={() => aoMarcar("consultada")} data-dica={EXPLICACAO_DA_MARCA.consultada}>
        marcar como consultada
      </Botao>
    </div>
  );
}

/** O que a marca "fora da lista" explica à pessoa. */
export const EXPLICACAO_DE_FORA_DA_LISTA = "A obra continua citada no texto, mas não entra na lista de referências do fim (a obra que só se cita de passagem, como numa resenha).";

/**
 * A marca "fora da lista" (5f-1a, tela na 5f-4b): vale só para a obra citada no texto, a que sem a marca
 * entraria na lista. Posta, vira um selo discreto com "pôr na lista".
 */
export function ForaDaListaDaObra({ fora, aoMudar }: { fora: boolean; aoMudar: (fora: boolean) => void }) {
  if (fora) {
    return (
      <div className="marcas-da-obra">
        <span data-dica={EXPLICACAO_DE_FORA_DA_LISTA}>
          <Etiqueta>fora da lista</Etiqueta>
        </span>
        <Botao variante="quieto" altura={24} onClick={() => aoMudar(false)} aria-label="Pôr a obra de volta na lista de referências">
          pôr na lista
        </Botao>
      </div>
    );
  }
  return (
    <div className="marcas-da-obra">
      <Botao variante="quieto" altura={24} onClick={() => aoMudar(true)} data-dica={EXPLICACAO_DE_FORA_DA_LISTA}>
        tirar da lista de referências
      </Botao>
    </div>
  );
}
