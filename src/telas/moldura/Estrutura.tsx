// A Estrutura (R6a; reforma-decisoes-ux.md, seção 3.1): a gaveta da esquerda, 256 px, com a lista dos títulos do trabalho.
// O título da seção onde está o cursor fica marcado (fundo `marcado`, letra em `destaque`). É uma parada só do Tab; dentro
// dela andam ↑ e ↓, e Enter leva o cursor ao título. O cabeçalho tem o ✕, que a esconde (o mesmo que Alt+E).

import { useRef, useState, useSyncExternalStore } from "react";
import { Selection } from "@tiptap/pm/state";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import { avisosDosTitulos, estrutura } from "../../documento/estrutura";
import { comportamentoDaRolagem } from "../../tema/movimento";
import type { Bloco } from "../../documento/modelo";
import type { AparenciaDaNorma } from "../../editor/extensoes";
import type { TitulosDoTrabalho } from "../../editor/titulos";
import { numeraSozinho } from "../../modelos/titulos";
import { TextoComFormulas } from "../../editor/DesenhoDaFormula";
import { tituloSemNumeroDoModelo } from "../../modelos/titulos";
import { TITULOS_DO_INDICE } from "../../modelos/elementos";
import { rotuloDaParte } from "../../editor/partes-na-tela";
import { alinhamentoAoIrAoBloco } from "../../editor/ir-ao-titulo-da-estrutura";
import { ATALHO_DA_ESTRUTURA } from "../../editor/estrutura-recolhida";
import { CabecalhoDaGaveta } from "./GavetaDaMoldura";
import { useParadaUnica } from "./paradas";

/** O título da seção onde o cursor está: o último título que vem antes dele (ou ele mesmo). */
export function tituloDoCursor(indices: readonly number[], cursor: number | null): number | null {
  if (cursor === null) return null;
  let achado: number | null = null;
  for (const i of indices) {
    if (i > cursor) break;
    achado = i;
  }
  return achado;
}

interface Props {
  blocos: Bloco[];
  editor: EditorTipTap | null;
  aparencia: AparenciaDaNorma;
  titulos: TitulosDoTrabalho;
  aoEsconder: () => void;
  /** Por cima do texto (na janela estreita, com uma coluna aberta): escolher um título a fecha. */
  aoEscolher?: () => void;
  /** Ir a um bloco sem texto próprio (a lista de referências) não move o cursor: a tela fica sabendo por aqui (a Prévia). */
  aoIrAoBloco?: (indice: number) => void;
}

export default function Estrutura({ blocos, editor, aparencia, titulos: doTrabalho, aoEsconder, aoEscolher, aoIrAoBloco }: Props) {
  useSyncExternalStore(doTrabalho.ouvir, () => doTrabalho.modelo);
  // A Estrutura é uma parada só do Tab, com o ✕ dentro dela; o Tab entra pelo primeiro título (↑ chega ao ✕).
  const raiz = useRef<HTMLElement>(null);
  const teclado = useParadaUnica(raiz, true, 1);
  const titulos = estrutura(blocos);
  const formas = doTrabalho.formasDosBlocos(blocos);
  const avisos = avisosDosTitulos(titulos, formas, (t) => {
    const b = blocos[t.indice];
    return b?.tipo === "titulo" && !!doTrabalho.modelo && numeraSozinho(doTrabalho.modelo, b.nivel, b.excecoes);
  });
  const rotulo = useSyncExternalStore(
    (f) => {
      aparencia.addEventListener("mudou", f);
      return () => aparencia.removeEventListener("mudou", f);
    },
    () => aparencia.rotuloDasReferencias,
  );
  const lugar = useEditorState({ editor, selector: ({ editor: e }) => (e ? { bloco: e.state.selection.$from.index(0), selecao: e.state.selection } : null) }) ?? null;
  // R20a: o que foi clicado e não recebe o cursor fica marcado até o cursor andar.
  const [clicado, setClicado] = useState<{ indice: number; selecao: unknown } | null>(null);
  const atual =
    clicado && clicado.selecao === editor?.state.selection
      ? clicado.indice
      : tituloDoCursor(
          titulos.map((t) => t.indice),
          lugar?.bloco ?? null,
        );

  const irPara = (indice: number) => {
    if (!editor) return;
    // O bloco número "indice" do documento é o filho número "indice" do editor
    // (pela posição no texto: as marcas de página nova também são filhas no desenho).
    const doc = editor.state.doc;
    if (indice >= doc.childCount) return;
    let pos = 0;
    for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
    const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
    // Um bloco mais alto que a folha (a lista de referências) começa no alto, pelo título (M-27).
    const alinhar = alinhamentoAoIrAoBloco(dom?.getBoundingClientRect?.().height ?? 0, editor.view.dom.closest(".folha")?.getBoundingClientRect?.().height ?? Infinity);
    // R14b: o cursor vai para o título sem rolar (o rolar dele, que vai só o mínimo, interrompia o rolar suave no meio do
    // caminho); quem rola é só a linha de baixo.
    const no = doc.child(indice);
    if (no.isAtom) {
      // R20a: a lista de referências e o índice não têm texto onde pôr o cursor (ele caía no bloco de baixo, e a Estrutura
      // marcava o item seguinte). E selecionar o bloco inteiro faria a próxima tecla apagá-lo: o cursor fica onde está.
      setClicado({ indice, selecao: editor.state.selection });
      aoIrAoBloco?.(indice);
    } else {
      let onde = pos + 1;
      // O glossário: o cursor vai para o primeiro termo dele.
      if (no.isTextblock === false) {
        const dentro = Selection.findFrom(doc.resolve(onde), 1, true);
        if (dentro && dentro.from < pos + no.nodeSize) onde = dentro.from;
      }
      setClicado(null);
      editor.chain().focus(undefined, { scrollIntoView: false }).setTextSelection(onde).run();
    }
    dom?.scrollIntoView?.({ behavior: comportamentoDaRolagem(), block: alinhar });
    aoEscolher?.();
  };

  return (
    <nav ref={raiz} className="md-estrutura" aria-label="Estrutura do trabalho" {...teclado}>
      <CabecalhoDaGaveta titulo="Estrutura" aoFechar={aoEsconder} nomeDoFechar={`Esconder a estrutura (${ATALHO_DA_ESTRUTURA.texto})`} />
      <div className="md-estrutura__lista">
        {titulos.length === 0 ? (
          <p className="md-estrutura__vazio">
            {doTrabalho.numera(1)
              ? "Os títulos que você escrever aparecem aqui, já com o número que o modelo põe."
              : "Os títulos que você escrever aparecem aqui. Para numerar, escreva o número antes do título: 1.1 Contexto."}
          </p>
        ) : (
          titulos.map((t) => {
            const modelo = doTrabalho.modelo;
            // Os títulos de dentro de um apêndice ou anexo ficam um degrau abaixo dele, sem número.
            const degrau = Math.min(4, t.nivel - 1 + (t.dentroDeParte ? 1 : 0));
            const parte = t.parte && modelo ? rotuloDaParte(modelo, t.parte.tipo, t.parte.letra, t.parte.quantas, !!t.texto) : null;
            const marcado = t.indice === atual;
            const bloco = blocos[t.indice];
            const texto = t.texto && bloco && "trechos" in bloco ? <TextoComFormulas trechos={bloco.trechos} /> : null;
            return (
              <button
                key={t.indice}
                type="button"
                className="md-estrutura__item"
                data-degrau={degrau}
                data-nivel={t.nivel}
                data-marcado={marcado ? "" : undefined}
                aria-current={marcado ? "location" : undefined}
                onClick={() => irPara(t.indice)}
              >
                {t.referencias ? (
                  rotulo
                ) : t.glossario ? (
                  (modelo && tituloSemNumeroDoModelo(modelo, "depois.glossario", "título")) || "Glossário"
                ) : t.indiceRemissivo ? (
                  (modelo && tituloSemNumeroDoModelo(modelo, "depois.indice", TITULOS_DO_INDICE[t.indiceRemissivo])) || "Índice"
                ) : t.parte ? (
                  <>
                    {parte?.texto ?? (t.parte.tipo === "anexo" ? `Anexo ${t.parte.letra}` : `Apêndice ${t.parte.letra}`)}
                    {t.texto && (parte?.linhaDeBaixo ? <span className="md-estrutura__linha">{texto}</span> : <> {texto}</>)}
                  </>
                ) : (
                  <>
                    {formas.get(t.indice)?.numero && <span className="md-estrutura__numero">{formas.get(t.indice)!.numero} </span>}
                    {texto || <span className="md-estrutura__apoio md-estrutura__apoio--junto">(título vazio)</span>}
                    {avisos.has(t.indice) && (
                      <span className="md-estrutura__apoio md-estrutura__aviso" role="note">
                        {avisos.get(t.indice)}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })
        )}
      </div>
    </nav>
  );
}
