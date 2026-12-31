// O algoritmo no Word (R27d-2; o PDF: `algoritmoParaTypst`, typst.ts).
//
// Uma tabela de largura fixa, com uma linha por passo: a coluna do número, uma estreita por nível e a do texto. O traço de cada nível é a
// borda da esquerda da coluna dele, e a célula do texto junta as colunas que sobram: um parágrafo do Word só tem uma borda à esquerda, e
// dois níveis precisam de duas. A linha comprida continua alinhada, porque a célula começa onde o texto dela começa.
//
// - O número é o da numeração automática do Word: quem insere uma linha vê os números andarem, e a referência é um campo que o lê.
// - O fio de cima do título é a borda do parágrafo da legenda; o de baixo dele e o do fim são da tabela.
// - O que cabe numa página fica inteiro (`keepNext` em todas as linhas); no que não cabe, duas linhas de cada lado.
// - O algoritmo, as linhas citadas e o "fim" do programa têm um marcador: é por eles que o .docx volta como algoritmo.

import { AlignmentType, Bookmark, BorderStyle, LevelFormat, LevelSuffix, LineRuleType, Paragraph, Table, TableCell, TableLayoutType, TableRow, VerticalAlignTable, WidthType, type IParagraphStyleOptions, type NumberingDefinition, type ParagraphChild } from "docx";
import { alturaPorCima, numeroNoMeio } from "../algoritmo/typst";
import type { LinhaPronta } from "../algoritmo/trechos";
import type { FormaResolvida } from "../forma";
import { emPontos, PONTOS_POR_CM } from "../forma/medidas";
import { ESTILO_DO_ALGORITMO, marcadorDoAlgoritmo, marcadorDoFim, NOME_DO_ALGORITMO } from "./marcadores-do-algoritmo";
import { marcadorDaLinha } from "./marcadores-do-codigo";
import { twipsDePontos } from "./medidas";

const NUMERACAO = "linhas-do-algoritmo";
const FIO = { style: BorderStyle.SINGLE, size: 4, color: "auto" } as const;
const SEM_FIO = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
/** O fio de cima do título. */
export const FIO_DO_TITULO = { ...FIO, space: 3 } as const;
const CINZA = "666666";
/** O recuo de cada nível e o que vem antes do traço dele, em vezes o tamanho da letra, como no PDF. */
const PASSO = 1.5;
const ANTES_DO_TRACO = 0.45;
const VAO_DO_NUMERO = 0.75;
/** O espaço entre os fios e as linhas, e em cima e embaixo de cada linha, em pontos. */
const RESPIRO = 3;
const ENTRE_AS_LINHAS = 0.8;

const tamanhoDoNumero = (forma: FormaResolvida) => Math.round(emPontos(forma.texto.tamanho) * 0.8 * 2);

export const estiloDoAlgoritmo = (): IParagraphStyleOptions => ({
  id: ESTILO_DO_ALGORITMO,
  name: NOME_DO_ALGORITMO,
  basedOn: "Normal",
  next: ESTILO_DO_ALGORITMO,
  quickFormat: true,
  paragraph: { alignment: AlignmentType.LEFT, indent: { firstLine: 0, left: 0 }, spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO }, keepLines: true },
});

/** A numeração das linhas. Cada algoritmo começa a dele em 1. */
export const numeracaoDoAlgoritmo = (forma: FormaResolvida): NumberingDefinition => ({
  reference: NUMERACAO,
  levels: [
    {
      level: 0,
      format: LevelFormat.DECIMAL,
      text: "%1",
      start: 1,
      alignment: AlignmentType.LEFT,
      suffix: LevelSuffix.NOTHING,
      style: { paragraph: { indent: { left: 0, firstLine: 0 } }, run: { size: tamanhoDoNumero(forma), color: CINZA, bold: false, italics: false } },
    },
  ],
});

interface AlgoritmoNoWord {
  k: number;
  linhas: readonly LinhaPronta[];
  /** O que há em cada linha, na mesma ordem. */
  corpos: readonly ParagraphChild[][];
  semNumeros: boolean;
  forma: FormaResolvida;
  /** A largura de onde ele fica, em pontos. */
  largura: number;
  presoEmbaixo: boolean;
  /** As linhas que alguém aponta, pela posição de cada uma no documento. */
  apontadas?: ReadonlySet<number>;
}

export function linhasDoAlgoritmoNoWord({ k, linhas, corpos, semNumeros, forma, largura, presoEmbaixo, apontadas }: AlgoritmoNoWord): Table {
  const tamanho = emPontos(forma.texto.tamanho);
  // Sem nada escrito, uma linha em branco mostra o lugar dele.
  const passos: readonly LinhaPronta[] = linhas.length ? linhas : [{ nivel: 0, trechos: [] }];
  const maior = Math.max(1, ...passos.map((l) => l.numero ?? 0));
  const numerar = !semNumeros;
  const doNumero = numerar ? twipsDePontos((String(maior).length * 0.5 * 0.8 + VAO_DO_NUMERO) * tamanho) : 0;
  const total = twipsDePontos(largura);
  const fundo = Math.max(0, ...passos.map((l) => l.nivel));
  const passo = fundo ? Math.min(PASSO * tamanho * 20, (total - doNumero) / 2 / fundo) : 0;
  const antes = Math.round((passo * ANTES_DO_TRACO) / PASSO);
  // As colunas: a do número, o começo de quem está fora de todo bloco, uma por nível acima do mais fundo, e o resto.
  const colunas = [...(numerar ? [doNumero] : []), ...(fundo ? [antes, ...Array.from({ length: fundo - 1 }, () => Math.round(passo))] : [])];
  colunas.push(total - colunas.reduce((s, c) => s + c, 0));
  const primeira = numerar ? 1 : 0;
  const { tamanho: papel, margens } = forma.pagina.impressa;
  const inteiro = alturaPorCima({ linhas: passos, largura, tamanho }) < (papel.altura - margens.superior - margens.inferior) * PONTOS_POR_CM * 0.85;
  const ultima = passos.length - 1;
  const presa = (i: number) => (i === ultima ? presoEmbaixo : inteiro || i === 0 || i === ultima - 1);

  return new Table({
    rows: passos.map((l, i) => {
      const marcadores: ParagraphChild[] = [
        ...(i === 0 ? [new Bookmark({ id: marcadorDoAlgoritmo(k, semNumeros), children: [] })] : []),
        ...(l.indice !== undefined && apontadas?.has(l.indice) ? [new Bookmark({ id: marcadorDaLinha(k, l.indice), children: [] })] : []),
        ...(l.indice === undefined && linhas.length ? [new Bookmark({ id: marcadorDoFim(k, i), children: [] })] : []),
      ];
      const celula = (coluna: number, quantas: number, traco: boolean, margem: number, children: ParagraphChild[], numero = false) =>
        new TableCell({
          ...(quantas > 1 ? { columnSpan: quantas } : {}),
          width: { size: colunas.slice(coluna, coluna + quantas).reduce((s, c) => s + c, 0), type: WidthType.DXA },
          ...(numero && numeroNoMeio(l, largura / tamanho) ? { verticalAlign: VerticalAlignTable.CENTER } : {}),
          borders: { top: i === 0 ? FIO : SEM_FIO, bottom: i === ultima ? FIO : SEM_FIO, left: traco ? FIO : SEM_FIO, right: SEM_FIO },
          margins: { left: margem, right: numero ? twipsDePontos(VAO_DO_NUMERO * tamanho) : 0, top: 0, bottom: 0 },
          children: [
            new Paragraph({
              style: ESTILO_DO_ALGORITMO,
              ...(presa(i) ? { keepNext: true } : {}),
              spacing: { before: twipsDePontos(i === 0 ? RESPIRO : ENTRE_AS_LINHAS), after: twipsDePontos(i === ultima ? RESPIRO : ENTRE_AS_LINHAS) },
              ...(numero ? { alignment: AlignmentType.RIGHT } : {}),
              ...(numero && l.numero !== undefined ? { numbering: { reference: NUMERACAO, level: 0, instance: k }, indent: { left: 0, firstLine: 0 } } : {}),
              children,
            }),
          ],
        });
      // Num passo do nível 2: a coluna de fora, a do traço do nível 1 e o texto, que leva o traço do nível 2.
      const vazias = l.nivel ? [celula(primeira, 1, false, 0, []), ...Array.from({ length: l.nivel - 1 }, (_, d) => celula(primeira + 1 + d, 1, true, 0, []))] : [];
      const doTexto = primeira + l.nivel;
      return new TableRow({
        cantSplit: true,
        children: [
          ...(numerar ? [celula(0, 1, false, 0, marcadores, true)] : []),
          ...vazias,
          celula(doTexto, colunas.length - doTexto, l.nivel > 0, l.nivel ? Math.round(passo) - antes : 0, [...(numerar ? [] : marcadores), ...(corpos[i] ?? [])]),
        ],
      });
    }),
    width: { size: total, type: WidthType.DXA },
    columnWidths: colunas,
    layout: TableLayoutType.FIXED,
    margins: { left: 0, right: 0, top: 0, bottom: 0 },
    borders: { top: SEM_FIO, bottom: SEM_FIO, left: SEM_FIO, right: SEM_FIO, insideHorizontal: SEM_FIO, insideVertical: SEM_FIO },
  });
}
