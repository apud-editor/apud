// As contas da tela Biblioteca (R6j; desenho R3c e R4b-3): onde cada obra é usada (com o arquivo, para abrir o
// trabalho), o filtro ("Trabalho: todos", um trabalho, "Sem trabalho", "Repetidas"), as obras que parecem a mesma, os
// dados da obra que fica ao Juntar e as frases de apagar. Só funções puras, sem tela.

import type { Biblioteca, ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { codigoNaBiblioteca, obraDaBiblioteca } from "../../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import { marcasDaObra } from "../../biblioteca/mesma-obra";
import { ehInstituicao, type Referencia } from "../../documento/modelo";
import { FORMA_DO_CAMPO } from "../../documento/titulo-com-forma";
import { simplificar } from "../../referencias/lista";

/** Um trabalho que usa a obra: o arquivo (para abrir) e o nome que a pessoa vê. */
export interface UsoDaObra {
  arquivo: string;
  nome: string;
}

/** Onde cada obra da biblioteca é usada, pelo código dela; os trabalhos em ordem de nome. */
export function usoDasObras(b: Biblioteca, trabalhos: readonly TrabalhoDaPasta[]): Map<string, UsoDaObra[]> {
  const saida = new Map<string, Map<string, UsoDaObra>>();
  for (const t of trabalhos) {
    for (const r of t.referencias) {
      const codigo = codigoNaBiblioteca(b, t.criadoEm, r);
      if (!codigo || !obraDaBiblioteca(b, codigo)) continue;
      if (!saida.has(codigo)) saida.set(codigo, new Map());
      saida.get(codigo)!.set(t.arquivo, { arquivo: t.arquivo, nome: t.nome });
    }
  }
  return new Map([...saida].map(([c, usos]) => [c, [...usos.values()].sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"))]));
}

/** "Usada em": o nome do trabalho, "2 trabalhos", ou nada. */
export function usadaEmNaLista(usos: readonly UsoDaObra[] | undefined): string {
  if (!usos || usos.length === 0) return "";
  return usos.length === 1 ? usos[0].nome : `${usos.length} trabalhos`;
}

const sobrenomeDe = (r: Referencia) => {
  const a = r.autores[0];
  return a ? (ehInstituicao(a) ? a.instituicao : a.sobrenome) : "";
};

/**
 * O que faz duas obras parecerem a mesma para o filtro "Repetidas": a regra do Apud para "a mesma obra" (o DOI, o ISBN
 * com o volume, o endereço, ou o tipo, o título, o primeiro autor e o ano; `marcasDaObra`) ou, mais solta, o mesmo
 * primeiro autor, ano e volume, com um título que começa pelo outro (um subtítulo a mais, um ponto a menos). Volumes
 * diferentes nunca se juntam.
 */
const tituloParaComparar = (r: Referencia) => simplificar([r.titulo, r.subtitulo].filter(Boolean).join(" ")).replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
const volumeParaComparar = (r: Referencia) => simplificar(r.volume ?? "").replace(/^(volume|vol|v)\.?\s*/, "");
const chaveSolta = (r: Referencia) => `${simplificar(sobrenomeDe(r))}|${r.data?.ano ?? r.dataIncerta ?? ""}|${volumeParaComparar(r)}`;
const umComecaPeloOutro = (a: string, b: string) => !!a && !!b && (a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `));

/** As obras repetidas, em grupos (cada grupo com duas ou mais), na ordem da biblioteca. */
export function gruposDeRepetidas(b: Biblioteca): ObraDaBiblioteca[][] {
  const pai = b.obras.map((_, i) => i);
  const raiz = (i: number): number => (pai[i] === i ? i : (pai[i] = raiz(pai[i])));
  const unir = (i: number, j: number) => (pai[raiz(i)] = raiz(j));
  const dono = new Map<string, number>();
  const porChave = new Map<string, number[]>();
  b.obras.forEach((o, i) => {
    for (const m of marcasDaObra(o.obra)) {
      const j = dono.get(m);
      if (j === undefined) dono.set(m, i);
      else unir(i, j);
    }
    const chave = chaveSolta(o.obra);
    porChave.set(chave, [...(porChave.get(chave) ?? []), i]);
  });
  for (const indices of porChave.values()) {
    for (let x = 0; x < indices.length; x++)
      for (let y = x + 1; y < indices.length; y++)
        if (umComecaPeloOutro(tituloParaComparar(b.obras[indices[x]].obra), tituloParaComparar(b.obras[indices[y]].obra))) unir(indices[x], indices[y]);
  }
  const grupos = new Map<number, ObraDaBiblioteca[]>();
  b.obras.forEach((o, i) => grupos.set(raiz(i), [...(grupos.get(raiz(i)) ?? []), o]));
  return [...grupos.values()].filter((g) => g.length > 1);
}

/** O filtro da lista: um por vez (R15g). */
export type FiltroDaBiblioteca =
  | { tipo: "todas" }
  | { tipo: "etiqueta"; codigo: string; nome: string }
  | { tipo: "trabalho"; arquivo: string; nome: string }
  | { tipo: "com-anotacoes" }
  | { tipo: "faltam" }
  | { tipo: "sem-etiqueta" }
  | { tipo: "sem-trabalho" }
  | { tipo: "repetidas" };

/** O nome do filtro escolhido, ao lado da busca; vazio sem filtro. */
export function nomeDoFiltro(f: FiltroDaBiblioteca): string {
  switch (f.tipo) {
    case "etiqueta":
    case "trabalho":
      return f.nome;
    case "com-anotacoes":
      return "Com anotações";
    case "faltam":
      return "Faltam dados";
    case "sem-etiqueta":
      return "Sem etiqueta";
    case "sem-trabalho":
      return "Sem trabalho";
    case "repetidas":
      return "Repetidas";
    default:
      return "";
  }
}

/** O que os filtros de anotações, etiquetas e dados precisam saber, pelo código da obra. */
export interface SobreAsObras {
  /** Quantas anotações cada obra tem (só as que têm). */
  anotacoes?: ReadonlyMap<string, number>;
  faltam?: ReadonlyMap<string, unknown>;
  /** Os códigos das etiquetas de cada obra. */
  etiquetas?: Readonly<Record<string, readonly string[]>>;
}

/**
 * As obras que o filtro deixa passar. Com "Repetidas", cada grupo fica junto (na ordem do primeiro da lista dada) e a
 * busca e a ordem valem dentro dele; sem uso conhecido (os trabalhos ainda não foram lidos), "Sem trabalho" e o filtro
 * por trabalho não mostram nada.
 */
export function filtrarAsObras(obras: readonly ObraDaBiblioteca[], filtro: FiltroDaBiblioteca, uso: ReadonlyMap<string, readonly UsoDaObra[]> | null, repetidas: readonly ObraDaBiblioteca[][], sobre: SobreAsObras = {}): ObraDaBiblioteca[] {
  switch (filtro.tipo) {
    case "todas":
      return [...obras];
    case "repetidas": {
      const grupoDe = new Map<string, number>();
      repetidas.forEach((g, i) => g.forEach((o) => grupoDe.set(o.codigo, i)));
      const ordemDosGrupos: number[] = [];
      for (const o of obras) {
        const g = grupoDe.get(o.codigo);
        if (g !== undefined && !ordemDosGrupos.includes(g)) ordemDosGrupos.push(g);
      }
      return ordemDosGrupos.flatMap((g) => obras.filter((o) => grupoDe.get(o.codigo) === g));
    }
    case "com-anotacoes":
      return obras.filter((o) => sobre.anotacoes?.get(o.codigo));
    case "faltam":
      return obras.filter((o) => sobre.faltam?.has(o.codigo));
    case "etiqueta":
      return obras.filter((o) => sobre.etiquetas?.[o.codigo]?.includes(filtro.codigo));
    case "sem-etiqueta":
      return obras.filter((o) => !sobre.etiquetas?.[o.codigo]?.length);
    case "sem-trabalho":
      return uso ? obras.filter((o) => !uso.get(o.codigo)?.length) : [];
    case "trabalho":
      return uso ? obras.filter((o) => uso.get(o.codigo)?.some((u) => u.arquivo === filtro.arquivo)) : [];
  }
}

/** A repetida de uma obra (a primeira outra do grupo dela), para "Juntar com a repetida…" no ⋯. */
export function repetidaDe(codigo: string, repetidas: readonly ObraDaBiblioteca[][]): ObraDaBiblioteca | undefined {
  const g = repetidas.find((x) => x.some((o) => o.codigo === codigo));
  return g?.find((o) => o.codigo !== codigo);
}

/**
 * Qual das duas fica ao Juntar: a mais usada (menos trabalhos mudam); empatadas, a que entrou primeiro na biblioteca
 * (a ordem da lista).
 */
export function aQueFica(a: ObraDaBiblioteca, b: ObraDaBiblioteca, uso: ReadonlyMap<string, readonly UsoDaObra[]> | null, ordem: readonly ObraDaBiblioteca[]): { fica: ObraDaBiblioteca; sai: ObraDaBiblioteca } {
  const usos = (o: ObraDaBiblioteca) => uso?.get(o.codigo)?.length ?? 0;
  if (usos(a) !== usos(b)) return usos(a) > usos(b) ? { fica: a, sai: b } : { fica: b, sai: a };
  return ordem.indexOf(a) <= ordem.indexOf(b) ? { fica: a, sai: b } : { fica: b, sai: a };
}

/** Os dados da obra que fica: os dela, com os campos em que a pessoa escolheu o valor da outra. */
export function dadosJuntados(fica: Referencia, sai: Referencia, daQueSai: Iterable<string>): Referencia {
  const saida = structuredClone(fica) as unknown as Record<string, unknown>;
  const outra = sai as unknown as Record<string, unknown>;
  for (const campo of daQueSai) {
    if (campo === "id" || campo === "biblioteca") continue;
    if (outra[campo] === undefined) delete saida[campo];
    else saida[campo] = structuredClone(outra[campo]);
    // A aparência do título (R27e-3) vai com ele.
    if (campo === "titulo" || campo === "subtitulo") saida[FORMA_DO_CAMPO[campo]] = structuredClone(outra[FORMA_DO_CAMPO[campo]]);
  }
  return saida as unknown as Referencia;
}

/** Quantos trabalhos passam a usar a obra que fica (os que usavam qualquer uma das duas, sem repetir). */
export function trabalhosDaJuntada(uso: ReadonlyMap<string, readonly UsoDaObra[]> | null, codigos: readonly string[]): number {
  if (!uso) return 0;
  return new Set(codigos.flatMap((c) => (uso.get(c) ?? []).map((u) => u.arquivo))).size;
}

/** A frase do pé da janela Juntar. */
export function fraseDaJuntada(trabalhos: number): string {
  if (trabalhos === 0) return "Não dá para desfazer.";
  return `${trabalhos === 1 ? "O trabalho passa" : `Os ${trabalhos} trabalhos passam`} a usar esta obra. Não dá para desfazer.`;
}

const listaDeNomes = (nomes: readonly string[]) => (nomes.length <= 1 ? nomes.join("") : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`);

/**
 * O que a confirmação de apagar diz sobre os trabalhos (M-45): nenhum usa; ou quais usam e que eles ficam com a cópia,
 * "só neste trabalho". Sem ler os trabalhos, diz isso.
 */
export function fraseDeApagar(usos: readonly UsoDaObra[] | undefined, lidos: boolean, varias = false): string {
  const a = varias ? "estas obras" : "esta obra";
  if (!lidos) return `Não consegui ler os trabalhos. Um trabalho que use ${a} fica com uma cópia, só nele.`;
  if (!usos || usos.length === 0) return varias ? "Nenhum trabalho usa estas obras." : "Nenhum trabalho usa esta obra.";
  const nomes = usos.map((u) => `“${u.nome}”`);
  if (usos.length === 1) return `${nomes[0]} usa ${a} e fica com uma cópia dela, só nele.`;
  return `${listaDeNomes(nomes)} usam ${a} e ficam com uma cópia, só em cada um.`;
}
