// A lista "O que o trabalho tem fora da norma" (etapa 3e-3), em funções puras:
// de onde fica cada bloco, em palavras, e o que a tela pode mostrar. A conta é
// a de modelos/fora-da-norma.ts; aqui só se dá nome aos lugares.

import { pecasDe, textoDe } from "../documento/lista";
import { textosDosBlocos, type Documento, type Trecho } from "../documento/modelo";
import type { LugarDoBloco } from "../modelos/fora-da-norma";
import { nomeDoBlocoDaAbertura } from "./abertura";

const NOMES_DAS_FAIXAS = { topo: "parte de cima", meio: "meio", pe: "parte de baixo" } as const;
const NOMES_DOS_BLOCOS = { paragrafo: "Parágrafo", citacaoLonga: "Citação longa", lista: "Lista", figura: "Figura", tabela: "Tabela", referencias: "Lista de referências", quebra: "Quebra de página" } as const;

const soTexto = (trechos: Trecho[]) => trechos.map((t) => ("texto" in t ? t.texto : "")).join("").replace(/\s+/g, " ").trim();
const resumo = (texto: string) => (texto.length > 44 ? `${texto.slice(0, 44).trimEnd()}…` : texto);

/** Em palavras, onde fica o bloco: "Título 2 · Método", "Capa · peça da parte de cima", "Nota 2 do parágrafo «Neste trabalho…»". */
export function descreverLugar(lugar: LugarDoBloco, documento: Documento): string {
  if (lugar.parte === "tituloRepetido") return "Título repetido no começo do texto";
  if (lugar.parte === "abertura" || lugar.parte === "peça") {
    const b = pecasDe(documento)[lugar.bloco];
    const nome = b ? nomeDoBlocoDaAbertura(b) : "Abertura";
    if (lugar.parte === "peça") {
      return `${nome} · peça da ${NOMES_DAS_FAIXAS[lugar.faixa]} (${lugar.peca + 1}ª)`;
    }
    return `Abertura · ${nome}`;
  }
  const b = textoDe(documento)[lugar.bloco];
  if (!b) return "Texto";
  const primeiro = textosDosBlocos([b])[0];
  const texto = primeiro ? resumo(soTexto(primeiro)) : "";
  const nome = b.tipo === "titulo" ? `Título ${b.nivel}` : (NOMES_DOS_BLOCOS as Record<string, string>)[b.tipo] ?? "Bloco";
  const onde = texto ? `${nome} · ${texto}` : nome;
  return lugar.parte === "nota" ? `Nota de rodapé ${lugar.nota + 1} de “${onde}”` : onde;
}

/** Para onde "Ir ao bloco" leva: o bloco do texto (a nota fica nele) ou o da Abertura (a peça fica na folha dela). */
export function paraOndeIr(lugar: LugarDoBloco): { onde: "texto" | "abertura"; bloco: number } {
  return { onde: lugar.parte === "texto" || lugar.parte === "nota" || lugar.parte === "tituloRepetido" ? "texto" : "abertura", bloco: lugar.bloco };
}
