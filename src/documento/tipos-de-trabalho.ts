// Os tipos de trabalho (R3g-4): uma lista só, de 9 tipos e "Sem tipo" (a página em branco). Juntou os 4 tipos
// de antes (trabalho de disciplina, relatório de estágio, artigo e TCC) e os 7 esqueletos de texto da 16d.
//
// Tudo o que o tipo muda mora aqui, numa linha por tipo, e o resto do Apud pergunta à linha, nunca ao nome
// do tipo: o motor ("comoArtigo"), o que liga sozinho na Abertura de um trabalho novo ("abertura"), as
// seções que ele traz ("secoes"), a frase da natureza e o rótulo de quem orienta ("deDisciplina") e o que
// é só do artigo de revista ("paraRevista"). Assim, um tipo novo (um dia, um tipo da pessoa) é uma linha a
// mais, sem mexer no motor.
//
// O tipo é só o ponto de partida: depois de criado, a pessoa liga e desliga o que quiser na Abertura, muda
// as seções, e trocar o tipo (Configurações › Trabalho) não mexe no texto.

import type { Bloco, NivelDeTitulo, TipoDeTrabalho } from "./modelo";

/** O que pode ligar sozinho na Abertura de um trabalho novo (só entra se o modelo pede: `pedidoNoModelo`). */
export type PecaQueLiga = "capa" | "folhaDeRosto" | "paginaDeTitulo" | "sumario";

/** Uma seção que o tipo traz: um título, com o nível, ou a lista de referências do trabalho. */
export type SecaoDoTipo = { tipo: "secao"; nivel: NivelDeTitulo; titulo: string } | { tipo: "referencias" };

export interface DescricaoDoTipoDeTrabalho {
  tipo: TipoDeTrabalho;
  /** O nome, como aparece no Novo trabalho e nas Configurações. */
  nome: string;
  /** Uma frase que diz para que serve. */
  explicacao: string;
  /**
   * Se comporta como o artigo no motor: a página nova "menos em artigo" do modelo (antes do Título 1, da
   * lista de referências e do texto depois da Abertura) não acontece. Muda o PDF e o Word.
   */
  comoArtigo: boolean;
  /** O que liga sozinho num trabalho novo, se o modelo pede (a APA não pede capa, e a ABNT não pede página de título). */
  abertura: readonly PecaQueLiga[];
  /** As seções que o tipo traz num trabalho novo: só uma sugestão de estrutura, como títulos (sem as dicas da 16d). */
  secoes: readonly SecaoDoTipo[];
  /**
   * Entregue ao professor de uma disciplina: a frase da natureza diz "à disciplina de…" (e "na disciplina"
   * no fim), e quem orienta aparece com o rótulo do professor, e não com o do orientador.
   */
  deDisciplina: boolean;
  /** O começo da frase da natureza ("Trabalho apresentado", "Resenha apresentada"…). */
  apresentado: string;
  /** O fim da frase da natureza, quando a disciplina está escrita (ou o tipo não é de disciplina). */
  requisito: string;
  /** Um texto para revista: a página de título da APA no modo profissional e a data de submissão nos dados. */
  paraRevista: boolean;
}

/** As seções escritas como no Markdown: "# Título" (o nível é o número de "#") e "@referências" (a lista). */
function secoes(...linhas: string[]): SecaoDoTipo[] {
  return linhas.map((l) => {
    if (l === "@referências") return { tipo: "referencias" };
    const m = /^(#{1,5}) (.+)$/.exec(l);
    if (!m) throw new Error(`Seção mal escrita: ${l}`);
    return { tipo: "secao", nivel: m[1].length as NivelDeTitulo, titulo: m[2] };
  });
}

/** A Abertura do trabalho acadêmico (NBR 14724): capa e folha de rosto (na APA, a página de título). */
const COMPLETA: readonly PecaQueLiga[] = ["capa", "folhaDeRosto", "paginaDeTitulo"];
/** A Abertura do artigo (NBR 6022): sem capa e sem folha de rosto (na APA, a página de título). */
const DE_ARTIGO: readonly PecaQueLiga[] = ["paginaDeTitulo"];

const NA_DISCIPLINA = "como requisito parcial para aprovação na disciplina";

/** A lista, na ordem em que aparece (escolha 2 do Francisco, 13/12/2026; a ordem da R3e). */
export const TIPOS_DE_TRABALHO_DESCRITOS: readonly DescricaoDoTipoDeTrabalho[] = [
  {
    tipo: "semTipo",
    nome: "Sem tipo",
    explicacao: "A página em branco: nada entra sozinho.",
    // A decisão 1 do Claude (R3g-4): nada liga na Abertura, e a página nova segue o modelo como num trabalho
    // que não é artigo (o que a norma faz num trabalho acadêmico). Quem quer o jeito do artigo escolhe "Artigo".
    comoArtigo: false,
    abertura: [],
    secoes: [],
    deDisciplina: true,
    apresentado: "Trabalho apresentado",
    requisito: NA_DISCIPLINA,
    paraRevista: false,
  },
  {
    tipo: "artigo",
    nome: "Artigo",
    explicacao: "Um texto curto para uma revista ou um evento.",
    comoArtigo: true,
    abertura: DE_ARTIGO,
    // NBR 6022 (introdução, desenvolvimento e considerações finais), com o desenvolvimento aberto no jeito da APA.
    secoes: secoes("# Introdução", "# Referencial teórico", "# Método", "## Participantes ou material", "## Instrumentos e procedimentos", "## Análise dos dados", "# Resultados", "# Discussão", "# Considerações finais", "@referências"),
    deDisciplina: false,
    apresentado: "Artigo apresentado",
    requisito: "como requisito parcial para aprovação",
    paraRevista: true,
  },
  {
    tipo: "disciplina",
    nome: "Trabalho de disciplina",
    explicacao: "Um trabalho entregue ao professor de uma disciplina.",
    comoArtigo: false,
    abertura: COMPLETA,
    // As seções aprovadas pelo Francisco (R3e).
    secoes: secoes("# Introdução", "# Desenvolvimento", "# Considerações finais", "@referências"),
    deDisciplina: true,
    apresentado: "Trabalho apresentado",
    requisito: NA_DISCIPLINA,
    paraRevista: false,
  },
  {
    tipo: "estudoDeCaso",
    nome: "Estudo de caso",
    explicacao: "Para contar e analisar um caso, do jeito da Psicologia e da Saúde.",
    comoArtigo: false,
    abertura: COMPLETA,
    // O costume da Psicologia e da Saúde: o caso apresentado com cuidado ético, e a discussão que o liga à teoria.
    secoes: secoes(
      "# Introdução",
      "# Referencial teórico",
      "# Método",
      "## Tipo de estudo",
      "## Participante e contexto",
      "## Procedimentos",
      "## Cuidados éticos",
      "# Apresentação do caso",
      "## Identificação e queixa",
      "## História e contexto",
      "## Intervenção ou acompanhamento",
      "# Discussão",
      "# Considerações finais",
      "@referências",
    ),
    deDisciplina: true,
    apresentado: "Estudo de caso apresentado",
    requisito: NA_DISCIPLINA,
    paraRevista: false,
  },
  {
    tipo: "relatoDeExperiencia",
    nome: "Relato de experiência",
    explicacao: "Para contar uma vivência, como um estágio ou um projeto, e refletir sobre ela.",
    comoArtigo: false,
    abertura: COMPLETA,
    // O costume da Saúde, da Psicologia e da Educação: a experiência situada, descrita e refletida.
    secoes: secoes("# Introdução", "# Objetivo", "# Contexto da experiência", "## Lugar e período", "## Pessoas envolvidas", "# Descrição da experiência", "# Discussão", "# Considerações finais", "@referências"),
    deDisciplina: true,
    apresentado: "Relato de experiência apresentado",
    requisito: NA_DISCIPLINA,
    paraRevista: false,
  },
  {
    tipo: "estagio",
    nome: "Relatório de estágio",
    explicacao: "O relato do que você viveu e aprendeu no estágio.",
    comoArtigo: false,
    abertura: [...COMPLETA, "sumario"],
    // As seções aprovadas pelo Francisco (R3e).
    secoes: secoes("# Introdução", "# O local do estágio", "# Atividades desenvolvidas", "# Discussão", "# Considerações finais", "@referências"),
    deDisciplina: false,
    apresentado: "Relatório de estágio apresentado",
    requisito: "como requisito parcial para aprovação no estágio",
    paraRevista: false,
  },
  {
    tipo: "projetoDePesquisa",
    nome: "Projeto de pesquisa",
    explicacao: "Para planejar uma pesquisa antes de fazê-la, com objetivos, método e cronograma.",
    comoArtigo: false,
    abertura: COMPLETA,
    // NBR 15287 (os elementos textuais do projeto).
    secoes: secoes(
      "# Introdução",
      "## Tema e problema",
      "## Hipótese",
      "## Objetivos",
      "## Justificativa",
      "# Referencial teórico",
      "# Metodologia",
      "## Tipo de pesquisa",
      "## Participantes ou material",
      "## Instrumentos e procedimentos",
      "## Análise dos dados",
      "## Cuidados éticos",
      "# Recursos",
      "# Cronograma",
      "@referências",
    ),
    deDisciplina: true,
    apresentado: "Projeto de pesquisa apresentado",
    requisito: NA_DISCIPLINA,
    paraRevista: false,
  },
  {
    tipo: "resenha",
    nome: "Resenha",
    explicacao: "Para apresentar e avaliar um livro ou um artigo.",
    comoArtigo: true,
    abertura: DE_ARTIGO,
    // NBR 6028 (resumo, resenha e recensão).
    secoes: secoes("# Referência da obra", "# Apresentação", "# Resumo do conteúdo", "# Análise crítica", "# Indicação"),
    deDisciplina: true,
    apresentado: "Resenha apresentada",
    requisito: NA_DISCIPLINA,
    paraRevista: false,
  },
  {
    tipo: "fichamento",
    nome: "Fichamento",
    explicacao: "Para anotar o que você leu: a ideia central, as citações e o seu comentário.",
    comoArtigo: true,
    abertura: DE_ARTIGO,
    secoes: secoes("# Referência da obra", "# Ideia central", "# Resumo", "# Citações para guardar", "# Comentários"),
    deDisciplina: true,
    apresentado: "Fichamento apresentado",
    requisito: NA_DISCIPLINA,
    paraRevista: false,
  },
  {
    tipo: "tcc",
    nome: "TCC (monografia)",
    explicacao: "O trabalho final do curso, com referencial, método, resultados e conclusão.",
    comoArtigo: false,
    abertura: [...COMPLETA, "sumario"],
    // NBR 14724 (introdução, desenvolvimento e conclusão).
    secoes: secoes(
      "# Introdução",
      "## Contexto e problema",
      "## Objetivos",
      "## Justificativa",
      "# Referencial teórico",
      "# Metodologia",
      "## Tipo de pesquisa",
      "## Participantes ou material",
      "## Instrumentos e procedimentos",
      "## Análise dos dados",
      "## Cuidados éticos",
      "# Resultados e discussão",
      "# Considerações finais",
      "@referências",
    ),
    deDisciplina: false,
    apresentado: "Trabalho de Conclusão de Curso apresentado",
    requisito: "como requisito parcial para a conclusão do curso",
    paraRevista: false,
  },
];

/** A linha do tipo. Todo tipo que o arquivo aceita tem uma (o teste confere). */
export function descricaoDoTipo(tipo: TipoDeTrabalho): DescricaoDoTipoDeTrabalho {
  const d = TIPOS_DE_TRABALHO_DESCRITOS.find((t) => t.tipo === tipo);
  if (!d) throw new Error(`Tipo de trabalho sem descrição: ${tipo}`);
  return d;
}

/** O tipo se comporta como o artigo no motor? (A página nova "menos em artigo" não acontece.) */
export const comoArtigo = (tipo: TipoDeTrabalho): boolean => descricaoDoTipo(tipo).comoArtigo;

/** O nome do tipo, como aparece na tela. */
export const nomeDoTipo = (tipo: TipoDeTrabalho): string => descricaoDoTipo(tipo).nome;

/**
 * Os blocos que as seções do tipo põem no texto de um trabalho novo: cada seção é um título de verdade (a
 * pessoa muda ou apaga) com um parágrafo vazio embaixo, onde ela escreve; a lista de referências entra onde
 * o tipo a põe. O texto termina sempre num parágrafo. Sem seções ("Sem tipo"): nenhum bloco.
 */
export function blocosDoTipo(tipo: TipoDeTrabalho): Bloco[] {
  const blocos: Bloco[] = [];
  for (const s of descricaoDoTipo(tipo).secoes) {
    if (s.tipo === "referencias") blocos.push({ tipo: "referencias" });
    else blocos.push({ tipo: "titulo", nivel: s.nivel, trechos: [{ texto: s.titulo }] }, { tipo: "paragrafo", trechos: [] });
  }
  if (blocos.length && blocos[blocos.length - 1].tipo !== "paragrafo") blocos.push({ tipo: "paragrafo", trechos: [] });
  return blocos;
}
