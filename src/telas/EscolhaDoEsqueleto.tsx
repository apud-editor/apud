// A escolha do esqueleto de texto (etapa 16d): os cartões dos esqueletos que vêm no Apud e dos que a pessoa
// guardou, com "Em branco" na frente quando é um trabalho novo. Serve ao "Novo trabalho" (o assistente) e ao
// "Esqueleto…" do menu Inserir. Cada esqueleto da pessoa tem o "Apagar" (a tela de quem usa confirma antes).

import type { EsqueletoDisponivel } from "../esqueletos/esqueleto";
import type { EsqueletosDisponiveis } from "./esqueletos-disponiveis";

/** O código da escolha "Em branco": o trabalho começa sem seções. */
export const EM_BRANCO = "em-branco";

/** Quantas seções o esqueleto tem, em palavras ("8 seções"). */
export function fraseDasSecoes(e: EsqueletoDisponivel): string {
  const n = e.esqueleto.itens.filter((i) => i.tipo === "secao").length;
  return n === 1 ? "1 seção" : `${n} seções`;
}

interface Props {
  disponiveis: EsqueletosDisponiveis;
  /** O código do escolhido: o `id` de um esqueleto ou EM_BRANCO. */
  escolhido: string;
  aoEscolher: (id: string) => void;
  /** Com "Em branco" na frente (o trabalho novo). */
  comEmBranco?: boolean;
  /** Pede para apagar um esqueleto da pessoa. Sem isto, não há "Apagar". */
  aoApagar?: (e: EsqueletoDisponivel) => void;
  /** Uma coluna só, para a janela estreita. */
  umaColuna?: boolean;
}

/** Os cartões dos esqueletos. */
export default function EscolhaDoEsqueleto({ disponiveis, escolhido, aoEscolher, comEmBranco = false, aoApagar, umaColuna = false }: Props) {
  const cartao = (e: EsqueletoDisponivel) => (
    <div key={e.id} className="cartao-do-esqueleto">
      <label className={`cartao-escolha ${escolhido === e.id ? "on" : ""}`}>
        <input type="radio" name="esqueleto-de-texto" checked={escolhido === e.id} onChange={() => aoEscolher(e.id)} />
        <span>
          <b>{e.esqueleto.nome}</b>
          <span className="dica-form">{[e.esqueleto.descricao, fraseDasSecoes(e)].filter(Boolean).join(" · ")}</span>
        </span>
      </label>
      {aoApagar && e.daPessoa && (
        <button type="button" className="mini cartao-apagar" onClick={() => aoApagar(e)} aria-label={`Apagar o esqueleto “${e.esqueleto.nome}”`}>
          Apagar
        </button>
      )}
    </div>
  );
  return (
    <>
      <fieldset className={`cartoes ${umaColuna ? "uma-coluna" : ""}`}>
        <legend className="oculto">Esqueleto de texto</legend>
        {comEmBranco && (
          <label className={`cartao-escolha ${escolhido === EM_BRANCO ? "on" : ""}`}>
            <input type="radio" name="esqueleto-de-texto" checked={escolhido === EM_BRANCO} onChange={() => aoEscolher(EM_BRANCO)} />
            <span>
              <b>Em branco</b>
              <span className="dica-form">Sem seções: você escreve os títulos.</span>
            </span>
          </label>
        )}
        {disponiveis.doApud.map(cartao)}
      </fieldset>
      {(disponiveis.daPessoa.length > 0 || disponiveis.ilegiveis.length > 0) && (
        <>
          <h3 className="gl-secao">Seus esqueletos</h3>
          {disponiveis.daPessoa.length > 0 && (
            <fieldset className={`cartoes ${umaColuna ? "uma-coluna" : ""}`}>
              <legend className="oculto">Seus esqueletos</legend>
              {disponiveis.daPessoa.map(cartao)}
            </fieldset>
          )}
          {disponiveis.ilegiveis.length > 0 && (
            <p className="erro-form" role="status">
              {disponiveis.ilegiveis.length === 1 ? "Um arquivo da pasta de modelos não pôde ser lido como esqueleto: " : "Estes arquivos da pasta de modelos não puderam ser lidos como esqueleto: "}
              {disponiveis.ilegiveis.map((a) => `“${a.arquivo}” (${a.erro})`).join("; ")}
            </p>
          )}
        </>
      )}
    </>
  );
}
