// A numeração automática do Word (6a-2): a dos títulos (uma lista de vários
// níveis presa aos estilos Título 1 a 5) e a das alíneas (uma lista por bloco
// de lista, que recomeça em cada uma).
//
// Os títulos: o Word conta sozinho, como o Apud (modelos/titulos.ts): o nível
// 1 na forma do modelo (1, I ou A), os de baixo em arábicos depois dele (I.1,
// I.1.1), com o ponto depois quando o modelo pede. Um título que não leva
// número (o nível não numera, o "só este" desligou, ou ele está num apêndice)
// fica fora da lista: não gasta número nem zera os de baixo, como no Apud. Um
// nível pulado sai com zero (1.0.1), como no Word e no Apud. O `word.test.ts`
// ("os títulos: a numeração automática do Word dá o mesmo número do Apud")
// confere que o Word e o Apud dão o mesmo número.
//
// As alíneas: o marcador do modelo ("a)", "1.", "•", "—") vira o nível da
// lista do Word; o texto do item fica num recuo deslocado logo depois do
// marcador (no PDF, a coluna do marcador tem a largura dele; no Word, o recuo
// é fixo, pela largura estimada do marcador mais largo da lista).

import { AlignmentType, LevelFormat, LevelSuffix, type ILevelsOptions, type NumberingDefinition } from "docx";
import type { ItemDeLista, Lista } from "../documento/modelo";
import type { FormaResolvida } from "../forma";
import { marcadorNoMolde, type FormaDaLista, type MoldeDoMarcador } from "../forma/listas";
import { emPontos } from "../forma/medidas";
import { formaDoNumeroDosTitulos } from "../modelos/titulos";
import { ESTILOS } from "./estilos";
import { twips, twipsDePontos } from "./medidas";

/** A referência da lista dos títulos. */
export const LISTA_DOS_TITULOS = "titulos";

/** A lista de vários níveis dos títulos: o nível 1 na forma do modelo, os de baixo em arábicos. */
export function numeracaoDosTitulos(forma: FormaResolvida): NumberingDefinition {
  const { forma: formaDoNumero, pontoDepois } = formaDoNumeroDosTitulos(forma.modelo);
  const formato = formaDoNumero === "romanos" ? LevelFormat.UPPER_ROMAN : formaDoNumero === "letras" ? LevelFormat.UPPER_LETTER : LevelFormat.DECIMAL;
  const levels: ILevelsOptions[] = [1, 2, 3, 4, 5].map((n) => ({
    level: n - 1,
    format: n === 1 ? formato : LevelFormat.DECIMAL,
    text: `${Array.from({ length: n }, (_, i) => `%${i + 1}`).join(".")}${pontoDepois ? "." : ""}`,
    alignment: AlignmentType.LEFT,
    start: 1,
    // O número, um espaço e o título (no PDF, uma coluna própria com um quarto de letra entre os dois).
    suffix: LevelSuffix.SPACE,
    style: { style: ESTILOS.titulo(n as 1 | 2 | 3 | 4 | 5) },
  }));
  return { reference: LISTA_DOS_TITULOS, levels };
}

/**
 * A numeração das seções de um apêndice ou anexo (R27o-3): "A.1", "A.1.1". Cada parte tem a dela, com a letra escrita, e por isso a
 * contagem recomeça sozinha e as seções do texto não mudam.
 */
export const listaDaParte = ({ tipo, letra }: { tipo: string; letra: string }): string => `apud-secoes-do-${tipo}-${letra}`;
export function numeracaoDaParte(parte: { tipo: string; letra: string }, forma: FormaResolvida): NumberingDefinition {
  const ponto = formaDoNumeroDosTitulos(forma.modelo).pontoDepois ? "." : "";
  return {
    reference: listaDaParte(parte),
    levels: [0, 1, 2, 3, 4].map((level) => ({
      level,
      format: LevelFormat.DECIMAL,
      text: `${parte.letra}.${Array.from({ length: level + 1 }, (_, i) => `%${i + 1}`).join(".")}${ponto}`,
      alignment: AlignmentType.LEFT,
      start: 1,
      suffix: LevelSuffix.SPACE,
    })),
  };
}

/**
 * Como um título entra na numeração do Word: `nivel` (0 a 4) quando o Word o
 * numera, `false` quando ele sai sem o número do Word (o estilo do nível
 * numera, mas este não), `undefined` quando o estilo já diz o certo.
 */
export function numeracaoDoTitulo(nivel: number, automatico: boolean, estiloNumera: boolean): number | false | undefined {
  if (automatico === estiloNumera) return undefined;
  return automatico ? nivel : false;
}

// ---------------------------------------------------------------------------
// As alíneas

/** A largura de um caractere, em frações da letra (uma tabela curta, parecida com a do Times; o resto, meia letra). */
const LARGURAS: Record<string, number> = {
  i: 0.28, j: 0.28, l: 0.28, f: 0.33, t: 0.28, r: 0.33, m: 0.78, w: 0.72,
  ")": 0.33, "(": 0.33, ".": 0.25, ",": 0.25, ":": 0.28, "•": 0.35, "—": 1, "–": 0.5, "-": 0.33, " ": 0.25,
};

/** A largura estimada de um marcador, em frações da letra. */
export function larguraDoMarcador(marcador: string): number {
  return [...marcador].reduce((soma, c) => soma + (LARGURAS[c] ?? (c >= "A" && c <= "Z" ? 0.72 : 0.5)), 0);
}

/** O que separa o marcador do texto: um quarto de letra, como no PDF. */
const ENTRE_O_MARCADOR_E_O_TEXTO = 0.25;

/** Quantos itens com texto há em cada nível de uma lista (para a largura do marcador mais largo). */
function itensPorNivel(itens: ItemDeLista[], nivel = 0, contagem: number[] = []): number[] {
  const comTexto = itens.filter((i) => [i.trechos, ...(i.maisParagrafos ?? [])].some((p) => p.some((t) => !("texto" in t) || t.texto.trim())));
  contagem[nivel] = Math.max(contagem[nivel] ?? 0, comTexto.length);
  for (const i of itens) if (i.subitens?.length) itensPorNivel(i.subitens, nivel + 1, contagem);
  return contagem;
}

/** O molde do marcador de um nível. */
export const moldeDoNivel = (f: FormaDaLista, sequencia: boolean, nivel: number): MoldeDoMarcador =>
  nivel > 0 && f.moldes.sub ? f.moldes.sub : sequencia ? f.moldes.emSequencia : f.moldes.semSequencia;

/** O recuo de cada nível de uma lista: onde o marcador começa e onde o texto começa, em twips. */
export interface RecuoDoNivel {
  marcador: number;
  texto: number;
}

/** Os recuos de cada nível (até 9, o que o Word tem), pela forma da lista e pelos marcadores dela. */
export function recuosDaLista(b: Lista, f: FormaDaLista, tamanhoDaLetra: number): RecuoDoNivel[] {
  const contagem = itensPorNivel(b.itens);
  const recuos: RecuoDoNivel[] = [];
  for (let n = 0; n < 9; n++) {
    const molde = moldeDoNivel(f, b.sequencia, n);
    const itens = Math.max(1, contagem[n] ?? 1);
    const maisLargo = Math.max(...Array.from({ length: Math.min(itens, molde.tipo === "romano" ? 100 : 26) }, (_, i) => larguraDoMarcador(marcadorNoMolde(molde, i))), larguraDoMarcador(marcadorNoMolde(molde, itens - 1)));
    const marcador = n === 0 ? twips(f.recuo) : f.sobOTexto ? recuos[n - 1].texto : recuos[n - 1].marcador + twips(f.recuoSub);
    recuos.push({ marcador, texto: marcador + twipsDePontos((maisLargo + ENTRE_O_MARCADOR_E_O_TEXTO) * tamanhoDaLetra) });
  }
  return recuos;
}

/** A numeração do Word de um bloco de lista: cada nível com o molde dele e os recuos. */
export function numeracaoDaLista(referencia: string, b: Lista, f: FormaDaLista, forma: FormaResolvida): { config: NumberingDefinition; recuos: RecuoDoNivel[] } {
  const recuos = recuosDaLista(b, f, emPontos(forma.texto.tamanho));
  const levels: ILevelsOptions[] = recuos.map((r, n) => {
    const molde = moldeDoNivel(f, b.sequencia, n);
    const marca = `%${n + 1}`;
    const tipo =
      molde.tipo === "letra"
        ? { format: LevelFormat.LOWER_LETTER, text: `${molde.antes}${marca}${molde.depois}` }
        : molde.tipo === "numero"
          ? { format: LevelFormat.DECIMAL, text: `${molde.antes}${marca}${molde.depois}` }
          : molde.tipo === "romano"
            ? { format: LevelFormat.LOWER_ROMAN, text: `${molde.antes}${marca}${molde.depois}` }
            : { format: LevelFormat.BULLET, text: molde.antes };
    return {
      level: n,
      ...tipo,
      alignment: AlignmentType.LEFT,
      start: 1,
      suffix: LevelSuffix.TAB,
      style: { paragraph: { indent: { left: r.texto, hanging: r.texto - r.marcador } } },
    };
  });
  return { config: { reference: referencia, levels }, recuos };
}
