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
import {
  ehInstituicao,
  novoIdDeReferencia,
  type Autor,
  type Data,
  type Referencia,
  type TipoDeReferencia,
} from "../documento/modelo";

// ---------------------------------------------------------------------------
// O que cada tipo de fonte pede

/**
 * Os tipos na ordem em que aparecem no formulário: os mais comuns primeiro (escolha do Francisco,
 * 20/11/2026). Os tipos novos da 5f-1b (jurisprudência, norma técnica, patente, verbete, documento
 * de arquivo, referência genérica) entram na tela na 5f-4, em botões com perguntas curtas; até lá,
 * o formulário os abre (a descrição deles está aqui), mas não os oferece na escolha do tipo.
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
  "notas",
  "url",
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
  campos: CampoDeTexto[];
}

const c = (chave: ChaveDoCampo, rotulo: string, exemplo?: string, curto = false): CampoDeTexto => ({ chave, rotulo, exemplo, curto });
/** Um campo raro, que abre pelo "+" (5c-2). */
const raro = (chave: ChaveDoCampo, rotulo: string, exemplo: string, dica: string): CampoDeTexto => ({ chave, rotulo, exemplo, raro: true, dica });
/** Um campo do grupo que abre por uma pergunta (5c-2). */
const doGrupo = (grupo: GrupoDoFormulario, chave: ChaveDoCampo, rotulo: string, exemplo?: string, curto = false): CampoDeTexto => ({ chave, rotulo, exemplo, curto, grupo });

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
  // Os tipos da 5f-1b. Os campos sem tela ainda (a data do julgamento e a do depósito, os papéis da
  // patente, o caso do verbete, o texto da referência genérica) ficam como estão ao editar; a 5f-4 os põe na tela.
  jurisprudencia: {
    rotuloDosAutores: "Jurisdição e tribunal",
    exemploDosAutores: "Brasil. Supremo Tribunal Federal (2. Turma)",
    campos: [
      c("titulo", "Tipo e número", "Recurso Extraordinário 313060/SP"),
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
      c("edicao", "Edição", "3", true),
      c("cidade", "Cidade", "Rio de Janeiro", true),
      c("editora", "Editora", "ABNT", true),
    ],
  },
  patente: {
    rotuloDosAutores: "Inventores",
    campos: [
      c("titulo", "Título da invenção"),
      c("numero", "Número da patente", "BR n. PI0600460-1A", true),
    ],
  },
  verbete: {
    rotuloDosAutores: "Autor do verbete (se houver)",
    rotuloDosOrganizadores: "Organizadores do dicionário ou da enciclopédia",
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
    campos: [c("titulo", "Título (para a citação e a ordem da lista)")],
  },
  // Os tipos da 5f-1b-2. Os papéis (a direção, os intérpretes, o destinatário…) e o caso do tipo ainda não
  // têm tela, e ficam como estão ao editar; a 5f-4 os põe na tela.
  "filme-e-video": {
    rotuloDosAutores: "Autores (se houver; o filme entra pelo título)",
    campos: [
      c("titulo", "Título", "Central do Brasil"),
      c("cidade", "Cidade", "Rio de Janeiro", true),
      c("editora", "Produtora ou plataforma", "Riofilme", true),
      c("descricao", "Descrição física", "1 DVD (106 min)"),
      c("canal", "Canal (vídeo na internet)", "Canal do Fulano"),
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
      c("publicacao.titulo", "Revista ou jornal (entrevista publicada)"),
      c("publicacao.cidade", "Cidade da revista", undefined, true),
      c("publicacao.volume", "Volume", undefined, true),
      c("publicacao.numero", "Número", undefined, true),
      c("paginas", "Páginas", undefined, true),
      c("cidade", "Cidade", "Lisboa", true),
      c("editora", "Editora", undefined, true),
      c("descricao", "Descrição física", "1 carta"),
      c("arquivo", "Arquivo ou acervo"),
      c("localNoArquivo", "Lugar no arquivo"),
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

/** Os campos de texto que o tipo usa, na ordem da tela (as notas e o endereço fecham a lista). */
export function camposDoTipo(tipo: TipoDeReferencia): CampoDeTexto[] {
  return [...DESCRICAO_DOS_TIPOS[tipo].campos, CAMPO_DAS_NOTAS, CAMPO_DO_ENDERECO];
}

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
  texto: Record<ChaveDoCampo, string>;
  autores: AutorNoFormulario[];
  /** Livro: os autores são os organizadores. */
  autoresOrganizadores: boolean;
  /** Organizadores do livro (capítulo) ou dos anais (trabalho em evento). */
  organizadores: AutorNoFormulario[];
  data: DataNoFormulario;
  /** "[2019?]", "[201-]": usada quando não se sabe o ano certo. */
  dataIncerta: string;
  acesso: DataNoFormulario;
}

export const pessoaVazia = (): AutorNoFormulario => ({ tipo: "pessoa", sobrenome: "", prenomes: "" });
export const instituicaoVazia = (): AutorNoFormulario => ({ tipo: "instituicao", nome: "" });
const dataVazia = (): DataNoFormulario => ({ ano: "", mes: "", dia: "" });

/** Um formulário em branco. O primeiro tipo da lista vem escolhido. */
export function formularioVazio(tipo: TipoDeReferencia = TIPOS_NO_FORMULARIO[0]): Formulario {
  return {
    tipo,
    texto: Object.fromEntries(CAMPOS_DE_TEXTO.map((k) => [k, ""])) as Record<ChaveDoCampo, string>,
    autores: [pessoaVazia()],
    autoresOrganizadores: false,
    organizadores: [],
    data: dataVazia(),
    dataIncerta: "",
    acesso: dataVazia(),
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
  f.autores = r.autores.length ? r.autores.map(autorNoFormulario) : [pessoaVazia()];
  f.autoresOrganizadores = r.autoresOrganizadores === true;
  f.organizadores = (r.publicacao?.organizadores ?? []).map(autorNoFormulario);
  f.data = dataNoFormulario(r.data);
  f.dataIncerta = r.dataIncerta ?? "";
  f.acesso = dataNoFormulario(r.acesso);
  return f;
}

/**
 * "Novo capítulo deste livro" (5e-4, decisão 22): o formulário de um capítulo novo, já com o que é do
 * livro. Vão o título e o subtítulo do livro, a edição, a cidade, a editora e a data. Os nomes:
 *   - os autores do capítulo ficam sempre por escrever (escolha do Francisco, 02/12/2026: nunca vêm do livro);
 *   - num livro organizado, os nomes do livro vão para os organizadores; num livro de autores, não vão
 *     (seriam escritos com "org." na lista).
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
  return f;
}

// ---------------------------------------------------------------------------
// Do formulário para a referência

export interface ErroDoFormulario {
  /** Onde está o problema: "titulo", "autores.1.sobrenome", "data.ano", "acesso.mes"… ("" é do formulário todo). */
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

function lerData(d: DataNoFormulario, campo: "data" | "acesso", erros: ErroDoFormulario[]): Data | undefined {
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
  ...CAMPOS_DE_TEXTO.filter((k) => !k.includes(".")),
]);

/**
 * Monta a referência do formulário. Devolve os erros em português, um por
 * campo, quando algo não serve. Só entram os campos que o tipo usa: o que
 * sobrou de outro tipo (se a pessoa trocou o tipo ao editar) fica de fora.
 */
export function formularioParaReferencia(f: Formulario, opcoes: OpcoesDoFormulario): ResultadoDoFormulario {
  const erros: ErroDoFormulario[] = [];
  const descricao = DESCRICAO_DOS_TIPOS[f.tipo];
  const usados = camposDoTipo(f.tipo);
  const valor = (chave: ChaveDoCampo) => limpar(f.texto[chave] ?? "");
  const usa = (chave: ChaveDoCampo) => usados.some((u) => u.chave === chave);
  const rotuloDe = (chave: ChaveDoCampo) => usados.find((u) => u.chave === chave)?.rotulo ?? chave;

  const titulo = valor("titulo");
  if (!titulo) erros.push({ campo: "titulo", mensagem: "Escreva o título da obra." });

  const autores = lerAutores(f.autores, "autores", erros);
  const organizadores = descricao.rotuloDosOrganizadores ? lerAutores(f.organizadores, "organizadores", erros) : [];

  const data = lerData(f.data, "data", erros);
  const dataIncerta = escreverDataIncerta(f.dataIncerta);
  if (dataIncerta && !/\d/.test(dataIncerta)) {
    erros.push({ campo: "dataIncerta", mensagem: "Escreva como a norma pede, por exemplo [2019?] ou [201-]." });
  }
  if (dataIncerta && data) {
    erros.push({ campo: "dataIncerta", mensagem: "Use o ano ou a data incerta, não os dois." });
  }
  const acesso = lerData(f.acesso, "acesso", erros);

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
  const publicacao = grupo("publicacao", "titulo", organizadores.length > 0);
  const evento = grupo("evento", "nome", false);

  if (erros.length) return { ok: false, erros };

  const { base } = opcoes;
  // O que o formulário deste tipo não mostra fica como estava, quando o tipo não mudou (5f-1a): a
  // coleção de um livro, os autores do livro de um capítulo, que vêm de fora (5f-2) antes de terem
  // tela (5f-4). Com o tipo trocado, o que é de outro tipo fica de fora, como antes.
  const mesmoTipo = base?.tipo === f.tipo;
  const naoMostrados = new Set(mesmoTipo ? CAMPOS_DE_TEXTO.filter((k) => !k.includes(".") && !usa(k)) : []);
  const resto = Object.fromEntries(Object.entries(base ?? {}).filter(([k]) => (!CHAVES_DO_FORMULARIO.has(k) || naoMostrados.has(k as ChaveDoCampo)) && k !== "id" && k !== "titulo"));
  const referencia: Record<string, unknown> = {
    id: base?.id ?? novoIdDeReferencia(opcoes.existentes, opcoes.sorteio),
    tipo: f.tipo,
    autores,
    titulo,
    ...resto,
  };
  for (const chave of CAMPOS_DE_TEXTO) {
    if (chave.includes(".") || chave === "titulo" || !usa(chave)) continue;
    if (valor(chave)) referencia[chave] = valor(chave);
  }
  if (descricao.rotuloDosAutoresOrganizadores && f.autoresOrganizadores && autores.length) referencia.autoresOrganizadores = true;
  if (data) referencia.data = data;
  if (dataIncerta) referencia.dataIncerta = dataIncerta;
  if (acesso) referencia.acesso = acesso;
  if (evento) referencia.evento = evento;
  if (publicacao) {
    // Do livro ou da revista, o que o formulário não mostra (os autores do livro, 5f-1a) fica como estava.
    const naoMostrado = mesmoTipo && base?.publicacao ? Object.fromEntries(Object.entries(base.publicacao).filter(([k]) => k !== "organizadores" && !usa(`publicacao.${k}` as ChaveDoCampo))) : {};
    referencia.publicacao = { ...naoMostrado, ...publicacao, ...(organizadores.length ? { organizadores } : {}) };
  }

  const conferida = conferirReferencia(referencia);
  if (!conferida) return { ok: false, erros: [{ campo: "", mensagem: "O Apud não conseguiu aceitar esta fonte. Confira os campos." }] };
  return { ok: true, referencia: conferida };
}
