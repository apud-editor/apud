// Cadastrar pelo endereço de uma página (5f-5b): o Apud lê a página, vê o que ela declara (pagina.ts) e abre o
// formulário para a pessoa conferir. Nada é salvo aqui.
//
// - A página traz um DOI: os dados vêm do Crossref pelo DOI (são melhores); o endereço colado fica na obra.
// - Só um ISBN (e não é um artigo): a busca pelo ISBN (BrasilAPI e Open Library).
// - Senão: a obra sai dos dados da própria página, com o aviso do que ela não trouxe.
// A rede é a de sempre (rede.ts): no programa, passa pelo Rust.

import type { Data, Referencia, TipoDeReferencia } from "../documento/modelo";
import { novoIdDeReferencia } from "../documento/modelo";
import { igualEntre } from "../biblioteca/mesma-obra";
import { buscarPorDoi, type Consultador, type DesfechoDaBusca } from "./buscaDoi";
import { buscarPorIsbn } from "./buscaIsbn";
import { AVISO_DO_TITULO_EM_MAIUSCULAS, AVISO_DOS_NOMES_EM_MAIUSCULAS, autorDoNome } from "./isbn";
import { estaTodoEmMaiusculas } from "./crossref";
import { lerDadosDaPagina, mesmoEndereco, normalizarEndereco, paginaSemDados, type DadosDaPagina } from "./pagina";
import { lerPagina, type ErroDaPagina, type PedidoDeEndereco, type RespostaDaPagina } from "./rede";
import type { Autor } from "../documento/modelo";

export const MENSAGEM_DO_ENDERECO_INVALIDO = "Esse endereço não parece uma página da internet. Ele começa com http:// ou https://, como https://www.exemplo.com.br/pagina.";
export const MENSAGEM_DO_PDF_NO_ENDERECO = "Este endereço leva a um PDF. Baixe o PDF e arraste o arquivo para a gaveta: o Apud acha a obra pelo DOI que está dentro dele.";
export const MENSAGEM_DE_PAGINA_SEM_DADOS = "Não achei dados de obra nesta página. Ela pode precisar de login ou de JavaScript para mostrar o título e o autor. Abra-a no navegador, copie os dados e use “Adicionar à mão”.";

export const MENSAGENS_DA_PAGINA: Record<ErroDaPagina, string> = {
  invalido: MENSAGEM_DO_ENDERECO_INVALIDO,
  "rede-local": "Esse endereço é de um aparelho da sua rede (um computador ou roteador de casa ou do trabalho). O Apud só lê páginas da internet.",
  "sem-internet": "Não consegui abrir a página. Confira o endereço e a conexão com a internet e tente de novo.",
  "nao-existe": "A página não existe (erro 404). Confira se o endereço está completo.",
  servico: "O site não está respondendo agora. Tente de novo daqui a pouco.",
  demorou: "A página demorou demais para responder. Tente de novo.",
  "fora-do-esperado": "A página respondeu de um jeito que o Apud não entendeu. Use “Adicionar à mão”.",
  "grande-demais": "A página é grande demais para o Apud ler. Use “Adicionar à mão”.",
  redirecionamentos: "O endereço dá voltas sem chegar a uma página. Abra-o no navegador e copie o endereço final.",
  bloqueada: "A página pede login ou não deixa o Apud lê-la. Abra-a no navegador, copie o título, o autor e a data e use “Adicionar à mão”.",
  cancelada: "",
};

export interface OpcoesDaBuscaPorEndereco {
  /** Quem lê a página (os testes trocam). */
  lerPagina?: (endereco: string, sinal: AbortSignal) => Promise<RespostaDaPagina>;
  /** Quem consulta o Crossref pelo DOI da página (os testes trocam). */
  consultar?: Consultador;
  /** Quem pede o ISBN (os testes trocam). */
  pedir?: PedidoDeEndereco;
  sorteio?: () => number;
  /** A data de hoje, para a data de acesso (os testes trocam). */
  hoje?: () => Data;
}

/** A data de hoje, no computador da pessoa. */
export function hojeComoData(): Data {
  const d = new Date();
  return { ano: d.getFullYear(), mes: d.getMonth() + 1, dia: d.getDate() };
}

const ehHtml = (tipo: string) => tipo === "" || /html|xml/.test(tipo);

const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e", "del", "van", "von"]);
/** "DE LIMA" → "de Lima" (cada palavra com a primeira maiúscula, menos as partículas). */
const capitalizar = (nome: string): string =>
  nome
    .toLocaleLowerCase("pt-BR")
    .split(/\s+/)
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1)))
    .join(" ");

/** Uma frase só com o que a página não traz ("A página não traz o autor e a data de publicação."). */
function avisoDoQueFaltou(faltou: string[]): string | null {
  if (faltou.length === 0) return null;
  const junto = faltou.length === 1 ? faltou[0] : `${faltou.slice(0, -1).join(", ")} e ${faltou[faltou.length - 1]}`;
  return `A página não traz ${junto}. Preencha o que souber.`;
}

/** O tipo da obra, pelo que a página diz. Os casos de fronteira estão no registro da 5f-5b. */
export function tipoDaPagina(d: DadosDaPagina): TipoDeReferencia {
  switch (d.tipoDito) {
    case "artigo":
      return d.revista ? "artigo" : "site"; // um artigo sem o nome de revista não tem como sair na lista
    case "tese":
      return "tese";
    case "relatorio":
      return "relatorio";
    case "evento":
      return "evento";
    case "pre-impressao":
      return "pre-impressao";
    case "noticia":
      return "noticia";
    case "livro":
      return "livro";
    default:
      return d.revista ? "artigo" : "site";
  }
}

/** Converte o que a página declara numa referência do Apud, com os avisos. */
export function converterPagina(d: DadosDaPagina, endereco: string, opcoes: { existentes: Iterable<string>; sorteio?: () => number; hoje?: () => Data }): { referencia: Referencia; avisos: string[] } {
  const tipo = tipoDaPagina(d);
  const avisos: string[] = [];
  let nomesEmMaiusculas = false;
  const autores: Autor[] = [];
  for (const a of d.autores) {
    if (a.organizacao) {
      autores.push({ instituicao: a.nome });
      continue;
    }
    const lido = autorDoNome(a.nome);
    if (!lido) continue;
    let autor = lido.autor;
    // "LIMA, João Carlos": o sobrenome em maiúsculas (como a ABNT escreve nas listas) fica só com a primeira letra.
    if ("sobrenome" in autor && autor.prenomes && /\p{L}/u.test(autor.sobrenome) && !/\p{Ll}/u.test(autor.sobrenome) && autor.sobrenome.length > 1) {
      autor = { ...autor, sobrenome: capitalizar(autor.sobrenome) };
      nomesEmMaiusculas = true;
    }
    autores.push(autor);
    nomesEmMaiusculas ||= lido.maiusculas;
  }
  if (nomesEmMaiusculas) avisos.push(AVISO_DOS_NOMES_EM_MAIUSCULAS);
  const titulo = d.titulo ?? "";
  if (titulo && estaTodoEmMaiusculas(titulo)) avisos.push(AVISO_DO_TITULO_EM_MAIUSCULAS);

  const r: Referencia = { id: novoIdDeReferencia(opcoes.existentes, opcoes.sorteio), tipo, autores, titulo };
  if (d.data) r.data = d.data;
  if (d.idioma) r.idioma = d.idioma;
  if (d.doi) r.doi = d.doi;
  if (d.isbn && (tipo === "livro" || tipo === "site")) r.isbn = d.isbn;
  if (d.issn && tipo === "artigo") r.issn = d.issn;
  r.url = endereco;
  r.acesso = (opcoes.hoje ?? hojeComoData)();

  const faltou: string[] = [];
  if (tipo === "artigo") {
    r.publicacao = { titulo: d.revista ?? "", ...(d.volume ? { volume: d.volume } : {}), ...(d.numero ? { numero: d.numero } : {}) };
    if (d.primeiraPagina && d.ultimaPagina && d.primeiraPagina !== d.ultimaPagina) r.paginas = `${d.primeiraPagina}-${d.ultimaPagina}`;
    else if (d.primeiraPagina) (/^[A-Za-z]+\d/.test(d.primeiraPagina) ? (r.numeroEletronico = d.primeiraPagina) : (r.paginas = d.primeiraPagina));
    if (d.resumo) r.resumo = d.resumo;
  } else if (tipo === "noticia") {
    const jornal = d.site ?? d.editora;
    if (jornal) r.publicacao = { titulo: jornal };
    else faltou.push("o nome do jornal");
  } else if (tipo === "tese") {
    if (d.instituicao ?? d.editora) r.editora = d.instituicao ?? d.editora;
    else faltou.push("a universidade");
    if (d.tipoDoTrabalho) r.tipoDoTrabalho = d.tipoDoTrabalho;
    else avisos.push("A página não diz se é tese ou dissertação: escolha no formulário.");
    if (d.resumo) r.resumo = d.resumo;
  } else if (tipo === "relatorio") {
    if (d.instituicao ?? d.editora) r.editora = d.instituicao ?? d.editora;
    if (d.numeroDoRelatorio) r.numeroNaSerie = d.numeroDoRelatorio;
  } else if (tipo === "evento") {
    if (d.evento) r.evento = { nome: d.evento };
    if (d.editora) r.editora = d.editora;
  } else if (tipo === "pre-impressao") {
    if (d.editora ?? d.site) r.editora = d.editora ?? d.site;
    else faltou.push("o repositório do pré-print");
  } else if (tipo === "livro") {
    if (d.editora) r.editora = d.editora;
    else faltou.push("a editora");
  } else {
    // site
    const nome = d.site ?? d.editora;
    if (nome) r.editora = nome;
    else faltou.push("o nome do site");
  }

  const soOTitulo = !!d.titulo && d.autores.length === 0 && !d.data && d.fontes.length === 1 && d.fontes[0] === "titulo";
  if (soOTitulo) {
    avisos.push("A página só traz o título. Confira e preencha o resto.");
  } else {
    if (d.autores.length === 0) faltou.unshift("o autor");
    if (!d.data) faltou.splice(d.autores.length === 0 ? 1 : 0, 0, "a data de publicação");
    if (!d.titulo) faltou.unshift("o título");
    const aviso = avisoDoQueFaltou(faltou);
    if (aviso) avisos.push(aviso);
  }
  return { referencia: r, avisos };
}

/** A busca inteira pelo endereço de uma página. */
export async function buscarPorEndereco(entrada: string, referencias: readonly Referencia[], sinal: AbortSignal, opcoes: OpcoesDaBuscaPorEndereco = {}): Promise<DesfechoDaBusca> {
  const endereco = normalizarEndereco(entrada);
  if (!endereco) return { tipo: "erro", mensagem: MENSAGEM_DO_ENDERECO_INVALIDO };
  const jaTem = referencias.find((r) => mesmoEndereco(r.url, endereco));
  if (jaTem) return { tipo: "repetida", existente: jaTem };

  const resposta = await (opcoes.lerPagina ?? ((e, s) => lerPagina(e, s)))(endereco, sinal);
  if (sinal.aborted) return { tipo: "cancelada" };
  if (!resposta.ok) return resposta.erro === "cancelada" ? { tipo: "cancelada" } : { tipo: "erro", mensagem: MENSAGENS_DA_PAGINA[resposta.erro] };
  if (resposta.tipo === "application/pdf" || (resposta.tipo === "application/octet-stream" && /\.pdf(\?|$)/i.test(endereco))) return { tipo: "erro", mensagem: MENSAGEM_DO_PDF_NO_ENDERECO };
  if (!ehHtml(resposta.tipo)) return { tipo: "erro", mensagem: "Este endereço não leva a uma página (é um arquivo que o Apud não lê). Use “Adicionar à mão”." };
  const jaTemOFinal = resposta.endereco !== endereco ? referencias.find((r) => mesmoEndereco(r.url, resposta.endereco)) : undefined;
  if (jaTemOFinal) return { tipo: "repetida", existente: jaTemOFinal };

  const dados = lerDadosDaPagina(resposta.texto);
  if (paginaSemDados(dados)) return { tipo: "erro", mensagem: MENSAGEM_DE_PAGINA_SEM_DADOS };
  const hoje = opcoes.hoje ?? hojeComoData;
  /** A obra achada fora (Crossref, BrasilAPI…) leva o endereço colado e a data de acesso. */
  const comEndereco = (r: Referencia): Referencia => ({ ...r, url: endereco, acesso: hoje() });
  const avisosDaFalha: string[] = [];

  // Um DOI na página: os dados do Crossref são melhores que os da página.
  if (dados.doi) {
    const d = await buscarPorDoi(dados.doi, referencias, sinal, opcoes.consultar, opcoes.sorteio);
    if (d.tipo === "repetida" || d.tipo === "cancelada") return d;
    if (d.tipo === "achou") return { ...d, referencia: comEndereco(d.referencia), via: "doi" };
    if (!dados.titulo) return d;
    avisosDaFalha.push(`O Crossref não deu os dados do DOI ${dados.doi} que a página traz: usei os dados da própria página.`);
  } else if (dados.isbn && tipoDaPagina(dados) !== "artigo") {
    // Só um ISBN: a busca pelo ISBN.
    const d = await buscarPorIsbn(dados.isbn, referencias, sinal, opcoes.pedir, opcoes.sorteio);
    if (d.tipo === "repetida" || d.tipo === "cancelada") return d;
    if (d.tipo === "achou") return { ...d, referencia: comEndereco(d.referencia), via: "isbn" };
    if (!dados.titulo) return d;
    avisosDaFalha.push(`Não achei o livro do ISBN ${dados.isbn} que a página traz: usei os dados da própria página.`);
  }

  const { referencia, avisos } = converterPagina(dados, endereco, { existentes: referencias.map((r) => r.id), sorteio: opcoes.sorteio, hoje });
  const repetida = referencia.titulo ? igualEntre(referencias, referencia) : undefined;
  if (repetida) return { tipo: "repetida", existente: repetida };
  return { tipo: "achou", referencia, avisos: [...avisosDaFalha, ...avisos], origem: "página", via: "pagina" };
}
