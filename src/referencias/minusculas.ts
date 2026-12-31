// "Sentence case" no formulário (5e-4; decisões 13 e 37): o título que veio com
// Todas As Palavras Em Maiúsculas, ou TODO EM MAIÚSCULAS (do Crossref, de um
// site, copiado de outra lista), passa para a forma que a ABNT e a APA pedem:
// maiúscula só na primeira letra e nos nomes próprios. O Apud não sabe quais
// palavras são nomes próprios; por isso não muda sozinho: a pessoa aperta o
// botão e confere os nomes (decisão 13).
//
// O que fica como está:
//   - as siglas (SUS, TDAH, HIV), quando o título não está todo em maiúsculas;
//   - as palavras com maiúscula no meio (McDonald, iPhone, eSocial).
// Num título todo em maiúsculas não dá para separar as siglas: tudo vira
// minúscula, e a pessoa põe de volta o que for sigla.

import { ehTexto, type TrechoDoTitulo } from "../documento/modelo";

/** Uma "palavra": letras (com acento), números e apóstrofo. O hífen separa ("Saúde-Mental" são duas). */
const PALAVRA = /[\p{L}\p{N}][\p{L}\p{N}'’]*/gu;

const letras = (t: string) => t.replace(/[^\p{L}]/gu, "");
const temMinuscula = (t: string) => /\p{Ll}/u.test(t);
const temMaiuscula = (t: string) => /\p{Lu}/u.test(t);

/** Todo em maiúsculas: pelo menos 4 letras e nenhuma minúscula ("O EU E O ISSO"). */
export function todoEmMaiusculas(texto: string): boolean {
  const l = letras(texto);
  return l.length >= 4 && !temMinuscula(l);
}

/**
 * O título parece ter maiúsculas a mais: todo em maiúsculas, ou com a maioria das palavras de 4
 * letras ou mais (depois da primeira) começando por maiúscula, pelo menos duas ("Psicologia Da
 * Saúde Mental"). Um título com um nome próprio só ("Freud e a clínica") não conta.
 */
export function pedeMinusculas(texto: string): boolean {
  if (todoEmMaiusculas(texto)) return true;
  const longas = (texto.match(PALAVRA) ?? []).slice(1).filter((p) => letras(p).length >= 4 && temMinuscula(p));
  const comMaiuscula = longas.filter((p) => /^\p{Lu}/u.test(p));
  return comMaiuscula.length >= 2 && comMaiuscula.length / longas.length >= 0.6;
}

/** A palavra fica como está: sigla (num título que não é todo em maiúsculas) ou maiúscula no meio. */
function fica(palavra: string, tudoMaiusculo: boolean): boolean {
  const l = letras(palavra);
  if (!l) return true;
  if (!tudoMaiusculo && l.length >= 2 && !temMinuscula(l)) return true;
  return temMaiuscula(l.slice(1)) && temMinuscula(l);
}

/**
 * O texto com maiúscula só na primeira letra (e nas palavras que ficam: siglas e maiúscula no meio).
 * `primeira`: "maiúscula" (o título) ou "como estava" (o subtítulo: a ABNT o começa com minúscula e a
 * APA com maiúscula; o Apud deixa a primeira letra como veio, e a pessoa confere).
 */
export function paraMinusculas(texto: string, primeira: "maiúscula" | "como estava" = "maiúscula"): string {
  const tudoMaiusculo = todoEmMaiusculas(texto);
  let primeiraPalavra = true;
  return texto.replace(PALAVRA, (p) => {
    const eraAPrimeira = primeiraPalavra;
    primeiraPalavra = false;
    if (fica(p, tudoMaiusculo)) return p;
    const baixa = p.toLocaleLowerCase("pt-BR");
    if (!eraAPrimeira) return baixa;
    const comeco = primeira === "maiúscula" || /^\p{Lu}/u.test(p) ? baixa.charAt(0).toLocaleUpperCase("pt-BR") : baixa.charAt(0);
    return comeco + baixa.slice(1);
  });
}

/** No lugar da fórmula e do índice, que não mudam: nem letra, nem espaço. */
const LUGAR = "\ufdd0";
const naoMuda = (t: TrechoDoTitulo): boolean => !ehTexto(t) || !!t.marcas?.length;
const soOTexto = (trechos: readonly TrechoDoTitulo[]): string => trechos.map((t) => (ehTexto(t) && !naoMuda(t) ? t.texto : LUGAR)).join("");

/** `pedeMinusculas` num título que pode ter fórmula: as letras dela não contam. */
export const tituloPedeMinusculas = (trechos: readonly TrechoDoTitulo[]): boolean => pedeMinusculas(soOTexto(trechos));

/** `paraMinusculas` num título que pode ter fórmula (R27e-3). O título que começa por ela não tem primeira letra a pôr em maiúscula. */
export function tituloParaMinusculas(trechos: readonly TrechoDoTitulo[], primeira?: "maiúscula" | "como estava"): TrechoDoTitulo[] {
  const texto = soOTexto(trechos);
  const partes = (texto.trimStart().startsWith(LUGAR) ? paraMinusculas(`X ${texto}`).slice(2) : paraMinusculas(texto, primeira)).split(LUGAR);
  const inteiros = trechos.filter(naoMuda);
  return partes.flatMap((parte, i): TrechoDoTitulo[] => [...(i ? [inteiros[i - 1]] : []), ...(parte ? [{ texto: parte }] : [])]);
}
