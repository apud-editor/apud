// A configuração do trabalho e o desfazer único (R6k-2).
//
// Tudo o que muda as escolhas do trabalho passa por aqui: "todos os iguais" (a barra, o ⚙, a página do bloco e as linhas
// das Configurações), as Escolhas do autor, a troca do modelo e as decisões de "O modelo mudou". Cada mudança entra no
// histórico do editor como um passo (`historico-unico.ts`), com a configuração de antes e a de depois; o Ctrl+Z devolve
// a de antes pelo `andar`. A tela (TelaDoTrabalho) diz como ler a configuração de agora e como pô-la (os refs, a norma,
// a barra, a Prévia, o salvamento): `por` é o mesmo caminho para a mudança da pessoa e para a do histórico, e por isso a
// barra, o ⚙, a Prévia, "Diferente da norma" e o arquivo salvo acompanham o Ctrl+Z na hora.

import type { Transaction } from "@tiptap/pm/state";
import type { AjustesDoTrabalho, Trabalho } from "../arquivos/formato";
import { reescreverNoTexto } from "../editor/atalhos-no-texto";
import { escreverTodos, type Escrita } from "../editor/janelinha";
import type { Atalho } from "../equacoes/atalhos";
import type { MudancaDosAtalhos, Reescrita } from "../equacoes/lista-de-atalhos";
import { mudarOTrabalhoTodo, type PropriedadeDoAlcance } from "../modelos/alcance";
import { trabalhoComModeloNovo, type ModeloMudou } from "../modelos/mudou";
import { normaDoTrabalho, trocarOModelo, type Estilo } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { ajustesComComoCitar, CHAVE_DO_COMO_CITAR, comoCitar } from "../referencias/como-citar";
import { ajustesComEscolha, type EscolhaDoAutor } from "../referencias/escolhas";
import type { DecisaoDaMudanca } from "./moldura/JanelinhaDoModeloMudou";
import { chavesAtualizadas, linhasDoModeloMudou, todasDecididas } from "./o-modelo-mudou";

/** A pergunta de "O modelo mudou" (4b-3): o modelo de agora e o que mudou nele desde a cópia do trabalho. */
export interface PerguntaDoModelo {
  atual: ModeloResolvido;
  mudou: ModeloMudou;
}

/** Tudo o que o Ctrl+Z da configuração devolve no trabalho. */
export interface EstadoDaConfiguracao {
  tipo: "trabalho";
  modelo: ModeloResolvido;
  ajustes: AjustesDoTrabalho;
  /** A pergunta de "O modelo mudou" ainda aberta (desfazer uma decisão a traz de volta, com a marca do cabeçalho). */
  pergunta: PerguntaDoModelo | undefined;
  /** O que a pessoa já decidiu em cada linha da pergunta. */
  decisoes: Record<number, DecisaoDaMudanca>;
  /** A cópia do modelo de antes da primeira decisão: as contas partem dela. */
  origem: { modelo: ModeloResolvido; ajustes: AjustesDoTrabalho } | null;
  /** Os atalhos da pessoa nas fórmulas (R27e-1). */
  atalhos: readonly Atalho[];
  /** Para chegar a este estado, o que muda no código das fórmulas que não são do histórico do texto (as da Abertura). */
  reescrita?: Reescrita;
}

/**
 * Guarda a mudança no histórico: aplica com `fazer` e devolve a marca do passo (null sem editor, ou se `fazer` falhou).
 * `junto` escreve no texto, no mesmo passo, o que muda nele (R6k-4).
 */
export type GuardarNoHistorico = (antes: unknown, fazer: () => unknown, junto?: (tr: Transaction) => void) => number | null;

export type Resultado<T = object> = ({ ok: true; marca: number | null } & T) | { ok: false; erro: string };

/** O que uma decisão de "O modelo mudou" fez (para o aviso). */
export interface DecisaoFeita {
  completo: boolean;
  atualizadas: number;
  linhas: number;
  saidas: number;
}

export class ConfiguracaoDoTrabalho {
  constructor(
    private readonly p: {
      ler: () => EstadoDaConfiguracao;
      /** Põe a configuração na tela (a da pessoa ou a que o histórico devolve). */
      por: (e: EstadoDaConfiguracao) => void;
      /** O histórico do editor (null antes de ele ficar pronto: a mudança vale, sem entrar no Ctrl+Z). */
      historico: () => GuardarNoHistorico | null;
      estilos: () => Estilo[];
    },
  ) {}

  /**
   * Uma mudança: `calcular` diz como a configuração fica (ou o erro). Ela vale na tela e entra no histórico como um passo.
   */
  mudar<T extends object>(
    calcular: (antes: EstadoDaConfiguracao) => ({ ok: true; estado: EstadoDaConfiguracao } & T) | { ok: false; erro: string },
    junto?: (tr: Transaction) => void,
  ): Resultado<T> {
    const antes = { ...this.p.ler() };
    let r: ReturnType<typeof calcular> | null = null;
    const fazer = () => {
      r = calcular(antes);
      if (!r.ok) return null;
      this.p.por(r.estado);
      return r.estado;
    };
    const guardar = this.p.historico();
    const marca = guardar ? guardar(antes, fazer, junto) : (fazer(), null);
    const feito = r as ReturnType<typeof calcular> | null;
    if (!feito) return { ok: false, erro: "Não foi possível mudar a configuração." };
    if (!feito.ok) return feito;
    const { estado: _estado, ok: _ok, ...resto } = feito;
    return { ok: true, marca, ...(resto as unknown as T) };
  }

  /**
   * Os atalhos das fórmulas (R27e-1): a lista nova e o que ela pede às fórmulas do trabalho, num passo só. Nas da Abertura, que têm
   * o próprio histórico, a mesma mudança vai e volta por `reescrita`.
   */
  mudarOsAtalhos({ atalhos, ida, volta }: MudancaDosAtalhos): Resultado {
    return this.mudar<object>(
      (antes) => {
        const { reescrita: _de, ...resto } = antes;
        if (volta) antes.reescrita = volta;
        return { ok: true, estado: { ...resto, atalhos, ...(ida ? { reescrita: ida } : {}) } };
      },
      ida ? (tr) => reescreverNoTexto(tr, ida) : undefined,
    );
  }

  /** O Ctrl+Z ou o Ctrl+Y passou por uma mudança de configuração: a tela volta a ela. */
  andar(estado: EstadoDaConfiguracao) {
    this.p.por(estado);
  }

  /**
   * Confere antes de guardar: uma escolha que o modelo não aceita nunca chega ao arquivo. Uma que já estava no trabalho
   * sem valer (`antes`) não impede a mudança de outra (R27o-4): ela é avisada em "O que mudou".
   */
  private problema(modelo: ModeloResolvido, ajustes: AjustesDoTrabalho, antes: AjustesDoTrabalho): string | null {
    const problemasDe = (a: AjustesDoTrabalho) => normaDoTrabalho(modelo, this.p.estilos(), a[modelo.identificacao.nome] ?? {}).problemas.map((x) => x.texto);
    try {
      const agora = problemasDe(ajustes);
      const novos = agora.length ? agora.filter((x) => !problemasDe(antes).includes(x)) : [];
      return novos.length ? novos.join(" ") : null;
    } catch (erro) {
      return (erro as Error).message;
    }
  }

  /**
   * "Iguais" (o ⚙, a página do bloco, as linhas das Configurações): grava nas escolhas do trabalho. O tamanho, a
   * entrelinha e o alinhamento do Texto são o "Trabalho todo" do menu da barra (R6k-4): passam pela mesma conta.
   */
  mudarTodos(elemento: string, escrita: Escrita, junto?: (tr: Transaction) => void): Resultado<{ avisos: string[] }> {
    const doTrabalhoTodo = elemento === "texto" && escrita.length === 1 && !junto ? propriedadeDoTrabalhoTodo(escrita[0][0]) : null;
    if (doTrabalhoTodo) return this.mudarOTrabalhoTodo(doTrabalhoTodo, escrita[0][1]);
    return this.mudar<{ avisos: string[] }>((antes) => {
      const nome = antes.modelo.identificacao.nome;
      const r = escreverTodos(antes.modelo, antes.ajustes[nome] ?? {}, elemento, escrita);
      if (!r.ok) return r;
      const ajustes = { ...antes.ajustes };
      if (Object.keys(r.ajustes).length) ajustes[nome] = r.ajustes;
      else delete ajustes[nome];
      const erro = this.problema(antes.modelo, ajustes, antes.ajustes);
      if (erro) return { ok: false, erro };
      return { ok: true, estado: { ...antes, ajustes }, avisos: r.avisos };
    }, junto);
  }

  /** O "Trabalho todo" (R6k-4): a mesma conta do menu da barra (`mudarOTrabalhoTodo`), para as Configurações e a página. */
  mudarOTrabalhoTodo(propriedade: PropriedadeDoAlcance, valor: string): Resultado<{ avisos: string[] }> {
    return this.mudar<{ avisos: string[] }>((antes) => {
      const nome = antes.modelo.identificacao.nome;
      const r = mudarOTrabalhoTodo(antes.modelo, antes.ajustes[nome] ?? {}, propriedade, valor);
      if (!r.ok) return r;
      const ajustes = { ...antes.ajustes };
      if (Object.keys(r.resultado).length) ajustes[nome] = { ...r.resultado };
      else delete ajustes[nome];
      const erro = this.problema(antes.modelo, ajustes, antes.ajustes);
      if (erro) return { ok: false, erro };
      return { ok: true, estado: { ...antes, ajustes }, avisos: r.aviso ? [r.aviso] : [] };
    });
  }

  /**
   * O menu da barra (R6k-4): as escolhas do trabalho já calculadas (pelas funções do alcance, `src/modelos/alcance.ts`)
   * e, quando houver, o que muda no texto (`junto`: o "só este" que sai dos blocos no "Igualar" e no "Iguais"). Tudo
   * num passo só: um Ctrl+Z desfaz tudo, e um Ctrl+Y refaz tudo.
   */
  mudarEscolhas(escolhas: Readonly<Record<string, string>>, junto?: (tr: Transaction) => void): Resultado {
    return this.mudar<object>((antes) => {
      const nome = antes.modelo.identificacao.nome;
      const ajustes = { ...antes.ajustes };
      if (Object.keys(escolhas).length) ajustes[nome] = { ...escolhas };
      else delete ajustes[nome];
      const erro = this.problema(antes.modelo, ajustes, antes.ajustes);
      if (erro) return { ok: false, erro };
      return { ok: true, estado: { ...antes, ajustes } };
    }, junto);
  }

  /** O que a pessoa decide das escolhas que não valiam, em "O que mudou" (R27o-4): os ajustes já calculados (escolhas-sem-valer.ts). */
  decidirSemValer(calcular: (ajustes: AjustesDoTrabalho, modelo: string) => AjustesDoTrabalho): Resultado {
    return this.mudar<object>((antes) => ({ ok: true, estado: { ...antes, ajustes: calcular(antes.ajustes, antes.modelo.identificacao.nome) } }));
  }

  /** Uma escolha do autor: grava em ajustes[norma] só o que difere do padrão do perfil. */
  escolher(e: EscolhaDoAutor, valor: string): Resultado {
    return this.mudar<object>((antes) => {
      const nome = antes.modelo.identificacao.nome;
      // "Como citar" (14b-2) são duas regras juntas: o sistema de chamada e o estilo pronto.
      const como = e.chave === CHAVE_DO_COMO_CITAR ? comoCitar(antes.modelo, antes.ajustes[nome]) : undefined;
      const ajustes = como ? ajustesComComoCitar(antes.ajustes, nome, como, valor) : ajustesComEscolha(antes.ajustes, nome, e.chave, valor, e.padrao);
      const erro = this.problema(antes.modelo, ajustes, antes.ajustes);
      if (erro) return { ok: false, erro };
      return { ok: true, estado: { ...antes, ajustes } };
    });
  }

  /**
   * O trabalho passa a usar outro modelo (as escolhas de cada modelo ficam guardadas, por nome). `junto`: o que muda no
   * texto com ele (o título no começo do texto; R14h).
   */
  trocarModelo(m: ModeloResolvido, ajustes?: AjustesDoTrabalho, junto?: (tr: Transaction) => void): Resultado {
    return this.mudar<object>((antes) => {
      const novos = ajustes ?? antes.ajustes;
      try {
        // Um modelo que não monta (sem o estilo das referências, por exemplo) não entra: trocarOModelo dá o erro.
        trocarOModelo({ modelo: antes.modelo, ajustes: novos }, m, this.p.estilos());
      } catch (e) {
        return { ok: false, erro: (e as Error).message };
      }
      return { ok: true, estado: { ...antes, modelo: m, ajustes: novos } };
    }, junto);
  }

  /**
   * "O modelo mudou" (R6k): a pessoa decidiu uma ou mais linhas. Cada decisão refaz a conta a partir da cópia do modelo
   * como estava quando a pergunta chegou; com todas decididas, a pergunta acaba e a marca some.
   */
  decidir(novas: Record<number, DecisaoDaMudanca>, base: Trabalho): Resultado<DecisaoFeita> {
    return this.mudar<DecisaoFeita>((antes) => {
      const pergunta = antes.pergunta;
      if (!pergunta) return { ok: false, erro: "Não há mudanças do modelo para decidir." };
      const origem = antes.origem ?? { modelo: antes.modelo, ajustes: antes.ajustes };
      const linhas = linhasDoModeloMudou(pergunta.mudou);
      let feito: ReturnType<typeof trabalhoComModeloNovo>;
      try {
        feito = trabalhoComModeloNovo({ ...base, modelo: origem.modelo, ajustes: origem.ajustes }, pergunta.atual, chavesAtualizadas(linhas, novas));
        // Antes de trocar: um modelo que não monta (com as escolhas do trabalho) não entra.
        normaDoTrabalho(feito.trabalho.modelo, this.p.estilos(), feito.trabalho.ajustes[feito.trabalho.modelo.identificacao.nome] ?? {});
      } catch (e) {
        return { ok: false, erro: (e as Error).message };
      }
      const completo = todasDecididas(linhas, novas);
      const estado: EstadoDaConfiguracao = completo
        ? { ...antes, modelo: feito.trabalho.modelo, ajustes: feito.trabalho.ajustes, pergunta: undefined, decisoes: {}, origem: null }
        : { ...antes, modelo: feito.trabalho.modelo, ajustes: feito.trabalho.ajustes, decisoes: novas, origem };
      return {
        ok: true,
        estado,
        completo,
        atualizadas: linhas.filter((_, i) => novas[i] === "atualizar").length,
        linhas: linhas.length,
        saidas: feito.escolhasQueSairam.length,
      };
    });
  }
}

/** O tamanho, a entrelinha e o alinhamento do Texto: o "Trabalho todo" do menu da barra. */
function propriedadeDoTrabalhoTodo(propriedade: string): PropriedadeDoAlcance | null {
  const p = propriedade.trim().toLocaleLowerCase("pt-BR");
  return p === "tamanho" || p === "entrelinha" || p === "alinhamento" ? p : null;
}
