// A janelinha de marcar um termo do índice (3n-4c-2): guarda só o estado (aberta ou não, qual trecho e onde). A tela
// está em JanelinhaDoTermo.tsx; as contas, em termo-do-indice.ts. Mesmo molde da edição da citação.

import type { Posicao } from "./posicao";
import type { TrechoDoTermo } from "./termo-do-indice";

export interface EstadoDaMarcaDoIndice {
  aberta: boolean;
  /** Sobe a cada abertura: a janelinha começa do zero toda vez. */
  chave: number;
  trecho: TrechoDoTermo | null;
  posicao: Posicao | null;
}

const FECHADA: EstadoDaMarcaDoIndice = { aberta: false, chave: 0, trecho: null, posicao: null };

export class ControleDaMarcaDoIndice {
  estado: EstadoDaMarcaDoIndice = FECHADA;
  private ouvintes = new Set<() => void>();

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaMarcaDoIndice) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  abrir(trecho: TrechoDoTermo, posicao: Posicao) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, trecho, posicao });
  }

  fechar() {
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }
}
