// A folha em faixas no Word (6b-1b): a capa, a folha de rosto, a página de
// título e a folha de aprovação. A regra (os grupos, os trechos, as frações do
// espaço que sobra) é a do PDF (forma/folha-em-faixas.ts); aqui, cada trecho
// vira um parágrafo do Word.
//
// O Word não tem a grade do Typst, que reparte sozinha o espaço que sobra
// entre o Topo, o Meio e o Pé. O Apud mede a folha com o paginador
// (medicao.ts) e põe a parte de cada fração no "espaço antes" do primeiro
// parágrafo do grupo de baixo: na página do Word, o resultado é o da grade.
//
// As afiliações (3k-1b): na lista com números, as marcas em sobrescrito; na
// nota de rodapé (ABNT), uma nota do Word com a marca própria (*, †...), que
// não entra na numeração das notas do texto (a marca é escrita em pos.ts, que
// a `docx` não escreve). O segundo autor da mesma afiliação repete a chamada
// por um campo NOTEREF, como a referência cruzada a uma nota no Word.

import { nomeNoWord } from "../forma/letras";
import { comAspasCurvas, TrocaDeAspas } from "../percurso/aspas";
import {
  AlignmentType,
  Bookmark,
  BorderStyle,
  FootnoteReferenceRun,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LineRuleType,
  Paragraph,
  Tab,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
  type IRunOptions,
  type ParagraphChild,
} from "docx";
import type { FolhaEmFaixas } from "../documento/modelo";
import type { FormaResolvida } from "../forma";
import { emPontos, mesmaMedida } from "../forma/medidas";
import { tituloESubtitulo, type FolhaArrumada, type PecaVisivel, type TrechoDaFolha } from "../forma/folha-em-faixas";
import type { PedacoDaPeca } from "../forma/pecas";
import { larguraDoTextoNaPagina } from "../forma/tabelas";
import type { Imagem } from "../documento/modelo";
import { campoDoWord } from "./enunciados";
import { tituloNoWord, type Escrita } from "./corrido";
import { ESTILOS, espacoEmTwips, marcasDoDestaque } from "./estilos";
import { imagemNoWord } from "./imagens";
import { entrelinha, meiosPontos, twipsDeCm, twipsDePontos } from "./medidas";
import type { NotasDoWord } from "./notas";
import type { ParagrafoDoWord } from "./secoes";

/** Um ponto em twips (o parágrafo vazio que separa os membros da banca). */
const UM_PONTO = 20;

/** Um centímetro em pixels de 96 por polegada (a medida das figuras na `docx`). */
export const PIXELS_POR_CM = 96 / 2.54;

/** Um centímetro em EMU (a medida das posições no Word). */
export const EMU_POR_CM = 360000;

/** O que a folha precisa saber do trabalho. */
export interface ContextoDaFolha {
  forma: FormaResolvida;
  notas: NotasDoWord;
  /** O texto corrido: por ele sai o título com aparência (R27e-3). */
  escrita: Escrita;
  /** As imagens do trabalho e as do modelo (a logo), pelo código. */
  imagens: Map<string, Imagem>;
  /** As marcas próprias das notas das afiliações, na ordem em que as chamadas aparecem no documento (pos.ts). */
  marcas: string[];
  /** O idioma do trabalho: as aspas retas viram as curvas dele, como no PDF (R0c-6). */
  idioma?: string;
}

/** O alinhamento de uma peça ("do meio para a direita" fica justificada, com o recuo do meio). */
const ALINHAMENTO_DA_PECA: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  "à esquerda": AlignmentType.LEFT,
  centralizada: AlignmentType.CENTER,
  "à direita": AlignmentType.RIGHT,
  "do meio para a direita": AlignmentType.JUSTIFIED,
};

/** O marcador da primeira chamada de uma afiliação: o alvo do NOTEREF da chamada repetida. */
export const marcadorDaAfiliacao = (folha: FolhaEmFaixas, n: number) => `_apud_afiliacao_${folha}_${n + 1}`;

/** A largura do texto na página, em twips. */
const larguraDoTexto = (forma: FormaResolvida) => twipsDeCm(larguraDoTextoNaPagina(forma.modelo));

/** A posição de uma peça como um parágrafo: o alinhamento e, do meio para a direita, o recuo da metade. */
function posicaoDaPeca(posicao: string, forma: FormaResolvida): ParagrafoDoWord {
  const meio = posicao === "do meio para a direita";
  return {
    alignment: ALINHAMENTO_DA_PECA[posicao] ?? AlignmentType.CENTER,
    indent: { firstLine: 0, left: meio ? Math.round(larguraDoTexto(forma) / 2) : 0 },
  };
}

/** A letra de uma peça: o tamanho e a letra (R27o-3), quando não são os do texto. */
const letraDaPeca = (p: PecaVisivel, forma: FormaResolvida): IRunOptions => ({
  ...(mesmaMedida(p.tamanho, forma.texto.tamanho) ? {} : { size: meiosPontos(p.tamanho) }),
  ...(p.fonte === forma.texto.fonte ? {} : { font: nomeNoWord(p.fonte) }),
});

/**
 * A folha como parágrafos do Word. `espacos`: a parte do espaço que sobra de
 * cada fração (em twips, da medição); sem ela, os grupos ficam juntos, como na
 * medição. A página de título no alto (MLA) é um grupo só.
 */
export function folhaEmFaixasNoWord(folha: FolhaEmFaixas, arrumada: FolhaArrumada, c: ContextoDaFolha, espacoDaFracao = 0): ParagrafoDoWord[] {
  const forma = c.forma;
  const afiliacoes = arrumada.afiliacoes;
  const chamadas = new Set<number>();

  const curvas = (texto: string) => comAspasCurvas(texto, c.idioma);
  const pedacos = (linha: PedacoDaPeca[], run: IRunOptions, aspas = new TrocaDeAspas()): ParagraphChild[] =>
    linha.flatMap((pd): ParagraphChild[] => {
      if ("trecho" in pd) return tituloNoWord([pd.trecho], c.escrita, run, aspas);
      if ("texto" in pd) return pd.texto ? [new TextRun({ ...run, text: aspas.trocar(pd.texto, c.idioma) })] : [];
      if (afiliacoes?.forma !== "nota de rodapé") return [new TextRun({ ...run, text: pd.marcas.join(","), superScript: true })];
      // A nota da afiliação, com a marca dela; o segundo autor da mesma afiliação repete a chamada (NOTEREF). O `\f` já dá
      // ao resultado o estilo das chamadas; com CHARFORMAT ou MERGEFORMAT, o Word tira o sobrescrito ao atualizar (R27j).
      return pd.afiliacoes.flatMap((n): ParagraphChild[] => {
        const a = afiliacoes.afiliacoes[n];
        const marcador = marcadorDaAfiliacao(folha, n);
        if (chamadas.has(n)) return campoDoWord(`NOTEREF ${marcador} \\f \\h`, a.marca, { ...run, superScript: true });
        chamadas.add(n);
        c.notas.registrarSemNumero();
        c.marcas.push(a.marca);
        const nota = new Paragraph({
          style: ESTILOS.nota,
          children: [new TextRun({ children: [forma.notas.sobAPrimeiraLetra ? new Tab() : " "] }), new TextRun(curvas(a.texto))],
        });
        return [new Bookmark({ id: marcador, children: [new FootnoteReferenceRun({ children: [nota] })] })];
      });
    });

  // Um trecho de texto, linha por linha; o título e o subtítulo juntos, depois de dois-pontos.
  const linhasDoTexto = (t: TrechoDaFolha): ParagraphChild[][] => {
    let filhos: ParagraphChild[] = [];
    const linhas = [filhos];
    const quebra = () => linhas.push((filhos = []));
    t.pecas.forEach((p, i) => {
      if (p.tipo !== "texto") return;
      const run: IRunOptions = { ...marcasDoDestaque(p.destaque, p.destaque.maiusculas), ...letraDaPeca(p, forma) };
      if (i > 0) {
        const a = t.pecas[i - 1];
        if (tituloESubtitulo(a.peca, p.peca) && a.tipo === "texto") {
          // Com o mesmo destaque, os dois-pontos levam o destaque; senão, ficam sem ele.
          const mesmo = JSON.stringify(a.destaque) === JSON.stringify(p.destaque);
          filhos.push(new TextRun({ ...(mesmo ? run : letraDaPeca(p, forma)), text: ":" + (a.subtituloEmbaixo ? "" : " ") }));
          if (a.subtituloEmbaixo) quebra();
        } else quebra();
      }
      p.linhas.forEach((linha, k) => {
        if (k > 0) quebra();
        filhos.push(...pedacos(linha, run));
      });
    });
    return linhas;
  };

  const paragrafosDoTrecho = (t: TrechoDaFolha, antes: number): ParagrafoDoWord[] => {
    const p = t.pecas[0];
    const espaco = antes ? { before: antes } : {};
    if (p.tipo === "logo") return [{ ...posicaoDaPeca(p.posicao, forma), spacing: { ...espaco, ...entrelinha(1) }, children: logo(p) }];
    if (p.tipo === "logos") return linhaDeLogos(p, antes);
    if (p.tipo === "notaDoAutor") return notaDoAutor(p, espaco);
    if (p.tipo === "banca") return banca(p, espaco);
    const linhas = linhasDoTexto(t);
    const paragrafo = (children: ParagraphChild[], k = 0) => ({ ...posicaoDaPeca(p.posicao, forma), spacing: { ...(k ? {} : espaco), ...entrelinha(p.entrelinha) }, children });
    // Justificado, um parágrafo por linha: o Word estica a linha que termina numa quebra (o orientador e o coorientador, R27o-4).
    if (p.posicao === "do meio para a direita") return linhas.map(paragrafo);
    return [paragrafo(linhas.flatMap((l, k) => [...(k ? [new TextRun({ break: 1 })] : []), ...l]))];
  };

  /**
   * A linha de logos (R27o-4): cada imagem presa à linha dela, no lugar que a forma deu, num parágrafo vazio com a altura
   * da mais alta. O espaço antes vai num parágrafo à parte: o Word e o LibreOffice não contam igual o espaço de um
   * parágrafo que segura uma imagem.
   */
  const linhaDeLogos = (p: Extract<PecaVisivel, { tipo: "logos" }>, antes: number): ParagrafoDoWord[] => {
    const naBeira = p.daBeira !== undefined;
    const medidas = p.logos.flatMap((l) => {
      const imagem = c.imagens.get(l.imagem);
      const img = imagem && imagemNoWord(imagem);
      return img ? [{ ...l, img, altura: img.largura && img.altura ? (l.largura * img.altura) / img.largura : l.largura }] : [];
    });
    const altura = Math.max(0, ...medidas.map((l) => l.altura));
    const sobra = p.noAlto ? altura - (forma.pagina.impressa.margens.superior - p.daBeira!) : altura;
    const vazio = (twips: number) => ({ indent: { firstLine: 0 }, spacing: { before: 0, after: 0, line: Math.max(UM_PONTO, Math.round(twips)), lineRule: LineRuleType.EXACT } });
    const filhos = medidas.map(
      (l) =>
        new ImageRun({
          type: l.img.tipo,
          data: l.img.dados,
          transformation: { width: Math.round(l.largura * PIXELS_POR_CM), height: Math.round(l.altura * PIXELS_POR_CM) },
          altText: { name: "Logo", description: "Logo", title: "Logo" },
          floating: {
            horizontalPosition: { relative: naBeira ? HorizontalPositionRelativeFrom.PAGE : HorizontalPositionRelativeFrom.COLUMN, offset: Math.round(l.x * EMU_POR_CM) },
            verticalPosition: {
              relative: p.noAlto ? VerticalPositionRelativeFrom.PAGE : VerticalPositionRelativeFrom.PARAGRAPH,
              offset: Math.round(((altura - l.altura) / 2 + (p.noAlto ? p.daBeira! : 0)) * EMU_POR_CM),
            },
            allowOverlap: true,
            wrap: { type: TextWrappingType.NONE },
          },
        }),
    );
    return [...(antes >= UM_PONTO ? [{ ...vazio(antes), children: [] }] : []), { ...vazio(twipsDeCm(sobra)), children: filhos }];
  };

  const logo = (p: Extract<PecaVisivel, { tipo: "logo" }>): ParagraphChild[] => {
    const imagem = c.imagens.get(p.imagem);
    const noWord = imagem && imagemNoWord(imagem);
    if (!noWord) return [];
    const largura = (emPontos(p.largura) / 72) * 2.54 * PIXELS_POR_CM;
    const altura = noWord.largura && noWord.altura ? (largura * noWord.altura) / noWord.largura : largura;
    return [new ImageRun({ type: noWord.tipo, data: noWord.dados, transformation: { width: Math.round(largura), height: Math.round(altura) }, altText: { name: "Logo", description: "Logo", title: "Logo" } })];
  };

  // A nota do autor da APA: o rótulo na posição da peça e os parágrafos com o alinhamento e o recuo do texto.
  const notaDoAutor = (p: Extract<PecaVisivel, { tipo: "notaDoAutor" }>, espaco: { before?: number }): ParagrafoDoWord[] => {
    const letra = letraDaPeca(p, forma);
    const d = p.nota.destaqueDoRotulo;
    const rotulo: ParagrafoDoWord[] = p.nota.rotulo
      ? [{ ...posicaoDaPeca(p.posicao, forma), spacing: { ...espaco, ...entrelinha(p.entrelinha) }, children: [new TextRun({ ...marcasDoDestaque(d, d.maiusculas), ...letra, text: p.nota.rotulo })] }]
      : [];
    return [
      ...rotulo,
      ...p.paragrafos.map((texto, k) => ({
        ...(k === 0 && !rotulo.length ? { spacing: espaco } : {}),
        children: [new TextRun({ ...letra, text: curvas(texto) })],
      })),
    ];
  };

  // A banca: o rótulo e, para cada membro, o espaço para a assinatura, a linha (a borda de cima) na largura do modelo e o nome embaixo.
  const banca = (p: Extract<PecaVisivel, { tipo: "banca" }>, espaco: { before?: number }): ParagrafoDoWord[] => {
    const letra = letraDaPeca(p, forma);
    const b = p.banca;
    const total = larguraDoTexto(forma);
    const linha = Math.min(total, twipsDePontos(emPontos(b.larguraDaLinha)));
    const lado = p.posicao === "do meio para a direita" ? "meio" : p.posicao;
    const recuos =
      lado === "meio"
        ? { left: Math.round(total / 2), right: Math.max(0, Math.round(total / 2) - linha) }
        : lado === "à esquerda"
          ? { left: 0, right: total - linha }
          : lado === "à direita"
            ? { left: total - linha, right: 0 }
            : { left: Math.round((total - linha) / 2), right: Math.round((total - linha) / 2) };
    const alinhamento = lado === "meio" || lado === "à esquerda" ? AlignmentType.LEFT : lado === "à direita" ? AlignmentType.RIGHT : AlignmentType.CENTER;
    const base = { alignment: alinhamento, spacing: entrelinha(p.entrelinha) };
    const saida: ParagrafoDoWord[] = [];
    if (b.rotulo) {
      const d = b.destaqueDoRotulo;
      saida.push({
        ...base,
        indent: { firstLine: 0, left: lado === "meio" ? recuos.left : 0 },
        alignment: lado === "meio" ? AlignmentType.LEFT : (ALINHAMENTO_DA_PECA[p.posicao] ?? AlignmentType.CENTER),
        spacing: { ...espaco, ...entrelinha(p.entrelinha) },
        children: [new TextRun({ ...marcasDoDestaque(d, d.maiusculas), ...letra, text: b.rotulo })],
      });
    }
    const assinatura = espacoEmTwips(b.espacoParaAssinatura, forma);
    p.membros.forEach((m, k) => {
      // R27o-4: a titulação e o nome com o destaque deles; a função e a instituição da mesma linha, não.
      const doNome: IRunOptions = { ...marcasDoDestaque(b.destaqueDoNome, b.destaqueDoNome.maiusculas), ...letra };
      const normal = JSON.stringify(doNome) === JSON.stringify(letra);
      const primeira = normal
        ? [{ ...letra, text: curvas(m.nome + m.resto) }]
        : [...(m.nome ? [{ ...doNome, text: curvas(m.nome) }] : []), ...(m.resto ? [{ ...letra, text: curvas(m.resto) }] : [])];
      const linhas: IRunOptions[][] = [primeira, ...m.deBaixo.map((l) => [{ ...letra, text: curvas(l) }])].filter((l) => l.some((r) => r.text));
      const antes = k === 0 && !b.rotulo ? (espaco.before ?? 0) + assinatura : assinatura;
      // O espaço para a assinatura num parágrafo vazio, sem borda, de um ponto: o Word junta as bordas de dois
      // parágrafos iguais seguidos numa caixa só, e a linha do segundo membro sumiria.
      saida.push({
        indent: { firstLine: 0 },
        spacing: { before: Math.max(0, antes - UM_PONTO), after: 0, line: UM_PONTO, lineRule: LineRuleType.EXACT },
        keepNext: true,
        children: [],
      });
      saida.push({
        ...base,
        indent: { firstLine: 0, ...recuos },
        spacing: { before: 0, ...entrelinha(p.entrelinha) },
        border: { top: { style: BorderStyle.SINGLE, size: 4, space: 4, color: "auto" } },
        keepLines: true,
        children: linhas.flatMap((l, i) => [...(i ? [new TextRun({ break: 1 })] : []), ...l.map((r) => new TextRun(r))]),
      });
    });
    return saida;
  };

  const saida: ParagrafoDoWord[] = [];
  let pendente = 0;
  for (const l of arrumada.linhas) {
    if ("fracao" in l) {
      pendente += l.fracao * espacoDaFracao;
      continue;
    }
    l.grupo.forEach((t, i) => {
      const antes = espacoEmTwips(t.pecas[0].espacoAntes, forma) + (i === 0 ? Math.round(pendente) : 0);
      saida.push(...paragrafosDoTrecho(t, antes));
    });
    if (l.grupo.length) pendente = 0;
  }
  // Uma folha sem nada: um parágrafo vazio (a seção precisa de um).
  return saida.length ? saida : [{ children: [] }];
}

/** A soma das frações da folha (para repartir o espaço que sobra). */
export const fracoesDaFolha = (a: FolhaArrumada): number => a.linhas.reduce((s, l) => s + ("fracao" in l ? l.fracao : 0), 0);
