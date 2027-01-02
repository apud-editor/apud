// As peças da capa, da folha de rosto (etapa 3c), da página de título da APA
// (etapa 3h) e da folha de aprovação (etapa 3j): quais saem, em que faixa,
// em que ordem, com que texto e com que forma. Funções puras, usadas pelo PDF
// (typst.ts) e pela tela (telas/abertura.ts), para as duas mostrarem o mesmo.
//
// Onde fica cada coisa:
//   - as faixas de cada folha vêm do modelo ("peças do topo", "peças do meio",
//     "peças do pé"), até a pessoa arrumar a folha: aí ficam no bloco da folha,
//     com a logo e os textos a mais. Desde a R3g-1, a página da lista do
//     trabalho guarda as linhas em ordem (PaginaDaAbertura.linhas), cada uma
//     na faixa da norma ou na que a pessoa escolheu (faixasDasLinhas); as telas
//     de hoje continuam vendo as faixas (FolhaMontada.faixas);
//   - a forma de cada peça (posição, destaque, tamanho, espaço antes, afastar)
//     vem do elemento dela (Abertura › Peças › Autor... na capa e na folha de
//     rosto; Abertura › Página de título › Peças › Autor... na página de
//     título), e a pessoa pode mudar só nesta peça (as exceções da peça);
//   - na página de título, as faixas do modelo saem dos "campos" de cada modo
//     (estudante ou profissional): a nota do autor no Pé, o resto no Topo;
//   - o texto vem dos dados do trabalho (um dado só), menos quando a pessoa
//     escreveu diferente só aqui (o `texto` da peça).

import {
  CAMPOS_DAS_PECAS,
  FAIXAS,
  FOLHAS_EM_FAIXAS,
  PARTES_DA_NOTA_DO_AUTOR,
  type BlocoDaAbertura,
  type BlocoDoTrabalho,
  type CampoDaPeca,
  type DadosDoTrabalho,
  type Documento,
  type Data,
  type FaixasDaFolha,
  type FolhaEmFaixas,
  type FolhaMontada,
  type LinhaDaPagina,
  type MembroDaBanca,
  type NomeDaFaixa,
  type PaginaDaAbertura,
  type PecaDaFolha,
  type TrechoDoTitulo,
  nomeDoMembro,
} from "../documento/modelo";
import { comUmEspaco, semEspacosNasPontas, temAparencia, trechosDoTitulo, type ComTitulo } from "../documento/titulo-com-forma";
import { PECA_DA_LOGO, PECA_DA_SEGUNDA_LOGO, PECAS_DA_FOLHA } from "../modelos/elementos";
import { descricaoDoTipo } from "../documento/tipos-de-trabalho";
import { valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido, ValorNoModelo } from "../modelos/tipos";
import { palavraNoIdioma } from "../modelos/idiomas";
import { afiliacaoDoTrabalho, anoDoTrabalho, dataDoModelo, juntarNomes, modoProfissional, naturezaDoTrabalho } from "./abertura";
import {
  afiliacoesDoTrabalho,
  FORMAS_DAS_AFILIACOES,
  marcasEmSobrescrito,
  QUANDO_NUMERAR_AS_AFILIACOES,
  type AfiliacoesDoTrabalho,
  type FormaDasAfiliacoes,
  type QuandoNumerarAsAfiliacoes,
} from "./afiliacoes";

/** O elemento da folha na árvore. */
export const ELEMENTO_DA_FOLHA: Record<FolhaEmFaixas, string> = {
  capa: "abertura.capa",
  folhaDeRosto: "abertura.folhaDeRosto",
  paginaDeTitulo: "abertura.paginaDeTitulo",
  folhaDeAprovacao: "abertura.folhaDeAprovacao",
};

/**
 * O grupo das peças de cada folha: as da capa, da folha de rosto e da folha de
 * aprovação são as mesmas (a natureza do meio para a direita, em espaço
 * simples, nas duas folhas da ABNT); as da página de título, outras (a APA não
 * afasta o autor).
 */
export const GRUPO_DAS_PECAS: Record<FolhaEmFaixas, string> = {
  capa: "abertura.pecas",
  folhaDeRosto: "abertura.pecas",
  paginaDeTitulo: "abertura.paginaDeTitulo.pecas",
  folhaDeAprovacao: "abertura.pecas",
};

const CHAVE_DO_CAMPO: Record<CampoDaPeca, string> = Object.fromEntries(
  Object.values(PECAS_DA_FOLHA).map((campo) => [campo, campo === "autores" ? "autor" : campo]),
) as Record<CampoDaPeca, string>;

/**
 * O elemento da peça na árvore: abertura.pecas.autor, abertura.pecas.logo,
 * abertura.pecas.texto... e, na página de título, abertura.paginaDeTitulo.pecas.autor...
 */
export function elementoDaPeca(p: PecaDaFolha, folha: FolhaEmFaixas = "capa"): string {
  return `${GRUPO_DAS_PECAS[folha]}.${p.tipo === "dado" ? CHAVE_DO_CAMPO[p.campo] : p.tipo}`;
}

/**
 * Os dados que cada folha oferece no "+ Peça": todos, nas três folhas (capa,
 * folha de rosto e página de título), em qualquer norma. O modelo só decide
 * quais vêm de início (paridade entre as normas, 29/11/2026).
 */
export function camposDaFolha(_folha: FolhaEmFaixas): readonly CampoDaPeca[] {
  return CAMPOS_DAS_PECAS;
}

/**
 * Os campos da página de título da APA, como o modelo os escreve, e as peças
 * de cada um. O título curto não é peça: vai no cabeçalho.
 */
const PECAS_DO_CAMPO_DA_PAGINA_DE_TITULO: Record<string, CampoDaPeca[]> = {
  título: ["titulo", "subtitulo"],
  autor: ["autores"],
  autores: ["autores"],
  "departamento e universidade": ["afiliacao"],
  afiliação: ["afiliacao"],
  "código e nome da disciplina": ["disciplina"],
  professor: ["orientador"],
  "data de entrega": ["dataDeEntrega"],
  "nota do autor": ["notaDoAutor"],
};
/** A ordem em que as peças da página de título saem, qualquer que seja a ordem dos campos no modelo (como a página saía até a etapa 3g). */
const ORDEM_DA_PAGINA_DE_TITULO: CampoDaPeca[] = ["titulo", "subtitulo", "autores", "afiliacao", "disciplina", "orientador", "dataDeEntrega", "notaDoAutor"];

function faixasDaPaginaDeTitulo(modelo: ModeloResolvido, dados: DadosDoTrabalho | undefined): FaixasDaFolha {
  const profissional = !!dados && modoProfissional(modelo, dados);
  const v = valorEfetivo(modelo, "abertura.paginaDeTitulo", profissional ? "campos no modo profissional" : "campos no modo estudante")?.valor;
  const nomes = v?.tipo === "lista" ? v.itens.map((c) => c.replace(" (opcional)", "").trim()) : [];
  // Sem campos: os do modo estudante (como a página saía).
  const pedidos = new Set(
    (nomes.length ? nomes : ["título", "autor", "departamento e universidade", "código e nome da disciplina", "professor", "data de entrega"]).flatMap(
      (n) => PECAS_DO_CAMPO_DA_PAGINA_DE_TITULO[n] ?? ((PECAS_DA_FOLHA as Record<string, CampoDaPeca>)[n] ? [(PECAS_DA_FOLHA as Record<string, CampoDaPeca>)[n]] : []),
    ),
  );
  // Os campos que a ordem da APA não lista (a instituição, a cidade, o ano...) vêm depois, na ordem em que o modelo os escreve.
  const ordem = [...ORDEM_DA_PAGINA_DE_TITULO, ...[...pedidos].filter((c) => !ORDEM_DA_PAGINA_DE_TITULO.includes(c))];
  const pecas = ordem.filter((c) => pedidos.has(c)).map((campo) => ({ tipo: "dado" as const, campo }));
  return { topo: pecas.filter((p) => p.campo !== "notaDoAutor"), meio: [], pe: pecas.filter((p) => p.campo === "notaDoAutor") };
}

/**
 * As faixas que o modelo dá à folha, com as peças dos dados do trabalho. A
 * página de título precisa dos dados (o tipo do trabalho decide o modo).
 */
export function faixasDoModelo(modelo: ModeloResolvido, folha: FolhaEmFaixas, dados?: DadosDoTrabalho): FaixasDaFolha {
  if (folha === "paginaDeTitulo") return faixasDaPaginaDeTitulo(modelo, dados);
  const faixa = (propriedade: string): PecaDaFolha[] => {
    const v = valorEfetivo(modelo, ELEMENTO_DA_FOLHA[folha], propriedade)?.valor;
    const nomes = v?.tipo === "lista" ? v.itens : [];
    // A logo que o modelo traz (4a-4, decisão 5). Sem logo no modelo, a peça não sai.
    const { logo, segundaLogo } = modelo.dadosDaInstituicao ?? {};
    return nomes.flatMap((n): PecaDaFolha[] => {
      if (n === PECA_DA_LOGO) return logo ? [{ tipo: "logo", imagem: logo.id }] : [];
      if (n === PECA_DA_SEGUNDA_LOGO) return segundaLogo ? [{ tipo: "logo", imagem: segundaLogo.id, aoLado: true }] : [];
      const campo = (PECAS_DA_FOLHA as Record<string, CampoDaPeca>)[n];
      return campo ? [{ tipo: "dado" as const, campo }] : [];
    });
  };
  return { topo: faixa("peças do topo"), meio: faixa("peças do meio"), pe: faixa("peças do pé") };
}

/** As faixas da folha: as que a pessoa arrumou ou, se ela não mexeu, as do modelo. */
export function faixasDaFolha(modelo: ModeloResolvido, folha: FolhaEmFaixas, faixas: FaixasDaFolha | undefined, dados?: DadosDoTrabalho): FaixasDaFolha {
  return faixas ?? faixasDoModelo(modelo, folha, dados);
}

/**
 * A faixa em que a norma põe uma linha (R3g-1): a do modelo para o mesmo dado
 * (ou para a logo); um texto livre, ou um dado que o modelo não põe na folha,
 * fica na faixa da linha de cima (a primeira, no Topo).
 */
export function faixaDaNorma(modelo: ModeloResolvido, folha: FolhaEmFaixas, linha: PecaDaFolha, deCima: NomeDaFaixa | undefined, dados?: DadosDoTrabalho): NomeDaFaixa {
  const doModelo = faixasDoModelo(modelo, folha, dados);
  const mesma = (p: PecaDaFolha) => (linha.tipo === "dado" ? p.tipo === "dado" && p.campo === linha.campo : linha.tipo === "logo" && p.tipo === "logo");
  return FAIXAS.find((f) => doModelo[f].some(mesma)) ?? deCima ?? "topo";
}

/**
 * As faixas de uma página feita de linhas (R3g-1): cada linha vai para a faixa
 * dela (a que a pessoa escolheu ou a da norma), na ordem em que está. Sem
 * linhas, as faixas do modelo.
 */
export function faixasDasLinhas(modelo: ModeloResolvido, folha: FolhaEmFaixas, linhas: LinhaDaPagina[] | undefined, dados?: DadosDoTrabalho): FaixasDaFolha {
  if (!linhas) return faixasDoModelo(modelo, folha, dados);
  const saida: FaixasDaFolha = { topo: [], meio: [], pe: [] };
  let deCima: NomeDaFaixa | undefined;
  for (const { faixa, ...peca } of linhas) {
    deCima = faixa ?? faixaDaNorma(modelo, folha, peca, deCima, dados);
    saida[deCima].push(peca);
  }
  return saida;
}

/**
 * As linhas de uma página arrumada em faixas (as telas de hoje e as faixas das
 * versões 9 a 48): de cima para baixo, cada uma com a faixa em que estava,
 * como a pessoa arrumou.
 */
export function linhasDasFaixas(faixas: FaixasDaFolha): LinhaDaPagina[] {
  return FAIXAS.flatMap((faixa) => faixas[faixa].map((p) => ({ ...p, faixa })));
}

/**
 * Onde estão as peças da Abertura: a Abertura das telas de hoje ou o próprio
 * documento (a lista do trabalho, R3g-1). Quem procura um resumo ou uma página
 * acha nas duas (o texto não tem resumo nem página).
 */
export type ComAsPecas = { blocos: readonly (BlocoDaAbertura | BlocoDoTrabalho)[] };

/** Um valor da peça: a exceção dela, ou o do elemento dela (que sobe até o Texto). */
export function valorDaPeca(modelo: ModeloResolvido, p: PecaDaFolha, propriedade: string, folha: FolhaEmFaixas = "capa"): ValorNoModelo | undefined {
  return valorNoBloco(modelo, elementoDaPeca(p, folha), propriedade, p.excecoes);
}

export interface TextoDaPeca {
  /**
   * As linhas do texto, como a pessoa escreveu (sem escapar). Vazio: a peça não
   * tem o que mostrar. Com as marcas das afiliações (etapa 3k-1b), as marcas
   * saem aqui em letras sobrescritas ("Ana Souza¹"), para a tela; o PDF e o
   * Word usam os `pedacos`.
   */
  linhas: string[];
  /** A peça não sai por ser a versão sem identificação: deixa o lugar vazio na folha. */
  escondida: boolean;
  /** O texto é o "escrito diferente só aqui" (ou um texto a mais), e não o dado do trabalho. */
  soAqui: boolean;
  /**
   * As linhas em pedaços, quando há marcas das afiliações (etapa 3k-1b): o
   * texto e, no lugar de cada marca, as marcas (no PDF e no Word, sobrescritas,
   * ou a chamada da nota de rodapé), ou quando o título tem aparência (R27e-3):
   * o itálico, os índices e as fórmulas dele.
   */
  pedacos?: PedacoDaPeca[][];
  /**
   * A afiliação na nota de rodapé (ABNT, NBR 6022): ela não ocupa lugar na
   * folha; cada afiliação é a nota da chamada que os autores levam. As linhas
   * ("* Universidade A") são só para a tela.
   */
  emNota?: true;
}

/** Um pedaço de uma linha da peça: um texto, um trecho do título com a aparência dele (R27e-3), ou as marcas de um autor ou de uma afiliação (etapa 3k-1b). */
export type PedacoDaPeca = { texto: string } | { trecho: TrechoDoTitulo } | { marcas: string[]; afiliacoes: number[] };

/** As afiliações como saem numa folha: a conta de afiliacoes.ts, com a forma que a peça da afiliação pede. */
export type AfiliacoesNaFolha = AfiliacoesDoTrabalho;

const opcaoDe = <T extends string>(opcoes: readonly T[], valor: string | undefined, padrao: T): T => (opcoes as readonly string[]).includes(valor ?? "") ? (valor as T) : padrao;

/**
 * As afiliações da folha (etapa 3k-1b): a forma vem da peça da afiliação, no modelo (a
 * lista com números da APA ou a nota de rodapé da ABNT; o valor vale para o
 * trabalho todo). Undefined quando a folha não tem a peça da afiliação com o dado do
 * trabalho (sem ela, os autores não levam marca nenhuma). Sem os autores na
 * folha (ou escondidos na versão sem identificação), as afiliações saem na
 * lista, sem marcas, porque as marcas não teriam a quem ligar.
 */
export function afiliacoesDaFolha(
  modelo: ModeloResolvido,
  folha: FolhaEmFaixas,
  faixas: FaixasDaFolha,
  dados: DadosDoTrabalho,
  semIdentificacao: boolean,
): AfiliacoesNaFolha | undefined {
  const pecas = FAIXAS.flatMap((f) => faixas[f]);
  const peca = pecas.find((p) => p.tipo === "dado" && p.campo === "afiliacao" && p.texto === undefined);
  if (!peca) return undefined;
  const autoresNaFolha = !semIdentificacao && pecas.some((p) => p.tipo === "dado" && p.campo === "autores" && p.texto === undefined);
  const forma = opcaoDe<FormaDasAfiliacoes>(FORMAS_DAS_AFILIACOES, valorDaPeca(modelo, peca, "forma", folha)?.texto, "lista com números");
  const numeros = opcaoDe<QuandoNumerarAsAfiliacoes>(QUANDO_NUMERAR_AS_AFILIACOES, valorDaPeca(modelo, peca, "números", folha)?.texto, QUANDO_NUMERAR_AS_AFILIACOES[0]);
  if (autoresNaFolha) return afiliacoesDoTrabalho(dados, forma, numeros);
  const semAutores = afiliacoesDoTrabalho(dados, "lista com números", numeros);
  return { ...semAutores, comMarcas: false, afiliacoes: semAutores.afiliacoes.map((a) => ({ ...a, marca: "" })) };
}

/**
 * Os autores com as marcas das afiliações: na página de título numa linha
 * ("Ana Souza¹, Bruno Lima¹˒² e Carla Dias²"), nas outras folhas um por
 * linha. Só os autores com nome.
 */
function autoresComMarcas(d: DadosDoTrabalho, a: AfiliacoesNaFolha, numaLinha: boolean, e: string): { linhas: string[]; pedacos: PedacoDaPeca[][] } {
  const autores = d.autores.flatMap((nome, i) => (nome.trim() ? [{ nome: nome.trim(), dela: a.dosAutores[i] ?? [] }] : []));
  const comMarca = (x: (typeof autores)[number]): PedacoDaPeca[] =>
    x.dela.length ? [{ texto: x.nome }, { marcas: x.dela.map((n) => a.afiliacoes[n].marca), afiliacoes: x.dela }] : [{ texto: x.nome }];
  const plano = (ps: PedacoDaPeca[]) => ps.map((p) => ("texto" in p ? p.texto : "marcas" in p ? marcasEmSobrescrito(p.marcas, a.forma) : "")).join("");
  if (!numaLinha) {
    const pedacos = autores.map(comMarca);
    return { linhas: pedacos.map(plano), pedacos };
  }
  const linha: PedacoDaPeca[] = [];
  autores.forEach((x, i) => {
    if (i > 0) linha.push({ texto: i === autores.length - 1 ? ` ${e} ` : ", " });
    linha.push(...comMarca(x));
  });
  return linha.length ? { linhas: [plano(linha)], pedacos: [linha] } : { linhas: [], pedacos: [] };
}

/** As linhas de um texto de várias linhas, sem as linhas em branco das pontas. */
const linhasDe = (t: string) => {
  const ls = t.split("\n").map((l) => l.trim());
  while (ls.length && !ls[0]) ls.shift();
  while (ls.length && !ls[ls.length - 1]) ls.pop();
  return ls;
};

/**
 * O que a peça mostra: o dado do trabalho (os autores, um por linha; a
 * natureza montada; o orientador depois do rótulo) ou o que a pessoa escreveu
 * só aqui. A logo não tem texto. Na versão sem identificação, autor,
 * orientador e nota do autor ficam escondidos, mesmo escritos só aqui.
 */
export function textoDaPeca(
  p: PecaDaFolha,
  dados: DadosDoTrabalho,
  modelo: ModeloResolvido,
  semIdentificacao: boolean,
  folha: FolhaEmFaixas = "capa",
  afiliacoes?: AfiliacoesNaFolha,
  abertura?: ComAsPecas,
): TextoDaPeca {
  if (p.tipo === "logo") return { linhas: [], escondida: false, soAqui: false };
  if (p.tipo === "texto") return { linhas: linhasDe(p.texto), escondida: false, soAqui: true };
  if (semIdentificacao && QUEM_ESCREVEU.has(p.campo)) return { linhas: [], escondida: true, soAqui: p.texto !== undefined };
  if (p.texto !== undefined) return { linhas: linhasDe(p.texto), escondida: false, soAqui: true };
  // Etapa 3k-1b: os autores com as marcas das afiliações da folha, e as afiliações com a marca na frente (ou na nota).
  if (afiliacoes && p.campo === "autores" && afiliacoes.comMarcas) {
    return { ...autoresComMarcas(dados, afiliacoes, folha === "paginaDeTitulo", palavraNoIdioma(modelo, "e")), escondida: false, soAqui: false };
  }
  if (afiliacoes && p.campo === "afiliacao") {
    const lista = afiliacoes.afiliacoes;
    if (afiliacoes.comMarcas && afiliacoes.forma === "nota de rodapé") {
      return { linhas: lista.map((a) => `${a.marca} ${a.texto}`), escondida: false, soAqui: false, emNota: true };
    }
    if (!afiliacoes.comMarcas) return { linhas: lista.map((a) => a.texto), escondida: false, soAqui: false };
    return {
      linhas: lista.map((a) => `${marcasEmSobrescrito([a.marca], afiliacoes.forma)} ${a.texto}`),
      pedacos: lista.map((a, n) => [{ marcas: [a.marca], afiliacoes: [n] }, { texto: ` ${a.texto}` }]),
      escondida: false,
      soAqui: false,
    };
  }
  const pedacos = titulosDaPeca(p.campo, dados, abertura);
  return { linhas: linhasDoDado(p.campo, dados, modelo, folha, abertura), ...(pedacos ? { pedacos } : {}), escondida: false, soAqui: false };
}

/** Os resumos em outro idioma que trazem o título do trabalho. */
export const resumosComTitulo = (abertura: ComAsPecas | undefined, d: DadosDoTrabalho) => (abertura?.blocos ?? []).flatMap((b) => (b.tipo === "resumo" && b.idioma !== d.idioma && b.titulo?.trim() ? [b] : []));

/** As linhas de uma peça de título em pedaços, se algum título dela tem aparência (R27e-3). Um por linha, como em `linhasDoDado`. */
function titulosDaPeca(campo: CampoDaPeca, d: DadosDoTrabalho, abertura: ComAsPecas | undefined): PedacoDaPeca[][] | undefined {
  const titulos: (readonly TrechoDoTitulo[])[] =
    campo === "titulo" || campo === "subtitulo" ? [trechosDoTitulo(d, campo)] : campo === "tituloEmOutroIdioma" ? resumosComTitulo(abertura, d).map((r: ComTitulo) => comUmEspaco(trechosDoTitulo(r))) : [];
  return titulos.some(temAparencia) ? titulos.map((t) => semEspacosNasPontas(t).map((trecho) => ({ trecho }))) : undefined;
}

/**
 * Os títulos do trabalho nos outros idiomas (3n-1b, decisão 38, item 9): os
 * que a pessoa escreveu nos resumos em outro idioma, na ordem da Abertura.
 */
export function titulosEmOutroIdioma(abertura: ComAsPecas | undefined, d: DadosDoTrabalho): string[] {
  return resumosComTitulo(abertura, d).map((b) => b.titulo!.trim().replace(/\s+/g, " "));
}

/** Se alguma folha da Abertura mostra os títulos em outro idioma: aí o resumo não repete o título (3n-1b). */
export function tituloEmOutroIdiomaNaFolha(abertura: ComAsPecas, modelo: ModeloResolvido, d: DadosDoTrabalho): boolean {
  return abertura.blocos.some(
    (b) =>
      (FOLHAS_EM_FAIXAS as readonly string[]).includes(b.tipo) &&
      todasAsPecas(faixasDaPagina(b as PaginaDaAbertura | FolhaMontada, modelo, d)).some(({ peca }) => peca.tipo === "dado" && peca.campo === "tituloEmOutroIdioma"),
  );
}

/** As faixas de uma página: a da lista do trabalho (as linhas) ou a das telas de hoje (as faixas). */
export function faixasDaPagina(b: PaginaDaAbertura | FolhaMontada, modelo: ModeloResolvido, d?: DadosDoTrabalho): FaixasDaFolha {
  const folha = b.tipo as FolhaEmFaixas;
  return "linhas" in b ? faixasDasLinhas(modelo, folha, b.linhas, d) : faixasDaFolha(modelo, folha, (b as FolhaMontada).faixas, d);
}

/**
 * As peças que identificam quem escreveu: não saem na versão sem
 * identificação (a banca tem o orientador). A afiliação também: numa avaliação
 * cega, a instituição de cada autor identifica (escolha do Francisco na 3k-2,
 * 30/11/2026).
 */
const PECAS_DE_QUEM_ESCREVEU = ["autores", "orientador", "notaDoAutor", "banca", "afiliacao"] as const satisfies readonly CampoDaPeca[];
const QUEM_ESCREVEU: ReadonlySet<CampoDaPeca> = new Set(PECAS_DE_QUEM_ESCREVEU);

/**
 * De que dados do trabalho cada peça que identifica é feita (R18a). A disciplina anda com o professor: a folha pode
 * mostrá-la, mas ao lado do curso ela diz de quem é a turma, e as propriedades do arquivo não precisam dela.
 */
const DADOS_DE_QUEM_ESCREVEU = {
  autores: ["autores"],
  orientador: ["orientador", "coorientadores", "disciplina"],
  notaDoAutor: ["notaDoAutor"],
  banca: ["banca"],
  afiliacao: ["afiliacoes", "curso", "instituicao"],
} as const satisfies Record<(typeof PECAS_DE_QUEM_ESCREVEU)[number], readonly (keyof DadosDoTrabalho)[]>;

/**
 * Os dados do trabalho que podem ir para as propriedades do arquivo (o Word, o PDF/A, o alto do Markdown): todos, ou,
 * na versão sem identificação, só os que a folha também mostra (a mesma lista, PECAS_DE_QUEM_ESCREVEU).
 */
export function dadosParaAsPropriedades(doc: Pick<Documento, "dados" | "semIdentificacao">): DadosDoTrabalho {
  if (!doc.semIdentificacao) return doc.dados;
  const dados: DadosDoTrabalho = { ...doc.dados };
  for (const campo of PECAS_DE_QUEM_ESCREVEU) {
    for (const dado of DADOS_DE_QUEM_ESCREVEU[campo]) {
      if (dado === "autores") dados.autores = [];
      else delete dados[dado];
    }
  }
  return dados;
}

/**
 * O título das propriedades do PDF e do Word (o que o leitor de PDF mostra na aba): o título escrito nos Dados, inteiro, com a
 * fórmula em texto, ou, sem título, o nome do trabalho no programa. Até a R27o-1 era sempre o nome, que se corta para caber num
 * nome de arquivo. Na versão sem identificação o nome nunca vai, porque muita gente põe o próprio nome nele ("Artigo da Ana").
 */
export function tituloDasPropriedades(doc: Pick<Documento, "dados" | "semIdentificacao">, nomeDoTrabalho: string | undefined): string | undefined {
  const comOSubtitulo = tituloSemIdentificacao(doc);
  if (doc.semIdentificacao) return comOSubtitulo;
  return doc.dados.titulo.trim() || nomeDoTrabalho;
}

/** O nome dos arquivos de dentro do Markdown: o do trabalho ou, na versão sem identificação, o título escrito nos Dados. */
export const nomeSemIdentificacao = (doc: Pick<Documento, "dados" | "semIdentificacao">, nomeDoTrabalho: string): string => (doc.semIdentificacao ? (tituloSemIdentificacao(doc) ?? "") : nomeDoTrabalho);

const tituloSemIdentificacao = (doc: Pick<Documento, "dados">): string | undefined => [doc.dados.titulo, doc.dados.subtitulo].map((t) => t?.trim()).filter(Boolean).join(": ") || undefined;

/**
 * O dado do trabalho como sai na folha. Na página de título da APA, os
 * autores saem numa linha ("Ana, Bia e Caio") e o professor sem rótulo.
 * A nota do autor dá um parágrafo por linha, na ordem da APA.
 */
export function linhasDoDado(campo: CampoDaPeca, d: DadosDoTrabalho, modelo: ModeloResolvido, folha: FolhaEmFaixas = "capa", abertura?: ComAsPecas): string[] {
  const naPaginaDeTitulo = folha === "paginaDeTitulo";
  switch (campo) {
    case "autores": {
      const nomes = d.autores.map((a) => a.trim()).filter(Boolean);
      return naPaginaDeTitulo ? (nomes.length ? [juntarNomes(nomes, palavraNoIdioma(modelo, "e"))] : []) : nomes;
    }
    case "afiliacao": {
      // Etapa 3k-1b: com a lista de afiliações, uma por linha (as marcas dependem da folha: textoDaPeca).
      if (d.afiliacoes?.length) return d.afiliacoes.map((x) => x.texto.trim().replace(/\s+/g, " ")).filter(Boolean);
      const a = afiliacaoDoTrabalho(d);
      return a ? [a] : [];
    }
    case "dataDeEntrega":
      return d.dataDeEntrega ? [dataDoModelo(d.dataDeEntrega, modelo)] : [];
    case "notaDoAutor":
      return PARTES_DA_NOTA_DO_AUTOR.map((parte) => d.notaDoAutor?.[parte]?.trim().replace(/\s*\n\s*/g, " ") ?? "").filter(Boolean);
    case "ano": {
      const ano = anoDoTrabalho(d);
      return ano ? [String(ano)] : [];
    }
    case "natureza": {
      // 3n-1b (decisão 38, item 2): na folha de aprovação, a frase da faculdade, quando a pessoa a escreveu.
      const propria = folha === "folhaDeAprovacao" ? d.textoDaFolhaDeAprovacao?.trim() : undefined;
      if (propria) return linhasDe(propria);
      const n = naturezaDoTrabalho(d);
      return n ? [n] : [];
    }
    case "areaDeConcentracao": {
      const area = d.areaDeConcentracao?.trim().replace(/\s+/g, " ");
      return area ? [`${textoDoModelo(modelo, `${GRUPO_DAS_PECAS[folha]}.areaDeConcentracao`, "rótulo")} ${area}`.trim()] : [];
    }
    case "datasDeSubmissaoEAprovacao": {
      // 3n-1b (NBR 6022): uma linha por data escrita, cada uma depois do rótulo dela.
      const el = `${GRUPO_DAS_PECAS[folha]}.datasDeSubmissaoEAprovacao`;
      const datas: [Data | undefined, string][] = [
        [d.dataDeSubmissao, "rótulo da submissão"],
        [d.dataDeAprovacao, "rótulo da aprovação"],
      ];
      return datas.flatMap(([data, rotulo]) => (data ? [`${textoDoModelo(modelo, el, rotulo)} ${dataDoModelo(data, modelo)}`.trim()] : []));
    }
    case "tituloEmOutroIdioma":
      return titulosEmOutroIdioma(abertura, d);
    case "orientador": {
      const nome = d.orientador?.trim();
      const coorientadores = (d.coorientadores ?? []).map((c) => c.trim().replace(/\s+/g, " ")).filter(Boolean);
      if (naPaginaDeTitulo) return [...(nome ? [nome] : []), ...coorientadores];
      // R27o-4: uma linha por coorientador, logo abaixo, com o rótulo dele.
      const comRotulo = coorientadores.map((c) => `${textoDoModelo(modelo, "abertura.folhaDeRosto", "rótulo do coorientador")} ${c}`.trim());
      if (!nome) return comRotulo;
      const rotulo = valorEfetivo(modelo, "abertura.folhaDeRosto", descricaoDoTipo(d.tipo).deDisciplina ? "rótulo do professor" : "rótulo do orientador")?.texto ?? "";
      return [`${rotulo} ${nome}`.trim(), ...comRotulo];
    }
    case "dataDeAprovacao": {
      const el = `${GRUPO_DAS_PECAS[folha]}.dataDeAprovacao`;
      const rotulo = textoDoModelo(modelo, el, "rótulo");
      const data = d.dataDeAprovacao ? dataDoModelo(d.dataDeAprovacao, modelo) : textoDoModelo(modelo, el, "sem data");
      // 3n-1b (decisão 38, item 2): "Balneário Camboriú, 10 de outubro de 2020".
      const cidade = valorEfetivo(modelo, el, "cidade antes da data")?.valor;
      const comCidade = cidade?.tipo === "simnao" && cidade.valor && d.cidade?.trim() ? `${d.cidade.trim()}, ${data}` : data;
      return data ? [`${rotulo} ${comCidade}`.trim()] : [];
    }
    case "banca":
      // Na folha, cada membro sai com a linha da assinatura (typst.ts); aqui, uma linha por membro, para mostrar.
      return membrosDaBanca(d, modelo, folha).map((m) => [m.nome + m.resto, ...m.deBaixo].join(" · "));
    default: {
      const v = d[campo]?.trim();
      return v ? linhasDe(v) : [];
    }
  }
}

/** Um texto do modelo que pode ser "nenhum" (vazio). */
function textoDoModelo(modelo: ModeloResolvido, elemento: string, propriedade: string): string {
  const v = valorEfetivo(modelo, elemento, propriedade)?.valor;
  return v?.tipo === "texto" ? v.valor : "";
}

/** Um membro da banca como sai embaixo da linha da assinatura. */
export interface MembroNaFolha {
  /** "Prof. Dr. João Silva": a titulação e o nome, com o "destaque do nome" do modelo (R27o-4). */
  nome: string;
  /** " – Orientador": a função e a instituição que vão na mesma linha. */
  resto: string;
  /** As linhas de baixo (3n-1b): a instituição e, se pedir, a função. Sem nada escrito, a linha não sai. */
  deBaixo: string[];
}

const SEPARADORES_DA_FUNCAO: Record<string, (f: string) => string> = {
  travessão: (f) => ` — ${f}`,
  "meia-risca": (f) => ` – ${f}`,
  hífen: (f) => ` - ${f}`,
  vírgula: (f) => `, ${f}`,
  "entre parênteses": (f) => ` (${f})`,
};

/**
 * Os membros da banca como saem na folha de aprovação (NBR 14724: nome,
 * titulação e instituição de cada um, com a assinatura). O orientador usa o
 * nome do campo Orientador (um dado só) e, sem função escrita, a "função do
 * orientador" do modelo; se o nome já começa pela titulação (o campo
 * Orientador traz "Profa. Dra."), ela não sai duas vezes. Membros sem nada
 * escrito não saem.
 */
export function membrosDaBanca(d: DadosDoTrabalho, modelo: ModeloResolvido, folha: FolhaEmFaixas = "folhaDeAprovacao"): MembroNaFolha[] {
  const el = `${GRUPO_DAS_PECAS[folha]}.banca`;
  const separador = SEPARADORES_DA_FUNCAO[valorEfetivo(modelo, el, "separador da função")?.texto ?? ""] ?? SEPARADORES_DA_FUNCAO["meia-risca"];
  const funcaoDoOrientador = textoDoModelo(modelo, el, "função do orientador");
  const funcaoDoCoorientador = textoDoModelo(modelo, el, "função do coorientador");
  // 3n-1b (decisão 38, item 6): a função e a instituição, na linha do nome ou na de baixo (a de sempre: a função
  // na linha do nome, a instituição embaixo). Na linha do nome, a instituição vem depois da função, com o mesmo separador.
  const naLinhaDoNome = (p: string) => valorEfetivo(modelo, el, p)?.texto === "na linha do nome";
  const funcaoNoNome = naLinhaDoNome("função") || valorEfetivo(modelo, el, "função") === undefined;
  const instituicaoNoNome = naLinhaDoNome("instituição");
  const limpo = (s: string | undefined) => s?.trim().replace(/\s+/g, " ") ?? "";
  return (d.banca ?? []).flatMap((m: MembroDaBanca) => {
    const nome = limpo(nomeDoMembro(d, m));
    const titulacao = limpo(m.titulacao);
    const funcao = limpo(m.funcao) || (m.orientador ? funcaoDoOrientador : m.coorientador ? funcaoDoCoorientador : "");
    const instituicao = limpo(m.instituicao);
    if (!nome && !titulacao && !instituicao && !limpo(m.funcao)) return [];
    // O campo Orientador costuma vir com a titulação ("Profa. Dra. Marta Ribeiro"): ela não sai duas vezes.
    const jaTem = !!titulacao && nome.toLocaleLowerCase("pt-BR").startsWith(titulacao.toLocaleLowerCase("pt-BR"));
    const quem = [jaTem ? "" : titulacao, nome].filter(Boolean).join(" ");
    const naLinha = [funcaoNoNome ? funcao : "", instituicaoNoNome ? instituicao : ""].filter(Boolean);
    // Sem nome nem titulação, a primeira da linha sai sem o separador.
    const resto = naLinha.reduce((x, y) => (x || quem ? x + separador(y) : y), "");
    return [{ nome: quem, resto, deBaixo: [funcaoNoNome ? "" : funcao, instituicaoNoNome ? "" : instituicao].filter(Boolean) }];
  });
}

/** Todas as peças da folha, com a faixa e o lugar de cada uma. */
export function todasAsPecas(faixas: FaixasDaFolha): { faixa: (typeof FAIXAS)[number]; indice: number; peca: PecaDaFolha }[] {
  return FAIXAS.flatMap((faixa) => faixas[faixa].map((peca, indice) => ({ faixa, indice, peca })));
}
