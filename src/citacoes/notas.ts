// O sistema de notas (parte 14d): a citação vira o número de uma nota de
// rodapé, e a nota traz a obra (NBR 10520:2023, 8).
//
// Quem monta o quê:
//   - o motor de citações (citacoes/motor.ts) conta as notas, na ordem de
//     leitura da 14c (as da pessoa e as do Apud, uma numeração só), e monta o
//     conteúdo de cada nota: na primeira vez, a referência completa, na forma
//     da lista, e depois do ponto dela a página ("… 2020. p. 15."); nas
//     seguintes, a forma que o modelo escolhe ("notas, forma das seguintes":
//     a curta, "SILVA, 2020, p. 15.", a completa de novo, ou "SILVA, ref. 1,
//     p. 15.");
//   - a referência completa vem do processador, que monta a lista (o worker no
//     programa, citacoes/com-lista.ts no Node). O motor só marca onde ela entra
//     ({ referencia }), e quem escreve a nota (o PDF, a dica do editor, a
//     conferência) a preenche com pedacosDaNota, a mesma função para todos.
//     Assim a montagem das citações continua síncrona.
//
// A obra original de uma citação de citação também pode sair em nota (a
// escolha "a obra original em nota de rodapé" da regra "citação de citação,
// nas referências"): no autor e data, uma nota do Apud logo depois da chamada;
// no sistema de notas, dentro da nota, antes do "apud"; no numérico, não, que
// a norma não usa notas nele.
//
// As expressões latinas (14d-2; NBR 10520:2023, 8.1.2.3), quando o modelo as
// pede ("expressões latinas: só em notas de referência"), ficam por cima da
// forma das seguintes: o motor marca a candidata pela ordem de leitura (Ibid.,
// a mesma obra da nota anterior; Id., o mesmo autor; loc. cit., a mesma obra e
// o mesmo lugar, com notas no meio; op. cit., a mesma obra), com a nota de que
// ela depende. Ela só vale na mesma página dessa nota, e quem sabe a página é
// o Typst: no PDF, a nota escolhe entre a latina e a forma de sempre
// (conversor/typst.ts). O editor e a conferência mostram as duas.
//
// Vale nos estilos do Apud. Um estilo importado de notas (o Chicago) é da 14d-3.
//
// Só conta, sem tela.

import type { PerfilResolvido } from "../perfis";
import { LeitorDeCitacoes, ORIGINAL_EM_NOTA, SISTEMAS_DE_CHAMADA } from "../modelos/citacoes";
import { formaDosDados } from "./preparar";
import { pedeONumerico } from "./numerico";
import type { PedacoDaLista } from "./lista";
import type { Pedaco } from "./motor";

/** O modelo pede o sistema de notas (a regra, seja qual for o estilo). */
export const pedeAsNotas = (regras: LeitorDeCitacoes): boolean => regras.e("sistema de chamada", SISTEMAS_DE_CHAMADA.notas);

/** O Apud põe as citações em notas: o modelo pede o sistema de notas e o estilo é um dos do Apud. */
export function notasPeloApud(perfil: PerfilResolvido): boolean {
  return formaDosDados(perfil) !== "csl" && pedeAsNotas(new LeitorDeCitacoes(perfil));
}

/**
 * As citações vão em notas pelo estilo importado (14d-3): um estilo de notas
 * (class="note"). O processador monta o conteúdo, e o Apud, a numeração.
 */
export const notasPeloEstilo = (perfil: PerfilResolvido): boolean => formaDosDados(perfil) === "csl" && !!perfil.estiloDeNotas;

/** As citações do texto vão em notas: pelo Apud (o sistema de notas) ou pelo estilo importado. */
export const citacoesEmNotas = (perfil: PerfilResolvido): boolean => notasPeloApud(perfil) || notasPeloEstilo(perfil);

/**
 * O Apud põe a obra original de um apud numa nota (a escolha "a obra original
 * em nota de rodapé"): fora do numérico, num estilo do Apud.
 */
export function originalEmNotaPeloApud(perfil: PerfilResolvido): boolean {
  if (formaDosDados(perfil) === "csl") return false;
  const regras = new LeitorDeCitacoes(perfil);
  return regras.e("citação de citação, nas referências", ORIGINAL_EM_NOTA) && !pedeONumerico(regras);
}

/** O Apud monta alguma nota: o sistema de notas ou a obra original em nota. */
export const montaNotas = (perfil: PerfilResolvido): boolean => notasPeloApud(perfil) || originalEmNotaPeloApud(perfil);

/**
 * O lugar da referência completa de uma obra numa nota. Enquanto a lista não
 * chega do processador (o editor, logo depois de abrir), sai a forma curta,
 * com o ponto: "SILVA, 2020."
 */
export interface ReferenciaNaNota {
  referencia: string;
  curta: Pedaco[];
}

/**
 * O número de outra nota, no "ref." (14d-2): com a numeração contínua, o do
 * motor; quando ela recomeça (a cada capítulo, a cada página), o PDF o lê do
 * Typst, pela etiqueta da nota.
 */
export interface NumeroDeOutraNota {
  nota: number;
  /** O número que ela tem no capítulo, quando a numeração recomeça a cada capítulo (o editor e a conferência). */
  mostrado?: number;
}

export type PedacoDaNota = Pedaco | ReferenciaNaNota | NumeroDeOutraNota;

export const ehReferenciaNaNota = (p: PedacoDaNota): p is ReferenciaNaNota => "referencia" in p;
export const ehNumeroDeOutraNota = (p: PedacoDaNota): p is NumeroDeOutraNota => "nota" in p;
export const ehTextoDaNota = (p: PedacoDaNota): p is Pedaco => !ehReferenciaNaNota(p) && !ehNumeroDeOutraNota(p);

/**
 * A expressão latina candidata de uma nota (14d-2). Vale só se a nota de que
 * ela depende está na mesma página, e se nenhuma das outras (as notas com outra
 * obra do mesmo autor, no op. cit. e no loc. cit.) está nela; senão, sai a nota
 * de sempre (`pedacos`).
 */
export interface LatinaDaNota {
  /** O conteúdo com a latina ("Ibid., p. 5"), sem o ponto final. */
  pedacos: Pedaco[];
  /** O número da nota de que ela depende. */
  depende: number;
  /** As notas que a desfazem quando estão na mesma página. */
  outras: number[];
}

/** Uma nota montada pelo Apud. */
export interface NotaMontada {
  /**
   * O número da nota, na ordem de leitura, com as da pessoa. Sem ele, a nota
   * sai no lugar da citação, sem abrir outra (dentro de uma nota da pessoa, num
   * título, no título, na fonte e na nota de uma ilustração), e sem o ponto final.
   */
  numero?: number;
  /** O conteúdo, sem o ponto final. */
  pedacos: PedacoDaNota[];
  /** No lugar, depois do nome da narrativa: entre parênteses, "Segundo Silva (SILVA, 2020, p. 3)". */
  entreParenteses?: true;
  /** A nota da obra original de um apud, no autor e data: a chamada fica no texto, e a nota é só da original. */
  daOriginal?: true;
  /** A expressão latina candidata (14d-2), por cima de `pedacos`. */
  latina?: LatinaDaNota;
  /** O número no capítulo, quando a numeração recomeça a cada capítulo (14d-2); `numero` continua o da conta toda. */
  mostrado?: number;
}

/** O número que a nota mostra no editor: o do capítulo, quando a numeração recomeça nele (14d-2). */
export const numeroQueSai = (nota: NotaMontada): number | undefined => nota.mostrado ?? nota.numero;

/**
 * A nota como sai, para o rótulo e o cartão: com a latina (14d-2), ela e a
 * forma de sempre, que sai quando a nota de que a latina depende está em
 * outra página ("Ibid., p. 5; em outra página: SILVA, 2020, p. 5").
 */
export function textoDaNotaComALatina(nota: NotaMontada, referencias?: ReferenciasDasNotas): string {
  const deSempre = notaNoRotulo(pedacosDaNota(nota, referencias));
  const latina = latinaSemOPonto(nota);
  return latina ? `${latina.map((p) => p.texto).join("")}; em outra página: ${deSempre}` : deSempre;
}

/** A referência completa de uma obra, como sai na lista, pelo código. */
export type ReferenciasDasNotas = (id: string) => PedacoDaLista[] | undefined;

const daLista = (p: Pedaco): PedacoDaLista => ({
  texto: p.texto,
  ...(p.formula !== undefined ? { formula: p.formula } : {}),
  ...(p.italico ? { italico: true as const } : {}),
  ...(p.negrito ? { negrito: true as const } : {}),
  ...(p.versalete ? { versalete: true as const } : {}),
  ...(p.sobrescrito ? { sobrescrito: true as const } : {}),
  ...(p.subscrito ? { subscrito: true as const } : {}),
});

const semOPontoFinal = (pedacos: PedacoDaLista[]): PedacoDaLista[] => {
  const ultimo = pedacos[pedacos.length - 1];
  if (!ultimo || ultimo.formula !== undefined || !/\.\s*$/.test(ultimo.texto)) return pedacos;
  return [...pedacos.slice(0, -1), { ...ultimo, texto: ultimo.texto.replace(/\.\s*$/, "") }];
};

/**
 * O conteúdo de uma nota, com as referências completas no lugar (sem elas, a
 * forma curta). Na nota numerada, com o ponto final; no lugar da citação, sem
 * ele (quem escreve põe a pontuação) e, depois do nome da narrativa, entre
 * parênteses. A referência seguida de pontuação ("; SILVA, 2020") perde o
 * ponto dela.
 */
export function pedacosDaNota(
  nota: Pick<NotaMontada, "numero" | "pedacos" | "entreParenteses">,
  referencias?: ReferenciasDasNotas,
  numeroDeOutraNota?: (n: number) => PedacoDaLista,
): PedacoDaLista[] {
  const saida: PedacoDaLista[] = [];
  nota.pedacos.forEach((p, i) => {
    if (ehNumeroDeOutraNota(p)) {
      saida.push(numeroDeOutraNota ? numeroDeOutraNota(p.nota) : { texto: String(p.mostrado ?? p.nota) });
      return;
    }
    if (ehTextoDaNota(p)) {
      if (p.texto) saida.push(daLista(p));
      return;
    }
    const pronta = referencias?.(p.referencia) ?? p.curta.map(daLista);
    const seguinte = nota.pedacos[i + 1];
    const antesDePontuacao = seguinte && ehTextoDaNota(seguinte) && /^[.,;:]/.test(seguinte.texto);
    saida.push(...(antesDePontuacao ? semOPontoFinal(pronta) : pronta));
  });
  const ultimo = nota.pedacos[nota.pedacos.length - 1];
  if (nota.numero === undefined) {
    const conteudo = ultimo && ehReferenciaNaNota(ultimo) ? semOPontoFinal(saida) : saida;
    return nota.entreParenteses ? [{ texto: " (" }, ...conteudo, { texto: ")" }] : conteudo;
  }
  const fim = saida[saida.length - 1];
  if (fim && (fim.formula !== undefined || !/[.?!]\s*$/.test(fim.texto))) saida.push({ texto: "." });
  return saida;
}

/** A latina sem o ponto final que a nota põe ("Ibid., p. 5"; o "Ibid." sozinho fica com o dele), para juntar a outro texto. */
function latinaSemOPonto(nota: NotaMontada): PedacoDaLista[] | undefined {
  return nota.latina ? pedacosDaNota({ pedacos: nota.latina.pedacos }) : undefined;
}

/** O conteúdo da latina de uma nota (14d-2), com o ponto final, como a nota de sempre. */
export function pedacosDaLatina(nota: NotaMontada): PedacoDaLista[] | undefined {
  return nota.latina ? pedacosDaNota({ numero: nota.numero, pedacos: nota.latina.pedacos }) : undefined;
}

/** O conteúdo de uma nota sem as referências completas (com a forma curta no lugar delas): o texto "automático" da citação à mão. */
export function notaSemAsReferencias(nota: NotaMontada): Pedaco[] {
  return notaSemOsEnderecos(nota);
}

/** O conteúdo da nota como texto da tela: sem os endereços das referências (a tela não os usa). */
function notaSemOsEnderecos(nota: NotaMontada, referencias?: ReferenciasDasNotas): Pedaco[] {
  return pedacosDaNota(nota, referencias).map((p) => {
    const { endereco: _e, sublinhado: _s, ...resto } = p;
    return resto;
  });
}

/**
 * A citação com a nota do Apud, para as prévias das janelas (o "Na norma:"):
 * o que fica no texto, o número e, entre parênteses, a nota (com a forma curta
 * no lugar da referência completa): "Silva¹ (nota: SILVA, 2020. p. 15.)".
 * Sem nota, só a chamada.
 */
export function chamadaComANota(m: { pedacos: Pedaco[]; nota?: NotaMontada }, referencias?: ReferenciasDasNotas): Pedaco[] {
  if (!m.nota) return m.pedacos;
  // Na primeira vez da obra (14e), com a referência completa já montada pelo processador, é ela que a nota mostra.
  const conteudo = referencias ? notaSemOsEnderecos(m.nota, referencias) : notaSemAsReferencias(m.nota);
  if (m.nota.numero === undefined) return [...m.pedacos, ...conteudo];
  const latina = latinaSemOPonto(m.nota);
  const comALatina = latina ? [...latina.map(({ endereco: _e, sublinhado: _s, ...p }) => p), { texto: "; em outra página: " }] : [];
  return [...m.pedacos, { texto: String(numeroQueSai(m.nota)), sobrescrito: true }, { texto: " (nota: " }, ...comALatina, ...conteudo, { texto: ")" }];
}

/** O texto de uma nota no rótulo da citação, para quem não vê a tela: sem o ponto final (o rótulo continua com ". Enter para editar"). */
export const notaNoRotulo = (pedacos: ReadonlyArray<{ texto: string }>): string =>
  pedacos
    .map((p) => p.texto)
    .join("")
    .replace(/\.\s*$/, "");
