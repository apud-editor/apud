// A janelinha de uma referência da lista (parte 5d-2): aparece embaixo da
// referência, ao clicar nela no bloco "Lista de referências". Ali a pessoa
// escreve a referência à mão (decisão 6), a move de lugar (decisão 15) e volta
// ao que o Apud monta, sem sair do texto. Desde a 5d-3, só a escrita à mão se
// move: a automática segue a ordem do modelo (Lista de referências › ordem). Tudo vale "só nesta lista": fica no
// bloco, e o PDF sai igual (citacoes/lista-a-mao.ts).
// Na peça `Janelinha` (R6m-1).

import type { Editor as EditorTipTap } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { semAMargem, textoDaReferencia, type ReferenciaPronta } from "../citacoes/lista";
import { textoDaReferenciaAMao } from "../citacoes/a-mao-na-tela";
import { escrevendoAMao, movendoNaLista, noAutomatico, noLugarDoEstilo, type ParaOnde } from "../citacoes/lista-na-tela";
import { Botao } from "../pecas/Botao";
import { Janelinha } from "../pecas/Janelinha";
import { noPonto } from "../pecas/posicao";
import { gravarNoBloco, listasDoBloco, mudancasDoNo, PedacosDaLista } from "../telas/ListaDeReferenciasNoTexto";
import type { ControleDaReferenciaNaLista, ListasNoTexto } from "./listas-no-texto";
import { Teclas } from "./Teclas";

interface Props {
  controle: ControleDaReferenciaNaLista;
  listas: ListasNoTexto;
  editor: EditorTipTap | null;
}

export default function JanelinhaDaReferenciaNaLista({ controle, listas, editor }: Props) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  if (!estado.aberta || !editor) return null;
  return <Aberta key={estado.chave} estado={estado} controle={controle} listas={listas} editor={editor} />;
}

function Aberta({ estado, controle, listas, editor }: Props & { estado: ReturnType<ControleDaReferenciaNaLista["ler"]>; editor: EditorTipTap }) {
  // A janelinha se refaz com a lista (mover mexe na ordem; o processador pode responder de novo).
  useSyncExternalStore(listas.ouvir, listas.ler);
  const [texto, setTexto] = useState<string | null>(null);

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

  // A janelinha abre embaixo da referência (o elemento dela, que anda com a tela); sem ele, no ponto que a tela deu.
  const elemento = (editor.view.nodeDOM(estado.pos) as Element | null)?.querySelector(`.lr-ref[data-referencia="${CSS.escape(estado.referencia)}"]`) ?? null;
  const ancora = useMemo(() => (elemento ? { current: elemento } : noPonto(estado.posicao?.x ?? 200, (estado.posicao?.y ?? 206) - 6)), [elemento, estado.posicao]);
  const devolverFoco = useMemo(() => ({ current: editor.view.dom as HTMLElement }), [editor]);

  // Clicar fora (e o ✕) grava o que foi escrito e fecha, como sair de uma célula; Esc, que volta da escrita, descarta.
  const ultimo = useRef({ guardarTexto });
  ultimo.current = { guardarTexto };

  useEffect(() => {
    if (texto !== null) document.getElementById("lr-texto-a-mao")?.focus();
  }, [texto === null]);

  if (!ref || !estilo) return null;
  const aMao = !!ref.automatica;

  return (
    <Janelinha
      nome="Referência da lista"
      titulo="Referência da lista"
      ancora={ancora}
      largura={440}
      devolverFoco={devolverFoco}
      aoFechar={() => {
        ultimo.current.guardarTexto();
        controle.fechar();
      }}
    >
      <div
        className="citar-janelinha citar-da-citacao"
        onKeyDown={(ev) => {
          if (ev.key === "Escape" && texto !== null) {
            // Esc na escrita volta à referência, sem guardar; a janelinha não fecha.
            ev.preventDefault();
            ev.stopPropagation();
            setTexto(null);
          } else if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown") && texto === null && aMao) {
            ev.preventDefault();
            mover(ev.key === "ArrowUp" ? "cima" : "baixo");
          }
        }}
      >
        {texto === null ? (
          <>
            <div className="citar-referencia citar-da-citacao__previa" aria-live="polite">
              <span className="arroba-na-norma__rotulo">{aMao ? "Escrita à mão" : "Na norma"}</span>
              <span>
                <PedacosDaLista pedacos={ref.pedacos} />
              </span>
              {ref.automatica && (
                <span className="citar-apoio">
                  Automático: <PedacosDaLista pedacos={ref.automatica} />
                </span>
              )}
              {avisos.map((a) => (
                <span key={a.tipo} className="citar-apoio">
                  Atenção: {a.mensagem}
                </span>
              ))}
            </div>
            <div className="jx-mover">
              <Botao variante="quieto" altura={28} onClick={() => setTexto(textoDaReferenciaAMao(semONumero(ref).pedacos))}>
                {aMao ? "Mudar o texto…" : "Escrever à mão…"}
              </Botao>
              {aMao && (
                <Botao variante="quieto" altura={28} onClick={() => gravar({ aMao: noAutomatico(mudancas.aMao, estado.referencia), movidas: noLugarDoEstilo(mudancas.movidas, estado.referencia) })}>
                  Voltar ao automático
                </Botao>
              )}
            </div>
            {aMao && (
              <div className="jx-mover" role="group" aria-label="Mover a referência">
                <Botao variante="quieto" altura={28} onClick={() => mover("cima")} disabled={!podeIr("cima")}>
                  Subir
                </Botao>
                <Botao variante="quieto" altura={28} onClick={() => mover("baixo")} disabled={!podeIr("baixo")}>
                  Descer
                </Botao>
                <Botao variante="quieto" altura={28} onClick={() => mover("comeco")} disabled={!podeIr("comeco")}>
                  Para o começo
                </Botao>
                {ref.movida && (
                  <Botao variante="quieto" altura={28} onClick={() => gravar({ movidas: noLugarDoEstilo(mudancas.movidas, estado.referencia) })}>
                    Voltar ao lugar automático
                  </Botao>
                )}
              </div>
            )}
            <Teclas className="arroba-teclas" dicas={aMao ? [["Alt ↑ ↓", "mover"], ["Esc", "fechar"]] : [["Esc", "fechar"]]} />
          </>
        ) : (
          <div className="jx-corpo">
            <label className="jx-rotulo" htmlFor="lr-texto-a-mao">
              Texto da referência
            </label>
            <textarea
              id="lr-texto-a-mao"
              className="cx-area"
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
            <p className="jx-dica">Itálico: *assim*. Negrito: **assim**. Este texto vale só nesta lista e não acompanha as mudanças da obra.</p>
            <div className="jx-acoes">
              <Botao variante="quieto" altura={28} onClick={() => setTexto(null)}>
                Cancelar
              </Botao>
              <Botao variante="principal" altura={28} onClick={guardarTexto}>
                Guardar
              </Botao>
            </div>
            <Teclas className="arroba-teclas" dicas={[["Ctrl Enter", "guardar"], ["Esc", "voltar"]]} />
          </div>
        )}
      </div>
    </Janelinha>
  );
}
