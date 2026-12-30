// O rótulo de cada enunciado (R27c): "Teorema 2.1 (Banach)." Uma conta só, para a tela, o PDF, o Word, o Markdown, a lista do "#"
// e a referência cruzada.
//
//   - A contagem é só dos enunciados, na ordem do texto: uma para todos ou uma por tipo. O "outro nome" conta pelo nome dele.
//   - "Por capítulo" conta como as equações: 2.1, e A.1 no apêndice.
//   - Um tipo sem número (no início, a Observação e a Demonstração) não conta. O que a pessoa escolheu em "Com número" vale mais.
//   - O enunciado sem nada escrito não sai e não conta, tenha nome ou não.
//
// Nem a ABNT nem a APA tratam disso: os valores iniciais vêm do costume do LaTeX (o pacote amsthm).

import { ehCitacao, type Bloco, type Enunciado, type EspecieDeEnunciado, type Trecho } from "../documento/modelo";
import { enunciadosDoTexto, enunciadoVazio, NOMES_DOS_ENUNCIADOS, semEspacosNasPontas, type EnunciadoNoTexto } from "../documento/enunciados";
import { finalQueFalta } from "../percurso/titulos";
import { normalizar } from "../perfis/texto";
import { NOME_DO_OUTRO_ENUNCIADO, SINAIS_DO_FIM_DA_DEMONSTRACAO } from "./elementos";
import { valorEfetivo } from "./herdar";
import { contagemPorCapitulo } from "./ilustracoes";
import type { ModeloResolvido } from "./tipos";

export const ELEMENTO_DOS_ENUNCIADOS = "enunciados";

/** As escolhas do modelo para os enunciados. */
export interface FormaDosEnunciados {
  /** Cada tipo com a sua contagem, em vez de uma só para todos. */
  cadaTipo: boolean;
  porCapitulo: boolean;
  semNumero: ReadonlySet<EspecieDeEnunciado>;
  /** O texto do teorema (e do lema, do corolário, da proposição e do "outro nome") em itálico. */
  italico: boolean;
  /** O que fecha o rótulo, encostado nele: ".", " —" ou nada. */
  depois: string;
  /** O sinal no fim da demonstração; "" quando não há. */
  fim: string;
}

const DEPOIS_DO_NUMERO: Readonly<Record<string, string>> = { ponto: ".", travessão: " —", nada: "" };

const ESPECIE_PELO_NOME = new Map<string, EspecieDeEnunciado>([
  ...(Object.entries(NOMES_DOS_ENUNCIADOS) as [EspecieDeEnunciado, string][]).map(([especie, nome]) => [normalizar(nome), especie] as const),
  [normalizar(NOME_DO_OUTRO_ENUNCIADO), "outro"],
]);

export function formaDosEnunciados(modelo: ModeloResolvido): FormaDosEnunciados {
  const v = (nome: string) => valorEfetivo(modelo, ELEMENTO_DOS_ENUNCIADOS, nome);
  const semNumero = v("tipos sem número")?.valor;
  const fim = v("fim da demonstração")?.texto ?? "□";
  return {
    cadaTipo: v("contagem")?.texto === "cada tipo com a sua",
    porCapitulo: v("numeração")?.texto === "por capítulo",
    semNumero: new Set((semNumero?.tipo === "lista" ? semNumero.itens : []).flatMap((n) => ESPECIE_PELO_NOME.get(normalizar(n)) ?? [])),
    italico: v("texto do teorema")?.texto !== "normal",
    depois: DEPOIS_DO_NUMERO[v("depois do número")?.texto ?? "ponto"] ?? ".",
    fim: (SINAIS_DO_FIM_DA_DEMONSTRACAO as readonly string[]).includes(fim) ? fim : "",
  };
}

/** A palavra de cada tipo no idioma do trabalho. O português é o da tela. */
const PALAVRAS: Readonly<Record<string, Readonly<Record<Exclude<EspecieDeEnunciado, "outro">, string>>>> = {
  en: { teorema: "Theorem", lema: "Lemma", corolario: "Corollary", proposicao: "Proposition", definicao: "Definition", exemplo: "Example", observacao: "Remark", demonstracao: "Proof" },
  es: { teorema: "Teorema", lema: "Lema", corolario: "Corolario", proposicao: "Proposición", definicao: "Definición", exemplo: "Ejemplo", observacao: "Observación", demonstracao: "Demostración" },
  fr: { teorema: "Théorème", lema: "Lemme", corolario: "Corollaire", proposicao: "Proposition", definicao: "Définition", exemplo: "Exemple", observacao: "Remarque", demonstracao: "Démonstration" },
  it: { teorema: "Teorema", lema: "Lemma", corolario: "Corollario", proposicao: "Proposizione", definicao: "Definizione", exemplo: "Esempio", observacao: "Osservazione", demonstracao: "Dimostrazione" },
  de: { teorema: "Satz", lema: "Lemma", corolario: "Korollar", proposicao: "Proposition", definicao: "Definition", exemplo: "Beispiel", observacao: "Bemerkung", demonstracao: "Beweis" },
};

/** As palavras que levam maiúscula também no meio da frase: as do inglês e as do alemão. */
export const COM_MAIUSCULA_NA_FRASE: ReadonlySet<string> = new Set([...Object.values(PALAVRAS.en), ...Object.values(PALAVRAS.de)]);

/** O código do idioma do trabalho, como o modelo o leva. */
export const idiomaDoModelo = (modelo: ModeloResolvido): string => modelo.traducao?.idioma.codigo ?? "pt-BR";

/** A palavra do rótulo, com a maiúscula: "Teorema", "Satz". O "outro nome" é o que a pessoa escreveu, em qualquer idioma. */
export function palavraDoEnunciado(b: Pick<Enunciado, "especie" | "outro">, idioma: string): string {
  if (b.especie === "outro") return b.outro ?? NOME_DO_OUTRO_ENUNCIADO;
  return (PALAVRAS[idioma] ?? NOMES_DOS_ENUNCIADOS)[b.especie];
}

/** O tipo que uma palavra diz, em qualquer idioma do programa ("Satz" é teorema); undefined quando ela não é de nenhum. */
export function especieDaPalavra(palavra: string): Exclude<EspecieDeEnunciado, "outro"> | undefined {
  const alvo = normalizar(palavra);
  for (const nomes of [NOMES_DOS_ENUNCIADOS, ...Object.values(PALAVRAS)]) for (const [especie, nome] of Object.entries(nomes)) if (normalizar(nome) === alvo) return especie as Exclude<EspecieDeEnunciado, "outro">;
  return undefined;
}

/** O enunciado leva número: o que a pessoa escolheu nele ou, sem isso, o que o modelo diz do tipo. */
export const enunciadoComNumero = (b: Pick<Enunciado, "especie" | "comNumero">, forma: Pick<FormaDosEnunciados, "semNumero">): boolean => b.comNumero ?? !forma.semNumero.has(b.especie);

/** Os tipos que não levam número no costume, e no início de todo modelo. */
export const SEM_NUMERO_NO_INICIO: ReadonlySet<EspecieDeEnunciado> = new Set<EspecieDeEnunciado>(["observacao", "demonstracao"]);

const EM_ITALICO: ReadonlySet<EspecieDeEnunciado> = new Set<EspecieDeEnunciado>(["teorema", "lema", "corolario", "proposicao", "outro"]);
const ROTULO_EM_ITALICO: ReadonlySet<EspecieDeEnunciado> = new Set<EspecieDeEnunciado>(["observacao", "demonstracao"]);

/** Tudo o que se escreve de um enunciado além do texto que a pessoa escreveu nele. */
export interface NumeroDoEnunciado extends EnunciadoNoTexto {
  /** "Teorema", "Satz", "Conjectura". */
  palavra: string;
  /** "2.1"; ausente quando ele não leva número. */
  numero?: string;
  /** O nome do campo da contagem dele, igual nos que contam juntos. */
  chave: string;
  /** A palavra do rótulo em itálico (Observação, Demonstração), e não em negrito. */
  rotuloEmItalico: boolean;
  /** O nome, sem espaços nas pontas; vazio quando não há. */
  nome: Trecho[];
  /** O nome sai entre parênteses que o programa põe; o da demonstração, não. */
  nomeEntreParenteses: boolean;
  /** O que fecha o rótulo: ".", " —" ou nada. */
  depois: string;
  /** O texto sai em itálico. */
  textoEmItalico: boolean;
  /** O sinal no fim da última linha; "" quando não há. */
  fim: string;
}

/** Cada enunciado que sai no trabalho, na ordem do texto. O vazio não vem. */
export function numerarEnunciados(blocos: readonly Bloco[], modelo: ModeloResolvido): NumeroDoEnunciado[] {
  // Num trabalho sem enunciado, nem se lê o modelo.
  if (!blocos.some((b) => b.tipo === "enunciado")) return [];
  const forma = formaDosEnunciados(modelo);
  const idioma = idiomaDoModelo(modelo);
  const contagem = contagemPorCapitulo(modelo, forma.porCapitulo);
  const doIndice = new Map(enunciadosDoTexto(blocos).map((e) => [e.indice, e]));
  const saida: NumeroDoEnunciado[] = [];
  blocos.forEach((b, i) => {
    contagem.passar(b);
    const e = doIndice.get(i);
    if (!e || enunciadoVazio(e)) return;
    const { especie } = e.rotulo;
    const palavra = palavraDoEnunciado(e.rotulo, idioma);
    const chave = !forma.cadaTipo ? "todos" : especie === "outro" ? `outro ${normalizar(palavra)}` : especie;
    saida.push({
      ...e,
      palavra,
      chave,
      ...(enunciadoComNumero(e.rotulo, forma) ? { numero: contagem.proximo(`enunciado ${chave}`).escrito } : {}),
      rotuloEmItalico: ROTULO_EM_ITALICO.has(especie),
      nome: semEspacosNasPontas(e.rotulo.trechos),
      nomeEntreParenteses: especie !== "demonstracao",
      depois: forma.depois,
      textoEmItalico: forma.italico && EM_ITALICO.has(especie),
      fim: especie === "demonstracao" ? forma.fim : "",
    });
  });
  return saida;
}

/**
 * Se o programa põe os parênteses em volta do nome. Um nome que é só uma citação já com os dela ("(Banach, 1922)"), ou só a chamada
 * dela (o número sobrescrito, a nota), não ganha outros. `escrito` é o nome como ele sai; a chamada sozinha é "".
 */
export function nomePedeParenteses(e: Pick<NumeroDoEnunciado, "nome" | "nomeEntreParenteses">, escrito: string): boolean {
  if (!e.nomeEntreParenteses || !e.nome.length) return false;
  if (e.nome.length > 1 || !ehCitacao(e.nome[0])) return true;
  const texto = escrito.trim();
  return texto !== "" && !(texto.startsWith("(") && texto.endsWith(")"));
}

/** O que fecha o rótulo. O ponto não se repete quando o nome, sem parênteses, já acaba num ("Demonstração do caso 2."). */
export const fechoDoRotulo = (e: Pick<NumeroDoEnunciado, "nome" | "nomeEntreParenteses" | "depois">): string =>
  e.depois === "." && e.nome.length && !e.nomeEntreParenteses ? finalQueFalta(e.nome, ".") : e.depois;
