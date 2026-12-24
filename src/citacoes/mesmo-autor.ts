// "Mesmo autor" (R0c-5, A-M5): uma regra só, usada pela chamada (os anos do mesmo autor juntos,
// "Silva, 2019, 2020"), pelas letras do ano (2019a, 2019b; citacoes/preparar.ts) e pelas notas
// (o Id. e o op. cit.; citacoes/motor.ts). Até a R0c-5 eram três definições, e duas tratavam
// as obras sem autor como "um autor só": letras sem precisar (A-D5 = B-D9) e o Id. entre duas
// obras diferentes sem autor (A-D6).
//
// Só conta, sem tela: roda no worker, no Node e na tela.

import { ehInstituicao, type Autor, type Instituicao, type Referencia } from "../documento/modelo";
import { type LeitorDeCitacoes, nivelNaChamada } from "../modelos/citacoes";
import { autoresDaChamadaDoItem, type ItemCsl } from "./csl-json";
import { autoresComAInstituicao, nivelDaEntidade, nomeDaInstituicao, siglaDaInstituicao } from "./instituicao";

/**
 * A chave do autor de uma obra: duas obras são do mesmo autor quando as chaves são iguais.
 *   - `autores`: as pessoas e as instituições como a chamada as mostra (a instituição no nível
 *     da chamada, "Brasil"). As pessoas contam pelo sobrenome e pelos prenomes: dois Silva
 *     não são o mesmo autor. Sem diferença de maiúsculas (a ABNT escreve SILVA na lista).
 *   - `semAutor`: o que separa a obra sem autor, que nunca vira "um autor só". Nas letras, a
 *     entrada como a chamada a mostra (o título, "Manual [...]"): a letra só entra quando a
 *     chamada fica igual. Nas notas, a própria obra: o Id. quer dizer o mesmo autor, e duas
 *     obras sem autor não têm autor nenhum.
 */
export function chaveDoAutor(autores: readonly Autor[], semAutor: string): string {
  if (!autores.length) return `sem autor|${semAutor.trim().toLocaleLowerCase("pt-BR")}`;
  // O nome sem prenomes ("IBGE", como muitos arquivos trazem) sai na chamada igual ao da instituição: é o mesmo autor (R17d).
  const nomes = autores.map((a) => (ehInstituicao(a) ? `${nomeDaInstituicao(a).trim()}|` : `${a.sobrenome.trim()}|${(a.prenomes ?? "").trim()}`));
  return `autor|${JSON.stringify(nomes.map((n) => n.toLocaleLowerCase("pt-BR")))}`;
}

/**
 * A obra com os autores como a chamada os mostra (antes no motor; desde a R0c-5, também as
 * letras do ano a usam, para a letra seguir a chamada):
 *   - a instituição em partes (5c, decisão 23), com ou sem a jurisdição e a sigla, como o modelo
 *     pede, no nível da chamada: na ABNT, a instituição com subordinação entra só pela entidade
 *     principal (Brasil, 2014); na APA (5g-2), pelo órgão mais específico;
 *   - a obra sem autor que o estilo põe no lugar do autor por outro nome (5f-1b: o verbete na
 *     APA), que entra assim também na citação.
 */
export function paraAChamada(regras: LeitorDeCitacoes): (r: Referencia, item: ItemCsl | undefined) => Referencia {
  const nivel = nivelNaChamada(regras);
  const comJurisdicao = regras.e("referências, jurisdição do órgão", "antes do órgão");
  const sigla = regras.texto("citação, sigla da instituição");
  const instituicoes = (r: Referencia): Referencia =>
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
  return (r, item) => {
    const outros = r.autores.length ? undefined : autoresDaChamadaDoItem(item);
    return instituicoes(outros?.length ? { ...r, autores: outros } : r);
  };
}

/** APA: a lei entra pelo título, mesmo com autor (Brasil). */
const leiPeloTitulo = (regras: LeitorDeCitacoes) => regras.e("citação, lei", "pelo título, sem destaque");

/**
 * A obra que a regra "citação, lei" faz entrar pelo título: a lei e, desde a 5f-1b, a jurisprudência,
 * que a APA também cita pelo nome do caso (APA 7, 11.4): (Recurso Extraordinário 313060/SP, 2005).
 * Na ABNT, as duas entram pela jurisdição: (Brasil, 2006).
 */
export const entraPeloTitulo = (tipo: string, regras: LeitorDeCitacoes) => (tipo === "lei" || tipo === "jurisprudencia") && leiPeloTitulo(regras);
