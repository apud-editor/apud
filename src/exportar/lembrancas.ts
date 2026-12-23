// O que o Apud lembra do Exportar (R3e, M-54; pendência 10 do grupo "Etapa 6"; R6g): por trabalho, a pasta onde se exportou
// por último e o último arquivo exportado de cada formato, com a hora. São dados deste computador (um caminho de pasta não
// vale em outro): moram com as preferências do programa, no armazenamento do navegador do programa, como o último formato
// (preferencia.ts) e a vista da tela Trabalhos. Nada disto entra no .apud, e o formato dos trabalhos não muda.
// O trabalho é achado pelo nome do arquivo dele (como em trabalhos/lembrancas.ts); renomear ou mover o trabalho no Apud leva
// a lembrança junto (`lembrancaDeExportarMovida`).

import type { FormatoDeExportacao } from "./formatos";

export const CHAVE_DAS_EXPORTACOES = "apud:exportar-lembrancas";

/** O último arquivo exportado num formato: onde ficou e quando (em ms). */
export interface ExportadoUmaVez {
  caminho: string;
  quando: number;
}

/** O que se lembra de um trabalho. */
export interface LembrancaDoTrabalho {
  /** A pasta da última exportação, de qualquer formato: a "Salvar como" começa nela. */
  pasta?: string;
  ultimo: Partial<Record<FormatoDeExportacao, ExportadoUmaVez>>;
}

interface Armazem {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

const FORMATOS: readonly FormatoDeExportacao[] = ["pdf", "docx", "md", "pdfa"];

function armazemPadrao(): Armazem | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** A pasta de um caminho do Windows ("C:\\Trabalhos\\a.pdf") ou de outro sistema ("/home/a.pdf"); vazio se o caminho não tem pasta. */
export function pastaDoCaminho(caminho: string): string {
  const i = Math.max(caminho.lastIndexOf("\\"), caminho.lastIndexOf("/"));
  return i > 0 ? caminho.slice(0, i) : "";
}

/** O nome do arquivo, sem a pasta. */
export function nomeDoCaminho(caminho: string): string {
  return caminho.slice(Math.max(caminho.lastIndexOf("\\"), caminho.lastIndexOf("/")) + 1);
}

function lerTudo(armazem: Armazem | null): Record<string, LembrancaDoTrabalho> {
  try {
    const bruto = armazem?.getItem(CHAVE_DAS_EXPORTACOES);
    if (!bruto) return {};
    const o = JSON.parse(bruto) as Record<string, unknown>;
    if (!o || typeof o !== "object" || Array.isArray(o)) return {};
    const saida: Record<string, LembrancaDoTrabalho> = {};
    for (const [arquivo, v] of Object.entries(o)) {
      const l = limpar(v);
      if (l) saida[arquivo] = l;
    }
    return saida;
  } catch {
    return {};
  }
}

/** Uma lembrança lida do armazenamento: o que está torto é ignorado, e uma lembrança vazia some. */
function limpar(v: unknown): LembrancaDoTrabalho | null {
  if (!v || typeof v !== "object") return null;
  const o = v as { pasta?: unknown; ultimo?: unknown };
  const ultimo: LembrancaDoTrabalho["ultimo"] = {};
  if (o.ultimo && typeof o.ultimo === "object") {
    for (const f of FORMATOS) {
      const u = (o.ultimo as Record<string, unknown>)[f] as { caminho?: unknown; quando?: unknown } | undefined;
      if (u && typeof u.caminho === "string" && u.caminho && typeof u.quando === "number" && Number.isFinite(u.quando)) ultimo[f] = { caminho: u.caminho, quando: u.quando };
    }
  }
  const pasta = typeof o.pasta === "string" && o.pasta ? o.pasta : undefined;
  if (!pasta && !Object.keys(ultimo).length) return null;
  return { ...(pasta ? { pasta } : {}), ultimo };
}

function gravarTudo(tudo: Record<string, LembrancaDoTrabalho>, armazem: Armazem | null) {
  try {
    armazem?.setItem(CHAVE_DAS_EXPORTACOES, JSON.stringify(tudo));
  } catch {
    // o computador recusou: a lembrança vale até fechar o programa
  }
}

/** O que se lembra do trabalho (nada, na primeira vez). */
export function lerLembrancaDeExportar(arquivo: string, armazem: Armazem | null = armazemPadrao()): LembrancaDoTrabalho {
  return lerTudo(armazem)[arquivo] ?? { ultimo: {} };
}

/** Um arquivo foi exportado agora: vira o último do formato, e a pasta dele a da próxima "Salvar como". */
export function lembrarExportado(arquivo: string, formato: FormatoDeExportacao, caminho: string, quando = Date.now(), armazem: Armazem | null = armazemPadrao()) {
  const tudo = lerTudo(armazem);
  const antes = tudo[arquivo] ?? { ultimo: {} };
  const pasta = pastaDoCaminho(caminho);
  tudo[arquivo] = { ...(pasta ? { pasta } : antes.pasta ? { pasta: antes.pasta } : {}), ultimo: { ...antes.ultimo, [formato]: { caminho, quando } } };
  gravarTudo(tudo, armazem);
}

/** O trabalho mudou de nome ou de pasta no Apud: a lembrança vai junto. */
export function lembrancaDeExportarMovida(de: string, para: string, armazem: Armazem | null = armazemPadrao()) {
  const tudo = lerTudo(armazem);
  if (de === para || (!tudo[de] && !tudo[para])) return;
  // O que se lembrava do nome novo era de um trabalho que não está mais lá (R14d): não passa para este.
  const { [de]: lembranca, [para]: _deOutro, ...resto } = tudo;
  gravarTudo(lembranca ? { ...resto, [para]: lembranca } : resto, armazem);
}
