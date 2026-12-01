// Os modelos da pessoa (parte 4a-2, decisão 4): os arquivos .apudmodelo da
// pasta Documentos\Apud\Modelos, conferidos junto com os modelos que vêm no
// Apud, em vários níveis (APA › revista › cópia da pessoa), cada um preso à
// revisão do modelo de cima.
//
// Este módulo é conta pura (sem tela e sem disco): recebe os textos dos
// arquivos e devolve os modelos conferidos e somados. Quem lê a pasta é
// lerPastaDeModelos, com a pasta do programa ou a da prévia
// (arquivos/armazenamento.ts, pastaDeModelos). As telas são da 4b.

import type { ArquivoNaPasta } from "../arquivos/armazenamento";
import { modeloAPartirDe } from "./arquivo-de-modelo";
import { camadaDosAjustes } from "./ajustes";
import { conferirModelos, type Arquivo, type ResultadoDaConferencia } from "./conferir";
import type { Mensagem, Modelo, ModeloResolvido } from "./tipos";

/** Um modelo da pessoa conferido: o arquivo, o que ele escreve e, sem erros, ele somado aos de cima. */
export interface ModeloDaPessoa {
  /** O nome do arquivo na pasta ("APA – Revista X.apudmodelo"). */
  arquivo: string;
  mensagens: Mensagem[];
  /** Só quando o arquivo foi lido: o que o modelo escreve. */
  modelo?: Modelo;
  /** Só quando o modelo e todos os de cima não têm erros: o modelo pronto para um trabalho. */
  resolvido?: ModeloResolvido;
}

/**
 * Confere os modelos da pessoa junto com os que vêm no Apud (os textos de
 * modelos/*.txt: `doApud`). Um modelo da pessoa pode vir de outro da pessoa,
 * em quantos níveis for, e as citações podem vir de qualquer um ("citações
 * de", decisão 12). Devolve um resultado por arquivo da pessoa, na ordem.
 */
export function conferirModelosDaPessoa(doApud: Arquivo[], daPessoa: Arquivo[]): ModeloDaPessoa[] {
  return conferirModelos(doApud, daPessoa)
    .filter((r): r is ResultadoDaConferencia & { daPessoa: true } => !!r.daPessoa)
    .map((r) => ({ arquivo: r.arquivo, mensagens: r.mensagens, ...(r.modelo ? { modelo: r.modelo } : {}), ...(r.resolvido ? { resolvido: r.resolvido } : {}) }));
}

/** O modelo da pessoa pelo código (o que fica guardado nos trabalhos e nos modelos de baixo). */
export function modeloDaPessoaPeloCodigo(modelos: ModeloDaPessoa[], codigo: string): ModeloDaPessoa | undefined {
  return modelos.find((m) => m.modelo?.identificacao.id === codigo);
}

/**
 * Os arquivos da pasta dos modelos, prontos para conferir. Um arquivo que não
 * pôde ser lido entra com o erro, para a tela mostrar (nada some em silêncio).
 */
export async function lerPastaDeModelos(pasta: { listar(): Promise<ArquivoNaPasta[]> }): Promise<{ arquivos: Arquivo[]; ilegiveis: Array<{ arquivo: string; erro: string }> }> {
  const lista = await pasta.listar();
  return {
    arquivos: lista.filter((a) => a.conteudo !== undefined).map((a) => ({ nome: a.arquivo, conteudo: a.conteudo! })),
    ilegiveis: lista.filter((a) => a.conteudo === undefined).map((a) => ({ arquivo: a.arquivo, erro: a.erro ?? "não consegui ler o arquivo" })),
  };
}

/**
 * "Salvar como modelo" (4b) por dentro: as escolhas do trabalho viram um
 * modelo da pessoa, feito a partir do modelo do trabalho. Uma escolha que não
 * vale volta como erro, e nada é feito.
 */
export function modeloDoTrabalho(
  base: ModeloResolvido,
  ajustes: Record<string, string>,
  nome: string,
  opcoes: { data?: string; codigo?: string } = {},
): { modelo?: Modelo; mensagens: Mensagem[] } {
  const { camada, mensagens } = camadaDosAjustes(base, ajustes);
  if (!camada) return { mensagens };
  return { modelo: modeloAPartirDe(base, nome, { ...camada, ...opcoes }), mensagens };
}
