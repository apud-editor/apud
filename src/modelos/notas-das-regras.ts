// As notas das regras de citação e referência na tela (5c-2): o que a pessoa
// precisa saber para a escolha fazer sentido, nas Escolhas do autor e no
// Editor de modelo. Funções puras, sem tela.
//
// Dois tipos:
//   - a nota do estilo: uma regra que só um estilo do Apud lê (pelas marcas
//     dele, citacoes/estilos.ts) não muda nada num modelo com outro estilo
//     ("neste estilo não muda nada"), como a 4b-6b fez com o estilo importado;
//   - o aviso dos dados: a regra só muda algo quando o cadastro tem o dado (a
//     sigla, a jurisdição) e, na ordem "pela data", quando as obras do mesmo
//     autor e ano têm o dia e o mês. Esse depende das obras do trabalho.
//
// Nada de norma fica aqui: o que cada valor faz continua no motor e no estilo.

import { LIGACOES_DOS_ESTILOS, ligacoesDoEstilo } from "../citacoes/estilos";
import { ehEstiloDoApud } from "../citacoes/estilo-importado";
import { ehInstituicao, type Referencia } from "../documento/modelo";
import { normalizar } from "../perfis/texto";

/** As regras da lista que algum estilo do Apud lê pelas marcas, e mais nada lê (as palavras sem local e sem editora). */
const SO_PELAS_MARCAS = new Set(
  Object.values(LIGACOES_DOS_ESTILOS)
    .flatMap((l) => Object.keys(l))
    .filter((k) => k.startsWith("referências, "))
    .map(normalizar),
);

/** O nome do estilo dos modelos do Apud, como a pessoa conhece ("ABNT"). */
const estilosQueLeem = (regra: string) =>
  Object.entries(LIGACOES_DOS_ESTILOS)
    .filter(([, l]) => Object.keys(l).some((k) => normalizar(k) === normalizar(regra)))
    .map(([nome]) => nome.replace(/\.csl$/, "").toUpperCase());

/**
 * A nota do estilo: com outro estilo que não o que lê a regra, ela não muda
 * nada. `estilo` é o arquivo do estilo do modelo ("abnt.csl", "apa.csl" ou o
 * de uma revista). Sem nota, undefined.
 */
export function notaDoEstilo(regra: string, estilo: string | undefined): string | undefined {
  if (!estilo) return undefined;
  const nome = normalizar(regra);
  const leNesteEstilo = Object.keys(ligacoesDoEstilo(estilo)).some((k) => normalizar(k) === nome);
  if (SO_PELAS_MARCAS.has(nome) && !leNesteEstilo) {
    return `Neste estilo, não muda nada: só o estilo da ${estilosQueLeem(regra).join(" e ")} que vem no programa lê esta regra.`;
  }
  // O número da citação e o da lista (14a): quem os escreve é o Apud, nos estilos dele; num estilo de revista, é o estilo.
  const doNumero = [normalizar("citação, forma do número"), normalizar("referências, forma do número")].includes(nome);
  if (doNumero && !ehEstiloDoApud(estilo)) return "Neste estilo, não muda nada: o próprio estilo escreve o número.";
  // O sistema de chamada (14a-2): num estilo de revista, o estilo manda (o Vancouver e o IEEE numeram; a APA do Zotero, não).
  if (nome === normalizar("sistema de chamada") && !ehEstiloDoApud(estilo)) return "Neste estilo, não muda nada: a chamada e a lista seguem o próprio estilo.";
  // O sistema de notas (14d): quem monta as notas é o Apud, nos estilos dele; num estilo de revista, é o estilo.
  // A data da obra original na chamada (R27o-8): o mesmo.
  const daChamada = ["notas, forma das seguintes", "notas, autor na forma curta", "expressões latinas", "expressões latinas, destaque", "citação, data da obra original"].map(normalizar).includes(nome);
  if (daChamada && !ehEstiloDoApud(estilo)) return "Neste estilo, não muda nada: o próprio estilo monta a citação.";
  // O et al. da ABNT vale na chamada e, no estilo dela, também na lista.
  if (nome === normalizar("autores, quatro ou mais") && !leNesteEstilo) {
    return "Vale na chamada. Na lista de referências, neste estilo, não muda nada: lá, use “Et al. na lista”, em Estilo das referências.";
  }
  return undefined;
}

/** A primeira pessoa ou instituição da obra e o ano, para juntar as obras do mesmo autor e ano. */
function autorEAno(r: Referencia): string | null {
  const a = r.autores[0];
  if (!a || !r.data) return null;
  const nome = ehInstituicao(a) ? a.instituicao : `${a.sobrenome}, ${a.prenomes ?? ""}`;
  return `${normalizar(nome)}|${r.data.ano}`;
}

/** O nome curto de uma obra para o aviso: "Souza (2020)". */
function nomeCurto(r: Referencia): string {
  const a = r.autores[0];
  const nome = !a ? r.titulo : ehInstituicao(a) ? a.instituicao : a.sobrenome;
  return `${nome} (${r.data?.ano ?? "s.d."})`;
}

/**
 * As obras do mesmo autor e ano em que falta o dia e o mês de alguma: com a
 * ordem "pela data", o desempate delas continua pelo título.
 */
export function obrasSemDiaEMes(referencias: readonly Referencia[]): string[] {
  const grupos = new Map<string, Referencia[]>();
  for (const r of referencias) {
    const chave = autorEAno(r);
    if (chave) grupos.set(chave, [...(grupos.get(chave) ?? []), r]);
  }
  return [...grupos.values()].filter((g) => g.length > 1 && g.some((r) => r.data?.mes === undefined || r.data?.dia === undefined)).map((g) => nomeCurto(g[0]));
}

/**
 * O aviso dos dados de uma regra, com as obras do trabalho: quando o valor só
 * muda algo se o cadastro tiver o dado, e ele não tem. Sem aviso, undefined.
 */
export function avisoDosDados(regra: string, valor: string, referencias: readonly Referencia[]): string | undefined {
  const nome = normalizar(regra);
  const instituicoes = referencias.flatMap((r) => r.autores.filter(ehInstituicao));
  if (nome === normalizar("citação, sigla da instituição") && normalizar(valor) !== normalizar("não usar")) {
    if (!instituicoes.some((i) => i.sigla?.trim())) return "Nenhuma instituição autora deste trabalho tem sigla no cadastro: por enquanto, esta escolha não muda nada. A sigla entra na fonte, em “+ Sigla e jurisdição”.";
  }
  if (nome === normalizar("referências, jurisdição do órgão") && normalizar(valor) !== normalizar("não mostrar")) {
    if (!instituicoes.some((i) => i.jurisdicao?.trim())) return "Nenhuma instituição deste trabalho tem a jurisdição à parte no cadastro: por enquanto, esta escolha não muda nada.";
  }
  if (nome === normalizar("citação, mesmo autor e ano, ordem das letras") && normalizar(valor) === normalizar("pela data")) {
    const faltam = obrasSemDiaEMes(referencias);
    if (faltam.length) return `Falta o dia e o mês da publicação em obras do mesmo autor e ano (${faltam.join(", ")}): nelas, o desempate continua pelo título.`;
  }
  return undefined;
}

/**
 * A nota de uma propriedade da Nota de rodapé (14d-2): quando a numeração e o
 * título das notas de fim valem. Sem nota, undefined.
 */
export function notaDaNotaDeRodape(propriedade: string): string | undefined {
  const nome = normalizar(propriedade);
  if (nome === normalizar("numeração das notas")) return "“Recomeça a cada página” vale com as notas no pé da página. Com as notas no fim do trabalho, a numeração é contínua.";
  if (nome === normalizar("título das notas de fim")) return "Só com as notas no fim de cada capítulo ou do trabalho.";
  return undefined;
}

/**
 * O que a regra precisa para mudar algo, sem olhar as obras (no Editor de
 * modelo, que mostra um trabalho de exemplo): a sigla e a jurisdição vêm do
 * cadastro; a ordem pela data, do dia e do mês.
 */
export function notaDosDados(regra: string): string | undefined {
  const nome = normalizar(regra);
  if (nome === normalizar("citação, sigla da instituição")) return "Só muda algo quando a instituição autora tem a sigla no cadastro (na fonte, “+ Sigla e jurisdição”).";
  if (nome === normalizar("referências, jurisdição do órgão")) return "Só muda algo quando o órgão de governo tem a jurisdição à parte no cadastro (na fonte, “+ Sigla e jurisdição”).";
  if (nome === normalizar("citação, mesmo autor e ano, ordem das letras")) return "Pela data: as obras do mesmo autor e ano seguem o dia e o mês da publicação; quando falta o dia e o mês, o desempate continua pelo título.";
  if (nome === normalizar("sistema de chamada")) return "No numérico, a lista sai na ordem dos números, e o mesmo autor e ano não ganha letra (2020a). Nas notas, a primeira nota de uma obra traz a referência completa, e a lista continua no fim.";
  if (nome === normalizar("citação de citação, nas referências")) return "A nota da obra original não sai no sistema numérico, que não usa notas.";
  if (nome === normalizar("expressões latinas")) return "Só no sistema de notas. A expressão vale na mesma página da nota a que se refere; em outra página, sai a forma das notas seguintes.";
  if (nome === normalizar("estilo, nome da revista")) return "“Abreviado” usa o nome abreviado do cadastro; a revista sem ele sai por extenso.";
  return undefined;
}
