import { useRef, useState } from "react";
import Janela from "../telas/Janela";
import { conferirCronograma, MAXIMO_DE_MESES_DO_CRONOGRAMA, type EtapaDoCronograma } from "./ilustracoes";

interface Props {
  aoConfirmar: (etapas: EtapaDoCronograma[], meses: number) => void;
  aoCancelar: () => void;
}

interface Linha {
  chave: number;
  nome: string;
  /** Os meses como a pessoa escreveu; vazio quer dizer o primeiro (de) e o último (até). */
  de: string;
  ate: string;
}

const MESES_DE_COMECO = "6";
const ETAPAS_DE_COMECO = 3;

/** Um número inteiro escrito num campo; vazio dá `quandoVazio`, e o que não for número dá NaN (a conferência recusa). */
function inteiroDe(texto: string, quandoVazio: number): number {
  const t = texto.trim();
  return t === "" ? quandoVazio : /^\d+$/.test(t) ? Number(t) : NaN;
}

/**
 * Inserir › Cronograma (ideia 26, 3n-4a): pergunta quantos meses e as etapas (o
 * nome e de que mês a que mês), e o editor monta o Quadro pronto. Enter confirma;
 * no nome da última etapa, Enter abre outra linha; Esc sai sem estragar nada.
 */
export default function JanelaDoCronograma({ aoConfirmar, aoCancelar }: Props) {
  const proxima = useRef(ETAPAS_DE_COMECO);
  const [meses, setMeses] = useState(MESES_DE_COMECO);
  const [linhas, setLinhas] = useState<Linha[]>(() => Array.from({ length: ETAPAS_DE_COMECO }, (_, chave) => ({ chave, nome: "", de: "", ate: "" })));
  const [erro, setErro] = useState<string | null>(null);
  const [foco, setFoco] = useState<number | null>(null);
  const nMeses = inteiroDe(meses, NaN);

  const mudar = (chave: number, campo: keyof Omit<Linha, "chave">, valor: string) => {
    setErro(null);
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l)));
  };
  const acrescentar = () => {
    const chave = proxima.current++;
    setLinhas((ls) => [...ls, { chave, nome: "", de: "", ate: "" }]);
    setFoco(chave);
  };

  const confirmar = () => {
    const etapas = linhas.map((l) => ({ nome: l.nome, de: inteiroDe(l.de, 1), ate: inteiroDe(l.ate, nMeses) }));
    const motivo = conferirCronograma(etapas, nMeses);
    if (motivo) return setErro(motivo);
    aoConfirmar(etapas, nMeses);
  };

  return (
    <Janela idDoTitulo="titulo-do-cronograma" titulo="Cronograma" aoFechar={aoCancelar} classe="janela-do-cronograma" focoInicial="input.nome-da-etapa">
      <form
        className="janela-do-nome-form"
        onSubmit={(e) => {
          e.preventDefault();
          confirmar();
        }}
      >
        <label className="campo-form campo-dos-meses">
          <span>Quantos meses</span>
          <input
            type="number"
            min={1}
            max={MAXIMO_DE_MESES_DO_CRONOGRAMA}
            value={meses}
            onChange={(e) => {
              setErro(null);
              setMeses(e.target.value);
            }}
          />
        </label>
        <fieldset className="grupo-form">
          <legend>Etapas</legend>
          {linhas.map((l, i) => (
            <div key={l.chave} className="etapa-do-cronograma">
              <input
                className="nome-da-etapa"
                aria-label={`Etapa ${i + 1}`}
                placeholder="Nome da etapa"
                value={l.nome}
                autoComplete="off"
                maxLength={120}
                ref={(el) => {
                  if (el && foco === l.chave) {
                    el.focus();
                    setFoco(null);
                  }
                }}
                onChange={(e) => mudar(l.chave, "nome", e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  const ultima = i === linhas.length - 1;
                  // No nome da última etapa, Enter abre outra linha; se ela está vazia, Enter confirma como em qualquer campo.
                  if (ultima && l.nome.trim()) {
                    e.preventDefault();
                    acrescentar();
                  } else if (!ultima) {
                    e.preventDefault();
                    setFoco(linhas[i + 1].chave);
                  }
                }}
              />
              <input type="number" min={1} max={MAXIMO_DE_MESES_DO_CRONOGRAMA} aria-label={`Etapa ${i + 1}, do mês`} placeholder="1" value={l.de} onChange={(e) => mudar(l.chave, "de", e.target.value)} />
              <span aria-hidden="true">a</span>
              <input
                type="number"
                min={1}
                max={MAXIMO_DE_MESES_DO_CRONOGRAMA}
                aria-label={`Etapa ${i + 1}, até o mês`}
                placeholder={Number.isFinite(nMeses) ? String(nMeses) : ""}
                value={l.ate}
                onChange={(e) => mudar(l.chave, "ate", e.target.value)}
              />
              <button
                type="button"
                className="btn"
                aria-label={`Tirar a etapa ${i + 1}`}
                disabled={linhas.length === 1}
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
              + Etapa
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
            Inserir cronograma
          </button>
        </div>
      </form>
    </Janela>
  );
}
