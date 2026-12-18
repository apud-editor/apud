import type { Documento } from "../documento/modelo";
import { soANorma } from "../modelos/excecoes";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import { Botao } from "../pecas/Botao";
import CartaoDeLinhas from "./CartaoDeLinhas";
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
 * ir ao bloco. Em dois cartões de linhas, como as outras páginas da janela (R6m-1).
 */
export default function ForaDaNormaDoTrabalho({ fora, documento, nomeDaNorma, aoIrAoBloco }: Props) {
  const total = fora.escolhas.length + fora.blocos.length;
  return (
    <section className="ed fora-da-norma-lista" aria-label="Fora da norma">
      {total === 0 ? (
        <p className="pc-nota">Nada fora da norma: tudo o que o trabalho tem está dentro do que a {nomeDaNorma} pede.</p>
      ) : (
        <>
          <p className="pc-nota">
            O Apud aceita estas mudanças e avisa: a {nomeDaNorma} pede outra coisa. Se o curso ou o orientador pediu assim, está certo; senão, dá para voltar ao do modelo.
          </p>
          {fora.escolhas.length > 0 && (
            <CartaoDeLinhas titulo="Em todo o trabalho">
              {fora.escolhas.map((e) => (
                <div key={`${e.elemento}|${e.propriedade}`} className="pc-linha cfg-linha fn-linha">
                  <div className="pc-rotulo-linha">
                    <span className="pc-rotulo fora-escolha">
                      <strong>{nomeNoIndice(e.elemento)}</strong>
                      {` · ${e.propriedade}: ${e.valor}`}
                    </span>
                  </div>
                  <p className="pc-nota">{`A ${e.norma} pede ${e.pedido} (${soANorma(e.origem)}).`}</p>
                </div>
              ))}
            </CartaoDeLinhas>
          )}
          {fora.blocos.length > 0 && (
            <CartaoDeLinhas titulo="Só em alguns blocos">
              {fora.blocos.map((b, i) => (
                <div key={i} className="pc-linha cfg-linha fn-linha">
                  <div className="pc-rotulo-linha">
                    <span className="pc-rotulo fora-lugar">{descreverLugar(b.lugar, documento)}</span>
                  </div>
                  <div className="pc-controle">
                    <Botao altura={28} onClick={() => aoIrAoBloco(b.lugar)}>
                      Ir ao bloco
                    </Botao>
                  </div>
                  {b.itens.map((it) => (
                    <p key={`${it.elemento}|${it.propriedade}`} className="pc-nota">
                      {it.aviso}
                    </p>
                  ))}
                </div>
              ))}
            </CartaoDeLinhas>
          )}
        </>
      )}
    </section>
  );
}
