// A Abertura na lista do trabalho e a Abertura das telas de hoje (R3g-1).
//
// Desde a versão 49 do formato, a Abertura mora na lista do trabalho
// (Documento.blocos): as peças na ordem em que saem, uma quebra de página
// ("quebra") onde a peça seguinte começa numa página nova, as páginas feitas
// de linhas e, no fim, o título repetido. As telas de hoje (a Abertura
// recolhida numa linha, as Configurações, o ⚙ e o painel) continuam vendo a
// Abertura como antes (o tipo Abertura, a "visão"): as peças sem as quebras,
// cada uma com o "só este: página nova" quando foge da norma, e as páginas em
// faixas. As duas funções daqui passam de uma forma para a outra; a conversão
// dos arquivos até a 48 usa a mesma ida (a Abertura de antes é a visão).
//
// A quebra pertence à peça de baixo: a quebra logo antes de uma peça diz que
// ela começa numa página nova. Sem ela, a peça fica na página da peça de cima
// que sai (o que antes era o "só este: página nova: não"). Onde a norma força
// a página nova (antes da capa, depois da dedicatória...), a página nova sai
// com ou sem a quebra (forma/folhas-da-abertura.ts).

import {
  FOLHAS_EM_FAIXAS,
  type Bloco,
  TITULO_REPETIDO,
  type Abertura,
  type BlocoDaAbertura,
  type BlocoNaAbertura,
  type DadosDoTrabalho,
  type Documento,
  type Excecoes,
  type FolhaEmFaixas,
  type FolhaMontada,
  ordenarAbertura,
  type PecaDaAbertura,
  type TipoDeTrabalho,
  type TituloRepetido,
} from "../documento/modelo";
import { aberturaDe, comAbertura, ehTituloRepetido } from "../documento/lista";
import type { ModeloResolvido } from "../modelos/tipos";
import { modeloComAjustes } from "../modelos/ajustes";
import { comecaEmPaginaNovaNaAbertura, PODEM_FICAR_SEM_PAGINA_NOVA } from "./abertura";
import { faixasDasLinhas, linhasDasFaixas } from "./pecas";

/** O "só este" do título repetido, como as telas de hoje o guardam. Ausente: vale o modelo. */
export type TituloRepetidoNaTela = { excecoes?: Excecoes } | undefined;

/** A propriedade "página nova" das peças da Abertura: desde a R3g-1, é a quebra na lista. */
const PAGINA_NOVA = "página nova";

const ehPagina = (tipo: string): tipo is FolhaEmFaixas => (FOLHAS_EM_FAIXAS as readonly string[]).includes(tipo);

/** As exceções sem uma propriedade; sem nenhuma, ausentes. */
function sem(excecoes: Excecoes | undefined, propriedade: string): { excecoes?: Excecoes } {
  if (!excecoes) return {};
  const { [propriedade]: _, ...resto } = excecoes;
  return Object.keys(resto).length ? { excecoes: resto } : {};
}

/** Uma peça da visão como fica na lista: sem a página nova (que vira quebra) e com as linhas no lugar das faixas. */
function pecaNaLista(b: BlocoDaAbertura): PecaDaAbertura {
  const { excecoes, ...resto } = b;
  const ex = sem(excecoes, PAGINA_NOVA);
  if (ehPagina(b.tipo)) {
    const { faixas, pdf } = b as FolhaMontada;
    return { tipo: b.tipo, ...(faixas ? { linhas: linhasDasFaixas(faixas) } : {}), ...(pdf ? { pdf } : {}), ...ex };
  }
  return { ...resto, ...ex } as PecaDaAbertura;
}

/**
 * A Abertura da visão (ou a de um arquivo até a 48) na lista do trabalho: as
 * peças na mesma ordem, com a quebra antes de cada uma que começa numa página
 * nova pelo modelo e pelo "só este", e o título repetido no fim. Sem
 * nenhuma peça e sem "só este" no título repetido, a lista fica vazia (o
 * trabalho é só o texto, e vale o modelo), como o leitor do arquivo a deixa.
 */
export function listaDaAbertura(blocos: readonly BlocoDaAbertura[], tituloRepetido: TituloRepetidoNaTela, modelo: ModeloResolvido, tipoDoTrabalho?: TipoDeTrabalho): BlocoNaAbertura[] {
  const lista: BlocoNaAbertura[] = [];
  blocos.forEach((b, i) => {
    if (i > 0 && comecaEmPaginaNovaNaAbertura(modelo, b.tipo, b.excecoes, tipoDoTrabalho)) lista.push({ tipo: "quebra" });
    lista.push(pecaNaLista(b));
  });
  if (!lista.length && !tituloRepetido?.excecoes) return lista;
  lista.push(tituloRepetido?.excecoes ? { ...TITULO_REPETIDO, excecoes: tituloRepetido.excecoes } : { ...TITULO_REPETIDO });
  return lista;
}

/** Uma peça da lista como as telas de hoje a mostram, com o "só este: página nova" quando a quebra foge da norma. */
function pecaNaTela(b: PecaDaAbertura, quebraAntes: boolean | undefined, modelo: ModeloResolvido, dados: DadosDoTrabalho | undefined): BlocoDaAbertura {
  let ex = b.excecoes;
  if (quebraAntes !== undefined && PODEM_FICAR_SEM_PAGINA_NOVA.has(b.tipo) && quebraAntes !== comecaEmPaginaNovaNaAbertura(modelo, b.tipo, undefined, dados?.tipo)) {
    ex = { ...ex, [PAGINA_NOVA]: quebraAntes ? "sim" : "não" };
  }
  if (ehPagina(b.tipo)) {
    const { linhas, pdf } = b as { linhas?: Parameters<typeof faixasDasLinhas>[2]; pdf?: string };
    return { tipo: b.tipo, ...(linhas ? { faixas: faixasDasLinhas(modelo, b.tipo, linhas, dados) } : {}), ...(pdf ? { pdf } : {}), ...(ex ? { excecoes: ex } : {}) };
  }
  const { excecoes: _, ...resto } = b;
  return { ...resto, ...(ex ? { excecoes: ex } : {}) } as BlocoDaAbertura;
}

/** A Abertura do trabalho como as telas de hoje a mostram, e o "só este" do título repetido. */
export function aberturaNaTela(doc: Pick<Documento, "blocos" | "guardados" | "semIdentificacao" | "dados">, modelo: ModeloResolvido): { abertura: Abertura; tituloRepetido: TituloRepetidoNaTela } {
  const blocos: BlocoDaAbertura[] = [];
  let quebraAntes = false;
  let tituloRepetido: TituloRepetido | undefined;
  for (const b of aberturaDe(doc)) {
    if (b.tipo === "quebra") quebraAntes = true;
    else if (ehTituloRepetido(b)) tituloRepetido = b;
    else {
      blocos.push(pecaNaTela(b, blocos.length ? quebraAntes : undefined, modelo, doc.dados));
      quebraAntes = false;
    }
  }
  return {
    abertura: { blocos, guardados: doc.guardados ?? [], semIdentificacao: !!doc.semIdentificacao },
    tituloRepetido: tituloRepetido?.excecoes ? { excecoes: tituloRepetido.excecoes } : undefined,
  };
}

/** O documento com a Abertura que as telas de hoje mudaram (o texto fica). */
export function comAberturaDaTela<D extends Pick<Documento, "blocos" | "guardados" | "semIdentificacao"> & { dados?: DadosDoTrabalho }>(doc: D, abertura: Abertura, tituloRepetido: TituloRepetidoNaTela, modelo: ModeloResolvido): D {
  const { guardados: _g, semIdentificacao: _s, ...resto } = doc;
  return {
    ...comAbertura(resto as D, listaDaAbertura(abertura.blocos, tituloRepetido, modelo, doc.dados?.tipo)),
    ...(abertura.guardados.length ? { guardados: abertura.guardados } : {}),
    ...(abertura.semIdentificacao ? { semIdentificacao: true as const } : {}),
  };
}

/** O documento das telas de hoje: a Abertura da visão na lista, antes do texto do editor. */
export function documentoDaTela(base: Omit<Documento, "blocos" | "guardados" | "semIdentificacao">, abertura: Abertura, tituloRepetido: TituloRepetidoNaTela, texto: Bloco[], modelo: ModeloResolvido): Documento {
  return {
    ...base,
    blocos: [...listaDaAbertura(abertura.blocos, tituloRepetido, modelo, base.dados?.tipo), ...texto],
    ...(abertura.guardados.length ? { guardados: abertura.guardados } : {}),
    ...(abertura.semIdentificacao ? { semIdentificacao: true as const } : {}),
  };
}

/**
 * Um documento na forma de até a versão 48 do formato: a Abertura à parte (a
 * visão), o "só este" do título repetido à parte e o texto em blocos. É a forma
 * dos documentos de prova (scripts/) e de muitos testes, escritos antes da
 * R3g-1; naListaDoTrabalho o passa para a lista, como a conversão dos arquivos.
 */
export interface DocumentoDeAntes extends Omit<Documento, "blocos" | "guardados" | "semIdentificacao"> {
  abertura: Abertura;
  tituloRepetido?: { excecoes?: Excecoes };
  blocos: Bloco[];
}

/**
 * Um documento da forma de antes na lista do trabalho, como a conversão de um
 * arquivo até a 48 (arquivos/formato.ts): as peças na ordem da norma, as
 * quebras pelo modelo e pelo "só este", o título repetido no fim da Abertura.
 */
export function naListaDoTrabalho(d: DocumentoDeAntes, modelo: ModeloResolvido): Documento {
  const { abertura, tituloRepetido, blocos, ...resto } = d;
  return documentoDaTela(resto, { ...abertura, blocos: ordenarAbertura(abertura.blocos) }, tituloRepetido, blocos, modelo);
}

/** Um trabalho: o documento, a cópia do modelo e as escolhas de cada modelo (como em arquivos/formato.ts). */
interface TrabalhoComModelo {
  documento: Documento;
  modelo: ModeloResolvido;
  ajustes: Record<string, Record<string, string>>;
}

/** A Abertura de um trabalho como as telas de hoje a mostram, com o modelo do trabalho e as escolhas dele. */
export function aberturaDoTrabalho(t: TrabalhoComModelo): { abertura: Abertura; tituloRepetido: TituloRepetidoNaTela } {
  return aberturaNaTela(t.documento, modeloComAjustes(t.modelo, t.ajustes));
}

/** O trabalho com a Abertura mudada como as telas de hoje a mudam (o texto fica). */
export function comAberturaDoTrabalho<T extends TrabalhoComModelo>(t: T, abertura: Abertura, tituloRepetido: TituloRepetidoNaTela = aberturaDoTrabalho(t).tituloRepetido): T {
  return { ...t, documento: comAberturaDaTela(t.documento, abertura, tituloRepetido, modeloComAjustes(t.modelo, t.ajustes)) };
}
