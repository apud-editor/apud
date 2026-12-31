// As contas do código de programação (R27d-1) que não dependem do modelo nem da tela: as linhas dele, o texto como entra e o que
// acontece com as linhas citadas ("linha 7 do Código 1") quando o código muda.

import type { LinhaCitada } from "./modelo";
import { semControles } from "./texto-limpo";

/** O começo do código de uma linha citada: por ele, a referência cruzada sabe dizer o que foi apagado. */
export const CODIGO_DA_LINHA = "lin-";

/** As linhas de um código. O vazio tem uma, vazia. */
export const linhasDoPrograma = (codigo: string): string[] => codigo.split("\n");

/** O código como entra de fora: uma quebra de linha só, sem os caracteres de controle que nenhum arquivo aceita. A tabulação fica. */
export const codigoDeFora = (texto: string): string => semControles(texto.replace(/\r\n?/g, "\n"), "\n");

/** O que se copia com as linhas inteiras traz uma quebra a mais no fim, que não é uma linha do programa. */
export const semAQuebraDoFim = (codigo: string): string => codigo.replace(/\n$/, "");

/** O nome de uma linguagem como se guarda. Undefined quando não é um nome. */
export const nomeDaLinguagem = (v: unknown): string | undefined => (typeof v === "string" && /^[a-z0-9][a-z0-9+#._-]{0,39}$/.test(v) ? v : undefined);

/** As linhas citadas que valem: as que existem no código, na ordem, sem um código repetido. Aceita qualquer coisa. */
export function linhasCitadasQueValem(v: unknown, codigo: string): LinhaCitada[] {
  if (!Array.isArray(v)) return [];
  const quantas = linhasDoPrograma(codigo).length;
  const vistos = new Set<string>();
  return v
    .flatMap((l: unknown): LinhaCitada[] => {
      const { id, linha } = (l && typeof l === "object" ? l : {}) as Partial<LinhaCitada>;
      if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(id) || vistos.has(id)) return [];
      if (typeof linha !== "number" || !Number.isInteger(linha) || linha < 0 || linha >= quantas) return [];
      vistos.add(id);
      return [{ id, linha }];
    })
    .sort((a, b) => a.linha - b.linha);
}

/** Em que linha (a partir de 0) a posição `pos` do código está. */
export function linhaDaPosicao(codigo: string, pos: number): number {
  let linha = 0;
  for (let i = codigo.indexOf("\n"); i >= 0 && i < pos; i = codigo.indexOf("\n", i + 1)) linha++;
  return linha;
}

/** Onde cada linha do código começa. */
export function comecosDasLinhas(codigo: string): number[] {
  const saida = [0];
  for (let i = codigo.indexOf("\n"); i >= 0; i = codigo.indexOf("\n", i + 1)) saida.push(i + 1);
  return saida;
}

/** Uma mudança no código: o que estava em [de, ate) deu lugar a `texto`. As posições são as do código de antes dela. */
export interface MudancaNoCodigo {
  de: number;
  ate: number;
  texto: string;
}

/**
 * As linhas citadas depois de uma mudança. A linha acompanha o texto dela: uma linha nova antes a empurra, e o que se escreve nela
 * não a muda. A linha apagada inteira perde o código, e a referência avisa. Quando o pedaço apagado dá lugar a outro (colar o
 * programa de novo, arrumado), a linha é a igual a ela no pedaço novo, a mais perto do lugar em que estava.
 */
export function linhasCitadasDepois(citadas: readonly LinhaCitada[], antes: string, { de, ate, texto }: MudancaNoCodigo): LinhaCitada[] {
  if (!citadas.length) return [];
  const comecos = comecosDasLinhas(antes);
  const depois = antes.slice(0, de) + texto + antes.slice(ate);
  const mudou = texto.length - (ate - de);
  const saida: LinhaCitada[] = [];
  for (const { id, linha } of citadas) {
    const comeco = comecos[linha];
    if (comeco === undefined) continue;
    const fim = (comecos[linha + 1] ?? antes.length + 1) - 1;
    // A mudança não encosta no começo da linha: ela vai com ele. O que se põe bem no começo a empurra só se trouxer uma quebra.
    if (ate < comeco || (ate === comeco && de < comeco) || (de === comeco && ate === comeco)) {
      const posicao = comeco + mudou;
      saida.push({ id, linha: linhaDaPosicao(depois, posicao) });
      continue;
    }
    if (de > comeco) {
      saida.push({ id, linha });
      continue;
    }
    // Daqui em diante, o começo da linha está dentro do pedaço trocado. Sobra algo dela? Então é a linha em que o resto ficou.
    const acabou = ate > fim || (ate === fim && de < comeco);
    if (!acabou) {
      saida.push({ id, linha: linhaDaPosicao(depois, de + texto.length) });
      continue;
    }
    // Trocada por inteiro, sem as quebras em volta: continua sendo ela, com o texto novo.
    const primeira = linhaDaPosicao(antes, de);
    const ultima = linhaDaPosicao(antes, ate);
    const novas = linhasDoPrograma(texto);
    if (!texto) continue;
    if (ultima - primeira + 1 === novas.length) {
      saida.push({ id, linha });
      continue;
    }
    const escrita = antes.slice(comeco, fim).trim();
    const doLugar = linhasDoPrograma(depois);
    const candidatas = novas.map((_, i) => primeira + i).filter((i) => escrita && doLugar[i].trim() === escrita);
    if (candidatas.length) saida.push({ id, linha: candidatas.reduce((a, b) => (Math.abs(b - linha) < Math.abs(a - linha) ? b : a)) });
  }
  return saida.sort((a, b) => a.linha - b.linha);
}
