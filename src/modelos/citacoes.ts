// A lista única de regras de citação e referência (etapa 5a-3, decisões 11, 16
// e 24 da V2): as regras do elemento "Citações e referências", as mesmas em
// qualquer modelo, de qualquer norma.
//
// Até a 5a-2, cada norma tinha o seu esquema (src/perfis/esquema-abnt.ts e
// esquema-apa.ts), o modelo escolhia um deles pela "norma do modelo", e o motor
// lia muitas regras pela presença: "a regra existe" era a forma ligada, e o
// modelo sem a regra não a aplicava. Agora:
//   - a lista é uma só, e toda regra vale em qualquer modelo (paridade);
//   - o que era "a regra existe" virou um valor, e a falta da regra virou o
//     valor neutro, que o Em branco dá (modelos/em-branco.txt). Exemplo:
//     "citação, entidade subordinada: só a entidade principal" (ABNT) ou
//     "o nome inteiro" (Em branco, APA);
//   - o motor (citacoes/motor.ts), a preparação das referências
//     (citacoes/preparar.ts), o aviso da citação longa (citacoes/limite.ts) e o
//     conversor leem os valores pelo `LeitorDeCitacoes` abaixo;
//   - o que cada valor muda num estilo CSL é do estilo (citacoes/estilos.ts),
//     e não da norma.
//
// Duas espécies de regra:
//   - **com efeito** (`aplicada`): o Apud aplica o valor. Todo modelo tem um
//     valor para ela, porque o Em branco dá um (modelos/conferir.ts confere), e
//     a cópia do modelo de um trabalho antigo é completada ao abrir
//     (modelos/arquivo.ts). Por isso ela não pode ficar "desligada";
//   - **só o que a norma diz** (sem `aplicada`): fica guardada, com a fonte, sem
//     efeito no PDF ("citação, várias obras: ponto e vírgula, em ordem
//     alfabética", os modelos de referência para conferência).
//
// Nada aqui é valor de norma: só o nome e o tipo de cada regra. Os valores
// ficam nos modelos (pasta modelos/). Os nomes continuam os da versão 1 (os
// trabalhos guardam a cópia do modelo com eles); os novos seguem o mesmo jeito:
// "citação, …" para a chamada entre parênteses, "citação narrativa, …" para a
// citação com o autor no texto e "referências, …" para a lista.

import type { PerfilResolvido, Regra, Valor } from "../perfis/tipos";
import { normalizar } from "../perfis/texto";
import { NOMES_DOS_TIPOS } from "../perfis/tipos-de-referencia";
import { arquivoCsl, lista, modelo, opcao, simNao, texto, type TipoValor } from "../perfis/valores";
import { USOS_DA_SIGLA, type NivelDaEntidade } from "../citacoes/instituicao";
import { FORMAS_DO_VOLUME } from "../citacoes/lugar-das-pecas";
import { COMO_NO_ESTILO, etAlPorCima, listaOuNenhuma, mesesOuComoNoEstilo, quantidadeOuSemLimite, textoOuComoNoEstilo, textoOuNenhum } from "./valores";

export interface RegraDeCitacao {
  nome: string;
  tipo: TipoValor;
  /** O Apud aplica o valor (o Em branco dá um a toda regra assim). */
  aplicada?: boolean;
  /**
   * Como a regra aparece nas "Escolhas do autor", quando o modelo a deixa como
   * escolha (desde a 5c, decisão 11: as Escolhas do autor da fase 2 são parte
   * desta lista, e a tela segue a ordem dela): o nome curto e a explicação, em
   * português simples. Só texto da tela; as opções e o padrão vêm do modelo.
   */
  naTela?: { nome: string; explicacao: string };
}

const com = (nome: string, tipo: TipoValor, naTela?: RegraDeCitacao["naTela"]): RegraDeCitacao => ({ nome, tipo, aplicada: true, ...(naTela ? { naTela } : {}) });
const so = (nome: string, tipo: TipoValor): RegraDeCitacao => ({ nome, tipo });

/** Os valores de "citação, mesmo sobrenome" (autores diferentes com o mesmo sobrenome). */
export const MESMO_SOBRENOME = {
  nao: "não acrescentar",
  /** ABNT: só no mesmo ano, quando as chamadas ficariam iguais: (Silva, J., 2021; Silva, M., 2021). */
  noMesmoAno: "acrescentar iniciais no mesmo ano",
  /** APA: em qualquer ano, olhando o primeiro autor: (J. P. Silva, 2019), (J. Silva, 2021). */
  emQualquerAno: "acrescentar iniciais em qualquer ano",
} as const;

/** Quando as iniciais também coincidem (5c; NBR 10520:2023, 6.1.5; APA 7, 8.20). */
export const MESMO_SOBRENOME_E_INICIAIS = ["só as iniciais", "prenomes por extenso", "só o sobrenome"] as const;

/** Onde as iniciais entram: "J. Silva" ou "Silva, J.". */
export const LUGAR_DAS_INICIAIS = ["antes do sobrenome", "depois do sobrenome"] as const;

/** A obra original de uma citação de citação na lista de referências (5d). */
export const OBRA_ORIGINAL_NAS_REFERENCIAS = ["só a obra consultada", "também a obra original", "a obra original em nota de rodapé"] as const;

/**
 * A obra original de um apud numa nota de rodapé (14d, escolha 4 do Francisco): alguns guias da ABNT
 * pedem a referência dela numa nota, já que ela não entra na lista. É o terceiro valor de
 * "citação de citação, nas referências", porque as três formas se excluem.
 */
export const ORIGINAL_EM_NOTA = "a obra original em nota de rodapé";

/** As obras consultadas (lidas e não citadas, 5d-1b): numa lista separada ou junto das referências. */
export const OBRAS_CONSULTADAS = ["numa lista separada", "junto das referências"] as const;

/** A data da obra original na chamada (5f-1a): só a da obra consultada, ou as duas, (Freud, 1915/2010); R27o-8: ou ([1915] 2010). */
export const DATA_DA_OBRA_ORIGINAL = ["não mostrar", "antes do ano, com barra", "antes do ano, entre colchetes"] as const;

/**
 * O sistema de chamada (14a e 14d, item 14 do plano): autor e data, (Silva, 2019);
 * numérico, (1); ou notas (NBR 10520:2023, seção 8): a chamada vira o número de uma
 * nota, e a referência vai na nota. Num estilo do Zotero, quem manda é o estilo
 * (citacoes/numerico.ts).
 */
export const SISTEMAS_DE_CHAMADA = { autorData: "autor-data", numerico: "numérico", notas: "notas" } as const;

/**
 * No sistema de notas (14d), a forma das notas da mesma obra depois da primeira
 * (NBR 10520:2023, 8.1.2): a forma curta, com o autor, o ano e o local, "SILVA,
 * 2020, p. 15." (8.1.2.2; o padrão, escolha do Francisco); a referência completa
 * de novo; ou "ref." e o número da nota da primeira vez, "SILVA, ref. 1, p. 15."
 * (8.1.2.1). As expressões latinas ficam por cima desta forma (14d-2).
 */
export const FORMAS_DAS_NOTAS_SEGUINTES = { curta: "forma curta", completa: "referência completa", ref: "ref. e o número da nota" } as const;

/**
 * As expressões latinas das notas (14d-2; NBR 10520:2023, 8.1.2.3): Id., Ibid.,
 * op. cit. e loc. cit. Ligadas, valem só nas notas de referência e só na mesma
 * página da nota a que se referem: o Typst confere a página, e, onde não valem,
 * sai a forma escolhida em "notas, forma das seguintes" (escolha do Francisco,
 * 07/12/2026: as latinas ficam por cima dela).
 */
export const EXPRESSOES_LATINAS = { naoUsar: "não usar", emNotas: "só em notas de referência" } as const;

/** O destaque das expressões latinas: itálico (NBR 10520:2023) ou sem destaque. */
export const DESTAQUES_DAS_LATINAS = { italico: "itálico", sem: "sem destaque" } as const;

/** O autor na forma curta da nota: em maiúsculas, como nos exemplos da NBR 10520:2023 ("SAGAN, op. cit."), ou como na chamada. */
export const AUTOR_NA_FORMA_CURTA = { maiusculas: "maiúsculas", comoNaChamada: "maiúsculas e minúsculas" } as const;

/** A forma do número na chamada do sistema numérico (NBR 10520:2023): (1), [1] ou ¹. */
export const FORMAS_DO_NUMERO = { parenteses: "entre parênteses", colchetes: "entre colchetes", sobrescrito: "sobrescrito" } as const;

/** O número na frente de cada referência da lista, no sistema numérico (14a): "1 SILVA", "1. SILVA", "(1) SILVA", "[1] SILVA". */
export const FORMAS_DO_NUMERO_NA_LISTA = ["1", "1.", "(1)", "[1]"] as const;

/** "citação, mesmo autor e ano": as letras 2019a, nada, ou o número (no sistema numérico, 14a; pendência 3). */
export const MESMO_AUTOR_E_ANO = { letras: "letras depois do ano", semLetras: "sem letras", peloNumero: "pelo número" } as const;

/** A ordem das letras 2020a e 2020b (e, na 5c, a da lista). */
export const ORDEM_DAS_LETRAS = { peloTitulo: "pelo título", pelaData: "pela data" } as const;

/** "citação, entidade subordinada": o nome inteiro (o Em branco), a entidade principal (ABNT) ou o órgão mais específico (APA 7, 9.11; 5g-2). */
export const ENTIDADE_SUBORDINADA = { inteiro: "o nome inteiro", principal: "só a entidade principal", maisEspecifica: "só a entidade mais específica" } as const;

/**
 * "referências, entidade subordinada": com o sobrenome em maiúsculas, o nome
 * inteiro ou só a principal (ABNT, BRASIL. Ministério da Saúde); ou o órgão
 * mais específico como autor e os de cima como editora (APA 7, 9.11; 5g-2).
 */
export const ENTIDADE_SUBORDINADA_NA_LISTA = {
  inteiro: "o nome inteiro em maiúsculas",
  principal: "só a principal em maiúsculas",
  maisEspecifica: "a mais específica como autor, as de cima como editora",
} as const;

/** O nível da instituição com subordinação que a chamada usa ("citação, entidade subordinada"). */
export function nivelNaChamada(regras: LeitorDeCitacoes): NivelDaEntidade {
  if (regras.e("citação, entidade subordinada", ENTIDADE_SUBORDINADA.principal)) return "principal";
  if (regras.e("citação, entidade subordinada", ENTIDADE_SUBORDINADA.maisEspecifica)) return "mais específica";
  return "inteiro";
}

/**
 * A lista, na ordem em que os modelos escrevem as regras: a chamada no texto
 * (autores, ano e página, expressões, avisos) e depois a lista de referências.
 */
export const REGRAS_DE_CITACAO: readonly RegraDeCitacao[] = [
  // O estilo CSL do modelo: monta a lista de referências. Não tem valor neutro
  // (o Em branco não escolhe estilo); a norma escolhe.
  { nome: "estilo csl", tipo: arquivoCsl(), aplicada: true },
  // O sistema de chamada (14a): no numérico, o Apud numera as obras na ordem em que aparecem
  // (citacoes/numerico.ts); a lista vai na ordem do número, e as letras 2019a saem.
  com("sistema de chamada", opcao(...Object.values(SISTEMAS_DE_CHAMADA)), {
    nome: "Sistema de chamada",
    explicacao: "Autor e data, (Silva, 2019, p. 15), ou numérico, (1, p. 15): cada obra ganha um número na ordem em que aparece no texto, e a lista de referências segue essa ordem. Nas notas, a chamada vira o número de uma nota, com a referência na nota.",
  }),
  // Entre parênteses, (1); entre colchetes, [1]; ou sobrescrito, ¹ (NBR 10520:2023).
  com("citação, forma do número", opcao(...Object.values(FORMAS_DO_NUMERO)), {
    nome: "Número da citação",
    explicacao: "No sistema numérico, como o número aparece no texto: entre parênteses (1), entre colchetes [1] ou sobrescrito¹.",
  }),
  // O sistema de notas (14d): a primeira nota de uma obra traz a referência completa; as seguintes,
  // a forma desta regra (NBR 10520:2023, 8.1.2).
  com("notas, forma das seguintes", opcao(...Object.values(FORMAS_DAS_NOTAS_SEGUINTES)), {
    nome: "Notas da mesma obra, depois da primeira",
    explicacao: "No sistema de notas, a primeira nota de uma obra traz a referência completa. Nas seguintes: a forma curta (SILVA, 2020, p. 15), a referência completa de novo, ou “ref.” e o número da primeira nota (SILVA, ref. 1, p. 15).",
  }),
  com("notas, autor na forma curta", opcao(...Object.values(AUTOR_NA_FORMA_CURTA)), {
    nome: "Autor na nota curta",
    explicacao: "No sistema de notas, o sobrenome na forma curta e no “ref.”: em maiúsculas (SILVA, 2020, p. 15), como nos exemplos da norma, ou em maiúsculas e minúsculas (Silva, 2020, p. 15).",
  }),
  // As expressões latinas (14d-2): por cima da forma das notas seguintes, só na mesma página.
  com("expressões latinas", opcao(...Object.values(EXPRESSOES_LATINAS)), {
    nome: "Expressões latinas nas notas",
    explicacao: "No sistema de notas, a nota seguinte da mesma obra pode usar Ibid. (a mesma obra da nota anterior), Id. (o mesmo autor), op. cit. e loc. cit. Elas só valem na mesma página da nota a que se referem; noutra página, sai a forma escolhida para as notas seguintes.",
  }),
  com("expressões latinas, destaque", opcao(...Object.values(DESTAQUES_DAS_LATINAS)), {
    nome: "Destaque das expressões latinas",
    explicacao: "As expressões latinas das notas em itálico (Ibid., p. 5), como a norma pede, ou sem destaque.",
  }),

  // --- A chamada: os autores
  // "maiúsculas": só entre parênteses, (SILVA, 2019), como a NBR 10520:2002; na frase, Silva (2019).
  com("citação, autor na chamada", opcao("maiúsculas e minúsculas", "maiúsculas"), {
    nome: "Sobrenome entre parênteses",
    explicacao: "(Silva, 2019), como a NBR 10520:2023 pede, ou (SILVA, 2019), como a ABNT pedia até 2022. Na frase, continua Silva (2019).",
  }),
  // ABNT: (Lima; Costa; Reis, 2018). APA: (Lima, Costa, & Reis, 2020).
  com("citação, separador entre autores", opcao("vírgula", "ponto e vírgula")),
  // Entre os dois últimos nomes, entre parênteses: "&" na APA; "nenhum" usa o separador.
  com("citação, dois autores entre parênteses", textoOuNenhum("nenhum")),
  com("citação narrativa, separador entre autores", opcao("vírgula", "ponto e vírgula")),
  com("citação narrativa, antes do último autor", texto()),
  // O et al.: "três ou mais" vale primeiro; "quatro ou mais" é a escolha da ABNT,
  // que também ajusta a lista de referências (abnt.csl).
  com("citação, três ou mais autores", opcao("todos os autores", "primeiro autor e et al.")),
  com("autores, quatro ou mais", opcao("todos", "primeiro com et al."), {
    nome: "Obras com quatro ou mais autores",
    explicacao: "Citar todos os autores ou só o primeiro, com et al. Vale para as citações e para a lista de referências.",
  }),
  com("citação, obras iguais com et al.", opcao("só o primeiro autor", "nomes até diferenciar")),
  // Regra de revista (APA 6): todos os autores na primeira citação de uma obra com 3 a 5 autores.
  com("citação, primeira vez com três a cinco autores", opcao("primeiro autor e et al.", "todos os autores"), {
    nome: "Primeira citação com três a cinco autores",
    explicacao: "A APA 7 cita só o primeiro autor com et al. Algumas revistas pedem todos os autores na primeira vez.",
  }),
  com("citação, mesmo sobrenome", opcao(MESMO_SOBRENOME.nao, MESMO_SOBRENOME.noMesmoAno, MESMO_SOBRENOME.emQualquerAno), {
    nome: "Autores diferentes com o mesmo sobrenome",
    explicacao: "Quando a citação acrescenta as iniciais para distinguir: só no mesmo ano, (Silva, J., 2019; Silva, M., 2019), ou sempre que dois autores têm o mesmo sobrenome.",
  }),
  // Se as iniciais também coincidem (5c): ABNT, os prenomes por extenso (Barbosa, Cássio, 1965); APA, só o sobrenome.
  com("citação, mesmo sobrenome e iniciais", opcao(...MESMO_SOBRENOME_E_INICIAIS)),
  com("citação, lugar das iniciais", opcao(...LUGAR_DAS_INICIAIS)),
  com("citação narrativa, lugar das iniciais", opcao(...LUGAR_DAS_INICIAIS)),
  // A sigla da instituição autora (5c, decisão 23): só quando o cadastro tem a sigla.
  com("citação, sigla da instituição", opcao(...USOS_DA_SIGLA), {
    nome: "Sigla da instituição autora",
    explicacao: "Quando a instituição tem sigla no cadastro: o nome por extenso, só a sigla (na chamada e na lista), ou a sigla apresentada na primeira citação e usada depois: (Instituto Brasileiro de Geografia e Estatística [IBGE], 2020), depois (IBGE, 2020).",
  }),
  // ABNT: BRASIL. Ministério da Saúde, na lista, vira (Brasil, 2014) na chamada.
  // APA 7, 9.11 (5g-2): o órgão mais específico, (Secretaria de Atenção à Saúde, 2014).
  com("citação, entidade subordinada", opcao(...Object.values(ENTIDADE_SUBORDINADA))),
  // APA: a lei entra pelo título, mesmo com autor: (Lei nº 10.216, 2001).
  com("citação, lei", opcao("pelo autor", "pelo título, sem destaque")),
  // Obra sem autor. ABNT: (Guia [...], 2025). APA: o título em itálico ou entre aspas, pelo tipo.
  com("citação, obra sem autor", opcao("o título inteiro", "primeira palavra do título e [...]")),
  com("citação, obra sem autor, título em itálico", listaOuNenhuma(NOMES_DOS_TIPOS)),
  com("citação, obra sem autor, título entre aspas", listaOuNenhuma(NOMES_DOS_TIPOS)),
  so("citação, instituição como autor", opcao("nome por extenso, em maiúsculas e minúsculas")),
  so("citação, sigla como autor", opcao("toda em maiúsculas")),
  so("citação, órgão de governo", opcao("pela jurisdição ou órgão superior")),

  // --- A chamada: o ano e a página
  // MLA: (Silva 23), sem o ano. Chicago: (Silva 2019, 23), com espaço depois do autor.
  com("citação, ano", opcao("mostrar", "não mostrar")),
  com("citação, depois do autor", opcao("vírgula", "espaço")),
  com("citação, sem data, marcador", texto()),
  // A obra traduzida ou reeditada (5f-1a, ideia 29), com a data da obra original no cadastro:
  // a APA põe as duas, (Freud, 1915/2010) (APA 7, 8.15); a ABNT, só a da obra consultada.
  com("citação, data da obra original", opcao(...DATA_DA_OBRA_ORIGINAL)),
  // "pelo número" (14a): no sistema numérico, o número já separa as obras, (1) e (2); as letras não entram.
  com("citação, mesmo autor e ano", opcao(...Object.values(MESMO_AUTOR_E_ANO))),
  com("citação, mesmo autor e ano, ordem das letras", opcao(ORDEM_DAS_LETRAS.peloTitulo, ORDEM_DAS_LETRAS.pelaData)),
  com("citação, rótulo da página", textoOuNenhum("nenhum")),
  com("citação, rótulo de várias páginas", textoOuNenhum("nenhum")),
  com("citação, traço entre páginas", opcao("–", "-")),
  so("citação, página na citação direta", opcao("obrigatória")),
  so("citação, página na citação indireta", opcao("opcional")),
  so("citação, outros localizadores", lista()),
  so("citação, mesmo autor em anos diferentes", opcao("anos separados por vírgula")),
  so("citação, várias obras", opcao("ponto e vírgula, em ordem alfabética")),

  // --- A chamada: as expressões
  com("citação, destaque seu", texto(), {
    nome: "Aviso de grifo seu na citação",
    explicacao: "Como a citação avisa que o destaque no trecho é seu: (Silva, 2019, p. 15, grifo nosso).",
  }),
  // ABNT: (Silva, 2019, p. 15, grifo nosso). APA: [ênfase adicionada], logo depois do trecho.
  com("citação, destaque seu, onde", opcao("na chamada", "entre colchetes, depois do trecho destacado")),
  com("citação, tradução sua", texto(), {
    nome: "Aviso de tradução sua na citação",
    explicacao: "Como a citação avisa que a tradução do trecho é sua: (Silva, 2019, p. 15, tradução nossa).",
  }),
  com("citação de citação, expressão", texto()),
  com("citação de citação, destaque", opcao("normal", "itálico")),
  com("citação de citação, vírgula antes", simNao()),
  // A obra original de um apud, quando é uma obra cadastrada (5d, ideia 24 da decisão 37): a ABNT
  // (NBR 10520:2023) e a APA (APA 7, 8.6) põem na lista só a obra consultada; algumas faculdades
  // pedem também a original. Até a 5d, a regra só dizia o que a norma pede.
  com("citação de citação, nas referências", opcao(...OBRA_ORIGINAL_NAS_REFERENCIAS), {
    nome: "Obra original da citação de citação",
    explicacao: "Na citação de citação (Freud, 1915 apud Costa, 2021), a lista de referências traz só a obra que você leu (Costa), como a norma pede, ou também a original (Freud), quando ela está cadastrada; ou a referência da original vai numa nota de rodapé.",
  }),
  so("citação, supressão", texto()),
  so("citação, comentário seu", texto()),
  so("citação sem referência", opcao("permitida")),
  so("citação sem referência, nome de quem fala", opcao("pode ser omitido")),
  so("comunicação pessoal", opcao("só no texto, sem referência")),
  so("falas de participantes", opcao("no texto, sem referência")),
  // A NBR 10520:2023 não usa o sistema numérico com notas de rodapé (14a): "não pode" faz o Apud
  // avisar, sem impedir (citacoes/todas.ts). Revisto na 14d: fica, porque ali a norma diz "não deve".
  com("sistema numérico, com notas explicativas", opcao("pode", "não pode")),

  // --- Os avisos (o Apud avisa e não muda nada sozinho)
  com("citação direta sem página", opcao("avisar", "não avisar")),
  // ABNT conta linhas; APA, palavras. "sem limite": a norma não conta isso.
  com("citação curta, até", quantidadeOuSemLimite("linha", "linhas", 1, 10)),
  com("citação em bloco, a partir de", quantidadeOuSemLimite("palavra", "palavras", 10, 200)),
  com("citação curta, passou do limite", opcao("avisar", "não avisar")),
  so("citação curta, aspas", opcao("duplas")),
  so("citação curta, aspas internas", opcao("simples")),

  // --- A lista de referências
  so("referências, ordem", opcao("alfabética pelo sobrenome do primeiro autor")),
  so("referências, mesmo autor", opcao("pelo título, com os números em ordem crescente")),
  // A jurisdição de um órgão de governo, quando o cadastro a tem à parte (5c, decisão 23).
  com("referências, jurisdição do órgão", opcao("antes do órgão", "não mostrar")),
  // O número na frente de cada referência, no sistema numérico (14a), nos estilos do Apud. Num estilo
  // do Zotero numérico, o número e a forma dele vêm do estilo.
  com("referências, forma do número", opcao(...FORMAS_DO_NUMERO_NA_LISTA)),
  // APA 7, 9.11 (5g-2): o órgão mais específico como autor e os de cima como editora.
  com("referências, entidade subordinada", opcao(...Object.values(ENTIDADE_SUBORDINADA_NA_LISTA))),
  so("referências, entre sobrenome e prenomes", opcao("vírgula")),
  so("referências, autor", opcao("Sobrenome, iniciais com ponto")),
  so("referências, antes do último autor", opcao("&")),
  so("referências, até três autores", opcao("todos, separados por ponto e vírgula")),
  so("referências, quatro ou mais autores", opcao("a mesma escolha das citações")),
  so("referências, quantos autores", opcao("até 20, todos; com 21 ou mais, os 19 primeiros, reticências e o último")),
  // O destaque do título é, desde a R27o-5, "estilo, título do livro" e "estilo, nome da revista, destaque", que valem em qualquer estilo.
  // ABNT: **Título**: subtítulo (o subtítulo sem o destaque do título).
  com("referências, destaque do subtítulo", opcao("o mesmo do título", "nenhum")),
  // APA: a primeira letra do subtítulo em maiúscula (Título: Subtítulo).
  com("referências, título da obra", opcao("como escrito", "maiúscula só na primeira palavra e em nomes próprios")),
  // ABNT: GUIA de normalização (a primeira palavra em maiúsculas).
  com("referências, obra sem autor", opcao("entra pelo título", "entra pelo título, primeira palavra em maiúsculas")),
  so("referências, obra sem autor, destaque do título", opcao("nenhum")),
  // As expressões em itálico. O Apud lê o "et al." (também na chamada); o resto é do estilo.
  com("referências, em itálico", listaOuNenhuma()),
  // "nenhum" (R27o-5): a lista sai sem a expressão. Quando faltam as duas coisas, sobra só a que não é "nenhum" (citacoes/estilos.ts).
  com("referências, sem local", textoOuNenhum("nenhum"), {
    nome: "Obra sem cidade",
    explicacao: "O que a lista escreve quando a obra não tem a cidade da editora: a expressão da norma ou nada.",
  }),
  com("referências, sem editora", textoOuNenhum("nenhum"), {
    nome: "Obra sem editora",
    explicacao: "O que a lista escreve quando a obra não tem a editora: a expressão da norma ou nada.",
  }),
  com("referências, sem local e editora", textoOuNenhum("nenhum")),
  // A data provável ([2019?]): "nenhuma" quando a norma não a usa (a obra fica sem data, s.d.).
  com("referências, data provável", textoOuNenhum()),
  so("referências, década certa", texto()),
  so("referências, década provável", texto()),
  com("referências, cidade da editora", opcao("não mostrar", "mostrar"), {
    nome: "Cidade da editora na lista",
    explicacao: "A APA 7 não mostra a cidade da editora. Algumas revistas pedem.",
  }),
  so("referências, artigo sem página", opcao("número eletrônico no lugar das páginas")),
  so("referências, issn", opcao("não mostrar")),
  so("referências, endereço entre < >", opcao("não")),
  // APA: com o DOI, o endereço e o acesso não aparecem.
  com("referências, doi dispensa endereço e acesso", simNao()),
  // As obras consultadas, lidas e não citadas (5d-1b, ideia 32 da decisão 37): numa lista separada,
  // logo depois das referências (o título é da Lista de referências), ou junto delas. As obras que a
  // pessoa põe "nas referências" sem citação vão sempre junto.
  com("referências, obras consultadas", opcao(...OBRAS_CONSULTADAS), {
    nome: "Obras consultadas",
    explicacao: "As obras que você leu e não citou, marcadas como consultadas: numa lista separada, logo depois das referências, ou junto das referências, na ordem do estilo.",
  }),

  // --- As mudanças por cima do estilo (4a-3, decisão 10): o Apud muda o arquivo
  // do estilo por programa, ao carregar, em qualquer estilo (também num
  // importado de uma revista, que não tem as marcas do Apud). "como no estilo"
  // (o Em branco) não muda nada: sem pedido, a lista sai como no Zotero. Valem
  // só na lista de referências (escolha do Francisco, 01/12/2026), menos o et
  // al., que tem uma regra para a citação e outra para a lista
  // (citacoes/por-cima.ts). Desde a 5c, valem também para os estilos do Apud
  // no lugar das antigas "referências, prenomes", "referências, sobrenome",
  // "referências, rótulo do endereço", "referências, rótulo do acesso" e
  // "meses", que só valiam no abnt.csl (escolha do Francisco, 02/12/2026: uma
  // regra só para cada assunto). Os trabalhos e os modelos antigos são
  // convertidos ao abrir (modelos/arquivo.ts, regrasDaVersao24).
  com("estilo, et al. na citação", etAlPorCima()),
  com("estilo, et al. na lista", etAlPorCima()),
  com("estilo, prenomes", opcao(COMO_NO_ESTILO, "por extenso", "iniciais"), {
    nome: "Prenomes na lista de referências",
    explicacao: "Se os prenomes dos autores saem por extenso (SILVA, João) ou só com as iniciais (SILVA, J.) na lista.",
  }),
  // Entre os dois últimos autores: "e" (o termo do idioma), "&" ou nada (só o separador).
  com("estilo, antes do último autor", opcao(COMO_NO_ESTILO, "e", "&", "nenhum")),
  com("estilo, sobrenome", opcao(COMO_NO_ESTILO, "maiúsculas", "como escrito")),
  // As palavras são termos do idioma; só mudam quando o estilo usa o termo (e não a palavra escrita direto).
  com("estilo, rótulo do endereço", textoOuComoNoEstilo()),
  com("estilo, rótulo do acesso", textoOuComoNoEstilo()),
  com("estilo, in", textoOuComoNoEstilo()),
  // O nome da revista (5c, decisão 30): a forma curta vem do campo da referência ("Psicol. Soc.").
  com("estilo, nome da revista", opcao(COMO_NO_ESTILO, "por extenso", "abreviado")),
  com("estilo, meses", mesesOuComoNoEstilo()),
  // A forma das peças na lista (R27o-5; citacoes/forma-da-lista.ts): o que as revistas pedem e o estilo mais parecido não faz.
  // As mesmas em qualquer estilo; onde o estilo não mostra a peça, a opção não muda nada, e a tela a apaga com o motivo.
  com("estilo, título do artigo", opcao(COMO_NO_ESTILO, "entre aspas", "sem aspas"), {
    nome: "Título do artigo e do capítulo",
    explicacao: "O título do artigo e do capítulo de livro, com aspas ou sem.",
  }),
  com("estilo, título do livro", opcao(COMO_NO_ESTILO, "itálico", "negrito", "sublinhado", "entre aspas", "sem destaque"), {
    nome: "Título do livro e da tese",
    explicacao: "O destaque do título do livro, da tese e do relatório, e do livro em que saiu um capítulo.",
  }),
  com("estilo, nome da revista, destaque", opcao(COMO_NO_ESTILO, "itálico", "negrito", "sublinhado", "sem destaque"), {
    nome: "Nome da revista",
    explicacao: "O destaque do nome da revista e do jornal.",
  }),
  com("estilo, ano", opcao(COMO_NO_ESTILO, "depois dos autores", "no fim"), {
    nome: "Ano",
    explicacao: "Onde fica o ano: depois dos autores e entre parênteses, ou no fim. A citação no texto e a ordem da lista não mudam.",
  }),
  com("estilo, volume e páginas", opcao(COMO_NO_ESTILO, ...FORMAS_DO_VOLUME), {
    nome: "Volume, número e páginas",
    explicacao: "Como o volume, o número e as páginas de um artigo de revista são escritos.",
  }),
  com("estilo, páginas", opcao(COMO_NO_ESTILO, "inteiras", "abreviadas"), {
    nome: "Páginas",
    explicacao: "A última página inteira (275-296) ou só com os algarismos que mudam (275-96).",
  }),
  com("estilo, data do artigo", opcao(COMO_NO_ESTILO, "completa", "só o ano"), {
    nome: "Data do artigo",
    explicacao: "No artigo de revista, o dia e o mês, quando a obra os tem, ou só o ano.",
  }),
  com("estilo, entre a cidade e a editora", opcao(COMO_NO_ESTILO, "dois-pontos", "vírgula"), {
    nome: "Entre a cidade e a editora",
    explicacao: "O sinal entre a cidade e a editora do livro.",
  }),
  com("estilo, data do acesso", opcao(COMO_NO_ESTILO, "por extenso", "mês abreviado", "em números"), {
    nome: "Data do acesso",
    explicacao: "A data em que você leu a página na internet.",
  }),
  com("estilo, endereço entre < >", opcao(COMO_NO_ESTILO, "sim", "não"), {
    nome: "Endereço entre < >",
    explicacao: "O endereço da página na internet entre os sinais < e >.",
  }),
  com("estilo, partículas nas iniciais", opcao(COMO_NO_ESTILO, "manter", "tirar"), {
    nome: "“De”, “da” e “dos” nas iniciais",
    explicacao: "Quando os prenomes saem com iniciais: Maria de Lourdes vira M. de L. ou M. L. O sobrenome não muda.",
  }),
  // Os modelos servem para conferência: quem monta a referência é o estilo CSL.
  so("modelo, citação entre parênteses", modelo()),
  so("modelo, citação narrativa", modelo()),
  so("modelo, livro", modelo()),
  so("modelo, capítulo", modelo()),
  so("modelo, artigo", modelo()),
  so("modelo, tese", modelo()),
  so("modelo, relatório", modelo()),
  so("modelo, trabalho em evento", modelo()),
  so("modelo, notícia", modelo()),
  so("modelo, rede social", modelo()),
  so("modelo, lei", modelo()),
];

const PORNOME = new Map(REGRAS_DE_CITACAO.map((r) => [normalizar(r.nome), r]));

/** A regra de citação com esse nome, ou undefined. */
export function regraDeCitacao(nome: string): RegraDeCitacao | undefined {
  return PORNOME.get(normalizar(nome));
}

/** As regras com efeito que o Em branco precisa dar (todas, menos o estilo CSL, que é da norma). */
export const REGRAS_COM_VALOR_NEUTRO = REGRAS_DE_CITACAO.filter((r) => r.aplicada && r.nome !== "estilo csl").map((r) => r.nome);


// ---------------------------------------------------------------------------
// A leitura dos valores

/**
 * Lê as regras de citação de um modelo (na forma da ponte, modelos/ponte.ts)
 * pelo valor. Toda regra com efeito tem um valor no modelo: se faltar, é um
 * modelo que não passou pela conferência, e o Apud para com o motivo, como o
 * conversor faz com as outras regras.
 */
export class LeitorDeCitacoes {
  constructor(readonly perfil: PerfilResolvido) {}

  /** Uma palavra que o Apud escreve nas referências ("Direção", "Filme"), no idioma do trabalho (3n-3a). */
  palavra(p: string): string {
    return this.perfil.palavra?.(p) ?? p;
  }

  private regra(nome: string): Regra {
    const r = this.perfil.regras.get(nome);
    if (!r) throw new Error(`o modelo ${this.perfil.identificacao.perfil} não dá valor a “${nome}” (Citações e referências)`);
    return r;
  }

  /** O valor entendido. */
  valor(nome: string): Valor {
    return this.regra(nome).valor;
  }

  /** O valor como está escrito ("maiúsculas", "p.", "nenhum"). */
  texto(nome: string): string {
    return this.regra(nome).texto;
  }

  /** Se o valor é este ("só a entidade principal"). */
  e(nome: string, valor: string): boolean {
    return normalizar(this.texto(nome)) === normalizar(valor);
  }

  /** Um texto que pode ser "nenhum" ou "nenhuma" (vazio). */
  textoOuVazio(nome: string): string {
    const v = this.valor(nome);
    return v.tipo === "texto" ? v.valor : "";
  }

  /** Os itens de uma lista ("nenhuma" é a lista vazia), já normalizados. */
  itens(nome: string): string[] {
    const v = this.valor(nome);
    return v.tipo === "lista" ? v.itens.map(normalizar) : [];
  }

  /** Sim ou não. */
  sim(nome: string): boolean {
    const v = this.valor(nome);
    return v.tipo === "simnao" && v.valor;
  }

  /** Um número ("3 linhas"), ou undefined quando é "sem limite". */
  numero(nome: string): number | undefined {
    const v = this.valor(nome);
    return v.tipo === "quantidade" ? v.numero : undefined;
  }
}
