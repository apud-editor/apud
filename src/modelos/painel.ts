// O que o painel completo vai ler (etapa 3d; a tela é da 3e).
//
// Para cada elemento (parágrafo, título, lista, citação longa, nota, figura,
// tabela, lista de referências, blocos e peças da Abertura), as linhas do
// painel nas abas Aparência, Montagem e Opções. Cada linha diz:
//   - o valor que vale (com o "só este" do bloco, se houver);
//   - de onde ele vem ("Só nesta lista", "Do modelo ABNT (Texto)", "Deste trabalho");
//   - a situação na norma: fixa (cadeado), ajustável, escolha entre opções, ou
//     livre (o Em branco, que não segue norma);
//   - os valores possíveis, quando são poucos e fixos;
//   - se aceita "só este" e se o bloco tem a exceção;
//   - onde o "Todos os iguais" escreve (o espaço antes dos títulos é de
//     Títulos, não de cada nível; a fonte é do Texto);
//   - se o valor sai da norma, e por quê (fora-da-norma.ts).
// No fim de cada seção, "O que a norma diz": as regras que o Apud guarda e
// ainda não aplica sozinho (o grupo "norma" da árvore) e, onde está a letra do
// trabalho, as combinações de letra e tamanho que a norma dá como exemplo.
//
// Só entram as propriedades que o PDF usa naquele elemento: a lista
// PROPRIEDADES_DO_PAINEL abaixo é a mesma que o conversor lê. Um teste
// confere que cada uma existe e tem valor nos modelos que vêm no Apud, e que
// toda propriedade com "só este" está aqui.

import type { Excecoes } from "../documento/modelo";
import { normalizar } from "../perfis/texto";
import { caminho, ELEMENTOS, elemento as definicaoDoElemento, IDIOMAS_DOS_RESUMOS, linhagem, NIVEIS_DO_SUMARIO, propriedade as definicaoDaPropriedade } from "./elementos";
import { propriedadesComExcecao, valorNoBloco } from "./excecoes";
import { foraDaNormaNasEscolhas, foraDaNormaNoBloco, type ValorForaDaNorma } from "./fora-da-norma";
import { deOndeVem, valorEfetivo } from "./herdar";
import { NOME_DO_EM_BRANCO, type Grupo, type ModeloResolvido, type ValorNoModelo } from "./tipos";
import { ehDaForma } from "../citacoes/forma-na-tela";
import { REGRAS_DE_CITACAO, regraDeCitacao } from "./citacoes";
import { notaDaNotaDeRodape, notaDoEstilo, notaDosDados } from "./notas-das-regras";
import { COMO_NO_TITULO, textoNaTela } from "./valores";

export type Aba = "aparência" | "montagem" | "opções";
export const ABAS: readonly Aba[] = ["aparência", "montagem", "opções"];

/** A situação do valor na norma (a cópia do modelo, sem as escolhas do trabalho). */
export type SituacaoNoPainel =
  /** A norma fixa o valor: mudar tira o trabalho da norma (cadeado). */
  | { tipo: "fixa"; pedido: string; norma: string; origem: string }
  /** A norma não fixa: o valor é o padrão do modelo, e cada trabalho pode trocar. */
  | { tipo: "ajustável"; norma: string; origem: string }
  /** A norma oferece opções ("só no modo profissional, sempre"). */
  | { tipo: "escolha"; opcoes: readonly string[]; norma: string; origem: string }
  /** O Em branco (o ponto de partida, sem norma) ou uma regra desligada. */
  | { tipo: "livre" };

/** De onde vem o valor que vale. */
export type OrigemNoPainel = "só este" | "este trabalho" | "modelo";

/**
 * O controle que a tela desenha para a linha (3e): vem do tipo do valor.
 *   - "botões": poucas opções curtas, uma ao lado da outra;
 *   - "opções": várias opções ou opções longas, numa lista para escolher;
 *   - "chave": sim ou não;
 *   - "espaçamento": simples, 1,5 ou duplo;
 *   - "medida" e "quantidade": um campo com a unidade (cm, pt, linhas);
 *   - "destaque": maiúsculas, negrito, itálico e sublinhado, cada um com a sua chave;
 *   - "texto" e "lista": um campo de texto (a lista, com itens separados por vírgula).
 */
export type ControleDaLinha = "botões" | "opções" | "chave" | "espaçamento" | "medida" | "quantidade" | "destaque" | "texto" | "lista" | "vários";

/** Mais de 4 opções, ou alguma com mais de 14 letras, não cabem lado a lado numa gaveta estreita. */
const MAXIMO_DE_BOTOES = 4;
const MAXIMO_DE_LETRAS_NO_BOTAO = 14;

/** O tipo é "um destaque … ou “como no título”" (os destaques por nível do sumário, 3n-2b). */
export const ehDestaqueOuPalavra = (tipo: string) => tipo.startsWith("um destaque") && tipo.includes(`“${COMO_NO_TITULO}”`);

/** O controle de um valor: pelo tipo do valor que vale e pelas opções que a linha oferece. */
export function controleDoValor(valor: ValorNoModelo["valor"], opcoes: readonly string[] | undefined, situacao: SituacaoNoPainel, tipo = ""): ControleDaLinha {
  // A norma que oferece opções escritas ("Fonte:", "Fonte: elaboração própria"): as opções são as dela, em lista.
  if (situacao.tipo === "escolha" && situacao.opcoes.length > 1 && valor.tipo !== "opcao" && valor.tipo !== "simnao") return "opções";
  switch (valor.tipo) {
    case "simnao":
      return "chave";
    case "opcao": {
      // 3n-2c: a palavra de um tipo "uma medida … ou palavra" ("sob o texto da alínea", "como no texto")
      // fica na lista da medida, que a oferece; sem isso, a linha ficava sem controle.
      if (!opcoes?.length && tipo.startsWith("uma medida em")) return "medida";
      // 3n-4c: o destaque do sumário é "um destaque ou como no título"; com a palavra valendo, a linha continua com os
      // botões do destaque (e o "Como no título"), como quando um destaque vale.
      if (!opcoes?.length && ehDestaqueOuPalavra(tipo)) return "destaque";
      const todas = opcoes ?? [];
      return todas.length <= MAXIMO_DE_BOTOES && todas.every((o) => o.length <= MAXIMO_DE_LETRAS_NO_BOTAO) ? "botões" : "opções";
    }
    case "espacamento":
      return "espaçamento";
    case "medida":
      return "medida";
    case "quantidade":
      return "quantidade";
    case "destaque":
      return "destaque";
    case "lista":
      // R27c: um vocabulário fechado de que valem vários.
      return opcoes?.length ? "vários" : "lista";
    case "meses":
    case "faixa":
      return "lista";
    default:
      return "texto";
  }
}

export interface LinhaDoPainel {
  /** A propriedade, com o nome da árvore ("alinhamento"). */
  propriedade: string;
  /** O nome para a pessoa ("Alinhamento"). */
  rotulo: string;
  aba: Aba;
  /** O que o valor pode ser, em palavras ("uma medida em cm"). */
  tipo: string;
  /** Os valores possíveis, quando são poucos e fixos. */
  opcoes?: readonly string[];
  /** O controle que a tela desenha (botões, chave, campo de medida...). */
  controle: ControleDaLinha;
  /** O valor que vale ("justificado", "1,25 cm"). */
  valor: string;
  origem: OrigemNoPainel;
  /** De onde vem, em palavras: "Só nesta lista", "Do modelo ABNT (Texto)", "Deste trabalho". */
  deOndeVem: string;
  situacao: SituacaoNoPainel;
  /** A propriedade aceita "só este" neste elemento. */
  aceitaSoEste: boolean;
  /** O bloco tem a exceção nesta propriedade. */
  temExcecao: boolean;
  /** O elemento onde "Todos os iguais" escreve (o próprio, ou um de cima, como Títulos e Texto). */
  todosEm: string;
  /** O elemento de onde o valor vem (o próprio, ou um de cima que ele segue, como o Texto). */
  onde?: string;
  /** A linha vale para o trabalho todo (a fonte e o tamanho do Texto, no painel do parágrafo). */
  doTrabalho?: true;
  /**
   * O valor que a norma (o modelo de cima, sem as escolhas do trabalho) dá a esta
   * linha, com o nome dela: a lista marca a opção igual a ele ("1,25 cm · ABNT",
   * 17b, ideia 1). Sem ele, quando o valor é do Em branco (neutro) ou a norma oferece opções.
   */
  daNorma?: { texto: string; norma: string };
  /**
   * Só no Editor de modelo (R8h): o valor que o modelo de cima dá a esta linha (o do `base`), onde `daNorma` não diz nada (a
   * escolha da norma, o valor que vem do Em branco). É com ele que a linha mostra "na ABNT: 2 cm".
   */
  deCima?: string;
  /** Quando o valor sai da norma: o que ela pede e a frase de aviso. */
  foraDaNorma?: ValorForaDaNorma;
  /**
   * Uma nota curta sobre a regra (5c-2): neste estilo ela não muda nada, ou só
   * muda algo quando o cadastro tem o dado (modelos/notas-das-regras.ts).
   */
  nota?: string;
  /** O que a norma diz desta opção, só como informação (R22b: as combinações de letra e tamanho da APA): vai na dica do nome. */
  aNormaDiz?: string;
}

export interface RegraDaNorma {
  propriedade: string;
  texto: string;
  origem: string;
  nota?: string;
}

export interface SecaoDoPainel {
  elemento: string;
  /** "Figura", "Identificação", "Fonte e nota". */
  nome: string;
  /** "Ilustrações › Figura". */
  caminho: string;
  abas: Record<Aba, LinhaDoPainel[]>;
  /** As regras que a norma diz e o Apud guarda sem aplicar sozinho. */
  oQueANormaDiz: RegraDaNorma[];
}

export interface Painel {
  elemento: string;
  nome: string;
  /** O elemento aceita "só este" em alguma linha (senão o painel mostra só "Todos os iguais"). */
  aceitaSoEste: boolean;
  /** A primeira seção é a do elemento; as outras, as partes dele (a identificação e a fonte da figura...). */
  secoes: SecaoDoPainel[];
}

// ---------------------------------------------------------------------------
// As propriedades de cada elemento que o PDF usa

/** Uma linha: a propriedade e, quando o PDF a lê num elemento de cima, qual ("titulos", "texto", "ilustracoes"). */
type Linha = string | { p: string; em: string; doTrabalho?: true };

const DOS_TITULOS: Linha[] = [
  "destaque",
  "posição",
  "texto depois",
  "numerar sozinho",
  "maiúsculas sozinho",
  "página nova",
  { p: "espaço antes", em: "titulos" },
  { p: "espaço depois", em: "titulos" },
  { p: "final na mesma linha", em: "titulos" },
  // R27o-3: o que a referência cruzada escreve ("Sec. 2.1"), igual para os cinco níveis.
  { p: "na referência", em: "titulos" },
  // R27o-3: a letra de cada nível (a do texto, se ninguém a muda).
  "fonte",
  // 3n-2c (ideia 16): o tamanho é de cada nível, com "só este".
  "tamanho",
  // Etapa 3k-1a: como o número do título se escreve (arábicos, romanos ou letras, com ou sem ponto depois).
  { p: "forma do número", em: "titulos" },
  { p: "ponto depois do número", em: "titulos" },
];
/** O nível 1 tem, a mais, o começo da seção primária em frente e verso (etapa 3k-1a). */
const DO_NIVEL_1: Linha[] = [...DOS_TITULOS, "seção primária, em frente e verso"];
/** A data que sai na capa, na folha de rosto e na de aprovação: por extenso ou numérica (etapa 3k-1a). */
const DA_DATA: Linha = { p: "formato da data", em: "abertura" };
const DAS_PECAS: Linha[] = ["posição", "afastar", "espaço antes", "destaque", "tamanho", "entrelinha"];
const DAS_FAIXAS: Linha[] = ["peças do topo", "peças do meio", "peças do pé", "posição do meio"];
/** As folhas que podem levar uma data (a capa e a folha de rosto na ABNT, a página de título): a faixa e a forma da data. */
const DAS_FAIXAS_COM_DATA: Linha[] = [...DAS_FAIXAS, DA_DATA];
/** A nota do autor: o lugar do rótulo, o rótulo e o tamanho (os parágrafos seguem o alinhamento e o recuo do texto). */
const DA_NOTA_DO_AUTOR: Linha[] = ["posição", "afastar", "espaço antes", "rótulo", "destaque do rótulo", "tamanho"];
/** A logo: o lugar, a largura de cada uma e (R27o-4) a linha das logos perto da beira da folha. */
const DA_LOGO: Linha[] = ["posição", "afastar", "espaço antes", "largura", "largura da segunda logo", "lugar das logos", "distância da beira"];
/** A banca (etapa 3j): o lugar, o rótulo, a linha da assinatura e a forma de cada membro. */
const DA_BANCA: Linha[] = [
  "posição",
  "afastar",
  "espaço antes",
  "rótulo",
  "destaque do rótulo",
  "largura da linha",
  "espaço para a assinatura",
  "separador da função",
  "função do orientador",
  "função do coorientador",
  "destaque do nome",
  // 3n-1b (decisão 38, item 6).
  "função",
  "instituição",
  "tamanho",
];
/** A data da aprovação (etapa 3j): a forma de uma peça, o rótulo e o que sai sem a data. */
const DA_DATA_DE_APROVACAO: Linha[] = [...DAS_PECAS, "rótulo", "sem data", "cidade antes da data", DA_DATA];
/** 3n-1b (decisão 38, itens 2, 3 e 9): o título com o lugar do subtítulo, a área de concentração e as datas do artigo. */
const DO_TITULO: Linha[] = [...DAS_PECAS, "fonte", "subtítulo"];
const DA_AREA: Linha[] = [...DAS_PECAS, "rótulo"];
const DAS_DATAS_DO_ARTIGO: Linha[] = [...DAS_PECAS, "rótulo da submissão", "rótulo da aprovação", DA_DATA];
/** A afiliação (etapa 3k-1b): a forma de uma peça, a forma das afiliações (lista com números ou nota de rodapé) e quando há números. */
const DA_AFILIACAO: Linha[] = [...DAS_PECAS, "forma", "números"];
/** O apêndice e o anexo (etapa 3g), com a folha que separa (3n-1b). */
const DAS_PARTES: Linha[] = ["rótulo", "separador", "maiúsculas", "título na linha de baixo", "letra quando há um só", "numerar as seções", "página nova", "folha que separa", "folha que separa, texto", "folha que separa, número"];
/** As listas de siglas e de símbolos (etapa 3j). */
const DA_LISTA_DE_SIGLAS: Linha[] = ["título", "ordem", "destaque do termo", "página nova"];

/**
 * As propriedades que o conversor lê em cada elemento (typst.ts, pecas.ts,
 * abertura.ts, titulos.ts). Os títulos dos cinco níveis e as peças da capa
 * usam a lista do grupo ("titulos", "abertura.pecas").
 */
export const PROPRIEDADES_DO_PAINEL: Record<string, readonly Linha[]> = {
  // 4b-6b: as regras de citação com efeito, para o Editor de modelo (cada item do índice mostra uma parte delas).
  // O estilo CSL não é uma linha: troca-se pela busca do catálogo ("Trocar o estilo…").
  citacoes: REGRAS_DE_CITACAO.filter((r) => r.aplicada && r.nome !== "estilo csl").map((r) => r.nome),
  texto: ["fonte", "tamanho", "entrelinha", "alinhamento", "recuo da primeira linha", "hifenização"],
  // Etapa 3k-1a: o papel e o frente e verso.
  // 3n-1a: a numeração das linhas, as colunas e a imagem de fundo.
  pagina: [
    "margem superior",
    "margem inferior",
    "margem esquerda",
    "margem direita",
    "papel",
    "impressão",
    "margens, inverter no verso",
    "numeração das linhas",
    "numeração das linhas, começa",
    "numeração das linhas, contagem",
    "numeração das linhas, lado",
    "colunas",
    "espaço entre as colunas",
    "imagem de fundo",
    "imagem de fundo, tamanho",
  ],
  "pagina.numero": ["posição", "distância vertical", "distância lateral", "contar desde", "mostrar desde", "tamanho", "página no verso, posição do número"],
  "pagina.numero.antesDoTexto": ["algarismos"],
  "pagina.numero.texto": ["algarismos", "contagem"],
  // Etapa 3h: o título curto no cabeçalho (APA profissional).
  // 3n-1a: o título da seção (o capítulo em que a página está).
  "pagina.cabecalho": ["título curto", "título da seção", "posição", "destaque", "tamanho", "sobrenome do autor"],
  // Etapa 3k-2: a hifenização é do documento inteiro, como a fonte e o tamanho (o parágrafo mostra as três).
  // 3n-2c (ideia 15): o espaço antes e depois, do Texto, com "só este" no parágrafo.
  // R6k-4: o tamanho é do próprio parágrafo ("Só este" e "Iguais"); a letra e a hifenização seguem do Texto.
  paragrafo: [
    "alinhamento",
    "tamanho",
    "entrelinha",
    "recuo da primeira linha",
    "espaço antes",
    "espaço depois",
    { p: "fonte", em: "texto", doTrabalho: true },
    { p: "hifenização", em: "texto", doTrabalho: true },
  ],
  titulos: DOS_TITULOS,
  listas: ["marcador em sequência", "marcador sem sequência", "marcador da sub-lista", "recuo à esquerda", "recuo a mais da sub-lista", "tamanho", "entrelinha", "alinhamento"],
  citacaoLonga: ["tamanho", "entrelinha", "recuo à esquerda", "recuo dos parágrafos seguintes", "espaço antes", "espaço depois", "alinhamento", "ponto final"],
  nota: ["tamanho", "entrelinha", "filete", "linhas seguintes", "numeração das notas", "lugar das notas", "título das notas de fim"],
  // R27a-2: as equações em linha própria.
  equacoes: ["equação nova", "numeração", "forma do número", "lado do número", "alinhamento da equação", "na referência", "parágrafo depois da equação", "espaço em volta"],
  // R27c: o teorema, a definição, a demonstração.
  enunciados: ["contagem", "numeração", "tipos sem número", "texto do teorema", "depois do número", "fim da demonstração"],
  "ilustracoes.figura": ["posição", "lugar na página", "lugar no trabalho", "espaço antes", "espaço depois", "lugar da identificação", "alinhamento da identificação", "alinhamento da fonte", { p: "largura do título e da fonte", em: "ilustracoes" }, { p: "espécies", em: "ilustracoes" }, { p: "numeração", em: "ilustracoes" }, "forma do número", "letra das partes", "lugar da letra e da legenda", "na referência"],
  "ilustracoes.tabela": [
    "rótulo",
    "posição",
    "lugar no trabalho",
    "espaço antes",
    "espaço depois",
    "fios",
    "alinhamento das células",
    "largura",
    "entrelinha",
    "tamanho",
    "tabela curta",
    "em mais de uma página",
    "indicações",
    "posição das indicações",
    "destaque do cabeçalho",
    "na referência",
    "lugar da identificação",
    "alinhamento da identificação",
    "alinhamento da fonte",
    { p: "largura do título e da fonte", em: "ilustracoes" },
    { p: "numeração", em: "ilustracoes" },
    "forma do número",
  ],
  // Etapa 3l-1: o Quadro feito como tabela. O rótulo vem das espécies (não do elemento): por isso a linha das espécies.
  "ilustracoes.tabela.quadro": [
    "posição",
    { p: "lugar no trabalho", em: "ilustracoes.tabela" },
    "espaço antes",
    "espaço depois",
    "fios",
    "alinhamento das células",
    "largura",
    "entrelinha",
    "tamanho",
    "tabela curta",
    "em mais de uma página",
    "indicações",
    "posição das indicações",
    "destaque do cabeçalho",
    "lugar da identificação",
    "alinhamento da identificação",
    "alinhamento da fonte",
    { p: "espécies", em: "ilustracoes" },
    { p: "largura do título e da fonte", em: "ilustracoes" },
    { p: "numeração", em: "ilustracoes" },
    { p: "forma do número", em: "ilustracoes.figura" },
  ],
  // R27d-1: o código ocupa a largura do texto, e por isso não tem a posição nem a largura da legenda.
  "ilustracoes.codigo": ["destaque do código", "rótulo", "espaço antes", "espaço depois", "lugar da identificação", "alinhamento da identificação", "alinhamento da fonte", { p: "numeração", em: "ilustracoes" }],
  "ilustracoes.algoritmo": ["fim dos blocos", "rótulo", "espaço antes", "espaço depois", "lugar da identificação", "alinhamento da identificação", "alinhamento da fonte", { p: "numeração", em: "ilustracoes" }],
  "ilustracoes.identificacao": ["separador", "destaque do número", "título na linha de baixo", "destaque do título", "linhas seguintes", "entrelinha"],
  "ilustracoes.fonte": ["rótulo da fonte", "fonte quando é sua", "rótulo da nota", "destaque do rótulo da nota", "lugar da nota", "fonte dentro da nota", "tamanho", "entrelinha"],
  // 5c-2: a fonte e o tamanho da própria lista (a 5c-1 fez por dentro; sem eles, os do Texto).
  // 5d-2: onde ficam as listas (uma no fim do trabalho, ou uma ao fim de cada capítulo) e o título das obras consultadas.
  // 5d-3: a ordem das referências.
  referencias: ["título", "listas", "ordem", "obras só em tabelas e figuras", "título das obras consultadas", "fonte", "tamanho", "entrelinha", "espaço entre as referências", "recuo das linhas seguintes", "alinhamento", "página nova"],
  "abertura.capa": DAS_FAIXAS_COM_DATA,
  "abertura.folhaDeRosto": [...DAS_FAIXAS_COM_DATA, "rótulo do orientador", "rótulo do coorientador", "rótulo do professor"],
  // Etapa 3k-1b: a página de título no alto do texto (MLA), ligada (ocupa a página) em todos os modelos de hoje.
  "abertura.paginaDeTitulo": ["modo quando o trabalho é artigo", "campos no modo estudante", "campos no modo profissional", "posição do meio", "entrelinha", DA_DATA, "ocupa uma página própria"],
  "abertura.fichaCatalografica": ["contada", "posição na página", "largura"],
  // Etapa 3j: a errata, a folha de aprovação e as listas de siglas e de símbolos.
  "abertura.errata": ["título", "colunas", "fios"],
  "abertura.folhaDeAprovacao": DAS_FAIXAS_COM_DATA,
  "abertura.listas.siglas": DA_LISTA_DE_SIGLAS,
  "abertura.listas.simbolos": DA_LISTA_DE_SIGLAS,
  // R14h: só no Editor de modelo (o que um trabalho novo traz).
  // R27o-3: a letra de RESUMO, SUMÁRIO, REFERÊNCIAS e dos outros títulos sem número (a do nível 1, se ninguém a muda).
  "titulos.semNumero": ["fonte"],
  "titulos.repetido": ["repetir no começo do texto"],
  // 3n-1b (ideia 17): a posição da dedicatória e da epígrafe na folha. A página em branco solta só "existe".
  "abertura.dedicatoria": ["posição"],
  "abertura.epigrafe": ["autoria", "posição", "alinhamento", "alinhamento da autoria"],
  "abertura.paginaEmBranco": [],
  "abertura.agradecimentos": ["título", "página nova"],
  // 3n-1b (NBR 6022): o texto logo depois do resumo, no artigo (a regra é da Abertura; aparece no resumo, onde se procura).
  "abertura.resumo": [...IDIOMAS_DOS_RESUMOS.map((i) => `título em ${i}`), "entrelinha", "recuo da primeira linha", "página nova", { p: "texto em página nova", em: "abertura" }],
  "abertura.resumo.palavrasChave": [...IDIOMAS_DOS_RESUMOS.map((i) => `rótulo em ${i}`), "destaque do rótulo", "separador", "final", "espaço antes", "espaço depois", "recuo da primeira linha"],
  // 3n-2b (ideia 20): o destaque de cada nível e as entradas recuadas, só para testar; a tela de verdade é da 3n-4c.
  "abertura.sumario": ["título", "ligação até a página", "página nova", "níveis", "entradas", "recuo de cada nível", "espaço antes do nível 1", ...NIVEIS_DO_SUMARIO.map((n) => `destaque, nível ${n}`)],
  // Etapa 3g: as listas da abertura e as partes depois do texto.
  "abertura.listas.ilustracoes": ["título", { p: "ligação até a página", em: "abertura.listas" }, "página nova"],
  "abertura.listas.tabelas": ["título", { p: "ligação até a página", em: "abertura.listas" }, "página nova"],
  "depois.glossario": ["título", "destaque do termo", "separador do termo", "página nova"],
  // 3n-2b (ideia 35, NBR 6034:2004): o índice remissivo.
  "depois.indice": ["título dos assuntos", "título dos nomes", "título do índice geral", "subtítulo dos assuntos", "subtítulo dos nomes", "recuo do subcabeçalho", "destaque das remissivas", "páginas seguidas", "página nova"],
  // 3n-1b (ideia 22): a folha que separa, antes do primeiro.
  "depois.apendice": [...DAS_PARTES],
  "depois.anexo": [...DAS_PARTES],
  "abertura.pecas": DAS_PECAS,
  "abertura.pecas.logo": DA_LOGO,
  "abertura.pecas.notaDoAutor": DA_NOTA_DO_AUTOR,
  "abertura.pecas.banca": DA_BANCA,
  "abertura.pecas.dataDeAprovacao": DA_DATA_DE_APROVACAO,
  "abertura.pecas.afiliacao": DA_AFILIACAO,
  "abertura.pecas.titulo": DO_TITULO,
  "abertura.pecas.areaDeConcentracao": DA_AREA,
  "abertura.pecas.datasDeSubmissaoEAprovacao": DAS_DATAS_DO_ARTIGO,
  // As peças da página de título (etapa 3h): as mesmas linhas das da capa.
  "abertura.paginaDeTitulo.pecas": DAS_PECAS,
  "abertura.paginaDeTitulo.pecas.logo": DA_LOGO,
  "abertura.paginaDeTitulo.pecas.notaDoAutor": DA_NOTA_DO_AUTOR,
  "abertura.paginaDeTitulo.pecas.banca": DA_BANCA,
  "abertura.paginaDeTitulo.pecas.dataDeAprovacao": DA_DATA_DE_APROVACAO,
  "abertura.paginaDeTitulo.pecas.afiliacao": DA_AFILIACAO,
  "abertura.paginaDeTitulo.pecas.titulo": DO_TITULO,
  "abertura.paginaDeTitulo.pecas.areaDeConcentracao": DA_AREA,
  "abertura.paginaDeTitulo.pecas.datasDeSubmissaoEAprovacao": DAS_DATAS_DO_ARTIGO,
};

/** As partes de um elemento, que o painel mostra em seções depois da dele. */
const PARTES: Record<string, readonly string[]> = {
  "ilustracoes.figura": ["ilustracoes.identificacao", "ilustracoes.fonte"],
  "ilustracoes.tabela": ["ilustracoes.identificacao", "ilustracoes.fonte"],
  "ilustracoes.tabela.quadro": ["ilustracoes.identificacao", "ilustracoes.fonte"],
  "ilustracoes.codigo": ["ilustracoes.identificacao", "ilustracoes.fonte"],
  "ilustracoes.algoritmo": ["ilustracoes.identificacao", "ilustracoes.fonte"],
  "abertura.resumo": ["abertura.resumo.palavrasChave"],
  // Etapa 3k-2: Modelo › Página e numeração… abre a página com o número, as duas partes da numeração e o cabeçalho.
  pagina: ["pagina.numero", "pagina.numero.antesDoTexto", "pagina.numero.texto", "pagina.cabecalho"],
};

/** A lista de linhas de um elemento: a dele, ou a do grupo (os níveis dos títulos, as peças). */
export function linhasDoElemento(elemento: string): readonly Linha[] | undefined {
  if (PROPRIEDADES_DO_PAINEL[elemento]) return PROPRIEDADES_DO_PAINEL[elemento];
  if (elemento === "titulos.nivel1") return DO_NIVEL_1;
  if (elemento.startsWith("titulos.nivel")) return PROPRIEDADES_DO_PAINEL.titulos;
  if (elemento.startsWith("abertura.pecas.")) return PROPRIEDADES_DO_PAINEL["abertura.pecas"];
  if (elemento.startsWith("abertura.paginaDeTitulo.pecas.")) return PROPRIEDADES_DO_PAINEL["abertura.paginaDeTitulo.pecas"];
  return undefined;
}

/** Os elementos que têm painel: os da lista, os cinco níveis dos títulos e cada peça da capa e da folha de rosto. */
export const ELEMENTOS_COM_PAINEL: readonly string[] = [
  ...Object.keys(PROPRIEDADES_DO_PAINEL).filter((e) => e !== "titulos" && e !== "abertura.pecas" && e !== "abertura.paginaDeTitulo.pecas"),
  ...[1, 2, 3, 4, 5].map((n) => `titulos.nivel${n}`),
  ...ELEMENTOS.filter((e) => (e.pai === "abertura.pecas" || e.pai === "abertura.paginaDeTitulo.pecas") && !PROPRIEDADES_DO_PAINEL[e.id]).map((e) => e.id),
];

// ---------------------------------------------------------------------------
// A conta

// As regras de citação (4b-6b) só aparecem no Editor de modelo, numa aba só: a das opções.
const ABA_DO_GRUPO: Partial<Record<Grupo, Aba>> = { aparência: "aparência", montagem: "montagem", opções: "opções", citações: "opções" };

/** "Citação, separador entre autores" → "Separador entre autores": o grupo já diz de que parte é. */
export function rotuloDaRegra(p: string): string {
  if (ehDaForma(p)) return regraDeCitacao(p)!.naTela!.nome;
  const curto = p.replace(/^(citação|referências|estilo), /, "");
  return curto.charAt(0).toLocaleUpperCase("pt-BR") + curto.slice(1);
}
/** As regras que a tela chama de outro jeito: o nome guardado nos modelos não muda (R14h). */
const NOMES_NA_TELA: Record<string, string> = { "repetir no começo do texto": "Trabalho novo começa pelo título" };

const rotuloDe = (p: string) => NOMES_NA_TELA[p] ?? p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1);

/** Os nomes dos blocos para "Só neste parágrafo", "Só nesta lista". */
const NOME_DO_BLOCO: Array<[prefixo: string, frase: string]> = [
  ["paragrafo", "neste parágrafo"],
  ["titulos.", "neste título"],
  ["citacaoLonga", "nesta citação longa"],
  ["listas", "nesta lista"],
  ["ilustracoes.figura", "nesta figura"],
  ["ilustracoes.tabela.quadro", "neste quadro"],
  ["ilustracoes.tabela", "nesta tabela"],
  ["ilustracoes.codigo", "neste código"],
  ["ilustracoes.algoritmo", "neste algoritmo"],
  ["nota", "nesta nota"],
  ["abertura.pecas", "nesta peça"],
  ["referencias", "nesta lista de referências"],
  ["depois.glossario", "neste glossário"],
  ["depois.indice", "neste índice"],
  ["depois.apendice", "neste apêndice"],
  ["depois.anexo", "neste anexo"],
  ["abertura.listas.ilustracoes", "nesta lista"],
  ["abertura.listas.tabelas", "nesta lista"],
  ["abertura.listas.siglas", "nesta lista"],
  ["abertura.listas.simbolos", "nesta lista"],
];

/**
 * "Só nesta lista", "Deste trabalho", "Do modelo ABNT (Texto)". O modelo Em branco, de onde o da pessoa herda o que a norma não diz,
 * nunca é nomeado: o valor que vem dele é "do modelo" como os outros (17e-A).
 */
function deOndeVemEmPalavras(origem: OrigemNoPainel, elemento: string, onde: string | undefined, de: string): string {
  if (origem === "só este") return `Só ${NOME_DO_BLOCO.find(([p]) => elemento.startsWith(p))?.[1] ?? "neste bloco"}`;
  if (origem === "este trabalho") return "Deste trabalho";
  const nome = onde ? definicaoDoElemento(onde).nome : "";
  return `Do modelo${de === NOME_DO_EM_BRANCO ? "" : ` ${de}`}${nome ? ` (${nome})` : ""}`;
}

/** A situação na norma: pela cópia do modelo, sem as escolhas do trabalho. */
function situacaoNaNorma(base: ModeloResolvido, elemento: string, propriedade: string): SituacaoNoPainel {
  const v = valorEfetivo(base, elemento, propriedade);
  if (v?.situacao.tipo === "escolha") return { tipo: "escolha", opcoes: v.situacao.opcoes, norma: v.de, origem: v.origem };
  if (v?.situacao.tipo === "ajustavel") return { tipo: "ajustável", norma: v.de, origem: v.origem };
  if (v?.situacao.tipo === "confirmada" && v.de !== base.cadeia[0]?.nome) return { tipo: "fixa", pedido: v.texto, norma: v.de, origem: v.origem };
  return { tipo: "livre" };
}

/** O que a norma diz da letra do texto, sem mudar nada: as combinações que ela dá como exemplo (o comentário da linha no modelo; R22b). */
const oQueANormaDizDaLetra = (base: ModeloResolvido) => {
  const v = valorEfetivo(base, "texto", "fonte");
  return v?.nota ? { propriedade: "fonte", texto: v.nota.replace(/\s+/g, " "), origem: v.origem } : undefined;
};

const temExcecaoEm = (excecoes: Excecoes | undefined, p: string) => !!excecoes && Object.keys(excecoes).some((k) => normalizar(k) === normalizar(p));

function secao(base: ModeloResolvido, modelo: ModeloResolvido, elemento: string, excecoes: Excecoes | undefined, foraDasEscolhas: ValorForaDaNorma[], camada: string): SecaoDoPainel {
  const def = definicaoDoElemento(elemento);
  const abas: Record<Aba, LinhaDoPainel[]> = { aparência: [], montagem: [], opções: [] };
  const comExcecao = propriedadesComExcecao(elemento);
  const foraDoBloco = foraDaNormaNoBloco(base, modelo, elemento, excecoes);
  const daLetra: RegraDaNorma[] = [];
  for (const linha of linhasDoElemento(elemento) ?? []) {
    const { p, em, doTrabalho } = typeof linha === "string" ? { p: linha, em: elemento, doTrabalho: undefined } : linha;
    const prop = definicaoDaPropriedade(em, p);
    const aba = prop && ABA_DO_GRUPO[prop.grupo];
    if (!prop || !aba) throw new Error(`a linha “${p}” do painel de ${elemento} não é uma propriedade de aparência, montagem ou opções`);
    const aceitaSoEste = em === elemento && comExcecao.some((x) => normalizar(x) === normalizar(p));
    const doBloco = aceitaSoEste ? excecoes : undefined;
    const v = valorNoBloco(modelo, em, prop.nome, doBloco);
    if (!v) throw new Error(`o modelo ${modelo.identificacao.nome} não dá valor a “${p}” em ${em}`);
    const temExcecao = aceitaSoEste && temExcecaoEm(excecoes, p);
    const origem: OrigemNoPainel = temExcecao ? "só este" : v.de === camada ? "este trabalho" : "modelo";
    const onde = deOndeVem(modelo, em, prop.nome);
    const situacao = situacaoNaNorma(base, em, prop.nome);
    const letra = em === "texto" && prop.nome === "fonte" ? oQueANormaDizDaLetra(base) : undefined;
    const doModelo = situacao.tipo === "escolha" ? undefined : valorEfetivo(base, em, prop.nome);
    const daNorma = doModelo && doModelo.de !== base.cadeia[0]?.nome ? { texto: textoNaTela(prop.nome, doModelo.texto), norma: doModelo.de } : undefined;
    const fora =
      origem === "só este"
        ? foraDoBloco.find((f) => normalizar(f.propriedade) === normalizar(p))
        : origem === "este trabalho"
          ? foraDasEscolhas.find((f) => (f.elemento === onde || f.elemento === em) && normalizar(f.propriedade) === normalizar(p))
          : undefined;
    const nota =
      prop.grupo === "citações"
        ? [notaDoEstilo(prop.nome, valorEfetivo(modelo, "citacoes", "estilo csl")?.texto), notaDosDados(prop.nome)].filter(Boolean).join(" ")
        : em === "nota"
          ? (notaDaNotaDeRodape(prop.nome) ?? "")
          : "";
    abas[aba].push({
      propriedade: prop.nome,
      rotulo: prop.grupo === "citações" ? rotuloDaRegra(prop.nome) : rotuloDe(prop.nome),
      aba,
      tipo: prop.tipo.descricao,
      ...(prop.tipo.opcoes ? { opcoes: prop.tipo.opcoes } : {}),
      controle: controleDoValor(v.valor, prop.tipo.opcoes, situacao, prop.tipo.descricao),
      valor: textoNaTela(prop.nome, v.texto),
      origem,
      deOndeVem: deOndeVemEmPalavras(origem, elemento, onde, v.de),
      situacao,
      aceitaSoEste,
      temExcecao,
      todosEm: em,
      ...(onde ? { onde } : {}),
      ...(doTrabalho ? { doTrabalho } : {}),
      ...(daNorma ? { daNorma } : {}),
      ...(fora ? { foraDaNorma: fora } : {}),
      ...(nota ? { nota } : {}),
      ...(letra ? { aNormaDiz: letra.texto } : {}),
    });
    if (letra) daLetra.push(letra);
  }
  // "O que a norma diz": as regras guardadas do elemento e dos de cima, até o Texto (que tem o painel dele).
  const oQueANormaDiz: RegraDaNorma[] = [...daLetra];
  for (const e of linhagem(elemento)) {
    if (e.id === "texto" && elemento !== "texto") break;
    for (const prop of e.propriedades) {
      if (prop.grupo !== "norma") continue;
      const v = modelo.valores.get(e.id)?.get(prop.nome);
      if (v && v.situacao.tipo !== "desligada") oQueANormaDiz.push({ propriedade: prop.nome, texto: v.texto, origem: v.origem, ...(v.nota ? { nota: v.nota } : {}) });
    }
  }
  return { elemento, nome: def.nome, caminho: caminho(elemento).replace(/Título repetido$/, "Título no começo do texto"), abas, oQueANormaDiz };
}

/**
 * O painel de um elemento: as linhas por aba, de onde vem cada valor, a
 * situação na norma, se aceita "só este" e o que sai da norma. `base` é a
 * cópia do modelo do trabalho (sem as escolhas), `modelo` é o do trabalho
 * (com elas), e `excecoes`, o "só este" do bloco do cursor, se houver.
 * `camada` é quem escreve as mudanças (as escolhas do trabalho; no Editor de
 * modelo, 4b-6, o próprio modelo, e `base` é o modelo de cima).
 */
export function painelDoElemento(base: ModeloResolvido, modelo: ModeloResolvido, elemento: string, excecoes?: Excecoes, camada = "este trabalho"): Painel {
  if (!linhasDoElemento(elemento)) throw new Error(`${caminho(elemento)} não tem painel`);
  const foraDasEscolhas = foraDaNormaNasEscolhas(base, modelo, camada);
  const secoes = [secao(base, modelo, elemento, excecoes, foraDasEscolhas, camada), ...(PARTES[elemento] ?? []).map((parte) => secao(base, modelo, parte, undefined, foraDasEscolhas, camada))];
  return {
    elemento,
    nome: definicaoDoElemento(elemento).nome,
    aceitaSoEste: secoes[0] ? ABAS.some((a) => secoes[0].abas[a].some((l) => l.aceitaSoEste)) : false,
    secoes,
  };
}
