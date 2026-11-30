// O número de cada figura e tabela (etapa 3g): uma conta só para o PDF, a lista
// de ilustrações, a lista de tabelas e a referência cruzada ("ver Tabela 2"),
// para o editor e o PDF nunca discordarem.
//
//   - ABNT: cada espécie do modelo tem a contagem dela (Figura 1, Quadro 1,
//     Gráfico 1, Tabela 1), na ordem do texto.
//   - Uma espécie que o modelo não tem entra na contagem da primeira (na APA,
//     figura, quadro e gráfico são todos "Figura").
//   - A tabela tem o rótulo dela ("Tabela").
//   - O Quadro feito como tabela (etapa 3l-1) conta como Quadro, junto com os
//     quadros feitos como imagem, e entra na lista de ilustrações, onde o
//     modelo tem a espécie Quadro (ABNT). Onde não tem (APA), conta como Tabela
//     e entra na lista de tabelas: a APA põe texto em grade numa Tabela.
//   - Com a numeração "por capítulo" (etapa 3k-1a), a contagem recomeça a cada
//     seção primária numerada e o número leva o dela ("Figura 2.1"); num
//     apêndice ou anexo leva a letra dele ("Figura A.1"). Uma ilustração antes
//     da primeira seção primária leva o 0 ("Figura 0.1"), como o Word faz.

import type { Bloco, Figura, Tabela } from "../documento/modelo";
import { numeroEmLetra, numeroNaForma } from "./algarismos";
import { valorEfetivo } from "./herdar";
import { formaDoNumeroDosTitulos, numeraSozinho } from "./titulos";
import type { ModeloResolvido } from "./tipos";

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Em que lista a ilustração entra: a de ilustrações (figuras, quadros, gráficos) ou a de tabelas. */
export type ListaDaIlustracao = "ilustracoes" | "tabelas";

export interface RotulosDasIlustracoes {
  /** O nome que vai antes do número, pela espécie ("Figura", "Gráfico", "Quadro", "Tabela"). */
  rotulo: (especie: string) => string;
  /**
   * Qual contagem a espécie usa: a dela, se o modelo a tem; senão a da primeira
   * (numa figura) ou a da tabela (numa tabela, "deTabela").
   */
  chave: (especie: string, deTabela?: boolean) => string;
  /** Se o modelo conta a espécie separada (tem "Quadro" nas espécies). */
  temEspecie: (especie: string) => boolean;
}

/** Os rótulos e as contagens das espécies, lidos do modelo. */
export function rotulosDasIlustracoes(modelo: ModeloResolvido): RotulosDasIlustracoes {
  const v = valorEfetivo(modelo, "ilustracoes", "espécies")?.valor;
  const especies = v?.tipo === "lista" ? v.itens : [];
  const rotuloDaTabela = valorEfetivo(modelo, "ilustracoes.tabela", "rótulo")?.texto ?? "Tabela";
  const achar = (especie: string) => especies.find((t) => semAcento(t) === especie);
  return {
    rotulo: (especie) => (especie === "tabela" ? rotuloDaTabela : (achar(especie) ?? especies[0] ?? "Figura")),
    chave: (especie, deTabela) => (especie === "tabela" || achar(especie) ? especie : deTabela ? "tabela" : semAcento(especies[0] ?? "Figura")),
    temEspecie: (especie) => !!achar(especie),
  };
}

export interface NumeroDaIlustracao {
  bloco: Figura | Tabela;
  /** A posição do bloco no texto. */
  indice: number;
  /** "Figura", "Quadro", "Tabela"... */
  rotulo: string;
  /** A posição na contagem (dentro do capítulo, quando a numeração é por capítulo). */
  numero: number;
  /** O número como se escreve: "2" na sequência, "2.1" por capítulo (capítulo 2, segunda... primeira figura). */
  numeroEscrito: string;
  lista: ListaDaIlustracao;
}

/** Se o modelo numera as figuras e tabelas por capítulo. */
export const numeracaoPorCapitulo = (modelo: ModeloResolvido): boolean => valorEfetivo(modelo, "ilustracoes", "numeração")?.texto === "por capítulo";

/** A espécie da figura ou tabela, como o conversor conta ("figura", "grafico", "quadro", "tabela"). */
export const especieDoBloco = (b: Figura | Tabela) => b.especie ?? (b.tipo === "tabela" ? "tabela" : "figura");

/** O número de cada figura e tabela, na ordem do texto. */
export function numerarIlustracoes(blocos: Bloco[], modelo: ModeloResolvido): NumeroDaIlustracao[] {
  const r = rotulosDasIlustracoes(modelo);
  const porCapitulo = numeracaoPorCapitulo(modelo);
  const { forma: formaDoCapitulo } = formaDoNumeroDosTitulos(modelo);
  const contagem = new Map<string, number>();
  const saida: NumeroDaIlustracao[] = [];
  // Por capítulo: de que seção primária ou apêndice/anexo a ilustração é.
  let capitulo = 0;
  let parte: string | undefined;
  const letras = { apendice: 0, anexo: 0 };
  blocos.forEach((b, indice) => {
    if (porCapitulo) {
      if (b.tipo === "titulo" && !parte && b.nivel === 1 && b.trechos.some((t) => !("texto" in t) || t.texto.trim()) && numeraSozinho(modelo, 1, b.excecoes)) {
        capitulo++;
        contagem.clear();
      } else if (b.tipo === "apendice" || b.tipo === "anexo") {
        parte = numeroEmLetra(++letras[b.tipo]);
        contagem.clear();
      } else if (b.tipo === "glossario" || b.tipo === "referencias") {
        // Depois do glossário e das referências não há mais apêndice nem capítulo.
        parte = undefined;
        capitulo = 0;
        contagem.clear();
      }
    }
    if (b.tipo !== "figura" && b.tipo !== "tabela") return;
    const especie = especieDoBloco(b);
    const chave = r.chave(especie, b.tipo === "tabela");
    const numero = (contagem.get(chave) ?? 0) + 1;
    contagem.set(chave, numero);
    const prefixo = parte ?? (capitulo === 0 ? "0" : numeroNaForma(capitulo, formaDoCapitulo));
    saida.push({
      bloco: b,
      indice,
      rotulo: r.rotulo(chave),
      numero,
      numeroEscrito: porCapitulo ? `${prefixo}.${numero}` : String(numero),
      lista: chave === "tabela" ? "tabelas" : "ilustracoes",
    });
  });
  return saida;
}

/**
 * A nota discreta do quadro feito como tabela (etapa 3l-1, paridade): o modelo
 * que não conta a espécie Quadro (a APA) o numera como Tabela. Undefined quando
 * o modelo tem a espécie (ABNT, Em branco) ou a tabela não é um quadro.
 */
export function notaDoQuadro(b: Pick<Tabela, "especie">, modelo: ModeloResolvido, nomeDaNorma: string): string | undefined {
  const r = rotulosDasIlustracoes(modelo);
  if (b.especie !== "quadro" || r.temEspecie("quadro")) return undefined;
  // "A APA", "O modelo Revista X", como a nota da Abertura (telas/abertura.ts, quemPede).
  const quem = /^(ABNT|APA)$/.test(nomeDaNorma) ? `A ${nomeDaNorma}` : `O modelo ${nomeDaNorma}`;
  return `${quem} não tem quadro: sai como ${r.rotulo("tabela")}, contado com as tabelas, com os fios do quadro.`;
}

/** "Tabela 2": o que a referência cruzada escreve. */
export const textoDaReferencia = (n: Pick<NumeroDaIlustracao, "rotulo" | "numeroEscrito">) => `${n.rotulo} ${n.numeroEscrito}`;

/** O que a referência cruzada escreve quando a figura ou tabela não existe mais. */
export const REFERENCIA_SEM_ALVO = "[ilustração apagada]";

/** As ilustrações pelo identificador, para a referência cruzada achar o alvo. */
export function ilustracoesPeloId(numeros: NumeroDaIlustracao[]): Map<string, NumeroDaIlustracao> {
  const saida = new Map<string, NumeroDaIlustracao>();
  for (const n of numeros) if (n.bloco.id && !saida.has(n.bloco.id)) saida.set(n.bloco.id, n);
  return saida;
}
