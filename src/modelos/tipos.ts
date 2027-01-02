// Os "moldes" dos modelos da versão 2: a árvore de elementos, as propriedades
// de cada elemento e os valores que um modelo dá a elas.
//
// Um modelo (Em branco, ABNT, APA, ou o de uma faculdade, revista ou pessoa) é uma lista de
// valores por elemento ("Títulos › Nível 1: destaque = negrito"). O Em branco é
// a raiz e dá um valor a tudo o que o Apud aplica; os outros modelos guardam só
// o que muda em relação ao modelo de onde vêm.
//
// Duas heranças se somam:
//   - entre modelos: o Em branco, por cima a ABNT, por cima o modelo de uma revista
//     (e, a partir da etapa 1c, as escolhas do trabalho);
//   - entre elementos: o Nível 2 segue Títulos, que segue Texto, até alguém
//     mudar (valorEfetivo, em herdar.ts).

import type { Situacao, Valor } from "../perfis/tipos";
import type { TipoValor } from "../perfis/valores";
import type { EstiloDoModelo } from "../citacoes/estilo-importado";
import type { Imagem } from "../documento/modelo";
import type { TraducaoDoModelo } from "./idiomas";

export type { Mensagem, Situacao, Valor } from "../perfis/tipos";

/**
 * Os grupos de uma propriedade (decisão 3 da v2), mais um quarto, só de registro:
 *   - aparência: fonte, tamanho, entrelinha, alinhamento, recuos, destaque, espaço em volta;
 *   - montagem: as partes e a ordem delas (rótulos, separadores, campos da capa);
 *   - opções: comportamentos prontos (título na mesma linha, ponto final da citação longa);
 *   - norma: o que a norma diz e o Apud ainda não aplica sozinho (extensão do
 *     resumo, pontuação das alíneas). Fica guardado, sem efeito no PDF, com o
 *     nome que a regra tinha no perfil da versão 1.
 */
export type Grupo = "aparência" | "montagem" | "opções" | "norma" | "citações";

export interface DefinicaoDePropriedade {
  nome: string;
  tipo: TipoValor;
  grupo: Grupo;
  /**
   * Opção que já tem lugar na árvore mas ainda não tem efeito (numeração,
   * maiúsculas e página nova dos títulos, que chegam na etapa 2; frente e verso).
   */
  reservada?: boolean;
}

/**
 * Um atalho escreve várias propriedades do mesmo elemento numa linha só:
 * "margens: 2,54 cm" (as quatro margens), "fonte e tamanho: Arial 11 pt".
 * É só um jeito de escrever: depois, cada propriedade muda sozinha. A situação
 * "escolha" não vale num atalho, que juntaria valores que são de cada um (R22b).
 */
export interface DefinicaoDeAtalho {
  nome: string;
  tipo: TipoValor;
  /** As propriedades e os valores (como texto) que o atalho escreve. */
  expandir(valor: Valor, texto: string): Array<[propriedade: string, texto: string]>;
}

export interface DefinicaoDeElemento {
  /** Identificador estável, usado nos arquivos .apud: "titulos.nivel1". */
  id: string;
  /** Nome para a pessoa: "Nível 1". */
  nome: string;
  /** O elemento de cima, de quem este herda o que não disser. Só o Texto não tem. */
  pai?: string;
  /** O que o elemento é, em uma frase. */
  descricao: string;
  /** Elemento guardado para depois (errata, apêndice): existe na árvore, ainda não sai no PDF. */
  reservado?: boolean;
  /**
   * As propriedades que o elemento declara. Um elemento pode dar valor às
   * propriedades que ele declara e às que os elementos de cima declaram.
   */
  propriedades: DefinicaoDePropriedade[];
  atalhos?: DefinicaoDeAtalho[];
}

/** Um valor dado por um modelo a uma propriedade de um elemento. */
export interface ValorNoModelo {
  valor: Valor;
  /** O valor como texto, já arrumado ("1,25 cm"). */
  texto: string;
  /** A norma de origem, como no perfil: "NBR 14724:2024 (UFV 2026)". */
  origem: string;
  situacao: Situacao;
  /** O comentário que vinha logo acima da linha (a decisão por trás do valor). */
  nota?: string;
  /** O nome do modelo que deu este valor ("ABNT", "Em branco"). */
  de: string;
  /** Quando o valor veio de um atalho: o nome do atalho ("margens"). */
  atalho?: string;
  /** Onde a linha está, para as mensagens. */
  arquivo?: string;
  linha?: number;
}

/** Os valores de um modelo, por elemento e por propriedade. */
export type ValoresPorElemento = Map<string, Map<string, ValorNoModelo>>;

/**
 * A referência a outro modelo, presa a uma revisão dele: de quem um modelo
 * herda ("herda de: ABNT 2025, revisão 20") e de onde vêm as citações
 * ("citações de: APA 7, revisão 17", 4a-2). Os modelos que vêm no Apud se
 * acham pelo nome; os da pessoa (4a-2), pelo código (`id`), que não muda
 * quando o modelo é renomeado.
 */
export interface ReferenciaAModelo {
  /** O código do modelo (os da pessoa: "m-3f9a2c1d"). Sem ele, o modelo se acha pelo nome. */
  id?: string;
  nome: string;
  versao?: string;
  revisao: number;
}

export interface IdentificacaoDoModelo {
  /**
   * Identificador estável. Nos modelos que vêm no Apud, tirado do nome
   * ("Em branco" → "em-branco"); nos da pessoa (4a-2), o código próprio
   * ("m-3f9a2c1d"), que não muda quando o modelo é renomeado.
   */
  id: string;
  /** Nome para a pessoa: "ABNT", "Em branco", "ABNT – Universidade X". */
  nome: string;
  /** Versão da norma ("2025", "7"), quando o modelo segue uma. */
  versao?: string;
  /**
   * As normas que o modelo segue, com o ano, como o cartão as mostra ("NBR
   * 14724:2024 · 6023:2025 · 10520:2023"). Só nos modelos que vêm no Apud: não
   * vai para o .apud nem para o .apudmodelo, e a pessoa atualiza no arquivo do
   * modelo (modelos/*.txt) a cada norma nova.
   */
  normas?: string;
  /** O dia em que as normas foram conferidas (dia/mês/ano), para o cartão. */
  conferidoEm?: string;
  revisao: number;
  dataDaRevisao: string;
  notaDaRevisao: string;
  /** De quem este modelo herda. Só o Em branco (a raiz) não herda de ninguém. */
  herdaDe?: ReferenciaAModelo;
  /**
   * A peça trocável das citações (decisão 12, 4a-2): de qual modelo vêm as
   * regras de Citações e referências, o estilo CSL e a forma da Lista de
   * referências. O que este modelo escreve vale por cima.
   */
  citacoesDe?: ReferenciaAModelo;
}

/**
 * Os dados da instituição que um modelo de faculdade ou revista traz (decisão
 * 5, 4a-4): a logo, que sai na capa quando as faixas do modelo pedem "logo", e
 * o nome da instituição, o curso e a cidade, que um trabalho novo já recebe
 * preenchidos (o trabalho continua dono dos dados dele). Um modelo de baixo
 * herda os de cima, e o que ele escreve vale por cima, campo a campo.
 */
export interface DadosDaInstituicao {
  instituicao?: string;
  curso?: string;
  cidade?: string;
  /** A logo da instituição: a imagem inteira, que vai no arquivo do modelo e na cópia do trabalho. */
  logo?: Imagem;
  /**
   * 3n-1a (ideia 25): a imagem de fundo (o papel timbrado, a moldura da capa),
   * como a logo: a imagem inteira, no arquivo do modelo e na cópia do trabalho.
   * Onde ela aparece é uma regra da Página ("imagem de fundo").
   */
  imagemDeFundo?: Imagem;
  /** R27o-4: a segunda logo (a do instituto), que nasce ao lado da primeira nas folhas que pedem "segunda logo". */
  segundaLogo?: Imagem;
}

/** As imagens que o modelo guarda inteiras: a logo (4a-4), a imagem de fundo (3n-1a) e a segunda logo (R27o-4). */
export const IMAGENS_DO_MODELO = ["logo", "imagemDeFundo", "segundaLogo"] as const;
export type ImagemDoModelo = (typeof IMAGENS_DO_MODELO)[number];

/** As imagens do modelo que existem, na ordem de sempre. */
export const imagensDoModelo = (m: { dadosDaInstituicao?: DadosDaInstituicao } | undefined): Imagem[] =>
  IMAGENS_DO_MODELO.flatMap((qual) => m?.dadosDaInstituicao?.[qual] ?? []);

/** Os dados da instituição com cada imagem trocada pela que `trocar` devolve. */
export function comAsImagensTrocadas(d: DadosDaInstituicao, trocar: (i: Imagem) => Imagem): DadosDaInstituicao {
  const saida = { ...d };
  for (const qual of IMAGENS_DO_MODELO) {
    const imagem = d[qual];
    if (imagem) saida[qual] = trocar(imagem);
  }
  return saida;
}

/** Um modelo lido e conferido: só os valores que ele mesmo escreve. */
export interface Modelo {
  identificacao: IdentificacaoDoModelo;
  /** Os valores que este modelo dá (as diferenças em relação ao modelo de onde vem). */
  diferencas: ValoresPorElemento;
  /** Os atalhos escritos neste modelo, como estão no arquivo (para mostrar e para as escolhas). */
  atalhos: ValoresPorElemento;
  /** O comentário acima de cada seção (elemento), quando há. */
  notasDosElementos: Map<string, string>;
  /**
   * O modelo de onde vêm as citações (citacoesDe), já somado: posto pela
   * conferência, antes de somar este modelo (herdar.ts, resolver).
   */
  pecaDasCitacoes?: ModeloResolvido;
  /**
   * Os estilos CSL importados que este modelo leva (4a-3): o de uma revista ou
   * universidade e, se ele for dependente, o pai. Os estilos do Apud não entram.
   */
  estilos?: EstiloDoModelo[];
  /** Os dados da instituição que este modelo escreve (4a-4): a logo, o nome, o curso, a cidade. */
  dadosDaInstituicao?: DadosDaInstituicao;
}

/**
 * Uma mudança do modelo que a pessoa recusou num trabalho (4a-4, "o modelo
 * mudou"): o valor novo que ela não quis, para o Apud não perguntar de novo,
 * a não ser que o modelo mude aquele valor outra vez. Fica na cópia do modelo
 * do trabalho (o .apud, desde a versão 23).
 *   - num valor: o elemento, a propriedade e o valor recusado (o texto que
 *     valeria, com a situação);
 *   - no estilo importado: o nome do arquivo e a impressão digital do
 *     conteúdo recusado (o arquivo inteiro não precisa ir de novo).
 */
export type Recusada =
  | { elemento: string; propriedade: string; valor: string; situacao: Situacao }
  | { estilo: string; impressao: string }
  /** A logo nova que a pessoa recusou: o código da imagem (tirado do conteúdo). Vazio: ela recusou tirar a logo. */
  | { logo: string }
  /** 3n-1a: a imagem de fundo nova que a pessoa recusou, como a logo. */
  | { imagemDeFundo: string }
  | { segundaLogo: string };

/** Um modelo já somado aos de cima: o que o Apud usa para montar o PDF. */
export interface ModeloResolvido {
  identificacao: IdentificacaoDoModelo;
  /** Os modelos da raiz até este: Em branco, ABNT, revista... */
  cadeia: IdentificacaoDoModelo[];
  /** Todos os valores, já juntos (cada um diz de que modelo veio). */
  valores: ValoresPorElemento;
  /** Os atalhos que continuam valendo (nenhuma das propriedades deles foi mudada depois). */
  atalhos: ValoresPorElemento;
  /**
   * O estilo CSL importado que o modelo usa (4a-3), com o pai, se for
   * dependente: só os de que ele precisa (a regra "estilo csl"). Vai também na
   * cópia do modelo no .apud, para o trabalho abrir igual mesmo sem o modelo.
   */
  estilos?: EstiloDoModelo[];
  /**
   * Os dados da instituição (4a-4), já somados: os de cima, com os de baixo
   * por cima, campo a campo. A logo vai inteira também na cópia do .apud, para
   * a capa sair igual mesmo sem o modelo.
   */
  dadosDaInstituicao?: DadosDaInstituicao;
  /**
   * Só na cópia do modelo de um trabalho (4a-4): as mudanças do modelo que a
   * pessoa recusou ("o modelo mudou", modelos/mudou.ts).
   */
  recusadas?: Recusada[];
  /**
   * 3n-3a: só no modelo de um trabalho em outro idioma (`modeloNoIdioma`,
   * modelos/idiomas.ts), que o conversor e a norma usam: a tradução das
   * palavras que o próprio Apud escreve. Nunca vai para o arquivo.
   */
  traducao?: TraducaoDoModelo;
  /** 3n-3a: o modelo antes da tradução, no modelo traduzido. */
  original?: ModeloResolvido;
}

/** O modelo de base de todos os outros: a pessoa não o escolheu num trabalho, então a tela nunca o nomeia como origem de um valor (17e-A). */
export const NOME_DO_EM_BRANCO = "Em branco";
