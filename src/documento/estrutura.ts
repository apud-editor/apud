// A estrutura do trabalho (a barra da esquerda do editor): os títulos, como a
// pessoa escreveu, e a lista de referências, onde ela pôs. Desde a etapa 2 da
// v2, o modelo pode numerar os títulos sozinho (o número vem de
// modelos/titulos.ts); com a numeração desligada, o número é o que a pessoa
// escreveu ("1.1 Contexto").

import { textoSimples, type Bloco, type ListaDoIndice, type NivelDeTitulo } from "./modelo";
import { letrasDasPartes, parteDeCadaBloco } from "./partes";

export interface EntradaDaEstrutura {
  /** Posição do título (ou da lista de referências) na lista de blocos. */
  indice: number;
  nivel: NivelDeTitulo;
  texto: string;
  /** É a lista de referências: o texto (título) vem da norma. */
  referencias?: boolean;
  /** É o divisor de um apêndice ou anexo (etapa 3g): o texto é o título dele; a letra é do Apud. */
  parte?: { tipo: "apendice" | "anexo"; letra: string; quantas: number };
  /** É o glossário: o texto (título) vem da norma. */
  glossario?: boolean;
  /** É o índice remissivo (3n-2b): o título vem do modelo, pela lista que o bloco monta. */
  indiceRemissivo?: ListaDoIndice;
  /** É um título de dentro de um apêndice ou anexo: sem número do Apud e fora do sumário. */
  dentroDeParte?: boolean;
}

export function estrutura(blocos: Bloco[]): EntradaDaEstrutura[] {
  const saida: EntradaDaEstrutura[] = [];
  const partes = parteDeCadaBloco(blocos);
  const letras = letrasDasPartes(blocos);
  blocos.forEach((b, indice) => {
    if (b.tipo === "titulo") saida.push({ indice, nivel: b.nivel, texto: textoSimples(b.trechos).trim(), ...(partes[indice] ? { dentroDeParte: true } : {}) });
    if (b.tipo === "referencias") saida.push({ indice, nivel: 1, texto: "", referencias: true });
    if (b.tipo === "apendice" || b.tipo === "anexo") saida.push({ indice, nivel: 1, texto: textoSimples(b.trechos).trim(), parte: { tipo: b.tipo, ...letras.get(b)! } });
    if (b.tipo === "glossario") saida.push({ indice, nivel: 1, texto: "", glossario: true });
    if (b.tipo === "indice") saida.push({ indice, nivel: 1, texto: "", indiceRemissivo: b.lista });
  });
  return saida;
}

/**
 * Separa o número que a pessoa escreveu no começo do título: "1.1 Contexto"
 * vira { numero: "1.1", resto: "Contexto" }. Sem número, numero fica vazio.
 * Aceita "1", "1.1", "2.3.1" e também com ponto no fim ("1.").
 */
export function separarNumero(texto: string): { numero: string; resto: string } {
  const m = texto.match(/^\s*(\d+(?:\.\d+)*\.?)\s+(?=\S)/);
  return m ? { numero: m[1], resto: texto.slice(m[0].length) } : { numero: "", resto: texto };
}

/** Os números que podem vir depois de `atual` (o último número escrito): o próximo irmão em cada nível ou o primeiro filho. */
function numerosPossiveis(atual: number[]): string[] {
  if (atual.length === 0) return ["1"];
  const lista: string[] = [];
  for (let i = atual.length; i >= 1; i--) lista.push([...atual.slice(0, i - 1), atual[i - 1] + 1].join("."));
  lista.push([...atual, 1].join("."));
  return lista;
}

/**
 * Confere se os números que a pessoa escreveu nos títulos seguem a ordem (1, 1.1, 1.2, 2…).
 * Devolve o aviso de cada título fora de ordem, pelo índice do bloco. Título sem número é
 * ignorado. Só para os títulos que o Apud não numera sozinho. Depois de um número fora de ordem, a conferência
 * segue dele, para um engano só gerar um aviso.
 */
export function avisosDeNumeracao(titulos: EntradaDaEstrutura[]): Map<number, string> {
  const avisos = new Map<number, string>();
  let atual: number[] = [];
  for (const t of titulos) {
    // A lista de referências, o glossário, as partes e os títulos de dentro delas não entram na conta do 1, 1.1, 2…
    if (t.referencias || t.glossario || t.parte || t.dentroDeParte) continue;
    const { numero } = separarNumero(t.texto);
    if (!numero) continue;
    const partes = numero.replace(/\.$/, "").split(".").map(Number);
    const possiveis = numerosPossiveis(atual);
    if (!possiveis.includes(partes.join("."))) {
      const dito = possiveis.slice(0, 3).join(", ").replace(/, ([^,]*)$/, " ou $1");
      avisos.set(
        t.indice,
        atual.length === 0
          ? `O primeiro título numerado deveria ser o 1, e não o ${partes.join(".")}.`
          : `O número ${partes.join(".")} está fora de ordem: depois do ${atual.join(".")} viria ${dito}.`,
      );
    }
    atual = partes;
  }
  return avisos;
}

/** O que a Estrutura precisa saber do número automático de um título. */
export interface NumeroAutomatico {
  numero?: string;
  /** O nível de cima que faltou (o número saiu com zero, como 1.0.1). */
  nivelPulado?: number;
}

/**
 * Os avisos da Estrutura. Nos títulos que o Apud numera, avisa o nível pulado
 * (o número sai com zero); nos outros, confere os números escritos à mão
 * (avisosDeNumeracao). `numeradoPeloApud` diz quais títulos o modelo numera.
 */
export function avisosDosTitulos(
  titulos: EntradaDaEstrutura[],
  automaticos: Map<number, NumeroAutomatico>,
  numeradoPeloApud: (t: EntradaDaEstrutura) => boolean,
): Map<number, string> {
  const avisos = avisosDeNumeracao(titulos.filter((t) => !numeradoPeloApud(t)));
  for (const t of titulos) {
    const a = automaticos.get(t.indice);
    if (a?.numero && a.nivelPulado) {
      avisos.set(t.indice, `Este título é de nível ${t.nivel}, mas falta um título de nível ${a.nivelPulado} antes dele: o número sai ${a.numero}.`);
    }
  }
  return avisos;
}
