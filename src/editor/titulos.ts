// Os títulos automáticos no editor (decisão 10 da v2, etapa 2).
//
// O editor não imita o PDF (decisão 12): o título continua com as letras que a
// pessoa escreveu. Só duas marcas do modelo aparecem:
//   - o número do título, em cinza, antes do texto (não é texto: não se apaga
//     nem se seleciona);
//   - a linha "Página nova" acima do título que começa numa página nova, com o
//     jeito de uma quebra de página. Clicar nela e apertar Delete (ou Backspace)
//     tira a página nova só daquele título (uma exceção "só este").
// Os dois vêm da mesma conta do PDF (modelos/titulos.ts) e se refazem a cada
// mudança: mover, apagar ou trocar o nível de um título renumera tudo.
//
// Com a numeração automática, o número escrito à mão no começo de um título
// ("1.1 Contexto", da v1) sai do texto sozinho, ao abrir o trabalho e quando a
// numeração liga (decisão do Francisco, 24/11/2026). É uma mudança só, que o
// Ctrl+Z desfaz.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Bloco, Excecoes, NivelDeTitulo, TipoDeTrabalho, TrechoDoTitulo } from "../documento/modelo";
import { formaDosTitulos, levaNumero, numeraSozinho, numeroEscritoNoTitulo, type FormaDoTitulo } from "../modelos/titulos";
import type { ModeloResolvido } from "../modelos/tipos";
import { letraDaParte, partesComLetra, type ParteDoBloco } from "../documento/partes";
import { NO_DA_FIGURA, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_PARTE, NO_DA_TABELA, NO_DO_GLOSSARIO, NO_DO_INDICE, NO_DO_TITULO_DA_ILUSTRACAO, NOS_DAS_ILUSTRACOES } from "../documento/tiptap";
import { formaDasIlustracoes } from "../forma/ilustracoes";
import { ELEMENTO_DO_QUADRO, valorNoBloco } from "../modelos/excecoes";
import { numerarIlustracoes } from "../modelos/ilustracoes";
import { formaDasPartes, letraNaFigura } from "../modelos/partes-da-figura";
import { ilustracoesDoEditor } from "./partes";
import { partesDaFigura } from "./partes-da-figura";
import { paginasNovasDasPartes, partesDoEditor, rotuloDaParte, tirarPaginaNova } from "./partes-na-tela";

/**
 * O apêndice ou anexo em que está cada bloco do topo do editor (etapa
 * 3g): do divisor até o próximo divisor, o glossário ou a lista de referências.
 */
export function dentroDeParteNoEditor(doc: NoPM): (ParteDoBloco | undefined)[] {
  let dentro: ParteDoBloco | undefined;
  const quantas = { apendice: 0, anexo: 0 };
  const saida: (ParteDoBloco | undefined)[] = [];
  doc.forEach((no) => {
    if (no.type.name === NO_DA_PARTE) {
      saida.push(undefined);
      const tipo = no.attrs.tipo === "anexo" ? "anexo" : "apendice";
      dentro = { tipo, letra: letraDaParte(quantas[tipo]++) };
      return;
    }
    if (no.type.name === NO_DO_GLOSSARIO || no.type.name === NO_DO_INDICE || no.type.name === NO_DA_LISTA_DE_REFERENCIAS) dentro = undefined;
    saida.push(dentro);
  });
  return saida;
}

/**
 * O que os títulos do editor precisam saber do trabalho: o modelo (já com as
 * escolhas do trabalho) e o tipo de trabalho (na ABNT, artigo não tem página
 * nova). A tela do trabalho avisa quando muda.
 */
export class TitulosDoTrabalho extends EventTarget {
  modelo: ModeloResolvido | null = null;
  /** O modelo do trabalho sem as escolhas dele: a norma, para ver o que sai dela. */
  base: ModeloResolvido | null = null;
  tipo: TipoDeTrabalho = "disciplina";
  /** O título do trabalho, por extenso: o bloco dele no começo do texto não é um capítulo e acompanha os Dados (R14h). */
  titulo = "";
  /** O mesmo com a aparência que os Dados lhe dão (R27e-3). */
  trechos: readonly TrechoDoTitulo[] = [];
  /** Sobe a cada mudança: quem desenha o que depende do modelo ou do tipo sabe que precisa refazer. */
  versao = 0;

  mudar(modelo: ModeloResolvido | null, tipo: TipoDeTrabalho, base: ModeloResolvido | null = this.base) {
    if (modelo === this.modelo && tipo === this.tipo && base === this.base) return;
    this.modelo = modelo;
    this.base = base;
    this.tipo = tipo;
    this.versao++;
    this.dispatchEvent(new Event("mudou"));
  }

  ouvir = (f: () => void) => {
    this.addEventListener("mudou", f);
    return () => this.removeEventListener("mudou", f);
  };

  mudarOTitulo(titulo: string, trechos: readonly TrechoDoTitulo[] = titulo ? [{ texto: titulo }] : []) {
    if (titulo === this.titulo && JSON.stringify(trechos) === JSON.stringify(this.trechos)) return;
    this.titulo = titulo;
    this.trechos = trechos;
    this.dispatchEvent(new Event("titulo"));
  }

  ouvirOTitulo = (f: () => void) => {
    this.addEventListener("titulo", f);
    return () => this.removeEventListener("titulo", f);
  };

  /** Se o nível de título sai com número automático (para a dica do título vazio). */
  numera(nivel: NivelDeTitulo): boolean {
    return !!this.modelo && numeraSozinho(this.modelo, nivel);
  }

  /** A forma de cada título do texto, pela posição do bloco (para a Estrutura). Os vazios não contam. */
  formasDosBlocos(blocos: Bloco[]): Map<number, FormaDoTitulo> {
    if (!this.modelo) return new Map();
    const partes = partesComLetra(blocos);
    const titulos = blocos.flatMap((b, indice) => (b.tipo === "titulo" && temAlgo(b) ? [{ indice, nivel: b.nivel, excecoes: b.excecoes, numaParte: partes[indice] }] : []));
    const formas = formaDosTitulos(this.modelo, titulos, this.tipo);
    return new Map(titulos.map((t, i) => [t.indice, formas[i]]));
  }
}

const temAlgo = (b: Extract<Bloco, { tipo: "titulo" }>) => b.trechos.some((t) => !("texto" in t) || t.texto.trim());

/** O título tem algo escrito (texto, citação ou nota): o vazio não sai no PDF e não conta. */
const noComConteudo = (no: NoPM) => no.textContent.trim().length > 0 || no.content.content.some((f) => !f.isText);

interface TituloNoEditor {
  pos: number;
  no: NoPM;
  nivel: NivelDeTitulo;
  excecoes?: Excecoes;
  forma: FormaDoTitulo;
  /** O bloco de cima é uma quebra de página posta pela pessoa: a linha "Página nova" não se repete. */
  depoisDeQuebra: boolean;
}

/** Os títulos do texto com a forma de cada um, na ordem. */
export function titulosDoEditor(doc: NoPM, modelo: ModeloResolvido, tipo: TipoDeTrabalho): TituloNoEditor[] {
  const achados: (Omit<TituloNoEditor, "forma"> & { numaParte?: ParteDoBloco })[] = [];
  let anterior: NoPM | null = null;
  const dentro = dentroDeParteNoEditor(doc);
  doc.forEach((no, pos, i) => {
    if (no.type.name === "heading" && noComConteudo(no)) {
      achados.push({
        pos,
        no,
        nivel: no.attrs.level as NivelDeTitulo,
        excecoes: no.attrs.excecoes ?? undefined,
        depoisDeQuebra: anterior?.type.name === "quebraDePagina",
        numaParte: dentro[i],
      });
    }
    anterior = no;
  });
  const formas = formaDosTitulos(modelo, achados, tipo);
  return achados.map((t, i) => ({ ...t, forma: formas[i] }));
}

/**
 * Tira o número de seção escrito à mão no começo dos títulos que o Apud numera.
 * Null quando não há nada a tirar.
 */
export function tirarNumerosEscritos(estado: EditorState, modelo: ModeloResolvido): Transaction | null {
  const tr = estado.tr;
  return cortarNumerosEscritos(tr, modelo) ? tr : null;
}

/** O mesmo corte, na transação dada (R6k-2: no passo da mudança de configuração). Diz se cortou algum. */
export function cortarNumerosEscritos(tr: Transaction, modelo: ModeloResolvido): boolean {
  const cortes: Array<[number, number]> = [];
  // Dentro de um apêndice ou anexo que não numera as seções, o título fica com o número que a pessoa escreveu (etapa 3g).
  const dentro = dentroDeParteNoEditor(tr.doc);
  tr.doc.forEach((no, pos, i) => {
    if (no.type.name !== "heading" || !levaNumero(modelo, { nivel: no.attrs.level, excecoes: no.attrs.excecoes ?? undefined, numaParte: dentro[i] })) return;
    const primeiro = no.firstChild;
    if (!primeiro?.isText) return;
    const escrito = numeroEscritoNoTitulo(primeiro.text ?? "", !!dentro[i]);
    if (!escrito) return;
    const tamanho = (primeiro.text ?? "").length - escrito.resto.length;
    cortes.push([pos + 1, pos + 1 + tamanho]);
  });
  // De trás para a frente, para as posições não mudarem.
  for (const [de, ate] of cortes.reverse()) tr.delete(de, ate);
  return cortes.length > 0;
}

/** "Só este: sem página nova" no título, nas Referências, no glossário ou na parte em `pos` (a conta está em partes-na-tela.ts). */
export { tirarPaginaNova };

const CHAVE = new PluginKey<{ selecionada: number | null }>("titulosAutomaticos");

/** A linha tracejada "Página nova" acima do bloco em `pos`; clicar nela e apertar Delete tira a página nova só daquele bloco. */
function linhaDePaginaNova(pos: number, selecionada: number | null, view: () => EditorView | null, nome: string): Decoration {
  const aviso = `Página nova, definida pelo modelo. Clique e aperte Delete para tirar só ${nome}.`;
  return Decoration.widget(
    pos,
    () => {
      const linha = document.createElement("div");
      linha.className = "pagina-nova" + (selecionada === pos ? " selecionada" : "");
      linha.contentEditable = "false";
      linha.setAttribute("role", "button");
      linha.setAttribute("aria-label", aviso);
      linha.setAttribute("data-dica", aviso);
      const rotulo = document.createElement("span");
      rotulo.textContent = "Página nova";
      linha.append(rotulo);
      linha.addEventListener("mousedown", (ev) => {
        ev.preventDefault();
        const v = view();
        if (!v) return;
        v.dispatch(v.state.tr.setMeta(CHAVE, { selecionada: pos }));
        v.focus();
      });
      return linha;
    },
    { side: -1, key: `pagina-nova-${pos}-${selecionada === pos}` },
  );
}

function desenhar(estado: EditorState, controle: TitulosDoTrabalho, view: () => EditorView | null): DecorationSet {
  const modelo = controle.modelo;
  if (!modelo) return DecorationSet.empty;
  const selecionada = CHAVE.getState(estado)?.selecionada ?? null;
  const marcas: Decoration[] = [];
  for (const t of titulosDoEditor(estado.doc, modelo, controle.tipo)) {
    if (t.forma.paginaNova && !t.depoisDeQuebra) marcas.push(linhaDePaginaNova(t.pos, selecionada, view, "deste título"));
    if (t.forma.numero) {
      const numero = t.forma.numero;
      marcas.push(
        Decoration.widget(
          t.pos + 1,
          () => {
            const n = document.createElement("span");
            n.className = "titulo-numero";
            n.contentEditable = "false";
            n.textContent = numero;
            n.setAttribute("data-dica", "Número posto pelo modelo");
            return n;
          },
          { side: -1, key: `numero-${numero}`, ignoreSelection: true },
        ),
      );
    }
  }
  // Etapa 3g-2: a página nova das Referências, do glossário e de cada apêndice e anexo.
  for (const p of paginasNovasDasPartes(estado.doc, modelo, controle.tipo)) {
    if (p.depoisDeQuebra) continue;
    const no = estado.doc.nodeAt(p.pos)!;
    const nome = no.type.name === NO_DA_PARTE ? (no.attrs.tipo === "anexo" ? "deste anexo" : "deste apêndice") : no.type.name === NO_DO_GLOSSARIO ? "deste glossário" : no.type.name === NO_DO_INDICE ? "deste índice" : "desta lista";
    marcas.push(linhaDePaginaNova(p.pos, selecionada, view, nome));
  }
  // O "APÊNDICE A –" em cinza antes do título, e a etiqueta da margem com a letra.
  for (const parte of partesDoEditor(estado.doc)) {
    const r = rotuloDaParte(modelo, parte.tipo, parte.letra, parte.quantas, parte.temTitulo);
    marcas.push(Decoration.node(parte.pos, parte.fim, { "data-etiqueta": parte.etiqueta, ...(r.linhaDeBaixo ? { "data-titulo-embaixo": "" } : {}) }));
    marcas.push(
      Decoration.widget(
        parte.pos + 1,
        () => {
          const n = document.createElement("span");
          n.className = "parte-rotulo";
          n.contentEditable = "false";
          n.textContent = r.texto;
          n.setAttribute("data-dica", "Posto pelo modelo: a letra segue a ordem do texto");
          return n;
        },
        { side: -1, key: `parte-${r.texto}-${r.linhaDeBaixo}`, ignoreSelection: true },
      ),
    );
  }
  marcas.push(...numerosDasIlustracoes(estado.doc, modelo), ...letrasDasPartes(estado.doc, modelo), ...cabecalhosEmNegrito(estado.doc, modelo));
  return DecorationSet.create(estado.doc, marcas);
}

/** O começo do título de cada figura e tabela: "Figura 3.1 – " (com o título na linha de baixo do número, como na APA, "Figura 1 "). */
export function rotulosNoTitulo(doc: NoPM, modelo: ModeloResolvido): { pos: number; texto: string; vazio: boolean }[] {
  // A posição do título de cada figura e tabela, na ordem do texto: a mesma dos números.
  const titulos: { pos: number; vazio: boolean }[] = [];
  doc.forEach((no, pos) => {
    if (!NOS_DAS_ILUSTRACOES.includes(no.type.name)) return;
    no.forEach((filho, dentro) => {
      if (filho.type.name === NO_DO_TITULO_DA_ILUSTRACAO) titulos.push({ pos: pos + 1 + dentro, vazio: filho.content.size === 0 });
    });
  });
  if (!titulos.length) return [];
  const forma = formaDasIlustracoes(modelo);
  const sep = forma.tituloNaLinhaDeBaixo ? " " : forma.separador;
  return numerarIlustracoes(ilustracoesDoEditor(doc), modelo).map((n, i) => ({ ...titulos[i], texto: `${n.rotulo} ${n.numeroEscrito}${sep}` }));
}

/** O número de cada figura e tabela antes do título (R18c): não é texto, como o número dos títulos. */
function numerosDasIlustracoes(doc: NoPM, modelo: ModeloResolvido): Decoration[] {
  return rotulosNoTitulo(doc, modelo).flatMap((r) => {
    const widget = Decoration.widget(
      r.pos + 1,
      () => {
        const n = document.createElement("span");
        n.className = "ilustracao-numero";
        n.contentEditable = "false";
        n.textContent = r.texto;
        n.setAttribute("data-dica", "Número posto pelo modelo");
        return n;
      },
      { side: -1, key: `ilustracao-${r.texto}`, ignoreSelection: true },
    );
    // Com o título vazio, a dica "Título" vai depois do número (tabela-e-figura.css).
    return r.vazio ? [widget, Decoration.node(r.pos, doc.nodeAt(r.pos)!.nodeSize + r.pos, { "data-vazio": "" })] : [widget];
  });
}

/** A dica da legenda vazia de uma parte da figura. */
export const DICA_DA_LEGENDA = "Legenda (opcional)";

/** A letra de cada parte de uma figura, antes da legenda dela (R26b), e a figura com as letras em cima das imagens. */
function letrasDasPartes(doc: NoPM, modelo: ModeloResolvido): Decoration[] {
  const marcas: Decoration[] = [];
  const forma = formaDasPartes(modelo);
  doc.forEach((figura, pos) => {
    if (figura.type.name !== NO_DA_FIGURA) return;
    const partes = partesDaFigura(figura, pos);
    if (partes.length && forma.emCima) marcas.push(Decoration.node(pos, pos + figura.nodeSize, { "data-letras-em-cima": "" }));
    for (const p of partes) {
      const letra = letraNaFigura(forma, p.indice);
      const vazia = p.no.content.size === 0;
      marcas.push(
        Decoration.widget(
          p.pos + 1,
          () => {
            const n = document.createElement("span");
            n.className = "letra-da-parte";
            n.contentEditable = "false";
            n.textContent = `${letra} `;
            n.setAttribute("data-dica", "Letra posta pelo modelo, na ordem das imagens");
            if (vazia) n.setAttribute("data-vazia", DICA_DA_LEGENDA);
            return n;
          },
          { side: -1, key: `parte-da-figura-${letra}-${vazia}`, ignoreSelection: true },
        ),
      );
    }
  });
  return marcas;
}

/** As tabelas com o cabeçalho em negrito no modelo (R27o-3), também "só esta": a tela mostra o mesmo que o PDF. */
function cabecalhosEmNegrito(doc: NoPM, modelo: ModeloResolvido): Decoration[] {
  const marcas: Decoration[] = [];
  doc.forEach((no, pos) => {
    if (no.type.name !== NO_DA_TABELA) return;
    const el = no.attrs.especie === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela";
    const destaque = valorNoBloco(modelo, el, "destaque do cabeçalho", (no.attrs.excecoes as Excecoes | null) ?? undefined)?.valor;
    if (destaque?.tipo === "opcao" && destaque.valor === "negrito") marcas.push(Decoration.node(pos, pos + no.nodeSize, { "data-cabecalho-em-negrito": "" }));
  });
  return marcas;
}

/** A extensão: desenha as marcas e cuida do Delete na linha "Página nova". */
export function titulosAutomaticos(controle: TitulosDoTrabalho) {
  return Extension.create({
    name: "titulosAutomaticos",
    addProseMirrorPlugins() {
      let vista: EditorView | null = null;
      return [
        new Plugin<{ selecionada: number | null }>({
          key: CHAVE,
          state: {
            init: () => ({ selecionada: null }),
            apply(tr, valor) {
              const pedido = tr.getMeta(CHAVE) as { selecionada: number | null } | undefined;
              if (pedido) return pedido;
              // Qualquer outra mudança no texto ou no cursor desfaz a seleção da linha.
              if (valor.selecionada !== null && (tr.docChanged || tr.selectionSet)) return { selecionada: null };
              return valor;
            },
          },
          view(v) {
            vista = v;
            // O modelo ou o tipo de trabalho mudou: redesenha (com uma mudança vazia).
            const parar = controle.ouvir(() => v.dispatch(v.state.tr.setMeta(CHAVE, { selecionada: null })));
            return { destroy: () => { parar(); vista = null; } };
          },
          props: {
            decorations: (estado) => desenhar(estado, controle, () => vista),
            handleKeyDown(view, ev) {
              const selecionada = CHAVE.getState(view.state)?.selecionada ?? null;
              if (selecionada === null) return false;
              if (ev.key === "Delete" || ev.key === "Backspace") {
                const tr = controle.modelo && tirarPaginaNova(view.state, selecionada, controle.modelo);
                if (tr) view.dispatch(tr.setMeta(CHAVE, { selecionada: null }));
                return true;
              }
              if (ev.key === "Escape") {
                view.dispatch(view.state.tr.setMeta(CHAVE, { selecionada: null }));
                return true;
              }
              return false;
            },
          },
        }),
      ];
    },
  });
}
