// As larguras das colunas da tabela (etapa 3l-2; R6c: a janelinha com as peças comuns).
//
// Os campos de largura da janelinha "Propriedades da tabela" (PropriedadesDaTabela.tsx; até a revisão das fotos da R6c, era a
// janelinha "Larguras das colunas", aberta por "Larguras…"):
//   - em "Tabela toda": a largura da tabela inteira (todas as colunas mudam na mesma proporção), "Distribuir as colunas"
//     (todas iguais, sem mudar a largura da tabela) e "Largura automática" (tira as larguras; a tabela volta a sair como antes);
//   - em "Esta coluna" (ou "Colunas selecionadas"): o número exato da coluna, em % da largura do texto.
// Enter confirma o campo; Esc fecha e devolve o foco a quem abriu. As contas estão em tabela.ts.

import { useEffect, useState } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { larguraDaTabela } from "../documento/tabela";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { largurasDeAgora } from "./divisa";
import { distribuirColunas, gradeDoBloco, lerPorcentagem, mudarATabela, mudarColunas, porLarguras, porcentagemEscrita } from "./tabela";

/** As colunas já são todas iguais (o "Distribuir" não mudaria nada). */
const todasIguais = (larguras: readonly (number | null)[]) => larguras.every((l) => l !== null && Math.abs(l - (larguras[0] ?? 0)) < 0.15);

export const MENSAGEM_DO_NUMERO = "Escreva um número, como 30.";

/** Um campo de porcentagem: Enter (ou sair dele) confirma; o número errado diz o que escrever. */
function CampoDePorcentagem({ rotulo, nomeParaLer, ajuda, valor, aoConfirmar }: { rotulo: string; nomeParaLer: string; ajuda: string; valor: string; aoConfirmar: (v: number) => void }) {
  const [rascunho, setRascunho] = useState(valor);
  const [problema, setProblema] = useState<string | null>(null);
  // Quando a largura muda por fora (arrasto, Ctrl+Z, outra coluna), o campo mostra a de agora.
  useEffect(() => {
    setRascunho(valor);
    setProblema(null);
  }, [valor]);
  const confirmar = () => {
    if (rascunho === valor) return;
    if (!rascunho.trim()) return setRascunho(valor);
    const v = lerPorcentagem(rascunho);
    if (v === null) return setProblema(MENSAGEM_DO_NUMERO);
    setProblema(null);
    aoConfirmar(v);
  };
  return (
    <>
      <label className="tb-largura__linha" data-dica={ajuda}>
        <span className="tb-largura__nome">{rotulo}</span>
        <span className="tb-largura__numero">
          <CampoDeTexto
            rotulo={`${nomeParaLer}, em porcentagem da largura do texto`}
            inputMode="decimal"
            value={rascunho}
            placeholder="auto"
            onChange={setRascunho}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") {
                ev.preventDefault();
                confirmar();
              }
            }}
            onBlur={confirmar}
          />
          <span className="tb-largura__unidade">% do texto</span>
        </span>
      </label>
      {problema && (
        <p className="tb-largura__problema" role="alert">
          {problema}
        </p>
      )}
    </>
  );
}

/** Muda as larguras de agora com a conta dada, numa transação só (um Ctrl+Z desfaz). */
function aplicar(editor: EditorTipTap, posDoBloco: number, fazer: (base: number[]) => number[] | null) {
  const grade = gradeDoBloco(editor.state, posDoBloco);
  if (!grade) return;
  const base = largurasDeAgora(editor.view, grade.pos);
  if (!base) return;
  const tr = porLarguras(editor.state, grade.pos, fazer(base));
  if (tr) editor.view.dispatch(tr);
}

interface Propriedades {
  editor: EditorTipTap;
  /** Onde o bloco da tabela começa. */
  posDoBloco: number;
  /** A largura de cada coluna agora (null onde não há: a tabela automática). */
  larguras: (number | null)[];
}

/** "Tabela toda": a largura da tabela, "Distribuir as colunas" e "Largura automática". */
export function LarguraDaTabelaToda({ editor, posDoBloco, larguras }: Propriedades) {
  const automatica = !larguras.some((l) => l);
  const valor = automatica ? "" : porcentagemEscrita(larguraDaTabela(larguras.map((l) => l ?? 0)));
  return (
    <>
      <CampoDePorcentagem
        rotulo="Largura"
        nomeParaLer="Largura da tabela toda"
        ajuda="A largura da tabela toda: todas as colunas crescem ou encolhem na mesma proporção."
        valor={valor}
        aoConfirmar={(v) => aplicar(editor, posDoBloco, (base) => mudarATabela(base, v))}
      />
      <div className="tb-largura__acoes">
        <Botao altura={28} data-dica="Deixa todas as colunas da mesma largura, sem mudar a largura da tabela" disabled={!automatica && todasIguais(larguras)} onClick={() => aplicar(editor, posDoBloco, distribuirColunas)}>
          Distribuir as colunas
        </Botao>
        <Botao altura={28} data-dica="Tira as larguras escolhidas: no PDF, a tabela volta a se ajustar sozinha ao conteúdo" disabled={automatica} onClick={() => aplicar(editor, posDoBloco, () => null)}>
          Largura automática
        </Botao>
      </div>
    </>
  );
}

/** "Esta coluna" (ou as colunas selecionadas): a largura de cada uma. As outras dividem o resto, e a tabela fica igual. */
export function LarguraDasColunas({ editor, posDoBloco, larguras, colunas }: Propriedades & { colunas: readonly number[] }) {
  const daqui = colunas.map((c) => larguras[c] ?? null);
  const iguais = daqui.every((l) => l !== null && l === daqui[0]);
  const valor = iguais && daqui[0] ? porcentagemEscrita(daqui[0]) : "";
  const uma = colunas.length === 1;
  return (
    <CampoDePorcentagem
      rotulo="Largura"
      nomeParaLer={uma ? "Largura desta coluna" : "Largura de cada coluna selecionada"}
      ajuda={`${uma ? "A largura desta coluna" : "A largura de cada coluna selecionada"}. As outras colunas dividem o resto, e a largura da tabela fica a mesma. Dá também para arrastar a divisa entre as colunas, no texto.`}
      valor={valor}
      aoConfirmar={(v) => aplicar(editor, posDoBloco, (base) => mudarColunas(base, colunas, v))}
    />
  );
}
