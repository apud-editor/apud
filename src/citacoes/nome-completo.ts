// O nome completo na citação (5g-2). Duas formas da citação narrativa levam o
// nome inteiro da pessoa (`FormaDoAutorNoTexto`):
//   - "nome completo": o nome pelo qual a pessoa é conhecida, ou o do cadastro
//     quando ela não tem outro (`Pessoa.nomeConhecido`; desde a 5c, versão 25):
//     "Juliana Pavan (2025)";
//   - "nome do cadastro" (versão 34): sempre o nome do cadastro, prenomes e
//     sobrenome: "Juliana Martins Pavan (2025)".
// Numa obra sem nome conhecido (diferente do cadastro), as duas dão o mesmo
// texto, e o Apud usa a primeira (a linha "Como entra no texto" mostra um
// botão só).
//
// E o que foi escrito (no "@" ou no texto) vale como nome completo só quando é
// igual ao nome do cadastro ou ao nome conhecido (escolha 1 do Francisco,
// 06/12/2026). "Igual" não leva em conta maiúsculas, acentos nem espaços a
// mais. Fora disso, a citação sai como sempre, com o sobrenome.
//
// Funções puras, sem tela. Usadas pelo "@" (editor/arroba.ts), pelo
// reconhecimento (citacoes/rapida.ts), pela linha das formas (citacoes/leve.ts)
// e pelo estilo importado (citacoes/do-estilo.ts).

import { ehInstituicao, niveisDaInstituicao, type Autor, type FormaDoAutorNoTexto, type Pessoa, type Referencia } from "../documento/modelo";

/** As duas formas com o nome inteiro da pessoa. */
export type FormaDoNomeCompleto = Extract<FormaDoAutorNoTexto, "nome completo" | "nome do cadastro">;

/** A forma leva o nome inteiro (o conhecido ou o do cadastro)? */
export const ehNomeCompleto = (forma: string | undefined): forma is FormaDoNomeCompleto => forma === "nome completo" || forma === "nome do cadastro";

/** O texto como se compara: sem maiúsculas, sem acentos e sem espaços a mais. */
export const comparavel = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** O nome do cadastro por extenso: "Juliana Martins Pavan". */
export const nomeDoCadastro = (p: Pessoa) => `${(p.prenomes ?? "").trim()} ${p.sobrenome.trim()}`.trim();

/** O nome pelo qual a pessoa é conhecida, quando ela tem um e ele é diferente do nome do cadastro. */
export function nomeConhecidoProprio(p: Pessoa): string | undefined {
  const conhecido = p.nomeConhecido?.trim();
  return conhecido && comparavel(conhecido) !== comparavel(nomeDoCadastro(p)) ? conhecido : undefined;
}

/** Alguma pessoa autora da obra tem nome conhecido diferente do nome do cadastro: a obra tem as duas formas. */
export const temNomeConhecido = (ref: Referencia | undefined): boolean => !!ref?.autores.some((a) => !ehInstituicao(a) && nomeConhecidoProprio(a));

/**
 * Os nomes que identificam o autor numa busca e no reconhecimento, já
 * comparáveis: o sobrenome ou, numa instituição, o nome inteiro, o primeiro
 * nível (o da ABNT, "Ministério da Saúde") e o último (o da APA, "Secretaria de
 * Atenção à Saúde", 5g-2).
 */
export function nomesDoAutor(a: Autor): string[] {
  if (!ehInstituicao(a)) return [comparavel(a.sobrenome)];
  const niveis = niveisDaInstituicao(a.instituicao);
  return [...new Set([a.instituicao, niveis[0], niveis[niveis.length - 1]].map(comparavel))];
}

/**
 * A forma do nome completo que reproduz os nomes escritos, um por autor, na
 * ordem da obra (o "@" manda só o primeiro; o "et al." deixa os outros de
 * fora). Devolve null quando os nomes não são todos iguais a um nome inteiro
 * (o conhecido ou o do cadastro) ou quando nenhuma forma os reproduz juntos; e
 * também quando são só os sobrenomes de sempre, ou só instituições.
 *   - algum nome é o conhecido (diferente do cadastro): "nome completo", se os
 *     outros também saem assim (o conhecido, ou o do cadastro de quem não tem outro);
 *   - todos são o do cadastro: "nome do cadastro" na obra com nome conhecido;
 *     na obra sem, "nome completo" (as duas dão o mesmo texto).
 */
export function formaDosNomesEscritos(ref: Referencia, escritos: string[]): FormaDoNomeCompleto | null {
  if (!escritos.length || escritos.length > ref.autores.length) return null;
  const autores = ref.autores.slice(0, escritos.length);
  const alvo = escritos.map(comparavel);
  if (!autores.some((a) => !ehInstituicao(a))) return null;
  if (alvo.every((n, i) => nomesDoAutor(autores[i]).includes(n))) return null;
  const bate = autores.map((a, i) => {
    if (ehInstituicao(a)) {
      const igual = nomesDoAutor(a).includes(alvo[i]);
      return { conhecido: igual, cadastro: igual, temConhecido: false };
    }
    const conhecido = nomeConhecidoProprio(a);
    return { conhecido: !!conhecido && comparavel(conhecido) === alvo[i], cadastro: comparavel(nomeDoCadastro(a)) === alvo[i], temConhecido: !!conhecido };
  });
  if (bate.some((b) => !b.conhecido && !b.cadastro)) return null;
  if (bate.some((b) => b.conhecido && !b.cadastro)) {
    return bate.every((b) => b.conhecido || !b.temConhecido) ? "nome completo" : null;
  }
  return temNomeConhecido(ref) ? "nome do cadastro" : "nome completo";
}
