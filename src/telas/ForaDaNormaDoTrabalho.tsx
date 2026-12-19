import { useRef } from "react";
import type { Documento } from "../documento/modelo";
import { soANorma } from "../modelos/excecoes";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import { Botao } from "../pecas/Botao";
import Icone from "../pecas/Icone";
import CartaoDeLinhas from "./CartaoDeLinhas";
import { nomeNoIndice } from "./editor-de-modelo";
import { descreverLugar } from "./fora-da-norma-lista";

/** O que "Voltar ao modelo" numa linha pede: a escolha do trabalho todo volta ao valor da norma; a de um bloco perde a exceção. */
export type VoltaDeUmaLinha =
  | { tipo: "escolha"; elemento: string; propriedade: string; valorDaNorma: string }
  | { tipo: "bloco"; lugar: LugarDoBloco; propriedade: string };

interface Props {
  fora: ForaDaNormaNoTrabalho;
  documento: Documento;
  nomeDaNorma: string;
  aoIrAoBloco: (lugar: LugarDoBloco) => void;
  /** "Voltar ao modelo" numa linha. Sem isto, as linhas não têm o botão. */
  aoVoltarAoModelo?: (v: VoltaDeUmaLinha) => void;
}

/** "tamanho" vira "Tamanho": o nome da propriedade abre a linha. */
const comInicial = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

interface ItemNaTela {
  propriedade: string;
  pedido: string;
  valor: string;
  origem: string;
  /** O que "Voltar ao modelo" faz nesta linha. */
  volta: VoltaDeUmaLinha;
}

/** Um bloco (ou um elemento do trabalho todo) com o que ele muda da norma: o nome, e uma linha por propriedade, "pedido → o que o trabalho tem". */
function BlocoForaDaNorma({ titulo, norma, itens, aoIr, aoVoltar }: { titulo: string; norma: string; itens: ItemNaTela[]; aoIr?: () => void; aoVoltar?: (v: VoltaDeUmaLinha, ev: React.MouseEvent<HTMLElement>) => void }) {
  return (
    <div className="fn-bloco">
      <div className="fn-cabeca">
        <span className="fn-titulo" data-dica={titulo}>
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
          <span className="fn-item__nome" data-dica={comInicial(it.propriedade)}>
            {comInicial(it.propriedade)}
          </span>
          {/* O leitor de tela ouve a frase inteira; a seta é só para quem vê. */}
          <span className="ap-so-leitor">{`A ${norma} pede ${it.pedido}; o trabalho tem ${it.valor}.`}</span>
          <span className="fn-item__troca" aria-hidden="true" data-dica={`A ${norma} pede ${it.pedido}`}>
            <span className="fn-item__pedido">{it.pedido}</span>
            <Icone nome="seta-direita" tamanho={15} />
            <strong className="fn-item__valor">{it.valor}</strong>
          </span>
          <span className="fn-item__origem" data-dica={soANorma(it.origem)}>
            {soANorma(it.origem)}
          </span>
          {aoVoltar && (
            <Botao
              variante="quieto"
              altura={24}
              data-voltar=""
              aria-label={`Voltar ao modelo: ${comInicial(it.propriedade)}, ${titulo}`}
              data-dica={`Volta ao que a ${norma} pede: ${it.volta.tipo === "escolha" ? it.volta.valorDaNorma : it.pedido}`}
              onClick={(ev) => aoVoltar(it.volta, ev)}
            >
              Voltar ao modelo
            </Botao>
          )}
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
export default function ForaDaNormaDoTrabalho({ fora, documento, nomeDaNorma, aoIrAoBloco, aoVoltarAoModelo }: Props) {
  const secao = useRef<HTMLElement>(null);
  /** Depois de voltar, a linha some: o foco vai para o "Voltar ao modelo" que ocupa o lugar dela (ou o de antes, ou a seção). */
  const voltar = (v: VoltaDeUmaLinha, ev: React.MouseEvent<HTMLElement>) => {
    const botoes = () => Array.from(secao.current?.querySelectorAll<HTMLElement>("[data-voltar]") ?? []);
    const indice = botoes().indexOf(ev.currentTarget);
    aoVoltarAoModelo?.(v);
    requestAnimationFrame(() => {
      const agora = botoes();
      (agora[Math.min(indice, agora.length - 1)] ?? secao.current)?.focus();
    });
  };
  const total = fora.escolhas.length + fora.blocos.length;
  // As escolhas do trabalho todo, juntas por elemento (Texto: tamanho e fonte numa linha de título só).
  const porElemento = new Map<string, ItemNaTela[]>();
  for (const e of fora.escolhas) porElemento.set(e.elemento, [...(porElemento.get(e.elemento) ?? []), { propriedade: e.propriedade, pedido: e.pedido, valor: e.valor, origem: e.origem, volta: { tipo: "escolha", elemento: e.elemento, propriedade: e.propriedade, valorDaNorma: e.daNorma } }]);
  return (
    <section ref={secao} tabIndex={-1} className="ed fora-da-norma-lista" aria-label="Fora da norma">
      {total === 0 ? (
        <p className="pc-nota">Nada fora da norma: tudo o que o trabalho tem está dentro do que a {nomeDaNorma} pede.</p>
      ) : (
        <>
          <p className="pc-nota fn-resumo">Onde este trabalho difere da {nomeDaNorma}. O Apud aceita e só avisa.</p>
          {porElemento.size > 0 && (
            <CartaoDeLinhas titulo="Em todo o trabalho">
              {[...porElemento].map(([elemento, itens]) => (
                <BlocoForaDaNorma key={elemento} titulo={nomeNoIndice(elemento)} norma={nomeDaNorma} itens={itens} {...(aoVoltarAoModelo ? { aoVoltar: voltar } : {})} />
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
                  itens={b.itens.map((it) => ({ propriedade: it.propriedade, pedido: it.pedido, valor: it.valor, origem: it.origem, volta: { tipo: "bloco" as const, lugar: b.lugar, propriedade: it.propriedade } }))}
                  aoIr={() => aoIrAoBloco(b.lugar)}
                  {...(aoVoltarAoModelo ? { aoVoltar: voltar } : {})}
                />
              ))}
            </CartaoDeLinhas>
          )}
        </>
      )}
    </section>
  );
}
