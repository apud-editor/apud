// Aviso de citação direta curta que passou do limite da norma (decisão de
// 20/11/2026: o Apud avisa e deixa a pessoa decidir; nunca troca sozinho por
// citação longa/em bloco). Funções puras.
//
// O Apud não sabe qual parte do parágrafo é a transcrição: a citação não carrega
// o trecho transcrito. Ele procura o trecho entre aspas ao lado da citação,
// do jeito que as duas normas pedem: “texto” (Autor, 2020, p. 5) ou
// Autor (2020, p. 5): “texto”. Trecho sem aspas não é visto.

import type { PerfilResolvido } from "../perfis";
import { LeitorDeCitacoes } from "../modelos/citacoes";
import { ehCitacao, ehFormula, ehTexto, type Trecho } from "../documento/modelo";
import { formulaComoPalavra } from "../equacoes/texto";
import type { Aviso } from "./motor";

/** O limite da norma, já entendido: a ABNT conta linhas; a APA, palavras. */
export type Limite = { tipo: "linhas"; ate: number } | { tipo: "palavras"; apartirDe: number };

/**
 * Quantos caracteres cabem numa linha de texto corrido: Times 12 em 16 cm
 * (A4 com margens de 3 e 2 cm). É uma estimativa: o aviso diz "cerca de".
 */
export const CARACTERES_POR_LINHA = 85;

/**
 * Até onde uma citação é curta neste modelo, ou null se ele não conta (as duas
 * regras "sem limite"). Com as duas contadas, valem as linhas, como antes (a
 * ABNT conta linhas; a APA, palavras). Vale também com o aviso desligado: é o
 * que decide a forma de um trecho anotado que entra no texto (R15d).
 */
export function limiteDaCitacaoCurta(perfil: PerfilResolvido): Limite | null {
  const regras = new LeitorDeCitacoes(perfil);
  const linhas = regras.numero("citação curta, até");
  if (linhas !== undefined) return { tipo: "linhas", ate: linhas };
  const palavras = regras.numero("citação em bloco, a partir de");
  if (palavras !== undefined) return { tipo: "palavras", apartirDe: palavras };
  return null;
}

/** O limite do aviso: null também se ele está desligado ("não avisar"). */
export const limiteDoPerfil = (perfil: PerfilResolvido): Limite | null => (new LeitorDeCitacoes(perfil).e("citação curta, passou do limite", "avisar") ? limiteDaCitacaoCurta(perfil) : null);

const ABRE_OU_FECHA = '“”"';
const ANTES = new RegExp(`[“"]([^${ABRE_OU_FECHA}]+)[”"][\\s.,;:!?)]*$`);
const DEPOIS = new RegExp(`^[\\s,:]*[“"]([^${ABRE_OU_FECHA}]+)[”"]`);

/** O texto de trechos de texto seguidos (a fórmula na frase vale uma palavra), parando na primeira citação ou nota (que quebra o trecho). */
function textoAteAQuebra(trechos: Trecho[], de: number, passo: 1 | -1): string {
  let texto = "";
  for (let i = de; i >= 0 && i < trechos.length; i += passo) {
    const t = trechos[i];
    if (!ehTexto(t) && !ehFormula(t)) break;
    const escrito = ehTexto(t) ? t.texto : formulaComoPalavra(t.formula);
    texto = passo === 1 ? texto + escrito : escrito + texto;
  }
  return texto;
}

/**
 * O trecho entre aspas que a citação em `trechos[indice]` acompanha: o que
 * vem logo antes dela ou, nas citações narrativas ("Autor (2020) diz: “...”"),
 * o que vem logo depois. Null se não houver trecho entre aspas ao lado.
 */
export function passagemDaCitacao(trechos: Trecho[], indice: number): string | null {
  const c = trechos[indice];
  if (!c || !ehCitacao(c)) return null;
  const antes = () => ANTES.exec(textoAteAQuebra(trechos, indice - 1, -1))?.[1] ?? null;
  const depois = () => DEPOIS.exec(textoAteAQuebra(trechos, indice + 1, 1))?.[1] ?? null;
  return c.citacao.tipo === "narrativa" ? (depois() ?? antes()) : (antes() ?? depois());
}

const palavrasDe = (texto: string) => texto.split(/\s+/).filter(Boolean).length;

/** O tamanho da passagem, na conta do limite (palavras ou linhas), se ela passou dele; senão, null. */
export function quantoPassou(passagem: string, limite: Limite): number | null {
  if (limite.tipo === "palavras") {
    const n = palavrasDe(passagem);
    return n < limite.apartirDe ? null : n;
  }
  // As duas aspas contam na linha.
  const linhas = Math.ceil((passagem.length + 2) / CARACTERES_POR_LINHA);
  return linhas <= limite.ate ? null : linhas;
}

/** O aviso, se a passagem passou do limite. Só vale para citação direta (a indireta não tem aspas). */
export function avisoDeLimite(trechos: Trecho[], indice: number, limite: Limite): Aviso | null {
  const c = trechos[indice];
  if (!c || !ehCitacao(c) || c.citacao.tipo === "sem-referencia" || !c.citacao.direta) return null;
  const passagem = passagemDaCitacao(trechos, indice);
  if (passagem === null) return null;
  const aviso = (mensagem: string): Aviso => ({ tipo: "citacao-curta-longa", mensagem });
  const n = quantoPassou(passagem, limite);
  if (n === null) return null;
  return aviso(
    limite.tipo === "palavras"
      ? `o trecho citado tem ${n} palavras. A norma pede citação em bloco a partir de ${limite.apartirDe}. Digite / e escolha “Citação longa” se quiser trocar (a troca não é automática).`
      : `o trecho citado ocupa cerca de ${n} linhas. A norma pede citação longa (bloco recuado, sem aspas) acima de ${limite.ate} linhas. Digite / e escolha “Citação longa” se quiser trocar (a troca não é automática).`,
  );
}
