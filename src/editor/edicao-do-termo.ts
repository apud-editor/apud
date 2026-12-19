// A janelinha de marcar um termo do índice (3n-4c-2): guarda só o estado (aberta ou não, qual trecho e onde). A tela
// está em JanelinhaDoTermo.tsx; as contas, em termo-do-indice.ts. Mesmo molde da edição da citação. A janelinha do
// idioma do trecho (3n-4d) usa o mesmo controle, com o trecho dela.

import type { Posicao } from "./posicao";
import type { TrechoDoTermo } from "./termo-do-indice";

export interface EstadoDaMarcaDoIndice<T = TrechoDoTermo> {
  aberta: boolean;
  /** Sobe a cada abertura: a janelinha começa do zero toda vez. */
  chave: number;
  trecho: T | null;
  posicao: Posicao | null;
  /** O "Continuar" do aviso "Termo não salvo" (R8e): os campos como estavam. */
  rascunho?: unknown;
}

export class ControleDaMarcaDoIndice<T = TrechoDoTermo> {
  estado: EstadoDaMarcaDoIndice<T> = { aberta: false, chave: 0, trecho: null, posicao: null };
  private ouvintes = new Set<() => void>();

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaMarcaDoIndice<T>) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  abrir(trecho: T, posicao: Posicao, rascunho?: unknown) {
    this.mudar({ aberta: true, chave: this.estado.chave + 1, trecho, posicao, ...(rascunho !== undefined ? { rascunho } : {}) });
  }

  fechar() {
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }
}
