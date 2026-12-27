// Um campo do pop-up "Anotar lendo" (R15e): o trecho ou o comentário, com as marcas de uma página de anotações (negrito, itálico,
// sublinhado, riscado e marca-texto) e a mesma barra em cima do que se seleciona. É um bloco só: o Enter quebra a linha.

import { Editor, extensions, Extension, Node } from "@tiptap/core";
import { UndoRedo } from "@tiptap/extensions";
import { EditorState, Selection } from "@tiptap/pm/state";
import { useImperativeHandle, useLayoutEffect, useRef, useState, type Ref, type RefObject } from "react";
import { BarraDeSelecao } from "../tela/BarraDeSelecao";
import { nosDoTexto, textoDoNo } from "../editor/conversao";
import { EXTENSOES_DO_TEXTO } from "../editor/esquema";
import { remendar } from "../editor/remendar";
import type { TextoDaAnotacao } from "../modelo";

const DE_UMA_LINHA = new Set(["text", "quebra", "linha", "negrito", "italico", "sublinhado", "riscado", "marcaTexto"]);

const teclas = Extension.create({
  name: "teclasDoCampo",
  addKeyboardShortcuts() {
    const quebrar = () => {
      const { tr, schema } = this.editor.state;
      this.editor.view.dispatch(tr.replaceSelectionWith(schema.nodes.quebra.create(), true).scrollIntoView());
      return true;
    };
    const marca = (nome: string) => () => this.editor.commands.toggleMark(nome);
    return { Enter: quebrar, "Shift-Enter": quebrar, "Mod-b": marca("negrito"), "Mod-n": marca("negrito"), "Mod-i": marca("italico"), "Mod-u": marca("sublinhado") };
  },
});

const EXTENSOES = [Node.create({ name: "doc", topNode: true, content: "linha" }), ...EXTENSOES_DO_TEXTO.filter((e) => DE_UMA_LINHA.has(e.name)), UndoRedo, extensions.Keymap.extend({ addProseMirrorPlugins: () => [] }), teclas];

const docDo = (editor: Editor, texto: TextoDaAnotacao) => editor.schema.topNodeType.create(null, editor.schema.nodes.linha.create(null, nosDoTexto(editor.schema, texto)));

export interface CampoEmMaos {
  focar(): void;
}

interface Props {
  ref?: Ref<CampoEmMaos>;
  rotulo: string;
  dica: string;
  valor: TextoDaAnotacao;
  aoMudar: (texto: TextoDaAnotacao) => void;
  /** Colaram com o campo vazio: devolver `true` diz que já se cuidou. O texto vem remendado. */
  aoColarNoVazio?: (texto: string) => boolean;
  /** De que página é o texto: em outra (outra obra), o Ctrl+Z começa do zero (R17e). */
  de?: string;
  classe: string;
  /** Quem envolve o cartão, para a barra de seleção. */
  folha: RefObject<HTMLElement | null>;
  teto: () => number;
}

/** O texto colado: o que veio de um PDF é remendado; o que já estava no programa, não. */
export const colado = (texto: string, html: string) => (html.includes("data-pm-slice") || html.includes("data-anotacoes") ? texto.replace(/\r\n?/g, "\n") : remendar(texto)).trim();

export function CampoRico({ ref, rotulo, dica, valor, aoMudar, aoColarNoVazio, de, classe, folha, teto }: Props) {
  const lugar = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const agora = useRef({ aoMudar, aoColarNoVazio, valor });
  /** O último texto que saiu daqui: o que chega diferente veio de fora. */
  const saiu = useRef(valor);
  agora.current = { aoMudar, aoColarNoVazio, valor };
  const vivo = useRef<Editor | null>(null);

  useLayoutEffect(() => {
    const e = new Editor({
      element: lugar.current!,
      extensions: EXTENSOES,
      enableCoreExtensions: { keymap: false },
      enablePasteRules: false,
      enableInputRules: false,
      content: null,
      onBeforeCreate: ({ editor: novo }) => {
        novo.options.content = docDo(novo, agora.current.valor).toJSON();
      },
      editorProps: {
        attributes: { class: "al-campo__texto", role: "textbox", "aria-multiline": "true", "aria-label": rotulo },
        handlePaste: (view, ev) => {
          const texto = colado(ev.clipboardData?.getData("text/plain") ?? "", ev.clipboardData?.getData("text/html") ?? "");
          if (!texto) return true;
          if (view.state.doc.textContent === "" && agora.current.aoColarNoVazio?.(texto)) return true;
          const { tr, schema } = view.state;
          tr.deleteSelection();
          const nos = nosDoTexto(schema, [{ texto }]);
          const de = tr.selection.from;
          tr.insert(de, nos);
          view.dispatch(tr.scrollIntoView());
          return true;
        },
        // Um arquivo ou um texto arrastado de outro programa não entra: colar é o caminho.
        handleDrop: (_v, _e, _s, daqui) => !daqui,
      },
      onUpdate: ({ editor: e2 }) => {
        saiu.current = textoDoNo(e2.state.doc.firstChild!);
        agora.current.aoMudar(saiu.current);
      },
    });
    e.commands.setTextSelection(e.state.doc.content.size);
    vivo.current = e;
    setEditor(e);
    return () => {
      vivo.current = null;
      e.destroy();
    };
    // o editor é um só enquanto o campo existe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // O que chegou de fora (o que se colou pelo botão, "Desfazer", outra obra) entra no lugar.
  const era = useRef(de);
  useLayoutEffect(() => {
    const e = vivo.current;
    const outra = era.current !== de;
    era.current = de;
    // Quem troca de obra levando o que está escrito continua no mesmo texto, com o Ctrl+Z dele.
    if (e && outra && !(valor.some((t) => t.texto) && JSON.stringify(valor) === JSON.stringify(textoDoNo(e.state.doc.firstChild!)))) {
      saiu.current = valor;
      const doc = docDo(e, valor);
      e.view.updateState(EditorState.create({ doc, selection: Selection.atEnd(doc), plugins: e.state.plugins }));
      return;
    }
    if (!e || valor === saiu.current || JSON.stringify(valor) === JSON.stringify(textoDoNo(e.state.doc.firstChild!))) return;
    saiu.current = valor;
    e.view.dispatch(e.state.tr.replaceWith(0, e.state.doc.content.size, docDo(e, valor).content).setMeta("preventUpdate", true));
  }, [valor, de]);

  useImperativeHandle(ref, () => ({ focar: () => vivo.current?.view.focus() }), []);

  const vazio = !valor.some((t) => t.texto);
  return (
    <div className={`al-campo ${classe}`} data-vazio={vazio ? "" : undefined} data-dica-do-campo={dica}>
      <div ref={lugar} className="al-campo__lugar" />
      {editor ? <BarraDeSelecao editor={editor} folha={folha} teto={teto} /> : null}
    </div>
  );
}
