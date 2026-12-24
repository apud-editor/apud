// Quando o pop-up quebra (R17a). A janela dele é transparente e continua viva: sem isto, ela ficava vazia até o programa ser
// fechado. Aqui o pop-up recomeça sozinho; o que estava escrito volta do rascunho (rascunhos.ts). Se quebrar de novo logo em
// seguida, ele espera a próxima vez que a pessoa vier à janela, para não quebrar sem parar.

import { Component, Fragment, type ReactNode } from "react";

/** Quebrar duas vezes neste tempo (ms) é o mesmo defeito. */
const LOGO = 5000;

export class BarreiraDoPopUp extends Component<{ children: ReactNode }, { quebrou: boolean; vez: number }> {
  state = { quebrou: false, vez: 0 };
  private ultima = -Infinity;

  static getDerivedStateFromError() {
    return { quebrou: true };
  }

  componentDidCatch(erro: unknown) {
    console.error("O pop-up quebrou:", erro);
    const agora = Date.now();
    const deNovo = agora - this.ultima < LOGO;
    this.ultima = agora;
    if (deNovo) window.addEventListener("focus", this.recomecar, { once: true });
    else this.recomecar();
  }

  componentWillUnmount() {
    window.removeEventListener("focus", this.recomecar);
  }

  private recomecar = () => this.setState(({ vez }) => ({ quebrou: false, vez: vez + 1 }));

  render() {
    return this.state.quebrou ? null : <Fragment key={this.state.vez}>{this.props.children}</Fragment>;
  }
}
