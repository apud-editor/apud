// A janelinha do bloco "Referência da obra" (parte 5f-3b). Duas entradas:
//   - ao inserir o bloco (menu Inserir ou "/"): a busca da obra, a mesma do "@" (as
//     mais citadas primeiro); escolher a obra põe o bloco já com a referência;
//   - ao clicar na referência de um bloco que já está no texto: ver como o Apud a
//     monta, "Também na lista de referências", "Trocar a obra…" e a escrita à mão
//     ("Escrever à mão…" e "Voltar ao automático", como na lista, 5d-2).
// Tudo vale só neste bloco e fica nele (documento/tiptap.ts); o PDF sai igual
// (citacoes/lista-a-mao.ts, referenciaDoBloco). Esc fecha e volta ao texto.

import type { Editor as EditorTipTap } from "@tiptap/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Referencia } from "../documento/modelo";
import { textoDaReferencia } from "../citacoes/lista";
import { aReferenciaAMao, textoDaReferenciaAMao } from "../citacoes/a-mao-na-tela";
import { referenciaDoBloco } from "../citacoes/lista-a-mao";
import { obrasDoArroba } from "../citacoes/rapida";
import { resumoDaReferencia, vezesDasObras } from "../referencias/lista";
import { NO_DA_REFERENCIA_DA_OBRA } from "../documento/tiptap";
import { blocoDoNo, gravarNoBlocoDaObra } from "../telas/ReferenciaDaObraNoTexto";
import { PedacosDaLista } from "../telas/ListaDeReferenciasNoTexto";
import { citacoesDoEditor } from "./arroba";
import type { ControleDaObraNoBloco, ListasNoTexto } from "./listas-no-texto";
import { ondeFica } from "./posicao";
import { MARGEM_DA_TELA, topoLivre, useSeguirAAncora } from "./seguir";
import { Teclas } from "./Teclas";

/** Quantas obras a janelinha mostra de uma vez; as outras aparecem ao digitar mais. */
export const MAXIMO_DE_OBRAS_NO_BLOCO = 6;

interface Props {
  controle: ControleDaObraNoBloco;
  listas: ListasNoTexto;
  editor: EditorTipTap | null;
  /** As obras cadastradas, lidas na hora de abrir. */
  lerReferencias?: () => Referencia[];
  /** Depois de mexer no bloco (o Editor volta o foco ao texto e refaz a conta). */
  aoFechar?: () => void;
}

export default function JanelinhaDaObraNoBloco({ controle, listas, editor, lerReferencias, aoFechar }: Props) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  if (!estado.aberta || !editor) return null;
  return <Aberta key={estado.chave} estado={estado} controle={controle} listas={listas} editor={editor} lerReferencias={lerReferencias} aoFechar={aoFechar} />;
}

function Aberta({ estado, controle, listas, editor, lerReferencias, aoFechar }: Props & { estado: ReturnType<ControleDaObraNoBloco["ler"]>; editor: EditorTipTap }) {
  // A janelinha se refaz com a lista (o processador pode responder de novo).
  useSyncExternalStore(listas.ouvir, listas.ler);
  const [etapa, setEtapa] = useState<"ver" | "escrever" | "trocar">(estado.modo === "inserir" ? "trocar" : "ver");
  const [texto, setTexto] = useState("");
  const [busca, setBusca] = useState("");
  const caixa = useRef<HTMLDivElement>(null);

  const no = estado.modo === "bloco" ? editor.state.doc.nodeAt(estado.pos) : null;
  const bloco = no ? blocoDoNo(no.attrs) : null;
  const pronta = bloco ? listas.pronta?.daObra[bloco.obra] : undefined;
  const { referencia, avisos } = bloco ? referenciaDoBloco(pronta, bloco, listas.pronta?.ordem) : { referencia: undefined, avisos: [] };
  const aMao = !!bloco?.aMao;

  // As obras e a contagem das citações são lidas ao abrir (a janelinha começa do zero toda vez).
  const referencias = useMemo(() => lerReferencias?.() ?? [], [lerReferencias]);
  const vistas = useMemo(
    () => (etapa === "trocar" ? obrasDoArroba(referencias, busca, vezesDasObras(citacoesDoEditor(editor.state.doc))).slice(0, MAXIMO_DE_OBRAS_NO_BLOCO) : []),
    [etapa, referencias, busca, editor],
  );

  const fechar = () => {
    controle.fechar();
    aoFechar?.();
  };

  // O bloco saiu do texto (apagado, por exemplo): a janelinha fecha.
  useEffect(() => {
    if (estado.modo === "bloco" && !no) controle.fechar();
  });

  const gravar = (parcial: Parameters<typeof gravarNoBlocoDaObra>[2]) => {
    gravarNoBlocoDaObra(editor, estado.pos, parcial);
    listas.blocoMudou();
    listas.agendar(0);
  };

  const escolher = (obra: Referencia) => {
    if (estado.modo === "inserir") {
      // O bloco entra onde o cursor estava (no lugar de uma linha vazia, como a lista de referências).
      editor.chain().focus().insertContentAt(estado.pos, { type: NO_DA_REFERENCIA_DA_OBRA, attrs: { obra: obra.id } }).run();
      listas.agendar(0);
      fechar();
      return;
    }
    // Trocar a obra: o texto escrito à mão era da outra obra, e sai.
    gravar({ obra: obra.id, aMao: null });
    setBusca("");
    setEtapa("ver");
  };

  const guardarTexto = () => {
    if (!texto.trim() || !bloco) return;
    const montada = pronta ? textoDaReferencia(pronta) : (bloco.aMao?.automatica ?? "");
    if (texto !== (referencia ? textoDaReferenciaAMao(referencia.pedacos) : "")) gravar({ aMao: aReferenciaAMao(texto, montada) });
    setEtapa("ver");
  };

  // Põe a janelinha embaixo da referência, ou em cima se embaixo não couber; anda com ela quando a tela rola.
  const posicao = useSeguirAAncora(
    estado.posicao,
    estado.modo === "bloco" ? () => (editor.view.nodeDOM(estado.pos) as Element | null)?.querySelector("[data-obra-ref]") ?? null : undefined,
    caixa,
    () => controle.fechar(),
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
  }, [posicao, etapa, vistas.length, avisos.length, aMao]);

  // Clicar fora fecha (o que foi escrito e não guardado se descarta, como o Esc).
  useEffect(() => {
    const aoApertar = (ev: MouseEvent) => {
      if (!caixa.current || caixa.current.contains(ev.target as Node)) return;
      controle.fechar();
    };
    document.addEventListener("mousedown", aoApertar);
    return () => document.removeEventListener("mousedown", aoApertar);
  }, [controle]);

  useEffect(() => {
    if (etapa === "escrever") document.getElementById("ro-texto-a-mao")?.focus();
  }, [etapa]);

  return (
    <div
      ref={caixa}
      className="janelinha-citacao janelinha-da-referencia"
      role="dialog"
      aria-label="Referência da obra"
      style={posicao ? undefined : { visibility: "hidden" }}
      onKeyDown={(ev) => {
        if (ev.key !== "Escape") return;
        ev.preventDefault();
        ev.stopPropagation();
        if (etapa === "escrever" || (etapa === "trocar" && estado.modo === "bloco")) setEtapa("ver");
        else fechar();
      }}
    >
      {etapa === "trocar" ? (
        referencias.length === 0 ? (
          <p className="largura-dica">Nenhuma obra cadastrada ainda. Cadastre na gaveta de referências, e ela aparece aqui.</p>
        ) : (
          <>
            <label className="oculto" htmlFor="ro-busca">
              Buscar a obra por autor ou título
            </label>
            <input
              id="ro-busca"
              type="search"
              className="campo"
              value={busca}
              placeholder="Buscar por autor ou título"
              autoFocus
              onChange={(ev) => setBusca(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" && vistas[0]) {
                  ev.preventDefault();
                  escolher(vistas[0]);
                }
              }}
            />
            {vistas.length === 0 ? (
              <p className="largura-dica">Nenhuma obra com essa busca.</p>
            ) : (
              <ul className="fonte-da-obra-lista">
                {vistas.map((r) => {
                  const resumo = resumoDaReferencia(r);
                  return (
                    <li key={r.id}>
                      <button type="button" className="fonte-da-obra-escolha" onClick={() => escolher(r)}>
                        <b>{resumo.autores}</b> ({resumo.ano})
                        <span className="dica-form">{resumo.titulo}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <Teclas className="rodape-menu" dicas={[["Enter", "escolher"], ["Esc", estado.modo === "inserir" ? "fechar" : "voltar"]]} />
          </>
        )
      ) : etapa === "escrever" ? (
        <div className="campo-form">
          <label htmlFor="ro-texto-a-mao">Texto da referência</label>
          <textarea
            id="ro-texto-a-mao"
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
          <span className="dica-form">Itálico: *assim*. Negrito: **assim**. Este texto vale só neste bloco e não acompanha as mudanças da obra.</span>
          <div className="jc-acoes lr-acoes">
            <button type="button" className="mini" onClick={guardarTexto}>
              Guardar
            </button>
            <button type="button" className="mini" onClick={() => setEtapa("ver")}>
              Cancelar
            </button>
          </div>
          <Teclas className="rodape-menu" dicas={[["Ctrl Enter", "guardar"], ["Esc", "voltar"]]} />
        </div>
      ) : (
        <>
          <div className="jc-previa">
            <span className="jc-previa-rotulo">{aMao ? "Escrita à mão" : "Na norma"}</span>
            <span className="janela-texto">{referencia ? <PedacosDaLista pedacos={referencia.pedacos} /> : "A obra foi apagada."}</span>
            {referencia?.automatica && (
              <span className="jc-automatica">
                Automático: <PedacosDaLista pedacos={referencia.automatica} />
              </span>
            )}
            {avisos.map((a) => (
              <span key={a.tipo} className="aviso-form">
                Atenção: {a.mensagem}
              </span>
            ))}
          </div>
          <label className="marcar-simples" title="Por padrão, a obra aparece só neste bloco. Marcada, ela entra também na lista de referências do fim.">
            <input type="checkbox" checked={!!bloco?.naLista} onChange={(ev) => gravar({ naLista: ev.target.checked })} />
            Também na lista de referências
          </label>
          <div className="jc-acoes lr-acoes">
            <button type="button" className="mini" onClick={() => setEtapa("trocar")}>
              Trocar a obra…
            </button>
            {referencia && (
              <button
                type="button"
                className="mini"
                onClick={() => {
                  setTexto(textoDaReferenciaAMao(referencia.pedacos));
                  setEtapa("escrever");
                }}
              >
                {aMao ? "Mudar o texto…" : "Escrever à mão…"}
              </button>
            )}
            {aMao && (
              <button type="button" className="mini" onClick={() => gravar({ aMao: null })}>
                Voltar ao automático
              </button>
            )}
          </div>
          <Teclas className="rodape-menu" dicas={[["Esc", "fechar"]]} />
        </>
      )}
    </div>
  );
}
