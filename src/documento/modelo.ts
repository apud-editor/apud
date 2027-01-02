// O modelo do documento: como o Apud guarda um trabalho.
//
// O trabalho é uma sequência de blocos com significado ("isto é um título de
// nível 2", "isto é uma lista"), nunca formatação ("Times 12, negrito"). Quem
// decide a aparência é o perfil da norma, na hora de montar o PDF.
//
// Este formato é do Apud, e não da biblioteca do editor (TipTap). Assim, se um
// dia o editor mudar, os arquivos dos trabalhos continuam valendo. A conversão
// entre os dois fica em tiptap.ts.
//
// Versões do formato:
//   1. Fase 1: títulos, parágrafos, listas e quebras de página.
//   2. Fase 2: as referências do trabalho e as citações dentro do texto.
//   3. Fase 2: o bloco "lista de referências", que a pessoa põe onde quiser
//      (decisão de 20/11/2026: tudo o que sai no PDF tem um lugar no editor).
//   4. Fase 3: citação longa, figura, tabela e nota de rodapé; os dados do
//      trabalho (título, autores, curso...), os elementos antes do texto
//      (capa, folha de rosto, resumos...) e as imagens das figuras.
//   5. Versão 2 do Apud (etapa 1d): o mesmo documento; o arquivo passa a levar a
//      cópia do modelo. As versões 1 a 4 eram da versão de testes e não abrem mais.
//   6. Etapa 2 da versão 2: as exceções "só este" nos parágrafos e títulos. Um
//      arquivo da versão 5 é o mesmo documento sem exceções e abre como está.
//   7. Etapa 3 da versão 2 (parte 3a): a abertura vira uma lista de blocos, como
//      o texto (capa, folha de rosto, dedicatória, um resumo por idioma...),
//      mais os textos "guardados" (tirados da abertura sem perder o que foi
//      escrito). Um documento das versões 5 e 6, com as caixas de marcar, é
//      convertido ao abrir (arquivos/formato.ts), sem perder nada.
//   8. Etapa 3b: a citação longa também pode ter exceções "só este" (tamanho,
//      entrelinha, recuo, espaço antes e depois, alinhamento). Um documento da
//      versão 7 é o mesmo, sem essas exceções, e abre como está.
//   9. Etapa 3c: a capa e a folha de rosto podem guardar as peças como a pessoa
//      arrumou (faixas Topo, Meio e Pé, com logo, textos a mais, "escrever
//      diferente só aqui" e a forma de cada peça). Sem as faixas, valem as do
//      modelo: um documento da versão 8 abre como está.
//  10. Etapa 3d: listas, figuras, tabelas e notas de rodapé também podem ter
//      exceções "só este" (marcadores, recuos, posição, fios, tamanho...). Um
//      documento da versão 9 é o mesmo, sem essas exceções, e abre como está.
//  11. Etapa 3f: a tabela guarda células juntadas, o alinhamento de uma célula
//      e o fio embaixo de uma linha. Um documento da versão 10 abre como está.
//  12. Etapa 3g: as partes do trabalho. No texto, os divisores de apêndice e
//      de anexo, o glossário e a página nova "só este" da lista de
//      referências; na abertura, as listas de ilustrações e de tabelas; a
//      figura e a tabela ganham um identificador que não muda (id), e a frase,
//      a referência cruzada ("ver Tabela 2") ligada a ele. Um documento da
//      versão 11 é o mesmo, sem essas coisas, e abre como está.
//  13. Etapa 3h: a página. Os dados do trabalho ganham o título curto (o
//      cabeçalho da APA profissional) e a nota do autor; a abertura, a ficha
//      catalográfica (a página reservada, com a ficha da biblioteca, se a
//      pessoa tiver); a página de título pode guardar as peças como a pessoa
//      arrumou, como a capa; as peças ganham a afiliação, a data de entrega e
//      a nota do autor. Um documento da versão 12 abre como está.
//  14. Etapa 3j: a Abertura completa. Os dados ganham a data da aprovação e a
//      banca (cada membro com nome, titulação, instituição e função; o
//      orientador vem do campo Orientador); a abertura, a folha de aprovação
//      (em faixas, como a folha de rosto), a errata (a referência do trabalho e
//      as linhas: folha, linha, onde se lê, leia-se) e as listas de
//      abreviaturas e siglas e de símbolos (pares de sigla e significado). O
//      resumo num idioma que o Apud não conhece guarda o título e o rótulo das
//      palavras-chave escritos pela pessoa. O título repetido no começo do
//      texto (APA) pode ter o "só este: não repetir". Um documento da versão 13
//      abre como está.
//  15. Etapa 3k-1a: a página impressa e a numeração. O documento é o mesmo da
//      14: o que muda é a cópia do modelo no arquivo (papel, frente e verso,
//      numeração em partes, forma do número dos títulos, níveis do sumário,
//      formato da data, numeração das figuras por capítulo). Um documento da
//      versão 14 abre como está.
//  16. Etapa 3k-1b: os autores com várias afiliações. Os dados ganham a lista
//      das afiliações, cada uma com o texto e os autores dela (APA profissional
//      e revistas: os números sobrescritos; ABNT, NBR 6022: a nota de rodapé
//      com asterisco). Sem a lista, a afiliação é o curso e a instituição, como
//      antes. A cópia do modelo ganha as marcas do MLA (o sobrenome do autor no
//      cabeçalho e a página de título no alto do texto). Um documento da versão
//      15 abre como está.
//  17. Etapa 3l-1: as tabelas por dentro. A tabela pode guardar a largura de
//      cada coluna (em porcentagem da largura do texto) e ser um Quadro (a
//      espécie "quadro": um quadro escrito como tabela, com todos os fios). Sem
//      as larguras, a tabela sai como antes. Um documento da versão 16 abre
//      como está.
//  18. Etapa 3m-1. A citação longa guarda uma lista de parágrafos (uma lei,
//      com o artigo e os parágrafos), e o item de lista pode ter mais de um
//      parágrafo. O bloco "Espaço" (decisão 20): um espaço visível entre
//      blocos, em linhas. E a Abertura lembra se estava aberta. A citação de
//      um documento até a 17 abre como um parágrafo só.
//  19. Etapa 5a-3. O documento é o mesmo da 18 (mudou a cópia do modelo).
//  20. Etapa 4a-1 (decisão 18). O Espaço entre blocos aceita meia linha e
//      pontos, como o Word: { "linhas": 0.5 }, { "pontos": 6 }. Um documento
//      até a 19 só tem linhas inteiras de 1 a 5, e abre como está.
//  21. Etapa 4a-2. O documento é o mesmo da 20 (mudou a cópia do modelo).
//  22. Etapa 4a-3. O documento é o mesmo da 21 (a cópia do modelo leva o
//      estilo CSL importado e as regras novas das mudanças por cima do estilo).
//  23. Etapa 4a-4. O documento é o mesmo da 22 (a cópia do modelo leva as
//      mudanças do modelo que a pessoa recusou, "o modelo mudou").
//  24. Etapa 4a-4. O documento é o mesmo da 23 (a cópia do modelo leva os
//      dados da instituição, com a logo).
//  25. Etapa 5c. A citação narrativa pode guardar a forma do autor ("nome
//      completo" ou "só o ano"); a pessoa autora, o nome pelo qual é conhecida;
//      a instituição autora, a jurisdição e a sigla; a revista, o nome curto.
//      Tudo opcional: um documento até a 24 abre como está. A cópia do modelo
//      ganha as regras de citação novas no valor neutro (o do Em branco).
//  26. Etapa 5d-1a. Cada obra da citação pode ter o texto livre antes e depois
//      ("cf.", "grifos no original"); a citação de citação, a obra original
//      cadastrada; e a citação com obra, o texto escrito à mão (com o que o
//      Apud escrevia, para avisar quando mudar). Tudo opcional: um documento
//      até a 25 abre como está. A cópia do modelo ganha a regra "citação de
//      citação, nas referências" no valor neutro (só a obra consultada).
//  27. Etapa 5d-1b. A obra pode entrar na lista sem citação ("nas referências"
//      ou "consultada", Documento.obrasSemCitacao), e o bloco da lista guarda as
//      referências escritas à mão e as movidas. Tudo opcional: um documento até
//      a 26 abre como está. A cópia do modelo ganha as regras novas no valor de
//      hoje (a lista no fim do trabalho; as consultadas numa lista separada,
//      "Obras consultadas").
//  28. Etapa 5d-3. A cópia do modelo ganha a ordem das referências (Lista de
//      referências › ordem) no valor do Em branco, "como o estilo manda" (a de
//      antes). O documento não muda; só a referência escrita à mão se move na
//      lista (uma movida automática de antes deixa de valer).
//  29. Etapa 5e. A obra pode estar ligada à biblioteca da pessoa
//      (Referencia.biblioteca: o código da obra na biblioteca e a revisão que o
//      trabalho já viu). Opcional: um documento até a 28 abre como está, sem
//      ligações, e as ganha ao abrir. A cópia do modelo não muda.
//  30. Etapa 5f-1a. As obras ganham os campos de descrição (as outras pessoas,
//      a obra original, ISBN, ISSN, idioma, resumo, volume, número de volumes e
//      de páginas, a chave legível e o que veio de fora sem lugar), e o livro
//      de um capítulo, os autores (sem "org."). O trabalho pode tirar da lista
//      uma obra citada (Documento.foraDaLista). Tudo opcional: um documento até
//      a 29 abre como está. A cópia do modelo ganha a regra "citação, data da
//      obra original" no valor neutro (não mostrar).
//  31. Etapa 5f-1b. Seis tipos de obra novos (jurisprudencia, norma-tecnica,
//      patente, verbete, documento-de-arquivo, generica), os papéis da patente
//      (depositante, titular, procurador) e os campos deles (subtipo, numero,
//      relator, dataDoJulgamento, dataDoDeposito, descricao, arquivo,
//      localNoArquivo, textoPronto). Tudo opcional: um documento até a 30 abre
//      como está, e a cópia do modelo não muda.
//  32. Etapa 5f-1b-2. Os outros oito tipos de obra do grupo A
//      (filme-e-video, documento-sonoro, entrevista-e-correspondencia,
//      software-e-dados, pre-impressao, imagem, mapa, apresentacao), os papéis
//      deles (diretor, produtor, roteirista, interprete, compositor,
//      apresentador, entrevistador, destinatario) e três campos (versao,
//      escala, canal). Tudo opcional: um documento até a 31 abre como está, e
//      a cópia do modelo não muda.
//  33. Etapa 5f-3a. O bloco "Referência da obra" (ReferenciaDaObra; decisão
//      38, item 1): a referência de uma obra no meio do texto, para a resenha e
//      a ficha de leitura. Um documento até a 32 abre como está, e a cópia do
//      modelo não muda.
//  34. Etapa 5g-2. A citação narrativa pode guardar a forma do autor "nome do
//      cadastro" (o nome do cadastro por extenso, mesmo com o nome conhecido).
//      Um documento até a 33 abre como está, e a cópia do modelo não muda.
//  35. Etapa 14a. O sistema numérico: o documento não muda (as regras novas
//      são da cópia do modelo, src/arquivos/formato.ts). Um documento até a 34
//      abre como está.
//  36. Etapa 14b-1. A referência à mão da lista num estilo que numera na margem,
//      sem o número (src/arquivos/formato.ts).
//  37. Etapa 14c. A nota de rodapé aceita citações e referências cruzadas
//      (TrechoDaNota). Um documento até a 36 abre como está, e a cópia do
//      modelo não muda.
//  38. Etapa 14d-1. O sistema de notas: o documento não muda (as regras novas
//      são da cópia do modelo, src/arquivos/formato.ts). Um documento até a 37
//      abre como está.
//  39. Etapa 14d-2. As expressões latinas, a numeração e o lugar das notas: o
//      documento não muda (as regras novas são da cópia do modelo). Um
//      documento até a 38 abre como está.
//  40. Etapa 3n-4a. O "marcador da sub-lista" ganha o valor "hífen": o
//      documento não muda (a regra é da cópia do modelo, e "só esta lista" a
//      guarda nas exceções). Um documento até a 39 abre como está.
//  41. Etapa 3n-1a. A figura e a tabela podem ocupar as duas colunas do texto
//      ("duasColunas": true), quando o modelo põe o texto em duas colunas. Um
//      documento até a 40 abre como está; a cópia do modelo ganha as regras
//      novas da página (src/arquivos/formato.ts).
//  42. Etapa 3n-1b. O texto ganha a página em branco e a epígrafe; a Abertura,
//      a página em branco solta e a capa e a folha de rosto em PDF ("pdf"); os
//      dados, o texto da folha de aprovação, a área de concentração, a data de
//      submissão e a identificação e disponibilidade, com as peças delas. Um
//      documento até a 41 abre como está; a cópia do modelo ganha as regras
//      novas da Abertura (src/arquivos/formato.ts).
//  48. Etapa 16d. O título pode guardar a orientação da seção (Titulo.dica):
//      a dica cinza que o editor mostra na seção vazia, que vem de um esqueleto
//      de texto e não sai no PDF, no Word nem no Markdown. Um documento até a
//      47 abre como está, e a cópia do modelo não muda.
//  49 e 50. Partes R3g-1 e R3g-2: estão em src/arquivos/formato.ts.
//  51. Parte R3g-4. A lista única de tipos: o tipo do trabalho ganha seis
//      valores (TIPOS_DE_TRABALHO), e o título deixa de guardar a orientação
//      da 16d (a conversão a tira; ela não saía no PDF, no Word nem no
//      Markdown). Detalhes em src/arquivos/formato.ts.
//  52. Parte R6k-3. O tamanho no "só este" do parágrafo e da lista, e "como
//      no texto" no tamanho e na entrelinha (nas escolhas do trabalho e no
//      modelo, nunca no "só este"). Sem conversão. Detalhes em
//      src/arquivos/formato.ts.
//  53. Parte R8f. O documento é o mesmo da 52; a cópia do modelo ganha "só em
//      artigo" e "menos em artigo" na Abertura (o artigo em ABNT). Sem
//      conversão. Detalhes em src/arquivos/formato.ts.
//  54. Parte R11b. A obra ganha os dados que a pessoa mandou ignorar
//      (Referencia.ignorados). Sem conversão. Detalhes em src/arquivos/formato.ts.
//  55. Parte R14h. O título do trabalho no começo do texto (APA) passa a ser
//      um Título 1 do texto, com a marca `doTrabalho`; o bloco `repetido`
//      continua, só para dizer onde a Abertura termina. Um documento até a 54 em
//      que o título saía ganha o bloco. Detalhes em src/arquivos/formato.ts.
//  56. Parte R15a. O texto pode ser sublinhado (a marca "sublinhado", em todo
//      lugar em que o negrito vale). Sem conversão. Detalhes em
//      src/arquivos/formato.ts.
//  57. Parte R23. A marca "subscrito"; o `id` do título, do apêndice e do
//      anexo, e "só o número" na referência cruzada. Sem conversão. Detalhes
//      em src/arquivos/formato.ts.
//  58. Parte R26a. A página deitada: a marca `deitada` em qualquer bloco do
//      texto. Sem conversão. Detalhes em src/arquivos/formato.ts.
//  59. Parte R26b. A figura com partes: `partes` e `porLinha` no lugar de
//      `imagem`. Sem conversão. Detalhes em src/arquivos/formato.ts.
//  60. Parte R27a-1. As equações: a fórmula na frase (`{ "formula": "x^2" }`,
//      em todo texto do trabalho e no resumo) e o bloco "equacao". Sem
//      conversão do documento. Detalhes em src/arquivos/formato.ts.
//  61. Parte R27a-2. O documento não muda (muda a cópia do modelo no arquivo).
//  62. Parte R27c. Os enunciados (teorema, definição, demonstração): o bloco
//      "enunciado", que é o rótulo com o nome, e a marca `noEnunciado` nos
//      blocos dele; o `id` de um item de lista. Sem conversão do documento.
//      Detalhes em src/arquivos/formato.ts.
//  63. Parte R27d-1. O código de programação: o bloco "codigo" e a marca
//      "codigo", do trecho no meio da frase. Sem conversão do documento.
//      Detalhes em src/arquivos/formato.ts.
//  64. Parte R27d-2. O algoritmo em pseudocódigo: o bloco "algoritmo", com uma
//      linha por passo e o nível dela. Sem conversão do documento. Detalhes em
//      src/arquivos/formato.ts.
//  65. Parte R27e-1. Os atalhos das fórmulas (`atalhos`, no documento): o nome,
//      o que ele escreve e quantas caixas tem. Sem conversão. Detalhes em
//      src/arquivos/formato.ts.
//  66. Parte R27e-2. O alinhamento "pela vírgula" de uma célula da tabela, e a
//      página de uma imagem em PDF (`pagina`). Sem conversão. Detalhes em
//      src/arquivos/formato.ts.
//  67. Parte R27e-3. A forma de um título (`formaDoTitulo`, `formaDoSubtitulo`):
//      o itálico, o sobrescrito, o subscrito e as fórmulas do título do trabalho,
//      do título num resumo e do título de uma obra. O texto continua onde
//      estava. Sem conversão. Detalhes em src/arquivos/formato.ts.
//  68. Parte R27o-1. A lista de uma espécie só aceita a espécie "Figura"
//      ("Lista de figuras"). Sem conversão. Detalhes em src/arquivos/formato.ts.

import type { Atalho } from "../equacoes/atalhos";
import type { FormulaEscrita } from "../equacoes/ler";
import { formulaEmTexto } from "../equacoes/texto";
import type { Citacao, Data, Referencia } from "./referencias";

export * from "./referencias";

/** Versão do formato. Sobe quando o formato mudar, para os arquivos antigos serem convertidos. */
export const VERSAO_DO_FORMATO = 73;

/** A versão mais antiga do documento que este Apud lê (a primeira da versão 2). */
export const PRIMEIRA_VERSAO_DO_FORMATO = 5;

/** Marcas dentro do texto. Itálico, por exemplo, para palavras estrangeiras. O sublinhado é da versão 56 (R15a); o subscrito, da 57 (R23); o código, da 63 (R27d-1). O sobrescrito e o subscrito nunca vêm juntos. */
export type Marca = "negrito" | "italico" | "sublinhado" | "sobrescrito" | "subscrito" | "codigo";

/**
 * A marca do termo do índice remissivo (3n-2b, NBR 6034:2004; versão 44): o
 * pedaço de texto conta como uma ocorrência do termo, na página onde sai. Sem
 * `forma`, o termo é o próprio texto; a forma é a da entrada ("Freud, Sigmund",
 * "Mercúrio (planeta)"). Com `sub`, conta no subcabeçalho da entrada. Sem
 * `tipo`, é um assunto; "nome", um nome (o índice onomástico).
 */
export interface TermoDoIndice {
  forma?: string;
  sub?: string;
  tipo?: "nome";
}

/** Um pedaço de texto com as mesmas marcas. */
export interface TrechoDeTexto {
  texto: string;
  /** Sempre na ordem de ORDEM_DAS_MARCAS. Ausente quando não há marcas. */
  marcas?: Marca[];
  /** O termo do índice remissivo (3n-2b): pedaços vizinhos com a mesma marca são uma ocorrência só. */
  indice?: TermoDoIndice;
  /**
   * O trecho em outro idioma (3n-3b, versão 47): um dos códigos de
   * IDIOMAS_DO_APUD ("en", "fr"... ou "pt-BR"). Dentro dele, a hifenização e as
   * aspas seguem esse idioma, e não o do trabalho. Vale no texto, nas notas e
   * nos textos da Abertura.
   */
  idioma?: string;
}

/** Uma citação no meio do texto. Ela não tem marcas: a forma vem da norma. */
export interface TrechoDeCitacao {
  citacao: Citacao;
}

/**
 * Uma nota de rodapé, no ponto do texto onde fica o número dela. O número é
 * do Apud (contínuo no trabalho todo); o texto da nota é da pessoa.
 * Até a versão 36, a nota só tinha texto com negrito, itálico e sobrescrito;
 * desde a 37 (etapa 14c), também citações e referências cruzadas. Nota dentro
 * de nota, não.
 */
export interface NotaDeRodape {
  trechos: TrechoDaNota[];
  /** "Só esta" (etapa 3d): o tamanho e o espaçamento desta nota. */
  excecoes?: Excecoes;
}

export interface TrechoDeNota {
  nota: NotaDeRodape;
}

/**
 * Referência cruzada (etapa 3g): "ver Tabela 2" ou, desde a versão 57 (R23),
 * "ver seção 2.1" no meio da frase. Guarda só o identificador do alvo (o `id` da
 * figura, da tabela, do título, do apêndice ou do anexo); o texto é do Apud
 * (modelos/alvos.ts) e muda sozinho quando o alvo muda de lugar ou o trabalho
 * troca de norma. Com `soNumero`, sai só o "2.1". Um alvo que não existe mais
 * (apagado) fica no texto, com aviso, como a citação de uma referência apagada.
 */
export interface TrechoDeReferenciaCruzada {
  referenciaCruzada: ReferenciaCruzada;
}

export interface ReferenciaCruzada {
  alvo: string;
  soNumero?: true;
}

/**
 * Uma fórmula na frase (R27a-1, versão 60): o código em LaTeX, como a pessoa o escreveu, sem os cifrões. O código que o Apud
 * não entende também fica guardado: ele sai como está, com aviso. Não tem marcas: o negrito do título e o itálico da legenda
 * mudariam o sentido dela.
 */
export interface TrechoDeFormula extends FormulaEscrita {
  formula: string;
}

/**
 * O conteúdo de um parágrafo, título ou item de lista: texto, citações, notas, referências cruzadas e fórmulas. Um tipo novo
 * entra aqui; o teste src/documento/trecho-desconhecido.test.ts diz por onde ele precisa passar.
 */
export type Trecho = TrechoDeTexto | TrechoDeCitacao | TrechoDeNota | TrechoDeReferenciaCruzada | TrechoDeFormula;

/** O conteúdo de uma nota de rodapé (14c): como o do parágrafo, sem outra nota dentro. */
export type TrechoDaNota = TrechoDeTexto | TrechoDeCitacao | TrechoDeReferenciaCruzada | TrechoDeFormula;

/** O conteúdo de um resumo: texto e, desde a versão 60, fórmulas na frase. */
export type TrechoDoResumo = TrechoDeTexto | TrechoDeFormula;

/** Uma fórmula num título: o código e como ela se lê no texto dele. */
export interface FormulaDoTitulo extends TrechoDeFormula {
  legivel: string;
}

/**
 * Um pedaço da forma de um título (R27e-3, versão 67): do trabalho, dele em outro idioma ou de uma obra. O texto só tem itálico,
 * sobrescrito e subscrito. Quem lê e quem muda um título passa por documento/titulo-com-forma.ts.
 */
export type TrechoDoTitulo = TrechoDeTexto | FormulaDoTitulo;

/** Um trecho na ordem de leitura (trechosNaOrdemDeLeitura). */
export interface TrechoLido {
  trecho: Trecho;
  /** O índice do trecho em `trechos`: o da própria nota, para o que está dentro dela. */
  indice: number;
  /** Para o que está dentro de uma nota de rodapé: a nota. */
  naNota?: NotaDeRodape;
}

/**
 * Os trechos na ordem em que se leem (14c): o que está dentro de uma nota de
 * rodapé vem logo depois do número dela. É a ordem das citações para tudo que
 * as conta (a numeração do numérico, as letras 2020a, a "primeira vez" da APA,
 * a lista pela ordem do texto): a citação da nota conta no ponto do texto onde
 * está o número da nota (NBR 10520:2023, "na ordem em que aparecem no texto";
 * é como o Zotero faz no Word).
 */
export function trechosNaOrdemDeLeitura(trechos: Trecho[]): TrechoLido[] {
  const saida: TrechoLido[] = [];
  trechos.forEach((trecho, indice) => {
    saida.push({ trecho, indice });
    if (ehNota(trecho)) for (const dentro of trecho.nota.trechos) saida.push({ trecho: dentro, indice, naNota: trecho.nota });
  });
  return saida;
}

export const ehCitacao = (t: Trecho): t is TrechoDeCitacao => "citacao" in t;
export const ehNota = (t: Trecho): t is TrechoDeNota => "nota" in t;
export const ehTexto = (t: Trecho): t is TrechoDeTexto => "texto" in t;
export const ehReferenciaCruzada = (t: Trecho): t is TrechoDeReferenciaCruzada => "referenciaCruzada" in t;
export const ehFormula = (t: Trecho): t is TrechoDeFormula => "formula" in t;

/** No fim de quem trata cada tipo de trecho: um tipo novo que ninguém tratou ali não compila, em vez de sumir calado. */
export const nenhumOutroTrecho = (_: never): void => undefined;

export type NivelDeTitulo = 1 | 2 | 3 | 4 | 5;

/**
 * As exceções de um bloco ("só este", decisão 5 da v2): o nome da propriedade
 * e o valor como texto, como nos modelos ({ "alinhamento": "centralizado" }).
 * Valem só para este bloco, por cima do elemento (modelos/excecoes.ts). Um
 * bloco sem exceções não tem o campo.
 */
export type Excecoes = Record<string, string>;

/**
 * Um título. O número (1, 1.1, 2...) é escrito pela própria pessoa, no começo
 * do texto ("1.1 Contexto"); sem número escrito, o título sai sem número.
 */
export interface Titulo {
  tipo: "titulo";
  nivel: NivelDeTitulo;
  /** O código que uma referência cruzada aponta (R23, versão 57); só existe quando alguém aponta para este título. */
  id?: string;
  trechos: Trecho[];
  /**
   * O programa pôs este bloco: é o título do trabalho no começo do texto (R14h,
   * versão 55). A marca não aparece na tela; o que ela muda está em
   * documento/titulo-do-comeco.ts.
   */
  doTrabalho?: true;
  excecoes?: Excecoes;
}

export interface Paragrafo {
  tipo: "paragrafo";
  trechos: Trecho[];
  excecoes?: Excecoes;
}

export interface ItemDeLista {
  /** O código que uma referência cruzada aponta (R27c); só existe quando alguém aponta para o item. */
  id?: string;
  trechos: Trecho[];
  /**
   * Etapa 3m-1 (versão 18): os parágrafos seguintes do mesmo item (Shift+Enter),
   * sem marcador, alinhados com o texto do item. Ausente quando o item tem um parágrafo só.
   */
  maisParagrafos?: Trecho[][];
  /** Itens dentro do item (na ABNT, as sub-alíneas). */
  subitens?: ItemDeLista[];
}

export interface Lista {
  tipo: "lista";
  /**
   * Se a ordem dos itens importa (passos de um procedimento).
   * A ABNT usa alíneas a), b) nos dois casos; a APA numera só as listas em sequência.
   */
  sequencia: boolean;
  itens: ItemDeLista[];
  /** "Só esta" (etapa 3d): marcadores, recuos, espaçamento e alinhamento desta lista. */
  excecoes?: Excecoes;
}

/** Quebra de página: o que vem depois começa numa página nova. A pessoa decide onde. */
export interface QuebraDePagina {
  tipo: "quebra";
}

/**
 * A página em branco (3n-1b, ideia 22; versão 42): uma página vazia de verdade,
 * em qualquer lugar do texto. Por padrão, conta na numeração e não mostra o
 * número. "Não contar" só vale na impressão só de frente (em frente e verso,
 * toda folha conta, como a ficha catalográfica desde a 3n-1a).
 */
export interface PaginaEmBranco {
  tipo: "paginaEmBranco";
  /** false: não conta na numeração. Ausente: conta. */
  contar?: false;
  /** true: mostra o número da página. Ausente: não mostra. */
  mostrarNumero?: true;
}

/**
 * O tamanho de um espaço (decisão 18, parte 4a-1): em linhas, com meia linha
 * (0,5, 1, 1,5, 2...), ou em pontos (6 pt), como o Word mede. A linha é a do
 * Texto (no Word, o tamanho da fonte × a entrelinha × 1,15). Vale para o
 * Espaço entre blocos e para os espaços do modelo (antes, depois, entre as
 * referências, para a assinatura).
 */
export type TamanhoDoEspaco = { linhas: number } | { pontos: number };

/**
 * Os tamanhos do Espaço que têm tecla e botão no editor (1 a 5 linhas,
 * decisão 20). Meia linha e pontos entram pelo "Personalizar…" (4b).
 */
export const LINHAS_DO_ESPACO = [1, 2, 3, 4, 5] as const;
/** O maior Espaço entre blocos: 5 linhas ou 72 pt (uma polegada). */
export const MAIOR_ESPACO = { linhas: 5, pontos: 72 } as const;

/**
 * Espaço entre blocos (etapa 3m-1, decisão 20): um bloco visível, como a
 * quebra de página, que acrescenta espaço ao que a norma já põe entre os
 * blocos (soma, escolha do Francisco). No alto de uma página, ele some, como
 * o espaço antes de um título. O parágrafo vazio continua não saindo no PDF,
 * de propósito. Até a 4a-1, só linhas inteiras de 1 a 5; desde a 4a-1
 * (.apud versão 20), também meia linha e pontos: { linhas: 0.5 }, { pontos: 6 }.
 */
export type Espaco = { tipo: "espaco" } & TamanhoDoEspaco;

/** Um número com no máximo uma casa decimal ("4,5 pt"), como o Word aceita. */
const umaCasa = (n: number) => Math.abs(n * 10 - Math.round(n * 10)) < 1e-9;

/**
 * O tamanho de um Espaço entre blocos, conferido, ou null: linhas de meia em
 * meia (de 0,5 a 5) ou pontos com até uma casa (de 1 a 72). Zero não é um
 * Espaço (é apagá-lo).
 */
export function tamanhoDoEspacoValido(v: unknown): TamanhoDoEspaco | null {
  if (typeof v !== "object" || v === null) return null;
  const { linhas, pontos } = v as { linhas?: unknown; pontos?: unknown };
  if (linhas !== undefined && pontos !== undefined) return null;
  if (typeof linhas === "number") return linhas > 0 && linhas <= MAIOR_ESPACO.linhas && Number.isInteger(linhas * 2) ? { linhas } : null;
  if (typeof pontos === "number") return pontos >= 1 && pontos <= MAIOR_ESPACO.pontos && umaCasa(pontos) ? { pontos } : null;
  return null;
}

/** "meia linha", "1 linha", "1,5 linha", "2 linhas", "6 pt" (o plural começa no 2). */
export function textoDoTamanho(t: TamanhoDoEspaco): string {
  const n = (x: number) => String(x).replace(".", ",");
  if ("pontos" in t) return `${n(t.pontos)} pt`;
  if (t.linhas === 0.5) return "meia linha";
  return `${n(t.linhas)} ${t.linhas < 2 ? "linha" : "linhas"}`;
}

/** Dois tamanhos iguais (o mesmo número na mesma unidade). */
export const mesmoTamanho = (a: TamanhoDoEspaco, b: TamanhoDoEspaco) =>
  "pontos" in a ? "pontos" in b && a.pontos === b.pontos : "linhas" in b && a.linhas === b.linhas;

/**
 * A lista de referências: o título (da norma) e as obras citadas, na ordem da
 * norma. A pessoa põe o bloco onde quiser, normalmente no fim do trabalho.
 * Com a lista por capítulo (5d), um bloco no fim de cada capítulo, cada um com
 * as obras citadas desde o bloco de antes.
 */
export interface ListaDeReferencias {
  tipo: "referencias";
  /** "Só este" (etapa 3g): { "página nova": "não" } tira a página nova antes da lista. */
  excecoes?: Excecoes;
  /**
   * As referências escritas à mão nesta lista (5d, versão 27; decisão 6), pelo
   * código da obra: o texto da pessoa vale por cima do que o processador monta,
   * como "só esta". O texto à mão não acompanha a obra: o Apud avisa quando o
   * montado muda.
   */
  aMao?: Record<string, ReferenciaAMao>;
  /**
   * As referências movidas nesta lista (5d, versão 27; decisão 15), na ordem em
   * que a pessoa as moveu: cada uma vai logo depois de outra (ou para o começo),
   * por cima da ordem que o estilo dá.
   */
  movidas?: MovidaNaLista[];
}

/** Um pedaço de uma referência escrita à mão: o texto e as marcas (como a lista pronta do processador). */
export interface TrechoDaReferencia {
  texto: string;
  italico?: true;
  negrito?: true;
  sublinhado?: true;
  versalete?: true;
  sobrescrito?: true;
  subscrito?: true;
  /** O pedaço é um endereço que se clica (a URL ou o DOI). */
  endereco?: string;
}

/** Uma referência escrita à mão (5d): o texto da pessoa e o que o Apud escrevia quando ela escreveu. */
export interface ReferenciaAMao {
  texto: TrechoDaReferencia[];
  /** O texto que o processador montava, sem as marcas, para saber quando mudou e avisar. */
  automatica: string;
}

/** Uma referência movida na lista (5d): vai logo depois de outra, ou para o começo (depoisDe: null). */
export interface MovidaNaLista {
  referencia: string;
  depoisDe: string | null;
}

/**
 * A referência de uma obra no meio do texto (5f-3, versão 33; decisão 38, item
 * 1): a resenha e o fichamento põem a referência da obra antes do texto
 * (manual da Univali). O bloco mostra a referência montada pelo estilo, pelo
 * mesmo processador da lista, na forma da lista (fonte, entrelinha,
 * alinhamento, recuo). Aponta sempre para uma obra cadastrada (escolha do
 * Francisco, 05/12/2026): o que não tem cadastro completo vira uma referência
 * genérica.
 *
 * Por padrão a obra fica só aqui, fora da lista do fim (escolha do Francisco,
 * 05/12/2026), mesmo citada no texto: na resenha, "(p. 20)" da obra resenhada
 * não a põe na lista. Fora da lista, ela sai da conta das letras 2020a e 2020b,
 * como a marca "fora da lista" do trabalho (Documento.foraDaLista).
 */
export interface ReferenciaDaObra {
  tipo: "referenciaDaObra";
  /** O código da obra (Documento.referencias). */
  obra: string;
  /** A obra entra também na lista de referências. Ausente: só neste bloco. */
  naLista?: true;
  /** A referência escrita à mão (como na lista, 5d; escolha do Francisco, 05/12/2026): vale por cima da montada. */
  aMao?: ReferenciaAMao;
}

/**
 * Uma obra que entra na lista sem citação no texto (5d, versão 27):
 *   - "nas referências": na própria lista de referências, como se citada (o
 *     botão "adicionar nas referências", pedido do Francisco, 02/12/2026: a
 *     obra citada à mão ou dentro de uma imagem);
 *   - "consultada": lida e não citada (ideia 32 da decisão 37, do Zotero); o
 *     modelo decide se ela sai junto das referências ou numa lista separada
 *     ("Obras consultadas").
 */
export type ObraSemCitacao = "nas referências" | "consultada";

export const OBRAS_SEM_CITACAO: readonly ObraSemCitacao[] = ["nas referências", "consultada"];

/**
 * Citação longa (em bloco): mais de 3 linhas na ABNT, 40 palavras ou mais na
 * APA. A pessoa escolhe o bloco; o recuo, a fonte e o espaço vêm da norma. A
 * citação com "@" vai dentro do bloco, normalmente no fim.
 */
export interface CitacaoLonga {
  tipo: "citacaoLonga";
  /**
   * Os parágrafos da citação, sempre pelo menos um (etapa 3m-1, versão 18;
   * antes, um parágrafo só, em `trechos`). O recuo da primeira linha do
   * segundo em diante vem do modelo (Citação longa › recuo dos parágrafos seguintes).
   */
  paragrafos: Trecho[][];
  /** "Só este" (etapa 3b): a revista pede outra forma só para esta citação. */
  excecoes?: Excecoes;
}

/**
 * O que vem com toda figura e tabela: título (acima), fonte e nota (abaixo).
 * O número ("Figura 3") é do Apud, contado sozinho na ordem do texto.
 */
export interface Identificacao {
  titulo: Trecho[];
  /**
   * O que vem depois de "Fonte:". Pode ter citações. Com fontePropria, fica
   * guardada (para desmarcar sem perder) mas não sai no PDF.
   */
  fonte: Trecho[];
  /** A figura ou tabela é da própria pessoa: a fonte sai como a norma pede ("Elaborado pelo próprio autor" na ABNT). */
  fontePropria?: true;
  /** Legenda ou nota, abaixo da fonte. Ausente quando não há. */
  nota?: Trecho[];
  /** O título mais curto que a lista de ilustrações (ou a de tabelas) mostra no lugar do da legenda (R27o-3, versão 69). Ausente: o da legenda. */
  tituloCurto?: TrechoDoResumo[];
}

/** O título de uma figura ou tabela como a lista dela o mostra: o curto, se há, e só o texto e as fórmulas. */
export const tituloNaLista = (b: Identificacao): TrechoDoResumo[] => b.tituloCurto ?? b.titulo.filter((t): t is TrechoDoResumo => ehTexto(t) || ehFormula(t));

/**
 * As espécies que a versão 42 e as anteriores guardavam na figura (a ABNT conta
 * "Gráfico 1" e "Quadro 2" separados; na APA, tudo é Figura). Desde a versão 43
 * (3n-2a, decisão 38 item 5), a espécie é o nome que o modelo lista
 * ("Fotografia", "Mapa"...), e estas continuam valendo: a conta compara sem
 * acento e sem maiúsculas.
 */
export const ESPECIES_ATE_A_VERSAO_42 = ["grafico", "quadro"] as const;

/** O tamanho máximo do nome de uma espécie (3n-2a). */
export const TAMANHO_DA_ESPECIE = 60;

/**
 * A espécie de uma figura, limpa (3n-2a): o nome sem espaços nas pontas, ou
 * undefined quando é vazio ou "Figura" (a figura sem espécie, a de sempre).
 */
export function especieDaFigura(v: unknown): string | undefined {
  const nome = especieDaLista(v);
  return nome?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() === "figura" ? undefined : nome;
}

/**
 * A espécie de uma lista de ilustrações, limpa (R27o-1). Aqui "Figura" também é uma espécie: a "Lista de figuras" é a de uma
 * espécie só, e a lista sem espécie é a de todas juntas.
 */
export function especieDaLista(v: unknown): string | undefined {
  const nome = typeof v === "string" ? v.trim().slice(0, TAMANHO_DA_ESPECIE).trim() : "";
  return nome || undefined;
}

/** O que a figura comum e a figura com partes têm igual. */
interface DaFigura extends Identificacao {
  tipo: "figura";
  /**
   * O identificador que não muda (etapa 3g), para a referência cruzada. Ausente
   * nos arquivos antigos; o editor dá um a cada figura e tabela.
   */
  id?: string;
  /**
   * A espécie, pelo nome que o modelo lista ("Gráfico", "Fotografia"; desde a
   * versão 43). Ausente: figura. A versão 42 e as anteriores só têm "grafico" ou
   * "quadro", que continuam valendo.
   */
  especie?: string;
  /** Largura na página, em porcentagem da largura do texto (10 a 100). Ausente: o tamanho da imagem (até a largura do texto). 100 é a largura toda. */
  largura?: number;
  /**
   * 3n-1a (versão 41): com o texto em duas colunas, a figura ocupa as duas, no
   * alto (ou no pé) da página. Com uma coluna, não muda nada. Ausente: uma coluna.
   */
  duasColunas?: true;
  /** "Só esta" (etapa 3d): a posição e o espaço em volta desta figura. */
  excecoes?: Excecoes;
}

/** A figura de sempre: uma imagem. */
export interface FiguraComum extends DaFigura {
  /** O código da imagem em Documento.imagens. */
  imagem: string;
  partes?: undefined;
  porLinha?: undefined;
}

/** Uma das imagens de uma figura com partes (R26b): "(a)", "(b)". A letra não se guarda: ela é a ordem. */
export interface ParteDaFigura {
  /** O identificador para a referência cruzada ("Figura 3.1b"). Só existe quando alguém aponta para a parte. */
  id?: string;
  /** O código da imagem em Documento.imagens. */
  imagem: string;
  /** A legenda da parte. Ausente: só a letra. */
  legenda?: Trecho[];
}

/** Quantas imagens uma figura com partes tem, no mínimo e no máximo. Com uma só, ela é uma figura comum. */
export const MINIMO_DE_PARTES = 2;
export const MAXIMO_DE_PARTES = 12;

/** A arrumação das partes: quantas imagens em cada linha. */
export const ARRUMACOES = [1, 2, 3] as const;
export type Arrumacao = (typeof ARRUMACOES)[number];
export const ARRUMACAO_DE_PARTIDA: Arrumacao = 2;

/** A figura com partes (R26b, versão 59): de 2 a 12 imagens com um título, uma fonte e uma nota só. */
export interface FiguraComPartes extends DaFigura {
  imagem?: undefined;
  partes: ParteDaFigura[];
  porLinha: Arrumacao;
}

/**
 * Quem precisa de "a imagem da figura" pergunta por `imagensDaFigura`: a figura com partes não tem `imagem`, e o
 * TypeScript acusa quem só conhecer a figura comum.
 */
export type Figura = FiguraComum | FiguraComPartes;

/** Os códigos das imagens de uma figura, na ordem (a mesma imagem em duas partes aparece duas vezes). */
export const imagensDaFigura = (b: Figura): string[] => (b.partes ? b.partes.map((p) => p.imagem) : [b.imagem]);

/** Alinhamento de uma célula escolhido na própria tabela (3f), com os nomes do modelo. "Pela vírgula" (R27e-2, versão 66): numero-na-celula.ts. */
export const ALINHAMENTOS_DA_CELULA = ["à esquerda", "centralizado", "à direita", "pela vírgula"] as const;
export type AlinhamentoDaCelula = (typeof ALINHAMENTOS_DA_CELULA)[number];

/**
 * Células juntadas (3f), como no Word: a célula de cima e à esquerda (linha,
 * coluna) cobre "linhas" linhas e "colunas" colunas. As outras células
 * cobertas continuam na grade, vazias.
 */
export interface JuncaoDeCelulas {
  linha: number;
  coluna: number;
  linhas: number;
  colunas: number;
}

/** O alinhamento escolhido numa célula (3f). Sem ele, vale o do modelo. */
export interface AlinhamentoNaCelula {
  linha: number;
  coluna: number;
  alinhamento: AlinhamentoDaCelula;
}

/**
 * Tabela: uma grade retangular de células (todas as linhas com o mesmo número
 * de células). As primeiras linhas podem ser o cabeçalho. O desenho (fios,
 * alinhamento) vem da norma; desde a 3f, a própria tabela pode juntar células,
 * alinhar uma célula e pôr um fio embaixo de uma linha (o que o Word faz à
 * mão). Essas três coisas são dados da tabela, como o texto dela: não são
 * exceções nem contam no "fora da norma".
 */
export interface Tabela extends Identificacao {
  tipo: "tabela";
  /** O identificador que não muda (etapa 3g), como o da figura. */
  id?: string;
  /** Linhas, cada uma com as suas células; cada célula é um texto. */
  linhas: Trecho[][][];
  /** Quantas linhas do topo são o cabeçalho (0 = nenhuma). */
  cabecalho: number;
  /** Células juntadas (3f), na ordem da grade (linha, depois coluna). */
  juncoes?: JuncaoDeCelulas[];
  /** Alinhamentos escolhidos em células (3f), na ordem da grade. */
  alinhamentos?: AlinhamentoNaCelula[];
  /** As linhas (contadas do 0) com um fio embaixo (3f), em ordem. */
  fios?: number[];
  /**
   * A largura de cada coluna da grade (3l-1), em porcentagem da largura do
   * texto: uma por coluna, cada uma de 1 a 100, a soma até 100. A tabela fica
   * com a largura da soma (como no Word, em que a largura da tabela segue a
   * das colunas). Ausente: automática, a conta de sempre (a largura do texto
   * ou a do conteúdo, pelo modelo). As contas de inserir, tirar e colar
   * colunas estão em documento/tabela.ts.
   */
  larguras?: number[];
  /**
   * A espécie (3l-1): "quadro" é um Quadro escrito como tabela (texto, com
   * todos os fios), contado como Quadro, e não como Tabela, onde o modelo tem
   * a espécie Quadro (ABNT). Onde não tem (APA), sai como Tabela. Ausente: tabela.
   */
  especie?: EspecieDaTabela;
  /** 3n-1a (versão 41): ocupa as duas colunas, como a figura (Figura.duasColunas). */
  duasColunas?: true;
  /** "Só esta" (etapa 3d): posição, espaço, fios, alinhamento das células, largura, espaçamento e letra. */
  excecoes?: Excecoes;
}

/** As espécies que uma tabela pode ter além de tabela (3l-1). */
export const ESPECIES_DA_TABELA = ["quadro"] as const;
export type EspecieDaTabela = (typeof ESPECIES_DA_TABELA)[number];

/** Uma linha de um código que uma referência cruzada aponta (R27d-1). As linhas se contam a partir de 0. */
export interface LinhaCitada {
  id: string;
  linha: number;
}

/**
 * Um código de programação (R27d-1, versão 63): uma ilustração, como o quadro, com o título, a fonte e a nota dela. O código fica
 * como a pessoa o escreveu, com os espaços, as tabulações e as linhas em branco; as linhas se separam por "\n". As contas das
 * linhas estão em documento/codigo.ts, e as cores, em codigo/destaque.ts.
 */
export interface Codigo extends Identificacao {
  tipo: "codigo";
  /** O identificador que não muda, como o da figura. */
  id?: string;
  codigo: string;
  /** O nome da linguagem, em minúsculas ("python"), para o destaque. Ausente: nenhuma. */
  linguagem?: string;
  /** Os números das linhas ao lado do código. */
  numerarLinhas?: true;
  /** As linhas que alguém aponta, na ordem. */
  linhasCitadas?: LinhaCitada[];
  /** Ocupa as duas colunas, como a figura (Figura.duasColunas). */
  duasColunas?: true;
  /** "Só este": a posição na página e o espaço em volta. */
  excecoes?: Excecoes;
}

/** Um passo do algoritmo (R27d-2): o texto dele e quantos blocos o contêm. A de baixo fica no máximo um nível depois da de cima. */
export interface LinhaDoAlgoritmo {
  /** O identificador que não muda, para a referência ("linha 5 do Algoritmo 1"). Só existe depois da primeira citação. */
  id?: string;
  nivel: number;
  trechos: Trecho[];
}

/**
 * Um algoritmo em pseudocódigo (R27d-2, versão 64): uma ilustração, como o código, com uma linha por passo. As palavras-chave ("se",
 * "então") ficam guardadas em negrito, como qualquer negrito: o que é palavra-chave se lê do lugar dela (src/algoritmo/palavras.ts). O
 * itálico do comentário e o "fim" dos blocos não se guardam: são do programa. As contas estão em src/algoritmo/.
 */
export interface Algoritmo extends Identificacao {
  tipo: "algoritmo";
  /** O identificador que não muda, como o da figura. */
  id?: string;
  /** Sempre uma, pelo menos. */
  linhas: LinhaDoAlgoritmo[];
  /** A pessoa desligou "Numerar as linhas". Ausente: numeradas. */
  semNumeros?: true;
  /** Ocupa as duas colunas, como a figura (Figura.duasColunas). */
  duasColunas?: true;
  /** "Só este": a posição na página e o espaço em volta. */
  excecoes?: Excecoes;
}

/** O que leva título, fonte e nota, e se numera com um rótulo ("Figura 1", "Código 2"). */
export type Ilustracao = Figura | Tabela | Codigo | Algoritmo;
export const ehIlustracao = <B extends { tipo: string }>(b: B): b is Extract<B, { tipo: "figura" | "tabela" | "codigo" | "algoritmo" }> => b.tipo === "figura" || b.tipo === "tabela" || b.tipo === "codigo" || b.tipo === "algoritmo";

/**
 * Como uma equação em linha própria se numera: um número só (o valor inicial, que não se guarda), um em cada linha, uma letra
 * em cada linha (3a, 3b) ou nenhum.
 */
export const NUMERACOES_DA_EQUACAO = ["linhas", "letras", "nenhuma"] as const;
export type NumeracaoDaEquacao = (typeof NUMERACOES_DA_EQUACAO)[number];

/** O que se guarda de uma linha da equação, na ordem das linhas do código. */
export interface LinhaDaEquacao {
  /** O código que uma referência cruzada aponta; só existe quando alguém aponta para esta linha. */
  id?: string;
  /** Com um número em cada linha, ou letras: esta fica sem, e a contagem a pula (o `\notag` do LaTeX). */
  semNumero?: true;
}

/** Os tipos de um enunciado (R27c), na ordem em que a tela os mostra. "outro": o nome que a pessoa escreve (Conjectura, Axioma). */
export const ESPECIES_DE_ENUNCIADO = ["teorema", "lema", "corolario", "proposicao", "definicao", "exemplo", "observacao", "demonstracao", "outro"] as const;
export type EspecieDeEnunciado = (typeof ESPECIES_DE_ENUNCIADO)[number];

/**
 * O rótulo de um enunciado (R27c, versão 62): "Teorema 2.1 (Banach)". O tipo e o nome são daqui; o número é do programa. O texto do
 * enunciado são os blocos seguintes com a marca `noEnunciado`. Um rótulo começa sempre um enunciado novo: dois teoremas seguidos
 * continuam dois.
 */
export interface Enunciado {
  tipo: "enunciado";
  especie: EspecieDeEnunciado;
  /** Só com "outro": o nome do tipo, como a pessoa o escreveu. */
  outro?: string;
  /** O que a pessoa escolheu em "Com número". Ausente: como o modelo diz para o tipo. */
  comNumero?: boolean;
  /** O código que uma referência cruzada aponta; só existe quando alguém aponta para o enunciado. */
  id?: string;
  /** O nome, sem os parênteses, que são do programa ("Banach, 1922"); na demonstração, o que vem depois da palavra ("do teorema 2.1"). */
  trechos: Trecho[];
}

/** A equação em linha própria (R27a-1, versão 60). O número é do Apud, na ordem do texto (modelos/equacoes.ts). */
export interface Equacao extends FormulaEscrita {
  tipo: "equacao";
  /** O código que uma referência cruzada aponta; só existe quando alguém aponta para a equação. */
  id?: string;
  /** O código em LaTeX, como a pessoa o escreveu. */
  formula: string;
  /** Ausente: um número para o conjunto. */
  numeracao?: NumeracaoDaEquacao;
  /** Uma por linha do código, na ordem; as do fim sem nada para guardar não vão. As contas estão em documento/equacao.ts. */
  linhas?: LinhaDaEquacao[];
}

/**
 * O começo de um apêndice ou de um anexo (etapa 3g): um divisor no texto, com o
 * título. O que vem depois, até o próximo divisor (ou o glossário, ou a lista
 * de referências), é desse apêndice ou anexo. A letra (A, B...) é do Apud, na
 * ordem do texto; "APÊNDICE A –" (ABNT) ou "Apêndice A" (APA) vem do modelo.
 */
export interface ParteDepoisDoTexto {
  tipo: "apendice" | "anexo";
  /** O código que uma referência cruzada aponta, como o do título (R23). */
  id?: string;
  /** O título que a pessoa escreve ("Questionário da entrevista"). */
  trechos: Trecho[];
  /** "Só este": { "página nova": "não" }. */
  excecoes?: Excecoes;
}

/** Um termo do glossário e a definição dele. */
export interface TermoDoGlossario {
  termo: TrechoDeTexto[];
  definicao: Trecho[];
}

/**
 * O glossário (etapa 3g, NBR 14724: opcional, em ordem alfabética): pares de
 * termo e definição. A pessoa escreve na ordem que quiser; o PDF sai em ordem
 * alfabética.
 */
export interface Glossario {
  tipo: "glossario";
  termos: TermoDoGlossario[];
  /** "Só este": { "página nova": "não" }. */
  excecoes?: Excecoes;
}

/** Os índices que o bloco monta (3n-2b): os dois juntos (o índice geral), só os assuntos ou só os nomes. */
export const LISTAS_DO_INDICE = ["todos", "assuntos", "nomes"] as const;
export type ListaDoIndice = (typeof LISTAS_DO_INDICE)[number];

/**
 * Uma remissiva do índice (NBR 6034:2004): "ver" leva de um termo que não se
 * usa ao que se usa, sem páginas ("Psicanálise ver Teoria psicanalítica");
 * "ver também" (`tambem`) liga dois termos que têm páginas, e sai depois das
 * páginas de `de`. Os dois lados são a forma da entrada, como no índice.
 */
export interface Remissiva {
  de: string;
  para: string;
  tambem?: true;
}

/**
 * O índice remissivo (3n-2b, NBR 6034:2004; versão 44), depois do texto: o
 * título e as entradas em ordem alfabética, com as páginas onde cada termo
 * marcado sai. Dois blocos fazem o índice de assuntos e o onomástico.
 */
export interface Indice {
  tipo: "indice";
  lista: ListaDoIndice;
  remissivas?: Remissiva[];
  /** "Só este": { "página nova": "não" }. */
  excecoes?: Excecoes;
}

/**
 * Os blocos do texto. A epígrafe (3n-1b, decisão 38 item 8; versão 42) é a mesma
 * da Abertura, no começo de um capítulo: os parágrafos e a autoria, recuada como a
 * da Abertura, na ordem do texto (sem página própria).
 */
export type Bloco = (
  | Titulo
  | Paragrafo
  | Lista
  | QuebraDePagina
  | PaginaEmBranco
  | Espaco
  | ListaDeReferencias
  | ReferenciaDaObra
  | CitacaoLonga
  | Figura
  | Tabela
  | Codigo
  | Algoritmo
  | Equacao
  | Enunciado
  | ParteDepoisDoTexto
  | Glossario
  | Indice
  | Epigrafe
) &
  NaPaginaDeitada &
  NoEnunciado;

/**
 * A página deitada (R26a; versão 58): o bloco sai numa página virada. Os blocos vizinhos com a marca formam uma folha só,
 * e assim não há começo nem fim que alguém possa esquecer. Só o texto tem: a Abertura fica de fora.
 */
export interface NaPaginaDeitada {
  deitada?: true;
}

/**
 * O bloco é de um enunciado (R27c, versão 62): o do rótulo mais próximo acima dele. Nem o rótulo nem o que encerra um enunciado
 * leva a marca. As contas estão em documento/enunciados.ts.
 */
export interface NoEnunciado {
  noEnunciado?: true;
}

/** Os tipos de bloco que começam uma parte depois do texto e terminam a de antes. */
export const ehParteDepoisDoTexto = (b: Bloco): b is ParteDepoisDoTexto => b.tipo === "apendice" || b.tipo === "anexo";

// ---------------------------------------------------------------------------
// Imagens das figuras (decisão de 21/11/2026: dentro do .apud, um arquivo só)

/** "pdf": a folha pronta e a ficha catalográfica (etapa 3h) e, desde a R27e-2, a figura e as partes dela. A logo não o aceita. */
export const FORMATOS_DE_IMAGEM = ["png", "jpeg", "gif", "webp", "svg", "pdf"] as const;
export type FormatoDeImagem = (typeof FORMATOS_DE_IMAGEM)[number];

export interface Imagem {
  /** Código da imagem, usado pela figura. Feito do próprio conteúdo: a mesma imagem duas vezes é guardada uma vez só. */
  id: string;
  formato: FormatoDeImagem;
  /** O arquivo da imagem, em base64 (texto), para caber no .apud. */
  dados: string;
  /** Tamanho em pixels, quando conhecido. Num PDF, o da página, em pontos (72 por polegada). */
  largura?: number;
  altura?: number;
  /** A página de um PDF que a figura mostra (R27e-2): só quando não é a primeira. */
  pagina?: number;
  /** Nome do arquivo de onde veio, só para mostrar. */
  nome?: string;
}

// ---------------------------------------------------------------------------
// Dados do trabalho e elementos antes do texto (fase 3)

/**
 * O tipo de trabalho escolhido no Novo trabalho. Os 4 primeiros valem desde a versão 2; os outros (e "Sem
 * tipo"), desde a 51 (R3g-4). O que cada um muda está numa linha só, em documento/tipos-de-trabalho.ts.
 */
export const TIPOS_DE_TRABALHO = ["disciplina", "estagio", "artigo", "tcc", "semTipo", "estudoDeCaso", "relatoDeExperiencia", "projetoDePesquisa", "resenha", "fichamento"] as const;
export type TipoDeTrabalho = (typeof TIPOS_DE_TRABALHO)[number];

/** Os dados que montam a capa, a folha de rosto e a página de título. Só o tipo e o idioma são obrigatórios. */
export interface DadosDoTrabalho {
  tipo: TipoDeTrabalho;
  /**
   * Idioma do trabalho: um dos seis de IDIOMAS_DO_APUD ("pt-BR", "en", "es",
   * "fr", "it", "de"). Desde a 3n-3a vale para o texto todo: a hifenização, as
   * aspas e as palavras do modelo, da citação e da lista. Um código que o Apud
   * não conhece conta como português.
   */
  idioma: string;
  /** Vazio: o trabalho ainda não tem título (arquivos antigos); nada sai no PDF. */
  titulo: string;
  subtitulo?: string;
  /** A forma do título e a do subtítulo (R27e-3): só quando têm itálico, sobrescrito, subscrito ou fórmula. */
  formaDoTitulo?: TrechoDoTitulo[];
  formaDoSubtitulo?: TrechoDoTitulo[];
  /** Nomes completos, na ordem em que saem. */
  autores: string[];
  ano?: number;
  curso?: string;
  instituicao?: string;
  /** Na APA aparece como "Professor". */
  orientador?: string;
  /** Quem coorienta, um nome por pessoa, na ordem em que saem embaixo do orientador (R27o-4, versão 70). Ausente quando não há. */
  coorientadores?: string[];
  cidade?: string;
  disciplina?: string;
  dataDeEntrega?: Data;
  /**
   * A natureza do trabalho na folha de rosto, como a pessoa escreveu. Ausente:
   * o Apud monta a frase pelo tipo, a disciplina, o curso e a instituição.
   */
  natureza?: string;
  /**
   * O título curto do cabeçalho (APA profissional, até 50 letras e espaços).
   * Ausente: o Apud usa o título, se couber (tituloCurtoDoTrabalho).
   */
  tituloCurto?: string;
  /** A nota do autor da página de título (APA profissional). */
  notaDoAutor?: NotaDoAutor;
  /**
   * A data em que o trabalho foi aprovado, na folha de aprovação (etapa 3j).
   * Ausente: a folha sai com a linha para preencher à mão (NBR 14724: a data e
   * as assinaturas vêm depois da aprovação).
   */
  dataDeAprovacao?: Data;
  /** A banca examinadora da folha de aprovação (etapa 3j), na ordem em que sai. */
  banca?: MembroDaBanca[];
  /**
   * As afiliações dos autores (etapa 3k-1b), quando há mais de uma ou quando
   * a afiliação não é o curso e a instituição. Ausente: a afiliação é uma só,
   * "Curso, Instituição", de todos os autores (o caso simples, como até a
   * versão 15). Os números (APA) e os asteriscos (ABNT) são do Apud, pela
   * ordem dos autores (afiliacoesDoTrabalho, em forma/afiliacoes.ts).
   */
  afiliacoes?: Afiliacao[];
  /**
   * 3n-1b (decisão 38, item 2): a frase da folha de aprovação, quando a
   * faculdade escreve uma própria ("Esta Monografia foi julgada adequada…").
   * Ausente: a folha de aprovação mostra a natureza, como a folha de rosto.
   */
  textoDaFolhaDeAprovacao?: string;
  /** 3n-1b (decisão 38, item 2): a área de concentração (NBR 14724), numa linha própria. */
  areaDeConcentracao?: string;
  /** 3n-1b (decisão 38, item 9): a data em que o artigo foi submetido (NBR 6022), ao lado da de aprovação. */
  dataDeSubmissao?: Data;
  /** 3n-1b (decisão 38, item 9): a identificação e a disponibilidade do artigo (NBR 6022): o endereço, o DOI. */
  identificacaoEDisponibilidade?: string;
}

/**
 * Uma afiliação (etapa 3k-1b): o texto, como sai ("Departamento de Psicologia,
 * Universidade Federal de Santa Catarina"), e os autores dela.
 */
export interface Afiliacao {
  texto: string;
  /**
   * Os autores desta afiliação, pela posição em DadosDoTrabalho.autores (0 é o
   * primeiro), em ordem e sem repetir. Se nenhuma afiliação tem autores, todas
   * são de todos (um autor com duas afiliações, por exemplo).
   */
  autores: number[];
}

/**
 * Os dados com os autores mudados de lugar (a posição `de` vai para `para`),
 * com a ligação das afiliações acompanhando (etapa 3k-1b).
 */
export function moverAutor(d: DadosDoTrabalho, de: number, para: number): DadosDoTrabalho {
  if (de === para || de < 0 || para < 0 || de >= d.autores.length || para >= d.autores.length) return d;
  const ordem = d.autores.map((_, i) => i);
  ordem.splice(para, 0, ...ordem.splice(de, 1));
  return reordenarAutores(d, ordem);
}

/** Os dados sem o autor da posição `i`; a afiliação deixa de ser dele, e os outros não perdem as suas. */
export function tirarAutor(d: DadosDoTrabalho, i: number): DadosDoTrabalho {
  if (i < 0 || i >= d.autores.length) return d;
  return reordenarAutores(
    d,
    d.autores.map((_, j) => j).filter((j) => j !== i),
  );
}

/**
 * Os dados com os autores na ordem dada (`ordem[n]` é a posição antiga do
 * autor que fica na posição n); quem não está na lista sai. As afiliações
 * mudam os números dos autores junto, sem perder nenhuma.
 */
export function reordenarAutores(d: DadosDoTrabalho, ordem: number[]): DadosDoTrabalho {
  const autores = ordem.map((i) => d.autores[i]);
  if (!d.afiliacoes) return { ...d, autores };
  const nova = new Map(ordem.map((antiga, n) => [antiga, n]));
  const afiliacoes = d.afiliacoes.map((a) => ({
    ...a,
    autores: a.autores.flatMap((i) => (nova.has(i) ? [nova.get(i)!] : [])).sort((x, y) => x - y),
  }));
  return { ...d, autores, afiliacoes };
}

/**
 * Um membro da banca (NBR 14724: nome, titulação, instituição e assinatura;
 * escolhas do Francisco, 30/11/2026). Cada campo é escrito pela pessoa. O
 * membro marcado como orientador não guarda o nome: ele vem do campo
 * Orientador dos dados (um dado só). A assinatura é uma linha no PDF.
 */
export interface MembroDaBanca {
  /** O nome. Ausente no orientador, que usa DadosDoTrabalho.orientador. */
  nome?: string;
  /** É o orientador: o nome vem dos dados. */
  orientador?: true;
  /** É o coorientador dessa posição (1, 2…): o nome vem de DadosDoTrabalho.coorientadores (R27o-4, versão 70). */
  coorientador?: number;
  /** "Prof. Dr.", "Profa. Dra.", "Me."... Sai antes do nome. */
  titulacao?: string;
  instituicao?: string;
  /** "Orientador", "Coorientadora", "Membro externo"... escrita pela pessoa. No orientador, sem função, vale a do modelo. */
  funcao?: string;
}

/** O nome de um membro da banca: o dele, ou o do campo Orientador ou Coorientador. */
export const nomeDoMembro = (d: DadosDoTrabalho, m: MembroDaBanca): string | undefined => (m.orientador ? d.orientador : m.coorientador ? d.coorientadores?.[m.coorientador - 1] : m.nome);

/**
 * Os dados com os coorientadores na ordem dada (`ordem[n]` é a posição antiga de quem fica na posição n); quem não está na
 * lista sai (R27o-4). O membro da banca que era um deles continua sendo; o de quem saiu fica na banca, com o nome escrito nele.
 */
export function reordenarCoorientadores(d: DadosDoTrabalho, ordem: number[]): DadosDoTrabalho {
  const antes = d.coorientadores ?? [];
  const { coorientadores: _antes, ...resto } = d;
  const nova = new Map(ordem.map((antiga, n) => [antiga, n]));
  const banca = d.banca?.map((m): MembroDaBanca => {
    if (!m.coorientador) return m;
    const para = nova.get(m.coorientador - 1);
    const { coorientador: _qual, ...outros } = m;
    const nome = antes[m.coorientador - 1];
    return para === undefined ? { ...(nome ? { nome } : {}), ...outros } : { ...outros, coorientador: para + 1 };
  });
  return { ...resto, ...(ordem.length ? { coorientadores: ordem.map((i) => antes[i]) } : {}), ...(banca ? { banca } : {}) };
}

/**
 * A nota do autor (APA 7, 2.7): até quatro parágrafos, sempre nesta ordem, cada
 * um escrito pela pessoa (decisão do Francisco, 29/11/2026). Os vazios não saem.
 */
export interface NotaDoAutor {
  /** Os ORCID de quem escreveu ("Ana Souza https://orcid.org/0000-..."). */
  orcid?: string;
  /** Mudança de vínculo (afiliação) desde a pesquisa, ou falecimento. */
  vinculo?: string;
  /** Conflitos de interesse, financiamento, registro e agradecimentos. */
  declaracoes?: string;
  /** Com quem falar sobre o artigo (nome, endereço e e-mail). */
  contato?: string;
}

/** Os parágrafos da nota do autor, na ordem da APA. */
export const PARTES_DA_NOTA_DO_AUTOR = ["orcid", "vinculo", "declaracoes", "contato"] as const;

// ---------------------------------------------------------------------------
// A abertura: os blocos antes do texto (versão 7)

/**
 * Os blocos da abertura, na ordem em que ficam no editor e saem no PDF
 * (NBR 14724:2024, 4.2.1: folha de rosto, errata, folha de aprovação,
 * dedicatória, agradecimentos, epígrafe, resumos, listas de ilustrações, de
 * tabelas, de abreviaturas e siglas e de símbolos, sumário; a capa vem antes
 * e a ficha catalográfica fica logo depois da folha de rosto; a página de
 * título é da APA e vem no lugar da capa).
 * A ordem é fixa: os blocos da abertura não se arrastam (decisão 16).
 */
export const ORDEM_DA_ABERTURA = [
  "capa",
  "folhaDeRosto",
  "fichaCatalografica",
  "paginaDeTitulo",
  "errata",
  "folhaDeAprovacao",
  "dedicatoria",
  "agradecimentos",
  "epigrafe",
  "resumo",
  "listaDeIlustracoes",
  "listaDeTabelas",
  "listaDeSiglas",
  "listaDeSimbolos",
  "sumario",
] as const;
/** Os blocos soltos da Abertura (3n-1b): fora da ordem da norma, presos ao bloco de antes. */
export const TIPOS_SOLTOS_DA_ABERTURA = ["paginaEmBranco"] as const;
export type TipoDaAbertura = (typeof ORDEM_DA_ABERTURA)[number] | (typeof TIPOS_SOLTOS_DA_ABERTURA)[number];

/**
 * Os blocos montados pelo Apud: com os dados do trabalho (as peças), com os
 * títulos do texto (o sumário) ou com as figuras e tabelas do texto (as listas,
 * etapa 3g; NBR 14724: depois dos resumos, antes do sumário).
 */
export const FOLHAS_MONTADAS = ["capa", "folhaDeRosto", "paginaDeTitulo", "folhaDeAprovacao", "listaDeIlustracoes", "listaDeTabelas", "sumario"] as const;
export type TipoDeFolhaMontada = (typeof FOLHAS_MONTADAS)[number];

/**
 * Os dados do trabalho que podem sair como peça na capa e na folha de rosto,
 * na ordem em que aparecem na lista "+ Peça" (etapa 3c).
 */
export const CAMPOS_DAS_PECAS = [
  "instituicao",
  "curso",
  "autores",
  "titulo",
  "subtitulo",
  "natureza",
  "orientador",
  "disciplina",
  "cidade",
  "ano",
  // Etapa 3h: a página de título da APA.
  "afiliacao",
  "dataDeEntrega",
  "notaDoAutor",
  // Etapa 3j: a folha de aprovação.
  "dataDeAprovacao",
  "banca",
  // 3n-1b (decisão 38, itens 2 e 9): a folha de aprovação da faculdade e o artigo em ABNT (NBR 6022).
  "areaDeConcentracao",
  "datasDeSubmissaoEAprovacao",
  "tituloEmOutroIdioma",
  "identificacaoEDisponibilidade",
] as const;
export type CampoDaPeca = (typeof CAMPOS_DAS_PECAS)[number];

/**
 * Uma peça da capa ou da folha de rosto (etapa 3c):
 *   - um dado do trabalho (o mesmo das Configurações › Dados), que pode ser
 *     "escrito diferente só aqui" (`texto`), sem mudar o dado;
 *   - um texto a mais, só desta folha ("Programa de Pós-Graduação…");
 *   - a logo, uma imagem de Documento.imagens.
 * As exceções são a forma "só esta peça" (destaque, tamanho, posição...).
 */
export type PecaDaFolha =
  | { tipo: "dado"; campo: CampoDaPeca; texto?: string; excecoes?: Excecoes }
  | { tipo: "texto"; texto: string; excecoes?: Excecoes }
  | {
      tipo: "logo";
      imagem: string;
      /** R27o-4 (versão 70): na mesma linha da logo vizinha, e não embaixo dela. Basta uma das duas dizer. */
      aoLado?: true;
      excecoes?: Excecoes;
    };

export const FAIXAS = ["topo", "meio", "pe"] as const;
export type NomeDaFaixa = (typeof FAIXAS)[number];
/** As peças de uma folha, de cima para baixo, em três faixas. */
export type FaixasDaFolha = Record<NomeDaFaixa, PecaDaFolha[]>;

/** As folhas que têm peças em faixas que a pessoa arruma (a página de título da APA desde a etapa 3h; a folha de aprovação desde a 3j). */
export const FOLHAS_EM_FAIXAS = ["capa", "folhaDeRosto", "paginaDeTitulo", "folhaDeAprovacao"] as const;
export type FolhaEmFaixas = (typeof FOLHAS_EM_FAIXAS)[number];

/** Capa, folha de rosto, página de título, listas ou sumário: só o lugar; o conteúdo vem dos dados e do texto. */
export interface FolhaMontada {
  tipo: TipoDeFolhaMontada;
  /** "Só este" (por enquanto, só a página nova do sumário e das listas). */
  excecoes?: Excecoes;
  /**
   * Capa e folha de rosto (versão 9): as peças como a pessoa arrumou. Ausente:
   * as faixas do modelo ("peças do topo", "peças do meio", "peças do pé").
   */
  faixas?: FaixasDaFolha;
  /**
   * 3n-1b (ideia 2; versão 42): só na capa e na folha de rosto, um PDF (ou uma
   * imagem) pronto, de Documento.imagens, que sai no lugar da folha montada, na
   * página inteira. As faixas ficam guardadas: tirar o PDF volta a elas.
   */
  pdf?: string;
  /**
   * 3n-2a (ideia 19; versão 43): só na lista de ilustrações, a espécie que ela
   * lista, como o modelo a escreve ("Gráfico", "Fotografia"). Ausente: a lista
   * de hoje, com todas as ilustrações. A Abertura aceita uma lista por espécie.
   */
  especie?: string;
}

/**
 * A página em branco da Abertura (3n-1b, ideia 22; versão 42): um "bloco solto",
 * fora da ordem da norma, preso ao bloco de antes (entre a capa e a folha de
 * rosto, por exemplo). Pode levar um PDF (ou uma imagem) pronto, na página
 * inteira. Antes da folha de rosto não conta, como a capa; depois, conta. Não
 * mostra o número.
 */
export interface PaginaEmBrancoDaAbertura {
  tipo: "paginaEmBranco";
  /** Um arquivo de Documento.imagens, na página inteira. Ausente: a página fica em branco. */
  pdf?: string;
  excecoes?: Excecoes;
}

/** Dedicatória ou agradecimentos: parágrafos da pessoa. */
export interface TextoDaAbertura {
  tipo: "dedicatoria" | "agradecimentos";
  paragrafos: TrechoDeTexto[][];
  /** "Só este" (nos agradecimentos, a página nova). */
  excecoes?: Excecoes;
}

export interface Epigrafe {
  tipo: "epigrafe";
  paragrafos: TrechoDeTexto[][];
  /** Quem escreveu a frase, como deve sair ("Clarice Lispector"). */
  autoria: string;
  excecoes?: Excecoes;
}

/**
 * O idioma de um resumo que o Apud não conhece ("Outro idioma…", etapa 3j): o
 * rótulo do resumo e o das palavras-chave são escritos pela pessoa, no bloco.
 */
export const IDIOMA_OUTRO = "outro";

/** Um resumo, num idioma, com o título nesse idioma (revistas pedem) e as palavras-chave. */
export interface Resumo {
  tipo: "resumo";
  /** Código do idioma: "pt-BR", "en", "es", "fr"... ou IDIOMA_OUTRO. */
  idioma: string;
  /**
   * O rótulo do resumo escrito pela pessoa ("Резюме"), no idioma que o Apud
   * não conhece (etapa 3j). Ausente: o rótulo do modelo para o idioma.
   */
  rotulo?: string;
  /** O rótulo das palavras-chave escrito pela pessoa ("Ключевые слова:"), como o rótulo. */
  rotuloDasPalavrasChave?: string;
  /** O título do trabalho neste idioma. Ausente: não sai. */
  titulo?: string;
  /** A forma dele (R27e-3), como em DadosDoTrabalho. */
  formaDoTitulo?: TrechoDoTitulo[];
  /**
   * Os parágrafos. O de costume é um só (NBR 6028: parágrafo único); o resumo em partes ("Objetivo", "Métodos") tem um para cada
   * uma (R27o-8; até a versão 72, o resumo era um parágrafo, em `trechos`). Vazio: o resumo ainda não foi escrito.
   */
  paragrafos: TrechoDoResumo[][];
  palavrasChave: string[];
  /** "Só este": { "página nova": "não" } põe o resumo na mesma página do anterior. */
  excecoes?: Excecoes;
}

/**
 * A ficha catalográfica (etapa 3h): a página reservada logo depois da folha de
 * rosto (NBR 14724). A ficha é feita pela biblioteca; quando a pessoa tem o
 * arquivo (imagem ou PDF), ele vai em Documento.imagens e sai no pé da página.
 */
export interface FichaCatalografica {
  tipo: "fichaCatalografica";
  /** A ficha da biblioteca, uma imagem de Documento.imagens. Ausente: a página fica em branco, reservada. */
  imagem?: string;
  excecoes?: Excecoes;
}

/** Uma linha da errata (NBR 14724): a folha, a linha, o que está escrito e o que se deve ler. */
export interface LinhaDaErrata {
  /** A folha como a pessoa escreveu ("16", "16-17"). */
  folha: string;
  /** A linha como a pessoa escreveu ("10"). */
  linha: string;
  ondeSeLe: TrechoDeTexto[];
  leiaSe: TrechoDeTexto[];
}

/**
 * A errata (etapa 3j; NBR 14724: opcional, logo depois da folha de rosto): a
 * referência do trabalho, escrita pela pessoa, e as linhas, que saem numa
 * tabela com as colunas do modelo (Folha, Linha, Onde se lê, Leia-se).
 */
export interface Errata {
  tipo: "errata";
  /** A referência do próprio trabalho, como a pessoa escreveu. Vazia: não sai. */
  referencia: TrechoDeTexto[];
  linhas: LinhaDaErrata[];
  excecoes?: Excecoes;
}

/** Um par da lista de siglas ou de símbolos: a sigla (ou o símbolo) e o significado por extenso. */
export interface ParDaLista {
  termo: TrechoDeTexto[];
  significado: TrechoDeTexto[];
}

/**
 * A lista de abreviaturas e siglas ou a de símbolos (etapa 3j; NBR 14724:
 * opcionais, depois da lista de tabelas). A pessoa escreve os pares no bloco,
 * como no glossário: o Apud não procura siglas no texto. A ordem do PDF vem do
 * modelo (siglas em ordem alfabética; símbolos na ordem em que a pessoa
 * escreveu, que é a do texto).
 */
export interface ListaDeSiglas {
  tipo: "listaDeSiglas" | "listaDeSimbolos";
  itens: ParDaLista[];
  /** "Só este": { "página nova": "não" }. */
  excecoes?: Excecoes;
}

export type BlocoDaAbertura = FolhaMontada | TextoDaAbertura | Epigrafe | Resumo | FichaCatalografica | Errata | ListaDeSiglas | PaginaEmBrancoDaAbertura;
/** Os blocos da abertura que têm texto da pessoa (os que podem ficar guardados). */
export type TextoGuardavel = TextoDaAbertura | Epigrafe | Resumo | Errata | ListaDeSiglas;
/** Os tipos dos blocos que podem ficar guardados. */
export const TIPOS_GUARDAVEIS: readonly TextoGuardavel["tipo"][] = ["errata", "dedicatoria", "agradecimentos", "epigrafe", "resumo", "listaDeSiglas", "listaDeSimbolos"];

/**
 * O fim da Abertura na lista do trabalho (R3g-1, versão 49): o último bloco
 * dela, e o texto começa logo depois. Sem ele, a epígrafe, a quebra de página e
 * a página em branco do começo do texto passariam para a Abertura. Até a versão
 * 54, este bloco também era o título repetido no começo do texto (a APA), que
 * hoje é um bloco do texto (`Titulo.doTrabalho`, R14h): dele ficou a forma no
 * arquivo, um título com `repetido`, e ele não aparece na tela, no PDF nem no Word.
 */
export interface FimDaAbertura {
  tipo: "titulo";
  nivel: 1;
  repetido: true;
}

export const FIM_DA_ABERTURA: FimDaAbertura = { tipo: "titulo", nivel: 1, repetido: true };

/**
 * Uma linha de uma página da Abertura (R3g-1, versão 49): uma peça da folha (um
 * dado do trabalho, um texto livre ou a logo) com a faixa em que ela fica. A
 * pessoa escreve as linhas na ordem; o modelo põe cada uma na faixa da norma
 * (forma/pecas.ts, faixasDasLinhas). Com `faixa`, a linha fica na faixa que a
 * pessoa escolheu (é o que as telas de hoje gravam, e o que a conversão das
 * faixas de antes guarda).
 */
export type LinhaDaPagina = PecaDaFolha & { faixa?: NomeDaFaixa };

/**
 * Uma página da Abertura feita de linhas (R3g-1, versão 49): a capa, a folha de
 * rosto, a página de título (APA) e a folha de aprovação. Na lista do
 * trabalho, ela é um bloco só (move-se e apaga-se inteira).
 */
export interface PaginaDaAbertura {
  tipo: FolhaEmFaixas;
  /** As linhas, de cima para baixo. Ausente: as do modelo (as "peças do topo", "do meio" e "do pé"). */
  linhas?: LinhaDaPagina[];
  /** Só na capa e na folha de rosto: o PDF (ou a imagem) pronto, como FolhaMontada.pdf. */
  pdf?: string;
  excecoes?: Excecoes;
}

/** O sumário e as listas de ilustrações e de tabelas na lista do trabalho: montados com o texto. */
export interface ListaMontada {
  tipo: "sumario" | "listaDeIlustracoes" | "listaDeTabelas";
  excecoes?: Excecoes;
  /** Só na lista de ilustrações: a espécie (FolhaMontada.especie). */
  especie?: string;
}

/** Uma peça da Abertura na lista do trabalho (R3g-1): uma página ou uma das outras peças. */
export type PecaDaAbertura = PaginaDaAbertura | ListaMontada | TextoDaAbertura | Epigrafe | Resumo | FichaCatalografica | Errata | ListaDeSiglas | PaginaEmBrancoDaAbertura;

/**
 * Um bloco da Abertura na lista do trabalho (R3g-1): uma peça, a quebra de
 * página entre duas peças ou o fim da Abertura. A
 * epígrafe, a página em branco e a quebra têm o mesmo tipo das do texto: o
 * lugar na lista (antes ou depois do fim da Abertura) diz de qual parte são.
 */
export type BlocoNaAbertura = PecaDaAbertura | QuebraDePagina | FimDaAbertura;

/** Um bloco da lista do trabalho: da Abertura ou do texto (documento/lista.ts separa as duas partes). */
export type BlocoDoTrabalho = BlocoNaAbertura | Bloco;

/**
 * A Abertura como as telas de hoje a mostram e mudam (a "visão" da R3g-1): as
 * peças na ordem da lista, sem as quebras (cada peça diz, no "só este", se
 * começa numa página nova), com as linhas das páginas em faixas, mais os textos
 * guardados e a versão sem identificação. Até a versão 48, era assim que a
 * Abertura ficava no arquivo; desde a 49, ela mora na lista do trabalho, e
 * forma/abertura-na-lista.ts passa de uma forma para a outra. Ligar é ter o
 * bloco na lista; "Tirar da abertura" leva o texto escrito para os guardados,
 * e "Adicionar à abertura" o traz de volta (decisão do Francisco, 24/11/2026).
 * Se o modelo não tem um elemento (a APA não tem capa), o bloco fica no
 * trabalho mas não sai no PDF.
 */
export interface Abertura {
  /** Na ordem da lista do trabalho (num trabalho feito pelas telas de hoje, a de ORDEM_DA_ABERTURA). */
  blocos: BlocoDaAbertura[];
  /** O que foi tirado da abertura com texto: no máximo um de cada tipo, e um resumo por idioma. */
  guardados: TextoGuardavel[];
  /** Versão sem identificação, para avaliação cega: os nomes ficam guardados, mas não saem no PDF. */
  semIdentificacao: boolean;
}

/** O trabalho inteiro: os dados, a lista dos blocos (a Abertura e o texto), as referências e as imagens. */
export interface Documento {
  /** Ao abrir, um documento de uma versão de antes passa a ser da de hoje (arquivos/formato.ts). */
  versao: typeof VERSAO_DO_FORMATO;
  dados: DadosDoTrabalho;
  /**
   * A lista do trabalho (R3g-1, versão 49): a Abertura (as peças, as quebras
   * entre elas e o fim dela) e depois o texto. Quem lê só
   * uma das partes usa documento/lista.ts (aberturaDe, textoDe).
   */
  blocos: BlocoDoTrabalho[];
  /** Os textos tirados da Abertura (versão 7; no Documento desde a 49): no máximo um de cada tipo, e um resumo por idioma. */
  guardados?: TextoGuardavel[];
  /** A versão sem identificação, para avaliação cega (versão 7; no Documento desde a 49): os nomes não saem no PDF. */
  semIdentificacao?: true;
  /** As referências cadastradas, na ordem do cadastro. A lista final sai na ordem da norma. */
  referencias: Referencia[];
  /** As imagens das figuras. */
  imagens: Imagem[];
  /** Etapa 3m-1 (versão 18): a Abertura estava aberta no editor. Ausente: recolhida, como ela começa. */
  aberturaAberta?: true;
  /**
   * As obras que entram na lista sem citação (5d, versão 27), pelo código da
   * obra: "nas referências" ou "consultada". A marca é do trabalho, e não da obra.
   */
  obrasSemCitacao?: Record<string, ObraSemCitacao>;
  /**
   * As obras citadas no texto que ficam fora da lista (5f-1a, versão 30;
   * pendência da 5e-4), pelo código: a autocitação na revisão cega, a
   * comunicação pessoal cadastrada. A citação continua no texto, sem a letra
   * do ano (2020a) das obras da lista. A marca é do trabalho, e não da obra.
   */
  foraDaLista?: string[];
  /**
   * As obras deste trabalho estão travadas (R3g-2, versão 50), desde esta data
   * (ISO 8601): todas, as de agora e as que entrarem depois, até destravar.
   * Como a trava de uma obra, só vale para as obras: o texto continua
   * editável, e o modelo continua com a marca dele.
   */
  obrasTravadasEm?: string;
  /** Os atalhos que a pessoa criou para as fórmulas deste trabalho (R27e-1, versão 65), na ordem da lista: `\R`, `\norma{x}`. */
  atalhos?: Atalho[];
}

export const ORDEM_DAS_MARCAS: readonly Marca[] = ["negrito", "italico", "sublinhado", "sobrescrito", "subscrito", "codigo"];

/**
 * Junta o texto de vários trechos, sem as marcas, sem as citações, sem as notas e sem as referências cruzadas. A fórmula entra
 * em texto legível ("E = mc²"): é o que a Estrutura, a lista do "#" e os outros lugares que só aceitam texto mostram.
 */
export function textoSimples(trechos: readonly Trecho[]): string {
  return trechos.map((t) => (ehTexto(t) ? t.texto : ehFormula(t) ? formulaEmTexto(t) : "")).join("");
}

export function dadosVazios(): DadosDoTrabalho {
  return { tipo: "disciplina", idioma: "pt-BR", titulo: "", autores: [] };
}

/** Nenhum bloco: o PDF começa direto no texto, como nas fases 1 e 2. */
export function aberturaVazia(): Abertura {
  return { blocos: [], guardados: [], semIdentificacao: false };
}

export function documentoVazio(): Documento {
  return {
    versao: VERSAO_DO_FORMATO,
    dados: dadosVazios(),
    blocos: [{ ...FIM_DA_ABERTURA }, { tipo: "paragrafo", trechos: [] }],
    referencias: [],
    imagens: [],
  };
}

// ---------------------------------------------------------------------------
// Percorrer o texto

/**
 * Cada texto do trabalho (parágrafo, título, item, célula, título e fonte de
 * figura...) na ordem de leitura, que é a ordem do PDF e do editor. Quem
 * precisa olhar todo o texto (as citações, por exemplo) usa esta função, para
 * nenhum bloco novo ficar de fora. Na tabela: o título, as células, a fonte e
 * a nota (na figura com partes, as legendas delas no lugar das células); o conversor para o Typst monta as citações nessa mesma ordem
 * (identificacao e tabelaParaTypst, em conversor/typst.ts).
 */
export function textosDosBlocos(blocos: Bloco[]): Trecho[][] {
  const saida: Trecho[][] = [];
  const dosItens = (itens: ItemDeLista[]) =>
    itens.forEach((i) => {
      saida.push(i.trechos);
      i.maisParagrafos?.forEach((p) => saida.push(p));
      if (i.subitens) dosItens(i.subitens);
    });
  const daIdentificacao = (b: Identificacao, meio?: () => void) => {
    saida.push(b.titulo);
    meio?.();
    saida.push(b.fonte);
    if (b.nota) saida.push(b.nota);
  };
  for (const b of blocos) {
    switch (b.tipo) {
      case "paragrafo":
      case "titulo":
      // O nome do enunciado (R27c), que vem antes do texto dele.
      case "enunciado":
        saida.push(b.trechos);
        break;
      case "citacaoLonga":
        b.paragrafos.forEach((p) => saida.push(p));
        break;
      case "lista":
        dosItens(b.itens);
        break;
      case "figura":
        // As legendas das partes (R26b), entre o título e a fonte, como as células da tabela.
        daIdentificacao(b, () => b.partes?.forEach((p) => p.legenda && saida.push(p.legenda)));
        break;
      case "tabela":
        daIdentificacao(b, () => b.linhas.forEach((linha) => linha.forEach((celula) => saida.push(celula))));
        break;
      case "apendice":
      case "anexo":
        saida.push(b.trechos);
        break;
      case "glossario":
        termosEmOrdem(b).forEach((t) => {
          saida.push(t.termo);
          saida.push(t.definicao);
        });
        break;
      case "epigrafe":
        // 3n-1b: a epígrafe no começo de um capítulo (só texto, sem citação).
        b.paragrafos.forEach((p) => saida.push(p));
        break;
      case "codigo":
        // O código não é texto do trabalho: não tem citação, não se conta e não se corrige. Quem o quer o lê do bloco.
        daIdentificacao(b);
        break;
      case "algoritmo":
        // As linhas são texto do trabalho (R27d-2), com citações, como as células da tabela.
        daIdentificacao(b, () => b.linhas.forEach((l) => saida.push(l.trechos)));
        break;
      // A equação não tem texto: quem precisa da fórmula (o Localizar, a Contagem) a lê do bloco.
      case "equacao":
      case "quebra":
      case "paginaEmBranco":
      case "espaco":
      case "referencias":
      case "indice":
        break;
    }
  }
  return saida;
}

/**
 * Os textos onde uma nota de rodapé não cabe (14d): os títulos (também o do
 * apêndice e do anexo) e o título, a legenda das partes, a fonte e a nota das ilustrações, que saem
 * também no sumário e nas listas de ilustrações. No sistema de notas, a
 * citação deles sai na forma da nota, no lugar, sem abrir uma nota (o
 * conversor faz o mesmo, em conversor/typst.ts). Os mesmos objetos de textosDosBlocos.
 */
export function textosSemNota(blocos: Bloco[]): Set<Trecho[]> {
  const saida = new Set<Trecho[]>();
  for (const b of blocos) {
    if (b.tipo === "titulo" || b.tipo === "apendice" || b.tipo === "anexo") saida.add(b.trechos);
    if (ehIlustracao(b)) {
      saida.add(b.titulo);
      saida.add(b.fonte);
      if (b.nota) saida.add(b.nota);
    }
    if (b.tipo === "figura") b.partes?.forEach((p) => p.legenda && saida.add(p.legenda));
  }
  return saida;
}

/**
 * Os termos do glossário em ordem alfabética, como saem no PDF (NBR 14724).
 * Termos sem nada escrito ficam de fora. O desempate é a ordem em que a pessoa escreveu.
 */
export function termosEmOrdem(g: Glossario): TermoDoGlossario[] {
  const texto = (ts: TrechoDeTexto[]) => ts.map((t) => t.texto).join("").trim();
  return g.termos
    .filter((t) => texto(t.termo) || textoSimples(t.definicao).trim())
    .map((t, i) => ({ t, i, chave: texto(t.termo) }))
    .sort((a, b) => a.chave.localeCompare(b.chave, "pt-BR", { sensitivity: "base", numeric: true }) || a.i - b.i)
    .map((x) => x.t);
}

/**
 * Os pares da lista de siglas ou de símbolos como saem no PDF: sem os vazios
 * e, quando o modelo pede, em ordem alfabética da sigla (com o mesmo
 * desempate do glossário: a ordem em que a pessoa escreveu).
 */
export function paresEmOrdem(lista: ListaDeSiglas, alfabetica: boolean): ParDaLista[] {
  const texto = (ts: TrechoDeTexto[]) => ts.map((t) => t.texto).join("").trim();
  const pares = lista.itens.filter((p) => texto(p.termo) || texto(p.significado));
  if (!alfabetica) return pares;
  return pares
    .map((p, i) => ({ p, i, chave: texto(p.termo) }))
    .sort((a, b) => a.chave.localeCompare(b.chave, "pt-BR", { sensitivity: "base", numeric: true }) || a.i - b.i)
    .map((x) => x.p);
}

/**
 * As imagens que alguma figura usa, as logos das páginas e a ficha catalográfica,
 * da lista do trabalho e, quando a tela passa a Abertura dela (a visão), das
 * peças dessa Abertura.
 */
export function imagensUsadas(blocos: BlocoDoTrabalho[], abertura?: Abertura): Set<string> {
  const usadas = new Set<string>();
  const daPeca = (b: BlocoDoTrabalho | BlocoDaAbertura) => {
    if (b.tipo === "figura") imagensDaFigura(b).forEach((id) => usadas.add(id));
    if (b.tipo === "fichaCatalografica" && b.imagem) usadas.add(b.imagem);
    if ((FOLHAS_EM_FAIXAS as readonly string[]).includes(b.tipo)) {
      const p = b as PaginaDaAbertura & FolhaMontada;
      const pecas = p.linhas ?? (p.faixas ? FAIXAS.flatMap((f) => p.faixas![f]) : []);
      for (const x of pecas) if (x.tipo === "logo") usadas.add(x.imagem);
    }
    // 3n-1b: a capa, a folha de rosto e a página em branco da Abertura em PDF.
    if ((b.tipo === "capa" || b.tipo === "folhaDeRosto" || b.tipo === "paginaEmBranco") && "pdf" in b && b.pdf) usadas.add(b.pdf);
  };
  blocos.forEach(daPeca);
  abertura?.blocos.forEach(daPeca);
  return usadas;
}

/**
 * As imagens do trabalho com a logo do modelo, quando uma folha arrumada à mão a
 * mostra e ela ainda não está guardada (escolha do Francisco, 4b-6c): se o modelo
 * trocar ou tirar a logo depois, a folha continua como a pessoa deixou.
 */
export function comALogoDoModelo(imagens: Imagem[], usadas: Set<string>, logo: Imagem | undefined): Imagem[] {
  return logo && usadas.has(logo.id) && !imagens.some((i) => i.id === logo.id) ? [...imagens, logo] : imagens;
}

// ---------------------------------------------------------------------------
// A abertura em blocos

const posicaoNaOrdem = (tipo: TipoDaAbertura) => (ORDEM_DA_ABERTURA as readonly string[]).indexOf(tipo);

export const ehFolhaMontada = (b: BlocoDaAbertura): b is FolhaMontada => (FOLHAS_MONTADAS as readonly string[]).includes(b.tipo);

/** O bloco solto da Abertura (3n-1b): fora da ordem da norma, preso ao bloco de antes. */
export const ehBlocoSolto = (b: BlocoDaAbertura): b is PaginaEmBrancoDaAbertura => b.tipo === "paginaEmBranco";

/**
 * Os blocos na ordem da norma; os resumos ficam na ordem em que estavam. Um bloco
 * solto (a página em branco, 3n-1b) anda junto do bloco de antes; no começo,
 * fica no começo.
 */
export function ordenarAbertura<T extends BlocoDaAbertura>(blocos: T[]): T[] {
  const grupos: { posicao: number; i: number; blocos: T[] }[] = [];
  blocos.forEach((b, i) => {
    if (ehBlocoSolto(b) && grupos.length) grupos[grupos.length - 1].blocos.push(b);
    else grupos.push({ posicao: ehBlocoSolto(b) ? -1 : posicaoNaOrdem(b.tipo), i, blocos: [b] });
  });
  return grupos.sort((x, y) => x.posicao - y.posicao || x.i - y.i).flatMap((g) => g.blocos);
}

/**
 * Onde uma peça nova entra entre as peças da Abertura, no lugar da norma: o
 * índice da peça antes da qual ela fica (o tamanho da lista, no fim). O bloco
 * solto (a página em branco, 3n-1b) entra logo depois da capa (o lugar de que
 * mais se precisa: entre a capa e a folha de rosto) ou, sem capa, no começo. Os
 * outros, antes da primeira peça que a ordem da norma põe depois deles.
 * 3n-4c: uma lista de ilustrações entra na ordem do modelo (`ordemDasListas`:
 * as espécies, com "" para a de todas juntas), antes da primeira lista que o
 * modelo põe depois dela; uma espécie que o modelo não tem fica depois das
 * conhecidas. Serve às telas de hoje (adicionarAAbertura) e à lista do
 * trabalho (documento/lista.ts, R3g-1).
 */
export function ondeEntraNaOrdem(pecas: readonly { tipo: string; especie?: string }[], nova: { tipo: string; especie?: string }, ordemDasListas?: readonly string[]): number {
  const posicao = (tipo: string) => (ORDEM_DA_ABERTURA as readonly string[]).indexOf(tipo);
  const lugarDaLista = (b: { tipo: string; especie?: string }) => {
    const i = (ordemDasListas ?? []).findIndex((o) => semAcentoNaEspecie(o) === semAcentoNaEspecie(b.tipo === "listaDeIlustracoes" ? b.especie : undefined));
    return i === -1 ? (ordemDasListas ?? []).length : i;
  };
  const antesDeOutraLista =
    nova.tipo === "listaDeIlustracoes" && ordemDasListas ? pecas.findIndex((b) => b.tipo === "listaDeIlustracoes" && lugarDaLista(b) > lugarDaLista(nova)) : -1;
  const lugar =
    nova.tipo === "paginaEmBranco"
      ? pecas.findIndex((b) => b.tipo === "capa") + 1
      : antesDeOutraLista >= 0
        ? antesDeOutraLista
        : pecas.findIndex((b) => posicao(b.tipo) > posicao(nova.tipo));
  return lugar === -1 ? pecas.length : lugar;
}

/** A espécie de uma lista, para comparar sem acento e sem maiúsculas (sem espécie: ""). */
const semAcentoNaEspecie = (e?: string) => (e ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Se o bloco tem algo escrito pela pessoa (o que não pode se perder). */
export function temTextoNaAbertura(b: BlocoDaAbertura): boolean {
  const algum = (ts: TrechoDoResumo[]) => ts.some((t) => ("texto" in t ? t.texto : t.formula).trim());
  switch (b.tipo) {
    case "dedicatoria":
    case "agradecimentos":
      return b.paragrafos.some(algum);
    case "epigrafe":
      return b.paragrafos.some(algum) || !!b.autoria.trim();
    case "resumo":
      return b.paragrafos.some(algum) || b.palavrasChave.some((p) => p.trim()) || !!b.titulo?.trim() || !!b.rotulo?.trim() || !!b.rotuloDasPalavrasChave?.trim();
    case "errata":
      return algum(b.referencia) || b.linhas.some((l) => !!l.folha.trim() || !!l.linha.trim() || algum(l.ondeSeLe) || algum(l.leiaSe));
    case "listaDeSiglas":
    case "listaDeSimbolos":
      return b.itens.some((p) => algum(p.termo) || algum(p.significado));
    default:
      return false;
  }
}

/**
 * Mesmo lugar nos guardados: o mesmo tipo e, no resumo, o mesmo idioma (num
 * idioma que o Apud não conhece, também o mesmo rótulo).
 */
function mesmoLugar(a: BlocoDaAbertura, b: BlocoDaAbertura): boolean {
  if (a.tipo !== b.tipo) return false;
  if (a.tipo !== "resumo") return true;
  const r = b as Resumo;
  return r.idioma === a.idioma && (a.idioma !== IDIOMA_OUTRO || (r.rotulo ?? "").trim() === (a.rotulo ?? "").trim());
}

/** O rótulo do resumo e o das palavras-chave, escritos pela pessoa (o resumo em "Outro idioma…"). */
export interface RotulosDoResumo {
  rotulo: string;
  rotuloDasPalavrasChave?: string;
}

/** O bloco vazio de cada tipo, como entra com "Adicionar à abertura". */
export function blocoVazioDaAbertura(tipo: TipoDaAbertura, idioma = "pt-BR", rotulos?: RotulosDoResumo): BlocoDaAbertura {
  switch (tipo) {
    case "dedicatoria":
    case "agradecimentos":
      return { tipo, paragrafos: [] };
    case "epigrafe":
      return { tipo, paragrafos: [], autoria: "" };
    case "resumo":
      return {
        tipo,
        idioma,
        ...(rotulos?.rotulo.trim() ? { rotulo: rotulos.rotulo.trim() } : {}),
        ...(rotulos?.rotuloDasPalavrasChave?.trim() ? { rotuloDasPalavrasChave: rotulos.rotuloDasPalavrasChave.trim() } : {}),
        paragrafos: [],
        palavrasChave: [],
      };
    case "errata":
      return { tipo, referencia: [], linhas: [] };
    case "listaDeSiglas":
    case "listaDeSimbolos":
      return { tipo, itens: [] };
    default:
      return { tipo };
  }
}

/**
 * Tira um bloco da abertura. Se ele tem texto, o texto vai para os guardados
 * (no lugar de um guardado do mesmo tipo e idioma, se houver).
 */
export function tirarDaAbertura(abertura: Abertura, indice: number): Abertura {
  const bloco = abertura.blocos[indice];
  if (!bloco) return abertura;
  const blocos = abertura.blocos.filter((_, i) => i !== indice);
  const guardados = temTextoNaAbertura(bloco)
    ? [...abertura.guardados.filter((g) => !mesmoLugar(g, bloco)), structuredClone(bloco) as TextoGuardavel]
    : abertura.guardados;
  return { ...abertura, blocos, guardados };
}

/**
 * Põe um bloco na abertura, no lugar da norma. Se há um guardado desse tipo
 * (e idioma, no resumo), ele volta com o texto e sai dos guardados. Um tipo que
 * só pode haver um (capa, dedicatória...) e já está na abertura não entra de novo.
 * O resumo em "Outro idioma…" (IDIOMA_OUTRO) leva os rótulos escritos pela pessoa.
 */
export function adicionarAAbertura(abertura: Abertura, tipo: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo, daEspecie?: string, ordemDasListas?: readonly string[]): Abertura {
  const especie = especieDaLista(daEspecie);
  // Um de cada, menos o resumo (um por idioma), o bloco solto (a página em branco pode ser posta quantas vezes se
  // quiser, 3n-4b) e a lista de ilustrações (uma para cada espécie e uma com todas juntas, 3n-2a).
  const mesmaLista = (b: BlocoDaAbertura) => b.tipo === "listaDeIlustracoes" && semAcentoNaEspecie(b.especie) === semAcentoNaEspecie(especie);
  if (tipo === "listaDeIlustracoes" ? abertura.blocos.some(mesmaLista) : tipo !== "resumo" && !(TIPOS_SOLTOS_DA_ABERTURA as readonly string[]).includes(tipo) && abertura.blocos.some((b) => b.tipo === tipo)) return abertura;
  const vazio: BlocoDaAbertura = tipo === "listaDeIlustracoes" && especie ? { tipo, especie } : blocoVazioDaAbertura(tipo, idioma, rotulos);
  const guardado = abertura.guardados.find((g) => mesmoLugar(g, vazio));
  const bloco = guardado ? structuredClone(guardado) : vazio;
  const depois = ondeEntraNaOrdem(abertura.blocos, bloco, ordemDasListas);
  const blocos = [...abertura.blocos];
  blocos.splice(depois, 0, bloco);
  return { ...abertura, blocos, guardados: guardado ? abertura.guardados.filter((g) => g !== guardado) : abertura.guardados };
}
