// Os arquivos das anotações (R15b), em Documentos\Apud\Arquivos do Apud\Anotações: uma página por arquivo
// ("<código>.apudanotacoes") e as etiquetas das obras num só ("Etiquetas.apudetiquetas"). São texto (JSON), legíveis em
// qualquer editor. O formato está em documentos/consulta/anotacoes.md.
//
// Como no .apud e na biblioteca, nada é "consertado" em silêncio: um arquivo estragado ou de um programa mais novo é recusado
// com o motivo, e ninguém grava por cima dele. E o que vai ser gravado é lido antes: um texto que o programa não abriria de
// novo nunca chega ao disco.

import { conferirLocalizador } from "../arquivos/formato";
import {
  CORES_DO_MARCA_TEXTO,
  MARCAS,
  TIPOS_DE_TEXTO,
  type BlocoDaAnotacao,
  type CitacaoAnotada,
  type ConteudoDoBloco,
  type DonoDaPagina,
  type Etiquetas,
  type NomeDaObra,
  type ObraDaAnotacao,
  type PaginaDeAnotacoes,
  type TextoDaAnotacao,
  type TrechoDaAnotacao,
} from "./modelo";

/**
 * A versão do arquivo de uma página.
 *   1. Parte R15b: a primeira.
 */
export const VERSAO_DAS_ANOTACOES = 1;
/**
 * A versão do arquivo das etiquetas.
 *   1. Parte R15b: a primeira.
 */
export const VERSAO_DAS_ETIQUETAS = 1;

export const EXTENSAO_DAS_ANOTACOES = ".apudanotacoes";
export const ARQUIVO_DAS_ETIQUETAS = "Etiquetas.apudetiquetas";

export const arquivoDaPagina = (codigo: string): string => codigo + EXTENSAO_DAS_ANOTACOES;

/** Por que um arquivo não abriu, para a tela dizer. */
export type MotivoDeNaoAbrir = "estragado" | "mais-novo" | "nao-leu";
export type Leitura<T> = { ok: true; valor: T; versaoDoArquivo: number } | { ok: false; motivo: MotivoDeNaoAbrir; erro: string };

// ---- escrever --------------------------------------------------------------------------------------------------------

const emTexto = (v: unknown): string => JSON.stringify(v, null, 2) + "\n";

/** O texto do arquivo de uma página, já conferido. Lança o motivo se o programa não o abriria de novo. */
export function escreverPagina(p: PaginaDeAnotacoes, versao = VERSAO_DAS_ANOTACOES): string {
  const { codigo, dono, criadaEm, mudadaEm, blocos } = p;
  const texto = emTexto({ formato: "apud-anotacoes", versao, codigo, dono, criadaEm, mudadaEm, blocos });
  const lida = lerPagina(texto, codigo, versao);
  if (!lida.ok) throw new Error(`a página de anotações não foi gravada: ${lida.erro}`);
  return texto;
}

export function escreverEtiquetas(e: Etiquetas): string {
  const texto = emTexto({ formato: "apud-etiquetas", versao: VERSAO_DAS_ETIQUETAS, etiquetas: e.lista, obras: e.obras });
  const lidas = lerEtiquetas(texto);
  if (!lidas.ok) throw new Error(`as etiquetas não foram gravadas: ${lidas.erro}`);
  return texto;
}

// ---- ler -------------------------------------------------------------------------------------------------------------

type Dados = Record<string, unknown>;
const objeto = (v: unknown): v is Dados => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown): v is string => typeof v === "string";
const comTexto = (v: unknown): v is string => typeof v === "string" && v !== "";
const umDe = <T extends string>(lista: readonly T[], v: unknown): v is T => (lista as readonly unknown[]).includes(v);

/** O que não está certo num arquivo para tudo: a leitura dele não chega a devolver nada pela metade. */
class Estragado extends Error {}
const exigir: (certo: unknown, o_que: string) => asserts certo = (certo, o_que) => {
  if (!certo) throw new Estragado(o_que);
};

function conferirTexto(v: unknown): TextoDaAnotacao {
  exigir(Array.isArray(v), "um texto está estragado");
  return v.map((t): TrechoDaAnotacao => {
    exigir(objeto(t) && texto(t.texto), "um texto está estragado");
    const saida: TrechoDaAnotacao = { texto: t.texto };
    if (t.marcas !== undefined) {
      exigir(Array.isArray(t.marcas) && t.marcas.every((m) => umDe(MARCAS, m)), "um texto tem uma marca que o programa não conhece");
      if (t.marcas.length) saida.marcas = MARCAS.filter((m) => (t.marcas as unknown[]).includes(m));
    }
    if (t.marcaTexto !== undefined) {
      exigir(umDe(CORES_DO_MARCA_TEXTO, t.marcaTexto), "um texto tem uma cor que o programa não conhece");
      saida.marcaTexto = t.marcaTexto;
    }
    return saida;
  });
}

function conferirNomeDaObra(v: unknown): NomeDaObra {
  exigir(objeto(v) && texto(v.autores) && texto(v.ano) && texto(v.titulo), "o nome de uma obra está estragado");
  return { autores: v.autores, ano: v.ano, titulo: v.titulo };
}

function conferirObra(v: unknown): ObraDaAnotacao {
  exigir(objeto(v) && comTexto(v.codigo), "uma obra está sem o código");
  return { codigo: v.codigo, nome: conferirNomeDaObra(v.nome) };
}

function conferirConteudo(v: Dados): ConteudoDoBloco {
  if (umDe(TIPOS_DE_TEXTO, v.tipo)) return { tipo: v.tipo, texto: conferirTexto(v.texto) };
  if (v.tipo === "tarefa") {
    exigir(typeof v.feita === "boolean", "uma tarefa não diz se está feita");
    return { tipo: "tarefa", feita: v.feita, texto: conferirTexto(v.texto) };
  }
  exigir(v.tipo === "citacao", "um bloco é de um tipo que o programa não conhece");
  const citacao: CitacaoAnotada = { tipo: "citacao", trecho: conferirTexto(v.trecho) };
  if (v.localizador !== undefined) {
    const l = conferirLocalizador(v.localizador);
    exigir(l, "a página de uma citação está estragada");
    citacao.localizador = l;
  }
  if (v.comentario !== undefined) citacao.comentario = conferirTexto(v.comentario);
  if (v.original !== undefined) {
    exigir(texto(v.original), "a obra original de uma citação está estragada");
    citacao.original = v.original;
  }
  if (v.referenciaOriginal !== undefined) {
    exigir(comTexto(v.referenciaOriginal), "a obra original de uma citação está estragada");
    citacao.referenciaOriginal = v.referenciaOriginal;
  }
  return citacao;
}

function conferirBloco(v: unknown): BlocoDaAnotacao {
  exigir(objeto(v) && comTexto(v.codigo), "um bloco está sem o código");
  const codigo = v.codigo;
  if (v.tipo === "divisoria") return { codigo, tipo: "divisoria" };
  if (v.tipo === "aparece") {
    exigir(comTexto(v.anotacao) && objeto(v.copia), "a anotação de uma obra está estragada");
    return { codigo, tipo: "aparece", anotacao: v.anotacao, obra: conferirObra(v.obra), copia: conferirConteudo(v.copia) };
  }
  const saida: BlocoDaAnotacao = { codigo, ...conferirConteudo(v) };
  if (v.obra !== undefined) saida.obra = conferirObra(v.obra);
  if (v.soltaDe !== undefined) {
    exigir(comTexto(v.soltaDe), "um bloco está estragado");
    saida.soltaDe = v.soltaDe;
  }
  return saida;
}

function conferirDono(v: unknown): DonoDaPagina {
  exigir(objeto(v), "falta dizer de quem é a página");
  if (v.tipo === "obra") return { tipo: "obra", obra: conferirObra(v.obra) };
  if (v.tipo === "trabalho") {
    exigir(texto(v.criadoEm) && comTexto(v.arquivo) && texto(v.nome), "o trabalho da página está estragado");
    return { tipo: "trabalho", criadoEm: v.criadoEm, arquivo: v.arquivo, nome: v.nome };
  }
  exigir(v.tipo === "ninguem" && texto(v.titulo), "falta dizer de quem é a página");
  return { tipo: "ninguem", titulo: v.titulo };
}

/** O começo comum dos dois arquivos: o JSON, o formato e a versão. */
function abrir<T>(conteudo: string, formato: string, versaoDeHoje: number, conferir: (dados: Dados) => T): Leitura<T> {
  let dados: unknown;
  try {
    dados = JSON.parse(conteudo.replace(/^\uFEFF/, ""));
  } catch {
    return { ok: false, motivo: "estragado", erro: "o texto está incompleto ou foi alterado" };
  }
  if (!objeto(dados) || dados.formato !== formato) return { ok: false, motivo: "estragado", erro: "o arquivo não é de anotações do Apud Editor" };
  const versao = dados.versao;
  if (typeof versao !== "number" || !Number.isInteger(versao) || versao < 1) return { ok: false, motivo: "estragado", erro: "falta a versão do arquivo" };
  if (versao > versaoDeHoje) return { ok: false, motivo: "mais-novo", erro: "foi gravado por uma versão mais nova do Apud Editor. Atualize o programa para usá-lo" };
  try {
    return { ok: true, valor: conferir(dados), versaoDoArquivo: versao };
  } catch (e) {
    if (e instanceof Estragado) return { ok: false, motivo: "estragado", erro: e.message };
    throw e;
  }
}

/** Blocos que vêm de fora da loja (a área de transferência; R15c): conferidos como os de um arquivo. Nulo se não estão certos. */
export function lerBlocos(v: unknown): BlocoDaAnotacao[] | null {
  try {
    return Array.isArray(v) ? v.map(conferirBloco) : null;
  } catch (e) {
    if (e instanceof Estragado) return null;
    throw e;
  }
}

/** Lê e confere uma página. `codigo` é o do nome do arquivo: um arquivo copiado com outro nome não passa por duas páginas. */
export function lerPagina(conteudo: string, codigo: string, versaoDeHoje = VERSAO_DAS_ANOTACOES): Leitura<PaginaDeAnotacoes> {
  return abrir(conteudo, "apud-anotacoes", versaoDeHoje, (dados) => {
    exigir(dados.codigo === codigo, "o nome do arquivo não é o da página (parece uma cópia de outro)");
    exigir(texto(dados.criadaEm) && texto(dados.mudadaEm), "faltam as datas da página");
    exigir(Array.isArray(dados.blocos), "faltam os blocos da página");
    const blocos = dados.blocos.map(conferirBloco);
    exigir(new Set(blocos.map((b) => b.codigo)).size === blocos.length, "dois blocos têm o mesmo código");
    return { codigo, dono: conferirDono(dados.dono), criadaEm: dados.criadaEm, mudadaEm: dados.mudadaEm, blocos };
  });
}

export function lerEtiquetas(conteudo: string): Leitura<Etiquetas> {
  return abrir(conteudo, "apud-etiquetas", VERSAO_DAS_ETIQUETAS, (dados) => {
    exigir(Array.isArray(dados.etiquetas) && objeto(dados.obras), "falta a lista das etiquetas");
    const lista = dados.etiquetas.map((e) => {
      exigir(objeto(e) && comTexto(e.codigo) && comTexto(e.nome), "uma etiqueta está estragada");
      return { codigo: e.codigo, nome: e.nome };
    });
    const codigos = new Set(lista.map((e) => e.codigo));
    exigir(codigos.size === lista.length, "duas etiquetas têm o mesmo código");
    const obras: Etiquetas["obras"] = {};
    for (const [obra, dela] of Object.entries(dados.obras)) {
      exigir(obra && Array.isArray(dela) && dela.every((c) => codigos.has(c as string)), "as etiquetas de uma obra estão estragadas");
      if (dela.length) obras[obra] = [...new Set(dela as string[])];
    }
    return { lista, obras };
  });
}

/**
 * De que obra parece ser uma página que não abriu, se der para saber: sem isto, uma citação nova criaria outra página para a
 * mesma obra. O dono vem no começo do arquivo, e costuma estar lá mesmo quando o fim se perdeu.
 */
export function obraProvavel(conteudo: string | undefined): string | undefined {
  return conteudo && /"dono"\s*:\s*\{\s*"tipo"\s*:\s*"obra"\s*,\s*"obra"\s*:\s*\{\s*"codigo"\s*:\s*"([^"\\]+)"/.exec(conteudo)?.[1];
}
