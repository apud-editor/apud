// O Editor de modelo (4b-6a, decisão 2), em funções puras: o índice dos assuntos
// (Página e texto, Títulos, Abertura, Citações, Ilustrações, Notas, Referências,
// Depois do texto e Idiomas; o desenho da R4b-6, feito na R6l), a busca de regra, o "Alterado" de cada elemento e o documento de exemplo, que
// tem um bloco de cada tipo para a pessoa clicar e ver as regras dele.
//
// A tela é EditorDeModelo.tsx; a conta de escrever no modelo é
// modelos/editar.ts. As regras de citação (D) e o estilo das referências (G)
// chegam na 4b-6b.

import { FORMA_A_VISTA, FORMA_RECOLHIDA } from "../citacoes/forma-na-tela";
import { listaDaAbertura } from "../forma/abertura-na-lista";
import { comecandoPeloTitulo } from "../forma/titulo-do-comeco";
import { documentoVazio, ordenarAbertura, VERSAO_DO_FORMATO, type Bloco, type Documento, type Imagem, type Referencia, type Trecho } from "../documento/modelo";
import { caminho, elemento as definicaoDoElemento, elementoPeloId } from "../modelos/elementos";
import { linhaDoModelo } from "../editor/como-no-texto-do-modelo";
import { painelDoElemento, ABAS, type LinhaDoPainel } from "../modelos/painel";
import { valorEfetivo } from "../modelos/herdar";
import { regraDeCitacao } from "../modelos/citacoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { normalizar } from "../perfis/texto";
import { aberturaPadrao, comDadosDoModelo, limparDados, resumoDoAssistente } from "./trabalho";
import type { AlvoDoPainel } from "../editor/PainelCompleto";
import { ehTabelaDeIdioma, ELEMENTOS_DOS_IDIOMAS, palavrasDoIdioma } from "./idiomas-do-modelo";

export interface ItemDoIndice {
  /** O que o índice acende e a busca leva: o elemento, ou uma parte das regras de citação ("d-autores"). */
  id: string;
  elemento: string;
  nome: string;
  /** Só estas linhas do painel (as regras de citação, divididas em partes). */
  linhas?: readonly string[];
  /** Destas linhas, as que aparecem logo; as outras, em "Mostrar todas" (R27o-5). */
  aVista?: readonly string[];
}

/**
 * Um assunto do índice (R6l): o mesmo jeito das Configurações do trabalho (os mesmos nomes e os mesmos ícones). "Depois do
 * texto" (glossário, apêndice, anexo, índice remissivo) e "Idiomas" são só do Editor de modelo.
 */
export interface AssuntoDoIndice {
  id: "pagina-e-texto" | "titulos" | "abertura" | "citacoes" | "ilustracoes" | "equacoes" | "enunciados" | "notas" | "referencias" | "depois-do-texto" | "idiomas";
  nome: string;
  itens: ItemDoIndice[];
}

const item = (elemento: string, nome?: string): ItemDoIndice => ({ id: elemento, elemento, nome: nome ?? definicaoDoElemento(elemento).nome });
const regras = (id: string, nome: string, linhas: readonly string[]): ItemDoIndice => ({ id, elemento: "citacoes", nome, linhas });

/** 3n-4b: o fundo da página (o papel timbrado, a moldura): a imagem do modelo e as duas regras de Página que dizem onde ela sai. */
export const REGRAS_DO_FUNDO = ["imagem de fundo", "imagem de fundo, tamanho"] as const;
const fundoDaPagina: ItemDoIndice = { id: "a-fundo", elemento: "pagina", nome: "Fundo da página", linhas: REGRAS_DO_FUNDO };

/** As regras de citação de cada parte (4b-6b): a chamada (sistema; autores; ano e página; expressões; avisos) e a lista. */
/**
 * O sistema de chamada (14a): autor e data ou numérico, a forma do número e o aviso das notas de rodapé. Na tela
 * (14b-2), a parte se chama "Como citar" e a regra "sistema de chamada" é a escolha dela, junto com o estilo.
 */
export const REGRAS_DO_SISTEMA = [
  "sistema de chamada",
  "citação, forma do número",
  // O sistema de notas (14d): só aparecem com "Notas" (linhasDaParte, referencias/como-citar.ts).
  "notas, forma das seguintes",
  "notas, autor na forma curta",
  // As expressões latinas das notas (14d-2): também só com "Notas".
  "expressões latinas",
  "expressões latinas, destaque",
  "sistema numérico, com notas explicativas",
] as const;
export const REGRAS_DOS_AUTORES = [
  "citação, autor na chamada",
  "citação, separador entre autores",
  "citação, dois autores entre parênteses",
  "citação narrativa, separador entre autores",
  "citação narrativa, antes do último autor",
  "citação, três ou mais autores",
  "autores, quatro ou mais",
  "citação, obras iguais com et al.",
  "citação, primeira vez com três a cinco autores",
  "citação, mesmo sobrenome",
  "citação, mesmo sobrenome e iniciais",
  "citação, sigla da instituição",
  "citação, lugar das iniciais",
  "citação narrativa, lugar das iniciais",
  "citação, entidade subordinada",
  "citação, lei",
  "citação, obra sem autor",
  "citação, obra sem autor, título em itálico",
  "citação, obra sem autor, título entre aspas",
] as const;
export const REGRAS_DO_ANO_E_DA_PAGINA = [
  "citação, ano",
  "citação, depois do autor",
  "citação, sem data, marcador",
  "citação, data da obra original",
  "citação, mesmo autor e ano",
  "citação, mesmo autor e ano, ordem das letras",
  "citação, rótulo da página",
  "citação, rótulo de várias páginas",
  "citação, traço entre páginas",
] as const;
export const REGRAS_DAS_EXPRESSOES = [
  "citação de citação, expressão",
  "citação de citação, destaque",
  "citação de citação, vírgula antes",
  "citação de citação, nas referências",
  "citação, destaque seu",
  "citação, destaque seu, onde",
  "citação, tradução sua",
] as const;
export const REGRAS_DOS_AVISOS = ["citação direta sem página", "citação curta, até", "citação em bloco, a partir de", "citação curta, passou do limite"] as const;
export const REGRAS_DA_LISTA = [
  "referências, forma do número",
  "referências, jurisdição do órgão",
  "referências, entidade subordinada",
  "referências, destaque do subtítulo",
  "referências, título da obra",
  "referências, obra sem autor",
  "referências, em itálico",
  "referências, sem local",
  "referências, sem editora",
  "referências, sem local e editora",
  "referências, data provável",
  "referências, cidade da editora",
  "referências, doi dispensa endereço e acesso",
] as const;
/** A forma das peças na lista (R27o-5), em qualquer estilo. As palavras do que falta ("[S. l.]") ficam com as regras da lista. */
export const REGRAS_DA_FORMA_NO_EDITOR: readonly string[] = [...FORMA_A_VISTA, ...FORMA_RECOLHIDA.filter((r) => !(REGRAS_DA_LISTA as readonly string[]).includes(r))];
/** As obras que entram na lista sem citação (5d-1b): valem em qualquer estilo. */
export const REGRAS_DAS_OBRAS_SEM_CITACAO = ["referências, obras consultadas"] as const;
export const REGRAS_POR_CIMA_DO_ESTILO = [
  "estilo, et al. na citação",
  "estilo, et al. na lista",
  "estilo, prenomes",
  "estilo, antes do último autor",
  "estilo, sobrenome",
  "estilo, rótulo do endereço",
  "estilo, rótulo do acesso",
  "estilo, in",
  "estilo, meses",
  "estilo, nome da revista",
] as const;
/** As partes que só o motor do Apud lê: num estilo importado, a chamada e a lista vêm do estilo, e elas não mudam nada. */
export const PARTES_SO_DO_MOTOR_DO_APUD = new Set(["d-autores", "d-ano", "g-lista"]);

/** O índice: os assuntos e os elementos de cada um, na ordem em que aparecem no trabalho. */
export const ASSUNTOS: readonly AssuntoDoIndice[] = [
  {
    id: "pagina-e-texto",
    nome: "Página e texto",
    itens: [item("pagina", "Página e margens"), fundoDaPagina, item("pagina.cabecalho", "Cabeçalho"), item("pagina.numero", "Número da página"), item("texto", "Texto"), item("paragrafo", "Parágrafo"), item("listas", "Listas")],
  },
  {
    id: "titulos",
    nome: "Títulos",
    itens: [1, 2, 3, 4, 5].map((n) => item(`titulos.nivel${n}`, `Título ${n}`)).concat(item("titulos.semNumero", "Títulos sem número"), item("titulos.repetido", "Título no começo do texto")),
  },
  {
    id: "abertura",
    nome: "Abertura",
    itens: [
      // 4b-6c: o nome, o curso, a cidade e a logo da instituição (decisão 5), com as regras da peça da logo.
      { id: "b-instituicao", elemento: "abertura.pecas.logo", nome: "Instituição e logo" },
      item("abertura.capa", "Capa"),
      item("abertura.folhaDeRosto", "Folha de rosto"),
      item("abertura.paginaDeTitulo", "Página de título"),
      item("abertura.fichaCatalografica", "Ficha catalográfica"),
      item("abertura.errata", "Errata"),
      item("abertura.folhaDeAprovacao", "Folha de aprovação"),
      item("abertura.dedicatoria", "Dedicatória"),
      item("abertura.agradecimentos", "Agradecimentos"),
      item("abertura.epigrafe", "Epígrafe"),
      item("abertura.resumo", "Resumo"),
      item("abertura.listas.ilustracoes", "Lista de ilustrações"),
      item("abertura.listas.tabelas", "Lista de tabelas"),
      item("abertura.listas.siglas", "Lista de siglas"),
      item("abertura.listas.simbolos", "Lista de símbolos"),
      item("abertura.sumario", "Sumário"),
    ],
  },
  {
    id: "citacoes",
    nome: "Citações",
    itens: [
      regras("d-sistema", "Como citar", REGRAS_DO_SISTEMA),
      regras("d-autores", "Autores na chamada", REGRAS_DOS_AUTORES),
      regras("d-ano", "Ano e página", REGRAS_DO_ANO_E_DA_PAGINA),
      regras("d-expressoes", "Apud, grifo e tradução", REGRAS_DAS_EXPRESSOES),
      regras("d-avisos", "Avisos", REGRAS_DOS_AVISOS),
      item("citacaoLonga", "Citação longa"),
    ],
  },
  {
    id: "ilustracoes",
    nome: "Ilustrações",
    itens: [item("ilustracoes.figura", "Figura"), item("ilustracoes.tabela", "Tabela"), item("ilustracoes.tabela.quadro", "Quadro"), item("ilustracoes.codigo", "Código"), item("ilustracoes.algoritmo", "Algoritmo")],
  },
  { id: "equacoes", nome: "Equações", itens: [item("equacoes")] },
  { id: "enunciados", nome: "Teoremas e definições", itens: [item("enunciados")] },
  { id: "notas", nome: "Notas", itens: [item("nota", "Nota de rodapé")] },
  {
    id: "referencias",
    nome: "Referências",
    itens: [
      regras("g-estilo", "Estilo das referências", REGRAS_POR_CIMA_DO_ESTILO),
      { ...regras("g-forma", "Forma das referências", REGRAS_DA_FORMA_NO_EDITOR), aVista: FORMA_A_VISTA },
      item("referencias", "Lista de referências"),
      regras("g-sem-citacao", "Obras consultadas", REGRAS_DAS_OBRAS_SEM_CITACAO),
      regras("g-lista", "Autores e títulos na lista", REGRAS_DA_LISTA),
    ],
  },
  // O que vem depois do texto (R6l, o desenho da R4b-6): um assunto próprio.
  { id: "depois-do-texto", nome: "Depois do texto", itens: [item("depois.glossario", "Glossário"), item("depois.apendice", "Apêndice"), item("depois.anexo", "Anexo"), item("depois.indice", "Índice remissivo")] },
  // 3n-4d: as palavras do modelo em cada idioma (as tabelas da 3n-3a): cada palavra em português ao lado da tradução.
  { id: "idiomas", nome: "Idiomas", itens: ELEMENTOS_DOS_IDIOMAS.map((e) => item(e)) },
];

/** O assunto do índice em que um item mora. */
export function assuntoDoItem(id: string): AssuntoDoIndice | undefined {
  return ASSUNTOS.find((a) => a.itens.some((i) => i.id === id));
}

/** O item do índice com esse id (um elemento, ou uma parte das regras de citação). */
export function itemDoIndice(id: string): ItemDoIndice | undefined {
  for (const m of ASSUNTOS) for (const i of m.itens) if (i.id === id) return i;
  return undefined;
}

/** O item do índice em que a regra de citação mora ("citação, ano" → "d-ano"). */
export function itemDaRegra(nome: string): ItemDoIndice | undefined {
  for (const m of ASSUNTOS) for (const i of m.itens) if (i.linhas?.includes(nome)) return i;
  return undefined;
}

/** O nome de um elemento (ou de um item) no índice ("Citação longa"), ou o da árvore. */
export function nomeNoIndice(id: string): string {
  return itemDoIndice(id)?.nome ?? elementoPeloId(id)?.nome ?? id;
}

/** O alvo do painel para um item escolhido no índice (sem bloco: não há "só este"). */
export function alvoDoElemento(id: string, linha?: string): Omit<AlvoDoPainel, "chave" | "escreverExcecoes"> {
  const i = itemDoIndice(id);
  return { elemento: i?.elemento ?? id, nome: nomeNoIndice(id), frase: "este elemento", ...(i?.linhas ? { linhas: i.linhas } : {}), ...(i?.aVista ? { aVista: i.aVista } : {}), ...(linha ? { linha } : {}) };
}

/** As linhas do painel de um elemento, em todas as abas e partes (Figura: também a identificação e a fonte). */
function linhasDoPainel(deCima: ModeloResolvido, modelo: ModeloResolvido, i: ItemDoIndice, camada: string): LinhaDoPainel[] {
  try {
    const todas = painelDoElemento(deCima, modelo, i.elemento, undefined, camada).secoes.flatMap((s) => ABAS.flatMap((a) => s.abas[a].map((l) => linhaDoModelo(modelo, camada, l))));
    return i.linhas ? todas.filter((l) => i.linhas!.includes(l.propriedade)) : todas;
  } catch {
    return [];
  }
}

/**
 * Os elementos do índice que o modelo muda em relação ao de cima: alguma linha
 * do painel dele é escrita pelo próprio modelo, no elemento (o ponto do índice
 * e "só o que mudou").
 */
export function elementosAlterados(deCima: ModeloResolvido, modelo: ModeloResolvido): Set<string> {
  const nome = modelo.identificacao.nome;
  const saida = new Set<string>();
  // Só o que o elemento escreve (ou o grupo dele, como Títulos), e não o que ele segue de um de cima (o Parágrafo segue o alinhamento do Texto).
  const proprio = (l: LinhaDoPainel) => l.origem === "este trabalho" && !l.doTrabalho && (!l.onde || l.onde === l.todosEm);
  for (const m of ASSUNTOS) for (const i of m.itens) if (linhasDoPainel(deCima, modelo, i, nome).some(proprio)) saida.add(i.id);
  // As tabelas de idioma não têm linhas de painel: o idioma acende quando o modelo escreve alguma palavra dele (3n-4d).
  for (const e of ELEMENTOS_DOS_IDIOMAS) if ([...(modelo.valores.get(e)?.values() ?? [])].some((v) => v.de === nome)) saida.add(e);
  // O estilo das referências não é uma linha do painel: o modelo que escreve o dele acende "Estilo das referências".
  if (valorEfetivo(modelo, "citacoes", "estilo csl")?.de === nome) saida.add("g-estilo");
  return saida;
}

export interface RegraAchada {
  /** O item do índice (o elemento, ou a parte das regras de citação). */
  elemento: string;
  /** A propriedade (a linha do painel); sem ela, o achado é o próprio elemento. */
  linha?: string;
  rotulo: string;
  /** "Citações · Citação longa". */
  onde: string;
}

/**
 * A busca de regra ("et al." leva à regra; "recuo" mostra todos os recuos):
 * todas as palavras, sem acento, no nome da regra, no do elemento ou no do
 * assunto. Primeiro os elementos, depois as regras, na ordem do índice.
 */
export function buscarRegras(deCima: ModeloResolvido, modelo: ModeloResolvido, texto: string, maximo = 40): RegraAchada[] {
  const palavras = normalizar(texto).split(/\s+/).filter(Boolean);
  if (!palavras.length) return [];
  const casa = (t: string) => {
    const n = normalizar(t);
    return palavras.every((p) => n.includes(p));
  };
  const elementos: RegraAchada[] = [];
  const achadas: RegraAchada[] = [];
  for (const m of ASSUNTOS) {
    for (const i of m.itens) {
      const onde = `${m.nome} · ${i.nome}`;
      if (casa(`${i.nome} ${m.nome}`)) elementos.push({ elemento: i.id, rotulo: i.nome, onde: m.nome });
      const vistas = new Set<string>();
      // A tabela de um idioma: cada palavra e cada data é uma regra que a busca acha (pela palavra ou pela tradução).
      if (ehTabelaDeIdioma(i.elemento)) {
        for (const p of palavrasDoIdioma(modelo, i.elemento)) if (casa(p.texto)) achadas.push({ elemento: i.id, linha: p.propriedade, rotulo: `${p.rotulo} (${i.nome})`, onde });
        continue;
      }
      for (const l of linhasDoPainel(deCima, modelo, i, modelo.identificacao.nome)) {
        // O nome inteiro da regra também conta ("citação, três ou mais autores" acha com "citação"); desde a
        // 5c-2, também as opções ("maiúsculas" acha o autor na chamada) e o nome das Escolhas do autor.
        const daCitacao = regraDeCitacao(l.propriedade);
        const extra = daCitacao ? `${l.opcoes?.join(" ") ?? ""} ${daCitacao.naTela?.nome ?? ""}` : "";
        if (vistas.has(l.propriedade) || !casa(`${l.rotulo} ${l.propriedade} ${i.nome} ${extra}`)) continue;
        vistas.add(l.propriedade);
        achadas.push({ elemento: i.id, linha: l.propriedade, rotulo: l.rotulo, onde });
      }
    }
  }
  return [...elementos, ...achadas].slice(0, maximo);
}

/** O caminho do elemento ("Títulos › Nível 2"), para as dicas. */
export const caminhoNoIndice = (elemento: string) => caminho(elemento);

// ---------------------------------------------------------------------------
// O documento de exemplo

const t = (texto: string): Trecho => ({ texto });
const it = (texto: string): Trecho => ({ texto, marcas: ["italico"] });

/** As obras citadas no exemplo (as do documento de prova). */
const REFERENCIAS_DO_EXEMPLO: Referencia[] = [
  {
    id: "costa2021",
    tipo: "capitulo",
    autores: [{ sobrenome: "Costa", prenomes: "Helena" }],
    titulo: "O acolhimento no serviço de saúde mental",
    data: { ano: 2021 },
    cidade: "Porto Alegre",
    editora: "Artmed",
    paginas: "9-30",
    publicacao: { titulo: "Psicologia e saúde coletiva", subtitulo: "práticas no SUS", organizadores: [{ sobrenome: "Melo", prenomes: "Rui" }, { sobrenome: "Nunes", prenomes: "Sara" }] },
  },
  {
    id: "dias2025",
    tipo: "artigo",
    autores: [{ sobrenome: "Dias", prenomes: "Eva" }, { sobrenome: "Lopes", prenomes: "Ivo" }],
    titulo: "Vínculo terapêutico na atenção psicossocial",
    data: { ano: 2025, mes: 3 },
    paginas: "1-15",
    publicacao: { titulo: "Psicologia em Estudo", cidade: "Maringá", volume: "10", numero: "2" },
    doi: "10.0000/pe.2025.0102",
  },
  {
    id: "silva2019",
    tipo: "livro",
    autores: [{ sobrenome: "Silva", prenomes: "João Pedro" }],
    titulo: "Psicologia clínica",
    subtitulo: "fundamentos e prática",
    data: { ano: 2019 },
    edicao: "2",
    cidade: "Petrópolis",
    editora: "Vozes",
  },
] as Referencia[];

/** A figura do exemplo: um fluxo de três passos, desenhado em SVG (só letras sem acento, para caber no base64 direto). */
const SVG_DA_FIGURA = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="140" viewBox="0 0 480 140"><rect width="480" height="140" fill="#fff"/><g font-family="Arial" font-size="15" text-anchor="middle" fill="#222"><rect x="10" y="45" width="130" height="50" rx="8" fill="#f4f3ed" stroke="#201e19"/><text x="75" y="75">Chegada</text><rect x="175" y="45" width="130" height="50" rx="8" fill="#f4f3ed" stroke="#201e19"/><text x="240" y="75">Escuta</text><rect x="340" y="45" width="130" height="50" rx="8" fill="#f4f3ed" stroke="#201e19"/><text x="405" y="75">Plano</text></g><g stroke="#201e19" stroke-width="2"><line x1="140" y1="70" x2="170" y2="70"/><line x1="305" y1="70" x2="335" y2="70"/></g></svg>`;

const FIGURA_DO_EXEMPLO: Imagem = { id: "exemplo-fluxo-1", formato: "svg", dados: btoa(SVG_DA_FIGURA), largura: 480, altura: 140, nome: "fluxo.svg" };

const BLOCOS_DO_EXEMPLO: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [t("Introdução")] },
  {
    tipo: "paragrafo",
    trechos: [
      t("O acolhimento é a porta de entrada do serviço. Segundo "),
      { citacao: { tipo: "narrativa", obra: { referencia: "dias2025" } } },
      t(", a escuta qualificada reduz as desistências nas primeiras semanas, e o vínculo se forma cedo "),
      { citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } },
      t("."),
    ],
  },
  {
    tipo: "citacaoLonga",
    paragrafos: [
      [
        t("A escuta não é um procedimento: é uma posição ética diante do sofrimento do outro, e é nela que o serviço se reconhece como lugar de cuidado, e não apenas de triagem, encaminhamento ou espera "),
        { citacao: { tipo: "parenteses", direta: true, obras: [{ referencia: "costa2021", localizador: { tipo: "pagina", valor: "23" } }] } },
        t("."),
      ],
    ],
  },
  {
    tipo: "paragrafo",
    trechos: [
      t("Este trabalho descreve a rotina do acolhimento num serviço-escola"),
      { nota: { trechos: [{ texto: "O nome do serviço foi omitido, como combinado com a coordenação." }] } },
      t(" e o que mudou depois da supervisão em grupo."),
    ],
  },
  { tipo: "titulo", nivel: 2, trechos: [t("Objetivos")] },
  {
    tipo: "lista",
    sequencia: false,
    itens: [{ trechos: [t("descrever as etapas do acolhimento;")] }, { trechos: [t("comparar o tempo de espera antes e depois da mudança;")] }, { trechos: [t("propor um roteiro para a primeira escuta.")] }],
  },
  { tipo: "titulo", nivel: 1, trechos: [t("Método")] },
  { tipo: "titulo", nivel: 2, trechos: [t("Participantes")] },
  { tipo: "paragrafo", trechos: [t("Participaram 30 pessoas atendidas entre março e junho, que aceitaram responder a uma entrevista curta.")] },
  { tipo: "titulo", nivel: 3, trechos: [t("Como os dados foram lidos")] },
  { tipo: "paragrafo", trechos: [t("As entrevistas foram transcritas e lidas por temas, em três passos, como mostra a Figura 1.")] },
  { tipo: "figura", imagem: FIGURA_DO_EXEMPLO.id, titulo: [t("Etapas do acolhimento")], fonte: [], fontePropria: true, largura: 70 },
  {
    tipo: "tabela",
    titulo: [t("Temas das entrevistas")],
    fonte: [],
    fontePropria: true,
    cabecalho: 1,
    linhas: [
      [[t("Tema")], [t("Relatos")], [t("%")]],
      [[t("Escuta e acolhimento")], [t("12")], [t("40")]],
      [[t("Acesso ao serviço")], [t("9")], [t("30")]],
      [[t("Tempo de espera")], [t("9")], [t("30")]],
    ],
  },
  // Os cinco níveis em sequência (17e-A): pular do 1 ao 4 fazia o número sair "3.0.0.1", e parecia erro do Apud.
  { tipo: "titulo", nivel: 1, trechos: [t("Resultados")] },
  { tipo: "titulo", nivel: 2, trechos: [t("O que as pessoas contaram")] },
  { tipo: "titulo", nivel: 3, trechos: [t("O primeiro dia")] },
  { tipo: "titulo", nivel: 4, trechos: [t("A primeira escuta")] },
  { tipo: "paragrafo", trechos: [t("A maioria das pessoas citou a primeira conversa como o momento em que decidiu continuar.")] },
  { tipo: "titulo", nivel: 5, trechos: [t("Quem acolhe")] },
  { tipo: "paragrafo", trechos: [t("Ser recebido pela mesma pessoa nas duas primeiras vezes apareceu em "), it("quase todos"), t(" os relatos.")] },
  {
    tipo: "lista",
    sequencia: true,
    itens: [{ trechos: [t("chegada e cadastro;")] }, { trechos: [t("primeira escuta;")] }, { trechos: [t("plano de cuidado combinado com a pessoa.")] }],
  },
  { tipo: "titulo", nivel: 1, trechos: [t("Considerações finais")] },
  { tipo: "paragrafo", trechos: [t("O acolhimento mudou quando passou a ser feito por quem continua o atendimento.")] },
  { tipo: "referencias" },
];

/**
 * O documento de exemplo do Editor de modelo: um trabalho curto com um bloco
 * de cada tipo (títulos dos cinco níveis, parágrafo com citações e nota,
 * citação longa, as duas listas, figura, tabela e a lista de referências) e a
 * Abertura que o modelo põe num TCC (capa e folha de rosto na ABNT, a página
 * de título na APA), com o resumo e, na APA, o título no começo do texto. Não é salvo: serve para ver as regras.
 */
export function documentoDeExemplo(modelo: ModeloResolvido, agora = new Date()): Documento {
  const doc = documentoVazio();
  const dados = limparDados(
    comDadosDoModelo(
      {
        ...doc.dados,
        tipo: "tcc",
        titulo: "O acolhimento num serviço-escola",
        subtitulo: "um estudo de exemplo",
        autores: ["Ana Souza"],
        ano: agora.getFullYear(),
        curso: "Psicologia",
        instituicao: "Universidade Exemplo",
        orientador: "Maria Lima",
        cidade: "Cidade Exemplo",
      },
      modelo,
    ),
  );
  let abertura = aberturaPadrao("tcc", modelo);
  const resumo = resumoDoAssistente(
    "pt-BR",
    "Este é um resumo de exemplo. Ele mostra como o modelo arruma o título, o texto e as palavras-chave do resumo.",
    "acolhimento; escuta; serviço-escola",
  );
  if (resumo) abertura = { ...abertura, blocos: ordenarAbertura([...abertura.blocos, resumo]) };
  const exemplo: Documento = {
    versao: VERSAO_DO_FORMATO,
    dados,
    blocos: [...listaDaAbertura(abertura.blocos, modelo), ...BLOCOS_DO_EXEMPLO],
    referencias: REFERENCIAS_DO_EXEMPLO,
    imagens: [FIGURA_DO_EXEMPLO],
  };
  return comecandoPeloTitulo(exemplo, modelo);
}
