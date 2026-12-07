// A janelinha de uma referência da lista (parte 5d-2): aparece embaixo da
// referência, ao clicar nela no bloco "Lista de referências". Ali a pessoa
// escreve a referência à mão (decisão 6), a move de lugar (decisão 15) e volta
// ao que o Apud monta, sem sair do texto. Desde a 5d-3, só a escrita à mão se
// move: a automática segue a ordem do modelo (Lista de referências › ordem). Tudo vale "só nesta lista": fica no
// bloco, e o PDF sai igual (citacoes/lista-a-mao.ts).

import type { Editor as EditorTipTap } from "@tiptap/react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { semAMargem, textoDaReferencia, type ReferenciaPronta } from "../citacoes/lista";
import { textoDaReferenciaAMao } from "../citacoes/a-mao-na-tela";
import { escrevendoAMao, movendoNaLista, noAutomatico, noLugarDoEstilo, type ParaOnde } from "../citacoes/lista-na-tela";
import { gravarNoBloco, listasDoBloco, mudancasDoNo, PedacosDaLista } from "../telas/ListaDeReferenciasNoTexto";
import type { ControleDaReferenciaNaLista, ListasNoTexto } from "./listas-no-texto";
import { ondeFica } from "./posicao";
import { MARGEM_DA_TELA, topoLivre, useSeguirAAncora } from "./seguir";
import { Teclas } from "./Teclas";


interface Props {
  controle: ControleDaReferenciaNaLista;
  listas: ListasNoTexto;
  editor: EditorTipTap | null;
  /** Depois de mudar a lista (o editor volta o foco ao texto). */
  aoFechar?: () => void;
}

export default function JanelinhaDaReferenciaNaLista({ controle, listas, editor, aoFechar }: Props) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  if (!estado.aberta || !editor) return null;
  return <Aberta key={estado.chave} estado={estado} controle={controle} listas={listas} editor={editor} aoFechar={aoFechar} />;
}

function Aberta({ estado, controle, listas, editor, aoFechar }: Props & { estado: ReturnType<ControleDaReferenciaNaLista["ler"]>; editor: EditorTipTap }) {
  // A janelinha se refaz com a lista (mover mexe na ordem; o processador pode responder de novo).
  useSyncExternalStore(listas.ouvir, listas.ler);
  const [texto, setTexto] = useState<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);

  const no = editor.state.doc.nodeAt(estado.pos);
  const dados = no ? listas.daPosicao(estado.pos) : undefined;
  const prontas = no ? listasDoBloco(dados, no.attrs) : null;
  const naPrincipal = prontas?.principal.referencias.find((r) => r.id === estado.referencia);
  const naConsultada = prontas?.consultadas?.referencias.find((r) => r.id === estado.referencia);
  const ref = naPrincipal ?? naConsultada;
  const estilo = (naPrincipal ? dados?.estilo : dados?.consultadas)?.find((r) => r.id === estado.referencia);
  const mudancas = no ? mudancasDoNo(no.attrs) : {};
  const listaDoEstilo = (naPrincipal ? dados?.estilo : dados?.consultadas) ?? [];
  const avisos = ((naPrincipal ? prontas?.principal.avisos : prontas?.consultadas?.avisos) ?? []).filter((a) => a.referencia === estado.referencia);

  // No sistema numérico do Apud (14a), o número da lista não se escreve à mão: o Apud o mantém.
  const semONumero = <T extends ReferenciaPronta>(r: T): ReferenciaPronta => (dados?.ordem?.numerica ? semAMargem(r) : r);

  const fechar = () => {
    controle.fechar();
    aoFechar?.();
  };

  // A referência saiu da lista (a obra foi tirada, por exemplo): a janelinha fecha.
  useEffect(() => {
    if (no && dados && !ref) controle.fechar();
  });

  const gravar = (parcial: Parameters<typeof gravarNoBloco>[2]) => {
    gravarNoBloco(editor, estado.pos, parcial);
    listas.blocoMudou();
  };
  const guardarTexto = () => {
    if (texto === null || !estilo) return;
    const antes = ref ? textoDaReferenciaAMao(semONumero(ref).pedacos) : "";
    if (texto.trim() && texto !== antes) gravar({ aMao: escrevendoAMao(mudancas.aMao, estado.referencia, texto, textoDaReferencia(semONumero(estilo))) });
    setTexto(null);
  };
  const ordem = dados?.ordem;
  const podeIr = (para: ParaOnde) => movendoNaLista(listaDoEstilo, mudancas, estado.referencia, para, ordem) !== undefined;
  const mover = (para: ParaOnde) => {
    const novas = movendoNaLista(listaDoEstilo, mudancas, estado.referencia, para, ordem);
    if (novas !== undefined) gravar({ movidas: novas });
  };

  // Põe a janelinha embaixo da referência, ou em cima se embaixo não couber.
  // A janelinha anda com a referência quando a tela rola; com ela fora da vista, grava o que foi escrito e fecha (como o clique fora).
  const posicao = useSeguirAAncora(
    estado.posicao,
    () => (editor.view.nodeDOM(estado.pos) as Element | null)?.querySelector(`.lr-ref[data-referencia="${CSS.escape(estado.referencia)}"]`) ?? null,
    caixa,
    () => {
      ultimo.current.guardarTexto();
      controle.fechar();
    },
  );

  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || !posicao) return;
    const TOPO_LIVRE = topoLivre();
    el.style.maxHeight = "";
    const r = el.getBoundingClientRect();
    const { x } = ondeFica(posicao, r.width, r.height, window.innerWidth, window.innerHeight);
    const embaixo = window.innerHeight - posicao.y - MARGEM_DA_TELA;
    const emCima = posicao.acima - TOPO_LIVRE;
    let y = posicao.y;
    if (r.height > embaixo) {
      if (r.height <= emCima) y = posicao.acima - r.height;
      else if (embaixo >= emCima) el.style.maxHeight = `${Math.max(embaixo, 160)}px`;
      else {
        y = TOPO_LIVRE;
        el.style.maxHeight = `${Math.max(emCima, 160)}px`;
      }
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }, [posicao, texto, ref?.automatica, avisos.length]);

  // Clicar fora grava o que foi escrito e fecha (como sair de uma célula); Esc descarta.
  const ultimo = useRef({ guardarTexto });
  ultimo.current = { guardarTexto };
  useEffect(() => {
    const aoApertar = (ev: MouseEvent) => {
      if (!caixa.current || caixa.current.contains(ev.target as Node)) return;
      // Clicar noutra referência do bloco troca a janelinha: quem a abre cuida disso.
      ultimo.current.guardarTexto();
      controle.fechar();
    };
    document.addEventListener("mousedown", aoApertar);
    return () => document.removeEventListener("mousedown", aoApertar);
  }, [controle]);

  useEffect(() => {
    if (texto !== null) document.getElementById("lr-texto-a-mao")?.focus();
  }, [texto === null]);

  if (!ref || !estilo) return null;
  const aMao = !!ref.automatica;

  return (
    <div
      ref={caixa}
      className="janelinha-citacao janelinha-da-referencia"
      role="dialog"
      aria-label="Referência da lista"
      style={posicao ? undefined : { visibility: "hidden" }}
      onKeyDown={(ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          if (texto !== null) setTexto(null);
          else fechar();
        } else if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown") && texto === null && aMao) {
          ev.preventDefault();
          mover(ev.key === "ArrowUp" ? "cima" : "baixo");
        }
      }}
    >
      {texto === null ? (
        <>
          <div className="jc-previa">
            <span className="jc-previa-rotulo">{aMao ? "Escrita à mão" : "Na norma"}</span>
            <span className="janela-texto">
              <PedacosDaLista pedacos={ref.pedacos} />
            </span>
            {ref.automatica && (
              <span className="jc-automatica">
                Automático: <PedacosDaLista pedacos={ref.automatica} />
              </span>
            )}
            {avisos.map((a) => (
              <span key={a.tipo} className="aviso-form">
                Atenção: {a.mensagem}
              </span>
            ))}
          </div>
          <div className="jc-acoes lr-acoes">
            <button type="button" className="mini" onClick={() => setTexto(textoDaReferenciaAMao(semONumero(ref).pedacos))}>
              {aMao ? "Mudar o texto…" : "Escrever à mão…"}
            </button>
            {aMao && (
              <button type="button" className="mini" onClick={() => gravar({ aMao: noAutomatico(mudancas.aMao, estado.referencia), movidas: noLugarDoEstilo(mudancas.movidas, estado.referencia) })}>
                Voltar ao automático
              </button>
            )}
          </div>
          {aMao && (
            <div className="jc-acoes lr-acoes" role="group" aria-label="Mover a referência">
              <button type="button" className="mini" onClick={() => mover("cima")} disabled={!podeIr("cima")}>
                Subir
              </button>
              <button type="button" className="mini" onClick={() => mover("baixo")} disabled={!podeIr("baixo")}>
                Descer
              </button>
              <button type="button" className="mini" onClick={() => mover("comeco")} disabled={!podeIr("comeco")}>
                Para o começo
              </button>
              {ref.movida && (
                <button type="button" className="mini" onClick={() => gravar({ movidas: noLugarDoEstilo(mudancas.movidas, estado.referencia) })}>
                  Voltar ao lugar automático
                </button>
              )}
            </div>
          )}
          <Teclas className="rodape-menu" dicas={aMao ? [["Alt ↑ ↓", "mover"], ["Esc", "fechar"]] : [["Esc", "fechar"]]} />
        </>
      ) : (
        <div className="campo-form">
          <label htmlFor="lr-texto-a-mao">Texto da referência</label>
          <textarea
            id="lr-texto-a-mao"
            rows={4}
            value={texto}
            onChange={(ev) => setTexto(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) {
                ev.preventDefault();
                guardarTexto();
              }
            }}
          />
          <span className="dica-form">Itálico: *assim*. Negrito: **assim**. Este texto vale só nesta lista e não acompanha as mudanças da obra.</span>
          <div className="jc-acoes lr-acoes">
            <button type="button" className="mini" onClick={guardarTexto}>
              Guardar
            </button>
            <button type="button" className="mini" onClick={() => setTexto(null)}>
              Cancelar
            </button>
          </div>
          <Teclas className="rodape-menu" dicas={[["Ctrl Enter", "guardar"], ["Esc", "voltar"]]} />
        </div>
      )}
    </div>
  );
}
