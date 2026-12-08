import { useRef, useState } from "react";
import type { Remissiva } from "../documento/modelo";
import Janela from "../telas/Janela";

interface Props {
  remissivas: Remissiva[];
  /** Os termos que o texto já marca: sugestões para os dois lados. */
  sugestoes: string[];
  aoConfirmar: (r: Remissiva[]) => void;
  aoCancelar: () => void;
}

interface Linha {
  chave: number;
  de: string;
  para: string;
  tambem: boolean;
}

/**
 * As remissivas do índice (NBR 6034:2004; 3n-4c-2): "ver" leva de um termo que não se usa ao que se usa, e "ver
 * também" liga dois termos que têm páginas. Cada linha é "de → para"; os dois lados são a forma da entrada, como no
 * índice. No campo da última linha, Enter abre outra; Esc sai sem mudar nada.
 */
export default function JanelaDasRemissivas({ remissivas, sugestoes, aoConfirmar, aoCancelar }: Props) {
  // Sem nenhuma, a janela já abre com uma linha em branco para escrever.
  const proxima = useRef(Math.max(remissivas.length, 1));
  const [linhas, setLinhas] = useState<Linha[]>(() => (remissivas.length ? remissivas.map((r, chave) => ({ chave, de: r.de, para: r.para, tambem: !!r.tambem })) : [{ chave: 0, de: "", para: "", tambem: false }]));
  const [erro, setErro] = useState<string | null>(null);
  const [foco, setFoco] = useState<number | null>(null);

  const mudar = (chave: number, parcial: Partial<Omit<Linha, "chave">>) => {
    setErro(null);
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...parcial } : l)));
  };
  const acrescentar = () => {
    const chave = proxima.current++;
    setLinhas((ls) => [...ls, { chave, de: "", para: "", tambem: false }]);
    setFoco(chave);
  };

  const confirmar = () => {
    const saida: Remissiva[] = [];
    for (const [i, l] of linhas.entries()) {
      const de = l.de.trim();
      const para = l.para.trim();
      // Uma linha em branco (a que sobrou do "+ Remissiva") não conta.
      if (!de && !para) continue;
      if (!de || !para) return setErro(`Remissiva ${i + 1}: escreva os dois lados, de onde e para onde.`);
      if (de.toLocaleLowerCase("pt-BR") === para.toLocaleLowerCase("pt-BR")) return setErro(`Remissiva ${i + 1}: os dois lados são o mesmo termo.`);
      saida.push({ de, para, ...(l.tambem ? { tambem: true as const } : {}) });
    }
    aoConfirmar(saida);
  };

  return (
    <Janela idDoTitulo="titulo-das-remissivas" titulo="Remissivas do índice" aoFechar={aoCancelar} classe="janela-das-remissivas" focoInicial="input.de-da-remissiva">
      <form
        className="janela-do-nome-form"
        onSubmit={(e) => {
          e.preventDefault();
          confirmar();
        }}
      >
        <datalist id="termos-do-indice">
          {sugestoes.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <fieldset className="grupo-form">
          <legend>Remissivas</legend>
          {linhas.length === 0 && <p className="dica">Nenhuma ainda. “Ver” leva de um termo que não se usa ao que se usa; “ver também” liga dois termos que têm páginas.</p>}
          {linhas.map((l, i) => (
            <div key={l.chave} className="remissiva-do-indice">
              <select aria-label={`Remissiva ${i + 1}, tipo`} value={l.tambem ? "tambem" : "ver"} onChange={(e) => mudar(l.chave, { tambem: e.target.value === "tambem" })}>
                <option value="ver">ver</option>
                <option value="tambem">ver também</option>
              </select>
              <input
                className="de-da-remissiva"
                aria-label={`Remissiva ${i + 1}, de`}
                placeholder="Termo"
                list="termos-do-indice"
                value={l.de}
                autoComplete="off"
                maxLength={200}
                ref={(el) => {
                  if (el && foco === l.chave) {
                    el.focus();
                    setFoco(null);
                  }
                }}
                onChange={(e) => mudar(l.chave, { de: e.target.value })}
              />
              <span aria-hidden="true">→</span>
              <input
                aria-label={`Remissiva ${i + 1}, para`}
                placeholder="Outro termo"
                list="termos-do-indice"
                value={l.para}
                autoComplete="off"
                maxLength={200}
                onChange={(e) => mudar(l.chave, { para: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && i === linhas.length - 1 && l.de.trim() && l.para.trim()) {
                    e.preventDefault();
                    acrescentar();
                  }
                }}
              />
              <button
                type="button"
                className="btn"
                aria-label={`Tirar a remissiva ${i + 1}`}
                onClick={() => {
                  setErro(null);
                  setLinhas((ls) => ls.filter((x) => x.chave !== l.chave));
                }}
              >
                Tirar
              </button>
            </div>
          ))}
          <div>
            <button type="button" className="btn" onClick={acrescentar}>
              + Remissiva
            </button>
          </div>
        </fieldset>
        {erro && (
          <p className="erro-form" role="alert">
            {erro}
          </p>
        )}
        <div className="troca-botoes">
          <button type="button" className="btn" onClick={aoCancelar}>
            Cancelar
          </button>
          <button type="submit" className="btn primario">
            Guardar
          </button>
        </div>
      </form>
    </Janela>
  );
}
