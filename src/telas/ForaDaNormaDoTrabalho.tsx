import type { Documento } from "../documento/modelo";
import { soANorma } from "../modelos/excecoes";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import { Botao } from "../pecas/Botao";
import Icone from "../pecas/Icone";
import CartaoDeLinhas from "./CartaoDeLinhas";
import { nomeNoIndice } from "./editor-de-modelo";
import { descreverLugar } from "./fora-da-norma-lista";

interface Props {
  fora: ForaDaNormaNoTrabalho;
  documento: Documento;
  nomeDaNorma: string;
  aoIrAoBloco: (lugar: LugarDoBloco) => void;
}

/** "tamanho" vira "Tamanho": o nome da propriedade abre a linha. */
const comInicial = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

interface ItemNaTela {
  propriedade: string;
  pedido: string;
  valor: string;
  origem: string;
}

/** Um bloco (ou um elemento do trabalho todo) com o que ele muda da norma: o nome, e uma linha por propriedade, "pedido → o que o trabalho tem". */
function BlocoForaDaNorma({ titulo, norma, itens, aoIr }: { titulo: string; norma: string; itens: ItemNaTela[]; aoIr?: () => void }) {
  return (
    <div className="fn-bloco">
      <div className="fn-cabeca">
        <span className="fn-titulo" title={titulo}>
          {titulo}
        </span>
        {aoIr && (
          <Botao variante="quieto" altura={28} onClick={aoIr}>
            Ir ao bloco
          </Botao>
        )}
      </div>
      {itens.map((it) => (
        <div key={it.propriedade} className="fn-item">
          <span className="fn-item__nome" title={comInicial(it.propriedade)}>
            {comInicial(it.propriedade)}
          </span>
          {/* O leitor de tela ouve a frase inteira; a seta é só para quem vê. */}
          <span className="ap-so-leitor">{`A ${norma} pede ${it.pedido}; o trabalho tem ${it.valor}.`}</span>
          <span className="fn-item__troca" aria-hidden="true" title={`A ${norma} pede ${it.pedido}`}>
            <span className="fn-item__pedido">{it.pedido}</span>
            <Icone nome="seta-direita" tamanho={15} />
            <strong className="fn-item__valor">{it.valor}</strong>
          </span>
          <span className="fn-item__origem" title={soANorma(it.origem)}>
            {soANorma(it.origem)}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * "Fora da norma" (etapa 3e-3): o que o trabalho tem que sai do que a norma pede. As escolhas de "Todos os iguais"
 * aparecem uma vez cada; os blocos, um por um, só os que têm "só este". Nada aqui muda o trabalho: serve para conferir e
 * para ir ao bloco. Polimento da R6m-1: cada bloco é um cartão de linhas "Propriedade, o que a norma pede → o que o
 * trabalho tem, a fonte", sem frase de alarme (é um aviso, não um erro).
 */
export default function ForaDaNormaDoTrabalho({ fora, documento, nomeDaNorma, aoIrAoBloco }: Props) {
  const total = fora.escolhas.length + fora.blocos.length;
  // As escolhas do trabalho todo, juntas por elemento (Texto: tamanho e fonte numa linha de título só).
  const porElemento = new Map<string, ItemNaTela[]>();
  for (const e of fora.escolhas) porElemento.set(e.elemento, [...(porElemento.get(e.elemento) ?? []), { propriedade: e.propriedade, pedido: e.pedido, valor: e.valor, origem: e.origem }]);
  return (
    <section className="ed fora-da-norma-lista" aria-label="Fora da norma">
      {total === 0 ? (
        <p className="pc-nota">Nada fora da norma: tudo o que o trabalho tem está dentro do que a {nomeDaNorma} pede.</p>
      ) : (
        <>
          <p className="pc-nota fn-resumo">Onde este trabalho difere da {nomeDaNorma}. O Apud aceita e só avisa.</p>
          {porElemento.size > 0 && (
            <CartaoDeLinhas titulo="Em todo o trabalho">
              {[...porElemento].map(([elemento, itens]) => (
                <BlocoForaDaNorma key={elemento} titulo={nomeNoIndice(elemento)} norma={nomeDaNorma} itens={itens} />
              ))}
            </CartaoDeLinhas>
          )}
          {fora.blocos.length > 0 && (
            <CartaoDeLinhas titulo="Só em alguns blocos">
              {fora.blocos.map((b, i) => (
                <BlocoForaDaNorma
                  key={i}
                  titulo={descreverLugar(b.lugar, documento)}
                  norma={nomeDaNorma}
                  itens={b.itens.map((it) => ({ propriedade: it.propriedade, pedido: it.pedido, valor: it.valor, origem: it.origem }))}
                  aoIr={() => aoIrAoBloco(b.lugar)}
                />
              ))}
            </CartaoDeLinhas>
          )}
        </>
      )}
    </section>
  );
}
