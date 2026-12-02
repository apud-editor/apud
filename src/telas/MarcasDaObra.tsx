// As marcas de uma obra que não é citada no texto (parte 5d-2, ideias 24 e 32):
// "adicionar nas referências" e "marcar como consultada". Aparecem só nas obras
// sem citação: numa obra citada, a marca não faz sentido (escolha do Francisco,
// 02/12/2026). Com a marca posta, vira um selo discreto com "tirar".

import type { ObraSemCitacao } from "../documento/modelo";
import { EXPLICACAO_DA_MARCA, NOME_DA_MARCA } from "../referencias/marcas";

export function MarcasDaObra({ marca, aoMarcar }: { marca: ObraSemCitacao | null | undefined; aoMarcar: (m: ObraSemCitacao | null) => void }) {
  if (marca) {
    return (
      <div className="marcas-da-obra">
        <span className="lr-selo" title={EXPLICACAO_DA_MARCA[marca]}>
          {NOME_DA_MARCA[marca]}
        </span>
        <button type="button" className="mini" onClick={() => aoMarcar(null)} aria-label={`Tirar a marca “${NOME_DA_MARCA[marca]}”`}>
          tirar
        </button>
      </div>
    );
  }
  return (
    <div className="marcas-da-obra">
      <button type="button" className="mini" onClick={() => aoMarcar("nas referências")} title={EXPLICACAO_DA_MARCA["nas referências"]}>
        adicionar nas referências
      </button>
      <button type="button" className="mini" onClick={() => aoMarcar("consultada")} title={EXPLICACAO_DA_MARCA.consultada}>
        marcar como consultada
      </button>
    </div>
  );
}
