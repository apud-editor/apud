import { Component } from "react";

interface Props {
  chave: unknown;
  fazer: () => void;
}

/** Não desenha nada: chama `fazer` logo antes de a página mudar, quando `chave` muda. O que está na tela ainda é o de antes, e
 *  é a hora de guardar onde cada coisa está (os movimentos da R18b). Só uma classe do React tem este momento. */
export class AntesDeMudar extends Component<Props> {
  getSnapshotBeforeUpdate(antes: Props) {
    if (antes.chave !== this.props.chave) this.props.fazer();
    return null;
  }
  // O React só chama o de cima se este existir.
  componentDidUpdate() {}
  render() {
    return null;
  }
}
