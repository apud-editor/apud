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

import type { PerfilResolvido } from "../perfis";
import { normalizar, quemPede, semAcentos } from "../perfis/texto";
import { autoresComAInstituicao, nivelDaEntidade, siglaDaInstituicao } from "./instituicao";
import { LeitorDeCitacoes, MESMO_SOBRENOME, nivelNaChamada } from "../modelos/citacoes";
import { NOME_DO_TIPO } from "../perfis/tipos-de-referencia";
import {
  citacaoAMao,
  ehCitacao,
  ehInstituicao,
  obraOriginalDaCitacao,
  obrasDaCitacao,
  textosDosBlocos,
  type Bloco,
  type Citacao,
  type Documento,
  type Localizador,
  type ObraCitada,
  type Referencia,
  type ReferenciaDaObra,
  type Instituicao,
} from "../documento/modelo";
import { autoresDaChamadaDoItem, type ItemCsl } from "./csl-json";
import { ehNomeCompleto } from "./nome-completo";
import { citaPeloNome, ehPeloNome, nomeNaForma, semDataNoNome } from "./pelo-nome";
import { anoDoItem, formaDosDados, PARTICULAS, prepararReferencias } from "./preparar";

/**
 * Um pedaço do texto de uma citação. O motor do Apud só usa o itálico; uma
 * citação de um estilo importado (4a-3b) pode vir também em negrito,
 * sobrescrita (a numérica "texto¹"), subscrita ou em versalete.
 */
export interface Pedaco {
  texto: string;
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
}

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
 *     "(2025)", como o "Suprimir autor" do Zotero ("suppress-author" do CSL);
 *   - "nome da obra", "nome curto da obra" e "nome popular da obra" (5g-3): a
 *     lei, a jurisprudência e a norma técnica pelo nome, seguido da chamada
 *     que a norma pede: "Lei nº 13.840 (Brasil, 2019)" na ABNT, "Lei nº 13.840
 *     (2019)" na APA (citacoes/pelo-nome.ts). Numa obra de outro tipo, como o
 *     sobrenome.
 */
export type FormaDoAutor = "sobrenome" | "nome completo" | "nome do cadastro" | "só o ano" | "nome da obra" | "nome curto da obra" | "nome popular da obra";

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
  montar(c: Citacao, forma?: FormaDoAutor): CitacaoMontada;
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
}

// ---------------------------------------------------------------------------
// Leitura do texto

/** Os blocos "Referência da obra" do texto (5f-3), na ordem em que aparecem. */
export const blocosDaObra = (blocos: Bloco[]): ReferenciaDaObra[] => blocos.filter((b): b is ReferenciaDaObra => b.tipo === "referenciaDaObra");

/**
 * As obras da lista na ordem em que aparecem no texto: as citadas e, desde a
 * 5f-3, as dos blocos "Referência da obra" que as põem também na lista (no
 * lugar do bloco). `naLista` diz quais dessas obras contam (a marca "fora
 * da lista" do trabalho vale sobre o bloco).
 */
export function obrasNaOrdemDoTexto(blocos: Bloco[], naLista: (obra: string) => boolean): Array<{ obra: string; original?: true; doBloco?: true }> {
  const saida: Array<{ obra: string; original?: true; doBloco?: true }> = [];
  for (const b of blocos) {
    if (b.tipo === "referenciaDaObra") {
      if (b.naLista && naLista(b.obra)) saida.push({ obra: b.obra, doBloco: true });
      continue;
    }
    for (const c of citacoesDoTexto([b])) {
      const original = obraOriginalDaCitacao(c);
      if (original) saida.push({ obra: original, original: true });
      for (const o of obrasDaCitacao(c)) saida.push({ obra: o.referencia });
    }
  }
  return saida;
}

/** Todas as citações do texto, na ordem em que aparecem. */
export function citacoesDoTexto(blocos: Bloco[]): Citacao[] {
  // textosDosBlocos segue a ordem de leitura, também dentro de figuras e tabelas.
  return textosDosBlocos(blocos).flatMap((trechos) => trechos.flatMap((t) => (ehCitacao(t) ? [t.citacao] : [])));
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

/** Prepara o motor de citações de um trabalho. */
export function criarMotor(doc: Documento, perfil: PerfilResolvido): Motor {
  const regras = new LeitorDeCitacoes(perfil);
  const porId = new Map(doc.referencias.map((r) => [r.id, r]));

  // Só as obras citadas entram na lista, nos desempates e nas letras (2020a).
  // A obra original cadastrada de um apud (5d) entra também, antes da lida, quando
  // o modelo a põe na lista; senão, ela só aparece no texto (soNoTexto).
  const originalNaLista = regras.e("citação de citação, nas referências", "também a obra original");
  // As obras dos blocos "Referência da obra" (5f-3): por padrão, a obra fica só no bloco, fora da
  // lista, mesmo citada no texto (escolha do Francisco, 05/12/2026); um bloco com "também na lista"
  // a põe na lista, no lugar do bloco. A marca "fora da lista" do trabalho vale sobre o bloco.
  const dosBlocos = blocosDaObra(doc.blocos).filter((b) => porId.has(b.obra));
  const blocoNaLista = new Set(dosBlocos.filter((b) => b.naLista).map((b) => b.obra));
  const soNoBloco = dosBlocos.filter((b) => !blocoNaLista.has(b.obra)).map((b) => b.obra);
  // As obras marcadas "fora da lista" (5f-1a) também só aparecem no texto.
  const fora = new Set([...(doc.foraDaLista ?? []), ...soNoBloco]);
  const citadas: string[] = [];
  const doTexto: string[] = [];
  for (const o of obrasNaOrdemDoTexto(doc.blocos, (id) => blocoNaLista.has(id))) {
    if (!porId.has(o.obra)) continue;
    if (o.original) (originalNaLista && !fora.has(o.obra) ? citadas : doTexto).push(o.obra);
    else (fora.has(o.obra) ? doTexto : citadas).push(o.obra);
  }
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
  // A instituição em partes (5c, decisão 23): com ou sem a jurisdição, e a sigla, como o modelo pede.
  // ABNT: a instituição com subordinação entra na chamada só pela entidade principal (Brasil, 2014).
  // APA (5g-2): pelo órgão mais específico (Secretaria de Atenção à Saúde, 2014).
  const nivel = nivelNaChamada(regras);
  const comJurisdicao = regras.e("referências, jurisdição do órgão", "antes do órgão");
  const sigla = regras.texto("citação, sigla da instituição");
  const naChamada = (r: Referencia): Referencia =>
    r.autores.some(ehInstituicao)
      ? {
          ...r,
          autores: r.autores.map((a) => {
            if (!ehInstituicao(a)) return a;
            const [escrita] = autoresComAInstituicao([a], comJurisdicao, sigla === "só a sigla") as Instituicao[];
            const nome = nivelDaEntidade(escrita.instituicao, nivel);
            const s = siglaDaInstituicao(a);
            return { instituicao: nome, ...(sigla === "apresentar na primeira citação" && s ? { sigla: s } : {}) };
          }),
        }
      : r;
  // A obra sem autor que o estilo põe no lugar do autor por outro nome (5f-1b: o verbete na APA) entra assim também na citação.
  const comOsAutoresDaChamada = (r: Referencia, item: ItemCsl | undefined): Referencia => {
    const outros = r.autores.length ? undefined : autoresDaChamadaDoItem(item);
    return outros?.length ? { ...r, autores: outros } : r;
  };
  const obras = new Map<string, Obra>([...naLista, ...soNoTexto].map((id) => [id, { modelo: naChamada(comOsAutoresDaChamada(porId.get(id)!, preparadas[id])), item: preparadas[id] }]));
  const jaCitadas = new Set<string>();

  const ctx: Contexto = { regras, obras, jaCitadas, naLista: new Set(naLista) };
  return {
    perfil,
    origem: origemDasCitacoes(perfil),
    itens: naLista.map((id) => preparadas[id]),
    citadas: naLista,
    consultadas: aParte.map((id) => preparadas[id]),
    item: (id) => (naLista.includes(id) || aParte.includes(id) ? preparadas[id] : undefined),
    obrasDosBlocos: unicas(dosBlocos.map((b) => b.obra)).map((id) => preparadas[id]),
    montar(c, forma) {
      const montada = montarCitacao(c, ctx, forma ?? formaDaCitacao(c));
      const original = obraOriginalDaCitacao(c);
      if (original) jaCitadas.add(original);
      for (const o of obrasDaCitacao(c)) jaCitadas.add(o.referencia);
      return montada;
    },
    nomesNaNarrativa(referencia, forma) {
      const obra = obras.get(referencia);
      if (!obra) return [t(APAGADA)];
      // Pelo nome (5g-3): o nome da obra, sem a chamada.
      const nome = ehPeloNome(forma) ? nomeNaForma(obra.modelo, forma) : null;
      return nome ? [t(nome)] : juntar(nomesDaChamada(referencia, obra, "narrativa", ctx, forma));
    },
    original: (c) => juntar(pedacosDaOriginal(c, ctx)),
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
}

// ---------------------------------------------------------------------------
// Pedaços

const t = (texto: string): Pedaco => ({ texto });
const it = (texto: string): Pedaco => ({ texto, italico: true });

const mesmasMarcas = (a: Pedaco, b: Pedaco) =>
  !!a.italico === !!b.italico && !!a.negrito === !!b.negrito && !!a.sobrescrito === !!b.sobrescrito && !!a.subscrito === !!b.subscrito && !!a.versalete === !!b.versalete;

/** Junta pedaços vizinhos com o mesmo destaque. */
export function juntar(pedacos: Pedaco[]): Pedaco[] {
  const saida: Pedaco[] = [];
  for (const p of pedacos) {
    if (!p.texto) continue;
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

const anoSemLetra = (o: Obra) => anoDoItem(o.item).replace(/[a-z]$/, "");

/** Identifica as pessoas autoras, para saber se duas obras são do mesmo autor. */
function chaveDosAutores(ref: Referencia): string {
  return JSON.stringify(nomesDe(ref).map((n) => `${n.sobrenome}|${n.prenomes}`.toLowerCase()));
}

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
      (emQualquerAno || (anoSemLetra(outra) === anoSemLetra(obra) && naChamada(outra) === naChamada(obra)));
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
 */
function nomesAntesDoEtAl(obra: Obra, ctx: Contexto, limite: number): number {
  if (!ctx.regras.e("citação, obras iguais com et al.", "nomes até diferenciar")) return 1;
  const meus = nomesDe(obra.modelo).map((n) => n.sobrenome.toLowerCase());
  const parecidas = [...ctx.obras.values()]
    .filter((o) => o !== obra && anoSemLetra(o) === anoSemLetra(obra))
    .map((o) => nomesDe(o.modelo).map((n) => n.sobrenome.toLowerCase()))
    .filter((deles) => deles.length >= limite && deles[0] === meus[0] && deles.join() !== meus.join());
  let k = 1;
  while (k < meus.length && parecidas.some((deles) => deles.slice(0, k).join() === meus.slice(0, k).join())) k++;
  return k;
}

/** APA, quando a revista pede: na primeira citação de uma obra com 3 a 5 autores, entram todos os nomes. */
function todosNaPrimeira(id: string, obra: Obra, ctx: Contexto): boolean {
  if (!ctx.regras.e("citação, primeira vez com três a cinco autores", "todos os autores")) return false;
  if (ctx.jaCitadas.has(id)) return false;
  const n = obra.modelo.autores.length;
  return n >= 3 && n <= 5;
}

/** "Lei nº 10.216, de 6 de abril de 2001" vira "Lei nº 10.216" (desde a 5g-3, em citacoes/pelo-nome.ts). */
export { semDataNoNome };

/** APA: a lei entra pelo título, mesmo com autor (Brasil). */
const leiPeloTitulo = (regras: Regras) => regras.e("citação, lei", "pelo título, sem destaque");

/**
 * A obra que a regra "citação, lei" faz entrar pelo título: a lei e, desde a 5f-1b, a jurisprudência,
 * que a APA também cita pelo nome do caso (APA 7, 11.4): (Recurso Extraordinário 313060/SP, 2005).
 * Na ABNT, as duas entram pela jurisdição: (Brasil, 2006).
 */
const entraPeloTitulo = (tipo: string, regras: Regras) => (tipo === "lei" || tipo === "jurisprudencia") && leiPeloTitulo(regras);

/**
 * "maiúsculas" na regra `citação, autor na chamada` (a NBR 10520:2002, que a
 * ABNT seguiu até 2022): a entrada entre parênteses em maiúsculas, (SILVA,
 * 2019), e a da frase em maiúsculas e minúsculas, Silva (2019). Desde a 5c-2;
 * antes, o motor punha também a da frase em maiúsculas, o que nenhuma norma
 * pede (e nenhum modelo do Apud usava).
 */
const emMaiusculas = (regras: Regras, forma: "parenteses" | "narrativa") => forma === "parenteses" && regras.e("citação, autor na chamada", "maiúsculas");

/** A primeira palavra em maiúsculas: a entrada de uma obra sem autor, (GUIA [...], 2025), como na lista. */
const primeiraPalavraEmMaiusculas = (s: string) => s.replace(/^([^\p{L}\p{N}]*)(\S+)/u, (_, antes: string, palavra: string) => antes + palavra.toLocaleUpperCase("pt-BR"));

/** Obra sem autor (ou lei, na APA): o título, na forma da norma. */
function tituloNaChamada(obra: Obra, ctx: Contexto, forma: "parenteses" | "narrativa" = "parenteses"): Pedaco[] {
  const { regras } = ctx;
  const { modelo } = obra;
  const tipo = normalizar(NOME_DO_TIPO[modelo.tipo]);
  const entrada = (s: string) => (emMaiusculas(regras, forma) ? primeiraPalavraEmMaiusculas(s) : s);
  // ABNT: primeira palavra do título e [...], já preparado em preparar.ts.
  const curto = obra.item["title-short"];
  if (typeof curto === "string") return [t(entrada(curto))];
  const titulo = entrada(modelo.titulo.trim());
  if (entraPeloTitulo(modelo.tipo, regras)) return [t(modelo.tipo === "lei" ? semDataNoNome(titulo) : titulo)];
  if (regras.itens("citação, obra sem autor, título em itálico").includes(tipo)) return [it(titulo)];
  if (regras.itens("citação, obra sem autor, título entre aspas").includes(tipo)) return [t(`“${titulo}”`)];
  return [t(titulo)];
}

/**
 * Os nomes de uma obra na chamada.
 * Entre parênteses: (Lima; Costa; Reis) na ABNT, (Lima & Costa) na APA.
 * Narrativa: Lima, Costa e Reis.
 */
function nomesDaChamada(id: string, obra: Obra, forma: "parenteses" | "narrativa", ctx: Contexto, autor: FormaDoAutor = "sobrenome"): Pedaco[] {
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
    a.sigla ? { ...a, sobrenome: !primeira ? a.sigla : forma === "parenteses" ? `${a.sobrenome} [${a.sigla}]` : a.sobrenome } : a,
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

  if (forma === "parenteses") {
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
 * 8.15): "1915/2010".
 */
function anoDaChamada(obra: Obra, regras: Regras): string {
  const ano = anoDoItem(obra.item);
  const original = obra.modelo.original?.data?.ano;
  if (ano && original !== undefined && regras.e("citação, data da obra original", "antes do ano, com barra")) return `${original}/${ano}`;
  return ano || regras.texto("citação, sem data, marcador");
}

/** O ano na chamada: o MLA não o mostra ("(Silva 23)"). */
const mostraOAno = (regras: Regras) => regras.e("citação, ano", "mostrar");

/** Entre o autor e o ano (ou a página, sem o ano): a vírgula, ou o espaço do MLA e do Chicago. */
const depoisDoAutor = (regras: Regras) => (regras.e("citação, depois do autor", "espaço") ? " " : ", ");

/** "p. 15", "pp. 4–5" (APA), "local. 7". */
function localizadorComoTexto(l: Localizador, regras: Regras): string {
  if (l.tipo === "outro") return `${l.rotulo.trim()} ${l.valor.trim()}`.trim();
  const valor = l.valor.trim();
  const intervalo = /^\s*[\w.]+\s*[-–—]\s*[\w.]+\s*$/u.test(valor);
  const rotulo = regras.textoOuVazio(intervalo ? "citação, rótulo de várias páginas" : "citação, rótulo da página");
  const pagina = intervalo ? valor.replace(/\s*[-–—]\s*/u, regras.texto("citação, traço entre páginas")) : valor;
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

/**
 * O texto livre depois da obra (5d), no fim do que vem depois do ano: "2019, p.
 * 15, grifos no original". Começando por pontuação ("; ver também"), ele entra
 * colado; sem nada antes, sai sem a pontuação do começo.
 */
export function comODepois(base: string, depois: string | undefined): string {
  const livre = depois?.trim();
  if (!livre) return base;
  if (!base) return livre.replace(/^[,;:]\s*/u, "");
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

/** Texto para ordenar as obras: sobrenomes (ou título) e ano, sem acentos. */
function ordem(o: ObraCitada, ctx: Contexto): string {
  const obra = ctx.obras.get(o.referencia);
  if (!obra) return "￿";
  // Lei na APA: entra pelo título, então é o título que conta na ordem.
  const peloTitulo = entraPeloTitulo(obra.modelo.tipo, ctx.regras);
  const nomes = (peloTitulo ? "" : nomesDe(obra.modelo).map((n) => n.sobrenome).join(" ")) || obra.modelo.titulo;
  return `${semAcentos(nomes.toLowerCase())} ${anoDaChamada(obra, ctx.regras)}`;
}

/**
 * Entre parênteses, com uma ou várias obras. Várias obras: em ordem
 * alfabética, separadas por ponto e vírgula; anos do mesmo autor separados por
 * vírgula: (Lima; Costa; Reis, 2018; Rudio, 2002, 2003).
 */
function entreParenteses(obras: ObraCitada[], ctx: Contexto): Pedaco[] {
  const ordenadas = [...obras].sort((a, b) => ordem(a, ctx).localeCompare(ordem(b, ctx), "pt-BR"));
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
      chaveDosAutores(daAnterior.modelo) === chaveDosAutores(obra.modelo) &&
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

function montarCitacao(c: Citacao, ctx: Contexto, forma: FormaDoAutor): CitacaoMontada {
  const { regras } = ctx;
  const avisos = obrasDaCitacao(c).flatMap((o) => avisosDaObra(o, c.tipo === "sem-referencia" ? false : c.direta, ctx));
  // A obra original cadastrada de um apud (5d): os avisos dela (sem data, apagada) e, se vai para a lista, ela.
  const original = obraOriginalDaCitacao(c);
  if (original) avisos.unshift(...avisosDaOriginal(original, ctx));
  const obras = [...(original && ctx.naLista.has(original) ? [original] : []), ...obrasDaCitacao(c).map((o) => o.referencia)].filter((id) => ctx.naLista.has(id));
  let pedacos: Pedaco[];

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
      // A lei, a jurisprudência e a norma técnica pelo nome (5g-3): o nome e a chamada que a norma pede.
      const nome = obra && ehPeloNome(forma) && citaPeloNome(obra.modelo) ? nomeNaForma(obra.modelo, forma) : null;
      if (obra && nome) {
        pedacos = comOAntes(c.obra, [t(`${nome} `), ...chamadaDepoisDoNome(c.obra, obra, ctx)]);
        break;
      }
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

/**
 * A chamada depois do nome da obra (5g-3): a que a norma pede, entre parênteses.
 * Quando a chamada já é o nome (a lei e a jurisprudência na APA, que entram
 * pelo título) ou a obra não tem autor, só o ano e o que vem depois dele: "Lei
 * nº 13.840 (2019, art. 5)". Senão, a chamada inteira, com o autor como a
 * norma o escreve (as maiúsculas, a sigla na primeira citação): "Lei nº 13.840
 * (Brasil, 2019, art. 5)", "ABNT NBR 6023 (Associação Brasileira de Normas
 * Técnicas [ABNT], 2018)". O texto livre antes vai na frente do nome.
 */
function chamadaDepoisDoNome(o: ObraCitada, obra: Obra, ctx: Contexto): Pedaco[] {
  const anos = anoEComplemento(o, obra, ctx.regras);
  if (!obra.modelo.autores.length || entraPeloTitulo(obra.modelo.tipo, ctx.regras)) return anos ? [t(`(${anos})`)] : [];
  return [t("("), ...nomesEAno(nomesDaChamada(o.referencia, obra, "parenteses", ctx), anos, ctx.regras), t(")")];
}

/**
 * A obra original de uma citação de citação (5d): a obra cadastrada, como a
 * chamada a escreve no modelo ("Freud, 1915"), ou o texto que a pessoa
 * escreveu (também quando a obra cadastrada foi apagada).
 */
function pedacosDaOriginal(c: Extract<Citacao, { tipo: "apud" }>, ctx: Contexto): Pedaco[] {
  const id = c.referenciaOriginal;
  const obra = id ? ctx.obras.get(id) : undefined;
  if (!id || !obra) return [t(c.original.trim())];
  return nomesEAno(nomesDaChamada(id, obra, "parenteses", ctx), anoEComplemento({ referencia: id }, obra, ctx.regras), ctx.regras);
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
      mensagem: `esta citação está escrita à mão e não acompanha as mudanças: o Apud escreveria agora “${pedacosComoTexto(semAMao.pedacos, false)}”. Para voltar ao automático, abra a citação.`,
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
