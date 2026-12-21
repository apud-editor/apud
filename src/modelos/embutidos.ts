// Os modelos que vêm dentro do programa (pasta modelos/ do repositório) e os
// estilos CSL das listas de referências. O Vite junta os arquivos de texto na
// montagem; o Apud os confere ao abrir.

import { conferirModelos, type ResultadoDaConferencia } from "./conferir";
import { valorEfetivo } from "./herdar";
import { normaDoTrabalho, type NormaDoTrabalho } from "./norma";
import { perfilDeCitacoes } from "./ponte";
import type { PerfilResolvido } from "../perfis/tipos";
import type { ModeloResolvido } from "./tipos";

// Dentro de funções: o Vite troca as duas chamadas pelos textos na montagem, e
// um script fora do Vite (tsx) pode importar este arquivo sem que elas rodem.
const textos = () => import.meta.glob("../../modelos/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const estilos = () => import.meta.glob("../../modelos/estilos/*.csl", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

const comoArquivos = (m: Record<string, string>) => Object.entries(m).map(([caminho, conteudo]) => ({ nome: caminho.split("/").pop()!, conteudo }));

let cache: ResultadoDaConferencia[] | null = null;
function conferidos(): ResultadoDaConferencia[] {
  if (!cache) cache = conferirModelos(comoArquivos(textos()));
  return cache;
}

/** As normas que vêm no programa, para a escolha da norma do trabalho ("ABNT", "APA"): os modelos que herdam do Em branco. */
export function normasEmbutidas(): string[] {
  return conferidos().flatMap((r) => (r.resolvido && r.resolvido.cadeia.length === 2 ? [r.resolvido.identificacao.nome] : []));
}

/**
 * Os modelos que vêm no Apud para usar num trabalho (4b-1): as normas, na
 * ordem dos arquivos. O Em branco fica de fora: ele não escolhe o estilo das
 * referências, e um trabalho não monta sem um (a 4b-4 o oferece como base de
 * um modelo novo, junto com o estilo).
 */
export function modelosDoApud(): ModeloResolvido[] {
  return conferidos().flatMap((r) => (r.resolvido && r.resolvido.cadeia.length === 2 ? [r.resolvido] : []));
}

/** Os textos dos modelos que vêm no Apud (modelos/*.txt), para conferir os da pessoa junto (4a-2, modelos/da-pessoa.ts). */
export function textosDosModelos() {
  return comoArquivos(textos());
}

/** Os estilos CSL das listas de referências (até a etapa 5). */
export function estilosEmbutidos() {
  return comoArquivos(estilos());
}

/** O modelo de uma norma embutida, sem as escolhas do trabalho: o padrão da norma. */
export function modeloEmbutido(nome: string): ModeloResolvido {
  const r = conferidos().find((x) => x.resolvido?.identificacao.nome === nome);
  if (!r?.resolvido) throw new Error(`o programa não tem o modelo ${nome}`);
  return r.resolvido;
}

/**
 * O modelo que vem no Apud com esse nome (o Em branco, a ABNT, a APA), ou
 * undefined. Fora do Vite (num script), os modelos não estão embutidos: undefined.
 */
export function modeloEmbutidoSeHouver(nome: string): ModeloResolvido | undefined {
  try {
    return conferidos().find((x) => x.resolvido?.identificacao.nome === nome)?.resolvido ?? undefined;
  } catch {
    return undefined;
  }
}

/** As regras de citação de uma norma embutida, sem as escolhas do trabalho (para as Escolhas do autor). */
export function perfilEmbutido(nome: string): PerfilResolvido {
  return perfilDeCitacoes(modeloEmbutido(nome));
}

/** A norma de um trabalho, pelo nome do modelo ("ABNT", "APA"), com as escolhas que o trabalho guarda para ela. */
export function normaEmbutida(nome: string, ajustes: Record<string, string> = {}, idioma?: string): NormaDoTrabalho {
  return normaDoTrabalho(modeloEmbutido(nome), comoArquivos(estilos()), ajustes, idioma);
}

/** O texto de uma propriedade do modelo, para as telas (ex.: a fonte do texto, para o aviso de fonte faltando). */
export function textoNoModelo(modelo: ModeloResolvido, elemento: string, propriedade: string): string | undefined {
  return valorEfetivo(modelo, elemento, propriedade)?.texto;
}
