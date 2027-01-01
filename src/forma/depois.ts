// A forma resolvida do que vem depois do texto (etapa 6a-1): o apêndice e o
// anexo (o rótulo, a letra, o título na linha de baixo ou depois do
// separador, as maiúsculas só no rótulo e a folha que separa, 3n-1b e 3n-2b),
// o glossário, o índice remissivo (3n-2b) e a página nova de cada um e da
// lista de referências, com o "só este".
//
// Cada parte é lida na primeira vez em que é pedida: um trabalho sem índice
// nunca procura a forma do índice.

import type { Bloco, Excecoes, ListaDoIndice, TipoDeTrabalho } from "../documento/modelo";
import { comoArtigo } from "../documento/tipos-de-trabalho";
import { SINAIS_DOS_SEPARADORES, TITULOS_DO_INDICE } from "../modelos/elementos";
import { valorNoBloco } from "../modelos/excecoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { vaiEmMaiusculas } from "../modelos/titulos";
import { Leitor } from "./leitor";
import type { Destaque, Medida } from "./medidas";
import { preguicoso } from "./preguicoso";

/** A forma do apêndice ou do anexo. */
export interface FormaDaParte {
  /** "APÊNDICE", "Apêndice", no idioma do trabalho. */
  rotulo: string;
  /** A letra também quando há um só (APA: sem a letra). */
  letraQuandoHaUmSo: boolean;
  /** O título na linha de baixo do rótulo (APA); senão, depois do separador. */
  tituloNaLinhaDeBaixo: boolean;
  /** O sinal entre o rótulo e o título (" – "). */
  separador: string;
  /**
   * 3n-2b (decisão 38, item 4): as maiúsculas só no rótulo, num modelo em que
   * o título sem número sai em maiúsculas: o título fica com as letras que a
   * pessoa escreveu.
   */
  soNoRotulo: boolean;
  /** A folha que separa (3n-1b): antes do primeiro, uma folha só com a palavra ("APÊNDICES"); null, sem ela. */
  folhaQueSepara: { texto: string; numeroAparece: boolean } | null;
}

/** A forma do glossário. */
export interface FormaDoGlossario {
  titulo: string;
  destaqueDoTermo: Destaque;
  /** O sinal entre o termo e a definição (": "). */
  separador: string;
}

/** A forma do índice remissivo. */
export interface FormaDoIndice {
  /** O título de cada índice (geral, de assuntos, de nomes). */
  titulos: Record<ListaDoIndice, string>;
  subtituloDosAssuntos: string;
  subtituloDosNomes: string;
  /** O recuo do subcabeçalho e das linhas seguintes de uma entrada longa. */
  recuoDoSubcabecalho: Medida;
  /** O destaque de "ver" e "Ver também". */
  destaqueDasRemissivas: Destaque;
  /** As páginas seguidas juntas ("23-27"); senão, uma por uma. */
  paginasSeguidasJuntas: boolean;
}

/** A forma do que vem depois do texto. */
export interface FormaDoDepois {
  readonly apendice: FormaDaParte;
  readonly anexo: FormaDaParte;
  readonly glossario: FormaDoGlossario;
  readonly indice: FormaDoIndice;
  /**
   * Se o bloco começa numa página nova: a lista de referências (sim, não ou
   * "menos em artigo"), o glossário, o índice, o apêndice e o anexo, com o
   * "só este". Os outros blocos, não.
   */
  comecaEmPaginaNova(b: Pick<Bloco, "tipo"> & { excecoes?: Excecoes }, tipoDoTrabalho: TipoDeTrabalho): boolean;
}

/** O elemento do modelo de cada bloco que pode começar numa página nova. */
const ELEMENTO_DA_PAGINA_NOVA: Partial<Record<Bloco["tipo"], string>> = {
  referencias: "referencias",
  glossario: "depois.glossario",
  indice: "depois.indice",
  apendice: "depois.apendice",
  anexo: "depois.anexo",
};

function formaDaParte(modelo: ModeloResolvido, el: "depois.apendice" | "depois.anexo"): FormaDaParte {
  const r = new Leitor(modelo);
  return {
    rotulo: r.texto(el, "rótulo"),
    letraQuandoHaUmSo: r.sim(el, "letra quando há um só"),
    tituloNaLinhaDeBaixo: r.sim(el, "título na linha de baixo"),
    separador: SINAIS_DOS_SEPARADORES[r.texto(el, "separador")] ?? " – ",
    soNoRotulo: r.texto(el, "maiúsculas") === "só no rótulo" && vaiEmMaiusculas(modelo, 1),
    folhaQueSepara: r.sim(el, "folha que separa") ? { texto: r.texto(el, "folha que separa, texto"), numeroAparece: r.texto(el, "folha que separa, número") !== "não aparece" } : null,
  };
}

function formaDoGlossario(modelo: ModeloResolvido): FormaDoGlossario {
  const r = new Leitor(modelo);
  return {
    titulo: r.tituloSemNumero("depois.glossario"),
    destaqueDoTermo: r.destaque("depois.glossario", "destaque do termo"),
    separador: SINAIS_DOS_SEPARADORES[r.texto("depois.glossario", "separador do termo")] ?? ": ",
  };
}

function formaDoIndice(modelo: ModeloResolvido): FormaDoIndice {
  const r = new Leitor(modelo);
  const el = "depois.indice";
  return {
    titulos: { todos: r.tituloSemNumero(el, TITULOS_DO_INDICE.todos), assuntos: r.tituloSemNumero(el, TITULOS_DO_INDICE.assuntos), nomes: r.tituloSemNumero(el, TITULOS_DO_INDICE.nomes) },
    subtituloDosAssuntos: r.texto(el, "subtítulo dos assuntos"),
    subtituloDosNomes: r.texto(el, "subtítulo dos nomes"),
    recuoDoSubcabecalho: r.medida(el, "recuo do subcabeçalho"),
    destaqueDasRemissivas: r.destaque(el, "destaque das remissivas"),
    paginasSeguidasJuntas: r.texto(el, "páginas seguidas") === "juntas",
  };
}

/** A forma do que vem depois do texto, no modelo. */
export function formaDoDepois(modelo: ModeloResolvido): FormaDoDepois {
  const forma = {
    comecaEmPaginaNova(b: Pick<Bloco, "tipo"> & { excecoes?: Excecoes }, tipoDoTrabalho: TipoDeTrabalho) {
      const el = ELEMENTO_DA_PAGINA_NOVA[b.tipo];
      if (!el) return false;
      const v = valorNoBloco(modelo, el, "página nova", b.excecoes)?.texto;
      return v === "sim" || (v === "menos em artigo" && !comoArtigo(tipoDoTrabalho));
    },
  } as FormaDoDepois;
  preguicoso(forma, "apendice", () => formaDaParte(modelo, "depois.apendice"));
  preguicoso(forma, "anexo", () => formaDaParte(modelo, "depois.anexo"));
  preguicoso(forma, "glossario", () => formaDoGlossario(modelo));
  preguicoso(forma, "indice", () => formaDoIndice(modelo));
  return forma;
}
