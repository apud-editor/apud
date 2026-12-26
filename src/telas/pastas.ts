// As pastas dos trabalhos (parte 4b-2): só a conta, sem tela. Uma pasta é uma
// pasta de verdade dentro de Documentos\Apud, de um nível só; o arquivo de um
// trabalho dentro dela se chama "Pasta/Trabalho.apud". A tela (Painel.tsx)
// apenas desenha isto.

import { partesDoArquivo } from "../arquivos/armazenamento";

// A lista dos trabalhos (lida arquivo por arquivo, e só o que mudou) está em src/arquivos/lista-dos-trabalhos.ts (R0c-12).
export type { LinhaDoPainel } from "../arquivos/lista-dos-trabalhos";

/** O nome que o Apud reserva para a pasta dos modelos (até a R3g-3, dentro da dos trabalhos; continua reservado). */
export const PASTA_DOS_MODELOS = "Modelos";

/**
 * O nome da subpasta do Apud (R3g-3), dentro da dos trabalhos: a biblioteca, os modelos e as cópias de segurança. O
 * programa não a mostra entre as pastas da pessoa (src-tauri/arquivos, `lugares`), e uma pasta nova não pode ter o nome dela.
 */
export const PASTA_DO_APUD = "Arquivos do Apud";

/** O que a conta precisa de um trabalho da lista: só o nome do arquivo. */
interface ComArquivo {
  arquivo: string;
}

/** Os trabalhos de uma pasta, ou, com `null`, os que não estão em nenhuma. */
export function trabalhosDaPasta<T extends ComArquivo>(linhas: T[], pasta: string | null): T[] {
  return linhas.filter((l) => partesDoArquivo(l.arquivo).pasta === pasta);
}

export interface PastaComContagem {
  pasta: string;
  quantos: number;
}

/** Cada pasta com o número de trabalhos que tem (as vazias também). */
export function contagemDasPastas(linhas: ComArquivo[], pastas: string[]): PastaComContagem[] {
  return pastas.map((pasta) => ({ pasta, quantos: trabalhosDaPasta(linhas, pasta).length }));
}

/** "1 trabalho", "3 trabalhos", "Nenhum trabalho". */
export function quantosTrabalhos(n: number): string {
  return n === 0 ? "Nenhum trabalho" : n === 1 ? "1 trabalho" : `${n} trabalhos`;
}

/** O nome como o Apud vai guardar: sem espaços de sobra. */
export function nomeLimpoDaPasta(nome: string): string {
  return nome.trim().replace(/\s+/g, " ");
}

/**
 * O que impede o nome de uma pasta (vazio, caractere que o Windows não aceita,
 * o nome da pasta dos modelos ou o da pasta do Apud, nome repetido), ou `undefined`. `atual`: a pasta
 * que está sendo renomeada, que pode ficar com o mesmo nome (mudando só as
 * maiúsculas).
 */
export function problemaDoNomeDaPasta(nome: string, pastas: string[], atual?: string): string | undefined {
  const limpo = nomeLimpoDaPasta(nome);
  if (!limpo) return "Escreva um nome para a pasta.";
  if (/[<>:"/\\|?*\u0000-\u001f]/.test(limpo)) return "O nome não pode ter < > : \" / \\ | ? *";
  if (/^\.+$|^\.|[. ]$/.test(limpo)) return "O nome não pode começar nem terminar com ponto.";
  if (limpo.toLowerCase() === PASTA_DOS_MODELOS.toLowerCase()) return "“Modelos” é o nome da pasta dos modelos. Escolha outro.";
  if (limpo.toLowerCase() === PASTA_DO_APUD.toLowerCase()) return "“Arquivos do Apud” é o nome da pasta do programa. Escolha outro.";
  if (pastas.some((p) => p.toLowerCase() === limpo.toLowerCase() && p !== atual)) return "Já existe uma pasta com esse nome.";
  return undefined;
}

export interface DestinoDoTrabalho {
  /** A pasta de destino, ou `null` para fora de todas. */
  pasta: string | null;
  rotulo: string;
}

/** Para onde um trabalho pode ir: a lista geral (se está numa pasta) e as outras pastas. */
export function destinosDoTrabalho(arquivo: string, pastas: string[]): DestinoDoTrabalho[] {
  const atual = partesDoArquivo(arquivo).pasta;
  const lista: DestinoDoTrabalho[] = [];
  if (atual !== null) lista.push({ pasta: null, rotulo: "Nenhuma pasta (lista geral)" });
  for (const p of pastas) if (p !== atual) lista.push({ pasta: p, rotulo: p });
  return lista;
}

// A pasta aberta no painel, lembrada enquanto o Apud está aberto: quem abre um
// trabalho de dentro de uma pasta e volta, volta para a mesma pasta.
let pastaAbertaNoPainel: string | null = null;

export function pastaLembrada(): string | null {
  return pastaAbertaNoPainel;
}

export function lembrarPasta(pasta: string | null): void {
  pastaAbertaNoPainel = pasta;
}

// Com uma busca escrita na tela Trabalhos, o que está marcado é "Todos os trabalhos" (R21): a pasta aberta continua
// lembrada (limpar volta para ela), mas o trabalho novo nasce fora das pastas.
let buscaEscrita = false;

export function marcarABusca(escrita: boolean): void {
  buscaEscrita = escrita;
}

/** A pasta onde o trabalho novo nasce: a marcada na tela Trabalhos. */
export function pastaDoTrabalhoNovo(): string | null {
  return buscaEscrita ? null : pastaAbertaNoPainel;
}
