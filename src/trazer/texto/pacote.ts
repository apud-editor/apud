// Abrir um .zip com um Markdown dentro (16c): o que o Apud exporta (uma pasta com o .md, o .bib e as
// imagens) e o que o Notion exporta (o .md e uma pasta com as imagens).
//
// O pacote só é lido, nunca alterado. Cada arquivo de dentro vira um arquivo de apoio (apoio.ts), e o .md
// principal é o que o resto lê. Com mais de um .md, o principal é o mais perto da raiz e, entre esses, o
// maior; os outros ficam de fora, e a conferência diz quais.

import { unzipSync } from "fflate";
import type { AvisoDeFora } from "./forma";
import { nomeDoCaminho, normalizarCaminho, type ArquivoDeApoio } from "./apoio";

/** O que cabe num pacote (o que ele ocupa depois de aberto): a defesa contra o .zip que se expande demais. */
const LIMITE_DO_PACOTE = 400 * 1024 * 1024;
/** Um arquivo só deste tamanho para cima não é lido (um vídeo não vira figura). */
const LIMITE_DE_UM_ARQUIVO = 100 * 1024 * 1024;

const EXTENSAO_DO_MARKDOWN = /\.(md|markdown|mdown|mkd)$/i;
/** O que os sistemas põem num pacote sem a pessoa ver. */
const LIXO = /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|desktop\.ini)(\/|$)/i;

export interface PacoteLido {
  /** O .md principal, com o caminho dentro do pacote. */
  texto: { caminho: string; bytes: Uint8Array };
  /** Todo o resto do pacote, para as imagens e o .bib. */
  apoio: ArquivoDeApoio[];
  avisos: AvisoDeFora[];
}

export function lerPacote(bytes: Uint8Array, nomeDoPacote: string): PacoteLido | { erro: string } {
  let total = 0;
  const grandes: string[] = [];
  let dentro: Record<string, Uint8Array>;
  try {
    dentro = unzipSync(bytes, {
      filter: (f) => {
        if (f.name.endsWith("/") || LIXO.test(f.name)) return false;
        if (f.originalSize > LIMITE_DE_UM_ARQUIVO) {
          grandes.push(f.name);
          return false;
        }
        total += f.originalSize;
        return total <= LIMITE_DO_PACOTE;
      },
    });
  } catch {
    return { erro: `Não consegui abrir “${nomeDoPacote}”: o arquivo não parece um .zip inteiro.` };
  }
  const arquivos = Object.entries(dentro).flatMap(([nome, dados]) => {
    const caminho = normalizarCaminho(nome);
    return caminho ? [{ caminho, dados }] : [];
  });
  if (total > LIMITE_DO_PACOTE) return { erro: `“${nomeDoPacote}” é grande demais para abrir (mais de 400 MB depois de aberto).` };
  const textos = arquivos.filter((a) => EXTENSAO_DO_MARKDOWN.test(a.caminho));
  if (!textos.length) return { erro: `Não achei um arquivo .md dentro de “${nomeDoPacote}”.` };
  const fundura = (c: string) => c.split("/").length;
  const ordenados = [...textos].sort((a, b) => fundura(a.caminho) - fundura(b.caminho) || b.dados.length - a.dados.length);
  const principal = ordenados[0];
  const avisos: AvisoDeFora[] = [];
  const outros = ordenados.slice(1).map((o) => nomeDoCaminho(o.caminho));
  if (outros.length) avisos.push({ grupo: "naoVeio", rotulo: "Outros textos do pacote (abra um de cada vez)", detalhe: outros.join(", ") });
  if (grandes.length) avisos.push({ grupo: "naoVeio", rotulo: "Arquivos grandes demais do pacote", detalhe: grandes.map(nomeDoCaminho).join(", ") });
  return {
    texto: { caminho: principal.caminho, bytes: principal.dados },
    apoio: arquivos.filter((a) => a !== principal).map((a) => ({ caminho: a.caminho, ler: async () => a.dados })),
    avisos,
  };
}
