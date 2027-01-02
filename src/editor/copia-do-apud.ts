// O que vai e volta no copiar e colar dentro do programa (R17b).
//
// O HTML copiado é o que o Word, o Google Docs e o próprio programa leem. Aqui fica o que só o programa usa dele:
// - a marca `data-apud`, posta em todo HTML copiado do texto: sem ela, o que não tinha uma citação era lido como se
//   viesse de um site, e a nota, a figura, a tabela e a referência cruzada se perdiam;
// - os atributos dos blocos que o HTML não levava (a imagem e a largura da figura, a fonte própria, o que a pessoa
//   escreveu à mão numa referência): cada um conferido ao ler, como ao abrir um arquivo;
// - as imagens das figuras copiadas: ficam na memória do programa, e não na área de transferência (seriam muitos MB a
//   cada Ctrl+C), para a figura colada em outro trabalho levar a imagem dela.

import type { Attribute } from "@tiptap/core";
import { DOMSerializer, type Fragment, type Schema, type Slice } from "@tiptap/pm/model";
import type { Excecoes, Imagem, TrechoDoResumo } from "../documento/modelo";
import { NO_DA_FIGURA, NO_DA_PARTE_DA_FIGURA } from "../documento/tiptap";
import { lerTituloCurto } from "../documento/titulo-com-forma";
import { excecoesQueValem } from "../modelos/excecoes";
import { tituloCurtoDaqui } from "./atalhos-no-texto";
import type { ImagensNoEditor } from "./imagens";

/** A marca do que foi copiado do texto do programa, com o editor de onde saiu. */
export const MARCA_DA_COPIA = "data-apud";

/** O HTML foi copiado do texto do programa? */
export const temAMarcaDaCopia = (html: string): boolean => /<[a-z][^>]*\sdata-apud\s*=/i.test(html);

/** Escreve o HTML copiado com a marca, na primeira etiqueta. `editor`: um código do editor de onde a cópia saiu. */
export class EscritorDaCopia extends DOMSerializer {
  constructor(
    schema: Schema,
    private editor: string,
  ) {
    super(DOMSerializer.nodesFromSchema(schema), DOMSerializer.marksFromSchema(schema));
  }
  serializeFragment(fragment: Fragment, options?: { document?: Document }, target?: HTMLElement | DocumentFragment): HTMLElement | DocumentFragment {
    const saida = super.serializeFragment(fragment, options, target);
    // (O `serializeFragment` chama a si mesmo para o que está dentro de cada bloco, com o `target`: só o de fora marca.)
    if (!target) saida.firstElementChild?.setAttribute(MARCA_DA_COPIA, this.editor);
    return saida;
  }
}

// ---------------------------------------------------------------------------
// Os atributos no HTML

const kebab = (nome: string) => nome.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`);

/**
 * Um atributo de nó que vai no HTML copiado e volta, escrito em JSON. `ler` confere o que chegou: o que não serve
 * (undefined) vira o valor de partida.
 */
export function atributoNaCopia<T>(nome: string, partida: T, ler: (v: unknown) => T | undefined): Attribute {
  const noHtml = `data-${kebab(nome)}`;
  return {
    default: partida,
    parseHTML: (el: HTMLElement) => {
      const escrito = el.getAttribute(noHtml);
      if (escrito === null) return partida;
      try {
        return ler(JSON.parse(escrito)) ?? partida;
      } catch {
        return partida;
      }
    },
    renderHTML: (a: Record<string, unknown>) => (a[nome] === partida || a[nome] === undefined || a[nome] === null ? {} : { [noHtml]: JSON.stringify(a[nome]) }),
  } as Attribute;
}

/** Um "sim ou não" que vai no HTML copiado e volta. */
export const simNaoNaCopia = (nome: string, partida = false) => atributoNaCopia<boolean>(nome, partida, (v) => (typeof v === "boolean" ? v : undefined));

/** O título curto de uma figura ou tabela (R27o-3), que vai no HTML copiado e volta. */
export const tituloCurtoNaCopia = atributoNaCopia<TrechoDoResumo[] | null>("tituloCurto", null, (v) => tituloCurtoDaqui(lerTituloCurto(v)));

/** O código de uma figura, de uma tabela ou de uma imagem: letras, números, - e _. */
export const codigoNaCopia = (v: unknown): string | undefined => (typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : undefined);

/** O identificador de um bloco que uma referência cruzada aponta (a figura, a tabela, o título, o apêndice, o anexo). */
export const idNaCopia: Attribute = { default: null, parseHTML: (el) => codigoNaCopia(el.getAttribute("data-id")) ?? null, renderHTML: (a) => (a.id ? { "data-id": a.id } : {}) } as Attribute;

const HTML_DAS_EXCECOES = "data-so-este";

/** O "só este" de uma figura ou tabela inteira, que vai com ela na cópia. */
export function excecoesNaCopia(el: HTMLElement, elemento: string): Excecoes | null {
  try {
    return excecoesQueValem(elemento, JSON.parse(el.getAttribute(HTML_DAS_EXCECOES) ?? "null")) ?? null;
  } catch {
    return null;
  }
}
export const htmlDasExcecoes = (excecoes: unknown): Record<string, string> => ({ [HTML_DAS_EXCECOES]: JSON.stringify(excecoes) });

// ---------------------------------------------------------------------------
// A cópia entre dois trabalhos

/**
 * O que a pessoa escreveu à mão ou moveu na lista de referências fica só na cópia do mesmo trabalho: os códigos das
 * obras são de cada trabalho, e o texto de uma obra poderia cair em outra.
 */
export function semOQueEDoOutroTrabalho(html: string, editor: string): string {
  if (!html.includes("data-lista-de-referencias")) return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  if (doc.querySelector(`[${MARCA_DA_COPIA}]`)?.getAttribute(MARCA_DA_COPIA) === editor) return html;
  for (const el of Array.from(doc.querySelectorAll("[data-lista-de-referencias]"))) {
    el.removeAttribute("data-a-mao");
    el.removeAttribute("data-movidas");
  }
  return doc.body.innerHTML;
}

/** As imagens das figuras da última cópia. */
let copiadas: Imagem[] = [];

function imagensDas(slice: Slice): string[] {
  const ids = new Set<string>();
  slice.content.descendants((no) => {
    if ((no.type.name === NO_DA_FIGURA || no.type.name === NO_DA_PARTE_DA_FIGURA) && no.attrs.imagem) ids.add(String(no.attrs.imagem));
    return true;
  });
  return [...ids];
}

/** Ao copiar: guarda as imagens das figuras do trecho. */
export function guardarImagensDaCopia(slice: Slice, imagens: ImagensNoEditor | undefined) {
  // (Arrastar um pedaço do texto também passa por aqui, e a figura copiada antes continua na área de transferência.)
  const ids = imagensDas(slice);
  if (ids.length && imagens) copiadas = ids.flatMap((id) => imagens.buscar(id) ?? copiadas.find((i) => i.id === id) ?? []);
}

/** Ao colar: as figuras do trecho cuja imagem não está neste trabalho trazem a da cópia. */
export function trazerImagensDaCopia(slice: Slice, imagens: ImagensNoEditor | undefined) {
  if (!imagens) return;
  for (const id of imagensDas(slice)) {
    const imagem = !imagens.buscar(id) && copiadas.find((i) => i.id === id);
    if (imagem) imagens.adicionar(imagem);
  }
}
