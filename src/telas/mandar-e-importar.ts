// Mandar e importar um modelo (parte 4b-3, decisão 6). As contas são da 4a-4
// (arquivoParaMandar, planejarImportacao, importarModelo); aqui ficam o que a
// galeria faz com elas: o nome do arquivo, as frases da janela de importar e o
// que dizer depois.

import type { PastaDeModelos } from "../arquivos/armazenamento";
import { EXTENSAO_DO_MODELO } from "../modelos/arquivo-de-modelo";
import type { Arquivo } from "../modelos/conferir";
import { arquivoParaMandar, modelosDeCima, type ModeloDaPessoa } from "../modelos/da-pessoa";
import { planejarImportacao, type PlanoDeImportacao, type ResultadoDoPlano } from "../modelos/importar";
import type { ModelosDisponiveis } from "./modelos-disponiveis";

/** O arquivo é de modelo do Apud (pela extensão, sem ligar para maiúsculas, como o Windows). */
export function ehArquivoDeModelo(nome: string): boolean {
  return nome.toLowerCase().endsWith(EXTENSAO_DO_MODELO);
}

/** O que a pessoa precisa saber depois de mandar: onde o arquivo ficou e o que foi junto. */
export interface ModeloMandado {
  onde: string;
  /** Os nomes dos modelos de cima que foram no mesmo arquivo (o modelo vem deles). */
  juntos: string[];
}

/**
 * Pergunta onde salvar e grava o arquivo do modelo, com os modelos da pessoa de
 * onde ele vem. Nulo se a pessoa cancelou a janela do Windows.
 */
export async function mandarModelo(m: ModeloDaPessoa, todos: ModeloDaPessoa[], pasta: Pick<PastaDeModelos, "mandar">): Promise<ModeloMandado | null> {
  if (!m.modelo || !m.resolvido) throw new Error("este modelo não pôde ser lido, e por isso não dá para mandá-lo");
  const texto = arquivoParaMandar(m.modelo, todos);
  const onde = await pasta.mandar(`${m.modelo.identificacao.nome}${EXTENSAO_DO_MODELO}`, texto);
  if (onde === null) return null;
  return { onde, juntos: modelosDeCima(m.modelo, todos).map((c) => c.identificacao.nome) };
}

/** A frase do aviso depois de mandar. */
export function avisoDeMandado(nome: string, feito: ModeloMandado): string {
  const junto = feito.juntos.length
    ? ` Foi junto ${feito.juntos.length === 1 ? "o modelo" : "os modelos"} ${feito.juntos.map((j) => `“${j}”`).join(", ")}, de onde ele vem.`
    : "";
  return `O arquivo do modelo “${nome}” foi salvo em ${feito.onde}.${junto}`;
}

/** Confere o texto de um arquivo recebido contra os modelos que a pessoa tem. Nada é gravado. */
export function planoDaImportacao(texto: string, doApud: Arquivo[], disponiveis: Pick<ModelosDisponiveis, "arquivos">, atualizar: boolean): ResultadoDoPlano {
  return planejarImportacao(texto, doApud, disponiveis.arquivos, { atualizar });
}

/** O que a janela de importar conta sobre o plano. */
export interface ResumoDoPlano {
  /** O nome do modelo que a pessoa importou. */
  nome: string;
  /** Os modelos que vão entrar na pasta (novos e cópias), com o nome que terão. */
  entram: string[];
  /** Os modelos da pessoa que vão passar para a revisão do arquivo. */
  atualizam: Array<{ nome: string; de: number; para: number }>;
  /** Os que ela já tem, iguais. */
  jaTem: string[];
  /** Não há nada a gravar: ela já tem tudo, igual. */
  nadaMuda: boolean;
}

export function resumoDoPlano(plano: PlanoDeImportacao): ResumoDoPlano {
  const todos = [...plano.deCima, plano.principal];
  const entram = todos.filter((d) => d.acao.tipo === "novo" || d.acao.tipo === "copia").map((d) => d.final.identificacao.nome);
  const atualizam = todos.flatMap((d) =>
    d.acao.tipo === "atualizar" ? [{ nome: d.recebido.identificacao.nome, de: d.acao.revisaoNaPasta, para: d.recebido.identificacao.revisao }] : [],
  );
  const jaTem = todos.filter((d) => d.acao.tipo === "jaTem").map((d) => d.recebido.identificacao.nome);
  return { nome: plano.principal.recebido.identificacao.nome, entram, atualizam, jaTem, nadaMuda: entram.length === 0 && atualizam.length === 0 };
}

/** A frase do aviso depois de importar. */
export function avisoDeImportado(plano: PlanoDeImportacao): string {
  const r = resumoDoPlano(plano);
  if (r.nadaMuda) return `Você já tinha o modelo “${r.nome}”, igual a este: nada mudou.`;
  const partes: string[] = [];
  if (r.entram.length) partes.push(r.entram.length === 1 ? `“${r.entram[0]}” entrou nos seus modelos` : `${r.entram.map((n) => `“${n}”`).join(", ")} entraram nos seus modelos`);
  if (r.atualizam.length) partes.push(r.atualizam.map((a) => `“${a.nome}” passou para a revisão ${a.para}`).join(", "));
  const frase = partes.join("; ");
  return `${frase[0].toUpperCase()}${frase.slice(1)}.`;
}
