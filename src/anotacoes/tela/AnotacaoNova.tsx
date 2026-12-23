// O bloco de escrever do "+ Anotar", na coluna Anotações (R15d). O que se cola vira citação, e o que se digita, texto. Enter salva, e
// Shift+Enter quebra a linha. Na página do trabalho, o "@" traz uma anotação de uma obra.

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { registrarImpedimento } from "../../atualizacao/antes-de-fechar";
import { Botao } from "../../pecas/Botao";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Teclas } from "../../pecas/Teclas";
import { remendar } from "../editor/remendar";
import { acha, type AnotacaoParaTrazer } from "./lista";

export interface RascunhoDaAnotacao {
  texto: string;
  /** Começou com algo colado: é um trecho. */
  colado: boolean;
}

interface Props {
  inicial?: RascunhoDaAnotacao;
  aoSalvar: (r: RascunhoDaAnotacao) => void;
  /** Só na página do trabalho: as anotações que o "@" traz. */
  paraTrazer?: () => AnotacaoParaTrazer[];
  aoTrazer: (codigo: string) => void;
  /** O que está escrito mudou: é o que se perderia se a coluna fechasse. */
  aoMudar: (r: RascunhoDaAnotacao | null) => void;
  aoCancelar: () => void;
  /** O Esc: fecha sem salvar. */
  aoFechar: () => void;
}

const MAIS_QUE_BASTA = 40;
/** O "@" vale no começo ou depois de um espaço, como no texto da página. */
const ARROBA = /(?:^|[\s(])@([^@\n]*)$/;

export function AnotacaoNova({ inicial, aoSalvar, paraTrazer, aoTrazer, aoMudar, aoCancelar, aoFechar }: Props) {
  const [r, setR] = useState<RascunhoDaAnotacao>(inicial ?? { texto: "", colado: false });
  const campo = useRef<HTMLTextAreaElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const idDaLista = useId();
  const [cursor, setCursor] = useState(r.texto.length);
  const [indice, setIndice] = useState(0);
  const [calada, setCalada] = useState(false);
  const temTexto = r.texto.trim() !== "";

  const mudar = (texto: string, colado = r.colado) => {
    const novo = { texto, colado: colado && texto.trim() !== "" };
    setR(novo);
    setCursor(campo.current?.selectionStart ?? texto.length);
    setIndice(0);
    aoMudar(novo.texto.trim() ? novo : null);
  };
  useEffect(() => {
    aoMudar(temTexto ? r : null);
    campo.current?.focus({ preventScroll: true });
    campo.current?.setSelectionRange(r.texto.length, r.texto.length);
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A atualização do programa espera: isto só mora na memória.
  useEffect(() => (temTexto ? registrarImpedimento(() => "há uma anotação escrita e ainda não salva; salve ou cancele") : undefined), [temTexto]);
  // Três linhas, e o campo cresce com o texto até o limite do CSS.
  useLayoutEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    if (el.scrollHeight > el.clientHeight) el.style.height = `${el.scrollHeight}px`;
  }, [r.texto]);

  // ---- o "@" ---------------------------------------------------------------------------------------------------------

  const m = paraTrazer && !r.colado ? ARROBA.exec(r.texto.slice(0, cursor)) : null;
  const busca = m?.[1] ?? null;
  const aberta = busca !== null && !calada;
  useEffect(() => {
    if (busca === null) setCalada(false);
  }, [busca]);
  const todas = useMemo(() => (aberta ? paraTrazer!() : []), [aberta, paraTrazer]);
  const achadas = aberta ? todas.filter((a) => acha(a.busca, busca)).slice(0, MAIS_QUE_BASTA) : [];
  const trazer = (a: AnotacaoParaTrazer) => {
    const resto = `${r.texto.slice(0, cursor - busca!.length - 1)}${r.texto.slice(cursor)}`;
    aoTrazer(a.codigo);
    // O que mais estava escrito continua aqui, à espera do "Salvar".
    if (resto.trim()) mudar(resto);
    else aoCancelar();
  };
  const itens: ItemDoMenu[] = achadas.length
    ? achadas.map((a, i) => ({ tipo: "item", id: a.codigo, rotulo: a.texto.length > 160 ? `${a.texto.slice(0, 160)}…` : a.texto, detalhe: a.deOnde, naSeta: i === indice, aoEscolher: () => trazer(a) }))
    : [{ tipo: "item", id: "nada", rotulo: "Nenhuma anotação", desativado: true, aoEscolher: () => {} }];

  const salvar = () => {
    if (temTexto) aoSalvar({ texto: r.texto.trim(), colado: r.colado });
  };
  const teclar = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (aberta) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") setIndice((i) => (achadas.length ? (i + (e.key === "ArrowDown" ? 1 : -1) + achadas.length) % achadas.length : 0));
      else if (e.key === "Enter" && !e.shiftKey && achadas[indice]) trazer(achadas[indice]);
      else if (e.key === "Escape") setCalada(true);
      else return;
    } else if (e.key === "Enter" && !e.shiftKey) salvar();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      ref={caixa}
      className="an-nova"
      onKeyDown={(e) => {
        // O Esc fecha primeiro o que está aberto na coluna, e só depois ela.
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        aoFechar();
      }}
    >
      <textarea
        ref={campo}
        className="an-nova__campo"
        rows={3}
        aria-label="Nova anotação"
        placeholder="Escreva ou cole um trecho"
        spellCheck
        value={r.texto}
        aria-expanded={aberta || undefined}
        aria-controls={aberta ? idDaLista : undefined}
        aria-activedescendant={aberta && achadas[indice] ? `${idDaLista}-${achadas[indice].codigo}` : undefined}
        onChange={(e) => mudar(e.target.value)}
        onSelect={(e) => setCursor(e.currentTarget.selectionStart)}
        onKeyDown={teclar}
        onPaste={(e) => {
          if (temTexto) return;
          const texto = remendar(e.clipboardData.getData("text/plain"));
          if (!texto) return;
          e.preventDefault();
          mudar(texto, true);
        }}
      />
      <div className="an-nova__pe">
        {paraTrazer ? <Teclas dicas={[["@", "trazer uma anotação"]]} /> : null}
        <span className="an-nova__resto" />
        <Botao variante="quieto" altura={28} onClick={aoCancelar}>
          Cancelar
        </Botao>
        <Botao variante="principal" altura={28} disabled={!temTexto} onClick={salvar}>
          Salvar
        </Botao>
      </div>
      {aberta ? <Menu papel="lista" id={idDaLista} rotulo="Trazer uma anotação" itens={itens} ancora={caixa} alturaMaxima={320} escolhaNoTexto aoFechar={() => setCalada(true)} /> : null}
    </div>
  );
}
