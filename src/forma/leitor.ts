// A leitura do modelo para a forma resolvida (etapa 6a-1): cada valor é o do
// elemento ou, se ele não diz, o do elemento de cima (modelos/herdar.ts); no
// elemento de um bloco com exceções "só este", a exceção vem antes
// (modelos/excecoes.ts). Um valor que falta é um modelo estragado: erro.
//
// Até a 6a-1, esta leitura morava no conversor do Typst e já devolvia código
// Typst ("1.25cm"). Aqui, devolve valores: a medida com a unidade, o destaque,
// o espaço em linhas ou pontos.

import type { Excecoes, TamanhoDoEspaco } from "../documento/modelo";
import { valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido, ValorNoModelo } from "../modelos/tipos";
import { tituloSemNumeroDoModelo } from "../modelos/titulos";
import { tamanhoDoValor } from "../modelos/valores";
import type { Destaque, Medida } from "./medidas";

export class Leitor {
  constructor(readonly modelo: ModeloResolvido) {}

  protected v(elemento: string, propriedade: string): ValorNoModelo {
    const v = valorEfetivo(this.modelo, elemento, propriedade);
    if (!v) throw new Error(`o modelo ${this.modelo.identificacao.nome} não dá valor a “${propriedade}” em ${elemento}`);
    return v;
  }

  /** O valor como texto ("justificado", "canto superior direito"). */
  texto(elemento: string, propriedade: string): string {
    return this.v(elemento, propriedade).texto;
  }

  /** Um título sem número ("Referências"), em maiúsculas quando a opção pede (R27o-2). */
  tituloSemNumero(elemento: string, propriedade = "título"): string {
    return tituloSemNumeroDoModelo(this.modelo, elemento, propriedade) ?? this.texto(elemento, propriedade);
  }

  /** Um texto que pode ser "nenhuma" (vazio). */
  textoOuVazio(elemento: string, propriedade: string): string {
    const v = this.v(elemento, propriedade).valor;
    return v.tipo === "texto" ? v.valor : "";
  }

  /** Uma medida, na unidade do modelo. */
  medida(elemento: string, propriedade: string): Medida {
    const v = this.v(elemento, propriedade).valor;
    if (v.tipo !== "medida") throw new Error(`“${propriedade}” em ${elemento} precisa ser uma medida`);
    return { numero: v.numero, unidade: v.unidade };
  }

  /** Um espaço do modelo (antes, depois, entre as referências): em linhas (com meia linha) ou em pontos (4a-1). */
  espaco(elemento: string, propriedade: string): TamanhoDoEspaco {
    return tamanhoDoValor(this.v(elemento, propriedade).valor, `“${propriedade}” em ${elemento}`);
  }

  /** Um número: entrelinha (1, 1,5, 2), linhas em branco, medida. */
  numero(elemento: string, propriedade: string): number {
    const v = this.v(elemento, propriedade).valor;
    if (v.tipo === "espacamento" || v.tipo === "quantidade" || v.tipo === "medida") return v.numero;
    throw new Error(`“${propriedade}” em ${elemento} precisa ser um número`);
  }

  destaque(elemento: string, propriedade: string): Destaque {
    const v = this.v(elemento, propriedade).valor;
    if (v.tipo !== "destaque") throw new Error(`“${propriedade}” em ${elemento} precisa ser um destaque`);
    return { maiusculas: v.maiusculas, negrito: v.negrito, italico: v.italico, sublinhado: v.sublinhado };
  }

  lista(elemento: string, propriedade: string): string[] {
    const v = this.v(elemento, propriedade).valor;
    return v.tipo === "lista" ? v.itens : [];
  }

  sim(elemento: string, propriedade: string): boolean {
    const v = this.v(elemento, propriedade).valor;
    return v.tipo === "simnao" && v.valor;
  }

  /** Uma regra de citação (elemento Citações e referências), como texto. Todo modelo tem um valor (o Em branco dá o neutro). */
  citacao(chave: string): string {
    return this.texto("citacoes", chave);
  }
}

/** O Leitor de um bloco com exceções "só este": no elemento do bloco, a exceção vem antes do modelo. */
export class LeitorDoBloco extends Leitor {
  constructor(
    modelo: ModeloResolvido,
    private readonly elemento: string,
    private readonly excecoes: Excecoes | undefined,
  ) {
    super(modelo);
  }

  protected v(elemento: string, propriedade: string): ValorNoModelo {
    if (elemento !== this.elemento) return super.v(elemento, propriedade);
    const v = valorNoBloco(this.modelo, elemento, propriedade, this.excecoes);
    if (!v) throw new Error(`o modelo ${this.modelo.identificacao.nome} não dá valor a “${propriedade}” em ${elemento}`);
    return v;
  }
}
