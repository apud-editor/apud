// A instituição autora em partes (decisão 23, etapa 5c): a jurisdição de um
// órgão de governo ("Brasil") e a sigla ("IBGE") ficam em campos próprios
// (`Instituicao.jurisdicao` e `Instituicao.sigla`, .apud versão 25), e o modelo
// decide o que sai e onde:
//   - "referências, jurisdição do órgão": a ABNT a põe antes do órgão
//     (BRASIL. Ministério da Saúde), e a chamada usa a entidade principal
//     (Brasil, 2014); a APA não a põe (Ministério da Saúde, 2014);
//   - "citação, sigla da instituição": não usar (o nome por extenso, como até a
//     versão 24); só a sigla (a ABNT aceita a entrada abreviada, e a chamada
//     repete a entrada da lista: NBR 6023:2025, 8.1.2; NBR 10520:2023); ou a
//     sigla apresentada na primeira citação e usada depois (APA 7, 8.21).
// Sem as partes, o nome vale como está escrito, como sempre.
//
// O CSL-JSON (o que um estilo importado recebe e o que a 5f vai exportar) não
// tem campo para as partes: vai o nome inteiro, com a jurisdição antes.

import { ehInstituicao, niveisDaInstituicao, type Autor, type Instituicao } from "../documento/modelo";

/** O nome da instituição como a lista o escreve: com a jurisdição antes do órgão, ou sem ela. */
export function nomeDaInstituicao(a: Instituicao, comJurisdicao = true): string {
  const nome = a.instituicao.trim();
  const jurisdicao = a.jurisdicao?.trim();
  return jurisdicao && comJurisdicao ? `${jurisdicao}. ${nome}` : nome;
}

/** A sigla da instituição, se ela tem (vazia, se não). */
export const siglaDaInstituicao = (a: Instituicao) => a.sigla?.trim() ?? "";

export type UsoDaSigla = "não usar" | "só a sigla" | "apresentar na primeira citação";
export const USOS_DA_SIGLA: readonly UsoDaSigla[] = ["não usar", "só a sigla", "apresentar na primeira citação"];

/**
 * Os autores com a instituição já escrita como o modelo pede: a jurisdição
 * antes do órgão (ou não) e, com "só a sigla", a sigla no lugar do nome. As
 * partes saem do nome: o que vem depois (os estilos, a chamada) lê só o nome.
 */
export function autoresComAInstituicao(autores: Autor[], comJurisdicao: boolean, soASigla: boolean): Autor[] {
  return autores.map((a) => {
    if (!ehInstituicao(a) || (a.jurisdicao === undefined && a.sigla === undefined)) return a;
    const sigla = siglaDaInstituicao(a);
    return { instituicao: soASigla && sigla ? sigla : nomeDaInstituicao(a, comJurisdicao) };
  });
}

/**
 * Que nível de uma instituição com subordinação vale (as regras "citação,
 * entidade subordinada" e "referências, entidade subordinada"):
 *   - "inteiro": o nome inteiro, "Ministério da Saúde. Secretaria de Atenção à Saúde";
 *   - "principal": só a entidade principal, o primeiro nível (a ABNT: "Brasil",
 *     com a jurisdição antes do órgão);
 *   - "mais específica": o último nível, "Secretaria de Atenção à Saúde" (a
 *     APA 7, 9.11, 5g-2: os de cima vão como editora na lista).
 */
export type NivelDaEntidade = "inteiro" | "principal" | "mais específica";

export function nivelDaEntidade(nome: string, nivel: NivelDaEntidade): string {
  if (nivel === "inteiro") return nome;
  const niveis = niveisDaInstituicao(nome);
  return nivel === "principal" ? niveis[0] : niveis[niveis.length - 1];
}

/** Os níveis de cima de um órgão subordinado, para a editora da APA (9.11): "Ministério da Saúde". Vazio sem subordinação. */
export function niveisDeCima(nome: string): string {
  return niveisDaInstituicao(nome).slice(0, -1).join(", ");
}
