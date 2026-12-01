// O arquivo de um modelo da pessoa (parte 4a-2, decisões 4 e 6): um arquivo
// .apudmodelo na pasta Documentos\Apud\Modelos (escolha do Francisco,
// 01/12/2026). É o mesmo arquivo que se manda para outra pessoa: a 4a-3 põe
// nele o estilo CSL importado, e a 4a-4, as imagens (o logo) e os modelos de
// cima que não vêm no Apud.
//
// Um modelo da pessoa guarda só o que muda em relação ao modelo de onde vem
// ("Em branco + diferenças", como os que vêm no Apud), preso à revisão dele.
// Os que vêm no Apud são texto (modelos/*.txt); o da pessoa é JSON, como a
// cópia do modelo no .apud (modelos/arquivo.ts), porque é o Apud que o
// escreve, pelas telas (4b):
//
//   {
//     "formato": "apud-modelo",
//     "versao": 1,
//     "modelo": {
//       "id": "m-3f9a2c1d7b40", "nome": "APA – Revista X", "revisao": 1,
//       "dataDaRevisao": "01/12/2026", "notaDaRevisao": "Feito a partir de APA 7 (revisão 17).",
//       "herdaDe": { "id": "apa", "nome": "APA", "versao": "7", "revisao": 17 },
//       "citacoesDe": { ... },            (só com a peça trocável das citações)
//       "valores": { "texto": { "fonte": { "valor": "Arial", "origem": "Normas da Revista X" } } },
//       "atalhos": { },
//       "notas": { "texto": "comentário da seção" }
//     }
//   }
//
// O código ("id") é do modelo e não muda quando ele é renomeado: é por ele
// que os modelos de baixo e os trabalhos o acham. Cada valor é lido de novo
// pelo tipo da propriedade, e um arquivo estragado, ou de um Apud mais novo,
// é recusado com o motivo, sem ser alterado.

import { regraDeCitacao } from "./citacoes";
import { identificacaoDoArquivo, identificacaoParaArquivo, valoresDoArquivo, valoresParaArquivo } from "./arquivo";
import { caminho, elementoPeloId } from "./elementos";
import type { IdentificacaoDoModelo, Modelo, ModeloResolvido, ReferenciaAModelo, ValoresPorElemento } from "./tipos";

/** A extensão do arquivo de modelo (escolha do Francisco, 01/12/2026). */
export const EXTENSAO_DO_MODELO = ".apudmodelo";

/** A versão do formato do arquivo de modelo. Sobe quando o formato mudar. */
export const VERSAO_DO_ARQUIVO_DE_MODELO = 1;

/** O código de um modelo da pessoa: "m-" e 12 letras e números. */
const CODIGO = /^m-[a-z0-9]{6,32}$/;

type Json = Record<string, unknown>;
const objeto = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** Um código novo para um modelo da pessoa, como "m-3f9a2c1d7b40". */
export function novoCodigoDeModelo(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `m-${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** É o código de um modelo da pessoa (e não o de um que vem no Apud, tirado do nome). */
export const ehCodigoDaPessoa = (id: string) => CODIGO.test(id);

/** A referência a um modelo (para "herda de" e "citações de"), presa à revisão de agora. */
export function referenciaA(id: IdentificacaoDoModelo): ReferenciaAModelo {
  return { id: id.id, nome: id.nome, ...(id.versao ? { versao: id.versao } : {}), revisao: id.revisao };
}

/** O texto do arquivo .apudmodelo de um modelo da pessoa. */
export function escreverArquivoDeModelo(m: Modelo): string {
  const notas = Object.fromEntries(m.notasDosElementos);
  const arquivo = {
    formato: "apud-modelo",
    versao: VERSAO_DO_ARQUIVO_DE_MODELO,
    modelo: {
      ...identificacaoParaArquivo(m.identificacao),
      valores: valoresParaArquivo(m.diferencas, false),
      atalhos: valoresParaArquivo(m.atalhos, false),
      ...(Object.keys(notas).length ? { notas } : {}),
    },
  };
  return JSON.stringify(arquivo, null, 2) + "\n";
}

export type LeituraDoModelo = { ok: true; modelo: Modelo } | { ok: false; erro: string };

/**
 * Lê e confere o arquivo de um modelo da pessoa. Confere o formato, a versão,
 * a ficha (o código, o nome, a revisão e de onde ele vem) e cada valor, pelo
 * tipo da propriedade. A cadeia (se o modelo de cima existe e em que
 * revisão está) é conferida junto com os outros modelos (conferirModelos).
 */
export function lerArquivoDeModelo(texto: string): LeituraDoModelo {
  let dados: unknown;
  try {
    dados = JSON.parse(texto.replace(/^﻿/, ""));
  } catch {
    return { ok: false, erro: "o arquivo do modelo está estragado (o texto está incompleto ou foi alterado)" };
  }
  if (!objeto(dados) || dados.formato !== "apud-modelo") return { ok: false, erro: "o arquivo não é um modelo do Apud" };
  if (typeof dados.versao !== "number" || !Number.isInteger(dados.versao) || dados.versao < 1) return { ok: false, erro: "falta a versão do arquivo do modelo" };
  if (dados.versao > VERSAO_DO_ARQUIVO_DE_MODELO) return { ok: false, erro: "este modelo foi feito numa versão mais nova do Apud. Atualize o Apud para usá-lo" };
  const m = dados.modelo;
  const identificacao = identificacaoDoArquivo(m);
  if (!identificacao || !objeto(m)) return { ok: false, erro: "a ficha do modelo está estragada (o código, o nome, a revisão ou de onde ele vem)" };
  if (!ehCodigoDaPessoa(identificacao.id)) return { ok: false, erro: `o código do modelo (${identificacao.id}) está estragado` };
  if (!identificacao.nome.trim()) return { ok: false, erro: "o modelo está sem nome" };
  if (!Number.isInteger(identificacao.revisao) || identificacao.revisao < 1) return { ok: false, erro: "a revisão do modelo precisa ser um número inteiro, como 1, 2 ou 3" };
  if (!dataValida(identificacao.dataDaRevisao)) return { ok: false, erro: "a data da revisão do modelo precisa estar no formato dia/mês/ano" };
  // Todo modelo da pessoa vem de outro: "criar do zero" é partir do Em branco (decisão 3).
  if (!identificacao.herdaDe) return { ok: false, erro: "o modelo não diz de qual modelo ele vem" };
  const nome = identificacao.nome;
  // Um elemento que este Apud não conhece (mesmo sem valores) é sinal de um arquivo de outro Apud ou estragado.
  for (const grupo of [m.valores, m.atalhos]) {
    const desconhecido = objeto(grupo) ? Object.keys(grupo).find((el) => !elementoPeloId(el)) : undefined;
    if (desconhecido) return { ok: false, erro: `o modelo está estragado: o elemento “${desconhecido}” não existe neste Apud` };
  }
  const diferencas = valoresDoArquivo(m.valores, false, nome);
  if (typeof diferencas === "string") return { ok: false, erro: `o modelo está estragado: ${diferencas}` };
  const atalhos = valoresDoArquivo(m.atalhos, true, nome);
  if (typeof atalhos === "string") return { ok: false, erro: `o modelo está estragado: ${atalhos}` };
  const problema = conferirValores(diferencas);
  if (problema) return { ok: false, erro: `o modelo está estragado: ${problema}` };
  const notasDosElementos = new Map<string, string>();
  if (m.notas !== undefined) {
    if (!objeto(m.notas)) return { ok: false, erro: "o modelo está estragado: os comentários das seções" };
    for (const [el, nota] of Object.entries(m.notas)) {
      if (typeof nota !== "string" || !elementoPeloId(el)) return { ok: false, erro: `o modelo está estragado: o comentário de “${el}”` };
      notasDosElementos.set(el, nota);
    }
  }
  return { ok: true, modelo: { identificacao, diferencas, atalhos, notasDosElementos } };
}

/**
 * O que a conferência dos modelos em texto também confere, valor por valor:
 * uma escolha tem o valor entre as opções, e uma regra de citação com efeito
 * não fica "desligada" (5a-3).
 */
function conferirValores(valores: ValoresPorElemento): string | undefined {
  for (const [el, props] of valores) {
    for (const [nome, v] of props) {
      if (v.situacao.tipo === "escolha" && !v.situacao.opcoes.includes(v.texto)) return `o valor “${v.texto}” de “${nome}” em “${caminho(el)}” não está entre as opções da escolha`;
      if (el === "citacoes" && v.situacao.tipo === "desligada" && regraDeCitacao(nome)?.aplicada) return `“${nome}” tem efeito nas citações e não pode ficar desligada`;
    }
  }
  return undefined;
}

function dataValida(texto: string): boolean {
  const partes = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!partes) return false;
  const [dia, mes, ano] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

/** "01/12/2026": a data de hoje, como os modelos escrevem. */
export function dataDeHoje(agora = new Date()): string {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${dois(agora.getDate())}/${dois(agora.getMonth() + 1)}/${agora.getFullYear()}`;
}

// ---------------------------------------------------------------------------
// Fazer um modelo a partir de outro (decisão 4)

export interface OpcoesDoModeloNovo {
  /** As diferenças em relação ao modelo de onde ele vem (sem nada, uma cópia). */
  diferencas?: ValoresPorElemento;
  atalhos?: ValoresPorElemento;
  /** O modelo de onde vêm as citações (a peça trocável, decisão 12). */
  citacoesDe?: ModeloResolvido;
  nota?: string;
  data?: string;
  codigo?: string;
}

/**
 * Um modelo da pessoa novo, feito a partir de outro (decisão 4: APA › revista
 * › cópia da pessoa), preso à revisão de agora do modelo de cima. Os valores
 * passam a dizer que vêm do modelo novo.
 */
export function modeloAPartirDe(base: ModeloResolvido, nome: string, opcoes: OpcoesDoModeloNovo = {}): Modelo {
  const de = base.identificacao;
  const comNome = (v: ValoresPorElemento | undefined): ValoresPorElemento =>
    new Map([...(v ?? new Map())].map(([el, props]) => [el, new Map([...props].map(([p, x]) => [p, { ...x, de: nome }]))]));
  return {
    identificacao: {
      id: opcoes.codigo ?? novoCodigoDeModelo(),
      nome,
      revisao: 1,
      dataDaRevisao: opcoes.data ?? dataDeHoje(),
      notaDaRevisao: opcoes.nota ?? `Feito a partir de ${de.nome}${de.versao ? ` ${de.versao}` : ""} (revisão ${de.revisao}).`,
      herdaDe: referenciaA(de),
      ...(opcoes.citacoesDe ? { citacoesDe: referenciaA(opcoes.citacoesDe.identificacao) } : {}),
    },
    diferencas: comNome(opcoes.diferencas),
    atalhos: comNome(opcoes.atalhos),
    notasDosElementos: new Map(),
  };
}

/** O modelo com uma revisão nova (a pessoa mudou alguma coisa nele, 4b): a revisão sobe, com a nota e a data. */
export function novaRevisao(m: Modelo, nota: string, data = dataDeHoje()): Modelo {
  return { ...m, identificacao: { ...m.identificacao, revisao: m.identificacao.revisao + 1, dataDaRevisao: data, notaDaRevisao: nota } };
}

/** O modelo com outro nome. O código fica, e os modelos de baixo e os trabalhos continuam achando o modelo por ele. */
export function renomearModelo(m: Modelo, nome: string): Modelo {
  const comNome = (v: ValoresPorElemento): ValoresPorElemento => new Map([...v].map(([el, props]) => [el, new Map([...props].map(([p, x]) => [p, { ...x, de: nome }]))]));
  return { ...m, identificacao: { ...m.identificacao, nome }, diferencas: comNome(m.diferencas), atalhos: comNome(m.atalhos) };
}

/** O modelo com as citações vindo de outro (a peça trocável), ou sem a peça (undefined). */
export function comCitacoesDe(m: Modelo, fonte: ModeloResolvido | undefined): Modelo {
  const { citacoesDe: _antiga, ...resto } = m.identificacao;
  return { ...m, identificacao: fonte ? { ...resto, citacoesDe: referenciaA(fonte.identificacao) } : resto };
}
