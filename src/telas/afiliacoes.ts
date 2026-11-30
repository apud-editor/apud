// As afiliações na tela (etapa 3k-2): a lista em Configurações › Dados, a
// ligação de cada autor com as afiliações dele e a prévia de como sai no PDF.
// Funções puras; a tela (CamposDosDados e a peça Afiliação da Abertura) só
// desenha isto. A conta das marcas é a do PDF (conversor/afiliacoes.ts).
//
// O dado (etapa 3k-1b): DadosDoTrabalho.afiliacoes, cada uma com o texto e os
// autores dela, pela posição em `autores`. Se nenhuma afiliação tem autores,
// todas são de todos (o caso de um autor com duas afiliações). Na tela, isso
// aparece como todos os números ligados; ao desligar um, a ligação passa a
// ser escrita, autor por autor.

import type { Abertura, Afiliacao, DadosDoTrabalho } from "../documento/modelo";
import {
  afiliacoesDoTrabalho,
  FORMAS_DAS_AFILIACOES,
  marcasEmSobrescrito,
  QUANDO_NUMERAR_AS_AFILIACOES,
  type FormaDasAfiliacoes,
  type QuandoNumerarAsAfiliacoes,
} from "../conversor/afiliacoes";
import { afiliacaoDoTrabalho } from "../conversor/abertura";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";

const comNome = (d: DadosDoTrabalho) => d.autores.flatMap((a, i) => (a.trim() ? [i] : []));

/** Nenhuma afiliação está ligada a um autor com nome: todas são de todos. */
export function semLigacao(d: DadosDoTrabalho): boolean {
  const nomes = comNome(d);
  return (d.afiliacoes ?? []).every((a) => !a.autores.some((i) => nomes.includes(i)));
}

const comLista = (d: DadosDoTrabalho, afiliacoes: Afiliacao[]): DadosDoTrabalho => {
  const novo = { ...d };
  if (afiliacoes.length) novo.afiliacoes = afiliacoes;
  else delete novo.afiliacoes;
  return novo;
};

/**
 * Abre a lista ("Várias afiliações"): a primeira é a de hoje (curso e
 * instituição, numa linha), de todos; a segunda vem em branco, para escrever.
 */
export function abrirAfiliacoes(d: DadosDoTrabalho): DadosDoTrabalho {
  if (d.afiliacoes?.length) return d;
  const hoje = afiliacaoDoTrabalho(d);
  return comLista(d, hoje ? [{ texto: hoje, autores: [] }, { texto: "", autores: [] }] : [{ texto: "", autores: [] }]);
}

export function comNovaAfiliacao(d: DadosDoTrabalho): DadosDoTrabalho {
  return comLista(d, [...(d.afiliacoes ?? []), { texto: "", autores: [] }]);
}

export function comTextoDaAfiliacao(d: DadosDoTrabalho, k: number, texto: string): DadosDoTrabalho {
  return comLista(
    d,
    (d.afiliacoes ?? []).map((a, j) => (j === k ? { ...a, texto } : a)),
  );
}

/** Tira a afiliação `k`. Sem nenhuma, a lista sai dos dados: a afiliação volta a ser o curso e a instituição. */
export function semAfiliacao(d: DadosDoTrabalho, k: number): DadosDoTrabalho {
  return comLista(
    d,
    (d.afiliacoes ?? []).filter((_, j) => j !== k),
  );
}

export function moverAfiliacao(d: DadosDoTrabalho, de: number, para: number): DadosDoTrabalho {
  const lista = [...(d.afiliacoes ?? [])];
  if (de === para || de < 0 || para < 0 || de >= lista.length || para >= lista.length) return d;
  lista.splice(para, 0, ...lista.splice(de, 1));
  return comLista(d, lista);
}

/** O autor `autor` tem a afiliação `k` (sem nenhuma ligação escrita, todos têm todas). */
export function ligado(d: DadosDoTrabalho, autor: number, k: number): boolean {
  if (semLigacao(d)) return true;
  return !!d.afiliacoes?.[k]?.autores.includes(autor);
}

/**
 * Liga ou desliga o autor da afiliação. Sem ligação escrita (todos têm
 * todas), primeiro escreve essa ligação para todos os autores e depois muda
 * só a que foi clicada: a tela não muda de repente.
 */
export function alternarLigacao(d: DadosDoTrabalho, autor: number, k: number): DadosDoTrabalho {
  const lista = d.afiliacoes ?? [];
  if (!lista[k] || autor < 0 || autor >= d.autores.length) return d;
  const todos = d.autores.map((_, i) => i);
  const base = semLigacao(d) ? lista.map((a) => ({ ...a, autores: todos })) : lista;
  const estava = base[k].autores.includes(autor);
  return comLista(
    d,
    base.map((a, j) => {
      if (j !== k) return a;
      const autores = estava ? a.autores.filter((i) => i !== autor) : [...a.autores, autor].sort((x, y) => x - y);
      return { ...a, autores };
    }),
  );
}

/**
 * A forma das afiliações no trabalho (vale para o trabalho todo): a da página
 * de título, se ela está na Abertura (ou se é a folha pedida); senão a das
 * peças da capa.
 */
export function formaDasAfiliacoes(modelo: ModeloResolvido, onde?: Abertura | string): { forma: FormaDasAfiliacoes; numeros: QuandoNumerarAsAfiliacoes } {
  const naPaginaDeTitulo = typeof onde === "string" ? onde === "paginaDeTitulo" : !!onde?.blocos.some((b) => b.tipo === "paginaDeTitulo");
  const el = naPaginaDeTitulo ? "abertura.paginaDeTitulo.pecas.afiliacao" : "abertura.pecas.afiliacao";
  const ler = (p: string) => valorEfetivo(modelo, el, p)?.texto ?? "";
  const forma = (FORMAS_DAS_AFILIACOES as readonly string[]).includes(ler("forma")) ? (ler("forma") as FormaDasAfiliacoes) : "lista com números";
  const numeros = (QUANDO_NUMERAR_AS_AFILIACOES as readonly string[]).includes(ler("números")) ? (ler("números") as QuandoNumerarAsAfiliacoes) : QUANDO_NUMERAR_AS_AFILIACOES[0];
  return { forma, numeros };
}

export interface PreviaDasAfiliacoes {
  /** A linha dos autores como sai ("Ana Souza¹, Bruno Lima¹˒² e Carla Dias²"); vazia sem autores com nome. */
  autores: string;
  /** As afiliações como saem, cada uma com a marca na frente ("¹ Universidade A", "* Universidade A"). */
  linhas: string[];
  /** As afiliações vão em nota de rodapé (ABNT). */
  emNota: boolean;
  /** As afiliações escritas que não são de nenhum autor (o texto delas). */
  deNinguem: string[];
  /** Os autores com nome que não têm nenhuma afiliação (quando a ligação está escrita). */
  semAfiliacao: string[];
}

/** Como as afiliações saem no PDF, pela mesma conta dele. */
export function previaDasAfiliacoes(d: DadosDoTrabalho, forma: FormaDasAfiliacoes, numeros: QuandoNumerarAsAfiliacoes): PreviaDasAfiliacoes {
  const a = afiliacoesDoTrabalho(d, forma, numeros);
  const nomes = d.autores.flatMap((nome, i) => (nome.trim() ? [{ nome: nome.trim(), marcas: (a.dosAutores[i] ?? []).map((n) => a.afiliacoes[n].marca) }] : []));
  const comMarcas = nomes.map((x) => (a.comMarcas && x.marcas.length ? `${x.nome}${marcasEmSobrescrito(x.marcas, forma)}` : x.nome));
  const autores = comMarcas.length > 1 ? `${comMarcas.slice(0, -1).join(", ")} e ${comMarcas[comMarcas.length - 1]}` : (comMarcas[0] ?? "");
  const emNota = a.comMarcas && forma === "nota de rodapé";
  const linhas = a.afiliacoes.map((x) => (a.comMarcas ? `${forma === "nota de rodapé" ? x.marca : marcasEmSobrescrito([x.marca], forma)} ${x.texto}` : x.texto));
  const deNinguem = semLigacao(d)
    ? []
    : (d.afiliacoes ?? []).filter((x) => x.texto.trim() && !x.autores.some((i) => comNome(d).includes(i))).map((x) => x.texto.trim().replace(/\s+/g, " "));
  const comTexto = (d.afiliacoes ?? []).map((x) => !!x.texto.trim());
  const semAfiliacao =
    semLigacao(d) || !comTexto.some(Boolean)
      ? []
      : comNome(d)
          .filter((i) => !(d.afiliacoes ?? []).some((x, k) => comTexto[k] && x.autores.includes(i)))
          .map((i) => d.autores[i].trim());
  return { autores, linhas, emNota, deNinguem, semAfiliacao };
}
