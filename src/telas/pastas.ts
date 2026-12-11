// As pastas dos trabalhos (parte 4b-2): só a conta, sem tela. Uma pasta é uma
// pasta de verdade dentro de Documentos\Apud, de um nível só; o arquivo de um
// trabalho dentro dela se chama "Pasta/Trabalho.apud". A tela (Painel.tsx)
// apenas desenha isto.

import { partesDoArquivo, type ArquivoNaPasta } from "../arquivos/armazenamento";
import { lerArquivo, lerArquivoSemDerrubar, type Leitura, type Trabalho } from "../arquivos/formato";

/** Um trabalho na lista do Painel: o trabalho lido, ou o motivo de não abrir. */
export interface LinhaDoPainel {
  arquivo: string;
  modificado: number;
  trabalho?: Trabalho;
  erro?: string;
}

/**
 * Os trabalhos da pasta, lidos um por um (R0c-4, B-D20): o que não abre aparece com o aviso dele, e os outros
 * aparecem normalmente. Antes, um arquivo cuja leitura lançava um erro trocava a lista inteira por "Não consegui
 * ler a pasta dos trabalhos".
 */
export function linhasDaPasta(lista: readonly ArquivoNaPasta[], ler: (texto: string) => Leitura = lerArquivo): LinhaDoPainel[] {
  return lista.map((a) => {
    if (a.erro !== undefined || a.conteudo === undefined) return { arquivo: a.arquivo, modificado: a.modificado, erro: a.erro };
    const r = lerArquivoSemDerrubar(a.conteudo, ler);
    return r.ok ? { arquivo: a.arquivo, modificado: a.modificado, trabalho: r.trabalho } : { arquivo: a.arquivo, modificado: a.modificado, erro: r.erro };
  });
}

/** O nome que o Apud reserva para a pasta dos modelos (dentro da dos trabalhos). */
export const PASTA_DOS_MODELOS = "Modelos";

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
 * o nome da pasta dos modelos, nome repetido), ou `undefined`. `atual`: a pasta
 * que está sendo renomeada, que pode ficar com o mesmo nome (mudando só as
 * maiúsculas).
 */
export function problemaDoNomeDaPasta(nome: string, pastas: string[], atual?: string): string | undefined {
  const limpo = nomeLimpoDaPasta(nome);
  if (!limpo) return "Escreva um nome para a pasta.";
  if (/[<>:"/\\|?*\u0000-\u001f]/.test(limpo)) return "O nome não pode ter < > : \" / \\ | ? *";
  if (/^\.+$|^\.|[. ]$/.test(limpo)) return "O nome não pode começar nem terminar com ponto.";
  if (limpo.toLowerCase() === PASTA_DOS_MODELOS.toLowerCase()) return "“Modelos” é o nome da pasta dos modelos. Escolha outro.";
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
