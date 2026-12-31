// As peças do editor para os blocos da fase 3: citação longa, nota de rodapé,
// figura e tabela.
//
// Parte 1 da fase 3: a forma de cada peça (o que ela guarda e o que pode ter
// dentro). Parte 3: como cada uma aparece e se comporta na tela (o número da
// nota, a imagem da figura, o aviso de imagem que sumiu). Quem abre a janela
// da nota e quem guarda as imagens é a tela do trabalho, por `ControlesDosNos`.
//
// A conversão com o modelo do Apud fica em documento/tiptap.ts.

import { notaComAsFormulasDaqui } from "./atalhos-no-texto";
import { Node } from "@tiptap/core";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, TextSelection } from "@tiptap/pm/state";
import { TableMap } from "@tiptap/pm/tables";
import type { NodeView, ViewMutationRecord } from "@tiptap/pm/view";
import { completarLarguras } from "../documento/tabela";
import {
  NO_DA_CITACAO_LONGA,
  NO_DA_FIGURA,
  NO_DA_FONTE_DA_ILUSTRACAO,
  NO_DA_NOTA,
  NO_DA_NOTA_DA_ILUSTRACAO,
  NO_DA_PARTE_DA_FIGURA,
  NO_DA_TABELA,
  NO_DO_TITULO_DA_ILUSTRACAO,
  arrumacaoDoNo,
  notaDoNo,
} from "../documento/tiptap";
import { ARRUMACOES, especieDaFigura, MAXIMO_DE_PARTES, type NotaDeRodape, type ReferenciaCruzada } from "../documento/modelo";
import { atributoDasObras, citacoesDaNota, notaColada, obrasQueVaoJunto, textosDasCitacoesDaNota } from "./copiar-e-colar";
import { atributoNaCopia, codigoNaCopia, idNaCopia, simNaoNaCopia } from "./copia-do-apud";
import type { CitacoesNoTexto } from "./citacoes";
import type { ReferenciasCruzadasNoTexto } from "./partes";
import { imagemNaTela, NAO_SE_DESENHA } from "./figura-na-tela";
import { ImagensNoEditor } from "./imagens";
import { ControleDaNota, avisoDaNota, notaSelecionada, textoDaNota } from "./notas";
import { parteDaFigura, passaPorCima } from "./parte-da-figura-na-tela";
import { desenharLarguras, divisaDasColunas } from "./divisa";
import { acrescentarLinhaAbaixo, largurasDaGrade } from "./tabela";

/** O que as peças precisam da tela do trabalho. Sem isto, elas só mostram (como nos testes). */
export interface ControlesDosNos {
  imagens: ImagensNoEditor;
  nota: ControleDaNota;
}

/**
 * O que o número da nota precisa para mostrar, na dica, a citação e a referência cruzada de
 * dentro dela como saem (14c). Sem isto, a dica mostra a citação na forma simples.
 */
export interface TextosDasNotas {
  citacoes?: CitacoesNoTexto;
  referencias?: ReferenciasCruzadasNoTexto;
}

const controlesVazios = (): ControlesDosNos => ({ imagens: new ImagensNoEditor(() => [], () => {}), nota: new ControleDaNota() });

/**
 * Citação longa: um bloco com os parágrafos da citação (etapa 3m-1; antes, um
 * texto só), com citações e notas dentro. Shift+Enter cria o parágrafo
 * seguinte, e o Enter sai da citação (editor/fluidez.ts).
 */
const CitacaoLonga = Node.create({
  name: NO_DA_CITACAO_LONGA,
  group: "block",
  content: "paragraph+",
  defining: true,
  parseHTML() {
    return [{ tag: "blockquote[data-citacao-longa]" }];
  },
  renderHTML() {
    return ["blockquote", { "data-citacao-longa": "", class: "citacao-longa" }, 0];
  },
});

/**
 * Nota de rodapé: um nó no ponto do número, com o texto da nota guardado nele.
 * O número aparece pela contagem do navegador (a ordem das notas no texto),
 * sem guardar número nenhum: apagar ou mover uma nota renumera as outras.
 */
const notaNoTexto = (controles: ControlesDosNos, textos: TextosDasNotas) => {
  const referencia = (r: ReferenciaCruzada) => textos.referencias?.textoDe(r).texto ?? "";
  const colada = (el: HTMLElement) => notaColada(notaComAsFormulasDaqui(el.getAttribute("data-nota")), el.getAttribute("data-nota-textos"), textos.citacoes?.obrasDoTrabalho(), notaDoNo);
  return Node.create({
    name: NO_DA_NOTA,
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    addAttributes() {
      return {
        dados: {
          default: null,
          parseHTML: (el) => colada(el),
          renderHTML: (attrs) => (attrs.dados ? { "data-nota": JSON.stringify(attrs.dados) } : {}),
        },
      };
    },
    parseHTML() {
      // R0c-1 (A-D1): os dados colados passam pela conferência do arquivo; o que não passa não entra. A regra vem
      // antes da do sobrescrito, que também lê o <sup> (sem isto, a nota colada do próprio Apud sumia).
      return [{ tag: "sup[data-nota]", priority: 60, getAttrs: (el) => (colada(el) ? null : false) }];
    },
    // A dica leva as citações de dentro da nota como saem, e não "[citação]" (R0c-1, A-D4); o texto de cada uma
    // vai junto, para o colar em outro trabalho, onde a obra não está, pôr o texto no lugar.
    renderHTML({ node, HTMLAttributes }) {
      const montadas = textos.citacoes?.textosDaNota(node) ?? [];
      return [
        "sup",
        {
          ...HTMLAttributes,
          class: "nota-de-rodape",
          "data-dica": textoDaNota(node.attrs.dados as NotaDeRodape | null, montadas, referencia),
          ...(montadas.length ? { "data-nota-textos": JSON.stringify(textosDasCitacoesDaNota(montadas)) } : {}),
          // As obras das citações de dentro da nota vão junto (R6j, M-17), como as da citação no texto.
          ...(textos.citacoes?.obrasDoTrabalho() ? atributoDasObras(obrasQueVaoJunto(citacoesDaNota(node.attrs.dados as NotaDeRodape | null), textos.citacoes.referencias())) : {}),
        },
      ];
    },
    // Ao copiar para fora do Apud, a nota não vira texto no meio da frase.
    renderText() {
      return "";
    },
    addKeyboardShortcuts() {
      return {
        // Com a nota selecionada (clique ou setas), Enter abre a janela para editar.
        Enter: ({ editor }) => {
          const sel = notaSelecionada(editor.state);
          if (!sel) return false;
          controles.nota.abrirParaEditar(sel.pos, sel.nota);
          return true;
        },
      };
    },
    addNodeView() {
      return ({ node, getPos }) => {
        let atual = node;
        const dom = document.createElement("sup");
        dom.setAttribute("role", "button");
        dom.tabIndex = -1;
        const desenhar = () => {
          const dados = atual.attrs.dados as NotaDeRodape | null;
          // A citação e a referência cruzada de dentro da nota como saem (14c); e a cor de aviso quando uma delas tem aviso.
          const montadas = textos.citacoes?.textosDaNota(atual) ?? [];
          const texto = textoDaNota(dados, montadas, referencia);
          const aviso = avisoDaNota(dados, montadas, (r) => {
            const t = textos.referencias?.textoDe(r);
            return !!t?.apagada || !!t?.semNumero;
          });
          dom.className = `nota-de-rodape${aviso === "grave" ? " aviso-grave" : aviso ? " aviso" : ""}`;
          dom.setAttribute("data-dica", `${texto || "(nota vazia)"}\nClique para editar ou apagar esta nota`);
          dom.setAttribute("aria-label", `Nota de rodapé: ${texto}.${aviso ? " Com aviso." : ""} Enter para editar.`);
        };
        desenhar();
        textos.citacoes?.addEventListener("mudou", desenhar);
        textos.referencias?.addEventListener("mudou", desenhar);
        dom.addEventListener("click", () => {
          const pos = getPos();
          const dados = atual.attrs.dados as NotaDeRodape | null;
          if (typeof pos === "number" && dados) controles.nota.abrirParaEditar(pos, dados);
        });
        return {
          dom,
          update(novo) {
            if (novo.type !== atual.type) return false;
            atual = novo;
            desenhar();
            return true;
          },
          destroy() {
            textos.citacoes?.removeEventListener("mudou", desenhar);
            textos.referencias?.removeEventListener("mudou", desenhar);
          },
        };
      };
    },
  });
};

/** As partes de texto de uma figura ou tabela. Só existem dentro delas. */
const parteDaIlustracao = (name: string, classe: string, dica: string) =>
  Node.create({
    name,
    content: "inline*",
    defining: true,
    parseHTML() {
      return [{ tag: `div[data-${classe}]` }];
    },
    renderHTML() {
      return ["div", { [`data-${classe}`]: "", class: classe, "data-dica": dica }, 0];
    },
  });

const TituloDaIlustracao = parteDaIlustracao(NO_DO_TITULO_DA_ILUSTRACAO, "titulo-da-ilustracao", "Título");
const FonteDaIlustracao = parteDaIlustracao(NO_DA_FONTE_DA_ILUSTRACAO, "fonte-da-ilustracao", "Fonte");
const NotaDaIlustracao = parteDaIlustracao(NO_DA_NOTA_DA_ILUSTRACAO, "nota-da-ilustracao", "Nota (opcional)");


/**
 * Figura: a imagem (pelo código) e as três partes de texto, na ordem do PDF.
 * Na tela, a imagem aparece em cima, na largura escolhida; se ela não está no
 * arquivo, a figura avisa e pede a imagem de novo.
 *
 * R26b: a figura com partes não tem imagem própria; cada parte tem a sua, com a
 * legenda (parte-da-figura-na-tela.ts), entre o título e a fonte. Na tela, elas
 * ficam numa grade em cima do título (tabela-e-figura.css).
 */
const figura = (controles: ControlesDosNos) =>
  Node.create({
    name: NO_DA_FIGURA,
    group: "block",
    content: `${NO_DO_TITULO_DA_ILUSTRACAO} ${NO_DA_PARTE_DA_FIGURA}{0,${MAXIMO_DE_PARTES}} ${NO_DA_FONTE_DA_ILUSTRACAO} ${NO_DA_NOTA_DA_ILUSTRACAO}`,
    isolating: true,
    defining: true,
    addAttributes() {
      return {
        // O identificador que não muda (etapa 3g), para a referência cruzada.
        id: idNaCopia,
        imagem: { default: "", parseHTML: (el) => codigoNaCopia(el.getAttribute("data-figura")) ?? "", renderHTML: (a) => ({ "data-figura": a.imagem ?? "" }) },
        porLinha: atributoNaCopia<number | null>("porLinha", null, (v) => ARRUMACOES.find((n) => n === v)),
        especie: atributoNaCopia<string | null>("especie", null, especieDaFigura),
        largura: atributoNaCopia<number | null>("largura", null, (v) => (typeof v === "number" && v >= 10 && v <= 100 ? v : undefined)),
        // 3n-1a: a figura ocupa as duas colunas do texto (quando o modelo põe o texto em duas colunas).
        duasColunas: simNaoNaCopia("duasColunas"),
        fontePropria: simNaoNaCopia("fontePropria"),
      };
    },
    parseHTML() {
      // Sem o código de uma imagem (o dela ou o das partes), não é uma figura do programa: um arquivo com ela não abriria.
      return [{ tag: "figure[data-figura]", getAttrs: (el) => (codigoNaCopia(el.getAttribute("data-figura")) || el.querySelector("div[data-parte-da-figura]") ? null : false) }];
    },
    renderHTML({ HTMLAttributes }) {
      return ["figure", { ...HTMLAttributes, class: "figura" }, 0];
    },
    addNodeView() {
      return ({ node, getPos, editor }) => {
        let atual = node;
        const dom = document.createElement("figure");
        dom.className = "figura";
        const quadro = document.createElement("div");
        quadro.contentEditable = "false";
        const partes = document.createElement("div");
        partes.className = "figura-partes";
        dom.append(quadro, partes);

        // A imagem é refeita só quando muda (o código ou a largura), para digitar no título não custar nada.
        let desenhada = "";
        let soltarImagem = () => {};
        const desenhar = () => {
          // O selo "Exceção" (etapa 3d), como nos outros blocos.
          if (atual.attrs.excecoes) dom.setAttribute("data-excecao", "");
          else dom.removeAttribute("data-excecao");
          const id = String(atual.attrs.imagem ?? "");
          const largura = Number(atual.attrs.largura) || 0;
          const quantas = atual.children.filter((f) => f.type.name === NO_DA_PARTE_DA_FIGURA).length;
          dom.classList.toggle("com-partes", quantas > 0);
          quadro.hidden = quantas > 0;
          if (quantas) {
            dom.style.setProperty("--por-linha", String(Math.min(arrumacaoDoNo(atual.attrs), quantas)));
            dom.style.setProperty("--da-largura", String((largura || 100) / 100));
            soltarImagem();
            quadro.replaceChildren();
            desenhada = "";
            return;
          }
          const imagem = controles.imagens.buscar(id);
          const chave = `${id}|${largura}|${imagem ? "sim" : "nao"}`;
          if (chave === desenhada) return;
          desenhada = chave;
          soltarImagem();
          quadro.replaceChildren();
          if (imagem) {
            quadro.className = "figura-imagem";
            const { el, soltar } = imagemNaTela(imagem, () => {
              quadro.className = "figura-imagem sem-imagem";
              quadro.textContent = `${NAO_SE_DESENHA} Use “Trocar imagem”, na barra acima do texto, para escolher outro arquivo.`;
            });
            soltarImagem = soltar;
            if (largura) el.style.width = `${largura}%`;
            quadro.append(el);
          } else {
            quadro.className = "figura-imagem sem-imagem";
            quadro.textContent = id
              ? "Atenção: a imagem desta figura não está no arquivo. Use “Trocar imagem”, na barra acima do texto, para escolher de novo."
              : "Esta figura ainda não tem imagem. Use “Trocar imagem”, na barra acima do texto.";
          }
        };
        desenhar();
        const aoMudarImagens = () => desenhar();
        controles.imagens.addEventListener("mudou", aoMudarImagens);
        // Clicar na imagem leva o cursor para a figura (e mostra as opções dela).
        quadro.addEventListener("click", () => {
          const pos = getPos();
          if (typeof pos === "number") editor.chain().focus().setTextSelection(pos + 2).run();
        });
        return {
          dom,
          contentDOM: partes,
          update(novo) {
            if (novo.type !== atual.type) return false;
            atual = novo;
            desenhar();
            return true;
          },
          // A imagem é nossa: o editor não precisa ler o que mexemos nela nem os cliques nela.
          ignoreMutation: (m) => !partes.contains(m.target),
          stopEvent: (ev) => !passaPorCima(ev) && quadro.contains(ev.target as globalThis.Node),
          destroy: () => {
            soltarImagem();
            controles.imagens.removeEventListener("mudou", aoMudarImagens);
          },
        };
      };
    },
  });

/** Tabela: título, grade, fonte e nota. A grade é a tabela do TipTap, só dentro deste bloco. */
const TabelaDoApud = Node.create({
  name: NO_DA_TABELA,
  group: "block",
  content: `${NO_DO_TITULO_DA_ILUSTRACAO} table ${NO_DA_FONTE_DA_ILUSTRACAO} ${NO_DA_NOTA_DA_ILUSTRACAO}`,
  isolating: true,
  defining: true,
  addAttributes() {
    return {
      // O identificador que não muda (etapa 3g), para a referência cruzada.
      id: idNaCopia,
      // A espécie (etapa 3l-1): "quadro" é o Quadro feito como tabela. A etiqueta do bloco diz "Quadro".
      especie: {
        default: null,
        parseHTML: (el) => (el.getAttribute("data-especie") === "quadro" ? "quadro" : null),
        renderHTML: (a) => (a.especie === "quadro" ? { "data-especie": "quadro" } : {}),
      },
      // 3n-1a: a tabela ocupa as duas colunas do texto (quando o modelo põe o texto em duas colunas).
      duasColunas: simNaoNaCopia("duasColunas"),
      fontePropria: simNaoNaCopia("fontePropria"),
    };
  },
  addKeyboardShortcuts() {
    return {
      // R8a, linha 11: o Tab no título de uma tabela vai à primeira célula (antes, o foco saía do texto).
      Tab: ({ editor }) => {
        const { $from } = editor.state.selection;
        if ($from.parent.type.name !== NO_DO_TITULO_DA_ILUSTRACAO || $from.depth < 2 || $from.node($from.depth - 1).type.name !== NO_DA_TABELA) return false;
        const tabela = $from.node($from.depth - 1);
        let grade = $from.start($from.depth - 1);
        for (let i = 0; i < tabela.childCount; i++) {
          if (tabela.child(i).type.name === "table") break;
          grade += tabela.child(i).nodeSize;
        }
        editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(grade + 1), 1)).scrollIntoView());
        return true;
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-tabela]" }];
  },
  renderHTML({ HTMLAttributes }) {
    // O "data-excecao" (etapa 3d) vem do atributo das exceções: a tela põe o selo "Exceção".
    return ["div", { ...HTMLAttributes, "data-tabela": "", class: "tabela" }, 0];
  },
});

/**
 * A grade no editor (etapa 3l-1): como a do TipTap, mas a largura das colunas
 * (o "colwidth" das células) é a porcentagem da largura do texto, e não pixels.
 * Sem larguras, as colunas ficam como sempre (iguais, na largura da tela).
 * Na 3l-2 ela leva também a divisa que se arrasta e o balãozinho com os números
 * (desenhados pelo plugin de divisa.ts; o editor não lê o que muda neles).
 */
export class VistaDaGrade implements NodeView {
  node: NoPM;
  dom: HTMLElement;
  table: HTMLTableElement;
  colgroup: HTMLTableColElement;
  contentDOM: HTMLElement;
  divisa: HTMLElement;
  balao: HTMLElement;
  constructor(node: NoPM) {
    this.node = node;
    this.dom = document.createElement("div");
    this.dom.className = "tableWrapper";
    this.table = this.dom.appendChild(document.createElement("table"));
    this.colgroup = this.table.appendChild(document.createElement("colgroup"));
    this.contentDOM = this.table.appendChild(document.createElement("tbody"));
    this.divisa = this.dom.appendChild(document.createElement("div"));
    this.divisa.className = "divisa-da-coluna";
    this.divisa.contentEditable = "false";
    this.divisa.setAttribute("aria-hidden", "true");
    this.balao = this.dom.appendChild(document.createElement("div"));
    this.balao.className = "balao-da-divisa";
    this.balao.contentEditable = "false";
    this.balao.setAttribute("aria-hidden", "true");
    this.desenharColunas();
  }
  update(node: NoPM): boolean {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this.desenharColunas();
    return true;
  }
  ignoreMutation(m: ViewMutationRecord): boolean {
    if (this.divisa.contains(m.target) || this.balao.contains(m.target)) return true;
    return m.type === "attributes" && (m.target === this.table || m.target === this.dom || this.colgroup.contains(m.target));
  }
  desenharColunas() {
    desenharLarguras(this.table, this.colgroup, largurasDaGrade(this.node));
  }
}

/**
 * Depois de cada mudança (etapa 3l-1): numa grade com larguras, a coluna que
 * ficou sem largura (inserida, ou a de uma junção) ganha a dela pela mesma
 * conta do arquivo (documento/tabela.ts, completarLarguras): a média das
 * outras, e todas encolhem se a soma passar de 100.
 */
export const completarAsLarguras = new Plugin({
  appendTransaction(trs, _antes, estado) {
    if (!trs.some((t) => t.docChanged)) return null;
    const tr = estado.tr;
    estado.doc.descendants((no, pos) => {
      if (no.type.name !== "table") return true;
      const lidas = largurasDaGrade(no);
      if (lidas.every((l) => !l)) return false;
      const larguras = completarLarguras(lidas);
      if (!larguras || larguras.every((l, k) => l === lidas[k])) return false;
      const mapa = TableMap.get(no);
      const vistas = new Set<number>();
      for (const celula of mapa.map) {
        if (vistas.has(celula)) continue;
        vistas.add(celula);
        const c = mapa.colCount(celula);
        const no_ = no.nodeAt(celula)!;
        const colwidth = larguras.slice(c, c + (Number(no_.attrs.colspan) || 1));
        tr.setNodeMarkup(pos + 1 + celula, undefined, { ...no_.attrs, colwidth });
      }
      return false;
    });
    return tr.steps.length ? tr : null;
  },
});

/**
 * A grade da tabela: cada célula é um parágrafo só (o modelo guarda um texto
 * por célula). A grade não entra solta no texto: só dentro do bloco Tabela.
 */
const Grade = Table.extend({
  group: "",
  addCommands() {
    return {
      ...this.parent?.(),
      // "+ Linha" (e o Tab na última célula): a linha nova copia o alinhamento da de cima (3f-2).
      addRowAfter:
        () =>
        ({ state }) =>
          acrescentarLinhaAbaixo(state) !== null,
    };
  },
  addProseMirrorPlugins() {
    // A divisa vem antes da seleção de células do ProseMirror: o clique nela é arrasto, não seleção.
    return [divisaDasColunas, ...(this.parent?.() ?? []), completarAsLarguras];
  },
}).configure({ resizable: false, View: VistaDaGrade });

/**
 * O alinhamento escolhido na célula (etapa 3f), além das junções (colspan e
 * rowspan, do próprio TipTap). Fica no HTML como data-alinhamento; desde a
 * revisão da R6c, o editor mostra o alinhamento (tabela-e-figura.css), a
 * exceção à regra de que o editor não imita o PDF (pedido do Francisco).
 */
const alinhamentoDaCelula = {
  alinhamento: {
    default: null,
    parseHTML: (el: HTMLElement) => el.getAttribute("data-alinhamento"),
    renderHTML: (a: Record<string, unknown>) => (a.alinhamento ? { "data-alinhamento": a.alinhamento } : {}),
  },
};
/** As larguras das colunas da célula (em % do texto, com casas depois da vírgula, e não em pixels inteiros como no TipTap). */
const largurasDaCelula = {
  colwidth: {
    default: null,
    parseHTML: (el: HTMLElement) => {
      const lidas = (el.getAttribute("colwidth") ?? "").split(",").map(Number);
      return lidas.every((w) => w > 0 && w <= 100) ? lidas : null;
    },
    renderHTML: (a: Record<string, unknown>) => (Array.isArray(a.colwidth) ? { colwidth: a.colwidth.join(",") } : {}),
  },
};
const Celula = TableCell.extend({
  content: "paragraph",
  addAttributes() {
    return { ...this.parent?.(), ...alinhamentoDaCelula, ...largurasDaCelula };
  },
});
const CelulaDeCabecalho = TableHeader.extend({
  content: "paragraph",
  addAttributes() {
    return { ...this.parent?.(), ...alinhamentoDaCelula, ...largurasDaCelula };
  },
});

/** A linha da tabela, com o "fio embaixo" (etapa 3f), que o editor mostra como uma linha mais escura. */
const LinhaDaGrade = TableRow.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      fio: {
        default: false,
        parseHTML: (el: HTMLElement) => el.hasAttribute("data-fio"),
        renderHTML: (a: Record<string, unknown>) => (a.fio ? { "data-fio": "" } : {}),
      },
    };
  },
});

export const nosDaFase3 = (controles: ControlesDosNos = controlesVazios(), textos: TextosDasNotas = {}) => [
  CitacaoLonga,
  notaNoTexto(controles, textos),
  TituloDaIlustracao,
  FonteDaIlustracao,
  NotaDaIlustracao,
  figura(controles),
  parteDaFigura(controles.imagens),
  TabelaDoApud,
  Grade,
  LinhaDaGrade,
  Celula,
  CelulaDeCabecalho,
];
