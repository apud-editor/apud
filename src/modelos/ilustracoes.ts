// O número de cada figura e tabela (etapa 3g): uma conta só para o PDF, a lista
// de ilustrações, a lista de tabelas e a referência cruzada ("ver Tabela 2"),
// para o editor e o PDF nunca discordarem.
//
//   - ABNT: cada espécie do modelo tem a contagem dela (Figura 1, Quadro 1,
//     Gráfico 1, Tabela 1), na ordem do texto.
//   - Uma espécie que o modelo não tem entra na contagem da primeira (na APA,
//     figura, quadro e gráfico são todos "Figura").
//   - A tabela tem o rótulo dela ("Tabela").

import type { Bloco, Figura, Tabela } from "../documento/modelo";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido } from "./tipos";

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Em que lista a ilustração entra: a de ilustrações (figuras, quadros, gráficos) ou a de tabelas. */
export type ListaDaIlustracao = "ilustracoes" | "tabelas";

export interface RotulosDasIlustracoes {
  /** O nome que vai antes do número, pela espécie ("Figura", "Gráfico", "Quadro", "Tabela"). */
  rotulo: (especie: string) => string;
  /** Qual contagem a espécie usa: a dela, se o modelo a tem; senão a da primeira. */
  chave: (especie: string) => string;
}

/** Os rótulos e as contagens das espécies, lidos do modelo. */
export function rotulosDasIlustracoes(modelo: ModeloResolvido): RotulosDasIlustracoes {
  const v = valorEfetivo(modelo, "ilustracoes", "espécies")?.valor;
  const especies = v?.tipo === "lista" ? v.itens : [];
  const rotuloDaTabela = valorEfetivo(modelo, "ilustracoes.tabela", "rótulo")?.texto ?? "Tabela";
  const achar = (especie: string) => especies.find((t) => semAcento(t) === especie);
  return {
    rotulo: (especie) => (especie === "tabela" ? rotuloDaTabela : (achar(especie) ?? especies[0] ?? "Figura")),
    chave: (especie) => (especie === "tabela" || achar(especie) ? especie : semAcento(especies[0] ?? "Figura")),
  };
}

export interface NumeroDaIlustracao {
  bloco: Figura | Tabela;
  /** A posição do bloco no texto. */
  indice: number;
  /** "Figura", "Quadro", "Tabela"... */
  rotulo: string;
  numero: number;
  lista: ListaDaIlustracao;
}

/** A espécie da figura ou tabela, como o conversor conta ("figura", "grafico", "quadro", "tabela"). */
export const especieDoBloco = (b: Figura | Tabela) => (b.tipo === "tabela" ? "tabela" : (b.especie ?? "figura"));

/** O número de cada figura e tabela, na ordem do texto. */
export function numerarIlustracoes(blocos: Bloco[], modelo: ModeloResolvido): NumeroDaIlustracao[] {
  const r = rotulosDasIlustracoes(modelo);
  const contagem = new Map<string, number>();
  const saida: NumeroDaIlustracao[] = [];
  blocos.forEach((b, indice) => {
    if (b.tipo !== "figura" && b.tipo !== "tabela") return;
    const especie = especieDoBloco(b);
    const chave = r.chave(especie);
    const numero = (contagem.get(chave) ?? 0) + 1;
    contagem.set(chave, numero);
    saida.push({ bloco: b, indice, rotulo: r.rotulo(chave), numero, lista: b.tipo === "tabela" ? "tabelas" : "ilustracoes" });
  });
  return saida;
}

/** "Tabela 2": o que a referência cruzada escreve. */
export const textoDaReferencia = (n: Pick<NumeroDaIlustracao, "rotulo" | "numero">) => `${n.rotulo} ${n.numero}`;

/** O que a referência cruzada escreve quando a figura ou tabela não existe mais. */
export const REFERENCIA_SEM_ALVO = "[ilustração apagada]";

/** As ilustrações pelo identificador, para a referência cruzada achar o alvo. */
export function ilustracoesPeloId(numeros: NumeroDaIlustracao[]): Map<string, NumeroDaIlustracao> {
  const saida = new Map<string, NumeroDaIlustracao>();
  for (const n of numeros) if (n.bloco.id && !saida.has(n.bloco.id)) saida.set(n.bloco.id, n);
  return saida;
}
