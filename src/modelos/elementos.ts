// A árvore de elementos da versão 2 (decisão 3): cada elemento segue o de cima
// até ser mudado. O Texto é a raiz: tudo herda dele a fonte, o tamanho e a
// entrelinha, inclusive a capa e o número da página.
//
//   Texto
//   ├ Página › Número da página, Cabeçalho (o título curto, etapa 3h)
//   ├ Parágrafo
//   ├ Títulos › Nível 1 (› Título sem número, › Título repetido), Nível 2 … Nível 5
//   ├ Listas · Citação longa · Nota de rodapé · Equações · Teoremas e definições
//   ├ Ilustrações › Figura, Tabela (› Quadro), Identificação, Fonte e nota
//   ├ Lista de referências
//   ├ Abertura › Capa, Folha de rosto, Peças (› Título, Autor…, Data de
//   │             aprovação, Banca), Ficha catalográfica, Página de título
//   │             (› Peças › Título, Autor…), Errata, Folha de aprovação,
//   │             Dedicatória, Epígrafe, Agradecimentos, Resumo (› Palavras-chave),
//   │             Sumário, Listas de ilustrações e siglas (› Ilustrações,
//   │             › Tabelas, › Siglas, › Símbolos), e o guardado: Lombada
//   ├ Depois do texto › Glossário, Apêndice, Anexo, Índice
//   └ Citações e referências
//
// Cada elemento declara as suas propriedades, em quatro grupos (ver tipos.ts).
// As do grupo "norma" guardam o que a norma diz e o Apud ainda não aplica, com
// o nome que a regra tinha no perfil da versão 1 ("resumo, extensão em artigo").
// As de "Citações e referências" vêm da lista única de regras de citação
// (modelos/citacoes.ts, etapa 5a-3), a mesma em qualquer modelo, com os nomes
// da versão 1.
//
// Nada aqui é valor de norma: só o que existe e o tipo de cada coisa. Os
// valores ficam nos modelos (pasta modelos/).

import { ESQUEMA_ABNT, ELEMENTOS_DO_TEXTO } from "../perfis/esquema-abnt";
import type { ListaDoIndice } from "../documento/modelo";
import { REGRAS_DE_CITACAO } from "./citacoes";
import { ESQUEMA_APA } from "../perfis/esquema-apa";
import { normalizar, sugerir } from "../perfis/texto";
import { IDIOMAS_DO_APUD, PALAVRAS_DOS_IDIOMAS } from "./palavras-dos-idiomas";
import { destaque, espacamento, lista, medida, opcao, quantidade, simNao, simNaoOuSoEmArtigo, simNaoOuMenosEmArtigo, texto, type TipoValor } from "../perfis/valores";
import type { DefinicaoDeAtalho, DefinicaoDeElemento, DefinicaoDePropriedade, Grupo } from "./tipos";
import { destaqueOuComoNoTitulo, distanciaLateral, espacoEmBranco, listaOuNenhuma, ou, ouComoNoTexto, recuo, recuoDaLista, recuoDaSubLista, textoOuNenhum, varios } from "./valores";

// ---------------------------------------------------------------------------
// As regras da versão 1 que ficam com o mesmo nome (grupo "norma")

const REGRAS_DA_VERSAO_1 = [...ESQUEMA_ABNT.regras, ...ESQUEMA_APA.regras];

/** O tipo que a regra tinha no perfil da versão 1, para ser conferida do mesmo jeito. */
function tipoDaVersao1(chave: string): TipoValor {
  const tipos = REGRAS_DA_VERSAO_1.filter((d) => d.chave === chave).map((d) => d.tipo);
  if (!tipos.length) throw new Error(`a regra “${chave}” não existe nos perfis da versão 1`);
  return tipos.length === 1 ? tipos[0] : ou(tipos.map((t) => t.descricao).join(" ou "), ...tipos);
}

/** Regras da versão 1 guardadas como "o que a norma diz", com o mesmo nome e o mesmo tipo. */
const daNorma = (...chaves: string[]): DefinicaoDePropriedade[] => chaves.map((nome) => ({ nome, tipo: tipoDaVersao1(nome), grupo: "norma" }));

/**
 * As regras de Citações e referências: a lista única (modelos/citacoes.ts,
 * etapa 5a-3), a mesma em qualquer modelo. Até a 5a-2, eram as seções de
 * citações e referências dos dois perfis da versão 1.
 */
const regrasDeCitacao = (): DefinicaoDePropriedade[] => REGRAS_DE_CITACAO.map((r) => ({ nome: r.nome, tipo: r.tipo, grupo: "citações" }));

// ---------------------------------------------------------------------------
// Ajudas para escrever a árvore

const p = (nome: string, tipo: TipoValor, grupo: Grupo, reservada = false): DefinicaoDePropriedade =>
  reservada ? { nome, tipo, grupo, reservada } : { nome, tipo, grupo };

const aparencia = (nome: string, tipo: TipoValor) => p(nome, tipo, "aparência");
const montagem = (nome: string, tipo: TipoValor) => p(nome, tipo, "montagem");
const opcoes = (nome: string, tipo: TipoValor) => p(nome, tipo, "opções");
/** Se o elemento existe no modelo (a capa existe na ABNT; na APA, não). */
const existe = () => opcoes("existe", simNao());

const ALINHAMENTOS = ["à esquerda", "justificado", "centralizado", "à direita"];
/** 3n-2a: onde fica a identificação da ilustração, e o alinhamento dela e o da fonte. */
export const LUGARES_DA_IDENTIFICACAO = ["em cima", "embaixo"] as const;
/**
 * R26b: a letra das partes de uma figura. A maiúscula é dita por extenso: "a" e "A" seriam o mesmo valor, porque as
 * opções se comparam sem olhar as maiúsculas.
 */
export const LETRAS_DAS_PARTES = ["(a)", "a)", "a", "A maiúscula"] as const;
export const LISTAS_DE_ILUSTRACOES = ["uma só", "uma para cada espécie"] as const;
export const ALINHAMENTOS_DA_LEGENDA = ["à esquerda", "centralizado", "à direita"] as const;

/**
 * O sinal que cada separador escreve, com os espaços. Desde a 3n-2b (decisão A
 * do Francisco, 08/12/2026), o nome bate com o caractere: "travessão" escreve
 * o travessão (—, U+2014), como no apêndice da NBR 14724:2024 (4.2.3.3), e
 * "meia-risca" escreve a meia-risca (–, U+2013), como na identificação das
 * ilustrações (5.8). Até a 3n-2a, "travessão" escrevia a meia-risca: a cópia
 * do modelo e os ajustes dos arquivos antigos passam a "meia-risca"
 * (modelos/arquivo.ts, separadoresDaVersao43), e o PDF deles sai igual.
 */
export const SINAIS_DOS_SEPARADORES: Readonly<Record<string, string>> = { travessão: " — ", "meia-risca": " – ", hífen: " - ", ponto: ". ", "dois-pontos": ": ", barra: " | " };

/** Entre "APÊNDICE A" e o título, quando o título vem na mesma linha. */
export const SEPARADORES_DA_PARTE = ["travessão", "meia-risca", "hífen", "ponto", "dois-pontos"] as const;
/**
 * 3n-2b (decisão 38, item 4): no apêndice e no anexo, as maiúsculas do título
 * sem número (as do nível 1, com "maiúsculas sozinho") valem no título todo
 * ("APÊNDICE A — ROTEIRO DA ENTREVISTA", como o exemplo da NBR 14724:2024,
 * 4.2.3.3) ou só no rótulo, que sai como o modelo o escreve ("APÊNDICE A —
 * Roteiro da entrevista", como o manual da Univali).
 */
export const MAIUSCULAS_DA_PARTE = ["no título todo", "só no rótulo"] as const;

/** 3n-2b (ideia 20): os níveis do sumário que têm um destaque próprio. */
/** 3n-2b: a regra do título de cada índice, pela lista que o bloco monta. */
export const TITULOS_DO_INDICE: Readonly<Record<ListaDoIndice, string>> = { todos: "título do índice geral", assuntos: "título dos assuntos", nomes: "título dos nomes" };
/** 3n-2b (NBR 6034:2004): as páginas seguidas do índice, juntas com hífen ("23-27") ou uma por uma. */
export const PAGINAS_SEGUIDAS = ["juntas", "uma por uma"] as const;
export const NIVEIS_DO_SUMARIO = [1, 2, 3, 4, 5] as const;
/**
 * 3n-2b (ideia 20): as entradas do sumário. Alinhadas: os títulos começam
 * todos na mesma coluna, depois do número mais longo (NBR 6027:2012, como
 * hoje). Recuadas: cada nível entra um recuo a mais que o de cima.
 */
export const ENTRADAS_DO_SUMARIO = ["alinhadas pelo número mais longo", "recuadas por nível"] as const;

/** Entre "Figura 1" e o título, na identificação das ilustrações. */
export const SEPARADORES_DA_IDENTIFICACAO = ["travessão", "meia-risca", "hífen", "ponto", "dois-pontos", "barra"] as const;
/** Entre o termo do glossário e a definição. */
export const SEPARADORES_DO_TERMO = ["dois-pontos", "travessão", "meia-risca", "ponto"] as const;

/** 3n-1b (decisão 38, item 3): o subtítulo na linha do título, depois de dois-pontos, ou na linha de baixo. */
export const LUGARES_DO_SUBTITULO = ["na mesma linha", "na linha de baixo"] as const;
/** 3n-1b (decisão 38, item 6): a função e a instituição de cada membro da banca, na linha do nome ou na de baixo. */
export const LUGARES_NA_BANCA = ["na linha do nome", "na linha de baixo"] as const;

/** Entre o nome do membro da banca e a função dele ("Prof. Dr. João Silva – Orientador"). */
export const SEPARADORES_DA_FUNCAO = ["travessão", "meia-risca", "hífen", "vírgula", "entre parênteses"] as const;

/** A ordem dos pares da lista de siglas e da de símbolos no PDF. */
export const ORDENS_DA_LISTA = ["alfabética", "como a pessoa escreveu"] as const;

/** Os valores da página nova dos títulos (e da lista de referências). */
export const PAGINA_NOVA = ["não", "sim", "menos em artigo"] as const;

/**
 * Onde ficam as listas de referências (5d-1b): uma no fim do trabalho, ou uma no fim de cada capítulo, com tudo o que ele cita.
 * R27o-8: ou uma em cada bloco "Lista de referências", só com as obras que ainda não saíram numa lista de antes.
 */
export const LUGAR_DAS_LISTAS = ["no fim do trabalho", "ao fim de cada capítulo", "uma em cada bloco de lista"] as const;
/** R27o-8: nos sistemas numéricos, o número da obra que só uma tabela ou uma figura cita: o do lugar dela, ou depois das que o texto cita. */
export const OBRAS_SO_EM_TABELAS_E_FIGURAS = ["na ordem em que aparecem", "depois das do texto"] as const;

/**
 * A ordem das referências na lista (5d-3, pedido do Francisco, 02/12/2026):
 * como o estilo CSL manda (a de antes), alfabética (pelo texto da referência,
 * como sai) ou pelo ano. Em qualquer uma, as obras do mesmo autor e ano seguem
 * as letras 2020a e 2020b das citações. Desde a 14a, "pela ordem em que
 * aparecem no texto" (a do sistema numérico, que a usa sempre: citacoes/numerico.ts).
 */
export const ORDENS_DAS_REFERENCIAS = ["como o estilo manda", "alfabética", "pelo ano, da mais antiga", "pelo ano, da mais nova", "pela ordem em que aparecem no texto"] as const;
export type OrdemDasReferencias = (typeof ORDENS_DAS_REFERENCIAS)[number];

/**
 * A numeração das notas de rodapé (14d-2, ideia 23 da decisão 37): contínua no
 * trabalho todo (NBR 10520:2023), recomeça a cada capítulo (a cada título de
 * nível 1 do texto) ou a cada página.
 */
export const NUMERACOES_DAS_NOTAS = { continua: "contínua no trabalho todo", capitulo: "recomeça a cada capítulo", pagina: "recomeça a cada página" } as const;

/**
 * Onde as notas saem (14d-2, escolha 3 do Francisco): no pé da página, no fim
 * de cada capítulo (antes do título de nível 1 seguinte) ou no fim do trabalho
 * (antes da lista de referências), com o título "título das notas de fim".
 */
export const LUGARES_DAS_NOTAS = { pe: "no pé da página", capitulo: "no fim de cada capítulo", trabalho: "no fim do trabalho" } as const;

/** Os papéis (etapa 3k-1a). O Carta é só o tamanho: 21,59 × 27,94 cm (8,5 × 11 polegadas). */
export const PAPEIS = ["A4", "Carta"] as const;
export type Papel = (typeof PAPEIS)[number];

/** A impressão: só um lado da folha ou os dois (frente e verso). */
export const IMPRESSOES = ["só frente", "frente e verso"] as const;
/** 3n-1a: a contagem e o lado da numeração das linhas. */
export const CONTAGENS_DAS_LINHAS = ["contínua", "a cada página"] as const;
export const LADOS_DAS_LINHAS = ["esquerdo", "direito"] as const;
/** R27o-8: as linhas se contam do texto em diante, ou desde a primeira página (o título, os autores e o resumo), sem a capa e as outras folhas. */
export const COMECOS_DAS_LINHAS = ["no texto", "na primeira página"] as const;
/** O número da página na folha da frente (R27o-8: "nenhum" o tira de todas; a contagem continua, e o sumário a mostra). */
export const SEM_NUMERO_DA_PAGINA = "nenhum";
export const POSICOES_DO_NUMERO_DA_PAGINA = ["canto superior direito", "canto inferior direito", "centro inferior", SEM_NUMERO_DA_PAGINA] as const;
/** 3n-1a: o texto em uma ou duas colunas. */
export const COLUNAS_DO_TEXTO = ["uma", "duas"] as const;
/** 3n-1a: onde a imagem de fundo do modelo (o papel timbrado, a moldura) aparece, e o tamanho dela. */
export const ONDE_VAI_A_IMAGEM_DE_FUNDO = ["em nenhuma página", "todas as páginas", "só a capa", "só as páginas do texto"] as const;
export const TAMANHOS_DA_IMAGEM_DE_FUNDO = ["a página inteira", "dentro das margens"] as const;

/**
 * Os algarismos da numeração das páginas e dos títulos, só entre as formas que
 * o Word também tem (decimal, romano e letra).
 */
export const ALGARISMOS_DA_PAGINA = ["arábicos", "romanos minúsculos", "romanos maiúsculos"] as const;

/** A forma do número dos títulos: 1, I ou A (o Word tem as três). */
export const FORMAS_DO_NUMERO_DO_TITULO = ["arábicos", "romanos", "letras"] as const;

/** Como a data aparece nas peças: "30 de novembro de 2026" ou "30/11/2026". */
export const FORMATOS_DA_DATA = ["por extenso", "numérico"] as const;

/** De onde o número das figuras e tabelas parte: a contagem do trabalho todo ou a de cada capítulo (Figura 2.1). */
export const NUMERACOES_DAS_ILUSTRACOES = ["sequência", "por capítulo"] as const;

/** R27a-2: o recuo do parágrafo logo depois de uma equação. */
export const RECUOS_DEPOIS_DA_EQUACAO = ["sem recuo quando começa com letra minúscula", "sempre com recuo", "sempre sem recuo"] as const;

/** R27a-1: o número da equação entre parênteses ou colchetes, e o que a referência cruzada escreve. */
export const FORMAS_DO_NUMERO_DA_EQUACAO = ["(1)", "[1]"] as const;
export const FORMAS_NA_REFERENCIA_DA_EQUACAO = ["equação 3", "equação (3)", "Eq. 3", "Eq. (3)"] as const;
/** R27o-3: o que a referência cruzada escreve para uma figura, uma tabela e uma seção. Abreviada, a palavra vai por inteiro no começo da frase. Duas opções nunca mudam só na maiúscula: no programa todo, um valor é o mesmo com ou sem ela. */
export const FORMAS_NA_REFERENCIA_DA_FIGURA = ["Figura 2", "Fig. 2"] as const;
export const FORMAS_NA_REFERENCIA_DA_TABELA = ["Tabela 1", "Tab. 1"] as const;
export const FORMAS_NA_REFERENCIA_DA_SECAO = ["seção 2.1", "Seção 2.1, com maiúscula", "Sec. 2.1"] as const;
/** R27o-3: o espaço antes, depois e entre as linhas das equações: o do Apud, ou o do LaTeX (menor quando a linha de cima é curta). */
export const ESPACOS_DAS_EQUACOES = ["padrão", "como no LaTeX"] as const;
/** R27o-3: as linhas da legenda depois da primeira: debaixo do rótulo ("Figura 1") ou debaixo do título. */
export const LINHAS_DA_LEGENDA = ["na margem", "sob o título"] as const;
export const DESTAQUES_DO_CABECALHO = ["normal", "negrito"] as const;

/** R27c: a contagem dos enunciados (teorema, definição, demonstração), os que não levam número e a forma do rótulo e do texto. */
export const CONTAGENS_DOS_ENUNCIADOS = ["uma só para todos", "cada tipo com a sua"] as const;
export const NOME_DO_OUTRO_ENUNCIADO = "Outro nome";
export const TIPOS_DE_ENUNCIADO = ["Teorema", "Lema", "Corolário", "Proposição", "Definição", "Exemplo", "Observação", "Demonstração", NOME_DO_OUTRO_ENUNCIADO] as const;
export const TEXTOS_DO_TEOREMA = ["itálico", "normal"] as const;
/** R27d-1: como as palavras do código de programação se destacam, na tela, no PDF e no Word. */
export const DESTAQUES_DO_CODIGO = ["negrito e itálico", "colorido", "nenhum"] as const;
/** R27d-2: onde um bloco do algoritmo acaba: só o traço ao lado dele, ou a palavra "fim", que o programa escreve no idioma do trabalho. */
export const FINS_DOS_BLOCOS = ["só o traço", "escrito"] as const;
export const DEPOIS_DO_NUMERO_DO_ENUNCIADO = ["ponto", "travessão", "nada"] as const;
export const SINAIS_DO_FIM_DA_DEMONSTRACAO = ["□", "■", "C.Q.D."] as const;
export const FINS_DA_DEMONSTRACAO = [...SINAIS_DO_FIM_DA_DEMONSTRACAO, "nada"] as const;

/** Como as afiliações saem na folha (etapa 3k-1b): a lista embaixo dos autores, com os números (APA), ou as notas de rodapé, com asterisco (ABNT, NBR 6022). */
export const FORMAS_DAS_AFILIACOES = ["lista com números", "nota de rodapé"] as const;

/** Quando a lista das afiliações leva os números: só quando os autores têm afiliações diferentes (APA 7) ou sempre. */
export const QUANDO_NUMERAR_AS_AFILIACOES = ["quando as afiliações dos autores são diferentes", "sempre"] as const;

/** Onde o sobrenome do autor aparece no cabeçalho (MLA: "Silva 3", etapa 3k-1b). */
export const SOBRENOME_NO_CABECALHO = ["não", "antes do número"] as const;

/** "espaço antes e depois: 1 linha" escreve as duas propriedades. */
const espacoAntesEDepois: DefinicaoDeAtalho = {
  nome: "espaço antes e depois",
  tipo: espacoEmBranco(),
  expandir: (_v, t) => [
    ["espaço antes", t],
    ["espaço depois", t],
  ],
};

const IDIOMAS = IDIOMAS_DO_APUD.map((i) => i.noModelo);

/**
 * As peças da capa e da folha de rosto (etapa 3c), como se escrevem no modelo,
 * e o dado do trabalho de cada uma. O id do elemento de cada peça é
 * "abertura.pecas." + a chave (abertura.pecas.autor...).
 */
export const PECAS_DA_FOLHA = {
  instituição: "instituicao",
  curso: "curso",
  autor: "autores",
  título: "titulo",
  subtítulo: "subtitulo",
  natureza: "natureza",
  orientador: "orientador",
  disciplina: "disciplina",
  cidade: "cidade",
  ano: "ano",
  // Etapa 3h: as peças da página de título da APA.
  afiliação: "afiliacao",
  "data de entrega": "dataDeEntrega",
  "nota do autor": "notaDoAutor",
  // Etapa 3j: as peças da folha de aprovação.
  "data de aprovação": "dataDeAprovacao",
  banca: "banca",
  // 3n-1b (decisão 38, itens 2 e 9): a folha de aprovação da faculdade e o artigo em ABNT.
  "área de concentração": "areaDeConcentracao",
  "datas de submissão e aprovação": "datasDeSubmissaoEAprovacao",
  "título em outro idioma": "tituloEmOutroIdioma",
  "identificação e disponibilidade": "identificacaoEDisponibilidade",
} as const;
const NOMES_DAS_PECAS = Object.keys(PECAS_DA_FOLHA);

/** R27o-4: a linha das logos, na margem do texto ou mais perto da beira da folha (com a "distância da beira"). */
export const LUGARES_DAS_LOGOS = ["na margem do texto", "mais perto da beira"] as const;
/** R27o-4: o alinhamento da autoria da epígrafe. */
export const ALINHAMENTOS_DA_AUTORIA = ["à esquerda", "centralizado", "à direita"] as const;
/** R27o-4: a figura fica onde está no texto, ou vai para o alto ou o pé de uma página, onde couber melhor. */
export const LUGARES_DA_FIGURA = ["onde está no texto", "onde couber melhor"] as const;
/** R27o-7: as figuras saem no texto, todas no fim (depois das referências), ou só as legendas delas no fim, sem as imagens. */
export const LUGARES_DAS_FIGURAS_NO_TRABALHO = ["no texto", "no fim do trabalho", "só as legendas no fim"] as const;
export const LUGARES_DAS_TABELAS_NO_TRABALHO = ["no texto", "no fim do trabalho"] as const;
/** R27o-7: a tabela que cabe numa página fica inteira nela, ou se parte onde a página acabar. */
export const TABELAS_CURTAS = ["inteira numa página", "pode se partir"] as const;
/** R27o-7: a nota vem embaixo da figura ou da tabela, ou logo depois do título, na mesma linha (a legenda corrida). */
export const LUGARES_DA_NOTA = ["na linha de baixo", "na linha do título"] as const;

/** O elemento de cada peça: os dados, mais a logo e o texto a mais. */
const ELEMENTOS_DAS_PECAS: { chave: string; nome: string; descricao: string; propriedades?: DefinicaoDePropriedade[] }[] = [
  { chave: "logo", nome: "Logo", descricao: "A logo da instituição, uma imagem do trabalho.", propriedades: [
      aparencia("largura", medida("cm", 1, 16)),
      // R27o-4: a segunda logo que o modelo traz, ao lado da primeira, com a largura dela; e a linha das logos mais perto da beira da folha.
      aparencia("largura da segunda logo", medida("cm", 1, 16)),
      aparencia("lugar das logos", opcao(...LUGARES_DAS_LOGOS)),
      aparencia("distância da beira", medida("cm", 0, 5)),
    ],
  },
  { chave: "instituicao", nome: "Instituição", descricao: "O nome da instituição." },
  { chave: "curso", nome: "Curso", descricao: "O curso (ou o departamento)." },
  { chave: "autor", nome: "Autor", descricao: "Os nomes de quem escreveu, um por linha." },
  {
    chave: "titulo",
    nome: "Título",
    descricao: "O título do trabalho. Seguido do subtítulo, sai com ele, depois de dois-pontos: na mesma linha ou na linha de baixo.",
    // 3n-1b (decisão 38, item 3): "TÍTULO:" numa linha e o subtítulo na seguinte (a Univali e muitos manuais).
    propriedades: [montagem("subtítulo", opcao(...LUGARES_DO_SUBTITULO))],
  },
  { chave: "subtitulo", nome: "Subtítulo", descricao: "O subtítulo do trabalho." },
  {
    chave: "natureza",
    nome: "Natureza",
    descricao: "A frase da natureza do trabalho.",
    propriedades: daNorma("folha de rosto, posição da natureza"),
  },
  { chave: "orientador", nome: "Orientador", descricao: "O nome de quem orienta, depois do rótulo da folha de rosto." },
  { chave: "disciplina", nome: "Disciplina", descricao: "A disciplina do trabalho." },
  { chave: "cidade", nome: "Cidade", descricao: "A cidade da instituição." },
  { chave: "ano", nome: "Ano", descricao: "O ano de entrega." },
  {
    chave: "afiliacao",
    nome: "Afiliação",
    descricao:
      "O curso (ou o departamento) e a instituição, numa linha; com várias afiliações, uma por linha, ligadas aos autores pelos números (APA) ou pelas notas de rodapé com asterisco (ABNT).",
    // Etapa 3k-1b: a forma das afiliações. Os números (ou os asteriscos) vão também nos autores da mesma folha.
    propriedades: [montagem("forma", opcao(...FORMAS_DAS_AFILIACOES)), montagem("números", opcao(...QUANDO_NUMERAR_AS_AFILIACOES))],
  },
  { chave: "dataDeEntrega", nome: "Data de entrega", descricao: "A data de entrega, por extenso." },
  {
    chave: "notaDoAutor",
    nome: "Nota do autor",
    descricao: "A nota do autor da APA: o rótulo e os parágrafos (ORCID, vínculo, declarações, contato), no alinhamento e com o recuo do texto.",
    propriedades: [montagem("rótulo", texto()), montagem("destaque do rótulo", destaque())],
  },
  {
    chave: "dataDeAprovacao",
    nome: "Data de aprovação",
    descricao: "A data em que o trabalho foi aprovado, depois do rótulo (e, se pedir, da cidade). Sem a data, sai o espaço para preencher à mão.",
    // 3n-1b (decisão 38, item 2): "Balneário Camboriú, 10 de outubro de 2020".
    propriedades: [montagem("rótulo", textoOuNenhum()), montagem("sem data", textoOuNenhum()), montagem("cidade antes da data", simNao())],
  },
  {
    chave: "banca",
    nome: "Banca",
    descricao:
      "A banca examinadora: o rótulo e, para cada membro, a linha da assinatura e, embaixo dela, a titulação e o nome, com a função e a instituição na mesma linha ou na de baixo.",
    propriedades: [
      montagem("rótulo", textoOuNenhum()),
      montagem("destaque do rótulo", destaque()),
      aparencia("largura da linha", medida("cm", 3, 16)),
      aparencia("espaço para a assinatura", espacoEmBranco()),
      montagem("separador da função", opcao(...SEPARADORES_DA_FUNCAO)),
      montagem("função do orientador", textoOuNenhum()),
      // R27o-4: a função de quem coorienta e a letra da titulação e do nome de cada membro.
      montagem("função do coorientador", textoOuNenhum()),
      montagem("destaque do nome", destaque()),
      // 3n-1b (decisão 38, item 6): "Prof. Dr. Pedro Alves – UNIVALI" e, embaixo, "Orientador".
      montagem("função", opcao(...LUGARES_NA_BANCA)),
      montagem("instituição", opcao(...LUGARES_NA_BANCA)),
    ],
  },
  {
    chave: "areaDeConcentracao",
    nome: "Área de concentração",
    descricao: "A área de concentração (NBR 14724), depois do rótulo, numa linha própria.",
    propriedades: [montagem("rótulo", textoOuNenhum())],
  },
  {
    chave: "datasDeSubmissaoEAprovacao",
    nome: "Datas de submissão e aprovação",
    descricao: "As datas em que o artigo foi submetido e aprovado (NBR 6022), uma por linha, cada uma depois do rótulo.",
    propriedades: [montagem("rótulo da submissão", textoOuNenhum()), montagem("rótulo da aprovação", textoOuNenhum())],
  },
  {
    chave: "tituloEmOutroIdioma",
    nome: "Título em outro idioma",
    descricao: "O título do trabalho nos idiomas dos resumos (NBR 6022), logo abaixo do título. Com esta peça na folha, o resumo não repete o título.",
  },
  {
    chave: "identificacaoEDisponibilidade",
    nome: "Identificação e disponibilidade",
    descricao: "O endereço, o DOI e o que mais disser onde o artigo está disponível (NBR 6022).",
  },
  { chave: "texto", nome: "Texto a mais", descricao: "Um texto escrito só nesta folha (por exemplo, o programa de pós-graduação ou o volume)." },
];

/** Onde a peça fica na largura da página. "Do meio para a direita": como a natureza na folha de rosto (NBR 14724). */
export const POSICOES_DA_PECA = ["à esquerda", "centralizada", "à direita", "do meio para a direita"] as const;

/** Onde a ficha catalográfica fica na página dela (etapa 3h). */
export const POSICOES_DA_FICHA = ["no pé da página", "no meio da página", "no alto da página"] as const;

/** Quando o cabeçalho mostra o título curto (APA: só no modo profissional). */
export const TITULO_CURTO_NO_CABECALHO = ["não", "só no modo profissional", "sempre"] as const;

/** Onde fica o Meio, entre o Topo e o Pé: dividindo por igual o espaço que sobra, ou mais perto de um deles. */
export const POSICOES_DO_MEIO = ["no meio", "mais para cima", "mais para baixo"] as const;
/** 3n-1b (ideia 17): o lugar da dedicatória e da epígrafe na folha. A ABNT: embaixo, recuada à direita. */
export const POSICOES_DA_FOLHA_CURTA = ["em cima", "no meio", "embaixo", "embaixo, recuada à direita"] as const;
// A página de título aceita também todas as peças da capa (paridade entre as normas: um modelo pode pô-las de início).
const CAMPOS_DA_PAGINA_DE_TITULO = [
  "título",
  "autor",
  "autores",
  "departamento e universidade",
  "afiliação",
  "código e nome da disciplina",
  "professor",
  "data de entrega",
  "nota do autor",
  "título curto",
  "instituição",
  "curso",
  "subtítulo",
  "natureza",
  "orientador",
  "disciplina",
  "cidade",
  "ano",
];

/**
 * O que as faixas de uma folha podem pedir: as peças dos dados do trabalho e,
 * desde a 4a-4, a "logo" da instituição que o modelo traz (decisão 5; sem logo
 * no modelo, a peça não sai).
 */
export const PECA_DA_LOGO = "logo";
/** R27o-4: a segunda logo do modelo, na linha da primeira quando as duas estão seguidas. */
export const PECA_DA_SEGUNDA_LOGO = "segunda logo";
const NOMES_NAS_FAIXAS = [PECA_DA_LOGO, PECA_DA_SEGUNDA_LOGO, ...NOMES_DAS_PECAS];

/** As três faixas de uma folha com peças e o lugar do Meio entre o Topo e o Pé. */
function faixasDaFolha(): DefinicaoDePropriedade[] {
  return [
    montagem("peças do topo", listaOuNenhuma(NOMES_NAS_FAIXAS)),
    montagem("peças do meio", listaOuNenhuma(NOMES_NAS_FAIXAS)),
    montagem("peças do pé", listaOuNenhuma(NOMES_NAS_FAIXAS)),
    aparencia("posição do meio", opcao(...POSICOES_DO_MEIO)),
  ];
}

// ---------------------------------------------------------------------------
// A árvore

export const ELEMENTOS: readonly DefinicaoDeElemento[] = [
  {
    id: "texto",
    nome: "Texto",
    descricao: "A raiz de tudo: a fonte, o tamanho e o espaço que todo elemento segue até ser mudado.",
    propriedades: [
      aparencia("fonte", texto()),
      aparencia("tamanho", medida("pt", 6, 72)),
      aparencia("entrelinha", espacamento()),
      aparencia("alinhamento", opcao(...ALINHAMENTOS)),
      aparencia("recuo da primeira linha", recuo()),
      aparencia("recuo à esquerda", medida("cm", 0, 10)),
      aparencia("destaque", destaque()),
      aparencia("espaço antes", espacoEmBranco()),
      aparencia("espaço depois", espacoEmBranco()),
      // Etapa 3k-1a: a hifenização é uma escolha só, do trabalho inteiro, e não de um bloco. Desde a R23, só o texto
      // justificado se parte.
      opcoes("hifenização", simNao()),
      ...daNorma(
        "fonte menor",
        "fonte menor, onde",
        "espaço simples, onde",
        "entrelinhas, vale para",
        "siglas, primeira vez",
        "texto, divisão",
        "introdução, desenvolvimento e conclusão",
      ),
    ],
    atalhos: [
      {
        nome: "fonte e tamanho",
        tipo: fonteETamanho(),
        expandir: (_v, t) => {
          const m = t.match(/^(.*?)\s+(\d+(?:,\d+)?)\s*pt$/)!;
          return [
            ["fonte", m[1]],
            ["tamanho", `${m[2]} pt`],
          ];
        },
      },
      espacoAntesEDepois,
    ],
  },
  {
    id: "pagina",
    nome: "Página",
    pai: "texto",
    descricao: "O papel, as margens, as colunas, a numeração das linhas e a imagem de fundo.",
    propriedades: [
      opcoes("margem superior", medida("cm", 0.5, 6)),
      opcoes("margem inferior", medida("cm", 0.5, 6)),
      opcoes("margem esquerda", medida("cm", 0.5, 6)),
      opcoes("margem direita", medida("cm", 0.5, 6)),
      // Etapa 3k-1a: o papel vale de verdade. O Carta é só o tamanho da página
      // (21,59 × 27,94 cm); nenhuma regra depende de outra coisa dele.
      opcoes("papel", opcao(...PAPEIS)),
      // Frente e verso: com "frente e verso", a margem esquerda é a interna (do lado
      // da encadernação) e a direita é a externa; no verso elas trocam de lado
      // ("margens, inverter no verso"). O número da página e o começo das seções
      // primárias têm as regras deles (Número da página, Nível 1).
      opcoes("impressão", opcao(...IMPRESSOES)),
      opcoes("margens, inverter no verso", simNao()),
      // 3n-1a (ideia 4): a numeração das linhas, do texto em diante (a Abertura e as notas não levam número).
      opcoes("numeração das linhas", simNao()),
      // R27o-8: ou desde o título do artigo.
      opcoes("numeração das linhas, começa", opcao(...COMECOS_DAS_LINHAS)),
      opcoes("numeração das linhas, contagem", opcao(...CONTAGENS_DAS_LINHAS)),
      opcoes("numeração das linhas, lado", opcao(...LADOS_DAS_LINHAS)),
      // 3n-1a (ideia 36): o texto em duas colunas, do texto em diante; a Abertura que fica no alto da
      // primeira página (o artigo) sai em largura cheia.
      opcoes("colunas", opcao(...COLUNAS_DO_TEXTO)),
      opcoes("espaço entre as colunas", medida("cm", 0.2, 3)),
      // 3n-1a (ideia 25): a imagem de fundo do modelo (o papel timbrado, a moldura da capa), atrás do texto.
      // A imagem fica no modelo, como a logo; aqui, onde ela aparece e o tamanho.
      opcoes("imagem de fundo", opcao(...ONDE_VAI_A_IMAGEM_DE_FUNDO)),
      opcoes("imagem de fundo, tamanho", opcao(...TAMANHOS_DA_IMAGEM_DE_FUNDO)),
      ...daNorma("papel, cor do texto", "papel, cor nas ilustrações"),
    ],
    atalhos: [
      {
        nome: "margens",
        tipo: medida("cm", 0.5, 6),
        expandir: (_v, t) => [
          ["margem superior", t],
          ["margem inferior", t],
          ["margem esquerda", t],
          ["margem direita", t],
        ],
      },
    ],
  },
  {
    id: "pagina.numero",
    nome: "Número da página",
    pai: "pagina",
    descricao: "Onde o número aparece, a que distância das bordas e desde que folha conta.",
    propriedades: [
      opcoes("posição", opcao(...POSICOES_DO_NUMERO_DA_PAGINA)),
      opcoes("distância vertical", medida("cm", 0, 5)),
      opcoes("distância lateral", distanciaLateral()),
      opcoes("contar desde", opcao("capa", "folha de rosto")),
      opcoes("mostrar desde", opcao("primeira página contada", "primeira folha do texto")),
      // Frente e verso: o número do verso (página par) fica do outro lado. A distância
      // do alto ou do pé é a mesma da página da frente.
      opcoes("página no verso, posição do número", opcao("canto superior esquerdo", "canto inferior esquerdo", "centro inferior")),
      ...daNorma("numeração de página, algarismos", "número de página, desde"),
    ],
    atalhos: [
      {
        nome: "distância das bordas",
        tipo: medida("cm", 0, 5),
        expandir: (_v, t) => [
          ["distância vertical", t],
          ["distância lateral", t],
        ],
      },
    ],
  },
  // Etapa 3k-1a: a numeração das páginas como uma lista de partes. Cada parte
  // tem os algarismos, a contagem, se o número aparece (mostrar desde, acima) e
  // o lado e a distância (os do Número da página, que a parte pode mudar). No
  // Word, cada parte é uma seção (partesDaNumeracao, em forma/pagina.ts).
  {
    id: "pagina.numero.antesDoTexto",
    nome: "Antes do texto",
    pai: "pagina.numero",
    descricao: "As páginas antes do texto (capa, folha de rosto, resumo, sumário): os algarismos do número, quando ele aparece.",
    propriedades: [opcoes("algarismos", opcao(...ALGARISMOS_DA_PAGINA))],
  },
  {
    id: "pagina.numero.texto",
    nome: "No texto",
    pai: "pagina.numero",
    descricao: "As páginas do texto em diante (inclui referências, apêndices e anexos): os algarismos e se a contagem recomeça em 1.",
    propriedades: [opcoes("algarismos", opcao(...ALGARISMOS_DA_PAGINA)), opcoes("contagem", opcao("continua", "recomeça em 1"))],
  },
  {
    id: "pagina.cabecalho",
    nome: "Cabeçalho",
    pai: "pagina",
    descricao:
      "O título curto no alto de cada página, do lado oposto ao número (APA profissional), o título do capítulo em que a página está e o sobrenome do autor junto do número (MLA). A letra e o tamanho vêm do Texto; a altura, do Número da página.",
    propriedades: [
      opcoes("título curto", opcao(...TITULO_CURTO_NO_CABECALHO)),
      aparencia("posição", opcao("à esquerda", "centralizado")),
      // Etapa 3k-1b, preparado para o MLA: o sobrenome do autor junto do número ("Silva 3"), do mesmo lado.
      opcoes("sobrenome do autor", opcao(...SOBRENOME_NO_CABECALHO)),
      // 3n-1a (ideia 21): o título do capítulo (nível 1) em que a página está, depois do título curto.
      opcoes("título da seção", simNao()),
    ],
  },
  {
    id: "paragrafo",
    nome: "Parágrafo",
    pai: "texto",
    descricao: "O corpo do texto.",
    propriedades: [...daNorma("espaço extra entre parágrafos")],
  },
  {
    id: "titulos",
    nome: "Títulos",
    pai: "texto",
    descricao: "Os títulos das seções, em cinco níveis.",
    propriedades: [
      aparencia("posição", opcao("à esquerda", "centralizado", "com recuo")),
      opcoes("texto depois", opcao("parágrafo novo", "na mesma linha")),
      opcoes("final na mesma linha", opcao("ponto", "nenhum")),
      // Etapa 2 (decisão 10): o Apud numera (1, 1.1, 1.1.1), aplica o
      // "maiúsculas" do destaque às letras que a pessoa escreveu e começa o
      // título numa página nova. Cada título pode desligar com "só este".
      opcoes("numerar sozinho", simNao()),
      opcoes("maiúsculas sozinho", simNao()),
      // "menos em artigo": a NBR 14724 pede página nova a cada seção primária,
      // mas o artigo (NBR 6022) não.
      opcoes("página nova", opcao(...PAGINA_NOVA)),
      // Etapa 3k-1a: a forma do número, só entre as que o Word tem (decimal, romano
      // e letra, com ou sem ponto depois). Vale para o número do nível 1; os
      // outros níveis seguem em algarismos arábicos (I.1, I.1.1).
      opcoes("forma do número", opcao(...FORMAS_DO_NUMERO_DO_TITULO)),
      opcoes("ponto depois do número", simNao()),
      // R27o-3: o que a referência cruzada escreve; vale para todos os títulos.
      montagem("na referência", opcao(...FORMAS_NA_REFERENCIA_DA_SECAO)),
      ...daNorma(
        "títulos, números",
        "títulos, níveis",
        "títulos, entre número e título",
        "títulos, linhas seguintes",
        "títulos, numeração",
        "títulos, maiúsculas",
      ),
    ],
  },
  ...([1, 2, 3, 4, 5] as const).map(
    (n): DefinicaoDeElemento => ({
      id: `titulos.nivel${n}`,
      nome: `Nível ${n}`,
      pai: "titulos",
      descricao: `Os títulos de nível ${n}.`,
      // Etapa 3k-1a: em frente e verso, a seção primária começa numa página ímpar (a da frente).
      propriedades: n === 1 ? [opcoes("seção primária, em frente e verso", opcao("página ímpar", "qualquer página"))] : [],
    }),
  ),
  {
    id: "titulos.semNumero",
    nome: "Título sem número",
    pai: "titulos.nivel1",
    descricao: "Os rótulos que o programa escreve (RESUMO, SUMÁRIO, REFERÊNCIAS...): seguem o nível 1.",
    propriedades: daNorma("títulos sem número, destaque", "títulos sem número, onde", "sem título nem número", "rótulos de seção, destaque"),
  },
  {
    id: "titulos.repetido",
    nome: "Título repetido",
    pai: "titulos.nivel1",
    descricao: "O título do trabalho no começo do texto de um trabalho novo (APA).",
    propriedades: [opcoes("repetir no começo do texto", simNao()), ...daNorma("início do texto, destaque", "início do texto, título introdução")],
  },
  {
    id: "listas",
    nome: "Listas",
    pai: "texto",
    descricao: "Listas em sequência (passos) e sem sequência, com as sub-listas.",
    propriedades: [
      montagem("marcador em sequência", texto()),
      montagem("marcador sem sequência", texto()),
      montagem("marcador da sub-lista", opcao("igual ao da lista", "travessão", "meia-risca", "hífen")),
      // 3n-2c (decisão 38, item 7): também "sob o texto da alínea".
      aparencia("recuo a mais da sub-lista", recuoDaSubLista()),
      ...daNorma("alíneas, linhas seguintes", "alíneas, pontuação", "alíneas, inicial"),
    ],
    atalhos: [
      {
        nome: "marcador",
        tipo: texto(),
        expandir: (_v, t) => [
          ["marcador em sequência", t],
          ["marcador sem sequência", t],
        ],
      },
    ],
  },
  {
    id: "citacaoLonga",
    nome: "Citação longa",
    pai: "texto",
    descricao: "A citação em bloco, recuada.",
    propriedades: [
      opcoes("ponto final", opcao("como a pessoa escreveu", "antes da chamada", "depois da chamada")),
      // Etapa 3m-1: a citação de vários parágrafos (uma lei). O primeiro parágrafo fica sem
      // recuo; do segundo em diante, a primeira linha entra este tanto a mais (APA 7, 8.27).
      aparencia("recuo dos parágrafos seguintes", recuo()),
      // O que a norma diz (fora das regras de citação desde a 5a-3): a citação longa sem aspas.
      p("citação longa, aspas", opcao("não"), "norma"),
      p("citação em bloco, aspas", opcao("não"), "norma"),
    ],
  },
  {
    id: "nota",
    nome: "Nota de rodapé",
    pai: "texto",
    descricao: "As notas no pé da página.",
    propriedades: [
      opcoes("filete", medida("cm", 1, 15)),
      opcoes("linhas seguintes", opcao("na margem", "alinhadas sob a primeira letra")),
      // Etapa 14d-2 (ideia 23 da decisão 37): a numeração e o lugar das notas valem de verdade.
      opcoes("numeração das notas", opcao(...Object.values(NUMERACOES_DAS_NOTAS))),
      opcoes("lugar das notas", opcao(...Object.values(LUGARES_DAS_NOTAS))),
      montagem("título das notas de fim", texto()),
      ...daNorma("numeração das notas, algarismos"),
    ],
  },
  {
    id: "equacoes",
    nome: "Equações",
    pai: "texto",
    descricao: "As equações em linha própria: o número, o lugar dele, como o texto as cita e o parágrafo que vem depois.",
    propriedades: [
      opcoes("equação nova", opcao("com número", "sem número")),
      opcoes("numeração", opcao(...NUMERACOES_DAS_ILUSTRACOES)),
      montagem("forma do número", opcao(...FORMAS_DO_NUMERO_DA_EQUACAO)),
      opcoes("lado do número", opcao("direito", "esquerdo")),
      opcoes("alinhamento da equação", opcao("centralizada", "à esquerda")),
      montagem("na referência", opcao(...FORMAS_NA_REFERENCIA_DA_EQUACAO)),
      opcoes("parágrafo depois da equação", opcao(...RECUOS_DEPOIS_DA_EQUACAO)),
      opcoes("espaço em volta", opcao(...ESPACOS_DAS_EQUACOES)),
      ...daNorma("equações, numeração"),
    ],
  },
  {
    // R27c: nenhuma norma do Apud trata disso. Os valores iniciais são os do costume do LaTeX, no Em branco.
    id: "enunciados",
    nome: "Teoremas e definições",
    pai: "texto",
    descricao: "Teorema, lema, definição, exemplo, demonstração e outros: a contagem, quais não levam número, e a forma do rótulo e do texto.",
    propriedades: [
      opcoes("contagem", opcao(...CONTAGENS_DOS_ENUNCIADOS)),
      opcoes("numeração", opcao(...NUMERACOES_DAS_ILUSTRACOES)),
      opcoes("tipos sem número", varios(TIPOS_DE_ENUNCIADO)),
      aparencia("texto do teorema", opcao(...TEXTOS_DO_TEOREMA)),
      montagem("depois do número", opcao(...DEPOIS_DO_NUMERO_DO_ENUNCIADO)),
      montagem("fim da demonstração", opcao(...FINS_DA_DEMONSTRACAO)),
    ],
  },
  {
    id: "ilustracoes",
    nome: "Ilustrações",
    pai: "texto",
    descricao: "Figuras e tabelas: o espaço em volta, a posição e as espécies contadas separadas.",
    propriedades: [
      montagem("espécies", lista()),
      opcoes("posição", opcao("centralizada", "à esquerda")),
      opcoes("largura do título e da fonte", opcao("largura do texto", "largura da ilustração")),
      // Etapa 3k-1a: a numeração de cada espécie pode recomeçar em cada capítulo (Figura 2.1, Tabela 3.4).
      opcoes("numeração", opcao(...NUMERACOES_DAS_ILUSTRACOES)),
      // Etapa 3n-2a (ideia 18): a identificação ("Figura 1 – Título") em cima ou embaixo da
      // ilustração, e o alinhamento dela e o da fonte. Separados na Figura e na Tabela, que herdam daqui.
      montagem("lugar da identificação", opcao(...LUGARES_DA_IDENTIFICACAO)),
      aparencia("alinhamento da identificação", opcao(...ALINHAMENTOS_DA_LEGENDA)),
      aparencia("alinhamento da fonte", opcao(...ALINHAMENTOS_DA_LEGENDA)),
      ...daNorma(
        "ilustração, posição do título",
        "ilustração, posição da fonte",
        "ilustração, fonte obrigatória",
        "ilustração, depois da fonte",
        "tabelas, identificação e fonte",
        "tabelas e figuras, posição",
        "tabelas e figuras, nota",
      ),
    ],
  },
  {
    id: "ilustracoes.figura",
    nome: "Figura",
    pai: "ilustracoes",
    descricao: "A imagem, ou as imagens de uma figura com partes: a letra de cada uma e o lugar dela.",
    propriedades: [
      // R26b: a figura com partes. Valem para todas as figuras do trabalho (sem "só esta"): a referência "Figura 3.1b" segue a letra.
      montagem("letra das partes", opcao(...LETRAS_DAS_PARTES)),
      montagem("lugar da letra e da legenda", opcao(...LUGARES_DA_IDENTIFICACAO)),
      // R27o-3: só a figura chamada "Figura" tem abreviação; o gráfico e o mapa vão por inteiro.
      montagem("na referência", opcao(...FORMAS_NA_REFERENCIA_DA_FIGURA)),
      // R27o-4: a figura que se ajeita na página, com "só esta". No Word e na tela, ela fica onde está no texto.
      opcoes("lugar na página", opcao(...LUGARES_DA_FIGURA)),
      // R27o-7: todas as figuras do trabalho no fim, ou só as legendas. É do trabalho inteiro (sem "só esta"), como a forma do número.
      opcoes("lugar no trabalho", opcao(...LUGARES_DAS_FIGURAS_NO_TRABALHO)),
      montagem("forma do número", opcao(...FORMAS_DO_NUMERO_DO_TITULO)),
    ],
  },
  {
    id: "ilustracoes.tabela",
    nome: "Tabela",
    pai: "ilustracoes",
    descricao: "A tabela: rótulo, fios, alinhamento, largura e o que fazer quando passa de página.",
    propriedades: [
      montagem("rótulo", texto()),
      opcoes("fios", opcao("todos os fios", "acima e abaixo do cabeçalho e no fim, sem fios nas laterais")),
      opcoes("alinhamento das células", opcao("à esquerda", "cabeçalho ao centro, primeira coluna à esquerda, demais ao centro")),
      opcoes("largura", opcao("largura do texto", "largura do conteúdo")),
      // R27o-7: com "só esta". A tabela que não cabe numa página se parte sempre.
      opcoes("tabela curta", opcao(...TABELAS_CURTAS)),
      opcoes("em mais de uma página", opcao("só o cabeçalho se repete", "número, título e cabeçalho repetidos em cada página")),
      montagem("indicações", lista(undefined, { quantidadeExata: 3 })),
      opcoes("posição das indicações", opcao("à direita", "à esquerda")),
      // R27o-3: a letra do cabeçalho, igual na tela, no PDF e no Word.
      aparencia("destaque do cabeçalho", opcao(...DESTAQUES_DO_CABECALHO)),
      montagem("na referência", opcao(...FORMAS_NA_REFERENCIA_DA_TABELA)),
      opcoes("lugar no trabalho", opcao(...LUGARES_DAS_TABELAS_NO_TRABALHO)),
      montagem("forma do número", opcao(...FORMAS_DO_NUMERO_DO_TITULO)),
      ...daNorma("tabelas, desenho"),
    ],
  },
  {
    // Etapa 3l-1: o Quadro feito como tabela (texto em grade). Herda tudo da
    // Tabela; o modelo muda o que o quadro tem de próprio (os fios: a ABNT
    // distingue a tabela, aberta nas laterais, do quadro, fechado). O rótulo
    // ("Quadro") e a contagem vêm das espécies das Ilustrações.
    id: "ilustracoes.tabela.quadro",
    nome: "Quadro",
    pai: "ilustracoes.tabela",
    descricao: "O quadro escrito como tabela: texto em grade, com todos os fios.",
    propriedades: [],
  },
  {
    // R27d-1: o código de programação. Tem o seu elemento, e não uma espécie: uma espécie que o modelo não lista conta como a
    // primeira ("Figura"), e o código conta à parte em toda norma.
    id: "ilustracoes.codigo",
    nome: "Código",
    pai: "ilustracoes",
    descricao: "O código de programação: o rótulo e como as palavras da linguagem se destacam.",
    propriedades: [montagem("rótulo", texto()), aparencia("destaque do código", opcao(...DESTAQUES_DO_CODIGO))],
  },
  {
    // R27d-2: o algoritmo, igual ao código.
    id: "ilustracoes.algoritmo",
    nome: "Algoritmo",
    pai: "ilustracoes",
    descricao: "O algoritmo em pseudocódigo: o rótulo e como cada bloco termina.",
    propriedades: [montagem("rótulo", texto()), aparencia("fim dos blocos", opcao(...FINS_DOS_BLOCOS))],
  },
  {
    id: "ilustracoes.identificacao",
    nome: "Identificação",
    pai: "ilustracoes",
    descricao: "O que vem acima: “Figura 1 – Título”.",
    propriedades: [
      montagem("separador", opcao(...SEPARADORES_DA_IDENTIFICACAO)),
      montagem("destaque do número", destaque()),
      montagem("título na linha de baixo", simNao()),
      montagem("destaque do título", destaque()),
      aparencia("linhas seguintes", opcao(...LINHAS_DA_LEGENDA)),
    ],
  },
  {
    id: "ilustracoes.fonte",
    nome: "Fonte e nota",
    pai: "ilustracoes",
    descricao: "O que vem abaixo: a fonte e a nota (ou legenda).",
    propriedades: [
      montagem("rótulo da fonte", texto()),
      montagem("fonte quando é sua", textoOuNenhum()),
      montagem("rótulo da nota", textoOuNenhum("nenhum")),
      montagem("destaque do rótulo da nota", destaque()),
      montagem("fonte dentro da nota", simNao()),
      // R27o-7: a legenda corrida ("Figura 1 | Título. A explicação segue na mesma linha").
      montagem("lugar da nota", opcao(...LUGARES_DA_NOTA)),
    ],
  },
  {
    id: "referencias",
    nome: "Lista de referências",
    pai: "texto",
    descricao: "O título e a forma da lista na página. A forma de cada referência fica em Citações e referências.",
    propriedades: [
      montagem("título", texto()),
      aparencia("espaço entre as referências", espacoEmBranco()),
      // Desde a 4a-3, também "como no estilo": num estilo importado, o recuo que o estilo CSL pede.
      aparencia("recuo das linhas seguintes", recuoDaLista()),
      // Etapa 3g: a lista começa numa página nova, como a seção primária (na
      // ABNT, menos em artigo). Some com "só este" (Delete na linha no editor).
      opcoes("página nova", opcao(...PAGINA_NOVA)),
      // 5d-1b (ideia 24 da decisão 37): uma lista no fim do trabalho, ou uma no fim
      // de cada capítulo (um bloco da lista em cada um, com as obras citadas desde
      // o bloco de antes). É do trabalho inteiro (escolha do Francisco, 02/12/2026).
      opcoes("listas", opcao(...LUGAR_DAS_LISTAS)),
      // R27o-8: só nos sistemas numéricos (o do Apud e o de um estilo que numera, como o Vancouver).
      opcoes("obras só em tabelas e figuras", opcao(...OBRAS_SO_EM_TABELAS_E_FIGURAS)),
      // 5d-3: a ordem das referências (do trabalho inteiro, em todas as listas).
      opcoes("ordem", opcao(...ORDENS_DAS_REFERENCIAS)),
      // 5d-1b (ideia 32): o título da lista das obras consultadas, quando ela sai à parte.
      montagem("título das obras consultadas", texto()),
      ...daNorma("referências"),
    ],
  },
  {
    id: "abertura",
    nome: "Abertura",
    pai: "texto",
    descricao: "O que vem antes do texto.",
    propriedades: [
      // Cada elemento começa numa página nova. Nos que não ocupam a folha inteira
      // (agradecimentos, resumos, sumário), a pessoa pode tirar a página nova de um
      // bloco ("só este"), por exemplo para pôr dois resumos na mesma página. R8f: "menos em artigo" (o resumo do
      // artigo em ABNT fica logo abaixo do título e da autoria, NBR 6022).
      opcoes("página nova", simNaoOuMenosEmArtigo()),
      // 3n-1b (decisão 38, item 9): o texto começa numa página nova depois da Abertura, ou logo depois do último
      // elemento que não ocupa a folha inteira (o resumo do artigo, NBR 6022).
      opcoes("texto em página nova", opcao(...PAGINA_NOVA)),
      // Etapa 3k-1a: como a data aparece na capa, na folha de rosto, na página de
      // título e na folha de aprovação ("30 de novembro de 2026" ou "30/11/2026").
      opcoes("formato da data", opcao(...FORMATOS_DA_DATA)),
      ...daNorma("ordem das partes", "ordem das partes, página nova"),
    ],
  },
  {
    id: "abertura.capa",
    nome: "Capa",
    pai: "abertura",
    descricao: "A capa, com as peças em três faixas: Topo, Meio e Pé.",
    propriedades: [existe(), ...faixasDaFolha(), ...daNorma("capa", "capa, subtítulo")],
  },
  {
    id: "abertura.folhaDeRosto",
    nome: "Folha de rosto",
    pai: "abertura",
    descricao: "A folha de rosto, com a natureza do trabalho, em três faixas: Topo, Meio e Pé.",
    propriedades: [
      existe(),
      ...faixasDaFolha(),
      montagem("rótulo do orientador", texto()),
      montagem("rótulo do coorientador", texto()),
      montagem("rótulo do professor", texto()),
      ...daNorma("folha de rosto", "folha de rosto, natureza"),
    ],
  },
  {
    id: "abertura.pecas",
    nome: "Peças",
    pai: "abertura",
    descricao: "As peças da capa e da folha de rosto: o lugar e a forma de cada uma. A letra, o tamanho e o espaço entre as linhas vêm do Texto.",
    propriedades: [
      aparencia("posição", opcao(...POSICOES_DA_PECA)),
      // Afastar: a peça vai para longe da de cima, dividindo o espaço que sobra
      // na folha (como o autor na capa, entre a instituição e o título).
      aparencia("afastar", simNao()),
    ],
  },
  ...ELEMENTOS_DAS_PECAS.map(
    (e): DefinicaoDeElemento => ({ id: `abertura.pecas.${e.chave}`, nome: e.nome, pai: "abertura.pecas", descricao: e.descricao, propriedades: e.propriedades ?? [] }),
  ),
  {
    id: "abertura.paginaDeTitulo",
    nome: "Página de título",
    pai: "abertura",
    descricao: "A página de título (APA), com as peças em três faixas: Topo, Meio e Pé.",
    propriedades: [
      // R8f: "só em artigo" (a ABNT: o título e a autoria no alto do artigo, NBR 6022). Vale em qualquer modelo.
      opcoes("existe", simNaoOuSoEmArtigo()),
      opcoes("modo quando o trabalho é artigo", opcao("estudante", "profissional")),
      // As peças que a página de título mostra em cada modo, até a pessoa
      // arrumar a página (etapa 3h): a nota do autor vai para o Pé; o resto,
      // para o Topo. O título curto não é peça: vai no cabeçalho (Página ›
      // Cabeçalho).
      montagem("campos no modo estudante", lista(CAMPOS_DA_PAGINA_DE_TITULO)),
      montagem("campos no modo profissional", lista(CAMPOS_DA_PAGINA_DE_TITULO)),
      aparencia("posição do meio", opcao(...POSICOES_DO_MEIO)),
      // Etapa 3k-1b, preparado para o MLA: com "não", as peças vão no alto da primeira página, uma embaixo da outra,
      // e o texto começa logo abaixo (MLA; o bloco de abertura de faculdades como a UNIVALI).
      opcoes("ocupa uma página própria", simNao()),
      ...daNorma("modo", "página de título (estudante), alinhamento", "página de título (estudante), data", "cabeçalho com título curto"),
    ],
  },
  {
    id: "abertura.paginaDeTitulo.pecas",
    nome: "Peças",
    pai: "abertura.paginaDeTitulo",
    descricao:
      "As peças da página de título: o lugar e a forma de cada uma. A letra, o tamanho e o espaço entre as linhas vêm da Página de título (na APA, espaço duplo).",
    propriedades: [aparencia("posição", opcao(...POSICOES_DA_PECA)), aparencia("afastar", simNao())],
  },
  ...ELEMENTOS_DAS_PECAS.map(
    (e): DefinicaoDeElemento => ({
      id: `abertura.paginaDeTitulo.pecas.${e.chave}`,
      nome: e.nome,
      pai: "abertura.paginaDeTitulo.pecas",
      descricao: e.descricao,
      propriedades: e.propriedades ?? [],
    }),
  ),
  {
    id: "abertura.dedicatoria",
    nome: "Dedicatória",
    pai: "abertura",
    descricao: "A dedicatória, sem título, numa folha só dela (na ABNT, no pé da página, à direita).",
    propriedades: [existe(), aparencia("posição", opcao(...POSICOES_DA_FOLHA_CURTA)), ...daNorma("dedicatória", "dedicatória, posição")],
  },
  {
    id: "abertura.epigrafe",
    nome: "Epígrafe",
    pai: "abertura",
    descricao: "A epígrafe, sem título, numa folha só dela (na ABNT, no pé da página, à direita), e a do começo de um capítulo, no texto.",
    propriedades: [existe(), aparencia("posição", opcao(...POSICOES_DA_FOLHA_CURTA)), opcoes("autoria", simNao()), aparencia("alinhamento da autoria", opcao(...ALINHAMENTOS_DA_AUTORIA)), ...daNorma("epígrafe", "epígrafe, posição")],
  },
  {
    // 3n-1b (ideia 22): a página em branco solta da Abertura (entre a capa e a folha de rosto, por exemplo).
    id: "abertura.paginaEmBranco",
    nome: "Página em branco",
    pai: "abertura",
    descricao: "Uma página em branco (ou com um PDF pronto) onde a pessoa puser. Antes da folha de rosto não conta, como a capa; depois, conta. Não mostra o número.",
    propriedades: [existe()],
  },
  {
    id: "abertura.agradecimentos",
    nome: "Agradecimentos",
    pai: "abertura",
    descricao: "Os agradecimentos.",
    propriedades: [existe(), montagem("título", texto()), ...daNorma("agradecimentos")],
  },
  {
    id: "abertura.resumo",
    nome: "Resumo",
    pai: "abertura",
    descricao: "Os resumos, um por idioma.",
    propriedades: [
      existe(),
      ...IDIOMAS.map((i) => montagem(`título em ${i}`, texto())),
      ...daNorma(
        "resumo",
        "resumo em língua estrangeira",
        "resumo, extensão em trabalho acadêmico",
        "resumo, extensão em artigo",
        "resumo, forma",
        "resumo, verbo",
        "resumo, no modo estudante",
        "resumo, no modo profissional",
        "resumo, extensão máxima",
      ),
    ],
  },
  {
    id: "abertura.resumo.palavrasChave",
    nome: "Palavras-chave",
    pai: "abertura.resumo",
    descricao: "As palavras-chave, logo abaixo do resumo.",
    propriedades: [
      ...IDIOMAS.map((i) => montagem(`rótulo em ${i}`, texto())),
      montagem("destaque do rótulo", destaque()),
      montagem("separador", opcao("ponto e vírgula", "vírgula", "ponto")),
      montagem("final", opcao("ponto", "nenhum")),
      ...daNorma("palavras-chave, posição", "palavras-chave, iniciais", "palavras-chave"),
    ],
  },
  {
    id: "abertura.sumario",
    nome: "Sumário",
    pai: "abertura",
    descricao: "O sumário, último elemento antes do texto.",
    propriedades: [
      existe(),
      montagem("título", texto()),
      montagem("ligação até a página", opcao("pontilhado", "nenhuma")),
      // Etapa 3k-1a: até que nível de título o sumário vai (1 a 5). No Word, é o nível do campo do sumário.
      opcoes("níveis", quantidade("nível", "níveis", 1, 5)),
      // 3n-2b (ideia 20): o destaque de cada nível no sumário ("como no título", o do texto, ou um próprio)
      // e as entradas alinhadas pelo número mais longo (como hoje) ou recuadas por nível.
      ...NIVEIS_DO_SUMARIO.map((n) => aparencia(`destaque, nível ${n}`, destaqueOuComoNoTitulo())),
      montagem("entradas", opcao(...ENTRADAS_DO_SUMARIO)),
      aparencia("recuo de cada nível", medida("cm", 0, 3)),
      // R27o-3: um espaço antes de cada capítulo, como no sumário do LaTeX.
      aparencia("espaço antes do nível 1", espacoEmBranco()),
      ...daNorma(
        "sumário",
        "sumário, posição",
        "sumário, alinhamento do título",
        "sumário, números das seções",
        "sumário, alinhamento dos títulos",
        "sumário, grafia e destaque",
        "sumário, página",
        "sumário, elementos pré-textuais",
      ),
    ],
  },
  guardado("abertura.lombada", "Lombada", "abertura", "lombada"),
  {
    id: "abertura.fichaCatalografica",
    nome: "Ficha catalográfica",
    pai: "abertura",
    descricao:
      "A página reservada para a ficha da biblioteca, logo depois da folha de rosto. Quando a pessoa tem a ficha (imagem ou PDF), ela sai nessa página.",
    propriedades: [
      existe(),
      // Na impressão só de frente, a página da ficha não conta (como a capa).
      opcoes("contada", simNao()),
      aparencia("posição na página", opcao(...POSICOES_DA_FICHA)),
      aparencia("largura", medida("cm", 2, 17)),
      ...daNorma("ficha catalográfica", "ficha catalográfica, conteúdo", "ficha catalográfica, contada", "ficha catalográfica, posição no pdf"),
    ],
  },
  {
    id: "abertura.errata",
    nome: "Errata",
    pai: "abertura",
    descricao: "A errata, logo depois da folha de rosto: o título, a referência do trabalho e uma tabela com as correções (folha, linha, onde se lê, leia-se).",
    propriedades: [
      existe(),
      montagem("título", texto()),
      montagem("colunas", lista(undefined, { quantidadeExata: 4 })),
      opcoes("fios", opcao("todos os fios", "acima e abaixo do cabeçalho e no fim, sem fios nas laterais")),
      ...daNorma("errata", "errata, colunas"),
    ],
  },
  {
    id: "abertura.folhaDeAprovacao",
    nome: "Folha de aprovação",
    pai: "abertura",
    descricao:
      "A folha de aprovação, com as peças em três faixas, como a folha de rosto: autor, título, natureza, data da aprovação e a banca. A data e a banca ficam nos dados do trabalho.",
    propriedades: [existe(), ...faixasDaFolha(), ...daNorma("folha de aprovação", "folha de aprovação, conteúdo")],
  },
  {
    id: "abertura.listas",
    nome: "Listas de ilustrações e siglas",
    pai: "abertura",
    descricao:
      "As listas antes do sumário: a de ilustrações e a de tabelas, montadas com o texto (na ordem do texto, com a página), e as de abreviaturas e siglas e de símbolos, com os pares escritos pela pessoa.",
    propriedades: [
      montagem("ligação até a página", opcao("pontilhado", "nenhuma")),
      ...daNorma("listas de ilustrações, tabelas, siglas e símbolos", "listas, conteúdo", "lista de siglas, ordem"),
    ],
  },
  {
    id: "abertura.listas.ilustracoes",
    nome: "Ilustrações",
    pai: "abertura.listas",
    descricao:
      "A lista de ilustrações: figuras, quadros e gráficos juntos, cada um com o nome, o número, o título e a página. Ou uma lista para cada espécie (Lista de gráficos, Lista de fotografias...).",
    propriedades: [
      existe(),
      montagem("título", texto()),
      // 3n-2a (ideia 19): o que um trabalho novo ganha. Os dois jeitos ficam oferecidos em qualquer modelo.
      montagem("listas", opcao(...LISTAS_DE_ILUSTRACOES)),
    ],
  },
  {
    id: "abertura.listas.tabelas",
    nome: "Tabelas",
    pai: "abertura.listas",
    descricao: "A lista de tabelas, com o número, o título e a página de cada uma.",
    propriedades: [existe(), montagem("título", texto())],
  },
  {
    id: "abertura.listas.siglas",
    nome: "Siglas",
    pai: "abertura.listas",
    descricao: "A lista de abreviaturas e siglas: cada sigla e o significado por extenso, escritos pela pessoa no bloco.",
    propriedades: [existe(), montagem("título", texto()), opcoes("ordem", opcao(...ORDENS_DA_LISTA)), montagem("destaque do termo", destaque())],
  },
  {
    id: "abertura.listas.simbolos",
    nome: "Símbolos",
    pai: "abertura.listas",
    descricao: "A lista de símbolos: cada símbolo e o significado, escritos pela pessoa no bloco, na ordem do texto.",
    propriedades: [existe(), montagem("título", texto()), opcoes("ordem", opcao(...ORDENS_DA_LISTA)), montagem("destaque do termo", destaque())],
  },
  {
    id: "depois",
    nome: "Depois do texto",
    pai: "texto",
    descricao: "O que vem depois das referências: glossário, apêndices e anexos. Cada um começa numa página nova.",
    propriedades: [opcoes("página nova", simNao())],
  },
  {
    id: "depois.glossario",
    nome: "Glossário",
    pai: "depois",
    descricao: "Os termos e as definições, em ordem alfabética.",
    propriedades: [
      existe(),
      montagem("título", texto()),
      montagem("destaque do termo", destaque()),
      montagem("separador do termo", opcao(...SEPARADORES_DO_TERMO)),
      ...daNorma("glossário"),
    ],
  },
  {
    id: "depois.apendice",
    nome: "Apêndice",
    pai: "depois",
    descricao: "O texto da própria pessoa depois das referências: “APÊNDICE A — TÍTULO”. A letra entra sozinha, na ordem do texto.",
    propriedades: [...partesDepoisDoTexto(), ...daNorma("apêndice", "apêndice, título", "rótulo do apêndice")],
  },
  {
    id: "depois.anexo",
    nome: "Anexo",
    pai: "depois",
    descricao: "O texto de outra pessoa depois das referências: “ANEXO A — TÍTULO”. A letra entra sozinha, na ordem do texto.",
    propriedades: [...partesDepoisDoTexto(), ...daNorma("anexo", "anexo, título", "anexo, referências")],
  },
  {
    id: "depois.indice",
    nome: "Índice",
    pai: "depois",
    descricao: "O índice remissivo (NBR 6034): os termos marcados no texto, em ordem alfabética, com as páginas onde saem.",
    propriedades: [
      existe(),
      montagem("título dos assuntos", texto()),
      montagem("título dos nomes", texto()),
      montagem("título do índice geral", texto()),
      montagem("subtítulo dos assuntos", texto()),
      montagem("subtítulo dos nomes", texto()),
      aparencia("recuo do subcabeçalho", medida("cm", 0, 3)),
      aparencia("destaque das remissivas", destaque()),
      montagem("páginas seguidas", opcao(...PAGINAS_SEGUIDAS)),
      ...daNorma("índice", "índice, norma"),
    ],
  },
  {
    id: "citacoes",
    nome: "Citações e referências",
    pai: "texto",
    descricao: "Como montar as chamadas no texto e a lista. As regras são as mesmas em qualquer modelo (a lista única da etapa 5a-3), com os nomes dos perfis da versão 1.",
    propriedades: regrasDeCitacao(),
  },
  // 3n-3a (ideia 14): as tabelas de tradução das palavras, uma por idioma (src/modelos/idiomas.ts).
  {
    id: "idiomas",
    nome: "Idiomas",
    pai: "texto",
    descricao: "As palavras do modelo e do programa em cada idioma do trabalho: a palavra em português e a tradução.",
    propriedades: [],
  },
  ...IDIOMAS_DO_APUD.flatMap((i): DefinicaoDeElemento[] =>
    i.elemento
      ? [
          {
            id: i.elemento,
            nome: i.nome,
            pai: "idiomas",
            descricao: `As palavras num trabalho em ${i.noModelo}: cada uma sai com a tradução escrita aqui.`,
            propriedades: [
              ...PALAVRAS_DOS_IDIOMAS.map((palavra) => montagem(palavra, texto())),
              montagem("meses por extenso", lista(undefined, { quantidadeExata: 12 })),
              montagem("data por extenso", texto()),
              montagem("mês e ano", texto()),
            ],
          },
        ]
      : [],
  ),
];

/** O que o apêndice e o anexo têm: o rótulo, a letra e onde vai o título. */
function partesDepoisDoTexto(): DefinicaoDePropriedade[] {
  return [
    existe(),
    montagem("rótulo", texto()),
    montagem("separador", opcao(...SEPARADORES_DA_PARTE)),
    montagem("título na linha de baixo", simNao()),
    // 3n-2b (decisão 38, item 4): as maiúsculas do nível 1 no título todo ("APÊNDICE A — ROTEIRO") ou só no rótulo ("APÊNDICE A — Roteiro").
    montagem("maiúsculas", opcao(...MAIUSCULAS_DA_PARTE)),
    // APA: com um apêndice só, "Apêndice", sem a letra.
    opcoes("letra quando há um só", simNao()),
    // R27o-3: as seções de dentro com a letra da parte (A.1, A.1.1); a contagem recomeça em cada uma.
    opcoes("numerar as seções", simNao()),
    // 3n-1b (ideia 22, reabre a decisão 22): a folha só com a palavra ("APÊNDICES"), antes do primeiro.
    opcoes("folha que separa", simNao()),
    opcoes("folha que separa, texto", texto()),
    opcoes("folha que separa, número", opcao("aparece", "não aparece")),
  ];
}

/** Um elemento guardado para depois: existe na árvore, só com o que a norma diz. */
function guardado(id: string, nome: string, pai: string, ...regras: string[]): DefinicaoDeElemento {
  return { id, nome, pai, descricao: "Guardado para depois.", reservado: true, propriedades: daNorma(...regras) };
}

/** "Times New Roman 12 pt", "Arial 11 pt": a família e o tamanho numa linha só. */
function fonteETamanho(): TipoValor {
  return {
    descricao: "uma fonte e o tamanho, como “Arial 11 pt”",
    permiteEscolha: true,
    ler(valor, regra) {
      const m = valor.trim().replace(/\s+/g, " ").match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*pt$/i);
      const tamanho = m ? Number(m[2].replace(",", ".")) : NaN;
      if (!m || !m[1] || !(tamanho >= 6 && tamanho <= 72)) {
        return { ok: false, erro: `“${regra}” precisa ter a fonte e o tamanho em pt, como “Times New Roman 12 pt”.` };
      }
      const t = `${m[1]} ${String(tamanho).replace(".", ",")} pt`;
      return { ok: true, valor: { tipo: "opcao", valor: t }, texto: t };
    },
  };
}

// ---------------------------------------------------------------------------
// Consultas à árvore

const PORID = new Map(ELEMENTOS.map((e) => [e.id, e]));

export function elemento(id: string): DefinicaoDeElemento {
  const e = PORID.get(id);
  if (!e) throw new Error(`o elemento “${id}” não existe na árvore`);
  return e;
}

/** O elemento pelo identificador, ou undefined (sem erro): para conferir um arquivo. */
export function elementoPeloId(id: string): DefinicaoDeElemento | undefined {
  return PORID.get(id);
}

/** O elemento e os de cima, do mais perto ao Texto. */
export function linhagem(id: string): DefinicaoDeElemento[] {
  const saida: DefinicaoDeElemento[] = [];
  for (let e: DefinicaoDeElemento | undefined = elemento(id); e; e = e.pai ? elemento(e.pai) : undefined) saida.push(e);
  return saida;
}

/** O caminho como aparece nos modelos: "Títulos › Nível 1". O Texto é só "Texto". */
export function caminho(id: string): string {
  const nomes = linhagem(id)
    .reverse()
    .map((e) => e.nome);
  return nomes.length === 1 ? nomes[0] : nomes.slice(1).join(" › ");
}

const PORCAMINHO = new Map(ELEMENTOS.map((e) => [normalizar(caminho(e.id)), e]));

/** O elemento pelo caminho escrito no modelo ("Títulos › Nível 1"); aceita > no lugar de ›. */
export function elementoPeloCaminho(escrito: string): DefinicaoDeElemento | undefined {
  return PORCAMINHO.get(normalizar(escrito.replace(/\s*(›|>)\s*/g, " › ")));
}

/** Os caminhos de todos os elementos, para sugerir quando a pessoa erra o nome. */
export function sugerirElemento(escrito: string): string | undefined {
  return sugerir(escrito, ELEMENTOS.map((e) => caminho(e.id)));
}

/**
 * A propriedade que o elemento pode receber: as dele e as dos elementos de cima.
 * Undefined se nenhum deles a declara.
 */
export function propriedade(id: string, nome: string): DefinicaoDePropriedade | undefined {
  const n = normalizar(nome);
  for (const e of linhagem(id)) {
    const achada = e.propriedades.find((p) => normalizar(p.nome) === n);
    if (achada) return e.id === "texto" && id !== "texto" && SEGUEM_O_TEXTO.has(achada.nome) ? comoNoTextoEm(achada) : achada;
  }
  return undefined;
}

/**
 * R6k-3: as propriedades do Texto que os outros elementos podem deixar "como no texto" (o mesmo número do Texto,
 * também nas mudanças seguintes). Os recuos já aceitavam pelo tipo (`recuo`); o tamanho, a entrelinha e a letra (R27o-3)
 * aceitam em todo elemento menos no próprio Texto, que não tem de quem seguir.
 */
export const SEGUEM_O_TEXTO: ReadonlySet<string> = new Set(["fonte", "tamanho", "entrelinha"]);

const COM_COMO_NO_TEXTO = new Map<DefinicaoDePropriedade, DefinicaoDePropriedade>();

/** A mesma propriedade do Texto, com o tipo que também aceita "como no texto" (fora do Texto). */
function comoNoTextoEm(def: DefinicaoDePropriedade): DefinicaoDePropriedade {
  let feita = COM_COMO_NO_TEXTO.get(def);
  if (!feita) {
    feita = { ...def, tipo: ouComoNoTexto(def.tipo) };
    COM_COMO_NO_TEXTO.set(def, feita);
  }
  return feita;
}

/** O atalho que o elemento pode usar (os dele e os dos elementos de cima). */
export function atalho(id: string, nome: string): DefinicaoDeAtalho | undefined {
  const n = normalizar(nome);
  for (const e of linhagem(id)) {
    const achado = e.atalhos?.find((a) => normalizar(a.nome) === n);
    if (achado) return achado;
  }
  return undefined;
}

/** Os nomes de tudo o que o elemento pode receber, para sugerir quando a pessoa erra. */
export function nomesPossiveis(id: string): string[] {
  return linhagem(id).flatMap((e) => [...e.propriedades.map((p) => p.nome), ...(e.atalhos ?? []).map((a) => a.nome)]);
}

/** As partes do texto da regra "fonte menor, onde" e "espaço simples, onde" (perfil ABNT). */
export const PARTES_DO_TEXTO = ELEMENTOS_DO_TEXTO;

/** Os idiomas dos resumos que têm rótulo no modelo. */
export const IDIOMAS_DOS_RESUMOS = IDIOMAS;
