// As duas heranças dos modelos.
//
// 1. Entre modelos (resolver): começa pelo Em branco e, por cima, os valores
//    de cada modelo da cadeia (ABNT, depois o modelo de uma faculdade ou revista...). O último a dizer
//    vale. Cada valor guarda de que modelo veio.
// 2. Entre elementos (valorEfetivo): o Nível 2 que não diz a fonte usa a de
//    Títulos; Títulos que não diz usa a do Texto.
//
// O "só este" da etapa 2 vai ser uma terceira camada, por cima das duas: a
// exceção de um bloco só.

import { estilosNecessarios, type EstiloDoModelo } from "../citacoes/estilo-importado";
import { atalho as definicaoDoAtalho, linhagem } from "./elementos";
import { IMAGENS_DO_MODELO } from "./tipos";
import type { DadosDaInstituicao, Modelo, ModeloResolvido, ValorNoModelo, ValoresPorElemento } from "./tipos";
import { COMO_NO_TEXTO } from "./valores";

function copiar(v: ValoresPorElemento): ValoresPorElemento {
  return new Map([...v].map(([e, props]) => [e, new Map(props)]));
}

/** Põe um valor por cima, desfazendo o atalho que tinha escrito a mesma propriedade. */
function porCima(valores: ValoresPorElemento, atalhos: ValoresPorElemento, elemento: string, propriedade: string, v: ValorNoModelo) {
  if (!valores.has(elemento)) valores.set(elemento, new Map());
  valores.get(elemento)!.set(propriedade, v);
  const doElemento = atalhos.get(elemento);
  if (!doElemento) return;
  for (const [nome, valorDoAtalho] of doElemento) {
    // O valor que veio do próprio atalho, na mesma camada, não o desfaz.
    if (v.atalho === nome && v.de === valorDoAtalho.de) continue;
    const def = definicaoDoAtalho(elemento, nome);
    if (def?.expandir(valorDoAtalho.valor, valorDoAtalho.texto).some(([p]) => p === propriedade)) doElemento.delete(nome);
  }
}

/**
 * A peça trocável das citações (decisão 12; escolha do Francisco, 01/12/2026):
 * as regras de Citações e referências inteiras (com o estilo CSL) e a forma da
 * Lista de referências (o título, a entrelinha, o espaço entre as referências
 * e o recuo das linhas seguintes). O resto da lista (o alinhamento, a página
 * nova) e a citação longa ficam com a forma do modelo.
 */
export const PECA_DAS_CITACOES: Readonly<Record<string, "todas" | readonly string[]>> = {
  citacoes: "todas",
  referencias: ["título", "entrelinha", "espaço entre as referências", "recuo das linhas seguintes"],
};

/**
 * Os valores que a peça das citações traz do modelo de origem: os de
 * Citações e referências, e os da forma da lista que valem nele (também os
 * que a lista herda do Texto, como a entrelinha dupla da APA).
 */
export function valoresDaPeca(fonte: ModeloResolvido): Array<[elemento: string, propriedade: string, valor: ValorNoModelo]> {
  const saida: Array<[string, string, ValorNoModelo]> = [];
  for (const [elemento, quais] of Object.entries(PECA_DAS_CITACOES)) {
    if (quais === "todas") {
      for (const [p, v] of fonte.valores.get(elemento) ?? []) saida.push([elemento, p, v]);
      continue;
    }
    for (const p of quais) {
      const v = valorEfetivo(fonte, elemento, p);
      if (v) saida.push([elemento, p, v]);
    }
  }
  return saida;
}

/**
 * Põe a peça das citações: as regras de Citações e referências são trocadas
 * inteiras (as que só o modelo de cima tinha, como "o que a norma diz" da
 * ABNT, saem), e a forma da lista vem por cima.
 */
function porAPeca(valores: ValoresPorElemento, atalhos: ValoresPorElemento, fonte: ModeloResolvido) {
  for (const [elemento, quais] of Object.entries(PECA_DAS_CITACOES)) {
    if (quais !== "todas") continue;
    valores.delete(elemento);
    atalhos.delete(elemento);
  }
  for (const [elemento, propriedade, v] of valoresDaPeca(fonte)) porCima(valores, atalhos, elemento, propriedade, v);
}

/**
 * O modelo somado com os estilos importados de que ele precisa (4a-3): o da
 * regra "estilo csl" e, num dependente, o pai. `todos` vai dos de cima para
 * os de baixo (o último com o mesmo nome vale). Sem estilo importado, o modelo
 * fica sem a lista.
 */
function comEstilos(modelo: ModeloResolvido, todos: readonly EstiloDoModelo[]): ModeloResolvido {
  const { estilos: _antigos, ...resto } = modelo;
  const estilos = estilosNecessarios(todos, modelo.valores.get("citacoes")?.get("estilo csl")?.texto);
  return estilos.length ? { ...resto, estilos } : resto;
}

/**
 * Os dados da instituição de um modelo por cima dos de cima (4a-4): campo a
 * campo, o de baixo vale. Sem nenhum, nada.
 */
export function somarDadosDaInstituicao(...camadas: Array<DadosDaInstituicao | undefined>): DadosDaInstituicao | undefined {
  const saida: DadosDaInstituicao = {};
  for (const c of camadas) {
    if (!c) continue;
    for (const campo of ["instituicao", "curso", "cidade", ...IMAGENS_DO_MODELO] as const) if (c[campo] !== undefined) (saida as Record<string, unknown>)[campo] = c[campo];
  }
  return Object.keys(saida).length ? saida : undefined;
}

const comDados = (m: ModeloResolvido, dados: DadosDaInstituicao | undefined): ModeloResolvido => {
  const { dadosDaInstituicao: _antigos, ...resto } = m;
  return dados ? { ...resto, dadosDaInstituicao: dados } : resto;
};

/** Os estilos que um modelo traz: os da peça das citações e, por cima, os dele. */
const estilosDe = (m: Modelo): EstiloDoModelo[] => [...(m.pecaDasCitacoes?.estilos ?? []), ...(m.estilos ?? [])];

/**
 * Soma um modelo aos modelos de onde ele vem. `cadeia` vai da raiz (Em branco)
 * até o próprio modelo. Um modelo com a peça das citações (pecaDasCitacoes,
 * 4a-2) recebe primeiro os valores dela, por cima dos de cima, e depois os
 * próprios: o que ele escreve vale por cima da peça.
 */
export function resolver(cadeia: Modelo[]): ModeloResolvido {
  if (!cadeia.length) throw new Error("a cadeia de modelos está vazia");
  const valores: ValoresPorElemento = new Map();
  const atalhos: ValoresPorElemento = new Map();
  for (const modelo of cadeia) {
    if (modelo.pecaDasCitacoes) porAPeca(valores, atalhos, modelo.pecaDasCitacoes);
    for (const [elemento, props] of modelo.atalhos) {
      if (!atalhos.has(elemento)) atalhos.set(elemento, new Map());
      for (const [nome, v] of props) atalhos.get(elemento)!.set(nome, v);
    }
    for (const [elemento, props] of modelo.diferencas) {
      for (const [propriedade, v] of props) porCima(valores, atalhos, elemento, propriedade, v);
    }
  }
  return comDados(
    comEstilos(
      {
        identificacao: cadeia[cadeia.length - 1].identificacao,
        cadeia: cadeia.map((m) => m.identificacao),
        valores: copiar(valores),
        atalhos: copiar(atalhos),
      },
      cadeia.flatMap(estilosDe),
    ),
    somarDadosDaInstituicao(...cadeia.map((m) => m.dadosDaInstituicao)),
  );
}

/**
 * Um modelo somado por cima do modelo de onde ele vem, já somado (o mesmo que
 * resolver com a cadeia inteira): a peça das citações, se houver, e depois os
 * valores dele. A conferência usa para somar os modelos em vários níveis sem
 * refazer a conta dos de cima (4a-2).
 */
export function porCimaDe(base: ModeloResolvido, modelo: Modelo): ModeloResolvido {
  const valores = copiar(base.valores);
  const atalhos = copiar(base.atalhos);
  if (modelo.pecaDasCitacoes) porAPeca(valores, atalhos, modelo.pecaDasCitacoes);
  for (const [elemento, props] of modelo.atalhos) {
    if (!atalhos.has(elemento)) atalhos.set(elemento, new Map());
    for (const [nome, v] of props) atalhos.get(elemento)!.set(nome, v);
  }
  for (const [elemento, props] of modelo.diferencas) {
    for (const [propriedade, v] of props) porCima(valores, atalhos, elemento, propriedade, v);
  }
  return comDados(
    comEstilos({ identificacao: modelo.identificacao, cadeia: [...base.cadeia, modelo.identificacao], valores, atalhos }, [...(base.estilos ?? []), ...estilosDe(modelo)]),
    somarDadosDaInstituicao(base.dadosDaInstituicao, modelo.dadosDaInstituicao),
  );
}

/**
 * Põe mais uma camada por cima de um modelo já somado (as escolhas de um
 * trabalho, por exemplo). O modelo de entrada não muda.
 */
export function somar(modelo: ModeloResolvido, camada: Pick<Modelo, "diferencas">): ModeloResolvido {
  const valores = copiar(modelo.valores);
  const atalhos = copiar(modelo.atalhos);
  for (const [elemento, props] of camada.diferencas) {
    for (const [propriedade, v] of props) porCima(valores, atalhos, elemento, propriedade, v);
  }
  return comEstilos({ ...modelo, valores, atalhos }, modelo.estilos ?? []);
}

/** O valor que o próprio elemento tem no modelo, sem olhar os elementos de cima. */
export function valorProprio(modelo: ModeloResolvido, elemento: string, propriedade: string): ValorNoModelo | undefined {
  return modelo.valores.get(elemento)?.get(propriedade);
}

/**
 * A regra do Texto que um "como no texto" segue: em geral a mesma; o recuo
 * dos parágrafos seguintes da citação longa segue o recuo da primeira linha
 * (o Texto não tem "parágrafos seguintes").
 */
const NO_TEXTO: Readonly<Record<string, string>> = { "recuo dos parágrafos seguintes": "recuo da primeira linha" };
export const propriedadeNoTexto = (propriedade: string): string => NO_TEXTO[propriedade] ?? propriedade;

/**
 * O espaço depois das palavras-chave (R27o-2) não segue o do Texto: a cópia do modelo de um trabalho de antes não o tem, e
 * ali ele é nenhum, que é o que sempre saiu. Assim o arquivo não precisa de conversão.
 */
const NENHUM_ESPACO: ValorNoModelo = { valor: { tipo: "quantidade", numero: 0, unidade: "linhas" }, texto: "nenhuma", situacao: { tipo: "ajustavel" }, origem: "Em branco", de: "Em branco" };
const naoSegueOTexto = (elemento: string, propriedade: string) => elemento === "abertura.resumo.palavrasChave" && propriedade === "espaço depois";

/**
 * O valor que vale para o elemento: o dele, ou o do elemento de cima mais
 * perto que tiver. Um recuo "como no texto" vira o recuo do Texto
 * (`propriedadeNoTexto`).
 */
export function valorEfetivo(modelo: ModeloResolvido, elemento: string, propriedade: string): ValorNoModelo | undefined {
  for (const e of linhagem(elemento)) {
    if (e.id === "texto" && naoSegueOTexto(elemento, propriedade)) return NENHUM_ESPACO;
    const v = modelo.valores.get(e.id)?.get(propriedade);
    if (!v) continue;
    if (v.valor.tipo === "opcao" && v.valor.valor === COMO_NO_TEXTO && e.id !== "texto") {
      return valorEfetivo(modelo, "texto", propriedadeNoTexto(propriedade));
    }
    return v;
  }
  return undefined;
}

/** De qual elemento vem o valor que vale para este (o próprio, ou um de cima). */
export function deOndeVem(modelo: ModeloResolvido, elemento: string, propriedade: string): string | undefined {
  const onde = linhagem(elemento).find((e) => modelo.valores.get(e.id)?.has(propriedade))?.id;
  return naoSegueOTexto(elemento, propriedade) && (!onde || onde === "texto") ? elemento : onde;
}
