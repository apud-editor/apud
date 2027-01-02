// O título com aparência (R27e-3): o do trabalho, ele em outro idioma e o de uma obra. O texto legível continua no campo de sempre
// (`titulo`, `subtitulo`), que é o que quase tudo lê: a lista de Trabalhos, a ordem alfabética, o nome do arquivo. O itálico, o
// sobrescrito, o subscrito e as fórmulas ficam ao lado (`formaDoTitulo`, `formaDoSubtitulo`), só quando existem.
//
// Os dois nunca se separam porque a forma só vale enquanto diz o mesmo que o texto. Quem muda só o texto não precisa saber dela: a
// que não combina mais não se lê (`trechosDoTitulo`) nem se guarda (`semFormaVelha`). A conta é uma só, e é daqui.

import { formulaVazia, type FormulaEscrita } from "../equacoes/ler";
import { formulaEmTexto } from "../equacoes/texto";
import { ehFormula, ehTexto, type DadosDoTrabalho, type FormulaDoTitulo, type Marca, type Referencia, type Trecho, type TrechoDeFormula, type TrechoDeTexto, type TrechoDoResumo, type TrechoDoTitulo } from "./modelo";

/** As marcas que um título aceita. O negrito é da norma. */
export const MARCAS_DO_TITULO: readonly Marca[] = ["italico", "sobrescrito", "subscrito"];
/** As do título de uma obra: o itálico ainda não se oferece ali (nas pendências). */
export const MARCAS_DO_TITULO_DA_OBRA: readonly Marca[] = ["sobrescrito", "subscrito"];

/** Quem tem um título com aparência: os dados do trabalho, um resumo, uma obra, a revista dela. */
export interface ComTitulo {
  titulo?: string;
  subtitulo?: string;
  formaDoTitulo?: TrechoDoTitulo[];
  formaDoSubtitulo?: TrechoDoTitulo[];
}

export type CampoDoTitulo = "titulo" | "subtitulo";
export const FORMA_DO_CAMPO = { titulo: "formaDoTitulo", subtitulo: "formaDoSubtitulo" } as const;

const lido = (t: TrechoDoTitulo): string => (ehTexto(t) ? t.texto : t.legivel);

/** A forma, se ela diz o mesmo que o texto. */
export const formaQueVale = (texto: string | undefined, forma: readonly TrechoDoTitulo[] | undefined): readonly TrechoDoTitulo[] | undefined =>
  forma?.length && forma.map(lido).join("") === (texto ?? "") ? forma : undefined;

/** O título (ou o subtítulo) em trechos: com a aparência, se ele tem, ou o texto. */
export function trechosDoTitulo(d: ComTitulo, campo: CampoDoTitulo = "titulo"): readonly TrechoDoTitulo[] {
  const texto = d[campo] ?? "";
  return formaQueVale(texto, d[FORMA_DO_CAMPO[campo]]) ?? (texto ? [{ texto }] : []);
}

/** O título tem alguma aparência: uma marca ou uma fórmula. */
export const temAparencia = (trechos: readonly TrechoDoTitulo[]): boolean => trechos.some((t) => ehFormula(t) || !!t.marcas?.length);

/** O texto de uma linha: a quebra e a tabulação viram um espaço. */
const numaLinha = (s: string): string => s.replace(/[\r\n\t\u2028\u2029]+/g, " ");

/** Uma fórmula com o texto dela. */
export function formulaDoTitulo(f: FormulaEscrita): FormulaDoTitulo {
  return { formula: f.formula, ...(f.vale === undefined ? {} : { vale: f.vale }), legivel: numaLinha(formulaEmTexto(f)) };
}

/** O que um campo ou um texto de fora traz, como um título o guarda: o texto legível e, se houver aparência, a forma. */
export function comoTitulo(trechos: readonly Trecho[], marcas: readonly Marca[] = MARCAS_DO_TITULO): { texto: string; forma?: TrechoDoTitulo[] } {
  const forma: TrechoDoTitulo[] = [];
  for (const t of trechos) {
    if (ehFormula(t)) {
      if (!formulaVazia(t.formula)) forma.push(formulaDoTitulo(t));
    } else if (ehTexto(t)) {
      const texto = numaLinha(t.texto);
      // O sobrescrito e o subscrito juntos (um dentro do outro, num texto de fora) não existem no arquivo: fica o de cima.
      const ficam = (t.marcas ?? []).filter((m) => marcas.includes(m) && !(m === "subscrito" && t.marcas!.includes("sobrescrito")));
      const antes = forma.at(-1);
      if (!texto) continue;
      if (antes && ehTexto(antes) && (antes.marcas ?? []).join() === ficam.join()) antes.texto += texto;
      else forma.push({ texto, ...(ficam.length ? { marcas: ficam } : {}) });
    }
  }
  const texto = forma.map(lido).join("");
  return temAparencia(forma) ? { texto, forma } : { texto };
}

/** O mesmo dono, com este título (ou subtítulo) e a aparência dele. Vazio: `titulo` fica "", e o subtítulo sai. */
export function comOTitulo<T extends ComTitulo>(d: T, campo: CampoDoTitulo, trechos: readonly Trecho[], marcas?: readonly Marca[]): T {
  const { texto, forma } = comoTitulo(trechos, marcas);
  const novo: T = { ...d, [campo]: texto };
  if (forma) novo[FORMA_DO_CAMPO[campo]] = forma;
  else delete novo[FORMA_DO_CAMPO[campo]];
  if (!texto && campo === "subtitulo") delete novo.subtitulo;
  return novo;
}

/** O mesmo dono sem a forma que não combina mais com o texto: assim ele vai para o arquivo. Se nada sobra, é o mesmo objeto. */
export function semFormaVelha<T extends ComTitulo>(d: T): T {
  let novo = d;
  for (const campo of ["titulo", "subtitulo"] as const) {
    const chave = FORMA_DO_CAMPO[campo];
    if (d[chave] === undefined || formaQueVale(d[campo], d[chave])) continue;
    if (novo === d) novo = { ...d };
    delete novo[chave];
  }
  return novo;
}

/** O mesmo numa obra: também o título da obra maior. */
export function obraSemFormaVelha(r: Referencia): Referencia {
  const obra = semFormaVelha(r);
  const publicacao = obra.publicacao && semFormaVelha(obra.publicacao);
  return publicacao === obra.publicacao ? obra : { ...obra, publicacao };
}

/** A obra sem a aparência dos títulos: só o que se compara para dizer que ela mudou. */
export function obraSemForma(r: Referencia): Referencia {
  const { formaDoTitulo: _t, formaDoSubtitulo: _s, ...obra } = r;
  if (!obra.publicacao?.formaDoTitulo) return obra;
  const { formaDoTitulo: _p, ...publicacao } = obra.publicacao;
  return { ...obra, publicacao };
}

function comAFormaDoOutro<T extends ComTitulo>(d: T, outro: ComTitulo | undefined): T {
  let novo = d;
  for (const campo of ["titulo", "subtitulo"] as const) {
    const chave = FORMA_DO_CAMPO[campo];
    const forma = outro && formaQueVale(outro[campo], outro[chave]);
    if (!forma || d[campo] !== outro[campo] || formaQueVale(d[campo], d[chave])) continue;
    novo = { ...novo, [chave]: structuredClone(forma) };
  }
  return novo;
}

/** A obra com a aparência que a outra tem nos mesmos títulos e ela não tem: a mesma obra, trazida duas vezes, não perde a fórmula. */
export function obraComAFormaDe(r: Referencia, outra: Referencia): Referencia {
  const obra = comAFormaDoOutro(r, outra);
  const publicacao = obra.publicacao && comAFormaDoOutro(obra.publicacao, outra.publicacao);
  return publicacao === obra.publicacao ? obra : { ...obra, publicacao };
}

/** O título sem os espaços das pontas. */
export function semEspacosNasPontas<T extends Trecho>(trechos: readonly T[]): T[] {
  const saida = trechos.map((t) => (ehTexto(t) ? { ...t } : t)) as T[];
  for (const [doComeco, tirar] of [[true, (s: string) => s.trimStart()], [false, (s: string) => s.trimEnd()]] as const) {
    for (;;) {
      const t = doComeco ? saida[0] : saida.at(-1);
      if (!t || !ehTexto(t)) break;
      t.texto = tirar(t.texto);
      if (t.texto) break;
      if (doComeco) saida.shift();
      else saida.pop();
    }
  }
  return saida;
}

/** O título com um espaço só onde a pessoa pôs vários, e sem os das pontas. */
export function comUmEspaco(trechos: readonly TrechoDoTitulo[]): TrechoDoTitulo[] {
  let depoisDeEspaco = false;
  return semEspacosNasPontas(
    trechos.flatMap((t): TrechoDoTitulo[] => {
      if (!ehTexto(t)) {
        depoisDeEspaco = false;
        return [t];
      }
      let texto = t.texto.replace(/\s+/g, " ");
      if (depoisDeEspaco) texto = texto.trimStart();
      if (texto) depoisDeEspaco = texto.endsWith(" ");
      return texto ? [{ ...t, texto }] : [];
    }),
  );
}

/** "Título: subtítulo" em trechos, como em `tituloPorExtenso`. */
export function tituloPorExtensoEmTrechos(d: Pick<DadosDoTrabalho, CampoDoTitulo | "formaDoTitulo" | "formaDoSubtitulo">): TrechoDoTitulo[] {
  const titulo = semEspacosNasPontas(trechosDoTitulo(d));
  const subtitulo = semEspacosNasPontas(trechosDoTitulo(d, "subtitulo"));
  return titulo.length && subtitulo.length ? juntos([...titulo, { texto: ": " }, ...subtitulo]) : titulo;
}

/** O título como ele vai no texto do trabalho: a fórmula, sem o texto dela, que só os Dados guardam. */
export const comoNoTexto = (trechos: readonly TrechoDoTitulo[]): (TrechoDeTexto | TrechoDeFormula)[] =>
  trechos.map((t) => (ehTexto(t) ? t : { formula: t.formula, ...(t.vale === undefined ? {} : { vale: t.vale }) }));

/** Os trechos vizinhos iguais num só. */
export function juntos(trechos: readonly TrechoDoTitulo[]): TrechoDoTitulo[] {
  const saida: TrechoDoTitulo[] = [];
  for (const t of trechos) {
    const antes = saida.at(-1);
    if (antes && ehTexto(antes) && ehTexto(t) && (antes.marcas ?? []).join() === (t.marcas ?? []).join()) saida[saida.length - 1] = { ...antes, texto: antes.texto + t.texto };
    else saida.push(t);
  }
  return saida;
}

/** As fórmulas dos títulos de um dono. */
export const formulasDosTitulos = (d: ComTitulo): FormulaDoTitulo[] => (["titulo", "subtitulo"] as const).flatMap((c) => trechosDoTitulo(d, c).filter((t): t is FormulaDoTitulo => ehFormula(t)));

/**
 * As fórmulas da forma mudaram (um atalho da pessoa vale outra coisa): o que elas dizem no texto muda junto. `antes` é o dono como
 * estava; a forma que já não valia fica como está, e o texto também.
 */
export function comOTextoDaForma<T extends ComTitulo>(antes: ComTitulo, agora: T): T {
  let novo = agora;
  for (const campo of ["titulo", "subtitulo"] as const) {
    const chave = FORMA_DO_CAMPO[campo];
    if (agora[chave] === antes[chave] || !formaQueVale(antes[campo], antes[chave])) continue;
    const forma = agora[chave]!.map((t) => (ehFormula(t) ? formulaDoTitulo(t) : t));
    novo = { ...novo, [chave]: forma, [campo]: forma.map(lido).join("") };
  }
  return novo;
}

/** O título curto de uma figura ou tabela (R27o-3) como se guarda: sem as pontas vazias. Undefined quando não diz nada. */
export function tituloCurtoParaGuardar(trechos: readonly TrechoDoTitulo[]): TrechoDoResumo[] | undefined {
  const limpo = comoNoTexto(semEspacosNasPontas(trechos));
  return limpo.length ? limpo : undefined;
}

/** O título curto lido do arquivo ou de um texto copiado: a mesma lista, ou undefined quando está estragada. */
export function lerTituloCurto(v: unknown): TrechoDoResumo[] | undefined {
  if (!Array.isArray(v) || !v.length) return undefined;
  const saida: TrechoDoResumo[] = [];
  for (const t of v as Record<string, unknown>[]) {
    if (typeof t !== "object" || t === null) return undefined;
    if (typeof t.texto === "string" && t.texto) {
      const marcas = t.marcas;
      if (marcas !== undefined && !(Array.isArray(marcas) && marcas.every((m) => (MARCAS_DO_TITULO as readonly unknown[]).includes(m)))) return undefined;
      saida.push({ texto: t.texto, ...((marcas as Marca[] | undefined)?.length ? { marcas: marcas as Marca[] } : {}) });
    } else if (typeof t.formula === "string" && t.formula.trim() && (t.vale === undefined || typeof t.vale === "string")) saida.push({ formula: t.formula, ...(t.vale === undefined ? {} : { vale: t.vale as string }) });
    else return undefined;
  }
  return saida;
}
