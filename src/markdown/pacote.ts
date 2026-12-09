// O que sai do Apud ao exportar em Markdown (6d): só o .md, quando o trabalho
// não tem imagem nem obras para o .bib, ou o .md com os arquivos que vão com
// ele, de dois jeitos (escolha do Francisco, 09/12/2026):
//   - "zip": um arquivo .zip com tudo, numa pasta com o nome do trabalho (o
//     .md, o .bib e a pasta "imagens");
//   - "pasta": o .md, o .bib e a pasta das imagens lado a lado, no lugar que a
//     pessoa escolher no "Salvar como" (a pasta das imagens leva o nome do
//     trabalho, "Trabalho-imagens", para não se misturar com outras).

import { strToU8, zipSync } from "fflate";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaMarkdown, type ArquivoDoMarkdown, type OpcoesDoMarkdown } from "./markdown";

/** Como os arquivos que vão com o .md saem: num .zip ou numa pasta ao lado dele. */
export type ArquivosDoMarkdown = "zip" | "pasta";

export interface OpcoesDoPacote extends Pick<OpcoesDoMarkdown, "listas" | "citacoes" | "citacoesComo" | "avisar"> {
  /** O nome do trabalho, limpo para nome de arquivo e sem extensão: o do .md, o do .bib e o da pasta. */
  nomeBase: string;
  /** Padrão: um .zip. */
  arquivos?: ArquivosDoMarkdown;
}

export type PacoteDoMarkdown =
  /** Só o .md. */
  | { tipo: "md"; bytes: Uint8Array }
  /** Tudo num .zip, o .md dentro de uma pasta com o nome do trabalho. */
  | { tipo: "zip"; bytes: Uint8Array }
  /** O .md (o primeiro) e os arquivos dele, com os caminhos relativos ao .md. */
  | { tipo: "pasta"; arquivos: ArquivoDoMarkdown[] };

/** O trabalho em Markdown, no pacote que a escolha pede. */
export async function pacoteDoMarkdown(doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoPacote): Promise<PacoteDoMarkdown> {
  const { nomeBase } = opcoes;
  const comoZip = (opcoes.arquivos ?? "zip") === "zip";
  const bib = `${nomeBase}.bib`;
  const { texto, imagens, obras } = documentoParaMarkdown(doc, modelo, {
    ...(opcoes.listas ? { listas: opcoes.listas } : {}),
    ...(opcoes.citacoes ? { citacoes: opcoes.citacoes } : {}),
    ...(opcoes.citacoesComo ? { citacoesComo: opcoes.citacoesComo } : {}),
    ...(opcoes.avisar ? { avisar: opcoes.avisar } : {}),
    arquivoBib: bib,
    pastaDasImagens: comoZip ? "imagens" : `${nomeBase}-imagens`,
  });
  const arquivos: ArquivoDoMarkdown[] = [];
  if (obras.length) {
    // O BibTeX é lento de carregar: só entra quando o trabalho tem obras para o .bib.
    const { textoEmBibtex } = await import("../trazer/bibtex-ris");
    arquivos.push({ caminho: bib, dados: strToU8(textoEmBibtex(obras)) });
  }
  arquivos.push(...imagens);
  const md = strToU8(texto);
  if (!arquivos.length) return { tipo: "md", bytes: md };
  if (!comoZip) return { tipo: "pasta", arquivos: [{ caminho: `${nomeBase}.md`, dados: md }, ...arquivos] };
  const zip: Record<string, Uint8Array> = { [`${nomeBase}/${nomeBase}.md`]: md };
  for (const a of arquivos) zip[`${nomeBase}/${a.caminho}`] = a.dados;
  return { tipo: "zip", bytes: zipSync(zip) };
}
