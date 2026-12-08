// O conversor do Word (6a-2, decisão 33): o segundo conversor do Apud, ao lado
// do Typst. Ele lê o mesmo documento, a mesma forma resolvida (src/forma/), as
// mesmas listas prontas e as mesmas citações montadas, e escreve um .docx com
// a biblioteca `docx` (MIT). Não lê o modelo (src/forma/sem-leitura.test.ts):
// se faltar um valor, ele entra na forma resolvida.
//
// O que sai (6a-2, o texto): os títulos com os estilos do Word e a numeração
// automática dele (os níveis 4 e 5 da APA pelo separador de estilo), os
// parágrafos com o "só este", o Espaço, a quebra de página, as alíneas, a
// citação longa, a epígrafe no texto, as listas de referências e o bloco
// "Referência da obra", as citações e as notas, o idioma. A página é
// provisória: uma seção, com o papel e as margens do modelo (a numeração, os
// cabeçalhos, a Abertura e o frente e verso são da 6b-1; as figuras, as
// tabelas e as partes depois do texto, da 6b-2).
//
// As notas (6a-2b): de rodapé ou de fim do Word, com o filete do modelo
// (pos.ts); as notas de fim e a numeração por capítulo pedem seções, cortadas
// onde o PDF fecha as notas; as expressões latinas escolhem pela página que o
// paginador do `docx` estima (notas.ts).
//
// Um bloco que o conversor não conhece não sai, e a exportação continua
// (decisão 33): quem exporta recebe o aviso (`BLOCOS_DO_WORD`).

import { AlignmentType, Document, EndnotePosition, NoteNumberRestart, NumberFormat, Packer, Paragraph, SectionType, TextRun, UnderlineType, type IParagraphOptions, type IRunOptions, type ISectionOptions, type NumberingDefinition } from "docx";
import { layoutDocument } from "docx/layout";
import { ehParteDepoisDoTexto, ehTexto, type Bloco, type CitacaoLonga, type Documento, type Epigrafe, type Excecoes, type ItemDeLista, type Lista, type Paragrafo, type Titulo, type Trecho } from "../documento/modelo";
import { formaResolvida, mesmaMedida } from "../forma";
import { avisoDoBlocoQueNaoSai, BLOCOS_DO_WORD, type AvisoDoConversor } from "../forma/blocos";
import { paragrafosDaCitacaoNoWord } from "../forma/citacoes";
import { larguraDoTextoNaPagina } from "../forma/tabelas";
import { alturaDaLinhaSimplesEmPontos, espacosDoParagrafo, formaDoParagrafo, mesmaFormaDoParagrafo } from "../forma/texto";
import type { FormaDoNivel } from "../forma/titulos";
import { enfaseNosParagrafos } from "../citacoes/enfase";
import type { CitacaoMontada } from "../citacoes/motor";
import type { ListaPronta, ListasProntas, ReferenciaPronta } from "../citacoes/lista";
import { comAsMudancas, referenciaDoBloco, referenciasDasNotas } from "../citacoes/lista-a-mao";
import { pontoDaCitacaoLonga } from "../conversor/elementos";
import { ilustracoesPeloId, numerarIlustracoes, REFERENCIA_SEM_ALVO, textoDaReferencia } from "../modelos/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { semEspaco } from "../modelos/valores";
import { TrocaDeAspas } from "../percurso/aspas";
import { citacoesDoTrabalho } from "../percurso/citacoes";
import { blocosDentroDeParte, finalQueFalta, formasDosTitulos, numeroETexto, temConteudo } from "../percurso/titulos";
import { corrido, filhosDoWord, marcadorDaIlustracao, pecasDaLista, type Escrita } from "./corrido";
import { espacoEmTwips, estilosDoWord, ESTILOS, marcasDoDestaque } from "./estilos";
import { alinhamento, entrelinha, meiosPontos, twips, twipsDeCm } from "./medidas";
import { LISTA_DOS_TITULOS, numeracaoDaLista, numeracaoDosTitulos, numeracaoDoTitulo } from "./numeracao";
import { mesmasPaginas, NotasDoWord, paginasDasNotas, type PaginasDasNotas } from "./notas";
import { depoisDeMontar } from "./pos";

export interface OpcoesDoWord {
  /** O nome do trabalho, para as propriedades do arquivo. */
  titulo?: string;
  /** As listas de referências prontas (citacoes/lista.ts): obrigatórias quando há lista ou nota do Apud que pede a referência completa. */
  listas?: ListasProntas;
  /** As citações prontas de um estilo importado (citacoes/do-estilo.ts), na ordem do texto. */
  citacoes?: CitacaoMontada[];
  /** Chamada para cada bloco que este conversor não sabe escrever (decisão 33). */
  avisar?(aviso: AvisoDoConversor): void;
}

/** O formato no aviso dos blocos que não saem. */
const FORMATO = "Word";

/** Um parágrafo antes de virar Word (o espaço antes ainda pode crescer com o Espaço de cima). */
type ParagrafoDoWord = { -readonly [K in keyof IParagraphOptions]: IParagraphOptions[K] } & { spacing?: { before?: number; after?: number; line?: number; lineRule?: "auto" | "exact" | "atLeast" } };

/** Quantas vezes, no máximo, o paginador estima as páginas das notas (as expressões latinas, 6a-2b). */
const VEZES_DO_PAGINADOR = 3;

/**
 * O documento do Word do trabalho (para gravar: `documentoParaWord`). Com as
 * expressões latinas ou o "ref." da numeração que recomeça a cada página
 * (6a-2b), o Word é montado e o paginador do `docx` estima a página de cada
 * nota; com elas, monta de novo, até as páginas pararem de mudar.
 */
export function documentoDoWord(doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoWord = {}): Document {
  // As montagens para o paginador não avisam: o aviso dos blocos que não saem vem uma vez, da montagem final.
  const semAviso: OpcoesDoWord = { ...opcoes, avisar: undefined };
  const primeira = montar(doc, modelo, semAviso, undefined, true);
  if (!primeira.notas.pediuAPagina) return montar(doc, modelo, opcoes).documento;
  let montado = primeira;
  let paginas: PaginasDasNotas | undefined;
  for (let vez = 0; vez < VEZES_DO_PAGINADOR; vez++) {
    const novas = paginasDasNotas(layoutDocument(montado.documento, { guess: true }), montado.notas.ordem, montado.notas.fim);
    if (paginas && mesmasPaginas(paginas, novas)) break;
    paginas = novas;
    montado = montar(doc, modelo, semAviso, paginas, true);
  }
  return montar(doc, modelo, opcoes, paginas).documento;
}

/** O Word montado uma vez: o documento e as notas dele. `continua`: para o paginador, a numeração das notas sem recomeçar. */
function montar(doc: Documento, modeloDoTrabalho: ModeloResolvido, opcoes: OpcoesDoWord, paginas?: PaginasDasNotas, continua = false): { documento: Document; notas: NotasDoWord } {
  const forma = formaResolvida(modeloDoTrabalho, doc.dados.idioma);
  const modelo = forma.modelo;
  const citacoes = citacoesDoTrabalho(doc, modelo, opcoes.citacoes);
  const prontas = opcoes.listas;
  if (citacoes.notasPedemReferencias && !prontas) throw new Error("falta a lista de referências pronta (citacoes/lista.ts) para escrever as notas");

  // As figuras e tabelas, numeradas (para a referência cruzada): o marcador de cada uma, pela ordem.
  const numeros = numerarIlustracoes(doc.blocos, modelo);
  const alvos = ilustracoesPeloId(numeros);
  const ordemDaIlustracao = new Map(numeros.map((n, k) => [n.bloco, k + 1]));
  const notas = new NotasDoWord(forma.notas, paginas, continua);
  const escrita: Escrita = {
    notas,
    citacoes,
    enfase: forma.citacoes.enfase,
    idioma: doc.dados.idioma,
    referencia: (alvo) => {
      const n = alvos.get(alvo);
      if (!n) return { texto: REFERENCIA_SEM_ALVO };
      return { texto: textoDaReferencia(n), marcador: marcadorDaIlustracao(ordemDaIlustracao.get(n.bloco)!) };
    },
    ...(citacoes.notasPedemReferencias ? { referenciasDasNotas: referenciasDasNotas(prontas, doc.blocos) } : {}),
  };

  const dentroDeParte = blocosDentroDeParte(doc);
  const formasDosTitulosDoTexto = formasDosTitulos(doc, modelo, dentroDeParte);
  const numeracoes: NumberingDefinition[] = [numeracaoDosTitulos(forma)];
  // As seções (6a-2b): uma só, menos quando as notas pedem mais (as notas de fim saem no fim da seção; a
  // numeração por capítulo recomeça a cada seção). Cada seção começa onde o PDF fecha as notas de fim.
  const secoes: ParagrafoDoWord[][] = [[]];
  let saida = secoes[0];
  // O Espaço e a quebra de página ficam esperando o bloco de baixo (o Espaço vira o espaço antes dele, em pontos).
  let espacoPendente = 0;
  let quebraPendente = false;
  const por = (p: ParagrafoDoWord) => {
    if (espacoPendente) {
      p.spacing = { ...p.spacing, before: (p.spacing?.before ?? antesDoEstilo(p.style)) + espacoPendente };
      espacoPendente = 0;
    }
    if (quebraPendente) {
      p.pageBreakBefore = true;
      quebraPendente = false;
    }
    saida.push(p);
  };
  // O espaço antes que o estilo já dá (o Espaço soma com ele).
  const antesDoEstilo = (estilo: string | undefined): number => {
    if (estilo?.startsWith("Heading") && !forma.titulos.niveis[Number(estilo.slice(7)) - 1]?.naMesmaLinha) return espacoEmTwips(forma.titulos.espacoAntes, forma);
    if (estilo === ESTILOS.semNumero || estilo === ESTILOS.semNumeroForaDoSumario) return espacoEmTwips(forma.titulos.espacoAntes, forma);
    if (estilo === ESTILOS.citacaoLonga) return espacoEmTwips(forma.citacoes.longa.espacoAntes, forma);
    return 0;
  };

  // As listas de referências (5a, 5d-1b): cada bloco com a sua; as consultadas, com o da última lista.
  const listaDoBloco = new Map<Bloco, ListaPronta>((prontas?.porBloco ?? []).map((l) => [doc.blocos[l.bloco], l.lista]));
  const ondeAsConsultadas = prontas?.consultadas ? doc.blocos[prontas.porBloco[prontas.porBloco.length - 1]?.bloco ?? doc.blocos.findIndex((b) => b.tipo === "referencias")] : undefined;
  const jaSairam = new Set<Bloco>();
  const temObras = (b: Bloco) => (listaDoBloco.get(b)?.referencias.length ?? 0) > 0 || (b === ondeAsConsultadas && (prontas?.consultadas?.referencias.length ?? 0) > 0);

  const fimDoTrabalho = forma.notas.lugar === "trabalho";
  let notasDoTrabalhoSairam = false;
  // As notas de fim da seção: o título delas, como último parágrafo (o Word põe as notas logo depois).
  const fecharAsNotasDeFim = () => {
    if (!notas.fim || !notas.naSecao) return;
    const novaPagina = fimDoTrabalho && forma.depois.comecaEmPaginaNova({ tipo: "referencias" }, doc.dados.tipo);
    por({ style: fimDoTrabalho ? ESTILOS.semNumero : ESTILOS.semNumeroForaDoSumario, ...(novaPagina ? { pageBreakBefore: true } : {}), children: [new TextRun(forma.notas.titulo)] });
  };
  const novaSecao = () => {
    if (!saida.length) return;
    saida = [];
    secoes.push(saida);
    notas.novaSecao();
  };

  for (let i = 0; i < doc.blocos.length; i++) {
    const b = doc.blocos[i];
    // Onde o PDF fecha as notas de fim (typst.ts): antes de cada capítulo e do que vem depois do texto (no fim de
    // cada capítulo), ou antes do primeiro elemento depois do texto (no fim do trabalho). A numeração do rodapé
    // que recomeça a cada capítulo também ganha uma seção por capítulo.
    const capitulo = b.tipo === "titulo" && b.nivel === 1;
    const depoisDoTexto = b.tipo === "referencias" || b.tipo === "glossario" || b.tipo === "indice" || ehParteDepoisDoTexto(b);
    const porCapitulo = forma.notas.lugar === "capitulo" ? capitulo || depoisDoTexto : forma.notas.lugar === "pe" && forma.notas.numeracao === "capitulo" && capitulo;
    const doTrabalho = fimDoTrabalho && depoisDoTexto && !notasDoTrabalhoSairam;
    if (porCapitulo || doTrabalho) {
      fecharAsNotasDeFim();
      novaSecao();
      if (doTrabalho) notasDoTrabalhoSairam = true;
    }
    if (!BLOCOS_DO_WORD.has(b.tipo)) {
      opcoes.avisar?.(avisoDoBlocoQueNaoSai(i, b.tipo, FORMATO));
      continue;
    }
    switch (b.tipo) {
      case "titulo": {
        if (!temConteudo(b.trechos)) break;
        const seguinte = doc.blocos[i + 1];
        const nivel = forma.titulos.doNivel(b.nivel, b.excecoes);
        const juntar = nivel.naMesmaLinha && seguinte?.tipo === "paragrafo" && temConteudo(seguinte.trechos);
        for (const p of tituloParaWord(b, juntar ? seguinte : undefined)) por(p);
        if (juntar) i++;
        break;
      }
      case "paragrafo": {
        if (!temConteudo(b.trechos)) break;
        por(paragrafoParaWord(b.trechos, b.excecoes));
        break;
      }
      case "lista":
        listaParaWord(b);
        break;
      case "quebra":
        quebraPendente = true;
        break;
      case "espaco":
        espacoPendente += espacoEmTwips(b, forma);
        break;
      case "citacaoLonga":
        citacaoLongaParaWord(b);
        break;
      case "epigrafe":
        epigrafeParaWord(b);
        break;
      case "referencias":
        referenciasParaWord(b);
        break;
      case "referenciaDaObra": {
        const existe = doc.referencias.some((x) => x.id === b.obra);
        if (existe && !prontas?.daObra) throw new Error("falta a referência pronta (citacoes/lista.ts) para escrever o bloco “Referência da obra”");
        const pronta = prontas?.daObra?.[b.obra];
        const { referencia } = referenciaDoBloco(existe ? pronta?.referencias[0] : undefined, b, prontas?.ordem);
        if (!referencia) break;
        // Na forma da lista, com o espaço entre as referências antes e depois (5f-3).
        const p = referenciaParaWord(referencia, pronta?.recuoDoEstilo ?? false);
        const entre = espacoEmTwips(forma.referencias.espacoEntre, forma, alturaDaLinhaSimplesEmPontos(modelo));
        por({ ...p, spacing: { ...p.spacing, before: entre } });
        break;
      }
    }
  }
  // O Espaço no fim do texto vira o espaço depois do último parágrafo (3m-1).
  if (espacoPendente && saida.length) {
    const ultimo = saida[saida.length - 1];
    ultimo.spacing = { ...ultimo.spacing, after: (ultimo.spacing?.after ?? 0) + espacoPendente };
  }
  fecharAsNotasDeFim();

  const impressa = forma.pagina.impressa;
  // As notas de rodapé que recomeçam (a cada página, a cada capítulo) e as de fim, em algarismos e no fim da seção.
  const restart = continua ? undefined : forma.notas.numeracao === "pagina" ? NoteNumberRestart.EACH_PAGE : forma.notas.numeracao === "capitulo" ? NoteNumberRestart.EACH_SECTION : undefined;
  const propriedades: ISectionOptions["properties"] = {
    page: {
      size: impressa.papel === "Carta" ? { width: 12240, height: 15840 } : { width: 11906, height: 16838 },
      margin: {
        top: twipsDeCm(impressa.margens.superior),
        bottom: twipsDeCm(impressa.margens.inferior),
        left: twipsDeCm(impressa.margens.esquerda),
        right: twipsDeCm(impressa.margens.direita),
      },
    },
    ...(!notas.fim && restart ? { footnoteProperties: { restart } } : {}),
    ...(notas.fim ? { endnoteProperties: { position: EndnotePosition.SECTION_END, numberFormat: { type: NumberFormat.DECIMAL }, ...(restart ? { restart } : {}) } } : {}),
  };
  const comParagrafos = secoes.filter((s) => s.length);
  const documento = new Document({
    ...(opcoes.titulo ? { title: opcoes.titulo } : {}),
    creator: "Apud",
    styles: estilosDoWord(forma, doc.dados.idioma),
    numbering: { config: numeracoes },
    hyphenation: { autoHyphenation: forma.texto.hifenizacao },
    // As seções depois da primeira são contínuas: a página nova é a do bloco (o título de nível 1, a lista).
    sections: (comParagrafos.length ? comParagrafos : [[]]).map((s, k) => ({
      properties: { ...propriedades, ...(k ? { type: SectionType.CONTINUOUS } : {}) },
      children: s.map((p) => new Paragraph(p)),
    })),
  });
  return { documento, notas };

  // -------------------------------------------------------------------------
  // Os blocos

  /**
   * Um título: o estilo do nível, a numeração do Word (ou o número que a
   * pessoa escreveu) e o "só este" como formatação direta. Nos níveis que
   * correm no parágrafo (APA, 4 e 5), o título é um parágrafo com a marca de
   * fim escondida (o "separador de estilo" do Word), e o parágrafo seguinte
   * continua na mesma linha; o ponto do fim vai no começo dele, com o destaque
   * do título, para não entrar no sumário.
   */
  function tituloParaWord(b: Titulo, seguinte: Paragrafo | undefined): ParagrafoDoWord[] {
    const juntoCom = seguinte?.trechos;
    const geral = forma.titulos.niveis[b.nivel - 1];
    const nivel = forma.titulos.doNivel(b.nivel, b.excecoes);
    const automatico = !dentroDeParte.has(b) && nivel.numeraSozinho;
    const formaDoTitulo = formasDosTitulosDoTexto.get(b);
    const { numero, trechos } = numeroETexto(b, automatico, formaDoTitulo?.numero);
    const numeracao = numeracaoDoTitulo(b.nivel - 1, automatico, geral.numeraSozinho);
    const proprio = runDoTituloProprio(geral, nivel);
    const extra: IRunOptions = proprio ?? {};
    const escrito = !automatico && numero ? [new TextRun({ text: `${numero} `, ...extra })] : [];
    const naMesmaLinha = geral.naMesmaLinha || nivel.naMesmaLinha;
    // Junto do parágrafo, o ponto que a pessoa escreveu também sai do título (para o sumário ficar sem ele) e vai para o parágrafo.
    const semPonto = juntoCom && naMesmaLinha && forma.titulos.finalNaMesmaLinha ? semOFinal(trechos, forma.titulos.finalNaMesmaLinha) : undefined;
    const final = semPonto ? forma.titulos.finalNaMesmaLinha : naMesmaLinha ? finalQueFalta(trechos, forma.titulos.finalNaMesmaLinha) : "";
    const base: ParagrafoDoWord = {
      style: ESTILOS.titulo(b.nivel),
      ...(numeracao === false ? { numbering: false as const } : numeracao !== undefined ? { numbering: { reference: LISTA_DOS_TITULOS, level: numeracao } } : {}),
      ...(formaDoTitulo?.paginaNova ? { pageBreakBefore: true } : {}),
      ...(dentroDeParte.has(b) ? { outlineLevel: 9 } : {}),
      ...paragrafoDoTituloProprio(geral, nivel),
      ...(proprio ? { run: proprio } : {}),
    };
    if (!juntoCom) {
      return [{ ...base, children: [...escrito, ...corrido(trechos, escrita, extra), ...(final ? [new TextRun({ text: final, ...extra })] : [])] }];
    }
    // O separador de estilo: a marca de fim do título escondida (vanish + specVanish).
    const titulo: ParagrafoDoWord = { ...base, run: { ...(proprio ?? {}), vanish: true, specVanish: true }, children: [...escrito, ...corrido(semPonto ?? trechos, escrita, extra)] };
    const destaqueDoTitulo: IRunOptions = { ...marcasDoDestaque(nivel.destaque, nivel.maiusculas), ...(mesmaMedida(nivel.tamanho, forma.texto.tamanho) ? {} : { size: meiosPontos(nivel.tamanho) }) };
    const paragrafo = paragrafoParaWord(juntoCom, seguinte.excecoes);
    return [titulo, { ...paragrafo, children: [...(final ? [new TextRun({ text: final, ...destaqueDoTitulo, ...extra })] : []), new TextRun(" "), ...((paragrafo.children as never[]) ?? [])] }];
  }

  /** As marcas de um título com "só este" de destaque, maiúsculas ou tamanho (todas escritas, para valer por cima do estilo). */
  function runDoTituloProprio(geral: FormaDoNivel, nivel: FormaDoNivel): IRunOptions | undefined {
    const d = nivel.destaque;
    const g = geral.destaque;
    const destaque = d.negrito !== g.negrito || d.italico !== g.italico || d.sublinhado !== g.sublinhado || nivel.maiusculas !== geral.maiusculas;
    const tamanho = !mesmaMedida(nivel.tamanho, geral.tamanho);
    if (!destaque && !tamanho) return undefined;
    return {
      ...(destaque
        ? {
            bold: nivel.destaque.negrito,
            italics: nivel.destaque.italico,
            underline: { type: nivel.destaque.sublinhado ? UnderlineType.SINGLE : UnderlineType.NONE },
            allCaps: nivel.maiusculas,
          }
        : {}),
      ...(tamanho ? { size: meiosPontos(nivel.tamanho) } : {}),
    };
  }

  /** A posição de um título com "só este" de posição, como formatação direta. */
  function paragrafoDoTituloProprio(geral: FormaDoNivel, nivel: FormaDoNivel): ParagrafoDoWord {
    if (nivel.naMesmaLinha || nivel.posicao === geral.posicao) return {};
    return {
      alignment: nivel.posicao === "centralizado" ? AlignmentType.CENTER : AlignmentType.LEFT,
      indent: { firstLine: 0, left: nivel.posicao === "com recuo" ? twips(forma.texto.recuo) : 0 },
    };
  }

  /** Um parágrafo do texto: o "só este" (ou o Parágrafo mudado para todos) como formatação direta, e o espaço antes e depois dele. */
  function paragrafoParaWord(trechos: Trecho[], excecoes: Excecoes | undefined): ParagrafoDoWord {
    const f = formaDoParagrafo(modelo, "paragrafo", excecoes);
    const { antes, depois } = espacosDoParagrafo(modelo, { excecoes });
    const espacos = {
      ...(semEspaco(antes) ? {} : { before: espacoEmTwips(antes, forma) }),
      ...(semEspaco(depois) ? {} : { after: espacoEmTwips(depois, forma) }),
    };
    const propria = !mesmaFormaDoParagrafo(f, forma.texto);
    return {
      children: corrido(trechos, escrita),
      ...(propria ? { alignment: alinhamento(f.alinhamento), indent: { firstLine: twips(f.recuo) } } : {}),
      ...(propria || Object.keys(espacos).length ? { spacing: { ...espacos, ...(propria ? entrelinha(f.entrelinha) : {}) } } : {}),
    };
  }

  /** Uma lista: a numeração do Word própria dela, os itens nos níveis, os parágrafos seguintes de um item no recuo do texto dele. */
  function listaParaWord(b: Lista) {
    const f = b.excecoes ? forma.listas.daLista(b.excecoes) : forma.listas;
    const referencia = `lista-${numeracoes.length}`;
    const { config, recuos } = numeracaoDaLista(referencia, b, f, forma);
    numeracoes.push(config);
    const propria = b.excecoes && (f.alinhamento !== forma.listas.alinhamento || f.entrelinha !== forma.listas.entrelinha);
    const direta: ParagrafoDoWord = propria ? { alignment: alinhamento(f.alinhamento), spacing: entrelinha(f.entrelinha) } : {};
    const itens = (lista: ItemDeLista[], nivel: number) => {
      for (const item of lista) {
        const [primeiro, ...seguintes] = [item.trechos, ...(item.maisParagrafos ?? [])].filter(temConteudo);
        if (primeiro) {
          por({ style: ESTILOS.alinea, numbering: { reference: referencia, level: Math.min(nivel, 8) }, ...direta, children: corrido(primeiro, escrita) });
          const r = recuos[Math.min(nivel, 8)];
          for (const p of seguintes) por({ style: ESTILOS.alinea, ...direta, indent: { left: r.texto, firstLine: 0 }, children: corrido(p, escrita) });
        }
        if (item.subitens?.length) itens(item.subitens, nivel + 1);
      }
    };
    itens(b.itens, 0);
  }

  /** A citação longa: um parágrafo do Word por parágrafo dela, com o estilo "Citação longa"; o "só esta" como formatação direta. */
  function citacaoLongaParaWord(b: CitacaoLonga) {
    const doWord = paragrafosDaCitacaoNoWord(b, modelo);
    if (!doWord.length) return;
    const c = b.excecoes ? forma.citacoes.daCitacao(b.excecoes) : forma.citacoes.longa;
    const geral = forma.citacoes.longa;
    // O destaque seu (APA) olha a citação inteira (5g-1); o ponto final vai no último parágrafo, onde fica a chamada.
    const paragrafos = enfaseNosParagrafos(
      doWord.map((p) => p.trechos),
      escrita.enfase,
    );
    const semEnfase: Escrita = { ...escrita, enfase: undefined };
    const extra: IRunOptions = mesmaMedida(c.tamanho, geral.tamanho) ? {} : { size: meiosPontos(c.tamanho) };
    paragrafos.forEach((p, k) => {
      const ultimo = k === paragrafos.length - 1;
      const direta: ParagrafoDoWord = b.excecoes
        ? {
            ...(c.alinhamento ? { alignment: alinhamento(c.alinhamento) } : {}),
            spacing: {
              ...entrelinha(c.entrelinha),
              ...(k === 0 ? { before: espacoEmTwips(c.espacoAntes, forma) } : {}),
              ...(ultimo ? { after: espacoEmTwips(c.espacoDepois, forma) } : {}),
            },
          }
        : {};
      por({
        style: ESTILOS.citacaoLonga,
        ...direta,
        indent: { left: twips(c.recuo), firstLine: twipsDeCm(doWord[k].primeiraLinha) },
        ...(extra.size ? { run: extra } : {}),
        children: corrido(ultimo ? pontoDaCitacaoLonga(p, c.ponto) : p, semEnfase, extra),
      });
    });
  }

  /** A epígrafe no começo de um capítulo (3n-1b): recuada do meio da página (na posição "recuada à direita"), com a autoria à direita. */
  function epigrafeParaWord(b: Epigrafe) {
    const ps = b.paragrafos.filter((p) => p.some((t) => t.texto.trim()));
    if (!ps.length && !b.autoria.trim()) return;
    const epigrafe = forma.abertura.epigrafe;
    const recuada = !["em cima", "no meio", "embaixo"].includes(epigrafe.posicao);
    const recuo = recuada ? { indent: { left: twipsDeCm(larguraDoTextoNaPagina(modelo) / 2), firstLine: 0 } } : {};
    for (const p of ps) por({ style: ESTILOS.epigrafe, ...recuo, children: corrido(p, escrita) });
    if (epigrafe.autoria && b.autoria.trim()) por({ style: ESTILOS.epigrafe, ...recuo, alignment: AlignmentType.RIGHT, children: [new TextRun(new TrocaDeAspas().trocar(b.autoria.trim(), doc.dados.idioma))] });
  }

  /** Uma referência pronta como um parágrafo do Word, no estilo da lista ("Bibliografia"), com o recuo que o estilo importado pede. */
  function referenciaParaWord(ref: ReferenciaPronta, recuoDoEstilo: boolean): ParagrafoDoWord {
    const recuo = forma.referencias.recuoEmCm(recuoDoEstilo);
    const proprio = recuo !== forma.referencias.recuoEmCm(false) ? { indent: { left: twipsDeCm(recuo), hanging: twipsDeCm(recuo) } } : {};
    return { style: ESTILOS.referencias, ...proprio, children: filhosDoWord(pecasDaLista(ref.pedacos), escrita) };
  }

  /** O bloco "Lista de referências": a lista dele (com as à mão e as movidas) e, no da última lista, as consultadas. */
  function referenciasParaWord(b: Extract<Bloco, { tipo: "referencias" }>) {
    if (jaSairam.has(b)) return;
    if (!prontas && citacoes.citaObras) throw new Error("falta a lista de referências pronta (citacoes/lista.ts) para escrever a lista");
    if (!temObras(b)) return;
    jaSairam.add(b);
    const porCapitulo = !!prontas?.porCapitulo;
    // A lista ao fim de cada capítulo (5d-1b) não começa página nova: ela fecha o capítulo.
    const paginaNova = forma.depois.comecaEmPaginaNova(b, doc.dados.tipo) && !porCapitulo;
    const uma = (lista: ListaPronta, titulo: string, estilo: string, nova: boolean) => {
      por({ style: estilo, ...(nova ? { pageBreakBefore: true } : {}), children: [new TextRun(titulo)] });
      for (const ref of comAsMudancas(lista.referencias, b, prontas!.ordem).referencias) por(referenciaParaWord(ref, lista.recuoDoEstilo));
    };
    const lista = listaDoBloco.get(b);
    if (lista?.referencias.length) uma(lista, forma.referencias.titulo, porCapitulo ? ESTILOS.semNumeroForaDoSumario : ESTILOS.semNumero, paginaNova);
    const consultadas = b === ondeAsConsultadas ? prontas?.consultadas : undefined;
    if (consultadas?.referencias.length) uma(consultadas, forma.referencias.tituloDasConsultadas, ESTILOS.semNumero, !lista?.referencias.length && paginaNova);
  }
}

/**
 * O título sem o ponto do fim que a pessoa escreveu (o título que corre no
 * parágrafo, 6a-2): undefined quando ele não termina com esse ponto.
 */
function semOFinal(trechos: Trecho[], final: string): Trecho[] | undefined {
  let k = trechos.length - 1;
  while (k >= 0 && !(ehTexto(trechos[k]) && (trechos[k] as { texto: string }).texto.trim())) k--;
  const t = trechos[k];
  if (!t || !ehTexto(t)) return undefined;
  const texto = t.texto.trimEnd();
  if (!texto.endsWith(final)) return undefined;
  return [...trechos.slice(0, k), { ...t, texto: texto.slice(0, -final.length) }, ...trechos.slice(k + 1)];
}

/** O .docx do trabalho, pronto para gravar. */
export async function documentoParaWord(doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoWord = {}): Promise<Uint8Array> {
  const bytes = await Packer.pack(documentoDoWord(doc, modelo, opcoes), "uint8array");
  return depoisDeMontar(bytes, formaResolvida(modelo, doc.dados.idioma));
}
