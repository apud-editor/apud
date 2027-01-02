// Os estilos do Word com a forma do modelo (6a-2): o Normal (o Texto), os
// títulos 1 a 5 (os "Título 1–5" do Word, com a numeração automática presa a
// eles, em numeracao.ts), o título sem número, a citação longa, a lista de
// referências (o "Bibliografia" do Word), as alíneas e as notas.
//
// Usar os estilos (e não a formatação parágrafo a parágrafo) é o que deixa o
// trabalho editável no Word como a pessoa espera: o Painel de Navegação, o
// sumário e "mudar todos os títulos de uma vez". O "só este" de um bloco vai
// como formatação direta no parágrafo dele (word.ts).

import { AlignmentType, TabStopType, UnderlineType, type IParagraphStyleOptions, type IStylesOptions } from "docx";
import type { FormaResolvida } from "../forma";
import { nomeNoWord } from "../forma/letras";
import { emPontos, mesmaMedida, type Destaque } from "../forma/medidas";
import { alturaDaLinhaSimplesEmPontos, espacoEmPontos } from "../forma/texto";
import type { FormaDoNivel } from "../forma/titulos";
import type { FormaDaEpigrafe } from "../forma/folhas";
import type { NivelDeTitulo, TamanhoDoEspaco } from "../documento/modelo";
import { idiomaDoApud } from "../modelos/idiomas";
import { estiloDoAlgoritmo } from "./algoritmo";
import { estilosDoCodigo } from "./codigo";
import { ESTILO_DO_NUMERO, NOME_DO_NUMERO } from "./estilo-do-numero";
import { alinhamento, entrelinha, faltaEmbaixoDaCitacao, meiosPontos, twips, twipsDeCm, twipsDePontos } from "./medidas";

/** O nome do estilo dos títulos sem número que entram no sumário (o campo Sumário os procura por ele; 6b-1c). */
export const NOME_DO_TITULO_SEM_NUMERO = "Título sem número";

/** Os nomes (ids) dos estilos que o Apud escreve. Os títulos e a "Bibliografia" são estilos próprios do Word, que ele mostra no idioma dele. */
export const ESTILOS = {
  titulo: (n: NivelDeTitulo) => `Heading${n}`,
  semNumero: "TituloSemNumero",
  semNumeroForaDoSumario: "TituloForaDoSumario",
  /** O título de um nível que não entra no sumário (o do trabalho, no começo do texto, e os de dentro do apêndice e do anexo). */
  tituloForaDoSumario: (n: NivelDeTitulo) => `Titulo${n}ForaDoSumario`,
  citacaoLonga: "CitacaoLonga",
  referencias: "Bibliography",
  alinea: "Alinea",
  epigrafe: "Epigrafe",
  nota: "FootnoteText",
  chamadaDaNota: "FootnoteReference",
  notaDeFim: "EndnoteText",
  chamadaDaNotaDeFim: "EndnoteReference",
  // 6b-2a: as figuras e as tabelas.
  legendaDaIlustracao: "LegendaDaIlustracao",
  legendaDaTabela: "LegendaDaTabela",
  fonteDaIlustracao: "FonteDaIlustracao",
  notaCorrida: "NotaNaLinhaDoTitulo",
  textoDaTabela: "TextoDaTabela",
  imagem: "ImagemDaFigura",
  indiceDeIlustracoes: "TableofFigures",
  // 6b-2b: o glossário e o índice remissivo ("Índice 1" e "Índice 2" são os estilos que o Word usa no campo INDEX).
  glossario: "Glossario",
  indice1: "Index1",
  indice2: "Index2",
  subtituloDoIndice: "SubtituloDoIndice",
} as const;

/**
 * Os nomes dos estilos da legenda (6b-2a): o campo da lista de todas as
 * ilustrações juntas os procura pelo nome (o `\t` do campo TOC), e o Word
 * guarda o nome de um estilo próprio igual em qualquer idioma. Sem vírgula nem
 * ponto e vírgula, que no campo separam um estilo do outro (R27p).
 */
export const NOME_DA_LEGENDA_DA_ILUSTRACAO = "Legenda da ilustração";
export const NOME_DA_LEGENDA_DA_TABELA = "Legenda da tabela";

/**
 * O nível com que a `docx` acha as legendas da lista de todas as ilustrações
 * juntas (6b-2a): o 9, que o sumário nunca usa (ele vai até o 5). Ele não chega
 * ao campo (R27p; listas.ts): o Word refaz as listas no estilo "Índice de
 * ilustrações". O estilo do nível fica com a mesma forma, porque sem ele a
 * `docx` põe o dela.
 */
export const NIVEL_DA_LISTA = 9;

/**
 * O recuo das linhas seguintes de uma nota "sob a primeira letra" (ABNT,
 * 6a-2b): o número fica numa coluna própria, até a tabulação. O Typst mede a
 * coluna nota a nota; o Word tem uma medida só, a de dois algarismos
 * sobrescritos e um respiro, na letra das notas (0,9 do tamanho dela: 9 pt na
 * letra 10, uns 3 mm).
 */
export const recuoDaNota = (forma: FormaResolvida): number => twipsDePontos(emPontos(forma.notas.tamanho) * 0.9);

/** O código do idioma como o Word o escreve ("pt-BR", "en-US"). */
export const idiomaNoWord = (codigo: string | undefined): string => idiomaDoApud(codigo).csl;

/** As marcas de um destaque, para o texto (as maiúsculas, quando o Apud pode mexer nelas). */
export function marcasDoDestaque(d: Destaque, maiusculas = false) {
  return {
    ...(d.negrito ? { bold: true } : {}),
    ...(d.italico ? { italics: true } : {}),
    ...(d.sublinhado ? { underline: { type: UnderlineType.SINGLE } } : {}),
    ...(maiusculas ? { allCaps: true } : {}),
  };
}

/** Um espaço do modelo (linhas ou pontos) em twips, com a linha que vale ali. */
export const espacoEmTwips = (t: TamanhoDoEspaco, forma: FormaResolvida, linha?: number): number => twipsDePontos(espacoEmPontos(t, forma.modelo, linha));

/** O alinhamento de um texto do modelo, no Word. */
const ALINHAMENTO_NO_WORD: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  "à esquerda": AlignmentType.LEFT,
  justificado: AlignmentType.JUSTIFIED,
  centralizado: AlignmentType.CENTER,
  "à direita": AlignmentType.RIGHT,
};

/** O alinhamento da frase e o da autoria da epígrafe, nos parágrafos dela (R27o-4). O da frase só quando alguém o escolheu: o do estilo é o do texto. */
export const alinhamentoDaEpigrafe = (e: FormaDaEpigrafe) => ({
  frase: e.alinhamento ? { alignment: ALINHAMENTO_NO_WORD[e.alinhamento] ?? AlignmentType.LEFT } : {},
  autoria: { alignment: ALINHAMENTO_NO_WORD[e.alinhamentoDaAutoria] ?? AlignmentType.RIGHT },
});

/** A letra de um estilo, quando não é a do texto (R27o-3). */
const letraPropria = (fonte: string, forma: FormaResolvida) => (fonte === forma.texto.fonte ? {} : { font: nomeNoWord(fonte) });

/** O estilo de um nível de título. Os níveis que correm no parágrafo (APA, 4 e 5) têm a forma do Texto: a linha é a do parágrafo que vem depois. */
function estiloDoTitulo(n: NivelDeTitulo, nivel: FormaDoNivel, forma: FormaResolvida, numerado: boolean): IParagraphStyleOptions {
  const t = forma.titulos;
  const run = { ...marcasDoDestaque(nivel.destaque, nivel.maiusculas), ...letraPropria(nivel.fonte, forma), size: meiosPontos(nivel.tamanho) };
  const numeracao = numerado ? { numbering: { reference: "titulos", level: n - 1 } } : {};
  if (nivel.naMesmaLinha) {
    return { id: ESTILOS.titulo(n), name: `Heading ${n}`, basedOn: "Normal", next: "Normal", quickFormat: true, run, paragraph: { outlineLevel: n - 1, ...numeracao } };
  }
  return {
    id: ESTILOS.titulo(n),
    name: `Heading ${n}`,
    basedOn: "Normal",
    next: "Normal",
    quickFormat: true,
    run,
    paragraph: {
      alignment: nivel.posicao === "centralizado" ? AlignmentType.CENTER : AlignmentType.LEFT,
      indent: { firstLine: 0, left: nivel.posicao === "com recuo" ? twips(forma.texto.recuo) : 0 },
      spacing: { before: espacoEmTwips(t.espacoAntes, forma), after: espacoEmTwips(t.espacoDepois, forma) },
      keepNext: true,
      keepLines: true,
      outlineLevel: n - 1,
      ...numeracao,
    },
  };
}

/** O id do estilo das entradas de um nível do sumário (o "Sumário 1" do Word). */
export const estiloDoSumario = (n: number) => `TOC${n}`;

/** Os estilos das entradas do sumário, um por nível de título (6b-1c; o PDF: `sumarioParaTypst`, typst.ts). */
function estilosDoSumario(forma: FormaResolvida): IParagraphStyleOptions[] {
  const f = forma.abertura.sumario;
  return forma.titulos.niveis.map((nivel, i) => {
    const n = i + 1;
    const proprio = f.destaquesPorNivel.get(n);
    const run = { ...(proprio ? marcasDoDestaque(proprio, proprio.maiusculas) : marcasDoDestaque(nivel.destaque, nivel.maiusculas)), ...letraPropria(nivel.fonte, forma) };
    return {
      id: estiloDoSumario(n),
      name: `toc ${n}`,
      basedOn: "Normal",
      next: "Normal",
      run,
      paragraph: {
        alignment: AlignmentType.LEFT,
        indent: { firstLine: 0, left: f.entradasRecuadas ? i * twips(f.recuoDeCadaNivel) : 0 },
        spacing: { before: n === 1 ? espacoEmTwips(f.espacoAntesDoNivel1, forma) : 0, after: 0, ...entrelinha(forma.texto.entrelinha) },
      },
    };
  });
}

/**
 * Os estilos das figuras e das tabelas (6b-2a): a legenda (uma para as
 * ilustrações e outra para as tabelas, para a lista de todas as ilustrações
 * juntas achar só as delas), com o destaque do número; a fonte e a nota, na
 * letra e na entrelinha do rodapé; o texto das células; o parágrafo da imagem,
 * em espaço simples; e as entradas das listas ("Índice de ilustrações"; o
 * "Sumário 9" igual, para a lista de todas juntas).
 */
function estilosDasIlustracoes(forma: FormaResolvida): IParagraphStyleOptions[] {
  const f = forma.ilustracoes;
  const legenda = {
    basedOn: "Normal",
    next: "Normal",
    run: marcasDoDestaque(f.destaqueDoNumero),
    paragraph: {
      alignment: alinhamento(f.legenda.alinhamentoDaIdentificacao),
      indent: { firstLine: 0 },
      spacing: { before: 0, after: 0, ...entrelinha(f.entrelinhaDaIdentificacao) },
    },
  };
  const entrada = {
    basedOn: "Normal",
    next: "Normal",
    paragraph: { alignment: AlignmentType.LEFT, indent: { firstLine: 0, left: 0 }, spacing: { before: 0, after: 0, ...entrelinha(forma.texto.entrelinha) } },
  };
  return [
    { id: ESTILOS.legendaDaIlustracao, name: NOME_DA_LEGENDA_DA_ILUSTRACAO, quickFormat: true, ...legenda },
    { id: ESTILOS.legendaDaTabela, name: NOME_DA_LEGENDA_DA_TABELA, quickFormat: true, ...legenda },
    // R27o-7: a nota que segue o título e as legendas das partes, na lista das legendas. Como a legenda, sem o destaque do número e fora das listas.
    ...(f.notaNoTitulo || f.noTrabalho.figuras === "legendas" ? [{ id: ESTILOS.notaCorrida, name: "Nota na linha do título", ...legenda, run: {} }] : []),
    {
      id: ESTILOS.fonteDaIlustracao,
      name: "Fonte da ilustração",
      basedOn: "Normal",
      next: "Normal",
      run: { size: meiosPontos(f.tamanhoDoRodape) },
      paragraph: {
        alignment: alinhamento(f.legenda.alinhamentoDaFonte),
        indent: { firstLine: 0 },
        spacing: { before: 0, after: 0, ...entrelinha(f.entrelinhaDoRodape) },
      },
    },
    {
      id: ESTILOS.textoDaTabela,
      name: "Texto da tabela",
      basedOn: "Normal",
      next: ESTILOS.textoDaTabela,
      run: mesmaMedida(f.tabela.tamanho, forma.texto.tamanho) ? {} : { size: meiosPontos(f.tabela.tamanho) },
      paragraph: { alignment: AlignmentType.LEFT, indent: { firstLine: 0, left: 0 }, spacing: { before: 0, after: 0, ...entrelinha(f.tabela.entrelinha) } },
    },
    { id: ESTILOS.imagem, name: "Imagem", basedOn: "Normal", next: "Normal", paragraph: { indent: { firstLine: 0 }, spacing: { before: 0, after: 0, ...entrelinha(1) } } },
    { id: ESTILOS.indiceDeIlustracoes, name: "table of figures", ...entrada },
    { id: estiloDoSumario(NIVEL_DA_LISTA), name: `toc ${NIVEL_DA_LISTA}`, ...entrada },
  ];
}

/**
 * Os estilos do índice remissivo (6b-2b; o PDF: `indiceParaTypst`, typst.ts):
 * as entradas ("Índice 1") com as linhas seguintes recuadas, os subcabeçalhos
 * ("Índice 2") um recuo para dentro, os dois na letra e na entrelinha do texto,
 * à esquerda e sem espaço entre as entradas; e o subtítulo dos assuntos e dos
 * nomes, em negrito. O Word usa os dois primeiros quando atualiza o índice.
 */
function estilosDoIndice(forma: FormaResolvida): IParagraphStyleOptions[] {
  const recuo = twips(forma.depois.indice.recuoDoSubcabecalho);
  const linha = { alignment: AlignmentType.LEFT, spacing: { before: 0, after: 0, ...entrelinha(forma.texto.entrelinha) } };
  return [
    { id: ESTILOS.indice1, name: "index 1", basedOn: "Normal", next: "Normal", paragraph: { ...linha, indent: { left: recuo, hanging: recuo } } },
    { id: ESTILOS.indice2, name: "index 2", basedOn: "Normal", next: "Normal", paragraph: { ...linha, indent: { left: 2 * recuo, hanging: recuo } } },
    { id: ESTILOS.subtituloDoIndice, name: "Subtítulo do índice", basedOn: "Normal", next: "Normal", run: { bold: true }, paragraph: { ...linha, indent: { firstLine: 0, left: 0 }, keepNext: true } },
  ];
}

/** Os estilos do trabalho, com a forma resolvida do modelo e o idioma dele; os do glossário e do índice, só quando o trabalho os tem (a forma do índice só é lida então). */
export function estilosDoWord(forma: FormaResolvida, idioma: string | undefined, partes: { glossario?: boolean; indice?: boolean; enunciados?: readonly IParagraphStyleOptions[]; codigo?: boolean; algoritmo?: boolean; numeros?: boolean; titulosForaDoSumario?: ReadonlySet<NivelDeTitulo> } = {}): IStylesOptions {
  const texto = forma.texto;
  const runDoTexto = { font: nomeNoWord(texto.fonte), size: meiosPontos(texto.tamanho), language: { value: idiomaNoWord(idioma) } };
  const t = forma.titulos;
  const refs = forma.referencias;
  const simples = alturaDaLinhaSimplesEmPontos(forma.modelo);
  const recuoDasReferencias = twipsDeCm(refs.recuoEmCm(false));
  const c = forma.citacoes.longa;
  const notas = forma.notas;
  const listas = forma.listas;
  const codigo = partes.codigo ? estilosDoCodigo(forma) : undefined;
  return {
    default: {
      document: {
        run: runDoTexto,
        paragraph: { spacing: { before: 0, after: 0, ...entrelinha(1) } },
      },
    },
    paragraphStyles: [
      {
        id: "Normal",
        name: "Normal",
        quickFormat: true,
        run: runDoTexto,
        paragraph: {
          alignment: alinhamento(texto.alinhamento),
          spacing: { before: 0, after: 0, ...entrelinha(texto.entrelinha) },
          indent: { firstLine: twips(texto.recuo) },
        },
      },
      ...t.niveis.map((nivel, i) => estiloDoTitulo((i + 1) as NivelDeTitulo, nivel, forma, nivel.numeraSozinho)),
      // R27p: o título que não entra no sumário, igual ao do nível dele. O nível de estrutura de texto comum precisa estar no estilo: num
      // parágrafo com o estilo "Título 1", o Word ignora o que vai escrito no parágrafo, e o título entrava no sumário ao atualizar. "Sem número" só
      // vai no nível que o Word numera: escrito à toa, ele tira o recuo que o título herda do texto (APA, níveis 4 e 5).
      ...[...(partes.titulosForaDoSumario ?? [])].sort().map((n) => ({
        id: ESTILOS.tituloForaDoSumario(n),
        name: `Título ${n} fora do sumário`,
        basedOn: ESTILOS.titulo(n),
        next: "Normal",
        paragraph: { ...(t.niveis[n - 1].numeraSozinho ? { numbering: false as const } : {}), outlineLevel: 9 },
      })),
      // O título sem número do texto (a lista de referências, as notas de fim): o do nível 1, sem número e na posição dos títulos sem número.
      {
        id: ESTILOS.semNumero,
        name: NOME_DO_TITULO_SEM_NUMERO,
        basedOn: ESTILOS.titulo(1),
        next: "Normal",
        quickFormat: true,
        ...(t.semNumero.fonte === t.niveis[0].fonte ? {} : { run: { font: nomeNoWord(t.semNumero.fonte) } }),
        paragraph: {
          ...(t.semNumero.centralizado ? { alignment: AlignmentType.CENTER } : {}),
          numbering: false,
          outlineLevel: 0,
        },
      },
      // A lista de cada capítulo (5d-1b): o mesmo título, fora do sumário e do Painel de Navegação.
      { id: ESTILOS.semNumeroForaDoSumario, name: "Título fora do sumário", basedOn: ESTILOS.semNumero, next: "Normal", paragraph: { outlineLevel: 9 } },
      {
        id: ESTILOS.citacaoLonga,
        name: "Citação longa",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { size: meiosPontos(c.tamanho) },
        paragraph: {
          ...(c.alinhamento ? { alignment: alinhamento(c.alinhamento) } : {}),
          indent: { left: twips(c.recuo), firstLine: 0 },
          // Embaixo, o que o PDF põe e a última linha da citação não deixa (R0d-5).
          spacing: { before: espacoEmTwips(c.espacoAntes, forma), after: Math.max(0, espacoEmTwips(c.espacoDepois, forma) + faltaEmbaixoDaCitacao(forma, c)), ...entrelinha(c.entrelinha) },
          // Os parágrafos da mesma citação não levam o espaço de fora entre eles.
          contextualSpacing: true,
        },
      },
      {
        id: ESTILOS.referencias,
        name: "Bibliography",
        basedOn: "Normal",
        next: ESTILOS.referencias,
        run: {
          ...(refs.fonte !== texto.fonte ? { font: nomeNoWord(refs.fonte) } : {}),
          ...(!mesmaMedida(refs.tamanho, texto.tamanho) ? { size: meiosPontos(refs.tamanho) } : {}),
        },
        paragraph: {
          alignment: alinhamento(refs.alinhamento),
          indent: { left: recuoDasReferencias, hanging: recuoDasReferencias },
          spacing: { before: 0, after: espacoEmTwips(refs.espacoEntre, forma, simples), ...entrelinha(refs.entrelinha) },
        },
      },
      {
        id: ESTILOS.alinea,
        name: "Alínea",
        basedOn: "Normal",
        next: ESTILOS.alinea,
        // R6k-3: as Listas com outro tamanho que o do Texto (em "Iguais" ou no modelo).
        ...(!mesmaMedida(listas.tamanho, texto.tamanho) ? { run: { size: meiosPontos(listas.tamanho) } } : {}),
        paragraph: {
          alignment: alinhamento(listas.alinhamento),
          spacing: entrelinha(listas.entrelinha),
          indent: { firstLine: 0 },
        },
      },
      {
        id: ESTILOS.epigrafe,
        name: "Epígrafe",
        basedOn: "Normal",
        next: "Normal",
        paragraph: { alignment: texto.alinhamento === "justificado" ? AlignmentType.JUSTIFIED : AlignmentType.LEFT, indent: { firstLine: 0 } },
      },
      // Os tipos de enunciado que o trabalho usa (R27c; enunciados.ts).
      ...(partes.enunciados ?? []),
      // As notas (6a-2b): a letra e a entrelinha delas, justificadas como o texto; na ABNT, as linhas seguintes
      // sob a primeira letra (o recuo deslocado e a tabulação depois do número); na APA, a nota corre.
      {
        id: ESTILOS.nota,
        name: "footnote text",
        basedOn: "Normal",
        run: { size: meiosPontos(notas.tamanho) },
        paragraph: {
          alignment: texto.alinhamento === "justificado" ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
          indent: notas.sobAPrimeiraLetra ? { left: recuoDaNota(forma), hanging: recuoDaNota(forma) } : { firstLine: 0 },
          ...(notas.sobAPrimeiraLetra ? { tabStops: [{ type: TabStopType.LEFT, position: recuoDaNota(forma) }] } : {}),
          spacing: { before: 0, after: 0, ...entrelinha(notas.entrelinha) },
        },
      },
      { id: ESTILOS.notaDeFim, name: "endnote text", basedOn: ESTILOS.nota },
      // O sumário (6b-1c): os estilos "Sumário 1" a "Sumário 5" do Word ("toc 1"…), com o destaque de cada nível
      // (o próprio do sumário ou o do título, como no PDF), a letra e a entrelinha do texto, alinhados à esquerda e,
      // com as entradas recuadas, um recuo a mais a cada nível.
      ...estilosDoSumario(forma),
      // As figuras e as tabelas (6b-2a; o PDF: `identificacao`, typst.ts).
      ...estilosDasIlustracoes(forma),
      // O código de programação (R27d-1; codigo.ts).
      ...(codigo ? [codigo.paragrafo] : []),
      // O algoritmo (R27d-2; algoritmo.ts).
      ...(partes.algoritmo ? [estiloDoAlgoritmo()] : []),
      // Os números "Pela vírgula" (R27e-2; numeros-da-tabela.ts): o texto da tabela, com outro nome.
      ...(partes.numeros ? [{ id: ESTILO_DO_NUMERO, name: NOME_DO_NUMERO, basedOn: ESTILOS.textoDaTabela, next: ESTILO_DO_NUMERO }] : []),
      // O glossário (6b-2b): os termos como o texto, sem o recuo da primeira linha (o PDF: `glossarioParaTypst`).
      ...(partes.glossario ? [{ id: ESTILOS.glossario, name: "Glossário", basedOn: "Normal", next: ESTILOS.glossario, paragraph: { indent: { firstLine: 0 } } }] : []),
      ...(partes.indice ? estilosDoIndice(forma) : []),
      // O cabeçalho e o rodapé (6b-1a): a letra do texto, sem recuo nem espaços, em espaço simples (as peças levam o tamanho delas).
      ...[
        { id: "Header", name: "header" },
        { id: "Footer", name: "footer" },
      ].map((e) => ({ ...e, basedOn: "Normal", paragraph: { alignment: AlignmentType.LEFT, indent: { firstLine: 0 }, spacing: { before: 0, after: 0, ...entrelinha(1) } } })),
    ],
    characterStyles: [
      ...(codigo ? [codigo.letra] : []),
      { id: ESTILOS.chamadaDaNota, name: "footnote reference", basedOn: "DefaultParagraphFont", run: { superScript: true } },
      { id: ESTILOS.chamadaDaNotaDeFim, name: "endnote reference", basedOn: "DefaultParagraphFont", run: { superScript: true } },
      // Os números das linhas (3n-1a), no tamanho do número da página, como no PDF.
      { id: "LineNumber", name: "line number", basedOn: "DefaultParagraphFont", run: { size: meiosPontos(forma.pagina.tamanhoDoNumero) } },
    ],
  };
}
