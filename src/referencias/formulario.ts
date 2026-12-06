// O formulário "Adicionar à mão" da gaveta de referências, em funções puras.
//
// A tela guarda tudo o que a pessoa digita como texto (formulário). Aqui o
// formulário vira uma Referencia do modelo do Apud (documento/referencias.ts),
// conferida por conferirReferencia, a mesma conferência que o .apud usa ao
// abrir um arquivo. Assim a tela nunca monta uma referência que o arquivo
// recusaria.
//
// Nenhuma regra de norma fica aqui: a forma ("SILVA, João" ou "Silva, J.") é do
// perfil. O formulário só diz quais dados cada tipo de fonte usa.

import { conferirReferencia } from "../arquivos/formato";
import { textoDaReferenciaAMao, trechosDaReferencia } from "../citacoes/a-mao-na-tela";
import {
  ehInstituicao,
  novoIdDeReferencia,
  SUBTIPOS,
  type Autor,
  type Data,
  type PapelNaObra,
  type Referencia,
  type TipoDeReferencia,
} from "../documento/modelo";
import { chaveComLetra, chavesLegiveis } from "./chave";

// ---------------------------------------------------------------------------
// O que cada tipo de fonte pede

/**
 * Os tipos na ordem em que aparecem no formulário: os 10 de antes primeiro (os mais comuns primeiro, escolha do
 * Francisco, 20/11/2026) e depois os 14 da 5f-1b, na ordem dos grupos da escolha (`GRUPOS_DE_TIPOS`).
 * Desde a 5f-4a, todos os tipos aparecem na tela.
 */
export const TIPOS_NO_FORMULARIO: readonly TipoDeReferencia[] = [
  "artigo",
  "livro",
  "capitulo",
  "tese",
  "site",
  "evento",
  "relatorio",
  "lei",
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
];

/** Os tipos que ficam em botões, no alto da escolha (escolha do Francisco, 05/12/2026); os outros abrem em "Mais tipos…". */
export const TIPOS_EM_BOTOES: readonly TipoDeReferencia[] = ["livro", "capitulo", "artigo", "tese", "site", "lei"];

/** Os grupos do menu "Mais tipos…" (os 24 tipos, cada um uma vez). */
export const GRUPOS_DE_TIPOS: ReadonlyArray<{ nome: string; tipos: readonly TipoDeReferencia[] }> = [
  { nome: "Livros e textos", tipos: ["livro", "capitulo", "verbete", "tese", "relatorio"] },
  { nome: "Revistas e eventos", tipos: ["artigo", "evento", "pre-impressao", "noticia"] },
  { nome: "Leis e normas", tipos: ["lei", "jurisprudencia", "norma-tecnica", "patente"] },
  { nome: "Imagem, som e vídeo", tipos: ["filme-e-video", "documento-sonoro", "imagem", "mapa", "apresentacao"] },
  { nome: "Internet e programas", tipos: ["site", "rede-social", "software-e-dados"] },
  { nome: "Arquivo e outros", tipos: ["entrevista-e-correspondencia", "documento-de-arquivo", "generica"] },
];

export const NOME_DO_TIPO_NA_TELA: Record<TipoDeReferencia, string> = {
  artigo: "Artigo de revista",
  livro: "Livro",
  capitulo: "Capítulo de livro",
  tese: "Tese ou dissertação",
  site: "Site",
  evento: "Trabalho em evento",
  relatorio: "Relatório ou nota técnica",
  lei: "Lei",
  noticia: "Notícia",
  "rede-social": "Postagem em rede social",
  jurisprudencia: "Jurisprudência",
  "norma-tecnica": "Norma técnica",
  patente: "Patente",
  verbete: "Verbete de dicionário ou enciclopédia",
  "documento-de-arquivo": "Documento de arquivo ou manuscrito",
  generica: "Referência genérica",
  "filme-e-video": "Filme ou vídeo",
  "documento-sonoro": "Documento sonoro (música, podcast)",
  "entrevista-e-correspondencia": "Entrevista ou correspondência",
  "software-e-dados": "Programa ou conjunto de dados",
  "pre-impressao": "Pré-impressão (preprint)",
  imagem: "Imagem ou obra de arte",
  mapa: "Mapa",
  apresentacao: "Apresentação de slides",
};

/**
 * Os campos de texto do formulário. Os que têm ponto ("publicacao.titulo")
 * ficam dentro de "publicacao" ou "evento" na referência.
 */
export const CAMPOS_DE_TEXTO = [
  "titulo",
  "subtitulo",
  "edicao",
  "cidade",
  "editora",
  "paginas",
  "numeroEletronico",
  "folhas",
  "tipoDoTrabalho",
  "grau",
  "repositorio",
  "serie",
  "numeroNaSerie",
  "ementa",
  "perfil",
  "tipoDaPostagem",
  // Desde a 5f-1b, os dos tipos novos.
  "numero",
  "relator",
  "descricao",
  "arquivo",
  "localNoArquivo",
  "versao",
  "escala",
  "canal",
  // Desde a 5g-3, o nome pelo qual a lei, a jurisprudência ou a norma é conhecida (pelo "+").
  "nomeConhecido",
  // Desde a 5f-4a, os campos de descrição da obra (5f-1a), que a tela abre pelo "+".
  "isbn",
  "issn",
  "idioma",
  "resumo",
  "volume",
  "numeroDeVolumes",
  "numeroDePaginas",
  "chave",
  "notas",
  "url",
  "original.titulo",
  "original.editora",
  "original.cidade",
  "publicacao.titulo",
  "publicacao.subtitulo",
  "publicacao.cidade",
  "publicacao.volume",
  "publicacao.numero",
  "publicacao.tituloAbreviado",
  "evento.nome",
  "evento.numero",
  "evento.ano",
  "evento.cidade",
] as const;

export type ChaveDoCampo = (typeof CAMPOS_DE_TEXTO)[number];

export interface CampoDeTexto {
  chave: ChaveDoCampo;
  rotulo: string;
  /** Exemplo que aparece dentro do campo vazio. */
  exemplo?: string;
  /** Campo curto: dois por linha. */
  curto?: boolean;
  /**
   * Campo raro (5c-2, escolha do Francisco: o "+" junto do que ele completa):
   * fica fechado, com um "+ rótulo" logo depois do campo de antes, e abre ao
   * clicar. Um campo raro já preenchido aparece aberto. A 5e e a 5f usam o
   * mesmo jeito para os campos que trouxerem.
   */
  raro?: boolean;
  /** Uma explicação curta embaixo do campo (por enquanto, só nos raros). */
  dica?: string;
  /**
   * Os casos do tipo (`SUBTIPOS`) em que o campo aparece; sem a lista, vale em todos (5f-4a). O canal é
   * do vídeo; o arquivo, da carta e do e-mail.
   */
  subtipos?: readonly string[];
  /**
   * Um dado de descrição da obra (ISBN, idioma, resumo, chave…; 5f-4a): fica no "+ Mais dados" no fim
   * do formulário. Todo tipo os aceita; os que não são do tipo (`fora`) só aparecem quando já têm valor,
   * para a pessoa ver e poder apagar o que veio de fora.
   */
  emMais?: boolean;
  fora?: boolean;
  /** O dado não sai na lista de referências (ISBN, idioma, chave…): vai só quando a obra é levada para fora. Sem a nota "o modelo não mostra". */
  semNota?: boolean;
  /** Um texto de várias linhas (o resumo). */
  area?: boolean;
  /**
   * O campo faz parte de um grupo que abre por uma pergunta (5c-2): na lei,
   * "Publicada no Diário Oficial (ou dentro de outra obra)" abre o título da
   * publicação, a seção, a cidade, o volume, o número e as páginas.
   */
  grupo?: GrupoDoFormulario;
}

/** Os grupos que abrem por uma pergunta (o jeito do Mettzer: a pergunta abre só os campos do caso). */
export type GrupoDoFormulario = "lei-publicada" | "jurisprudencia-publicada";

export const PERGUNTA_DO_GRUPO: Record<GrupoDoFormulario, string> = {
  "lei-publicada": "Publicada no Diário Oficial (ou dentro de outra obra)",
  "jurisprudencia-publicada": "Publicada no Diário da Justiça (ou dentro de outra obra)",
};

export interface DescricaoDoTipo {
  /** O título do campo de autores, que muda conforme o tipo ("Jurisdição" na lei). */
  rotuloDosAutores: string;
  exemploDosAutores?: string;
  /** Quem organizou o livro ou os anais: capítulo e trabalho em evento. */
  rotuloDosOrganizadores?: string;
  /** Livro: a caixa que diz que os autores são os organizadores (a lista escreve "(org.)"). */
  rotuloDosAutoresOrganizadores?: string;
  /** Capítulo: o livro pode ser de autores (e não de organizadores): `publicacao.autores` (5f-4a). */
  rotuloDosAutoresDoLivro?: string;
  /** Referência genérica: o texto da referência, com *itálico* e **negrito** (5f-4a). */
  textoDaReferencia?: boolean;
  /** A legenda da data de publicação quando não é essa (a patente: "Data da concessão"). */
  legendaDaData?: string;
  /** As outras datas do tipo: a do julgamento e a do depósito (5f-4a). */
  datasExtras?: ReadonlyArray<{ campo: "dataDoJulgamento" | "dataDoDeposito"; legenda: string }>;
  campos: CampoDeTexto[];
}

const c = (chave: ChaveDoCampo, rotulo: string, exemplo?: string, curto = false): CampoDeTexto => ({ chave, rotulo, exemplo, curto });
/** Um campo raro, que abre pelo "+" (5c-2). */
const raro = (chave: ChaveDoCampo, rotulo: string, exemplo: string, dica: string): CampoDeTexto => ({ chave, rotulo, exemplo, raro: true, dica });
/** Um campo do grupo que abre por uma pergunta (5c-2). */
const doGrupo = (grupo: GrupoDoFormulario, chave: ChaveDoCampo, rotulo: string, exemplo?: string, curto = false): CampoDeTexto => ({ chave, rotulo, exemplo, curto, grupo });
/** Um campo que só vale em alguns casos do tipo (5f-4a). */
const nosCasos = (subtipos: readonly string[], campo: CampoDeTexto): CampoDeTexto => ({ ...campo, subtipos });

/** O nome pelo qual a obra é conhecida (5g-3): na lei, na jurisprudência e na norma técnica, pelo "+". */
// Sem a nota "Este modelo não mostra este dado": ele é da citação, e a lista não o mostra mesmo.
const nomeConhecido = (exemplo: string): CampoDeTexto => ({ ...raro("nomeConhecido", "Nome pelo qual é conhecida", exemplo, "Para citar pelo nome no texto. A lista de referências não muda."), semNota: true });

/** O que cada tipo usa, na ordem em que os campos aparecem (conforme o comentário de Referencia). A data, o endereço e a data de acesso são de todos. */
export const DESCRICAO_DOS_TIPOS: Record<TipoDeReferencia, DescricaoDoTipo> = {
  livro: {
    rotuloDosAutores: "Autores",
    rotuloDosAutoresOrganizadores: "São os organizadores do livro (a lista escreve “org.” depois dos nomes)",
    campos: [
      c("titulo", "Título", "Psicologia clínica"),
      c("subtitulo", "Subtítulo", "O que vem depois dos dois-pontos"),
      c("edicao", "Edição", "2", true),
      c("cidade", "Cidade", "Petrópolis", true),
      c("editora", "Editora", "Vozes"),
    ],
  },
  capitulo: {
    rotuloDosAutores: "Autores do capítulo",
    rotuloDosOrganizadores: "Organizadores do livro",
    rotuloDosAutoresDoLivro: "Autores do livro",
    campos: [
      c("titulo", "Título do capítulo"),
      c("publicacao.titulo", "Título do livro"),
      c("publicacao.subtitulo", "Subtítulo do livro"),
      c("edicao", "Edição", "2", true),
      c("cidade", "Cidade", "Porto Alegre", true),
      c("editora", "Editora do livro", "Artmed"),
      c("paginas", "Páginas do capítulo", "9-30"),
    ],
  },
  artigo: {
    rotuloDosAutores: "Autores",
    campos: [
      c("titulo", "Título do artigo"),
      c("subtitulo", "Subtítulo"),
      c("publicacao.titulo", "Revista", "Psicologia em Estudo"),
      raro("publicacao.tituloAbreviado", "Nome abreviado da revista", "Psicol. Estud.", "Como a própria revista abrevia o nome. O modelo decide se a lista o usa."),
      c("publicacao.cidade", "Cidade da revista", "Maringá"),
      c("publicacao.volume", "Volume", "10", true),
      c("publicacao.numero", "Número", "2", true),
      c("paginas", "Páginas", "45-60", true),
      c("numeroEletronico", "Número do artigo (sem páginas)", "e2024017", true),
    ],
  },
  site: {
    rotuloDosAutores: "Autores ou instituição",
    campos: [
      c("titulo", "Título da página"),
      c("editora", "Site ou instituição", "Portal Psicologia Hoje"),
      c("cidade", "Cidade", "São Paulo"),
    ],
  },
  lei: {
    rotuloDosAutores: "Jurisdição",
    exemploDosAutores: "Brasil",
    campos: [
      c("titulo", "Título da lei", "Lei nº 10.216, de 6 de abril de 2001"),
      nomeConhecido("Lei Maria da Penha"),
      c("ementa", "Ementa"),
      c("cidade", "Cidade", "Brasília, DF", true),
      c("editora", "Quem publicou", "Presidência da República", true),
      // A lei publicada dentro de outra obra (5c; NBR 6023:2025, 7.11): o Diário Oficial e as páginas.
      doGrupo("lei-publicada", "publicacao.titulo", "Título da publicação", "Diário Oficial da União"),
      doGrupo("lei-publicada", "publicacao.subtitulo", "Seção", "seção 1"),
      doGrupo("lei-publicada", "publicacao.cidade", "Cidade da publicação", "Brasília, DF", true),
      doGrupo("lei-publicada", "publicacao.volume", "Volume, como escrito", "ano 139", true),
      doGrupo("lei-publicada", "publicacao.numero", "Número", "8", true),
      doGrupo("lei-publicada", "paginas", "Páginas", "1-74", true),
    ],
  },
  tese: {
    rotuloDosAutores: "Autores",
    campos: [
      c("titulo", "Título"),
      c("subtitulo", "Subtítulo"),
      c("tipoDoTrabalho", "Tipo do trabalho", "Tese, Dissertação…", true),
      c("grau", "Grau", "Doutorado em Psicologia", true),
      c("editora", "Universidade"),
      raro("repositorio", "Repositório", "Repositório Institucional da UEL", "Onde a tese está publicada na internet. A APA o escreve antes do endereço; a ABNT não o pede."),
      c("cidade", "Cidade", "Londrina", true),
      c("folhas", "Total de folhas", "312", true),
    ],
  },
  relatorio: {
    rotuloDosAutores: "Autores ou instituição",
    campos: [
      c("titulo", "Título"),
      c("serie", "Série", "Nota Técnica", true),
      c("numeroNaSerie", "Número na série", "103", true),
      c("cidade", "Cidade", "Brasília", true),
      c("editora", "Instituição que publicou", "Instituto de Pesquisa Social", true),
    ],
  },
  evento: {
    rotuloDosAutores: "Autores",
    rotuloDosOrganizadores: "Organizadores dos anais",
    campos: [
      c("titulo", "Título do trabalho"),
      c("evento.nome", "Nome do evento", "Seminário de Políticas Públicas"),
      c("evento.numero", "Número do evento", "20", true),
      c("evento.ano", "Ano do evento", "2024", true),
      c("evento.cidade", "Cidade do evento"),
      c("publicacao.titulo", "Título dos anais", "Anais do Seminário…"),
      c("cidade", "Cidade da publicação", undefined, true),
      c("editora", "Editora", undefined, true),
      c("paginas", "Páginas", "15-30"),
    ],
  },
  noticia: {
    rotuloDosAutores: "Autor (se houver)",
    campos: [
      c("titulo", "Título da notícia"),
      c("publicacao.titulo", "Jornal ou site", "Jornal do Litoral"),
      c("publicacao.cidade", "Cidade do jornal", "Itajaí"),
    ],
  },
  "rede-social": {
    rotuloDosAutores: "Autor (se houver)",
    campos: [
      c("titulo", "Texto da postagem"),
      c("perfil", "Perfil", "@perfil", true),
      c("tipoDaPostagem", "Tipo da postagem", "Vídeo", true),
      c("publicacao.titulo", "Rede social", "Instagram", true),
      c("cidade", "Cidade", undefined, true),
    ],
  },
  // Os tipos da 5f-1b (na tela desde a 5f-4a: a data do julgamento e a do depósito, os papéis da
  // patente, o caso do verbete e o texto da referência genérica).
  jurisprudencia: {
    rotuloDosAutores: "Jurisdição e tribunal",
    datasExtras: [{ campo: "dataDoJulgamento", legenda: "Data do julgamento" }],
    exemploDosAutores: "Brasil. Supremo Tribunal Federal (2. Turma)",
    campos: [
      c("titulo", "Tipo e número", "Recurso Extraordinário 313060/SP"),
      nomeConhecido("Caso Ellwanger"),
      c("ementa", "Ementa"),
      c("relator", "Relator", "Min. Ellen Gracie"),
      c("cidade", "Cidade", "Brasília, DF", true),
      c("editora", "Quem publicou", "Supremo Tribunal Federal", true),
      doGrupo("jurisprudencia-publicada", "publicacao.titulo", "Título da publicação", "Diário da Justiça"),
      doGrupo("jurisprudencia-publicada", "publicacao.subtitulo", "Seção ou subtítulo", "seção 1"),
      doGrupo("jurisprudencia-publicada", "publicacao.cidade", "Cidade da publicação", "Brasília, DF", true),
      doGrupo("jurisprudencia-publicada", "publicacao.volume", "Volume, como escrito", "ano 82", true),
      doGrupo("jurisprudencia-publicada", "publicacao.numero", "Número", "32", true),
      doGrupo("jurisprudencia-publicada", "paginas", "Páginas", "246", true),
    ],
  },
  "norma-tecnica": {
    rotuloDosAutores: "Quem publica a norma",
    exemploDosAutores: "Associação Brasileira de Normas Técnicas",
    campos: [
      c("numero", "Número da norma", "ABNT NBR 6023", true),
      c("titulo", "Título", "Informação e documentação"),
      c("subtitulo", "Subtítulo", "referências: elaboração"),
      nomeConhecido("Norma de referências"),
      c("edicao", "Edição", "3", true),
      c("cidade", "Cidade", "Rio de Janeiro", true),
      c("editora", "Editora", "ABNT", true),
    ],
  },
  patente: {
    rotuloDosAutores: "Inventores",
    legendaDaData: "Data da concessão",
    datasExtras: [{ campo: "dataDoDeposito", legenda: "Data do depósito" }],
    campos: [
      c("titulo", "Título da invenção"),
      c("numero", "Número da patente", "BR n. PI0600460-1A", true),
    ],
  },
  verbete: {
    rotuloDosAutores: "Autor do verbete (se houver)",
    rotuloDosOrganizadores: "Organizadores do dicionário ou da enciclopédia",
    rotuloDosAutoresDoLivro: "Autores do dicionário ou da enciclopédia",
    campos: [
      c("titulo", "Verbete", "Política"),
      c("publicacao.titulo", "Dicionário ou enciclopédia", "Dicionário da língua portuguesa"),
      c("edicao", "Edição", "12", true),
      c("cidade", "Cidade", "Lisboa", true),
      c("editora", "Editora", "Priberam Informática"),
      c("paginas", "Páginas", "59", true),
    ],
  },
  "documento-de-arquivo": {
    rotuloDosAutores: "Autores",
    campos: [
      c("titulo", "Título ou denominação", "Diário de viagem"),
      c("subtitulo", "Subtítulo"),
      c("cidade", "Cidade", "Rio de Janeiro", true),
      c("editora", "Instituição (se houver)", undefined, true),
      c("descricao", "Descrição", "1 manuscrito, 45 f."),
      c("arquivo", "Arquivo ou acervo", "Arquivo Nacional"),
      c("localNoArquivo", "Lugar no arquivo", "Fundo Rui Barbosa, caixa 3"),
    ],
  },
  generica: {
    rotuloDosAutores: "Autores (para a citação no texto)",
    textoDaReferencia: true,
    campos: [c("titulo", "Título (para a citação e a ordem da lista)")],
  },
  // Os tipos da 5f-1b-2 (os papéis e o caso do tipo na tela desde a 5f-4a).
  "filme-e-video": {
    rotuloDosAutores: "Autores (se houver; o filme entra pelo título)",
    campos: [
      c("titulo", "Título", "Central do Brasil"),
      c("cidade", "Cidade", "Rio de Janeiro", true),
      c("editora", "Produtora ou plataforma", "Riofilme", true),
      c("descricao", "Descrição física", "1 DVD (106 min)"),
      nosCasos(["vídeo"], c("canal", "Canal (vídeo na internet)", "Canal do Fulano")),
    ],
  },
  "documento-sonoro": {
    rotuloDosAutores: "Autores (se houver; o disco entra pelo título)",
    campos: [
      c("titulo", "Título", "Mosaico"),
      c("publicacao.titulo", "Disco ou podcast (da faixa ou do episódio)"),
      c("cidade", "Cidade", "Rio de Janeiro", true),
      c("editora", "Gravadora ou produtora", "Biscoito Fino", true),
      c("descricao", "Descrição física", "1 CD (37 min)"),
    ],
  },
  "entrevista-e-correspondencia": {
    rotuloDosAutores: "Quem foi entrevistado ou quem escreveu",
    campos: [
      c("titulo", "Título ou denominação", "[Carta enviada para suas irmãs]"),
      nosCasos(["entrevista"], c("publicacao.titulo", "Revista ou jornal (entrevista publicada)")),
      nosCasos(["entrevista"], c("publicacao.cidade", "Cidade da revista", undefined, true)),
      nosCasos(["entrevista"], c("publicacao.volume", "Volume", undefined, true)),
      nosCasos(["entrevista"], c("publicacao.numero", "Número", undefined, true)),
      nosCasos(["entrevista"], c("paginas", "Páginas", undefined, true)),
      c("cidade", "Cidade", "Lisboa", true),
      c("editora", "Editora", undefined, true),
      c("descricao", "Descrição física", "1 carta"),
      nosCasos(["carta", "e-mail"], c("arquivo", "Arquivo ou acervo")),
      nosCasos(["carta", "e-mail"], c("localNoArquivo", "Lugar no arquivo")),
    ],
  },
  "software-e-dados": {
    rotuloDosAutores: "Autores ou instituição",
    campos: [
      c("titulo", "Título", "Censo Demográfico 2022"),
      c("subtitulo", "Subtítulo"),
      c("versao", "Versão", "10.11.6", true),
      c("cidade", "Cidade", "Rio de Janeiro", true),
      c("editora", "Editora ou instituição", "IBGE", true),
      c("descricao", "Descrição física", "1 arquivo CSV"),
    ],
  },
  "pre-impressao": {
    rotuloDosAutores: "Autores",
    campos: [
      c("titulo", "Título"),
      c("subtitulo", "Subtítulo"),
      c("editora", "Repositório", "PsyArXiv"),
    ],
  },
  imagem: {
    rotuloDosAutores: "Autores",
    campos: [
      c("titulo", "Título", "[Sem título]"),
      c("cidade", "Cidade", undefined, true),
      c("editora", "Editora", undefined, true),
      c("descricao", "Descrição física", "1 fotografia, color., 46 x 63 cm"),
      c("arquivo", "Acervo ou coleção", "Coleção particular"),
    ],
  },
  mapa: {
    rotuloDosAutores: "Autores ou instituição",
    campos: [
      c("titulo", "Título", "Brasil e parte da América do Sul"),
      c("subtitulo", "Subtítulo", "mapa político"),
      c("cidade", "Cidade", "São Paulo", true),
      c("editora", "Editora", "Michalany", true),
      c("descricao", "Descrição física", "1 mapa, color., 79 x 95 cm"),
      c("escala", "Escala", "1:600.000", true),
    ],
  },
  apresentacao: {
    rotuloDosAutores: "Autores",
    campos: [
      c("titulo", "Título"),
      c("subtitulo", "Subtítulo"),
      c("cidade", "Cidade", undefined, true),
      c("editora", "Instituição, evento ou site", undefined, true),
      c("descricao", "Descrição", "28 slides"),
    ],
  },
};

const CAMPO_DO_ENDERECO = c("url", "Endereço na internet", "https://…");

/**
 * Notas: elementos complementares que a norma permite e o formulário não tem
 * campo próprio (tradução, publicação original, entrevista concedida a…).
 * Saem como foram escritos, antes do endereço na ABNT e no fim na APA.
 */
const CAMPO_DAS_NOTAS = c("notas", "Notas (tradução, publicação original…)", "Tradução de Maria Souza. Originalmente publicado em 1845.");

// ---------------------------------------------------------------------------
// Os dados de descrição da obra, no "+" do fim do formulário (5f-4a)

/** Um dado de descrição: curto, raro, no "+" do fim. */
const mais = (chave: ChaveDoCampo, rotulo: string, exemplo: string | undefined, extra: Partial<CampoDeTexto> = {}): CampoDeTexto => ({ chave, rotulo, exemplo, curto: true, raro: true, emMais: true, ...extra });

/** Todos os dados de descrição, na ordem da tela. Todo tipo os aceita; `DADOS_DO_TIPO` diz quais o tipo oferece pelo "+". */
const DADOS_DE_DESCRICAO: readonly CampoDeTexto[] = [
  mais("isbn", "ISBN", "978-85-359-1484-9", { semNota: true }),
  mais("issn", "ISSN", "1413-389X", { semNota: true }),
  mais("volume", "Volume", "2"),
  mais("numeroDeVolumes", "Número de volumes", "3"),
  mais("numeroDePaginas", "Número de páginas", "290"),
  mais("serie", "Coleção", "Primeiros Passos"),
  mais("numeroNaSerie", "Número na coleção", "39"),
  mais("idioma", "Idioma", "pt-BR", { semNota: true }),
  mais("resumo", "Resumo", undefined, { semNota: true, area: true, curto: false }),
  mais("chave", "Chave para outros programas", "freud2011", {
    semNota: true,
    dica: "Para citar a obra no Zotero e em arquivos BibTeX. Em branco, o Apud escolhe.",
  }),
];

/** Os dados que cada tipo oferece pelo "+" (além do idioma, do resumo e da chave, que valem para todos). */
const DADOS_DO_TIPO: Partial<Record<TipoDeReferencia, readonly ChaveDoCampo[]>> = {
  livro: ["isbn", "volume", "numeroDeVolumes", "numeroDePaginas", "serie", "numeroNaSerie"],
  capitulo: ["isbn", "volume"],
  verbete: ["isbn", "volume"],
  artigo: ["issn"],
  noticia: ["issn"],
  evento: ["isbn"],
  relatorio: ["isbn", "numeroDePaginas"],
  "norma-tecnica": ["numeroDePaginas"],
};
const DADOS_DE_TODOS: readonly ChaveDoCampo[] = ["idioma", "resumo", "chave"];

/**
 * Os campos de texto que o tipo usa, na ordem da tela: os do tipo, os dados de descrição (no "+" do fim;
 * os que não são do tipo só aparecem preenchidos) e as notas e o endereço. Com o caso do tipo
 * (`subtipo`), só os campos dele; sem, todos os de todos os casos.
 */
export function camposDoTipo(tipo: TipoDeReferencia, subtipo?: string): CampoDeTexto[] {
  const proprios = DESCRICAO_DOS_TIPOS[tipo].campos;
  const jaTem = new Set(proprios.map((c) => c.chave));
  const oferecidos = new Set([...(DADOS_DO_TIPO[tipo] ?? []), ...DADOS_DE_TODOS]);
  const descricao = DADOS_DE_DESCRICAO.filter((c) => !jaTem.has(c.chave)).map((c) => (oferecidos.has(c.chave) ? c : { ...c, fora: true }));
  const todos = [...proprios, ...descricao, CAMPO_DAS_NOTAS, CAMPO_DO_ENDERECO];
  return subtipo === undefined ? todos : todos.filter((c) => !c.subtipos || c.subtipos.includes(subtipo));
}

// ---------------------------------------------------------------------------
// O caso do tipo (subtipo) e as outras pessoas da obra (papéis)

/** Os casos do tipo (a lista `SUBTIPOS`), ou nenhum. */
export const casosDoTipo = (tipo: TipoDeReferencia): readonly string[] => SUBTIPOS[tipo] ?? [];
/** O primeiro caso do tipo: vale quando a obra não diz; "" para o tipo que não tem casos. */
export const primeiroCaso = (tipo: TipoDeReferencia): string => casosDoTipo(tipo)[0] ?? "";
/** O caso de uma obra; um que o tipo não conhece (de outro tipo) volta ao primeiro. */
export const casoValido = (tipo: TipoDeReferencia, caso: string | undefined): string => (caso !== undefined && casosDoTipo(tipo).includes(caso) ? caso : primeiroCaso(tipo));
/** "música" vira "Música". */
export const rotuloDoCaso = (caso: string): string => caso.charAt(0).toUpperCase() + caso.slice(1);

/** A pergunta curta que escolhe o caso (o jeito do Mettzer). */
export const PERGUNTA_DO_CASO: Partial<Record<TipoDeReferencia, string>> = {
  verbete: "É de um dicionário ou de uma enciclopédia?",
  "filme-e-video": "É um filme ou um vídeo?",
  "documento-sonoro": "É uma música ou um podcast?",
  "entrevista-e-correspondencia": "É uma entrevista, uma carta ou um e-mail?",
  "software-e-dados": "É um programa ou um conjunto de dados?",
};

/** Uma pessoa da obra além dos autores: o que se escreve na tela e quando aparece. */
export interface PapelNoFormulario {
  papel: PapelNaObra;
  /** O título da lista de nomes ("Tradutores", "Direção"). */
  legenda: string;
  /** O botão que a abre, depois do "+" ("Tradutor"). */
  botao: string;
  /** A lista já aparece aberta: sempre, ou só nestes casos do tipo (o filme tem direção; o vídeo, não). */
  essencial?: boolean | readonly string[];
  /** O papel só vale nestes casos do tipo. */
  casos?: readonly string[];
  /** A linha nova começa como instituição (o depositante de uma patente costuma ser uma universidade). */
  instituicao?: boolean;
}

const pessoaDa = (papel: PapelNaObra, legenda: string, botao: string, extra: Partial<PapelNoFormulario> = {}): PapelNoFormulario => ({ papel, legenda, botao, ...extra });
const TRADUTOR = pessoaDa("tradutor", "Tradutores", "Tradutor");
const ILUSTRADOR = pessoaDa("ilustrador", "Ilustradores", "Ilustrador");

/** Os papéis de cada tipo, na ordem da tela (conforme a NBR 6023:2025 e o comentário de PAPEIS_DA_OBRA). */
export const PAPEIS_DO_TIPO: Partial<Record<TipoDeReferencia, readonly PapelNoFormulario[]>> = {
  livro: [TRADUTOR, ILUSTRADOR],
  capitulo: [TRADUTOR, ILUSTRADOR],
  artigo: [TRADUTOR],
  evento: [TRADUTOR],
  relatorio: [TRADUTOR],
  tese: [TRADUTOR],
  verbete: [TRADUTOR],
  "norma-tecnica": [TRADUTOR],
  patente: [
    pessoaDa("depositante", "Depositante", "Depositante", { essencial: true, instituicao: true }),
    pessoaDa("titular", "Titular", "Titular", { instituicao: true }),
    pessoaDa("procurador", "Procurador", "Procurador"),
  ],
  "filme-e-video": [
    pessoaDa("diretor", "Direção", "Direção", { essencial: ["filme"] }),
    pessoaDa("produtor", "Produção", "Produção"),
    pessoaDa("interprete", "Intérpretes", "Intérpretes"),
    pessoaDa("roteirista", "Roteiro", "Roteiro"),
  ],
  "documento-sonoro": [
    pessoaDa("interprete", "Intérpretes", "Intérpretes", { essencial: ["música"] }),
    pessoaDa("compositor", "Compositores", "Compositor", { casos: ["música"] }),
    pessoaDa("apresentador", "Quem apresenta", "Quem apresenta", { essencial: true, casos: ["podcast"] }),
  ],
  "entrevista-e-correspondencia": [
    pessoaDa("entrevistador", "Quem entrevista", "Quem entrevista", { essencial: true, casos: ["entrevista"] }),
    pessoaDa("destinatario", "Destinatário", "Destinatário", { essencial: true, casos: ["carta", "e-mail"] }),
  ],
};

/** Os papéis do tipo no caso dado (o papel de outro caso não vale). */
export function papeisDoTipo(tipo: TipoDeReferencia, caso: string): PapelNoFormulario[] {
  return (PAPEIS_DO_TIPO[tipo] ?? []).filter((p) => !p.casos || p.casos.includes(caso));
}

/**
 * Os papéis que a tela mostra: os do tipo e do caso e, no fim, os que a obra já traz de outro tipo (um tradutor numa
 * patente, vindo do Zotero), para a pessoa poder ver e apagar.
 */
export function papeisNaTela(f: Pick<Formulario, "tipo" | "subtipo" | "papeis">): PapelNoFormulario[] {
  const doTipo = papeisDoTipo(f.tipo, f.subtipo);
  const todos = Object.values(PAPEIS_DO_TIPO).flat();
  const extras = (Object.keys(f.papeis) as PapelNaObra[])
    .filter((papel) => !doTipo.some((p) => p.papel === papel))
    .map((papel) => todos.find((p) => p?.papel === papel) ?? pessoaDa(papel, papel, papel));
  return [...doTipo, ...extras.map((p) => ({ ...p, essencial: false }))];
}

/** A lista do papel já aparece aberta, mesmo vazia? */
export const papelEhEssencial = (p: PapelNoFormulario, caso: string): boolean => (typeof p.essencial === "object" ? p.essencial.includes(caso) : p.essencial === true);

/** O tipo aceita a obra original (traduções e reedições): os que aceitam tradutor. */
export const temObraOriginal = (tipo: TipoDeReferencia): boolean => (PAPEIS_DO_TIPO[tipo] ?? []).some((p) => p.papel === "tradutor");

/** Os campos da obra original (a data tem a sua fileira de ano, mês e dia). */
export const CAMPOS_DA_OBRA_ORIGINAL: readonly CampoDeTexto[] = [
  c("original.titulo", "Título da obra original", "Das Unbehagen in der Kultur"),
  c("original.cidade", "Cidade", "Viena", true),
  c("original.editora", "Editora", "Internationaler Psychoanalytischer Verlag", true),
];

// ---------------------------------------------------------------------------
// O formulário: tudo como texto, como a pessoa digitou

export type AutorNoFormulario =
  | {
      tipo: "pessoa";
      sobrenome: string;
      prenomes: string;
      /** O nome pelo qual a pessoa é conhecida (5c): "Francisco Castro". Abre pelo "+". */
      conhecido?: string;
    }
  | {
      tipo: "instituicao";
      nome: string;
      /** A sigla ("IBGE") e a jurisdição de um órgão de governo ("Brasil"), decisão 23 (5c). Abrem pelo "+". */
      sigla?: string;
      jurisdicao?: string;
    };

/** Ano, mês e dia como texto. Vazio quando a pessoa não preencheu. */
export interface DataNoFormulario {
  ano: string;
  mes: string;
  dia: string;
}

export interface Formulario {
  tipo: TipoDeReferencia;
  /** O caso do tipo (SUBTIPOS): "filme" ou "vídeo"; "" no tipo que não tem casos. */
  subtipo: string;
  texto: Record<ChaveDoCampo, string>;
  autores: AutorNoFormulario[];
  /** Livro: os autores são os organizadores. */
  autoresOrganizadores: boolean;
  /** Organizadores do livro (capítulo) ou dos anais (trabalho em evento). */
  organizadores: AutorNoFormulario[];
  /** Capítulo e verbete: o livro (o dicionário) é de autores, e não de organizadores. */
  livroDeAutores: boolean;
  /** Os autores do livro de um capítulo, sem "(org.)" (`publicacao.autores`; 5f-1a). */
  autoresDoLivro: AutorNoFormulario[];
  /** As outras pessoas da obra, por papel. O papel que está aqui aparece aberto; o que não está, no "+". */
  papeis: Partial<Record<PapelNaObra, AutorNoFormulario[]>>;
  data: DataNoFormulario;
  /** "[2019?]", "[201-]": usada quando não se sabe o ano certo. */
  dataIncerta: string;
  acesso: DataNoFormulario;
  /** A data do julgamento (jurisprudência) e a do depósito (patente). */
  dataDoJulgamento: DataNoFormulario;
  dataDoDeposito: DataNoFormulario;
  /** A data da obra original; o título, a editora e a cidade estão em `texto["original.…"]`. */
  dataOriginal: DataNoFormulario;
  /** A referência genérica: o texto da referência, com *itálico* e **negrito**. */
  textoPronto: string;
}

export const pessoaVazia = (): AutorNoFormulario => ({ tipo: "pessoa", sobrenome: "", prenomes: "" });
export const instituicaoVazia = (): AutorNoFormulario => ({ tipo: "instituicao", nome: "" });
const dataVazia = (): DataNoFormulario => ({ ano: "", mes: "", dia: "" });

/** A primeira linha de um papel que a pessoa abre: instituição no depositante e no titular, pessoa nos outros. */
export const linhaDoPapel = (p: PapelNoFormulario): AutorNoFormulario => (p.instituicao ? instituicaoVazia() : pessoaVazia());

/** Um formulário em branco. O primeiro tipo da lista vem escolhido. */
export function formularioVazio(tipo: TipoDeReferencia = TIPOS_NO_FORMULARIO[0]): Formulario {
  return {
    tipo,
    subtipo: primeiroCaso(tipo),
    texto: Object.fromEntries(CAMPOS_DE_TEXTO.map((k) => [k, ""])) as Record<ChaveDoCampo, string>,
    autores: [pessoaVazia()],
    autoresOrganizadores: false,
    organizadores: [],
    livroDeAutores: false,
    autoresDoLivro: [],
    papeis: {},
    data: dataVazia(),
    dataIncerta: "",
    acesso: dataVazia(),
    dataDoJulgamento: dataVazia(),
    dataDoDeposito: dataVazia(),
    dataOriginal: dataVazia(),
    textoPronto: "",
  };
}

/**
 * Troca o tipo com o formulário preenchido. O que é do tipo de antes e não serve ao novo (o caso, os
 * papéis, a obra original, o texto da genérica) sai; os campos de texto ficam, e voltam se a pessoa
 * volta ao tipo (só entram na referência os que o tipo usa).
 */
export function trocarDeTipo(f: Formulario, tipo: TipoDeReferencia): Formulario {
  if (tipo === f.tipo) return f;
  return comOCaso({ ...f, tipo }, casoValido(tipo, f.subtipo));
}

/**
 * Escolhe o caso do tipo (filme ou vídeo) e tira os papéis e a obra original que não valem nele. Chamado também
 * ao trocar de tipo, para o formulário novo ficar de acordo com o tipo novo.
 */
export function comOCaso(f: Formulario, caso: string): Formulario {
  const valem = new Set(papeisDoTipo(f.tipo, caso).map((p) => p.papel));
  const papeis = Object.fromEntries(Object.entries(f.papeis).filter(([papel]) => valem.has(papel as PapelNaObra))) as Formulario["papeis"];
  const semOriginal = temObraOriginal(f.tipo);
  const texto = semOriginal ? f.texto : { ...f.texto, "original.titulo": "", "original.editora": "", "original.cidade": "" };
  return {
    ...f,
    subtipo: caso,
    papeis,
    texto,
    dataOriginal: semOriginal ? f.dataOriginal : dataVazia(),
    textoPronto: f.tipo === "generica" ? f.textoPronto : "",
  };
}

// ---------------------------------------------------------------------------
// Da referência para o formulário (para Editar)

const comoTexto = (v: string | number | undefined) => (v === undefined ? "" : String(v));

function autorNoFormulario(a: Autor): AutorNoFormulario {
  if (ehInstituicao(a)) return { tipo: "instituicao", nome: a.instituicao, ...(a.sigla ? { sigla: a.sigla } : {}), ...(a.jurisdicao ? { jurisdicao: a.jurisdicao } : {}) };
  return { tipo: "pessoa", sobrenome: a.sobrenome, prenomes: a.prenomes ?? "", ...(a.nomeConhecido ? { conhecido: a.nomeConhecido } : {}) };
}

function dataNoFormulario(d: Data | undefined): DataNoFormulario {
  return d ? { ano: comoTexto(d.ano), mes: comoTexto(d.mes), dia: comoTexto(d.dia) } : dataVazia();
}

/** Abre uma referência no formulário. */
export function referenciaParaFormulario(r: Referencia): Formulario {
  const f = formularioVazio(r.tipo);
  const texto = f.texto;
  for (const chave of CAMPOS_DE_TEXTO) {
    const [grupo, campo] = chave.split(".") as [string, string | undefined];
    const valor = campo
      ? (r as unknown as Record<string, Record<string, unknown> | undefined>)[grupo]?.[campo]
      : (r as unknown as Record<string, unknown>)[grupo];
    if (typeof valor === "string") texto[chave] = valor;
  }
  f.subtipo = casoValido(r.tipo, r.subtipo);
  f.autores = r.autores.length ? r.autores.map(autorNoFormulario) : [pessoaVazia()];
  f.autoresOrganizadores = r.autoresOrganizadores === true;
  f.organizadores = (r.publicacao?.organizadores ?? []).map(autorNoFormulario);
  f.autoresDoLivro = (r.publicacao?.autores ?? []).map(autorNoFormulario);
  f.livroDeAutores = f.autoresDoLivro.length > 0;
  f.papeis = Object.fromEntries(Object.entries(r.papeis ?? {}).map(([papel, nomes]) => [papel, (nomes ?? []).map(autorNoFormulario)])) as Formulario["papeis"];
  f.data = dataNoFormulario(r.data);
  f.dataIncerta = r.dataIncerta ?? "";
  f.acesso = dataNoFormulario(r.acesso);
  f.dataDoJulgamento = dataNoFormulario(r.dataDoJulgamento);
  f.dataDoDeposito = dataNoFormulario(r.dataDoDeposito);
  f.dataOriginal = dataNoFormulario(r.original?.data);
  f.textoPronto = r.textoPronto ? textoDaReferenciaAMao(r.textoPronto) : "";
  return f;
}

/**
 * "Novo capítulo deste livro" (5e-4, decisão 22): o formulário de um capítulo novo, já com o que é do
 * livro. Vão o título e o subtítulo do livro, a edição, a cidade, a editora e a data. Os nomes:
 *   - os autores do capítulo ficam sempre por escrever (escolha do Francisco, 02/12/2026: nunca vêm do livro);
 *   - num livro organizado, os nomes do livro vão para os organizadores; num livro de autores, vão para
 *     os autores do livro, sem "(org.)" (5f-4a; o "In: HOLANDA, Sérgio Buarque de. Raízes do Brasil").
 * O endereço, o DOI, a data de acesso e as notas são do livro, e não vão (o capítulo tem os seus).
 * O capítulo é uma obra nova, sem ligação com o livro: mudar o livro depois não muda o capítulo.
 */
export function capituloDoLivro(livro: Referencia): Formulario {
  const doLivro = referenciaParaFormulario(livro);
  const f = formularioVazio("capitulo");
  f.texto["publicacao.titulo"] = doLivro.texto.titulo;
  f.texto["publicacao.subtitulo"] = doLivro.texto.subtitulo;
  f.texto.edicao = doLivro.texto.edicao;
  f.texto.cidade = doLivro.texto.cidade;
  f.texto.editora = doLivro.texto.editora;
  f.data = doLivro.data;
  f.dataIncerta = doLivro.dataIncerta;
  if (livro.autoresOrganizadores) f.organizadores = livro.autores.map(autorNoFormulario);
  else if (livro.autores.length) {
    f.livroDeAutores = true;
    f.autoresDoLivro = livro.autores.map(autorNoFormulario);
  }
  return f;
}

// ---------------------------------------------------------------------------
// Do formulário para a referência

export interface ErroDoFormulario {
  /** Onde está o problema: "titulo", "autores.1.sobrenome", "data.ano", "acesso.mes", "chave"… ("" é do formulário todo). */
  campo: string;
  mensagem: string;
}

export type ResultadoDoFormulario = { ok: true; referencia: Referencia } | { ok: false; erros: ErroDoFormulario[] };

export interface OpcoesDoFormulario {
  /** Os códigos que já existem, para o código novo não repetir. */
  existentes: Iterable<string>;
  /** A referência que está sendo editada: ela mantém o código e os campos que o formulário não mostra (como o DOI). */
  base?: Referencia;
  sorteio?: () => number;
  /**
   * As outras obras do mesmo lugar (o trabalho, na gaveta; a biblioteca, no Painel): a chave legível
   * não pode repetir a de nenhuma delas (5f-4a). Sem a lista, a chave não é conferida.
   */
  outras?: readonly Referencia[];
}

/** Tira espaços sobrando. */
export const limpar = (s: string) => s.replace(/\s+/g, " ").trim();

const diasDoMes = (ano: number, mes: number) => new Date(ano, mes, 0).getDate();

/** Escreve a data incerta como a ABNT pede, entre colchetes: "2019?" vira "[2019?]". */
export function escreverDataIncerta(texto: string): string {
  const t = limpar(texto);
  if (!t) return "";
  return `${t.startsWith("[") ? "" : "["}${t}${t.endsWith("]") ? "" : "]"}`;
}

/** Uma data como texto: "acesso", "data", "dataDoJulgamento"… dão o prefixo do erro ("acesso.mes"). */
function lerData(d: DataNoFormulario, campo: string, erros: ErroDoFormulario[]): Data | undefined {
  const [ano, mes, dia] = [limpar(d.ano), limpar(d.mes), limpar(d.dia)];
  if (!ano && !mes && !dia) return undefined;
  const erro = (parte: string, mensagem: string) => erros.push({ campo: `${campo}.${parte}`, mensagem });
  if (!ano) {
    erro("ano", "Escreva o ano.");
    return undefined;
  }
  if (!/^\d{1,4}$/.test(ano) || Number(ano) < 1) {
    erro("ano", "O ano tem só números, como 2019.");
    return undefined;
  }
  const saida: Data = { ano: Number(ano) };
  if (mes) {
    if (!/^\d{1,2}$/.test(mes) || Number(mes) < 1 || Number(mes) > 12) {
      erro("mes", "O mês vai de 1 a 12.");
      return undefined;
    }
    saida.mes = Number(mes);
  }
  if (dia) {
    if (saida.mes === undefined) {
      erro("mes", "Escolha o mês do dia.");
      return undefined;
    }
    if (!/^\d{1,2}$/.test(dia) || Number(dia) < 1 || Number(dia) > diasDoMes(saida.ano, saida.mes)) {
      erro("dia", `Esse mês tem de 1 a ${diasDoMes(saida.ano, saida.mes)} dias.`);
      return undefined;
    }
    saida.dia = Number(dia);
  }
  return saida;
}

function lerAutores(linhas: AutorNoFormulario[], campo: string, erros: ErroDoFormulario[]): Autor[] {
  const saida: Autor[] = [];
  linhas.forEach((a, i) => {
    if (a.tipo === "instituicao") {
      const [nome, sigla, jurisdicao] = [limpar(a.nome), limpar(a.sigla ?? ""), limpar(a.jurisdicao ?? "")];
      if (!nome && (sigla || jurisdicao)) erros.push({ campo: `${campo}.${i}.nome`, mensagem: "Escreva o nome da instituição; a sigla e a jurisdição vêm junto com ele." });
      if (nome) saida.push({ instituicao: nome, ...(jurisdicao ? { jurisdicao } : {}), ...(sigla ? { sigla } : {}) });
      return;
    }
    const [sobrenome, prenomes, conhecido] = [limpar(a.sobrenome), limpar(a.prenomes), limpar(a.conhecido ?? "")];
    if (!sobrenome && !prenomes) return; // linha em branco: some
    if (!sobrenome) {
      erros.push({ campo: `${campo}.${i}.sobrenome`, mensagem: "Falta o sobrenome." });
      return;
    }
    saida.push({ sobrenome, ...(prenomes ? { prenomes } : {}), ...(conhecido ? { nomeConhecido: conhecido } : {}) });
  });
  return saida;
}

/** Os campos que o formulário cuida: o resto da referência (o DOI, por exemplo) passa como estava. */
const CHAVES_DO_FORMULARIO = new Set<string>([
  "tipo",
  "autores",
  "autoresOrganizadores",
  "data",
  "dataIncerta",
  "acesso",
  "evento",
  "publicacao",
  // Desde a 5f-4a, os que a tela mostra: o caso, os papéis, a obra original, as outras datas e o texto da genérica.
  "subtipo",
  "papeis",
  "original",
  "dataDoJulgamento",
  "dataDoDeposito",
  "textoPronto",
  ...CAMPOS_DE_TEXTO.filter((k) => !k.includes(".")),
]);

/** A chave legível escrita pela pessoa: letras sem acento, números, hífen e sublinhado (o que o BibTeX aceita sem tropeço). */
const CHAVE_VALIDA = /^[A-Za-z0-9_-]+$/;

/**
 * Monta a referência do formulário. Devolve os erros em português, um por
 * campo, quando algo não serve. Só entram os campos que o tipo usa: o que
 * sobrou de outro tipo (se a pessoa trocou o tipo ao editar) fica de fora.
 */
export function formularioParaReferencia(f: Formulario, opcoes: OpcoesDoFormulario): ResultadoDoFormulario {
  const erros: ErroDoFormulario[] = [];
  const descricao = DESCRICAO_DOS_TIPOS[f.tipo];
  const caso = casoValido(f.tipo, f.subtipo);
  const usados = camposDoTipo(f.tipo, caso);
  const valor = (chave: ChaveDoCampo) => limpar(f.texto[chave] ?? "");
  const usa = (chave: ChaveDoCampo) => usados.some((u) => u.chave === chave);
  const rotuloDe = (chave: ChaveDoCampo) => usados.find((u) => u.chave === chave)?.rotulo ?? chave;

  const titulo = valor("titulo");
  if (!titulo) erros.push({ campo: "titulo", mensagem: "Escreva o título da obra." });

  const autores = lerAutores(f.autores, "autores", erros);
  // O livro de autores (capítulo, verbete) leva os nomes em `publicacao.autores`; o organizado, nos organizadores.
  const doLivroDeAutores = !!descricao.rotuloDosAutoresDoLivro && f.livroDeAutores;
  const organizadores = descricao.rotuloDosOrganizadores && !doLivroDeAutores ? lerAutores(f.organizadores, "organizadores", erros) : [];
  const autoresDoLivro = doLivroDeAutores ? lerAutores(f.autoresDoLivro, "autoresDoLivro", erros) : [];

  const data = lerData(f.data, "data", erros);
  const dataIncerta = escreverDataIncerta(f.dataIncerta);
  if (dataIncerta && !/\d/.test(dataIncerta)) {
    erros.push({ campo: "dataIncerta", mensagem: "Escreva como a norma pede, por exemplo [2019?] ou [201-]." });
  }
  if (dataIncerta && data) {
    erros.push({ campo: "dataIncerta", mensagem: "Use o ano ou a data incerta, não os dois." });
  }
  const acesso = lerData(f.acesso, "acesso", erros);
  // As datas do julgamento e do depósito só valem nos tipos que as usam.
  const datasExtras = new Map<string, Data>();
  for (const extra of descricao.datasExtras ?? []) {
    const d = lerData(f[extra.campo], extra.campo, erros);
    if (d) datasExtras.set(extra.campo, d);
  }

  // As outras pessoas da obra: as do tipo e do caso, e as que a obra já trazia de fora (um tradutor numa patente,
  // vindo do Zotero), que a tela mostra para a pessoa poder apagar. O papel que sobrou de outro tipo fica de fora.
  const mesmoTipo = opcoes.base?.tipo === f.tipo;
  const papeisValidos = new Set<string>([...papeisDoTipo(f.tipo, caso).map((p) => p.papel), ...(mesmoTipo ? Object.keys(opcoes.base?.papeis ?? {}) : [])]);
  const papeis: Record<string, Autor[]> = {};
  for (const [papel, linhas] of Object.entries(f.papeis)) {
    if (!linhas || !papeisValidos.has(papel)) continue;
    const nomes = lerAutores(linhas, `papeis.${papel}`, erros);
    if (nomes.length) papeis[papel] = nomes;
  }

  // A obra original: o título, a editora, a cidade e a data (só se algum estiver escrito).
  const original: Record<string, unknown> = {};
  for (const chave of ["titulo", "editora", "cidade"] as const) {
    const v = valor(`original.${chave}`);
    if (v) original[chave] = v;
  }
  const dataOriginal = lerData(f.dataOriginal, "dataOriginal", erros);
  if (dataOriginal) original.data = dataOriginal;
  // A obra original é dos tipos que aceitam tradução, e da obra que já a trazia.
  const comOriginal = temObraOriginal(f.tipo) || (mesmoTipo && !!opcoes.base?.original);

  // Os grupos "publicacao" e "evento" precisam do nome quando têm qualquer outro dado.
  const grupo = (prefixo: "publicacao" | "evento", nome: "titulo" | "nome", extra: boolean): Record<string, string> | undefined => {
    const campos: Record<string, string> = {};
    for (const chave of CAMPOS_DE_TEXTO) {
      if (!chave.startsWith(`${prefixo}.`) || !usa(chave)) continue;
      const v = valor(chave);
      if (v) campos[chave.slice(prefixo.length + 1)] = v;
    }
    if (!Object.keys(campos).length && !extra) return undefined;
    if (!campos[nome]) {
      erros.push({ campo: `${prefixo}.${nome}`, mensagem: `Falta ${rotuloDe(`${prefixo}.${nome}` as ChaveDoCampo).toLowerCase()}.` });
      return undefined;
    }
    return campos;
  };
  const publicacao = grupo("publicacao", "titulo", organizadores.length > 0 || autoresDoLivro.length > 0);
  const evento = grupo("evento", "nome", false);

  // A chave legível não repete a de outra obra (5f-4a): a conta é a que o Apud faz ao levar as obras para fora.
  const chave = usa("chave") ? valor("chave") : "";
  if (chave) {
    if (!CHAVE_VALIDA.test(chave)) erros.push({ campo: "chave", mensagem: "A chave tem só letras sem acento, números, hífen e sublinhado." });
    else if (opcoes.outras) {
      const outras = opcoes.outras.filter((o) => o.id !== opcoes.base?.id);
      const usadas = new Set(Object.values(chavesLegiveis(outras)).map((k) => k.toLowerCase()));
      if (usadas.has(chave.toLowerCase())) {
        erros.push({ campo: "chave", mensagem: `Outra obra já usa a chave “${chave}”. Que tal “${chaveComLetra(chave, usadas)}”?` });
      }
    }
  }

  if (erros.length) return { ok: false, erros };

  const { base } = opcoes;
  // O que o formulário deste tipo não mostra fica como estava, quando o tipo não mudou (5f-1a): um campo
  // de texto que nenhum caso do tipo usa (e que não é dos dados de descrição, que a tela sempre mostra
  // preenchidos). Com o tipo trocado, o que é de outro tipo fica de fora, como antes.
  const naoMostrados = new Set(mesmoTipo ? CAMPOS_DE_TEXTO.filter((k) => !k.includes(".") && !camposDoTipo(f.tipo).some((c) => c.chave === k)) : []);
  const resto = Object.fromEntries(Object.entries(base ?? {}).filter(([k]) => (!CHAVES_DO_FORMULARIO.has(k) || naoMostrados.has(k as ChaveDoCampo)) && k !== "id" && k !== "titulo"));
  const referencia: Record<string, unknown> = {
    id: base?.id ?? novoIdDeReferencia(opcoes.existentes, opcoes.sorteio),
    tipo: f.tipo,
    autores,
    titulo,
    ...resto,
  };
  for (const campo of CAMPOS_DE_TEXTO) {
    if (campo.includes(".") || campo === "titulo" || !usa(campo)) continue;
    if (valor(campo)) referencia[campo] = valor(campo);
  }
  if (descricao.rotuloDosAutoresOrganizadores && f.autoresOrganizadores && autores.length) referencia.autoresOrganizadores = true;
  // O caso só vai quando não é o primeiro, ou quando a obra já o trazia (uma obra sem o campo continua sem ele).
  if (casosDoTipo(f.tipo).length && (caso !== primeiroCaso(f.tipo) || base?.subtipo !== undefined)) referencia.subtipo = caso;
  if (data) referencia.data = data;
  if (dataIncerta) referencia.dataIncerta = dataIncerta;
  if (acesso) referencia.acesso = acesso;
  for (const [campo, d] of datasExtras) referencia[campo] = d;
  if (Object.keys(papeis).length) referencia.papeis = papeis;
  if (comOriginal && Object.keys(original).length) referencia.original = original;
  if (f.tipo === "generica" && f.textoPronto.trim()) {
    // O texto que a pessoa não mexeu volta como estava (as marcas que a tela não escreve, como o sublinhado, não se perdem).
    referencia.textoPronto = base?.textoPronto && f.textoPronto === textoDaReferenciaAMao(base.textoPronto) ? base.textoPronto : trechosDaReferencia(f.textoPronto.trim());
  }
  if (evento) referencia.evento = evento;
  if (publicacao) {
    // Do livro ou da revista, o que o formulário não mostra fica como estava (um campo que nenhum caso usa).
    const naoMostrado = mesmoTipo && base?.publicacao ? Object.fromEntries(Object.entries(base.publicacao).filter(([k]) => k !== "organizadores" && k !== "autores" && !camposDoTipo(f.tipo).some((u) => u.chave === `publicacao.${k}`))) : {};
    referencia.publicacao = { ...naoMostrado, ...publicacao, ...(organizadores.length ? { organizadores } : {}), ...(autoresDoLivro.length ? { autores: autoresDoLivro } : {}) };
  }

  const conferida = conferirReferencia(referencia);
  if (!conferida) return { ok: false, erros: [{ campo: "", mensagem: "O Apud não conseguiu aceitar esta fonte. Confira os campos." }] };
  return { ok: true, referencia: conferida };
}
