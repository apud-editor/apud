// "Propriedades da tabela" (revisão das fotos da R6c). O Francisco achou o "Tabela ▾" com todas as opções "mal acabado" e
// pediu algo mais parecido com o Word e o Google Docs, que juntam essas opções numa janela de propriedades. Depois, pediu
// que ela fosse "dinâmica com base no que está selecionado" e que ficasse claro, "sem o usuário ter que pensar muito", o que
// muda a tabela toda e o que muda cada coluna. A janelinha (a peça comum), aberta pelo "⋯" da barra da tabela, tem:
//   - Tabela toda (sempre): a largura, "Distribuir as colunas", "Largura automática", a primeira linha como cabeçalho e, num
//     trabalho em duas colunas, "Ocupar as duas colunas";
//   - e o que vale para a seleção (selecao-da-tabela.ts):
//       o cursor numa célula: "Esta coluna" (largura e alinhamento) e "Esta linha" (a borda inferior);
//       colunas inteiras: "Esta coluna" ou "Colunas selecionadas" (largura e alinhamento);
//       linhas inteiras: "Esta linha" ou "Linhas selecionadas" (a borda inferior e o alinhamento);
//       algumas células: "Células selecionadas" (o alinhamento);
//       a tabela inteira: o alinhamento vai para "Tabela toda";
//   - Fonte (sempre): "Elaborado pelo próprio autor" e "Fonte da obra…".
// Com o mouse ou o foco numa parte, as células que ela muda ganham o fundo marcado na tabela (destaque-na-tabela.ts). O nome
// da coluna (o texto do cabeçalho em cima dela) e o da linha (o da primeira célula) vêm no nome da parte. Tudo vale na hora,
// sem "OK", e o Ctrl+Z desfaz.

import { useEffect, type ReactNode } from "react";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import type { Node as NoPM } from "@tiptap/pm/model";
import type { AlinhamentoDaCelula } from "../documento/modelo";
import { Botao } from "../pecas/Botao";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Interruptor } from "../pecas/Interruptor";
import { Janelinha } from "../pecas/Janelinha";
import type { Ancora } from "../pecas/useFlutuar";
import { destacarNaTabela } from "./destaque-na-tabela";
import { LarguraDaTabelaToda, LarguraDasColunas } from "./LarguraDaTabela";
import { bordaInferiorDasLinhas, celulasDaParte, porBordaInferior, selecaoNaTabela, type ParteDaTabela } from "./selecao-da-tabela";
import { MAXIMO_DE_LINHAS_DO_CABECALHO, alinhamentoDasCelulas, alinharAsCelulas, celulasDaVirgula, gradeDoBloco, podeTerCabecalhoDe } from "./tabela";
import { DICA_DO_TITULO_CURTO, NOME_DO_TITULO_CURTO } from "./TituloCurto";

/** A largura da janelinha: cabe a escolha das quatro opções do alinhamento e os campos das larguras. */
export const LARGURA_DAS_PROPRIEDADES = 340;

type Alinhar = "modelo" | "à esquerda" | "centralizado" | "à direita";

export interface EstadoDaTabela {
  /** Onde o bloco da tabela começa. */
  pos: number;
  /** As larguras das colunas, em texto (JSON), como a barra as guarda. */
  larguras: string;
  /** Quantas linhas tem o cabeçalho. */
  cabecalho: number;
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
  aoMudarCabecalho: (linhas: number) => void;
  aoMudar: (parcial: { fontePropria?: boolean; duasColunas?: boolean }) => void;
  /** Abre a janelinha "Fonte da obra" (sem isto, o documento de exemplo, não há obras para escolher). */
  aoEscolherAFonte?: () => void;
  /** Abre a janelinha "Título curto para a lista". */
  aoEscreverOTituloCurto: () => void;
}

/** Uma parte da janelinha. Com o mouse ou o foco nela, as células que ela muda ficam em destaque na tabela. */
function Parte({ nome, celulas, editor, children }: { nome: string; celulas: readonly number[]; editor: EditorTipTap; children: ReactNode }) {
  const acender = () => destacarNaTabela(editor.view, celulas);
  const apagar = () => destacarNaTabela(editor.view, []);
  return (
    <section className="tb-propriedades__secao" aria-label={nome} onMouseEnter={acender} onMouseLeave={apagar} onFocus={acender} onBlur={apagar}>
      <h3 className="tb-propriedades__nome">{nome}</h3>
      {children}
    </section>
  );
}

/** A escolha do alinhamento do texto das células da parte. */
function AlinharAsCelulas({ editor, celulas, rotulo }: { editor: EditorTipTap; celulas: readonly number[]; rotulo: string }) {
  const agora = alinhamentoDasCelulas(editor.state, celulas);
  // O interruptor dos números só mexe nas do corpo, ao ligar e ao desligar: o cabeçalho tem o alinhamento dele.
  const doCorpo = celulasDaVirgula(editor.state, celulas);
  const alinhar = (como: AlinhamentoDaCelula | null, quais = celulas) => {
    const tr = alinharAsCelulas(editor.state, quais, como);
    if (tr) editor.view.dispatch(tr);
  };
  return (
    <>
      <div className="tb-propriedades__linha" data-dica="“Modelo” segue o modelo do trabalho. O alinhamento aparece na Prévia e no PDF.">
        <span className="tb-propriedades__rotulo">Alinhar o texto</span>
        <EscolhaEntrePoucas<Alinhar>
          rotulo={rotulo}
          opcoes={[
            { valor: "modelo", rotulo: "Modelo" },
            { valor: "à esquerda", rotulo: "Esquerda" },
            { valor: "centralizado", rotulo: "Centro" },
            { valor: "à direita", rotulo: "Direita" },
          ]}
          valor={agora === "misto" || agora === "pela vírgula" ? undefined : (agora ?? "modelo")}
          aoMudar={(v) => alinhar(v === "modelo" ? null : v)}
        />
      </div>
      {/* O quarto alinhamento (R27e-2) é de números, e a faixa não comporta cinco opções. Só com o cabeçalho escolhido, ele não faria nada. */}
      {doCorpo.length ? (
        <Interruptor ligado={agora === "pela vírgula"} aoMudar={(ligado) => alinhar(ligado ? "pela vírgula" : null, doCorpo)} data-dica="As vírgulas ficam uma embaixo da outra. O que não é número fica no centro, e o cabeçalho não muda.">
          Números pela vírgula
        </Interruptor>
      ) : null}
    </>
  );
}

/** Quantas linhas, de cima para baixo, são o cabeçalho (R27o-3): elas se repetem no alto de cada página. */
function LinhasDoCabecalho({ grade, linhas, aoMudar }: { grade: NoPM | undefined; linhas: number; aoMudar: (linhas: number) => void }) {
  return (
    <div className="tb-propriedades__linha">
      <span className="tb-propriedades__rotulo" data-dica="As linhas com os nomes das colunas. Elas se repetem no alto de cada página.">
        Linhas do cabeçalho
      </span>
      <EscolhaEntrePoucas<string>
        rotulo="Linhas do cabeçalho"
        opcoes={Array.from({ length: MAXIMO_DE_LINHAS_DO_CABECALHO + 1 }, (_, n) => {
          const pode = grade ? podeTerCabecalhoDe(grade, n) : null;
          return { valor: String(n), rotulo: n ? String(n) : "Nenhuma", ...(pode && !pode.pode ? { desabilitada: true, dica: pode.motivo } : {}) };
        })}
        // Com mais de três (uma tabela que veio de fora), nenhuma fica escolhida.
        valor={String(linhas)}
        aoMudar={(v) => aoMudar(Number(v))}
      />
    </div>
  );
}

/** Um número para cada versão do documento (cada mudança faz um documento novo): a janelinha se redesenha quando ele muda. */
const versoes = new WeakMap<object, number>();
let ultimaVersao = 0;
function versaoDo(doc: object): number {
  let v = versoes.get(doc);
  if (v === undefined) versoes.set(doc, (v = ++ultimaVersao));
  return v;
}

const entreAspas = (t: string | null) => (t ? ` · “${t}”` : "");

/** O miolo da janelinha. */
export function OpcoesDaTabela({ editor, estado, nome, emDuasColunas, aoMudarCabecalho, aoMudar, aoEscolherAFonte, aoEscreverOTituloCurto }: Props) {
  // Relê a cada mudança no texto ou na seleção: a janelinha acompanha o que está selecionado.
  useEditorState({ editor, selector: ({ editor: e }) => `${JSON.stringify(e.state.selection.toJSON())}|${versaoDo(e.state.doc)}` });
  // Ao fechar, o destaque sai da tabela.
  useEffect(() => () => destacarNaTabela(editor.view, []), [editor]);

  const sel = selecaoNaTabela(editor.state);
  const grade = gradeDoBloco(editor.state, estado.pos);
  const artigo = nome === "quadro" ? "o" : "a";
  const larguras = JSON.parse(estado.larguras) as (number | null)[];
  const celulas = (parte: ParteDaTabela) => (grade ? celulasDaParte(editor.state, grade.pos, parte) : []);
  const todas = celulas({ colunas: null, linhas: null });
  const daSelecao = sel && grade && sel.posDaGrade === grade.pos ? sel : null;

  const partes: ReactNode[] = [];
  if (daSelecao) {
    const { tipo, colunas, linhas } = daSelecao;
    const uma = (n: number, singular: string, plural: string) => (n === 1 ? singular : `${plural} (${n})`);
    if (tipo === "cursor" || tipo === "colunas") {
      const nomeDaParte = `${uma(colunas.length, "Esta coluna", "Colunas selecionadas")}${colunas.length === 1 ? entreAspas(daSelecao.nomeDaColuna) : ""}`;
      const daParte = celulas({ colunas, linhas: null });
      partes.push(
        <Parte key="colunas" nome={nomeDaParte} celulas={daParte} editor={editor}>
          <LarguraDasColunas editor={editor} posDoBloco={estado.pos} larguras={larguras} colunas={colunas} />
          <AlinharAsCelulas editor={editor} celulas={daParte} rotulo={`Alinhar o texto ${colunas.length === 1 ? "desta coluna" : "das colunas selecionadas"}`} />
        </Parte>,
      );
    }
    if (tipo === "cursor" || tipo === "linhas") {
      const nomeDaParte = `${uma(linhas.length, "Esta linha", "Linhas selecionadas")}${linhas.length === 1 ? entreAspas(daSelecao.nomeDaLinha) : ""}`;
      const daParte = celulas({ colunas: null, linhas });
      const borda = bordaInferiorDasLinhas(editor.state, daSelecao.posDaGrade, linhas);
      partes.push(
        <Parte key="linhas" nome={nomeDaParte} celulas={daParte} editor={editor}>
          <Interruptor
            ligado={borda}
            aoMudar={(v) => {
              const tr = porBordaInferior(editor.state, daSelecao.posDaGrade, linhas, v);
              if (tr) editor.view.dispatch(tr);
            }}
            data-dica={linhas.length === 1 ? "Um traço embaixo desta linha, como o que separa o total das outras linhas." : "Um traço embaixo de cada linha selecionada."}
          >
            Borda inferior
          </Interruptor>
          {tipo === "linhas" ? <AlinharAsCelulas editor={editor} celulas={daParte} rotulo={`Alinhar o texto ${linhas.length === 1 ? "desta linha" : "das linhas selecionadas"}`} /> : null}
        </Parte>,
      );
    }
    if (tipo === "celulas") {
      const daParte = celulas({ colunas, linhas });
      partes.push(
        <Parte key="celulas" nome={`Células selecionadas (${daParte.length})`} celulas={daParte} editor={editor}>
          <AlinharAsCelulas editor={editor} celulas={daParte} rotulo="Alinhar o texto das células selecionadas" />
        </Parte>,
      );
    }
  }

  return (
    <div className="tb-propriedades">
      <Parte nome={nome === "quadro" ? "Quadro todo" : "Tabela toda"} celulas={todas} editor={editor}>
        <LarguraDaTabelaToda editor={editor} posDoBloco={estado.pos} larguras={larguras} />
        <LinhasDoCabecalho grade={grade?.no} linhas={estado.cabecalho} aoMudar={aoMudarCabecalho} />
        {emDuasColunas || estado.duasColunas ? (
          <Interruptor ligado={estado.duasColunas} aoMudar={(v) => aoMudar({ duasColunas: v })} data-dica="Em largura cheia, no alto ou no pé da página, por cima das duas colunas do texto.">
            Ocupar as duas colunas
          </Interruptor>
        ) : null}
        {daSelecao?.tipo === "tabela" ? <AlinharAsCelulas editor={editor} celulas={todas} rotulo={`Alinhar o texto d${artigo} ${nome} tod${artigo}`} /> : null}
      </Parte>
      {partes}
      <section className="tb-propriedades__secao" aria-label="Título">
        <h3 className="tb-propriedades__nome">Título</h3>
        <div className="tb-propriedades__acoes">
          <Botao altura={28} aria-haspopup="dialog" data-dica={DICA_DO_TITULO_CURTO} onClick={aoEscreverOTituloCurto}>
            {NOME_DO_TITULO_CURTO}…
          </Botao>
        </div>
      </section>
      <section className="tb-propriedades__secao" aria-label="Fonte">
        <h3 className="tb-propriedades__nome">Fonte</h3>
        <Interruptor
          ligado={estado.fontePropria}
          aoMudar={(v) => aoMudar({ fontePropria: v })}
          data-dica={`Ligue quando ${artigo} ${nome} é sua. A norma escolhe como mostrar (na ABNT, “Fonte: Elaborado pelo próprio autor”).`}
        >
          Elaborado pelo próprio autor
        </Interruptor>
        {aoEscolherAFonte ? (
          <div className="tb-propriedades__acoes">
            <Botao altura={28} aria-haspopup="dialog" data-dica={`Escolher uma obra cadastrada para a fonte d${artigo} ${nome}. A citação acompanha a obra e entra na lista de referências.`} onClick={aoEscolherAFonte}>
              Fonte da obra…
            </Botao>
          </div>
        ) : null}
      </section>
    </div>
  );
}

/** A janelinha "Propriedades da tabela", embaixo de quem a abriu. */
export function JanelinhaDasPropriedades({ ancora, aoFechar, ...props }: Props & { ancora: Ancora; aoFechar: () => void }) {
  const titulo = `Propriedades d${props.nome === "quadro" ? "o quadro" : "a tabela"}`;
  return (
    <Janelinha nome={titulo} titulo={titulo} ancora={ancora} largura={LARGURA_DAS_PROPRIEDADES} aoFechar={aoFechar}>
      <OpcoesDaTabela {...props} />
    </Janelinha>
  );
}
