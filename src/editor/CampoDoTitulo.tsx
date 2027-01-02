// O campo de um título (R27e-3): parece um campo de uma linha, e aceita fórmula (Alt+=), itálico, sobrescrito e subscrito. É o mesmo
// editorzinho dos textos da Abertura, com um parágrafo só e sem o que um título não leva: negrito, sublinhado, código, nota, citação.
//
// O valor é de quem usa, como num campo comum: mudou de fora (o Ctrl+Z no texto do artigo, outra tela aberta), o campo mostra o novo.

import { useEffect, useRef } from "react";
import { Extension, Node } from "@tiptap/core";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import type { EditorView } from "@tiptap/pm/view";
import { ehFormula, type Marca, type Trecho, type TrechoDoTitulo } from "../documento/modelo";
import { comoNoTexto, comoTitulo, MARCAS_DO_TITULO } from "../documento/titulo-com-forma";
import { codigoInteiro } from "../equacoes/ler";
import { PELOS_ATALHOS } from "./atalhos-no-texto";
import { campoParaParagrafos, paragrafosParaCampo } from "./campo";
import { colarDoCampo } from "./colar-no-campo";
import { pedirParaAvancar } from "../telas/campos-em-ordem";
import { equacaoAberta } from "./equacao-aberta";
import { formulaNoEditor } from "./equacoes-no-texto";
import { idiomaDoTexto } from "./idioma-do-texto";
import { KitDoApud } from "./kit";
import { MARCAS_DA_ALTURA } from "./marcas-da-altura";
import { TeclasDaEquacao } from "./teclas-da-equacao";

export interface PropsDoCampoDoTitulo {
  id: string;
  /** O nome do campo, para quem usa leitor de tela. */
  rotulo: string;
  trechos: readonly TrechoDoTitulo[];
  aoMudar: (trechos: TrechoDoTitulo[]) => void;
  /** As marcas que este título aceita (o de uma obra não tem itálico). */
  marcas?: readonly Marca[];
  /** O texto cinza do campo vazio. */
  convite?: string;
  /** O cursor entra no campo ao abrir: no fim, ou nesta posição. */
  autoFocar?: boolean | number;
  /** O idioma do título, quando não é o do trabalho. Vazio: nenhum que o corretor conheça. */
  idioma?: string;
  /** Uma tecla no campo, fora de uma fórmula aberta. Verdadeiro: já foi tratada. */
  aoTeclar?: (ev: KeyboardEvent) => boolean;
  /** O foco foi para fora do campo e do que ele abriu (a linha de ferramentas da fórmula). */
  aoSair?: () => void;
  invalido?: boolean;
  descritoPor?: string;
  /** Com a caixa de um campo de formulário. Sem ela, quem dá a caixa é o lugar (a folha, a linha do resumo). */
  comCaixa?: boolean;
}

/** Só um título: o que se cola, ou vem de fora, sem o que ele não aceita. */
const comoTrechos = (trechos: readonly Trecho[], marcas: readonly Marca[]): TrechoDoTitulo[] => {
  const { texto, forma } = comoTitulo(trechos, marcas);
  return forma ?? (texto ? [{ texto }] : []);
};

/** Dois títulos iguais para quem lê: o atalho e o que ele vale são a mesma fórmula. */
const chave = (trechos: readonly TrechoDoTitulo[], marcas: readonly Marca[]): string => JSON.stringify(comoTrechos(trechos, marcas).map((t) => (ehFormula(t) ? [codigoInteiro(t)] : t)));

const noCampo = (trechos: readonly TrechoDoTitulo[]) => paragrafosParaCampo([comoNoTexto(trechos)]);

export const extensoesDoTitulo = (convite: string, marcas: readonly Marca[] = MARCAS_DO_TITULO) => [
  Node.create({ name: "doc", topNode: true, content: "paragraph" }),
  KitDoApud.configure({
    blockquote: false,
    bold: false,
    bulletList: false,
    code: false,
    codeBlock: false,
    document: false,
    hardBreak: false,
    heading: false,
    horizontalRule: false,
    ...(marcas.includes("italico") ? {} : { italic: false }),
    link: false,
    listItem: false,
    listKeymap: false,
    orderedList: false,
    strike: false,
    trailingNode: false,
    underline: false,
  }),
  ...MARCAS_DA_ALTURA,
  formulaNoEditor({ soNaFrase: true }),
  TeclasDaEquacao,
  Placeholder.configure({ placeholder: convite }),
  colarDoCampo({ jeito: "unico", limpar: (trechos) => comoNoTexto(comoTrechos(trechos, marcas)) }),
  // O que o navegador põe por conta dele (Ctrl+U) não vale aqui, e o Ctrl+N não abre outra coisa.
  Extension.create({ name: "soTitulo", addKeyboardShortcuts: () => ({ "Mod-b": () => true, "Mod-n": () => true, "Mod-u": () => true }) }),
];

export default function CampoDoTitulo({ id, rotulo, trechos, aoMudar, marcas = MARCAS_DO_TITULO, convite = "", autoFocar, idioma, aoTeclar, aoSair, invalido, descritoPor, comCaixa }: PropsDoCampoDoTitulo) {
  // As funções mais novas de quem usa: o editor é criado uma vez.
  const agora = useRef({ aoMudar, aoTeclar, aoSair });
  agora.current = { aoMudar, aoTeclar, aoSair };
  const atributos = useRef({});
  atributos.current = {
    id,
    class: "campo-do-titulo",
    role: "textbox",
    "aria-label": rotulo,
    lang: idioma ?? idiomaDoTexto(),
    ...(invalido ? { "aria-invalid": "true" } : {}),
    ...(descritoPor ? { "aria-describedby": descritoPor } : {}),
  };
  const lidos = (json: Parameters<typeof campoParaParagrafos>[0]) => comoTrechos(campoParaParagrafos(json, true)[0] ?? [], marcas);
  // O que o campo já mandou e ainda não voltou, e o último título que chegou: o eco de uma letra, que chega depois da seguinte, não é
  // uma mudança de fora, e não pode refazer o campo com o cursor no fim.
  const escritos = useRef<string[]>([]);
  const chegou = useRef<string>(undefined);
  const campo = useEditor({
    extensions: extensoesDoTitulo(convite, marcas),
    immediatelyRender: false,
    content: noCampo(trechos),
    autofocus: typeof autoFocar === "number" ? autoFocar : autoFocar ? "end" : false,
    editorProps: {
      attributes: () => atributos.current,
      handleKeyDown: (v, ev) => {
        if (agora.current.aoTeclar?.(ev)) return true;
        if (ev.key !== "Enter") return false;
        ev.preventDefault();
        if (!ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) pedirParaAvancar(v.dom);
        return true;
      },
    },
    onUpdate: ({ editor, transaction }) => {
      if (transaction.getMeta(PELOS_ATALHOS)) return;
      const escrito = lidos(editor.getJSON());
      escritos.current.push(chave(escrito, marcas));
      agora.current.aoMudar(escrito);
    },
  });

  const deFora = chave(trechos, marcas);
  useEffect(() => {
    if (!campo || campo.isDestroyed) return;
    const eco = escritos.current.lastIndexOf(deFora);
    const deAntes = chegou.current === deFora;
    chegou.current = deFora;
    if (eco >= 0) escritos.current.splice(0, eco + 1);
    if (escritos.current.length && (eco >= 0 || deAntes)) return;
    escritos.current = [];
    if (chave(lidos(campo.getJSON()), marcas) === deFora) return;
    campo.commands.setContent(noCampo(trechos), { emitUpdate: false });
    // `trechos` e `marcas` são novos a cada desenho: quem diz se o título mudou é a chave.
  });

  // Mudou um atributo (o idioma do resumo, o erro): uma transação vazia os refaz, sem mudar o texto.
  useEffect(() => {
    if (campo && !campo.isDestroyed) campo.view.dispatch(campo.state.tr);
  }, [campo, idioma, invalido, descritoPor]);

  // O nome do campo na tela é um `label`: o clique nele traz o cursor, como num campo comum.
  useEffect(() => {
    if (!campo) return;
    const nome = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    const focar = (ev: Event) => {
      ev.preventDefault();
      campo.commands.focus("end");
    };
    nome?.addEventListener("click", focar);
    return () => nome?.removeEventListener("click", focar);
  }, [campo, id]);

  useSaida(campo?.view, agora);

  const caixa = { className: "area-do-titulo", "data-caixa": comCaixa ? "" : undefined };
  if (campo) return <EditorContent editor={campo} {...caixa} />;
  // No primeiro desenho o editorzinho ainda não existe: o título já aparece, e a caixa já tem o tamanho dela.
  return (
    <div {...caixa}>
      <div className="campo-do-titulo">
        <p>{comoTitulo(trechos, marcas).texto || "\u00a0"}</p>
      </div>
    </div>
  );
}

/** Avisa quando o foco sai do campo. Com uma fórmula aberta, ele está nela ou na linha de ferramentas, que fica fora da caixa. */
function useSaida(view: EditorView | undefined, agora: { current: { aoSair?: () => void } }) {
  useEffect(() => {
    if (!view) return;
    let entrou = view.hasFocus();
    let espera: ReturnType<typeof setTimeout> | undefined;
    const conferir = () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (view.isDestroyed) return;
        if (view.dom.contains(document.activeElement) || equacaoAberta()?.vista.view === view) {
          entrou = true;
          return;
        }
        if (!entrou) return;
        entrou = false;
        agora.current.aoSair?.();
      }, 0);
    };
    const sinais = ["focusin", "focusout", "pointerup"] as const;
    for (const s of sinais) document.addEventListener(s, conferir);
    return () => {
      clearTimeout(espera);
      for (const s of sinais) document.removeEventListener(s, conferir);
    };
  }, [view, agora]);
}
