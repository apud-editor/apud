// O que o pop-up "Anotar lendo" guarda neste computador (R15e), sem passar pela janela principal: o que está escrito e ainda não foi
// salvo, a escolha do "Também em" de cada obra e o lugar dele na tela. O rascunho é guardado enquanto a pessoa escreve: fechar ou
// atualizar o programa pode encerrar tudo na hora.

import type { TextoDaAnotacao } from "../modelo";
import { chaveDoAlvo, type AlvoDoPopUp, type AnotacaoMandada, type TrabalhoDoPopUp } from "./conversa";

export interface Rascunho {
  /** O da anotação que ele vai ser: salvar duas vezes nunca cria duas. */
  codigo: string;
  alvo: AlvoDoPopUp;
  tipo: "citacao" | "texto";
  texto: TextoDaAnotacao;
  comentario: TextoDaAnotacao;
  /** O que a pessoa escreveu ou aceitou no campo da página; nulo enquanto vale a da última anotação. */
  pagina: string | null;
  /** Já foi mandado, e não se sabe se ficou guardado. */
  mandado?: AnotacaoMandada;
  /** O que está escrito mudou depois de mandado. */
  mexido?: boolean;
  /** Por que não foi salvo, na última vez. */
  falhou?: string;
}

export interface TambemEm {
  trabalho: TrabalhoDoPopUp;
  marcada: boolean;
}

const CHAVES = { rascunhos: "apud:anotar-lendo:rascunhos", tambem: "apud:anotar-lendo:tambem-em", lugar: "apud:anotar-lendo:lugar", ultimo: "apud:anotar-lendo:ultimo" };

type Armazem = Pick<Storage, "getItem" | "setItem">;
const armazem = (): Armazem | null => {
  try {
    return localStorage;
  } catch {
    return null;
  }
};
function ler<T>(chave: string, serve: (v: unknown) => v is T): T | null {
  try {
    const v: unknown = JSON.parse(armazem()?.getItem(chave) ?? "null");
    return serve(v) ? v : null;
  } catch {
    return null;
  }
}
function gravar(chave: string, valor: unknown) {
  try {
    armazem()?.setItem(chave, JSON.stringify(valor));
  } catch {
    // O computador recusou: vale até fechar.
  }
}
const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const alvoCerto = (v: unknown): v is AlvoDoPopUp =>
  objeto(v) &&
  (v.tipo === "nova" ||
    (v.tipo === "pagina" && typeof v.codigo === "string") ||
    (v.tipo === "trabalho" && objeto(v.trabalho) && typeof v.trabalho.arquivo === "string") ||
    (v.tipo === "obra" && objeto(v.obra) && typeof v.obra.codigo === "string" && objeto(v.obra.nome)));
const rascunhoCerto = (v: unknown): v is Rascunho => objeto(v) && typeof v.codigo === "string" && alvoCerto(v.alvo) && Array.isArray(v.texto) && Array.isArray(v.comentario);

// ---- os rascunhos ----------------------------------------------------------------------------------------------------

const temLetra = (t: TextoDaAnotacao) => t.some((x) => x.texto.trim());
export const temAlgo = (r: Pick<Rascunho, "texto" | "comentario">) => temLetra(r.texto) || temLetra(r.comentario);

export const lerRascunhos = (): Rascunho[] => (ler(CHAVES.rascunhos, (v): v is unknown[] => Array.isArray(v)) ?? []).filter(rascunhoCerto);
/** O que se escreveu ali por último, fora os códigos de `menos` (os que estão sendo salvos agora). */
export const rascunhoDe = (alvo: AlvoDoPopUp, menos?: ReadonlySet<string>) => lerRascunhos().find((r) => chaveDoAlvo(r.alvo) === chaveDoAlvo(alvo) && !menos?.has(r.codigo));
/** Guarda o que está escrito; sem nada escrito, ele sai. No mesmo lugar pode haver mais de um: o que se escreve agora e o que ainda
 * não se sabe se foi salvo. Um nunca tira o outro. */
export function guardarRascunho(r: Rascunho) {
  const outros = lerRascunhos().filter((x) => x.codigo !== r.codigo);
  gravar(CHAVES.rascunhos, temAlgo(r) ? [r, ...outros] : outros);
}
export const tirarRascunho = (codigo: string) => gravar(CHAVES.rascunhos, lerRascunhos().filter((r) => r.codigo !== codigo));

// ---- o "Também em" ---------------------------------------------------------------------------------------------------

const lembrancas = () => ler(CHAVES.tambem, objeto) ?? {};
const tambemCerto = (v: unknown): v is TambemEm => objeto(v) && typeof v.marcada === "boolean" && objeto(v.trabalho) && typeof v.trabalho.arquivo === "string";
export function lembrarTambemEm(obra: string, t: TambemEm) {
  gravar(CHAVES.tambem, { ...lembrancas(), [obra]: t });
}
export function lembradoDaObra(obra: string): TambemEm | null {
  const v = lembrancas()[obra];
  return tambemCerto(v) ? v : null;
}

/**
 * Com que trabalho a caixa vem. `deOnde`: o trabalho de onde o pop-up foi aberto. Vale o que a pessoa já escolheu para esta obra; sem
 * isso, o trabalho de onde se abriu, ou o mexido por último entre os que têm a obra. Nulo: nenhum, e a caixa vem desmarcada.
 */
export function tambemEmDaObra(obra: string, trabalhos: ReadonlyArray<TrabalhoDoPopUp & { temAObra: boolean }>, deOnde: TrabalhoDoPopUp | null): TambemEm | null {
  // O nome e o lugar de hoje: a data de criação acompanha o trabalho que mudou de nome.
  const deHoje = (t: TrabalhoDoPopUp) => trabalhos.find((x) => x.criadoEm === t.criadoEm && x.arquivo === t.arquivo) ?? trabalhos.find((x) => x.criadoEm === t.criadoEm);
  const so = ({ arquivo, criadoEm, nome }: TrabalhoDoPopUp): TrabalhoDoPopUp => ({ arquivo, criadoEm, nome });
  const lembrado = lembradoDaObra(obra);
  const guardado = lembrado && deHoje(lembrado.trabalho);
  if (deOnde) {
    const daqui = deHoje(deOnde) ?? deOnde;
    return { trabalho: so(daqui), marcada: guardado && guardado.criadoEm === daqui.criadoEm && guardado.arquivo === daqui.arquivo ? lembrado!.marcada : true };
  }
  if (lembrado && guardado) return { trabalho: so(guardado), marcada: lembrado.marcada };
  const primeiro = trabalhos.find((t) => t.temAObra);
  return primeiro ? { trabalho: so(primeiro), marcada: true } : null;
}

// ---- o lugar, e onde se anotou por último ----------------------------------------------------------------------------

export interface LugarNaTela {
  x: number;
  y: number;
  /** O canto que fica parado enquanto ele cresce: o da direita, e o de baixo. */
  direita: boolean;
  baixo: boolean;
}
const lugarCerto = (v: unknown): v is LugarNaTela => objeto(v) && Number.isInteger(v.x) && Number.isInteger(v.y) && typeof v.direita === "boolean" && typeof v.baixo === "boolean";
export const lerLugar = () => ler(CHAVES.lugar, lugarCerto);
export const guardarLugar = (l: LugarNaTela) => gravar(CHAVES.lugar, l);

export const lerUltimoAlvo = () => ler(CHAVES.ultimo, alvoCerto);
export const guardarUltimoAlvo = (a: AlvoDoPopUp) => gravar(CHAVES.ultimo, a);
