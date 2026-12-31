// A lista de fontes da gaveta: resumo legível de cada uma, busca, ordem e
// contagem de citações. Funções puras, sem tela.
//
// A forma exata da norma ("SILVA, João. Psicologia clínica…") é montada pelo
// Typst e aparece na prévia e no PDF. A gaveta mostra um resumo (decisão de
// 20/11/2026: o Typst do navegador não devolve o texto da lista sozinho).

import { blocosDaObra, citacoesDoTexto } from "../citacoes/motor";
import { ehInstituicao, obraOriginalDaCitacao, obrasDaCitacao, type Autor, type Bloco, type Citacao, type Referencia } from "../documento/modelo";
import { NOME_DO_TIPO_NA_TELA } from "./formulario";

export interface ResumoDaReferencia {
  /** "Silva", "Silva e Costa", "Lima, Costa e Reis", "Lima et al.", "(sem autor)". */
  autores: string;
  /** "2019", "[2019?]" ou "s.d.". */
  ano: string;
  /** O título, com o subtítulo depois de dois-pontos. */
  titulo: string;
  /** "Livro", "Artigo de revista"… */
  tipo: string;
}

const nomeDoAutor = (a: Autor) => (ehInstituicao(a) ? a.instituicao : a.sobrenome);

/** Os autores como o resumo mostra: até três pelo sobrenome; mais que isso, o primeiro e et al. */
export function autoresDoResumo(autores: Autor[]): string {
  const nomes = autores.map(nomeDoAutor);
  if (nomes.length === 0) return "(sem autor)";
  if (nomes.length === 1) return nomes[0];
  if (nomes.length <= 3) return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
  return `${nomes[0]} et al.`;
}

export function resumoDaReferencia(r: Referencia): ResumoDaReferencia {
  return {
    autores: autoresDoResumo(r.autores),
    ano: r.data ? String(r.data.ano) : (r.dataIncerta ?? "s.d."),
    titulo: r.subtitulo ? `${r.titulo}: ${r.subtitulo}` : r.titulo,
    tipo: NOME_DO_TIPO_NA_TELA[r.tipo],
  };
}

/**
 * Como uma obra aparece numa lista da tela (R8e, linha 37): pelo autor e, embaixo, o título; sem autor, pelo título,
 * como na coluna Referências e na norma, com "sem autor" embaixo, sem cara de erro.
 */
export function nomeNaLista(r: Referencia, resumo: { autores: string; titulo: string }): { nome: string; embaixo: string; semAutor: boolean } {
  const semAutor = r.autores.length === 0;
  return semAutor ? { nome: resumo.titulo, embaixo: "sem autor", semAutor } : { nome: resumo.autores, embaixo: resumo.titulo, semAutor };
}

/** Os números e as letras pequenos, de cima e de baixo da linha: "²", "₂", "ⁿ". */
const PEQUENOS = /[\u00b2\u00b3\u00b9\u2070-\u209c]/g;

/** Minúsculas e sem acento, para a busca achar "psicologia" em "Psicólogo" e, desde a R27e-3, "co2" em "CO₂". */
export const simplificar = (s: string) =>
  s
    .replace(PEQUENOS, (c) => c.normalize("NFKD"))
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** "13.840" também como "13840": a lei se acha pelo número com ou sem o ponto (5g-3). */
const semPontoNoNumero = (s: string) => s.replace(/(\d)\.(?=\d{3}\b)/g, "$1");

/**
 * Tudo em que a busca procura: autores (e organizadores, com o nome pelo qual a pessoa é conhecida,
 * 5g-2: "chico castro" acha "Francisco Diniz Só de Castro"), título, subtítulo, ano e onde foi publicada.
 * Desde a 5g-3, também o número (o da norma técnica) e o título e o número sem o ponto ("13840").
 * Desde a R15d, também a sigla da entidade, que é como a citação a escreve ("cndh").
 */
function textoDeBusca(r: Referencia): string {
  const nomes = (autores: Autor[] = []) => autores.map((a) => (ehInstituicao(a) ? `${a.instituicao} ${a.sigla ?? ""}` : `${a.sobrenome} ${a.prenomes ?? ""} ${a.nomeConhecido ?? ""}`));
  const comNumero = [r.titulo, r.numero ?? ""];
  const semPonto = comNumero.map(semPontoNoNumero).filter((s, i) => s !== comNumero[i]);
  return simplificar(
    [
      ...nomes(r.autores),
      ...nomes(r.publicacao?.organizadores),
      r.titulo,
      r.subtitulo ?? "",
      r.publicacao?.titulo ?? "",
      r.data ? String(r.data.ano) : (r.dataIncerta ?? ""),
      r.numero ?? "",
      ...semPonto,
    ].join(" "),
  );
}

/** As palavras que só marcam o número ("nº", "n°", "n."): a busca não precisa delas (5g-3, "@lei n. 11.340"). */
const MARCA_DE_NUMERO = /^n[º°.]\.?$/;

/** As palavras que a busca procura: simplificadas, sem as marcas de número ("nº") e sem a vírgula do fim ("11.340, de 7"). */
export function palavrasDaBusca(consulta: string): string[] {
  return (
    simplificar(consulta)
      .split(" ")
      .filter((p) => p && !MARCA_DE_NUMERO.test(p))
      // A vírgula do nome da lei ("11.340, de 7 de agosto") não precisa ser digitada igual.
      .map((p) => p.replace(/,$/, ""))
      .filter(Boolean)
  );
}

/** Quando a consulta está vazia, todas. Senão, só as fontes que têm todas as palavras digitadas (em qualquer ordem). */
export function buscarReferencias(referencias: Referencia[], consulta: string, tambem?: (r: Referencia) => string): Referencia[] {
  const palavras = palavrasDaBusca(consulta);
  if (palavras.length === 0) return referencias;
  return referencias.filter((r) => {
    const texto = tambem ? `${textoDeBusca(r)} ${simplificar(tambem(r))}` : textoDeBusca(r);
    return palavras.every((p) => texto.includes(p));
  });
}

/**
 * As ordens da gaveta (5e-4): pelo autor (a de sempre), pelo ano (as mais novas primeiro) e pelo
 * cadastro (as últimas cadastradas primeiro). Nenhuma muda a lista que o Apud guarda nem a do PDF.
 */
export const ORDENS_DA_GAVETA = ["autor", "ano", "cadastro"] as const;
export type OrdemDaGaveta = (typeof ORDENS_DA_GAVETA)[number];

export const NOME_DA_ORDEM_DA_GAVETA: Record<OrdemDaGaveta, string> = {
  autor: "Autor (A–Z)",
  ano: "Ano (mais novas)",
  cadastro: "Cadastro (últimas)",
};

/** No botão da coluna, o nome curto (R19c): o comprido não cabia ao lado de "Nova obra" a 1000 px. O menu diz o inteiro. */
export const NOME_NO_BOTAO_DA_ORDEM: Record<OrdemDaGaveta, string> = {
  autor: "Autor (A–Z)",
  ano: "Mais novas",
  cadastro: "Cadastro",
};

export const anoDaObra = (r: Referencia): number | undefined => r.data?.ano ?? (r.dataIncerta?.match(/\d{4}/) ? Number(r.dataIncerta.match(/\d{4}/)![0]) : undefined);

/**
 * Ordem da gaveta. "autor": por autor, depois por ano e por título. "ano": as mais novas primeiro
 * (sem ano, no fim), e no mesmo ano pelo autor. "cadastro": as últimas cadastradas primeiro
 * (`referencias` vem na ordem do cadastro, a de `Documento.referencias`).
 */
export function ordenarParaGaveta(referencias: Referencia[], ordem: OrdemDaGaveta = "autor"): Referencia[] {
  if (ordem === "cadastro") return [...referencias].reverse();
  // A obra sem autor entra pelo título, no meio das outras, como na lista de referências (R14c).
  const chave = (r: Referencia) => [simplificar(r.autores.map(nomeDoAutor).join(" ") || r.titulo), anoDaObra(r) ?? 9999, simplificar(r.titulo)] as const;
  const porAutor = (a: Referencia, b: Referencia) => {
    const [x, y] = [chave(a), chave(b)];
    return x[0].localeCompare(y[0], "pt-BR") || x[1] - y[1] || x[2].localeCompare(y[2], "pt-BR");
  };
  if (ordem === "ano") return [...referencias].sort((a, b) => (anoDaObra(b) ?? -1) - (anoDaObra(a) ?? -1) || porAutor(a, b));
  return [...referencias].sort(porAutor);
}

/** Quantas vezes cada obra aparece nestas citações (uma citação com duas obras conta uma vez para cada). */
export function vezesDasObras(citacoes: Iterable<Citacao>): Map<string, number> {
  const contagem = new Map<string, number>();
  for (const c of citacoes) {
    // A obra original cadastrada de um apud (5d) também conta: apagá-la pede confirmação.
    const original = obraOriginalDaCitacao(c);
    for (const id of [...(original ? [original] : []), ...obrasDaCitacao(c).map((o) => o.referencia)]) contagem.set(id, (contagem.get(id) ?? 0) + 1);
  }
  return contagem;
}

/** Quantas vezes cada fonte é citada no texto (uma citação com duas obras conta uma vez para cada). */
export function contarCitacoes(blocos: Bloco[]): Map<string, number> {
  return vezesDasObras(citacoesDoTexto(blocos));
}

/** Em quantos blocos "Referência da obra" cada fonte está (5f-3b). */
export function contarBlocosDaObra(blocos: Bloco[]): Map<string, number> {
  const n = new Map<string, number>();
  for (const b of blocosDaObra(blocos)) n.set(b.obra, (n.get(b.obra) ?? 0) + 1);
  return n;
}

/**
 * O que a confirmação de apagar diz. Sem citações e sem blocos de referência
 * da obra, não precisa de confirmação (devolve null).
 */
export function avisoDeApagar(vezes: number, nosBlocos = 0): string | null {
  if (vezes <= 0 && nosBlocos <= 0) return null;
  const partes: string[] = [];
  if (vezes > 0) {
    const quantas = vezes === 1 ? "citada 1 vez" : `citada ${vezes} vezes`;
    const marcadas = vezes === 1 ? "A citação fica marcada" : "As citações ficam marcadas";
    partes.push(`Esta obra é ${quantas} no texto. ${marcadas} como referência apagada.`);
  }
  if (nosBlocos > 0) {
    partes.push(
      nosBlocos === 1
        ? `${vezes > 0 ? "Ela também está" : "Esta obra está"} em 1 bloco de referência da obra. O bloco fica sem referência até você escolher outra obra.`
        : `${vezes > 0 ? "Ela também está" : "Esta obra está"} em ${nosBlocos} blocos de referência da obra. Os blocos ficam sem referência até você escolher outra obra.`,
    );
  }
  return partes.join(" ");
}
