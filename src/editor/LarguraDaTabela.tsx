// As larguras das colunas da tabela (etapa 3l-2; R6c: a janelinha com as peças comuns).
//
// "Larguras…" na barra da tabela (ou no "Tabela ▾", na janela estreita) abre a janelinha com:
//   - "Esta coluna": o número exato da coluna do cursor, em % da largura do texto;
//   - "A tabela": a largura da tabela inteira (todas as colunas mudam na mesma proporção);
//   - "Distribuir as colunas": todas iguais, sem mudar a largura da tabela;
//   - "Largura automática": tira as larguras; a tabela volta a sair como antes.
// Enter confirma o campo; Esc fecha e devolve o foco a quem abriu. As contas estão em tabela.ts.

import { useEffect, useState, type ReactNode } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { larguraDaTabela } from "../documento/tabela";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { Janelinha } from "../pecas/Janelinha";
import type { Ancora } from "../pecas/useFlutuar";
import { largurasDeAgora } from "./divisa";
import { distribuirColunas, gradeDoBloco, lerPorcentagem, mudarATabela, mudarUmaColuna, porLarguras, porcentagemEscrita } from "./tabela";

/** O que a dica do botão diz: "Largura: 85%", ou "Largura: automática" sem larguras escolhidas. */
export function rotuloDaLargura(larguras: readonly (number | null)[]): string {
  return larguras.some((l) => l) ? `Largura: ${porcentagemEscrita(larguraDaTabela(larguras.map((l) => l ?? 0)))}%` : "Largura: automática";
}

/** As colunas já são todas iguais (o "Distribuir" não mudaria nada). */
const todasIguais = (larguras: readonly (number | null)[]) => larguras.every((l) => l !== null && Math.abs(l - (larguras[0] ?? 0)) < 0.15);

export const MENSAGEM_DO_NUMERO = "Escreva um número, como 30.";

interface Propriedades {
  editor: EditorTipTap;
  /** Onde o bloco da tabela começa. */
  posDoBloco: number;
  /** A largura de cada coluna agora (null onde não há: a tabela automática). */
  larguras: (number | null)[];
  /** A coluna do cursor, se ele está numa célula. */
  coluna: number | null;
  /** "tabela" ou "quadro", para as frases. */
  nome: string;
}

/** O miolo da janelinha: os dois campos e os dois botões. Fica à parte para o teste o desenhar sem a janelinha. */
export function LargurasDaTabela({ editor, posDoBloco, larguras, coluna, nome }: Propriedades) {
  const automatica = !larguras.some((l) => l);
  const daColuna = coluna !== null && larguras[coluna] ? porcentagemEscrita(larguras[coluna]!) : "";
  const daTabela = automatica ? "" : porcentagemEscrita(larguraDaTabela(larguras.map((l) => l ?? 0)));
  const [rascunho, setRascunho] = useState({ coluna: daColuna, tabela: daTabela });
  const [problema, setProblema] = useState<string | null>(null);
  // Quando as larguras mudam por fora (arrasto, Ctrl+Z, outra coluna), os campos mostram o de agora.
  useEffect(() => {
    setRascunho({ coluna: daColuna, tabela: daTabela });
    setProblema(null);
  }, [daColuna, daTabela, coluna]);

  const aplicar = (fazer: (base: number[]) => number[] | null) => {
    const grade = gradeDoBloco(editor.state, posDoBloco);
    if (!grade) return;
    const base = largurasDeAgora(editor.view, grade.pos);
    if (!base) return;
    const tr = porLarguras(editor.state, grade.pos, fazer(base));
    if (tr) editor.view.dispatch(tr);
  };
  const confirmar = (campo: "coluna" | "tabela") => {
    const escrito = rascunho[campo];
    if (escrito === (campo === "coluna" ? daColuna : daTabela)) return;
    if (!escrito.trim()) return setRascunho({ coluna: daColuna, tabela: daTabela });
    const v = lerPorcentagem(escrito);
    if (v === null) return setProblema(MENSAGEM_DO_NUMERO);
    setProblema(null);
    if (campo === "coluna" && coluna !== null) aplicar((base) => mudarUmaColuna(base, coluna, v));
    else if (campo === "tabela") aplicar((base) => mudarATabela(base, v));
  };
  const campo = (id: "coluna" | "tabela", rotulo: string, ajuda: string, apagado: boolean): ReactNode => (
    <label className="tb-largura__linha" title={ajuda}>
      <span className="tb-largura__nome">{rotulo}</span>
      <span className="tb-largura__numero">
        <CampoDeTexto
          rotulo={`${rotulo}, em porcentagem da largura do texto`}
          inputMode="decimal"
          value={rascunho[id]}
          placeholder={apagado ? "—" : "auto"}
          disabled={apagado}
          onChange={(v) => setRascunho({ ...rascunho, [id]: v })}
          onKeyDown={(ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              confirmar(id);
            }
          }}
          onBlur={() => confirmar(id)}
        />
        <span className="tb-largura__unidade">% do texto</span>
      </span>
    </label>
  );

  return (
    <div className="tb-largura">
      {campo(
        "coluna",
        "Esta coluna",
        coluna === null ? "Ponha o cursor numa célula para mudar a largura da coluna dela." : "As outras colunas dividem o resto, e a largura da tabela fica a mesma. Dá também para arrastar a divisa entre as colunas, no texto.",
        coluna === null,
      )}
      {campo("tabela", nome === "quadro" ? "O quadro" : "A tabela", "Todas as colunas crescem ou encolhem na mesma proporção.", false)}
      {problema && (
        <p className="tb-largura__problema" role="alert">
          {problema}
        </p>
      )}
      <div className="tb-largura__acoes">
        <Botao altura={28} title="Deixa todas as colunas da mesma largura, sem mudar a largura da tabela" disabled={!automatica && todasIguais(larguras)} onClick={() => aplicar(distribuirColunas)}>
          Distribuir as colunas
        </Botao>
        <Botao altura={28} title="Tira as larguras escolhidas: no PDF, a tabela volta a se ajustar sozinha ao conteúdo" disabled={automatica} onClick={() => aplicar(() => null)}>
          Largura automática
        </Botao>
      </div>
    </div>
  );
}

/** A janelinha "Larguras das colunas", embaixo de quem a abriu. Ao fechar, o cursor volta para o texto. */
export function JanelinhaDaLargura({ ancora, aoFechar, ...props }: Propriedades & { ancora: Ancora; aoFechar: () => void }) {
  return (
    <Janelinha
      nome="Larguras das colunas"
      titulo="Larguras das colunas"
      apoio={rotuloDaLargura(props.larguras).slice("Largura: ".length)}
      ancora={ancora}
      largura={320}
      aoFechar={aoFechar}
    >
      <LargurasDaTabela {...props} />
    </Janelinha>
  );
}
