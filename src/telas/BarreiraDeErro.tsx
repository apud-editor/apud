// Quando uma tela quebra (R17a). Sem isto, um erro ao desenhar deixava a janela inteira em branco, sem o ✕ nem um jeito de
// voltar. A barreira fica em volta da tela, e não dos botões da janela nem dos avisos (App.tsx): grava o que faltava do
// trabalho aberto e oferece a volta à tela Trabalhos.

import { Component, type ReactNode } from "react";
import { Botao } from "../pecas/Botao";
import { Vazio } from "../pecas/Vazio";
import { gravarOTrabalhoAberto } from "./sair";

type Props = {
  children: ReactNode;
  /** Volta à tela Trabalhos. Quem usa a barreira troca a `key` dela junto com a tela: assim ela sai da frente. */
  aoVoltar: () => void;
  /** Só para os testes. */
  gravar?: () => Promise<string | null>;
};

type Estado = { quebrou: boolean; naoGravou: string | null };

export class BarreiraDeErro extends Component<Props, Estado> {
  state: Estado = { quebrou: false, naoGravou: null };

  static getDerivedStateFromError(): Partial<Estado> {
    return { quebrou: true };
  }

  componentDidCatch(erro: unknown) {
    console.error("Uma tela quebrou:", erro);
    void (this.props.gravar ?? gravarOTrabalhoAberto)().then((naoGravou) => this.setState({ naoGravou }));
  }

  render() {
    if (!this.state.quebrou) return this.props.children;
    const { naoGravou } = this.state;
    return (
      <main className="tela-que-quebrou" role="alert" data-tauri-drag-region>
        <Vazio titulo="Algo deu errado nesta tela" nivel={1}>
          <Botao
            variante="principal"
            altura={36}
            autoFocus
            onClick={this.props.aoVoltar}
          >
            Voltar aos trabalhos
          </Botao>
        </Vazio>
        {naoGravou ? <p className="tela-que-quebrou__motivo">As últimas mudanças do trabalho não foram salvas: {naoGravou}.</p> : null}
      </main>
    );
  }
}
