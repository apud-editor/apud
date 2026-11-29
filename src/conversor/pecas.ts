// As peças da capa e da folha de rosto (etapa 3c): quais saem, em que faixa,
// em que ordem, com que texto e com que forma. Funções puras, usadas pelo PDF
// (typst.ts) e pela tela (telas/abertura.ts), para as duas mostrarem o mesmo.
//
// Onde fica cada coisa:
//   - as faixas de cada folha vêm do modelo ("peças do topo", "peças do meio",
//     "peças do pé"), até a pessoa arrumar a folha: aí ficam no bloco da folha
//     (FolhaMontada.faixas), com a logo e os textos a mais;
//   - a forma de cada peça (posição, destaque, tamanho, espaço antes, afastar)
//     vem do elemento dela (Abertura › Peças › Autor...), e a pessoa pode mudar
//     só nesta peça (as exceções da peça);
//   - o texto vem dos dados do trabalho (um dado só), menos quando a pessoa
//     escreveu diferente só aqui (o `texto` da peça).

import {
  FAIXAS,
  type CampoDaPeca,
  type DadosDoTrabalho,
  type FaixasDaFolha,
  type FolhaEmFaixas,
  type PecaDaFolha,
} from "../documento/modelo";
import { PECAS_DA_FOLHA } from "../modelos/elementos";
import { valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido, ValorNoModelo } from "../modelos/tipos";
import { anoDoTrabalho, naturezaDoTrabalho } from "./abertura";

/** O elemento da folha na árvore. */
export const ELEMENTO_DA_FOLHA: Record<FolhaEmFaixas, string> = { capa: "abertura.capa", folhaDeRosto: "abertura.folhaDeRosto" };

const CHAVE_DO_CAMPO: Record<CampoDaPeca, string> = Object.fromEntries(
  Object.values(PECAS_DA_FOLHA).map((campo) => [campo, campo === "autores" ? "autor" : campo]),
) as Record<CampoDaPeca, string>;

/** O elemento da peça na árvore: abertura.pecas.autor, abertura.pecas.logo, abertura.pecas.texto... */
export function elementoDaPeca(p: PecaDaFolha): string {
  return `abertura.pecas.${p.tipo === "dado" ? CHAVE_DO_CAMPO[p.campo] : p.tipo}`;
}

/** As faixas que o modelo dá à folha, com as peças dos dados do trabalho. */
export function faixasDoModelo(modelo: ModeloResolvido, folha: FolhaEmFaixas): FaixasDaFolha {
  const faixa = (propriedade: string): PecaDaFolha[] => {
    const v = valorEfetivo(modelo, ELEMENTO_DA_FOLHA[folha], propriedade)?.valor;
    const nomes = v?.tipo === "lista" ? v.itens : [];
    return nomes.flatMap((n) => {
      const campo = (PECAS_DA_FOLHA as Record<string, CampoDaPeca>)[n];
      return campo ? [{ tipo: "dado" as const, campo }] : [];
    });
  };
  return { topo: faixa("peças do topo"), meio: faixa("peças do meio"), pe: faixa("peças do pé") };
}

/** As faixas da folha: as que a pessoa arrumou ou, se ela não mexeu, as do modelo. */
export function faixasDaFolha(modelo: ModeloResolvido, folha: FolhaEmFaixas, faixas: FaixasDaFolha | undefined): FaixasDaFolha {
  return faixas ?? faixasDoModelo(modelo, folha);
}

/** Um valor da peça: a exceção dela, ou o do elemento dela (que sobe até o Texto). */
export function valorDaPeca(modelo: ModeloResolvido, p: PecaDaFolha, propriedade: string): ValorNoModelo | undefined {
  return valorNoBloco(modelo, elementoDaPeca(p), propriedade, p.excecoes);
}

export interface TextoDaPeca {
  /** As linhas do texto, como a pessoa escreveu (sem escapar). Vazio: a peça não tem o que mostrar. */
  linhas: string[];
  /** A peça não sai por ser a versão sem identificação: deixa o lugar vazio na folha. */
  escondida: boolean;
  /** O texto é o "escrito diferente só aqui" (ou um texto a mais), e não o dado do trabalho. */
  soAqui: boolean;
}

/** As linhas de um texto de várias linhas, sem as linhas em branco das pontas. */
const linhasDe = (t: string) => {
  const ls = t.split("\n").map((l) => l.trim());
  while (ls.length && !ls[0]) ls.shift();
  while (ls.length && !ls[ls.length - 1]) ls.pop();
  return ls;
};

/**
 * O que a peça mostra: o dado do trabalho (os autores, um por linha; a
 * natureza montada; o orientador depois do rótulo) ou o que a pessoa escreveu
 * só aqui. A logo não tem texto. Na versão sem identificação, autor e
 * orientador ficam escondidos, mesmo escritos só aqui.
 */
export function textoDaPeca(p: PecaDaFolha, dados: DadosDoTrabalho, modelo: ModeloResolvido, semIdentificacao: boolean): TextoDaPeca {
  if (p.tipo === "logo") return { linhas: [], escondida: false, soAqui: false };
  if (p.tipo === "texto") return { linhas: linhasDe(p.texto), escondida: false, soAqui: true };
  if (semIdentificacao && (p.campo === "autores" || p.campo === "orientador")) return { linhas: [], escondida: true, soAqui: p.texto !== undefined };
  if (p.texto !== undefined) return { linhas: linhasDe(p.texto), escondida: false, soAqui: true };
  return { linhas: linhasDoDado(p.campo, dados, modelo), escondida: false, soAqui: false };
}

/** O dado do trabalho como sai na folha. */
export function linhasDoDado(campo: CampoDaPeca, d: DadosDoTrabalho, modelo: ModeloResolvido): string[] {
  switch (campo) {
    case "autores":
      return d.autores.map((a) => a.trim()).filter(Boolean);
    case "ano": {
      const ano = anoDoTrabalho(d);
      return ano ? [String(ano)] : [];
    }
    case "natureza": {
      const n = naturezaDoTrabalho(d);
      return n ? [n] : [];
    }
    case "orientador": {
      const nome = d.orientador?.trim();
      if (!nome) return [];
      const rotulo = valorEfetivo(modelo, "abertura.folhaDeRosto", d.tipo === "disciplina" ? "rótulo do professor" : "rótulo do orientador")?.texto ?? "";
      return [`${rotulo} ${nome}`.trim()];
    }
    default: {
      const v = d[campo]?.trim();
      return v ? linhasDe(v) : [];
    }
  }
}

/** Todas as peças da folha, com a faixa e o lugar de cada uma. */
export function todasAsPecas(faixas: FaixasDaFolha): { faixa: (typeof FAIXAS)[number]; indice: number; peca: PecaDaFolha }[] {
  return FAIXAS.flatMap((faixa) => faixas[faixa].map((peca, indice) => ({ faixa, indice, peca })));
}
