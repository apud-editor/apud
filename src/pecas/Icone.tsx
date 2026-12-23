import { createElement } from "react";
import { FUNCOES, type NomeDeIcone } from "./funcoes";
import { TRACOS } from "./tracos";

type Props = {
  /** O nome da função ("estrutura", "referencias", "apagar"…): ver funcoes.ts. */
  nome: NomeDeIcone;
  /** 20 px na tela; 18 px na linha de menu; 16 px na alça da coluna Anotações; 15 px no cadeado da linha da obra. Sem isto vale o tamanho da função. */
  tamanho?: 15 | 16 | 18 | 20 | 24;
  /** Só quando o ícone está sozinho e diz alguma coisa: vira o nome para o leitor de tela. Sem isto o ícone é só enfeite
   * (o botão que o leva já tem nome) e o leitor de tela o ignora. */
  titulo?: string;
  className?: string;
};

/** Desenha o ícone de uma função, com o traço de 1,5 numa grade de 24, pontas e cantos redondos, sem preenchimento.
 * A cor vem do texto em volta (currentColor): quem usa decide se é `icone`, `destaque` ou `perigo`. */
export default function Icone({ nome, tamanho, titulo, className }: Props) {
  const funcao = FUNCOES[nome];
  const lado = tamanho ?? funcao.tamanho ?? 20;
  const tracos = TRACOS[funcao.traco];
  return (
    <svg
      className={className ? `ap-icone ${className}` : "ap-icone"}
      width={lado}
      height={lado}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      data-icone={nome}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
    >
      {tracos.map(({ t, ...atributos }, i) => createElement(t, { key: i, ...atributos }))}
    </svg>
  );
}
