// "De quem é o trecho" (R15d): o trecho que se leu numa obra e que ela transcreve de outra. Sem isto, "Usar no texto" daria a frase
// ao autor errado. É uma janelinha de escrever: só o "Salvar" e o Enter gravam. O pé mostra a citação como ela sai na norma.

import { useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { obraDaBiblioteca } from "../../biblioteca/biblioteca";
import { citacoesDoEstiloNoWorker } from "../../citacoes/lista-no-worker";
import { origemDasCitacoes } from "../../citacoes/motor";
import { documentoDaPrevia, previaDaCitacao } from "../../citacoes/todas";
import { chamadaComANota } from "../../citacoes/notas";
import { citacaoDoTrecho } from "../../citacoes/trecho";
import type { Localizador } from "../../documento/referencias";
import { PedacosDaCitacao, usePrevia } from "../../editor/previa-da-citacao";
import { estilosEmbutidos } from "../../modelos/embutidos";
import { normaDoTrabalho } from "../../modelos/norma";
import { Botao } from "../../pecas/Botao";
import { CampoComLista } from "../../pecas/Campo";
import { EscolhaEntrePoucas } from "../../pecas/Escolha";
import { Janelinha } from "../../pecas/Janelinha";
import { Menu } from "../../pecas/Menu";
import type { ObraDaAnotacao, TextoDaAnotacao } from "../modelo";
import { obrasAoAlcance, textoNoTrabalho } from "../usar";
import type { DadosDasAnotacoes } from "./dados";
import { acha, comPagina, obraDaAnotacao } from "./lista";
import { itemDaObra } from "./menus";

/** A obra original, como a anotação a guarda. */
export interface Original {
  original: string;
  referenciaOriginal?: string;
}
/** O que está escolhido e escrito na janelinha. */
export interface Escrito extends Original {
  deOutra: boolean;
}

interface Props {
  ancora: RefObject<Element | null>;
  dados: DadosDasAnotacoes;
  /** A obra que se leu. Nula numa citação que ainda não diz de quem é. */
  obra: ObraDaAnotacao | null;
  localizador: Localizador | null;
  trecho: TextoDaAnotacao;
  /** O que está guardado. */
  de: Original | null;
  /** O que o "Continuar" traz de volta. */
  inicial?: Escrito;
  /** Nulo: o trecho é da obra que se leu. */
  aoSalvar: (original: Original | null) => void;
  /** Fechou sem gravar. `escrito`: o que se perderia, ou nulo se nada mudou ou se a pessoa cancelou. */
  aoFechar: (escrito: Escrito | null) => void;
}

/** Quantas obras cabem na lista do campo: escrever filtra. */
const OBRAS_NA_LISTA = 40;

export function DeQuemEOTrecho({ ancora, dados, obra, localizador, trecho, de, inicial, aoSalvar, aoFechar }: Props) {
  const [e, setE] = useState<Escrito>(() => inicial ?? { deOutra: true, original: de?.original ?? "", ...(de?.referenciaOriginal ? { referenciaOriginal: de.referenciaOriginal } : {}) });
  const [lista, setLista] = useState(false);
  /** Onde a lista do campo aparece: dentro da janelinha, embaixo dele. Um menu solto a fecharia (uma peça leve por vez). */
  const [lugarDaLista, setLugarDaLista] = useState<HTMLElement | null>(null);
  const texto = e.original.trim();
  const mudou = e.deOutra ? texto !== (de?.original.trim() ?? "") || (texto !== "" && e.referenciaOriginal !== de?.referenciaOriginal) : !!de;
  const podeSalvar = !e.deOutra || texto !== "";
  const agora = useRef(e);
  agora.current = e;

  const salvar = () => podeSalvar && aoSalvar(e.deOutra ? { original: texto, ...(e.referenciaOriginal ? { referenciaOriginal: e.referenciaOriginal } : {}) } : null);

  const { biblioteca, chamar } = dados;
  const obras = useMemo(
    () =>
      (biblioteca?.obras ?? [])
        .filter((o) => o.codigo !== obra?.codigo)
        .map((o) => ({ codigo: o.codigo, n: chamar(obraDaAnotacao(o)) }))
        .sort((x, y) => x.n.nome.localeCompare(y.n.nome, "pt-BR") || x.n.ano.localeCompare(y.n.ano)),
    [biblioteca, chamar, obra?.codigo],
  );
  const achadas = lista ? obras.filter(({ n }) => acha(`${n.nome} ${n.ano} ${n.titulo}`, e.original.replace(/[(),]/g, " "))).slice(0, OBRAS_NA_LISTA) : [];

  // ---- na norma: a do trabalho mexido por último (no editor de trabalhos, a do que está aberto) -------------------------

  const trabalho = useMemo(() => [...(dados.trabalhos ?? [])].filter((t) => t.trabalho).sort((x, y) => y.modificado - x.modificado)[0]?.trabalho, [dados.trabalhos]);
  const norma = useMemo(() => {
    if (!trabalho) return null;
    const nome = trabalho.modelo.identificacao.nome;
    return { nome, ...normaDoTrabalho(trabalho.modelo, estilosEmbutidos(), trabalho.ajustes[nome] ?? {}) };
  }, [trabalho]);
  const lida = biblioteca && obra ? obraDaBiblioteca(biblioteca, dados.deHoje(obra.codigo)) : undefined;
  const montada = usePrevia(
    () => {
      if (!norma || !lida || !trabalho || !podeSalvar) return null;
      // A original só se liga a uma obra que o trabalho já tem.
      const original = e.deOutra && e.referenciaOriginal ? obrasAoAlcance(biblioteca, trabalho).noTrabalho(e.referenciaOriginal) : undefined;
      const c = citacaoDoTrecho({ obra: lida.obra.id, ...(localizador ? { localizador } : {}), ...(e.deOutra ? { original: texto, ...(original ? { referenciaOriginal: original.id } : {}) } : {}) }, textoNoTrabalho(trecho));
      const referencias = [lida.obra, ...(original ? [original] : [])];
      if (origemDasCitacoes(norma.perfil) === "apud") return previaDaCitacao([], referencias, norma.perfil, c);
      return citacoesDoEstiloNoWorker(documentoDaPrevia([], referencias, c), norma.modelo, norma.csl).then((todas) => todas.at(-1) ?? null);
    },
    JSON.stringify([norma?.nome, lida?.codigo, e.deOutra, texto, e.referenciaOriginal, localizador]),
  );

  return (
    <Janelinha
      nome="De quem é o trecho"
      titulo="De quem é o trecho"
      ancora={ancora}
      largura={328}
      aoRolar="escrever"
      aoFechar={() => aoFechar(mudou ? agora.current : null)}
      pe={
        <div className="citar-acoes">
          <Botao variante="quieto" altura={28} onClick={() => aoFechar(null)}>
            Cancelar
          </Botao>
          <Botao variante="principal" altura={28} disabled={!podeSalvar} onClick={salvar}>
            Salvar
          </Botao>
        </div>
      }
    >
      <div className="citar-janelinha">
        <EscolhaEntrePoucas
          rotulo="De quem é o trecho"
          opcoes={[
            { valor: "desta", rotulo: "Desta obra" },
            { valor: "de-outra", rotulo: "De outra obra" },
          ]}
          valor={e.deOutra ? "de-outra" : "desta"}
          aoMudar={(v) => setE({ ...e, deOutra: v === "de-outra" })}
        />
        {e.deOutra ? (
          <label className="citar-campo">
            <span className="citar-campo__nome">Autor e ano da obra original</span>
            <CampoComLista
              rotulo="Autor e ano da obra original"
              data-foco-inicial=""
              value={e.original}
              autoComplete="off"
              spellCheck={false}
              onChange={(v) => {
                setE({ deOutra: true, original: v });
                setLista(v.trim() !== "");
              }}
              aoConfirmar={() => {
                setLista(false);
                salvar();
              }}
              aberta={lista && achadas.length > 0}
              aoAlternar={setLista}
              lista={(id, campo) =>
                lugarDaLista &&
                createPortal(
                  <Menu
                    papel="lista"
                    id={id}
                    rotulo="Obras da Biblioteca"
                    ancora={campo}
                    emPalco
                    aoFechar={() => setLista(false)}
                    itens={achadas.map(({ codigo, n }) => itemDaObra(codigo, n, () => setE({ deOutra: true, original: comPagina(n), referenciaOriginal: codigo })))}
                  />,
                  lugarDaLista,
                )
              }
            />
          </label>
        ) : null}
        {e.deOutra ? <div ref={setLugarDaLista} className="citar-troca an-original__lista" /> : null}
        {norma && lida ? (
          <div className="arroba-na-norma an-original__norma" aria-live="polite">
            <span className="arroba-na-norma__rotulo">Na norma · {norma.nome}</span>
            {montada ? (
              <span>
                <PedacosDaCitacao pedacos={chamadaComANota(montada)} />
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Janelinha>
  );
}
