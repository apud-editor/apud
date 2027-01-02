// A janelinha de uma referência da lista (parte 5d-2): aparece embaixo da
// referência, ao clicar nela no bloco "Lista de referências". Ali a pessoa
// escreve a referência à mão (decisão 6), a move de lugar (decisão 15) e volta
// ao que o Apud monta, sem sair do texto. Desde a 5d-3, só a escrita à mão se
// move: a automática segue a ordem do modelo (Lista de referências › ordem). Tudo vale "só nesta lista": fica no
// bloco, e o PDF sai igual (citacoes/lista-a-mao.ts).
// Na peça `Janelinha` (R6m-1). Mover e voltar ao automático valem na hora; a escrita à mão é de escrever (R8e, linha 6):
// só "Salvar" e o Enter gravam. O Esc, o ✕ e o clique fora fecham sem gravar; com o texto mudado, fica o rascunho, com o
// aviso "Referência não salva" e "Continuar". "Cancelar" descarta calado.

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
import { Teclas } from "../pecas/Teclas";
import { guardarRascunho, trazerParaAVista, type EditorDoRascunho } from "./rascunho-da-janelinha";
import { NO_DA_LISTA_DE_REFERENCIAS } from "../documento/tiptap";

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
  // A escrita à mão: null fora dela. O "Continuar" do aviso volta com o texto que estava escrito (R8e).
  const [texto, setTexto] = useState<string | null>(estado.rascunho ?? null);
  /** O texto quando a escrita começou: o que muda é o que se compara a ele. */
  const textoDeAntes = useRef<string | null>(null);

  const no = editor.state.doc.nodeAt(estado.pos);
  const dados = no ? listas.daPosicao(estado.pos) : undefined;
  const prontas = no ? listasDoBloco(dados, no.attrs, listas.mudancasDeTodos()) : null;
  const naPrincipal = prontas?.principal.referencias.find((r) => r.id === estado.referencia);
  const naConsultada = prontas?.consultadas?.referencias.find((r) => r.id === estado.referencia);
  const ref = naPrincipal ?? naConsultada;
  const estilo = (naPrincipal ? dados?.estilo : dados?.consultadas)?.find((r) => r.id === estado.referencia);
  const mudancas = no ? mudancasDoNo(no.attrs, listas.mudancasDeTodos()) : {};
  const listaDoEstilo = (naPrincipal ? dados?.estilo : dados?.consultadas) ?? [];
  const avisos = ((naPrincipal ? prontas?.principal.avisos : prontas?.consultadas?.avisos) ?? []).filter((a) => a.referencia === estado.referencia);

  // No sistema numérico do Apud (14a), o número da lista não se escreve à mão: o Apud o mantém.
  const semONumero = <T extends ReferenciaPronta>(r: T): ReferenciaPronta => (dados?.ordem?.numerica ? semAMargem(r) : r);

  // A referência saiu da lista (a obra foi tirada, por exemplo): a janelinha fecha.
  useEffect(() => {
    if (no && dados && !ref) controle.fechar();
  });

  const gravar = (parcial: Parameters<typeof gravarNoBloco>[2]) => {
    gravarNoBloco(editor, estado.pos, parcial, !!listas.pronta?.umaPorBloco);
    listas.blocoMudou();
  };
  const textoDaRef = ref ? textoDaReferenciaAMao(semONumero(ref).pedacos) : "";
  if (textoDeAntes.current === null && texto !== null) textoDeAntes.current = textoDaRef;
  const escrever = () => {
    textoDeAntes.current = textoDaRef;
    setTexto(textoDaRef);
  };
  /** "Salvar" (e o Enter): grava o texto escrito à mão e fecha. */
  const guardarTexto = () => {
    if (texto === null || !estilo) return;
    if (texto.trim() && texto !== textoDaRef) gravar({ aMao: escrevendoAMao(mudancas.aMao, estado.referencia, texto, textoDaReferencia(semONumero(estilo))) });
    controle.fechar();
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

  // O Esc, o ✕ e o clique fora fecham sem gravar: com o texto mudado, o rascunho e o aviso (R8e).
  const fecharSemGravar = () => {
    const escrito = texto;
    controle.fechar();
    if (escrito === null || escrito === textoDeAntes.current) return;
    const referencia = estado.referencia;
    guardarRascunho({
      tipo: "referencia",
      editor: editor as EditorDoRascunho,
      posicoes: [estado.pos],
      ainda: (doc, [p]) => doc.nodeAt(p)?.type.name === NO_DA_LISTA_DE_REFERENCIAS,
      reabrir: ([p]) => {
        trazerParaAVista(editor.view, p, `.lr-ref[data-referencia="${CSS.escape(referencia)}"]`);
        const r = editor.view.coordsAtPos(p);
        controle.abrir(p, referencia, { x: r.left, y: r.bottom + 6, acima: r.top - 6 }, escrito);
      },
    });
  };
  const ultimo = useRef({ fecharSemGravar });
  ultimo.current = { fecharSemGravar };

  useEffect(() => {
    if (texto !== null) document.getElementById("lr-texto-a-mao")?.focus();
  }, [texto === null]);

  if (!ref || !estilo) return null;
  const aMao = !!ref.automatica;

  return (
    <Janelinha
      nome="Referência da lista"
      titulo="Referência da lista"
      aoRolar="escrever" ancora={ancora}
      largura={440}
      devolverFoco={devolverFoco}
      aoFechar={() => ultimo.current.fecharSemGravar()}
    >
      <div
        className="citar-janelinha citar-da-citacao"
        onKeyDown={(ev) => {
          if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown") && texto === null && aMao) {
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
              <Botao variante="quieto" altura={28} onClick={escrever}>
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
            {aMao && <Teclas dicas={[[["Alt", "↑", "↓"], "mover"]]} />}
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
                // A referência é um parágrafo só: o Enter salva (R8e), como nas outras janelinhas de escrever.
                if (ev.key === "Enter" && !ev.shiftKey) {
                  ev.preventDefault();
                  guardarTexto();
                }
              }}
            />
            <p className="jx-dica">Itálico: *assim*. Negrito: **assim**. Este texto vale só nesta lista e não acompanha as mudanças da obra.</p>
            <div className="jx-acoes">
              <span className="jx-acoes__fim">
                <Botao altura={28} onClick={() => controle.fechar()}>
                  Cancelar
                </Botao>
                <Botao variante="principal" altura={28} onClick={guardarTexto}>
                  Salvar
                </Botao>
              </span>
            </div>
            <Teclas dicas={[["Enter", "salva"], ["Esc", "fecha sem salvar"]]} />
          </div>
        )}
      </div>
    </Janelinha>
  );
}
