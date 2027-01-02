import { createContext, useContext, useEffect, useRef } from "react";
import type { Editor } from "@tiptap/core";
import { ehAtalhoDoIdioma } from "../telas/atalhos";
import { useMarcaDoIdioma } from "./MarcaDoIdioma";
import { idiomaDoTexto } from "./idioma-do-texto";
import { centralizarOCursor } from "./modo-foco";
import { lerTextoNaTela } from "../tema/texto-na-tela";
import { EditorContent, useEditor } from "@tiptap/react";
import { KitDoApud } from "./kit";
import Placeholder from "@tiptap/extension-placeholder";
import { ehTexto, type TrechoDeTexto, type TrechoDoResumo } from "../documento/modelo";
import { campoParaParagrafos, paragrafosParaCampo } from "./campo";
import { pedirParaAvancar } from "../telas/campos-em-ordem";
import { formulaNoEditor } from "./equacoes-no-texto";
import { PELOS_ATALHOS } from "./atalhos-no-texto";
import { TeclasDaEquacao } from "./teclas-da-equacao";
import { IdiomaDoTrechoNoEditor } from "./idioma-do-trecho";
import { MarcaDeCodigo } from "./marca-de-codigo";
import { MARCAS_DA_ALTURA } from "./marcas-da-altura";
import { colarDoCampo } from "./colar-no-campo";
import type { Conferencia } from "../trazer/texto/tradutor";

/** Quem mostra o aviso do que não veio ao colar num texto da Abertura (16f-2): o editor do trabalho, em volta da Abertura. */
export const AvisoDoColarNoCampo = createContext<((c: Conferencia) => void) | null>(null);

/** O texto do campo: só texto ou, no do resumo (`comFormulas`, R27a-1), também as fórmulas na frase. */
type TextoDoCampo =
  | {
      comFormulas?: false;
      /** O texto de quando o campo abre. Depois, o campo é da pessoa: mudar esta propriedade não troca o que está escrito. */
      inicial: TrechoDeTexto[][];
      aoMudar: (paragrafos: TrechoDeTexto[][]) => void;
    }
  | { comFormulas: true; inicial: TrechoDoResumo[][]; aoMudar: (paragrafos: TrechoDoResumo[][]) => void };

type Props = TextoDoCampo & {
  id: string;
  /** O nome do campo, para quem usa leitor de tela. */
  rotulo: string;
  /** Um parágrafo só (uma célula da errata). Enter não cria outro. */
  unico?: boolean;
  /** O texto cinza do campo vazio. */
  convite?: string;
  /** O cursor entra no campo assim que ele aparece (uma célula nova, ou a que a pessoa acabou de tocar). */
  autoFocar?: boolean | number;
  /**
   * Enter num campo de parágrafo único (`unico`): em vez de seguir para o próximo campo, avisa quem
   * chamou (a tabela da errata passa para a célula de baixo). Shift+Enter não chama.
   */
  aoEnter?: () => void;
  /** O idioma do que se escreve aqui, quando não é o do trabalho (o resumo estrangeiro): vale para a hifenização e o corretor. */
  idioma?: string;
};

/**
 * Só texto com negrito, itálico, sublinhado, sobrescrito, subscrito, código e o trecho em outro idioma: nada de títulos, listas ou citações. O
 * colar (16f-2) traz só isso, pela porta de entrada; `aoColar` mostra o que não veio.
 */
export const extensoesDoCampo = (convite: string, colar: { unico?: boolean; comFormulas?: boolean; aoColar?: () => ((c: Conferencia) => void) | null } = {}) => [
  KitDoApud.configure({
    blockquote: false,
    bulletList: false,
    code: false,
    codeBlock: false,
    hardBreak: false,
    heading: false,
    horizontalRule: false,
    link: false,
    listItem: false,
    listKeymap: false,
    orderedList: false,
    strike: false,
  }),
  ...MARCAS_DA_ALTURA,
  MarcaDeCodigo,
  // 3n-3b: o trecho em outro idioma (a epígrafe em inglês, por exemplo).
  IdiomaDoTrechoNoEditor,
  // R27a-1: a fórmula na frase, só onde o texto a aceita (o resumo). Nos outros, a colada entra como o código dela.
  ...(colar.comFormulas ? [formulaNoEditor({ soNaFrase: true }), TeclasDaEquacao] : []),
  Placeholder.configure({ placeholder: convite }),
  colarDoCampo({ jeito: colar.unico ? "unico" : colar.comFormulas ? "resumo" : "paragrafos", aoColar: colar.aoColar }),
];

/**
 * Um texto da Abertura (dedicatória, epígrafe, agradecimentos, resumo), direto
 * no fluxo do texto, sem moldura de formulário (etapa 3, parte 3a). Negrito,
 * itálico, sublinhado, sobrescrito e subscrito pelos atalhos (Ctrl+N ou Ctrl+B, Ctrl+I,
 * Ctrl+U, Ctrl+. e Ctrl+Shift+.); o idioma do trecho, por Alt+L (3n-4d).
 */
export default function CampoDeParagrafos({ id, rotulo, inicial, aoMudar, unico, comFormulas, convite = "", autoFocar, aoEnter, idioma: idiomaDoCampo }: Props) {
  // O Enter chama sempre a função mais nova (a tabela muda de linha quando alguém é tirado).
  const enter = useRef(aoEnter);
  enter.current = aoEnter;
  // O idioma de um trecho (3n-4d): Alt+L dentro do campo abre a janelinha dos seis idiomas.
  const editorDoCampo = useRef<Editor | null>(null);
  const idioma = useMarcaDoIdioma(() => editorDoCampo.current);
  const abrirIdioma = useRef(idioma.abrir);
  abrirIdioma.current = idioma.abrir;
  const avisoDoColar = useRef<((c: Conferencia) => void) | null>(null);
  avisoDoColar.current = useContext(AvisoDoColarNoCampo);
  const lang = useRef(idiomaDoCampo);
  lang.current = idiomaDoCampo;
  const campo = useEditor({
    extensions: extensoesDoCampo(convite, { unico, comFormulas, aoColar: () => avisoDoColar.current }),
    immediatelyRender: false,
    content: paragrafosParaCampo(inicial),
    autofocus: typeof autoFocar === "number" ? autoFocar : autoFocar ? "end" : false,
    editorProps: {
      // "Linha do cursor no meio da tela" (R20c): a mesma rolagem do texto.
      handleScrollToSelection: (view) => {
        if (!lerTextoNaTela().linhaNoMeio || !view.dom.closest(".na-tela")) return false;
        centralizarOCursor(view);
        return true;
      },
      attributes: () => ({ id, class: "campo-da-abertura", "aria-label": rotulo, lang: lang.current ?? idiomaDoTexto() }),
      handleKeyDown: (v, ev) => {
        if (ehAtalhoDoIdioma(ev)) {
          ev.preventDefault();
          abrirIdioma.current();
          return true;
        }
        if (unico && ev.key === "Enter") {
          ev.preventDefault();
          // Num campo de um parágrafo só, o Enter vai ao campo seguinte (R27o-6).
          if (ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey) return true;
          if (enter.current) enter.current();
          else pedirParaAvancar(v.dom);
          return true;
        }
        // O Esc leva aos botões com o Tab; o de fábrica selecionava o parágrafo, e a letra seguinte o apagava.
        return ev.key === "Escape";
      },
    },
    onUpdate: ({ editor, transaction }) => {
      if (transaction.getMeta(PELOS_ATALHOS)) return;
      const escrito = campoParaParagrafos(editor.getJSON(), unico);
      if (comFormulas) aoMudar(escrito);
      else aoMudar(escrito.map((p) => p.filter(ehTexto)));
    },
  });

  editorDoCampo.current = campo;
  // Trocado o idioma do resumo, o campo aberto o segue (uma transação vazia refaz os atributos, sem mudar o texto).
  useEffect(() => {
    if (campo && !campo.isDestroyed) campo.view.dispatch(campo.state.tr);
  }, [campo, idiomaDoCampo]);

  return (
    <>
      <EditorContent editor={campo} className="area-da-abertura" />
      {idioma.janelinha}
    </>
  );
}
