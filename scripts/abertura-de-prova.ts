// As mudanças no documento de prova que a 3n-1b usa (a Abertura por dentro):
// os testes do conversor (src/conversor/abertura-por-dentro.test.ts), os casos
// do gabarito do código (scripts/codigo-lib.ts) e os .apud de exemplo
// (testes/exemplos/). Cada uma recebe o documento e devolve outro, sem mexer
// no de entrada.

import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import type { Bloco, BlocoDaAbertura, Documento, Imagem } from "../src/documento/modelo";
import { comTexto, textoDe } from "../src/documento/lista";

/**
 * O texto do documento mudado (na forma de antes da R3g-1, com a Abertura à
 * parte, ou já na lista do trabalho): a Abertura fica como está.
 */
export function noTexto<D extends DocumentoDeAntes | Documento>(d: D, mudar: (texto: Bloco[]) => Bloco[]): D {
  return ("abertura" in d ? { ...d, blocos: mudar(d.blocos) } : comTexto(d, mudar(textoDe(d)))) as D;
}

/** Várias mudanças, uma depois da outra. */
export const em =
  (...mudancas: ((d: DocumentoDeAntes) => DocumentoDeAntes)[]) =>
  (d: DocumentoDeAntes) =>
    mudancas.reduce((x, f) => f(x), d);

/** O documento com um bloco a mais logo depois do primeiro parágrafo do texto. */
export const comBlocoDepoisDoPrimeiroParagrafo = (bloco: Bloco) => (d: DocumentoDeAntes) => {
  const i = d.blocos.findIndex((b) => b.tipo === "paragrafo");
  return { ...d, blocos: [...d.blocos.slice(0, i + 1), bloco, ...d.blocos.slice(i + 1)] };
};

/** O documento com um bloco a mais na Abertura, logo depois do bloco do tipo dado. */
export const comNaAberturaDepoisDe = (tipo: string, bloco: BlocoDaAbertura) => (d: DocumentoDeAntes) => {
  const i = d.abertura.blocos.findIndex((b) => b.tipo === tipo);
  return { ...d, abertura: { ...d.abertura, blocos: [...d.abertura.blocos.slice(0, i + 1), bloco, ...d.abertura.blocos.slice(i + 1)] } };
};

/** O documento com imagens a mais (os PDFs prontos). */
export const comImagens =
  (...imagens: Imagem[]) =>
  (d: DocumentoDeAntes) => ({ ...d, imagens: [...d.imagens, ...imagens] });

/** A capa ou a folha de rosto vinda de um PDF pronto (uma imagem do trabalho). */
export const comPdfNo = (tipo: "capa" | "folhaDeRosto", id: string) => (d: DocumentoDeAntes) => ({
  ...d,
  abertura: { ...d.abertura, blocos: d.abertura.blocos.map((b) => (b.tipo === tipo ? { ...b, pdf: id } : b)) },
});

/** A epígrafe no começo de um capítulo (decisão 38, item 8). */
export const EPIGRAFE_NO_TEXTO: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: "A clínica começa pela escuta." }]], autoria: "Autora Fictícia" };

/** Dois apêndices e um anexo no fim do texto, para a folha que separa. */
export const comApendicesEAnexos = <D extends DocumentoDeAntes | Documento>(d: D): D =>
  noTexto(d, (texto) => [
    ...texto,
    { tipo: "apendice", trechos: [{ texto: "Roteiro da entrevista" }] },
    { tipo: "paragrafo", trechos: [{ texto: "Primeira pergunta do roteiro." }] },
    { tipo: "apendice", trechos: [{ texto: "Termo de consentimento" }] },
    { tipo: "paragrafo", trechos: [{ texto: "Texto do termo." }] },
    { tipo: "anexo", trechos: [{ texto: "Parecer do comitê" }] },
    { tipo: "paragrafo", trechos: [{ texto: "Texto do parecer." }] },
  ]);

/** O começo da frase da faculdade no lugar da natureza, na folha de aprovação. */
export const FRASE_DA_UNIVALI = "Este Trabalho foi julgado adequado e aprovado pelo Curso de Psicologia";

/**
 * A folha de aprovação como a da Univali (decisão 38, itens 2, 3 e 6), logo
 * depois da folha de rosto: o autor, o título e o subtítulo, a frase da
 * faculdade, a área de concentração, a data de aprovação e a banca.
 */
export const comFolhaDaUnivali = (d: DocumentoDeAntes): DocumentoDeAntes => {
  const i = d.abertura.blocos.findIndex((b) => b.tipo === "folhaDeRosto");
  const folha: BlocoDaAbertura = {
    tipo: "folhaDeAprovacao",
    faixas: {
      topo: [{ tipo: "dado", campo: "autores" }],
      meio: [
        { tipo: "dado", campo: "titulo" },
        { tipo: "dado", campo: "subtitulo" },
        { tipo: "dado", campo: "natureza" },
        { tipo: "dado", campo: "areaDeConcentracao" },
        { tipo: "dado", campo: "dataDeAprovacao" },
      ],
      pe: [{ tipo: "dado", campo: "banca" }],
    },
  };
  return {
    ...d,
    dados: {
      ...d.dados,
      textoDaFolhaDeAprovacao: `${FRASE_DA_UNIVALI}, da Universidade do Vale do Itajaí.`,
      areaDeConcentracao: "Psicologia Clínica",
      dataDeAprovacao: { ano: 2026, mes: 12, dia: 10 },
      banca: [{ orientador: true, titulacao: "Profa. Dra.", instituicao: "UNIVALI" }],
    },
    abertura: { ...d.abertura, blocos: [...d.abertura.blocos.slice(0, i + 1), folha, ...d.abertura.blocos.slice(i + 1)] },
  };
};

/** As escolhas do trabalho como o manual da Univali pede. */
export const AJUSTES_DA_UNIVALI: Record<string, string> = {
  "Abertura › Peças › Título › subtítulo": "na linha de baixo",
  "Abertura › Peças › Data de aprovação › cidade antes da data": "sim",
  "Abertura › Peças › Banca › função": "na linha de baixo",
  "Abertura › Peças › Banca › instituição": "na linha do nome",
};

/** O título do resumo em inglês do documento de prova. */
export const TITULO_EM_INGLES = "Welcoming in mental health: an internship experience report";

/**
 * O documento de prova como artigo em ABNT (NBR 6022; decisão 38, item 9): a
 * página de título com o título em outro idioma, as datas de submissão e
 * aprovação e a identificação, e os resumos sem página nova.
 */
export const comoArtigoEmAbnt = (d: DocumentoDeAntes): DocumentoDeAntes => ({
  ...d,
  dados: {
    ...d.dados,
    tipo: "artigo",
    dataDeSubmissao: { ano: 2026, mes: 9, dia: 1 },
    dataDeAprovacao: { ano: 2026, mes: 11, dia: 20 },
    identificacaoEDisponibilidade: "Disponível em: https://revista.exemplo.org/artigo/42",
  },
  abertura: {
    ...d.abertura,
    blocos: [
      {
        tipo: "paginaDeTitulo",
        faixas: {
          topo: [
            { tipo: "dado", campo: "titulo" },
            { tipo: "dado", campo: "subtitulo" },
            { tipo: "dado", campo: "tituloEmOutroIdioma" },
            { tipo: "dado", campo: "autores" },
            { tipo: "dado", campo: "datasDeSubmissaoEAprovacao" },
            { tipo: "dado", campo: "identificacaoEDisponibilidade" },
          ],
          meio: [],
          pe: [],
        },
      },
      ...d.abertura.blocos.filter((b) => b.tipo === "resumo").map((b) => ({ ...b, excecoes: { "página nova": "não" } }) as BlocoDaAbertura),
    ],
  },
});

/** A página de título do artigo no alto da primeira página. */
export const AJUSTES_DO_ARTIGO: Record<string, string> = { "Abertura › Página de título › ocupa uma página própria": "não" };
