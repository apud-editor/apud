import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { aoTeclarNoGrupo, entraNoTab } from "./grupo-de-opcoes";
import Icone from "./Icone";
import type { NomeDeIcone } from "./funcoes";

export type OpcaoDaEscolha<V extends string> = { valor: V; rotulo: string; icone?: NomeDeIcone; desabilitada?: boolean; /** Um desenho antes do nome (a bolinha da cor, R20c). */ antes?: ReactNode; /** A dica do mouse, quando diz mais que o nome (o nome da fonte). */ dica?: string; /** Só para a galeria das peças: força um estado parado ("hover", "foco" ou "apertado"). */ forcar?: string };

type Props<V extends string> = {
  /** O nome do grupo, para o leitor de tela ("Alinhamento", "Tema"). */
  rotulo: string;
  /** De duas a quatro opções de nome curto. Com cinco ou mais, o certo é uma lista. */
  opcoes: OpcaoDaEscolha<V>[];
  valor: V | undefined;
  aoMudar: (valor: V) => void;
  /** Só o ícone em cada botão (o tema: Sistema, Claro, Escuro). O nome de cada opção continua no `aria-label` e na dica do mouse.
   * Pede o `icone` em todas as opções. */
  soIcone?: boolean;
};

/** Escolha entre poucas: botões lado a lado dentro da faixa cinza; o escolhido é branco, em relevo, peso 600.
 * É um grupo de escolha única: o Tab entra no escolhido e as setas andam entre as opções. */
export function EscolhaEntrePoucas<V extends string>({ rotulo, opcoes, valor, aoMudar, soIcone }: Props<V>) {
  if (import.meta.env.DEV && (opcoes.length < 2 || opcoes.length > 4)) throw new Error("EscolhaEntrePoucas pede de duas a quatro opções; com mais, use uma lista.");
  if (import.meta.env.DEV && soIcone && opcoes.some((o) => !o.icone)) throw new Error("EscolhaEntrePoucas só com ícone pede o ícone em todas as opções.");
  const valores = opcoes.map((o) => o.valor);
  const desabilitados = opcoes.filter((o) => o.desabilitada).map((o) => o.valor);
  return (
    <div className="ap-escolha" role="radiogroup" aria-label={rotulo} onKeyDown={(e) => aoTeclarNoGrupo(e, valores, valor, aoMudar, desabilitados)}>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          className="ap-escolha__opcao"
          aria-checked={o.valor === valor}
          disabled={o.desabilitada}
          data-forcar={o.forcar}
          data-so-icone={soIcone ? "" : undefined}
          data-rotulo={o.rotulo}
          data-valor={o.valor}
          // Sem o texto, o nome vai para o leitor de tela e para a dica do mouse.
          aria-label={soIcone ? o.rotulo : undefined}
          data-dica={o.dica ?? (soIcone ? o.rotulo : undefined)}
          tabIndex={entraNoTab(o.valor, valores, valor, desabilitados) ? 0 : -1}
          onClick={() => aoMudar(o.valor)}
        >
          {o.icone ? <Icone nome={o.icone} tamanho={18} /> : null}
          {o.antes}
          {soIcone ? null : o.rotulo}
        </button>
      ))}
    </div>
  );
}

export type OpcaoComDescricao<V extends string> = {
  valor: V;
  rotulo: string;
  descricao?: string;
  desabilitada?: boolean;
  /** Botões da própria linha, à direita (o "?" do PDF/A, "Mostrar na pasta" em Exportar): ficam por cima da linha, fora do botão
   * que escolhe, para não haver botão dentro de botão. A linha inteira continua escolhendo, menos onde eles estão. */
  acoes?: ReactNode;
  /** O que fica colado ao nome da opção (o "?" do PDF/A): também fora do botão que escolhe. */
  junto?: ReactNode;
  /** Só para a galeria das peças. */
  forcar?: string;
};

type PropsComDescricao<V extends string> = {
  rotulo: string;
  opcoes: OpcaoComDescricao<V>[];
  valor: V | undefined;
  aoMudar: (valor: V) => void;
};

/** Uma escolha só, com descrição (os formatos em Exportar, os campos em Juntar obras): o círculo de 18 px com borda
 * `borda`; escolhido, anel de 5 px em `destaque`. A linha inteira escolhe. */
export function EscolhaComDescricao<V extends string>({ rotulo, opcoes, valor, aoMudar }: PropsComDescricao<V>) {
  const idBase = useId();
  const valores = opcoes.map((o) => o.valor);
  const desabilitados = opcoes.filter((o) => o.desabilitada).map((o) => o.valor);
  return (
    <div className="ap-escolha-descrita" role="radiogroup" aria-label={rotulo} onKeyDown={(e) => aoTeclarNoGrupo(e, valores, valor, aoMudar, desabilitados)}>
      {opcoes.map((o, i) => (
        <LinhaDescrita key={o.valor} opcao={o} idDoNome={`${idBase}-n${i}`} idDaDescricao={`${idBase}-d${i}`} marcada={o.valor === valor} entraNoTab={entraNoTab(o.valor, valores, valor, desabilitados)} aoEscolher={() => aoMudar(o.valor)} />
      ))}
    </div>
  );
}

/** Uma linha da escolha com descrição. O que fica "junto" do nome (o "?") é posto logo depois dele: a posição vem da medida do
 * nome, e a medida se refaz quando a letra termina de carregar. */
function LinhaDescrita<V extends string>({ opcao: o, idDoNome, idDaDescricao, marcada, entraNoTab: noTab, aoEscolher }: { opcao: OpcaoComDescricao<V>; idDoNome: string; idDaDescricao: string; marcada: boolean; entraNoTab: boolean; aoEscolher: () => void }) {
  const linha = useRef<HTMLDivElement>(null);
  const temJunto = !!o.junto;
  useLayoutEffect(() => {
    if (!temJunto) return;
    const medir = () => {
      const nome = linha.current?.querySelector<HTMLElement>(".ap-escolha-descrita__nome");
      const junto = linha.current?.querySelector<HTMLElement>(".ap-escolha-descrita__junto");
      if (!linha.current || !nome || !junto) return;
      const l = linha.current.getBoundingClientRect();
      const n = nome.getBoundingClientRect();
      // À direita do nome, com o meio na altura da linha do nome (a folga de 4 px vem do `margin-left` do estilo).
      junto.style.left = `${n.right - l.left}px`;
      junto.style.top = `${n.top - l.top + n.height / 2}px`;
    };
    medir();
    void document.fonts?.ready.then(medir);
  }, [temJunto, o.rotulo]);
  return (
    <div ref={linha} className="ap-escolha-descrita__linha" data-acoes={o.acoes ? "" : undefined} data-junto={o.junto ? "" : undefined}>
      <button
        type="button"
        role="radio"
        className="ap-escolha-descrita__opcao"
        aria-checked={marcada}
        aria-labelledby={idDoNome}
        aria-describedby={o.descricao ? idDaDescricao : undefined}
        disabled={o.desabilitada}
        data-forcar={o.forcar}
        tabIndex={noTab ? 0 : -1}
        onClick={aoEscolher}
      >
        <span className="ap-escolha-descrita__circulo" aria-hidden="true" />
        <span className="ap-escolha-descrita__textos">
          <span id={idDoNome} className="ap-escolha-descrita__nome">
            {o.rotulo}
          </span>
          {o.descricao ? (
            <span id={idDaDescricao} className="ap-escolha-descrita__descricao">
              {o.descricao}
            </span>
          ) : null}
        </span>
      </button>
      {o.junto ? (
        // As setas dentro dos botões da linha não trocam a escolha (são do grupo, e não deles).
        <span className="ap-escolha-descrita__junto" onKeyDown={(e) => e.key.startsWith("Arrow") && e.stopPropagation()}>
          {o.junto}
        </span>
      ) : null}
      {o.acoes ? (
        <span className="ap-escolha-descrita__acoes" onKeyDown={(e) => e.key.startsWith("Arrow") && e.stopPropagation()}>
          {o.acoes}
        </span>
      ) : null}
    </div>
  );
}
