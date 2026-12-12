// Abrir um .zip com limite de tamanho: o filtro de todo arquivo que é um pacote (o .zip do Markdown, o .docx e o
// .odt). O .zip guarda, antes dos dados, o tamanho que cada arquivo terá depois de aberto; o filtro lê esse
// tamanho e não abre o que passa do limite. Sem ele, um arquivo de 900 KB com conteúdo repetido ocupou 626 MB e
// derrubou a janela (A-D19).

import { unzipSync } from "fflate";
import { nomeDoCaminho } from "./apoio";
import type { AvisoDeFora } from "./forma";

/** O que cabe num pacote (o que ele ocupa depois de aberto): a defesa contra o .zip que se expande demais. */
export const LIMITE_DO_PACOTE = 400 * 1024 * 1024;
/** Um arquivo só deste tamanho para cima não é lido (um vídeo não vira figura). */
export const LIMITE_DE_UM_ARQUIVO = 100 * 1024 * 1024;

export interface ZipLido {
  /** O que foi aberto (sem as pastas e sem o que o filtro deixou de fora). */
  arquivos: Record<string, Uint8Array>;
  /** Os arquivos que passam do limite de um só, que ficaram de fora. */
  grandes: string[];
  /** O pacote passa do limite total: nada do que foi aberto vale. */
  estourou: boolean;
}

export interface OpcoesDoZip {
  limiteTotal?: number;
  limiteDeUm?: number;
  /** Os arquivos que o sistema põe sem a pessoa ver: ficam de fora, sem contar. */
  ignorar?: RegExp;
}

/** Abre o .zip pelo filtro. Lança o erro do `fflate` quando o arquivo não é um .zip inteiro. */
export function abrirZip(bytes: Uint8Array, opcoes: OpcoesDoZip = {}): ZipLido {
  const limiteTotal = opcoes.limiteTotal ?? LIMITE_DO_PACOTE;
  const limiteDeUm = opcoes.limiteDeUm ?? LIMITE_DE_UM_ARQUIVO;
  let total = 0;
  const grandes: string[] = [];
  const arquivos = unzipSync(bytes, {
    filter: (f) => {
      if (f.name.endsWith("/") || opcoes.ignorar?.test(f.name)) return false;
      if (f.originalSize > limiteDeUm) {
        grandes.push(f.name);
        return false;
      }
      total += f.originalSize;
      return total <= limiteTotal;
    },
  });
  return { arquivos, grandes, estourou: total > limiteTotal };
}

/** O limite total, como se escreve para a pessoa ("400 MB"). */
export const LIMITE_ESCRITO = `${LIMITE_DO_PACOTE / (1024 * 1024)} MB`;

/** O aviso da conferência para os arquivos de dentro que passaram do limite de um só. */
export function avisoDosGrandes(grandes: readonly string[], rotulo: string): AvisoDeFora[] {
  return grandes.length ? [{ grupo: "naoVeio", rotulo, detalhe: grandes.map(nomeDoCaminho).join(", ") }] : [];
}

/** Um arquivo de texto do pacote (o XML, as ligações) que passou do limite: sem ele o documento não se lê. */
export const PARTE_DE_TEXTO = /\.(xml|rels)$/i;

/** Um XML que define entidades (`<!ENTITY`): o Word e o LibreOffice nunca gravam, e a "bomba de entidades" precisa disto. */
export const COM_ENTIDADES = /<!ENTITY/i;
