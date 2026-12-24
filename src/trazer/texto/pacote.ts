// Abrir um .zip com um Markdown dentro (16c): o que o Apud exporta (uma pasta com o .md, o .bib e as
// imagens) e o que o Notion exporta (o .md e uma pasta com as imagens).
//
// O pacote só é lido, nunca alterado. Cada arquivo de dentro vira um arquivo de apoio (apoio.ts), e o .md
// principal é o que o resto lê. Com mais de um .md, o principal é o mais perto da raiz e, entre esses, o
// maior; os outros ficam de fora, e a conferência diz quais.

import type { AvisoDeFora } from "./forma";
import { nomeDoCaminho, normalizarCaminho, type ArquivoDeApoio } from "./apoio";
import { abrirZip, LIMITE_DO_PACOTE, LIMITE_ESCRITO } from "./zip-com-limite";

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
  let lido;
  try {
    lido = abrirZip(bytes, { ignorar: LIXO });
  } catch {
    return { erro: `Não consegui abrir “${nomeDoPacote}”: o arquivo não parece um .zip inteiro.` };
  }
  const { grandes, estourou } = lido;
  const dentro = lido.arquivos;
  const arquivos = Object.entries(dentro).flatMap(([nome, dados]) => {
    const caminho = normalizarCaminho(nome);
    return caminho ? [{ caminho, dados }] : [];
  });
  if (estourou) return { erro: `“${nomeDoPacote}” é grande demais para abrir (mais de ${LIMITE_ESCRITO} depois de aberto).` };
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

/** As páginas de um .zip, para as anotações (R15f). */
export interface PaginasDoPacote {
  /** Todos os .md, com o caminho de cada um, na ordem em que o pacote os traz. */
  textos: Array<{ caminho: string; bytes: Uint8Array }>;
  /** As tabelas que o Notion exporta à parte, em .csv. */
  tabelas: number;
}

/** O Notion põe um pacote dentro do outro; mais que isto não é de ninguém. */
const FUNDURA_DOS_PACOTES = 3;

/**
 * Todos os .md de um pacote, e dos pacotes que estão dentro dele: o Notion parte uma exportação grande em vários .zip e os põe num
 * só. Um trabalho continua sendo um .md só (`lerPacote`). O limite do que se abre vale para a soma de todos.
 */
export function lerPaginasDoPacote(bytes: Uint8Array, nomeDoPacote: string): PaginasDoPacote | { erro: string } {
  const saida: PaginasDoPacote = { textos: [], tabelas: 0 };
  let resta = LIMITE_DO_PACOTE;
  let erro: string | null = null;
  const abrir = (dados: Uint8Array, nome: string, fundura: number) => {
    let lido;
    try {
      lido = abrirZip(dados, { ignorar: LIXO, limiteTotal: resta });
    } catch {
      erro ??= `Não consegui abrir “${nome}”: o arquivo não parece um .zip inteiro.`;
      return;
    }
    if (lido.estourou) {
      erro ??= `“${nomeDoPacote}” é grande demais para abrir (mais de ${LIMITE_ESCRITO} depois de aberto).`;
      return;
    }
    for (const [nomeDeDentro, conteudo] of Object.entries(lido.arquivos)) {
      resta -= conteudo.length;
      const caminho = normalizarCaminho(nomeDeDentro);
      if (!caminho || erro) continue;
      if (EXTENSAO_DO_MARKDOWN.test(caminho)) saida.textos.push({ caminho, bytes: conteudo });
      else if (/\.zip$/i.test(caminho) && fundura < FUNDURA_DOS_PACOTES) abrir(conteudo, nomeDoCaminho(caminho), fundura + 1);
      // O Notion escreve cada tabela duas vezes: como se vê e, com "_all", inteira.
      else if (/\.csv$/i.test(caminho) && !/_all\.csv$/i.test(caminho)) saida.tabelas++;
    }
  };
  abrir(bytes, nomeDoPacote, 1);
  if (erro) return { erro };
  return saida.textos.length ? saida : { erro: `Não achei um arquivo .md dentro de “${nomeDoPacote}”.` };
}
