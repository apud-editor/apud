import type { Documento } from "../documento/modelo";
import { soANorma } from "../modelos/excecoes";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import { nomeNoIndice } from "./editor-de-modelo";
import { descreverLugar } from "./fora-da-norma-lista";

interface Props {
  fora: ForaDaNormaNoTrabalho;
  documento: Documento;
  nomeDaNorma: string;
  aoIrAoBloco: (lugar: LugarDoBloco) => void;
}

/**
 * "Fora da norma" (etapa 3e-3): o que o trabalho tem que sai do que a norma pede.
 * As escolhas de "Todos os iguais" aparecem uma vez cada; os blocos, um por um,
 * só os que têm "só este". Nada aqui muda o trabalho: serve para conferir e para
 * ir ao bloco.
 */
export default function ForaDaNormaDoTrabalho({ fora, documento, nomeDaNorma, aoIrAoBloco }: Props) {
  const total = fora.escolhas.length + fora.blocos.length;
  return (
    <fieldset className="grupo-form fora-da-norma-lista">
      <legend>Fora da norma</legend>
      {total === 0 ? (
        <p className="dica-form">Nada fora da norma: tudo o que o trabalho tem está dentro do que a {nomeDaNorma} pede.</p>
      ) : (
        <>
          <p className="dica-form">
            O Apud aceita estas mudanças e avisa: a {nomeDaNorma} pede outra coisa. Se o curso ou o orientador pediu assim, está certo; senão, dá para voltar ao do modelo.
          </p>
          {fora.escolhas.length > 0 && (
            <>
              <h3 className="fora-titulo">Em todo o trabalho</h3>
              <ul className="fora-itens">
                {fora.escolhas.map((e) => (
                  <li key={`${e.elemento}|${e.propriedade}`}>
                    <span className="fora-escolha">
                      <strong>{nomeNoIndice(e.elemento)}</strong>
                      {` · ${e.propriedade}: ${e.valor}`}
                      <span className="dica-form">{` — a ${e.norma} pede ${e.pedido} (${soANorma(e.origem)})`}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {fora.blocos.length > 0 && (
            <>
              <h3 className="fora-titulo">Só em alguns blocos</h3>
              <ul className="fora-itens">
                {fora.blocos.map((b, i) => (
                  <li key={i}>
                    <span className="fora-lugar">{descreverLugar(b.lugar, documento)}</span>
                    {b.itens.map((it) => (
                      <span key={`${it.elemento}|${it.propriedade}`} className="dica-form fora-aviso">
                        {it.aviso}
                      </span>
                    ))}
                    <button type="button" className="btn" onClick={() => aoIrAoBloco(b.lugar)}>
                      Ir ao bloco
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </fieldset>
  );
}
