import { useEffect, useRef, useState } from "react";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Janela } from "../pecas/Janela";
import type { ItemDoMenu } from "../pecas/Menu";
import ListaDaJanela from "../telas/ListaDaJanela";
import { conferirCronograma, MARCAS_DO_CRONOGRAMA, MAXIMO_DE_MESES_DO_CRONOGRAMA, MESES_DO_ANO, mesesDoCronograma, type EtapaDoCronograma, type InicioDoCronograma, type MarcaDoCronograma, type OpcoesDoCronograma } from "./ilustracoes";

interface Props {
  aoConfirmar: (etapas: EtapaDoCronograma[], meses: number, opcoes: OpcoesDoCronograma) => void;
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
 * Com o mês inicial (R27o-3), os meses têm nome, também na escolha de cada etapa.
 */
export default function JanelaDoCronograma({ aoConfirmar, aoCancelar }: Props) {
  const proxima = useRef(ETAPAS_DE_COMECO);
  const [meses, setMeses] = useState(MESES_DE_COMECO);
  const [linhas, setLinhas] = useState<Linha[]>(() => Array.from({ length: ETAPAS_DE_COMECO }, (_, chave) => ({ chave, nome: "", de: "", ate: "" })));
  const [mesInicial, setMesInicial] = useState<number | null>(null);
  const [ano, setAno] = useState(() => String(new Date().getFullYear()));
  const [marca, setMarca] = useState<MarcaDoCronograma>("X");
  const [erro, setErro] = useState<string | null>(null);
  const [foco, setFoco] = useState<number | null>(null);
  const nMeses = inteiroDe(meses, NaN);
  const inicio: InicioDoCronograma | undefined = mesInicial === null ? undefined : { mes: mesInicial, ano: inteiroDe(ano, NaN) };
  // Os meses pelo nome, para escolher os de cada etapa: só quando a conta e o ano já fazem sentido.
  const calendario = inicio && !conferirCronograma([{ nome: "-", de: 1, ate: 1 }], nMeses, inicio) ? mesesDoCronograma(inicio, nMeses).map((m) => `${MESES_DO_ANO[m.mes - 1].slice(0, 3)} ${m.ano}`) : null;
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
    const motivo = conferirCronograma(etapas, nMeses, inicio);
    if (motivo) return setErro(motivo);
    aoConfirmar(etapas, nMeses, { ...(inicio ? { inicio } : {}), ...(marca === "X" ? {} : { marca }) });
  };
  const itensDoMesInicial: ItemDoMenu[] = [
    { tipo: "item", id: "sem-mes", rotulo: "Nenhum", marcado: mesInicial === null, aoEscolher: () => setMesInicial(null) },
    ...MESES_DO_ANO.map<ItemDoMenu>((nome, i) => ({ tipo: "item", id: `mes-${i + 1}`, rotulo: nome, marcado: mesInicial === i + 1, aoEscolher: () => setMesInicial(i + 1) })),
  ];
  /** O mês do começo ou do fim de uma etapa: o número ou, com o mês inicial, o nome. */
  const mesDaEtapa = (l: Linha, campo: "de" | "ate", rotulo: string, quandoVazio: number) => {
    if (!calendario)
      return (
        <CampoDeTexto
          type="number"
          min={1}
          max={MAXIMO_DE_MESES_DO_CRONOGRAMA}
          rotulo={rotulo}
          placeholder={Number.isFinite(quandoVazio) ? String(quandoVazio) : ""}
          value={l[campo]}
          onChange={(v) => mudar(l.chave, campo, v)}
        />
      );
    const escolhido = inteiroDe(l[campo], quandoVazio);
    return (
      <ListaDaJanela
        id={`cronograma-${l.chave}-${campo}`}
        rotulo={rotulo}
        valor={calendario[escolhido - 1] ?? ""}
        itens={calendario.map((nome, m) => ({ tipo: "item", id: `m-${m + 1}`, rotulo: nome, marcado: escolhido === m + 1, aoEscolher: () => mudar(l.chave, campo, String(m + 1)) }))}
      />
    );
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
        <div className="je-campos">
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
          <div className="je-campo je-campo--mes-inicial">
            <span className="je-rotulo">Mês inicial (opcional)</span>
            <ListaDaJanela id="cronograma-mes-inicial" rotulo="Mês inicial" valor={mesInicial === null ? "Nenhum" : MESES_DO_ANO[mesInicial - 1]} itens={itensDoMesInicial} />
          </div>
          {mesInicial === null ? null : (
            <label className="je-campo je-campo--ano">
              <span className="je-rotulo">Ano</span>
              <CampoDeTexto
                rotulo="Ano"
                type="number"
                value={ano}
                onChange={(v) => {
                  setErro(null);
                  setAno(v);
                }}
              />
            </label>
          )}
          <div className="je-campo">
            <span className="je-rotulo">Marcar com</span>
            <EscolhaEntrePoucas<MarcaDoCronograma> rotulo="Marcar com" opcoes={MARCAS_DO_CRONOGRAMA.map((m) => ({ valor: m, rotulo: m }))} valor={marca} aoMudar={setMarca} />
          </div>
        </div>
        <fieldset className="je-grupo">
          <legend className="ap-so-leitor">Etapas</legend>
          {/* O cabeçalho das colunas (R6m-1, polimento): no lugar do “a” entre os dois meses. */}
          <div className="je-cabeca je-cabeca--etapa" data-com-nomes={calendario ? "" : undefined} aria-hidden="true">
            <span className="je-rotulo">Etapa</span>
            <span className="je-rotulo">Do mês</span>
            <span className="je-rotulo">Ao mês</span>
            <span />
          </div>
          {linhas.map((l, i) => (
            <div key={l.chave} className="je-etapa" data-com-nomes={calendario ? "" : undefined}>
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
              {mesDaEtapa(l, "de", `Etapa ${i + 1}, do mês`, 1)}
              {mesDaEtapa(l, "ate", `Etapa ${i + 1}, até o mês`, nMeses)}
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
