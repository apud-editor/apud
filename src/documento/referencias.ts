// As referências e as citações no modelo do Apud.
//
// Como o resto do modelo, este formato é do Apud: não é o do CSL (o do
// Zotero), nem o do editor. Quem converte para o CSL-JSON, que o citeproc-js lê
// para montar a lista, é src/citacoes/csl-json.ts (e preparar.ts, com as regras
// do modelo). Assim, se um dia o motor da lista mudar, os trabalhos continuam valendo.
//
// Uma referência guarda os dados da obra, nunca a forma: "SILVA, João Pedro."
// ou "Silva, J. P." quem decide é o perfil da norma.

import type { TrechoDaReferencia, TrechoDoTitulo } from "./modelo";

// ---------------------------------------------------------------------------
// Referências

/**
 * Os tipos de referência. Os 10 primeiros são da versão 1; desde a 5f-1b
 * (versão 31; ideia 8 da decisão 37, o grupo A escolhido pelo Francisco em
 * 05/12/2026), mais 6: a jurisprudência, a norma técnica, a patente, o verbete
 * de dicionário ou enciclopédia, o documento de arquivo (o manuscrito, o
 * trabalho não publicado) e a referência genérica. Desde a 5f-1b-2 (versão
 * 32), os outros 8 do grupo A: o filme e o vídeo, o documento sonoro (a
 * música, o podcast), a entrevista e a correspondência (a carta, o e-mail), o
 * programa e o conjunto de dados, a pré-impressão, a imagem e a obra de arte,
 * o mapa e a apresentação de slides.
 */
export const TIPOS_DE_REFERENCIA = [
  "livro",
  "capitulo",
  "artigo",
  "site",
  "lei",
  "tese",
  "relatorio",
  "evento",
  "noticia",
  "rede-social",
  "jurisprudencia",
  "norma-tecnica",
  "patente",
  "verbete",
  "documento-de-arquivo",
  "generica",
  "filme-e-video",
  "documento-sonoro",
  "entrevista-e-correspondencia",
  "software-e-dados",
  "pre-impressao",
  "imagem",
  "mapa",
  "apresentacao",
] as const;

export type TipoDeReferencia = (typeof TIPOS_DE_REFERENCIA)[number];

/**
 * Os casos de um tipo (5f-1b, escolha do Francisco: um tipo por item do grupo
 * A, com a escolha dentro): o caso decide o tipo no CSL-JSON e, quando a norma
 * os distingue, a forma. Sem o campo, vale o primeiro.
 */
export const SUBTIPOS: Partial<Record<TipoDeReferencia, readonly string[]>> = {
  verbete: ["dicionário", "enciclopédia"],
  // Desde a 5f-1b-2.
  "filme-e-video": ["filme", "vídeo"],
  "documento-sonoro": ["música", "podcast"],
  "entrevista-e-correspondencia": ["entrevista", "carta", "e-mail"],
  "software-e-dados": ["programa", "conjunto de dados"],
};

/** Uma pessoa: "Oliveira" e "Lucas Freitas de" (a partícula fica no fim dos prenomes). */
export interface Pessoa {
  sobrenome: string;
  prenomes?: string;
  /**
   * O nome pelo qual a pessoa é conhecida, para a citação com o nome completo
   * (etapa 5c, versão 25): "Francisco Castro" para "Francisco Diniz Só de
   * Castro". A lista de referências continua com o nome inteiro, como a norma
   * pede. O CSL-JSON não tem esse campo (a 5f decide como ele vai e volta).
   */
  nomeConhecido?: string;
}

/**
 * Uma instituição como autora, escrita como deve sair: por extenso
 * ("Associação Brasileira de Ensino de Psicologia"), pela sigla ("IBGE") ou
 * pela jurisdição, no caso de órgão de governo ("Brasil").
 */
export interface Instituicao {
  instituicao: string;
  /**
   * A instituição em partes (decisão 23, etapa 5c, versão 25). Sem elas, o
   * nome vale como está escrito, como até a versão 24. Com elas, o modelo
   * decide o que sai e onde (citacoes/instituicao.ts):
   *   - a jurisdição de um órgão de governo ("Brasil"): a ABNT a põe antes do
   *     órgão (BRASIL. Ministério da Saúde); a APA não a põe;
   *   - a sigla ("IBGE"): pode ir na chamada, no lugar do nome por extenso.
   * O `instituicao` continua sendo o nome inteiro, escrito como sai (o órgão e
   * as subordinações, com ponto entre elas), para quem não lê as partes (o
   * CSL-JSON, um Apud de antes).
   */
  jurisdicao?: string;
  sigla?: string;
}

export type Autor = Pessoa | Instituicao;

export const ehInstituicao = (a: Autor): a is Instituicao => "instituicao" in a;

/**
 * Os níveis de uma instituição com subordinação, escrita com ponto entre eles,
 * a entidade principal (ou a jurisdição) primeiro: "Brasil. Ministério da
 * Saúde" vira ["Brasil", "Ministério da Saúde"]. Sem subordinação, um nível só.
 * Na ABNT, a chamada usa só o primeiro: (Brasil, 2014).
 */
export function niveisDaInstituicao(nome: string): string[] {
  const niveis = nome
    .split(/\.\s+(?=\p{Lu})/u)
    .map((n) => n.trim())
    .filter(Boolean);
  return niveis.length ? niveis : [nome.trim()];
}

/** Uma data. Só o ano é obrigatório. */
export interface Data {
  ano: number;
  /** 1 a 12 */
  mes?: number;
  dia?: number;
}

/**
 * Onde a obra foi publicada, quando ela é parte de outra: o livro de um
 * capítulo, a revista de um artigo, os anais de um trabalho em evento, o
 * jornal de uma notícia, a rede social de uma postagem.
 */
export interface Publicacao {
  titulo: string;
  /** A forma do título (R27e-3), como a da obra. */
  formaDoTitulo?: TrechoDoTitulo[];
  subtitulo?: string;
  /** Organizadores do livro ou dos anais. */
  organizadores?: Autor[];
  /** Cidade da revista ou do jornal. */
  cidade?: string;
  volume?: string;
  numero?: string;
  /**
   * Os autores do livro de um capítulo, quando são autores e não
   * organizadores (5f-1a, versão 30; pendência da 5e-4): o prefácio ou o
   * capítulo de uma pessoa num livro de outro autor. Vão como
   * `container-author` no CSL-JSON e saem sem "(org.)": "In: HOLANDA, Sérgio
   * Buarque de. **Raízes do Brasil**". Com eles, os organizadores não saem.
   */
  autores?: Autor[];
  /**
   * O nome curto (abreviado) da revista, como a própria revista ou o Crossref
   * escrevem ("Psicol. Soc."; decisão 30, etapa 5c, versão 25). Vai como
   * `container-title-short` no CSL-JSON; o modelo decide se a lista o usa.
   */
  tituloAbreviado?: string;
}

/** O evento de um trabalho publicado em anais. */
export interface Evento {
  nome: string;
  /** Número da edição do evento: "20" (20.º seminário). */
  numero?: string;
  ano?: string;
  cidade?: string;
}

/**
 * Os papéis das outras pessoas da obra (5f-1a, versão 30; ideia 29 da decisão
 * 37): quem traduziu e quem ilustrou. Os autores e os organizadores continuam
 * onde estavam (`autores`, `autoresOrganizadores`, `publicacao.organizadores`).
 * Desde a 5f-1b (versão 31), os da patente (NBR 6023:2025, 7.9): o depositante,
 * o titular e o procurador, que saem na ordem direta, como escritos
 * ("Depositante: Universidade Estadual de Campinas"). Desde a 5f-1b-2, os
 * do filme (a direção, a produção, os intérpretes, o roteiro; NBR 6023:2025,
 * 7.13.1), do documento sonoro (o compositor, o intérprete, quem apresenta o
 * podcast; 7.13.3 a 7.13.5), da entrevista (quem entrevistou) e da
 * correspondência (o destinatário; 7.5), também na ordem direta.
 */
export const PAPEIS_DA_OBRA = [
  "tradutor",
  "ilustrador",
  "depositante",
  "titular",
  "procurador",
  "diretor",
  "produtor",
  "roteirista",
  "interprete",
  "compositor",
  "apresentador",
  "entrevistador",
  "destinatario",
] as const;

export type PapelNaObra = (typeof PAPEIS_DA_OBRA)[number];

/**
 * A obra original de uma tradução ou de uma reedição (5f-1a, versão 30; ideia
 * 29): o título, a data, a editora e a cidade da primeira publicação. A APA
 * escreve "(Freud, 1915/2010)" na citação e "(Trabalho original publicado em
 * 1915)" na lista; a ABNT não pede nada disso (o tradutor, sim).
 */
export interface ObraOriginal {
  titulo?: string;
  data?: Data;
  editora?: string;
  cidade?: string;
}

/**
 * Uma referência. Os campos que cada tipo usa:
 *
 * - livro: autores, titulo, subtitulo, edicao, cidade, editora, data
 * - capitulo: autores, titulo, publicacao (o livro, com organizadores),
 *   edicao, cidade, editora (do livro), data, paginas
 * - artigo: autores, titulo, subtitulo, publicacao (a revista: titulo, cidade,
 *   volume, numero), data (com o mês, se houver), paginas ou numeroEletronico, doi
 * - site: autores, titulo, editora (o site ou a instituição), cidade, data
 * - lei: autores (a jurisdição: Brasil), titulo, ementa, cidade, editora, data;
 *   publicada dentro de outra obra (desde a 5c): publicacao (o Diário Oficial,
 *   com a seção no subtítulo, a cidade, o volume como escrito, "ano 139", e o
 *   número) e paginas
 * - tese: autores, titulo, subtitulo, tipoDoTrabalho (Tese, Dissertação),
 *   grau (Doutorado em Psicologia), editora (a universidade), cidade, data, folhas
 * - relatorio: autores, titulo, serie (Nota Técnica), numeroNaSerie, cidade, editora, data
 * - evento: autores, titulo, evento, publicacao (os anais), cidade, editora, data, paginas
 * - noticia: autores (muitas vezes nenhum), titulo, publicacao (o jornal, com a cidade), data
 * - rede-social: autores, titulo (o texto da postagem), perfil (@perfil),
 *   tipoDaPostagem (Vídeo), publicacao (a rede: Instagram), cidade, data
 *
 * Desde a 5f-1b (versão 31):
 * - jurisprudencia: autores (o tribunal, uma instituição com a jurisdição:
 *   Brasil e "Supremo Tribunal Federal (2. Turma)"), titulo (o tipo e o
 *   número: "Recurso Extraordinário 313060/SP", "Súmula n° 333"), ementa,
 *   relator, dataDoJulgamento, cidade e editora (quem publica na internet),
 *   data (a da publicação); publicada dentro de outra obra: publicacao (a Lex,
 *   o Diário da Justiça, com a seção no subtítulo, a cidade, o volume e o
 *   número) e paginas (NBR 6023:2025, 7.11.3 e 7.11.4)
 * - norma-tecnica: autores (quem publica: Associação Brasileira de Normas
 *   Técnicas, com a sigla), numero ("ABNT NBR 6023"), titulo (o nome),
 *   subtitulo, edicao, cidade, editora, data, numeroDePaginas
 * - patente: autores (os inventores), titulo, papeis (depositante, titular,
 *   procurador), numero ("BR n. PI0600460-1A"), dataDoDeposito, data (a da
 *   concessão) (NBR 6023:2025, 7.9 e 7.10)
 * - verbete: autores (do verbete, se houver), titulo (a palavra), subtipo
 *   (dicionário ou enciclopédia), publicacao (o dicionário, com os
 *   organizadores ou os autores), edicao, cidade, editora, data, paginas (como
 *   a parte de uma monografia, NBR 6023:2025, 7.3 e 7.4)
 * - documento-de-arquivo: autores, titulo, subtitulo, cidade, editora (a
 *   instituição, se houver), data, descricao ("1 manuscrito, 45 f.",
 *   "Manuscrito não publicado"), arquivo (o acervo) e localNoArquivo ("Fundo
 *   Rui Barbosa, caixa 3"). A NBR 6023:2025 não tem modelo próprio: a forma
 *   segue a correspondência (7.5)
 * - generica: autores, titulo e data (para citar e ordenar) e textoPronto (a
 *   referência escrita pela pessoa, com o itálico e o negrito). É também a
 *   referência escrita à mão que não é de nenhuma obra (escolha do Francisco,
 *   05/12/2026)
 *
 * Desde a 5f-1b-2 (versão 32):
 * - filme-e-video: autores (se houver; o filme entra pelo título), titulo,
 *   subtipo (filme ou vídeo), papeis (diretor, produtor, interprete,
 *   roteirista), cidade, editora (a produtora ou a plataforma), data,
 *   descricao ("1 DVD (117 min)", "1 vídeo (3 min)"), canal (o vídeo na
 *   internet: "Publicado pelo canal X") (NBR 6023:2025, 7.13.1 e 7.13.2)
 * - documento-sonoro: autores (se houver), titulo, subtipo (música ou
 *   podcast), papeis (compositor, interprete, apresentador), publicacao (o
 *   disco da faixa, o podcast do episódio), cidade, editora (a gravadora, a
 *   produtora), data, descricao ("1 CD (37 min)", "1 CD, faixa 7",
 *   "Podcast") (7.13.3 a 7.13.5)
 * - entrevista-e-correspondencia: autores (quem foi entrevistado, quem
 *   escreveu), titulo ("[Carta enviada para suas irmãs]"), subtipo
 *   (entrevista, carta ou e-mail), papeis (entrevistador, destinatario),
 *   publicacao (a revista ou o jornal da entrevista, com a cidade, o volume e o
 *   número), paginas, cidade, editora, data, descricao ("1 carta"),
 *   arquivo e localNoArquivo (7.5 e 7.6)
 * - software-e-dados: autores, titulo, subtitulo, subtipo (programa ou
 *   conjunto de dados), versao, cidade, editora, data, descricao ("1 arquivo
 *   CSV"), doi (7.20, documento de acesso exclusivo em meio eletrônico)
 * - pre-impressao: autores, titulo, subtitulo, editora (o repositório:
 *   PsyArXiv, SciELO Preprints), data, doi. A NBR 6023:2025 não tem modelo
 *   próprio: a forma segue o artigo em meio eletrônico, com "Preprint"
 * - imagem: autores, titulo ("[Sem título]"), cidade, editora, data,
 *   descricao ("1 fotografia, color.", "1 original de arte, óleo sobre tela,
 *   40 x 50 cm"), arquivo (o acervo: "Coleção particular") (7.15 e 7.16)
 * - mapa: autores, titulo, subtitulo, cidade, editora, data, descricao ("1
 *   mapa, color., 79 x 95 cm"), escala ("1:600.000") (7.17 e 7.18)
 * - apresentacao: autores, titulo, subtitulo, cidade, editora (a instituição,
 *   o evento ou o site), data, descricao ("28 slides"). A NBR 6023:2025 não
 *   tem modelo próprio: a forma segue o documento eletrônico (7.20)
 *
 * Todos aceitam url e acesso (data em que a página foi vista), doi e notas.
 * Sem autores, a obra entra pelo título, como a norma manda.
 * Livro organizado: autoresOrganizadores diz que os nomes em autores são os
 * organizadores, e a lista escreve (org.) ou (Org.) depois deles.
 *
 * Desde a 5f-1a (versão 30), qualquer tipo aceita também os campos de
 * descrição (ideias 29, 30 e 34): as outras pessoas (papeis), a obra original,
 * o ISBN, o ISSN, o idioma, o resumo, o volume e o número de volumes, o número
 * de páginas, a série com o número (até a 5f, só do relatório), a chave
 * legível e o que veio de fora sem lugar (semForma). Os que a norma não pede
 * na lista (ISBN, ISSN, idioma, resumo, chave) não mudam o PDF: servem para
 * levar e trazer a obra (CSL-JSON, BibTeX, RIS).
 */
export interface Referencia {
  /** Código interno, que as citações usam. A pessoa nunca vê. */
  id: string;
  tipo: TipoDeReferencia;
  autores: Autor[];
  titulo: string;
  subtitulo?: string;
  /**
   * A forma do título e a do subtítulo (R27e-3, versão 67): só quando têm fórmula, sobrescrito ou subscrito. O texto acima
   * continua valendo para a ordem, a busca e tudo o que só lê texto. O itálico ainda não se oferece aqui.
   */
  formaDoTitulo?: TrechoDoTitulo[];
  formaDoSubtitulo?: TrechoDoTitulo[];
  data?: Data;
  /**
   * Data que não se sabe ao certo, já escrita como a ABNT pede: "[2019?]",
   * "[201-]", "[201-?]". Na APA, a obra sai sem data (s.d.).
   */
  dataIncerta?: string;
  edicao?: string;
  cidade?: string;
  editora?: string;
  /** Páginas da parte citada dentro da obra maior: "9-30". */
  paginas?: string;
  /** Artigo sem página: o número eletrônico ("e2024017"). */
  numeroEletronico?: string;
  /** Tese ou dissertação: total de folhas. */
  folhas?: string;
  /** Tese: "Tese", "Dissertação", "Trabalho de Conclusão de Curso". */
  tipoDoTrabalho?: string;
  /** Tese: "Doutorado em Serviço Social". */
  grau?: string;
  /**
   * Tese publicada num repositório: o nome dele ("Repositório Institucional da
   * UFRN"; 5c, versão 25). A APA o escreve antes do endereço (APA 7, 10.6); a
   * ABNT não o pede (o endereço basta).
   */
  repositorio?: string;
  /**
   * A série e o número nela: no relatório, "Nota Técnica" e "103"; desde a
   * 5f-1a, também a coleção do livro ("Primeiros Passos", "52").
   */
  serie?: string;
  numeroNaSerie?: string;
  /** Lei: a ementa. */
  ementa?: string;
  /** Rede social: o perfil ("@jupavan") e o tipo da postagem ("Vídeo"). */
  perfil?: string;
  tipoDaPostagem?: string;
  evento?: Evento;
  publicacao?: Publicacao;
  doi?: string;
  url?: string;
  /** Quando a página foi acessada (Acesso em: 15 maio 2025). */
  acesso?: Data;
  /**
   * Livro organizado: os nomes em "autores" são os organizadores. A lista
   * escreve SPINK, Mary Jane (org.) na ABNT e Spink, M. J. (Org.) na APA; a
   * citação continua (Spink, 2011).
   */
  autoresOrganizadores?: boolean;
  /**
   * Elementos complementares, escritos como devem sair: "Tradução de Beatriz
   * Alves Schumann. Originalmente publicado em 1845." A ABNT põe antes do
   * endereço (Disponível em); a APA, no fim.
   */
  notas?: string;
  /** As outras pessoas da obra, por papel (5f-1a): { tradutor: [...] }. */
  papeis?: Partial<Record<PapelNaObra, Autor[]>>;
  /** A obra original de uma tradução ou reedição (5f-1a). */
  original?: ObraOriginal;
  /** ISBN do livro e ISSN da revista, como escritos (5f-1a; não saem na lista). */
  isbn?: string;
  issn?: string;
  /** O idioma da obra, como o Zotero o guarda ("pt-BR", "en"; 5f-1a). */
  idioma?: string;
  /** O resumo da obra (5f-1a; não sai na lista). Na lei, vale a ementa. */
  resumo?: string;
  /** O volume do livro ("2") e o número de volumes da obra ("3"; 5f-1a). */
  volume?: string;
  numeroDeVolumes?: string;
  /** O número de páginas do livro ("290"; 5f-1a). Na tese, as folhas. */
  numeroDePaginas?: string;
  /**
   * A chave legível da obra (5f-1a, ideia 34): `silva2020`, do sobrenome e do
   * ano, que vai e volta no BibTeX e no CSL-JSON (citation-key). O código
   * interno (`id`) continua o mesmo, e as citações usam o código. A obra nova
   * da biblioteca ganha a chave ao ser gravada (biblioteca/biblioteca.ts); a
   * obra de antes não tem, e quem leva as obras para fora a calcula
   * (chavesLegiveis).
   */
  chave?: string;
  /**
   * O que veio de fora (CSL-JSON, BibTeX, RIS; 5f-2) e não tem lugar no Apud,
   * pelo nome do campo no CSL-JSON, guardado sem forma para voltar igual
   * quando a obra for levada para fora. Nunca chega aos estilos do Apud.
   */
  semForma?: Record<string, unknown>;
  // Os campos dos tipos novos (5f-1b, versão 31).
  /** O caso do tipo (SUBTIPOS): "dicionário" ou "enciclopédia" no verbete. */
  subtipo?: string;
  /** O número do documento: o da norma ("ABNT NBR 6023") e o da patente ("BR n. PI0600460-1A"). */
  numero?: string;
  /**
   * Jurisprudência: quem relatou, como escrito ("Min. Ellen Gracie"). A lista
   * escreve "Relator: Min. Ellen Gracie"; quando a pessoa já escreve a palavra
   * ("Relatora: Min. Ellen Gracie"), sai como escrito.
   */
  relator?: string;
  /** Jurisprudência: a data do julgamento ("julgado em 29 nov. 2005", NBR 6023:2025, 7.11.3). */
  dataDoJulgamento?: Data;
  /** Patente: a data do depósito ("Depósito: 27 jan. 2006"). A da concessão é a `data`. */
  dataDoDeposito?: Data;
  /** Documento de arquivo: o que ele é, como sai ("1 manuscrito, 45 f."; "Manuscrito não publicado"). */
  descricao?: string;
  /** Documento de arquivo: o arquivo ou o acervo ("Arquivo Nacional") e o lugar nele ("Fundo Rui Barbosa, caixa 3"). */
  arquivo?: string;
  localNoArquivo?: string;
  /**
   * Referência genérica: o texto da referência, escrito pela pessoa, com as
   * marcas (o itálico, o negrito). Sai na lista como escrito, em qualquer
   * estilo (citacoes/lista.ts); os autores, o título e a data servem à
   * citação e à ordem da lista.
   */
  textoPronto?: TrechoDaReferencia[];
  // Os campos dos tipos da 5f-1b-2 (versão 32).
  /** O programa e o conjunto de dados: a versão ("10.11.6"; a ABNT escreve "Versão 10.11.6."). */
  versao?: string;
  /** O mapa: a escala ("1:600.000"; a ABNT escreve "Escala 1:600.000."). */
  escala?: string;
  /** O vídeo na internet: o canal ("Publicado pelo canal X", NBR 6023:2025, 7.13.2; na APA, ele entra no lugar do autor). */
  canal?: string;
  /**
   * A ligação com a obra na biblioteca da pessoa (etapa 5e, versão 29; ideia 5
   * da decisão 37). O trabalho continua levando a cópia inteira da obra (abre
   * igual em outro computador); a ligação diz qual obra da biblioteca ela é
   * e qual revisão dela o trabalho já viu (src/biblioteca/biblioteca.ts).
   * Nunca chega ao motor das referências: não muda o PDF nem o Word.
   */
  biblioteca?: LigacaoComABiblioteca;
  /**
   * Os dados que a pessoa mandou ignorar (R11b, versão 54 do .apud e 7 da
   * biblioteca): o "Ignorar" do formulário e do ⋯ da obra. Cada chave é um
   * dado que a obra não tem e que não deve mais aparecer como "falta": a chave
   * do campo no formulário ("paginas", "publicacao.numero"), "autor", "ano",
   * um papel ("papel:tradutor") ou uma data ("data:dataDoJulgamento"). Em
   * ordem, sem repetir e só com o que continua vazio (preencher um dado tira a
   * marca); vazia, não se grava. É da obra: vale em todos os trabalhos e em
   * todas as normas. Nunca chega ao motor das referências nem aos arquivos de
   * obras exportados: não muda o PDF, o Word nem o Markdown.
   */
  ignorados?: string[];
}

/**
 * A ligação de uma obra do trabalho com a obra da biblioteca (5e; desde a
 * R3g-2, versão 50, "a biblioteca manda"):
 *   - codigo: o código da obra na biblioteca, que não se repete entre
 *     trabalhos (o `id` da obra é só do trabalho, e as citações apontam para ele);
 *   - revisao: a última revisão da obra da biblioteca que o trabalho já viu;
 *   - dados (R3g-2): a impressão digital dos dados que o trabalho e a
 *     biblioteca tinham em comum naquela revisão (`impressaoDosDados`, em
 *     src/biblioteca/biblioteca.ts). Com ela, ao abrir, o Apud sabe qual lado
 *     mudou: só a biblioteca (a cópia se atualiza), só a cópia (a mudança sobe
 *     para a biblioteca) ou os dois (a obra chega travada). Sem ela (um
 *     arquivo de antes da 50, ou ligado com a biblioteca fechada), vale a revisão;
 *   - travada (R3g-2): a obra fica com a cópia deste trabalho. A correção da
 *     biblioteca não chega, e o que se mudar nela fica só aqui;
 *   - soNesteTrabalho (R3g-2): a obra não tem mais obra na biblioteca (a
 *     pessoa a apagou de lá). Ela não volta sozinha para a biblioteca ao abrir;
 *     "Pôr na biblioteca" (etapa 6) a devolve.
 * Nada disso chega ao motor das referências: não muda o PDF nem o Word.
 */
export interface LigacaoComABiblioteca {
  codigo: string;
  revisao: number;
  dados?: string;
  travada?: true;
  soNesteTrabalho?: true;
}

/** Um código novo para uma referência, diferente dos que já existem. */
export function novoIdDeReferencia(existentes: Iterable<string>, sorteio: () => number = Math.random): string {
  const usados = new Set(existentes);
  for (;;) {
    const id = "r" + Math.floor(sorteio() * 36 ** 6).toString(36).padStart(6, "0");
    if (!usados.has(id)) return id;
  }
}

// ---------------------------------------------------------------------------
// Citações no texto

/**
 * Onde, dentro da obra, está o trecho citado. A página guarda só o número
 * ("15" ou "4-5"): o rótulo ("p.", e "pp." na APA) vem do perfil. Outros
 * localizadores guardam o rótulo: "cap. 3", "local. 7", "min 12".
 */
export type Localizador = { tipo: "pagina"; valor: string } | { tipo: "outro"; rotulo: string; valor: string };

/** Uma obra dentro de uma citação. */
export interface ObraCitada {
  /** O código da referência (Referencia.id). */
  referencia: string;
  localizador?: Localizador;
  /** Destaque seu no trecho citado (grifo nosso; na APA, ênfase adicionada). */
  grifo?: boolean;
  /** Tradução sua (tradução nossa). */
  traducao?: boolean;
  /**
   * O texto livre antes e depois da obra, escritos pela pessoa (etapa 5d,
   * versão 26; ideia 31 da decisão 37, do Zotero): "cf.", "ver também",
   * "e.g." antes; "grifos no original" depois. Ficam dentro dos parênteses:
   * (cf. Silva, 2019, p. 15, grifos no original). É o jeito seguro de mudar
   * uma citação sem perder a atualização automática. Num estilo importado,
   * vão ao processador como o "prefix" e o "suffix" do CSL.
   */
  antes?: string;
  depois?: string;
}

/**
 * Uma citação escrita à mão (etapa 5d, versão 26; decisão 6 da V2): o texto
 * da pessoa vale por cima do que o motor ou o processador montam, como "só
 * esta". A obra continua ligada (vai para a lista e entra nas contas das
 * outras citações). O texto à mão não acompanha a obra: quando o que o Apud
 * escreveria muda, o motor avisa. Voltar ao automático é tirar o campo.
 */
export interface CitacaoAMao {
  /** O texto da pessoa, em pedaços (só o itálico tem marca). */
  texto: TrechoAMao[];
  /**
   * O que o Apud escrevia quando a pessoa escreveu à mão, com o itálico entre
   * asteriscos (*assim*), para saber quando mudou e avisar.
   */
  automatica: string;
}

export interface TrechoAMao {
  texto: string;
  italico?: true;
}

/**
 * Como o autor entra na citação narrativa (etapa 5c, versão 25; pedido do
 * Francisco depois da 3l-2). Sem o campo, só o sobrenome: "Pavan (2025)".
 *   - "nome completo": o nome pelo qual a pessoa é conhecida ou, se ela não
 *     tem outro, o do cadastro por extenso: "Juliana Pavan (2025)". Acompanha
 *     o cadastro;
 *   - "nome do cadastro" (5g-2, versão 34): sempre o nome do cadastro por
 *     extenso, mesmo com o nome conhecido: "Juliana Martins Pavan (2025)";
 *   - "só o ano": a pessoa escreve o nome na frase, e a citação põe só
 *     "(2025)", como o "Suprimir autor" do Zotero.
 * As duas com o nome inteiro estão em citacoes/nome-completo.ts.
 */
export type FormaDoAutorNoTexto = "nome completo" | "nome do cadastro" | "só o ano";

export const FORMAS_DO_AUTOR_NO_TEXTO: readonly FormaDoAutorNoTexto[] = ["nome completo", "nome do cadastro", "só o ano"];

/**
 * Uma citação, guardada como uma peça dentro do texto.
 *
 * - parenteses: (Silva, 2019, p. 15), também com várias obras:
 *   (Ferreira, 2006; Silva, 2007)
 * - narrativa: o autor faz parte da frase: Silva (2019, p. 15); com "autor",
 *   o nome completo (João Silva (2019)) ou só o ano ((2019))
 * - apud: citação de citação. "original" é a obra que você não leu, escrita
 *   por você ("Freud, 1915"); só a obra lida vai para as referências:
 *   (Freud, 1915 apud Costa, 2021). Desde a 5d (versão 26), a obra original
 *   pode ser uma obra cadastrada (`referenciaOriginal`): a chamada dela sai na
 *   forma do modelo, e o modelo decide se ela entra na lista ("citação de
 *   citação, nas referências"). O texto `original` continua guardado: vale
 *   quando a obra cadastrada foi apagada;
 * - sem-referencia: fala de paciente ou participante, ou comunicação pessoal,
 *   que não entra na lista: (Usuária A)
 *
 * "direta" marca a citação direta (transcrição): a norma pede a página.
 * "aMao" (5d) é o texto escrito à mão, que vale por cima do montado.
 */
export type Citacao =
  | { tipo: "parenteses"; direta?: boolean; obras: ObraCitada[]; aMao?: CitacaoAMao }
  | { tipo: "narrativa"; direta?: boolean; obra: ObraCitada; autor?: FormaDoAutorNoTexto; aMao?: CitacaoAMao }
  | { tipo: "apud"; direta?: boolean; original: string; referenciaOriginal?: string; obra: ObraCitada; aMao?: CitacaoAMao }
  | { tipo: "sem-referencia"; texto: string };

/** A obra original cadastrada de uma citação de citação (5d), quando há. */
export const obraOriginalDaCitacao = (c: Citacao): string | undefined => (c.tipo === "apud" && c.referenciaOriginal) || undefined;

/** O texto escrito à mão de uma citação (5d), quando há. */
export const citacaoAMao = (c: Citacao): CitacaoAMao | undefined => (c.tipo === "sem-referencia" ? undefined : c.aMao);

/** As obras de uma citação (nenhuma, na citação sem referência). */
export function obrasDaCitacao(c: Citacao): ObraCitada[] {
  switch (c.tipo) {
    case "parenteses":
      return c.obras;
    case "narrativa":
    case "apud":
      return [c.obra];
    case "sem-referencia":
      return [];
  }
}
