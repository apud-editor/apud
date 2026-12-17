// "Propriedades da tabela" (revisão das fotos da R6c): o Francisco achou o "Tabela ▾" com as opções da tabela "mal acabado"
// (uma lista comprida, várias linhas acesas ao mesmo tempo) e pediu "algo mais parecido com o que o Word e o Google Docs
// fazem". Os dois juntam essas opções numa janela de propriedades da tabela, em seções: o Word, em "Propriedades da tabela"
// (Tabela, Linha, Coluna, Célula); o Google Docs, num painel com Linhas, Colunas, Alinhamento e Cor. Aqui é uma janelinha
// (a peça comum), aberta por "Propriedades…" na barra da tabela, com as peças comuns e quatro seções:
//   - Colunas: as larguras (a janelinha "Larguras das colunas" de antes, inteira);
//   - Células: o alinhamento do texto das células do cursor ou da seleção (Modelo, Esquerda, Centro, Direita);
//   - Linhas: a primeira linha como cabeçalho e o fio embaixo da linha do cursor;
//   - Fonte: "Elaborado pelo próprio autor" e a obra da fonte;
// e, num trabalho em duas colunas, "Ocupar as duas colunas". Tudo vale na hora, sem "OK", e o Ctrl+Z desfaz.

import type { ReactNode } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import type { AlinhamentoDaCelula } from "../documento/modelo";
import { Botao } from "../pecas/Botao";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Interruptor } from "../pecas/Interruptor";
import { Janelinha } from "../pecas/Janelinha";
import type { Ancora } from "../pecas/useFlutuar";
import { LargurasDaTabela } from "./LarguraDaTabela";

/** A largura da janelinha: cabe a escolha das quatro opções do alinhamento e os campos das larguras. */
export const LARGURA_DAS_PROPRIEDADES = 340;

type Alinhar = "modelo" | AlinhamentoDaCelula;

export interface EstadoDaTabela {
  /** Onde o bloco da tabela começa. */
  pos: number;
  /** As larguras das colunas, em texto (JSON), como a barra as guarda. */
  larguras: string;
  coluna: number | null;
  /** O alinhamento das células da seleção: null é o do modelo; "misto", quando elas diferem. */
  alinhamento: AlinhamentoDaCelula | null | "misto";
  fio: boolean;
  cabecalho: boolean;
  fontePropria: boolean;
  duasColunas: boolean;
}

interface Props {
  editor: EditorTipTap;
  estado: EstadoDaTabela;
  /** "tabela" ou "quadro". */
  nome: "tabela" | "quadro";
  /** O modelo põe o texto em duas colunas: só então "Ocupar as duas colunas" aparece (ou quando já está ligado). */
  emDuasColunas: boolean;
  aoAlinhar: (a: AlinhamentoDaCelula | null) => void;
  aoMudarCabecalho: () => void;
  aoMudarFio: () => void;
  aoMudar: (parcial: { fontePropria?: boolean; duasColunas?: boolean }) => void;
  /** Abre a janelinha "Fonte da obra" (sem isto, o documento de exemplo, não há obras para escolher). */
  aoEscolherAFonte?: () => void;
}

function Secao({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <section className="tb-propriedades__secao" aria-label={nome}>
      <h3 className="tb-propriedades__nome">{nome}</h3>
      {children}
    </section>
  );
}

/** O miolo da janelinha. Fica à parte para o teste o desenhar sem a janelinha. */
export function OpcoesDaTabela({ editor, estado, nome, emDuasColunas, aoAlinhar, aoMudarCabecalho, aoMudarFio, aoMudar, aoEscolherAFonte }: Props) {
  const artigo = nome === "quadro" ? "o" : "a";
  const alinhamento: Alinhar | undefined = estado.alinhamento === "misto" ? undefined : (estado.alinhamento ?? "modelo");
  return (
    <div className="tb-propriedades">
      <Secao nome="Colunas">
        <LargurasDaTabela editor={editor} posDoBloco={estado.pos} larguras={JSON.parse(estado.larguras)} coluna={estado.coluna} nome={nome} />
      </Secao>
      <Secao nome="Células">
        <div className="tb-propriedades__linha" title="O alinhamento do texto das células do cursor ou da seleção. “Modelo” segue o modelo do trabalho. O alinhamento aparece na Prévia e no PDF.">
          <span className="tb-propriedades__rotulo">Alinhar o texto</span>
          <EscolhaEntrePoucas<Alinhar>
            rotulo="Alinhar o texto das células"
            opcoes={[
              { valor: "modelo", rotulo: "Modelo" },
              { valor: "à esquerda", rotulo: "Esquerda" },
              { valor: "centralizado", rotulo: "Centro" },
              { valor: "à direita", rotulo: "Direita" },
            ]}
            valor={alinhamento}
            aoMudar={(v) => aoAlinhar(v === "modelo" ? null : v)}
          />
        </div>
      </Secao>
      <Secao nome="Linhas">
        <Interruptor ligado={estado.cabecalho} aoMudar={aoMudarCabecalho} title="A primeira linha vira o cabeçalho (os nomes das colunas), em negrito.">
          Primeira linha é o cabeçalho
        </Interruptor>
        <Interruptor ligado={estado.fio} aoMudar={aoMudarFio} title="Um fio (uma linha) embaixo da linha do cursor, como o que separa o total.">
          Fio embaixo da linha do cursor
        </Interruptor>
      </Secao>
      <Secao nome="Fonte">
        <Interruptor
          ligado={estado.fontePropria}
          aoMudar={(v) => aoMudar({ fontePropria: v })}
          title={`Ligue quando ${artigo} ${nome} é sua. A norma escolhe como mostrar (na ABNT, “Fonte: Elaborado pelo próprio autor”).`}
        >
          Elaborado pelo próprio autor
        </Interruptor>
        {aoEscolherAFonte ? (
          <div className="tb-propriedades__acoes">
            <Botao altura={28} aria-haspopup="dialog" title={`Escolher uma obra cadastrada para a fonte d${artigo} ${nome}. A citação acompanha a obra e entra na lista de referências.`} onClick={aoEscolherAFonte}>
              Fonte da obra…
            </Botao>
          </div>
        ) : null}
      </Secao>
      {emDuasColunas || estado.duasColunas ? (
        <Secao nome="Página">
          <Interruptor ligado={estado.duasColunas} aoMudar={(v) => aoMudar({ duasColunas: v })} title="Em largura cheia, no alto ou no pé da página, por cima das duas colunas do texto.">
            Ocupar as duas colunas
          </Interruptor>
        </Secao>
      ) : null}
    </div>
  );
}

/** A janelinha "Propriedades da tabela", embaixo de quem a abriu. */
export function JanelinhaDasPropriedades({ ancora, aoFechar, ...props }: Props & { ancora: Ancora; aoFechar: () => void }) {
  return (
    <Janelinha nome={`Propriedades d${props.nome === "quadro" ? "o quadro" : "a tabela"}`} titulo={`Propriedades d${props.nome === "quadro" ? "o quadro" : "a tabela"}`} ancora={ancora} largura={LARGURA_DAS_PROPRIEDADES} aoFechar={aoFechar}>
      <OpcoesDaTabela {...props} />
    </Janelinha>
  );
}
