// "Exportar tudo…" (R15f): um arquivo só com todas as páginas de anotações, as etiquetas e os dados das obras que têm uma ou
// outra, para levar a outro computador. "Importar…" o soma ao que há lá (somar.ts). É texto (JSON), como os outros.
//
// As páginas, as etiquetas e as obras vão na forma dos arquivos de sempre, e o arquivo diz a versão de cada uma: quem lê usa os
// leitores de sempre, com as conversões deles. Nada que não abra inteiro é aceito pela metade.

import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "../biblioteca/arquivo";
import type { Biblioteca, ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { escreverEtiquetas, escreverPagina, lerEtiquetas, lerPagina, VERSAO_DAS_ANOTACOES, VERSAO_DAS_ETIQUETAS, type Leitura, type MotivoDeNaoAbrir } from "./arquivo";
import type { Anotacoes, Etiquetas, PaginaDeAnotacoes } from "./modelo";
import { obrasDasAnotacoes } from "./mudancas";

/**
 * A versão do arquivo.
 *   1. Parte R15f: a primeira.
 */
export const VERSAO_DO_ARQUIVO_DE_TUDO = 1;
/** Diferente da de uma página só (.apudanotacoes): uma pessoa que visse as duas não saberia qual abrir. */
export const EXTENSAO_DO_ARQUIVO_DE_TUDO = ".apudnotas";
const FORMATO = "apud-todas-as-anotacoes";

export interface TodasAsAnotacoes {
  paginas: PaginaDeAnotacoes[];
  etiquetas: Etiquetas;
  /** As obras com página ou etiqueta, e as que as anotações citam. Sem os trabalhos de onde vieram: são deste computador. */
  obras: ObraDaBiblioteca[];
}

/** `dia`: "2026-12-24", no relógio da pessoa. */
export const nomeDoArquivoDeTudo = (dia: string): string => `Anotações do Apud (${dia})${EXTENSAO_DO_ARQUIVO_DE_TUDO}`;

/** O que vai no arquivo, sempre na mesma ordem: o mesmo conteúdo dá o mesmo arquivo. */
export function tudoParaExportar(a: Anotacoes, etiquetas: Etiquetas, b: Biblioteca): TodasAsAnotacoes {
  const usadas = new Set([...obrasDasAnotacoes(a), ...Object.keys(etiquetas.obras)]);
  return {
    paginas: [...a.values()].sort((x, y) => (x.codigo < y.codigo ? -1 : 1)),
    etiquetas: { lista: etiquetas.lista, obras: Object.fromEntries(Object.entries(etiquetas.obras).sort(([x], [y]) => (x < y ? -1 : 1))) },
    obras: b.obras.filter((o) => usadas.has(o.codigo)).map(({ origens: _origens, ...o }) => o),
  };
}

/** Não há página nem etiqueta: "Exportar tudo…" fica apagado. */
export const nadaParaExportar = (a: Anotacoes | null, etiquetas: Etiquetas | null): boolean => !a?.size && !etiquetas?.lista.length;

/** O texto do arquivo, já conferido. Lança o motivo se o programa não o abriria de novo. */
export function escreverTudo({ paginas, etiquetas, obras }: TodasAsAnotacoes): string {
  const semOComeco = (texto: string) => {
    const { formato: _formato, versao: _versao, ...resto } = JSON.parse(texto) as Record<string, unknown>;
    return resto;
  };
  const texto =
    JSON.stringify(
      {
        formato: FORMATO,
        versao: VERSAO_DO_ARQUIVO_DE_TUDO,
        versoes: { anotacoes: VERSAO_DAS_ANOTACOES, etiquetas: VERSAO_DAS_ETIQUETAS, biblioteca: VERSAO_DA_BIBLIOTECA },
        paginas: paginas.map((p) => semOComeco(escreverPagina(p))),
        etiquetas: semOComeco(escreverEtiquetas(etiquetas)),
        obras: semOComeco(escreverBiblioteca({ obras })).obras,
      },
      null,
      2,
    ) + "\n";
  const lido = lerTudo(texto);
  if (!lido.ok) throw new Error(`o arquivo não foi gravado: ${lido.erro}`);
  return texto;
}

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const versaoCerta = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1;

/** Lê e confere o arquivo inteiro: uma página estragada recusa o arquivo todo, e nada muda. */
export function lerTudo(conteudo: string): Leitura<TodasAsAnotacoes> {
  const nao = (motivo: MotivoDeNaoAbrir, erro: string) => ({ ok: false as const, motivo, erro });
  const maisNovo = nao("mais-novo", "foi exportado por uma versão mais nova do Apud Editor. Atualize o programa para usá-lo");
  let dados: unknown;
  try {
    dados = JSON.parse(conteudo.replace(/^\uFEFF/, ""));
  } catch {
    return nao("estragado", "o texto está incompleto ou foi alterado");
  }
  if (!objeto(dados) || dados.formato !== FORMATO) return nao("estragado", "o arquivo não é de anotações do Apud Editor");
  if (!versaoCerta(dados.versao)) return nao("estragado", "falta a versão do arquivo");
  if (dados.versao > VERSAO_DO_ARQUIVO_DE_TUDO) return maisNovo;
  const { versoes } = dados;
  if (!objeto(versoes) || !versaoCerta(versoes.anotacoes) || !versaoCerta(versoes.etiquetas) || !versaoCerta(versoes.biblioteca)) return nao("estragado", "falta a versão do que está no arquivo");
  if (versoes.anotacoes > VERSAO_DAS_ANOTACOES || versoes.etiquetas > VERSAO_DAS_ETIQUETAS || versoes.biblioteca > VERSAO_DA_BIBLIOTECA) return maisNovo;
  if (!Array.isArray(dados.paginas) || !objeto(dados.etiquetas) || !Array.isArray(dados.obras)) return nao("estragado", "falta uma parte do arquivo");

  const paginas: PaginaDeAnotacoes[] = [];
  const codigos = new Set<string>();
  for (const p of dados.paginas) {
    if (!objeto(p) || typeof p.codigo !== "string" || !p.codigo || codigos.has(p.codigo)) return nao("estragado", "uma página está estragada");
    codigos.add(p.codigo);
    const lida = lerPagina(JSON.stringify({ ...p, formato: "apud-anotacoes", versao: versoes.anotacoes }), p.codigo);
    if (!lida.ok) return nao(lida.motivo, `uma página está estragada: ${lida.erro}`);
    paginas.push(lida.valor);
  }
  const etiquetas = lerEtiquetas(JSON.stringify({ ...dados.etiquetas, formato: "apud-etiquetas", versao: versoes.etiquetas }));
  if (!etiquetas.ok) return nao(etiquetas.motivo, etiquetas.erro);
  const biblioteca = lerBiblioteca(JSON.stringify({ formato: "apud-biblioteca", versao: versoes.biblioteca, obras: dados.obras }));
  if (!biblioteca.ok) return nao("estragado", "as obras estão estragadas");
  return { ok: true, valor: { paginas, etiquetas: etiquetas.valor, obras: biblioteca.biblioteca.obras }, versaoDoArquivo: dados.versao };
}
