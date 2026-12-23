// A pergunta ao trocar a norma do trabalho (paridade entre as normas, 29/11/2026).
//
// A norma é um ponto de partida, não um limite: tudo o que está na Abertura sai
// no PDF em qualquer norma. Por isso, ao trocar (de ABNT para APA, por
// exemplo), o Apud não tira nada sozinho. Ele pergunta:
//   - o que a nova norma não pede (a capa, a folha de rosto, o sumário na APA):
//     "Tirar da abertura" guarda o texto, e ele volta com "Adicionar à abertura";
//   - o que a nova norma põe num trabalho novo deste tipo e falta aqui (a página
//     de título na APA): "Pôr na abertura" (com o texto guardado, se houver). O
//     título do trabalho no começo do texto (R14h) entra na mesma lista.
// Funções puras: a tela (TrocaDeNorma.tsx) só desenha.

import { pedidoNoModelo } from "../forma/abertura";
import { documentoDaTela } from "../forma/abertura-na-lista";
import { cabeOTituloNoComeco, pedeOTituloNoComeco } from "../forma/titulo-do-comeco";
import { adicionarAAbertura, tirarDaAbertura, VERSAO_DO_FORMATO, type Abertura, type Bloco, type DadosDoTrabalho, type TipoDaAbertura, type TipoDeTrabalho } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { NOMES_DA_ABERTURA } from "./abertura";
import { aberturaPadrao } from "./trabalho";

export interface ItemDaTroca {
  tipo: TipoDaAbertura;
  rotulo: string;
  /**
   * O que se perde ao tirar (só o texto fica guardado): a arrumação de uma
   * folha (peças movidas, logo, textos a mais) ou a ficha da biblioteca. A
   * janela deixa esses itens desmarcados.
   */
  perde?: string;
}

/** O que mais a norma nova traz num trabalho novo, fora da Abertura (R14h). */
export const TITULO_NO_COMECO = "Título no começo do texto";

export interface PerguntaDaTroca {
  /** O nome da norma nova ("APA"). */
  norma: string;
  /** Os blocos da Abertura que a norma nova não pede (um por tipo). */
  naoPede: ItemDaTroca[];
  /** O que a norma nova põe num trabalho novo deste tipo e que a Abertura não tem. */
  comecaCom: ItemDaTroca[];
  /** A norma nova começa o texto pelo título do trabalho, e o texto não o tem (R14h). */
  tituloNoComeco?: true;
}

const item = (tipo: TipoDaAbertura): ItemDaTroca => ({ tipo, rotulo: NOMES_DA_ABERTURA[tipo] });

/** O que tirar o bloco perderia (o texto vai para os guardados; o resto, não). */
function oQuePerde(abertura: Abertura, tipo: TipoDaAbertura): string | undefined {
  const blocos = abertura.blocos.filter((b) => b.tipo === tipo);
  if (blocos.some((b) => "faixas" in b && b.faixas)) return "a arrumação desta folha (peças movidas, logo, textos a mais) não fica guardada";
  if (blocos.some((b) => b.tipo === "fichaCatalografica" && b.imagem)) return "a ficha da biblioteca posta aqui não fica guardada";
  return undefined;
}

/**
 * O título do trabalho falta no começo do texto: o modelo novo o pede, o texto não começa por ele (escrito pela pessoa ou
 * posto pelo programa, mesmo que ela o tenha mudado) e a página de título não o mostra no alto do texto.
 */
function faltaOTitulo(abertura: Abertura, novo: ModeloResolvido, t: { dados: DadosDoTrabalho; texto: Bloco[] }): boolean {
  if (!pedeOTituloNoComeco(novo) || t.texto.some((b) => b.tipo === "titulo" && b.doTrabalho)) return false;
  return cabeOTituloNoComeco(documentoDaTela({ versao: VERSAO_DO_FORMATO, dados: t.dados, referencias: [], imagens: [] }, abertura, t.texto, novo), novo, true);
}

/** O que perguntar depois de trocar para o modelo `novo`. Nada a perguntar: null. */
export function perguntaDaTroca(abertura: Abertura, novo: ModeloResolvido, tipo: TipoDeTrabalho, trabalho: { dados: DadosDoTrabalho; texto: Bloco[] }): PerguntaDaTroca | null {
  const pede = pedidoNoModelo(novo, tipo);
  const tipos = [...new Set(abertura.blocos.map((b) => b.tipo))];
  const naoPede = tipos
    .filter((t) => !pede(t))
    .map((t) => {
      const perde = oQuePerde(abertura, t);
      return perde ? { ...item(t), perde } : item(t);
    });
  const comecaCom = [...new Set(aberturaPadrao(tipo, novo).blocos.map((b) => b.tipo))].filter((t) => !tipos.includes(t)).map(item);
  const comAsNovas = comecaCom.reduce((a, i) => adicionarAAbertura(a, i.tipo), abertura);
  const titulo = faltaOTitulo(comAsNovas, novo, trabalho);
  if (!naoPede.length && !comecaCom.length && !titulo) return null;
  return { norma: novo.identificacao.nome, naoPede, comecaCom, ...(titulo ? { tituloNoComeco: true as const } : {}) };
}

/**
 * A Abertura depois da resposta: tira os tipos escolhidos (todos os blocos de
 * cada um; o texto fica guardado) e põe os outros (no lugar da norma). Uma
 * mudança só.
 */
export function aplicarTroca(abertura: Abertura, tirar: TipoDaAbertura[], por: TipoDaAbertura[]): Abertura {
  let a = abertura;
  for (const t of tirar) {
    for (let i = a.blocos.length - 1; i >= 0; i--) if (a.blocos[i].tipo === t) a = tirarDaAbertura(a, i);
  }
  for (const t of por) a = adicionarAAbertura(a, t);
  return a;
}

/** Até onde o nome do modelo entra no botão de voltar (um nome comprido quebraria o pé da janela). */
const NOME_NO_BOTAO = 24;

/** O botão que desfaz a troca (R14b): "Voltar à ABNT", "Voltar à APA", "Voltar a “Revista X”". */
export function rotuloDeVoltar(nomeDeAntes: string): string {
  if (/^(ABNT|APA)$/.test(nomeDeAntes)) return `Voltar à ${nomeDeAntes}`;
  const letras = Array.from(nomeDeAntes);
  return `Voltar a “${letras.length > NOME_NO_BOTAO ? `${letras.slice(0, NOME_NO_BOTAO).join("").trimEnd()}…` : nomeDeAntes}”`;
}
