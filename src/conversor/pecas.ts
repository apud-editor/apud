// As peças da capa, da folha de rosto (etapa 3c) e da página de título da APA
// (etapa 3h): quais saem, em que faixa,
// em que ordem, com que texto e com que forma. Funções puras, usadas pelo PDF
// (typst.ts) e pela tela (telas/abertura.ts), para as duas mostrarem o mesmo.
//
// Onde fica cada coisa:
//   - as faixas de cada folha vêm do modelo ("peças do topo", "peças do meio",
//     "peças do pé"), até a pessoa arrumar a folha: aí ficam no bloco da folha
//     (FolhaMontada.faixas), com a logo e os textos a mais;
//   - a forma de cada peça (posição, destaque, tamanho, espaço antes, afastar)
//     vem do elemento dela (Abertura › Peças › Autor... na capa e na folha de
//     rosto; Abertura › Página de título › Peças › Autor... na página de
//     título), e a pessoa pode mudar só nesta peça (as exceções da peça);
//   - na página de título, as faixas do modelo saem dos "campos" de cada modo
//     (estudante ou profissional): a nota do autor no Pé, o resto no Topo;
//   - o texto vem dos dados do trabalho (um dado só), menos quando a pessoa
//     escreveu diferente só aqui (o `texto` da peça).

import {
  CAMPOS_DAS_PECAS,
  FAIXAS,
  PARTES_DA_NOTA_DO_AUTOR,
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
import { afiliacaoDoTrabalho, anoDoTrabalho, dataPorExtenso, juntarNomes, modoProfissional, naturezaDoTrabalho } from "./abertura";

/** O elemento da folha na árvore. */
export const ELEMENTO_DA_FOLHA: Record<FolhaEmFaixas, string> = {
  capa: "abertura.capa",
  folhaDeRosto: "abertura.folhaDeRosto",
  paginaDeTitulo: "abertura.paginaDeTitulo",
};

/** O grupo das peças de cada folha: as da capa e da folha de rosto são as mesmas; as da página de título, outras (a APA não afasta o autor). */
export const GRUPO_DAS_PECAS: Record<FolhaEmFaixas, string> = {
  capa: "abertura.pecas",
  folhaDeRosto: "abertura.pecas",
  paginaDeTitulo: "abertura.paginaDeTitulo.pecas",
};

const CHAVE_DO_CAMPO: Record<CampoDaPeca, string> = Object.fromEntries(
  Object.values(PECAS_DA_FOLHA).map((campo) => [campo, campo === "autores" ? "autor" : campo]),
) as Record<CampoDaPeca, string>;

/**
 * O elemento da peça na árvore: abertura.pecas.autor, abertura.pecas.logo,
 * abertura.pecas.texto... e, na página de título, abertura.paginaDeTitulo.pecas.autor...
 */
export function elementoDaPeca(p: PecaDaFolha, folha: FolhaEmFaixas = "capa"): string {
  return `${GRUPO_DAS_PECAS[folha]}.${p.tipo === "dado" ? CHAVE_DO_CAMPO[p.campo] : p.tipo}`;
}

/**
 * Os dados que cada folha oferece no "+ Peça": todos, nas três folhas (capa,
 * folha de rosto e página de título), em qualquer norma. O modelo só decide
 * quais vêm de início (paridade entre as normas, 29/11/2026).
 */
export function camposDaFolha(_folha: FolhaEmFaixas): readonly CampoDaPeca[] {
  return CAMPOS_DAS_PECAS;
}

/**
 * Os campos da página de título da APA, como o modelo os escreve, e as peças
 * de cada um. O título curto não é peça: vai no cabeçalho.
 */
const PECAS_DO_CAMPO_DA_PAGINA_DE_TITULO: Record<string, CampoDaPeca[]> = {
  título: ["titulo", "subtitulo"],
  autor: ["autores"],
  autores: ["autores"],
  "departamento e universidade": ["afiliacao"],
  afiliação: ["afiliacao"],
  "código e nome da disciplina": ["disciplina"],
  professor: ["orientador"],
  "data de entrega": ["dataDeEntrega"],
  "nota do autor": ["notaDoAutor"],
};
/** A ordem em que as peças da página de título saem, qualquer que seja a ordem dos campos no modelo (como a página saía até a etapa 3g). */
const ORDEM_DA_PAGINA_DE_TITULO: CampoDaPeca[] = ["titulo", "subtitulo", "autores", "afiliacao", "disciplina", "orientador", "dataDeEntrega", "notaDoAutor"];

function faixasDaPaginaDeTitulo(modelo: ModeloResolvido, dados: DadosDoTrabalho | undefined): FaixasDaFolha {
  const profissional = !!dados && modoProfissional(modelo, dados);
  const v = valorEfetivo(modelo, "abertura.paginaDeTitulo", profissional ? "campos no modo profissional" : "campos no modo estudante")?.valor;
  const nomes = v?.tipo === "lista" ? v.itens.map((c) => c.replace(" (opcional)", "").trim()) : [];
  // Sem campos: os do modo estudante (como a página saía).
  const pedidos = new Set(
    (nomes.length ? nomes : ["título", "autor", "departamento e universidade", "código e nome da disciplina", "professor", "data de entrega"]).flatMap(
      (n) => PECAS_DO_CAMPO_DA_PAGINA_DE_TITULO[n] ?? ((PECAS_DA_FOLHA as Record<string, CampoDaPeca>)[n] ? [(PECAS_DA_FOLHA as Record<string, CampoDaPeca>)[n]] : []),
    ),
  );
  // Os campos que a ordem da APA não lista (a instituição, a cidade, o ano...) vêm depois, na ordem em que o modelo os escreve.
  const ordem = [...ORDEM_DA_PAGINA_DE_TITULO, ...[...pedidos].filter((c) => !ORDEM_DA_PAGINA_DE_TITULO.includes(c))];
  const pecas = ordem.filter((c) => pedidos.has(c)).map((campo) => ({ tipo: "dado" as const, campo }));
  return { topo: pecas.filter((p) => p.campo !== "notaDoAutor"), meio: [], pe: pecas.filter((p) => p.campo === "notaDoAutor") };
}

/**
 * As faixas que o modelo dá à folha, com as peças dos dados do trabalho. A
 * página de título precisa dos dados (o tipo do trabalho decide o modo).
 */
export function faixasDoModelo(modelo: ModeloResolvido, folha: FolhaEmFaixas, dados?: DadosDoTrabalho): FaixasDaFolha {
  if (folha === "paginaDeTitulo") return faixasDaPaginaDeTitulo(modelo, dados);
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
export function faixasDaFolha(modelo: ModeloResolvido, folha: FolhaEmFaixas, faixas: FaixasDaFolha | undefined, dados?: DadosDoTrabalho): FaixasDaFolha {
  return faixas ?? faixasDoModelo(modelo, folha, dados);
}

/** Um valor da peça: a exceção dela, ou o do elemento dela (que sobe até o Texto). */
export function valorDaPeca(modelo: ModeloResolvido, p: PecaDaFolha, propriedade: string, folha: FolhaEmFaixas = "capa"): ValorNoModelo | undefined {
  return valorNoBloco(modelo, elementoDaPeca(p, folha), propriedade, p.excecoes);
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
 * só aqui. A logo não tem texto. Na versão sem identificação, autor,
 * orientador e nota do autor ficam escondidos, mesmo escritos só aqui.
 */
export function textoDaPeca(
  p: PecaDaFolha,
  dados: DadosDoTrabalho,
  modelo: ModeloResolvido,
  semIdentificacao: boolean,
  folha: FolhaEmFaixas = "capa",
): TextoDaPeca {
  if (p.tipo === "logo") return { linhas: [], escondida: false, soAqui: false };
  if (p.tipo === "texto") return { linhas: linhasDe(p.texto), escondida: false, soAqui: true };
  if (semIdentificacao && QUEM_ESCREVEU.has(p.campo)) return { linhas: [], escondida: true, soAqui: p.texto !== undefined };
  if (p.texto !== undefined) return { linhas: linhasDe(p.texto), escondida: false, soAqui: true };
  return { linhas: linhasDoDado(p.campo, dados, modelo, folha), escondida: false, soAqui: false };
}

/** As peças que identificam quem escreveu: não saem na versão sem identificação. */
const QUEM_ESCREVEU: ReadonlySet<CampoDaPeca> = new Set(["autores", "orientador", "notaDoAutor"]);

/**
 * O dado do trabalho como sai na folha. Na página de título da APA, os
 * autores saem numa linha ("Ana, Bia e Caio") e o professor sem rótulo.
 * A nota do autor dá um parágrafo por linha, na ordem da APA.
 */
export function linhasDoDado(campo: CampoDaPeca, d: DadosDoTrabalho, modelo: ModeloResolvido, folha: FolhaEmFaixas = "capa"): string[] {
  const naPaginaDeTitulo = folha === "paginaDeTitulo";
  switch (campo) {
    case "autores": {
      const nomes = d.autores.map((a) => a.trim()).filter(Boolean);
      return naPaginaDeTitulo ? (nomes.length ? [juntarNomes(nomes)] : []) : nomes;
    }
    case "afiliacao": {
      const a = afiliacaoDoTrabalho(d);
      return a ? [a] : [];
    }
    case "dataDeEntrega":
      return d.dataDeEntrega ? [dataPorExtenso(d.dataDeEntrega)] : [];
    case "notaDoAutor":
      return PARTES_DA_NOTA_DO_AUTOR.map((parte) => d.notaDoAutor?.[parte]?.trim().replace(/\s*\n\s*/g, " ") ?? "").filter(Boolean);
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
      if (naPaginaDeTitulo) return [nome];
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
