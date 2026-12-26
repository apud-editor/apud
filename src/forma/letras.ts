// As letras do trabalho que têm um nome em cada lugar (R22). A Times New Roman, a Arial, a Calibri e a Georgia se chamam
// igual na tela, no Typst e no Word. A Latin Modern, a letra do LaTeX, não: cada programa lê um nome diferente do arquivo.
// O que uma letra nova precisa para entrar está em modelos/LEIA-ME.md ("Uma letra nova").

/** Uma letra que vem com o Apud e que quase nenhum computador tem. */
export interface LetraDoApud {
  /** O nome na lista e no arquivo do trabalho. */
  nome: string;
  /** O nome da família para o Typst (a entrada 16 da tabela de nomes do arquivo). */
  noTypst: string;
  /** O nome da família para o Word do Windows (a entrada 1). */
  noWord: string;
  /** O que o Word põe no lugar, no computador que não a tem. */
  noLugarDela: string;
}

export const LATIN_MODERN: LetraDoApud = {
  nome: "Latin Modern",
  noTypst: "Latin Modern Roman",
  noWord: "LM Roman 10",
  noLugarDela: "Times New Roman",
};

const LETRAS_DO_APUD: readonly LetraDoApud[] = [LATIN_MODERN];

const igual = (a: string, b: string) => a.trim().toLocaleLowerCase("pt-BR") === b.trim().toLocaleLowerCase("pt-BR");

/** A letra que vem com o Apud, por qualquer um dos nomes dela (um modelo escrito à mão pode dizer "LM Roman 10"). */
export const letraDoApud = (fonte: string): LetraDoApud | undefined => LETRAS_DO_APUD.find((l) => [l.nome, l.noTypst, l.noWord].some((n) => igual(n, fonte)));

/** O nome da letra no Typst. Com o nome errado, ele troca de letra calado. */
export const nomeNoTypst = (fonte: string): string => letraDoApud(fonte)?.noTypst ?? fonte;

/** O nome da letra no Word. */
export const nomeNoWord = (fonte: string): string => letraDoApud(fonte)?.noWord ?? fonte;

/** O nome da letra na lista e na tela: a amostra só acha a Latin Modern por ele (o @font-face do tema.css). */
export const nomeNaTela = (fonte: string): string => letraDoApud(fonte)?.nome ?? fonte;
