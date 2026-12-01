// A galeria dos modelos (parte 4b-1): as contas das telas, sem tela e sem
// disco. O que cada cartão diz, o nome de uma cópia, o nome que um modelo
// novo pode ter, quem depende de um modelo antes de apagá-lo e duplicar.

import { fichaDoEstilo } from "../citacoes/estilo-importado";
import { dataDeHoje, novoCodigoDeModelo, renomearModelo } from "./arquivo-de-modelo";
import type { ModeloDaPessoa } from "./da-pessoa";
import { valorEfetivo } from "./herdar";
import type { Modelo, ModeloResolvido } from "./tipos";

/** O nome de um modelo com a versão da norma, como a pessoa conhece: "APA 7", "ABNT", "Revista X". */
export function nomeComVersao(id: { nome: string; versao?: string }): string {
  return id.versao ? `${id.nome} ${id.versao}` : id.nome;
}

/** O título do estilo importado de um modelo ("Psicologia Política"), ou undefined se ele usa um estilo do Apud. */
export function tituloDoEstiloImportado(m: ModeloResolvido): string | undefined {
  const nome = valorEfetivo(m, "citacoes", "estilo csl")?.texto;
  const estilo = nome ? m.estilos?.find((e) => e.nome === nome) : undefined;
  if (!estilo) return undefined;
  const ficha = fichaDoEstilo(estilo.conteudo);
  return typeof ficha === "string" ? nome : ficha.titulo;
}

/** As linhas pequenas de um cartão da galeria: de onde o modelo vem, as citações, o estilo, a logo e a revisão. */
export function linhasDoCartao(m: ModeloDaPessoa): string[] {
  const id = m.modelo?.identificacao;
  if (!id) return [];
  const linhas: string[] = [];
  if (id.herdaDe) linhas.push(`vem de ${nomeComVersao(id.herdaDe)}`);
  if (id.citacoesDe) linhas.push(`citações de ${nomeComVersao(id.citacoesDe)}`);
  const estilo = m.resolvido ? tituloDoEstiloImportado(m.resolvido) : undefined;
  if (estilo) linhas.push(`estilo da revista: ${estilo}`);
  if (m.resolvido?.dadosDaInstituicao?.logo) linhas.push("com a logo da instituição");
  linhas.push(`revisão ${id.revisao}, ${id.dataDaRevisao}`);
  return linhas;
}

/** O que um modelo do Apud é, numa linha, para o cartão. */
export function descricaoDoModeloDoApud(m: ModeloResolvido): string {
  const nome = m.identificacao.nome;
  if (!m.identificacao.herdaDe) return "Sem norma: valores neutros, que você muda depois.";
  if (nome === "ABNT") return "NBR 14724, 6023, 10520 e as demais.";
  if (nome === "APA") return "APA, 7ª edição.";
  return `Vem de ${nomeComVersao(m.identificacao.herdaDe)}.`;
}

/** O primeiro problema de um modelo da pessoa que não pode ser usado (com erros), ou undefined. */
export function problemaDoModelo(m: ModeloDaPessoa): string | undefined {
  if (m.resolvido) return undefined;
  return m.mensagens.find((x) => x.gravidade === "erro")?.texto ?? "não consegui ler este modelo";
}

const normalizar = (s: string) => s.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");

/**
 * O que impede um nome de modelo, ou undefined se ele serve. Um modelo da
 * pessoa não pode ter o nome de um modelo do Apud (a conferência recusa) nem
 * o de outro modelo dela: as escolhas dos trabalhos são guardadas pelo nome.
 */
export function problemaDoNome(nome: string, doApud: string[], daPessoa: string[], atual?: string): string | undefined {
  const n = normalizar(nome);
  if (!n) return "Escreva um nome para o modelo.";
  if (n.length > 80) return "Use um nome mais curto (até 80 letras).";
  if (doApud.some((x) => normalizar(x) === n)) return `“${nome.trim()}” é o nome de um modelo do Apud. Escolha outro nome.`;
  if (daPessoa.some((x) => normalizar(x) === n && (atual === undefined || normalizar(atual) !== n)))
    return `Você já tem um modelo chamado “${nome.trim()}”. Escolha outro nome.`;
  return undefined;
}

/** "X (cópia)", ou "X (cópia 2)" se já existir, e assim por diante. */
export function nomeDaCopia(nome: string, existentes: string[]): string {
  const ocupado = (n: string) => existentes.some((x) => normalizar(x) === normalizar(n));
  const base = `${nome} (cópia)`;
  if (!ocupado(base)) return base;
  for (let i = 2; ; i++) if (!ocupado(`${nome} (cópia ${i})`)) return `${nome} (cópia ${i})`;
}

/**
 * A cópia de um modelo da pessoa: outro código, o nome novo e a revisão 1,
 * vindo do mesmo modelo de cima (e com as citações do mesmo). Os valores, os
 * estilos e os dados da instituição vão iguais.
 */
export function duplicarModelo(m: Modelo, nome: string, opcoes: { codigo?: string; data?: string } = {}): Modelo {
  const copia = renomearModelo(m, nome);
  return {
    ...copia,
    identificacao: {
      ...copia.identificacao,
      id: opcoes.codigo ?? novoCodigoDeModelo(),
      revisao: 1,
      dataDaRevisao: opcoes.data ?? dataDeHoje(),
      notaDaRevisao: `Cópia de ${m.identificacao.nome} (revisão ${m.identificacao.revisao}).`,
    },
  };
}

/**
 * Os modelos da pessoa que vêm de um modelo (herdam dele ou tiram dele as
 * citações), para a galeria recusar apagá-lo: os de baixo quebrariam.
 */
export function quemDependeDe(codigo: string, daPessoa: ModeloDaPessoa[]): string[] {
  return daPessoa
    .filter((m) => m.modelo && m.modelo.identificacao.id !== codigo)
    .filter((m) => m.modelo!.identificacao.herdaDe?.id === codigo || m.modelo!.identificacao.citacoesDe?.id === codigo)
    .map((m) => m.modelo!.identificacao.nome);
}

/** Uma opção do seletor de modelo do trabalho (cabeçalho, menu Modelo e Configurações). */
export interface OpcaoDeModelo {
  /** O código do modelo (o dos modelos do Apud é tirado do nome). */
  id: string;
  nome: string;
  grupo: "apud" | "pessoa";
  modelo: ModeloResolvido;
}

/**
 * As opções do seletor de modelo: os do Apud e os da pessoa que podem ser
 * usados (sem erros), em ordem de nome. Os da pessoa com erro ficam de fora
 * (a galeria mostra o problema).
 */
export function opcoesDeModelo(doApud: ModeloResolvido[], daPessoa: ModeloDaPessoa[]): OpcaoDeModelo[] {
  const daPessoaProntos = daPessoa
    .flatMap((m) => (m.resolvido ? [m.resolvido] : []))
    .sort((a, b) => a.identificacao.nome.localeCompare(b.identificacao.nome, "pt-BR"));
  return [
    ...doApud.map((m) => ({ id: m.identificacao.id, nome: m.identificacao.nome, grupo: "apud" as const, modelo: m })),
    ...daPessoaProntos.map((m) => ({ id: m.identificacao.id, nome: m.identificacao.nome, grupo: "pessoa" as const, modelo: m })),
  ];
}
