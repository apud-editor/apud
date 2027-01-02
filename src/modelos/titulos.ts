// Os títulos automáticos (decisão 10 da v2, etapa 2): numeração, maiúsculas e
// página nova, ligadas pelo modelo e desligadas título a título com "só este".
//
// Uma conta só serve ao PDF (conversor), ao número em cinza no editor e à
// Estrutura: os três nunca discordam.
//
//   - Numeração: 1, 1.1, 1.1.1... na ordem do texto. Um título sem número
//     (opção desligada no nível ou "só este") não gasta número nem zera os de
//     baixo. Um nível pulado sai com zero (1.0.1), como no Word.
//   - Maiúsculas: o "maiúsculas" do destaque do nível vale para as letras que
//     a pessoa escreveu, quando "maiúsculas sozinho" está ligado.
//   - Página nova: "sim", "não" ou "menos em artigo" (a NBR 14724 pede página
//     nova a cada seção primária; o artigo, pela NBR 6022, não).
//   - Dentro de um apêndice ou anexo (etapa 3g), o título é parte dele: sai sem
//     número automático (o número escrito à mão fica), sem página nova e fora
//     do sumário. Não gasta número nem zera os do texto. Com "numerar as
//     seções" ligado no Apêndice ou no Anexo (R27o-3), ele leva a letra da
//     parte e a contagem dela (A.1, A.1.1), que recomeça em cada uma, e entra
//     no sumário. O nível mais alto que a parte usa é o primeiro: quem escreve
//     as seções do apêndice no nível 1 ou no 2 tem os mesmos números.

import type { Excecoes, NivelDeTitulo, TipoDeTrabalho } from "../documento/modelo";
import type { ParteDoBloco } from "../documento/partes";
import { comoArtigo } from "../documento/tipos-de-trabalho";
import { numeroNaForma, type FormaDoNumeroDoTitulo } from "./algarismos";
import { ehCodigoDaPessoa } from "./arquivo-de-modelo";
import { valorNoBloco } from "./excecoes";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido, ValorNoModelo } from "./tipos";

export interface TituloParaContar {
  nivel: NivelDeTitulo;
  excecoes?: Excecoes;
  /** O apêndice ou anexo em que o título está (etapa 3g). */
  numaParte?: ParteDoBloco;
}

export interface FormaDoTitulo {
  /** O número que o Apud dá ao título ("1.1"); undefined quando ele sai sem número. */
  numero?: string;
  /** O número é o de uma seção de um apêndice ou anexo (R27o-3): qual é a parte, e o lugar do título nela (0 é "A.1"). */
  naParte?: { letra: string; tipo: ParteDoBloco["tipo"]; nivel: number };
  /** O nível pulado, quando o número saiu com zero (1.0.1): o nível de cima que faltou. */
  nivelPulado?: NivelDeTitulo;
  paginaNova: boolean;
  /** As letras do título vão em maiúsculas no PDF. */
  maiusculas: boolean;
}

const sim = (modelo: ModeloResolvido, nivel: NivelDeTitulo, propriedade: string, excecoes?: Excecoes) => {
  const v = valorNoBloco(modelo, `titulos.nivel${nivel}`, propriedade, excecoes)?.valor;
  return v?.tipo === "simnao" && v.valor;
};

/** Se o título sai com número automático (sem contar a posição dele no texto). */
export function numeraSozinho(modelo: ModeloResolvido, nivel: NivelDeTitulo, excecoes?: Excecoes): boolean {
  return sim(modelo, nivel, "numerar sozinho", excecoes);
}

/** Se o título começa em página nova neste trabalho. */
export function comecaEmPaginaNova(modelo: ModeloResolvido, nivel: NivelDeTitulo, tipo: TipoDeTrabalho, excecoes?: Excecoes): boolean {
  const v = valorNoBloco(modelo, `titulos.nivel${nivel}`, "página nova", excecoes)?.texto;
  return v === "sim" || (v === "menos em artigo" && !comoArtigo(tipo));
}

/** Se as letras do título vão em maiúsculas no PDF: o destaque pede e o Apud pode mexer. */
export function vaiEmMaiusculas(modelo: ModeloResolvido, nivel: NivelDeTitulo, excecoes?: Excecoes): boolean {
  if (!sim(modelo, nivel, "maiúsculas sozinho", excecoes)) return false;
  const d = valorNoBloco(modelo, `titulos.nivel${nivel}`, "destaque", excecoes)?.valor;
  return d?.tipo === "destaque" && d.maiusculas;
}

/** O valor foi escrito pela pessoa: no modelo dela, ou no próprio trabalho. */
const daPessoa = (modelo: ModeloResolvido, v: ValorNoModelo): boolean =>
  ![modelo.identificacao, ...modelo.cadeia].some((m) => m.nome === v.de && !ehCodigoDaPessoa(m.id));

/** As letras em maiúsculas, como o Apud as põe nos títulos. */
export const emMaiusculas = (texto: string): string => texto.toLocaleUpperCase("pt-BR");

/** Se a opção põe os títulos sem número em maiúsculas: o destaque pede e o Apud pode mexer nas letras ("maiúsculas sozinho"). */
export function maiusculasNosSemNumero(modelo: ModeloResolvido): boolean {
  const sozinho = valorEfetivo(modelo, "titulos.semNumero", "maiúsculas sozinho")?.valor;
  return destaqueEmMaiusculas(modelo) && sozinho?.tipo === "simnao" && sozinho.valor;
}

/** Títulos que todo modelo tem, para saber como ele os guarda. */
const TITULOS_DO_MODELO = [
  ["abertura.resumo", "título em português"],
  ["abertura.agradecimentos", "título"],
  ["abertura.sumario", "título"],
  ["abertura.listas.ilustracoes", "título"],
  ["abertura.listas.tabelas", "título"],
  ["referencias", "título"],
] as const;

/**
 * Até a R27o-2, a ABNT guardava esses títulos já em maiúsculas ("RESUMO"), e a cópia do modelo num trabalho de antes que
 * tinha a opção desligada continua assim (modelos/mudou.ts), também no modelo salvo dele. A pessoa pode ter escrito um ou
 * dois deles de outro jeito.
 */
function guardaOsTitulosEmMaiusculas(modelo: ModeloResolvido): boolean {
  const emCaixaAlta = TITULOS_DO_MODELO.filter(([elemento, propriedade]) => {
    const texto = valorEfetivo(modelo, elemento, propriedade)?.texto ?? "";
    return texto === emMaiusculas(texto) && texto !== texto.toLocaleLowerCase("pt-BR");
  });
  return emCaixaAlta.length >= TITULOS_DO_MODELO.length - 2;
}

const destaqueEmMaiusculas = (modelo: ModeloResolvido): boolean => {
  const destaque = valorEfetivo(modelo, "titulos.semNumero", "destaque")?.valor;
  return destaque?.tipo === "destaque" && destaque.maiusculas;
};

/**
 * Se as folhas da Abertura ("Resumo", "Sumário", "Lista de tabelas") saem com o título em maiúsculas, no PDF e no Word: pela
 * opção, como os títulos do texto. E, como sempre foi, em dois casos com ela desligada:
 * - a cópia de antes, que guarda os títulos em maiúsculas: senão, "RESUMO" ficaria ao lado de "Abstract";
 * - a pessoa pediu as maiúsculas no destaque, e quem desliga a opção é só o modelo de onde o dela vem (a APA).
 */
export function semNumeroEmMaiusculas(modelo: ModeloResolvido): boolean {
  if (maiusculasNosSemNumero(modelo)) return true;
  if (!destaqueEmMaiusculas(modelo)) return false;
  if (guardaOsTitulosEmMaiusculas(modelo)) return true;
  const destaque = valorEfetivo(modelo, "titulos.semNumero", "destaque");
  const sozinho = valorEfetivo(modelo, "titulos.semNumero", "maiúsculas sozinho");
  return !!destaque && !!sozinho && daPessoa(modelo, destaque) && !daPessoa(modelo, sozinho);
}

/**
 * Um título sem número do modelo, como ele sai no trabalho: em maiúsculas quando a opção pede. O que a pessoa escreveu
 * (no modelo dela ou no trabalho) fica como ela escreveu; no PDF e no Word, as maiúsculas vêm depois, com o destaque,
 * como nos títulos do texto.
 */
export function tituloSemNumeroDoModelo(modelo: ModeloResolvido, elemento: string, propriedade: string): string | undefined {
  const v = valorEfetivo(modelo, elemento, propriedade);
  const emCaixaAlta = maiusculasNosSemNumero(modelo) || (destaqueEmMaiusculas(modelo) && guardaOsTitulosEmMaiusculas(modelo));
  return v && emCaixaAlta && !daPessoa(modelo, v) ? emMaiusculas(v.texto) : v?.texto;
}

/**
 * Como o modelo escreve o número dos títulos (etapa 3k-1a): a forma do número do
 * nível 1 (1, I ou A) e se leva ponto depois ("1." ou "1"). Os outros níveis
 * seguem em algarismos arábicos depois do número do nível 1 (I.1, I.1.1).
 */
export function formaDoNumeroDosTitulos(modelo: ModeloResolvido): { forma: FormaDoNumeroDoTitulo; pontoDepois: boolean } {
  const forma = valorEfetivo(modelo, "titulos", "forma do número")?.texto;
  const ponto = valorEfetivo(modelo, "titulos", "ponto depois do número")?.valor;
  return {
    forma: forma === "romanos" || forma === "letras" ? forma : "arábicos",
    pontoDepois: ponto?.tipo === "simnao" && ponto.valor,
  };
}

/** Se as seções de um apêndice ou de um anexo levam número (R27o-3). */
export function numeraAsSecoes(modelo: ModeloResolvido, tipo: ParteDoBloco["tipo"]): boolean {
  const v = valorEfetivo(modelo, `depois.${tipo}`, "numerar as seções")?.valor;
  return v?.tipo === "simnao" && v.valor;
}

/** Se um título leva número: o do texto, pelo nível; o de um apêndice ou anexo, pela opção dele. O "só este" do título desliga os dois. */
export const levaNumero = (modelo: ModeloResolvido, { nivel, excecoes, numaParte }: TituloParaContar): boolean =>
  numaParte ? numeraAsSecoes(modelo, numaParte.tipo) && excecoes?.["numerar sozinho"] !== "não" : numeraSozinho(modelo, nivel, excecoes);

/** A forma de cada título, na ordem do texto. */
export function formaDosTitulos(modelo: ModeloResolvido, titulos: TituloParaContar[], tipo: TipoDeTrabalho): FormaDoTitulo[] {
  const { forma: formaDoNumero, pontoDepois } = formaDoNumeroDosTitulos(modelo);
  const ponto = pontoDepois ? "." : "";
  /** Conta mais um no nível (a partir de 0) e devolve os números até ele. */
  const contar = (contagem: number[], nivel: number) => {
    contagem[nivel]++;
    for (let i = nivel + 1; i < 5; i++) contagem[i] = 0;
    return contagem.slice(0, nivel + 1);
  };
  const pulou = (partes: number[]) => partes.findIndex((n, i) => n === 0 && i < partes.length - 1);
  const doTexto = [0, 0, 0, 0, 0];
  // R27o-3: a contagem de cada apêndice e anexo, e o nível mais alto entre os títulos numerados dele.
  const dasPartes = new Map<string, { contagem: number[]; primeiro: number }>();
  const daParte = (p: ParteDoBloco) => `${p.tipo} ${p.letra}`;
  for (const t of titulos) {
    if (!t.numaParte || !levaNumero(modelo, t)) continue;
    const chave = daParte(t.numaParte);
    dasPartes.set(chave, { contagem: [0, 0, 0, 0, 0], primeiro: Math.min(t.nivel, dasPartes.get(chave)?.primeiro ?? 5) });
  }
  return titulos.map((t) => {
    const { nivel, excecoes, numaParte } = t;
    const forma: FormaDoTitulo = {
      paginaNova: !numaParte && comecaEmPaginaNova(modelo, nivel, tipo, excecoes),
      maiusculas: vaiEmMaiusculas(modelo, nivel, excecoes),
    };
    if (!levaNumero(modelo, t)) return forma;
    if (numaParte) {
      const { contagem, primeiro } = dasPartes.get(daParte(numaParte))!;
      const partes = contar(contagem, nivel - primeiro);
      const pulado = pulou(partes);
      return {
        ...forma,
        numero: `${numaParte.letra}.${partes.join(".")}${ponto}`,
        naParte: { letra: numaParte.letra, tipo: numaParte.tipo, nivel: nivel - primeiro },
        ...(pulado >= 0 ? { nivelPulado: (pulado + primeiro) as NivelDeTitulo } : {}),
      };
    }
    const partes = contar(doTexto, nivel - 1);
    const pulado = pulou(partes);
    // O número do nível 1 na forma do modelo (I, A...); os de baixo, em arábicos.
    const escritas = partes.map((n, i) => (i === 0 ? numeroNaForma(n, formaDoNumero) : String(n)));
    return { ...forma, numero: `${escritas.join(".")}${ponto}`, ...(pulado >= 0 ? { nivelPulado: (pulado + 1) as NivelDeTitulo } : {}) };
  });
}

/**
 * O número de seção que a pessoa escreveu no começo do título ("1.1 Contexto"),
 * para o Apud tirar quando numera sozinho. Mais estrito que o da v1: só partes
 * de 1 ou 2 algarismos, para "1964 e o golpe" não perder o ano. Numa seção numerada de um apêndice ou anexo
 * (`naParte`, R27o-3), também o que começa pela letra ("A.1 Perguntas").
 */
export function numeroEscritoNoTitulo(texto: string, naParte = false): { numero: string; resto: string } | undefined {
  const m = texto.match(/^\s*(\d{1,2}(?:\.\d{1,2})*\.?)\s+(?=\S)/) ?? (naParte ? texto.match(/^\s*([A-Z]{1,2}(?:\.\d{1,2})+\.?)\s+(?=\S)/) : null);
  return m ? { numero: m[1], resto: texto.slice(m[0].length) } : undefined;
}
