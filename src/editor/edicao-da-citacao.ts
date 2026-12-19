// A janelinha de editar a citação (parte 3i): ao clicar numa citação do texto,
// aparece uma janelinha pequena embaixo dela, no estilo da lista do "@", com a
// obra e a página. A janela completa fica em "Mais opções…".
//
// Esta parte guarda só o estado (aberta ou não, qual citação e onde). A tela
// está em JanelinhaDaCitacao.tsx; as contas, em citacoes/leve.ts.

import type { Citacao } from "../documento/modelo";
import type { ControleDaJanela } from "./citacoes";
import type { Posicao } from "./posicao";
import type { RascunhoDaCitacao } from "./JanelinhaDaCitacao";

export interface EstadoDaEdicao {
  aberta: boolean;
  /** Sobe a cada abertura: a janelinha começa do zero toda vez. */
  chave: number;
  /** Onde a citação está no texto. */
  pos: number;
  citacao: Citacao | null;
  posicao: Posicao | null;
  /** Abre já na lista de "Outra obra": o "+ outra obra" que aparece depois de citar pelo "@" (R6i, M-22). */
  outraObra?: boolean;
  /** O "Continuar" do aviso "Citação não salva" (R8e): a janelinha volta como estava. */
  rascunho?: RascunhoDaCitacao;
}

const FECHADA: EstadoDaEdicao = { aberta: false, chave: 0, pos: 0, citacao: null, posicao: null };

export class ControleDaEdicaoDaCitacao {
  estado: EstadoDaEdicao = FECHADA;
  private ouvintes = new Set<() => void>();

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaEdicao) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  abrir(pos: number, citacao: Citacao, posicao: Posicao, outraObra = false, rascunho?: RascunhoDaCitacao) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, pos, citacao, posicao, ...(outraObra ? { outraObra: true } : {}), ...(rascunho ? { rascunho } : {}) });
  }

  fechar() {
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }
}

/** O retângulo da citação na tela (só o que a conta precisa). */
export interface RetanguloDaCitacao {
  left: number;
  top: number;
  bottom: number;
}

/**
 * A pessoa clicou na citação (ou apertou Enter com ela selecionada): abre a
 * janelinha embaixo dela. A fala sem referência não tem obra nem página para
 * trocar, então vai direto para a janela completa.
 */
export function pedirEdicao(edicao: ControleDaEdicaoDaCitacao, janela: ControleDaJanela, pos: number, citacao: Citacao, r: RetanguloDaCitacao) {
  if (citacao.tipo === "sem-referencia") {
    janela.abrirParaEditar(pos, citacao);
    return;
  }
  edicao.abrir(pos, citacao, { x: r.left, y: r.bottom + 6, acima: r.top - 6 });
}
