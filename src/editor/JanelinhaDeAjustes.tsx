// A janelinha do ⚙ de um bloco (R6k, R3a): o jeito rápido de formatar só aquele bloco, na peça `Janelinha`. Mostra só os
// valores do tipo de bloco, em três linhas e sem rolar; quem quer mais abre as "Opções avançadas…" (o painel completo). O
// ⚙ muda só o bloco dele: "Transformar em…" e as setas de mover saíram daqui (o tipo está na barra; mover é pela alça), e
// "O trabalho todo" também (é da barra de ferramentas). A lista de linhas é a mesma do painel completo (`linhasDaJanelinha`,
// editor/janelinha.ts): a barra, o ⚙ e as Opções do bloco leem a mesma conta.

import { useId, type ReactNode } from "react";
import { Botao } from "../pecas/Botao";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Interruptor } from "../pecas/Interruptor";
import { Janelinha } from "../pecas/Janelinha";
import type { NomeDeIcone } from "../pecas/funcoes";
import type { Ancora } from "../pecas/useFlutuar";
import type { BlocoAjustavel, Escrita, LinhaDaJanelinha } from "./janelinha";

/** As linhas do ⚙ de cada tipo de bloco, na ordem em que aparecem (UX 3.4: três linhas, sem rolar). Tipo que não está aqui mostra todas. */
const LINHAS_DO_ENGRENAGEM: Partial<Record<BlocoAjustavel["tipo"], string[]>> = {
  parágrafo: ["Entrelinha", "Alinhamento", "Recuo da primeira linha"],
  título: ["Tamanho", "Negrito", "Começar em página nova"],
  "citação longa": ["Tamanho", "Entrelinha", "Recuo à esquerda"],
  lista: ["Entrelinha", "Alinhamento", "Recuo à esquerda"],
  figura: ["Posição", "Espaço antes e depois", "Identificação"],
  tabela: ["Posição", "Fios", "Tamanho"],
  nota: ["Tamanho", "Entrelinha"],
};

/** O nome da linha como a janelinha o diz (o "Começar em página nova" do título é a "Página nova antes"). */
const NOME_NA_JANELINHA: Record<string, string> = { "Começar em página nova": "Página nova antes", "Espaço antes e depois": "Espaço", "Recuo da primeira linha": "Recuo da 1ª linha" };

/** Só as linhas que o ⚙ mostra, na ordem dele. */
export function linhasDoEngrenagem(linhas: LinhaDaJanelinha[], bloco: BlocoAjustavel | null): LinhaDaJanelinha[] {
  const proprias = linhas.filter((l) => !l.doTrabalho);
  const ordem = bloco && LINHAS_DO_ENGRENAGEM[bloco.tipo];
  if (!ordem) return proprias;
  return ordem.flatMap((rotulo) => proprias.filter((l) => l.rotulo === rotulo));
}

const ICONE_DO_ALINHAMENTO: Record<string, NomeDeIcone> = {
  "À esquerda": "alinhar-esquerda",
  Justificado: "alinhar-justificado",
  Centralizado: "alinhar-centro",
  "À direita": "alinhar-direita",
};

interface PropsDaLinha {
  linha: LinhaDaJanelinha;
  aoEscolher: (escrita: Escrita, todosEm?: string) => void;
}

function LinhaDoEngrenagem({ linha, aoEscolher }: PropsDaLinha) {
  const idDoRotulo = useId();
  const nome = NOME_NA_JANELINHA[linha.rotulo] ?? linha.rotulo;
  if (linha.forma === "chave") {
    const o = linha.opcoes[0];
    return (
      <div className="aj-linha aj-linha--chave" data-diferente={linha.deExcecao ? "" : undefined}>
        <Interruptor ligado={o.ativa} aoMudar={() => aoEscolher(o.escrita, o.todosEm)}>
          {nome}
        </Interruptor>
      </div>
    );
  }
  const todasComIcone = linha.opcoes.length > 0 && linha.opcoes.every((o) => ICONE_DO_ALINHAMENTO[o.rotulo]);
  const opcoes = linha.opcoes.slice(0, 4);
  const ativa = opcoes.find((o) => o.ativa);
  return (
    <div className="aj-linha" data-diferente={linha.deExcecao ? "" : undefined}>
      <span id={idDoRotulo} className="aj-linha__rotulo">
        {nome}
      </span>
      <EscolhaEntrePoucas
        rotulo={nome}
        soIcone={todasComIcone}
        opcoes={opcoes.map((o) => ({ valor: o.rotulo, rotulo: o.rotulo, ...(todasComIcone ? { icone: ICONE_DO_ALINHAMENTO[o.rotulo] } : {}) }))}
        valor={ativa?.rotulo}
        aoMudar={(v) => {
          const o = opcoes.find((x) => x.rotulo === v);
          if (o) aoEscolher(o.escrita, o.todosEm);
        }}
      />
    </div>
  );
}

interface Props {
  /** O nome do bloco ("Parágrafo", "Título 2"): o título da janelinha. */
  nome: string;
  ancora: Ancora;
  /** Já filtradas por `linhasDoEngrenagem`, ou todas (as peças da folha). */
  linhas: LinhaDaJanelinha[];
  aoEscolher: (escrita: Escrita, todosEm?: string) => void;
  /** As propriedades com exceção "só este": com alguma, aparece o "Voltar ao modelo". */
  excecoes: string[];
  aoVoltar: () => void;
  /** "Opções avançadas…": abre o painel completo. Sem isto, o botão não aparece. */
  aoAvancadas?: () => void;
  aoFechar: () => void;
  erro?: string | null;
  devolverFoco?: React.RefObject<HTMLElement | null>;
  /** O que vai entre as linhas e o pé (as peças da folha: escrever só aqui, apagar, mudar de faixa). */
  extras?: ReactNode;
  /** O Editor de modelo: o que se muda é o modelo, e a volta é ao modelo de cima. */
  nomeDoQueVolta?: string;
}

export function JanelinhaDeAjustes({ nome, ancora, linhas, aoEscolher, excecoes, aoVoltar, aoAvancadas, aoFechar, erro, devolverFoco, extras, nomeDoQueVolta = "modelo" }: Props) {
  return (
    <Janelinha nome={`Ajustes: ${nome}`} titulo={nome} ancora={ancora} aoFechar={aoFechar} largura={340} devolverFoco={devolverFoco}>
      <div className="aj-linhas">
        {linhas.map((l) => (
          <LinhaDoEngrenagem key={l.rotulo} linha={l} aoEscolher={aoEscolher} />
        ))}
      </div>
      {erro ? (
        <p className="aj-erro" role="alert">
          {erro}
        </p>
      ) : null}
      {extras}
      {excecoes.length > 0 || aoAvancadas ? (
        <div className="aj-pe">
          {excecoes.length > 0 ? (
            <Botao variante="quieto" onClick={aoVoltar} title={`Tira o que foi mudado só aqui (${excecoes.join(", ")}): volta a seguir o ${nomeDoQueVolta}.`}>
              Voltar ao {nomeDoQueVolta}
            </Botao>
          ) : (
            <span />
          )}
          {aoAvancadas ? (
            <Botao variante="quieto" onClick={aoAvancadas}>
              Opções avançadas…
            </Botao>
          ) : null}
        </div>
      ) : null}
    </Janelinha>
  );
}
