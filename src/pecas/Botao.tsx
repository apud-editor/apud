import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import Icone from "./Icone";
import type { NomeDeIcone } from "./funcoes";

export type VarianteDoBotao = "comum" | "principal" | "quieto" | "quieto-perigoso" | "perigoso";
export type AlturaDoBotao = 24 | 28 | 32 | 36;

type Base = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "style"> & {
  /** Para quem precisa do botão em mãos: o menu e a janelinha abrem embaixo dele e devolvem o foco a ele. */
  ref?: Ref<HTMLButtonElement>;
};

export type PropsDoBotao = Base & {
  /**
   * Comum (o padrão), principal (um só por peça), quieto (sem borda nem fundo), quieto-perigoso (a letra vermelha, sem
   * fundo: o que apaga e o Ctrl+Z desfaz, como "Remover nota") ou perigoso (o vermelho cheio: só o que não tem volta).
   */
  variante?: VarianteDoBotao;
  /** As quatro alturas da escala: 32 é o padrão; 36 no pé de janela e na barra do alto; 28 em cartões; 24 os menores. */
  altura?: AlturaDoBotao;
  /** Um ícone antes do texto (18 px). */
  icone?: NomeDeIcone;
  children: ReactNode;
};

/** O botão com texto. Fundo, borda e letra de cada variante vêm da seção 5 de documentos/consulta/sistema-de-design.md. */
export function Botao({ variante = "comum", altura = 32, icone, children, type = "button", ...resto }: PropsDoBotao) {
  return (
    <button {...resto} type={type} className="ap-botao" data-variante={variante} data-altura={altura}>
      {icone ? <Icone nome={icone} tamanho={18} /> : null}
      <span className="ap-botao__texto">{children}</span>
    </button>
  );
}

export type PropsDoBotaoDeIcone = Base & {
  /** O nome do botão, para o mouse (a dica) e para o leitor de tela. Obrigatório: um botão só com ícone não diz o que faz. */
  nome: string;
  icone: NomeDeIcone;
  /** Ligado: fundo `marcado` e ícone em `destaque` (a gaveta aberta, o modo foco, o ✓…). Vai para o leitor de tela como "apertado". */
  ligado?: boolean;
  /** Para o que apaga ou não tem volta: o ícone em `perigo`. */
  perigoso?: boolean;
  /** O botão é quadrado, com este lado. Padrão 32; o ícone tem 20 px (18 px nos dois menores). */
  altura?: AlturaDoBotao;
  /** Um ícone maior que o da altura (o do PDF, R14e). */
  tamanhoDoIcone?: 24;
};

/** O botão de ícone: 32 × 32 px, ícone de 20 px em `icone`. A área de clique nunca tem menos de 24 × 24 px. */
export function BotaoDeIcone({ nome, icone, ligado, perigoso, altura = 32, tamanhoDoIcone, type = "button", ...resto }: PropsDoBotaoDeIcone) {
  // Um botão de ícone sem nome é erro de quem monta a tela: o TypeScript já barra, e aqui barra o que passar por ele.
  if (import.meta.env.DEV && !nome.trim()) throw new Error("BotaoDeIcone sem nome: o leitor de tela não diz o que ele faz.");
  return (
    <button
      // A dica é o nome, a não ser que quem monta passe uma frase própria em `data-dica` (que vem em `resto`).
      data-dica={nome}
      {...resto}
      type={type}
      className="ap-botao-de-icone"
      data-altura={altura}
      data-perigoso={perigoso ? "" : undefined}
      // O "⋯" é a única marca de ícone que vai em `texto` em vez de `icone`: são só três pontos, e em `icone` quase somem (R8g).
      data-mais={icone === "mais" ? "" : undefined}
      aria-label={nome}
      aria-pressed={ligado === undefined ? undefined : ligado}
    >
      <Icone nome={icone} tamanho={tamanhoDoIcone ?? (altura <= 28 ? 18 : 20)} />
    </button>
  );
}
