// A escolha do esqueleto de texto (etapa 16d): os cartões dos esqueletos que vêm no Apud e dos que a pessoa
// guardou, com "Em branco" na frente quando é um trabalho novo. Serve ao "Novo trabalho" (o assistente) e ao
// "Esqueleto…" do menu Inserir. Cada esqueleto da pessoa tem o "Apagar" (a tela de quem usa confirma antes).

import type { TipoDeTrabalho } from "../documento/modelo";
import type { EsqueletoDisponivel } from "../esqueletos/esqueleto";
import type { EsqueletosDisponiveis } from "./esqueletos-disponiveis";

/** O código da escolha "Em branco": o trabalho começa sem seções. */
export const EM_BRANCO = "em-branco";

/**
 * Os esqueletos do Apud que combinam com cada tipo de trabalho (17e-C, item 13): só uma ajuda para achar o esqueleto na
 * lista, que "combina com" o tipo escolhido no alto. Nenhum vem marcado sozinho, e todos servem em qualquer tipo.
 * Os esqueletos da pessoa não entram: o Apud não sabe para que tipo ela os fez.
 */
export const ESQUELETOS_DO_TIPO: Record<TipoDeTrabalho, string[]> = {
  disciplina: ["apud:resenha", "apud:fichamento", "apud:estudo-de-caso"],
  estagio: ["apud:relato-de-experiencia", "apud:estudo-de-caso"],
  artigo: ["apud:artigo", "apud:resenha"],
  tcc: ["apud:tcc", "apud:projeto-de-pesquisa"],
};

/** O tipo, em poucas palavras, para o "combina com …" ("TCC", "artigo"). */
const TIPO_CURTO: Record<TipoDeTrabalho, string> = {
  disciplina: "trabalho de disciplina",
  estagio: "relatório de estágio",
  artigo: "artigo",
  tcc: "TCC",
};

/** O esqueleto combina com o tipo escolhido? */
export const combinaComOTipo = (e: EsqueletoDisponivel, tipo: TipoDeTrabalho | undefined) => !!tipo && ESQUELETOS_DO_TIPO[tipo].includes(e.id);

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
  /**
   * A lista compacta do Novo trabalho (17e-C): o nome e o número de seções numa linha, a orientação ao passar o mouse,
   * "combina com …" nos que servem ao `tipo`, e esses vêm antes dos outros.
   */
  compacta?: boolean;
  /** O tipo de trabalho escolhido (só na lista compacta). */
  tipo?: TipoDeTrabalho;
}

/** Os cartões dos esqueletos. */
export default function EscolhaDoEsqueleto({ disponiveis, escolhido, aoEscolher, comEmBranco = false, aoApagar, umaColuna = false, compacta = false, tipo }: Props) {
  // Na lista compacta, os que combinam com o tipo vêm primeiro (a ordem de dentro de cada grupo é a de sempre).
  const doApud = compacta ? [...disponiveis.doApud.filter((e) => combinaComOTipo(e, tipo)), ...disponiveis.doApud.filter((e) => !combinaComOTipo(e, tipo))] : disponiveis.doApud;
  const cartao = (e: EsqueletoDisponivel) => (
    <div key={e.id} className="cartao-do-esqueleto">
      <label className={`cartao-escolha ${escolhido === e.id ? "on" : ""}`} title={compacta ? e.esqueleto.descricao : undefined}>
        <input type="radio" name="esqueleto-de-texto" checked={escolhido === e.id} onChange={() => aoEscolher(e.id)} />
        <span>
          <b>{e.esqueleto.nome}</b>
          {compacta ? (
            <>
              <span className="dica-form">{fraseDasSecoes(e)}</span>
              {tipo && combinaComOTipo(e, tipo) && <span className="combina-com">combina com {TIPO_CURTO[tipo]}</span>}
              {/* A orientação aparece ao passar o mouse; o leitor de tela a lê aqui. */}
              {e.esqueleto.descricao && <span className="oculto">{e.esqueleto.descricao}</span>}
            </>
          ) : (
            <span className="dica-form">{[e.esqueleto.descricao, fraseDasSecoes(e)].filter(Boolean).join(" · ")}</span>
          )}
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
      <fieldset className={`cartoes ${umaColuna ? "uma-coluna" : ""} ${compacta ? "compacta" : ""}`}>
        <legend className="oculto">Esqueleto de texto</legend>
        {comEmBranco && (
          <label className={`cartao-escolha ${escolhido === EM_BRANCO ? "on" : ""}`} title={compacta ? "Sem seções: você escreve os títulos." : undefined}>
            <input type="radio" name="esqueleto-de-texto" checked={escolhido === EM_BRANCO} onChange={() => aoEscolher(EM_BRANCO)} />
            <span>
              <b>Em branco</b>
              {compacta ? <span className="oculto">Sem seções: você escreve os títulos.</span> : <span className="dica-form">Sem seções: você escreve os títulos.</span>}
            </span>
          </label>
        )}
        {doApud.map(cartao)}
      </fieldset>
      {(disponiveis.daPessoa.length > 0 || disponiveis.ilegiveis.length > 0) && (
        <>
          <h3 className="gl-secao">Seus esqueletos</h3>
          {disponiveis.daPessoa.length > 0 && (
            <fieldset className={`cartoes ${umaColuna ? "uma-coluna" : ""} ${compacta ? "compacta" : ""}`}>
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
