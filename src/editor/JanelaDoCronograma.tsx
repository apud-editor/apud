import { useEffect, useRef, useState } from "react";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { Janela } from "../pecas/Janela";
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
  const formulario = useRef<HTMLFormElement>(null);

  // Uma linha nova (ou a seguinte, com o Enter) recebe o foco no nome.
  useEffect(() => {
    if (foco === null) return;
    const i = linhas.findIndex((l) => l.chave === foco);
    if (i >= 0) formulario.current?.querySelector<HTMLInputElement>(`input[aria-label="Etapa ${i + 1}"]`)?.focus();
    setFoco(null);
  }, [foco, linhas]);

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
    <Janela
      titulo="Cronograma"
      aoFechar={aoCancelar}
      largura={600}
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" onClick={confirmar}>
            Inserir cronograma
          </Botao>
        </>
      }
    >
      <form
        ref={formulario}
        className="je-form"
        onSubmit={(e) => {
          e.preventDefault();
          confirmar();
        }}
      >
        <label className="je-campo je-campo--meses">
          <span className="je-rotulo">Quantos meses</span>
          <CampoDeTexto
            rotulo="Quantos meses"
            type="number"
            min={1}
            max={MAXIMO_DE_MESES_DO_CRONOGRAMA}
            value={meses}
            onChange={(v) => {
              setErro(null);
              setMeses(v);
            }}
          />
        </label>
        <fieldset className="je-grupo">
          <legend className="ap-so-leitor">Etapas</legend>
          {/* O cabeçalho das colunas (R6m-1, polimento): no lugar do “a” entre os dois meses. */}
          <div className="je-cabeca je-cabeca--etapa" aria-hidden="true">
            <span className="je-rotulo">Etapa</span>
            <span className="je-rotulo">Do mês</span>
            <span className="je-rotulo">Ao mês</span>
            <span />
          </div>
          {linhas.map((l, i) => (
            <div key={l.chave} className="je-etapa">
              <CampoDeTexto
                rotulo={`Etapa ${i + 1}`}
                placeholder="Nome da etapa"
                value={l.nome}
                autoComplete="off"
                maxLength={120}
                {...(i === 0 ? { "data-foco-inicial": true } : {})}
                onChange={(v) => mudar(l.chave, "nome", v)}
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
              <CampoDeTexto type="number" min={1} max={MAXIMO_DE_MESES_DO_CRONOGRAMA} rotulo={`Etapa ${i + 1}, do mês`} placeholder="1" value={l.de} onChange={(v) => mudar(l.chave, "de", v)} />
              <CampoDeTexto
                type="number"
                min={1}
                max={MAXIMO_DE_MESES_DO_CRONOGRAMA}
                rotulo={`Etapa ${i + 1}, até o mês`}
                placeholder={Number.isFinite(nMeses) ? String(nMeses) : ""}
                value={l.ate}
                onChange={(v) => mudar(l.chave, "ate", v)}
              />
              <BotaoDeIcone
                nome={`Tirar a etapa ${i + 1}`}
                icone="fechar"
                altura={28}
                disabled={linhas.length === 1}
                onClick={() => {
                  setErro(null);
                  setLinhas((ls) => ls.filter((x) => x.chave !== l.chave));
                }}
              />
            </div>
          ))}
          <div>
            <Botao variante="quieto" altura={28} icone="novo" onClick={acrescentar}>
              Etapa
            </Botao>
          </div>
        </fieldset>
        {erro && (
          <p className="je-erro" role="alert">
            {erro}
          </p>
        )}
      </form>
    </Janela>
  );
}
