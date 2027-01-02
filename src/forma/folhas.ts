// A forma resolvida da Abertura (etapa 6a-1c): a forma de cada peça das
// folhas em faixas (a capa, a folha de rosto, a página de título e a folha de
// aprovação), com o "só esta" de uma peça, e a de cada elemento antes do
// texto (a ficha catalográfica, a dedicatória, a epígrafe, os agradecimentos,
// o resumo, o sumário, as listas, a errata e as listas de siglas e de
// símbolos), sem nada do Typst.
//
// O que sai na Abertura e em que ordem, o texto de cada peça e as datas, os
// nomes e as afiliações ficam em abertura.ts, pecas.ts e afiliacoes.ts.

import type { FolhaEmFaixas, PecaDaFolha, TamanhoDoEspaco } from "../documento/modelo";
import { NIVEIS_DO_SUMARIO } from "../modelos/elementos";
import { deOndeVem, valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";
import { Leitor, LeitorDoBloco } from "./leitor";
import { larguraDaLogo } from "./linha-de-logos";
import type { Destaque, Medida } from "./medidas";
import { ELEMENTO_DA_FOLHA, elementoDaPeca } from "./pecas";
import { preguicoso } from "./preguicoso";

/** A nota do autor da APA (2.7): o rótulo ("Nota do autor") e o destaque dele. */
export interface FormaDaNotaDoAutor {
  rotulo: string;
  destaqueDoRotulo: Destaque;
}

/** A banca da folha de aprovação (etapa 3j): o rótulo, a linha da assinatura e o espaço acima dela. */
export interface FormaDaBanca {
  /** Vazio quando o modelo não põe rótulo. */
  rotulo: string;
  destaqueDoRotulo: Destaque;
  /** A titulação e o nome de cada membro (R27o-4). */
  destaqueDoNome: Destaque;
  larguraDaLinha: Medida;
  espacoParaAssinatura: TamanhoDoEspaco;
}

/** A forma de uma peça da folha (capa, folha de rosto, página de título, folha de aprovação), com as exceções "só esta". */
export interface FormaDaPeca {
  /** "à esquerda", "centralizada", "à direita" ou "do meio para a direita". */
  posicao: string;
  /** A peça começa um grupo novo, afastado do de cima (o autor na capa). */
  afastar: boolean;
  espacoAntes: TamanhoDoEspaco;
  tamanho: Medida;
  /** A letra (R27o-3): a do Texto, se o modelo não diz outra; o subtítulo sem letra própria vai com a do título. */
  fonte: string;
  /** 1 = simples. */
  entrelinha: number;
  /** A largura da logo. */
  largura?: Medida;
  /** A logo fica mais perto da beira da folha, a esta distância dela (R27o-4). Ausente: na margem do texto. */
  daBeira?: Medida;
  /** O destaque do texto da peça (as maiúsculas valem). */
  destaque?: Destaque;
  /** 3n-1b (decisão 38, item 3): o subtítulo na linha de baixo do título. */
  subtituloNaLinhaDeBaixo?: boolean;
  notaDoAutor?: FormaDaNotaDoAutor;
  banca?: FormaDaBanca;
}

/** A forma de uma peça. A logo, a nota do autor e a banca levam o que é só delas; as outras, o destaque. */
export function formaDaPeca(modelo: ModeloResolvido, p: PecaDaFolha, folha: FolhaEmFaixas): FormaDaPeca {
  const el = elementoDaPeca(p, folha);
  const r = new LeitorDoBloco(modelo, el, p.excecoes ?? {});
  const doTitulo = p.tipo === "dado" && p.campo === "subtitulo" && deOndeVem(modelo, el, "fonte") === "texto" ? elementoDaPeca({ ...p, campo: "titulo" }, folha) : el;
  const base: FormaDaPeca = {
    fonte: r.texto(doTitulo, "fonte"),
    posicao: r.texto(el, "posição"),
    afastar: r.sim(el, "afastar"),
    espacoAntes: r.espaco(el, "espaço antes"),
    tamanho: r.medida(el, "tamanho"),
    entrelinha: r.numero(el, "entrelinha"),
  };
  if (p.tipo === "logo") {
    const daBeira = r.texto(el, "lugar das logos") === "mais perto da beira" ? r.medida(el, "distância da beira") : undefined;
    return { ...base, largura: r.medida(el, larguraDaLogo(p)), ...(daBeira ? { daBeira } : {}) };
  }
  const campo = p.tipo === "dado" ? p.campo : undefined;
  if (campo === "notaDoAutor") return { ...base, notaDoAutor: { rotulo: r.texto(el, "rótulo").trim(), destaqueDoRotulo: r.destaque(el, "destaque do rótulo") } };
  const destaque = r.destaque(el, "destaque");
  if (campo === "banca") {
    const banca = { rotulo: r.textoOuVazio(el, "rótulo").trim(), destaqueDoRotulo: r.destaque(el, "destaque do rótulo"), destaqueDoNome: r.destaque(el, "destaque do nome"), larguraDaLinha: r.medida(el, "largura da linha"), espacoParaAssinatura: r.espaco(el, "espaço para a assinatura") };
    return { ...base, destaque, banca };
  }
  if (campo === "titulo") return { ...base, destaque, subtituloNaLinhaDeBaixo: r.texto(el, "subtítulo") === "na linha de baixo" };
  return { ...base, destaque };
}

/** A epígrafe, na folha dela e no começo de um capítulo. */
export interface FormaDaEpigrafe {
  posicao: string;
  /** A autoria sai, embaixo da frase. */
  autoria: boolean;
  /** O alinhamento da frase: "à esquerda", "justificado", "centralizado" ou "à direita" (R27o-4). Ausente: justificada ou à esquerda, como o Texto. */
  alinhamento?: string;
  alinhamentoDaAutoria: string;
}

/** A ficha catalográfica (etapa 3h). */
export interface FormaDaFicha {
  /** A página da ficha entra na contagem (com "não", como a capa; em frente e verso, conta). */
  contada: boolean;
  /** "no pé da página", "no meio da página" ou "no alto da página". */
  posicaoNaPagina: string;
  largura: Medida;
}

/** O resumo e as palavras-chave. */
export interface FormaDoResumo {
  /** 1 = simples. */
  entrelinha: number;
  recuo: Medida;
  palavrasChave: {
    separador: "ponto e vírgula" | "vírgula" | "ponto";
    final: "ponto" | "nenhum";
    espacoAntes: TamanhoDoEspaco;
    /** O espaço depois delas (ou do texto do resumo sem elas), quando algo vem embaixo na mesma página (R27o-2). */
    espacoDepois: TamanhoDoEspaco;
    recuo: Medida;
    destaqueDoRotulo: Destaque;
  };
}

/** O sumário (NBR 6027; 3n-2b). */
export interface FormaDoSumario {
  titulo: string;
  /** O destaque próprio de cada nível no sumário; o nível que não está aqui sai "como no título". */
  destaquesPorNivel: Map<number, Destaque>;
  /** As entradas recuadas por nível (senão, alinhadas). */
  entradasRecuadas: boolean;
  recuoDeCadaNivel: Medida;
  /** O pontilhado até a página (senão, nenhuma ligação). */
  ligacaoPontilhada: boolean;
  /** Quantos níveis de título entram. */
  niveis: number;
  /** O espaço a mais antes de cada entrada de nível 1, menos a primeira (R27o-3). */
  espacoAntesDoNivel1: TamanhoDoEspaco;
}

/** A lista de abreviaturas e siglas ou a de símbolos (etapa 3j). */
export interface FormaDaListaDeSiglas {
  titulo: string;
  /** Em ordem alfabética (as siglas) ou na ordem em que a pessoa escreveu (os símbolos). */
  ordemAlfabetica: boolean;
  destaqueDoTermo: Destaque;
}

/** A forma da Abertura. */
export interface FormaDaAbertura {
  /** A forma de uma peça de uma folha em faixas, com as exceções "só esta". */
  daPeca(p: PecaDaFolha, folha: FolhaEmFaixas): FormaDaPeca;
  /** Onde fica o Meio da folha: "no meio", "mais para cima" ou "mais para baixo". */
  posicaoDoMeio(folha: FolhaEmFaixas): string;
  readonly ficha: FormaDaFicha;
  /** A posição da dedicatória e da epígrafe (3n-1b): "em cima", "no meio", "embaixo" ou embaixo e recuada à direita. */
  readonly dedicatoria: { posicao: string };
  readonly epigrafe: FormaDaEpigrafe;
  readonly agradecimentos: { titulo: string };
  readonly resumo: FormaDoResumo;
  readonly sumario: FormaDoSumario;
  /** As listas de ilustrações e de tabelas (etapa 3g). */
  readonly listas: { ligacaoPontilhada: boolean; tituloDasIlustracoes: string; tituloDasTabelas: string };
  /** A errata (etapa 3j): o título, as colunas (Folha, Linha, Onde se lê, Leia-se) e os fios. */
  readonly errata: { titulo: string; colunas: string[]; todosOsFios: boolean };
  readonly siglas: FormaDaListaDeSiglas;
  readonly simbolos: FormaDaListaDeSiglas;
  /** O texto começa em página nova depois da Abertura: "sim", "não" ou "menos em artigo" (NBR 6022). */
  readonly textoEmPaginaNova: string;
}

function formaDaListaDeSiglas(r: Leitor, el: string): FormaDaListaDeSiglas {
  return { titulo: r.tituloSemNumero(el), ordemAlfabetica: r.texto(el, "ordem") === "alfabética", destaqueDoTermo: r.destaque(el, "destaque do termo") };
}

/** A forma da Abertura do modelo. Cada elemento é lido na primeira vez em que é pedido: um trabalho sem errata nunca procura a forma dela. */
export function formaDaAbertura(modelo: ModeloResolvido): FormaDaAbertura {
  const r = new Leitor(modelo);
  const forma = {
    daPeca: (p: PecaDaFolha, folha: FolhaEmFaixas) => formaDaPeca(modelo, p, folha),
    posicaoDoMeio: (folha: FolhaEmFaixas) => r.texto(ELEMENTO_DA_FOLHA[folha], "posição do meio"),
  } as FormaDaAbertura;
  preguicoso(forma, "ficha", () => {
    const el = "abertura.fichaCatalografica";
    return { contada: r.sim(el, "contada"), posicaoNaPagina: r.texto(el, "posição na página"), largura: r.medida(el, "largura") };
  });
  preguicoso(forma, "dedicatoria", () => ({ posicao: r.texto("abertura.dedicatoria", "posição") }));
  preguicoso(forma, "epigrafe", () => {
    // O alinhamento que vem do Texto é o de sempre; o que alguém escolheu na Epígrafe (ou na Abertura) vale na frase (R27o-4).
    const proprio = deOndeVem(modelo, "abertura.epigrafe", "alinhamento") !== "texto";
    return {
      posicao: r.texto("abertura.epigrafe", "posição"),
      autoria: r.sim("abertura.epigrafe", "autoria"),
      ...(proprio ? { alinhamento: r.texto("abertura.epigrafe", "alinhamento") } : {}),
      alinhamentoDaAutoria: r.texto("abertura.epigrafe", "alinhamento da autoria"),
    };
  });
  preguicoso(forma, "agradecimentos", () => ({ titulo: r.tituloSemNumero("abertura.agradecimentos") }));
  preguicoso(forma, "resumo", () => {
    const el = "abertura.resumo.palavrasChave";
    return {
      entrelinha: r.numero("abertura.resumo", "entrelinha"),
      recuo: r.medida("abertura.resumo", "recuo da primeira linha"),
      palavrasChave: {
        separador: r.texto(el, "separador") as FormaDoResumo["palavrasChave"]["separador"],
        final: r.texto(el, "final") as FormaDoResumo["palavrasChave"]["final"],
        espacoAntes: r.espaco(el, "espaço antes"),
        espacoDepois: r.espaco(el, "espaço depois"),
        recuo: r.medida(el, "recuo da primeira linha"),
        destaqueDoRotulo: r.destaque(el, "destaque do rótulo"),
      },
    };
  });
  preguicoso(forma, "sumario", () => {
    const el = "abertura.sumario";
    const destaquesPorNivel = new Map<number, Destaque>();
    for (const n of NIVEIS_DO_SUMARIO) {
      // "como no título" é texto: o nível fica com o destaque do título.
      const v = valorEfetivo(modelo, el, `destaque, nível ${n}`)?.valor;
      if (v?.tipo === "destaque") destaquesPorNivel.set(n, { maiusculas: v.maiusculas, negrito: v.negrito, italico: v.italico, sublinhado: v.sublinhado });
    }
    const entradasRecuadas = r.texto(el, "entradas") === "recuadas por nível";
    return {
      titulo: r.tituloSemNumero(el),
      destaquesPorNivel,
      entradasRecuadas,
      recuoDeCadaNivel: r.medida(el, "recuo de cada nível"),
      ligacaoPontilhada: r.texto(el, "ligação até a página") !== "nenhuma",
      niveis: r.numero(el, "níveis"),
      espacoAntesDoNivel1: r.espaco(el, "espaço antes do nível 1"),
    };
  });
  preguicoso(forma, "listas", () => ({
    ligacaoPontilhada: r.texto("abertura.listas", "ligação até a página") !== "nenhuma",
    tituloDasIlustracoes: r.tituloSemNumero("abertura.listas.ilustracoes"),
    tituloDasTabelas: r.tituloSemNumero("abertura.listas.tabelas"),
  }));
  preguicoso(forma, "errata", () => ({ titulo: r.tituloSemNumero("abertura.errata"), colunas: r.lista("abertura.errata", "colunas"), todosOsFios: r.texto("abertura.errata", "fios") === "todos os fios" }));
  preguicoso(forma, "siglas", () => formaDaListaDeSiglas(r, "abertura.listas.siglas"));
  preguicoso(forma, "simbolos", () => formaDaListaDeSiglas(r, "abertura.listas.simbolos"));
  preguicoso(forma, "textoEmPaginaNova", () => r.texto("abertura", "texto em página nova"));
  return forma;
}
