// O botão "Largura" da barra da tabela (etapa 3l-2), com o menuzinho.
//
// O botão já diz a largura da tabela ("Largura: 85%" ou "Largura: automática").
// O menu abre ao clicar (revelação progressiva) e tem:
//   - "Esta coluna": o número exato da coluna do cursor, em % da largura do texto;
//   - "A tabela": a largura da tabela inteira (todas as colunas mudam na mesma proporção);
//   - "Distribuir as colunas": todas iguais, sem mudar a largura da tabela;
//   - "Largura automática": tira as larguras; a tabela volta a sair como antes.
// Enter confirma o campo, Esc fecha e volta para o texto. As contas estão em tabela.ts.

import { useEffect, useRef, useState } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { larguraDaTabela } from "../documento/tabela";
import { largurasDeAgora } from "./divisa";
import { distribuirColunas, gradeDoBloco, lerPorcentagem, mudarATabela, mudarUmaColuna, porLarguras, porcentagemEscrita } from "./tabela";

/** O que o botão diz: "Largura: 85%", ou "Largura: automática" sem larguras escolhidas. */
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
  /** Começa aberto (só nos testes de tela). */
  abertoDeInicio?: boolean;
}

export function LarguraDaTabela({ editor, posDoBloco, larguras, coluna, nome, abertoDeInicio = false }: Propriedades) {
  const [aberto, setAberto] = useState(abertoDeInicio);
  const caixa = useRef<HTMLSpanElement>(null);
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

  // Fecha ao clicar fora, e com o Esc em qualquer lugar (também depois de um botão do menu ficar apagado).
  useEffect(() => {
    if (!aberto) return;
    const fora = (ev: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(ev.target as Node)) setAberto(false);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      setAberto(false);
      editor.commands.focus();
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto, editor]);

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
  const teclas = (campo: "coluna" | "tabela") => (ev: React.KeyboardEvent) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      confirmar(campo);
    }
  };
  const campo = (id: "coluna" | "tabela", rotulo: string, ajuda: string, apagado: boolean) => (
    <label className="largura-campo" title={ajuda}>
      <span className="largura-rotulo">{rotulo}</span>
      <span className="largura-numero">
        <input
          type="text"
          inputMode="decimal"
          className="campo"
          value={rascunho[id]}
          placeholder={apagado ? "—" : "auto"}
          disabled={apagado}
          aria-label={`${rotulo}, em porcentagem da largura do texto`}
          onChange={(ev) => setRascunho({ ...rascunho, [id]: ev.target.value })}
          onKeyDown={teclas(id)}
          onBlur={() => confirmar(id)}
        />
        % do texto
      </span>
    </label>
  );

  return (
    <span className="largura-da-tabela" ref={caixa}>
      <button
        type="button"
        className={`btn ${aberto ? "on" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        title={`${rotuloDaLargura(larguras)}. A largura das colunas ${nome === "quadro" ? "do quadro" : "da tabela"}, em porcentagem da largura do texto`}
        onMouseDown={(ev) => {
          ev.preventDefault();
          setAberto(!aberto);
        }}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            setAberto(!aberto);
          }
        }}
      >
        {/* Numa barra estreita, só "Largura": o valor ("85%", "automática") fica na dica. */}
        <span>
          Largura
          <span className="valor-que-encolhe">{rotuloDaLargura(larguras).slice("Largura".length)}</span>
        </span>
      </button>
      {aberto && (
        <div className="menu-da-largura" role="dialog" aria-label="Largura das colunas">
          {campo("coluna", "Esta coluna", coluna === null ? "Ponha o cursor numa célula para mudar a largura da coluna dela." : "As outras colunas dividem o resto, e a largura da tabela fica a mesma.", coluna === null)}
          {campo("tabela", nome === "quadro" ? "O quadro" : "A tabela", "Todas as colunas crescem ou encolhem na mesma proporção.", false)}
          {coluna === null && <p className="largura-dica">Ponha o cursor numa célula para mudar a coluna dela.</p>}
          {problema && (
            <p className="largura-problema" role="alert">
              {problema}
            </p>
          )}
          <div className="largura-acoes">
            <button
              type="button"
              className="btn"
              title="Deixa todas as colunas da mesma largura, sem mudar a largura da tabela"
              disabled={!automatica && todasIguais(larguras)}
              onClick={() => aplicar(distribuirColunas)}
            >
              Distribuir as colunas
            </button>
            <button type="button" className="btn" title="Tira as larguras escolhidas: no PDF, a tabela volta a se ajustar sozinha ao conteúdo" disabled={automatica} onClick={() => aplicar(() => null)}>
              Largura automática
            </button>
          </div>
          <p className="largura-dica">Dá também para arrastar a divisa entre as colunas, no texto.</p>
        </div>
      )}
    </span>
  );
}
