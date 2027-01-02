import { useRef } from "react";
import type { Documento } from "../documento/modelo";
import type { Mudanca } from "./o-que-mudou";
import { nomeDoAssunto, type AssuntoComLinhas } from "./configuracoes-assuntos";
import { soANorma } from "../modelos/excecoes";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import type { VoltaDaMudanca } from "./o-que-mudou";
import { Botao } from "../pecas/Botao";
import Icone from "../pecas/Icone";
import CartaoDeLinhas from "./CartaoDeLinhas";
import type { AjustesDoTrabalho } from "../arquivos/formato";
import { comAsParadas, semAEscolha, type EscolhaSemValer, type EscolhasSemValer } from "./escolhas-sem-valer";
import { descreverLugar } from "./fora-da-norma-lista";

/** O que "Voltar ao modelo" numa linha pede: uma mudança do trabalho todo volta ao valor do modelo; a de um bloco perde a exceção. */
export type VoltaDeUmaLinha = VoltaDaMudanca | { tipo: "bloco"; lugar: LugarDoBloco; propriedade: string };

interface Props {
  fora: ForaDaNormaNoTrabalho;
  documento: Documento;
  nomeDaNorma: string;
  /** Tudo o que o trabalho tem diferente do modelo (o-que-mudou.ts). */
  mudancas: readonly Mudanca[];
  /** As escolhas do trabalho que não valem (R27o-4), e o que a pessoa decide delas. */
  semValer?: EscolhasSemValer;
  aoDecidirSemValer?: (f: (ajustes: AjustesDoTrabalho, modelo: string) => AjustesDoTrabalho) => void;
  aoIrAoBloco: (lugar: LugarDoBloco) => void;
  /** "Ir à configuração": abre a página do assunto na primeira linha mudada dele. */
  aoIrAConfiguracao: (primeira: Mudanca) => void;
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
  chave?: string;
}

/** Um bloco (ou um assunto do trabalho todo) com o que ele muda do modelo: o nome, e uma linha por propriedade, "modelo → trabalho". */
function BlocoQueMudou({ titulo, pede, itens, ir, aoVoltar }: { titulo: string; pede: (it: ItemNaTela) => string; itens: ItemNaTela[]; ir?: { rotulo: string; aoClicar: () => void }; aoVoltar?: (v: VoltaDeUmaLinha, ev: React.MouseEvent<HTMLElement>) => void }) {
  return (
    <div className="fn-bloco">
      <div className="fn-cabeca">
        <span className="fn-titulo" data-dica={titulo}>
          {titulo}
        </span>
        {ir && (
          <Botao variante="quieto" altura={28} onClick={ir.aoClicar}>
            {ir.rotulo}
          </Botao>
        )}
      </div>
      {itens.map((it) => (
        <div key={it.chave ?? it.propriedade} className="fn-item">
          <span className="fn-item__nome" data-dica={comInicial(it.propriedade)}>
            {comInicial(it.propriedade)}
          </span>
          {/* O leitor de tela ouve a frase inteira; a seta é só para quem vê. */}
          <span className="ap-so-leitor">{`${pede(it)}; o trabalho tem ${it.valor}.`}</span>
          <span className="fn-item__troca" aria-hidden="true" data-dica={pede(it)}>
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
              data-dica={`Volta a ${it.pedido}`}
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

/** As escolhas que não valem: o nome, o valor guardado e, quando o modelo não a aceita, o motivo. */
function EscolhasQueNaoValem({ titulo, explica, itens, usar, aoTirar }: { titulo: string; explica: string; itens: readonly EscolhaSemValer[]; usar?: (ev: React.MouseEvent<HTMLElement>) => void; aoTirar: (chave: string, ev: React.MouseEvent<HTMLElement>) => void }) {
  return (
    <CartaoDeLinhas titulo={`${titulo} · ${itens.length}`}>
      <div className="fn-bloco">
        <div className="fn-cabeca">
          <span className="fn-explica">{explica}</span>
          {usar && (
            <Botao variante="comum" altura={28} data-voltar="" onClick={usar}>
              {itens.length === 1 ? "Usar" : "Usar todas"}
            </Botao>
          )}
        </div>
        {itens.map((e) => (
          <div key={e.chave} className="fn-item" data-sem-valer="">
            <span className="fn-item__nome" data-dica={comInicial(e.chave)}>
              {comInicial(e.chave)}
            </span>
            <span className="fn-item__troca">
              <strong className="fn-item__valor" data-dica={e.valor}>
                {e.valor}
              </strong>
            </span>
            <Botao variante="quieto" altura={24} data-voltar="" aria-label={`Tirar: ${comInicial(e.chave)}`} onClick={(ev) => aoTirar(e.chave, ev)}>
              Tirar
            </Botao>
            {e.motivo && <span className="fn-item__motivo">{e.motivo}</span>}
          </div>
        ))}
      </div>
    </CartaoDeLinhas>
  );
}

/** O título do cartão de um assunto: o nome dele e, quando as mudanças são todas do número da página, isso também. */
function tituloDoAssunto(assunto: AssuntoComLinhas, itens: readonly Mudanca[]): string {
  const parte = itens.every((m) => m.parte && m.parte === itens[0].parte) ? itens[0].parte : undefined;
  return parte ? `${nomeDoAssunto(assunto)} · ${parte}` : nomeDoAssunto(assunto);
}

/**
 * "O que mudou" (R18c): tudo o que o trabalho tem diferente do modelo. "Em todo o trabalho" é cada configuração mudada,
 * fora da norma ou só ajustada, junta por assunto; "Só em alguns blocos" são os "só este" fora da norma, como a "Fora da
 * norma" mostrava (etapa 3e-3). Cada linha é "Propriedade, o do modelo → o do trabalho, a origem".
 */
export default function ForaDaNormaDoTrabalho({ fora, documento, nomeDaNorma, mudancas, semValer, aoDecidirSemValer, aoIrAoBloco, aoIrAConfiguracao, aoVoltarAoModelo }: Props) {
  const secao = useRef<HTMLElement>(null);
  /** Depois de voltar (ou de tirar), a linha some: o foco vai para o botão que ocupa o lugar dela (ou o de antes, ou a seção). */
  const comOFoco = (ev: React.MouseEvent<HTMLElement>, fazer: () => void) => {
    const botoes = () => Array.from(secao.current?.querySelectorAll<HTMLElement>("[data-voltar]") ?? []);
    const indice = botoes().indexOf(ev.currentTarget);
    fazer();
    requestAnimationFrame(() => {
      const agora = botoes();
      (agora[Math.min(indice, agora.length - 1)] ?? secao.current)?.focus();
    });
  };
  const voltar = (v: VoltaDeUmaLinha, ev: React.MouseEvent<HTMLElement>) => comOFoco(ev, () => aoVoltarAoModelo?.(v));
  const { recusadas = [], paradas = [] } = semValer ?? {};
  const decidir = (ev: React.MouseEvent<HTMLElement>, f: (ajustes: AjustesDoTrabalho, modelo: string) => AjustesDoTrabalho) => comOFoco(ev, () => aoDecidirSemValer?.(f));
  const porAssunto = new Map<AssuntoComLinhas, Mudanca[]>();
  for (const m of mudancas) porAssunto.set(m.assunto, [...(porAssunto.get(m.assunto) ?? []), m]);
  return (
    <section ref={secao} tabIndex={-1} className="ed fora-da-norma-lista" aria-label="O que mudou">
      {mudancas.length + fora.blocos.length + recusadas.length + paradas.length === 0 ? (
        <p className="pc-nota">Nada mudou: o trabalho está como o modelo.</p>
      ) : (
        <>
          {recusadas.length > 0 && (
            <EscolhasQueNaoValem titulo="Não estão valendo" explica="O modelo não aceita estas escolhas. As outras valem." itens={recusadas} aoTirar={(chave, ev) => decidir(ev, (a, m) => semAEscolha(a, m, "recusadas", chave))} />
          )}
          {paradas.length > 0 && (
            <EscolhasQueNaoValem
              titulo="Guardadas, sem valer"
              explica="Uma escolha que o modelo não aceitava impedia todas de valer. Nada mudou no seu PDF: usar é com você."
              itens={paradas}
              usar={(ev) => decidir(ev, comAsParadas)}
              aoTirar={(chave, ev) => decidir(ev, (a, m) => semAEscolha(a, m, "paradas", chave))}
            />
          )}
          {porAssunto.size > 0 && (
            <CartaoDeLinhas titulo={`Em todo o trabalho · ${mudancas.length}`}>
              {[...porAssunto].map(([assunto, itens]) => (
                <BlocoQueMudou
                  key={assunto}
                  titulo={tituloDoAssunto(assunto, itens)}
                  pede={(it) => `O modelo pede ${it.pedido}`}
                  itens={itens.map((m) => ({ chave: m.chave, propriedade: m.rotulo, pedido: m.pedido, valor: m.valor, origem: m.origem, volta: m.volta }))}
                  ir={{ rotulo: "Ir à configuração", aoClicar: () => aoIrAConfiguracao(itens[0]) }}
                  {...(aoVoltarAoModelo ? { aoVoltar: voltar } : {})}
                />
              ))}
            </CartaoDeLinhas>
          )}
          {fora.blocos.length > 0 && (
            <CartaoDeLinhas titulo={`Só em alguns blocos · ${fora.blocos.length}`}>
              {fora.blocos.map((b, i) => (
                <BlocoQueMudou
                  key={i}
                  titulo={descreverLugar(b.lugar, documento)}
                  pede={(it) => `A ${nomeDaNorma} pede ${it.pedido}`}
                  itens={b.itens.map((it) => ({ propriedade: it.propriedade, pedido: it.pedido, valor: it.valor, origem: it.origem, volta: { tipo: "bloco" as const, lugar: b.lugar, propriedade: it.propriedade } }))}
                  ir={{ rotulo: "Ir ao bloco", aoClicar: () => aoIrAoBloco(b.lugar) }}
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
