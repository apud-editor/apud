// O motor de citações: escreve cada citação do texto na forma da norma, com as
// regras do perfil, e prepara a lista de referências.
//
// Quem monta o quê (decisão da fase 2):
//   - as chamadas no texto, nas duas normas, são montadas aqui, pelo Apud;
//   - a lista de referências é montada pelo estilo CSL (padrão aberto do
//     Zotero e do Mendeley): até a 3m, dentro do Typst; desde a 5a, pelo
//     citeproc-js (citacoes/lista.ts), com as obras que este motor prepara.
// Por que não deixar o CSL montar as chamadas também: o Typst erra alguns
// casos ao usar o CSL nelas (testado em 20/11/2026):
//   1. citação narrativa: sai "Lima; Costa; Reis (2018)", e não "Lima, Costa e Reis (2018)";
//   2. várias obras: usa o mesmo separador entre autores diferentes e entre
//      anos do mesmo autor;
//   3. o desempate por iniciais (Silva, J.) abrevia o nome também na lista da
//      ABNT, que pede o nome por extenso;
//   4. a ordem alfabética põe "Ávila" depois de "Zé".
//
// Nada de norma fica escrito aqui: cada forma vem do valor de uma regra do
// modelo (a lista única de regras de citação, modelos/citacoes.ts). Desde a
// etapa 5a-3, o motor lê valores, e não a presença das regras: todo modelo tem
// um valor para cada regra (o Em branco dá o neutro). Assim o mesmo código
// serve para a ABNT, para a APA, para os modelos de cada pessoa e, depois da
// V2, para o MLA ("(Silva 23)") e o Chicago ("(Silva 2019, 23)"), só com os
// valores das mesmas regras.
//
// O resultado de cada citação é uma lista de pedaços de texto (com ou sem
// itálico). O conversor para o Typst e o editor (que mostra a citação já na
// norma) escrevem os pedaços cada um do seu jeito.

import { textoDe } from "../documento/lista";
import type { PerfilResolvido } from "../perfis";
import { normalizar, quemPede, semAcentos } from "../perfis/texto";
import { DATA_DA_OBRA_ORIGINAL, DESTAQUES_DAS_LATINAS, EXPRESSOES_LATINAS, FORMAS_DAS_NOTAS_SEGUINTES, LeitorDeCitacoes, MESMO_SOBRENOME } from "../modelos/citacoes";
import { NOME_DO_TIPO } from "../perfis/tipos-de-referencia";
import {
  citacaoAMao,
  ehCitacao,
  ehInstituicao,
  obraOriginalDaCitacao,
  obrasDaCitacao,
  textosDosBlocos,
  trechosNaOrdemDeLeitura,
  type Bloco,
  type Citacao,
  type Documento,
  type Localizador,
  type ObraCitada,
  type Referencia,
  type ReferenciaDaObra,
} from "../documento/modelo";
import type { ItemCsl } from "./csl-json";
import { chaveDoAutor, entraPeloTitulo, paraAChamada } from "./mesmo-autor";
import { ehNomeCompleto } from "./nome-completo";
import { anoDoItem, compararComLetra, formaDosDados, PARTICULAS, prepararReferencias, semALetraDoAno } from "./preparar";
import { comIntervalos, formaDoNumero, numeraPeloApud, numerosDasObras, sinaisDoNumero } from "./numerico";
import { textoDoPedacoNoAviso } from "./sobrescrito";
import { comInteiros, pedacosDoMarcado, tituloMarcado } from "./titulo-marcado";
import { ehTextoDaNota, notaSemAsReferencias, notasPeloApud, notasPeloEstilo, originalEmNotaPeloApud, type LatinaDaNota, type NotaMontada, type PedacoDaNota } from "./notas";

/**
 * Um pedaço do texto de uma citação. O motor do Apud só usa o itálico; uma
 * citação de um estilo importado (4a-3b) pode vir também em negrito,
 * sobrescrita (a numérica "texto¹"), subscrita ou em versalete.
 */
export interface Pedaco {
  texto: string;
  /** Uma fórmula do título da obra (R27e-3): o código dela, por extenso. `texto` é como ela se lê. */
  formula?: string;
  italico?: boolean;
  negrito?: boolean;
  sobrescrito?: boolean;
  subscrito?: boolean;
  versalete?: boolean;
}

export type TipoDeAviso =
  | "referencia-apagada"
  | "direta-sem-pagina"
  | "sem-data"
  | "sem-titulo"
  | "sem-referencia-vazia"
  | "citacao-curta-longa"
  | "a-mao-mudou";

/** Algo que falta numa citação ou referência. O PDF sai mesmo assim (decisão de 20/11/2026). */
export interface Aviso {
  tipo: TipoDeAviso;
  mensagem: string;
  /** A referência envolvida, quando há uma. */
  referencia?: string;
}

export interface CitacaoMontada {
  pedacos: Pedaco[];
  /** As referências que esta citação põe na lista (as que existem). */
  obras: string[];
  avisos: Aviso[];
  /**
   * Quando a citação está escrita à mão (5d): o que o Apud escreveria. Os
   * pedaços de cima são os da pessoa. Serve à tela ("Automático: …") e ao
   * estilo importado, que troca o automático pelo do processador.
   */
  automatica?: Pedaco[];
  /**
   * A nota que o Apud monta para a citação (14d, citacoes/notas.ts): no sistema
   * de notas, a da própria citação (os pedaços de cima ficam só com o que fica
   * no texto: nada, ou o nome da narrativa); no autor e data, a da obra
   * original de um apud, quando o modelo a põe em nota.
   */
  nota?: NotaMontada;
}

/**
 * Onde está a citação (14d): no texto, dentro de uma nota da pessoa ou num
 * lugar sem nota (títulos e a identificação das ilustrações, textosSemNota).
 * No sistema de notas, só a do texto abre uma nota; nas outras, a nota sai no lugar.
 */
export type LugarDaCitacao = "texto" | "nota" | "sem nota";

/**
 * Como o autor aparece numa citação (preparado na 5a-3; desde a 5c, a citação
 * narrativa guarda a forma no .apud, `Citacao.autor`):
 *   - "sobrenome": como sempre, "Pavan (2025)", "(Pavan, 2025)";
 *   - "nome completo": o nome pelo qual a pessoa é conhecida
 *     (`Pessoa.nomeConhecido`) ou, sem ele, o do cadastro por extenso,
 *     "Juliana Pavan (2025)";
 *   - "nome do cadastro" (5g-2): sempre o do cadastro por extenso, "Juliana
 *     Martins Pavan (2025)" (citacoes/nome-completo.ts);
 *   - "só o ano": a pessoa escreve o nome no texto, e a citação põe só
 *     "(2025)", como o "Suprimir autor" do Zotero ("suppress-author" do CSL).
 */
export type FormaDoAutor = "sobrenome" | "nome completo" | "nome do cadastro" | "só o ano";

/**
 * De onde vem a citação no texto (decisão 17). Nos estilos do Apud, do motor
 * do Apud. Num estilo importado de uma revista, do processador (o citeproc-js,
 * no worker), com o que é do Apud por cima (apud, grifo nosso, tradução nossa,
 * fala de participante, o localizador digitado): citacoes/do-estilo.ts, desde
 * a 4a-3b. Escolha do Francisco (01/12/2026): no estilo importado, o editor
 * espera o worker para mostrar a citação. O motor do Apud continua dando os
 * avisos e as obras de cada citação.
 */
export type OrigemDasCitacoes = "apud" | "estilo";

export interface Motor {
  perfil: PerfilResolvido;
  /** De onde vem a citação no texto: do Apud ou do estilo (decisão 17; a 4a liga o "estilo"). */
  origem: OrigemDasCitacoes;
  /**
   * Monta uma citação. Chame na ordem do texto: algumas regras dependem de a
   * obra já ter sido citada antes (APA, quando a revista pede todos os autores
   * na primeira citação). A forma do autor (5c) vale para a citação com uma obra.
   */
  montar(c: Citacao, forma?: FormaDoAutor, lugar?: LugarDaCitacao): CitacaoMontada;
  /**
   * Conta uma nota de rodapé da pessoa (14d): as notas da pessoa e as do Apud
   * têm uma numeração só, na ordem de leitura. Chame no ponto do número da
   * nota, antes das citações de dentro dela. Devolve o número.
   */
  notaDaPessoa(): number;
  /**
   * Um título de nível 1 (14d-2): com as notas que recomeçam a cada capítulo,
   * a primeira nota de cada obra volta a ter a referência completa (o "ref. 1"
   * de outro capítulo não diria qual), e as latinas recomeçam. Sem isso, nada.
   */
  novoCapitulo(): void;
  /** As citações vão em notas: o sistema de notas do Apud (14d) ou um estilo importado de notas (14d-3). */
  emNotas: boolean;
  /**
   * As obras cuja referência completa sai numa nota (14d), no CSL-JSON: no
   * sistema de notas, todas as citadas; com a obra original em nota, as
   * originais. A que não está numa lista se monta sozinha (ListasProntas.daObra).
   */
  obrasDasNotas: ItemCsl[];
  /**
   * As referências citadas no trabalho, na ordem da primeira citação, já no
   * CSL-JSON e preparadas para o estilo do modelo: o que vai para o citeproc-js
   * montar a lista (citacoes/lista.ts).
   */
  itens: ItemCsl[];
  /**
   * As referências da lista: as citadas, na ordem da primeira citação, e
   * depois as que entram sem citação (5d-1b: "nas referências" e, quando o
   * modelo as junta, as consultadas), na ordem do cadastro.
   */
  citadas: string[];
  /**
   * As obras consultadas que saem numa lista à parte (5d-1b), na ordem do
   * cadastro, já no CSL-JSON: o que vai para o citeproc-js montar a lista
   * "Obras consultadas". Vazia quando o modelo as junta às referências.
   */
  consultadas: ItemCsl[];
  /** Uma obra da lista (ou das consultadas) no CSL-JSON, pelo código: a lista por capítulo (5d-1b) monta só as do capítulo. */
  item(referencia: string): ItemCsl | undefined;
  /**
   * As obras dos blocos "Referência da obra" (5f-3), uma vez cada, na ordem do
   * texto, no CSL-JSON: as que entram na lista, como nela (com a letra do ano);
   * as que ficam só no bloco, sem a letra.
   */
  obrasDosBlocos: ItemCsl[];
  /**
   * Os nomes de uma obra como a citação narrativa os escreve ("Lima, Costa e
   * Reis"), sem o ano: num estilo importado numérico, que não tem a forma "só
   * o autor", o nome da narrativa vem daqui (4a-3b).
   */
  nomesNaNarrativa(referencia: string, forma?: FormaDoAutor): Pedaco[];
  /**
   * A obra original de uma citação de citação como a chamada a escreve
   * ("Freud, 1915"): pela obra cadastrada, na forma do modelo (5d), ou o
   * texto que a pessoa escreveu. Num estilo importado, o Apud a põe antes do
   * "apud" (citacoes/do-estilo.ts).
   */
  original(c: Extract<Citacao, { tipo: "apud" }>): Pedaco[];
  /**
   * As obras "fora da lista" de uma chamada no autor e data do Apud, sem os
   * parênteses ("Brasil, 1988; Garcia, 2015"): num estilo importado, o
   * processador não as conhece, e o Apud as põe na chamada dele (14a-2).
   */
  foraDaLista(obras: ObraCitada[]): Pedaco[];
  /**
   * No sistema numérico do Apud (14a), o número de cada obra da lista, pela
   * ordem da primeira citação (citacoes/numerico.ts). Sem ele, o autor e data.
   */
  numeros?: Map<string, number>;
}

// ---------------------------------------------------------------------------
// Leitura do texto

/** Os blocos "Referência da obra" do texto (5f-3), na ordem em que aparecem. */
export const blocosDaObra = (blocos: Bloco[]): ReferenciaDaObra[] => blocos.filter((b): b is ReferenciaDaObra => b.tipo === "referenciaDaObra");

/** Uma obra no texto: a original de um apud, a do bloco "Referência da obra", ou a citada (também dentro de uma tabela ou figura). */
export interface ObraNoTexto {
  obra: string;
  original?: true;
  doBloco?: true;
  ilustracao?: true;
}

/**
 * O texto de cada lista de referências, quando o trabalho tem mais de uma (5d-1b): do bloco da lista de antes até o
 * dela; o último leva também o que vem depois. Sem o bloco, o texto inteiro.
 */
export function trechosDasListas(blocos: readonly Bloco[]): Bloco[][] {
  const listas = blocos.flatMap((b, i) => (b.tipo === "referencias" ? [i] : []));
  if (!listas.length) return [[...blocos]];
  return listas.map((bloco, k) => blocos.slice(k === 0 ? 0 : listas[k - 1] + 1, k === listas.length - 1 ? blocos.length : bloco));
}

/**
 * As obras na ordem dos números, com as citadas só em tabelas e figuras depois das do texto (R27o-8). A que também é
 * citada no texto, em qualquer lugar, conta como do texto. Com mais de uma lista, a conta é de cada lista: a obra da
 * tabela vem depois das do texto da lista em que ela sai, e não do trabalho inteiro.
 */
function asDasIlustracoesDepois(trechos: readonly ObraNoTexto[][]): string[] {
  const doTexto = new Set(trechos.flat().flatMap((o) => (o.ilustracao ? [] : [o.obra])));
  const saida = new Set<string>();
  for (const trecho of trechos) {
    for (const o of trecho) if (!o.ilustracao) saida.add(o.obra);
    for (const o of trecho) if (doTexto.has(o.obra)) saida.add(o.obra);
    for (const o of trecho) saida.add(o.obra);
  }
  return [...saida];
}

/**
 * As obras da lista na ordem em que aparecem no texto: as citadas e, desde a
 * 5f-3, as dos blocos "Referência da obra" que as põem também na lista (no
 * lugar do bloco). `naLista` diz quais dessas obras contam (a marca "fora
 * da lista" do trabalho vale sobre o bloco).
 */
export function obrasNaOrdemDoTexto(blocos: readonly Bloco[], naLista: (obra: string) => boolean): ObraNoTexto[] {
  const saida: ObraNoTexto[] = [];
  for (const b of blocos) {
    // R27o-8: numa tabela ou numa figura (a legenda, a fonte e as notas contam).
    const ilustracao = b.tipo === "tabela" || b.tipo === "figura" ? { ilustracao: true as const } : {};
    if (b.tipo === "referenciaDaObra") {
      if (b.naLista && naLista(b.obra)) saida.push({ obra: b.obra, doBloco: true });
      continue;
    }
    for (const c of citacoesDoTexto([b])) {
      const original = obraOriginalDaCitacao(c);
      if (original) saida.push({ obra: original, original: true, ...ilustracao });
      for (const o of obrasDaCitacao(c)) saida.push({ obra: o.referencia, ...ilustracao });
    }
  }
  return saida;
}

/**
 * Todas as citações do texto, na ordem em que aparecem. A citação de uma nota
 * de rodapé conta no ponto do número da nota (14c, trechosNaOrdemDeLeitura).
 */
export function citacoesDoTexto(blocos: Bloco[]): Citacao[] {
  // textosDosBlocos segue a ordem de leitura, também dentro de figuras e tabelas.
  return textosDosBlocos(blocos).flatMap((trechos) => trechosNaOrdemDeLeitura(trechos).flatMap(({ trecho: t }) => (ehCitacao(t) ? [t.citacao] : [])));
}

// ---------------------------------------------------------------------------
// Regras do modelo: lidas pelo valor (modelos/citacoes.ts)

type Regras = LeitorDeCitacoes;

/** De onde vem a citação no texto: um estilo do Apud tem a forma dos dados dele; um importado, não. */
export function origemDasCitacoes(perfil: PerfilResolvido): OrigemDasCitacoes {
  return formaDosDados(perfil) === "csl" ? "estilo" : "apud";
}

// ---------------------------------------------------------------------------

interface Obra {
  modelo: Referencia;
  /** A obra como vai para o estilo (com o ano já escrito: 2020a, [201-?]). */
  item: ItemCsl;
}

/**
 * O motor das citações do texto: o do Apud, ou, num estilo importado (4a-3b),
 * um que devolve as citações prontas do processador, cada uma achada pela
 * própria citação (as mesmas peças do documento, na ordem de citacoesDoTexto).
 */
export function comAsCitacoesProntas(motor: Motor, doc: Documento, prontas: CitacaoMontada[] | undefined): Motor {
  if (motor.origem !== "estilo") return motor;
  const citacoes = citacoesDoTexto(textoDe(doc));
  if (!prontas) {
    if (!citacoes.length) return motor;
    throw new Error("faltam as citações prontas do estilo importado (citacoes/do-estilo.ts) para escrever o texto");
  }
  if (prontas.length !== citacoes.length) throw new Error("as citações prontas do estilo importado não batem com as do texto");
  const porCitacao = new Map(citacoes.map((c, i) => [c, prontas[i]]));
  return { ...motor, montar: (c, forma, lugar) => porCitacao.get(c) ?? motor.montar(c, forma, lugar) };
}

/** Prepara o motor de citações de um trabalho. */
export function criarMotor(doc: Documento, perfil: PerfilResolvido): Motor {
  const blocosDoTexto = textoDe(doc);
  const regras = new LeitorDeCitacoes(perfil);
  const porId = new Map(doc.referencias.map((r) => [r.id, r]));

  // Só as obras citadas entram na lista, nos desempates e nas letras (2020a).
  // A obra original cadastrada de um apud (5d) entra também, antes da lida, quando
  // o modelo a põe na lista; senão, ela só aparece no texto (soNoTexto).
  const originalNaLista = regras.e("citação de citação, nas referências", "também a obra original");
  // As obras dos blocos "Referência da obra" (5f-3): por padrão, a obra fica só no bloco, fora da
  // lista, mesmo citada no texto (escolha do Francisco, 05/12/2026); um bloco com "também na lista"
  // a põe na lista, no lugar do bloco. A marca "fora da lista" do trabalho vale sobre o bloco.
  const dosBlocos = blocosDaObra(blocosDoTexto).filter((b) => porId.has(b.obra));
  const blocoNaLista = new Set(dosBlocos.filter((b) => b.naLista).map((b) => b.obra));
  const soNoBloco = dosBlocos.filter((b) => !blocoNaLista.has(b.obra)).map((b) => b.obra);
  // As obras marcadas "fora da lista" (5f-1a) também só aparecem no texto.
  const fora = new Set([...(doc.foraDaLista ?? []), ...soNoBloco]);
  const doTexto: string[] = [];
  const emOrdem = perfil.ordemDosNumeros;
  const trechos = (emOrdem?.porLista ? trechosDasListas(blocosDoTexto) : [blocosDoTexto]).map((trecho) =>
    obrasNaOrdemDoTexto(trecho, (id) => blocoNaLista.has(id)).filter((o) => {
      if (!porId.has(o.obra)) return false;
      const entra = !fora.has(o.obra) && (!o.original || originalNaLista);
      if (!entra) doTexto.push(o.obra);
      return entra;
    }),
  );
  const citadas = emOrdem?.ilustracoesDepois ? asDasIlustracoesDepois(trechos) : trechos.flat().map((o) => o.obra);
  // A obra do bloco que só aparece nele é preparada como a que só aparece no texto (sem a letra).
  doTexto.push(...dosBlocos.map((b) => b.obra).filter((id) => fora.has(id)));
  const unicas = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) === i);
  // As obras sem citação (5d-1b), na ordem do cadastro: "nas referências" vai para a lista; a
  // consultada, para a lista ou para uma lista à parte, como o modelo pede.
  const marcas = doc.obrasSemCitacao ?? {};
  const consultadasJunto = regras.e("referências, obras consultadas", "junto das referências");
  const citadasDeVerdade = unicas(citadas);
  const semCitacao = doc.referencias.filter((r) => !citadasDeVerdade.includes(r.id) && !fora.has(r.id) && (marcas[r.id] === "nas referências" || (marcas[r.id] === "consultada" && consultadasJunto))).map((r) => r.id);
  const naLista = [...citadasDeVerdade, ...semCitacao];
  const aParte = consultadasJunto ? [] : doc.referencias.filter((r) => !naLista.includes(r.id) && !fora.has(r.id) && marcas[r.id] === "consultada").map((r) => r.id);
  const soNoTexto = unicas(doTexto).filter((id) => !naLista.includes(id));
  const preparadas = {
    // A obra que só aparece no texto e as consultadas à parte não entram nas letras (2020a) das da lista.
    ...(soNoTexto.length ? prepararReferencias(soNoTexto.map((id) => porId.get(id)!), perfil) : {}),
    ...(aParte.length ? prepararReferencias(aParte.map((id) => porId.get(id)!), perfil) : {}),
    ...prepararReferencias(
      naLista.map((id) => porId.get(id)!),
      perfil,
    ),
  };
  // Os autores como a chamada os mostra: a instituição no nível da chamada e, na obra sem autor que o
  // estilo põe no lugar do autor por outro nome (o verbete na APA), esse outro nome (mesmo-autor.ts).
  const naChamada = paraAChamada(regras);
  const obras = new Map<string, Obra>([...naLista, ...soNoTexto].map((id) => [id, { modelo: naChamada(porId.get(id)!, preparadas[id]), item: preparadas[id] }]));
  const jaCitadas = new Set<string>();

  // O sistema numérico (14a): nos estilos do Apud, o Apud numera as obras da lista pela ordem da primeira citação.
  const numeros = numeraPeloApud(perfil) ? numerosDasObras(naLista) : undefined;
  // As notas (14d): o sistema de notas, e a obra original de um apud em nota (fora do numérico). Num
  // estilo importado de notas (14d-3), o motor conta as notas, e o processador escreve o conteúdo delas.
  const peloApud = !numeros && notasPeloApud(perfil);
  const emNotas = peloApud || notasPeloEstilo(perfil);
  const originalEmNota = !numeros && originalEmNotaPeloApud(perfil);
  const notas: EstadoDasNotas = { contagem: 0, inicio: 0, primeira: new Map(), ultima: new Map(), doAutor: new Map() };
  const latinas = peloApud && regras.e("expressões latinas", EXPRESSOES_LATINAS.emNotas);
  const ctx: Contexto = { regras, obras, jaCitadas, naLista: new Set(naLista), notas, emNotas, notasDoApud: peloApud, latinas, originalEmNota, ...(numeros ? { numeros } : {}) };
  const dasNotas = unicas(
    obrasNaOrdemDoTexto(blocosDoTexto, () => false)
      .filter((o) => !o.doBloco && obras.has(o.obra) && (peloApud || (o.original && originalEmNota)))
      .map((o) => o.obra),
  );
  return {
    perfil,
    ...(numeros ? { numeros } : {}),
    origem: origemDasCitacoes(perfil),
    itens: naLista.map((id) => preparadas[id]),
    citadas: naLista,
    consultadas: aParte.map((id) => preparadas[id]),
    item: (id) => (naLista.includes(id) || aParte.includes(id) ? preparadas[id] : undefined),
    obrasDosBlocos: unicas(dosBlocos.map((b) => b.obra)).map((id) => preparadas[id]),
    emNotas,
    obrasDasNotas: dasNotas.map((id) => preparadas[id]),
    novoCapitulo: () => {
      if (!perfil.notasPorCapitulo) return;
      notas.primeira.clear();
      notas.ultima.clear();
      notas.doAutor.clear();
      notas.anterior = undefined;
      notas.inicio = notas.contagem;
    },
    notaDaPessoa: () => {
      notas.anterior = { numero: ++notas.contagem };
      return notas.contagem;
    },
    montar(c, forma, lugar = "texto") {
      let montada = montarCitacao(c, ctx, forma ?? formaDaCitacao(c), lugar);
      // A obra original em nota, no autor e data (14d): a nota sai logo depois da chamada, só no texto.
      if (!emNotas && originalEmNota && lugar === "texto" && c.tipo === "apud") {
        const nota = notaDaOriginal(c, ctx);
        if (nota) montada = { ...montada, nota };
      }
      const original = obraOriginalDaCitacao(c);
      if (original) jaCitadas.add(original);
      for (const o of obrasDaCitacao(c)) jaCitadas.add(o.referencia);
      return montada;
    },
    nomesNaNarrativa(referencia, forma) {
      const obra = obras.get(referencia);
      return obra ? juntar(nomesDaChamada(referencia, obra, "narrativa", ctx, forma)) : [t(APAGADA)];
    },
    original: (c) => juntar(pedacosDaOriginal(c, ctx)),
    foraDaLista: (fora) => (fora.length ? juntar(entreParenteses(fora, ctx).slice(1, -1)) : []),
  };
}

/** A forma do autor que a citação guarda (5c): só a narrativa tem; sem ela, o sobrenome. */
export function formaDaCitacao(c: Citacao): FormaDoAutor {
  return (c.tipo === "narrativa" && c.autor) || "sobrenome";
}

interface Contexto {
  regras: Regras;
  /** As obras que as citações usam: as da lista e as que só aparecem no texto (a original de um apud, 5d). */
  obras: Map<string, Obra>;
  jaCitadas: Set<string>;
  /** As que vão para a lista. */
  naLista: Set<string>;
  /** No sistema numérico (14a), o número de cada obra da lista. */
  numeros?: Map<string, number>;
  /** As notas do Apud (14d). */
  notas: EstadoDasNotas;
  /** O sistema de notas, ou um estilo importado de notas (14d-3). */
  emNotas: boolean;
  /** O sistema de notas do Apud (14e): o destaque das expressões dos textos livres é do Apud; num estilo importado, é do estilo. */
  notasDoApud: boolean;
  /** As expressões latinas (14d-2): só no sistema de notas do Apud; num estilo importado, quem decide é o estilo. */
  latinas: boolean;
  /** A obra original de um apud em nota. */
  originalEmNota: boolean;
}

interface EstadoDasNotas {
  /** Quantas notas já vieram, na ordem de leitura: as da pessoa e as do Apud. */
  contagem: number;
  /** Quantas tinham vindo no começo do capítulo, quando a numeração recomeça nele (14d-2). */
  inicio: number;
  /** A nota em que cada obra saiu pela primeira vez, com a referência completa ("ref. 1"). */
  primeira: Map<string, number>;
  /** As expressões latinas (14d-2): a nota anterior; a obra e o autor, só quando ela tem uma obra só. */
  anterior?: { numero: number; obra?: string; autor?: string };
  /** A última nota de cada obra, com o lugar citado ("p. 15"), para o op. cit. e o loc. cit. */
  ultima: Map<string, { numero: number; local: string }>;
  /** As notas de cada autor (pelas pessoas da obra), com a obra de cada uma. */
  doAutor: Map<string, Array<{ numero: number; obra: string }>>;
}

// ---------------------------------------------------------------------------
// Pedaços

const t = (texto: string): Pedaco => ({ texto });
const it = (texto: string): Pedaco => ({ texto, italico: true });

const mesmasMarcas = (a: Pedaco, b: Pedaco) =>
  a.formula === undefined && b.formula === undefined && !!a.italico === !!b.italico && !!a.negrito === !!b.negrito && !!a.sobrescrito === !!b.sobrescrito && !!a.subscrito === !!b.subscrito && !!a.versalete === !!b.versalete;

/** Junta pedaços vizinhos com o mesmo destaque. */
export function juntar(pedacos: Pedaco[]): Pedaco[] {
  const saida: Pedaco[] = [];
  for (const p of pedacos) {
    if (!p.texto && p.formula === undefined) continue;
    const ultimo = saida[saida.length - 1];
    if (ultimo && mesmasMarcas(ultimo, p)) ultimo.texto += p.texto;
    else saida.push({ ...p });
  }
  return saida;
}

/** Os pedaços como texto simples, com o itálico entre asteriscos (*assim*), como nos gabaritos. */
export function pedacosComoTexto(pedacos: Pedaco[], marcarItalico = true): string {
  return pedacos.map((p) => (p.italico && marcarItalico ? `*${p.texto}*` : p.texto)).join("");
}

// ---------------------------------------------------------------------------
// Autores

/** "João Pedro" vira "J. P."; partículas (de, da, dos) ficam de fora. */
function iniciais(prenomes: string): string {
  return prenomes
    .split(/\s+/)
    .filter((p) => p && !PARTICULAS.has(p.toLowerCase()))
    .map((p) => `${p.charAt(0).toLocaleUpperCase("pt-BR")}.`)
    .join(" ");
}

interface NomeNaChamada {
  sobrenome: string;
  prenomes: string;
  instituicao: boolean;
  /** O nome pelo qual a pessoa é conhecida (5c), para a citação com o nome completo. */
  conhecido?: string;
  /** A sigla da instituição, quando o modelo a apresenta na primeira citação (5c, APA 7, 8.21). */
  sigla?: string;
}

function nomesDe(ref: Referencia): NomeNaChamada[] {
  return ref.autores.map((a) =>
    ehInstituicao(a)
      ? { sobrenome: a.instituicao.trim(), prenomes: "", instituicao: true, ...(a.sigla ? { sigla: a.sigla } : {}) }
      : { sobrenome: a.sobrenome.trim(), prenomes: (a.prenomes ?? "").trim(), instituicao: false, ...(a.nomeConhecido?.trim() ? { conhecido: a.nomeConhecido.trim() } : {}) },
  );
}

/** Sem data, o marcador: a obra com "s.d.-a" e a sem letra são do mesmo "ano" (R17d). */
const anoSemLetra = (o: Obra, regras: Regras) => semALetraDoAno(anoDoItem(o.item) || regras.texto("citação, sem data, marcador"));

/**
 * Mesmo sobrenome, pessoas diferentes: entram as iniciais ("citação, mesmo sobrenome").
 *   - "no mesmo ano" (ABNT): só no mesmo ano e quando as chamadas ficariam
 *     iguais: (Silva, J., 2021; Silva, M., 2021). "Spink (2013)" e "Spink e
 *     Medrado (2013)" já são diferentes;
 *   - "em qualquer ano" (APA): olhando só o primeiro autor: (J. P. Silva, 2019), (J. Silva, 2021).
 * O lugar das iniciais (antes ou depois do sobrenome) vem de outra regra, uma
 * para a chamada entre parênteses e outra para a narrativa (nomesDaChamada).
 * Devolve os prenomes das outras pessoas com quem a obra coincide (nenhum:
 * não precisa das iniciais).
 */
function coincidencias(obra: Obra, ctx: Contexto): string[] {
  const { regras } = ctx;
  const quando = regras.texto("citação, mesmo sobrenome");
  if (quando === MESMO_SOBRENOME.nao) return [];
  const emQualquerAno = quando === MESMO_SOBRENOME.emQualquerAno;
  const [meu] = nomesDe(obra.modelo);
  if (!meu || meu.instituicao || !meu.prenomes) return [];
  // Os sobrenomes como a chamada os escreve (até o et al.).
  const limite = limiteDoEtAl(regras);
  const naChamada = (o: Obra) => {
    const s = nomesDe(o.modelo).map((n) => n.sobrenome.toLowerCase());
    return JSON.stringify(s.length >= limite ? [s[0]] : s);
  };
  return [...ctx.obras.values()].flatMap((outra) => {
    if (outra === obra) return [];
    const [dele] = nomesDe(outra.modelo);
    const coincide =
      dele !== undefined &&
      !dele.instituicao &&
      dele.sobrenome.toLowerCase() === meu.sobrenome.toLowerCase() &&
      dele.prenomes.toLowerCase() !== meu.prenomes.toLowerCase() &&
      (emQualquerAno || (anoSemLetra(outra, regras) === anoSemLetra(obra, regras) && naChamada(outra) === naChamada(obra)));
    return coincide ? [dele.prenomes] : [];
  });
}

/**
 * Os prenomes que distinguem o primeiro autor: as iniciais ("O.") ou, se as
 * iniciais também coincidem e o modelo pede ("citação, mesmo sobrenome e
 * iniciais", NBR 10520:2023, 6.1.5), os prenomes por extenso ("Cássio").
 * Vazio: não precisa distinguir.
 */
function prenomesQueDistinguem(obra: Obra, ctx: Contexto): string {
  const outros = coincidencias(obra, ctx);
  if (!outros.length) return "";
  const meus = nomesDe(obra.modelo)[0].prenomes;
  const minhas = iniciais(meus);
  // As iniciais também coincidem: os prenomes por extenso (ABNT) ou só o sobrenome (APA).
  if (!outros.some((p) => iniciais(p) === minhas)) return minhas;
  const quando = ctx.regras.texto("citação, mesmo sobrenome e iniciais");
  return quando === "prenomes por extenso" ? meus : quando === "só o sobrenome" ? "" : minhas;
}

function limiteDoEtAl(regras: Regras): number {
  if (regras.e("citação, três ou mais autores", "primeiro autor e et al.")) return 3;
  if (regras.e("autores, quatro ou mais", "primeiro com et al.")) return 4;
  return Infinity;
}

/**
 * APA: quantos nomes escrever antes do et al. Normalmente 1; mais, quando
 * outra obra do mesmo ano ficaria igual com et al. (APA 7, 8.18):
 * (Kapoor, Bloom, Montez, et al., 2017) e (Kapoor, Bloom, Zucker, et al., 2017).
 * Todos, quando o et al. ficaria no lugar de um nome só.
 */
function nomesAntesDoEtAl(obra: Obra, ctx: Contexto, limite: number): number {
  if (!ctx.regras.e("citação, obras iguais com et al.", "nomes até diferenciar")) return 1;
  const meus = nomesDe(obra.modelo).map((n) => n.sobrenome.toLowerCase());
  const parecidas = [...ctx.obras.values()]
    .filter((o) => o !== obra && anoSemLetra(o, ctx.regras) === anoSemLetra(obra, ctx.regras))
    .map((o) => nomesDe(o.modelo).map((n) => n.sobrenome.toLowerCase()))
    .filter((deles) => deles.length >= limite && deles[0] === meus[0] && deles.join() !== meus.join());
  let k = 1;
  while (k < meus.length && parecidas.some((deles) => deles.slice(0, k).join() === meus.slice(0, k).join())) k++;
  // O et al. é plural: se sobra um nome só depois dos que diferenciam, ele entra também, e a chamada
  // leva todos os nomes, (Souza, Dias, & Rocha, 2019), e não (Souza, Dias, et al., 2019) (R0c-5, B-D10; APA 7, 8.18).
  return k === meus.length - 1 ? meus.length : k;
}

/** APA, quando a revista pede: na primeira citação de uma obra com 3 a 5 autores, entram todos os nomes. */
function todosNaPrimeira(id: string, obra: Obra, ctx: Contexto): boolean {
  if (!ctx.regras.e("citação, primeira vez com três a cinco autores", "todos os autores")) return false;
  if (ctx.jaCitadas.has(id)) return false;
  const n = obra.modelo.autores.length;
  return n >= 3 && n <= 5;
}

/** "Lei nº 10.216, de 6 de abril de 2001" vira "Lei nº 10.216": na chamada, o ano já vem depois. */
export function semDataNoNome(titulo: string): string {
  return titulo.replace(/,\s*de\s+\d{1,2}º?\s+de\s+\p{L}+\s+de\s+\d{4}\.?\s*$/u, "").trim() || titulo;
}


/**
 * "maiúsculas" na regra `citação, autor na chamada` (a NBR 10520:2002, que a
 * ABNT seguiu até 2022): a entrada entre parênteses em maiúsculas, (SILVA,
 * 2019), e a da frase em maiúsculas e minúsculas, Silva (2019). Desde a 5c-2;
 * antes, o motor punha também a da frase em maiúsculas, o que nenhuma norma
 * pede (e nenhum modelo do Apud usava).
 */
const emMaiusculas = (regras: Regras, forma: FormaDaChamada) =>
  forma === "nota" ? regras.e("notas, autor na forma curta", "maiúsculas") : forma === "parenteses" && regras.e("citação, autor na chamada", "maiúsculas");

/**
 * Onde vão os nomes: entre parênteses, na frase (a narrativa) ou numa nota
 * (14d): na nota, como entre parênteses, com as maiúsculas da regra "notas,
 * autor na forma curta" ("SILVA, 2020, p. 15").
 */
type FormaDaChamada = "parenteses" | "narrativa" | "nota";

/** A primeira palavra em maiúsculas: a entrada de uma obra sem autor, (GUIA [...], 2025), como na lista. */
const primeiraPalavraEmMaiusculas = (s: string) =>
  comInteiros(s, (texto, devolver) => devolver(texto.replace(/^([^\p{L}\p{N}\ufdd0]*)(\S+)/u, (_, antes: string, palavra: string) => antes + palavra.toLocaleUpperCase("pt-BR"))));

/** Obra sem autor (ou lei, na APA): o título, na forma da norma. */
function tituloNaChamada(obra: Obra, ctx: Contexto, forma: FormaDaChamada = "parenteses"): Pedaco[] {
  const { regras } = ctx;
  const { modelo } = obra;
  const tipo = normalizar(NOME_DO_TIPO[modelo.tipo]);
  const entrada = (s: string) => (emMaiusculas(regras, forma) ? primeiraPalavraEmMaiusculas(s) : s);
  // ABNT: primeira palavra do título e [...], já preparado em preparar.ts.
  const curto = obra.item["title-short"];
  if (typeof curto === "string") return pedacosDoMarcado(entrada(curto), {});
  const titulo = entrada(tituloMarcado(modelo).trim());
  if (entraPeloTitulo(modelo.tipo, regras)) return pedacosDoMarcado(modelo.tipo === "lei" ? semDataNoNome(titulo) : titulo, {});
  if (regras.itens("citação, obra sem autor, título em itálico").includes(tipo)) return pedacosDoMarcado(titulo, { italico: true });
  if (regras.itens("citação, obra sem autor, título entre aspas").includes(tipo)) return pedacosDoMarcado(`“${titulo}”`, {});
  return pedacosDoMarcado(titulo, {});
}

/**
 * Os nomes de uma obra na chamada.
 * Entre parênteses: (Lima; Costa; Reis) na ABNT, (Lima & Costa) na APA.
 * Narrativa: Lima, Costa e Reis.
 */
function nomesDaChamada(id: string, obra: Obra, forma: FormaDaChamada, ctx: Contexto, autor: FormaDoAutor = "sobrenome"): Pedaco[] {
  const { regras } = ctx;
  // APA: a lei entra pelo título, mesmo com autor (Brasil).
  if (obra.modelo.autores.length === 0 || entraPeloTitulo(obra.modelo.tipo, regras)) {
    return tituloNaChamada(obra, ctx, forma);
  }

  const caixaAlta = emMaiusculas(regras, forma);
  // A sigla apresentada na primeira citação (APA 7, 8.21): (Instituto … [IBGE], 2020); depois, (IBGE, 2020).
  // Na narrativa, a sigla vai com o ano: Instituto … (IBGE, 2020) (montarCitacao).
  const primeira = !ctx.jaCitadas.has(id);
  const autores = nomesDe(obra.modelo).map((a) =>
    a.sigla ? { ...a, sobrenome: !primeira ? a.sigla : forma !== "narrativa" ? `${a.sobrenome} [${a.sigla}]` : a.sobrenome } : a,
  );
  // "Nome completo" (5c): o nome pelo qual a pessoa é conhecida, ou o do cadastro por extenso: "Juliana Pavan".
  // "Nome do cadastro" (5g-2): sempre o do cadastro por extenso, "Juliana Martins Pavan". Vale para todas as pessoas da obra.
  const doCadastro = (a: NomeNaChamada) => (a.prenomes ? `${a.prenomes} ${a.sobrenome}` : a.sobrenome);
  const completo = (a: NomeNaChamada) => (autor === "nome completo" ? (a.conhecido ?? doCadastro(a)) : autor === "nome do cadastro" ? doCadastro(a) : a.sobrenome);
  const nomes = autores.map((a) => (caixaAlta ? completo(a).toLocaleUpperCase("pt-BR") : completo(a)));
  const distingue = ehNomeCompleto(autor) ? "" : prenomesQueDistinguem(obra, ctx);
  if (distingue) {
    const lugar = regras.texto(forma === "narrativa" ? "citação narrativa, lugar das iniciais" : "citação, lugar das iniciais");
    nomes[0] = lugar === "antes do sobrenome" ? `${distingue} ${nomes[0]}` : `${nomes[0]}, ${distingue}`;
  }

  const limite = limiteDoEtAl(regras);
  if (nomes.length >= limite && !todosNaPrimeira(id, obra, ctx)) {
    const k = nomesAntesDoEtAl(obra, ctx, limite);
    if (k < nomes.length) {
      const italico = regras.itens("referências, em itálico").includes("et al.");
      const etAl = italico ? it("et al.") : t("et al.");
      return k === 1 ? [t(`${nomes[0]} `), etAl] : [t(`${nomes.slice(0, k).join(", ")}, `), etAl];
    }
  }
  if (nomes.length === 1) return [t(nomes[0])];

  if (forma !== "narrativa") {
    // ABNT: (Lima; Costa; Reis, 2018), sem nada antes do último.
    // APA: (Lima & Costa, 2020); com três ou mais nomes, o separador também antes do &.
    const separador = regras.e("citação, separador entre autores", "ponto e vírgula") ? "; " : ", ";
    const ultimo = regras.textoOuVazio("citação, dois autores entre parênteses");
    if (!ultimo) return [t(nomes.join(separador))];
    const antes = nomes.length >= 3 ? separador.trimEnd() : "";
    return [t(`${nomes.slice(0, -1).join(separador)}${antes} ${ultimo} ${nomes[nomes.length - 1]}`)];
  }
  const separador = regras.e("citação narrativa, separador entre autores", "ponto e vírgula") ? "; " : ", ";
  const antesDoUltimo = regras.texto("citação narrativa, antes do último autor");
  return [t(`${nomes.slice(0, -1).join(separador)} ${antesDoUltimo} ${nomes[nomes.length - 1]}`)];
}

// ---------------------------------------------------------------------------
// Ano, página e expressões

/**
 * "2019", "2020a", "[201-?]", ou o marcador de obra sem data do modelo. A obra traduzida ou
 * reeditada, com a data original no cadastro, leva as duas quando o modelo pede (5f-1a; APA 7,
 * 8.15): "1915/2010", ou "[1915] 2010" (R27o-8).
 */
function anoDaChamada(obra: Obra, regras: Regras): string {
  const ano = anoDoItem(obra.item);
  const original = obra.modelo.original?.data?.ano;
  if (ano && obra.item.issued && original !== undefined) {
    if (regras.e("citação, data da obra original", DATA_DA_OBRA_ORIGINAL[1])) return `${original}/${ano}`;
    if (regras.e("citação, data da obra original", DATA_DA_OBRA_ORIGINAL[2])) return `[${original}] ${ano}`;
  }
  return ano || regras.texto("citação, sem data, marcador");
}

/** O ano na chamada: o MLA não o mostra ("(Silva 23)"). */
const mostraOAno = (regras: Regras) => regras.e("citação, ano", "mostrar");

/** Entre o autor e o ano (ou a página, sem o ano): a vírgula, ou o espaço do MLA e do Chicago. */
const depoisDoAutor = (regras: Regras) => (regras.e("citação, depois do autor", "espaço") ? " " : ", ");

/** O traço entre duas páginas de um intervalo ("10-15", "10 – 15"). */
const TRACO_DO_INTERVALO = /(?<=[\p{L}\p{N}.])\s*[-–—]\s*(?=[\p{L}\p{N}.])/u;

/** O rótulo que a norma põe antes da página: "p.", ou "pp." para várias na APA ("" quando o modelo não usa nenhum). */
export function rotuloDaPagina(valor: string, regras: LeitorDeCitacoes): string {
  const varias = TRACO_DO_INTERVALO.test(valor) || /[,&]/u.test(valor);
  return regras.textoOuVazio(varias ? "citação, rótulo de várias páginas" : "citação, rótulo da página");
}

/**
 * "p. 15", "pp. 4–5" (APA), "local. 7". Várias páginas (o rótulo da regra "citação, rótulo de
 * várias páginas"): um intervalo, ou páginas separadas por vírgula ou por "&" (R0c-5, A-D8; APA 7,
 * 8.13: "pp. 3, 7", "pp. 10–15, 20"); o traço da regra em todos os intervalos. Na ABNT, os dois
 * rótulos são "p.". Sem valor (só espaços, que a janela não deixa passar, mas o arquivo aceita),
 * nada: "(Silva, 2020)", e não "(Silva, 2020, p.)" (R0c-5, A-S2).
 */
function localizadorComoTexto(l: Localizador, regras: Regras): string {
  const valor = l.valor.trim();
  if (!valor) return "";
  if (l.tipo === "outro") return `${l.rotulo.trim()} ${valor}`.trim();
  const rotulo = rotuloDaPagina(valor, regras);
  const pagina = valor.replace(new RegExp(TRACO_DO_INTERVALO, "gu"), regras.texto("citação, traço entre páginas"));
  return `${rotulo} ${pagina}`.trim();
}

/** O que vem depois do ano: "p. 15, grifo nosso". */
function complemento(o: ObraCitada, regras: Regras): string {
  const partes: Array<string | undefined> = [o.localizador ? localizadorComoTexto(o.localizador, regras) : undefined];
  // Na ABNT o destaque vai na chamada (grifo nosso). Na APA vai dentro da
  // citação, logo depois do trecho destacado: quem põe lá é o conversor.
  const naChamada = regras.e("citação, destaque seu, onde", "na chamada");
  if (o.grifo && naChamada) partes.push(regras.texto("citação, destaque seu"));
  if (o.traducao) partes.push(regras.texto("citação, tradução sua"));
  return partes.filter(Boolean).join(", ");
}

/** O texto livre depois que começa por "et seq." (14e): vai colado na página, sem vírgula. */
export const ET_SEQ = /^et\s+seq\.?(?=[\s,;]|$)/iu;

/**
 * O texto livre depois da obra (5d), no fim do que vem depois do ano: "2019, p.
 * 15, grifos no original". Começando por pontuação ("; ver também"), ele entra
 * colado; sem nada antes, sai sem a pontuação do começo.
 */
export function comODepois(base: string, depois: string | undefined): string {
  const livre = depois?.trim();
  if (!livre) return base;
  if (!base) return livre.replace(/^[,;:]\s*/u, "");
  // "et seq." (e seguintes) cola na página, sem vírgula: "p. 15 et seq." (14e; NBR 10520:2023, 8.1.2.3).
  if (ET_SEQ.test(livre)) return `${base} ${livre}`;
  return /^[,;:.]/u.test(livre) ? `${base}${livre}` : `${base}, ${livre}`;
}

/** O texto livre antes da obra (5d), na frente dos nomes: "cf. Silva, 2019". */
function comOAntes(o: ObraCitada, pedacos: Pedaco[]): Pedaco[] {
  const antes = o.antes?.trim();
  return antes ? [t(`${antes} `), ...pedacos] : pedacos;
}

/** O ano (se o modelo o mostra) e o que vem depois dele: "2019, p. 15", com o texto livre depois (5d). */
function anoEComplemento(o: ObraCitada, obra: Obra, regras: Regras): string {
  const extra = complemento(o, regras);
  return comODepois([mostraOAno(regras) ? anoDaChamada(obra, regras) : "", extra].filter(Boolean).join(", "), o.depois);
}

/** Os nomes e, depois deles, o ano e a página: "Silva, 2019, p. 15", "Silva 23" (MLA). */
function nomesEAno(nomes: Pedaco[], anos: string, regras: Regras): Pedaco[] {
  return anos ? [...nomes, t(`${depoisDoAutor(regras)}${anos}`)] : nomes;
}

// ---------------------------------------------------------------------------
// Avisos

function avisosDaObra(o: ObraCitada, direta: boolean | undefined, ctx: Contexto): Aviso[] {
  const obra = ctx.obras.get(o.referencia);
  if (!obra) {
    return [
      {
        tipo: "referencia-apagada",
        referencia: o.referencia,
        mensagem: "esta citação aponta para uma referência que não existe mais. Escolha a obra de novo ou apague a citação.",
      },
    ];
  }
  const avisos: Aviso[] = [];
  const nome = obra.modelo.autores.length ? nomesDe(obra.modelo)[0].sobrenome : obra.modelo.titulo || "sem título";
  if (direta && ctx.regras.e("citação direta sem página", "avisar") && !o.localizador?.valor.trim()) {
    avisos.push({
      tipo: "direta-sem-pagina",
      referencia: o.referencia,
      mensagem: `a citação direta de ${nome} está sem página. A norma pede a página (ou outro localizador, como local. 7).`,
    });
  }
  // A norma que usa a data provável ([2019?]) não aceita obra sem data.
  if (!anoDoItem(obra.item) && ctx.regras.textoOuVazio("referências, data provável")) {
    avisos.push({
      tipo: "sem-data",
      referencia: o.referencia,
      mensagem: `a obra de ${nome} está sem data. ${quemPede(ctx.regras.perfil.identificacao.perfil)} não aceita obra sem data: escreva a data provável, como [2019?] ou [201-?].`,
    });
  }
  if (!obra.modelo.titulo.trim()) {
    avisos.push({ tipo: "sem-titulo", referencia: o.referencia, mensagem: `a obra de ${nome} está sem título.` });
  }
  return avisos;
}

// ---------------------------------------------------------------------------
// Montagem

const APAGADA = "referência apagada";

/** O nome para ordenar as obras: os sobrenomes (ou o título), sem acentos. */
function nomeParaOrdenar(obra: Obra, regras: Regras): string {
  // Lei na APA: entra pelo título, então é o título que conta na ordem.
  const peloTitulo = entraPeloTitulo(obra.modelo.tipo, regras);
  const nomes = (peloTitulo ? "" : nomesDe(obra.modelo).map((n) => n.sobrenome).join(" ")) || obra.modelo.titulo;
  return semAcentos(nomes.toLowerCase());
}

/**
 * O ano para ordenar, como número (R0c-5, A-D7): a data provável no lugar do ano dela ("[2019?]"
 * como 2019, "[201-?]" como 2010); a obra que sai sem data ("s.d."), antes de todas (APA 7, 8.12,
 * como a lista da APA já faz).
 */
function anoParaOrdenar(obra: Obra): number {
  const escrito = anoDoItem(obra.item);
  if (!escrito) return -Infinity;
  const ano = Number((obra.item.issued as { "date-parts"?: unknown[][] } | undefined)?.["date-parts"]?.[0]?.[0]);
  if (Number.isFinite(ano)) return ano;
  const digitos = /\d[\d-]*/.exec(escrito)?.[0];
  return digitos ? Number(digitos.replace(/-/g, "0")) : -Infinity;
}

/**
 * A ordem das obras numa citação: o nome e, no mesmo nome, o ano como número (R0c-5, A-D7; antes,
 * o nome e o ano iam juntos num texto, e o "s.d." e o "[2019?]" caíam no lugar errado). No mesmo
 * ano, as letras (2019a, 2019b). A referência apagada, no fim.
 */
function compararNaCitacao(a: ObraCitada, b: ObraCitada, ctx: Contexto): number {
  const oa = ctx.obras.get(a.referencia);
  const ob = ctx.obras.get(b.referencia);
  if (!oa || !ob) return (oa ? 0 : 1) - (ob ? 0 : 1);
  const pelosNomes = nomeParaOrdenar(oa, ctx.regras).localeCompare(nomeParaOrdenar(ob, ctx.regras), "pt-BR");
  if (pelosNomes) return pelosNomes;
  const anoA = anoParaOrdenar(oa);
  const anoB = anoParaOrdenar(ob);
  if (anoA !== anoB) return anoA < anoB ? -1 : 1;
  return compararComLetra(anoDaChamada(oa, ctx.regras), anoDaChamada(ob, ctx.regras));
}

/**
 * Entre parênteses, com uma ou várias obras. Várias obras: em ordem
 * alfabética, separadas por ponto e vírgula; anos do mesmo autor separados por
 * vírgula: (Lima; Costa; Reis, 2018; Rudio, 2002, 2003).
 */
function entreParenteses(obras: ObraCitada[], ctx: Contexto): Pedaco[] {
  const ordenadas = [...obras].sort((a, b) => compararNaCitacao(a, b, ctx));
  const grupos: ObraCitada[][] = [];
  for (const o of ordenadas) {
    const anterior = grupos[grupos.length - 1];
    const obra = ctx.obras.get(o.referencia);
    const daAnterior = anterior && ctx.obras.get(anterior[0].referencia);
    // Mesmo autor e o mesmo nome na chamada: duas leis do Brasil, na APA, são citadas pelo título e não se juntam.
    const nomeNaChamada = (id: string, o: Obra) => pedacosComoTexto(nomesDaChamada(id, o, "parenteses", ctx));
    // Uma obra com texto livre antes ("ver também") começa um grupo: o texto é dela.
    const mesmoAutor =
      !o.antes?.trim() &&
      obra !== undefined &&
      daAnterior !== undefined &&
      obra.modelo.autores.length > 0 &&
      autoresDaObra(anterior[0].referencia, daAnterior) === autoresDaObra(o.referencia, obra) &&
      nomeNaChamada(anterior[0].referencia, daAnterior) === nomeNaChamada(o.referencia, obra);
    if (mesmoAutor) anterior.push(o);
    else grupos.push([o]);
  }
  const partes = grupos.map((grupo): Pedaco[] => {
    const primeira = ctx.obras.get(grupo[0].referencia);
    if (!primeira) return [t(APAGADA)];
    const anos = grupo.map((o) => anoEComplemento(o, ctx.obras.get(o.referencia)!, ctx.regras)).filter(Boolean).join(", ");
    return comOAntes(grupo[0], nomesEAno(nomesDaChamada(grupo[0].referencia, primeira, "parenteses", ctx), anos, ctx.regras));
  });
  return [t("("), ...partes.flatMap((p, i) => (i ? [t("; "), ...p] : p)), t(")")];
}

function montarCitacao(c: Citacao, ctx: Contexto, forma: FormaDoAutor, lugar: LugarDaCitacao): CitacaoMontada {
  const { regras } = ctx;
  const avisos = obrasDaCitacao(c).flatMap((o) => avisosDaObra(o, c.tipo === "sem-referencia" ? false : c.direta, ctx));
  // A obra original cadastrada de um apud (5d): os avisos dela (sem data, apagada) e, se vai para a lista, ela.
  const original = obraOriginalDaCitacao(c);
  if (original) avisos.unshift(...avisosDaOriginal(original, ctx));
  const obras = [...(original && ctx.naLista.has(original) ? [original] : []), ...obrasDaCitacao(c).map((o) => o.referencia)].filter((id) => ctx.naLista.has(id));
  let pedacos: Pedaco[];

  // O sistema de notas (14d): a citação vira uma nota. A fala de participante fica no texto, no autor e data.
  const emNota = ctx.emNotas ? citacaoEmNota(c, ctx, forma, lugar) : undefined;
  if (emNota) return comAMaoNaNota(c, { ...emNota, obras, avisos });

  // O sistema numérico (14a): a chamada pelo número da obra. A citação sem nenhuma obra numerada
  // (só obras fora da lista, a fala de participante) segue no autor e data, como antes.
  const numerica = ctx.numeros && chamadaNumerica(c, ctx, forma, ctx.numeros);
  if (numerica) return comAMao(c, { pedacos: juntar(numerica), obras, avisos });

  // "Só o ano" (5c): a pessoa escreveu o nome no texto; a citação põe só "(2025, p. 3)".
  const sozinha = c.tipo === "narrativa" ? c.obra : c.tipo === "parenteses" && c.obras.length === 1 ? c.obras[0] : undefined;
  if (forma === "só o ano" && sozinha) {
    const obra = ctx.obras.get(sozinha.referencia);
    const anos = obra ? anoEComplemento(sozinha, obra, regras) : APAGADA;
    return comAMao(c, { pedacos: anos ? juntar([t("("), ...comOAntes(sozinha, [t(anos)]), t(")")]) : [], obras, avisos });
  }

  switch (c.tipo) {
    case "parenteses": {
      const [unica] = c.obras;
      const obra = ctx.obras.get(unica.referencia);
      pedacos =
        ehNomeCompleto(forma) && c.obras.length === 1 && obra
          ? [t("("), ...comOAntes(unica, nomesEAno(nomesDaChamada(unica.referencia, obra, "parenteses", ctx, forma), anoEComplemento(unica, obra, regras), regras)), t(")")]
          : entreParenteses(c.obras, ctx);
      break;
    }

    case "narrativa": {
      // Lima, Costa e Reis (2018, p. 4). MLA, sem página: só os nomes. O texto livre antes (5d) vai
      // na frente do nome, "cf. Silva (2019)", e o depois, dentro dos parênteses.
      const obra = ctx.obras.get(c.obra.referencia);
      const siglaAntes = obra && !ctx.jaCitadas.has(c.obra.referencia) && forma !== "só o ano" ? siglaNaPrimeira(obra) : "";
      const anos = obra ? [siglaAntes, anoEComplemento(c.obra, obra, regras)].filter(Boolean).join(", ") : "";
      pedacos = obra
        ? comOAntes(c.obra, [...nomesDaChamada(c.obra.referencia, obra, "narrativa", ctx, forma), ...(anos ? [t(` (${anos})`)] : [])])
        : [t(`(${APAGADA})`)];
      break;
    }

    case "apud": {
      // ABNT: (Freud, 1915 apud Costa, 2021, p. 12). APA: (Freud, 1915, como citado em Costa, 2021).
      // O texto livre antes (5d) vai no começo: (cf. Freud, 1915 apud Costa, 2021).
      const obra = ctx.obras.get(c.obra.referencia);
      const expressao = regras.texto("citação de citação, expressão");
      const termo = regras.e("citação de citação, destaque", "itálico") ? it(expressao) : t(expressao);
      const virgula = regras.sim("citação de citação, vírgula antes") ? "," : "";
      const lida = obra ? nomesEAno(nomesDaChamada(c.obra.referencia, obra, "parenteses", ctx), anoEComplemento(c.obra, obra, regras), regras) : [t(APAGADA)];
      pedacos = [t("("), ...comOAntes(c.obra, [...pedacosDaOriginal(c, ctx), t(`${virgula} `), termo, t(" "), ...lida]), t(")")];
      break;
    }

    case "sem-referencia":
      if (!c.texto.trim()) {
        avisos.push({ tipo: "sem-referencia-vazia", mensagem: "a fala sem referência está sem o nome de quem fala." });
      }
      pedacos = [t(`(${c.texto.trim()})`)];
      break;
  }
  return comAMao(c, { pedacos: juntar(pedacos), obras, avisos });
}

// ---------------------------------------------------------------------------
// O sistema de notas (14d, citacoes/notas.ts)

/** O número da nova nota, onde ela abre; dentro da nota da pessoa, o dela; num lugar sem nota, nenhum. */
function numeroDaNota(ctx: Contexto, lugar: LugarDaCitacao): number | undefined {
  if (lugar === "texto") return ++ctx.notas.contagem;
  return lugar === "nota" ? ctx.notas.contagem || undefined : undefined;
}

/**
 * Uma obra numa nota (NBR 10520:2023, 8.1):
 *   - na primeira vez, a referência completa, como na lista, e depois do ponto
 *     dela o localizador: "SILVA, J. Título. São Paulo: Ática, 2020. p. 15";
 *   - nas seguintes, pela regra "notas, forma das seguintes": a forma curta,
 *     "SILVA, 2020, p. 15" (o autor pela regra "notas, autor na forma curta",
 *     a letra do ano e o desempate dos sobrenomes como no autor e data); a
 *     referência completa de novo; ou "SILVA, ref. 1, p. 15", com o número da
 *     nota da primeira vez (8.1.2.1).
 * Com o grifo, a tradução e o texto livre (5d) depois, e o texto livre antes
 * ("Cf.") na frente. A primeira vez é a da primeira nota com a obra: num lugar
 * sem nota (um título), a referência completa sai e não conta.
 */
function obraNaNota(o: ObraCitada, ctx: Contexto, numero: number | undefined, comOAntesDela = true): PedacoDaNota[] {
  const obra = ctx.obras.get(o.referencia);
  if (!obra) return [t(APAGADA)];
  const { regras } = ctx;
  const nomes = nomesDaChamada(o.referencia, obra, "nota", ctx);
  const depois = comODepois(complemento(o, regras), o.depois);
  const primeira = ctx.notas.primeira.get(o.referencia);
  const forma = regras.texto("notas, forma das seguintes");
  let pedacos: PedacoDaNota[];
  if (primeira === undefined || forma === FORMAS_DAS_NOTAS_SEGUINTES.completa) {
    const curta = [...nomesEAno(nomes, anoEComplemento({ referencia: o.referencia }, obra, regras), regras), t(".")];
    pedacos = [{ referencia: o.referencia, curta }, ...(depois ? [t(` ${depois}`)] : [])];
  } else if (forma === FORMAS_DAS_NOTAS_SEGUINTES.ref) {
    const mostrado = primeira - ctx.notas.inicio;
    pedacos = [...nomes, t(`${depoisDoAutor(regras)}ref. `), { nota: primeira, ...(mostrado !== primeira ? { mostrado } : {}) }, ...(depois ? [t(`, ${depois}`)] : [])];
  } else {
    pedacos = nomesEAno(nomes, anoEComplemento(o, obra, regras), regras);
  }
  if (primeira === undefined && numero !== undefined) ctx.notas.primeira.set(o.referencia, numero);
  if (numero !== undefined) {
    ctx.notas.ultima.set(o.referencia, { numero, local: complemento(o, regras) });
    const autor = autoresDaObra(o.referencia, obra);
    const doAutor = ctx.notas.doAutor.get(autor) ?? [];
    if (!doAutor.some((n) => n.numero === numero && n.obra === o.referencia)) doAutor.push({ numero, obra: o.referencia });
    ctx.notas.doAutor.set(autor, doAutor);
  }
  const antes = o.antes?.trim();
  return comOAntesDela && antes ? [t(`${antes} `), ...pedacos] : pedacos;
}

/** As expressões latinas que a pessoa escreve nos textos livres (14e): Cf., passim e et seq. */
const LATINAS_LIVRES = /(?<![\p{L}\p{N}])(cf\.|passim|et\s+seq\.)(?![\p{L}\p{N}])/giu;

/**
 * As expressões latinas dos textos livres de uma nota ("Cf.", "passim", "et seq.", 14e) no destaque da regra
 * "expressões latinas, destaque" (itálico na ABNT). Só o texto do Apud; o escrito à mão não passa por aqui.
 */
function comAsLatinasLivres<P extends PedacoDaNota>(pedacos: P[], ctx: Contexto): P[] {
  if (!ctx.notasDoApud || !ctx.regras.e("expressões latinas, destaque", DESTAQUES_DAS_LATINAS.italico)) return pedacos;
  return pedacos.flatMap((p) => {
    if (!ehTextoDaNota(p) || p.italico) return [p];
    const saida: Pedaco[] = [];
    let de = 0;
    for (const m of p.texto.matchAll(LATINAS_LIVRES)) {
      if (m.index > de) saida.push({ ...p, texto: p.texto.slice(de, m.index) });
      saida.push({ ...p, texto: m[0], italico: true });
      de = m.index + m[0].length;
    }
    if (!saida.length) return [p];
    if (de < p.texto.length) saida.push({ ...p, texto: p.texto.slice(de) });
    return saida as P[];
  });
}

/**
 * Os autores de uma obra, para o Id. e o op. cit. (14d-2): as pessoas, e não o nome na nota (dois
 * Silva não são o mesmo autor). A obra sem autor conta como ela mesma (R0c-5, A-D6): o Id. não
 * aparece entre duas obras diferentes sem autor, nem quando a chamada delas é igual.
 */
function autoresDaObra(id: string, obra: Obra): string {
  return chaveDoAutor(obra.modelo.autores, `a obra ${id}`);
}

/**
 * A expressão latina candidata de uma obra sozinha na nota (14d-2; NBR
 * 10520:2023, 8.1.2.3), pela ordem de leitura:
 *   - Ibid. (a mesma obra da nota anterior): "Ibid., p. 5";
 *   - Id. (o mesmo autor da nota anterior, outra obra): "Id., 2001, p. 25";
 *   - loc. cit. (a mesma obra e o mesmo lugar, com notas no meio): "SILVA, loc. cit.";
 *   - op. cit. (a mesma obra, com notas no meio): "SILVA, op. cit., p. 78".
 * Com a nota de que ela depende e, no op. cit. e no loc. cit., as notas com
 * outra obra do mesmo autor, que a desfazem na mesma página. Na primeira vez
 * da obra, nenhuma (a nota traz a referência completa). Chamada antes de a
 * nota contar (o estado é o de antes).
 */
function latinaDaObra(o: ObraCitada, ctx: Contexto, comOAntesDela: boolean): LatinaDaNota | undefined {
  const obra = ctx.obras.get(o.referencia);
  const ultima = ctx.notas.ultima.get(o.referencia);
  const anterior = ctx.notas.anterior;
  if (!obra) return undefined;
  const { regras } = ctx;
  const latim = (texto: string) => (regras.e("expressões latinas, destaque", DESTAQUES_DAS_LATINAS.italico) ? it(texto) : t(texto));
  const nomes = nomesDaChamada(o.referencia, obra, "nota", ctx);
  const autor = autoresDaObra(o.referencia, obra);
  const local = complemento(o, regras);
  const depois = comODepois(local, o.depois);
  const comOAntesELivre = (pedacos: Pedaco[]): Pedaco[] => (comOAntesDela ? comOAntes(o, pedacos) : pedacos);
  // Na primeira vez da obra, a referência completa: nenhuma latina (nem o Id., que só troca o nome).
  if (!ultima) return undefined;
  if (anterior?.obra === o.referencia) {
    return { pedacos: juntar(comAsLatinasLivres(comOAntesELivre([latim("Ibid."), ...(depois ? [t(`, ${depois}`)] : [])]), ctx)), depende: anterior.numero, outras: [] };
  }
  if (anterior?.obra && anterior.autor === autor) {
    const anos = anoEComplemento(o, obra, regras);
    return { pedacos: juntar(comAsLatinasLivres(comOAntesELivre([latim("Id."), ...(anos ? [t(`, ${anos}`)] : [])]), ctx)), depende: anterior.numero, outras: [] };
  }
  const outras = (ctx.notas.doAutor.get(autor) ?? []).filter((n) => n.obra !== o.referencia).map((n) => n.numero);
  const separador = t(depoisDoAutor(regras));
  const pedacos =
    local && local === ultima.local
      ? [...nomes, separador, latim("loc. cit."), ...(o.depois?.trim() ? [t(`, ${comODepois("", o.depois)}`)] : [])]
      : [...nomes, separador, latim("op. cit."), ...(depois ? [t(`, ${depois}`)] : [])];
  return { pedacos: juntar(comAsLatinasLivres(comOAntesELivre(pedacos), ctx)), depende: ultima.numero, outras: [...new Set(outras)] };
}

/** A obra original de um apud dentro da nota: em nota (a escolha "a obra original em nota de rodapé"), como a consultada; senão, "FREUD, 1915" ou o texto escrito. */
function originalNaNota(c: Extract<Citacao, { tipo: "apud" }>, ctx: Contexto, numero: number | undefined): PedacoDaNota[] {
  const id = c.referenciaOriginal;
  if (ctx.originalEmNota && id && ctx.obras.has(id)) return obraNaNota({ referencia: id }, ctx, numero, false);
  return pedacosDaOriginal(c, ctx, "nota");
}

/**
 * A citação no sistema de notas (14d). No texto fica só o nome da narrativa
 * ("Segundo Silva¹"); o resto vai na nota:
 *   - várias obras: uma nota só, na ordem da chamada entre parênteses,
 *     separadas por ponto e vírgula: "SILVA, 2020, p. 3; SOUZA, 2019.";
 *   - apud: "FREUD, 1915 apud SILVA, J. Título. 2020. p. 12." (8.1.3);
 *   - a obra fora da lista (5f-1a): como as outras (a referência completa vem
 *     da obra montada sozinha), e fora da lista no fim.
 * A fala de participante e a comunicação pessoal não têm referência: ficam no
 * texto, no autor e data (devolve undefined).
 */
function citacaoEmNota(c: Citacao, ctx: Contexto, forma: FormaDoAutor, lugar: LugarDaCitacao): Pick<CitacaoMontada, "pedacos" | "nota"> | undefined {
  if (c.tipo === "sem-referencia") return undefined;
  const { regras } = ctx;
  const numero = numeroDaNota(ctx, lugar);
  // A obra sozinha na nota, que pode sair numa expressão latina (14d-2); a candidata vem antes de a nota contar.
  const sozinha = c.tipo === "narrativa" ? c.obra : c.tipo === "parenteses" && c.obras.length === 1 ? c.obras[0] : undefined;
  const soOAno = c.tipo === "narrativa" && forma === "só o ano";
  const latina =
    sozinha && lugar === "texto" && numero !== undefined && ctx.latinas
      ? latinaDaObra(sozinha, ctx, c.tipo === "parenteses" || soOAno || !ctx.obras.has(sozinha.referencia))
      : undefined;
  let noTexto: Pedaco[] = [];
  let conteudo: PedacoDaNota[];
  switch (c.tipo) {
    case "parenteses": {
      const ordenadas = [...c.obras].sort((a, b) => compararNaCitacao(a, b, ctx));
      conteudo = ordenadas.flatMap((o, i) => [...(i ? [t("; ")] : []), ...obraNaNota(o, ctx, numero)]);
      break;
    }
    case "narrativa": {
      // O nome fica no texto, com o texto livre antes ("cf. Silva¹"); com "só o ano", a pessoa escreveu o nome.
      const obra = ctx.obras.get(c.obra.referencia);
      if (obra && !soOAno) noTexto = comOAntes(c.obra, nomesDaChamada(c.obra.referencia, obra, "narrativa", ctx, forma));
      conteudo = obraNaNota(c.obra, ctx, numero, soOAno || !obra);
      break;
    }
    case "apud": {
      const expressao = regras.texto("citação de citação, expressão");
      const termo = regras.e("citação de citação, destaque", "itálico") ? it(expressao) : t(expressao);
      const virgula = regras.sim("citação de citação, vírgula antes") ? "," : "";
      const antes = c.obra.antes?.trim();
      conteudo = [...(antes ? [t(`${antes} `)] : []), ...originalNaNota(c, ctx, numero), t(`${virgula} `), termo, t(" "), ...obraNaNota(c.obra, ctx, numero, false)];
      break;
    }
  }
  conteudo = comAsLatinasLivres(conteudo, ctx);
  noTexto = comAsLatinasLivres(noTexto, ctx);
  if (lugar === "texto" && numero !== undefined) {
    const obra = sozinha && ctx.obras.get(sozinha.referencia);
    ctx.notas.anterior = sozinha && obra ? { numero, obra: sozinha.referencia, autor: autoresDaObra(sozinha.referencia, obra) } : { numero };
  }
  const nota: NotaMontada = {
    ...(numero !== undefined && lugar === "texto" ? { numero } : {}),
    pedacos: juntarNaNota(conteudo),
    ...(lugar !== "texto" && noTexto.length ? { entreParenteses: true as const } : {}),
    ...(latina ? { latina } : {}),
    ...(numero !== undefined && lugar === "texto" && ctx.notas.inicio ? { mostrado: numero - ctx.notas.inicio } : {}),
  };
  return { pedacos: juntar(noTexto), nota };
}

/** A nota da obra original de um apud, no autor e data (14d): a referência completa na primeira vez, e a forma das seguintes depois. */
function notaDaOriginal(c: Extract<Citacao, { tipo: "apud" }>, ctx: Contexto): NotaMontada | undefined {
  const id = c.referenciaOriginal;
  if (!id || !ctx.obras.has(id)) return undefined;
  const numero = ++ctx.notas.contagem;
  ctx.notas.anterior = { numero };
  return { numero, pedacos: juntarNaNota(obraNaNota({ referencia: id }, ctx, numero, false)), daOriginal: true };
}

/** Junta os pedaços de texto vizinhos de uma nota, como `juntar`; os lugares das referências ficam. */
function juntarNaNota(pedacos: PedacoDaNota[]): PedacoDaNota[] {
  const saida: PedacoDaNota[] = [];
  let texto: Pedaco[] = [];
  const fechar = () => {
    saida.push(...juntar(texto));
    texto = [];
  };
  for (const p of pedacos) {
    if (ehTextoDaNota(p)) texto.push(p);
    else {
      fechar();
      saida.push(p);
    }
  }
  fechar();
  return saida;
}

/**
 * A citação escrita à mão no sistema de notas (14d): o texto da pessoa é o
 * conteúdo da nota; o nome da narrativa, no texto, continua do Apud. O
 * "automático" é a nota com a forma curta no lugar da referência completa
 * (assim o motor compara sem esperar a lista), e o aviso é o de sempre.
 */
export function comAMaoNaNota(c: Citacao, montada: CitacaoMontada): CitacaoMontada {
  const aMao = citacaoAMao(c);
  const nota = montada.nota!;
  const avisos = montada.avisos.filter((a) => a.tipo !== "a-mao-mudou");
  if (!aMao || !aMao.texto.some((p) => p.texto.trim())) return { ...montada, avisos };
  const automatica = juntar(notaSemAsReferencias(nota));
  if (pedacosComoTexto(automatica) !== aMao.automatica) {
    avisos.push({
      tipo: "a-mao-mudou",
      mensagem: `esta citação está escrita à mão e não acompanha as mudanças: o programa escreveria agora “${automatica.map(textoDoPedacoNoAviso).join("")}”. Para voltar ao automático, abra a citação.`,
    });
  }
  const daPessoa = juntar(aMao.texto.map((p) => (p.italico ? it(p.texto) : t(p.texto))));
  const { latina: _latina, ...semALatina } = nota;
  return { ...montada, nota: { ...semALatina, pedacos: daPessoa }, automatica, avisos };
}

/**
 * O texto automático de uma citação, para a pessoa começar a escrevê-la à mão:
 * no sistema de notas, o conteúdo da nota (com a forma curta no lugar da
 * referência completa); fora dele, a chamada.
 */
export function textoAutomatico(m: CitacaoMontada): Pedaco[] {
  if (m.automatica) return m.automatica;
  return m.nota && !m.nota.daOriginal ? juntar(notaSemAsReferencias(m.nota)) : m.pedacos;
}

// ---------------------------------------------------------------------------
// O sistema numérico (14a)

const sup = (texto: string): Pedaco => ({ texto, sobrescrito: true });

/**
 * A chamada numérica (14a), no lugar da de autor e data, quando a citação tem
 * ao menos uma obra numerada. Devolve undefined para seguir no autor e data: a
 * fala de participante, a citação só de obras fora da lista e a obra apagada.
 *
 * As formas (o número entre parênteses; entre colchetes, o mesmo com [ ]):
 *   - uma obra: (1), (1, p. 15), (1, p. 15, grifo nosso);
 *   - várias obras, em ordem crescente: (1, 3-5); se alguma tem página ou
 *     texto livre, separadas por ponto e vírgula, sem intervalo: (1, p. 15; 3);
 *   - narrativa: Silva (1); "só o ano": (1);
 *   - apud: (Freud, 1915 apud 3, p. 12); com a original na lista, (2 apud 3, p. 12);
 *   - a obra fora da lista (5f-1a) vai no autor e data, depois dos números,
 *     dentro dos mesmos sinais: (1; Brasil, 1988).
 * No sobrescrito, sobem o número e o localizador; o que é do Apud fica na
 * linha: antes, o texto livre e a original do apud (Freud, 1915 apud³); depois,
 * entre parênteses, o grifo, a tradução, o texto livre e as obras fora da
 * lista (³ (grifo nosso)).
 */
function chamadaNumerica(c: Citacao, ctx: Contexto, forma: FormaDoAutor, numeros: Map<string, number>): Pedaco[] | undefined {
  const { regras } = ctx;
  const comNumero = (o: ObraCitada) => numeros.has(o.referencia) && ctx.obras.has(o.referencia);
  const lidas = c.tipo === "parenteses" ? c.obras : c.tipo === "narrativa" || c.tipo === "apud" ? [c.obra] : [];
  const numeradas = lidas.filter(comNumero);
  if (!numeradas.length) return undefined;
  const fora = lidas.filter((o) => !comNumero(o));
  const sobrescrito = formaDoNumero(regras) === "sobrescrito";
  const [abre, fecha] = sinaisDoNumero(formaDoNumero(regras));
  const traco = regras.texto("citação, traço entre páginas");
  const ordenadas = [...numeradas].sort((a, b) => numeros.get(a.referencia)! - numeros.get(b.referencia)!);

  // O que fica na linha antes dos números (no sobrescrito) e o que vai entre parênteses depois deles.
  const antesNaLinha: Pedaco[] = [];
  const depoisNaLinha: Pedaco[][] = [];
  const naChamada = (o: ObraCitada): string => {
    const n = String(numeros.get(o.referencia));
    if (!sobrescrito) {
      // No apud, o texto livre antes abre a chamada, antes da original: (cf. Freud, 1915 apud 3).
      const antes = c.tipo === "apud" ? undefined : o.antes?.trim();
      return `${antes ? `${antes} ` : ""}${comODepois([n, complemento(o, regras)].filter(Boolean).join(", "), o.depois)}`;
    }
    // O texto antes da primeira obra fica na linha (cf.¹); o de outra obra sobe com o número dela (¹ʼ ᵛᵉʳ ᵗᵃᵐᵇéᵐ ²), como nos parênteses.
    const antes = o.antes?.trim();
    const primeira = o === ordenadas[0];
    if (antes && primeira) antesNaLinha.push(t(`${antes} `));
    const comOAntes = (x: string) => (antes && !primeira ? `${antes} ${x}` : x);
    const extras = comODepois(complemento({ referencia: o.referencia, ...(o.grifo ? { grifo: o.grifo } : {}), ...(o.traducao ? { traducao: o.traducao } : {}) }, regras), o.depois);
    if (extras) depoisNaLinha.push([t(extras)]);
    return comOAntes(o.localizador ? `${n}, ${localizadorComoTexto(o.localizador, regras)}` : n);
  };
  const textos = ordenadas.map(naChamada);
  const soNumeros = textos.every((x, i) => x === String(numeros.get(ordenadas[i].referencia)));
  const numerosDaChamada = soNumeros ? comIntervalos(ordenadas.map((o) => numeros.get(o.referencia)!), traco) : textos.join("; ");

  // As obras fora da lista (e a apagada), no autor e data do Apud.
  const foraNaChamada = fora.length ? entreParenteses(fora, ctx).slice(1, -1) : [];
  if (sobrescrito && foraNaChamada.length) depoisNaLinha.push(foraNaChamada);

  // Na citação de citação, a original vem antes do número da lida: "Freud, 1915 apud 3" ou "2 apud 3".
  let antesDoNumero: Pedaco[] = [];
  if (c.tipo === "apud") {
    const expressao = regras.texto("citação de citação, expressão");
    const termo = regras.e("citação de citação, destaque", "itálico") ? it(expressao) : t(expressao);
    const virgula = regras.sim("citação de citação, vírgula antes") ? "," : "";
    const id = c.referenciaOriginal;
    const numeroDaOriginal = id && ctx.obras.has(id) ? numeros.get(id) : undefined;
    if (numeroDaOriginal !== undefined) antesDoNumero = sobrescrito ? [sup(String(numeroDaOriginal)), t(" "), termo] : [t(`${numeroDaOriginal} `), termo, t(" ")];
    else antesDoNumero = [...pedacosDaOriginal(c, ctx), t(`${virgula} `), termo, ...(sobrescrito ? [] : [t(" ")])];
    if (!sobrescrito && c.obra.antes?.trim()) antesDoNumero = [t(`${c.obra.antes.trim()} `), ...antesDoNumero];
  }

  // Na narrativa, os nomes antes do número ("Silva (1)"); com "só o ano", só o número.
  const nomes = c.tipo === "narrativa" && forma !== "só o ano" ? nomesDaChamada(c.obra.referencia, ctx.obras.get(c.obra.referencia)!, "narrativa", ctx, forma) : [];
  const antesDosNomes = c.tipo === "narrativa" && c.obra.antes?.trim() && forma !== "só o ano" ? [t(`${c.obra.antes.trim()} `)] : [];

  if (sobrescrito) {
    const depois = depoisNaLinha.length ? [t(" ("), ...depoisNaLinha.flatMap((p, i) => (i ? [t("; "), ...p] : p)), t(")")] : [];
    return [...antesNaLinha, ...nomes, ...antesDoNumero, sup(numerosDaChamada), ...depois];
  }
  const dentro = [...antesDoNumero, t(numerosDaChamada), ...(foraNaChamada.length ? [t("; "), ...foraNaChamada] : [])];
  if (c.tipo === "narrativa" && nomes.length) {
    // O texto livre antes vai na frente do nome, "cf. Silva (1)", e não dentro dos sinais.
    const semOAntes = antesDosNomes.length ? comODepois([String(numeros.get(c.obra.referencia)), complemento(c.obra, regras)].filter(Boolean).join(", "), c.obra.depois) : numerosDaChamada;
    return [...antesDosNomes, ...nomes, t(` ${abre}${semOAntes}${fecha}`)];
  }
  return [t(abre), ...dentro, t(fecha)];
}

/**
 * A obra original de uma citação de citação (5d): a obra cadastrada, como a
 * chamada a escreve no modelo ("Freud, 1915"), ou o texto que a pessoa
 * escreveu (também quando a obra cadastrada foi apagada).
 */
function pedacosDaOriginal(c: Extract<Citacao, { tipo: "apud" }>, ctx: Contexto, forma: FormaDaChamada = "parenteses"): Pedaco[] {
  const id = c.referenciaOriginal;
  const obra = id ? ctx.obras.get(id) : undefined;
  if (!id || !obra) return [t(c.original.trim())];
  return nomesEAno(nomesDaChamada(id, obra, forma, ctx), anoEComplemento({ referencia: id }, obra, ctx.regras), ctx.regras);
}

/** Os avisos da obra original cadastrada de um apud: apagada (fica o texto escrito), sem data, sem título. */
function avisosDaOriginal(id: string, ctx: Contexto): Aviso[] {
  if (!ctx.obras.has(id)) {
    return [{ tipo: "referencia-apagada", referencia: id, mensagem: "a obra original desta citação de citação não existe mais: ficou o texto escrito. Escolha a obra de novo, se quiser." }];
  }
  return avisosDaObra({ referencia: id }, false, ctx);
}

/**
 * A citação escrita à mão (5d, decisão 6): o texto da pessoa no lugar do
 * montado, como "só esta". O montado fica em `automatica`, e, quando ele não é
 * mais o que era quando a pessoa escreveu (a obra mudou, outra citação entrou
 * antes), o motor avisa: o texto à mão não acompanha. Um texto à mão vazio não
 * vale (fica o automático). O estilo importado chama de novo, com o
 * automático do processador (citacoes/do-estilo.ts).
 */
export function comAMao(c: Citacao, montada: CitacaoMontada): CitacaoMontada {
  const aMao = citacaoAMao(c);
  const { automatica: _antes, ...semAMao } = montada;
  const avisos = semAMao.avisos.filter((a) => a.tipo !== "a-mao-mudou");
  if (!aMao || !aMao.texto.some((p) => p.texto.trim())) return { ...semAMao, avisos };
  if (pedacosComoTexto(semAMao.pedacos) !== aMao.automatica) {
    avisos.push({
      tipo: "a-mao-mudou",
      mensagem: `esta citação está escrita à mão e não acompanha as mudanças: o programa escreveria agora “${semAMao.pedacos.map(textoDoPedacoNoAviso).join("")}”. Para voltar ao automático, abra a citação.`,
    });
  }
  return { ...semAMao, pedacos: juntar(aMao.texto.map((p) => (p.italico ? it(p.texto) : t(p.texto)))), automatica: semAMao.pedacos, avisos };
}

/** A sigla que a narrativa apresenta com o ano na primeira citação: Instituto … (IBGE, 2020). */
function siglaNaPrimeira(obra: Obra): string {
  const comSigla = nomesDe(obra.modelo).find((a) => a.sigla);
  return comSigla?.sigla ?? "";
}

/** As citações que levam grifo (destaque seu), para o conversor pôr a expressão no lugar certo. */
export function temGrifo(c: Citacao): boolean {
  return obrasDaCitacao(c).some((o) => o.grifo);
}
